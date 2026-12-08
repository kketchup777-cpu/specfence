/**
 * Forge resolvers (`@forge/resolver`) — the contract DESIGN.md §5 specifies.
 *
 * The Jira panel and the Confluence byline both reach these through `@forge/bridge` `invoke()`.
 * Resolver keys: `getPanel`, `verifyDiff`, `runDrill`, `seedSample`, `setMode`, `getMode`,
 * `getPageRules`.
 *
 * Two rules this file enforces, both learned from shipped defects:
 *
 *   1. The author of a submission is `context.accountId`, never an input field.
 *   2. There is no silent fallback to fixture data. If live compilation fails, the resolver
 *      returns an explicit `error`/`no-context` state, and sample data appears only when the
 *      installation's stored mode is `sample`.
 */

// `@forge/resolver` ships CommonJS; depending on how the bundler interop lands, the constructor
// is either the default export or a `default` property on it. Resolving both keeps the app
// importable by Forge's bundler *and* by the offline test harness, which matters because the
// tests call the registered handlers directly.
import ResolverImport from '@forge/resolver';
import { kvs } from '@forge/kvs';

import { compileContext } from '../core/compiler';
import { baselineOverrides, baselineProvenance, syntheticBaseline } from '../core/baseline';
import { buildCompliantDraft, buildSampleDraft } from '../core/sample-draft';
import { runSabotage } from '../core/sabotage';
import { verifyChange } from '../core/verifier';
import type { CompileResult, SabotageReport, SiteSnapshot } from '../core/types';

import { createGateway } from './runtime';
import { resolveSiteIdentity } from './identity';
import { SpecFenceService, attestationsRequired } from './service';
import { emptyPanel, panelFor, type PanelPayload } from './panel';
import { seedSampleWorkspace } from './onboarding';
import { buildSeedPlan } from './seed';
import { demoSnapshot } from '../../fixtures/snapshot';
import type { FullStore } from './receipt-store';
import { FixtureGateway } from './fixture-gateway';
import { MemoryStore } from './receipt-store';
import type { ContextGateway } from './gateway';

export interface ResolverContext {
  accountId?: string;
  cloudId?: string;
  siteId?: string;
  siteUrl?: string;
  extension?: { issue?: { key?: string }; content?: { id?: string } };
  installContext?: string;
}

const MODE_KEY = (cloudId: string): string => `specfence:mode:${cloudId}`;

function issueKeyFrom(payload: { issueKey?: string }, context: ResolverContext): string | null {
  const raw = payload.issueKey ?? context.extension?.issue?.key ?? null;
  return raw ? raw.trim().toUpperCase() : null;
}

function pageIdFrom(payload: { pageId?: string }, context: ResolverContext): string | null {
  return payload.pageId ?? context.extension?.content?.id ?? null;
}

async function readMode(cloudId: string): Promise<'live' | 'sample'> {
  const stored = await kvs.get(MODE_KEY(cloudId));
  return stored === 'sample' ? 'sample' : 'live';
}

export interface Bundle {
  gateway: ContextGateway;
  service: SpecFenceService;
  mode: 'live' | 'sample';
}

/**
 * Test seam.
 *
 * The resolvers normally build their runtime from Forge (`@forge/api`, `@forge/kvs`), which do
 * not exist outside Forge. The offline tests need to drive the *same* resolver functions, so they
 * inject a bundle here instead of duplicating the resolver logic. Production never touches this:
 * nothing sets it inside a Forge function, so the real runtime is always used there.
 */
let bundleOverride: ((context: ResolverContext) => Promise<Bundle>) | null = null;

export function __setBundleFactoryForTests(
  factory: ((context: ResolverContext) => Promise<Bundle>) | null,
): void {
  bundleOverride = factory;
}

/** Builds a fixture-backed bundle for the offline harness. */
export function fixtureBundle(now = '2026-12-08T14:00:00.000Z'): Bundle {
  const gateway = new FixtureGateway();
  const store: FullStore = new MemoryStore();
  return {
    gateway,
    store,
    mode: 'sample',
    service: new SpecFenceService({ gateway, store, now: () => now }),
  } as Bundle;
}

