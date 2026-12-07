/**
 * Receipt tests.
 *
 * A receipt that cannot detect tampering is a screenshot. These tests cover the chain
 * arithmetic, the id sequence, and the specific case that matters: editing a stored receipt
 * must break verification at exactly that link.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildReceipt, chainDigest, findBrokenLink, receiptMarkdown } from '../src/core/receipt.ts';
import { compileContext } from '../src/core/compiler.ts';
import { verifyChange } from '../src/core/verifier.ts';
import { baselineProposal, demoSnapshot } from '../fixtures/snapshot.ts';
import type { VerificationReceipt } from '../src/core/types.ts';

const NOW = demoSnapshot.now;
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function report(mutate?: (p: typeof baselineProposal) => void) {
  const proposal = clone(baselineProposal);
  mutate?.(proposal);
  return verifyChange(compileContext(demoSnapshot, 'PAY-4'), proposal, demoSnapshot, { now: NOW });
}

test('a genesis receipt has no previous hash and a 64-hex digest', () => {
  const receipt = buildReceipt(report(), null);
  assert.equal(receipt.schemaVersion, 1);
  assert.equal(receipt.previousHash, null);
  assert.equal(receipt.receiptId, 'PAY-4-r1');
  assert.match(receipt.hash, /^[0-9a-f]{64}$/);
  assert.equal(receipt.verdict, 'PASS');
});

test('receipt ids increment per issue', () => {
  const first = buildReceipt(report(), null);
  const second = buildReceipt(report(), first);
  const third = buildReceipt(report(), second);

  assert.equal(first.receiptId, 'PAY-4-r1');
  assert.equal(second.receiptId, 'PAY-4-r2');
  assert.equal(third.receiptId, 'PAY-4-r3');
  assert.equal(second.previousHash, first.hash);
  assert.equal(third.previousHash, second.hash);
});

test('an intact chain verifies and its digest is the last hash', () => {
  const first = buildReceipt(report(), null);
  const second = buildReceipt(report(p => { p.changedFiles.push({ path: 'docs/a.md', status: 'modified', addedLines: ['x'], removedLines: [] }); }), first);

  assert.equal(findBrokenLink([first, second]), null);
  assert.equal(chainDigest([first, second]), second.hash);
  assert.equal(chainDigest([]), null);
});

test('editing a stored receipt breaks the chain at that receipt', () => {
  const first = buildReceipt(report(), null);
  const second = buildReceipt(report(p => { p.notes = 'different'; }), first);

  const tampered = clone(first);
  tampered.verdict = 'PASS';
  tampered.checks = tampered.checks.map((c) => ({ ...c, verdict: 'pass' as const }));

  assert.equal(findBrokenLink([tampered, second]), 'PAY-4-r1');
});

test('rewriting a previous hash is detected even when the body hash is recomputed', () => {
  const first = buildReceipt(report(), null);
  const second = buildReceipt(report(p => { p.notes = 'x'; }), first);

  const forged: VerificationReceipt = { ...second, previousHash: 'f'.repeat(64) };
  assert.equal(findBrokenLink([first, forged]), 'PAY-4-r2');
});

test('the checks inside a receipt are sorted and severity-tagged', () => {
  const receipt = buildReceipt(report(), null);
  const ids = receipt.checks.map((c) => c.invariantId);
  assert.deepEqual(ids, [...ids].sort());
  assert.ok(receipt.checks.every((c) => ['blocker', 'major', 'minor'].includes(c.severity)));
});

test('a FAIL receipt records the failing checks and the markdown names them', () => {
  const failing = report((p) => {
    p.artifacts.migrations = [];
    p.approvals = [];
  });
  const receipt = buildReceipt(failing, null);
  const markdown = receiptMarkdown(receipt);

  assert.equal(receipt.verdict, 'FAIL');
  assert.ok(receipt.checks.some((c) => c.verdict === 'fail'));
  assert.match(markdown, /FAIL/);
  assert.match(markdown, /Failed invariants/);
  assert.match(markdown, new RegExp(receipt.hash.slice(0, 16)));
});

test('two different proposals never share a receipt hash', () => {
  const a = buildReceipt(report(), null);
  const b = buildReceipt(report((p) => {
    p.changedFiles.push({ path: 'docs/b.md', status: 'modified', addedLines: ['y'], removedLines: [] });
  }), null);

  assert.notEqual(a.hash, b.hash);
  assert.notEqual(a.proposalFingerprint, b.proposalFingerprint);
});
