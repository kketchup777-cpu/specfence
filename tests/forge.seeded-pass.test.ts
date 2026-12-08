/**
 * A judge's path from install to a live PASS, on a site the seeder had to build itself.
 *
 * Two live defects are pinned here, both found on Production v4.12.0:
 *
 *   1. The panel said "PAY-91 is 'unknown' and has to be Done/Closed". `loadSnapshot` projected only
 *      the issue the panel was opened on, so every prerequisite resolved to `undefined` and
 *      `required-link` could never see a real status.
 *   2. The seeded ADR carried an authored rule naming `PAY-91` — a fixture key the seeder never
 *      creates on a judge's site. Even after closing the seeded prerequisite, Verify could not pass,
 *      because one rule demanded a ticket that did not exist.
 *
 * The second is the one that mattered: it made the PASS path unreachable for anyone but us. The fix
 * substitutes the keys the seeder actually created into the seeded pages, so a rule can only demand
 * something the judge can close.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { AtlassianGateway } from '../src/forge/atlassian-gateway';
import { compileContext } from '../src/core/compiler';
import { verifyChange } from '../src/core/verifier';
import { buildCompliantDraft } from '../src/core/sample-draft';
import { buildSeedPlan, substituteIssueKeys } from '../src/forge/seed';
import { demoSnapshot } from '../fixtures/snapshot';
import type { JiraIssue, SiteSnapshot } from '../src/core/types';

const NOW = '2026-12-08T14:00:00.000Z';

function json(body: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

/** Shapes one Jira issue as the REST API returns it, with a real status category. */
function issuePayload(issue: {
  key: string;
  summary?: string;
  status: string;
  category?: string;
  projectKey?: string;
}) {
  return {
    key: issue.key,
    id: '1',
    fields: {
      summary: issue.summary ?? `Summary for ${issue.key}`,
      status: { name: issue.status, statusCategory: { key: issue.category ?? 'new' } },
      labels: [],
      issuetype: { name: 'Task' },
      project: { key: issue.projectKey ?? 'PAY' },
      issuelinks: [],
    },
  };
}

/**
 * A gateway standing in for a real site: the primary issue links to a prerequisite, and both are
 * served with the statuses given here.
 */
function siteWith(primary: { key: string; links: string[] }, statuses: Record<string, { status: string; category: string }>) {
  const reads: string[] = [];
  const gateway = new AtlassianGateway({
    api: {
      asUser: () => ({
        requestJira: async (target: { value_?: string }) => {
          const url = String(target.value_ ?? '');
          reads.push(url);
          if (url.includes('remotelink')) return json([]);
          const key = /issue\/([A-Z][A-Z0-9_]*-\d+)/.exec(url)?.[1] ?? primary.key;
          const status = statuses[key] ?? { status: 'To Do', category: 'new' };
          const payload = issuePayload({ key, status: status.status, category: status.category });
          if (key === primary.key) {
            payload.fields.issuelinks = primary.links.map((link) => ({ inwardIssue: { key: link } })) as never;
          }
          return json(payload);
        },
        requestConfluence: async () => json({ results: [] }),
        requestTeamworkGraph: async () => {
          throw new Error('no graph in this test');
        },
      }),
    },
    config: { cloudId: '', now: NOW },
  });
  return { gateway, reads };
}

test('a prerequisite status is read from the site, not left as unknown', async () => {
  const { gateway, reads } = siteWith(
    { key: 'PAY-4', links: ['PAY-3'] },
    { 'PAY-3': { status: 'To Do', category: 'new' } },
  );

  const snapshot = await gateway.loadSnapshot('PAY-4');
  const prerequisite = snapshot.jira.issues.find((i) => i.key === 'PAY-3');

  assert.ok(prerequisite, 'the linked prerequisite must be in the snapshot');
  assert.equal(prerequisite.status, 'To Do', 'the real Jira status, not "unknown"');
  assert.ok(
    reads.some((url) => url.includes('/issue/PAY-3')),
    'the gateway has to actually read the prerequisite',
  );
});

