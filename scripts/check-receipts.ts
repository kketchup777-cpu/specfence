/**
 * CI gate: receipts must be tamper-evident.
 *
 * Builds a real chain, then forges three separate attacks and requires the verifier to name
 * the exact receipt that broke. A chain that cannot detect tampering is a screenshot.
 */

import { compileContext } from '../src/core/compiler.ts';
import { buildReceipt, findBrokenLink, chainDigest } from '../src/core/receipt.ts';
import { verifyChange } from '../src/core/verifier.ts';
import { baselineProposal, demoSnapshot } from '../fixtures/snapshot.ts';
import type { VerificationReceipt } from '../src/core/types.ts';

const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const compiled = compileContext(demoSnapshot, 'PAY-4');

function receiptFor(patch: (p: typeof baselineProposal) => void) {
  const proposal = copy(baselineProposal);
  patch(proposal);
  const report = verifyChange(compiled, proposal, demoSnapshot, { now: demoSnapshot.now });
  return report;
}

const r1 = buildReceipt(receiptFor(() => {}), null);
const r2 = buildReceipt(receiptFor((p) => { p.notes = 'second submission'; }), r1);
const r3 = buildReceipt(receiptFor((p) => { p.notes = 'third submission'; }), r2);
const chain = [r1, r2, r3];

if (findBrokenLink(chain) !== null) {
  console.error('FAIL: an intact chain was reported as broken');
  process.exit(1);
}
if (chainDigest(chain) !== r3.hash) {
  console.error('FAIL: chain digest is not the head hash');
  process.exit(1);
}

const attacks: { name: string; forged: VerificationReceipt[]; expected: string }[] = [];

// 1. Flip a verdict inside a stored receipt.
const flipped = copy(r1);
flipped.verdict = 'FAIL';
attacks.push({ name: 'verdict flipped in r1', forged: [flipped, r2, r3], expected: 'PAY-4-r1' });

// 2. Rewrite the previousHash pointer.
const repointed = { ...r2, previousHash: 'f'.repeat(64) };
attacks.push({ name: 'previous hash rewritten in r2', forged: [r1, repointed, r3], expected: 'PAY-4-r2' });

// 3. Swap in a receipt from a different issue.
const alien = buildReceipt(receiptFor(() => {}), null);
const swapped: VerificationReceipt = { ...alien, receiptId: 'PAY-4-r3', previousHash: r2.hash };
attacks.push({ name: 'foreign receipt spliced at r3', forged: [r1, r2, swapped], expected: 'PAY-4-r3' });

for (const attack of attacks) {
  const broken = findBrokenLink(attack.forged);
  if (broken !== attack.expected) {
    console.error(`FAIL: ${attack.name} was attributed to '${broken ?? 'nothing'}' instead of ${attack.expected}`);
    process.exit(1);
  }
  console.log(`detected: ${attack.name} -> ${broken}`);
}

console.log(`OK: ${chain.length}-link chain verifies and all ${attacks.length} tampering attacks were localised`);
