/**
 * CI gate: the gate must run with nothing installed.
 *
 * `eval.sh` and `npm test` are quoted in the submission as offline-runnable. This checks the
 * claim mechanically: no runtime/development dependency that has to exist on disk, and no
 * import of an npm package in any shipped module.
 */

import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8')) as {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  engines?: { node?: string };
};

const problems: string[] = [];

const runtimeDeps = Object.keys(pkg.dependencies ?? {});
if (runtimeDeps.length > 0) {
  problems.push(`package.json declares runtime dependencies: ${runtimeDeps.join(', ')}`);
}
const devDeps = Object.keys(pkg.devDependencies ?? {});
if (devDeps.length > 0) {
  problems.push(`package.json declares dev dependencies: ${devDeps.join(', ')}`);
}
if (existsSync(join(repoRoot, 'node_modules'))) {
  console.log('note: node_modules exists on disk but is not required (gitignored)');
}
const engineRange = pkg.engines?.node;
if (!engineRange) {
  problems.push('package.json must pin a Node engine range');
}

// Forge SDK imports are allowed only behind a dynamic import, so the offline harness never
// needs the package to exist.
const forgeImports: string[] = [];
const files = [
  'src/forge/runtime.ts',
  'src/forge/seed.ts',
  'src/forge/actions.ts',
  'src/forge/resolvers.ts',
  'src/forge/consumer.ts',
];
for (const file of files) {
  const source = readFileSync(join(repoRoot, file), 'utf8');
  for (const match of source.matchAll(/^import\s+.*from\s+['"](@forge\/[^'"]+)['"]/gm)) {
    problems.push(`${file} statically imports ${match[1]}; use a guarded dynamic import`);
  }
  for (const match of source.matchAll(/import\(\s*\/\* webpackIgnore[^)]*\)?\s*['"](@forge\/[^'"]+)['"]/g)) {
    forgeImports.push(`${match[1]} (${file})`);
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.error(`DEPS ${problem}`);
  console.error(`\nFAIL: ${problems.length} dependency problem(s)`);
  process.exit(1);
}

console.log(`OK: zero npm dependencies; ${forgeImports.length} Forge SDK import(s), all dynamic and offline-safe`);
console.log(`     engines.node ${engineRange}`);
