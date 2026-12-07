/**
 * Receipt persistence.
 *
 * Two implementations behind one interface:
 *   MemoryReceiptStore — offline tests and the eval harness.
 *   ForgeReceiptStore  — `@forge/kvs` (Forge Storage) with a per-issue append log.
 *
 * The append log is a plain array under one key plus a pointer key, so a 50-receipt
 * history costs two storage reads instead of fifty.
 */

import type { ReceiptStore } from './gateway.ts';
import type { VerificationReceipt } from '../core/types.ts';

const MAX_CHAIN = 200;

export class MemoryReceiptStore implements ReceiptStore {
  private readonly chains = new Map<string, VerificationReceipt[]>();

  async append(receipt: VerificationReceipt): Promise<void> {
    const chain = this.chains.get(receipt.issueKey) ?? [];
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
}

export interface ForgeKvsLike {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
}

/** Forge Storage backed store; injected so `src/forge` stays importable offline. */
export class ForgeReceiptStore implements ReceiptStore {
  private readonly kvs: ForgeKvsLike;

  constructor(kvs: ForgeKvsLike) {
    this.kvs = kvs;
  }

  private chainKey(issueKey: string): string {
    return `specfence:receipts:${issueKey}`;
  }

  async append(receipt: VerificationReceipt): Promise<void> {
    const chain = await this.chain(receipt.issueKey);
    const deduped = chain.filter((r) => r.hash !== receipt.hash);
    deduped.push(receipt);
    const trimmed = deduped.slice(-MAX_CHAIN);
    await this.kvs.set(this.chainKey(receipt.issueKey), trimmed);
  }

  async latest(issueKey: string): Promise<VerificationReceipt | null> {
    const chain = await this.chain(issueKey);
    return chain.length === 0 ? null : chain[chain.length - 1];
  }

  async chain(issueKey: string): Promise<VerificationReceipt[]> {
    const raw = await this.kvs.get(this.chainKey(issueKey));
    return Array.isArray(raw) ? (raw as VerificationReceipt[]) : [];
  }
}
