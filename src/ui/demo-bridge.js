/**
 * `@forge/bridge` stand-in for the offline demo build.
 *
 * `scripts/build-ui.mjs` aliases the bridge import to this module when building `demo/ui`.
 * The functions talk to the local demo server (`scripts/serve-demo.ts`), which answers them from
 * the same pure core the real resolver uses. The deployed bundle never contains this file.
 */

export async function invoke(key, payload = {}) {
  // `?state=` forces a panel state so every DESIGN.md §4 state can be screenshotted offline.
  const forcedState = new URLSearchParams(globalThis.location?.search ?? '').get('state');
  const body = { ...(payload ?? {}) };
  if (key === 'getPanel' && forcedState) body.__state = forcedState;

  const res = await fetch(`/__resolver/${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`resolver ${key} failed: ${res.status}`);
  return res.json();
}

export const view = {
  async getContext() {
    const params = new URLSearchParams(globalThis.location?.search ?? '');
    return {
      extension: {
        issue: { key: params.get('issue') ?? 'PAY-4' },
        content: { id: params.get('page') ?? null },
      },
      cloudId: 'demo',
    };
  },
  theme: {
    // The demo page supplies its own light/dark switch; nothing to enable.
    async enable() {},
  },
};

export const router = {
  open(url) {
    if (globalThis.location) globalThis.location.hash = `page:${url}`;
  },
};
