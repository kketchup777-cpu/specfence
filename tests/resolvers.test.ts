/**
 * Resolver parity tests.
 *
 * The offline demo panel and the in-Jira panel read the same UI bundle. If they can disagree,
 * the demo stops being evidence of what the app does. These tests pin them together: the
 * resolver payload and `src/ui/panel-data.json` must produce the same verdict and the same
 * receipt hash from the same snapshot.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { bylineResolver, panelResolver } from '../src/forge/resolvers.ts';
import { demoSnapshot, PAGE_AUTH } from '../fixtures/snapshot.ts';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const committed = JSON.parse(readFileSync(join(repoRoot, 'src', 'ui', 'panel-data.json'), 'utf8')) as {
  report: { verdict: string; counts: { active: number } };
  receipt: { hash: string; receiptId: string };
  sabotage: { violations: number; violationsDetected: number; passed: boolean };
  clean: { report: { verdict: string } };
  submission: { author: string };
};

test('the resolver and the committed demo payload agree exactly', async () => {
  const resolved = await panelResolver({ extension: { issue: { key: 'PAY-4' } } });

  assert.equal(resolved.report.verdict, committed.report.verdict);
  assert.equal(resolved.report.counts.active, committed.report.counts.active);
  assert.equal(resolved.receipt.hash, committed.receipt.hash, 'receipt hashes must not diverge');
  assert.equal(resolved.receipt.receiptId, committed.receipt.receiptId);
  assert.equal(resolved.sabotage.violations, committed.sabotage.violations);
  assert.equal(resolved.sabotage.violationsDetected, committed.sabotage.violationsDetected);
  assert.equal(resolved.clean.report.verdict, committed.clean.report.verdict);
  assert.equal(resolved.submission.author, committed.submission.author);
});

test('the panel opens on a blocked draft, not on a green baseline', async () => {
  const resolved = await panelResolver({ extension: { issue: { key: 'PAY-4' } } });
  const failing = resolved.report.checks.filter((c) => c.verdict === 'fail');
  const kinds = new Set(failing.map((c) => c.kind));

  assert.equal(resolved.report.verdict, 'FAIL');
  assert.equal(failing.length, 3);
  assert.equal(kinds.size, 3, 'the first impression must span distinct rule kinds');
  assert.equal(resolved.clean.report.verdict, 'PASS', 'the compliant fix must pass the same rules');
});

test('an unknown issue falls back to the demo rule set and says so', async () => {
  const resolved = await panelResolver({ extension: { issue: { key: 'OTHER-99' } } });

  assert.equal(resolved.issueKey, 'PAY-4');
  assert.equal(resolved.requestedIssueKey, 'OTHER-99');
  assert.equal(resolved.pendingDemoSelection, true);
  assert.ok(resolved.compiled.invariants.length > 0, 'a fallback must still be a working panel');
});

test('the resolver works with no context at all', async () => {
  const resolved = await panelResolver({});
  assert.equal(resolved.issueKey, 'PAY-4');
  assert.equal(resolved.pendingDemoSelection, false);
  assert.equal(resolved.report.verdict, 'FAIL');
});

test('the byline resolver attributes rules to the page that authored them', async () => {
  const resolved = await bylineResolver({ extension: { content: { id: PAGE_AUTH } } });

  assert.equal(resolved.knownPage, true);
  const ids = resolved.invariants.map((i) => i.id);
  assert.ok(ids.includes('INV-AUTH-01'));
  assert.ok(ids.includes('INV-AUTH-03'));
  assert.ok(
    resolved.invariants.every((i) => i.source.id === PAGE_AUTH),
    'a byline must never attribute another page’s rule to this page',
  );
  assert.ok(resolved.derivedCount > 0, 'derived rules must be counted separately');
});

test('the byline resolver is honest about an unknown page', async () => {
  const resolved = await bylineResolver({ extension: { content: { id: '000000' } } });
  assert.equal(resolved.knownPage, false);
  assert.deepEqual(resolved.invariants, []);
});

test('the panel payload reports a tamper-evident chain state', async () => {
  const resolved = await panelResolver({ extension: { issue: { key: 'PAY-4' } } });
  assert.equal(typeof resolved.chain.intact, 'boolean');
  assert.equal(resolved.chain.intact, true);
  assert.ok(resolved.chain.length >= 0);
});

test('the demo snapshot the resolver falls back to is the one the fixtures export', async () => {
  const resolved = await panelResolver({ extension: { issue: { key: 'GHOST-1' } } });
  assert.equal(resolved.site.cloudId, demoSnapshot.site.cloudId);
  assert.equal(resolved.now, demoSnapshot.now);
});
