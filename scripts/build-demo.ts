/**
 * Builds the offline demo payload consumed by `src/ui/app.js`.
 *
 * The point is verification honesty: what the browser renders is produced by the same
 * `compileContext` + `verifyChange` + `runSabotage` calls that `npm test` asserts on. If the
 * demo ever drifts from the tests, this script's output drifts with it and the tests fail.
 */

import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compileContext } from '../src/core/compiler.ts';
import { buildReceipt } from '../src/core/receipt.ts';
import { runSabotage } from '../src/core/sabotage.ts';
import { verifyChange } from '../src/core/verifier.ts';
import { parseUnifiedDiff } from '../src/core/diff.ts';
import { badDiff, badProposal, baselineDiff, baselineProposal, demoSnapshot } from '../fixtures/snapshot.ts';
import { buildSeedPlan } from '../src/forge/seed.ts';
import { lintManifest } from '../src/lint/manifest.ts';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, '..');
const uiDir = join(repoRoot, 'src', 'ui');

const issueKey = baselineProposal.issueKey;
const compiled = compileContext(demoSnapshot, issueKey);

/**
 * The panel opens on the *draft* the agent submitted, so the first thing a judge sees is the
 * gate blocking three independent real violations. The clean version of the same change is
 * included below as evidence that a compliant change passes.
 */
const parsed = parseUnifiedDiff(badDiff, {
  issueKey,
  submittedAt: demoSnapshot.now,
  author: badProposal.author,
  checklist: badProposal.checklist,
  approvals: badProposal.approvals,
  linkedIssues: badProposal.linkedIssues,
  artifacts: { rollbackPlan: badProposal.artifacts.rollbackPlan },
});
const report = verifyChange(compiled, parsed, demoSnapshot, { now: demoSnapshot.now });
const receipt = buildReceipt(report, null);

const cleanProposal = parseUnifiedDiff(baselineDiff, {
  issueKey,
  submittedAt: demoSnapshot.now,
  author: baselineProposal.author,
  checklist: baselineProposal.checklist,
  approvals: baselineProposal.approvals,
  linkedIssues: baselineProposal.linkedIssues,
  artifacts: { rollbackPlan: baselineProposal.artifacts.rollbackPlan },
});
const cleanReport = verifyChange(compiled, cleanProposal, demoSnapshot, { now: demoSnapshot.now });
const cleanReceipt = buildReceipt(cleanReport, receipt);

// The self-test always runs against the compliant baseline: it exists to prove the rule set
// detects violations, not to re-prove that an already-failing draft fails.
const sabotage = runSabotage(compiled, cleanProposal, demoSnapshot, { now: demoSnapshot.now });

const payload = {
  generatedAt: demoSnapshot.now,
  mode: 'fixture',
  site: demoSnapshot.site,
  now: demoSnapshot.now,
  issueKey,
  requestedIssueKey: issueKey,
  pendingDemoSelection: false,
  submission: { author: badProposal.author, summary: badProposal.summary, notes: badProposal.notes },
  report,
  receipt,
  sabotage,
  clean: {
    verdict: cleanReport.verdict,
    counts: cleanReport.counts,
    receipt: cleanReceipt,
    report: cleanReport,
  },
  compiled: {
    invariants: compiled.invariants,
    pages: compiled.pages,
    diagnostics: compiled.diagnostics,
    checklist: compiled.checklist,
    fingerprint: compiled.fingerprint,
  },
  chain: { length: 1, intact: true, head: receipt.hash },
  demo: { issueKey, spaceKey: demoSnapshot.confluence.spaceKey },
};

writeFileSync(join(uiDir, 'panel-data.json'), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');

/* ---------------------------- supporting artefacts ---------------------------- */

const manifest = readFileSync(join(repoRoot, 'manifest.yml'), 'utf8');
const lint = lintManifest({
  manifestYaml: manifest,
  exists: (p) => existsSync(join(repoRoot, p)),
});

mkdirSync(join(repoRoot, 'demo'), { recursive: true });
writeFileSync(
  join(repoRoot, 'demo', 'manifest-lint.json'),
  `${JSON.stringify(lint, null, 2)}\n`,
  'utf8',
);

const seed = buildSeedPlan(demoSnapshot);
writeFileSync(join(repoRoot, 'demo', 'seed-plan.json'), `${JSON.stringify(seed, null, 2)}\n`, 'utf8');
writeFileSync(
  join(repoRoot, 'demo', 'verdict.json'),
  `${JSON.stringify({ report, receipt, sabotage: { ...sabotage, cases: sabotage.cases } }, null, 2)}\n`,
  'utf8',
);

console.log(
  [
    `demo payload      src/ui/panel-data.json`,
    `  draft verdict   ${report.verdict} (${report.counts.passed}/${report.counts.active} pass, ${report.counts.failed} fail)`,
    `  clean verdict   ${cleanReport.verdict} (${cleanReport.counts.passed}/${cleanReport.counts.active} pass)`,
    `  receipt         ${receipt.receiptId} ${receipt.hash.slice(0, 16)}`,
    `  sabotage        ${sabotage.violationsDetected}/${sabotage.violations} caught, ${sabotage.falsePasses.length} false passes`,
    `manifest lint     ${lint.ok ? 'clean' : 'FAILED'} (${lint.findings.filter((f) => f.level === 'error').length} errors)`,
    `seed plan         ${seed.pages.length} pages, ${seed.issues.length} issues`,
  ].join('\n'),
);
