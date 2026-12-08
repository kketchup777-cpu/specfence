/**
 * Forge action handlers for `modules.action`.
 *
 * Every function here is a named export because a Forge `function` module resolves exactly one
 * `module.exportName` pair. The previous version exported an object literal and pointed seven
 * manifest handlers at the same file with a property path, which `forge lint` cannot resolve.
 *
 * The manifest schema and the handler behaviour must agree: a tool whose declared inputs cannot
 * reach its handler always errors, which reads as a broken app rather than a missing feature.
 *   - `verify-change-invariants` is declared read-only (GET) and now *is* read-only: it calls
 *     `evaluate`, which never writes. Receipts are created only by `record-verification-receipt`.
 *   - `run-sabotage-check` no longer requires a diff: it falls back to the newest stored
 *     submission for the issue, and explains itself when there is none.
 *   - `verify-change-invariants` accepts `approvals`, which `get-decision-context` already told
 *     agents to send.
 *   - `record-verification-receipt` actually persists and (best effort) comments on the issue.
 */

import { asUser, route } from '@forge/api';

import { assertKey, assertRoute } from './routes';
import { resolveSiteIdentity } from './identity';

import { compileContext } from '../core/compiler';
import { receiptMarkdown } from '../core/receipt';
import { runSabotage } from '../core/sabotage';
import type { ActionResponse } from './gateway';
import { attestationsRequired, handleGetContext, SpecFenceService } from './service';
import { createGateway } from './runtime';
import { seedSampleWorkspace } from './onboarding';
import { readConsumerCache, consumerHandler as runConsumer } from './consumer';

export interface ActionContext {
  accountId?: string;
  cloudId?: string;
  siteId?: string;
  /** Rovo agent and MCP tool invocations carry this instead of `cloudId`. */
  installContext?: string;
  siteUrl?: string;
  extension?: { issue?: { key?: string } };
}

export interface ActionPayload {
  issueKey?: string;
  diff?: string;
  rollbackPlan?: string;
  checklist?: string;
  linkedIssues?: string;
  approvals?: string;
  spaceKey?: string;
  projectKey?: string;
  /** Some action payload shapes nest the invocation context. */
  context?: { cloudId?: string; siteId?: string; installContext?: string };
}

function issueKeyOf(payload: ActionPayload, context: ActionContext): string {
  return (
    payload.issueKey ??
    context.extension?.issue?.key ??
    ''
  ).trim().toUpperCase();
}

/**
 * Test seam, mirroring `resolvers.ts`.
 *
 * The action handlers normally build a live runtime from Forge. The offline harness drives the
 * same handler functions with a fixture-backed service, so the *handler logic* (schema handling,
 * error mapping, message shape) is what gets tested rather than a re-implementation of it.
 * Nothing sets this inside Forge.
 */
let serviceOverride: ((context: ActionContext) => Promise<SpecFenceService>) | null = null;

export function __setServiceFactoryForTests(
  factory: ((context: ActionContext) => Promise<SpecFenceService>) | null,
): void {
  serviceOverride = factory;
}

/** Fixture-backed service for the offline harness. */
export function fixtureService(context: ActionContext = {}): SpecFenceService {
  const { FixtureGateway } = require('./fixture-gateway') as typeof import('./fixture-gateway');
  const { MemoryStore } = require('./receipt-store') as typeof import('./receipt-store');
  return new SpecFenceService({
    gateway: new FixtureGateway(),
    store: new MemoryStore(),
    now: () => '2026-12-08T14:00:00.000Z',
  }) as SpecFenceService;
}

async function serviceFor(
  context: ActionContext,
  now?: string,
  payload?: ActionPayload,
): Promise<SpecFenceService> {
  if (serviceOverride) return serviceOverride(context);
  // Read the site identity from every shape Forge sends. A Rovo agent or MCP client usually
  // arrives with only `installContext`, and demanding `cloudId` is what made the live agent
  // return SERVICE_UNAVAILABLE on a site whose Jira reads worked fine.
  const site = resolveSiteIdentity(context, payload);
  const runtime = await createGateway({ mode: 'live', cloudId: site.cloudId });
  return new SpecFenceService({
    gateway: runtime.gateway,
    store: runtime.store,
    now: () => now ?? new Date().toISOString(),
  });
}

/* ------------------------------------------------------------------ */
/* get-decision-context                                               */
/* ------------------------------------------------------------------ */

export async function getContext(payload: ActionPayload = {}, context: ActionContext = {}): Promise<ActionResponse> {
  try {
    const service = await serviceFor(context, undefined, payload);
    return await handleGetContext(service, {
      issueKey: issueKeyOf(payload, context),
      accountId: context.accountId ?? '',
    });
  } catch (error) {
    return { ok: false, message: (error as Error).message, error: 'SERVICE_UNAVAILABLE' };
  }
}

/* ------------------------------------------------------------------ */
/* verify-change-invariants (read-only)                               */
/* ------------------------------------------------------------------ */

