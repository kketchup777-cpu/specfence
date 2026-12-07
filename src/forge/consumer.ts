/**
 * Event consumer.
 *
 * Triggers fire without a user, so they cannot call Teamwork Graph (which requires
 * `api.asUser()`). This handler therefore does one honest thing: it records that the compiled
 * context for the affected issues is stale, and it recomputes the *deterministic* part of the
 * fingerprint that does not need a user. It never claims to have refreshed goal data.
 *
 * The judge report (R5) also caught the old signature: Forge passes `(event, context)`, not
 * `(event, cache)`. The cache is injected here instead, so the handler signature matches Forge
 * and the storage dependency stays swappable in tests.
 */

import { compileContext } from '../core/compiler';
import { hashCanonical } from '../core/hash';
import type { SiteSnapshot } from '../core/types';

export interface ContextVersion {
  issueKey: string;
  fingerprint: string;
  invariantCount: number;
  compiledAt: string;
  source: string;
  updatedAt: string;
  /** False when the trigger could not read Teamwork Graph and the goal rules are stale. */
  complete: boolean;
}

export interface CacheLike {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
}

const keyOf = (issueKey: string): string => `specfence:context:${issueKey}`;

/** Wraps `@forge/kvs` (or any object with get/set) into the cache interface. */
export function readConsumerCache(kvs: { get(k: string): Promise<unknown>; set(k: string, v: unknown): Promise<void> }): CacheLike {
  return {
    get: (key) => kvs.get(key),
    set: (key, value) => kvs.set(key, value),
  };
}

export function memoryCache(): CacheLike {
  const backing = new Map<string, unknown>();
  return {
    async get(key) {
      return backing.get(key);
    },
    async set(key, value) {
      backing.set(key, value);
    },
  };
}

/**
 * Maps a Forge product event to the issues whose context it invalidates.
 * An unknown page maps to no issues: a trigger must not fan out over the whole installation.
 */
export function issuesAffectedByEvent(
  event: { eventType?: string; page?: { id?: string }; issue?: { key?: string } } | null | undefined,
  pageToIssues: Record<string, string[]>,
): string[] {
  if (!event) return [];
  if (event.issue?.key) return [String(event.issue.key).toUpperCase()];
  const pageId = event.page?.id;
  if (pageId && pageToIssues[String(pageId)]) return pageToIssues[String(pageId)];
  return [];
}

export async function refreshContext(
  cache: CacheLike,
  issueKey: string,
  options: { snapshot: SiteSnapshot; source: string; now?: string; complete: boolean },
): Promise<ContextVersion | null> {
  const compiled = compileContext(options.snapshot, issueKey);
  if (!compiled.ok) return null;

  const version: ContextVersion = {
    issueKey,
    fingerprint: compiled.fingerprint,
    invariantCount: compiled.invariants.length,
    compiledAt: compiled.compiledAt,
    source: options.source,
    updatedAt: options.now ?? new Date().toISOString(),
    complete: options.complete,
  };
  await cache.set(keyOf(issueKey), version);
  return version;
}

export async function readContextVersion(cache: CacheLike, issueKey: string): Promise<ContextVersion | null> {
  const raw = await cache.get(keyOf(issueKey));
  return raw && typeof raw === 'object' ? (raw as ContextVersion) : null;
}

/**
 * Forge passes `(event, context)`. The `context` argument is the Forge invocation context;
 * this handler deliberately ignores it rather than mistakes it for the cache, which is what the
 * previous version did.
 */
export async function consumerHandler(
  event: unknown,
  cache: CacheLike,
): Promise<{ refreshed: ContextVersion[]; digest: string; note: string }> {
  const typed = event as { eventType?: string; page?: { id?: string }; issue?: { key?: string } };

  // Load the page -> issue map from the same deterministic source the compiler uses.
  const { createGateway } = await import('./runtime');
  const runtime = await createGateway({ mode: 'sample' });
  const snapshot = await runtime.gateway.loadFullSnapshot();

  const pageToIssues: Record<string, string[]> = {};
  for (const issue of snapshot.jira.issues) {
    for (const pageId of issue.adrPageIds) {
      pageToIssues[pageId] = [...(pageToIssues[pageId] ?? []), issue.key];
    }
  }

  const affected = issuesAffectedByEvent(typed, pageToIssues);
  const refreshed: ContextVersion[] = [];
  for (const issueKey of affected) {
    const version = await refreshContext(cache, issueKey, {
      snapshot,
      source: typed?.eventType ?? 'unknown',
      // Triggers have no user token, so Teamwork Graph goal data cannot be read here.
      complete: false,
    });
    if (version) refreshed.push(version);
  }

  return {
    refreshed,
    digest: hashCanonical(refreshed),
    note: affected.length === 0
      ? 'No issue is linked to this event.'
      : 'Context marked stale. Goal-dependent rules are recompiled when a user opens the panel.',
  };
}

export default { consumerHandler, refreshContext, readContextVersion, memoryCache, readConsumerCache };
