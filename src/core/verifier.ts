/**
 * Deterministic rule verifier.
 *
 * Each invariant kind has exactly one evaluator. Evaluators are pure functions of
 * (invariant, proposal, context) and return a verdict with evidence strings that a
 * human can re-derive by hand. No model, no randomness, no wall clock: the same three
 * inputs always produce the same report, which is what makes the receipt chain and the
 * sabotage harness meaningful.
 */

import { matchesAny, touchedPaths } from './glob';
import { hashCanonical } from './hash';
import { severityRank } from './compiler';
import { normalizeProposal, proposalFingerprint } from './proposal';
import type {
  ChangeProposal,
  CheckResult,
  CheckVerdict,
  CompileResult,
  ContextOverrides,
  ForbiddenDependencySpec,
  ForbiddenPatternSpec,
  GoalAlignmentSpec,
  Invariant,
  InvariantKind,
  OwnershipApprovalSpec,
  RequiredArtifactSpec,
  RequiredLinkSpec,
  ScopeBoundarySpec,
  SiteSnapshot,
  VerificationCounts,
  VerificationReport,
  OverallVerdict,
} from './types';

export interface VerifyOptions {
  now?: string;
  overrides?: ContextOverrides;
}

interface EvalContext {
  snapshot: SiteSnapshot;
  proposal: ChangeProposal;
  compiled: CompileResult;
  now: string;
  overrides: ContextOverrides;
}

function pageReview(ctx: EvalContext, pageId: string): string | undefined {
  const override = ctx.overrides.pageReview?.find((p) => p.pageId === pageId);
  if (override) return override.reviewedAt;
  const compiled = ctx.compiled.pages.find((p) => p.pageId === pageId);
  if (compiled) return compiled.effectiveReviewAt;
  const owner = ctx.snapshot.twg.pageOwners.find((o) => o.pageId === pageId);
  return owner?.reviewedAt;
}

function issueStatus(ctx: EvalContext, issueKey: string): string | undefined {
  const override = ctx.overrides.issueStatus?.find((i) => i.issueKey === issueKey);
  if (override) return override.status;
  return ctx.snapshot.jira.issues.find((i) => i.key === issueKey)?.status;
}

/**
 * The portable "is this ticket finished?" fact.
 *
 * A prerequisite rule that matches status *names* only works on an English, unmodified workflow:
 * a Swedish site says "Klar", a team can rename "Done" to "Shipped", and both are still
 * `statusCategory.key === 'done'`. `undefined` means the context genuinely does not know, which
 * must not be read as "done".
 */
function issueIsDone(ctx: EvalContext, issueKey: string, allowed: string[]): boolean {
  const override = ctx.overrides.issueStatus?.find((i) => i.issueKey === issueKey);
  const issue = ctx.snapshot.jira.issues.find((i) => i.key === issueKey);
  const status = override?.status ?? issue?.status;
  if (status === undefined) return false;
  if (allowed.includes(status)) return true;
  // An override replaces the status outright, so it also replaces the category: a test that
  // reopens a prerequisite must not be rescued by the snapshot's stale `done`.
  return override ? false : issue?.statusCategory === 'done';
}

function goalStatus(ctx: EvalContext, goalId: string): string | undefined {
  const override = ctx.overrides.goalStatus?.find((g) => g.goalId === goalId);
  if (override) return override.status;
  return ctx.snapshot.twg.goals.find((g) => g.id === goalId)?.status;
}

const pass = (reason: string, evidence: string[] = []): { verdict: CheckVerdict; reason: string; evidence: string[] } => ({
  verdict: 'pass',
  reason,
  evidence,
});

const fail = (reason: string, evidence: string[] = []): { verdict: CheckVerdict; reason: string; evidence: string[] } => ({
  verdict: 'fail',
  reason,
  evidence,
});

const skip = (reason: string, evidence: string[] = []): { verdict: CheckVerdict; reason: string; evidence: string[] } => ({
  verdict: 'skipped',
  reason,
  evidence,
});

/* ------------------------------------------------------------------ */
/* Evaluators                                                          */
/* ------------------------------------------------------------------ */

