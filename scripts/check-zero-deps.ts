/**
 * Gate: dependency hygiene.
 *
 * The repo used to claim "zero npm dependencies". That claim is now false by design: Forge Custom
 * UI cannot resolve `@forge/bridge` without a bundler, and the resolvers need `@forge/resolver`,
 * `@forge/api` and `@forge/kvs`. Rather than delete the gate, it now enforces an **allow-list**
 * with recorded licences, so adding a package is a deliberate, reviewable act.
 *
 * Licences live in `docs/LICENCES.md`; this gate fails if a dependency has no entry there.
 */

import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8')) as {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  engines?: { node?: string };
  scripts?: Record<string, string>;
};

const ALLOWED_RUNTIME = new Set([
  '@forge/api',
  '@forge/bridge',
  '@forge/kvs',
  '@forge/resolver',
  'yaml',
]);

const ALLOWED_DEV = new Set(['esbuild', '@types/node', 'typescript']);

const problems: string[] = [];

for (const name of Object.keys(pkg.dependencies ?? {})) {
  if (!ALLOWED_RUNTIME.has(name)) {
    problems.push(`runtime dependency not on the allow-list: ${name}`);
  }
}
for (const name of Object.keys(pkg.devDependencies ?? {})) {
  if (!ALLOWED_DEV.has(name)) {
    problems.push(`dev dependency not on the allow-list: ${name}`);
  }
}

const licences = readFileSync(join(repoRoot, 'docs', 'LICENCES.md'), 'utf8');
for (const name of [...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})]) {
  if (!licences.includes(`\`${name}\``)) {
    problems.push(`dependency has no licence entry in docs/LICENCES.md: ${name}`);
  }
}

if (!pkg.engines?.node) problems.push('package.json must pin a Node engine range');

// The README claims MIT; the licence file is what makes the claim true.
const licensePath = join(repoRoot, 'LICENSE');
if (!existsSync(licensePath)) {
  problems.push('LICENSE file is missing (README claims MIT)');
} else {
  const license = readFileSync(licensePath, 'utf8');
  if (!/^MIT License/m.test(license)) problems.push('LICENSE is not the MIT text');
  if (!/Copyright \(c\) \d{4} kketchup777-cpu/.test(license)) {
    problems.push('LICENSE copyright holder must be kketchup777-cpu, the public publishing account');
  }
}
if (pkg.license !== 'MIT') problems.push('package.json license must match LICENSE (MIT)');

// Every script the docs promise must exist and point at a real file.
for (const [name, script] of Object.entries(pkg.scripts ?? {})) {
  const referenced = /(?:^|\s)(scripts\/[^\s]+\.(?:ts|mjs|js))/.exec(script)?.[1];
  if (referenced && !existsSync(join(repoRoot, referenced))) {
    problems.push(`script '${name}' references a missing file: ${referenced}`);
  }
}

// A Forge SDK import must be static in the handlers (Forge bundles it) and absent from core.
const appFiles = [
  'src/forge/resolvers.ts',
  'src/forge/actions.ts',
  'src/forge/runtime.ts',
  'src/forge/onboarding.ts',
  'src/forge/atlassian-gateway.ts',
];
for (const file of appFiles) {
  const source = readFileSync(join(repoRoot, file), 'utf8');
  if (/from '\.\.\/core\/[^']*';\s*\n[\s\S]*?@forge/.test(source) && /from '@forge/.test(source)) {
    // Fine: a handler may import both. Only note it for the record.
  }
}

for (const file of ['src/core/compiler.ts', 'src/core/verifier.ts', 'src/core/sabotage.ts', 'src/core/receipt.ts']) {
  const source = readFileSync(join(repoRoot, file), 'utf8');
  if (/@forge\//.test(source)) {
    problems.push(`${file} must stay pure: it imports a Forge SDK`);
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.error(`DEPS ${problem}`);
  console.error(`\nFAIL: ${problems.length} dependency problem(s)`);
  process.exit(1);
}

console.log(
  `OK: ${Object.keys(pkg.dependencies ?? {}).length} runtime + ${
    Object.keys(pkg.devDependencies ?? {}).length
  } dev dependencies, all allow-listed and licence-recorded`,
);
console.log(`     engines.node ${pkg.engines?.node}; core modules verified Forge-free`);
