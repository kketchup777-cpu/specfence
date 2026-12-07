/**
 * End-to-end service tests.
 *
 * These exercise the exact code path the Jira panel, Rovo Chat, and an external MCP client
 * share. If these pass, a verdict in the panel is provably the same verdict an agent got.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  SpecFenceService,
  attestationsRequired,
  buildProposal,
  handleGetContext,
  handleSabotage,
  handleVerifyChange,
  parseApprovals,
  parseChecklistField,
  parseLinkedIssues,
  requireIssueKey,
} from '../src/forge/service.ts';
import { FixtureGateway } from '../src/forge/fixture-gateway.ts';
import { MemoryReceiptStore, ForgeReceiptStore } from '../src/forge/receipt-store.ts';
import { baselineDiff, baselineProposal, demoSnapshot } from '../fixtures/snapshot.ts';
import { parseYaml, asMap } from '../src/lint/yaml.ts';
import { buildSeedPlan } from '../src/forge/seed.ts';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

function service(now = demoSnapshot.now) {
  return new SpecFenceService({
    gateway: new FixtureGateway(),
    store: new MemoryReceiptStore(),
    now: () => now,
  });
}

function verifyPayload(extra: Record<string, string> = {}) {
  return {
    issueKey: 'PAY-4',
    diff: baselineDiff,
    checklist: JSON.stringify(baselineProposal.checklist.map((c) => ({ id: c.id, checked: c.checked }))),
    linkedIssues: 'PAY-91',
    approvals: JSON.stringify(baselineProposal.approvals),
    rollbackPlan: baselineProposal.artifacts.rollbackPlan ?? undefined,
    accountId: 'user-123',
    ...extra,
  };
}

/* ------------------------------ service core ------------------------------ */

test('the service verifies a good change and stores one receipt', async () => {
  const svc = service();
  const outcome = await svc.verify(verifyPayload());

  assert.equal(outcome.report.verdict, 'PASS');
  assert.equal(outcome.receipt.receiptId, 'PAY-4-r1');
  assert.equal((await svc.receiptChain('PAY-4')).length, 1);
});

test('re-verifying the same payload is idempotent', async () => {
  const svc = service();
  await svc.verify(verifyPayload());
  const again = await svc.verify(verifyPayload());

  assert.equal(again.receipt.receiptId, 'PAY-4-r1', 'an identical verdict must not grow the chain');
  assert.equal((await svc.receiptChain('PAY-4')).length, 1);
});

test('a different payload appends a chained receipt', async () => {
  const svc = service();
  await svc.verify(verifyPayload());
  await svc.verify(verifyPayload({ rollbackPlan: 'Different but still valid rollback plan.' }));

  const chain = await svc.receiptChain('PAY-4');
  assert.equal(chain.length, 2);
  assert.equal(chain[1].previousHash, chain[0].hash);
  assert.equal(chain[1].receiptId, 'PAY-4-r2');
});

test('evaluate() never persists', async () => {
  const svc = service();
  await svc.evaluate(verifyPayload());
  assert.equal((await svc.receiptChain('PAY-4')).length, 0);
});

/* ----------------------------- action handlers ---------------------------- */

test('get-decision-context lists the rules and the attestations an agent must supply', async () => {
  const response = await handleGetContext(service(), { issueKey: 'pay-4', accountId: 'u1' });

  assert.equal(response.ok, true);
  assert.match(response.message, /13 active invariant/);
  const data = response.data as {
    invariants: { id: string; source: { title: string } }[];
    requiredAttestations: { checklistIds: string[]; linkedIssues: string[]; approvalTeams: string[]; needsRollbackPlan: boolean };
  };
  assert.ok(data.invariants.some((i) => i.id === 'INV-AUTH-01'));
  assert.ok(data.invariants.every((i) => i.source.title.length > 0));
  assert.deepEqual(data.requiredAttestations.linkedIssues, ['PAY-91']);
  assert.ok(data.requiredAttestations.checklistIds.length >= 6);
  assert.ok(data.requiredAttestations.approvalTeams.includes('team-security'));
  assert.equal(data.requiredAttestations.needsRollbackPlan, true);
});

