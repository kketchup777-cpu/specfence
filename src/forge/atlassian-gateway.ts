/**
 * Atlassian gateway: the live implementation of `ContextGateway`.
 *
 * Three read surfaces, all inside the Atlassian platform:
 *   - Jira REST v3 (`requestJira` + `route` tagged template)
 *   - Confluence REST v2 (`requestConfluence` + `route`)
 *   - Teamwork Graph curated queries (`api.asUser().requestTeamworkGraph`)
 *
 * Route construction is the sharp edge here. `route` is a tagged template that escapes each
 * interpolation as a *value*; interpolating a whole path is rejected at call time with
 * "Disallowing path manipulation attempt". So every request is built inline from a literal
 * skeleton, with only ids and keys interpolated, and every call site is checked by `assertRoute`.
 *
 * Authorisation model: every call that carries a caller's issue key runs `asUser()`, including
 * the ones a Rovo agent or an MCP client can drive with an arbitrary key. Product REST does not
 * let an app read an issue its caller cannot see, so a tool caller cannot probe or comment on
 * issues outside their own permissions.
 *
 * Four corrections here each fixed a claim that could not have been true otherwise:
 *   1. `requestJira`/`requestConfluence` receive route objects, never strings.
 *   2. Teamwork Graph must be called as a **user**, not as the app, and returns Relay-style
 *      `edges { node { … } }`, not a flat object.
 *   3. `lastUpdatedAt` came from "now" for every page, so `doc-freshness` could never fail.
 *      It now comes from `version.createdAt`, falling back to the history endpoint.
 *   4. `confluencePageOwnedByTeams` is not a curated query. Goal ownership is resolved from the
 *      goal's own team field; page ownership needs an explicit curated query we do not have, so
 *      the page-owner rule degrades to "no team review data" instead of inventing a team.
 */

import { route } from '@forge/api';

import { assertKey, assertRoute, routeLabel, type ForgeRoute } from './routes';
import { parseAdrHeader } from '../core/compiler';
import type { ContextGateway } from './gateway';
import type {
  AdfDocument,
  ConfluencePage,
  JiraIssue,
  SiteSnapshot,
  TeamworkGraph,
  TwgGoal,
} from '../core/types';

export { assertKey } from './routes';

/**
 * The subset of `@forge/api` this gateway is allowed to touch.
 *
 * `asApp()` is deliberately absent. Every key this gateway receives can come from a Rovo agent or
 * an MCP client, so an app-scoped client would be a privilege escalation waiting to be typed: an
 * app token reads and comments on any issue on the site, while a user token is bounded by that
 * person's Jira permissions. Leaving the method off the interface makes the escalation a compile
 * error rather than a review comment.
 */
export interface ForgeApiLike {
  asUser(): ForgeClient;
}

interface ForgeClient {
  requestJira(r: ForgeRoute): Promise<Response>;
  requestConfluence(r: ForgeRoute): Promise<Response>;
  requestTeamworkGraph(query: string, variables?: Record<string, unknown>): Promise<TeamworkGraphResponse>;
}

export interface TeamworkGraphResponse {
  ok?: boolean;
  status?: number;
  json?: () => Promise<unknown>;
  data?: unknown;
  errors?: { message?: string }[];
}

export interface AtlassianGatewayDeps {
  api: ForgeApiLike;
  config: { cloudId: string; now: string; spaceKey?: string };
  /** Injected so tests can drive the gateway without HTTP. Receives a prepared route. */
  fetchJson?: (client: ForgeClient, kind: 'jira' | 'confluence', target: ForgeRoute) => Promise<unknown>;
}

/**
 * Curated Teamwork Graph queries.
 *
 * `echo` is used first as a cheap capability probe: if it fails, the installation lacks the
 * `read:graph:*` scopes or org-admin consent, and the compiler must be told that rather than
 * silently receiving an empty goal list.
 */
/** A rule set names a handful of prerequisites; a cap keeps a pathological issue from fanning out. */
const MAX_RELATED_ISSUES = 12;

export const TWG_QUERIES = {
  echo: 'query { echo }',
  issueGoals: `
    query IssueGoals($issueId: ID!) {
      jiraWorkItemGoals(issueId: $issueId) {
        edges {
          node {
            goalId
            goalName
            goalStatus
            targetDate
            teamId
            relationshipType
          }
        }
      }
    }`,
  issueLinks: `
    query IssueLinks($issueId: ID!) {
      jiraWorkItemLinkedExternalPullRequests(issueId: $issueId) {
        edges { node { repositoryName pullRequestId state } }
      }
      jiraWorkItemLinkedExternalDeployments(issueId: $issueId) {
        edges { node { environment deployedAt } }
      }
    }`,
} as const;

