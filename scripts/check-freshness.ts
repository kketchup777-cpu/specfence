/**
 * CI gate: the committed demo payload must match a fresh build.
 *
 * The panel reads a committed JSON file so it works with no server and no network. That
 * convenience is only honest if the file cannot silently go stale: this gate recomputes the
 * payload and compares it byte for byte.
 */

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const payloadPath = join(repoRoot, 'src', 'ui', 'panel-data.json');
const before = readFileSync(payloadPath, 'utf8');

execFileSync(process.execPath, [join(repoRoot, 'scripts', 'build-demo.ts')], {
  cwd: repoRoot,
  stdio: 'pipe',
});

const after = readFileSync(payloadPath, 'utf8');
if (before !== after) {
  console.error('FAIL: src/ui/panel-data.json was stale; the fresh build differs.');
  console.error('      Run `npm run build:demo` and commit the result.');
  process.exit(1);
}

const payload = JSON.parse(after) as {
  report: { verdict: string; counts: { active: number; failed: number } };
  receipt: { hash: string };
  sabotage: { passed: boolean; detectionRate: number; violations: number };
};

if (!payload.sabotage.passed || payload.sabotage.detectionRate !== 1) {
  console.error('FAIL: the committed payload contains a failing sabotage self-test');
  process.exit(1);
}
if (payload.report.counts.active < 10) {
  console.error(`FAIL: only ${payload.report.counts.active} invariants in the demo; the demo is too thin`);
  process.exit(1);
}

console.log(
  `payload current · verdict ${payload.report.verdict} · ` +
    `${payload.report.counts.active} invariants · ${payload.sabotage.violations} sabotage cases · ` +
    `receipt ${payload.receipt.hash.slice(0, 12)}`,
);