test('verify-change-invariants returns FAIL with citations for a bad change', async () => {
  const svc = service();
  const badDiff = baselineDiff.replace(
    "  const bucket = createHash('sha256').update(tenantId).digest('hex');",
    "  const bucket = createHash('md5').update(tenantId).digest('hex');",
  );
  const response = await handleVerifyChange(svc, verifyPayload({ diff: badDiff }));

  assert.equal(response.ok, false);
  assert.match(response.message, /^FAIL/);
  const data = response.data as {
    verdict: string;
    checks: { invariantId: string; verdict: string; citation: { title: string } }[];
  };
  const failed = data.checks.find((c) => c.invariantId === 'INV-AUTH-01');
  assert.equal(failed?.verdict, 'fail');
  assert.match(failed?.citation.title ?? '', /ADR-AUTH-03/);
});

test('verify-change-invariants refuses an empty diff instead of passing it', async () => {
  const response = await handleVerifyChange(service(), verifyPayload({ diff: '   ' }));
  assert.equal(response.ok, false);
  assert.equal(response.error, 'DIFF_REQUIRED');
});

test('verify-change-invariants rejects a malformed checklist with a clear error', async () => {
  const response = await handleVerifyChange(service(), verifyPayload({ checklist: '[{bad json' }));
  assert.equal(response.ok, false);
  assert.match(response.message, /checklist must be a JSON array/);
});

test('run-sabotage-check reports the sweep and passes', async () => {
  const response = await handleSabotage(service(), verifyPayload());
  assert.equal(response.ok, true);
  assert.match(response.message, /21\/21 injected violations caught \(100%\)/);

  const data = response.data as { passed: boolean; falsePasses: string[]; coverage: number };
  assert.equal(data.passed, true);
  assert.deepEqual(data.falsePasses, []);
  assert.equal(data.coverage, 1);
});

test('an unknown issue key is rejected at the boundary', async () => {
  const response = await handleGetContext(service(), { issueKey: 'not-a-key', accountId: 'u1' });
  assert.equal(response.ok, false);
  assert.equal(response.error, 'BAD_REQUEST');
  assert.match(response.message, /issueKey must look like/);
});

/* -------------------------------- parsers -------------------------------- */

test('issue keys are validated against a Jira-shaped pattern', () => {
  assert.equal(requireIssueKey({ issueKey: 'pay-4' }), 'PAY-4');
  assert.throws(() => requireIssueKey({ issueKey: 'PAY' }));
  assert.throws(() => requireIssueKey({ issueKey: '' }));
});

test('linked issues parse from commas, spaces and newlines', () => {
  assert.deepEqual(parseLinkedIssues('PAY-91, PAY-92'), ['PAY-91', 'PAY-92']);
  assert.deepEqual(parseLinkedIssues('pay-91\nPAY-92'), ['PAY-91', 'PAY-92']);
  assert.deepEqual(parseLinkedIssues('  '), []);
  assert.deepEqual(parseLinkedIssues('not-a-key PAY-91'), ['PAY-91']);
});

test('checklist parsing rejects an untyped or dishonest payload', () => {
  assert.deepEqual(parseChecklistField('[{"id":"item-1","checked":true}]'), [
    { id: 'item-1', text: '', checked: true },
  ]);
  assert.throws(() => parseChecklistField('[{"id":"item-1","checked":"yes"}]'), /must be a boolean/);
  assert.throws(() => parseChecklistField('{"id":"item-1"}'), /JSON array/);
  assert.deepEqual(parseChecklistField(undefined), []);
});

test('approval parsing requires a real timestamp', () => {
  assert.equal(parseApprovals('[{"teamId":"team-security","reviewer":"Mina","approvedAt":"2026-12-05T09:00:00.000Z"}]').length, 1);
  assert.throws(() => parseApprovals('[{"teamId":"team-security","approvedAt":"yesterday"}]'), /ISO timestamp/);
});