test('closing the prerequisite turns the same rule from FAIL to PASS', async () => {
  const open = siteWith({ key: 'PAY-4', links: ['PAY-3'] }, {
    'PAY-3': { status: 'To Do', category: 'new' },
  });
  const closed = siteWith({ key: 'PAY-4', links: ['PAY-3'] }, {
    'PAY-3': { status: 'Done', category: 'done' },
  });

  // A rule set that gates PAY-3 by hand, the way the seeded ADR does after the key substitution.
  const snapshotWith = (snapshot: SiteSnapshot): SiteSnapshot => ({
    ...snapshot,
    confluence: {
      ...snapshot.confluence,
      pages: snapshot.confluence.pages.map((page) => ({
        ...page,
        body: substituteIssueKeys(page.body, new Map([['PAY-91', 'PAY-3']])).body,
      })),
    },
  });

  const openSnapshot = snapshotWith(await open.gateway.loadSnapshot('PAY-4'));
  const closedSnapshot = snapshotWith(await closed.gateway.loadSnapshot('PAY-4'));

  const openCompiled = compileContext(openSnapshot, 'PAY-4');
  const closedCompiled = compileContext(closedSnapshot, 'PAY-4');

  const rule = openCompiled.invariants.find((i) => i.kind === 'required-link');
  assert.ok(rule, 'the seeded ADR must still gate a prerequisite');
  assert.equal((rule.spec as { issueKey: string }).issueKey, 'PAY-3');

  const proposal = {
    issueKey: 'PAY-4',
    summary: 'rate limiting',
    author: 'judge',
    submittedAt: NOW,
    changedFiles: [],
    addedDependencies: [],
    linkedIssues: ['PAY-3'],
    checklist: [],
    approvals: [],
    artifacts: { migrations: [], runbook: null, rollbackPlan: 'Revert the flag.' },
    notes: '',
  };

  const before = verifyChange(openCompiled, proposal, openSnapshot, { now: NOW });
  const after = verifyChange(closedCompiled, proposal, closedSnapshot, { now: NOW });

  assert.equal(before.checks.find((c) => c.invariantId === rule.id)?.verdict, 'fail');
  assert.match(
    before.checks.find((c) => c.invariantId === rule.id)?.reason ?? '',
    /'To Do'/,
    'the failure names the real status',
  );
  assert.equal(after.checks.find((c) => c.invariantId === rule.id)?.verdict, 'pass');
});

/* ------------------------------- seeding ------------------------------- */

test('the seed plan carries a prerequisite the seeder creates, not a fixture-only key', () => {
  const plan = buildSeedPlan(demoSnapshot);
  const created = new Set(plan.issues.map((i) => i.key));

  // Every issue-level link the plan writes must point at an issue in the same plan, or the seeded
  // workspace would describe a prerequisite nobody can open.
  for (const issue of plan.issues) {
    for (const link of issue.links) {
      assert.ok(created.has(link.key), `${issue.key} links to ${link.key}, which the seeder never creates`);
    }
  }
});

test('the substitution maps an authored rule onto the issue that really exists', () => {
  // Live case from specfence-dev: the page was written with `PAY-91`, and the seeder created
  // `PAY-3`. Without the substitution the rule demands a ticket that was never created.
  const map = new Map([['PAY-91', 'PAY-3']]);
  const page = demoSnapshot.confluence.pages.find((p) => p.id === '910101');
  assert.ok(page);

  const { body, changed } = substituteIssueKeys(page.body, map);
  assert.equal(changed, true);

  const text = JSON.stringify(body);
  assert.ok(!text.includes('PAY-91'), 'the replaced key must not survive anywhere in the page');
  assert.ok(text.includes('PAY-3'), 'the created key must appear in the rule');

  // Everything else about the page is untouched: this is a substitution, not a rewrite. The only
  // difference in size is the key length itself, once per occurrence.
  const occurrences = (JSON.stringify(page.body).match(/PAY-91/g) ?? []).length;
  assert.ok(occurrences > 0);
  assert.equal(body.type, page.body.type);
  assert.equal(
    JSON.stringify(page.body).length - JSON.stringify(body).length,
    occurrences * ('PAY-91'.length - 'PAY-3'.length),
  );
});

test('the substitution leaves a citation it cannot resolve exactly as written', () => {
  const page = demoSnapshot.confluence.pages.find((p) => p.id === '910101');
  assert.ok(page);
  const { body, changed } = substituteIssueKeys(page.body, new Map([['NOPE-1', 'NOPE-2']]));
  assert.equal(changed, false);
  assert.deepEqual(body, page.body);
});

