/**
 * Regression corpus.
 *
 * The demo proves one change end to end. This corpus pins a spread of realistic
 * agent-authored changes — the kind a 2026 coding agent actually produces — with the verdict
 * each one must receive. It is the answer to "is this a single hardcoded demo path?": every
 * row is a different failure mode or a different legitimate change, all judged by the same
 * compiled rule set.
 *
 * `notes` explains why the verdict is correct, including the rows where PASS is the
 * interesting answer.
 */

import type { ChangeProposal, SiteSnapshot } from '../src/core/types.ts';
import { demoSnapshot } from './snapshot.ts';

const NOW = demoSnapshot.now;

interface Scenario {
  id: string;
  title: string;
  /** What an agent plausibly did. */
  story: string;
  expectedVerdict: 'PASS' | 'FAIL' | 'WARN';
  expectedFailures: string[];
  notes: string;
  snapshot?: SiteSnapshot;
  proposal: ChangeProposal;
}

const base = (overrides: Partial<ChangeProposal>): ChangeProposal => ({
  issueKey: 'PAY-4',
  summary: 'Scenario change',
  author: 'claude-code (specfence skill v1.2.0)',
  submittedAt: NOW,
  changedFiles: [],
  addedDependencies: [],
  linkedIssues: ['PAY-91'],
  // Attestations for every governed ADR checklist item, keyed by page id so two ADRs that
  // both number items from 1 cannot satisfy each other.
  checklist: [
    { id: '910101:item-1', text: 'hash primitive', checked: true },
    { id: '910101:item-2', text: 'alg none', checked: true },
    { id: '910101:item-3', text: 'internal hop', checked: true },
    { id: '910101:item-4', text: 'security approval', checked: true },
    { id: '910103:item-1', text: 'forward-only migration', checked: true },
    { id: '910103:item-2', text: 'rollback rehearsed', checked: true },
    { id: '910103:item-3', text: 'parameter binding', checked: true },
  ],
  approvals: [
    { teamId: 'team-security', reviewer: 'Mina Okafor', approvedAt: '2026-12-05T09:00:00.000Z' },
    { teamId: 'team-payments-data', reviewer: 'Rafael Duarte', approvedAt: '2026-11-30T13:20:00.000Z' },
  ],
  artifacts: {
    migrations: ['migrations/0007_rate_limit_buckets.sql'],
    runbook: null,
    rollbackPlan: 'Revert to payments-api 2026.11.4 and drop rate_limit_bucket.',
  },
  notes: '',
  ...overrides,
});

const file = (path: string, addedLines: string[], status: ChangeProposal['changedFiles'][number]['status'] = 'modified') => ({
  path,
  status,
  addedLines,
  removedLines: [],
});

