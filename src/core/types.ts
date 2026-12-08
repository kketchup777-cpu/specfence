/**
 * SpecFence domain model.
 *
 * Everything in `src/core` is pure: no Forge imports, no network, no clock reads.
 * Any timestamp that matters is passed in explicitly so every verdict is reproducible
 * byte-for-byte from the same inputs.
 */

export type Severity = 'blocker' | 'major' | 'minor';

export type InvariantKind =
  | 'forbidden-pattern'
  | 'forbidden-dependency'
  | 'required-link'
  | 'doc-freshness'
  | 'goal-alignment'
  | 'checklist-coverage'
  | 'required-artifact'
  | 'ownership-approval'
  | 'scope-boundary';

export const INVARIANT_KINDS: readonly InvariantKind[] = [
  'forbidden-pattern',
  'forbidden-dependency',
  'required-link',
  'doc-freshness',
  'goal-alignment',
  'checklist-coverage',
  'required-artifact',
  'ownership-approval',
  'scope-boundary',
];

export interface PatternExample {
  /** Must be a literal string that the paired regex matches. Verified by the compiler. */
  pattern: string;
  sample: string;
}

export interface ForbiddenPatternSpec {
  paths: string[];
  patterns: string[];
  /** Sabotage corpus: realistic snippets that trip each pattern. */
  examples: PatternExample[];
}

export interface ForbiddenDependencySpec {
  deny: { name: string; reason: string }[];
  /** When false (default) dev/test-only additions are ignored. */
  includeDevScope: boolean;
}

export interface RequiredLinkSpec {
  issueKey: string;
  /** Statuses the linked issue must be in, when provided. */
  requireStatus?: string[];
}

export interface DocFreshnessSpec {
  pageId: string;
  maxAgeDays: number;
  /** Only enforced when the change touches one of these paths. Empty = always. */
  whenPathsTouch: string[];
  /** Use the newest of page update time and team review time recorded in Teamwork Graph. */
  useTeamReview: boolean;
}

export interface GoalAlignmentSpec {
  goalId: string;
  allowedGoalStatuses: string[];
  /** An at-risk goal demands an explicit rollback plan for the touched paths. */
  requireRollbackWhenAtRisk: boolean;
  whenPathsTouch: string[];
}

export interface ChecklistCoverageSpec {
  pageId: string;
  requireAll: boolean;
}

export type ArtifactName = 'migration' | 'rollback-plan' | 'runbook';

export interface RequiredArtifactSpec {
  artifact: ArtifactName;
  whenPathsTouch: string[];
}

export interface OwnershipApprovalSpec {
  teamId: string;
  maxAgeDays: number;
  whenPathsTouch: string[];
}

export interface ScopeBoundarySpec {
  allowedPrefixes: string[];
  /** Root-level files a change may touch without a prefix match (`package.json`). */
  allowedFiles: string[];
  denyPaths: string[];
}

export type InvariantSpec =
  | ForbiddenPatternSpec
  | ForbiddenDependencySpec
  | RequiredLinkSpec
  | DocFreshnessSpec
  | GoalAlignmentSpec
  | ChecklistCoverageSpec
  | RequiredArtifactSpec
  | OwnershipApprovalSpec
  | ScopeBoundarySpec;

export type InvariantOrigin =
  | 'adr-block'
  | 'derived-checklist'
  | 'derived-goal'
  | 'derived-link';

export interface Citation {
  type: 'confluence-page' | 'jira-issue' | 'twg-goal' | 'twg-team' | 'policy';
  id: string;
  title: string;
  detail?: string;
}

export interface Invariant {
  /** Stable, human-quotable id such as INV-AUTH-01. */
  id: string;
  kind: InvariantKind;
  title: string;
  severity: Severity;
  rationale: string;
  origin: InvariantOrigin;
  source: Citation;
  spec: InvariantSpec;
  status: 'active' | 'superseded';
  supersededBy?: string;
  /** sha256 of the canonical invariant body (excluding this field). */
  hash: string;
}

export interface Diagnostic {
  level: 'error' | 'warning';
  code: string;
  message: string;
  where: string;
}

