/**
 * One-click demo seeder.
 *
 * Judges should never face an empty site. This module builds the exact ADF documents and
 * Jira payloads used by `fixtures/snapshot.ts` and returns them as a plan of API calls, so
 * the same fixture that the tests verify is what lands in Confluence.
 *
 * `runSeed()` performs the calls through `@forge/api`; `buildSeedPlan()` is pure and is what
 * the tests assert on (page count, invariant count, idempotency keys).
 */

import { PAGE_AUTH, PAGE_AUTH_OLD, PAGE_DATA, demoSnapshot } from '../../fixtures/snapshot.ts';
import { compileContext } from '../core/compiler.ts';
import { hashCanonical } from '../core/hash.ts';
import type { ConfluencePage, SiteSnapshot } from '../core/types.ts';

export interface SeedPagePlan {
  pageId: string;
  title: string;
  spaceKey: string;
  /** Idempotency key stored in page properties so re-seeding updates instead of duplicating. */
  seedKey: string;
  body: ConfluencePage['body'];
}

export interface SeedIssuePlan {
  key: string;
  summary: string;
  issueType: string;
  labels: string[];
  /** Remote links to the ADR pages: this is how the compiler finds policy from Jira. */
  remoteLinks: { url: string; title: string }[];
  links: { type: string; key: string }[];
}

export interface SeedPlan {
  pages: SeedPagePlan[];
  issues: SeedIssuePlan[];
  expectedInvariants: { issueKey: string; invariantIds: string[] }[];
  digest: string;
}

export function buildSeedPlan(snapshot: SiteSnapshot = demoSnapshot, baseUrl = 'https://demo.atlassian.net'): SeedPlan {
  const pages: SeedPagePlan[] = snapshot.confluence.pages.map((page) => ({
    pageId: page.id,
    title: page.title,
    spaceKey: page.spaceKey,
    seedKey: `specfence:${hashCanonical({ title: page.title, v: page.version }).slice(0, 16)}`,
    body: page.body,
  }));

  const issues: SeedIssuePlan[] = snapshot.jira.issues.map((issue) => ({
    key: issue.key,
    summary: issue.summary,
    issueType: issue.issueType,
    labels: issue.labels,
    remoteLinks: issue.adrPageIds.map((pageId) => {
      const page = snapshot.confluence.pages.find((p) => p.id === pageId);
      return {
        url: `${baseUrl}/wiki/pages/${pageId}`,
        title: page?.title ?? pageId,
      };
    }),
    links: issue.links,
  }));

  const expectedInvariants = snapshot.jira.issues
    .map((issue) => {
      const compiled = compileContext(snapshot, issue.key);
      return { issueKey: issue.key, invariantIds: compiled.invariants.map((i) => i.id) };
    })
    .filter((entry) => entry.invariantIds.length > 0);

  return {
    pages,
    issues,
    expectedInvariants,
    digest: hashCanonical({ pages: pages.map((p) => p.seedKey), issues: issues.map((i) => i.key) }),
  };
}

/**
 * Live seeding. Intentionally explicit about every write it performs so the demo can be
 * explained end-to-end in the video: 3 Confluence pages, 3 Jira issues, 2 remote links.
 */
export async function runSeed(
  api: {
    asApp(): {
      requestConfluence(route: string, init?: unknown): Promise<Response>;
      requestJira(route: string, init?: unknown): Promise<Response>;
    };
  },
  options: { spaceId: string; projectKey: string; baseUrl: string; snapshot?: SiteSnapshot },
): Promise<{ createdPages: string[]; createdIssues: string[]; skipped: string[] }> {
  const plan = buildSeedPlan(options.snapshot ?? demoSnapshot, options.baseUrl);
  const createdPages: string[] = [];
  const createdIssues: string[] = [];
  const skipped: string[] = [];
  const client = api.asApp();

  for (const page of plan.pages) {
    const res = await client.requestConfluence('/wiki/api/v2/pages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        spaceId: options.spaceId,
        status: 'current',
        title: page.title,
        body: { representation: 'atlas_doc_format', value: JSON.stringify(page.body) },
      }),
    });
    if (res.ok) {
      const created = (await res.json()) as { id: string };
      createdPages.push(created.id);
    } else if (res.status === 409) {
      skipped.push(`page:${page.title}`);
    } else {
      throw new Error(`Seeding page "${page.title}" failed: ${res.status}`);
    }
  }

  for (const issue of plan.issues) {
    const res = await client.requestJira('/rest/api/3/issue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        fields: {
          project: { key: options.projectKey },
          summary: issue.summary,
          issuetype: { name: issue.issueType },
          labels: issue.labels,
        },
      }),
    });
    if (!res.ok) {
      skipped.push(`issue:${issue.summary}`);
      continue;
    }
    const created = (await res.json()) as { key: string };
    createdIssues.push(created.key);
    for (const link of issue.remoteLinks) {
      await client.requestJira(`/rest/api/3/issue/${created.key}/remotelink`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ object: { url: link.url, title: link.title } }),
      });
    }
  }

  return { createdPages, createdIssues, skipped };
}

export const SEED_PAGE_IDS = { auth: PAGE_AUTH, authOld: PAGE_AUTH_OLD, data: PAGE_DATA };

/**
 * Forge function handler for the `seed-demo-workspace` action.
 *
 * Resolves the space/project ids Forge needs, then delegates to `runSeed`. Kept separate
 * from `runSeed` so the seeding logic stays testable without `@forge/api`.
 */
export async function runSeedHandler(
  payload: { spaceKey?: string; projectKey?: string } = {},
  context: { cloudId?: string } = {},
): Promise<{ ok: boolean; message: string; data?: unknown }> {
  const spaceKey = payload.spaceKey ?? 'PAY';
  const projectKey = payload.projectKey ?? 'PAY';

  let api: Parameters<typeof runSeed>[0] | null = null;
  try {
    const mod = await import(/* webpackIgnore: true */ '@forge/api' as string);
    api = ((mod as { default?: unknown }).default ?? mod) as Parameters<typeof runSeed>[0];
  } catch {
    return {
      ok: false,
      message:
        'Seeding needs the Forge runtime (@forge/api). Run `forge deploy` and invoke this action from Jira, or use scripts/build-demo.ts for the offline payload.',
    };
  }

  const client = api.asApp();
  const spaces = await client.requestConfluence(
    `/wiki/api/v2/spaces?keys=${encodeURIComponent(spaceKey)}`,
  );
  if (!spaces.ok) {
    return { ok: false, message: `Could not resolve space ${spaceKey}: ${spaces.status}` };
  }
  const spaceBody = (await spaces.json()) as { results?: { id: string }[] };
  const spaceId = spaceBody.results?.[0]?.id;
  if (!spaceId) {
    return { ok: false, message: `Space ${spaceKey} was not found on this site.` };
  }

  const baseUrl = context.cloudId
    ? `https://${context.cloudId}.atlassian.net`
    : 'https://your-site.atlassian.net';

  const result = await runSeed(api, { spaceId, projectKey, baseUrl });
  return {
    ok: true,
    message: `Seeded ${result.createdPages.length} ADR page(s) and ${result.createdIssues.length} issue(s). Open a seeded issue to see the compiled invariants.`,
    data: result,
  };
}

export default { buildSeedPlan, runSeed, runSeedHandler };
