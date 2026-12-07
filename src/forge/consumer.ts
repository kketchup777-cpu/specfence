/**
 * Event consumer.
 *
 * Keeps the compiled context warm when an ADR page or a Jira issue changes. It does not
 * verify anything on its own: it recomputes the context fingerprint and stores it so the
 * panel can tell a judge "this rule set changed since your last verdict" — which is the whole
 * point of a *context-backed* gate as opposed to a snapshot of a Wiki page at install time.
 */

import { compileContext } from '../core/compiler.ts';
import { hashCanonical } from '../core/hash.ts';
import { createGateway } from './runtime.ts';
import type { SiteSnapshot } from '../core/types.ts';

export interface ContextVersion {
  issueKey: string;
  fingerprint: string;
  invariantCount: number;
  compiledAt: string;
  source: string;
  updatedAt: string;
}

export interface ContextCache {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
}

const keyOf = (issueKey: string): string => `specfence:context:${issueKey}`;

/**
 * Recompiles and records the context fingerprint for one issue. Returns null when the issue
 * has no governing context, so a stale cache entry is never mistaken for a valid rule set.
 */
export async function refreshContext(
  cache: ContextCache,
  issueKey: string,
  options: { snapshot?: SiteSnapshot; source: string; now?: string } = { source: 'manual' },
): Promise<ContextVersion | null> {
  const bundle = await createGateway({ snapshot: options.snapshot, now: options.now });
  const snapshot = await bundle.gateway.loadSnapshot(issueKey);
  const compiled = compileContext(snapshot, issueKey);
  if (!compiled.ok) return null;

  const version: ContextVersion = {
    issueKey,
    fingerprint: compiled.fingerprint,
    invariantCount: compiled.invariants.length,
    compiledAt: compiled.compiledAt,
    source: options.source,
    updatedAt: options.now ?? new Date().toISOString(),
  };
  await cache.set(keyOf(issueKey), version);
  return version;
}

export async function readContextVersion(cache: ContextCache, issueKey: string): Promise<ContextVersion | null> {
  const raw = await cache.get(keyOf(issueKey));
  return raw && typeof raw === 'object' ? (raw as ContextVersion) : null;
}

/**
 * Maps a Forge product event to the issues worth recompiling.
 * Confluence page events are resolved through the seeded page -> issue map; unknown pages
 * are ignored rather than triggering a fan-out over every issue.
 */
export function issuesAffectedByEvent(
  event: { eventType?: string; page?: { id?: string }; issue?: { key?: string } },
  pageToIssues: Record<string, string[]>,
): string[] {
  if (event.issue?.key) return [event.issue.key];
  const pageId = event.page?.id;
  if (pageId && pageToIssues[pageId]) return pageToIssues[pageId];
  return [];
}

export async function consumerHandler(
  event: { eventType?: string; page?: { id?: string }; issue?: { key?: string } },
  cache: ContextCache,
): Promise<{ refreshed: ContextVersion[]; digest: string }> {
  const pageToIssues: Record<string, string[]> = {};
  const bundle = await createGateway();
  const snapshot = await bundle.gateway.loadFullSnapshot();
  for (const issue of snapshot.jira.issues) {
    for (const pageId of issue.adrPageIds) {
      pageToIssues[pageId] = [...(pageToIssues[pageId] ?? []), issue.key];
    }
  }

  const refreshed: ContextVersion[] = [];
  for (const issueKey of issuesAffectedByEvent(event, pageToIssues)) {
    const version = await refreshContext(cache, issueKey, {
      snapshot,
      source: event.eventType ?? 'unknown',
      now: snapshot.now,
    });
    if (version) refreshed.push(version);
  }

  return { refreshed, digest: hashCanonical(refreshed) };
}

export default { consumerHandler, refreshContext, readContextVersion };
