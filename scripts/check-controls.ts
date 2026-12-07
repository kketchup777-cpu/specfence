/**
 * CI gate: controls must stay clean.
 *
 * Catches the failure mode where a verifier is so eager it blocks legitimate work. If a
 * documentation-only change or an identical resubmission turns red, the gate is unusable in
 * practice no matter how many violations it catches.
 */

import { compileContext } from '../src/core/compiler.ts';
import { runSabotage } from '../src/core/sabotage.ts';
import { baselineProposal, demoSnapshot } from '../fixtures/snapshot.ts';

const compiled = compileContext(demoSnapshot, 'PAY-4');
const report = runSabotage(compiled, JSON.parse(JSON.stringify(baselineProposal)), demoSnapshot, {
  now: demoSnapshot.now,
});

const controls = report.cases.filter((c) => c.kind !== 'violation');
console.log(`${report.controlsClean}/${report.controls} control case(s) clean`);

for (const control of controls) {
  if (!control.ok) console.error(`FALSE ALARM ${control.id}: ${control.reason}`);
}

if (controls.length === 0) {
  console.error('FAIL: no control cases were generated');
  process.exit(1);
}
if (report.falseAlarms.length > 0) {
  console.error(`FAIL: ${report.falseAlarms.length} false alarm(s)`);
  process.exit(1);
}
console.log('OK: legitimate changes and retired rules are not blocked');
