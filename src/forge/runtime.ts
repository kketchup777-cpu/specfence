/**
 * Factory that picks the live gateway inside Forge and the fixture gateway everywhere else.
 *
 * Keeping the branch in one file means no test, script or eval step can accidentally
 * reach for a network call, and the live path has exactly one entry point to audit.
 */

import { FixtureGateway } from './fixture-gateway.ts';
import { MemoryReceiptStore, ForgeReceiptStore } from './receipt-store.ts';
import type { ContextGateway, ReceiptStore } from './gateway.ts';
import type { SiteSnapshot } from '../core/types.ts';
import { demoSnapshot } from '../../fixtures/snapshot.ts';

export interface CreateGatewayOptions {
  /** Overrides fixture data (tests). */
  snapshot?: SiteSnapshot;
  /** Forces the offline gateway even inside Forge (demo mode). */
  forceFixture?: boolean;
  now?: string;
}

export function isInsideForge(): boolean {
  return typeof process !== 'undefined' && process.env?.FORGE_ENVIRONMENT !== undefined;
}

export interface GatewayBundle {
  gateway: ContextGateway;
  store: ReceiptStore;
  kind: 'fixture' | 'atlassian';
}

/**
 * Resolves the runtime gateway. The Forge branch uses dynamic `import()` so bundlers and
 * the offline harness never load `@forge/api` (which does not exist outside Forge).
 */
export async function createGateway(options: CreateGatewayOptions = {}): Promise<GatewayBundle> {
  if (options.forceFixture || !isInsideForge()) {
    return {
      gateway: new FixtureGateway(options.snapshot ?? demoSnapshot, { now: options.now }),
      store: new MemoryReceiptStore(),
      kind: 'fixture',
    };
  }

  const [{ AtlassianGateway }, apiModule, kvsModule] = await Promise.all([
    import('./atlassian-gateway.ts'),
    import(/* webpackIgnore: true */ '@forge/api' as string).catch(() => null),
    import(/* webpackIgnore: true */ '@forge/kvs' as string).catch(() => null),
  ]);

  if (!apiModule || !kvsModule) {
    // Inside Forge without the SDK means a packaging problem; fall back rather than crash.
    return {
      gateway: new FixtureGateway(options.snapshot ?? demoSnapshot, { now: options.now }),
      store: new MemoryReceiptStore(),
      kind: 'fixture',
    };
  }

  const api = (apiModule as { default?: unknown }).default ?? apiModule;
  const storage = (kvsModule as { kvs?: unknown }).kvs ?? kvsModule;
  const cloudId = process.env?.FORGE_CLOUD_ID ?? process.env?.ATLASSIAN_CLOUD_ID ?? 'unknown';

  return {
    gateway: new AtlassianGateway({
      api: api as never,
      config: { cloudId, now: options.now ?? new Date().toISOString() },
    }),
    store: new ForgeReceiptStore(storage as never),
    kind: 'atlassian',
  };
}