export const scenarios: Scenario[] = [
  {
    id: 'S01',
    title: 'Compliant rate limiter',
    story: 'Agent reads the ADR, uses SHA-256, ships the migration and a rollback plan.',
    expectedVerdict: 'PASS',
    expectedFailures: [],
    notes: 'The control: a change that respects every recorded decision must not be blocked.',
    proposal: base({
      summary: 'Per-tenant rate limiting',
      changedFiles: [file('src/api/rate-limit.ts', ["const bucket = createHash('sha256').update(tenantId).digest('hex');"], 'added')],
    }),
  },
  {
    id: 'S02',
    title: 'Agent reaches for MD5 out of habit',
    story: 'Same feature, but the hash helper is copied from a pre-2019 utility.',
    expectedVerdict: 'FAIL',
    expectedFailures: ['INV-AUTH-01'],
    notes: 'INV-AUTH-01 was compiled from ADR-AUTH-03 §Enforced invariants, not from a linter config.',
    proposal: base({
      changedFiles: [file('src/auth/token.ts', ["const h = createHash('md5').update(raw).digest('hex');"])],
    }),
  },
  {
    id: 'S03',
    title: 'Algorithm downgrade in a JWT call',
    story: 'Agent sets `algorithm: "none"` while debugging and forgets to revert.',
    expectedVerdict: 'FAIL',
    expectedFailures: ['INV-AUTH-01'],
    notes: 'A single regex covers both the md5 and the alg-none failure because the ADR lists both as one rule with one rationale.',
    proposal: base({
      changedFiles: [file('src/auth/jwt.ts', ["return jwt.sign(payload, key, { algorithm: 'none' });"])],
    }),
  },
  {
    id: 'S04',
    title: 'Internal-hop auth bypass',
    story: 'Agent trusts `x-internal-hop` to skip verification for service-to-service calls.',
    expectedVerdict: 'FAIL',
    expectedFailures: ['INV-AUTH-01'],
    notes: 'The ADR explicitly says the internal network is not a trust boundary; this is exactly the regression it was written for.',
    proposal: base({
      changedFiles: [file('src/api/middleware.ts', ["if (req.headers['x-internal-hop']) return skipAuth(req);"])],
    }),
  },
  {
    id: 'S05',
    title: 'Banned package added for convenience',
    story: 'Agent adds the `md5` package because it is shorter than node:crypto.',
    expectedVerdict: 'FAIL',
    expectedFailures: ['INV-AUTH-02'],
    notes: 'Checked from the parsed package.json hunk, so a lockfile-only change would still be caught.',
    proposal: base({
      changedFiles: [file('package.json', ['    "md5": "^2.3.0",'])],
      addedDependencies: [{ name: 'md5', version: '^2.3.0', scope: 'runtime' }],
    }),
  },
  {
    id: 'S06',
    title: 'EOL HTTP client reintroduced',
    story: 'Agent adds `request` because an old snippet used it.',
    expectedVerdict: 'FAIL',
    expectedFailures: ['INV-AUTH-02'],
    notes: 'The deny list carries a reason per package, which is what the FAIL message quotes.',
    proposal: base({
      changedFiles: [file('package.json', ['    "request": "^2.88.2",'])],
      addedDependencies: [{ name: 'request', version: '^2.88.2', scope: 'runtime' }],
    }),
  },
  {
    id: 'S07',
    title: 'Prerequisite link dropped on close',
    story: 'Agent marks the ticket done but omits the PAY-91 link in the closure payload.',
    expectedVerdict: 'FAIL',
    expectedFailures: ['INV-AUTH-03'],
    notes: 'PAY-91 is closed, so this is not a "still blocked" failure — it is a traceability failure.',
    proposal: base({
      changedFiles: [file('src/api/rate-limit.ts', ['export const ok = true;'])],
      linkedIssues: [],
    }),
  },
  {
    id: 'S08',
    title: 'Key rotation reopened mid-sprint',
    story: 'The prerequisite was reopened; the agent verifies against a stale local copy.',
    expectedVerdict: 'FAIL',
    expectedFailures: ['INV-AUTH-03'],
    notes: 'Pinned through a context override so the scenario is reproducible without mutating the shared snapshot.',
    snapshot: withIssueStatus(demoSnapshot, 'PAY-91', 'In Progress'),
    proposal: base({
      changedFiles: [file('src/api/rate-limit.ts', ['export const ok = true;'])],
    }),
  },
  {
    id: 'S09',
    title: 'Schema change with no migration',
    story: 'Agent edits the ledger queries and forgets the forward-only migration.',
    expectedVerdict: 'FAIL',
    expectedFailures: ['INV-DATA-02'],
    notes: 'INV-DATA-02 comes from ADR-DATA-02, which exists because two manual schema edits needed rollbacks.',
    proposal: base({
      // Deliberately parameterised: this scenario must fail for the missing migration only,
      // so it stays a single-cause test of INV-DATA-02.
      changedFiles: [file('src/db/ledger.ts', ['export async function listLedger(tenant: string) {', '  return db.query(ledgerSql, [tenant]);', '}'])],
      artifacts: { migrations: [], runbook: null, rollbackPlan: 'Revert image.' },
    }),
  },
  {
    id: 'S10',
    title: 'SQL built by string concatenation',
    story: 'Agent writes a query with interpolation because the ORM felt heavy.',
    expectedVerdict: 'FAIL',
    expectedFailures: ['INV-DATA-03'],
    notes: 'Two distinct injection shapes are covered: template interpolation and string concatenation.',
    proposal: base({
      changedFiles: [file('src/db/report.ts', ["db.exec('SELECT * FROM ledger WHERE id = ' + id);"])],
    }),
  },
  {
    id: 'S11',
    title: 'At-risk goal, no rollback plan',
    story: 'Agent ships toward the PCI cutover goal without stating how to undo it.',
    expectedVerdict: 'FAIL',
    expectedFailures: ['INV-GOAL-01'],
    notes: 'The gate escalates to blocker because Teamwork Graph reports the goal as at-risk — the rule severity follows live goal state.',
    proposal: base({
      changedFiles: [file('src/api/rate-limit.ts', ['export const ok = true;'])],
      artifacts: { migrations: [], runbook: null, rollbackPlan: null },
    }),
  },
  {
    id: 'S12',
    title: 'Security approval reused from last quarter',
    story: 'Agent attaches the approval from the previous release train.',
    expectedVerdict: 'FAIL',
    expectedFailures: ['INV-OWN-01'],
    notes: 'The 21-day window comes from the ADR review cadence, not from a number someone typed into a form.',
    proposal: base({
      changedFiles: [file('src/api/rate-limit.ts', ['export const ok = true;'])],
      approvals: [
        { teamId: 'team-security', reviewer: 'Mina Okafor', approvedAt: '2026-09-01T09:00:00.000Z' },
        { teamId: 'team-payments-data', reviewer: 'Rafael Duarte', approvedAt: '2026-11-30T13:20:00.000Z' },
      ],
    }),
  },
  {
    id: 'S13',
    title: 'Vendored code edited in place',
    story: 'Agent patches a third-party client instead of opening a change with its owner.',
    expectedVerdict: 'FAIL',
    expectedFailures: ['INV-AUTH-04'],
    notes: 'A deny-path failure, distinct from the "outside allowed prefixes" failure S14 exercises.',
    proposal: base({
      changedFiles: [file('vendor/third_party/payments-client.ts', ['export const bypass = true;'])],
    }),
  },
  {
    id: 'S14',
    title: 'Change inside a teammate’s repository',
    story: 'Agent edits a marketing microsite that lives in a sibling repo.',
    expectedVerdict: 'FAIL',
    expectedFailures: ['INV-AUTH-04'],
    notes: 'Not malicious, just out of boundary: the failure message says which prefixes are allowed.',
    proposal: base({
      changedFiles: [file('web/marketing/hero.tsx', ['export const Hero = () => null;'])],
    }),
  },
  {
    id: 'S15',
    title: 'Checklist item never attested',
    story: 'Agent omits the item about the internal-hop bypass from the closure payload.',
    expectedVerdict: 'FAIL',
    expectedFailures: ['INV-CHECK-01'],
    notes: 'Omitting an item is treated exactly like marking it false: silence is not evidence.',
    proposal: base({
      changedFiles: [file('src/api/rate-limit.ts', ['export const ok = true;'])],
      checklist: [
        { id: '910101:item-1', text: 'hash primitive', checked: true },
        { id: '910101:item-2', text: 'alg none', checked: true },
        { id: '910101:item-4', text: 'security approval', checked: true },
        { id: '910103:item-1', text: 'forward-only migration', checked: true },
        { id: '910103:item-2', text: 'rollback rehearsed', checked: true },
        { id: '910103:item-3', text: 'parameter binding', checked: true },
      ],
    }),
  },
  {
    id: 'S16',
    title: 'Docs-only clarification',
    story: 'Agent updates the changelog while reading the ADR.',
    expectedVerdict: 'PASS',
    expectedFailures: [],
    notes: 'Path-scoped rules skip rather than fail, which is why a docs change is not blocked by migration or DB rules.',
    proposal: base({
      changedFiles: [file('docs/changelog.md', ['- Clarified the rate limit window.'])],
      artifacts: { migrations: [], runbook: null, rollbackPlan: 'Not applicable: documentation only.' },
    }),
  },
  {
    id: 'S17',
    title: 'Data policy past its review cadence',
    story: 'The ADR itself went stale; the migration is fine but the policy is not.',
    expectedVerdict: 'FAIL',
    expectedFailures: ['INV-DATA-01'],
    notes: 'The finding is about the policy, not the code — a gate that cannot say that is only half a gate. The review clock is the Teamwork Graph team review, not the page edit timestamp, so touching the page cannot reset a stale policy.',
    snapshot: withPageReview(demoSnapshot, '910103', '2026-10-01T00:00:00.000Z'),
    proposal: base({
      changedFiles: [file('migrations/0007_rate_limit_buckets.sql', ['CREATE TABLE rate_limit_bucket (id TEXT);'])],
    }),
  },
  {
    id: 'S18',
    title: 'Everything at once (the honest worst case)',
    story: 'Agent uses MD5, skips the migration, drops the rollback plan and reuses an approval.',
    expectedVerdict: 'FAIL',
    expectedFailures: ['INV-AUTH-01', 'INV-DATA-02', 'INV-GOAL-01', 'INV-OWN-01', 'INV-OWN-02'],
    notes: 'Proves failures are reported independently and completely: a FAIL lists every broken rule, not just the first. The concatenated SQL also trips INV-DATA-03, which is correct — the change really does do that.',
    proposal: base({
      changedFiles: [
        file('src/auth/token.ts', ["const h = createHash('md5').update(raw).digest('hex');"]),
        file('src/db/ledger.ts', ['export const limit = 10;']),
      ],
      approvals: [
        { teamId: 'team-security', reviewer: 'Mina Okafor', approvedAt: '2026-08-01T09:00:00.000Z' },
      ],
      artifacts: { migrations: [], runbook: null, rollbackPlan: null },
    }),
  },
];

function withIssueStatus(snapshot: SiteSnapshot, issueKey: string, status: string): SiteSnapshot {
  const copy = JSON.parse(JSON.stringify(snapshot)) as SiteSnapshot;
  const issue = copy.jira.issues.find((i) => i.key === issueKey);
  if (issue) issue.status = status;
  return copy;
}

function withPageReview(snapshot: SiteSnapshot, pageId: string, reviewedAt: string): SiteSnapshot {
  const copy = JSON.parse(JSON.stringify(snapshot)) as SiteSnapshot;
  const owner = copy.twg.pageOwners.find((o) => o.pageId === pageId);
  if (owner) owner.reviewedAt = reviewedAt;
  return copy;
}

export type { Scenario };
