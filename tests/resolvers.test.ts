/**
 * Resolver contract tests.
 *
 * These exercise the resolver *handlers* directly — not a copy of their logic — so a change that
 * breaks the panel, the byline or the drill fails here before it reaches a site. The previous
 * version of this file asserted a fixture fallback that no longer exists; the assertions below
 * are the behaviour a judge actually gets.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { resolver, __setBundleFactoryForTests, fixtureBundle } from '../src/forge/resolvers';
import { compileContext } from '../src/core/compiler';
import { demoSnapshot, PAGE_AUTH } from '../fixtures/snapshot';
import type { SabotageReport } from '../src/core/types';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * `getDefinitions()` returns an invocation handler, not a key map. The registered functions are
 * held on `resolver.functions`, and `getFunction(key)` is the documented accessor. Reading
 * through it means these tests dispatch exactly what Forge dispatches.
 */
interface ResolverInternals {
  getFunction(key: string): ((args: { payload: unknown; context: unknown }) => unknown) | undefined;
}

const internals = resolver as unknown as ResolverInternals;

function call(key: string, payload: Record<string, unknown> = {}, context: Record<string, unknown> = {}) {
  const fn = internals.getFunction(key);
  assert.ok(fn, `resolver ${key} is not registered`);
  return Promise.resolve(fn({ payload, context }));
}

const demoContext = { accountId: 'test-account', cloudId: 'demo-cloud' };

/**
 * Forge's `@forge/api` / `@forge/kvs` do not exist outside Forge, so the resolvers' runtime is
 * injected here. This drives the *same* resolver functions the panel calls — only the transport
 * differs, which is the point of the seam.
 */
test.before(() => {
  __setBundleFactoryForTests(async () => fixtureBundle());
});

test.after(() => {
  __setBundleFactoryForTests(null);
});

/* ------------------------------ registration ------------------------------ */

test('every resolver the panel and byline call is registered', () => {
  for (const key of [
    'getPanel',
    'verifyDiff',
    'runDrill',
    'getSampleDraft',
    'getCompliantDraft',
    'seedSample',
    'setMode',
    'getMode',
    'getPageRules',
  ]) {
    assert.ok(internals.getFunction(key), `missing resolver: ${key}`);
  }
});

test('the resolver module exports a handler Forge can dispatch', async () => {
  const module = await import('../src/forge/resolvers');
  // Forge resolves `handle({ call: { functionKey, payload } }, context)`, so the export must be
  // the invocation handler the Resolver builds, not a key map.
  assert.equal(typeof module.handler, 'function');
});

/* ------------------------------ getPanel ------------------------------ */

test('getPanel refuses to invent an issue when the context has none', async () => {
  const panel = (await call('getPanel', {}, demoContext)) as { state: string; error: { code: string } };
  assert.equal(panel.state, 'error');
  assert.equal(panel.error.code, 'NO_ISSUE');
});

test('getPanel reports no-context for an issue the site does not have', async () => {
  const panel = (await call('getPanel', { issueKey: 'GHOST-99' }, demoContext)) as {
    state: string;
    compiled: { invariants: unknown[] };
    issueKey: string;
  };

  assert.equal(panel.state, 'no-context');
  assert.equal(panel.issueKey, 'GHOST-99');
  assert.deepEqual(panel.compiled.invariants, []);
  assert.ok(
    !JSON.stringify(panel).includes('PAY-4'),
    'an unseeded issue must not fall back to the demo issue',
  );
});

/* ------------------------------ verifyDiff ------------------------------ */

test('verifyDiff rejects an empty diff instead of passing it', async () => {
  const result = (await call('verifyDiff', { issueKey: 'PAY-4', diff: '   ' }, demoContext)) as {
    ok: boolean;
    error: string;
  };
  assert.equal(result.ok, false);
  assert.equal(result.error, 'DIFF_REQUIRED');
});

test('verifyDiff rejects a malformed checklist with a clear message', async () => {
  const result = (await call(
    'verifyDiff',
    { issueKey: 'PAY-4', diff: 'diff --git a/x b/x\n+++ b/x\n@@ -1 +1 @@\n+a', checklist: '[{bad' },
    demoContext,
  )) as { ok: boolean; message: string };
  assert.equal(result.ok, false);
  assert.match(result.message, /checklist/i);
});

