/**
 * The service layer: one code path for Jira UI, Rovo Chat, MCP clients and tests.
 *
 * Everything here is a pure function of (gateway, store, request). That is deliberate:
 * the MCP tool, the Rovo action and the issue panel all call these functions, so a
 * verdict that appears in the panel is byte-identical to the one an external coding
 * agent received over MCP.
 */

import { compileContext } from '../core/compiler';
import { parseUnifiedDiff } from '../core/diff';
import { buildReceipt, findBrokenLink } from '../core/receipt';
import { runSabotage } from '../core/sabotage';
import { invariantSetHash, verifyChange } from '../core/verifier';
import type {
  ChangeProposal,
  CompileResult,
  Invariant,
  SabotageReport,
  SiteSnapshot,
  VerificationReceipt,
  VerificationReport,
} from '../core/types';
import type { ActionRequest, ActionResponse, ContextGateway } from './gateway';
import type { FullStore } from './receipt-store';

export interface ServiceDeps {
  gateway: ContextGateway;
  store: FullStore;
  now: () => string;
}

export interface VerifyPayload {
  issueKey: string;
  diff: string;
  rollbackPlan?: string;
  checklist?: string;
  linkedIssues?: string;
  approvals?: string;
  author?: string;
  /** Where the submission came from: 'panel', 'mcp', 'rovo-action', 'sample'. */
  source?: string;
}

export interface VerifyOutcome {
  report: VerificationReport;
  receipt: VerificationReceipt;
  compiled: CompileResult;
  proposal: ChangeProposal;
}

/** Parses the JSON-ish fields an LLM or a UI may send, failing loudly rather than silently. */
export function parseChecklistField(raw: string | undefined): ChangeProposal['checklist'] {
  if (!raw || raw.trim() === '') return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('checklist must be a JSON array of {id, checked}');
  }
  if (!Array.isArray(parsed)) throw new Error('checklist must be a JSON array');
  return parsed.map((item, i) => {
    const record = item as { id?: unknown; checked?: unknown; text?: unknown };
    if (typeof record.id !== 'string') {
      throw new Error(`checklist[${i}].id must be a string`);
    }
    if (typeof record.checked !== 'boolean') {
      throw new Error(`checklist[${i}].checked must be a boolean`);
    }
    return { id: record.id, text: typeof record.text === 'string' ? record.text : '', checked: record.checked };
  });
}

export function parseApprovals(raw: string | undefined): ChangeProposal['approvals'] {
  if (!raw || raw.trim() === '') return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('approvals must be a JSON array of {teamId, reviewer, approvedAt}');
  }
  if (!Array.isArray(parsed)) throw new Error('approvals must be a JSON array');
  return parsed.map((item, i) => {
    const record = item as { teamId?: unknown; reviewer?: unknown; approvedAt?: unknown };
    if (typeof record.teamId !== 'string') throw new Error(`approvals[${i}].teamId must be a string`);
    if (typeof record.approvedAt !== 'string' || Number.isNaN(Date.parse(record.approvedAt))) {
      throw new Error(`approvals[${i}].approvedAt must be an ISO timestamp`);
    }
    return {
      teamId: record.teamId,
      reviewer: typeof record.reviewer === 'string' ? record.reviewer : 'unknown',
      approvedAt: record.approvedAt,
    };
  });
}

export function parseLinkedIssues(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[,\s]+/)
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^[A-Z][A-Z0-9_]*-\d+$/.test(s));
}

export function buildProposal(payload: VerifyPayload, submittedAt: string): ChangeProposal {
  return parseUnifiedDiff(payload.diff, {
    issueKey: payload.issueKey,
    submittedAt,
    author: payload.author ?? 'unknown-agent',
    checklist: parseChecklistField(payload.checklist),
    linkedIssues: parseLinkedIssues(payload.linkedIssues),
    approvals: parseApprovals(payload.approvals),
    artifacts: { rollbackPlan: payload.rollbackPlan ?? null },
  });
}

/* ------------------------------------------------------------------ */
/* Service                                                            */
/* ------------------------------------------------------------------ */

export class SpecFenceService {
  private readonly gateway: ContextGateway;
  readonly store: FullStore;
  private readonly clock: () => string;

  constructor(deps: ServiceDeps) {
    this.gateway = deps.gateway;
    this.store = deps.store;
    this.clock = deps.now;
  }

  async loadSnapshot(issueKey: string): Promise<SiteSnapshot> {
    return this.gateway.loadSnapshot(issueKey);
  }

  async compile(issueKey: string): Promise<CompileResult> {
    const snapshot = await this.gateway.loadSnapshot(issueKey);
    return compileContext(snapshot, issueKey);
  }

