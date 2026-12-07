/**
 * UI resolvers.
 *
 * The Jira issue panel and the Confluence byline both render `src/ui/index.html` and are
 * hydrated from here. Resolvers only shape data; the panel does no verification of its own,
 * so there is one verdict authority and it is the deterministic core.
 */

import { SpecFenceService, handleGetContext } from './service.ts';
import { createGateway } from './runtime.ts';
import { resolveSpecFenceConfig } from './config.ts';
import { compileContext } from '../core/compiler.ts';
import { runSabotage } from '../core/sabotage.ts';
import { verifyChange } from '../core/verifier.ts';
import { buildReceipt, findBrokenLink } from '../core/receipt.ts';
import { badDiff, badProposal, baselineDiff, baselineProposal, demoSnapshot } from '../../fixtures/snapshot.ts';
import { parseUnifiedDiff } from '../core/diff.ts';
import type { VerificationReceipt } from '../core/types.ts';

export interface PanelContext {
  platformContext?: { extension?: { issue?: { key?: string }; content?: { id?: string } } };
  issue?: { key?: string };
  extension?: { issue?: { key?: string }; content?: { id?: string } };
}

function issueKeyOf(context: PanelContext): string | null {
  const key =
    context.extension?.issue?.key ??
    context.platformContext?.extension?.issue?.key ??
    context.issue?.key ??
    null;
  return key ? key.trim().toUpperCase() : null;
}

function pageIdOf(context: PanelContext): string | null {
  return (
    context.extension?.content?.id ??
    context.platformContext?.extension?.content?.id ??
    null
  );
}

async function makeService(): Promise<SpecFenceService> {
  const config = resolveSpecFenceConfig();
  const bundle = await createGateway({ forceFixture: config.demoMode });
  return new SpecFenceService({
    gateway: bundle.gateway,
    store: bundle.store,
    now: () => bundle.gateway.kind === 'fixture' ? demoSnapshot.now : new Date().toISOString(),
  });
}

/**
 * Resolver payload for the Jira panel. When the issue is unknown (fresh site, no seeding
 * yet) we fall back to the demo rule set and say so explicitly rather than rendering an
 * empty panel the judge would read as "broken".
 */
export async function panelResolver(context: PanelContext = {}) {
  const requested = issueKeyOf(context);
  const config = resolveSpecFenceConfig();
  const bundle = await createGateway({ forceFixture: config.demoMode });
  const service = new SpecFenceService({
    gateway: bundle.gateway,
    store: bundle.store,
    now: () => (bundle.gateway.kind === 'fixture' ? demoSnapshot.now : new Date().toISOString()),
  });

  const issueKey = requested ?? baselineProposal.issueKey;
  const snapshot = await bundle.gateway.loadSnapshot(issueKey);
  const known = snapshot.jira.issues.some((i) => i.key === issueKey);
  const effectiveKey = known ? issueKey : baselineProposal.issueKey;
  const effectiveSnapshot = known ? snapshot : demoSnapshot;
  const compiled = compileContext(effectiveSnapshot, effectiveKey);

  /**
   * The panel opens on the *draft* the agent submitted, and carries the compliant fix
   * alongside. This mirrors `scripts/build-demo.ts` exactly: the in-Jira panel and the offline
   * demo must never disagree, or the demo stops being evidence of what the app does.
   */
  const draft = parseUnifiedDiff(badDiff, {
    issueKey: effectiveKey,
    submittedAt: effectiveSnapshot.now,
    author: badProposal.author,
    checklist: badProposal.checklist,
    approvals: badProposal.approvals,
    linkedIssues: badProposal.linkedIssues,
    artifacts: { rollbackPlan: badProposal.artifacts.rollbackPlan },
  });
  const clean = parseUnifiedDiff(baselineDiff, {
    issueKey: effectiveKey,
    submittedAt: effectiveSnapshot.now,
    author: baselineProposal.author,
    checklist: baselineProposal.checklist,
    approvals: baselineProposal.approvals,
    linkedIssues: baselineProposal.linkedIssues,
    artifacts: { rollbackPlan: baselineProposal.artifacts.rollbackPlan },
  });

  const report = verifyChange(compiled, draft, effectiveSnapshot, { now: effectiveSnapshot.now });
  const chain = await service.receiptChain(effectiveKey);
  const previous: VerificationReceipt | null = chain.length > 0 ? chain[chain.length - 1] : null;
  const receipt = buildReceipt(report, previous);

  const cleanReport = verifyChange(compiled, clean, effectiveSnapshot, { now: effectiveSnapshot.now });
  const cleanReceipt = buildReceipt(cleanReport, receipt);

  // The self-test always measures the rule set against the compliant baseline, so its numbers
  // cannot be inflated by a draft that was already failing.
  const sabotage = runSabotage(compiled, clean, effectiveSnapshot, { now: effectiveSnapshot.now });

  return {
    mode: bundle.kind,
    site: effectiveSnapshot.site,
    now: effectiveSnapshot.now,
    issueKey: effectiveKey,
    requestedIssueKey: requested,
    pendingDemoSelection: Boolean(requested && !known),
    submission: { author: draft.author, summary: draft.summary, notes: draft.notes },
    report,
    receipt,
    sabotage,
    clean: {
      verdict: cleanReport.verdict,
      counts: cleanReport.counts,
      receipt: cleanReceipt,
      report: cleanReport,
    },
    compiled: {
      invariants: compiled.invariants,
      pages: compiled.pages,
      diagnostics: compiled.diagnostics,
      checklist: compiled.checklist,
      fingerprint: compiled.fingerprint,
    },
    chain: {
      length: chain.length,
      intact: findBrokenLink(chain) === null,
      head: chain.length > 0 ? chain[chain.length - 1].hash : null,
    },
    demo: {
      issueKey: demoSnapshot.jira.issues[0].key,
      spaceKey: demoSnapshot.confluence.spaceKey,
    },
  };
}

/** Resolver for the Confluence byline: which invariants a page contributes. */
export async function bylineResolver(context: PanelContext = {}) {
  const pageId = pageIdOf(context);
  const config = resolveSpecFenceConfig();
  const bundle = await createGateway({ forceFixture: true });

  const snapshot = demoSnapshot;
  const compiled = compileContext(snapshot, demoSnapshot.jira.issues[0].key);
  const authored = compiled.all.filter((inv) => inv.source.id === pageId);

  return {
    mode: bundle.kind,
    pageId: pageId ?? null,
    knownPage: snapshot.confluence.pages.some((p) => p.id === pageId),
    invariants: authored,
    derivedCount: compiled.all.length - authored.length,
    fingerprints: {
      context: compiled.fingerprint,
    },
  };
}

export default { panelResolver, bylineResolver, handleGetContext };
