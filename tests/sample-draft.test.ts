/**
 * The "Try the sample agent draft" button.
 *
 * Regression guard for a dead button: it called `invoke('getSampleDiff')`, which was never a
 * registered resolver, and `.catch(() => null)` swallowed the rejection — no error, no fill.
 * These tests pin the contract the button depends on: a registered resolver (checked in
 * resolvers.test.ts), a parseable diff, and a FAIL that cites the rules it was built to break.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { compileContext } from '../src/core/compiler';
import { buildSampleDraft } from '../src/core/sample-draft';
import { parseUnifiedDiff } from '../src/core/diff';
import { verifyChange } from '../src/core/verifier';
import { demoSnapshot } from '../fixtures/snapshot';

test('the sample draft is valid unified diff that the real parser accepts', () => {
  const compiled = compileContext(demoSnapshot, 'PAY-4');
  const draft = buildSampleDraft(compiled, demoSnapshot, 'PAY-4', demoSnapshot.now);
  assert.ok(draft);

  const proposal = parseUnifiedDiff(draft!.diff, {
    issueKey: 'PAY-4',
    submittedAt: demoSnapshot.now,
    author: 'sample',
  });

  assert.ok(proposal.changedFiles.length >= 2, 'the draft must touch several files');
  assert.deepEqual(
    proposal.changedFiles.map((f) => f.path).sort(),
    [...draft!.files].sort(),
    'every file the draft claims must survive parsing',
  );
});

test('the sample draft FAILs and cites exactly the rules it was built to break', () => {
  const compiled = compileContext(demoSnapshot, 'PAY-4');
  const draft = buildSampleDraft(compiled, demoSnapshot, 'PAY-4', demoSnapshot.now)!;
  const proposal = parseUnifiedDiff(draft.diff, {
    issueKey: 'PAY-4',
    submittedAt: demoSnapshot.now,
  });

  const report = verifyChange(compiled, proposal, demoSnapshot, { now: demoSnapshot.now });
  assert.equal(report.verdict, 'FAIL');

  const failing = report.checks.filter((c) => c.verdict === 'fail').map((c) => c.invariantId);
  for (const expected of draft.expectFail) {
    assert.ok(failing.includes(expected), `expected ${expected} to fail; failing were ${failing.join(', ')}`);
  }
});

test('the sample draft breaks more than one kind of rule', () => {
  // One click should demonstrate the verifier discriminating, not repeating one pattern.
  const compiled = compileContext(demoSnapshot, 'PAY-4');
  const draft = buildSampleDraft(compiled, demoSnapshot, 'PAY-4', demoSnapshot.now)!;
  const kinds = new Set(
    compiled.invariants
      .filter((inv) => draft.expectFail.includes(inv.id))
      .map((inv) => inv.kind),
  );
  assert.ok(kinds.size >= 2, `expected several rule kinds, got ${[...kinds].join(', ')}`);
});

test('the sample draft is built from the live rules, not a hardcoded fixture', () => {
  const compiled = compileContext(demoSnapshot, 'PAY-4');
  const draft = buildSampleDraft(compiled, demoSnapshot, 'PAY-4', demoSnapshot.now)!;

  // Every cited rule must exist in this compilation, which a hardcoded draft could not guarantee
  // for a site whose ADRs differ from the fixtures.
  const known = new Set(compiled.all.map((inv) => inv.id));
  for (const id of draft.expectFail) assert.ok(known.has(id), `${id} is not in the compiled set`);

  // And a rule set with no expressible violation yields no draft rather than a fake one.
  const narrow = { ...compiled, invariants: [] as typeof compiled.invariants, all: [] as typeof compiled.all };
  assert.equal(buildSampleDraft(narrow, demoSnapshot, 'PAY-4', demoSnapshot.now), null);
});

test('the draft leaves checklist items unattested when a coverage rule applies', () => {
  const compiled = compileContext(demoSnapshot, 'PAY-4');
  const draft = buildSampleDraft(compiled, demoSnapshot, 'PAY-4', demoSnapshot.now)!;
  const coverage = compiled.invariants.find((inv) => inv.kind === 'checklist-coverage');
  if (!coverage) return;

  assert.ok(draft.unchecked.length > 0, 'the draft must leave review items open to break coverage');
  assert.ok(draft.expectFail.includes(coverage.id));
});