function evalForbiddenPattern(inv: Invariant, ctx: EvalContext) {
  const spec = inv.spec as ForbiddenPatternSpec;
  const scoped = ctx.proposal.changedFiles.filter((f) => matchesAny(f.path, spec.paths));
  if (scoped.length === 0) {
    return skip(`No changed file matches ${spec.paths.join(', ')}.`, [
      `changed: ${ctx.proposal.changedFiles.map((f) => f.path).join(', ') || '(none)'}`,
    ]);
  }
  const hits: string[] = [];
  for (const file of scoped) {
    file.addedLines.forEach((line, index) => {
      for (const pattern of spec.patterns) {
        let re: RegExp;
        try {
          re = new RegExp(pattern);
        } catch {
          continue;
        }
        if (!re.test(line)) continue;
        hits.push(`${file.path}:+${index + 1} matches /${pattern}/ :: ${line.trim().slice(0, 140)}`);
      }
    });
  }
  if (hits.length === 0) {
    return pass(
      `${scoped.length} changed file(s) in scope, none introduced a forbidden pattern.`,
      scoped.map((f) => `${f.path}: ${f.addedLines.length} added line(s)`),
    );
  }
  return fail(
    `${hits.length} forbidden construct(s) introduced in ${new Set(hits.map((h) => h.split(':')[0])).size} file(s).`,
    hits,
  );
}

function evalForbiddenDependency(inv: Invariant, ctx: EvalContext) {
  const spec = inv.spec as ForbiddenDependencySpec;
  const candidates = ctx.proposal.addedDependencies.filter(
    (d) => spec.includeDevScope || d.scope === 'runtime',
  );
  if (candidates.length === 0) {
    return skip('No dependency additions in scope.', [
      `additions: ${ctx.proposal.addedDependencies.length}`,
    ]);
  }
  const denied = new Set(spec.deny.map((d) => d.name.toLowerCase()));
  const hits = candidates.filter((d) => denied.has(d.name.toLowerCase()));
  if (hits.length === 0) {
    return pass(`${candidates.length} dependency addition(s) checked, none denied.`, [
      `additions: ${candidates.map((d) => `${d.name}@${d.version}`).join(', ')}`,
    ]);
  }
  return fail(
    `${hits.length} denied dependency addition(s): ${hits.map((h) => h.name).join(', ')}.`,
    hits.map((h) => {
      const rule = spec.deny.find((d) => d.name.toLowerCase() === h.name.toLowerCase());
      return `${h.name}@${h.version} (${h.scope}) — ${rule?.reason ?? 'denied by policy'}`;
    }),
  );
}

function evalRequiredLink(inv: Invariant, ctx: EvalContext) {
  const spec = inv.spec as RequiredLinkSpec;
  const target = ctx.proposal.issueKey;
  const declared = ctx.proposal.linkedIssues.includes(spec.issueKey);
  const status = issueStatus(ctx, spec.issueKey);
  const allowed = spec.requireStatus ?? ['Done', 'Closed', 'Resolved'];
  const statusOk = issueIsDone(ctx, spec.issueKey, allowed);

  if (!statusOk) {
    return fail(
      `Prerequisite ${spec.issueKey} is '${status ?? 'unknown'}'; requires one of ${allowed.join(', ')} ` +
        'or any status in Jira\'s Done category.',
      [`prerequisite: ${spec.issueKey}`, `status: ${status ?? 'unknown'}`],
    );
  }
  if (!declared) {
    return fail(
      `Prerequisite ${spec.issueKey} is closed but ${target} never declares the link, so the dependency is not traceable.`,
      [`expected link: ${target} -> ${spec.issueKey}`, `proposal.linkedIssues: ${ctx.proposal.linkedIssues.join(', ') || '(none)'}`],
    );
  }
  return pass(
    `Prerequisite ${spec.issueKey} is '${status}' and declared on ${target}.`,
    [`${target} -> ${spec.issueKey} (${status})`],
  );
}

function evalDocFreshness(inv: Invariant, ctx: EvalContext) {
  const spec = inv.spec as { pageId: string; maxAgeDays: number; whenPathsTouch: string[]; useTeamReview: boolean };
  const paths = ctx.proposal.changedFiles.map((f) => f.path);
  const inScope = touchedPaths(spec.whenPathsTouch, paths);
  if (spec.whenPathsTouch.length > 0 && inScope.length === 0) {
    return skip(`Change does not touch ${spec.whenPathsTouch.join(', ')}.`, []);
  }
  const reviewedAt = pageReview(ctx, spec.pageId);
  if (!reviewedAt) {
    return fail(`No review timestamp is available for page ${spec.pageId}.`, [
      `pageId: ${spec.pageId}`,
    ]);
  }
  const ageDays = (Date.parse(ctx.now) - Date.parse(reviewedAt)) / 86_400_000;
  if (Number.isNaN(ageDays)) {
    return fail(`Review timestamp for ${spec.pageId} is not a valid instant.`, [reviewedAt]);
  }
  const where = inScope.length > 0 ? inScope.join(', ') : '(all paths)';
  if (ageDays > spec.maxAgeDays) {
    return fail(
      `Governing doc ${spec.pageId} was last reviewed ${ageDays.toFixed(1)}d ago (limit ${spec.maxAgeDays}d); change touches ${where}.`,
      [`reviewedAt: ${reviewedAt}`, `now: ${ctx.now}`, `age: ${ageDays.toFixed(2)}d`],
    );
  }
  return pass(
    `Governing doc ${spec.pageId} reviewed ${ageDays.toFixed(1)}d ago (limit ${spec.maxAgeDays}d).`,
    [`reviewedAt: ${reviewedAt}`, `age: ${ageDays.toFixed(2)}d`],
  );
}

