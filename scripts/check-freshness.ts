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
const workspacePath = join(repoRoot, 'demo', 'workspace.json');
const samplePath = join(repoRoot, 'demo', 'panel-sample.json');

const beforeWorkspace = readFileSync(workspacePath, 'utf8');
const beforeSample = readFileSync(samplePath, 'utf8');

execFileSync(
  process.execPath,
  ['--no-deprecation', '--import', './scripts/resolve-ts.mjs', 'scripts/build-demo.ts'],
  { cwd: repoRoot, stdio: 'pipe' },
);

if (readFileSync(workspacePath, 'utf8') !== beforeWorkspace) {
  console.error('FAIL: demo/workspace.json was stale; the fresh build differs.');
  console.error('      Run `npm run build:demo` and commit the result.');
  process.exit(1);
}
if (readFileSync(samplePath, 'utf8') !== beforeSample) {
  console.error('FAIL: demo/panel-sample.json was stale.');
  process.exit(1);
}

const sample = JSON.parse(beforeSample) as {
  state: string;
  report: { verdict: string; counts: { active: number; failed: number } } | null;
  compiled: { invariants: unknown[] };
};

// The demo must open on a failing draft with a real rule set: that is the whole product claim.
if (sample.state !== 'checked' && sample.state !== 'sample') {
  console.error(`FAIL: demo panel state is '${sample.state}', expected a checked submission`);
  process.exit(1);
}
if (!sample.report || sample.report.verdict !== 'FAIL') {
  console.error('FAIL: the demo does not open on a failing submission');
  process.exit(1);
}
if (sample.compiled.invariants.length < 10) {
  console.error(`FAIL: only ${sample.compiled.invariants.length} invariants in the demo; too thin`);
  process.exit(1);
}

const workspace = JSON.parse(beforeWorkspace) as {
  drill: { violations: number; passed: boolean; detectionRate: number };
};

if (!workspace.drill.passed || workspace.drill.detectionRate !== 1) {
  console.error('FAIL: the committed demo contains a failing sabotage self-test');
  process.exit(1);
}

console.log(
  `demo current · panel state ${sample.state} · verdict ${sample.report.verdict} ` +
    `(${sample.report.counts.failed} fail / ${sample.compiled.invariants.length} rules) · ` +
    `${workspace.drill.violations} sabotage cases`,
);