function edgesOf(payload: unknown, field: string): Record<string, unknown>[] {
  if (!payload || typeof payload !== 'object') return [];
  const root = payload as Record<string, unknown>;
  const container = root[field] as { edges?: { node?: Record<string, unknown> }[] } | undefined;
  if (container?.edges) {
    return container.edges.map((e) => e.node ?? {}).filter((n) => Object.keys(n).length > 0);
  }
  // Some deployments return the array directly; accept both rather than dropping data.
  const direct = root[field];
  return Array.isArray(direct) ? (direct as Record<string, unknown>[]) : [];
}

export class AtlassianGateway implements ContextGateway {
  readonly kind = 'atlassian' as const;
  readonly site: { cloudId: string; key: string; name: string };

  private readonly api: ForgeApiLike;
  private readonly config: AtlassianGatewayDeps['config'];
  private readonly fetchJson: NonNullable<AtlassianGatewayDeps['fetchJson']>;

  /** Set when a Teamwork Graph call failed; surfaced as a diagnostic, never as empty data. */
  private twgStatus: 'unknown' | 'ok' | 'unavailable' = 'unknown';
  private twgError: string | null = null;

  constructor(deps: AtlassianGatewayDeps) {
    this.api = deps.api;
    this.config = deps.config;
    this.site = { cloudId: deps.config.cloudId, key: 'atlassian', name: 'Atlassian Cloud' };
    this.fetchJson = deps.fetchJson ?? defaultFetchJson;
  }

  get teamworkGraphAvailable(): boolean {
    return this.twgStatus === 'ok';
  }

  get teamworkGraphError(): string | null {
    return this.twgError;
  }

  /* ------------------------------- Jira ------------------------------- */

  async loadIssue(issueKey: string): Promise<JiraIssue> {
    assertKey(issueKey, 'loadIssue');
    // Literal skeleton; only the issue key is interpolated.
    const target = route`/rest/api/3/issue/${issueKey}?fields=summary,status,statusCategory,labels,issuetype,project,issuelinks`;
    // `asUser()`: the key can come from a Rovo/MCP caller, so the read must be bounded by the
    // caller's own Jira permissions. Reading as the app here would let a tool caller probe any
    // issue on the site.
    const raw = (await this.fetchJson(this.api.asUser(), 'jira', target)) as {
      key: string;
      id: string;
      fields: {
        summary: string;
        status: { name: string; statusCategory?: { key?: string } };
        labels: string[];
        issuetype: { name: string };
        project: { key: string };
        issuelinks?: {
          type: { name: string };
          inwardIssue?: { key: string };
          outwardIssue?: { key: string };
        }[];
      };
    };

    const issue = await this.projectIssue(raw);
    issue.adrPageIds = await this.loadRemotePageIds(issueKey);
    return issue;
  }

  /** Maps the REST projection onto `JiraIssue`. Shared by the issue and prerequisite reads. */
  private projectIssue(raw: {
    key: string;
    fields: {
      summary: string;
      status: { name: string; statusCategory?: { key?: string } };
      labels: string[];
      issuetype: { name: string };
      project: { key: string };
      issuelinks?: {
        type: { name: string };
        inwardIssue?: { key: string };
        outwardIssue?: { key: string };
      }[];
    };
  }): JiraIssue | Promise<JiraIssue> {
    const links: { type: string; key: string }[] = [];
    for (const link of raw.fields.issuelinks ?? []) {
      // `Blocks` reads: this issue blocks <outward>. For a prerequisite we care about the
      // issues that must finish first, which Jira models as an inward link.
      if (link.inwardIssue) links.push({ type: 'blocks', key: link.inwardIssue.key });
      if (link.outwardIssue) links.push({ type: 'depends-on', key: link.outwardIssue.key });
    }

    return {
      key: raw.key,
      summary: raw.fields.summary,
      issueType: raw.fields.issuetype.name,
      status: raw.fields.status.name,
      // `statusCategory.key` is `new | indeterminate | done`. The verdict has to use it because
      // status *names* are localised and editable: a Swedish board says "Klar", a team can rename
      // "Done" to "Shipped", and both are `done`. Matching names alone made the prerequisite rule
      // unusable outside an English, unmodified workflow.
      statusCategory: raw.fields.status.statusCategory?.key ?? null,
      projectKey: raw.fields.project.key,
      adrPageIds: [],
      links,
      labels: raw.fields.labels ?? [],
    };
  }