  /**
   * Verifies, appends a hash-chained receipt, and stores the report next to it so the panel
   * can redraw the fence from `receiptId` alone. Idempotent per (invariantSet, proposal).
   */
  async verify(payload: VerifyPayload): Promise<VerifyOutcome> {
    const { snapshot, compiled, report, proposal } = await this.evaluate(payload);
    const previous = await this.store.latest(payload.issueKey);
    const receipt = buildReceipt(report, previous);

    // A re-submission of the same verdict is not new evidence: report the existing receipt
    // instead of minting a duplicate link in the chain.
    if (previous && previous.contentKey === receipt.contentKey) {
      return { report, receipt: previous, compiled, proposal };
    }

    await this.store.append(receipt);
    await this.store.put({
      receiptId: receipt.receiptId,
      issueKey: receipt.issueKey,
      author: payload.author ?? 'unknown-agent',
      report,
      proposal,
      storedAt: this.clock(),
    });
    void snapshot;
    return { report, receipt, compiled, proposal };
  }

  /** Verifies without persisting; used by MCP read-only tools and the sabotage runner. */
  async evaluate(payload: VerifyPayload): Promise<{
    snapshot: SiteSnapshot;
    compiled: CompileResult;
    report: VerificationReport;
    proposal: ChangeProposal;
  }> {
    const snapshot = await this.gateway.loadSnapshot(payload.issueKey);
    const compiled = compileContext(snapshot, payload.issueKey);
    const proposal = buildProposal(payload, this.clock());
    const report = verifyChange(compiled, proposal, snapshot, { now: this.clock() });
    return { snapshot, compiled, report, proposal };
  }

  async sabotage(payload: VerifyPayload): Promise<{ report: SabotageReport; compiled: CompileResult }> {
    const snapshot = await this.gateway.loadSnapshot(payload.issueKey);
    const compiled = compileContext(snapshot, payload.issueKey);
    const proposal = buildProposal(payload, this.clock());
    const report = runSabotage(compiled, proposal, snapshot, { now: this.clock() });
    return { report, compiled };
  }

  async context(issueKey: string): Promise<CompileResult> {
    return this.compile(issueKey);
  }

  async receiptChain(issueKey: string): Promise<VerificationReceipt[]> {
    return this.store.chain(issueKey);
  }
}

/* ------------------------------------------------------------------ */
/* Action handlers (Rovo actions + MCP tools share these)              */
/* ------------------------------------------------------------------ */

export function requireIssueKey(request: Partial<ActionRequest>): string {
  const key = (request.issueKey ?? '').trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(key)) {
    throw new Error('issueKey must look like PAY-4');
  }
  return key;
}

/**
 * MCP clients and Rovo both need short, structured answers. We return Markdown for
 * humans and a JSON payload for machines; Rovo renders the text, MCP forwards both.
 */
export async function handleGetContext(
  service: SpecFenceService,
  request: Partial<ActionRequest>,
): Promise<ActionResponse> {
  try {
    const issueKey = requireIssueKey(request);
    const compiled = await service.context(issueKey);
    const required = attestationsRequired(compiled);
    const lines = [
      `SpecFence context for ${issueKey}: ${compiled.invariants.length} active invariant(s).`,
      compiled.invariants.length === 0
        ? 'No governing ADR was found. A PASS on this issue would mean nothing was checked.'
        : '',
      ...compiled.invariants.map(
        (inv) => `- ${inv.id} (${inv.kind}, ${inv.severity}) — ${inv.title} [${inv.source.title}]`,
      ),
      required.checklistIds.length > 0
        ? `Attest these checklist ids in the next verify call: ${required.checklistIds.join(', ')}`
        : '',
      required.linkedIssues.length > 0
        ? `Declare these prerequisite links: ${required.linkedIssues.join(', ')}`
        : '',
      required.approvalTeams.length > 0
        ? `Supply approvals from these teams as JSON in \`approvals\`: ${required.approvalTeams.join(', ')}`
        : '',
      required.needsRollbackPlan
        ? 'A linked Teamwork Graph goal is at risk: include a rollbackPlan or the change will FAIL.'
        : '',
      compiled.diagnostics.length > 0
        ? `Diagnostics: ${compiled.diagnostics.map((d) => d.code).join(', ')}`
        : '',
    ].filter(Boolean);

    return {
      ok: compiled.invariants.length > 0,
      message: lines.join('\n'),
      data: {
        issueKey,
        invariantSetHash: invariantSetHash(compiled),
        contextFingerprint: compiled.fingerprint,
        invariants: compiled.invariants.map((inv) => ({
          id: inv.id,
          kind: inv.kind,
          severity: inv.severity,
          title: inv.title,
          rationale: inv.rationale,
          source: inv.source,
        })),
        requiredAttestations: required,
        diagnostics: compiled.diagnostics,
      },
      error: compiled.invariants.length === 0 ? 'NO_INVARIANTS' : undefined,
    };
  } catch (error) {
    return { ok: false, message: String((error as Error).message ?? error), error: 'BAD_REQUEST' };
  }
}