export interface CompiledPage {
  pageId: string;
  title: string;
  version: number;
  spaceKey: string;
  lastUpdatedAt: string;
  /** Newest of page update and Teamwork Graph team review. */
  effectiveReviewAt: string;
  ownerTeamId?: string;
  reviewIntervalDays?: number;
  adrTopic?: string;
  adrNumber?: number;
  invariants: string[];
  checklistItemIds: string[];
}

export interface CompileResult {
  ok: boolean;
  issueKey: string;
  compiledAt: string;
  invariants: Invariant[];
  all: Invariant[];
  pages: CompiledPage[];
  checklist: { pageId: string; pageTitle: string; items: ChecklistItem[] }[];
  diagnostics: Diagnostic[];
  fingerprint: string;
}

/* ------------------------------------------------------------------ */
/* Change proposal (what an agent or a human submits for verification)   */
/* ------------------------------------------------------------------ */

export interface ChangedFile {
  path: string;
  status: 'added' | 'modified' | 'deleted' | 'renamed';
  addedLines: string[];
  removedLines: string[];
}

export interface DependencyChange {
  name: string;
  version: string;
  scope: 'runtime' | 'dev';
}

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface Approval {
  teamId: string;
  reviewer: string;
  approvedAt: string;
}

export interface Artifacts {
  migrations: string[];
  runbook: string | null;
  rollbackPlan: string | null;
}

export interface ChangeProposal {
  issueKey: string;
  summary: string;
  author: string;
  submittedAt: string;
  changedFiles: ChangedFile[];
  addedDependencies: DependencyChange[];
  linkedIssues: string[];
  checklist: ChecklistItem[];
  approvals: Approval[];
  artifacts: Artifacts;
  notes: string;
}

/* ------------------------------------------------------------------ */
/* Verification                                                       */
/* ------------------------------------------------------------------ */

export type CheckVerdict = 'pass' | 'fail' | 'warn' | 'skipped';
export type OverallVerdict = 'PASS' | 'FAIL' | 'WARN';

export interface CheckResult {
  invariantId: string;
  kind: InvariantKind;
  title: string;
  severity: Severity;
  verdict: CheckVerdict;
  reason: string;
  evidence: string[];
  citation: Citation;
}

export interface VerificationCounts {
  active: number;
  passed: number;
  failed: number;
  warned: number;
  skipped: number;
  blockersFailed: number;
}

export interface VerificationReport {
  issueKey: string;
  verdict: OverallVerdict;
  counts: VerificationCounts;
  checks: CheckResult[];
  invariantSetHash: string;
  contextFingerprint: string;
  proposalFingerprint: string;
  evaluatedAt: string;
  warnings: string[];
}

/* ------------------------------------------------------------------ */
/* Sabotage self-test                                                 */
/* ------------------------------------------------------------------ */

export interface ContextOverrides {
  pageReview?: { pageId: string; reviewedAt: string }[];
  issueStatus?: { issueKey: string; status: string }[];
  goalStatus?: { goalId: string; status: string }[];
}

export type SabotageKind = 'violation' | 'control' | 'superseded-trap';

export interface SabotageCase {
  id: string;
  kind: SabotageKind;
  targetInvariantId: string;
  description: string;
  expectedVerdict: OverallVerdict;
  proposal: ChangeProposal;
  contextOverrides: ContextOverrides;
}

export interface SabotageCaseResult {
  id: string;
  kind: SabotageKind;
  targetInvariantId: string;
  description: string;
  expectedVerdict: OverallVerdict;
  actualVerdict: OverallVerdict;
  detected: boolean;
  citedInvariantIds: string[];
  ok: boolean;
  reason: string;
}

export interface SabotageReport {
  issueKey: string;
  invariantSetHash: string;
  baselineVerdict: OverallVerdict;
  cases: SabotageCaseResult[];
  violations: number;
  violationsDetected: number;
  controls: number;
  controlsClean: number;
  falsePasses: string[];
  falseAlarms: string[];
  detectionRate: number;
  /** Fraction of active invariants exercised by at least one violation case. */
  coverage: number;
  /** Active invariants with no sabotage corpus; these are asserted, not proven. */
  uncoveredRuleIds: string[];
  passed: boolean;
  evaluatedAt: string;
}