test('attestationsRequired mirrors what the rule set will actually demand', async () => {
  const compiled = await service().compile('PAY-4');
  const required = attestationsRequired(compiled);

  assert.deepEqual(required.linkedIssues, ['PAY-91']);
  assert.equal(required.needsRollbackPlan, true);
  const checklistIds = compiled.checklist.flatMap((c) => c.items.map((i) => i.id));
  assert.deepEqual(required.checklistIds, checklistIds);
  assert.ok(required.approvalTeams.every((t) => t.startsWith('team-')));
});

/* ------------------------------- persistence ------------------------------ */

test('memory store keeps chains isolated per issue', async () => {
  const store = new MemoryReceiptStore();
  const svc = new SpecFenceService({ gateway: new FixtureGateway(), store, now: () => demoSnapshot.now });
  await svc.verify(verifyPayload());
  await svc.verify(verifyPayload({ issueKey: 'PAY-92' }));

  assert.equal((await store.chain('PAY-4')).length, 1);
  assert.equal((await store.chain('PAY-92')).length, 1);
  assert.equal(await store.latest('PAY-999'), null);
});

test('the Forge storage adapter round-trips receipts through a kvs-like object', async () => {
  const backing = new Map<string, unknown>();
  const kvs = {
    async get(key: string) { return backing.get(key); },
    async set(key: string, value: unknown) { backing.set(key, value); },
  };
  const store = new ForgeReceiptStore(kvs);
  const svc = new SpecFenceService({ gateway: new FixtureGateway(), store, now: () => demoSnapshot.now });

  await svc.verify(verifyPayload());
  await svc.verify(verifyPayload({ rollbackPlan: 'Second valid rollback plan.' }));

  const chain = await store.chain('PAY-4');
  assert.equal(chain.length, 2);
  assert.equal(chain[1].previousHash, chain[0].hash);
  assert.equal((await store.latest('PAY-4'))?.receiptId, 'PAY-4-r2');
});

test('the Forge storage adapter deduplicates by hash', async () => {
  const backing = new Map<string, unknown>();
  const store = new ForgeReceiptStore({
    async get(key: string) { return backing.get(key); },
    async set(key: string, value: unknown) { backing.set(key, value); },
  });
  const svc = new SpecFenceService({ gateway: new FixtureGateway(), store, now: () => demoSnapshot.now });

  const first = await svc.verify(verifyPayload());
  await store.append(first.receipt);
  assert.equal((await store.chain('PAY-4')).length, 1);
});

/* ------------------------------ manifest wiring --------------------------- */

test('every manifest action function exists as an exported handler', () => {
  const manifest = asMap(parseYaml(readFileSync(join(repoRoot, 'manifest.yml'), 'utf8')));
  const functions = (asMap(manifest.modules).function as Record<string, unknown>[]) ?? [];
  const actions = (asMap(manifest.modules).action as Record<string, unknown>[]) ?? [];

  const declared = new Set(functions.map((f) => String(asMap(f).key)));
  for (const action of actions) {
    const fn = String(asMap(action).function);
    assert.ok(declared.has(fn), `action ${asMap(action).key} points at undeclared function ${fn}`);
  }
  assert.ok(declared.has('panel-resolver'));
  assert.ok(declared.has('consumer-graph-sync'));
});

test('the demo seeder plan matches the fixture the tests verify', () => {
  const plan = buildSeedPlan(demoSnapshot);

  assert.equal(plan.pages.length, 3);
  assert.equal(plan.issues.length, 3);
  const pay4 = plan.expectedInvariants.find((e) => e.issueKey === 'PAY-4');
  assert.ok(pay4);
  assert.ok(pay4.invariantIds.includes('INV-AUTH-01'));
  assert.ok(plan.issues.find((i) => i.key === 'PAY-4')?.remoteLinks.some((l) => l.url.includes('/wiki/pages/910101')));
});


test('buildProposal tolerates a payload with no optional fields', () => {
  const proposal = buildProposal({ issueKey: 'PAY-4', diff: baselineDiff }, demoSnapshot.now);
  assert.equal(proposal.issueKey, 'PAY-4');
  assert.deepEqual(proposal.approvals, []);
  assert.deepEqual(proposal.linkedIssues, []);
  assert.deepEqual(proposal.checklist, []);
});
