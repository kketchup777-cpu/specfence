/**
 * Product surface tests.
 *
 * The panel is the only surface a judge is guaranteed to open, so it gets tested like code:
 * the payload it consumes must be complete, the shipped HTML must not depend on a CDN, and
 * the rendered data must match the fixture verdict exactly.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compileContext } from '../src/core/compiler.ts';
import { buildReceipt } from '../src/core/receipt.ts';
import { runSabotage } from '../src/core/sabotage.ts';
import { verifyChange } from '../src/core/verifier.ts';
import { parseUnifiedDiff } from '../src/core/diff.ts';
import { badDiff, badProposal, baselineDiff, baselineProposal, demoSnapshot } from '../fixtures/snapshot.ts';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const uiDir = join(repoRoot, 'src', 'ui');

/**
 * Mirrors `scripts/build-demo.ts` exactly. The panel opens on the failing draft so the first
 * thing a judge sees is the gate blocking three independent violations; the compliant fix is
 * carried alongside to prove the same rules accept a good change.
 */
function payload() {
  const compiled = compileContext(demoSnapshot, 'PAY-4');
  const draft = parseUnifiedDiff(badDiff, {
    issueKey: 'PAY-4',
    submittedAt: demoSnapshot.now,
    author: badProposal.author,
    checklist: badProposal.checklist,
    approvals: badProposal.approvals,
    linkedIssues: badProposal.linkedIssues,
    artifacts: { rollbackPlan: badProposal.artifacts.rollbackPlan },
  });
  const clean = parseUnifiedDiff(baselineDiff, {
    issueKey: 'PAY-4',
    submittedAt: demoSnapshot.now,
    checklist: baselineProposal.checklist,
    approvals: baselineProposal.approvals,
    linkedIssues: baselineProposal.linkedIssues,
    artifacts: { rollbackPlan: baselineProposal.artifacts.rollbackPlan },
  });
  const report = verifyChange(compiled, draft, demoSnapshot, { now: demoSnapshot.now });
  const receipt = buildReceipt(report, null);
  const cleanReport = verifyChange(compiled, clean, demoSnapshot, { now: demoSnapshot.now });
  const sabotage = runSabotage(compiled, clean, demoSnapshot, { now: demoSnapshot.now });
  return { report, receipt, sabotage, compiled, clean: { report: cleanReport } };
}

test('the UI ships without any external asset reference', () => {
  for (const file of ['index.html', 'app.css', 'app.js']) {
    const source = readFileSync(join(uiDir, file), 'utf8');
    for (const forbidden of ['http://', 'https://cdn', '//unpkg', '//cdn.', 'fonts.googleapis']) {
      assert.ok(
        !source.includes(forbidden),
        `${file} references ${forbidden}; the app must render with zero external egress`,
      );
    }
  }
});

test('the UI uses no framework runtime and no remote font', () => {
  const css = readFileSync(join(uiDir, 'app.css'), 'utf8');
  assert.ok(!css.includes('@import'), 'CSS must not import remote stylesheets');
  assert.ok(css.includes('-apple-system') || css.includes('system-ui'), 'use system fonts only');

  const js = readFileSync(join(uiDir, 'app.js'), 'utf8');
  assert.ok(!/\bimport\s+.*from\s+['"]/.test(js), 'the panel must not import a module graph');
  assert.ok(!js.includes('innerHTML ='), 'avoid HTML injection through innerHTML');
});

test('the demo payload is present and internally consistent', () => {
  const file = join(uiDir, 'panel-data.json');
  assert.ok(existsSync(file), 'run `npm run build:demo` to generate the panel payload');

  const generated = JSON.parse(readFileSync(file, 'utf8')) as ReturnType<typeof payload> & {
    issueKey: string;
    mode: string;
  };
  const expected = payload();

  assert.equal(generated.issueKey, 'PAY-4');
  assert.equal(generated.mode, 'fixture');
  assert.equal(generated.report.verdict, expected.report.verdict);
  assert.equal(generated.report.verdict, 'FAIL', 'the panel must open on the blocked draft');
  assert.equal(generated.report.invariantSetHash, expected.report.invariantSetHash);
  assert.equal(generated.receipt.hash, expected.receipt.hash);
  assert.equal(generated.sabotage.detectionRate, 1);
  assert.equal((generated as unknown as { clean: { report: { verdict: string } } }).clean.report.verdict, 'PASS');
});

test('the blocked draft fails on three different rule kinds', () => {
  const { report } = payload();
  const failing = report.checks.filter((c) => c.verdict === 'fail');
  const kinds = new Set(failing.map((c) => c.kind));

  assert.equal(failing.length, 3);
  assert.equal(kinds.size, 3, `expected distinct rule kinds, got ${[...kinds].join(', ')}`);
  assert.ok(failing.some((c) => c.severity === 'blocker'));
});

test('every rendered rule carries a citation and a non-empty reason', () => {
  const { report } = payload();
  assert.ok(report.checks.length > 0);
  for (const check of report.checks) {
    assert.ok(check.reason.length > 10, `${check.invariantId} has a thin reason`);
    assert.ok(check.citation.title.length > 0, `${check.invariantId} has no citation title`);
  }
});

test('the payload is small enough to serialise into a Forge resolver response', () => {
  const serialised = JSON.stringify(payload());
  const bytes = new TextEncoder().encode(serialised).length;
  assert.ok(bytes < 120_000, `panel payload is ${bytes} bytes; keep it under 120KB`);
});

test('the sabotage section has a stable shape for the panel to render', () => {
  const { sabotage } = payload();
  assert.equal(typeof sabotage.passed, 'boolean');
  assert.equal(typeof sabotage.detectionRate, 'number');
  assert.ok(Array.isArray(sabotage.cases));
  assert.ok(sabotage.cases.every((c) => typeof c.description === 'string' && c.description.length > 10));
  assert.ok(sabotage.cases.every((c) => ['PASS', 'FAIL', 'WARN'].includes(c.actualVerdict)));
});

test('the seeded rule set is large enough to be a real demo, not a single hardcoded path', () => {
  const { compiled } = payload();
  const kinds = new Set(compiled.invariants.map((i) => i.kind));
  assert.ok(compiled.invariants.length >= 12, `only ${compiled.invariants.length} invariants`);
  assert.ok(kinds.size >= 7, `only ${kinds.size} distinct rule kinds`);
  assert.ok(compiled.pages.length >= 3);
});

test('the panel renders a retired rule as inactive rather than deleting it', () => {
  const { compiled } = payload();
  const superseded = compiled.all.filter((i) => i.status === 'superseded');
  assert.ok(superseded.length >= 1);
  assert.ok(superseded.every((i) => typeof i.supersededBy === 'string' && i.supersededBy.length > 0));
});