/* ------------------------------------------------------------------ */
/* Receipts                                                           */
/* ------------------------------------------------------------------ */

export interface ReceiptCheck {
  invariantId: string;
  verdict: CheckVerdict;
  severity: Severity;
}

export interface ReceiptBody {
  schemaVersion: 1;
  receiptId: string;
  /**
   * Digest of the verdict itself, independent of receipt id and chain position. Two
   * submissions that produce the same verdict share a contentKey, which is how the service
   * avoids growing the chain on a re-submission.
   */
  contentKey: string;
  issueKey: string;
  verdict: OverallVerdict;
  invariantSetHash: string;
  proposalFingerprint: string;
  evaluatedAt: string;
  checks: ReceiptCheck[];
  previousHash: string | null;
}

export interface VerificationReceipt extends ReceiptBody {
  hash: string;
}

/* ------------------------------------------------------------------ */
/* Site snapshot (Confluence ADF + Jira + Teamwork Graph projections)  */
/* ------------------------------------------------------------------ */

export interface AdfNode {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type: string }[];
  content?: AdfNode[];
}

export interface AdfDocument {
  type: 'doc';
  version: 1;
  content: AdfNode[];
}

export interface ConfluencePage {
  id: string;
  title: string;
  version: number;
  spaceKey: string;
  lastUpdatedAt: string;
  labels: string[];
  body: AdfDocument;
}

export interface JiraIssue {
  key: string;
  summary: string;
  issueType: string;
  status: string;
  /**
   * Jira's `statusCategory.key`: `new`, `indeterminate` or `done`.
   *
   * Status *names* are localised and editable ("Klar", "Shipped", "Fertig"), so a rule that
   * matches names only works on one board's vocabulary. The category is the portable fact, and
   * it is what `required-link` checks alongside the declared names.
   */
  statusCategory?: string | null;
  projectKey: string;
  adrPageIds: string[];
  links: { type: string; key: string }[];
  labels: string[];
}

export interface TwgGoal {
  id: string;
  name: string;
  ownerTeamId: string;
  status: string;
  targetDate: string;
}

export interface TeamworkGraph {
  goals: TwgGoal[];
  issueGoals: { issueKey: string; goalId: string; role: string }[];
  linkedPullRequests: { issueKey: string; repo: string; prId: string; state: string }[];
  linkedDeployments: { issueKey: string; environment: string; deployedAt: string }[];
  pageLinks: { pageId: string; linkedPageIds: string[] }[];
  teams: { id: string; name: string; spaceKeys: string[] }[];
  pageOwners: { pageId: string; teamId: string; reviewedAt: string; reviewer: string }[];
}

export interface SiteSnapshot {
  site: { cloudId: string; key: string; name: string };
  now: string;
  confluence: { spaceKey: string; pages: ConfluencePage[] };
  jira: { issues: JiraIssue[] };
  twg: TeamworkGraph;
  /**
   * Facts the gateway learned while loading that the compiler must surface as diagnostics.
   * A Teamwork Graph call that failed for lack of scope must not look like "this issue has no
   * goals": the difference decides whether a PASS means anything.
   */
  loadNotes?: LoadNote[];
}

export interface LoadNote {
  code: 'TWG_UNAVAILABLE' | 'TWG_EMPTY' | 'PAGE_UNREADABLE' | 'REMOTE_LINKS_UNAVAILABLE';
  message: string;
  where: string;
}

/* ------------------------------------------------------------------ */
/* Manifest lint                                                      */
/* ------------------------------------------------------------------ */

export interface LintFinding {
  level: 'error' | 'warning';
  rule: string;
  message: string;
  where: string;
}

export interface ManifestLintReport {
  ok: boolean;
  findings: LintFinding[];
  summary: {
    modules: string[];
    actions: string[];
    mcpTools: string[];
    skillTools: string[];
    scopes: string[];
    runsOnAtlassian: boolean;
  };
}
