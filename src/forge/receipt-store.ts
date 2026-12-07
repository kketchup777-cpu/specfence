/**
 * Receipt and report persistence.
 *
 * A receipt alone says "a verdict happened"; the panel needs the verdict's *contents* to draw
 * the fence. So each submission stores two linked records:
 *
 *   receipt  — the hash-chained, tamper-evident summary (small, append-only)
 *   report   — the full check list and the proposal that produced it (read on demand)
 *
 * Keeping them separate matters for the payload budget: `getPanel` returns receipt summaries,
 * and only the selected submission's report is included (DESIGN.md §5: ≤ 200 KB).
 */

import type { ChangeProposal, VerificationReceipt, VerificationReport } from '../core/types';
import { findBrokenLink } from '../core/receipt';

const MAX_CHAIN = 100;

export interface StoredReport {
  receiptId: string;
  issueKey: string;
  author: string;
  report: VerificationReport;
  /** The proposal that produced the report; the drill needs it as its baseline. */
  proposal: ChangeProposal;
  storedAt: string;
}

export interface ReportStore {
  put(entry: StoredReport): Promise<void>;
  report(issueKey: string, receiptId: string): Promise<StoredReport | null>;
}

/**
 * Extends the store with the report side and chain verification.
 *
 * Declared as its own interface rather than `extends ReceiptStore` because the report methods
 * are what the panel and the drill need, and an explicit list is easier to keep in sync than
 * structural inheritance across two modules.
 */
export interface FullStore extends ReportStore {
  append(receipt: VerificationReceipt): Promise<void>;
  latest(issueKey: string): Promise<VerificationReceipt | null>;
  chain(issueKey: string): Promise<VerificationReceipt[]>;
  findBroken(issueKey: string, receipts: readonly VerificationReceipt[]): string | null;
}

export class MemoryStore implements FullStore {
  private readonly chains = new Map<string, VerificationReceipt[]>();
  private readonly reports = new Map<string, StoredReport>();

  async append(receipt: VerificationReceipt): Promise<void> {
    const chain = this.chains.get(receipt.issueKey) ?? [];
    if (chain.some((r) => r.hash === receipt.hash)) return;
    chain.push(receipt);
    if (chain.length > MAX_CHAIN) chain.splice(0, chain.length - MAX_CHAIN);
    this.chains.set(receipt.issueKey, chain);
  }

  async latest(issueKey: string): Promise<VerificationReceipt | null> {
    const chain = this.chains.get(issueKey) ?? [];
    return chain.length === 0 ? null : chain[chain.length - 1];
  }

  async chain(issueKey: string): Promise<VerificationReceipt[]> {
    return [...(this.chains.get(issueKey) ?? [])];
  }

  async put(entry: StoredReport): Promise<void> {
    this.reports.set(`${entry.issueKey}:${entry.receiptId}`, entry);
  }

  async report(issueKey: string, receiptId: string): Promise<StoredReport | null> {
    return this.reports.get(`${issueKey}:${receiptId}`) ?? null;
  }

  findBroken(_issueKey: string, receipts: readonly VerificationReceipt[]): string | null {
    return findBrokenLink(receipts);
  }
}

export interface ForgeKvsLike {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
}

/** Forge Storage (`@forge/kvs`) backed store. Values must be JSON-serialisable. */
export class ForgeStore implements FullStore {
  private readonly kvs: ForgeKvsLike;

  constructor(kvs: ForgeKvsLike) {
    this.kvs = kvs;
  }

  private chainKey(issueKey: string): string {
    return `specfence:receipts:${issueKey}`;
  }

  private reportKey(issueKey: string, receiptId: string): string {
    return `specfence:report:${issueKey}:${receiptId}`;
  }

  async append(receipt: VerificationReceipt): Promise<void> {
    const chain = await this.chain(receipt.issueKey);
    if (chain.some((r) => r.hash === receipt.hash)) return;
    chain.push(receipt);
    await this.kvs.set(this.chainKey(receipt.issueKey), chain.slice(-MAX_CHAIN));
  }

  async latest(issueKey: string): Promise<VerificationReceipt | null> {
    const chain = await this.chain(issueKey);
    return chain.length === 0 ? null : chain[chain.length - 1];
  }

  async chain(issueKey: string): Promise<VerificationReceipt[]> {
    const raw = await this.kvs.get(this.chainKey(issueKey));
    return Array.isArray(raw) ? (raw as VerificationReceipt[]) : [];
  }

  async put(entry: StoredReport): Promise<void> {
    await this.kvs.set(this.reportKey(entry.issueKey, entry.receiptId), entry);
  }

  async report(issueKey: string, receiptId: string): Promise<StoredReport | null> {
    const raw = await this.kvs.get(this.reportKey(issueKey, receiptId));
    return raw && typeof raw === 'object' ? (raw as StoredReport) : null;
  }

  findBroken(_issueKey: string, receipts: readonly VerificationReceipt[]): string | null {
    return findBrokenLink(receipts);
  }
}