/** Resolves the runtime for one call; sample mode is a stored per-installation setting. */
async function bundleFor(context: ResolverContext): Promise<Bundle> {
  if (bundleOverride) return bundleOverride(context);

  const site = resolveSiteIdentity(context);
  // A UI resolver always carries a cloudId, so the sample/live setting is always addressable here.
  // The identity helper is used anyway so the panel and the Rovo/MCP path agree on what "the site"
  // means, and so an unusual invocation shape cannot silently drop into the wrong mode.
  const mode = site.cloudId ? await readMode(site.cloudId) : 'live';
  const runtime = await createGateway({ mode, cloudId: site.cloudId });
  const service = new SpecFenceService({
    gateway: runtime.gateway,
    store: runtime.store,
    now: () => new Date().toISOString(),
  });
  return { gateway: runtime.gateway, service, mode };
}

/* ------------------------------------------------------------------ */
/* getPanel                                                           */
/* ------------------------------------------------------------------ */

async function getPanel(
  payload: { issueKey?: string; receiptId?: string },
  context: ResolverContext,
): Promise<PanelPayload> {
  const issueKey = issueKeyFrom(payload, context);
  if (!issueKey) {
    return emptyPanel('error', 'NO_ISSUE', 'Forge did not supply an issue key for this panel.');
  }

  let bundle: Bundle;
  try {
    bundle = await bundleFor(context);
  } catch (error) {
    return emptyPanel('error', 'SDK_UNAVAILABLE', (error as Error).message, { issueKey });
  }

  const { gateway, service, mode } = bundle;

  let snapshot: SiteSnapshot;
  try {
    snapshot = await gateway.loadSnapshot(issueKey);
  } catch (error) {
    return emptyPanel(
      'error',
      'GATEWAY_FAILED',
      `Reading ${issueKey} failed: ${(error as Error).message}`,
      { issueKey, mode },
    );
  }

  if (!snapshot.jira.issues.some((i) => i.key === issueKey)) {
    // The honesty case: an issue the app has never seen must say so, never show PAY-4.
    // A site with no linked ADR is exactly when the seeder is useful, so the empty state must
    // offer it. `canSeed` was previously hardcoded false here, which made the button unreachable
    // for the only audience that needs it.
    return emptyPanel('no-context', 'ISSUE_NOT_FOUND', '', {
      issueKey,
      mode,
      canSeed: mode === 'live',
      seedPlan: mode === 'live' ? describeSeedPlan(issueKey) : null,
    });
  }

  let compiled: CompileResult;
  try {
    compiled = compileContext(snapshot, issueKey);
  } catch (error) {
    return emptyPanel(
      'error',
      'COMPILE_FAILED',
      `Compiling the rules for ${issueKey} failed: ${(error as Error).message}`,
      { issueKey, mode },
    );
  }

  const receipts = await service.store.chain(issueKey);
  const reports = await Promise.all(
    receipts.map((receipt) => service.store.report(issueKey, receipt.receiptId)),
  );

  return panelFor({
    mode,
    issueKey,
    site: snapshot.site,
    compiled,
    requiredAttestations: attestationsRequired(compiled),
    receipts,
    reports,
    selectedReceiptId: payload.receiptId ?? null,
    brokenAt: service.store.findBroken(issueKey, receipts),
    canSeed: compiled.invariants.length === 0,
    // Same reason as the ISSUE_NOT_FOUND branch: a site where nothing governs the issue is exactly
    // where the seeder is offered, so it must say what it will write before the click.
    seedPlan: compiled.invariants.length === 0 && mode === 'live' ? describeSeedPlan(issueKey) : null,
    hasSample: true,
    // `compileContext` already folds `snapshot.loadNotes` into `compiled.diagnostics`, so adding
    // them again printed the Teamwork Graph line twice. De-duplicate on the message, which is what
    // the reader sees; `where` differs only by which code path produced it.
    contextDiagnostics: dedupeDiagnostics(compiled.diagnostics),
  });
}