export async function verifyChangeAction(
  payload: ActionPayload = {},
  context: ActionContext = {},
): Promise<ActionResponse> {
  const issueKey = issueKeyOf(payload, context);
  if (!issueKey) return { ok: false, message: 'issueKey is required.', error: 'NO_ISSUE' };
  if (!payload.diff || payload.diff.trim() === '') {
    return { ok: false, message: 'diff is required (paste the output of `git diff`).', error: 'DIFF_REQUIRED' };
  }

  try {
    const service = await serviceFor(context, undefined, payload);
    // evaluate(), not verify(): this tool is declared GET and must not write a receipt.
    const { report, compiled } = await service.evaluate({
      issueKey,
      diff: payload.diff,
      rollbackPlan: payload.rollbackPlan,
      checklist: payload.checklist,
      linkedIssues: payload.linkedIssues,
      approvals: payload.approvals,
      author: context.accountId ? `forge-user:${context.accountId}` : 'unknown-agent',
    });

    const failures = report.checks.filter((c) => c.verdict === 'fail');
    const lines = [
      `${report.verdict}: ${report.counts.passed}/${report.counts.active} invariant(s) passed for ${issueKey}.`,
      failures.length > 0 ? 'Blocking findings:' : '',
      ...failures.map(
        (c) => `- ${c.invariantId} (${c.severity}): ${c.reason} — via ${c.citation.title}`,
      ),
      'This tool is read-only. Call record-verification-receipt to store the verdict.',
    ].filter(Boolean);

    return {
      ok: report.verdict !== 'FAIL',
      message: lines.join('\n'),
      data: {
        verdict: report.verdict,
        counts: report.counts,
        invariantSetHash: report.invariantSetHash,
        proposalFingerprint: report.proposalFingerprint,
        requiredAttestations: attestationsRequired(compiled),
        checks: report.checks.map((c) => ({
          invariantId: c.invariantId,
          verdict: c.verdict,
          severity: c.severity,
          reason: c.reason,
          evidence: c.evidence,
          citation: c.citation,
        })),
        warnings: report.warnings,
      },
    };
  } catch (error) {
    return { ok: false, message: (error as Error).message, error: 'VERIFY_FAILED' };
  }
}

/* ------------------------------------------------------------------ */
/* run-sabotage-check (diff optional)                                 */
/* ------------------------------------------------------------------ */

export async function sabotageCheck(
  payload: ActionPayload = {},
  context: ActionContext = {},
): Promise<ActionResponse> {
  const issueKey = issueKeyOf(payload, context);
  if (!issueKey) return { ok: false, message: 'issueKey is required.', error: 'NO_ISSUE' };

  try {
    const service = await serviceFor(context, undefined, payload);
    const snapshot = await service.loadSnapshot(issueKey);
    const compiled = compileContext(snapshot, issueKey);

    if (compiled.invariants.length === 0) {
      return {
        ok: false,
        message: `No rules govern ${issueKey}, so there is nothing to self-test. Link an ADR page first.`,
        error: 'NO_INVARIANTS',
      };
    }

    // Baseline: an explicit diff if given, else the newest stored submission for this issue.
    let proposalSource = 'request';
    let proposal = null;

    if (payload.diff && payload.diff.trim() !== '') {
      const evaluated = await service.evaluate({
        issueKey,
        diff: payload.diff,
        rollbackPlan: payload.rollbackPlan,
        checklist: payload.checklist,
        linkedIssues: payload.linkedIssues,
        approvals: payload.approvals,
      });
      proposal = evaluated.proposal;
    } else {
      const chain = await service.store.chain(issueKey);
      const stored = await Promise.all(
        chain.map(async (receipt) => service.store.report(issueKey, receipt.receiptId)),
      );
      const entry = [...stored].reverse().find((s) => s !== null);
      if (!entry) {
        return {
          ok: false,
          message:
            `No diff supplied and no change has been recorded for ${issueKey} yet. ` +
            'Pass `diff`, or record one submission first with record-verification-receipt.',
          error: 'DIFF_REQUIRED',
        };
      }
      proposal = entry.proposal;
      proposalSource = `stored submission ${entry.receiptId}`;
    }

    const report = runSabotage(compiled, proposal, snapshot, { now: new Date().toISOString() });
    const lines = [
      `Sabotage self-test: ${report.violationsDetected}/${report.violations} injected violations caught (${(report.detectionRate * 100).toFixed(0)}%).`,
      `Baseline: ${proposalSource}.`,
      `Controls: ${report.controlsClean}/${report.controls} clean · rule coverage ${(report.coverage * 100).toFixed(0)}%`,
      report.falsePasses.length > 0 ? `FALSE PASSES: ${report.falsePasses.join(', ')}` : '',
      report.passed ? 'Verifier behaved correctly on every case.' : 'Verifier failed its own self-test.',
    ].filter(Boolean);

    return {
      ok: report.passed,
      message: lines.join('\n'),
      data: report,
      error: report.passed ? undefined : 'SABOTAGE_FAILED',
    };
  } catch (error) {
    return { ok: false, message: (error as Error).message, error: 'SABOTAGE_FAILED' };
  }
}

