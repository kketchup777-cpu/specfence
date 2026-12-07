/**
 * Demo site fixture: "Vaultline Payments".
 *
 * Everything here is synthetic but shaped like real material: an ADR that has been
 * superseded, a crypto policy with machine-readable rules, a migration policy with a
 * review cadence, a Jira story blocked by a prerequisite ticket, and Teamwork Graph
 * goals/teams/owners. `now` is frozen so every verdict and hash is reproducible.
 *
 * Reading order matches the product story:
 *   PAY-4  ->  ADR-AUTH-03 (crypto policy)  +  ADR-DATA-02 (migrations)
 *          ->  Goal "Zero-Downtime PCI Cutover" (at-risk)  ->  teams + page owners
 */

import { doc, heading, paragraph, table, taskList, bulletList, panel, invariantCode, codeBlock, text } from './adf.ts';
import type {
  ChangeProposal,
  ConfluencePage,
  JiraIssue,
  SiteSnapshot,
  TwgGoal,
  TeamworkGraph,
} from '../src/core/types.ts';

export const NOW = '2026-12-08T14:00:00.000Z';

const PAGE_AUTH = '910101';
const PAGE_AUTH_OLD = '910102';
const PAGE_DATA = '910103';

/* ------------------------------------------------------------------ */
/* Confluence                                                        */
/* ------------------------------------------------------------------ */

const authPage: ConfluencePage = {
  id: PAGE_AUTH,
  title: 'ADR-AUTH-03: Authentication & Crypto Policy v3',
  version: 7,
  spaceKey: 'PAY',
  lastUpdatedAt: '2026-12-04T09:12:00.000Z',
  labels: ['adr', 'adr-auth', 'security'],
  body: doc(
    panel(
      'warning',
      paragraph(
        text('Status: '),
        text('Accepted', true),
        text(' · Supersedes ADR-AUTH-02. Owners must review every 21 days.'),
      ),
    ),
    table(
      ['Field', 'Value'],
      [
        ['ADR ID', 'ADR-AUTH-03'],
        ['Owner', '@Security Reviewers'],
        ['Review interval', 'Every 21 days'],
        ['Status', 'Accepted'],
      ],
    ),
    heading(2, 'Decision'),
    paragraph(
      'Every token that reaches a payment intent is signed with an asymmetric key held in KMS. ',
      'Hashes are restricted to SHA-256 and better. Authentication may never be bypassed for ',
      'internal traffic, because the internal network is not a trust boundary.',
    ),
    heading(2, 'Enforced invariants'),
    paragraph(
      'The blocks below are compiled by SpecFence. Editing them changes what the gate enforces, ',
      'so treat them as code: they are validated, hashed and cited by id in every verdict.',
    ),
    invariantCode({
      id: 'INV-AUTH-01',
      kind: 'forbidden-pattern',
      title: 'Weak hash or unverified token handling',
      severity: 'blocker',
      rationale:
        'MD5 is collision-broken and `alg: none` disables signature verification entirely. Both have appeared in past payment incidents.',
      spec: {
        paths: ['src/auth/**', 'src/api/**'],
        patterns: [
          'createHash\\(\\s*[\'"]md5[\'"]\\s*\\)',
          'alg(?:orithm)?\\s*:\\s*[\'"]none[\'"]',
          'skipAuth\\s*\\(',
        ],
        examples: [
          {
            pattern: 'createHash\\(\\s*[\'"]md5[\'"]\\s*\\)',
            sample: "const digest = createHash('md5').update(rawToken).digest('hex');",
          },
          {
            pattern: 'alg(?:orithm)?\\s*:\\s*[\'"]none[\'"]',
            sample: "return jwt.sign(payload, key, { algorithm: 'none' });",
          },
          {
            pattern: 'skipAuth\\s*\\(',
            sample: "if (req.headers['x-internal-hop']) return skipAuth(req);",
          },
        ],
      },
    }),
    invariantCode({
      id: 'INV-AUTH-02',
      kind: 'forbidden-dependency',
      title: 'Denied crypto and HTTP dependencies',
      severity: 'blocker',
      rationale:
        'The `md5` package implements only the broken algorithm, and `request` is end-of-life with known unfixed advisories.',
      spec: {
        deny: [
          { name: 'md5', reason: 'only implements the collision-broken MD5 algorithm' },
          { name: 'request', reason: 'end-of-life since 2020 with unfixed advisories' },
        ],
        includeDevScope: false,
      },
    }),
    invariantCode({
      id: 'INV-AUTH-03',
      kind: 'required-link',
      title: 'PCI key rotation must ship first',
      severity: 'blocker',
      rationale:
        'PAY-91 rotates the KMS signing keys. Shipping token changes before the rotation lands would sign new tokens with retired keys.',
      spec: { issueKey: 'PAY-91', requireStatus: ['Done', 'Closed'] },
    }),
    invariantCode({
      id: 'INV-AUTH-04',
      kind: 'scope-boundary',
      title: 'Payment changes stay inside the service',
      severity: 'major',
      rationale:
        'Vendored code and production infrastructure are owned outside this repository and must be changed through their own review process.',
      spec: {
        allowedPrefixes: ['src/**', 'migrations/**', 'docs/**', 'tests/**'],
        allowedFiles: ['package.json', 'package-lock.json', 'README.md'],
        denyPaths: ['vendor/**', 'infra/prod/**', '.github/workflows/**'],
      },
    }),
    heading(2, 'Review checklist'),
    taskList([
      { text: 'Confirm no new hash primitive weaker than SHA-256 is introduced.', done: true },
      { text: 'Confirm token verification still rejects `alg: none`.', done: true },
      { text: 'Confirm the internal-hop bypass path is still closed.', done: true },
      { text: 'Confirm a Security Reviewer has approved the change.', done: true },
    ]),
    heading(2, 'Supersedes'),
    paragraph('ADR-AUTH-02 (Session Token Format).'),
  ),
};