/* ------------------------------------------------------------------ */
/* verifyDiff                                                         */
/* ------------------------------------------------------------------ */

async function verifyDiff(
  payload: {
    issueKey?: string;
    diff?: string;
    rollbackPlan?: string;
    checklist?: string;
    linkedIssues?: string;
    approvals?: string;
  },
  context: ResolverContext,
): Promise<unknown> {
  const issueKey = issueKeyFrom(payload, context);
  if (!issueKey) return { ok: false, error: 'NO_ISSUE', message: 'No issue key supplied.' };
  if (!payload.diff || payload.diff.trim() === '') {
    return { ok: false, error: 'DIFF_REQUIRED', message: 'Paste the output of `git diff`.' };
  }

  const { service, mode } = await bundleFor(context);
  // Identity comes from the resolver context, never from the payload.
  const author = context.accountId ? `forge-user:${context.accountId}` : 'unknown-user';

  try {
    const outcome = await service.verify({
      issueKey,
      diff: payload.diff,
      rollbackPlan: payload.rollbackPlan,
      checklist: payload.checklist,
      linkedIssues: payload.linkedIssues,
      approvals: payload.approvals,
      author,
      source: mode === 'sample' ? 'sample' : 'panel',
    });

    return {
      ok: outcome.report.verdict !== 'FAIL',
      verdict: outcome.report.verdict,
      counts: outcome.report.counts,
      receiptId: outcome.receipt.receiptId,
      chart: null,
      invariantSetHash: outcome.report.invariantSetHash,
      checks: outcome.report.checks,
      warnings: outcome.report.warnings,
    };
  } catch (error) {
    return { ok: false, error: 'VERIFY_FAILED', message: (error as Error).message };
  }
}

/**
 * Exactly what pressing "Load sample workspace" will create.
 *
 * Derived from the same `buildSeedPlan` the seeder executes, so the description cannot drift from
 * the act. It names the space and project, because those are the two namespaces the seeder writes
 * into and the reader deserves to see them before, not after.
 */
function describeSeedPlan(issueKey: string): {
  spaceKey: string | null;
  projectKey: string;
  pages: number;
  issues: number;
  links: number;
} {
  const plan = buildSeedPlan(demoSnapshot);
  return {
    // `null`, not the fixture's 'PAY': the seeder prefers a space named DEMO, then takes whichever
    // space the site has. Claiming a specific key here would be a guess printed as a fact — the
    // first version of this line said "Confluence space PAY" on a site whose space is MFS.
    spaceKey: null,
    // The project the person is already looking at, because that is the one the seeder writes
    // into. Before this, the panel promised "issues in Jira project PAY" and the seeder — which
    // cannot create a project without `manage:jira-project` — quietly retargeted the site's own
    // project, so the sentence described a write that never happened.
    projectKey: issueKey.split('-')[0] || 'the current issue\'s project',
    pages: plan.pages.length,
    issues: plan.issues.length,
    links: plan.issues.reduce((total, issue) => total + issue.remoteLinks.length + issue.links.length, 0),
  };
}

