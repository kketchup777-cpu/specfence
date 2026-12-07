/**
 * CI gate: the open-source skill.md must be usable by a stranger and honest about limits.
 *
 * The MCP bonus track asks for an open-source skill file for third-party agents. A judge
 * reads it as documentation, so the gate checks the things a reader needs: the endpoint
 * shape, the admin toggle that is off by default, all four tools, and the failure rules.
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { lintManifest } from '../src/lint/manifest.ts';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const skill = readFileSync(join(repoRoot, 'skill.md'), 'utf8');
const manifestYaml = readFileSync(join(repoRoot, 'manifest.yml'), 'utf8');
const summary = lintManifest({ manifestYaml }).summary;

const requirements: { ok: boolean; detail: string }[] = [
  {
    ok: /^---\nname: specfence-gate\ndescription: .{50,}/m.test(skill),
    detail: 'frontmatter declares a name and a >=50 char description',
  },
  {
    ok: !/^---[\s\S]*?^---[\s\S]*?^---/m.test(skill.replace(/^---\n[\s\S]*?\n---\n/, '')),
    detail: 'only one frontmatter block',
  },
  {
    ok: skill.includes('https://mcp.atlassian.com/forge/<appId>'),
    detail: 'documents the MCP endpoint shape',
  },
  {
    ok: /Connected apps/.test(skill),
    detail: 'documents the admin toggle, which is off by default',
  },
  {
    ok: /OAuth 2\.1|OAuth/.test(skill),
    detail: 'documents the OAuth consent step',
  },
  {
    ok: ['claude', 'cursor', 'codex'].every((client) => skill.toLowerCase().includes(client)),
    detail: 'names the three clients the bonus track calls out',
  },
  {
    ok: summary.mcpTools.every((tool) => skill.includes(tool)),
    detail: `documents every MCP tool (${summary.mcpTools.join(', ')})`,
  },
  {
    ok: /falsePasses/.test(skill) && /false alarm|falseAlarms/i.test(skill),
    detail: 'documents the sabotage honesty check',
  },
  {
    ok: /Runs on Atlassian/.test(skill),
    detail: 'states the Runs on Atlassian property',
  },
  {
    ok: /does not read your repository|does not approve/i.test(skill),
    detail: 'states what the skill deliberately does not do',
  },
];

const failures = requirements.filter((r) => !r.ok);
for (const requirement of requirements) {
  console.log(`${requirement.ok ? 'ok  ' : 'MISS'} ${requirement.detail}`);
}

if (failures.length > 0) {
  console.error(`\nFAIL: ${failures.length} requirement(s) unmet in skill.md`);
  process.exit(1);
}
console.log(`\nOK: skill.md is a complete contract for ${summary.mcpTools.length} tools across 3 clients`);