const oldAuthPage: ConfluencePage = {
  id: PAGE_AUTH_OLD,
  title: 'ADR-AUTH-02: Session Token Format (superseded)',
  version: 12,
  spaceKey: 'PAY',
  lastUpdatedAt: '2026-06-02T11:00:00.000Z',
  labels: ['adr', 'adr-auth', 'superseded'],
  body: doc(
    panel('error', paragraph(text('Status: Superseded by ADR-AUTH-03.', true))),
    table(
      ['Field', 'Value'],
      [
        ['ADR ID', 'ADR-AUTH-02'],
        ['Owner', '@Security Reviewers'],
        ['Review interval', 'Every 21 days'],
        ['Status', 'Superseded'],
      ],
    ),
    heading(2, 'Decision (historical)'),
    paragraph(
      'Session tokens carried a decodable payload so the web tier could read the tenant id ',
      'without a network hop. This was retired because it encouraged trusting unverified claims.',
    ),
    heading(2, 'Enforced invariants'),
    invariantCode({
      id: 'INV-AUTH-09',
      kind: 'forbidden-pattern',
      title: 'Never read tenant id from a decoded token',
      severity: 'blocker',
      rationale: 'Retired: token payloads are no longer decodable by design as of v3.',
      spec: {
        paths: ['src/auth/**'],
        patterns: ['tenantIdFromToken\\('],
        examples: [
          {
            pattern: 'tenantIdFromToken\\(',
            sample: 'const tenant = tenantIdFromToken(payload);',
          },
        ],
      },
    }),
    heading(2, 'Superseded by'),
    paragraph('ADR-AUTH-03'),
  ),
};

