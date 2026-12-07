/**
 * Tamper-evident verification receipts.
 *
 * Every verdict is stored as a hash-chained receipt: each receipt embeds the hash of
 * the previous receipt for the same issue. Editing an older receipt in Forge Storage
 * breaks every subsequent hash, which makes "the agent proved this" auditable after
 * the fact without any external service.
 */

import { hashCanonical } from './hash.ts';
import type {
  CheckResult,
  OverallVerdict,
  ReceiptCheck,
  Severity,
  VerificationReceipt,
  VerificationReport,
} from './types.ts';

export function buildReceipt(
  report: VerificationReport,
  previous: VerificationReceipt | null,
  receiptId?: string,
): VerificationReceipt {
  const checks: ReceiptCheck[] = report.checks
    .map((c: CheckResult) => ({
      invariantId: c.invariantId,
      verdict: c.verdict,
      severity: c.severity as Severity,
    }))
    .sort((a, b) => (a.invariantId < b.invariantId ? -1 : 1));

  const contentKey = hashCanonical({
    issueKey: report.issueKey,
    verdict: report.verdict,
    invariantSetHash: report.invariantSetHash,
    proposalFingerprint: report.proposalFingerprint,
    evaluatedAt: report.evaluatedAt,
    checks,
  });

  const body = {
    schemaVersion: 1 as const,
    receiptId: receiptId ?? `${report.issueKey}-r${previous ? Number(previous.receiptId.split('-r')[1] ?? 0) + 1 : 1}`,
    contentKey,
    issueKey: report.issueKey,
    verdict: report.verdict as OverallVerdict,
    invariantSetHash: report.invariantSetHash,
    proposalFingerprint: report.proposalFingerprint,
    evaluatedAt: report.evaluatedAt,
    checks,
    previousHash: previous?.hash ?? null,
  };

  return { ...body, hash: hashCanonical(body) };
}

/**
 * Recomputes the chain and returns the id of the first receipt whose stored hash no
 * longer matches its body, or `null` when the chain is intact.
 */
export function findBrokenLink(chain: readonly VerificationReceipt[]): string | null {
  let previous: VerificationReceipt | null = null;
  for (const receipt of chain) {
    const { hash, ...body } = receipt;
    const expected = hashCanonical(body);
    if (expected !== hash) return receipt.receiptId;
    const expectedPrev = previous?.hash ?? null;
    if (receipt.previousHash !== expectedPrev) return receipt.receiptId;
    previous = receipt;
  }
  return null;
}

export function chainDigest(chain: readonly VerificationReceipt[]): string | null {
  if (chain.length === 0) return null;
  return chain[chain.length - 1].hash;
}

/** One-line Markdown receipt suitable for a Jira comment or an MCP tool response. */
export function receiptMarkdown(receipt: VerificationReceipt, title = 'SpecFence receipt'): string {
  const icon = receipt.verdict === 'PASS' ? 'PASS' : receipt.verdict === 'WARN' ? 'WARN' : 'FAIL';
  const failures = receipt.checks.filter((c) => c.verdict === 'fail');
  const lines = [
    `h3. ${title}: ${icon}`,
    `*Issue:* ${receipt.issueKey}`,
    `*Invariant set:* ${receipt.invariantSetHash.slice(0, 16)}`,
    `*Proposal:* ${receipt.proposalFingerprint.slice(0, 16)}`,
    `*Receipt:* ${receipt.receiptId} (${receipt.hash.slice(0, 16)})`,
    `*Chain:* ${receipt.previousHash ? receipt.previousHash.slice(0, 16) : '(genesis)'}`,
    `*Evaluated:* ${receipt.evaluatedAt}`,
  ];
  if (failures.length > 0) {
    lines.push('', '*Failed invariants:*');
    for (const failure of failures) {
      lines.push(`* ${failure.invariantId} (${failure.severity})`);
    }
  }
  return lines.join('\n');
}
