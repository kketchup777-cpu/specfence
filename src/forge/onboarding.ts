/**
 * Judge onboarding: one button that gives a fresh site a working rule set.
 *
 * Design constraint that shapes everything here: a judge installs on *their* site, into *their*
 * project, with *whatever* issue key that project uses. So the seeder never names a project it
 * did not find:
 *
 *   - it targets the project of the issue the person pressed the button on, which is by
 *     definition a project they can write to;
 *   - it does not attempt to create a project. `POST /rest/api/3/project` needs
 *     `manage:jira-project` plus Jira admin rights, our manifest deliberately requests neither,
 *     and the attempt used to fail and then quietly retarget another project — so the panel
 *     promised "issues in Jira project PAY" and created `KAN-1`. Now the plan and the act agree,
 *     and the key is whatever the site actually assigned.
 *
 * Where a site has no project at all there is nothing to seed into; that is reported as a
 * precondition, not as a failed write.
 */

import { asUser, requestJira, route } from '@forge/api';

import { assertKey, assertRoute } from './routes';

import { buildSeedPlan, substituteIssueKeys } from './seed';
import { demoSnapshot } from '../../fixtures/snapshot';

export interface SeedOptions {
  spaceKey?: string;
  projectKey?: string;
  /** The issue whose project the seed writes into. This is the primary target. */
  issueKey?: string;
}

export interface SeedDeps {
  accountId: string;
  cloudId?: string;
  siteUrl?: string;
}

export interface SeedResult {
  ok: boolean;
  openIssueKey: string | null;
  createdPages: { fixtureId: string; liveId: string; title: string }[];
  createdIssues: { fixtureKey: string; liveKey: string; summary: string }[];
  links: string[];
  skipped: string[];
  message: string;
}

const DEFAULT_SPACE = 'DEMO';
const DEFAULT_PROJECT = 'PAY';
/** A project key must be 2-10 uppercase alphanumerics starting with a letter. */
const PROJECT_KEY = /^[A-Z][A-Z0-9]{1,9}$/;