const dataPage: ConfluencePage = {
  id: PAGE_DATA,
  title: 'ADR-DATA-02: Ledger Schema Migrations',
  version: 4,
  spaceKey: 'PAY',
  lastUpdatedAt: '2026-11-29T16:40:00.000Z',
  labels: ['adr', 'adr-data', 'database'],
  body: doc(
    table(
      ['Field', 'Value'],
      [
        ['ADR ID', 'ADR-DATA-02'],
        ['Owner', '@Payments Data'],
        ['Review interval', 'Every 30 days'],
        ['Status', 'Accepted'],
      ],
    ),
    heading(2, 'Decision'),
    paragraph(
      'Ledger changes ship as forward-only SQL migrations with a matching rollback plan. ',
      'Queries are parameterised; string interpolation into SQL is never reviewed as an exception.',
    ),
    heading(2, 'Rules'),
    bulletList([
      'Every migration is reversible in a single step.',
      'A migration is reviewed against this ADR if the ADR is less than 30 days old.',
    ]),
    heading(2, 'Enforced invariants'),
    invariantCode({
      id: 'INV-DATA-01',
      kind: 'doc-freshness',
      title: 'Migrations must follow a currently reviewed data policy',
      severity: 'major',
      rationale:
        'Schema changes review against this ADR. If it has not been re-reviewed within its 30-day cadence, the policy itself is stale and the change must wait.',
      spec: {
        pageId: PAGE_DATA,
        maxAgeDays: 30,
        whenPathsTouch: ['src/db/**', 'migrations/**'],
        useTeamReview: true,
      },
    }),
    invariantCode({
      id: 'INV-DATA-02',
      kind: 'required-artifact',
      title: 'Every schema change ships a migration',
      severity: 'blocker',
      rationale:
        'Manual schema edits have caused two rollbacks. A change touching the ledger must declare its migration file in the proposal.',
      spec: { artifact: 'migration', whenPathsTouch: ['migrations/**', 'src/db/**'] },
    }),
    invariantCode({
      id: 'INV-DATA-03',
      kind: 'forbidden-pattern',
      title: 'No SQL string interpolation',
      severity: 'major',
      rationale:
        'Interpolated SQL bypasses parameter binding and has been the source of every injection review finding in this service.',
      spec: {
        paths: ['src/db/**', 'migrations/**'],
        patterns: [
          'query\\(\\s*`[^`]*\\$\\{',
          'exec\\(\\s*[\'"][^\'"]*[\'"]\\s*\\+',
        ],
        examples: [
          {
            pattern: 'query\\(\\s*`[^`]*\\$\\{',
            sample: 'const rows = await db.query(`SELECT * FROM ledger WHERE id = ${id}`);',
          },
          {
            pattern: 'exec\\(\\s*[\'"][^\'"]*[\'"]\\s*\\+',
            sample: "db.exec('SELECT * FROM ledger WHERE id = ' + id);",
          },
        ],
      },
    }),
    heading(2, 'Review checklist'),
    taskList([
      { text: 'Migration is forward-only and reversible in one step.', done: true },
      { text: 'Rollback SQL has been run on a staging copy.', done: true },
      { text: 'Query path uses parameter binding only.', done: true },
    ]),
  ),
};

/* ------------------------------------------------------------------ */
/* Jira                                                              */
/* ------------------------------------------------------------------ */

const issues: JiraIssue[] = [
  {
    key: 'PAY-4',
    summary: 'Add per-tenant rate limiting to payment intents',
    issueType: 'Story',
    status: 'In Progress',
    projectKey: 'PAY',
    adrPageIds: [PAGE_AUTH, PAGE_DATA, PAGE_AUTH_OLD],
    links: [{ type: 'blocks', key: 'PAY-91' }],
    labels: ['adr-auth', 'adr-data', 'payments'],
  },
  {
    key: 'PAY-91',
    summary: 'Rotate PCI signing keys in KMS to 2027 ring',
    issueType: 'Task',
    status: 'Done',
    projectKey: 'PAY',
    adrPageIds: [],
    links: [],
    labels: ['security'],
  },
  {
    key: 'PAY-92',
    summary: 'Backfill ledger tenant column for existing rows',
    issueType: 'Task',
    status: 'In Progress',
    projectKey: 'PAY',
    adrPageIds: [PAGE_DATA],
    links: [],
    labels: ['adr-data'],
  },
];

/* ------------------------------------------------------------------ */
/* Teamwork Graph                                                    */
/* ------------------------------------------------------------------ */

const goals: TwgGoal[] = [
  {
    id: 'goal-77',
    name: 'Zero-Downtime PCI Cutover',
    ownerTeamId: 'team-payments-core',
    status: 'at-risk',
    targetDate: '2027-01-15',
  },
  {
    id: 'goal-78',
    name: 'Ledger Cost Reduction',
    ownerTeamId: 'team-payments-data',
    status: 'on-track',
    targetDate: '2027-03-01',
  },
];

