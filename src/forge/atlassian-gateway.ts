/**
 * Atlassian gateway: the live implementation of `ContextGateway`.
 *
 * Three call surfaces, all inside the Atlassian platform (no egress):
 *   - Teamwork Graph curated queries via `api.asApp().requestTeamworkGraph`
 *     (raw Cypher is unavailable to new apps, so we only use curated fields).
 *   - Confluence REST v2 for the ADR ADF bodies.
 *   - Jira REST v3 for the issue and its links.
 *
 * The imports below are resolved by the Forge runtime. Offline (tests, eval) this file is
 * never imported: `createGateway` only reaches for it when running inside Forge.
 */

import type { ContextGateway, GatewayConfig } from './gateway.ts';
import type {
  AdfDocument,
  ConfluencePage,
  JiraIssue,
  SiteSnapshot,
  TeamworkGraph,
  TwgGoal,
} from '../core/types.ts';

interface ForgeApi {
  asApp(): ForgeApiClient;
  asUser(): ForgeApiClient;
}

interface ForgeApiClient {
  requestJira(route: string | { url: string; method?: string; headers?: Record<string, string>; body?: string; experimental?: boolean }): Promise<Response>;
  requestConfluence(route: string | { url: string; method?: string; headers?: Record<string, string>; body?: string }): Promise<Response>;
  requestTeamworkGraph(payload: { graphqlQuery: string; variables?: Record<string, unknown> }): Promise<{ success: boolean; data?: unknown; errors?: { message: string }[] }>;
}

export interface AtlassianGatewayDeps {
  api: ForgeApi;
  config: GatewayConfig;
}

/** Curated Teamwork Graph queries. Only fields Atlassian documents are used. */
export const TWG_QUERIES = {
  issueGoals: `
    query IssueGoals($issueKey: String!) {
      jiraWorkItemGoals(issueKey: $issueKey) {
        goalId
        goalName
        relationshipType
        goalStatus
        goalTargetDate
        owningTeamId
      }
    }`,
  issueLinks: `
    query IssueLinks($issueKey: String!) {
      jiraWorkItemLinkedExternalPullRequests(issueKey: $issueKey) {
        repositoryName
        pullRequestId
        state
      }
      jiraWorkItemLinkedExternalDeployments(issueKey: $issueKey) {
        environment
        deployedAt
      }
    }`,
  pageOwnership: `
    query PageOwnership($pageIds: [String!]!) {
      confluencePageOwnedByTeams(pageIds: $pageIds) {
        pageId
        teamId
        teamName
        lastReviewedAt
        reviewerName
      }
    }`,
  pageLinks: `
    query PageLinks($pageIds: [String!]!) {
      confluencePageLinkedConfluencePages(pageIds: $pageIds) {
        pageId
        linkedPageIds
      }
    }`,
} as const;

export class AtlassianGateway implements ContextGateway {
  readonly kind = 'atlassian' as const;
  readonly site: { cloudId: string; key: string; name: string };

  private readonly api: ForgeApi;
  private readonly config: GatewayConfig;
  private cache = new Map<string, unknown>();

  constructor(deps: AtlassianGatewayDeps) {
    this.api = deps.api;
    this.config = deps.config;
    this.site = { cloudId: deps.config.cloudId, key: 'atlassian', name: 'Atlassian Cloud' };
  }

  private async jira<T>(path: string): Promise<T> {
    const client = this.api.asApp();
    // The Forge SDK accepts either a route string or an object; a string route is the
    // documented form and inherits the app's default JSON handling.
    const res = await client.requestJira(path);
    if (!res.ok) {
      throw new Error(`Jira ${path} failed: ${res.status} ${await safeText(res)}`);
    }
    return (await res.json()) as T;
  }

  private async confluence<T>(path: string): Promise<T> {
    const client = this.api.asApp();
    const res = await client.requestConfluence(path);
    if (!res.ok) {
      throw new Error(`Confluence ${path} failed: ${res.status} ${await safeText(res)}`);
    }
    return (await res.json()) as T;
  }

  private async graph<T>(key: string, query: string, variables: Record<string, unknown>): Promise<T | null> {
    const cached = this.cache.get(key);
    if (cached !== undefined) return cached as T;
    const result = await this.api.asApp().requestTeamworkGraph({ graphqlQuery: query, variables });
    if (!result.success) {
      // Missing scopes silently omit data rather than raising; surface it as null so the
      // compiler can fall back to REST-derived context instead of pretending it saw goals.
      return null;
    }
    this.cache.set(key, result.data);
    return (result.data ?? null) as T | null;
  }

