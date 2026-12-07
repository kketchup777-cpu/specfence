/**
 * CI gate: the shipped manifest must satisfy every brief constraint.
 * Exits non-zero on any error-level finding so `eval.sh` fails loudly.
 */

import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { lintManifest } from '../src/lint/manifest.ts';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifestYaml = readFileSync(join(repoRoot, 'manifest.yml'), 'utf8');
const report = lintManifest({
  manifestYaml,
  exists: (p: string) => existsSync(join(repoRoot, p)),
});

mkdirSync(join(repoRoot, 'demo'), { recursive: true });
writeFileSync(join(repoRoot, 'demo', 'manifest-lint.json'), `${JSON.stringify(report, null, 2)}\n`);

const errors = report.findings.filter((f) => f.level === 'error');
const warnings = report.findings.filter((f) => f.level === 'warning');

for (const finding of report.findings) {
  console.log(`${finding.level.toUpperCase()} ${finding.rule} ${finding.where}: ${finding.message}`);
}

console.log(
  `\nmodules: ${report.summary.modules.join(', ')}\n` +
    `actions: ${report.summary.actions.length} · mcp tools: ${report.summary.mcpTools.length} · ` +
    `skill tools: ${report.summary.skillTools.length} · scopes: ${report.summary.scopes.length}\n` +
    `runs on atlassian: ${report.summary.runsOnAtlassian}`,
);

if (errors.length > 0) {
  console.error(`\nFAIL: ${errors.length} manifest error(s), ${warnings.length} warning(s)`);
  process.exit(1);
}
if (!report.summary.runsOnAtlassian) {
  console.error('\nFAIL: the manifest is not eligible for Runs on Atlassian');
  process.exit(1);
}
console.log(`\nOK: manifest clean (${warnings.length} warning(s))`);