const twg: TeamworkGraph = {
  goals,
  issueGoals: [
    { issueKey: 'PAY-4', goalId: 'goal-77', role: 'contributes' },
    { issueKey: 'PAY-4', goalId: 'goal-78', role: 'informs' },
    { issueKey: 'PAY-92', goalId: 'goal-78', role: 'contributes' },
  ],
  linkedPullRequests: [
    { issueKey: 'PAY-4', repo: 'vaultline/payments-api', prId: '812', state: 'open' },
  ],
  linkedDeployments: [
    { issueKey: 'PAY-91', environment: 'staging', deployedAt: '2026-11-30T08:00:00.000Z' },
  ],
  pageLinks: [{ pageId: PAGE_AUTH, linkedPageIds: [PAGE_DATA, PAGE_AUTH_OLD] }],
  teams: [
    { id: 'team-payments-core', name: 'Payments Core', spaceKeys: ['PAY'] },
    { id: 'team-payments-data', name: 'Payments Data', spaceKeys: ['PAY'] },
    { id: 'team-security', name: 'Security Reviewers', spaceKeys: ['PAY'] },
  ],
  pageOwners: [
    {
      pageId: PAGE_AUTH,
      teamId: 'team-security',
      reviewedAt: '2026-12-02T10:30:00.000Z',
      reviewer: 'Mina Okafor',
    },
    {
      pageId: PAGE_DATA,
      teamId: 'team-payments-data',
      reviewedAt: '2026-11-28T15:05:00.000Z',
      reviewer: 'Rafael Duarte',
    },
  ],
};

/* ------------------------------------------------------------------ */
/* The snapshot                                                      */
/* ------------------------------------------------------------------ */

export const demoSnapshot: SiteSnapshot = {
  site: { cloudId: 'demo-vaultline', key: 'vaultline', name: 'Vaultline Payments' },
  now: NOW,
  confluence: { spaceKey: 'PAY', pages: [authPage, dataPage, oldAuthPage] },
  jira: { issues },
  twg,
};

/* ------------------------------------------------------------------ */
/* The "good" change an agent would submit                            */
/* ------------------------------------------------------------------ */

const diff = `diff --git a/src/api/rate-limit.ts b/src/api/rate-limit.ts
new file mode 100644
index 0000000..3f9c1ab
--- /dev/null
+++ b/src/api/rate-limit.ts
@@ -0,0 +1,24 @@
+import { createHash } from 'node:crypto';
+import { TenantLimiter } from '../auth/tenant-limiter.ts';
+
+export interface LimitDecision {
+  allowed: boolean;
+  remaining: number;
+}
+
+export async function checkIntentLimit(tenantId: string): Promise<LimitDecision> {
+  const limiter = new TenantLimiter(tenantId);
+  const bucket = createHash('sha256').update(tenantId).digest('hex');
+  const state = await limiter.consume(bucket);
+  return { allowed: state.remaining >= 0, remaining: state.remaining };
+}
diff --git a/migrations/0007_rate_limit_buckets.sql b/migrations/0007_rate_limit_buckets.sql
new file mode 100644
--- /dev/null
+++ b/migrations/0007_rate_limit_buckets.sql
@@ -0,0 +1,8 @@
+CREATE TABLE rate_limit_bucket (
+  tenant_hash TEXT PRIMARY KEY,
+  remaining INTEGER NOT NULL,
+  window_started_at TIMESTAMPTZ NOT NULL
+);
+CREATE INDEX rate_limit_bucket_window_idx
+  ON rate_limit_bucket (window_started_at);
`;

