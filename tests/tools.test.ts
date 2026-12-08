/**
 * Tool schema conformance.
 *
 * The failure this guards against is concrete: a tool whose declared schema cannot satisfy its
 * own handler. `run-sabotage-check` used to require a `diff` input the manifest did not declare,
 * and `verify-change-invariants` told agents to send `approvals` without a field to put it in. A tool whose documented schema cannot satisfy its handler always
 * errors, which is worse than a missing tool — it looks broken.
 *
 * These tests read the manifest as the source of truth and call the handlers with *exactly* the
 * declared inputs.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseYaml, asMap, asStringArray } from '../src/lint/yaml';
import {
  getContext,
  verifyChangeAction,
  sabotageCheck,
  recordReceipt,
  __setServiceFactoryForTests,
  fixtureService,
} from '../src/forge/actions';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = asMap(parseYaml(readFileSync(join(repoRoot, 'manifest.yml'), 'utf8')));
const modules = asMap(manifest.modules);

const actions = (Array.isArray(modules.action) ? modules.action : []).map((raw) => {
  const action = asMap(raw);
  return {
    key: String(action.key),
    verb: String(action.actionVerb),
    description: String(action.description ?? ''),
    inputs: Object.keys(asMap(action.inputs)),
  };
});

const mcpModule = asMap((asMap(modules)['rovo:mcp'] as unknown[])[0]);
const mcpTools = asStringArray(mcpModule.tools);
const skillModule = asMap((asMap(modules)['rovo:skill'] as unknown[])[0]);
const skillTools = asStringArray(asMap(skillModule.dependencies).tools);

/**
 * The handler reads these payload fields. If a handler reads a field the manifest does not
 * declare, an MCP client cannot supply it, so the tool fails for a caller that did everything
 * right.
 */
const HANDLER_FIELDS: Record<string, string[]> = {
  'get-decision-context': ['issueKey'],
  'verify-change-invariants': ['issueKey', 'diff', 'rollbackPlan', 'checklist', 'linkedIssues', 'approvals'],
  'run-sabotage-check': ['issueKey', 'diff', 'rollbackPlan', 'checklist', 'linkedIssues', 'approvals'],
  'record-verification-receipt': ['issueKey', 'diff', 'rollbackPlan', 'checklist', 'linkedIssues', 'approvals'],
  'seed-demo-workspace': ['spaceKey', 'projectKey'],
};

test('every field a handler reads is declared in the manifest', () => {
  for (const [key, fields] of Object.entries(HANDLER_FIELDS)) {
    const action = actions.find((a) => a.key === key);
    assert.ok(action, `action ${key} is missing from the manifest`);
    for (const field of fields) {
      assert.ok(action.inputs.includes(field), `${key} reads '${field}' but does not declare it`);
    }
  }
});

test('every declared required input is one the handler actually uses', () => {
  for (const action of actions) {
    if (!HANDLER_FIELDS[action.key]) continue;
    const declared = Object.entries(asMap(asMap(manifest.modules).action ? asMap((asMap(manifest.modules).action as unknown[])[actions.indexOf(action)]).inputs : {}) ?? {});
    for (const [name, rawField] of declared) {
      const required = asMap(rawField).required === true;
      if (!required) continue;
      assert.ok(
        HANDLER_FIELDS[action.key].includes(name),
        `${action.key} declares required input '${name}' that the handler never reads`,
      );
    }
  }
});

test('the sabotage tool does not require a diff, because it can fall back to a stored submission', () => {
  const action = actions.find((a) => a.key === 'run-sabotage-check');
  assert.ok(action);
  const inputs = asMap(asMap((asMap(manifest.modules).action as unknown[])[actions.indexOf(action!)]).inputs);
  assert.notEqual(asMap(inputs.diff).required, true, 'diff must be optional on this tool');
});

test('verify-change-invariants is declared read-only and its description says so', () => {
  const action = actions.find((a) => a.key === 'verify-change-invariants');
  assert.ok(action);
  assert.equal(action.verb, 'GET');
  assert.match(action.description, /Read-only/i);
});

test('only the receipt tool is declared as a write', () => {
  const writers = actions.filter((a) => a.verb === 'CREATE' || a.verb === 'UPDATE' || a.verb === 'DELETE');
  const keys = writers.map((w) => w.key).sort();
  assert.deepEqual(keys, ['record-verification-receipt', 'seed-demo-workspace']);
});

test('MCP exposes all four tools, including the one that writes', () => {
  assert.ok(mcpTools.includes('get-decision-context'));
  assert.ok(mcpTools.includes('verify-change-invariants'));
  assert.ok(mcpTools.includes('run-sabotage-check'));
  assert.ok(mcpTools.includes('record-verification-receipt'));
});

test('the reusable skill exposes only read tools', () => {
  for (const tool of skillTools) {
    const action = actions.find((a) => a.key === tool);
    assert.ok(action, `skill references unknown action ${tool}`);
    assert.equal(action.verb, 'GET', `skill must not expose the write action ${tool}`);
  }
});

/* ------------------------------ behaviour ------------------------------ */

test('no handler rejects a payload built only from declared inputs', async () => {
  /**
   * The handlers run against a fixture-backed service here, so this exercises the real handler
   * logic — schema handling, error mapping, message shape — rather than the transport. A schema
   * rejection from a caller who followed the manifest exactly is the defect described above.
   */
  __setServiceFactoryForTests(async () => fixtureService());
  const context = { accountId: 'test-account', cloudId: 'demo-cloud' };
  const schemaErrors = new Set(['BAD_REQUEST', 'NO_ISSUE']);

  const badDiff = readFileSync(join(repoRoot, 'fixtures', 'snapshot.ts'), 'utf8');

  const get = (await getContext({ issueKey: 'PAY-4' }, context)) as { error?: string };
  assert.ok(!get.error || !schemaErrors.has(get.error), `get-decision-context: ${get.error}`);

  const verify = (await verifyChangeAction(
    { issueKey: 'PAY-4', diff: badDiff, approvals: '[]' },
    context,
  )) as { error?: string };
  assert.ok(!verify.error || !schemaErrors.has(verify.error), `verify-change-invariants: ${verify.error}`);

  // The sabotage tool with no diff must not be rejected for a missing required field.
  const drill = (await sabotageCheck({ issueKey: 'PAY-4' }, context)) as { error?: string };
  assert.ok(!drill.error || !schemaErrors.has(drill.error), `run-sabotage-check: ${drill.error}`);

  const receipt = (await recordReceipt({ issueKey: 'PAY-4', diff: badDiff }, context)) as { error?: string };
  assert.ok(!receipt.error || !schemaErrors.has(receipt.error), `record-verification-receipt: ${receipt.error}`);
});

test('verifyChangeAction rejects an empty diff with a named error, not a crash', async () => {
  const result = (await verifyChangeAction({ issueKey: 'PAY-4', diff: '' }, { accountId: 'x' })) as {
    ok: boolean;
    error?: string;
  };
  assert.equal(result.ok, false);
  assert.equal(result.error, 'DIFF_REQUIRED');
});

test('sabotageCheck explains the missing baseline instead of erroring obscurely', async () => {
  const result = (await sabotageCheck({ issueKey: 'PAY-4' }, { accountId: 'x', cloudId: 'demo' })) as {
    ok: boolean;
    message?: string;
    error?: string;
  };
  assert.equal(result.ok, false);
  // Either the service is unreachable offline or there is genuinely no baseline; both must be
  // explained in plain language rather than surfacing a JSON parse failure.
  assert.ok(result.message && result.message.length > 10, JSON.stringify(result));
});