/* ------------------------------------------------------------------ */
/* record-verification-receipt (writes)                               */
/* ------------------------------------------------------------------ */

export async function recordReceipt(
  payload: ActionPayload = {},
  context: ActionContext = {},
): Promise<ActionResponse> {
  const issueKey = issueKeyOf(payload, context);
  if (!issueKey) return { ok: false, message: 'issueKey is required.', error: 'NO_ISSUE' };
  if (!payload.diff || payload.diff.trim() === '') {
    return { ok: false, message: 'diff is required.', error: 'DIFF_REQUIRED' };
  }

  try {
    const service = await serviceFor(context, undefined, payload);
    const outcome = await service.verify({
      issueKey,
      diff: payload.diff,
      rollbackPlan: payload.rollbackPlan,
      checklist: payload.checklist,
      linkedIssues: payload.linkedIssues,
      approvals: payload.approvals,
      author: context.accountId ? `forge-user:${context.accountId}` : 'unknown-agent',
      source: 'rovo-action',
    });

    const markdown = receiptMarkdown(outcome.receipt);
    let commented = false;
    try {
      // `asUser()`, not the app-scoped `requestJira`: the receipt tool takes its issue key from the
      // caller, so posting as the app would let an MCP or Rovo caller write a comment onto an issue
      // they cannot see. As the user, Jira refuses the write in exactly that case.
      const res = await asUser().requestJira(
        assertRoute(route`/rest/api/3/issue/${assertKey(issueKey, 'recordReceipt')}/comment`, 'issue comment'),
        {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ body: toAdf(markdown) }),
      });
      commented = res.ok;
    } catch {
      // A comment failure must not lose the receipt: it is already stored and chained.
      commented = false;
    }

    return {
      ok: outcome.report.verdict !== 'FAIL',
      message: commented
        ? `${markdown}\n\nPosted as a comment on ${issueKey}.`
        : `${markdown}\n\nThe receipt is stored; the Jira comment could not be posted (permission or size).`,
      data: {
        receipt: outcome.receipt,
        verdict: outcome.report.verdict,
        counts: outcome.report.counts,
        commented,
      },
    };
  } catch (error) {
    return { ok: false, message: (error as Error).message, error: 'RECORD_FAILED' };
  }
}

/** Minimal ADF wrapper so a receipt renders as readable text in a Jira comment. */
function toAdf(markdown: string): unknown {
  return {
    type: 'doc',
    version: 1,
    content: [
      {
        type: 'codeBlock',
        attrs: { language: 'text' },
        content: [{ type: 'text', text: markdown }],
      },
    ],
  };
}

/* ------------------------------------------------------------------ */
/* seed-demo-workspace                                                */
/* ------------------------------------------------------------------ */

export async function seedDemo(
  payload: ActionPayload = {},
  context: ActionContext = {},
): Promise<ActionResponse> {
  if (!context.accountId) {
    return { ok: false, message: 'Seeding needs a signed-in user.', error: 'NOT_AUTHORISED' };
  }
  try {
    const site = resolveSiteIdentity(context, payload);
    const result = await seedSampleWorkspace(
      // Seeding happens on the issue the person is looking at, so that project is the target. The
      // seeder used to name `PAY` and then quietly fall back to something else when it could not
      // create it, which promised one project and delivered another.
      {
        spaceKey: payload.spaceKey,
        projectKey: payload.projectKey,
        issueKey: issueKeyOf(payload, context) || undefined,
      },
      { accountId: context.accountId, cloudId: site.cloudId ?? undefined, siteUrl: context.siteUrl },
    );
    return { ok: result.ok, message: result.message, data: result };
  } catch (error) {
    return { ok: false, message: (error as Error).message, error: 'SEED_FAILED' };
  }
}

/* ------------------------------------------------------------------ */
/* event consumer                                                     */
/* ------------------------------------------------------------------ */

/**
 * Product event handler (`avi:confluence:updated:page`, `avi:jira:updated:issue`).
 *
 * Triggers run without a user, so they cannot read Teamwork Graph. The handler therefore only
 * records that the compiled context is stale; it never pretends to have recomputed goal data.
 */
export async function consumerHandler(event: unknown, context: ActionContext = {}): Promise<ActionResponse> {
  try {
    const { kvs } = await import('@forge/kvs');
    const cache = readConsumerCache(kvs);
    const result = await runConsumer(event, cache);
    return {
      ok: true,
      message: `Recompiled ${result.refreshed.length} issue context(s).`,
      data: result,
    };
  } catch (error) {
    return { ok: false, message: (error as Error).message, error: 'CONSUMER_FAILED' };
  }
}
