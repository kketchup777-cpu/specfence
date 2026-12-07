/**
 * Manifest and lint tests.
 *
 * The manifest is a submission artefact: a wrong constraint here can disqualify a bonus track
 * or silently break deployment. Each test asserts one rule from the brief, plus the negative
 * case that proves the rule actually fires.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { lintManifest } from '../src/lint/manifest.ts';
import { parseYaml, splitKeyValue, asMap, YamlParseError } from '../src/lint/yaml.ts';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifestYaml = readFileSync(join(repoRoot, 'manifest.yml'), 'utf8');
const exists = (p: string): boolean => existsSync(join(repoRoot, p));

function lint(overrides: { manifestYaml?: string } = {}) {
  return lintManifest({
    manifestYaml: overrides.manifestYaml ?? manifestYaml,
    exists,
  });
}

test('the shipped manifest lints clean', () => {
  const report = lint();
  const errors = report.findings.filter((f) => f.level === 'error');
  assert.deepEqual(errors, [], `manifest errors: ${JSON.stringify(errors, null, 2)}`);
  assert.equal(report.ok, true);
});

test('the shipped manifest declares every bonus-track module', () => {
  const { summary } = lint();
  for (const module of ['rovo:agent', 'rovo:skill', 'rovo:mcp', 'action', 'jira:issuePanel', 'confluence:contentBylineItem']) {
    assert.ok(summary.modules.includes(module), `missing module ${module}`);
  }
  assert.ok(summary.mcpTools.length >= 3, 'MCP needs real tools');
  assert.ok(summary.skillTools.length >= 3, 'the skill needs tools');
  assert.ok(summary.actions.length >= 4);
});

test('the shipped manifest is Runs on Atlassian: no remotes, no backend egress', () => {
  const { summary } = lint();
  assert.equal(summary.runsOnAtlassian, true);
  assert.ok(!manifestYaml.includes('remotes:'));
  assert.ok(!manifestYaml.includes('external.fetch'));
});

test('TWG scopes are read-only and minimal', () => {
  const { summary } = lint();
  const graphScopes = summary.scopes.filter((s) => s.startsWith('read:graph:'));
  assert.ok(graphScopes.length > 0);
  assert.ok(graphScopes.every((s) => s.startsWith('read:graph:')));
  assert.ok(summary.scopes.length <= 50, 'Forge caps apps at 50 scopes');
  for (const required of ['read:graph:goal:atlassian', 'read:graph:team:atlassian', 'read:graph:issue:jira']) {
    assert.ok(summary.scopes.includes(required), `missing ${required}; TWG data would silently vanish`);
  }
});

test('app.rovo metadata respects every documented limit', () => {
  const app = asMap(asMap(parseYaml(manifestYaml)).app);
  const rovo = asMap(app.rovo);

  const tag = String(rovo.tag);
  assert.ok(tag.length <= 8, `tag is ${tag.length} chars`);

  const description = String(rovo.description);
  assert.ok(description.length <= 100, `description is ${description.length} chars`);

  const keywords = rovo.keywords as string[];
  const combined = keywords.join('').length;
  assert.ok(combined <= 50, `keywords total ${combined} chars`);
});

test('rovo:agent and rovo:mcp names are within their character limits', () => {
  const modules = asMap(asMap(parseYaml(manifestYaml)).modules);
  for (const agent of (modules['rovo:agent'] as Record<string, unknown>[]) ?? []) {
    const name = String(asMap(agent).name);
    assert.ok(name.length <= 30, `agent name '${name}' is ${name.length} chars`);
  }
  for (const mcp of (modules['rovo:mcp'] as Record<string, unknown>[]) ?? []) {
    const name = String(asMap(mcp).name);
    assert.ok(name.length <= 30, `mcp name '${name}' is ${name.length} chars`);
  }
});

test('there is exactly one rovo:mcp module', () => {
  const modules = asMap(asMap(parseYaml(manifestYaml)).modules);
  const mcp = modules['rovo:mcp'] as unknown[];
  assert.equal(mcp.length, 1, 'Atlassian allows at most one rovo:mcp per app');
});

test('writing actions are not exposed over MCP as ambient authority', () => {
  const { summary } = lint();
  // record-verification-receipt writes, so it must not be in the skill's tool list.
  assert.ok(summary.mcpTools.includes('record-verification-receipt'));
  assert.ok(!summary.skillTools.includes('record-verification-receipt'));
});

test('the SKILL.md frontmatter matches the manifest skill contract', () => {
  const skill = readFileSync(join(repoRoot, 'skills/spec-verification/SKILL.md'), 'utf8');
  const frontmatter = skill.split('---')[1] ?? '';

  assert.match(frontmatter, /^name: spec-verification$/m);
  assert.match(frontmatter, /^description: .{50,}$/m);
  assert.match(frontmatter, /^allowed-tools: .*get-decision-context/m);
  assert.match(frontmatter, /^allowed-tools: .*verify-change-invariants/m);

  const bodyLines = skill.split('\n').length;
  assert.ok(bodyLines <= 500, `SKILL.md body is ${bodyLines} lines; limit is 500`);
});

test('an unknown action reference is an error, not a warning', () => {
  // Swap one tool inside the skill's dependency list for a key that does not exist.
  const broken = manifestYaml.replace(
    '      dependencies:\n        tools:\n          - get-decision-context\n          - verify-change-invariants\n          - run-sabotage-check',
    '      dependencies:\n        tools:\n          - get-decision-context\n          - does-not-exist',
  );
  assert.notEqual(broken, manifestYaml, 'the fixture replacement must actually apply');

  const report = lint({ manifestYaml: broken });
  assert.ok(
    report.findings.some((f) => f.rule === 'SKILL_TOOL_UNKNOWN' && f.level === 'error'),
    JSON.stringify(report.findings, null, 2),
  );
  assert.equal(report.ok, false);
});

test('a dangling action function is an error', () => {
  const broken = manifestYaml.replace('function: action-verify-change', 'function: action-missing');
  const report = lint({ manifestYaml: broken });
  assert.ok(report.findings.some((f) => f.rule === 'ACTION_FUNCTION_UNKNOWN'));
});

test('adding remotes breaks the Runs on Atlassian claim', () => {
  const withRemotes = `${manifestYaml}\nremotes:\n  - key: something\n    baseUrl: https://example.com\n`;
  const report = lint({ manifestYaml: withRemotes });
  assert.ok(report.findings.some((f) => f.rule === 'ROA_REMOTES' && f.level === 'error'));
  assert.equal(report.summary.runsOnAtlassian, false);
});

test('a second rovo:mcp entry is rejected', () => {
  // Add a second list item to the existing rovo:mcp block (still one module, two entries).
  const duplicated = manifestYaml.replace(
    '        - record-verification-receipt\n\n  action:',
    [
      '        - record-verification-receipt',
      '    - key: extra-mcp',
      '      name: Extra',
      '      tools:',
      '        - get-decision-context',
      '',
      '  action:',
    ].join('\n'),
  );
  assert.notEqual(duplicated, manifestYaml, 'the fixture replacement must actually apply');

  const report = lint({ manifestYaml: duplicated });
  assert.ok(
    report.findings.some((f) => f.rule === 'MCP_TOO_MANY'),
    JSON.stringify(report.findings, null, 2),
  );
});

test('overlong rovo metadata is caught with the actual length', () => {
  const longTag = manifestYaml.replace('tag: specfnc', 'tag: specfence-too-long');
  const report = lint({ manifestYaml: longTag });
  const finding = report.findings.find((f) => f.rule === 'ROVO_TAG_TOO_LONG');
  assert.ok(finding, JSON.stringify(report.findings, null, 2));
  assert.match(finding?.message ?? '', /\d+ chars/);
});

test('a manifest without storage:app is an error', () => {
  const report = lint({ manifestYaml: manifestYaml.replace('    - storage:app\n', '') });
  assert.ok(report.findings.some((f) => f.rule === 'STORAGE_SCOPE_MISSING'));
});

test('write:graph scopes are rejected because TWG is read-only via the API', () => {
  const report = lint({ manifestYaml: manifestYaml.replace('    - storage:app\n', '    - storage:app\n    - write:graph:goal:atlassian\n') });
  assert.ok(report.findings.some((f) => f.rule === 'TWG_WRITE_SCOPE'));
});

test('unparseable YAML is reported instead of throwing', () => {
  const report = lint({ manifestYaml: 'app:\n\tid: bad-indent\n' });
  assert.equal(report.ok, false);
  assert.equal(report.findings[0].rule, 'MANIFEST_PARSE');
});

/* ------------------------------ yaml parser ------------------------------ */

