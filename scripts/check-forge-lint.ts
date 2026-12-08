/**
 * Gate: the real `forge lint` must pass.
 *
 * The offline manifest linter encodes what we *believe* Forge requires. `forge lint` is what
 * Forge actually requires, and the two disagreed: the offline gate reported "0 errors" while
 * `forge lint` reported 9, including seven function handlers that could never resolve. A gate
 * that only checks our own assumptions is theatre, so this runs the real tool.
 *
 * Skipped — loudly, with the reason — only when the Forge CLI is absent, so a machine without
 * credentials still gets a meaningful `./eval.sh`.
 */

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * The Forge CLI warns that it supports Node 22/24 only, and on Node 26 its file resolution can
 * misreport handler paths. If a supported runtime is installed locally, use it so the gate
 * measures the app rather than the CLI's Node warning path.
 */
function forgeNodeBin(): string | null {
  const candidates = ['/opt/homebrew/opt/node@24/bin', '/opt/homebrew/opt/node@22/bin'];
  for (const dir of candidates) {
    if (existsSync(join(dir, 'node'))) return dir;
  }
  return null;
}

function findForge(): string | null {
  const candidates = [
    process.env.FORGE_BIN,
    '/opt/homebrew/bin/forge',
    '/usr/local/bin/forge',
  ].filter((c): c is string => typeof c === 'string');
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  try {
    const which = execFileSync('which', ['forge'], { encoding: 'utf8' }).trim();
    return which || null;
  } catch {
    return null;
  }
}

const forge = findForge();
if (!forge) {
  console.log('SKIP: forge CLI not installed — `eval.sh` cannot verify the platform schema.');
  console.log('      Install it with `npm install -g @forge/cli`, then re-run to gate on it.');
  process.exit(0);
}

const nodeBin = forgeNodeBin();
const env = { ...process.env };
if (nodeBin) {
  env.PATH = `${nodeBin}:${env.PATH ?? ''}`;
}

/**
 * `forge lint` exits non-zero when it reports an `approval` as well as an error, so the exit
 * status alone cannot be trusted. Capture the output either way and decide from the counts.
 */
let output = '';
try {
  output = execFileSync(forge, ['lint'], {
    cwd: repoRoot,
    encoding: 'utf8',
    env,
    stdio: 'pipe',
  });
} catch (error) {
  const failure = error as { stdout?: string; stderr?: string; status?: number };
  const text = `${failure.stdout ?? ''}${failure.stderr ?? ''}`;
  // Distinguish "the app is wrong" from "the CLI cannot run here".
  if (/not logged in|ENOENT|EACCES|Cannot find module/i.test(text)) {
    console.log('SKIP: forge CLI is present but cannot run here (login or install problem).');
    console.log(text.split('\n').slice(0, 4).join('\n'));
    process.exit(0);
  }
  output = text;
  if (!/issues? \(|No issues found/.test(text)) {
    console.error(text.trim().split('\n').slice(-25).join('\n'));
    console.error('\nFAIL: `forge lint` failed to produce a report');
    process.exit(1);
  }
}

/**
 * `forge lint` distinguishes three severities: `error`, `warning`, and `approval`.
 * An `approval` is a platform confirmation (for example "this deploy triggers a major version
 * upgrade because scopes changed") — it is not a defect, and failing a build on it would train
 * us to ignore the gate. Only `error` (and, since warnings are fixable, warnings) fail here.
 */
const summary = /([⚠X])\s+(\d+) issues? \(([^)]+)\)/.exec(output);
const clean = /No issues found/.test(output);
const counts = summary?.[3] ?? '';

if (clean) {
  console.log('OK: forge lint reports no issues');
  if (nodeBin) console.log(`     (ran with ${nodeBin}/node on PATH for CLI compatibility)`);
  process.exit(0);
}

const errors = Number(/(\d+) errors?/.exec(counts)?.[1] ?? '1');
const warnings = Number(/(\d+) warnings?/.exec(counts)?.[1] ?? '0');
const approvals = Number(/(\d+) approvals?/.exec(counts)?.[1] ?? '0');

if (errors > 0 || warnings > 0) {
  console.error(output.trim().split('\n').slice(-25).join('\n'));
  console.error(`\nFAIL: forge lint reported ${errors} error(s) and ${warnings} warning(s)`);
  process.exit(1);
}

console.log(`OK: forge lint reports 0 errors, 0 warnings (${approvals} benign approval notice)`);
if (nodeBin) console.log(`     (ran with ${nodeBin}/node on PATH for CLI compatibility)`);
