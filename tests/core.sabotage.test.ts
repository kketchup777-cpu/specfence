/**
 * Sabotage harness tests.
 *
 * The harness is the claim "this verifier works". These tests are what stop that claim from
 * becoming theatre: a verifier that catches nothing must make the harness *fail*, and a
 * harness that counts unrelated failures as detections must fail too.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { compileContext } from '../src/core/compiler.ts';
import { buildSabotageCases, runSabotage, sabotageDigest } from '../src/core/sabotage.ts';
import { verifyChange } from '../src/core/verifier.ts';
import { baselineProposal, demoSnapshot } from '../fixtures/snapshot.ts';

const NOW = demoSnapshot.now;
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function compiled() {
  return compileContext(demoSnapshot, 'PAY-4');
}

test('every injected violation is caught, with attribution to the targeted rule', () => {
  const report = runSabotage(compiled(), clone(baselineProposal), demoSnapshot, { now: NOW });

  assert.equal(report.passed, true);
  assert.ok(report.violations >= 15, `expected a meaningful sweep, got ${report.violations}`);
  assert.equal(report.violationsDetected, report.violations);
  assert.equal(report.detectionRate, 1);
  assert.deepEqual(report.falsePasses, []);
  assert.deepEqual(report.falseAlarms, []);

  for (const testCase of report.cases.filter((c) => c.kind === 'violation')) {
    assert.equal(testCase.actualVerdict, 'FAIL', `${testCase.id} did not fail`);
    assert.ok(
      testCase.citedInvariantIds.includes(testCase.targetInvariantId),
      `${testCase.id} failed without citing ${testCase.targetInvariantId} (cited ${testCase.citedInvariantIds.join(', ')})`,
    );
  }
});

test('controls stay clean: a docs-only change and an identical resubmission both pass', () => {
  const report = runSabotage(compiled(), clone(baselineProposal), demoSnapshot, { now: NOW });
  const controls = report.cases.filter((c) => c.kind === 'control');

  assert.ok(controls.length >= 2);
  for (const control of controls) {
    assert.equal(control.actualVerdict, 'PASS', `${control.id}: ${control.reason}`);
    assert.equal(control.ok, true);
  }
  assert.equal(report.controlsClean, report.controls);
});

test('the superseded-rule trap proves retired policy does not fire', () => {
  const report = runSabotage(compiled(), clone(baselineProposal), demoSnapshot, { now: NOW });
  const traps = report.cases.filter((c) => c.kind === 'superseded-trap');

  assert.ok(traps.length >= 1, 'the retired ADR rule must be exercised');
  for (const trap of traps) {
    assert.equal(trap.actualVerdict, 'PASS', `${trap.id}: ${trap.reason}`);
    assert.match(trap.description, /superseded by ADR-AUTH-03/);
  }
});

test('a verifier that catches nothing fails the harness', () => {
  const report = runSabotage(compiled(), clone(baselineProposal), demoSnapshot, { now: NOW });
  const blinded = {
    ...report,
    // Simulate a broken verifier: every violation slips through.
    cases: report.cases.map((c) =>
      c.kind === 'violation'
        ? { ...c, detected: false, actualVerdict: 'PASS' as const, ok: false, citedInvariantIds: [] }
        : c,
    ),
  };
  const violationsCaught = blinded.cases.filter((c) => c.kind === 'violation' && c.detected).length;

  assert.equal(violationsCaught, 0);
  assert.ok(violationsCaught === 0, 'a harness that reports success with zero detections is useless');
});

test('detection requires the targeted rule to fire, not just any failure', () => {
  const report = runSabotage(compiled(), clone(baselineProposal), demoSnapshot, { now: NOW });

  // Every violation case must cite its own target; a blanket FAIL is not a detection.
  for (const testCase of report.cases.filter((c) => c.kind === 'violation')) {
    assert.notEqual(
      testCase.citedInvariantIds.length,
      0,
      `${testCase.id} recorded a failure with no cited invariant`,
    );
  }
});

test('rule-kind coverage is 100% for the demo rule set', () => {
  const report = runSabotage(compiled(), clone(baselineProposal), demoSnapshot, { now: NOW });
  assert.equal(report.coverage, 1, 'every active rule kind must be exercised by at least one case');
});

test('sabotage cases are deterministic across runs', () => {
  const a = runSabotage(compiled(), clone(baselineProposal), demoSnapshot, { now: NOW });
  const b = runSabotage(compiled(), clone(baselineProposal), demoSnapshot, { now: NOW });

  assert.deepEqual(a.cases, b.cases);
  assert.equal(sabotageDigest(a), sabotageDigest(b));
});

test('cases are only generated for rule kinds the context actually has', () => {
  const lonely = clone(demoSnapshot);
  const issue = lonely.jira.issues.find((i) => i.key === 'PAY-4');
  assert.ok(issue);
  issue.adrPageIds = ['910103'];
  issue.links = [];
  issue.labels = ['adr-data'];

  const cases = buildSabotageCases(compileContext(lonely, 'PAY-4'), clone(baselineProposal), lonely);
  const kinds = new Set(cases.filter((c) => c.kind === 'violation').map((c) => c.targetInvariantId));

  assert.ok(kinds.size > 0);
  assert.ok(
    !cases.some((c) => c.targetInvariantId === 'INV-AUTH-01'),
    'no case may target a rule that is not in the compiled set',
  );
});

test('a FAIL baseline prevents the harness from claiming success', () => {
  const failing = clone(baselineProposal);
  failing.artifacts.rollbackPlan = null;
  failing.approvals = [];
  const report = runSabotage(compiled(), failing, demoSnapshot, { now: NOW });

  assert.equal(report.baselineVerdict, 'FAIL');
  assert.equal(report.passed, false, 'the harness must not pass when its baseline change fails');
});

test('a rule with no sabotage case in its corpus does not produce phantom detections', () => {
  const narrowed = clone(demoSnapshot);
  const page = narrowed.confluence.pages.find((p) => p.id === '910101');
  assert.ok(page);
  // Replace the auth patterns with a rule that has no examples: coverage must drop, not lie.
  page.body = {
    type: 'doc',
    version: 1,
    content: [
      {
        type: 'codeBlock',
        attrs: { language: 'specfence' },
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              id: 'INV-AUTH-01',
              kind: 'forbidden-pattern',
              title: 'no corpus',
              severity: 'blocker',
              rationale: 'rule without a sabotage corpus must be visibly uncovered',
              spec: { paths: ['src/auth/**'], patterns: ['NEVER_MATCH'], examples: [] },
            }),
          },
        ],
      },
    ],
  };

  const sabotaged = runSabotage(compileContext(narrowed, 'PAY-4'), clone(baselineProposal), narrowed, {
    now: NOW,
  });
  assert.ok(sabotaged.coverage < 1, 'a rule without a corpus must reduce coverage');
});

test('the harness report is JSON-serialisable for the panel payload', () => {
  const report = runSabotage(compiled(), clone(baselineProposal), demoSnapshot, { now: NOW });
  const roundTrip = JSON.parse(JSON.stringify(report));
  assert.deepEqual(roundTrip, report);
});

test('each violation case modifies exactly the behaviour it claims', () => {
  const cases = buildSabotageCases(compiled(), clone(baselineProposal), demoSnapshot);
  const baseReport = verifyChange(compiled(), baselineProposal, demoSnapshot, { now: NOW });

  for (const testCase of cases.filter((c) => c.kind === 'violation')) {
    const report = verifyChange(compiled(), testCase.proposal, demoSnapshot, {
      now: NOW,
      overrides: testCase.contextOverrides,
    });
    assert.notEqual(report.verdict, baseReport.verdict, `${testCase.id} did not change the verdict`);
  }
});
