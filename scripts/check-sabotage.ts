/**
 * CI gate: the verifier must catch every injected violation, with attribution.
 *
 * A single missed violation fails the build. That is the point: the claim "our gate works"
 * is only allowed in the submission because this script would refuse to pass otherwise.
 */

import { compileContext } from '../src/core/compiler.ts';
import { runSabotage } from '../src/core/sabotage.ts';
import { baselineDiff, baselineProposal, demoSnapshot } from '../fixtures/snapshot.ts';
import { parseUnifiedDiff } from '../src/core/diff.ts';

const compiled = compileContext(demoSnapshot, 'PAY-4');
const proposal = parseUnifiedDiff(baselineDiff, {
  issueKey: 'PAY-4',
  submittedAt: demoSnapshot.now,
  author: baselineProposal.author,
  checklist: baselineProposal.checklist,
  approvals: baselineProposal.approvals,
  linkedIssues: baselineProposal.linkedIssues,
  artifacts: { rollbackPlan: baselineProposal.artifacts.rollbackPlan },
});

const report = runSabotage(compiled, proposal, demoSnapshot, { now: demoSnapshot.now });

console.log(
  `violations ${report.violationsDetected}/${report.violations} · ` +
    `detection ${(report.detectionRate * 100).toFixed(0)}% · ` +
    `coverage ${(report.coverage * 100).toFixed(0)}% · ` +
    `controls ${report.controlsClean}/${report.controls}`,
);

for (const testCase of report.cases) {
  if (!testCase.ok) console.error(`MISS ${testCase.id}: ${testCase.reason}`);
}

if (report.violations === 0) {
  console.error('FAIL: no sabotage cases were generated, so nothing was proven');
  process.exit(1);
}
if (report.violationsDetected !== report.violations) {
  console.error(`FAIL: ${report.violations - report.violationsDetected} injected violation(s) escaped`);
  process.exit(1);
}
if (report.falsePasses.length > 0) {
  console.error(`FAIL: false passes: ${report.falsePasses.join(', ')}`);
  process.exit(1);
}
if (report.uncoveredRuleIds.length > 0) {
  console.error(`FAIL: rules without a sabotage corpus: ${report.uncoveredRuleIds.join(', ')}`);
  process.exit(1);
}
if (!report.passed) {
  console.error('FAIL: harness did not report success');
  process.exit(1);
}
console.log('OK: every active rule is exercised and every violation was caught');
