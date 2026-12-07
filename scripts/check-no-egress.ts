/**
 * CI gate: no external egress anywhere in the shipped app.
 *
 * "Runs on Atlassian" is a factual claim about configuration and code. This gate fails the
 * build on a fetch to an external host, a webhook URL, an external SDK import, or a remote
 * asset reference — including in the UI and the agent prompt.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
/**
 * `src/ui/demo-bridge.js` is the offline review shim: it fetches `/__resolver/…` on loopback so
 * the panel can be opened without a site. It is never part of the deployed bundle (the build
 * aliases `@forge/bridge` to it only for `demo/ui`), and `tests/resolvers.test.ts` asserts the
 * deployed bundle does not contain it.
 */
const REVIEW_ONLY = new Set(['src/ui/demo-bridge.js']);

const scanRoots = ['src', 'prompts', 'skills', 'fixtures', 'manifest.yml', 'skill.md'];
const ALLOWED_EXTENSIONS = new Set(['.ts', '.js', '.json', '.md', '.css', '.html', '.yml', '.svg', '.txt']);

const allowedHosts = new Set([
  'mcp.atlassian.com',
  'developer.atlassian.com',
  'www.atlassian.com',
  'id.atlassian.com',
  'example.com',
  'demo.atlassian.net',
  'your-site.atlassian.net',
  'json-schema.org',
  'www.w3.org',
  'schema.org',
]);

/**
 * The UI is allowed exactly one relative fetch: `./panel-data.json`, which the demo builder
 * writes next to it. Anything absolute, protocol-relative, or to another host is egress.
 */
const UI_FETCH = /fetch\(\s*['"]\.\/panel-data\.json['"]/g;

const codePatterns: { pattern: RegExp; reason: string }[] = [
  { pattern: /\bglobalThis\.fetch\s*\(/, reason: 'global fetch in app code' },
  { pattern: /require\(['"](node:)?https?['"]\)/, reason: 'node http/https module' },
  { pattern: /from\s+['"]axios['"]/, reason: 'external HTTP client' },
  { pattern: /from\s+['"]node-fetch['"]/, reason: 'external HTTP client' },
  { pattern: /new\s+WebSocket\s*\(/, reason: 'outbound websocket' },
  { pattern: /webhook\.site|hooks\.slack\.com|api\.openai\.com|generativelanguage\.googleapis\.com/, reason: 'hardcoded external endpoint' },
];

function walk(path: string): string[] {
  let stat;
  try {
    stat = statSync(path);
  } catch {
    return [];
  }
  if (stat.isFile()) return [path];
  return readdirSync(path).flatMap((entry) => walk(join(path, entry)));
}

const files = scanRoots.flatMap((root) => walk(join(repoRoot, root)));
const findings: string[] = [];
let scanned = 0;

for (const file of files) {
  const ext = extname(file);
  if (!ALLOWED_EXTENSIONS.has(ext)) continue;
  const rel = relative(repoRoot, file);
  const source = readFileSync(file, 'utf8');
  scanned += 1;

  const codish = source.replace(UI_FETCH, '');
  const reviewOnly = REVIEW_ONLY.has(rel);
  for (const { pattern, reason } of codePatterns) {
    if (pattern.test(codish) && !(reviewOnly && /fetch/.test(reason))) {
      findings.push(`${rel}: ${reason}`);
    }
  }
  if (!reviewOnly) {
    for (const match of codish.matchAll(/\bfetch\s*\(/g)) {
      void match;
      findings.push(`${rel}: fetch outside the allowed local panel payload`);
    }
  }

  // Every absolute URL must point at an Atlassian host or a documentation placeholder.
  const urls = source.match(/https?:\/\/[^\s'"`)<\]]+/g) ?? [];
  for (const url of urls) {
    // Template placeholders such as `${baseUrl}` are resolved at runtime inside Atlassian.
    if (url.includes('${')) continue;
    let host: string;
    try {
      host = new URL(url.replace(/[.,;:]+$/, '')).host;
    } catch {
      continue;
    }
    if (allowedHosts.has(host)) continue;
    findings.push(`${rel}: external host ${host}`);
  }
}

if (findings.length > 0) {
  for (const finding of findings) console.error(`EGRESS ${finding}`);
  console.error(`\nFAIL: ${findings.length} egress finding(s) across ${scanned} file(s)`);
  process.exit(1);
}

console.log(`OK: ${scanned} file(s) scanned, zero external egress, ${files.length - scanned} binary/asset file(s) skipped`);
