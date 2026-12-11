#!/usr/bin/env node
/**
 * Gate: every panel state renders without horizontal overflow, at desktop and phone widths.
 *
 * DESIGN.md §6 and §10.5 make "the page never scrolls horizontally" a hard requirement. An
 * earlier build clipped the verdict line and every citation at 390px, so this is a gate rather
 * than a sentence in the README.
 *
 * Needs a browser engine. It prints `SKIP: …` and exits 0 when none is available, and `eval.sh`
 * counts that as SKIPPED, not as PASS: a layout check that never rendered must not read as
 * evidence that the layout is fine.
 *
 * Discovery is deliberately closed: a browser driver from a scratch directory is not a dependency
 * this project declares, so it is not looked for. Set `PLAYWRIGHT_CORE` to a resolvable package
 * path, or `CHROME_PATH` plus an installed `playwright-core`.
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
  console.log('      Set CHROME_PATH to the browser binary to enable this gate.');
  process.exit(0);
}

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/**
 * playwright-core is a CommonJS package, so it must come through `require`, not dynamic
 * `import()`. It is also optional: this gate is about layout, not about the app's dependency set,
 * so a machine without a browser driver skips rather than fails.
 */
const PLAYWRIGHT_PATHS = [process.env.PLAYWRIGHT_CORE, 'playwright-core'].filter(Boolean);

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
  console.log('      `npm i -D playwright-core` (or set PLAYWRIGHT_CORE) enables this gate.');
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
  // 262px is the width Jira gives a jira:issuePanel iframe in the new issue view; 1000px is the
  // height `viewportSize: large` requests. This is the render that matters for the demo.
  { name: 'jira-panel', width: 262, height: 1000 },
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

      const metrics = await page.evaluate(() => {
        const root = document.getElementById('root');
        // Jira gives the panel a 262px-wide iframe with its own inner scroll. Measure whether the
        // verdict and the primary action are inside the first screenful of that box, because a
        // button that needs scrolling to reach is a button a judge will not press.
        const viewportHeight = window.innerHeight;
        const within = (node) => {
          if (!node) return null;
          const box = node.getBoundingClientRect();
          return box.top >= 0 && box.bottom <= viewportHeight + 1;
        };
        const primary = root?.querySelector('.sf-btn-primary, .sf-fence, .sf-empty-title');
        const fence = root?.querySelector('.sf-fence');
        // Rendered size of the fence's labels: font size times the SVG's on-screen scale. The fence
        // was once drawn for a 600px fallback width and squeezed into 262px, i.e. 12px labels at ~5px.
        const drawing = fence?.querySelector('svg');
        const scale = drawing?.getScreenCTM()?.a ?? 1;
        const labelPx = [...(drawing?.querySelectorAll('text') ?? [])].map(
          (text) => parseFloat(getComputedStyle(text).fontSize) * scale,
        );
        return {
          minFenceLabelPx: labelPx.length > 0 ? Math.min(...labelPx) : null,
          scrollW: document.documentElement.scrollWidth,
          innerW: window.innerWidth,
          hasRoot: (root?.childElementCount ?? 0) > 0,
          text: (root?.textContent ?? '').trim().length,
          fenceVisible: fence ? within(fence) : null,
          primaryVisible: primary ? within(primary) : null,
        };
      });

      const label = `${state || '(default)'} @ ${viewport.name}`;
      if (metrics.minFenceLabelPx !== null && metrics.minFenceLabelPx < 11.5) {
        failures.push(`${label}: fence labels render at ${metrics.minFenceLabelPx.toFixed(1)}px, under 12px`);
      }

      // Open the collapsed context notes: the toggle once called a shadowed `render` and threw.
      const notesToggle = page.getByRole('button', { name: /context note/ }).first();
      if ((await notesToggle.count()) > 0) {
        await notesToggle.click();
        await page.waitForTimeout(100);
        if ((await notesToggle.getAttribute('aria-expanded')) !== 'true') {
          failures.push(`${label}: the context notes did not open`);
        }
      }

      if (metrics.scrollW > metrics.innerW) {
        failures.push(`${label}: horizontal overflow (${metrics.scrollW} > ${metrics.innerW})`);
      }
      if (!metrics.hasRoot || metrics.text < 20) {
        failures.push(`${label}: panel rendered nothing (text length ${metrics.text})`);
      }
      // Desktop only: the phone render is a responsive check for overflow, not the Jira viewport.
      if (viewport.name === 'jira-panel' || viewport.name === 'desktop') {
        if (metrics.fenceVisible === false) {
          failures.push(`${label}: Fence Line is below the fold, so the verdict is not the first thing seen`);
        }
        if (metrics.primaryVisible === false) {
          failures.push(`${label}: primary control is below the fold`);
        }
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
