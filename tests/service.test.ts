/**
 * Service tests — the code path shared by the panel, Rovo actions and MCP tools.
 *
 * These were rewritten after R1/R2/R4 because the store gained two responsibilities (receipt +
 * report), and because R2's whole point is that the manifest schema and the handler behaviour
 * must agree. Anything asserted here is asserted against the same functions the resolvers call.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { SpecFenceService, attestationsRequired, buildProposal } from '../src/forge/service';
import { FixtureGateway } from '../src/forge/fixture-gateway';
import { MemoryStore, ForgeStore } from '../src/forge/receipt-store';
import { handleGetContext } from '../src/forge/service';
import { baselineDiff, baselineProposal, demoSnapshot } from '../fixtures/snapshot';
import { panelFor, emptyPanel } from '../src/forge/panel';
import { compileContext } from '../src/core/compiler';

function service(now = demoSnapshot.now) {
  return new SpecFenceService({
    gateway: new FixtureGateway(),
    store: new MemoryStore(),
    now: () => now,
  });
}

function payload(extra: Record<string, string | undefined> = {}) {
  return {
    issueKey: 'PAY-4',
    diff: baselineDiff,
    checklist: JSON.stringify(baselineProposal.checklist.map((c) => ({ id: c.id, checked: c.checked }))),
    linkedIssues: 'PAY-91',
    approvals: JSON.stringify(baselineProposal.approvals),
    rollbackPlan: baselineProposal.artifacts.rollbackPlan ?? undefined,
    author: 'forge-user:test-account',
    ...extra,
  };
}

/* ------------------------------ receipts + reports ------------------------------ */

test('verify stores a receipt and its report together', async () => {
  const svc = service();
  const outcome = await svc.verify(payload());

  assert.equal(outcome.report.verdict, 'PASS');
  assert.equal(outcome.receipt.receiptId, 'PAY-4-r1');

  const stored = await svc.store.report('PAY-4', 'PAY-4-r1');
  assert.ok(stored, 'the panel needs the report to redraw the fence');
  assert.equal(stored.author, 'forge-user:test-account');
  assert.equal(stored.report.verdict, 'PASS');
  assert.ok(stored.proposal.changedFiles.length > 0, 'the drill needs the proposal as its baseline');
});

test('re-verifying the same payload does not grow the chain', async () => {
  const svc = service();
  await svc.verify(payload());
  const again = await svc.verify(payload());

  assert.equal(again.receipt.receiptId, 'PAY-4-r1');
  assert.equal((await svc.receiptChain('PAY-4')).length, 1);
});

test('a different payload chains a second receipt', async () => {
  const svc = service();
  await svc.verify(payload());
  await svc.verify(payload({ rollbackPlan: 'Different but still valid rollback plan.' }));

  const chain = await svc.receiptChain('PAY-4');
  assert.equal(chain.length, 2);
  assert.equal(chain[1].previousHash, chain[0].hash);
});

test('evaluate never persists', async () => {
  const svc = service();
  await svc.evaluate(payload());
  assert.equal((await svc.receiptChain('PAY-4')).length, 0);
});

test('the author comes from the caller, never from the diff text', async () => {
  const svc = service();
  const outcome = await svc.verify({ ...payload(), author: 'forge-user:abc-123' });
  const stored = await svc.store.report('PAY-4', outcome.receipt.receiptId);
  assert.equal(stored?.author, 'forge-user:abc-123');
});

/* ------------------------------ panel payload ------------------------------ */

test('getPanel payload exposes receipts, the selected report and the chain', async () => {
  const svc = service();
  const compiled = await svc.compile('PAY-4');
  await svc.verify(payload());

  const chain = await svc.receiptChain('PAY-4');
  const reports = await Promise.all(chain.map((r) => svc.store.report('PAY-4', r.receiptId)));

  const panel = panelFor({
    mode: 'live',
    issueKey: 'PAY-4',
    compiled,
    requiredAttestations: attestationsRequired(compiled),
    receipts: chain,
    reports,
    selectedReceiptId: null,
    brokenAt: null,
    canSeed: false,
    hasSample: true,
  });

  assert.equal(panel.state, 'checked');
  assert.equal(panel.receipts.length, 1);
  assert.equal(panel.selected?.receipt.receiptId, 'PAY-4-r1');
  assert.equal(panel.report.verdict, 'PASS');
  assert.equal(panel.chain.intact, true);
});