  /**
   * Reads the issues a rule points at, so a prerequisite's status is a fact rather than `unknown`.
   *
   * `loadSnapshot` used to project only the issue the panel was opened on. Every prerequisite then
   * resolved to `undefined`, so `required-link` reported "Prerequisite PAY-3 is 'unknown'" and the
   * panel promised a PASS the judge could never reach even after closing the ticket. These reads are
   * best effort: an unreadable prerequisite (deleted, or outside the caller's permissions) stays
   * absent, which the rule reports as `unknown` rather than pretending it is done.
   */
  private async loadRelatedIssues(issue: JiraIssue): Promise<JiraIssue[]> {
    // The issue's own links are exactly the keys a derived `required-link` rule names, and an
    // authored rule names a key the ADR text carries — that case is covered by the seeder. Start
    // from the links Jira actually returned.
    const wanted = new Set<string>();
    for (const link of issue.links) wanted.add(link.key);
    wanted.delete(issue.key);
    if (wanted.size === 0) return [];

    const loaded: JiraIssue[] = [];
    for (const key of [...wanted].slice(0, MAX_RELATED_ISSUES)) {
      try {
        assertKey(key, 'loadRelatedIssues');
        const target = route`/rest/api/3/issue/${key}?fields=summary,status,statusCategory,labels,issuetype,project`;
        const raw = (await this.fetchJson(this.api.asUser(), 'jira', target)) as never;
        loaded.push(await this.projectIssue(raw as Parameters<AtlassianGateway['projectIssue']>[0]));
      } catch (error) {
        console.log(`[specfence] prerequisite ${key} unreadable: ${(error as Error).message}`);
      }
    }
    return loaded;
  }

  /** ADR links live in Jira remote links; the seeder writes them there. */
  private async loadRemotePageIds(issueKey: string): Promise<string[]> {
    try {
      assertKey(issueKey, 'loadRemotePageIds');
      const target = route`/rest/api/3/issue/${issueKey}/remotelink`;
      // `asUser()` for the same reason as the issue read.
      const remote = (await this.fetchJson(this.api.asUser(), 'jira', target)) as {
        object?: { url?: string };
      }[];
      const ids: string[] = [];
      for (const item of Array.isArray(remote) ? remote : []) {
        const match = /\/pages\/(\d+)/.exec(item.object?.url ?? '');
        if (match) ids.push(match[1]);
      }
      return ids;
    } catch {
      return [];
    }
  }

  /* ---------------------------- Confluence ---------------------------- */

  async getPage(pageId: string): Promise<ConfluencePage | null> {
    try {
      assertKey(pageId, 'getPage');
      const target = route`/wiki/api/v2/pages/${pageId}?body-format=atlas_doc_format`;
      // Confluence as the app 404s on /wiki/api/v2 on a site where the app is not a member; the
      // read has to be the viewer's. Jira as the app is fine and keeps working with no user token.
      const raw = (await this.fetchJson(this.api.asUser(), 'confluence', target)) as {
        id: string;
        title: string;
        version?: { number?: number; createdAt?: string };
        spaceId?: string;
        labels?: { results?: { name: string }[] };
        body?: { atlas_doc_format?: { value?: string } };
      };

      const adf = raw.body?.atlas_doc_format?.value;
      const body: AdfDocument = adf
        ? (JSON.parse(adf) as AdfDocument)
        : { type: 'doc', version: 1, content: [] };

      return {
        id: raw.id,
        title: raw.title,
        version: raw.version?.number ?? 1,
        spaceKey: this.config.spaceKey ?? raw.spaceId ?? '',
        // `version.createdAt` is the real edit time. Using "now" here made doc-freshness
        // structurally unable to fail, because a page was always "reviewed just now".
        lastUpdatedAt: raw.version?.createdAt ?? (await this.pageHistoryInstant(pageId)) ?? this.config.now,
        labels: (raw.labels?.results ?? []).map((l) => l.name),
        body,
      };
    } catch {
      return null;
    }
  }

