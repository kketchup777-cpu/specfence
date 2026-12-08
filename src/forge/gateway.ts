/**
 * Forge platform seam.
 *
 * `src/core` is pure on purpose. Everything that touches Atlassian lives behind the
 * `ContextGateway` interface below, which has exactly two implementations:
 *
 *   FixtureGateway   — reads `fixtures/snapshot.ts`, works offline, used by tests/eval.
 *   AtlassianGateway — reads Teamwork Graph curated queries + Confluence ADF + Jira REST.
 *
 * The benefit is testable: the exact code path a judge exercises in the browser is the
 * code path `npm test` exercises on disk, because only the gateway differs.
 */

import type {
  AdfDocument,
  ConfluencePage,
  ChangeProposal,
  CompileResult,
  JiraIssue,
  SiteSnapshot,
  TeamworkGraph,
  VerificationReceipt,
  VerificationReport,
} from '../core/types';

export interface GatewayConfig {
  cloudId: string;
  /** ISO instant used as "now" for freshness math. */
  now: string;
  spaceKey?: string;
}

export interface ContextGateway {
  readonly kind: 'fixture' | 'atlassian';
  readonly site: { cloudId: string; key: string; name: string };

  /** Reads a Jira issue plus the Confluence pages and Teamwork Graph objects that govern it. */
  loadSnapshot(issueKey: string): Promise<SiteSnapshot>;

  /** Loads everything (demo seeding / catalogue views). */
  loadFullSnapshot(): Promise<SiteSnapshot>;
  /** Page-first projection: the page plus the issues that cite it (byline path). */
  loadPageSnapshot(pageId: string): Promise<SiteSnapshot>;

  /** Reads a Confluence page body as ADF. */
  getPage(pageId: string): Promise<ConfluencePage | null>;

  /** Teamwork Graph curated queries, already narrowed to what the product needs. */
  loadTeamworkGraph(issueKey: string): Promise<TeamworkGraph>;
}

export interface ReceiptStore {
  append(receipt: VerificationReceipt): Promise<void>;
  latest(issueKey: string): Promise<VerificationReceipt | null>;
  chain(issueKey: string): Promise<VerificationReceipt[]>;
}

export interface ReceiptPublisher {
  /** Posts the verdict as a Jira comment. Must be idempotent per receipt hash. */
  publish(report: VerificationReport, receipt: VerificationReceipt): Promise<void>;
}

export interface ActionRequest {
  issueKey: string;
  diff?: string;
  rollbackPlan?: string;
  checklist?: string;
  linkedIssues?: string;
  approvals?: string;
  /** Forge actions receive `context.accountId`; never read authorisation from inputs. */
  accountId: string;
}

export interface ActionResponse {
  ok: boolean;
  /** Human-readable, Rovo/MCP friendly message. */
  message: string;
  data?: unknown;
  /** Structured error code for programmatic MCP clients. */
  error?: string;
}

export type { AdfDocument, ChangeProposal, CompileResult, JiraIssue, SiteSnapshot };
