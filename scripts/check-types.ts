/**
 * Optional type check.
 *
 * The repo deliberately has zero dependencies, so `tsc` is not vendored. When a TypeScript
 * compiler is available (locally or in CI) this runs a full strict type check; otherwise it
 * reports that the check was skipped rather than pretending it passed.
 *
 * Native Node type stripping only erases annotations — it does not check them — so this is the
 * only thing that catches a genuine type error before Forge's bundler does.
 */

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

const candidates = [
  process.env.TSC_BIN,
  join(repoRoot, 'node_modules', '.bin', 'tsc'),
  '/tmp/tscheck/node_modules/.bin/tsc',
].filter((c): c is string => typeof c === 'string');

const tsc = candidates.find((candidate) => existsSync(candidate));

if (!tsc) {
  console.log('skip: no TypeScript compiler found; set TSC_BIN to enable the strict type gate');
  console.log('      npm install --no-save typescript@5 @types/node   # then TSC_BIN=./node_modules/.bin/tsc');
  process.exit(0);
}

// Resolve `@types/node` next to the compiler that was found, not next to this repo.
const typeRoot = join(dirname(dirname(tsc)), '@types');
const args = ['-p', 'tsconfig.json'];
if (existsSync(join(typeRoot, 'node'))) {
  args.push('--typeRoots', typeRoot);
}

try {
  execFileSync(tsc, args, { cwd: repoRoot, stdio: 'pipe' });
  console.log(`OK: strict type check clean (${tsc})`);
} catch (error) {
  const output = (error as { stdout?: Buffer; stderr?: Buffer }).stdout?.toString() ?? '';
  const errOutput = (error as { stderr?: Buffer }).stderr?.toString() ?? '';
  console.error(`${output}${errOutput}`.trim());
  console.error('\nFAIL: type errors above');
  process.exit(1);
}