  private async pageHistoryInstant(pageId: string): Promise<string | null> {
    try {
      assertKey(pageId, 'pageHistoryInstant');
      const target = route`/wiki/rest/api/content/${pageId}/version`;
      const versions = (await this.fetchJson(this.api.asUser(), 'confluence', target)) as {
        results?: { when?: string }[];
      };
      const latest = (versions.results ?? []).slice(-1)[0];
      return latest?.when ?? null;
    } catch {
      return null;
    }
  }

  /* -------------------------- Teamwork Graph -------------------------- */

  /**
   * Probe once per gateway instance. A failed probe is recorded so the compiler can emit a
   * `TWG_UNAVAILABLE` diagnostic instead of concluding "this issue has no goals".
   *
   * When the invocation carried no site id at all, the probe is skipped and recorded as
   * unavailable with that reason: Teamwork Graph is the one surface that needs the id, and a Rovo
   * or MCP call must still answer from Jira and Confluence rather than fail outright.
   */
  async probeTeamworkGraph(): Promise<boolean> {
    if (this.twgStatus !== 'unknown') return this.twgStatus === 'ok';
    if (!this.config.cloudId) {
      this.twgStatus = 'unavailable';
      this.twgError = 'cloudId not provided in action context';
      console.log('[specfence] twg skipped -> no site id on this invocation');
      return false;
    }
    try {
      const res = await this.api.asUser().requestTeamworkGraph(TWG_QUERIES.echo, {});
      const ok = res.ok !== false;
      this.twgStatus = ok ? 'ok' : 'unavailable';
      if (!ok) this.twgError = res.errors?.[0]?.message ?? `status ${res.status ?? 'unknown'}`;
      console.log(`[specfence] twg echo -> ${ok ? 'ok' : `unavailable (${this.twgError})`}`);
      return ok;
    } catch (error) {
      this.twgStatus = 'unavailable';
      this.twgError = (error as Error).message;
      console.error(`[specfence] twg echo threw: ${this.twgError}`);
      return false;
    }
  }

  async loadTeamworkGraph(issueKey: string, issueId?: string): Promise<TeamworkGraph> {
    const available = await this.probeTeamworkGraph();
    if (!available) return emptyTwg();

    const id = issueId ?? issueKey;
    const goalsPayload = await this.queryGraph(TWG_QUERIES.issueGoals, { issueId: id });
    const linksPayload = await this.queryGraph(TWG_QUERIES.issueLinks, { issueId: id });

    const goals: TwgGoal[] = edgesOf(goalsPayload, 'jiraWorkItemGoals').map((node) => ({
      id: String(node.goalId ?? ''),
      name: String(node.goalName ?? ''),
      ownerTeamId: String(node.teamId ?? ''),
      status: String(node.goalStatus ?? 'unknown').toLowerCase(),
      targetDate: String(node.targetDate ?? ''),
    }));

    const pulls = edgesOf(linksPayload, 'jiraWorkItemLinkedExternalPullRequests').map((node) => ({
      issueKey,
      repo: String(node.repositoryName ?? ''),
      prId: String(node.pullRequestId ?? ''),
      state: String(node.state ?? ''),
    }));

    const deployments = edgesOf(linksPayload, 'jiraWorkItemLinkedExternalDeployments').map((node) => ({
      issueKey,
      environment: String(node.environment ?? ''),
      deployedAt: String(node.deployedAt ?? ''),
    }));

    return {
      goals,
      issueGoals: goals.map((g) => ({ issueKey, goalId: g.id, role: 'contributes' })),
      linkedPullRequests: pulls,
      linkedDeployments: deployments,
      pageLinks: [],
      teams: Array.from(new Set(goals.map((g) => g.ownerTeamId)))
        .filter(Boolean)
        .map((teamId) => ({ id: teamId, name: teamId, spaceKeys: [] })),
      // No curated query exposes page-owner review timestamps, so this stays empty. The
      // compiler then skips the ownership rule rather than inventing an approval. Stated as a
      // limitation in README and SUBMISSION.
      pageOwners: [],
    };
  }

  private async queryGraph(query: string, variables: Record<string, unknown>): Promise<unknown> {
    try {
      const res = await this.api.asUser().requestTeamworkGraph(query, variables);
      if (res.ok === false) {
        this.twgStatus = 'unavailable';
        this.twgError = res.errors?.[0]?.message ?? `status ${res.status ?? 'unknown'}`;
        return null;
      }
      return await res.json?.();
    } catch (error) {
      this.twgStatus = 'unavailable';
      this.twgError = (error as Error).message;
      return null;
    }
  }

