/**
 * Fixture gateway: the offline implementation of `ContextGateway`.
 *
 * This is not a mock of the product — it is the same assembly path the live gateway
 * uses, reading from `fixtures/` instead of HTTP. Tests, `eval.sh` and the browser
 * simulator all run through here, which is why the demo cannot drift from the tests.
 */

import { demoSnapshot } from '../../fixtures/snapshot';
import type { ContextGateway, GatewayConfig } from './gateway';
import type {
  ConfluencePage,
  SiteSnapshot,
  TeamworkGraph,
} from '../core/types';

export class FixtureGateway implements ContextGateway {
  readonly kind = 'fixture' as const;
  readonly site: { cloudId: string; key: string; name: string };

  private readonly data: SiteSnapshot;
  private readonly nowOverride: string | undefined;

  constructor(snapshot: SiteSnapshot = demoSnapshot, config?: Partial<GatewayConfig>) {
    this.data = snapshot;
    this.site = {
      cloudId: config?.cloudId ?? snapshot.site.cloudId,
      key: snapshot.site.key,
      name: snapshot.site.name,
    };
    this.nowOverride = config?.now;
  }

  private get now(): string {
    return this.nowOverride ?? this.data.now;
  }

  async loadSnapshot(issueKey: string): Promise<SiteSnapshot> {
    const issue = this.data.jira.issues.find((i) => i.key === issueKey);
    if (!issue) {
      return { ...this.data, now: this.now };
    }
    const pageIds = new Set(issue.adrPageIds);
    for (const record of this.data.confluence.pages) {
      const label = /ADR-([A-Za-z0-9]+)-\d+/.exec(record.title);
      const topic = label ? label[1].toLowerCase() : null;
      if (!topic) continue;
      if (issue.labels.map((l) => l.toLowerCase()).includes(`adr-${topic}`)) pageIds.add(record.id);
    }
    return {
      ...this.data,
      now: this.now,
      confluence: {
        ...this.data.confluence,
        pages: this.data.confluence.pages.filter(
          (p) => pageIds.has(p.id) || this.isLinked(p.id, pageIds),
        ),
      },
    };
  }

  private isLinked(pageId: string, pageIds: Set<string>): boolean {
    return this.data.twg.pageLinks.some(
      (l) => pageIds.has(l.pageId) && l.linkedPageIds.includes(pageId),
    );
  }

  async loadPageSnapshot(pageId: string): Promise<SiteSnapshot> {
    const issues = this.data.jira.issues.filter((i) => i.adrPageIds.includes(pageId));
    // Every ADR an issue cites, not just the requested page: rules come from all of them, so the
    // byline's total must be computed from the same context the panel uses.
    const needed = new Set<string>([pageId]);
    for (const issue of issues) for (const id of issue.adrPageIds) needed.add(id);
    const pages = this.data.confluence.pages.filter((p) => needed.has(p.id));
    return { ...this.data, confluence: { ...this.data.confluence, pages }, jira: { issues } };
  }

  async loadFullSnapshot(): Promise<SiteSnapshot> {
    return { ...this.data, now: this.now };
  }

  async getPage(pageId: string): Promise<ConfluencePage | null> {
    return this.data.confluence.pages.find((p) => p.id === pageId) ?? null;
  }

  async loadTeamworkGraph(issueKey: string): Promise<TeamworkGraph> {
    const twg = this.data.twg;
    const pageIds = new Set(
      this.data.jira.issues.find((i) => i.key === issueKey)?.adrPageIds ?? [],
    );
    return {
      ...twg,
      issueGoals: twg.issueGoals.filter((g) => g.issueKey === issueKey),
      linkedPullRequests: twg.linkedPullRequests.filter((p) => p.issueKey === issueKey),
      linkedDeployments: twg.linkedDeployments.filter((d) => d.issueKey === issueKey),
      pageLinks: twg.pageLinks.filter((l) => pageIds.has(l.pageId)),
      pageOwners: twg.pageOwners.filter((o) => pageIds.has(o.pageId)),
    };
  }
}