  async loadSnapshot(issueKey: string): Promise<SiteSnapshot> {
    const issue = await this.loadIssue(issueKey);
    const pages: ConfluencePage[] = [];
    for (const pageId of issue.adrPageIds) {
      const page = await this.getPage(pageId);
      if (page) pages.push(page);
    }
    const twg = await this.loadTeamworkGraph(issueKey);
    return {
      site: { cloudId: this.config.cloudId, key: 'atlassian', name: 'Atlassian Cloud' },
      now: this.config.now,
      confluence: { spaceKey: this.config.spaceKey ?? '', pages },
      jira: { issues: [issue] },
      twg,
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

  async getPage(pageId: string): Promise<ConfluencePage | null> {
    try {
      const raw = await this.confluence<{
        id: string;
        title: string;
        version?: { number?: number };
        spaceId?: string;
        body?: { atlas_doc_format?: { value?: string } };
      }>(`/wiki/api/v2/pages/${pageId}?body-format=atlas_doc_format`);
      const adf = raw.body?.atlas_doc_format?.value;
      const body: AdfDocument = adf
        ? (JSON.parse(adf) as AdfDocument)
        : { type: 'doc', version: 1, content: [] };
      return {
        id: raw.id,
        title: raw.title,
        version: raw.version?.number ?? 1,
        spaceKey: this.config.spaceKey ?? raw.spaceId ?? '',
        lastUpdatedAt: this.config.now,
        labels: [],
        body,
      };
    } catch {
      return null;
    }
  }

  async loadIssue(issueKey: string): Promise<JiraIssue> {
    const raw = await this.jira<{
      key: string;
      fields: {
        summary: string;
        status: { name: string };
        labels: string[];
        issuetype: { name: string };
        project: { key: string };
        issuelinks?: {
          type: { name: string; inward: string; outward: string };
          inwardIssue?: { key: string };
          outwardIssue?: { key: string };
        }[];
      };
    }>(`/rest/api/3/issue/${encodeURIComponent(issueKey)}?fields=summary,status,labels,issuetype,project,issuelinks`);

    const links: JiraIssue['links'] = [];
    for (const link of raw.fields.issuelinks ?? []) {
      if (link.outwardIssue) links.push({ type: 'blocks', key: link.outwardIssue.key });
      if (link.inwardIssue) links.push({ type: 'depends-on', key: link.inwardIssue.key });
    }

    // ADR page links live in the issue's remote links (Jira "web links").
    const adrPageIds: string[] = [];
    try {
      const remote = await this.jira<{ id: number; object?: { url?: string; title?: string } }[]>(
        `/rest/api/3/issue/${encodeURIComponent(issueKey)}/remotelink`,
      );
      for (const item of remote) {
        const match = /\/pages\/(\d+)/.exec(item.object?.url ?? '');
        if (match) adrPageIds.push(match[1]);
      }
    } catch {
      /* remote links are optional */
    }

    return {
      key: raw.key,
      summary: raw.fields.summary,
      issueType: raw.fields.issuetype.name,
      status: raw.fields.status.name,
      projectKey: raw.fields.project.key,
      adrPageIds,
      links,
      labels: raw.fields.labels ?? [],
    };
  }

  async loadTeamworkGraph(issueKey: string): Promise<TeamworkGraph> {
    const goalsRaw = await this.graph<{
      jiraWorkItemGoals?: {
        goalId: string;
        goalName: string;
        goalStatus: string;
        goalTargetDate: string;
        owningTeamId: string;
        relationshipType: string;
      }[];
    }>(`goals:${issueKey}`, TWG_QUERIES.issueGoals, { issueKey });

    const linksRaw = await this.graph<{
      jiraWorkItemLinkedExternalPullRequests?: { repositoryName: string; pullRequestId: string; state: string }[];
      jiraWorkItemLinkedExternalDeployments?: { environment: string; deployedAt: string }[];
    }>(`links:${issueKey}`, TWG_QUERIES.issueLinks, { issueKey });

    const goals: TwgGoal[] = (goalsRaw?.jiraWorkItemGoals ?? []).map((g) => ({
      id: g.goalId,
      name: g.goalName,
      ownerTeamId: g.owningTeamId,
      status: g.goalStatus,
      targetDate: g.goalTargetDate,
    }));

    return {
      goals,
      issueGoals: goals.map((g) => ({ issueKey, goalId: g.id, role: 'contributes' })),
      linkedPullRequests: (linksRaw?.jiraWorkItemLinkedExternalPullRequests ?? []).map((p) => ({
        issueKey,
        repo: p.repositoryName,
        prId: p.pullRequestId,
        state: p.state,
      })),
      linkedDeployments: (linksRaw?.jiraWorkItemLinkedExternalDeployments ?? []).map((d) => ({
        issueKey,
        environment: d.environment,
        deployedAt: d.deployedAt,
      })),
      pageLinks: [],
      teams: Array.from(new Set(goals.map((g) => g.ownerTeamId)))
        .filter((id): id is string => Boolean(id))
        .map((id) => ({ id, name: id, spaceKeys: [this.config.spaceKey ?? ''] })),
      pageOwners: [],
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

async function safeText(res: Response): Promise<string> {
  try {
    return (await res.text()).slice(0, 300);
  } catch {
    return '';
  }
}
