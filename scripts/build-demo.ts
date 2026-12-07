/**
 * Builds the offline demo workspace used by `scripts/serve-demo.ts`.
 *
 * The demo server answers `invoke('getPanel' | 'verifyDiff' | 'runDrill' | …)` from a fixture
 * session built here — the *same* `compileContext` / `verifyChange` / `runSabotage` /
 * `SpecFenceService` calls the resolver makes. That is what keeps the offline demo honest: it
 * cannot show behaviour the deployed app does not have, because it is the same code.
 *
 * Output: `demo/workspace.json`.
 */

import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compileContext } from '../src/core/compiler';
import { runSabotage } from '../src/core/sabotage';
import { verifyChange } from '../src/core/verifier';
import { parseUnifiedDiff } from '../src/core/diff';
import { badDiff, badProposal, baselineDiff, baselineProposal, demoSnapshot } from '../fixtures/snapshot';
import { buildSeedPlan } from '../src/forge/seed';
import { lintManifest } from '../src/lint/manifest';
import { SpecFenceService } from '../src/forge/service';
import { FixtureGateway } from '../src/forge/fixture-gateway';
import { MemoryStore } from '../src/forge/receipt-store';
import { panelFor } from '../src/forge/panel';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, '..');
const outDir = join(repoRoot, 'demo');

const issueKey = baselineProposal.issueKey;
const now = demoSnapshot.now;

/**
 * Two submissions, in the order a demo would produce them: the agent's draft (fails on three
 * different rule kinds), then the compliant fix (passes). The panel opens on the newest, so the
 * server seeds the compliant fix last only when `?submission=clean` is requested; by default the
 * draft is the newest so a reviewer sees the gate doing its job.
 */
function proposalFor(diff: string, source: typeof badProposal) {
  return parseUnifiedDiff(diff, {
    issueKey,
    submittedAt: now,
    author: source.author,
    checklist: source.checklist,
    approvals: source.approvals,
    linkedIssues: source.linkedIssues,
    artifacts: { rollbackPlan: source.artifacts.rollbackPlan },
  });
}

const compiled = compileContext(demoSnapshot, issueKey);
const draft = proposalFor(badDiff, badProposal);
const clean = proposalFor(baselineDiff, baselineProposal);

const draftReport = verifyChange(compiled, draft, demoSnapshot, { now });
const cleanReport = verifyChange(compiled, clean, demoSnapshot, { now });

// The drill measures the rule set against the compliant baseline, so its numbers cannot be
// inflated by a draft that was already failing.
const drill = runSabotage(compiled, clean, demoSnapshot, { now });

const manifestYaml = readFileSync(join(repoRoot, 'manifest.yml'), 'utf8');
const lint = lintManifest({
  manifestYaml,
  exists: (p: string) => existsSync(join(repoRoot, p)),
});

const seed = buildSeedPlan(demoSnapshot);

mkdirSync(outDir, { recursive: true });

const workspace = {
  generatedAt: now,
  issueKey,
  site: demoSnapshot.site,
  snapshot: demoSnapshot,
  submissions: [
    {
      receiptId: 'PAY-4-r1',
      author: draft.author,
      verdict: draftReport.verdict,
      submittedAt: now,
      report: draftReport,
      proposal: draft,
      kind: 'draft',
    },
    {
      receiptId: 'PAY-4-r2',
      author: clean.author,
      verdict: cleanReport.verdict,
      submittedAt: now,
      report: cleanReport,
      proposal: clean,
      kind: 'clean',
    },
  ],
  defaultSubmission: 'PAY-4-r1',
  drill,
  seedPlan: seed,
  manifestLint: lint,
};

writeFileSync(join(outDir, 'workspace.json'), `${JSON.stringify(workspace, null, 2)}\n`, 'utf8');

/* ------------------------- verify the shape end to end ------------------------- */

// Build the payload the panel actually receives, so a broken panel contract fails here rather
// than in a browser.
const probe = new SpecFenceService({
  gateway: new FixtureGateway(),
  store: new MemoryStore(),
  now: () => now,
});
void probe;

const panelPayload = panelFor({
  mode: 'sample',
  issueKey,
  site: demoSnapshot.site,
  compiled,
  receipts: workspace.submissions.map((s) => ({
    receiptId: s.receiptId,
    verdict: s.verdict,
    evaluatedAt: s.submittedAt,
    hash: 'demo',
    previousHash: null,
  })),
  reports: workspace.submissions.map((s) => ({
    receiptId: s.receiptId,
    issueKey,
    author: s.author,
    report: s.report,
    proposal: s.proposal,
    storedAt: now,
  })),
  selectedReceiptId: 'PAY-4-r1',
  brokenAt: null,
  canSeed: false,
  hasSample: true,
});

// Sample mode has its own state name (`sample`), which is what the mode stripe keys off.
if (!['checked', 'sample'].includes(panelPayload.state)) {
  throw new Error(`demo panel payload has state ${panelPayload.state}, expected checked/sample`);
}
if (!panelPayload.report || panelPayload.report.verdict !== 'FAIL') {
  throw new Error('the demo must open on the failing draft');
}

writeFileSync(
  join(outDir, 'panel-sample.json'),
  `${JSON.stringify(panelPayload, null, 2)}\n`,
  'utf8',
);
writeFileSync(join(outDir, 'manifest-lint.json'), `${JSON.stringify(lint, null, 2)}\n`, 'utf8');
writeFileSync(join(outDir, 'seed-plan.json'), `${JSON.stringify(seed, null, 2)}\n`, 'utf8');

/* ------------------------------- console report ------------------------------- */

const cleanPanel = panelFor({
  mode: 'sample',
  issueKey,
  compiled,
  receipts: [workspace.submissions[1]].map((s) => ({
    receiptId: s.receiptId,
    verdict: s.verdict,
    evaluatedAt: s.submittedAt,
    hash: 'demo',
    previousHash: null,
  })),
  reports: [workspace.submissions[1]].map((s) => ({
    receiptId: s.receiptId,
    issueKey,
    author: s.author,
    report: s.report,
    proposal: s.proposal,
    storedAt: now,
  })),
  selectedReceiptId: 'PAY-4-r2',
  brokenAt: null,
  canSeed: false,
  hasSample: true,
});

console.log(
  [
    'demo workspace    demo/workspace.json',
    `  draft           ${draftReport.verdict} (${draftReport.counts.passed}/${draftReport.counts.active} pass, ${draftReport.counts.failed} fail)`,
    `  clean           ${cleanReport.verdict} (panel state '${cleanPanel.state}')`,
    `  drill           ${drill.violationsDetected}/${drill.violations} caught, ${drill.falsePasses.length} false passes`,
    `manifest lint     ${lint.ok ? 'clean' : 'FAILED'} (${lint.findings.filter((f) => f.level === 'error').length} errors)`,
    `seed plan         ${seed.pages.length} pages, ${seed.issues.length} issues`,
  ].join('\n'),
);