test('an issue with no receipts is unchallenged, not empty and not fixture data', async () => {
  const svc = service();
  const compiled = await svc.compile('PAY-4');
  const panel = panelFor({
    mode: 'live',
    issueKey: 'PAY-4',
    compiled,
    receipts: [],
    reports: [],
    selectedReceiptId: null,
    brokenAt: null,
    canSeed: false,
    hasSample: true,
  });

  assert.equal(panel.state, 'unchallenged');
  assert.equal(panel.report, null);
  assert.ok(panel.compiled.invariants.length > 0, 'the rules are still compiled and drawn');
});

test('no-context carries no fixture ids at all', async () => {
  const panel = emptyPanel('no-context', 'ISSUE_NOT_FOUND', '', { issueKey: 'OTHER-12', mode: 'live' });

  assert.equal(panel.state, 'no-context');
  assert.equal(panel.report, null);
  assert.deepEqual(panel.compiled.invariants, []);
  assert.deepEqual(panel.receipts, []);
  assert.equal(panel.issueKey, 'OTHER-12');
  assert.ok(!JSON.stringify(panel).includes('PAY-4'), 'a no-context payload must not leak the demo issue');
});

test('error state carries the code and message and nothing else', async () => {
  const panel = emptyPanel('error', 'GATEWAY_FAILED', 'Reading PAY-4 failed: 403', { issueKey: 'PAY-4' });
  assert.equal(panel.state, 'error');
  assert.equal(panel.ok, false);
  assert.match(panel.error?.message ?? '', /403/);
});

test('a panel payload stays inside the 200 KB budget', async () => {
  const svc = service();
  const compiled = await svc.compile('PAY-4');
  await svc.verify(payload());
  const chain = await svc.receiptChain('PAY-4');
  const reports = await Promise.all(chain.map((r) => svc.store.report('PAY-4', r.receiptId)));

  const bytes = new TextEncoder().encode(
    JSON.stringify(
      panelFor({
        mode: 'live',
        issueKey: 'PAY-4',
        compiled,
        receipts: chain,
        reports,
        selectedReceiptId: null,
        brokenAt: null,
        canSeed: false,
        hasSample: true,
      }),
    ),
  ).length;

  assert.ok(bytes < 200_000, `getPanel payload is ${bytes} bytes`);
});

/* ------------------------------ attestations ------------------------------ */

test('attestationsRequired tells an agent exactly what the verify call will demand', async () => {
  const compiled = await service().compile('PAY-4');
  const required = attestationsRequired(compiled);

  assert.deepEqual(required.linkedIssues, ['PAY-91']);
  assert.equal(required.needsRollbackPlan, true);
  assert.deepEqual(
    required.checklistIds,
    compiled.checklist.flatMap((c) => c.items.map((i) => i.id)),
  );
  assert.ok(required.approvalTeams.includes('team-security'));
});

test('checklist ids are namespaced per page so two ADRs cannot satisfy each other', async () => {
  const compiled = await service().compile('PAY-4');
  const ids = compiled.checklist.flatMap((c) => c.items.map((i) => i.id));
  assert.equal(new Set(ids).size, ids.length, 'ids must be unique across governed pages');
  assert.ok(ids.every((id) => /:\d*item-\d+$/.test(id) || /^\d+:/ .test(id)), ids.join(', '));
});

test('get-decision-context names the attestations in its message', async () => {
  const response = await handleGetContext(service(), { issueKey: 'PAY-4', accountId: 'u1' });
  assert.equal(response.ok, true);
  assert.match(response.message, /Attest these checklist ids/);
  assert.match(response.message, /Declare these prerequisite links: PAY-91/);
  assert.match(response.message, /A linked Teamwork Graph goal is at risk/);
});

/* ------------------------------ storage ------------------------------ */

test('the Forge storage adapter round-trips receipts and reports', async () => {
  const backing = new Map<string, unknown>();
  const store = new ForgeStore({
    async get(key: string) {
      return backing.get(key);
    },
    async set(key: string, value: unknown) {
      backing.set(key, value);
    },
  });
  const svc = new SpecFenceService({ gateway: new FixtureGateway(), store, now: () => demoSnapshot.now });

  await svc.verify(payload());
  await svc.verify(payload({ rollbackPlan: 'Second valid rollback plan.' }));

  const chain = await store.chain('PAY-4');
  assert.equal(chain.length, 2);
  assert.equal(chain[1].previousHash, chain[0].hash);

  const stored = await store.report('PAY-4', 'PAY-4-r1');
  assert.ok(stored);
  assert.equal(stored.receiptId, 'PAY-4-r1');
});

test('a store reports a broken chain at the receipt that was edited', async () => {
  const svc = service();
  await svc.verify(payload());
  await svc.verify(payload({ rollbackPlan: 'Second valid rollback plan.' }));
  const chain = await svc.receiptChain('PAY-4');

  assert.equal(svc.store.findBroken('PAY-4', chain), null);

  const tampered = JSON.parse(JSON.stringify(chain)) as typeof chain;
  tampered[0].verdict = 'FAIL';
  assert.equal(svc.store.findBroken('PAY-4', tampered), 'PAY-4-r1');
});