function evalGoalAlignment(inv: Invariant, ctx: EvalContext) {
  const spec = inv.spec as GoalAlignmentSpec;
  const status = goalStatus(ctx, spec.goalId);
  if (!status) {
    return fail(`Goal ${spec.goalId} is not reachable in Teamwork Graph.`, []);
  }
  const goal = ctx.snapshot.twg.goals.find((g) => g.id === spec.goalId);
  const evidence = [`goal: ${spec.goalId}`, `status: ${status}`];

  if (!spec.allowedGoalStatuses.includes(status)) {
    return fail(
      `Goal "${goal?.name ?? spec.goalId}" is '${status}', outside allowed ${spec.allowedGoalStatuses.join(', ')}.`,
      evidence,
    );
  }
  if (status === 'at-risk' && spec.requireRollbackWhenAtRisk) {
    const rollback = ctx.proposal.artifacts.rollbackPlan;
    const touches = touchedPaths(spec.whenPathsTouch, ctx.proposal.changedFiles.map((f) => f.path));
    if (spec.whenPathsTouch.length > 0 && touches.length === 0) {
      return skip(`At-risk goal but change does not touch ${spec.whenPathsTouch.join(', ')}.`, evidence);
    }
    if (!rollback || rollback.trim().length === 0) {
      return fail(
        `Goal "${goal?.name ?? spec.goalId}" is at-risk and the change has no rollback plan.`,
        [...evidence, 'artifacts.rollbackPlan: (empty)'],
      );
    }
    return pass(
      `At-risk goal has a recorded rollback plan (${rollback.trim().slice(0, 80)}).`,
      [...evidence, `rollback: ${rollback.trim().slice(0, 80)}`],
    );
  }
  return pass(`Goal "${goal?.name ?? spec.goalId}" is '${status}', which is allowed.`, evidence);
}

function evalChecklistCoverage(inv: Invariant, ctx: EvalContext) {
  const spec = inv.spec as { pageId: string; requireAll: boolean };
  const source = ctx.compiled.checklist.find((c) => c.pageId === spec.pageId);
  if (!source || source.items.length === 0) {
    return fail(
      `Page ${spec.pageId} declares a review checklist invariant but no structured task list was compiled.`,
      [`checklistSources: ${ctx.compiled.checklist.map((c) => c.pageId).join(', ') || '(none)'}`],
    );
  }
  const proposalItems = new Map(ctx.proposal.checklist.map((i) => [i.id, i.checked]));
  const missing: string[] = [];
  const unchecked: string[] = [];
  for (const item of source.items) {
    const state = proposalItems.get(item.id);
    if (state === undefined) missing.push(`${item.id}: ${item.text}`);
    else if (!state) unchecked.push(`${item.id}: ${item.text}`);
  }
  if (missing.length > 0) {
    return fail(
      `${missing.length}/${source.items.length} review item(s) were never attested for ${source.pageTitle}.`,
      missing,
    );
  }
  if (spec.requireAll && unchecked.length > 0) {
    return fail(
      `${unchecked.length}/${source.items.length} review item(s) still open on ${source.pageTitle}.`,
      unchecked,
    );
  }
  return pass(`All ${source.items.length} review item(s) on ${source.pageTitle} are attested and complete.`, [
    source.items.map((i) => `${i.id}:done`).join(', '),
  ]);
}