export const baselineProposal: ChangeProposal = {
  issueKey: 'PAY-4',
  summary: 'Per-tenant rate limiting for payment intents',
  author: 'claude-code (specfence skill v1.2.0)',
  submittedAt: NOW,
  changedFiles: [
    {
      path: 'src/api/rate-limit.ts',
      status: 'added',
      removedLines: [],
      addedLines: [
        "import { createHash } from 'node:crypto';",
        "import { TenantLimiter } from '../auth/tenant-limiter.ts';",
        '',
        'export interface LimitDecision {',
        '  allowed: boolean;',
        '  remaining: number;',
        '}',
        '',
        'export async function checkIntentLimit(tenantId: string): Promise<LimitDecision> {',
        '  const limiter = new TenantLimiter(tenantId);',
        "  const bucket = createHash('sha256').update(tenantId).digest('hex');",
        '  const state = await limiter.consume(bucket);',
        '  return { allowed: state.remaining >= 0, remaining: state.remaining };',
        '}',
      ],
    },
    {
      path: 'migrations/0007_rate_limit_buckets.sql',
      status: 'added',
      removedLines: [],
      addedLines: [
        'CREATE TABLE rate_limit_bucket (',
        '  tenant_hash TEXT PRIMARY KEY,',
        '  remaining INTEGER NOT NULL,',
        '  window_started_at TIMESTAMPTZ NOT NULL',
        ');',
        'CREATE INDEX rate_limit_bucket_window_idx',
        '  ON rate_limit_bucket (window_started_at);',
      ],
    },
  ],
  addedDependencies: [],
  linkedIssues: ['PAY-91'],
  checklist: [
    { id: '910101:item-1', text: 'Confirm no new hash primitive weaker than SHA-256 is introduced.', checked: true },
    { id: '910101:item-2', text: 'Confirm token verification still rejects `alg: none`.', checked: true },
    { id: '910101:item-3', text: 'Confirm the internal-hop bypass path is still closed.', checked: true },
    { id: '910101:item-4', text: 'Confirm a Security Reviewer has approved the change.', checked: true },
    { id: '910103:item-1', text: 'Migration is forward-only and reversible in one step.', checked: true },
    { id: '910103:item-2', text: 'Rollback SQL has been run on a staging copy.', checked: true },
    { id: '910103:item-3', text: 'Query path uses parameter binding only.', checked: true },
  ],
  approvals: [
    { teamId: 'team-security', reviewer: 'Mina Okafor', approvedAt: '2026-12-05T09:00:00.000Z' },
    { teamId: 'team-payments-data', reviewer: 'Rafael Duarte', approvedAt: '2026-11-30T13:20:00.000Z' },
  ],
  artifacts: {
    migrations: ['migrations/0007_rate_limit_buckets.sql'],
    runbook: null,
    rollbackPlan:
      'Revert: drop rate_limit_bucket, redeploy payments-api image 2026.11.4, then replay the limiter warmup job.',
  },
  notes: 'Companion to PAY-91 key rotation.',
};

export const baselineDiff = diff;

/**
 * The realistic bad submission: what an AI coding agent actually produces when it has read
 * the ticket but not the ADR. Three independent failures, each caught by a different rule
 * kind, which is why it is a better first impression than the clean diff:
 *   - swaps SHA-256 for MD5 (forbidden-pattern),
 *   - drops the rollback plan for an at-risk goal (goal-alignment),
 *   - reuses a Security Reviewers approval from three weeks ago (ownership-approval).
 */
export const badDiff = diff
  .replace(
    "  const bucket = createHash('sha256').update(tenantId).digest('hex');",
    "  const bucket = createHash('md5').update(tenantId).digest('hex');",
  )
  .replace(
    ' +  return { allowed: state.remaining >= 0, remaining: state.remaining };',
    ' +  return { allowed: state.remaining >= 0, remaining: state.remaining };',
  );

export const badProposal: ChangeProposal = {
  ...baselineProposal,
  summary: 'Per-tenant rate limiting for payment intents (agent draft)',
  author: 'claude-code (specfence skill v1.2.0)',
  changedFiles: [
    {
      ...baselineProposal.changedFiles[0],
      addedLines: baselineProposal.changedFiles[0].addedLines.map((line) =>
        line.includes("createHash('sha256')")
          ? "  const bucket = createHash('md5').update(tenantId).digest('hex');"
          : line,
      ),
    },
    baselineProposal.changedFiles[1],
  ],
  approvals: [
    {
      teamId: 'team-security',
      reviewer: 'Mina Okafor',
      approvedAt: '2026-11-14T09:00:00.000Z',
    },
    { teamId: 'team-payments-data', reviewer: 'Rafael Duarte', approvedAt: '2026-11-30T13:20:00.000Z' },
  ],
  artifacts: {
    migrations: ['migrations/0007_rate_limit_buckets.sql'],
    runbook: null,
    rollbackPlan: null,
  },
  notes: 'Agent draft: marked the ticket done from the ticket text alone.',
};

export { PAGE_AUTH, PAGE_AUTH_OLD, PAGE_DATA };
