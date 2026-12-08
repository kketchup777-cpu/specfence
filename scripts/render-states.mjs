#!/usr/bin/env node
/**
 * Gate: every panel state renders without horizontal overflow, at desktop and phone widths.
 *
 * DESIGN.md §6 and §10.5 make "the page never scrolls horizontally" a hard requirement, and the
 * judge report found the previous build clipped the verdict line and every citation at 390px. It
 * is now a gate rather than a sentence in the README.
 *
 * Needs a browser. Skipped with a clear label when none is available, so `./eval.sh` still gives a
 * meaningful result on a machine without Chrome.
 */

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4399;

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
].filter(Boolean);

const chrome = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!chrome) {
  console.log('SKIP: no Chrome/Chromium found; cannot verify layout in a real engine.');
  console.log('      Set CHROME_PATH to enable this gate.');
  process.exit(0);
}

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/**
 * playwright-core is a CommonJS package, so it must come through `require`, not dynamic
 * `import()`. It is also optional: this gate is about layout, not about the app's dependency set,
 * so a machine without a browser driver skips rather than fails.
 */
const PLAYWRIGHT_PATHS = [
  process.env.PLAYWRIGHT_CORE,
  'playwright-core',
  '/private/tmp/pwcheck/node_modules/playwright-core',
].filter(Boolean);

function loadPlaywright() {
  for (const candidate of PLAYWRIGHT_PATHS) {
    try {
      return require(candidate);
    } catch {
      /* try the next candidate */
    }
  }
  return null;
}

const pw = loadPlaywright();
if (!pw) {
  console.log('SKIP: playwright-core is not installed; cannot drive a browser.');
  process.exit(0);
}

// Boot the demo server on an isolated port so it cannot collide with a dev server.
const server = spawn(
  process.execPath,
  ['--no-deprecation', '--import', './scripts/resolve-ts.mjs', 'scripts/serve-demo.ts'],
  { cwd: repoRoot, env: { ...process.env, PORT: String(PORT) }, stdio: 'pipe' },
);

let ready = false;
server.stdout.on('data', (chunk) => {
  if (String(chunk).includes('http://127.0.0.1')) ready = true;
});
server.stderr.on('data', () => {});

const deadline = Date.now() + 20_000;
while (!ready && Date.now() < deadline) {
  await new Promise((r) => setTimeout(r, 200));
}
if (!ready) {
  server.kill();
  console.error('FAIL: the demo server did not start');
  process.exit(1);
}

const STATES = ['', '?state=unchallenged', '?state=no-context', '?state=error', '?state=chain-broken'];
const WIDTHS = [
  { name: 'desktop', width: 760, height: 1000 },
  { name: 'phone', width: 390, height: 900 },
];

const browser = await pw.chromium.launch({ executablePath: chrome, headless: true });
const failures = [];
const checked = [];

try {
  for (const state of STATES) {
    for (const viewport of WIDTHS) {
      const page = await browser.newPage({
        viewport: { width: viewport.width, height: viewport.height },
      });
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message)));

      await page.goto(`http://127.0.0.1:${PORT}/${state}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(350);

      const metrics = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
        hasRoot: (document.getElementById('root')?.childElementCount ?? 0) > 0,
        text: (document.getElementById('root')?.textContent ?? '').trim().length,
      }));

      const label = `${state || '(default)'} @ ${viewport.name}`;
      if (metrics.scrollW > metrics.innerW) {
        failures.push(`${label}: horizontal overflow (${metrics.scrollW} > ${metrics.innerW})`);
      }
      if (!metrics.hasRoot || metrics.text < 20) {
        failures.push(`${label}: panel rendered nothing (text length ${metrics.text})`);
      }
      for (const error of errors) failures.push(`${label}: page error ${error}`);

      checked.push(label);
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.kill();
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`LAYOUT ${failure}`);
  console.error(`\nFAIL: ${failures.length} layout problem(s) across ${checked.length} renders`);
  process.exit(1);
}

console.log(
  `OK: ${checked.length} renders (${STATES.length} states × ${WIDTHS.length} widths) with no horizontal overflow`,
);