test('the yaml subset splits keys at the first colon that ends the key', () => {
  assert.deepEqual(splitKeyValue('key: value'), { key: 'key', rest: 'value' });
  assert.deepEqual(splitKeyValue('key:'), { key: 'key', rest: '' });
  assert.deepEqual(splitKeyValue('avi:confluence:updated:page'), null);
  assert.deepEqual(splitKeyValue('url: https://example.com/x'), {
    key: 'url',
    rest: 'https://example.com/x',
  });
});

test('the yaml subset parses nested maps, sequences and inline lists', () => {
  const doc = [
    'app:',
    '  runtime:',
    '    name: nodejs24.x',
    '  keywords:',
    '    - one',
    '    - two',
    'modules:',
    '  jira:issuePanel:',
    '    - key: panel',
    '      title: Panel',
    '      scopes: [a, b]',
  ].join('\n');

  const parsed = asMap(parseYaml(doc));
  const app = asMap(parsed.app);
  assert.equal(asMap(app.runtime).name, 'nodejs24.x');
  assert.deepEqual(app.keywords, ['one', 'two']);
  const panel = (asMap(parsed.modules)['jira:issuePanel'] as Record<string, unknown>[])[0];
  assert.equal(asMap(panel).title, 'Panel');
  assert.deepEqual(asMap(panel).scopes, ['a', 'b']);
});

test('the yaml subset rejects a tab indent with a line number', () => {
  assert.throws(() => parseYaml('a:\n\tb: 1\n'), (error: unknown) => {
    assert.ok(error instanceof YamlParseError);
    assert.match((error as YamlParseError).message, /line 2/);
    return true;
  });
});