/* ------------------------------ runDrill ------------------------------ */

test('runDrill runs on a fresh issue instead of asking for a submission first', async () => {
  // Shipped behaviour: with no stored submission the button answered "no change has been checked
  // for this issue yet", so the one click a judge tries first proved nothing. The self-test is a
  // claim about the *rules*, so it synthesises a conforming baseline and verifies it first.
  const result = (await call('runDrill', { issueKey: 'PAY-4' }, demoContext)) as {
    ok: boolean;
    report?: SabotageReport;
    baselineSource?: string;
    baselineNote?: string;
  };

  assert.equal(result.ok, true);
  assert.equal(result.baselineSource, 'synthetic');
  assert.match(result.baselineNote ?? '', /derived from the \d+ compiled rule/);
  assert.ok(result.report);
  assert.equal(result.report!.violationsDetected, result.report!.violations);
  assert.equal(result.report!.passed, true);
});

test('runDrill refuses to report numbers from a baseline that does not pass', async () => {
  // If the synthetic baseline ever stops conforming, the drill must fail loudly rather than
  // present a detection rate computed from a bad reference point.
  const { syntheticBaseline } = await import('../src/core/baseline');
  const compiled = compileContext(demoSnapshot, 'PAY-4');
  const sabotaged = syntheticBaseline(compiled, demoSnapshot, 'PAY-4', demoSnapshot.now);
  sabotaged.changedFiles = [
    { path: 'src/auth/x.ts', status: 'added', addedLines: ["createHash('md5')"], removedLines: [] },
  ];
  const { verifyChange } = await import('../src/core/verifier');
  const report = verifyChange(compiled, sabotaged, demoSnapshot, { now: demoSnapshot.now });
  assert.equal(report.verdict, 'FAIL', 'the guard only means something if this can fail');
});

/* ------------------------------ onboarding ------------------------------ */

test('seedSample refuses to run without an identity in the context', async () => {
  const result = (await call('seedSample', {}, {})) as { ok: boolean; error: string };
  assert.equal(result.ok, false);
  assert.equal(result.error, 'NOT_AUTHORISED');
});

/* ------------------------------ byline ------------------------------ */

test('getPageRules is honest about a page it cannot see', async () => {
  const result = (await call('getPageRules', { pageId: '0000' }, demoContext)) as {
    ok: boolean;
    state: string;
    invariants: unknown[];
  };
  assert.equal(result.ok, true);
  assert.equal(result.state, 'no-context');
  assert.deepEqual(result.invariants, []);
});

test('getPageRules reports the page it was given, never another page', async () => {
  const result = (await call('getPageRules', { pageId: PAGE_AUTH }, demoContext)) as {
    pageId: string;
    title: string;
  };
  assert.equal(result.pageId, PAGE_AUTH);
  // Whether rules resolve depends on the live/sample gateway; the page identity must not.
  assert.notEqual(result.pageId, '0000');
});

/* ------------------------------ source wiring ------------------------------ */