/** Collapses diagnostics that would render as the same sentence. */
function dedupeDiagnostics(
  diagnostics: { level: 'warning' | 'error'; code: string; message: string; where: string }[],
): { level: 'warning' | 'error'; code: string; message: string; where: string }[] {
  const seen = new Set<string>();
  const out: typeof diagnostics = [];
  for (const diagnostic of diagnostics) {
    const key = `${diagnostic.code}\u0000${diagnostic.message}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(diagnostic);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* runDrill                                                           */
/* ------------------------------------------------------------------ */

async function runDrill(
  payload: { issueKey?: string; receiptId?: string },
  context: ResolverContext,
): Promise<{
  ok: boolean;
  report?: SabotageReport;
  baseline?: string;
  message?: string;
  /** Where the baseline came from, so the UI can explain the numbers honestly. */
  baselineSource?: 'submission' | 'synthetic';
  baselineNote?: string;
}> {
  const issueKey = issueKeyFrom(payload, context);
  if (!issueKey) return { ok: false, message: 'No issue key supplied.' };

  const { gateway, service } = await bundleFor(context);
  const snapshot = await gateway.loadSnapshot(issueKey);
  const compiled = compileContext(snapshot, issueKey);

  if (compiled.invariants.length === 0) {
    return { ok: false, message: `No rules govern ${issueKey}, so there is nothing to test.` };
  }

  // Baseline: prefer a change that already passed, because testing the rules against a real
  // accepted submission is the strongest version of the claim. When there is none, synthesise one
  // from the rules — the self-test is about the rule set, not about the submission, and gating it
  // behind a submission made the one button a judge presses first answer "nothing to test yet".
  const chain = await service.store.chain(issueKey);
  const stored = await Promise.all(
    chain.map(async (receipt) => service.store.report(issueKey, receipt.receiptId)),
  );
  const entry = [...stored].reverse().find((s) => s !== null && s.report.verdict !== 'FAIL');

  const now = new Date().toISOString();
  const baseline = entry?.proposal ?? syntheticBaseline(compiled, snapshot, issueKey, now);

  // Verify the baseline before trusting any number computed from it. A synthetic baseline that
  // does not PASS would make "21/21 caught" meaningless, so this refuses rather than reports.
  const overrides = baselineOverrides(compiled);
  const baselineReport = verifyChange(compiled, baseline, snapshot, { now, overrides });
  if (baselineReport.verdict === 'FAIL') {
    return {
      ok: false,
      baselineSource: entry ? 'submission' : 'synthetic',
      message:
        `The self-test baseline does not pass the current rules (${baselineReport.counts.failed} failing), ` +
        'so it cannot be used to prove that violations are caught. Failing: ' +
        baselineReport.checks
          .filter((c) => c.verdict === 'fail')
          .map((c) => c.invariantId)
          .join(', '),
    };
  }

  const report = runSabotage(compiled, baseline, snapshot, { now, baselineOverrides: overrides });
  return {
    ok: report.passed,
    report,
    baseline: entry?.receiptId ?? 'synthetic',
    baselineSource: entry ? 'submission' : 'synthetic',
    baselineNote: entry
      ? `Baseline is the accepted change ${entry.receiptId}.`
      : baselineProvenance(compiled),
  };
}

/* ------------------------------------------------------------------ */
/* getSampleDraft                                                     */
/* ------------------------------------------------------------------ */

/**
 * The violating draft behind "Try the sample agent draft".
 *
 * The button used to call `invoke('getSampleDiff')`, which was never registered: the promise
 * rejected, `.catch(() => null)` swallowed it, and the textarea stayed empty with no error shown.
 * Generating the draft from the issue's own rules also means the judge sees their rule set fail,
 * not a hardcoded fixture from someone else's site.
 */
async function getSampleDraft(
  payload: { issueKey?: string },
  context: ResolverContext,
): Promise<{ ok: boolean; draft?: ReturnType<typeof buildSampleDraft>; message?: string }> {
  const issueKey = issueKeyFrom(payload, context);
  if (!issueKey) return { ok: false, message: 'No issue key supplied.' };

  const { gateway } = await bundleFor(context);
  const snapshot = await gateway.loadSnapshot(issueKey);
  const compiled = compileContext(snapshot, issueKey);

  if (compiled.invariants.length === 0) {
    return {
      ok: false,
      message: `No rules govern ${issueKey}, so there is nothing for a sample draft to violate.`,
    };
  }

  const draft = buildSampleDraft(compiled, snapshot, issueKey, new Date().toISOString());
  if (!draft) {
    return {
      ok: false,
      message:
        `The rules on ${issueKey} have no expressible violation, so a sample draft would be theatre. ` +
        'Run the self-test for the rule coverage instead.',
    };
  }
  return { ok: true, draft };
}

/* ------------------------------------------------------------------ */
/* getCompliantDraft                                                  */
/* ------------------------------------------------------------------ */

/**
 * The change behind "Try a compliant fix".
 *
 * The seeded workspace reaches FAIL in one click and the self-test proves the verifier is not a
 * rubber stamp. Neither answers the question a judge asks next: does anything ever pass? This is
 * that answer, and it is built from *their* rule set rather than a hardcoded diff.
 *
 * `passesAsIs` is computed from live statuses: when a prerequisite is still open, the panel says
 * which one and what would satisfy it, instead of promising a PASS the next click cannot deliver.
 */
async function getCompliantDraft(
  payload: { issueKey?: string },
  context: ResolverContext,
): Promise<{ ok: boolean; draft?: ReturnType<typeof buildCompliantDraft>; message?: string }> {
  const issueKey = issueKeyFrom(payload, context);
  if (!issueKey) return { ok: false, message: 'No issue key supplied.' };

  const { gateway } = await bundleFor(context);
  const snapshot = await gateway.loadSnapshot(issueKey);
  const compiled = compileContext(snapshot, issueKey);

  if (compiled.invariants.length === 0) {
    return {
      ok: false,
      message: `No rules govern ${issueKey}, so there is nothing for a compliant change to satisfy.`,
    };
  }

  const draft = buildCompliantDraft(compiled, snapshot, issueKey, new Date().toISOString());
  if (!draft) return { ok: false, message: `No compliant change could be built for ${issueKey}.` };
  return { ok: true, draft };
}

/* ------------------------------------------------------------------ */
/* seedSample / setMode / getMode                                      */
/* ------------------------------------------------------------------ */

async function seedSample(
  payload: { issueKey?: string; spaceKey?: string; projectKey?: string },
  context: ResolverContext,
): Promise<unknown> {
  if (!context.accountId) {
    return { ok: false, error: 'NOT_AUTHORISED', message: 'Seeding requires a signed-in user.' };
  }
  try {
    return await seedSampleWorkspace(
      {
        spaceKey: payload.spaceKey,
        projectKey: payload.projectKey,
        // The panel's own issue is the only project guaranteed writable for this person, and it is
        // already open in front of them.
        issueKey: issueKeyFrom(payload, context) ?? undefined,
      },
      {
        accountId: context.accountId,
        cloudId: resolveSiteIdentity(context).cloudId ?? undefined,
        siteUrl: context.siteUrl,
      },
    );
  } catch (error) {
    return { ok: false, error: 'SEED_FAILED', message: (error as Error).message };
  }
}

async function setMode(
  payload: { mode?: string },
  context: ResolverContext,
): Promise<{ mode: 'live' | 'sample' }> {
  const cloudId = context.cloudId ?? '';
  const mode = payload.mode === 'sample' ? 'sample' : 'live';
  if (cloudId) await kvs.set(MODE_KEY(cloudId), mode);
  return { mode };
}

async function getMode(
  _payload: unknown,
  context: ResolverContext,
): Promise<{ mode: 'live' | 'sample' }> {
  const cloudId = context.cloudId ?? '';
  return { mode: cloudId ? await readMode(cloudId) : 'live' };
}

/* ------------------------------------------------------------------ */
/* getPageRules (Confluence byline, DESIGN.md §7)                      */
/* ------------------------------------------------------------------ */

async function getPageRules(
  payload: { pageId?: string },
  context: ResolverContext,
): Promise<unknown> {
  const pageId = pageIdFrom(payload, context);
  if (!pageId) return { ok: false, error: 'NO_PAGE', message: 'No page id supplied.' };

  const { gateway, mode } = await bundleFor(context);
  // Page-first: the byline asks which issues cite this page, which is the reverse of the panel's
  // question and cannot be answered from an empty projection.
  const snapshot = await gateway.loadPageSnapshot(pageId);
  const page = snapshot.confluence.pages.find((p) => p.id === pageId);

  if (!page) {
    return { ok: true, mode, pageId, title: null, version: null, invariants: [], governs: [], diagnostics: [], state: 'no-context' };
  }

  // Issues whose remote links point at this page, then the rules this page authored.
  const governing = snapshot.jira.issues.filter((issue) => issue.adrPageIds.includes(pageId));
  const compiled = governing.length > 0 ? compileContext(snapshot, governing[0].key) : null;

  const authored = compiled ? compiled.all.filter((inv) => inv.source.id === pageId) : [];
  const diagnostics = compiled ? compiled.diagnostics.filter((d) => d.where.includes(pageId)) : [];

  // A judge reading "5 rules" on a page and "10 rules" on the issue will assume one of them is
  // wrong. Both are right: this page authors 5, and the issue is governed by 10 compiled from
  // several sources. Say so, and name the other sources.
  const governedTotal = compiled?.invariants.length ?? 0;
  // Name the other pages and the rules each contributes. A reader who expected a specific rule id
  // (INV-CHECK-02, say) can then see it belongs to a different ADR rather than assume it is missing.
  const bySource = new Map<string, { id: string; title: string; invariantIds: string[] }>();
  for (const inv of compiled?.invariants ?? []) {
    if (inv.source.id === pageId) continue;
    const entry = bySource.get(inv.source.id) ?? {
      id: inv.source.id,
      title: inv.source.title,
      invariantIds: [],
    };
    entry.invariantIds.push(inv.id);
    bySource.set(inv.source.id, entry);
  }
  const otherSources = [...bySource.values()];

  return {
    ok: true,
    mode,
    pageId,
    title: page.title,
    version: page.version,
    invariants: authored,
    governs: governing.map((issue) => issue.key),
    // Totals the byline needs to explain the 5-vs-10 difference in one line.
    summary: {
      authoredOnPage: authored.length,
      governedOnIssue: governedTotal,
      sourceCount: otherSources.length + (authored.length > 0 ? 1 : 0),
      governedIssue: governing[0]?.key ?? null,
      otherSources,
    },
    diagnostics,
    state: authored.length > 0 ? 'rules' : 'no-context',
  };
}

/* ------------------------------------------------------------------ */
/* Registration                                                       */
/* ------------------------------------------------------------------ */

const ResolverCtor = ((ResolverImport as unknown as { default?: unknown }).default ??
  ResolverImport) as new () => {
  define(key: string, fn: (args: { payload: unknown; context: unknown }) => unknown): void;
  getDefinitions(): unknown;
};

export const resolver = new ResolverCtor();

resolver.define('getPanel', ({ payload, context }) =>
  getPanel((payload ?? {}) as never, context as ResolverContext),
);
resolver.define('verifyDiff', ({ payload, context }) =>
  verifyDiff((payload ?? {}) as never, context as ResolverContext),
);
resolver.define('getSampleDraft', ({ payload, context }) =>
  getSampleDraft((payload ?? {}) as never, context as ResolverContext),
);
resolver.define('getCompliantDraft', ({ payload, context }) =>
  getCompliantDraft((payload ?? {}) as never, context as ResolverContext),
);
resolver.define('runDrill', ({ payload, context }) =>
  runDrill((payload ?? {}) as never, context as ResolverContext),
);
resolver.define('seedSample', ({ payload, context }) =>
  seedSample((payload ?? {}) as never, context as ResolverContext),
);
resolver.define('setMode', ({ payload, context }) =>
  setMode((payload ?? {}) as never, context as ResolverContext),
);
resolver.define('getMode', ({ payload, context }) =>
  getMode(payload, context as ResolverContext),
);
resolver.define('getPageRules', ({ payload, context }) =>
  getPageRules((payload ?? {}) as never, context as ResolverContext),
);

/** Forge resolves `forge/resolvers.handler`; the handler must be a named export. */
export const handler = resolver.getDefinitions();
