/**
 * Runtime wiring: the one place that decides live vs sample.
 *
 * This file used to swallow a missing SDK and silently return fixture data, which made every
 * downstream claim untestable. That fallback is gone. There are now exactly two modes, and both are explicit:
 *
 *   'live'   — AtlassianGateway over `@forge/api`. If the SDK or the site call fails, the error
 *              propagates so the resolver can return an `error` state.
 *   'sample' — FixtureGateway. Only reachable when the installation's stored mode is `sample`,
 *              which the panel shows in the mode stripe.
 *
 * `@forge/api` and `@forge/kvs` are static imports because Forge bundles them. The offline
 * tests never import this module; they construct `SpecFenceService` directly with
 * `FixtureGateway` + `MemoryStore`, which keeps the harness dependency-free.
 */

import { FixtureGateway } from './fixture-gateway';
import { ForgeStore, MemoryStore, type FullStore } from './receipt-store';
import type { ContextGateway } from './gateway';
import type { SiteSnapshot } from '../core/types';
import { demoSnapshot } from '../../fixtures/snapshot';

export interface RuntimeBundle {
  gateway: ContextGateway;
  store: FullStore;
  mode: 'live' | 'sample';
}

export interface CreateGatewayOptions {
  mode?: 'live' | 'sample';
  /** Inject a snapshot (tests and the offline demo). Forces the fixture gateway. */
  snapshot?: SiteSnapshot;
  /** Override the clock for deterministic runs. */
  now?: string;
}
/**
 * Builds the fixture runtime. Used by tests, the offline demo and sample mode.
 * Pure: no Forge imports, so this is the path `npm test` exercises.
 */
export function createFixtureRuntime(options: CreateGatewayOptions = {}): RuntimeBundle {
  const snapshot = options.snapshot ?? (options.mode === 'sample' ? demoSnapshot : demoSnapshot);
  const store = new MemoryStore();
  return {
    gateway: new FixtureGateway(snapshot, { now: options.now }),
    store,
    mode: options.mode ?? 'sample',
  };
}

/**
 * Builds the live runtime. Imported only by resolver/action handlers.
 *
 * `cloudId` may be `null`. It is not an error: Jira and Confluence REST calls do not take one, and
 * a Rovo agent or MCP tool invocation frequently arrives with only an `installContext`. Treating
 * the missing id as fatal is what produced the live `SERVICE_UNAVAILABLE` in Rovo Chat, on a site
 * where every Jira read would have worked. The gateway therefore takes `cloudId: ''` and derives
 * "Teamwork Graph is unavailable, and says so" from it — see `AtlassianGateway.loadTeamworkGraph`.
 */
export async function createLiveRuntime(cloudId: string | null, now?: string): Promise<RuntimeBundle> {
  const [{ AtlassianGateway }, apiModule, kvsModule] = await Promise.all([
    import('./atlassian-gateway'),
    import('@forge/api'),
    import('@forge/kvs'),
  ]);

  const api = (apiModule as { default?: unknown }).default ?? apiModule;
  const kvs = (kvsModule as { default?: unknown }).default ?? kvsModule;

  if (!api || typeof (api as { asUser?: unknown }).asUser !== 'function') {
    throw new Error('@forge/api did not expose asUser(); the app bundle is broken.');
  }

  return {
    gateway: new AtlassianGateway({
      api: api as never,
      config: { cloudId: cloudId ?? '', now: now ?? new Date().toISOString() },
    }),
    // The receipt store is scoped by the Forge installation, not by the cloud id: `storage:app`
    // already namespaces it, so an absent id must not take the chain offline.
    store: new ForgeStore(kvs as never),
    mode: 'live',
  };
}

/** Mode-aware factory used by resolvers. */
export async function createGateway(
  options: CreateGatewayOptions & { cloudId?: string | null } = {},
): Promise<RuntimeBundle> {
  if (options.snapshot || options.mode === 'sample') {
    return createFixtureRuntime(options);
  }
  return createLiveRuntime(options.cloudId ?? null, options.now);
}