/**
 * Tells an agent exactly which payload fields the compiled rule set will demand, so a FAIL
 * is always attributable to the change itself and never to a missing form field.
 */
export function attestationsRequired(compiled: CompileResult): {
  checklistIds: string[];
  linkedIssues: string[];
  approvalTeams: string[];
  needsRollbackPlan: boolean;
} {
  const checklistIds = compiled.checklist.flatMap((c) => c.items.map((i) => i.id));
  const linkedIssues = compiled.invariants
    .filter((i: Invariant) => i.kind === 'required-link')
    .map((i) => (i.spec as { issueKey: string }).issueKey);
  const needsRollbackPlan = compiled.invariants.some((i: Invariant) => {
    if (i.kind !== 'goal-alignment') return false;
    const spec = i.spec as { requireRollbackWhenAtRisk: boolean };
    return spec.requireRollbackWhenAtRisk;
  });
  const approvalTeams = compiled.invariants
    .filter((i: Invariant) => i.kind === 'ownership-approval')
    .map((i) => (i.spec as { teamId: string }).teamId);
  return { checklistIds, linkedIssues, approvalTeams, needsRollbackPlan };
}

export async function handleVerifyChange(
  service: SpecFenceService,
  request: Partial<ActionRequest>,
): Promise<ActionResponse> {
  try {
    const issueKey = requireIssueKey(request);
    if (!request.diff || request.diff.trim() === '') {
      return { ok: false, message: 'diff is required (paste the output of `git diff`).', error: 'DIFF_REQUIRED' };
    }
    const outcome = await service.verify({
      issueKey,
      diff: request.diff,
      rollbackPlan: request.rollbackPlan,
      checklist: request.checklist,
      linkedIssues: request.linkedIssues,
      approvals: request.approvals,
      author: request.accountId ? `forge-user:${request.accountId}` : 'unknown-agent',
    });

    const failures = outcome.report.checks.filter((c) => c.verdict === 'fail');
    const lines = [
      `${outcome.report.verdict}: ${outcome.report.counts.passed}/${outcome.report.counts.active} invariant(s) passed for ${issueKey}.`,
      failures.length > 0 ? 'Blocking findings:' : '',
      ...failures.map((c) => `- ${c.invariantId} (${c.severity}): ${c.reason} — via ${c.citation.title}`),
      `Receipt ${outcome.receipt.receiptId} · ${outcome.receipt.hash.slice(0, 16)}`,
    ].filter(Boolean);

    return {
      ok: outcome.report.verdict !== 'FAIL',
      message: lines.join('\n'),
      data: {
        verdict: outcome.report.verdict,
        counts: outcome.report.counts,
        invariantSetHash: outcome.report.invariantSetHash,
        proposalFingerprint: outcome.report.proposalFingerprint,
        receipt: outcome.receipt,
        checks: outcome.report.checks.map((c) => ({
          invariantId: c.invariantId,
          verdict: c.verdict,
          severity: c.severity,
          reason: c.reason,
          evidence: c.evidence,
          citation: c.citation,
        })),
        warnings: outcome.report.warnings,
      },
    };
  } catch (error) {
    return { ok: false, message: String((error as Error).message ?? error), error: 'VERIFY_FAILED' };
  }
}

export async function handleSabotage(
  service: SpecFenceService,
  request: Partial<ActionRequest>,
): Promise<ActionResponse> {
  try {
    const issueKey = requireIssueKey(request);
    if (!request.diff || request.diff.trim() === '') {
      return { ok: false, message: 'diff is required so sabotage cases match a real change.', error: 'DIFF_REQUIRED' };
    }
    const { report } = await service.sabotage({
      issueKey,
      diff: request.diff,
      rollbackPlan: request.rollbackPlan,
      checklist: request.checklist,
      linkedIssues: request.linkedIssues,
      approvals: request.approvals,
    });
    const lines = [
      `Sabotage self-test: ${report.violationsDetected}/${report.violations} injected violations caught (${(report.detectionRate * 100).toFixed(0)}%).`,
      `Controls: ${report.controlsClean}/${report.controls} clean · rule-kind coverage ${(report.coverage * 100).toFixed(0)}%`,
      report.falsePasses.length > 0 ? `FALSE PASSES: ${report.falsePasses.join(', ')}` : '',
      report.falseAlarms.length > 0 ? `FALSE ALARMS: ${report.falseAlarms.join(', ')}` : '',
      report.passed ? 'Verifier behaved correctly on every case.' : 'Verifier failed its own self-test.',
    ].filter(Boolean);

    return {
      ok: report.passed,
      message: lines.join('\n'),
      data: report,
      error: report.passed ? undefined : 'SABOTAGE_FAILED',
    };
  } catch (error) {
    return { ok: false, message: String((error as Error).message ?? error), error: 'SABOTAGE_FAILED' };
  }
}
