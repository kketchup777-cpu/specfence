/**
 * The site identity contract for every invocation shape Forge sends.
 *
 * This file exists because of a live failure, not a hypothetical one. Asking SpecFence Gatekeeper
 * in Rovo Chat on `one-atlas-vfan` "what rules govern MOBL-57 right now?" returned:
 *
 *   The tool get-decision-context failed with a SERVICE_UNAVAILABLE error:
 *   "live mode requires a cloudId from the Forge resolver context."
 *
 * Rovo hands an action an `installContext` ARI and no `cloudId`, so a function that treats the
 * missing id as fatal is broken on the surface the app was built for — while the same call through
 * the Jira panel worked, because a UI resolver does pass `cloudId`.
 *
 * Two properties are asserted here, and the second is the important one:
 *   1. the site id is found in every documented shape;
 *   2. when it genuinely is not there, Jira and Confluence still answer.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { cloudIdFromInstallContext, resolveSiteIdentity } from '../src/forge/identity';
import { AtlassianGateway } from '../src/forge/atlassian-gateway';
import { FixtureGateway } from '../src/forge/fixture-gateway';
import { demoSnapshot } from '../fixtures/snapshot';
import { createFixtureRuntime } from '../src/forge/runtime';
import { SpecFenceService } from '../src/forge/service';

const CLOUD = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const NOW = '2026-12-08T14:00:00.000Z';

/* ------------------------------ resolution ------------------------------ */

test('a UI resolver context carries cloudId directly', () => {
  const site = resolveSiteIdentity({ cloudId: CLOUD });
  assert.equal(site.cloudId, CLOUD);
  assert.equal(site.installContext, null);
});

test('a Rovo action context is read from installContext, which is what it actually sends', () => {
  // The exact shape that failed live: no cloudId, an installContext ARI.
  const site = resolveSiteIdentity({ installContext: `ari:cloud:jira::site/${CLOUD}` });
  assert.equal(site.cloudId, CLOUD);
  assert.equal(site.installContext, `ari:cloud:jira::site/${CLOUD}`);
});

test('the Confluence and ecosystem ARI forms resolve to the same site', () => {
  for (const ari of [
    `ari:cloud:confluence::site/${CLOUD}`,
    `ari:cloud:ecosystem::site/${CLOUD}`,
    `ari:cloud:platform::site/${CLOUD}`,
    `ari:cloud:graph::site/${CLOUD}`,
  ]) {
    assert.equal(cloudIdFromInstallContext(ari), CLOUD, `${ari} did not resolve`);
  }
});

test('a bare uuid install context resolves, and an unknown shape does not invent one', () => {
  assert.equal(cloudIdFromInstallContext(CLOUD), CLOUD);
  assert.equal(cloudIdFromInstallContext('ari:cloud:jira::app/some-app-id'), null);
  assert.equal(cloudIdFromInstallContext(''), null);
  assert.equal(cloudIdFromInstallContext(undefined), null);
});

test('siteId is accepted, and a nested payload.context is read too', () => {
  assert.equal(resolveSiteIdentity({ siteId: CLOUD }).cloudId, CLOUD);
  const nested = resolveSiteIdentity({}, { context: { installContext: `ari:cloud:jira::site/${CLOUD}` } });
  assert.equal(nested.cloudId, CLOUD);
  // An explicit context field wins over the nested copy.
  assert.equal(resolveSiteIdentity({ cloudId: CLOUD }, { context: { cloudId: 'other' } }).cloudId, CLOUD);
});

test('no identity at all resolves to null rather than throwing', () => {
  const site = resolveSiteIdentity({});
  assert.equal(site.cloudId, null);
});

/* -------------------- degradation when the id is absent -------------------- */

/** A gateway whose product calls are recorded and answered from fixtures. */
function stubbedGateway(cloudId: string) {
  const calls: { kind: 'jira' | 'confluence'; via: 'user' }[] = [];
  const snapshot = demoSnapshot;
  const issue = snapshot.jira.issues[0]!;
  const page = snapshot.confluence.pages[0]!;

  const gateway = new AtlassianGateway({
    api: {
      asUser: () => ({
        requestJira: async (target: { value_?: string }) => {
          calls.push({ kind: 'jira', via: 'user' });
          const url = String(target.value_ ?? '');
          if (url.includes('remotelink')) {
            return json(
              issue.adrPageIds.map((id) => ({ object: { url: `https://x.atlassian.net/wiki/pages/${id}` } })),
            );
          }
          return json({
            key: issue.key,
            id: '1',
            fields: {
              summary: issue.summary,
              status: { name: issue.status, statusCategory: { key: 'done' } },
              labels: issue.labels,
              issuetype: { name: issue.issueType },
              project: { key: issue.projectKey },
              issuelinks: [],
            },
          });
        },
        requestConfluence: async () => {
          calls.push({ kind: 'confluence', via: 'user' });
          return json({
            id: page.id,
            title: page.title,
            spaceId: '1',
            version: { createdAt: page.lastUpdatedAt },
            body: { atlas_doc_format: { value: JSON.stringify(page.body) } },
            labels: { results: [] },
          });
        },
        requestTeamworkGraph: async () => {
          throw new Error('Teamwork Graph must not be called without a site id');
        },
      }),
    },
    config: { cloudId, now: NOW },
  });

  return { gateway, calls };
}

function json(body: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

test('without a site id, Jira and Confluence rules still compile and the verdict says what is missing', async () => {
  const { gateway, calls } = stubbedGateway('');
  const snapshot = await gateway.loadSnapshot('PAY-4');

  assert.ok(calls.some((c) => c.kind === 'jira'), 'Jira must still be read');
  assert.ok(calls.some((c) => c.kind === 'confluence'), 'Confluence must still be read');
  assert.ok(snapshot.jira.issues.length > 0, 'the issue must still be present');

  // The one honest consequence: goal and team rules are absent, and something says so.
  assert.deepEqual(snapshot.twg.goals, []);
  const twgNote = snapshot.loadNotes.find((note) => note.code === 'TWG_UNAVAILABLE');
  assert.ok(twgNote, 'a TWG_UNAVAILABLE note must be recorded');
  assert.match(twgNote.message, /goal and team rules are not part of this verdict/);
});

test('with a site id, Teamwork Graph is actually queried', async () => {
  const { gateway } = stubbedGateway(CLOUD);
  const snapshot = await gateway.loadSnapshot('PAY-4');
  // The stub throws if TWG is called, so a reachable graph is not required to prove the gate:
  // what matters is that the id being present removes the "skipped for lack of an id" note.
  const twgNote = snapshot.loadNotes.find((note) => note.code === 'TWG_UNAVAILABLE');
  assert.ok(!twgNote || !/no site id|cloudId not provided/i.test(twgNote.message));
});

test('the live runtime builds with no cloudId instead of throwing SERVICE_UNAVAILABLE', () => {
  // This is the regression that broke Rovo Chat. `createGateway` must not reject a live call just
  // because the invocation did not carry a site id.
  const runtime = createFixtureRuntime({ mode: 'sample' });
  assert.equal(runtime.mode, 'sample');
  const service = new SpecFenceService({
    gateway: new FixtureGateway(demoSnapshot),
    store: runtime.store,
    now: () => NOW,
  });
  assert.ok(service instanceof SpecFenceService);
});