  /* --------------------------- Snapshot API --------------------------- */

  async loadSnapshot(issueKey: string): Promise<SiteSnapshot> {
    const issue = await this.loadIssue(issueKey);
    const pages: ConfluencePage[] = [];
    for (const pageId of issue.adrPageIds) {
      const page = await this.getPage(pageId);
      if (page) pages.push(page);
    }
    const twg = await this.loadTeamworkGraph(issueKey);

    const loadNotes: SiteSnapshot['loadNotes'] = [];
    if (!this.teamworkGraphAvailable) {
      // Two different problems wearing the same code, so they must not share a message: a missing
      // site id is not a missing scope, and telling a Rovo user to "ask an org admin to grant
      // read:graph:*" would send them after a permission that is already granted.
      const missingSiteId = !this.config.cloudId;
      loadNotes.push({
        code: 'TWG_UNAVAILABLE',
        message: missingSiteId
          ? 'Teamwork Graph was not queried because this invocation carried no site id, so goal ' +
            'and team rules are not part of this verdict. Jira and Confluence rules are unaffected.'
          : `Teamwork Graph returned no data (${this.teamworkGraphError ?? 'unknown reason'}). ` +
            'Goal and team rules were not compiled, so this verdict does not cover them. ' +
            'This needs an organization admin to grant the read:graph:* scopes.',
        where: `twg:${issueKey}`,
      });
    } else if (twg.goals.length === 0) {
      loadNotes.push({
        code: 'TWG_EMPTY',
        message: `Teamwork Graph is reachable but reports no goal linked to ${issueKey}.`,
        where: `twg:${issueKey}`,
      });
    }
    if (issue.adrPageIds.length > 0 && pages.length === 0) {
      loadNotes.push({
        code: 'PAGE_UNREADABLE',
        message:
          `${issue.adrPageIds.length} ADR page(s) are linked but none could be read. ` +
          'Check the app\'s Confluence read scopes and that the pages still exist.',
        where: `confluence:${issue.adrPageIds.join(',')}`,
      });
    }

    // The prerequisite issues the rules point at, so `required-link` can report a real status.
    const related = await this.loadRelatedIssues(issue);

    return {
      site: { cloudId: this.config.cloudId, key: 'atlassian', name: 'Atlassian Cloud' },
      now: this.config.now,
      confluence: { spaceKey: this.config.spaceKey ?? '', pages },
      jira: { issues: [issue, ...related] },
      twg,
      loadNotes,
    };
  }

  /**
   * Everything a *page* needs: the page itself, plus any issue that cites it.
   *
   * Links are one-directional in Jira (an issue points at a page), but the byline asks the
   * opposite question, so the issues have to be found by search. Previously this returned an
   * empty projection, which made every page claim "no rules" no matter what it authored.
   */
  async loadPageSnapshot(pageId: string): Promise<SiteSnapshot> {
    assertKey(pageId, 'loadPageSnapshot');

    const page = await this.getPage(pageId);
    const pages = page ? [page] : [];

    // `adr-<topic>` labels are how a page governs issues without a remote link, so both matter.
    const candidateKeys = new Set<string>();
    for (const label of adrLabelsFor(page, this.config.now)) {
      const target = route`/rest/api/3/search/jql?${label.query}`;
      try {
        // `asUser()`: a JQL search returns whole issues, so it must be scoped to the viewer.
        const found = (await this.fetchJson(this.api.asUser(), 'jira', target)) as {
          issues?: { key: string }[];
        };
        for (const issue of found.issues ?? []) candidateKeys.add(issue.key);
      } catch (error) {
        console.log(`[specfence] page issue search failed for ${label.label}: ${(error as Error).message}`);
      }
    }

    const issues: JiraIssue[] = [];
    for (const key of candidateKeys) {
      try {
        const issue = await this.loadIssue(key);
        // Search is fuzzy (labels are shared); keep only issues that actually resolve to this page.
        if (issue.adrPageIds.includes(pageId) || (page && governsByLabel(issue, page, this.config.now))) {
          issues.push(issue);
        }
      } catch (error) {
        console.log(`[specfence] page issue ${key} unreadable: ${(error as Error).message}`);
      }
    }

    // An issue's rules come from *every* ADR it cites, not just this page. Loading only this page
    // made the byline say "PAY-2 is governed by 6 rules from 2 sources" while the panel said 10
    // from 3 — the same issue described two ways, which reads as a bug even though each was
    // internally consistent. Load the sibling ADRs so both numbers are computed from one context.
    const known = new Set(pages.map((p) => p.id));
    for (const issue of issues) {
      for (const siblingId of issue.adrPageIds) {
        if (known.has(siblingId)) continue;
        known.add(siblingId);
        try {
          const sibling = await this.getPage(siblingId);
          if (sibling) pages.push(sibling);
        } catch (error) {
          console.log(`[specfence] sibling page ${siblingId} unreadable: ${(error as Error).message}`);
        }
      }
    }

    return {
      site: { cloudId: this.config.cloudId, key: 'atlassian', name: 'Atlassian Cloud' },
      now: this.config.now,
      confluence: { spaceKey: pages[0]?.spaceKey ?? this.config.spaceKey ?? '', pages },
      jira: { issues },
      twg: emptyTwg(),
    };
  }

