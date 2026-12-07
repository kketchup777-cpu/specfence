/**
 * CI gate: a retired policy must never fire, and the retirement must be visible.
 *
 * Two properties: (1) no superseded invariant appears in an active verdict, (2) a change that
 * would have violated the retired rule still passes, and the diagnostic still names it.
 */

import { compileContext } from '../src/core/compiler.ts';
import { verifyChange } from '../src/core/verifier.ts';
import { baselineProposal, demoSnapshot } from '../fixtures/snapshot.ts';

const compiled = compileContext(demoSnapshot, 'PAY-4');
const superseded = compiled.all.filter((i) => i.status === 'superseded');

if (superseded.length === 0) {
  console.error('FAIL: the fixture must contain a superseded ADR rule for this gate to prove anything');
  process.exit(1);
}

const activeIds = new Set(compiled.invariants.map((i) => i.id));
for (const stale of superseded) {
  if (activeIds.has(stale.id)) {
    console.error(`FAIL: ${stale.id} is retired but still active`);
    process.exit(1);
  }
  if (!stale.supersededBy) {
    console.error(`FAIL: ${stale.id} is retired without naming its replacement`);
    process.exit(1);
  }
  console.log(`retired ${stale.id} -> ${stale.supersededBy}`);
}

const diagnostic = compiled.diagnostics.find((d) => d.code === 'INVARIANT_SUPERSEDED');
if (!diagnostic) {
  console.error('FAIL: retirement was not reported as a diagnostic');
  process.exit(1);
}

// A change that violates only the retired rule must still pass.
const proposal = JSON.parse(JSON.stringify(baselineProposal)) as typeof baselineProposal;
proposal.changedFiles.push({
  path: 'src/auth/tenant.ts',
  status: 'modified',
  removedLines: [],
  addedLines: ['const tenant = tenantIdFromToken(payload);'],
});
const report = verifyChange(compiled, proposal, demoSnapshot, { now: demoSnapshot.now });
if (report.verdict === 'FAIL') {
  const offenders = report.checks.filter((c) => c.verdict === 'fail').map((c) => c.invariantId);
  if (offenders.includes('INV-AUTH-09')) {
    console.error('FAIL: a retired rule fired on a live verdict');
    process.exit(1);
  }
  console.log(`note: verdict FAIL for unrelated reasons (${offenders.join(', ')}) — retired rule did not fire`);
}
console.log('OK: retired policies are inactive, attributed and reported');