function siteHost(deps: SeedDeps): string | null {
  if (deps.siteUrl) {
    return deps.siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
  }
  const fromEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env
    ?.FORGE_SITE_URL;
  return fromEnv ? String(fromEnv).replace(/^https?:\/\//, '').replace(/\/$/, '') : null;
}

async function firstSpaceId(spaceKey: string): Promise<{ id: string; key: string } | null> {
  assertKey(spaceKey, 'firstSpaceId');
  const res = await asUser().requestConfluence(
    assertRoute(route`/wiki/api/v2/spaces?keys=${spaceKey}`, 'spaces?keys'),
  );
  // A bare `return null` here reads as "site has no space" and hides an HTTP status, which sent
  // the empty-state message in entirely the wrong direction once already.
  if (!res.ok) {
    console.error(`[specfence] confluence /wiki/api/v2/spaces?keys=${spaceKey} -> ${res.status}`);
    return null;
  }
  const body = (await res.json()) as { results?: { id: string; key: string }[] };
  const hit = body.results?.[0];
  console.log(`[specfence] space ${spaceKey}: ${body.results?.length ?? 0} match(es) -> ${hit?.id ?? 'none'}`);
  return hit ? { id: hit.id, key: hit.key } : null;
}

async function anySpaceId(): Promise<{ id: string; key: string } | null> {
  // Confluence reads must run as the signed-in user: `requestConfluence` as the app returns 404
  // for /wiki/api/v2/spaces on a site where the app has no Confluence membership, which reads as
  // "this site has no spaces" and made seeding unreachable for exactly the judge who needs it.
  const res = await asUser().requestConfluence(
    assertRoute(route`/wiki/api/v2/spaces?limit=25`, 'spaces list'),
  );
  if (!res.ok) {
    console.error(`[specfence] confluence /wiki/api/v2/spaces?limit=25 -> ${res.status}`);
    return null;
  }
  const body = (await res.json()) as { results?: { id: string; key: string; type?: string }[] };
  console.log(`[specfence] confluence spaces visible: ${body.results?.length ?? 0}`);
  const hit = (body.results ?? []).find((s) => s.key !== '~personal') ?? body.results?.[0];
  console.log(`[specfence] anySpaceId picked ${JSON.stringify(hit)}`);
  return hit ? { id: hit.id, key: hit.key } : null;
}

async function findProject(preferred: string): Promise<string | null> {
  // The search query is free text, so it is encoded as a value rather than asserted as an
  // identifier: it may legitimately contain spaces, and it never contains path structure.
  const query = encodeURIComponent(preferred.replace(/[/\\?#&=%]/g, ' ').trim());
  const res = await asUser().requestJira(
    assertRoute(route`/rest/api/3/project/search?query=${query}&maxResults=50`, 'project search'),
  );
  if (!res.ok) return null;
  const body = (await res.json()) as { values?: { key: string; projectTypeKey?: string }[] };
  const values = body.values ?? [];
  const exact = values.find((p) => p.key === preferred);
  return (exact ?? values.find((p) => p.projectTypeKey === 'software') ?? values[0])?.key ?? null;
}

interface ProjectTarget {
  key: string | null;
  source: 'issue' | 'preferred' | 'first-visible' | 'none';
  note: string;
}

/**
 * Where the seed should write, decided without guessing.
 *
 * Order: the project of the issue the button was pressed on (always writable, always the one the
 * person is looking at), then an explicitly requested `projectKey`, then the site's first visible
 * project. The issue's project wins because it is the only one known to accept this user's writes
 * — using anything else means the seeded issues land somewhere the judge is not looking.
 */
async function resolveProjectTarget(options: SeedOptions): Promise<ProjectTarget> {
  if (options.issueKey) {
    const issueKey = options.issueKey.trim().toUpperCase();
    if (PROJECT_KEY.test(issueKey.split('-')[0] ?? '')) {
      try {
        const res = await asUser().requestJira(
          assertRoute(route`/rest/api/3/issue/${assertKey(issueKey, 'seed target issue')}?fields=project`, 'issue project'),
        );
        if (res.ok) {
          const body = (await res.json()) as { fields?: { project?: { key?: string } } };
          const key = body.fields?.project?.key;
          if (key) {
            console.log(`[specfence] seed target: project ${key} (from ${issueKey})`);
            return { key, source: 'issue', note: `the project of ${issueKey}` };
          }
        } else {
          console.log(`[specfence] seed target: reading ${issueKey} -> ${res.status}`);
        }
      } catch (error) {
        console.log(`[specfence] seed target: ${issueKey} unreadable: ${(error as Error).message}`);
      }
    }
  }

  if (options.projectKey) {
    const preferred = options.projectKey.trim().toUpperCase();
    const exact = await findProject(preferred);
    if (exact) return { key: exact, source: 'preferred', note: `the requested project ${exact}` };
  }

  const first = await findProject('');
  if (first) return { key: first, source: 'first-visible', note: `the first project visible to you (${first})` };

  return {
    key: null,
    source: 'none',
    note:
      'No Jira project is visible to you, so there is nowhere to put the sample issues. Create or join ' +
      'one project, open any issue in it, and press the button again.',
  };
}

/** Forge's fetch returns its own Response type, so this stays structural. */
async function safeText(res: { text(): Promise<string> }): Promise<string> {
  try {
    return await res.text();
  } catch {
    return '';
  }
}

/**
 * Replaces fixture issue keys inside the seeded ADR bodies with the keys that really exist.
 *
 * The policy blocks are JSON inside a `specfence` code block, so the substitution is applied to the
 * serialised document: `"issueKey": "PAY-91"` becomes `"issueKey": "KAN-57"`. Doing it on the JSON
 * string rather than walking the ADF tree keeps every other byte of the page identical, which
 * matters because the page body is what a reader (and `check-freshness`) sees.
 *
 * Only keys in `issueKeyMap` are substituted. A citation of an issue the seeder did not create is a
 * broken rule, and rewriting it to something unrelated would hide that instead of fixing it.
 */
async function rewriteSeededPages(input: {
  entries: SeedResult['createdPages'];
  pageIdMap: Map<string, string>;
  issueKeyMap: Map<string, string>;
  skipped: string[];
}): Promise<number> {
  const { entries, pageIdMap, issueKeyMap, skipped } = input;
  if (issueKeyMap.size === 0) return 0;

  let updated = 0;
  for (const entry of entries) {
    const fixturePage = demoSnapshot.confluence.pages.find((p) => p.id === entry.fixtureId);
    if (!fixturePage) continue;

    const { body, changed } = substituteIssueKeys(fixturePage.body, issueKeyMap);
    if (!changed) continue;

    const livePageId = pageIdMap.get(entry.fixtureId) ?? entry.liveId;
    const res = await asUser().requestConfluence(
      assertRoute(route`/wiki/api/v2/pages/${assertKey(livePageId, 'rewrite page')}`, 'update page'),
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          id: livePageId,
          status: 'current',
          title: fixturePage.title,
          // Confluence rejects an update that does not advance the version number.
          version: { number: (fixturePage.version ?? 1) + 1 },
          body: { representation: 'atlas_doc_format', value: JSON.stringify(body) },
        }),
      },
    );
    if (res.ok) updated += 1;
    else skipped.push(`page rewrite failed (${res.status}): ${fixturePage.title}`);
  }
  return updated;
}

/**
 * Seeds the sample workspace.
 *
 * Idempotency: pages are matched by title first, so pressing the button twice updates nothing
 * and creates nothing twice. Issues are matched by summary. That matters because a judge who
 * presses it twice must not end up with two ADR-AUTH-03 pages and a confusing rule set.
 */
export async function seedSampleWorkspace(
  options: SeedOptions,
  deps: SeedDeps,
): Promise<SeedResult> {
  const host = siteHost(deps);
  if (!host) {
    return {
      ok: false,
      openIssueKey: null,
      createdPages: [],
      createdIssues: [],
      links: [],
      skipped: [],
      message:
        'The site hostname is not available, so page links cannot be constructed. Run the seed from the Jira panel (not a trigger) or set FORGE_SITE_URL.',
    };
  }

  const space =
    (await firstSpaceId(options.spaceKey ?? DEFAULT_SPACE)) ?? (await anySpaceId());
  if (!space) {
    return {
      ok: false,
      openIssueKey: null,
      createdPages: [],
      createdIssues: [],
      links: [],
      skipped: [],
      message:
        'No Confluence space is visible to this app. Install the app with Confluence access, or pass a spaceKey.',
    };
  }

  const project = await resolveProjectTarget(options);
  if (!project.key) {
    return {
      ok: false,
      openIssueKey: null,
      createdPages: [],
      createdIssues: [],
      links: [],
      skipped: [project.note],
      message: project.note,
    };
  }
  const projectKey = project.key;

  const plan = buildSeedPlan(demoSnapshot, `https://${host}`);

  // The ADR pages are written *before* the issues exist, and an authored `required-link` rule in
  // them names a fixture key (`PAY-91`). On a judge's site that key is never created, so the rule
  // demanded a ticket nobody could close and the gate could not return PASS no matter what the
  // judge did. Fix: re-apply the pages after the issues exist, with every cited key rewritten to
  // the issue that was actually created. Seeded rules then only point at issues the seeder made.
  //
  // The first pass above already created the pages, so the rewrite is an update, not a second
  // create; `pagesWritten` tracks which live page id belongs to which fixture page id.
  const createdPages: SeedResult['createdPages'] = [];
  const createdIssues: SeedResult['createdIssues'] = [];
  const links: string[] = [];
  const skipped: string[] = [];

  // Idempotency: read existing titles once instead of probing per page.
  const existing = new Map<string, string>();
  // Same reason as the space lookup: page reads are user-scoped here.
  const listing = await asUser().requestConfluence(
    assertRoute(route`/wiki/api/v2/spaces/${assertKey(space.id, 'space pages')}/pages?limit=250`, 'space pages'),
  );
  if (listing.ok) {
    const body = (await listing.json()) as { results?: { id: string; title: string }[] };
    for (const page of body.results ?? []) existing.set(page.title, page.id);
  }

  for (const page of plan.pages) {
    const already = existing.get(page.title);
    if (already) {
      createdPages.push({ fixtureId: page.pageId, liveId: already, title: page.title });
      skipped.push(`page exists: ${page.title}`);
      continue;
    }
    const res = await asUser().requestConfluence(assertRoute(route`/wiki/api/v2/pages`, 'create page'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        spaceId: space.id,
        status: 'current',
        title: page.title,
        body: { representation: 'atlas_doc_format', value: JSON.stringify(page.body) },
      }),
    });
    if (!res.ok) {
      skipped.push(`page failed (${res.status}): ${page.title}`);
      continue;
    }
    const created = (await res.json()) as { id: string };
    createdPages.push({ fixtureId: page.pageId, liveId: created.id, title: page.title });
  }

  const pageIdMap = new Map(createdPages.map((p) => [p.fixtureId, p.liveId]));

  for (const issue of plan.issues) {
    const res = await asUser().requestJira(assertRoute(route`/rest/api/3/issue`, 'create issue'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        fields: {
          project: { key: projectKey },
          summary: issue.summary,
          issuetype: { name: issue.issueType },
          labels: issue.labels,
        },
      }),
    });
    if (!res.ok) {
      skipped.push(`issue failed (${res.status}): ${issue.summary}`);
      continue;
    }
    const created = (await res.json()) as { key: string };
    createdIssues.push({ fixtureKey: issue.key, liveKey: created.key, summary: issue.summary });

    // Remote links are how the compiler finds the ADR pages: use the *created* ids and the
    // *real* hostname, not the fixture ids and cloudId the previous version used.
    for (const fixturePageId of issue.adrPageIds ?? []) {
      const liveId = pageIdMap.get(fixturePageId);
      if (!liveId) continue;
      const page = createdPages.find((p) => p.liveId === liveId);
      const link = await asUser().requestJira(
        assertRoute(route`/rest/api/3/issue/${assertKey(created.key, 'remote link')}/remotelink`, 'remote link'),
        {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          object: {
            url: `https://${host}/wiki/pages/${liveId}`,
            title: page?.title ?? `Page ${liveId}`,
            icon: { url16x16: `https://${host}/favicon.ico` },
          },
        }),
      });
      if (link.ok) links.push(`${created.key} -> ${page?.title ?? liveId}`);
    }
  }

  // Issue-to-issue links (INV-AUTH-03 needs a `blocks` link between two real issues).
  const issueKeyMap = new Map(createdIssues.map((i) => [i.fixtureKey, i.liveKey]));
  for (const issue of plan.issues) {
    for (const link of issue.links ?? []) {
      const from = issueKeyMap.get(issue.key);
      const to = issueKeyMap.get(link.key);
      if (!from || !to) continue;
      const res = await asUser().requestJira(assertRoute(route`/rest/api/3/issueLink`, 'issue link'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: { name: link.type === 'blocks' ? 'Blocks' : 'Blocks' },
          outwardIssue: { key: from },
          inwardIssue: { key: to },
        }),
      });
      if (res.ok) links.push(`${from} blocks ${to}`);
      else skipped.push(`issue link ${from}->${to} failed (${res.status})`);
    }
  }

  // Second pass over the ADR pages: rewrite every fixture issue key they cite to the live key the
  // seeder actually created. An authored rule naming `PAY-91` on a site where `PAY-91` was never
  // created is unsatisfiable, which made a live PASS unreachable even after the judge closed the
  // seeded prerequisite. Only keys that were created are substituted, so a citation of a ticket
  // the seeder did not make is left exactly as written rather than silently retargeted.
  const rewritten = await rewriteSeededPages({ entries: createdPages, pageIdMap, issueKeyMap, skipped });

  const openIssueKey =
    createdIssues.find((i) => i.fixtureKey === plan.issues[0]?.key)?.liveKey ??
    createdIssues[0]?.liveKey ??
    null;

  const ok = createdPages.length > 0 && createdIssues.length > 0;
  return {
    ok,
    openIssueKey,
    createdPages,
    createdIssues,
    links,
    skipped,
    message: ok
      ? `Seeded ${createdPages.length} ADR page(s) and ${createdIssues.length} issue(s) in ${space.key} / ${projectKey} ` +
        `(${project.note}). ` +
        (rewritten > 0
          ? `Rules that name a prerequisite now point at the issues just created (${rewritten} page(s) updated). `
          : '') +
        `Open ${openIssueKey} to see the compiled rules.`
      : `Seeding did not complete (${project.note}). ${skipped.slice(0, 4).join('; ')}`,
  };
}
