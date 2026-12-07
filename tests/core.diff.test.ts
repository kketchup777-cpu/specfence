/**
 * Diff parser tests.
 *
 * The parser is the boundary where an external agent's text becomes a verdict input. Every
 * failure mode here would either fabricate evidence or silently drop it, so the tests cover
 * malformed input, odd-but-real git output, and dependency classification.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parseUnifiedDiff } from '../src/core/diff.ts';
import { normalizeProposal, proposalFingerprint } from '../src/core/proposal.ts';
import { baselineDiff, NOW } from '../fixtures/snapshot.ts';

const opts = { issueKey: 'PAY-4', submittedAt: NOW, author: 'test-agent' };

test('parses a real multi-file diff into structured files', () => {
  const proposal = parseUnifiedDiff(baselineDiff, opts);

  assert.equal(proposal.changedFiles.length, 2);
  const api = proposal.changedFiles.find((f) => f.path === 'src/api/rate-limit.ts');
  assert.ok(api);
  assert.equal(api.status, 'added');
  assert.ok(api.addedLines.length >= 10);
  assert.ok(api.addedLines.some((l) => l.includes('createHash')));
  assert.deepEqual(api.removedLines, []);
});

test('infers an added migration as a declared artifact', () => {
  const proposal = parseUnifiedDiff(baselineDiff, opts);
  assert.deepEqual(proposal.artifacts.migrations, ['migrations/0007_rate_limit_buckets.sql']);
});

test('parses a bare +++ header diff without a diff --git preamble', () => {
  const bare = [
    '--- a/src/auth/session.ts',
    '+++ b/src/auth/session.ts',
    '@@ -1,3 +1,4 @@',
    ' const a = 1;',
    "+const digest = createHash('md5').update(x).digest('hex');",
    ' const b = 2;',
  ].join('\n');

  const proposal = parseUnifiedDiff(bare, opts);
  assert.equal(proposal.changedFiles.length, 1);
  assert.equal(proposal.changedFiles[0].path, 'src/auth/session.ts');
  assert.ok(proposal.changedFiles[0].addedLines.some((l) => l.includes('md5')));
});

test('classifies package.json dependency additions by scope', () => {
  const withDeps = [
    'diff --git a/package.json b/package.json',
    '--- a/package.json',
    '+++ b/package.json',
    '@@ -10,6 +10,8 @@',
    '   "dependencies": {',
    '+    "md5": "^2.3.0",',
    '+    "zod": "^3.23.8",',
    '   },',
    '   "devDependencies": {',
    '+    "vitest": "^2.1.0",',
    '   }',
  ].join('\n');

  const proposal = parseUnifiedDiff(withDeps, opts);
  const names = proposal.addedDependencies.map((d) => `${d.name}:${d.scope}`);
  assert.ok(names.includes('md5:runtime'), names.join(', '));
  assert.ok(names.includes('zod:runtime'), names.join(', '));
  assert.ok(names.includes('vitest:dev'), names.join(', '));
});

test('does not treat package.json metadata keys as dependencies', () => {
  const meta = [
    'diff --git a/package.json b/package.json',
    '+++ b/package.json',
    '@@ -1,4 +1,5 @@',
    ' {',
    '+  "version": "1.2.3",',
    '+  "description": "a dependency-free gate",',
    '   "name": "specfence"',
    ' }',
  ].join('\n');

  const proposal = parseUnifiedDiff(meta, opts);
  assert.deepEqual(proposal.addedDependencies, []);
});

test('honours explicit artifacts over inference', () => {
  const proposal = parseUnifiedDiff(baselineDiff, {
    ...opts,
    artifacts: { migrations: [], runbook: 'docs/runbook.md', rollbackPlan: 'Revert by redeploy.' },
  });
  assert.deepEqual(proposal.artifacts.migrations, [], 'an explicit empty list must win');
  assert.equal(proposal.artifacts.runbook, 'docs/runbook.md');
  assert.equal(proposal.artifacts.rollbackPlan, 'Revert by redeploy.');
});

test('an unparseable payload becomes a note, not a fabricated file list', () => {
  const proposal = parseUnifiedDiff('this is not a diff at all', opts);
  assert.deepEqual(proposal.changedFiles, []);
  assert.match(proposal.notes, /No `diff --git` or `\+\+\+ b\/…` file header/);
});

test('a header with no changed lines is recorded honestly', () => {
  const empty = ['diff --git a/src/a.ts b/src/a.ts', '+++ b/src/a.ts'].join('\n');
  const proposal = parseUnifiedDiff(empty, opts);
  assert.equal(proposal.changedFiles.length, 1);
  assert.match(proposal.notes, /no changed lines were captured/);
});

test('a deleted file keeps its status and removed lines', () => {
  const deleted = [
    'diff --git a/src/auth/legacy.ts b/src/auth/legacy.ts',
    'deleted file mode 100644',
    '--- a/src/auth/legacy.ts',
    '+++ /dev/null',
    '@@ -1,2 +0,0 @@',
    "-const digest = createHash('md5');",
    '-export default digest;',
  ].join('\n');

  const proposal = parseUnifiedDiff(deleted, opts);
  const file = proposal.changedFiles.find((f) => f.path === 'src/auth/legacy.ts');
  assert.ok(file);
  assert.equal(file.status, 'deleted');
  assert.equal(file.removedLines.length, 2);
  assert.ok(file.removedLines[0].includes('md5'));
});

test('a renamed file is marked as renamed and keeps its path', () => {
  const renamed = [
    'diff --git a/src/auth/old.ts b/src/auth/new.ts',
    'similarity index 92%',
    'rename from src/auth/old.ts',
    'rename to src/auth/new.ts',
    '--- a/src/auth/old.ts',
    '+++ b/src/auth/new.ts',
    '@@ -1 +1 @@',
    '-export const policy = "v2";',
    '+export const policy = "v3";',
  ].join('\n');

  const proposal = parseUnifiedDiff(renamed, opts);
  const file = proposal.changedFiles.find((f) => f.path === 'src/auth/new.ts');
  assert.ok(file);
  assert.equal(file.status, 'renamed');
  assert.equal(file.addedLines[0], 'export const policy = "v3";');
});

test('line counts are preserved exactly (no off-by-one from hunk headers)', () => {
  const diff = [
    'diff --git a/src/x.ts b/src/x.ts',
    '+++ b/src/x.ts',
    '@@ -1,1 +1,3 @@',
    '-old line',
    '+first',
    '+second',
    '+third',
    '\\ No newline at end of file',
  ].join('\n');

  const proposal = parseUnifiedDiff(diff, opts);
  const file = proposal.changedFiles[0];
  assert.deepEqual(file.addedLines, ['first', 'second', 'third']);
  assert.deepEqual(file.removedLines, ['old line']);
});

test('normalisation sorts files, deps, links and checklist deterministically', () => {
  const proposal = normalizeProposal({
    issueKey: 'PAY-4',
    summary: 's',
    author: 'a',
    submittedAt: NOW,
    changedFiles: [
      { path: 'b.ts', status: 'modified', addedLines: [], removedLines: [] },
      { path: 'a.ts', status: 'modified', addedLines: [], removedLines: [] },
    ],
    addedDependencies: [
      { name: 'zzz', version: '1', scope: 'runtime' },
      { name: 'aaa', version: '1', scope: 'runtime' },
    ],
    linkedIssues: ['PAY-92', 'PAY-91', 'PAY-91'],
    checklist: [
      { id: 'item-2', text: '', checked: true },
      { id: 'item-1', text: '', checked: false },
    ],
    approvals: [],
    artifacts: { migrations: ['m2', 'm1', 'm1'], runbook: null, rollbackPlan: null },
    notes: '',
  });

  assert.deepEqual(proposal.changedFiles.map((f) => f.path), ['a.ts', 'b.ts']);
  assert.deepEqual(proposal.addedDependencies.map((d) => d.name), ['aaa', 'zzz']);
  assert.deepEqual(proposal.linkedIssues, ['PAY-91', 'PAY-92']);
  assert.deepEqual(proposal.checklist.map((c) => c.id), ['item-1', 'item-2']);
  assert.deepEqual(proposal.artifacts.migrations, ['m1', 'm2']);
});

test('the proposal fingerprint covers file content, not just file names', () => {
  const base = parseUnifiedDiff(baselineDiff, opts);
  const mutated = parseUnifiedDiff(
    baselineDiff.replace('sha256', 'sha512'),
    opts,
  );

  assert.notEqual(proposalFingerprint(base), proposalFingerprint(mutated));
});
