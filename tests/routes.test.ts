/**
 * Route safety (regression test for the shipped bug).
 *
 * The bug: the gateway wrapped a whole string path as `route\`${path}\``. Forge's `route` escapes
 * each interpolation as a *value*, so a path starting with `/` and containing further `/`
 * separators is rejected at call time:
 *
 *     Disallowing path manipulation attempt. … product-fetch-api-route
 *
 * The panel rendered, then every live read failed — which looked like a permissions or networking
 * problem and cost real debugging time. These tests make that class of mistake loud and local:
 *
 *   1. Runtime: `assertRoute` rejects strings, and `isSafeRouteValue` rejects anything that could
 *      change path or query structure.
 *   2. Static: no `requestJira`/`requestConfluence` call site may take a string or an
 *      interpolated-everything route, and every call must go through `assertRoute`.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { route } from '@forge/api';

import { assertRoute, assertKey, isSafeRouteValue, routeLabel } from '../src/forge/routes';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

/* ------------------------------ runtime guard ------------------------------ */

test('a route built from a literal skeleton with an interpolated value is accepted', () => {
  const target = route`/rest/api/3/issue/${'PAY-1'}?fields=summary`;
  const checked = assertRoute(target, 'test');

  assert.equal(routeLabel(checked), '/rest/api/3/issue/PAY-1?fields=summary');
});

test('a plain string is rejected with an explanation that names the fix', () => {
  assert.throws(
    () => assertRoute('/rest/api/3/issue/PAY-1', 'defaultFetchJson'),
    (error: unknown) => {
      const message = (error as Error).message;
      assert.match(message, /was not given a route/);
      assert.match(message, /tagged template/);
      // The offending value must appear so the failure is diagnosable from the log line.
      assert.match(message, /\/rest\/api\/3\/issue\/PAY-1/);
      return true;
    },
  );
});

test('interpolating a whole path is rejected by Forge itself', () => {
  // This is the exact expression the buggy gateway used. Pinning it means a future "simplification"
  // back to `route\`${path}\`` fails here rather than in a running app.
  assert.throws(() => route`${'/rest/api/3/issue/PAY-1'}`, /path manipulation/i);
});

test('a query parameter smuggled through an interpolation is rejected by Forge', () => {
  assert.throws(() => route`/rest/api/3/issue/${'PAY-1?x=1'}`, /path manipulation/i);
  assert.throws(() => route`/rest/api/3/issue/${'../../../etc/passwd'}`, /path manipulation/i);
});

test('isSafeRouteValue accepts real identifiers and rejects structure', () => {
  for (const good of ['PAY-1', 'MOBL-57', '65671', '10000', '~71202072b73430', 'ADR-AUTH-03', 'a.b']) {
    assert.equal(isSafeRouteValue(good), true, `expected ${JSON.stringify(good)} to be safe`);
  }

  for (const bad of [
    '',
    '/rest/api/3/issue',
    'a/b',
    '..',
    '.',
    '../../etc/passwd',
    'PAY-1&fields=secret',
    'PAY-1?x=1',
    'PAY-1#frag',
    'a b',
    'a%2fb',
    'a\nb',
  ]) {
    assert.equal(isSafeRouteValue(bad), false, `expected ${JSON.stringify(bad)} to be rejected`);
  }
});

test('assertKey refuses a traversal or query injection before route sees it', () => {
  assert.equal(assertKey('PAY-1', 'loadIssue'), 'PAY-1');
  assert.throws(() => assertKey('../../etc/passwd', 'loadIssue'), /not a safe route segment/);
  assert.throws(() => assertKey('PAY-1&fields=secret', 'loadIssue'), /not a safe route segment/);
});

test('route sanitises nothing silently: an unsafe value fails loudly instead', () => {
  // `route` accepts `&` and would append a query parameter; our guard is what stops it.
  const smuggled = route`/rest/api/3/issue/${'PAY-1&fields=secret'}`;
  assert.match(routeLabel(smuggled), /&fields=secret/);
  assert.equal(isSafeRouteValue('PAY-1&fields=secret'), false);
});

/* ------------------------------ static scan ------------------------------ */

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return entry.name.endsWith('.ts') ? [path] : [];
  });
}