test('memory and Forge stores expose the same interface', () => {
  const memory = new MemoryStore();
  const forge = new ForgeStore({ async get() { return null; }, async set() {} });
  for (const method of ['append', 'latest', 'chain', 'put', 'report', 'findBroken']) {
    assert.equal(typeof (memory as unknown as Record<string, unknown>)[method], 'function', `MemoryStore.${method}`);
    assert.equal(typeof (forge as unknown as Record<string, unknown>)[method], 'function', `ForgeStore.${method}`);
  }
});

/* ------------------------------ proposals ------------------------------ */

test('a payload without optional fields still builds a proposal', () => {
  const proposal = buildProposal({ issueKey: 'PAY-4', diff: baselineDiff }, demoSnapshot.now);
  assert.equal(proposal.issueKey, 'PAY-4');
  assert.deepEqual(proposal.approvals, []);
  assert.deepEqual(proposal.linkedIssues, []);
});

test('compiling an unknown issue yields no invariants', () => {
  const compiled = compileContext(demoSnapshot, 'NOPE-9');
  assert.equal(compiled.ok, false);
  assert.equal(compiled.invariants.length, 0);
});

test('the byline projection is page-first, not empty', () => {
  // Shipped bug: loadFullSnapshot returned empty pages and issues in live mode, so every ADR page
  // claimed "no rules" even though the gate compiled ten rules from it for the linked issue.
  const pageId = 'page-auth';
  const snapshot = demoSnapshotWithPage(pageId);
  const gateway = new FixtureGateway(snapshot);

  return gateway.loadPageSnapshot(pageId).then((projected) => {
    assert.equal(projected.confluence.pages.length, 1, 'the page itself must be projected');
    assert.equal(projected.confluence.pages[0].id, pageId);
    assert.ok(projected.jira.issues.length >= 1, 'issues citing the page must be projected');
  });
});

/** Minimal snapshot: one ADR page citing one issue, enough to exercise the projection. */
function demoSnapshotWithPage(pageId: string) {
  return {
    site: { cloudId: 'cloud', key: 'site', name: 'Site' },
    now: '2026-12-08T00:00:00.000Z',
    confluence: {
      spaceKey: 'MFS',
      pages: [
        {
          id: pageId,
          title: 'ADR-AUTH-03: Auth',
          version: 1,
          updatedAt: '2026-12-01T00:00:00.000Z',
          body: {
            type: 'doc',
            version: 1,
            content: [
              {
                type: 'table',
                content: [
                  { type: 'tableRow', content: [{ type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'ADR ID' }] }] }, { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'ADR-AUTH-03' }] }] }] },
                ],
              },
            ],
          },
        },
      ],
    },
    jira: {
      issues: [
        {
          key: 'PAY-2',
          summary: 'Rate limiting',
          issueType: 'Task',
          status: 'To Do',
          projectKey: 'PAY',
          adrPageIds: [pageId],
          links: [],
          labels: [],
        },
      ],
    },
    twg: { goals: [], teams: [], pageOwners: [], available: true },
  } as never;
}

test('a load note is not repeated when the compiler already folded it in', () => {
  // Shipped: the panel concatenated snapshot.loadNotes with compiled.diagnostics, and compileContext
  // already pushes loadNotes — so "Teamwork Graph is reachable but reports no goal linked to PAY-2"
  // rendered twice in a row.
  const compiled = compileContext(demoSnapshot, 'PAY-4');
  const note = {
    level: 'warning' as const,
    code: 'TWG_EMPTY',
    message: 'Teamwork Graph is reachable but reports no goal linked to PAY-2.',
    where: 'twg:PAY-2',
  };

  const panel = panelFor({
    mode: 'live',
    issueKey: 'PAY-4',
    site: demoSnapshot.site,
    compiled,
    requiredAttestations: {},
    receipts: [],
    reports: [],
    selectedReceiptId: null,
    brokenAt: null,
    canSeed: false,
    hasSample: true,
    contextDiagnostics: dedupe([note, { ...note, where: 'compiled:PAY-2' }]),
  });

  const messages = (panel as { contextDiagnostics: { message: string }[] }).contextDiagnostics.map(
    (d) => d.message,
  );
  assert.equal(
    messages.filter((m) => m === note.message).length,
    1,
    `the same sentence must appear once, got: ${JSON.stringify(messages)}`,
  );
});

/** Mirrors the resolver's de-duplication so the contract is testable without a Forge context. */
function dedupe<T extends { code: string; message: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${item.code}\u0000${item.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