function evalRequiredArtifact(inv: Invariant, ctx: EvalContext) {
  const spec = inv.spec as RequiredArtifactSpec;
  const paths = ctx.proposal.changedFiles.map((f) => f.path);
  const inScope = touchedPaths(spec.whenPathsTouch, paths);
  if (spec.whenPathsTouch.length > 0 && inScope.length === 0) {
    return skip(`Change does not touch ${spec.whenPathsTouch.join(', ')}.`, []);
  }
  const list = spec.artifact === 'migration'
    ? ctx.proposal.artifacts.migrations
    : spec.artifact === 'runbook'
      ? (ctx.proposal.artifacts.runbook ? [ctx.proposal.artifacts.runbook] : [])
      : (ctx.proposal.artifacts.rollbackPlan ? [ctx.proposal.artifacts.rollbackPlan] : []);

  const where = inScope.length > 0 ? inScope.join(', ') : '(all paths)';
  if (list.length === 0) {
    return fail(`Change touches ${where} but declares no ${spec.artifact}.`, [
      `artifact: ${spec.artifact}`,
      `touched: ${where}`,
    ]);
  }
  return pass(`${spec.artifact} declared for change touching ${where}.`, list.map(String));
}

function evalOwnershipApproval(inv: Invariant, ctx: EvalContext) {
  const spec = inv.spec as OwnershipApprovalSpec;
  const paths = ctx.proposal.changedFiles.map((f) => f.path);
  const inScope = touchedPaths(spec.whenPathsTouch, paths);
  if (spec.whenPathsTouch.length > 0 && inScope.length === 0) {
    return skip(`Change does not touch ${spec.whenPathsTouch.join(', ')}.`, []);
  }
  const approvals = ctx.proposal.approvals.filter((a) => a.teamId === spec.teamId);
  if (approvals.length === 0) {
    const team = ctx.snapshot.twg.teams.find((t) => t.id === spec.teamId);
    return fail(`No approval recorded from ${team?.name ?? spec.teamId}.`, [
      `teamId: ${spec.teamId}`,
      `approvals: ${ctx.proposal.approvals.map((a) => a.teamId).join(', ') || '(none)'}`,
    ]);
  }
  const newest = approvals.reduce((a, b) =>
    Date.parse(b.approvedAt) > Date.parse(a.approvedAt) ? b : a,
  );
  const ageDays = (Date.parse(ctx.now) - Date.parse(newest.approvedAt)) / 86_400_000;
  const team = ctx.snapshot.twg.teams.find((t) => t.id === spec.teamId);
  if (!Number.isFinite(ageDays)) {
    return fail(`Approval timestamp from ${spec.teamId} is not a valid instant.`, [newest.approvedAt]);
  }
  if (ageDays > spec.maxAgeDays) {
    return fail(
      `Approval from ${team?.name ?? spec.teamId} is ${ageDays.toFixed(1)}d old (limit ${spec.maxAgeDays}d).`,
      [`approvedAt: ${newest.approvedAt}`, `reviewer: ${newest.reviewer}`],
    );
  }
  return pass(
    `${team?.name ?? spec.teamId} approved ${ageDays.toFixed(1)}d ago by ${newest.reviewer} (limit ${spec.maxAgeDays}d).`,
    [`approvedAt: ${newest.approvedAt}`],
  );
}

function evalScopeBoundary(inv: Invariant, ctx: EvalContext) {
  const spec = inv.spec as ScopeBoundarySpec;
  const paths = ctx.proposal.changedFiles.map((f) => f.path);
  const denied = paths.filter((p) => matchesAny(p, spec.denyPaths));
  if (denied.length > 0) {
    return fail(`${denied.length} change(s) cross an explicitly denied path.`, denied);
  }
  const allowedFiles = new Set(spec.allowedFiles ?? []);
  const outside = paths.filter(
    (p) => !matchesAny(p, spec.allowedPrefixes) && !allowedFiles.has(p),
  );
  if (outside.length > 0) {
    return fail(
      `${outside.length} change(s) fall outside the allowed prefixes ${spec.allowedPrefixes.join(', ')}.`,
      outside,
    );
  }
  return pass(`${paths.length} changed path(s) all inside the declared boundary.`, paths);
}

type Evaluator = (inv: Invariant, ctx: EvalContext) => {
  verdict: CheckVerdict;
  reason: string;
  evidence: string[];
};

const EVALUATORS: Record<InvariantKind, Evaluator> = {
  'forbidden-pattern': evalForbiddenPattern,
  'forbidden-dependency': evalForbiddenDependency,
  'required-link': evalRequiredLink,
  'doc-freshness': evalDocFreshness,
  'goal-alignment': evalGoalAlignment,
  'checklist-coverage': evalChecklistCoverage,
  'required-artifact': evalRequiredArtifact,
  'ownership-approval': evalOwnershipApproval,
  'scope-boundary': evalScopeBoundary,
};

export function getEvaluator(kind: InvariantKind): Evaluator {
  return EVALUATORS[kind];
}

/* ------------------------------------------------------------------ */
/* Report assembly                                                     */
/* ------------------------------------------------------------------ */