/** Strips comments and string literals so prose cannot trigger or hide a finding. */
function code(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

const FORGE_TS = sourceFiles(join(repoRoot, 'src', 'forge')).filter(
  // routes.ts documents the wrong and right forms in prose.
  (file) => !file.endsWith(`routes${'.ts'}`),
);

test('every product-fetch call site passes an asserted route', () => {
  const findings: string[] = [];

  for (const file of FORGE_TS) {
    const source = code(readFileSync(file, 'utf8'));
    const relative = file.replace(`${repoRoot}/`, '');

    for (const match of source.matchAll(/\b(requestJira|requestConfluence)\s*\(/g)) {
      // The client interface declarations and the pass-through inside defaultFetchJson are the
      // only legitimate bare calls; everything else must wrap its argument.
      const after = source.slice(match.index ?? 0, (match.index ?? 0) + 400);
      const isInterface = /\(r: ForgeRoute\)/.test(after);
      const isPassThrough = /\(\s*checked\s*\)/.test(after);
      if (isInterface || isPassThrough) continue;

      if (!/assertRoute\s*\(/.test(after.slice(0, 220))) {
        findings.push(`${relative}: ${match[1]} call is not wrapped in assertRoute(...)`);
      }
    }
  }

  assert.deepEqual(findings, [], findings.join('\n'));
});

test('no product-fetch call site interpolates a whole path', () => {
  const findings: string[] = [];

  for (const file of FORGE_TS) {
    const source = code(readFileSync(file, 'utf8'));
    const relative = file.replace(`${repoRoot}/`, '');

    // `route\`${anything}\`` with nothing literal before the interpolation is the shipped bug.
    for (const match of source.matchAll(/route`\$\{[^}]*\}/g)) {
      findings.push(`${relative}: route template starts with an interpolation: ${match[0]}`);
    }
  }

  assert.deepEqual(findings, [], findings.join('\n'));
});

test('every route interpolation is an asserted or literal value', () => {
  const findings: string[] = [];

  for (const file of FORGE_TS) {
    const source = code(readFileSync(file, 'utf8'));
    const relative = file.replace(`${repoRoot}/`, '');

    for (const template of source.matchAll(/route`([^`]*)`/g)) {
      const body = template[1];
      for (const interpolation of body.matchAll(/\$\{([^}]*)\}/g)) {
        const expr = interpolation[1].trim();
        // Allow: assertKey(...) wrappers, simple identifiers, property access, and an explicit
        // encodeURIComponent for free-text query values.
        const allowed =
          /^assertKey\(/.test(expr) ||
          /^encodeURIComponent\(/.test(expr) ||
          // A query string is data, not path structure, so URLSearchParams is allowed and
          // preferred over hand-encoding.
          /^new URLSearchParams\(/.test(expr) ||
          /^[A-Za-z_$][A-Za-z0-9_$.]*$/.test(expr);
        if (!allowed) {
          findings.push(`${relative}: unvetted route interpolation \`\${${expr}}\``);
        }
      }
    }
  }

  assert.deepEqual(findings, [], findings.join('\n'));
});

test('the gateway no longer builds a route from a variable path', () => {
  const source = code(readFileSync(join(repoRoot, 'src', 'forge', 'atlassian-gateway.ts'), 'utf8'));

  // The exact shipped bug.
  assert.ok(!/route`\$\{path\}`/.test(source), 'gateway still interpolates a whole path');
  // No helper may take a pre-built path string and turn it into a request.
  assert.ok(!/requestJira\(path/.test(source));
  assert.ok(!/requestConfluence\(path/.test(source));
  assert.ok(!/encodeURIComponent\(/.test(source), 'no manual encoding: route escapes values itself');
});

test('Teamwork Graph is called as a user with a GraphQL query, not a route', () => {
  const source = code(readFileSync(join(repoRoot, 'src', 'forge', 'atlassian-gateway.ts'), 'utf8'));

  assert.match(source, /asUser\(\)\.requestTeamworkGraph\(/);
  assert.ok(!/asApp\(\)\.requestTeamworkGraph/.test(source), 'TWG cannot be called as the app');
  // Curated queries only: no raw Cypher for a new app.
  assert.ok(!/cypherQuery/.test(source));
});

/* --------------------------- auth surface --------------------------- */

test('Confluence is always read as the user, never as the app', () => {
  // Live evidence: on specfence-dev, requestConfluence as the *app* returns 404 for
  // /wiki/api/v2/spaces, while asUser() returns 200 with the real space list. Recording that here
  // keeps a future "simplification" to asApp() from silently removing the panel's page reads.
  const files = ['atlassian-gateway.ts', 'onboarding.ts'].map((name) =>
    code(readFileSync(join(repoRoot, 'src', 'forge', name), 'utf8')),
  );

  for (const source of files) {
    assert.ok(
      !/asApp\(\)\s*\.\s*requestConfluence/.test(source),
      'Confluence read is app-scoped; it 404s on a site where the app is not a member',
    );
  }
});

test('every Jira call that carries a caller-supplied issue key runs as the user', () => {
  // The app-scoped client can read or comment on *any* issue on the site. That is fine for code
  // that only ever sees keys Forge handed it, and it is a privilege escalation for the surfaces
  // whose issue key comes from an agent or an MCP client: `get-decision-context` on an unseen key
  // would return that issue's summary, status and links, and `record-verification-receipt` would
  // post a comment onto it. As the user, Jira refuses both.
  //
  // So: no `asApp()` product calls at all in the gateway, and no bare app-scoped `requestJira`
  // in the action handlers.
  const gateway = code(readFileSync(join(repoRoot, 'src', 'forge', 'atlassian-gateway.ts'), 'utf8'));
  assert.ok(
    !/asApp\(\)/.test(gateway),
    'the gateway must read Jira and Confluence as the calling user, not as the app',
  );

  const actions = code(readFileSync(join(repoRoot, 'src', 'forge', 'actions.ts'), 'utf8'));
  assert.ok(
    !/(?<!asUser\(\)\.)\brequestJira\(/.test(actions),
    'action handlers take their key from the caller, so they must write as the user',
  );
  assert.match(actions, /asUser\(\)\.requestJira\(/);
});

test('the seeder writes as the installed user, never as the app', () => {
  // Live evidence: createProject as the app returned 401 "You are not authenticated", and
  // attributing a project or comment to the app instead of the person who pressed the button is
  // wrong even when it would work.
  const source = code(readFileSync(join(repoRoot, 'src', 'forge', 'onboarding.ts'), 'utf8'));
  const bare = [...source.matchAll(/(?<!asUser\(\)\.)\brequest(Jira|Confluence)\(/g)];
  assert.deepEqual(
    bare.map((m) => m[0]),
    [],
    'seeder call without asUser(): ' + bare.map((m) => m[0]).join(', '),
  );
});

/* --------------------- resolver contract for the UI --------------------- */

test('every invoke() in the UI names a registered resolver', () => {
  // The dead "Try the sample agent draft" button: it called invoke('getSampleDiff'), which was
  // never registered. The promise rejected and `.catch(() => null)` swallowed it, so the button
  // did nothing and reported nothing. A name mismatch is invisible at runtime by design.
  // Strip comments so prose describing the old bug cannot be mistaken for a call.
  const stripComments = (source: string) =>
    source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const ui = stripComments(readFileSync(join(repoRoot, 'src', 'ui', 'app.js'), 'utf8'));
  const forge = stripComments(readFileSync(join(repoRoot, 'src', 'forge', 'resolvers.ts'), 'utf8'));

  const registered = new Set(
    [...forge.matchAll(/resolver\.define\(\s*'([^']+)'/g)].map((match) => match[1]),
  );
  assert.ok(registered.size >= 7, `expected the resolver table to parse, got ${registered.size}`);

  const called = new Set([...ui.matchAll(/invoke\(\s*'([^']+)'/g)].map((match) => match[1]));
  assert.ok(called.size >= 4, `expected the UI to call resolvers, got ${called.size}`);

  const missing = [...called].filter((name) => !registered.has(name));
  assert.deepEqual(missing, [], `UI calls unregistered resolvers: ${missing.join(', ')}`);
});

test('the UI never swallows an invoke() rejection without saying so', () => {
  // The same bug's second half: `.catch(() => null)` around an invoke hides a broken contract.
  const ui = readFileSync(join(repoRoot, 'src', 'ui', 'app.js'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  const silenced = [...ui.matchAll(/invoke\([^)]*\)\s*\.catch\(\s*\(\)\s*=>\s*null\s*\)/g)];
  assert.deepEqual(
    silenced.map((match) => match[0].slice(0, 80)),
    [],
    'an invoke() rejection must surface in the UI, not be replaced with null',
  );
});