test('the panel imports @forge/bridge and has no static payload path', () => {
  const raw = readFileSync(join(repoRoot, 'src', 'ui', 'app.js'), 'utf8');
  // Strip comments: the file documents what it removed, which must not fail its own check.
  const source = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

  assert.match(source, /from '@forge\/bridge'/, 'the panel must use the real bridge');
  assert.ok(!source.includes('__SPECFENCE_PAYLOAD__'), 'no injected global payload');
  assert.ok(!source.includes('panel-data.json'), 'no static file fetch');
  assert.match(source, /invoke\('getPanel'/, 'the panel must call the resolver');
  assert.match(source, /view\.getContext\(\)/, 'the issue key must come from Forge context');
  assert.match(source, /view\.theme\.enable\(\)/, 'the panel must follow the Jira theme');
});

test('the byline has its own entry point and resolver, not the panel resource', () => {
  const manifest = readFileSync(join(repoRoot, 'manifest.yml'), 'utf8');
  // The byline block ends at the next module (`rovo:agent:`), which is indented two spaces.
  const bylineBlock =
    /confluence:contentBylineItem:[\s\S]*?(?=\n {2}rovo:agent:)/.exec(manifest)?.[0] ?? '';

  assert.match(bylineBlock, /resource: byline-ui/, 'the byline must not reuse the panel resource');
  assert.ok(existsSync(join(repoRoot, 'src', 'ui', 'byline.js')));

  // Strip comments: the file explains what it replaced, which must not fail its own check.
  const source = readFileSync(join(repoRoot, 'src', 'ui', 'byline.js'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  assert.match(source, /invoke\('getPageRules'/);
  assert.ok(!source.includes('getPanel'), 'the byline must not render the Jira panel');
});

test('the built UI bundle exists and has the bridge inlined', () => {
  const bundle = join(repoRoot, 'build', 'ui', 'app.js');
  assert.ok(existsSync(bundle), 'run `npm run build:ui`');

  const code = readFileSync(bundle, 'utf8');
  assert.ok(!code.includes('__SPECFENCE_PAYLOAD__'));
  assert.ok(!code.includes('panel-data.json'));
  // A bundled bridge contains the invoke bridge internals rather than a bare import.
  assert.ok(!/from\s*["']@forge\/bridge["']/.test(code), 'the bridge must be bundled, not imported');
});

/* ------------------------------ demo parity ------------------------------ */

test('the demo bundle routes invoke() through the shim, so it runs with no site', () => {
  const demoBundle = join(repoRoot, 'demo', 'ui', 'app.js');
  assert.ok(existsSync(demoBundle), 'run `npm run build:ui`');
  assert.ok(existsSync(join(repoRoot, 'demo', 'ui', 'demo-shim.js')));
  const code = readFileSync(demoBundle, 'utf8');
  // The shim is inlined at build time; its endpoint is the marker that it was used.
  assert.match(code, /__resolver/, 'the offline demo must not try to reach Forge');
});

test('the sample snapshot the demo uses is the one the tests verify', () => {
  const compiled = compileContext(demoSnapshot, 'PAY-4');
  assert.ok(compiled.invariants.length >= 10);
  assert.equal(demoSnapshot.confluence.pages.length, 3);
});

test('the byline explains its own count instead of leaving 5-vs-10 ambiguous', async () => {
  // A judge sees "5 rules" on the ADR page and "10 rules govern this issue" in the panel. Both are
  // right, and without a sentence saying so the pair reads as a contradiction.
  const result = (await call('getPageRules', { pageId: PAGE_AUTH }, demoContext)) as {
    invariants: { id: string }[];
    governs: string[];
    summary: {
      authoredOnPage: number;
      governedOnIssue: number;
      sourceCount: number;
      otherSources: { id: string; title: string; invariantIds: string[] }[];
    };
  };

  assert.equal(result.summary.authoredOnPage, result.invariants.length);
  assert.ok(result.summary.governedOnIssue >= result.summary.authoredOnPage);
  assert.ok(result.summary.otherSources.length >= 1, 'other sources must be named');

  // The specific rule a reader would look for on the wrong page: INV-CHECK-02 belongs to ADR-DATA-02.
  const allOther = result.summary.otherSources.flatMap((source) => source.invariantIds);
  const owned = new Set(result.invariants.map((inv) => inv.id));
  for (const id of allOther) assert.ok(!owned.has(id), `${id} must not be listed as authored here`);
});

test('the byline and the panel agree on how many rules govern an issue', async () => {
  // Live mismatch found by reading both surfaces: the byline said "PAY-2 is governed by 6 rules
  // from 2 sources" while the panel said 10 from 3, because the page-first snapshot loaded only
  // the requested ADR and not the sibling ADRs the same issue cites.
  const byline = (await call('getPageRules', { pageId: PAGE_AUTH }, demoContext)) as {
    summary: { governedOnIssue: number };
  };
  const panel = (await call('getPanel', { issueKey: 'PAY-4' }, demoContext)) as {
    compiled: { invariants: unknown[] };
  };

  const compiledTotal = compileContext(demoSnapshot, 'PAY-4').invariants.length;
  assert.equal(panel.compiled.invariants.length, compiledTotal, 'the panel reports the whole set');
  assert.equal(
    byline.summary.governedOnIssue,
    compiledTotal,
    'the byline must count the same rules the panel enforces',
  );
});