export function invariantSetHash(compiled: CompileResult): string {
  return hashCanonical(
    compiled.invariants.filter((i) => i.status === 'active').map((i) => ({ id: i.id, hash: i.hash })),
  );
}

export function evaluate(
  invariant: Invariant,
  ctx: EvalContext,
): CheckResult {
  const evaluator = EVALUATORS[invariant.kind];
  let outcome: { verdict: CheckVerdict; reason: string; evidence: string[] };
  try {
    outcome = evaluator(invariant, ctx);
  } catch (error) {
    outcome = {
      verdict: 'warn',
      reason: `Evaluator for ${invariant.kind} could not complete: ${
        error instanceof Error ? error.message : String(error)
      }`,
      evidence: [],
    };
  }
  return {
    invariantId: invariant.id,
    kind: invariant.kind,
    title: invariant.title,
    severity: invariant.severity,
    verdict: outcome.verdict,
    reason: outcome.reason,
    evidence: outcome.evidence,
    citation: invariant.source,
  };
}

export function summarize(checks: CheckResult[]): {
  verdict: OverallVerdict;
  counts: VerificationCounts;
} {
  const counts: VerificationCounts = {
    active: checks.length,
    passed: 0,
    failed: 0,
    warned: 0,
    skipped: 0,
    blockersFailed: 0,
  };
  for (const check of checks) {
    if (check.verdict === 'pass') counts.passed += 1;
    else if (check.verdict === 'fail') {
      counts.failed += 1;
      if (check.severity === 'blocker') counts.blockersFailed += 1;
    } else if (check.verdict === 'warn') counts.warned += 1;
    else counts.skipped += 1;
  }
  const verdict: OverallVerdict =
    counts.failed > 0 ? 'FAIL' : counts.warned > 0 ? 'WARN' : 'PASS';
  return { verdict, counts };
}

export function verifyChange(
  compiled: CompileResult,
  proposal: ChangeProposal,
  snapshot: SiteSnapshot,
  options: VerifyOptions = {},
): VerificationReport {
  const now = options.now ?? snapshot.now;
  // Normalise at the boundary: evaluators emit evidence in proposal order, so an unnormalised
  // payload would make the same change produce different-looking reports.
  const normalized = normalizeProposal(proposal);
  const ctx: EvalContext = {
    snapshot,
    proposal: normalized,
    compiled,
    now,
    overrides: options.overrides ?? {},
  };

  const checks = compiled.invariants
    .filter((i) => i.status === 'active')
    .map((inv) => evaluate(inv, ctx));

  const { verdict, counts } = summarize(checks);
  const warnings: string[] = [];

  if (compiled.invariants.length === 0) {
    warnings.push(
      'No active invariants govern this issue. A PASS here means "nothing was checked", not "the change is safe".',
    );
  }
  for (const diagnostic of compiled.diagnostics) {
    if (diagnostic.level === 'error') warnings.push(`${diagnostic.code}: ${diagnostic.message}`);
  }
  if (normalized.changedFiles.length === 0) {
    warnings.push('The proposal contains no changed files, so path-scoped rules could not fire.');
  }
  if (normalized.issueKey !== compiled.issueKey) {
    warnings.push(
      `Proposal targets ${normalized.issueKey} but the compiled context is for ${compiled.issueKey}.`,
    );
  }

  return {
    issueKey: compiled.issueKey,
    verdict,
    counts,
    checks,
    invariantSetHash: invariantSetHash(compiled),
    contextFingerprint: compiled.fingerprint,
    proposalFingerprint: proposalFingerprint(normalized),
    evaluatedAt: now,
    warnings,
  };
}

/** Highest-severity failure first, then by invariant id: stable for snapshot tests. */
export function rankChecks(checks: CheckResult[]): CheckResult[] {
  const verdictRank: Record<CheckVerdict, number> = { fail: 0, warn: 1, skipped: 2, pass: 3 };
  return [...checks].sort((a, b) => {
    if (a.verdict !== b.verdict) return verdictRank[a.verdict] - verdictRank[b.verdict];
    if (a.severity !== b.severity) return severityRank(b.severity) - severityRank(a.severity);
    return a.invariantId < b.invariantId ? -1 : 1;
  });
}

export function failedCheckIds(report: VerificationReport): string[] {
  return report.checks.filter((c) => c.verdict === 'fail').map((c) => c.invariantId).sort();
}

export function oneLineSummary(report: VerificationReport): string {
  const { counts } = report;
  return `${report.verdict} · ${counts.passed}/${counts.active} pass · ${counts.failed} fail · ${counts.skipped} skipped`;
}

export type { EvalContext };