test('on the seeded workspace every required-link names an issue the seeder created', () => {
  // The set the seeder writes: PAY-4 (the seeded issue), PAY-91 and PAY-92. On a site that already
  // had a project the live keys are `KEY-n`, and the substitution above is what keeps this true.
  const plan = buildSeedPlan(demoSnapshot);
  const created = new Set(plan.issues.map((i) => i.key));
  const map = new Map([['PAY-91', 'PAY-3']]);

  const seeded: SiteSnapshot = {
    ...demoSnapshot,
    confluence: {
      ...demoSnapshot.confluence,
      pages: demoSnapshot.confluence.pages.map((p) => ({ ...p, body: substituteIssueKeys(p.body, map).body })),
    },
  };

  const compiled = compileContext(seeded, 'PAY-4');
  const createdPlusRemapped = new Set([...created, ...map.values()]);

  for (const inv of compiled.invariants) {
    if (inv.kind !== 'required-link') continue;
    const key = (inv.spec as { issueKey: string }).issueKey;
    assert.ok(
      createdPlusRemapped.has(key),
      `${inv.id} demands ${key}, which neither the seed plan nor the remap provides`,
    );
  }
});

test('once the seeded prerequisite is closed, the compliant sample reaches PASS', () => {
  // The whole arc a judge walks: seed, press "Try a compliant fix", close the one prerequisite the
  // preview names, press Verify again.
  const map = new Map([['PAY-91', 'PAY-3']]);
  const rewritten: SiteSnapshot = {
    ...demoSnapshot,
    confluence: {
      ...demoSnapshot.confluence,
      pages: demoSnapshot.confluence.pages.map((p) => ({ ...p, body: substituteIssueKeys(p.body, map).body })),
    },
    jira: {
      issues: [
        ...demoSnapshot.jira.issues.map((i) =>
          i.key === 'PAY-4' ? { ...i, links: i.links.map((l) => ({ ...l, key: 'PAY-3' })) } : i,
        ),
        // The prerequisite the seeder creates, open before the judge closes it.
        {
          key: 'PAY-3',
          summary: 'Rotate PCI signing keys in KMS to 2027 ring',
          issueType: 'Task',
          status: 'To Do',
          statusCategory: 'new',
          projectKey: 'PAY',
          adrPageIds: [],
          links: [],
          labels: ['security'],
        },
      ],
    },
  };

  // Still open: the draft must say so rather than promise a PASS.
  const openCompiled = compileContext(rewritten, 'PAY-4');
  const openDraft = buildCompliantDraft(openCompiled, rewritten, 'PAY-4', NOW);
  assert.ok(openDraft);
  assert.equal(openDraft.passesAsIs, false);
  assert.deepEqual(openDraft.prerequisite.openPrerequisites.map((p) => p.key), ['PAY-3']);
  assert.equal(openDraft.prerequisite.openPrerequisites[0].status, 'To Do', 'the real status, not unknown');

  // The judge closes it, then presses Verify again.
  const closed: SiteSnapshot = {
    ...rewritten,
    jira: {
      issues: rewritten.jira.issues.map((i): JiraIssue =>
        i.key === 'PAY-3' ? { ...i, status: 'Done', statusCategory: 'done' } : i,
      ),
    },
  };

  const compiled = compileContext(closed, 'PAY-4');
  const draft = buildCompliantDraft(compiled, closed, 'PAY-4', NOW);
  assert.ok(draft);
  assert.equal(draft.passesAsIs, true, 'nothing outside the diff should remain open');

  const report = verifyChange(
    compiled,
    {
      issueKey: 'PAY-4',
      summary: 'compliant',
      author: 'judge',
      submittedAt: NOW,
      changedFiles: (draft.files ?? []).map((path) => ({
        path,
        status: 'modified' as const,
        addedLines: ['## Rate limiting decision'],
        removedLines: [],
      })),
      addedDependencies: [],
      linkedIssues: draft.form.linkedIssues.split(/[,\s]+/).filter(Boolean),
      checklist: draft.form.checklist,
      approvals: JSON.parse(draft.form.approvals),
      artifacts: { migrations: [], runbook: null, rollbackPlan: draft.form.rollbackPlan || null },
      notes: '',
    },
    closed,
    { now: NOW },
  );

  assert.equal(report.verdict, 'PASS', JSON.stringify(report.checks.filter((c) => c.verdict === 'fail')));
  assert.equal(report.counts.failed, 0);
});


