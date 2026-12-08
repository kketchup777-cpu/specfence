/**
 * Verifier tests.
 *
 * Each invariant kind gets one test that proves it *fails* on a real violation and one that
 * proves it *passes* on a clean change. A rule that can only pass is decoration; a rule that
 * can only fail is a broken gate.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { compileContext } from '../src/core/compiler';
import { evaluate, failedCheckIds, rankChecks, summarize, verifyChange } from '../src/core/verifier';
import { parseUnifiedDiff } from '../src/core/diff';
import { baselineDiff, baselineProposal, demoSnapshot } from '../fixtures/snapshot';
import type { ChangeProposal, SiteSnapshot } from '../src/core/types';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const NOW = demoSnapshot.now;

function compiledFor(issueKey = 'PAY-4', snapshot: SiteSnapshot = demoSnapshot) {
  return compileContext(snapshot, issueKey);
}

function goodProposal(): ChangeProposal {
  return clone(baselineProposal);
}

function check(report: ReturnType<typeof verifyChange>, id: string) {
  const result = report.checks.find((c) => c.invariantId === id);
  assert.ok(result, `expected a check for ${id}, saw ${report.checks.map((c) => c.invariantId).join(', ')}`);
  return result;
}

test('the baseline change passes every invariant', () => {
  const report = verifyChange(compiledFor(), goodProposal(), demoSnapshot, { now: NOW });

  assert.equal(report.verdict, 'PASS');
  assert.equal(report.counts.failed, 0);
  assert.ok(report.counts.passed >= 10, `expected most rules to run, got ${report.counts.passed}`);
  assert.equal(report.counts.blockersFailed, 0);
  assert.deepEqual(report.warnings, []);
});

test('forbidden-pattern fails on md5 and cites the evidence line', () => {
  const proposal = goodProposal();
  proposal.changedFiles[0].addedLines.push(
    "const legacy = createHash('md5').update(tenantId).digest('hex');",
  );
  const report = verifyChange(compiledFor(), proposal, demoSnapshot, { now: NOW });
  const result = check(report, 'INV-AUTH-01');

  assert.equal(result.verdict, 'fail');
  assert.match(result.reason, /forbidden construct/);
  assert.ok(result.evidence.some((e) => e.includes('md5')), JSON.stringify(result.evidence));
  assert.equal(report.verdict, 'FAIL');
});

test('forbidden-pattern only looks at added lines, not removed ones', () => {
  const proposal = goodProposal();
  proposal.changedFiles.push({
    path: 'src/auth/legacy.ts',
    status: 'modified',
    removedLines: ["const digest = createHash('md5').update(token).digest('hex');"],
    addedLines: ['const digest = createHash(\'sha256\').update(token).digest(\'hex\');'],
  });
  const report = verifyChange(compiledFor(), proposal, demoSnapshot, { now: NOW });
  assert.equal(check(report, 'INV-AUTH-01').verdict, 'pass');
});

test('forbidden-pattern is scoped: an out-of-scope path is not inspected', () => {
  const proposal = goodProposal();
  proposal.changedFiles.push({
    path: 'tools/scripts/rehash.ts',
    status: 'modified',
    removedLines: [],
    addedLines: ["const h = createHash('md5');"],
  });
  const report = verifyChange(compiledFor(), proposal, demoSnapshot, { now: NOW });
  assert.equal(check(report, 'INV-AUTH-01').verdict, 'pass');
});

test('forbidden-dependency fails on a denied package and passes on an allowed one', () => {
  const denied = goodProposal();
  denied.addedDependencies.push({ name: 'md5', version: '2.3.0', scope: 'runtime' });
  const deniedReport = verifyChange(compiledFor(), denied, demoSnapshot, { now: NOW });
  const deniedResult = check(deniedReport, 'INV-AUTH-02');
  assert.equal(deniedResult.verdict, 'fail');
  assert.match(deniedResult.reason, /md5/);

  const allowed = goodProposal();
  allowed.addedDependencies.push({ name: 'zod', version: '3.23.8', scope: 'runtime' });
  const allowedReport = verifyChange(compiledFor(), allowed, demoSnapshot, { now: NOW });
  assert.equal(check(allowedReport, 'INV-AUTH-02').verdict, 'pass');
});

test('forbidden-dependency skips when only dev-scope additions are present', () => {
  const proposal = goodProposal();
  proposal.addedDependencies.push({ name: 'request', version: '2.88.2', scope: 'dev' });
  const report = verifyChange(compiledFor(), proposal, demoSnapshot, { now: NOW });
  assert.equal(check(report, 'INV-AUTH-02').verdict, 'skipped');
});

test('required-link fails when the prerequisite is reopened', () => {
  const report = verifyChange(compiledFor(), goodProposal(), demoSnapshot, {
    now: NOW,
    overrides: { issueStatus: [{ issueKey: 'PAY-91', status: 'In Progress' }] },
  });
  const result = check(report, 'INV-AUTH-03');
  assert.equal(result.verdict, 'fail');
  assert.match(result.reason, /In Progress/);
});

test('required-link accepts any status in Jira\'s Done category, not just English names', () => {
  // A localised or renamed workflow says "Klar", "Fertig" or "Shipped" and is still finished. The
  // rule used to match status *names* only, which made it unusable outside an unmodified English
  // board: the prerequisite was genuinely closed and the gate still failed the change.
  const renamed = clone(demoSnapshot);
  const prerequisite = renamed.jira.issues.find((i) => i.key === 'PAY-91');
  assert.ok(prerequisite);
  prerequisite.status = 'Klar';
  prerequisite.statusCategory = 'done';

  const report = verifyChange(compiledFor(), goodProposal(), renamed, { now: NOW });
  const result = check(report, 'INV-AUTH-03');
  assert.equal(result.verdict, 'pass');
  assert.match(result.reason, /Klar/);
});

test('a Done-category override still replaces the snapshot\'s category', () => {
  // The counter-case: reopening a prerequisite must fail even though the snapshot says `done`,
  // or a sabotage case that reopens it would be silently rescued by stale context.
  const report = verifyChange(compiledFor(), goodProposal(), demoSnapshot, {
    now: NOW,
    overrides: { issueStatus: [{ issueKey: 'PAY-91', status: 'Klar' }] },
  });
  assert.equal(check(report, 'INV-AUTH-03').verdict, 'fail');
});

test('required-link fails when the link is not declared, even if the ticket is closed', () => {
  const proposal = goodProposal();
  proposal.linkedIssues = [];
  const report = verifyChange(compiledFor(), proposal, demoSnapshot, { now: NOW });
  const result = check(report, 'INV-AUTH-03');

  assert.equal(result.verdict, 'fail');
  assert.match(result.reason, /never declares the link|not traceable/);
});

test('doc-freshness fails when the governing ADR is past its cadence', () => {
  const staleAt = new Date(Date.parse(NOW) - 120 * 86_400_000).toISOString();
  const report = verifyChange(compiledFor(), goodProposal(), demoSnapshot, {
    now: NOW,
    overrides: { pageReview: [{ pageId: '910103', reviewedAt: staleAt }] },
  });
  const result = check(report, 'INV-DATA-01');

  assert.equal(result.verdict, 'fail');
  assert.match(result.reason, /120\.0d ago \(limit 30d\)/);
});

test('doc-freshness skips when the change never touches its paths', () => {
  const proposal = goodProposal();
  proposal.changedFiles = proposal.changedFiles.filter((f) => !f.path.startsWith('migrations/'));
  const report = verifyChange(compiledFor(), proposal, demoSnapshot, { now: NOW });
  assert.equal(check(report, 'INV-DATA-01').verdict, 'skipped');
});

test('goal-alignment fails for an at-risk goal with no rollback plan', () => {
  const proposal = goodProposal();
  proposal.artifacts.rollbackPlan = null;
  const report = verifyChange(compiledFor(), proposal, demoSnapshot, { now: NOW });
  const result = check(report, 'INV-GOAL-01');

  assert.equal(result.verdict, 'fail');
  assert.match(result.reason, /at-risk/);
});

test('goal-alignment fails when the goal leaves its allowed status set', () => {
  const report = verifyChange(compiledFor(), goodProposal(), demoSnapshot, {
    now: NOW,
    overrides: { goalStatus: [{ goalId: 'goal-77', status: 'cancelled' }] },
  });
  assert.equal(check(report, 'INV-GOAL-01').verdict, 'fail');
});

test('checklist-coverage fails on an omitted item as well as an unchecked one', () => {
  const omitted = goodProposal();
  omitted.checklist = omitted.checklist.filter((c) => c.id !== '910101:item-2');
  const omittedReport = verifyChange(compiledFor(), omitted, demoSnapshot, { now: NOW });
  const omittedResult = check(omittedReport, 'INV-CHECK-01');
  assert.equal(omittedResult.verdict, 'fail');
  assert.match(omittedResult.reason, /never attested/);

  const unchecked = goodProposal();
  unchecked.checklist = unchecked.checklist.map((c) =>
    c.id === '910101:item-3' ? { ...c, checked: false } : c,
  );
  const uncheckedReport = verifyChange(compiledFor(), unchecked, demoSnapshot, { now: NOW });
  const uncheckedResult = check(uncheckedReport, 'INV-CHECK-01');
  assert.equal(uncheckedResult.verdict, 'fail');
  assert.match(uncheckedResult.reason, /still open/);
});

test('required-artifact fails when a migrations change declares nothing to run', () => {
  const proposal = goodProposal();
  proposal.changedFiles = proposal.changedFiles.filter((f) => !f.path.startsWith('migrations/'));
  proposal.changedFiles.push({
    path: 'migrations/0008_add_tenant_index.sql',
    status: 'added',
    removedLines: [],
    addedLines: ['CREATE INDEX ledger_tenant_idx ON ledger (tenant_id);'],
  });
  // The artifact list is what a caller declares, not what the path implies.
  proposal.artifacts.migrations = [];
  const report = verifyChange(compiledFor(), proposal, demoSnapshot, { now: NOW });
  const result = check(report, 'INV-DATA-02');

  assert.equal(result.verdict, 'fail');
  assert.match(result.reason, /declares no migration/);
});

test('ownership-approval fails on a missing approval and on an expired one', () => {
  const missing = goodProposal();
  missing.approvals = missing.approvals.filter((a) => a.teamId !== 'team-security');
  const missingReport = verifyChange(compiledFor(), missing, demoSnapshot, { now: NOW });
  assert.equal(check(missingReport, 'INV-OWN-01').verdict, 'fail');
  assert.match(check(missingReport, 'INV-OWN-01').reason, /No approval/);

  const expired = goodProposal();
  expired.approvals = expired.approvals.map((a) =>
    a.teamId === 'team-security'
      ? { ...a, approvedAt: new Date(Date.parse(NOW) - 60 * 86_400_000).toISOString() }
      : a,
  );
  const expiredReport = verifyChange(compiledFor(), expired, demoSnapshot, { now: NOW });
  const expiredResult = check(expiredReport, 'INV-OWN-01');
  assert.equal(expiredResult.verdict, 'fail');
  assert.match(expiredResult.reason, /limit 21d/);
});

test('scope-boundary fails on a denied path and on an unrelated prefix', () => {
  const denied = goodProposal();
  denied.changedFiles.push({
    path: 'vendor/third_party/client.ts',
    status: 'modified',
    removedLines: [],
    addedLines: ['export const bypass = true;'],
  });
  const deniedReport = verifyChange(compiledFor(), denied, demoSnapshot, { now: NOW });
  const deniedResult = check(deniedReport, 'INV-AUTH-04');
  assert.equal(deniedResult.verdict, 'fail');
  assert.match(deniedResult.reason, /denied path/);

  const outside = goodProposal();
  outside.changedFiles.push({
    path: 'scratch/notes.md',
    status: 'added',
    removedLines: [],
    addedLines: ['scratch'],
  });
  const outsideReport = verifyChange(compiledFor(), outside, demoSnapshot, { now: NOW });
  const outsideResult = check(outsideReport, 'INV-AUTH-04');
  assert.equal(outsideResult.verdict, 'fail');
  assert.match(outsideResult.reason, /outside the allowed prefixes/);
});

test('a single blocker failure flips the whole report to FAIL', () => {
  const proposal = goodProposal();
  proposal.addedDependencies.push({ name: 'md5', version: '2.3.0', scope: 'runtime' });
  const report = verifyChange(compiledFor(), proposal, demoSnapshot, { now: NOW });

  assert.equal(report.verdict, 'FAIL');
  assert.equal(report.counts.blockersFailed, 1);
  assert.ok(report.counts.passed > 0, 'a FAIL must not hide the rules that did pass');
});

test('the same inputs always produce the same report and fingerprints', () => {
  const compiled = compiledFor();
  const a = verifyChange(compiled, goodProposal(), demoSnapshot, { now: NOW });
  const b = verifyChange(compiledFor(), goodProposal(), demoSnapshot, { now: NOW });

  assert.deepEqual(a.checks, b.checks);
  assert.equal(a.invariantSetHash, b.invariantSetHash);
  assert.equal(a.proposalFingerprint, b.proposalFingerprint);
  assert.equal(a.contextFingerprint, b.contextFingerprint);
});

test('proposal field order does not change the proposal fingerprint', () => {
  const a = goodProposal();
  const b = goodProposal();
  b.changedFiles.reverse();
  b.checklist.reverse();
  b.approvals.reverse();
  b.linkedIssues = [...b.linkedIssues].reverse();

  const ra = verifyChange(compiledFor(), a, demoSnapshot, { now: NOW });
  const rb = verifyChange(compiledFor(), b, demoSnapshot, { now: NOW });
  assert.equal(ra.proposalFingerprint, rb.proposalFingerprint);
  assert.equal(ra.verdict, rb.verdict);
});

test('an evaluator that throws becomes WARN, never a silent pass', () => {
  const compiled = compiledFor();
  const broken = clone(compiled.invariants[0]);
  broken.spec = null as never;

  const result = evaluate(broken, {
    snapshot: demoSnapshot,
    proposal: goodProposal(),
    compiled,
    now: NOW,
    overrides: {},
  });
  assert.equal(result.verdict, 'warn');
  assert.match(result.reason, /could not complete/);
});

test('summarize counts every verdict class exactly once', () => {
  const report = verifyChange(compiledFor(), goodProposal(), demoSnapshot, { now: NOW });
  const { counts } = summarize(report.checks);

  assert.equal(
    counts.passed + counts.failed + counts.warned + counts.skipped,
    counts.active,
    'verdict classes must partition the check set',
  );
});

test('an issue with no invariants produces PASS plus an explicit warning', () => {
  const lonely = clone(demoSnapshot);
  for (const issue of lonely.jira.issues) {
    if (issue.key !== 'PAY-91') continue;
    issue.adrPageIds = [];
    issue.labels = [];
    issue.links = [];
  }
  lonely.twg.issueGoals = lonely.twg.issueGoals.filter((g) => g.issueKey !== 'PAY-91');

  const compiled = compileContext(lonely, 'PAY-91');
  const report = verifyChange(compiled, { ...goodProposal(), issueKey: 'PAY-91' }, lonely, { now: NOW });

  assert.equal(report.verdict, 'PASS');
  assert.equal(report.counts.active, 0);
  assert.ok(
    report.warnings.some((w) => w.includes('nothing was checked')),
    `expected a vacuous-pass warning, saw ${JSON.stringify(report.warnings)}`,
  );
});

test('rankChecks puts failures first, ordered by severity', () => {
  const report = verifyChange(compiledFor(), {
    ...goodProposal(),
    artifacts: { migrations: [], runbook: null, rollbackPlan: null },
    approvals: [],
  }, demoSnapshot, { now: NOW });

  const ranked = rankChecks(report.checks);
  assert.equal(ranked[0].verdict, 'fail');
  const firstMajorIndex = ranked.findIndex((c) => c.verdict === 'fail' && c.severity === 'major');
  const lastBlockerIndex = ranked.map((c) => c.verdict === 'fail' && c.severity === 'blocker').lastIndexOf(true);
  assert.ok(lastBlockerIndex < firstMajorIndex, 'blockers must rank above major failures');
});

test('failedCheckIds returns a sorted, deduplicated list', () => {
  const proposal = goodProposal();
  proposal.addedDependencies.push({ name: 'md5', version: '1.0.0', scope: 'runtime' });
  proposal.artifacts.migrations = [];
  const report = verifyChange(compiledFor(), proposal, demoSnapshot, { now: NOW });
  const ids = failedCheckIds(report);

  assert.deepEqual(ids, [...ids].sort());
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes('INV-AUTH-02'));
  assert.ok(ids.includes('INV-DATA-02'));
});

test('the diff parser feeds the verifier end to end', () => {
  const parsed = parseUnifiedDiff(baselineDiff, {
    issueKey: 'PAY-4',
    submittedAt: NOW,
    checklist: baselineProposal.checklist,
    approvals: baselineProposal.approvals,
    linkedIssues: baselineProposal.linkedIssues,
    artifacts: { rollbackPlan: baselineProposal.artifacts.rollbackPlan },
  });
  const report = verifyChange(compiledFor(), parsed, demoSnapshot, { now: NOW });

  assert.equal(report.verdict, 'PASS');
  assert.ok(parsed.changedFiles.some((f) => f.path === 'src/api/rate-limit.ts'));
  assert.deepEqual(parsed.artifacts.migrations, ['migrations/0007_rate_limit_buckets.sql']);
});
