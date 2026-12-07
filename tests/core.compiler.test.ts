/**
 * Compiler tests.
 *
 * These tests pin the properties that make the product trustworthy rather than merely
 * functional: what governs an issue, what is retired, what is malformed, and whether the
 * same context compiled twice is byte-identical.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { compileContext, parseAdrHeader, severityRank } from '../src/core/compiler.ts';
import { demoSnapshot, PAGE_AUTH, PAGE_AUTH_OLD, PAGE_DATA } from '../fixtures/snapshot.ts';
import { codeBlocks } from '../src/core/adf.ts';
import type { SiteSnapshot } from '../src/core/types.ts';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

test('compiles active invariants for the demo issue', () => {
  const compiled = compileContext(demoSnapshot, 'PAY-4');

  assert.equal(compiled.ok, true);
  assert.equal(compiled.issueKey, 'PAY-4');

  const ids = compiled.invariants.map((i) => i.id);
  for (const expected of [
    'INV-AUTH-01',
    'INV-AUTH-02',
    'INV-AUTH-03',
    'INV-AUTH-04',
    'INV-DATA-01',
    'INV-DATA-02',
    'INV-DATA-03',
    'INV-GOAL-01',
    'INV-OWN-01',
  ]) {
    assert.ok(ids.includes(expected), `expected ${expected} to be active, got ${ids.join(', ')}`);
  }
});

test('retires the superseded ADR rule and reports why', () => {
  const compiled = compileContext(demoSnapshot, 'PAY-4');
  const ids = compiled.invariants.map((i) => i.id);

  assert.ok(!ids.includes('INV-AUTH-09'), 'superseded rule must not be active');
  const stale = compiled.all.find((i) => i.id === 'INV-AUTH-09');
  assert.ok(stale, 'superseded rule must remain visible for audit');
  assert.equal(stale?.status, 'superseded');
  assert.equal(stale?.supersededBy, 'ADR-AUTH-03');

  const diagnostic = compiled.diagnostics.find((d) => d.code === 'INVARIANT_SUPERSEDED');
  assert.ok(diagnostic, 'a superseded rule must produce a diagnostic');
  assert.equal(diagnostic?.level, 'warning');
});

test('every invariant is traceable to a citation and a stable hash', () => {
  const compiled = compileContext(demoSnapshot, 'PAY-4');
  for (const invariant of compiled.invariants) {
    assert.ok(invariant.source.id, `${invariant.id} has no source id`);
    assert.ok(invariant.source.title, `${invariant.id} has no source title`);
    assert.match(invariant.hash, /^[0-9a-f]{64}$/);
    assert.ok(invariant.rationale.length > 20, `${invariant.id} rationale is too thin to audit`);
  }
});

test('compilation is deterministic: same snapshot, same fingerprint and hashes', () => {
  const a = compileContext(demoSnapshot, 'PAY-4');
  const b = compileContext(clone(demoSnapshot), 'PAY-4');

  assert.equal(a.fingerprint, b.fingerprint);
  assert.deepEqual(
    a.invariants.map((i) => `${i.id}:${i.hash}`),
    b.invariants.map((i) => `${i.id}:${i.hash}`),
  );
});

test('a changed page version changes the context fingerprint', () => {
  const mutated = clone(demoSnapshot);
  const page = mutated.confluence.pages.find((p) => p.id === PAGE_AUTH);
  assert.ok(page);
  page.version += 1;

  assert.notEqual(
    compileContext(mutated, 'PAY-4').fingerprint,
    compileContext(demoSnapshot, 'PAY-4').fingerprint,
  );
});

test('only ADR pages in scope govern an issue', () => {
  const compiled = compileContext(demoSnapshot, 'PAY-4');
  const pageIds = compiled.pages.map((p) => p.pageId);
  assert.deepEqual(pageIds.sort(), [PAGE_AUTH, PAGE_AUTH_OLD, PAGE_DATA].sort());

  // An issue with no ADR links and no matching labels gets no policy.
  const lonely = clone(demoSnapshot);
  const issue = lonely.jira.issues.find((i) => i.key === 'PAY-91');
  assert.ok(issue);
  issue.adrPageIds = [];
  issue.labels = ['security'];
  const lonelyCompiled = compileContext(lonely, 'PAY-91');
  assert.equal(lonelyCompiled.invariants.length, 0);
  assert.ok(lonelyCompiled.diagnostics.some((d) => d.code === 'PAGE_NOT_FOUND') === false);
});

test('a malformed invariant block becomes a diagnostic, not a crash or a silent skip', () => {
  const mutated = clone(demoSnapshot);
  const page = mutated.confluence.pages.find((p) => p.id === PAGE_AUTH);
  assert.ok(page);

  // Corrupt one policy block: invalid JSON.
  const blocks = codeBlocks(page.body).filter((b) => b.language === 'specfence');
  assert.ok(blocks.length >= 4);
  const broken = JSON.stringify({ id: 'INV-AUTH-01', kind: 'forbidden-pattern', spec: {} });
  page.body = {
    type: 'doc',
    version: 1,
    content: [
      ...page.body.content.filter((node) => JSON.stringify(node).includes('INV-AUTH-04')),
      { type: 'codeBlock', attrs: { language: 'specfence' }, content: [{ type: 'text', text: broken }] },
      { type: 'codeBlock', attrs: { language: 'specfence' }, content: [{ type: 'text', text: '{not json' }] },
    ],
  };

  const compiled = compileContext(mutated, 'PAY-4');
  const codes = compiled.diagnostics.map((d) => d.code);
  assert.ok(codes.includes('ADF_INVARIANT_PARSE'), `expected parse diagnostic, saw ${codes.join(', ')}`);
  assert.ok(codes.includes('ADF_INVARIANT_SPEC'), `expected spec diagnostic, saw ${codes.join(', ')}`);
  // The surviving well-formed rule still compiles.
  assert.ok(compiled.invariants.some((i) => i.id === 'INV-AUTH-04'));
});

test('a duplicate invariant id keeps the first declaration and reports the clash', () => {
  const mutated = clone(demoSnapshot);
  const page = mutated.confluence.pages.find((p) => p.id === PAGE_DATA);
  assert.ok(page);
  const duplicate = {
    id: 'INV-AUTH-01',
    kind: 'forbidden-pattern',
    title: 'impostor',
    severity: 'blocker',
    rationale: 'duplicate declaration used to test precedence handling',
    spec: { paths: ['src/**'], patterns: ['impostor'], examples: [] },
  };
  page.body = {
    ...page.body,
    content: [
      ...page.body.content,
      { type: 'codeBlock', attrs: { language: 'specfence' }, content: [{ type: 'text', text: JSON.stringify(duplicate) }] },
    ],
  };

  const compiled = compileContext(mutated, 'PAY-4');
  assert.ok(compiled.diagnostics.some((d) => d.code === 'ADF_INVARIANT_DUPLICATE'));
  const auth = compiled.invariants.find((i) => i.id === 'INV-AUTH-01');
  assert.notEqual(auth?.title, 'impostor', 'the first declaration must win');
});

test('an example whose sample does not match its own regex is rejected', () => {
  const mutated = clone(demoSnapshot);
  const page = mutated.confluence.pages.find((p) => p.id === PAGE_AUTH);
  assert.ok(page);
  const lying = {
    id: 'INV-AUTH-07',
    kind: 'forbidden-pattern',
    title: 'lying example',
    severity: 'major',
    rationale: 'sabotage corpus claims to trip the regex but does not',
    spec: {
      paths: ['src/auth/**'],
      patterns: ['createHash\\('],
      examples: [{ pattern: 'createHash\\(', sample: 'const hash = sha256(value);' }],
    },
  };
  page.body = {
    ...page.body,
    content: [
      ...page.body.content,
      { type: 'codeBlock', attrs: { language: 'specfence' }, content: [{ type: 'text', text: JSON.stringify(lying) }] },
    ],
  };

  const compiled = compileContext(mutated, 'PAY-4');
  const specError = compiled.diagnostics.find((d) => d.code === 'ADF_INVARIANT_SPEC');
  assert.ok(specError, 'a non-matching sabotage example must be rejected at compile time');
  assert.match(specError?.message ?? '', /does not match its own pattern/);
  assert.ok(!compiled.invariants.some((i) => i.id === 'INV-AUTH-07'));
});

test('derived rules fill the gaps an author did not write by hand', () => {
  const compiled = compileContext(demoSnapshot, 'PAY-4');
  const origins = new Set(compiled.invariants.map((i) => i.origin));

  assert.ok(origins.has('adr-block'), 'authored rules must be present');
  assert.ok(origins.has('derived-checklist'), 'checklist/ownership rules must be derived');
  // INV-AUTH-03 already gates PAY-91 by hand, so the link rule is authored, not derived.
  const linked = compiled.invariants.filter((i) => i.kind === 'required-link');
  assert.ok(linked.length >= 1, 'the prerequisite must be gated');
  assert.equal(linked[0].origin, 'adr-block', 'an authored link rule wins over the derived one');
});

test('an unknown issue fails loudly instead of returning an empty rule set', () => {
  const compiled = compileContext(demoSnapshot, 'NOPE-1');
  assert.equal(compiled.ok, false);
  assert.equal(compiled.invariants.length, 0);
  assert.equal(compiled.diagnostics[0].code, 'ISSUE_NOT_FOUND');
});

test('ADR header parsing reads the metadata table, not prose', () => {
  const page = demoSnapshot.confluence.pages.find((p) => p.id === PAGE_DATA);
  assert.ok(page);
  const header = parseAdrHeader(page.body, demoSnapshot, page.id);
  assert.equal(header.topic, 'DATA');
  assert.equal(header.number, 2);
  assert.equal(header.reviewIntervalDays, 30);
  assert.equal(header.ownerTeamId, 'team-payments-data');
});

test('severity ranking orders blockers above major above minor', () => {
  assert.ok(severityRank('blocker') > severityRank('major'));
  assert.ok(severityRank('major') > severityRank('minor'));
});

test('Teamwork Graph objects of unrelated issues do not leak into the rule set', () => {
  const compiled = compileContext(demoSnapshot, 'PAY-92');
  const goalIds = compiled.invariants
    .filter((i) => i.kind === 'goal-alignment')
    .map((i) => (i.spec as { goalId: string }).goalId);

  assert.deepEqual(goalIds, ['goal-78'], 'PAY-92 only contributes to goal-78');
});

test('an at-risk goal escalates its alignment rule to blocker severity', () => {
  const compiled = compileContext(demoSnapshot, 'PAY-4');
  const atRisk = compiled.invariants.find((i) => i.id === 'INV-GOAL-01');
  const onTrack = compiled.invariants.find((i) => i.id === 'INV-GOAL-02');

  assert.equal(atRisk?.severity, 'blocker');
  assert.notEqual(onTrack?.severity, 'blocker');
});

test('with no ADR pages, only Jira and Teamwork Graph rules survive', () => {
  const empty: SiteSnapshot = {
    ...clone(demoSnapshot),
    confluence: { spaceKey: 'PAY', pages: [] },
  };
  const compiled = compileContext(empty, 'PAY-4');
  const kinds = compiled.invariants.map((i) => i.kind).sort();

  // No Confluence page can contribute a rule, but the Jira link and both goals remain real.
  assert.deepEqual(kinds, ['goal-alignment', 'goal-alignment', 'required-link']);
  assert.ok(compiled.diagnostics.some((d) => d.code === 'PAGE_NOT_FOUND'));
  assert.ok(compiled.diagnostics.every((d) => d.level !== 'error' || d.code === 'ISSUE_NOT_FOUND'));
});

test('an authored rule for one prerequisite does not silence a second prerequisite', () => {
  const mutated = clone(demoSnapshot);
  const issue = mutated.jira.issues.find((i) => i.key === 'PAY-4');
  assert.ok(issue);
  issue.links.push({ type: 'depends-on', key: 'PAY-92' });

  const compiled = compileContext(mutated, 'PAY-4');
  const targets = compiled.invariants
    .filter((i) => i.kind === 'required-link')
    .map((i) => (i.spec as { issueKey: string }).issueKey)
    .sort();

  assert.deepEqual(targets, ['PAY-91', 'PAY-92']);
  assert.equal(
    compiled.invariants.find((i) => i.kind === 'required-link' && i.origin === 'derived-link') !== undefined,
    true,
  );
});