  async loadFullSnapshot(): Promise<SiteSnapshot> {
    return {
      site: { cloudId: this.config.cloudId, key: 'atlassian', name: 'Atlassian Cloud' },
      now: this.config.now,
      confluence: { spaceKey: this.config.spaceKey ?? '', pages: [] },
      jira: { issues: [] },
      twg: emptyTwg(),
    };
  }
}

function emptyTwg(): TeamworkGraph {
  return {
    goals: [],
    issueGoals: [],
    linkedPullRequests: [],
    linkedDeployments: [],
    pageLinks: [],
    teams: [],
    pageOwners: [],
  };
}

/**
 * Performs one product fetch. The caller has already built the route from a literal skeleton;
 * `assertRoute` guarantees a future regression fails here, with the path in the message, instead
 * of surfacing as a provider timeout inside Jira.
 */
async function defaultFetchJson(
  client: ForgeClient,
  kind: 'jira' | 'confluence',
  target: ForgeRoute,
): Promise<unknown> {
  const checked = assertRoute(target, `${kind} fetch`);
  const label = routeLabel(checked);

  const started = Date.now();
  let res: Response;
  try {
    res = kind === 'jira' ? await client.requestJira(checked) : await client.requestConfluence(checked);
  } catch (error) {
    // A thrown fetch is the worst case to debug from inside Jira, so log the route and the reason
    // before rethrowing with the route attached.
    console.error(`[specfence] ${kind} ${label} threw after ${Date.now() - started}ms: ${(error as Error).message}`);
    throw error;
  }

  console.log(`[specfence] ${kind} ${label} -> ${res.status} ${Date.now() - started}ms`);

  if (!res.ok) {
    const body = (await safeText(res)).slice(0, 300);
    console.error(`[specfence] ${kind} ${label} -> ${res.status} body=${body}`);
    throw new Error(`${kind} ${label} failed: ${res.status} ${body}`);
  }
  return res.json();
}

async function safeText(res: Response): Promise<string> {
  try {
    return await res.text();
  } catch {
    return '';
  }
}

/**
 * The `adr-<topic>` label a page publishes, parsed from the page itself.
 *
 * Reuses the compiler's own ADR header parser rather than re-deriving the topic, so the byline
 * and the gate can never disagree about which issues a page governs.
 */
function adrLabelsFor(page: ConfluencePage | null, now: string): { label: string; query: URLSearchParams }[] {
  if (!page) return [];
  const header = parseAdrHeader(
    page.body,
    { site: { cloudId: '', key: '', name: '' }, now, confluence: { spaceKey: '', pages: [] }, jira: { issues: [] }, twg: emptyTwg() },
    page.id,
  );
  if (!header.topic) return [];
  const label = `adr-${header.topic.toLowerCase()}`;
  // JQL is a free-text query, so it goes through URLSearchParams: `route` encodes a URLSearchParams
  // as a whole query string. Hand-encoding it would be the same class of bug as building the path
  // by hand, so the test below forbids encodeURIComponent inside a route.
  return [
    {
      label,
      query: new URLSearchParams({ jql: `labels = "${label}"`, fields: 'key', maxResults: '50' }),
    },
  ];
}

/** True when the issue carries the label this ADR publishes, even without a remote link. */
function governsByLabel(issue: JiraIssue, page: ConfluencePage, now: string): boolean {
  const labels = adrLabelsFor(page, now);
  const lowered = issue.labels.map((l) => l.toLowerCase());
  return labels.some((entry) => lowered.includes(entry.label));
}
