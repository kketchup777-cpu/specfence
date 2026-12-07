/**
 * Scenario benchmark: the frozen regression corpus.
 *
 * Prints one line per scenario and fails the build on any verdict drift. This is the evidence
 * that the gate generalises beyond the single demo path quoted in the video.
 */

import { compileContext } from '../src/core/compiler.ts';
import { verifyChange } from '../src/core/verifier.ts';
import { demoSnapshot } from '../fixtures/snapshot.ts';
import { scenarios } from '../fixtures/scenarios.ts';

let failures = 0;
const rows: string[] = [];

for (const scenario of scenarios) {
  const snapshot = scenario.snapshot ?? demoSnapshot;
  const compiled = compileContext(snapshot, scenario.proposal.issueKey);
  const report = verifyChange(compiled, scenario.proposal, snapshot, { now: snapshot.now });
  const actualFailures = report.checks
    .filter((c) => c.verdict === 'fail')
    .map((c) => c.invariantId)
    .sort();
  const expected = [...scenario.expectedFailures].sort();

  const verdictOk = report.verdict === scenario.expectedVerdict;
  const failuresOk = JSON.stringify(actualFailures) === JSON.stringify(expected);
  const ok = verdictOk && failuresOk;
  if (!ok) failures += 1;

  rows.push(
    `${ok ? 'ok  ' : 'DRIFT'} ${scenario.id} ${report.verdict.padEnd(4)} ` +
      `${scenario.title}${ok ? '' : ` (expected ${scenario.expectedVerdict} [${expected.join(', ')}], got ${report.verdict} [${actualFailures.join(', ')}])`}`,
  );
}

console.log(rows.join('\n'));
console.log(
  `\n${scenarios.length - failures}/${scenarios.length} scenarios match their pinned verdict`,
);

if (failures > 0) {
  console.error(`FAIL: ${failures} scenario(s) drifted from the recorded expectation`);
  process.exit(1);
}
