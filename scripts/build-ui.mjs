/**
 * Bundles the Custom UI resources with @forge/bridge inlined.
 *
 * Forge Custom UI cannot resolve bare module specifiers at runtime: the docs are explicit that
 * `@forge/bridge` must be imported through a bundler. This produces the two resources the
 * manifest names (`build/ui` and `build/byline`), copies the static assets, and refuses to emit
 * a bundle that still contains any reference to the old static-payload path, which used to make
 * every issue render the same demo fixture.
 */

import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const uiSource = join(repoRoot, 'src', 'ui');
const outUi = join(repoRoot, 'build', 'ui');
const outByline = join(repoRoot, 'build', 'byline');

function assertNoStaticPayload(path) {
  const code = readFileSync(path, 'utf8');
  const offenders = ['__SPECFENCE_PAYLOAD__', 'panel-data.json'];
  for (const needle of offenders) {
    if (code.includes(needle)) {
      throw new Error(
        `${basename(path)} still references ${needle}; the panel must load data through @forge/bridge invoke().`,
      );
    }
  }
}

/**
 * Keeps a readable copy of the shim next to the demo bundle.
 *
 * The bundle has the shim inlined; this file exists so a reviewer can read the transport the
 * demo uses without opening a minified bundle, and so `tests/resolvers.test.ts` can assert the
 * demo never reaches for Forge.
 */
function writeDemoShim(target) {
  cpSync(join(uiSource, 'demo-bridge.js'), join(target, 'demo-shim.js'));
}

/**
 * Aliases `@forge/bridge` to the demo shim with an esbuild plugin.
 *
 * An earlier version marked the import external and rewrote the emitted specifier, which is
 * fragile: minifier/bundler output changes shape and the rewritten import can end up pointing at
 * a file the browser cannot resolve. An alias resolves the module at build time, so the demo
 * bundle is self-contained and identical in structure to the deployed one.
 */
const demoBridgeAlias = {
  name: 'demo-bridge-alias',
  setup(build) {
    build.onResolve({ filter: /^@forge\/bridge$/ }, () => ({
      path: join(repoRoot, 'src', 'ui', 'demo-bridge.js'),
    }));
  },
};

async function bundle(entry, outdir, { demo }) {
  rmSync(outdir, { recursive: true, force: true });
  mkdirSync(outdir, { recursive: true });

  await build({
    entryPoints: [entry],
    outfile: join(outdir, 'app.js'),
    bundle: true,
    format: 'esm',
    target: ['es2020'],
    // `@forge/bridge` is bundled in for the deployed app (Forge Custom UI has no resolver).
    platform: 'browser',
    minify: false,
    sourcemap: false,
    logLevel: 'warning',
    // The demo build resolves `@forge/bridge` to the local shim instead of the SDK.
    plugins: demo ? [demoBridgeAlias] : [],
  });

  assertNoStaticPayload(join(outdir, 'app.js'));

  if (demo) {
    // The alias inlines the shim, so the bundle must contain its endpoint and no SDK import.
    const code = readFileSync(join(outdir, 'app.js'), 'utf8');
    if (!code.includes('/__resolver/')) {
      throw new Error('demo bundle did not resolve @forge/bridge to the demo shim');
    }
    if (/from\s*["']@forge\/bridge["']/.test(code)) {
      throw new Error('demo bundle still imports @forge/bridge; it cannot run without a site');
    }
    writeDemoShim(outdir);
  }

  for (const asset of ['app.css', 'icon.svg']) {
    const from = join(uiSource, asset);
    if (existsSync(from)) cpSync(from, join(outdir, asset));
  }
}

async function main() {
  const demo = process.argv.includes('--demo');

  // Deployed panel.
  await bundle(join(uiSource, 'app.js'), outUi, { demo: false });
  writeFileSync(
    join(outUi, 'index.html'),
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>SpecFence</title>
    <meta name="description" content="SpecFence checks a change on this Jira issue against the rules compiled from its linked Confluence decision records, issues and goals." />
    <link rel="stylesheet" href="app.css" />
  </head>
  <body>
    <h1 class="sf-sr-only">SpecFence: rules and verdict for this issue</h1>
    <div id="root"><p class="sf-boot">Loading SpecFence…</p></div>
    <script type="module" src="app.js"></script>
  </body>
</html>
`,
    'utf8',
  );

  // Confluence byline has its own resource and its own entry point (DESIGN.md §7).
  await bundle(
    join(uiSource, 'byline.js'),
    outByline,
    { demo: false },
  );
  writeFileSync(
    join(outByline, 'index.html'),
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>SpecFence rules</title>
    <meta name="description" content="The SpecFence rules this Confluence page defines, and where the governed issue's other rules come from." />
    <link rel="stylesheet" href="app.css" />
  </head>
  <body class="sf-byline-doc">
    <h1 class="sf-sr-only">SpecFence rules on this page</h1>
    <div id="root"><p class="sf-boot">Reading the rules on this page…</p></div>
    <script type="module" src="app.js"></script>
  </body>
</html>
`,
    'utf8',
  );

  // Demo bundles for offline review, in a separate directory so they can never be deployed.
  await bundle(join(uiSource, 'app.js'), join(repoRoot, 'demo', 'ui'), { demo: true });
  cpSync(join(outUi, 'index.html'), join(repoRoot, 'demo', 'ui', 'index.html'));
  // The byline popup, served by the same demo server at /byline/?page=<id>.
  await bundle(join(uiSource, 'byline.js'), join(repoRoot, 'demo', 'ui', 'byline'), { demo: true });
  cpSync(join(outByline, 'index.html'), join(repoRoot, 'demo', 'ui', 'byline', 'index.html'));

  const bytes = (p) => `${(readFileSync(p).length / 1024).toFixed(1)}KB`;
  console.log(`build/ui/app.js      ${bytes(join(outUi, 'app.js'))} (bridge bundled)`);
  console.log(`build/byline/app.js  ${bytes(join(outByline, 'app.js'))}`);
  console.log(`demo/ui/app.js       ${bytes(join(repoRoot, 'demo', 'ui', 'app.js'))} (bridge -> demo-shim)`);
  console.log(`demo/ui/byline/app.js ${bytes(join(repoRoot, 'demo', 'ui', 'byline', 'app.js'))} (bridge -> demo-shim)`);
}

main().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});
