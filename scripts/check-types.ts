/**
 * Optional type check.
 *
 * `typescript` is a declared devDependency, so `tsc` is normally present and this gate runs for
 * real. When it is genuinely unavailable (a stripped install) the gate prints `SKIP:` and
 * `eval.sh` counts that as skipped rather than as a pass, because an unrun type check is not
 * evidence of type safety.
 *
 * Native Node type stripping only erases annotations — it does not check them — so this is the
 * only thing that catches a genuine type error before Forge's bundler does.
 */

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

if (process.env.TSC_BIN && !existsSync(process.env.TSC_BIN)) {
  console.log(`SKIP: TSC_BIN points at ${process.env.TSC_BIN}, which does not exist`);
  process.exit(0);
}

const candidates = [
  process.env.TSC_BIN,
  join(repoRoot, 'node_modules', '.bin', 'tsc'),
].filter((c): c is string => typeof c === 'string');

const tsc = candidates.find((candidate) => existsSync(candidate));

if (!tsc) {
  // TypeScript is deliberately not vendored; `eval.sh` reports SKIP rather than a false PASS.
  console.log('SKIP: no TypeScript compiler found (install `typescript` or set TSC_BIN)');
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
