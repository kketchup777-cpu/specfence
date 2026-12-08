/**
 * Both halves of the gate, through the resolvers the panel actually calls.
 *
 * The submission could show a FAIL and an abstract self-test, but nothing a judge could press
 * produced a PASS. "Is this a FAIL generator?" is the first question anyone asks, and the honest
 * answer needs a button. These tests hold that button to the same standard as the rest of the
 * project: the PASS comes from the rule set, through the real parser and the real verifier.
 *
 * They also hold the FAIL line still. Adding a passing sample must not soften the violating one —
 * if it did, the demo would have traded its strongest claim for its weakest.
 */

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import { resolver, __setBundleFactoryForTests, fixtureBundle } from '../src/forge/resolvers';

interface ResolverInternals {
  getFunction(key: string): ((args: { payload: unknown; context: unknown }) => unknown) | undefined;
}

const internals = resolver as unknown as ResolverInternals;

function call(key: string, payload: Record<string, unknown> = {}, context: Record<string, unknown> = {}) {
  const fn = internals.getFunction(key);
  assert.ok(fn, `resolver ${key} is not registered`);
  return Promise.resolve(fn({ payload, context })) as Promise<Record<string, unknown>>;
}

const context = { accountId: 'test-account', cloudId: 'demo-cloud' };

before(() => {
  __setBundleFactoryForTests(async () => fixtureBundle());
});

after(() => {
  __setBundleFactoryForTests(null);
});

/* ------------------------------- compliant ------------------------------- */

test('the compliant sample returns PASS through verifyDiff, with nothing left to fix', async () => {
  const draft = (await call('getCompliantDraft', { issueKey: 'PAY-4' }, context)) as {
    ok: boolean;
    draft: {
      passesAsIs: boolean;
      form: { rollbackPlan: string; linkedIssues: string; approvals: string; checklist: unknown[] };
      diff: string;
    };
  };
  assert.equal(draft.ok, true, 'the compliant draft must be buildable for the seeded issue');

  const verified = (await call(
    'verifyDiff',
    {
      issueKey: 'PAY-4',
      diff: draft.draft.diff,
      rollbackPlan: draft.draft.form.rollbackPlan,
      linkedIssues: draft.draft.form.linkedIssues,
      approvals: draft.draft.form.approvals,
      checklist: JSON.stringify(draft.draft.form.checklist),
    },
    context,
  )) as { ok: boolean; verdict?: string; counts?: { failed: number; blockersFailed: number }; error?: string };

  assert.equal(verified.error, undefined, `verifyDiff errored: ${verified.error}`);
  assert.equal(verified.verdict, 'PASS', 'the compliant sample must reach PASS on the fixture rules');
  assert.equal(verified.counts?.failed, 0);
  assert.equal(verified.counts?.blockersFailed, 0);
});

test('the compliant sample really does require its form fields', async () => {
  // If the diff alone passed, the form half would be theatre — and a judge who cleared the fields
  // would still see PASS while the gate ignored an unattested checklist and an unapproved team.
  const draft = (await call('getCompliantDraft', { issueKey: 'PAY-4' }, context)) as {
    draft: { diff: string };
  };
  const bare = (await call('verifyDiff', { issueKey: 'PAY-4', diff: draft.draft.diff }, context)) as {
    verdict?: string;
  };
  assert.equal(bare.verdict, 'FAIL', 'the same diff without attestations/approvals must still fail');
});

test('the violating sample still FAILs after the compliant one exists', async () => {
  const draft = (await call('getSampleDraft', { issueKey: 'PAY-4' }, context)) as {
    ok: boolean;
    draft: { diff: string; expectFail: string[] };
  };
  assert.equal(draft.ok, true);

  const verified = (await call('verifyDiff', { issueKey: 'PAY-4', diff: draft.draft.diff }, context)) as {
    verdict?: string;
    checks?: { invariantId: string; verdict: string }[];
  };
  assert.equal(verified.verdict, 'FAIL');
  const failing = (verified.checks ?? []).filter((c) => c.verdict === 'fail').map((c) => c.invariantId);
  for (const id of draft.draft.expectFail) {
    assert.ok(failing.includes(id), `${id} was expected to fail; failing were ${failing.join(', ')}`);
  }
});

test('the two samples are mutually exclusive, so the preview always describes the loaded change', async () => {
  const violating = (await call('getSampleDraft', { issueKey: 'PAY-4' }, context)) as { draft: { diff: string } };
  const compliant = (await call('getCompliantDraft', { issueKey: 'PAY-4' }, context)) as { draft: { diff: string } };
  assert.notEqual(violating.draft.diff, compliant.draft.diff);
});

test('a compliant draft names the open prerequisite instead of promising a PASS', async () => {
  // PAY-91 is Done in the fixtures, so `passesAsIs` is true there. The honest branch has to exist
  // for the real case — a judge's own prerequisite is usually still open — so it is asserted on
  // the builder directly with a reopened prerequisite.
  const { demoSnapshot } = await import('../fixtures/snapshot');
  const { compileContext } = await import('../src/core/compiler');
  const { buildCompliantDraft } = await import('../src/core/sample-draft');

  const reopened = structuredClone(demoSnapshot) as typeof demoSnapshot;
  const prerequisite = reopened.jira.issues.find((i) => i.key === 'PAY-91');
  assert.ok(prerequisite);
  prerequisite.status = 'In Progress';
  prerequisite.statusCategory = 'indeterminate';

  const compiled = compileContext(reopened, 'PAY-4');
  const draft = buildCompliantDraft(compiled, reopened, 'PAY-4', reopened.now);
  assert.ok(draft);
  assert.equal(draft.passesAsIs, false);
  assert.deepEqual(draft.prerequisite.openPrerequisites.map((p) => p.key), ['PAY-91']);
});
