/**
 * The seed *plan*: what the sample workspace contains.
 *
 * Pure data plus one compile check, no I/O. `src/forge/onboarding.ts` performs the writes, so the
 * risky part (API calls, idempotency, id remapping) lives in one place and this stays testable.
 */

import { PAGE_AUTH, PAGE_AUTH_OLD, PAGE_DATA, demoSnapshot } from '../../fixtures/snapshot';
import { compileContext } from '../core/compiler';
import { hashCanonical } from '../core/hash';
import type { ConfluencePage, SiteSnapshot } from '../core/types';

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
  /** Fixture page ids whose live counterparts become this issue's ADR remote links. */
  adrPageIds: string[];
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
    adrPageIds: issue.adrPageIds,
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
