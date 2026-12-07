/**
 * CI gate: the same context and proposal must produce the same verdict, hash for hash.
 *
 * Recompiles from a deep copy and compares digests. This catches accidental reliance on
 * object identity, Map/Set iteration order, wall-clock reads, or locale-sensitive sorting.
 */

import { compileContext } from '../src/core/compiler.ts';
import { verifyChange, invariantSetHash } from '../src/core/verifier.ts';
import { proposalFingerprint } from '../src/core/proposal.ts';
import { baselineProposal, demoSnapshot } from '../fixtures/snapshot.ts';

const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

const first = compileContext(demoSnapshot, 'PAY-4');
const second = compileContext(copy(demoSnapshot), 'PAY-4');

if (first.fingerprint !== second.fingerprint) {
  console.error('FAIL: context fingerprint drifted between two identical compilations');
  process.exit(1);
}
if (invariantSetHash(first) !== invariantSetHash(second)) {
  console.error('FAIL: invariant set hash drifted');
  process.exit(1);
}

const proposalA = copy(baselineProposal);
const proposalB = copy(baselineProposal);
// Reorder every collection: order must not influence the verdict or its fingerprint.
proposalB.changedFiles.reverse();
proposalB.checklist.reverse();
proposalB.approvals.reverse();
proposalB.linkedIssues.reverse();
proposalB.addedDependencies.reverse();

if (proposalFingerprint(proposalA) !== proposalFingerprint(proposalB)) {
  console.error('FAIL: proposal fingerprint depends on field order');
  process.exit(1);
}

const reportA = verifyChange(first, proposalA, demoSnapshot, { now: demoSnapshot.now });
const reportB = verifyChange(second, proposalB, copy(demoSnapshot), { now: demoSnapshot.now });

if (reportA.verdict !== reportB.verdict) {
  console.error(`FAIL: verdict drifted ${reportA.verdict} -> ${reportB.verdict}`);
  process.exit(1);
}
if (reportA.invariantSetHash !== reportB.invariantSetHash) {
  console.error('FAIL: invariant set hash differs across runs');
  process.exit(1);
}
if (JSON.stringify(reportA.checks) !== JSON.stringify(reportB.checks)) {
  console.error('FAIL: check results are not stable across runs');
  process.exit(1);
}
for (let i = 0; i < 5; i += 1) {
  const again = verifyChange(compileContext(copy(demoSnapshot), 'PAY-4'), copy(baselineProposal), demoSnapshot, {
    now: demoSnapshot.now,
  });
  if (JSON.stringify(again.checks) !== JSON.stringify(reportA.checks)) {
    console.error('FAIL: repeated evaluation drifted');
    process.exit(1);
  }
}

console.log(`context ${first.fingerprint.slice(0, 16)} · invariant set ${invariantSetHash(first).slice(0, 16)}`);
console.log(`verdict ${reportA.verdict} stable across 7 evaluations and permuted field order`);
