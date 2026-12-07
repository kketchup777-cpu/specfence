/**
 * Invariant Compiler.
 *
 * Turns organisational context that lives outside the repository — Confluence ADRs,
 * Jira links, and Teamwork Graph goals/teams — into a typed, hashed set of machine
 * checkable rules. The compiler never calls a model: the "intelligence" is a
 * deterministic extraction pipeline with an explicit authority order, so a judge can
 * audit exactly why a rule exists.
 *
 * Authority order (highest first):
 *   1. Invariant block authored in the ADR body (`language: specfence`).
 *   2. Unchecked items in the page's review checklist -> checklist-coverage.
 *   3. Linked Teamwork Graph goal + status                  -> goal-alignment.
 *   4. Jira links declared as prerequisites                 -> required-link.
 *   5. Teamwork Graph page owner + review cadence           -> ownership-approval.
 *
 * A superseded ADR is recorded as inactive and never fires; the replacement page's
 * rules are the ones that count.
 */

import { invariantBlocks, sections, tables, taskItems, textOf } from './adf';
import { hashCanonical } from './hash';
import type {
  AdfDocument,
  Citation,
  CompileResult,
  CompiledPage,
  ConfluencePage,
  Diagnostic,
  Invariant,
  InvariantKind,
  InvariantSpec,
  JiraIssue,
  Severity,
  SiteSnapshot,
} from './types';

const SEVERITY_RANK: Record<Severity, number> = { blocker: 3, major: 2, minor: 1 };

export function severityRank(severity: Severity): number {
  return SEVERITY_RANK[severity];
}

const ALLOWED_KINDS: ReadonlySet<string> = new Set<InvariantKind>([
  'forbidden-pattern',
  'forbidden-dependency',
  'required-link',
  'doc-freshness',
  'goal-alignment',
  'checklist-coverage',
  'required-artifact',
  'ownership-approval',
  'scope-boundary',
]);

interface RawBlock {
  id?: unknown;
  kind?: unknown;
  title?: unknown;
  severity?: unknown;
  rationale?: unknown;
  spec?: unknown;
}

const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');

function validateBlock(
  raw: unknown,
  pageId: string,
  index: number,
): { ok: true; block: RawBlock } | { ok: false; diagnostic: Diagnostic } {
  const where = `confluence:${pageId}#block-${index}`;
  const fail = (code: string, message: string) => ({
    ok: false as const,
    diagnostic: { level: 'error' as const, code, message, where },
  });
  if (raw === null || typeof raw !== 'object') {
    return fail('ADF_INVARIANT_PARSE', 'Invariant block is not valid JSON.');
  }
  const block = raw as RawBlock;
  if (typeof block.id !== 'string' || !/^INV-[A-Z0-9]+-\d{2,3}$/.test(block.id)) {
    return fail('ADF_INVARIANT_ID', 'Invariant id must match INV-<TOPIC>-<NN>.');
  }
  if (typeof block.kind !== 'string') {
    return fail('ADF_INVARIANT_KIND', 'Invariant block is missing `kind`.');
  }
  if (block.spec === null || typeof block.spec !== 'object') {
    return fail('ADF_INVARIANT_SPEC', 'Invariant block is missing a `spec` object.');
  }
  return { ok: true, block };
}

/**
 * Structural validation per kind. Deliberately strict: a policy block with a
 * mistyped field name would silently never fire, which is the exact failure mode
 * SpecFence exists to prevent in other tools.
 */
export function validateSpec(kind: InvariantKind, spec: unknown): string | null {
  const s = (spec ?? {}) as Record<string, unknown>;

  switch (kind) {
    case 'forbidden-pattern': {
      if (!isStringArray(s.paths)) return '`paths` must be a string array';
      if (!isStringArray(s.patterns) || s.patterns.length === 0)
        return '`patterns` must be a non-empty string array';
      for (const p of s.patterns) {
        try {
          new RegExp(p);
        } catch {
          return `invalid regular expression: ${p}`;
        }
      }
      if (!Array.isArray(s.examples)) return '`examples` must be an array';
      for (const ex of s.examples as { pattern?: string; sample?: string }[]) {
        if (typeof ex?.pattern !== 'string' || typeof ex?.sample !== 'string')
          return 'every example needs `pattern` and `sample`';
        if (!s.patterns.includes(ex.pattern))
          return `example pattern is not listed in patterns: ${ex.pattern}`;
        if (!new RegExp(ex.pattern).test(ex.sample))
          return `example sample does not match its own pattern: ${ex.pattern}`;
      }
      return null;
    }
    case 'forbidden-dependency': {
      if (!Array.isArray(s.deny)) return '`deny` must be an array';
      for (const d of s.deny as { name?: string; reason?: string }[]) {
        if (typeof d?.name !== 'string' || typeof d?.reason !== 'string')
          return 'every denied dependency needs `name` and `reason`';
      }
      if (s.includeDevScope !== undefined && typeof s.includeDevScope !== 'boolean')
        return '`includeDevScope` must be boolean';
      return null;
    }
    case 'required-link': {
      if (typeof s.issueKey !== 'string') return '`issueKey` must be a string';
      if (s.requireStatus !== undefined && !isStringArray(s.requireStatus))
        return '`requireStatus` must be a string array';
      return null;
    }
    case 'doc-freshness': {
      if (typeof s.pageId !== 'string') return '`pageId` must be a string';
      if (typeof s.maxAgeDays !== 'number') return '`maxAgeDays` must be a number';
      if (!isStringArray(s.whenPathsTouch)) return '`whenPathsTouch` must be a string array';
      if (typeof s.useTeamReview !== 'boolean') return '`useTeamReview` must be boolean';
      return null;
    }
    case 'goal-alignment': {
      if (typeof s.goalId !== 'string') return '`goalId` must be a string';
      if (!isStringArray(s.allowedGoalStatuses))
        return '`allowedGoalStatuses` must be a string array';
      if (typeof s.requireRollbackWhenAtRisk !== 'boolean')
        return '`requireRollbackWhenAtRisk` must be boolean';
      if (!isStringArray(s.whenPathsTouch)) return '`whenPathsTouch` must be a string array';
      return null;
    }
    case 'checklist-coverage': {
      if (typeof s.pageId !== 'string') return '`pageId` must be a string';
      if (typeof s.requireAll !== 'boolean') return '`requireAll` must be boolean';
      return null;
    }
    case 'required-artifact': {
      if (s.artifact !== 'migration' && s.artifact !== 'rollback-plan' && s.artifact !== 'runbook')
        return '`artifact` must be migration | rollback-plan | runbook';
      if (!isStringArray(s.whenPathsTouch)) return '`whenPathsTouch` must be a string array';
      return null;
    }
    case 'ownership-approval': {
      if (typeof s.teamId !== 'string') return '`teamId` must be a string';
      if (typeof s.maxAgeDays !== 'number') return '`maxAgeDays` must be a number';
      if (!isStringArray(s.whenPathsTouch)) return '`whenPathsTouch` must be a string array';
      return null;
    }
    case 'scope-boundary': {
      if (!isStringArray(s.allowedPrefixes)) return '`allowedPrefixes` must be a string array';
      if (!isStringArray(s.allowedFiles)) return '`allowedFiles` must be a string array';
      if (!isStringArray(s.denyPaths)) return '`denyPaths` must be a string array';
      return null;
    }
    default:
      return `unknown invariant kind: ${String(kind)}`;
  }
}

interface AdrHeader {
  topic?: string;
  number?: number;
  adrId?: string;
  reviewIntervalDays?: number;
  ownerTeamId?: string;
}

/** Flattens a document to plain text; used only for last-resort ADR id sniffing. */
function flattenText(doc: AdfDocument): string {
  return textOf(doc as unknown as Parameters<typeof textOf>[0]);
}

/**
 * ADR pages carry metadata in a two-column `Field | Value` table. Reading a table
 * instead of prose means a human rearranging the document cannot break compilation.
 */
export function parseAdrHeader(
  doc: AdfDocument,
  snapshot: SiteSnapshot,
  pageId: string,
): AdrHeader {
  const header: AdrHeader = {};
  for (const table of tables(doc)) {
    for (const row of table.rows) {
      const key = (row[0] ?? '').toLowerCase().replace(/[`:*]/g, '').trim();
      const value = (row[1] ?? '').trim();
      if (key === 'adr id' || key === 'adr') {
        const m = /^ADR-([A-Z0-9]+)-(\d+)$/i.exec(value);
        if (m) {
          header.topic = m[1].toUpperCase();
          header.number = Number(m[2]);
          header.adrId = `ADR-${m[1].toUpperCase()}-${m[2]}`;
        }
      } else if (key === 'review interval' || key === 'review cadence') {
        const m = /(\d+)\s*day/i.exec(value);
        if (m) header.reviewIntervalDays = Number(m[1]);
      } else if (key === 'owner') {
        const owner = snapshot.twg.pageOwners.find((o) => o.pageId === pageId);
        if (owner) header.ownerTeamId = owner.teamId;
        else {
          const mentionName = value.replace(/^@/, '').trim().toLowerCase();
          const team = snapshot.twg.teams.find((t) => t.name.toLowerCase() === mentionName);
          if (team) header.ownerTeamId = team.id;
        }
      }
    }
  }
  if (!header.topic) {
    const m = /ADR-([A-Z0-9]+)-(\d+)/i.exec(flattenText(doc));
    if (m) {
      header.topic = m[1].toUpperCase();
      header.number = Number(m[2]);
      header.adrId = `ADR-${header.topic}-${header.number}`;
    }
  }
  return header;
}

/** Reads a `Superseded by:` section so replaced policies stop firing. */
export function findSupersededBy(doc: AdfDocument): string | null {
  for (const section of sections(doc)) {
    // Only `Superseded by` declares retirement; `Supersedes` is the opposite direction.
    if (!/^superseded\s+by\b/i.test(section.title.trim())) continue;
    const m = /ADR-[A-Z0-9]+-\d+/i.exec(section.text);
    if (m) return m[0].toUpperCase();
  }
  return null;
}

function buildInvariant(params: {
  id: string;
  kind: InvariantKind;
  title: string;
  severity: Severity;
  rationale: string;
  origin: Invariant['origin'];
  source: Citation;
  spec: InvariantSpec;
}): Invariant {
  const body = {
    id: params.id,
    kind: params.kind,
    title: params.title,
    severity: params.severity,
    rationale: params.rationale,
    origin: params.origin,
    source: params.source,
    spec: params.spec,
    status: 'active' as const,
  };
  return { ...body, hash: hashCanonical(body) };
}

/**
 * Effective review instant for a governed page.
 *
 * When Teamwork Graph reports a team review, the *team review* is the clock — a page edit is
 * not a review, and treating it as one would let anyone reset a stale policy by touching the
 * page. Without a team review we fall back to the page timestamp, which is the only signal left.
 */
function effectiveReviewAt(snapshot: SiteSnapshot, pageId: string, pageUpdatedAt: string): string {
  const owner = snapshot.twg.pageOwners.find((o) => o.pageId === pageId);
  return owner ? owner.reviewedAt : pageUpdatedAt;
}

/** Deterministic id for a derived rule: INV-<PREFIX>-<NN>, first free slot. */
function derivedId(used: ReadonlySet<string>, prefix: string): string {
  let n = 1;
  let candidate = `INV-${prefix}-${String(n).padStart(2, '0')}`;
  while (used.has(candidate)) {
    n += 1;
    candidate = `INV-${prefix}-${String(n).padStart(2, '0')}`;
  }
  return candidate;
}

function compareInvariants(a: Invariant, b: Invariant): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function parseTopicFromTitle(title: string): string | null {
  const m = /ADR-([A-Za-z0-9]+)-\d+/.exec(title);
  return m ? m[1].toUpperCase() : null;
}

interface AdrRecord {
  page: ConfluencePage;
  header: AdrHeader;
}

/**
 * Scope: an issue is governed by every ADR page it explicitly links to, plus pages
 * matched through `adr-<topic>` labels, plus goal-linked context from Teamwork Graph.
 * A policy from an unrelated team must never silently block a change.
 */
export function compileContext(snapshot: SiteSnapshot, issueKey: string): CompileResult {
  const diagnostics: Diagnostic[] = [];
  const issue: JiraIssue | undefined = snapshot.jira.issues.find((i) => i.key === issueKey);

  if (!issue) {
    return {
      ok: false,
      issueKey,
      compiledAt: snapshot.now,
      invariants: [],
      all: [],
      pages: [],
      checklist: [],
      diagnostics: [
        {
          level: 'error',
          code: 'ISSUE_NOT_FOUND',
          message: `Issue ${issueKey} is not present in the Jira projection.`,
          where: `jira:${issueKey}`,
        },
      ],
      fingerprint: hashCanonical({ issueKey, missing: true }),
    };
  }

  // Gateway notes first: a missing Teamwork Graph scope explains why goal rules are absent.
  for (const note of snapshot.loadNotes ?? []) {
    diagnostics.push({
      level: note.code === 'TWG_UNAVAILABLE' ? 'warning' : 'warning',
      code: note.code,
      message: note.message,
      where: note.where,
    });
  }
  if (issue.adrPageIds.length === 0) {
    diagnostics.push({
      level: 'warning',
      code: 'NO_ADR_LINKS',
      message:
        `No Confluence page is linked to ${issueKey}. Link an ADR as a Jira web link, or label the issue ` +
        '`adr-<topic>` to match a page, otherwise no authored rules apply.',
      where: `jira:${issueKey}`,
    });
  }

  const adrRecords: AdrRecord[] = snapshot.confluence.pages.map((page) => ({
    page,
    header: parseAdrHeader(page.body, snapshot, page.id),
  }));

  const pageIds = new Set<string>(issue.adrPageIds);
  const issueLabels = issue.labels.map((l) => l.toLowerCase());
  for (const record of adrRecords) {
    const topic = record.header.topic;
    if (!topic) continue;
    if (issueLabels.includes(`adr-${topic.toLowerCase()}`)) pageIds.add(record.page.id);
    if (issueLabels.includes(topic.toLowerCase())) pageIds.add(record.page.id);
  }

  // Supersession map: pageId -> replacement ADR id (prose section wins over ordering).
  const superseded = new Map<string, string>();
  const byTopic = new Map<string, AdrRecord[]>();
  for (const record of adrRecords) {
    if (!record.header.topic) continue;
    const list = byTopic.get(record.header.topic) ?? [];
    list.push(record);
    byTopic.set(record.header.topic, list);
  }
  for (const [, list] of byTopic) {
    if (list.length < 2) continue;
    const sorted = [...list].sort((a, b) => (b.header.number ?? 0) - (a.header.number ?? 0));
    const newest = sorted[0];
    for (const older of sorted.slice(1)) {
      superseded.set(older.page.id, newest.header.adrId ?? newest.page.title);
    }
  }
  for (const record of adrRecords) {
    const declared = findSupersededBy(record.page.body);
    // A page that names itself is the replacement, not a retired document.
    if (declared && declared !== record.header.adrId) superseded.set(record.page.id, declared);
  }

  const invariants: Invariant[] = [];
  const allInvariants: Invariant[] = [];
  const seenIds = new Map<string, string>();
  const compiledPages: CompiledPage[] = [];
  const checklistOut: CompileResult['checklist'] = [];
  const governingPages: AdrRecord[] = [];

  /* ---------------- pass 1: authored invariant blocks ---------------- */
  for (const pageId of pageIds) {
    const record = adrRecords.find((r) => r.page.id === pageId);
    if (!record) {
      diagnostics.push({
        level: 'warning',
        code: 'PAGE_NOT_FOUND',
        message: `Issue ${issueKey} references Confluence page ${pageId}, which is not indexed.`,
        where: `jira:${issueKey}`,
      });
      continue;
    }
    governingPages.push(record);
    const { page, header } = record;
    const tasks = taskItems(page.body, page.id);

    if (tasks.length > 0) {
      checklistOut.push({ pageId: page.id, pageTitle: page.title, items: tasks });
    }

    const replacement = superseded.get(page.id);
    const rawBlocks = invariantBlocks(page.body);
    const authorIds: string[] = [];

    for (const raw of rawBlocks) {
      const validated = validateBlock(raw.payload, page.id, raw.index);
      if (!validated.ok) {
        diagnostics.push(validated.diagnostic);
        continue;
      }
      const block = validated.block;
      const id = String(block.id);
      const kind = String(block.kind) as InvariantKind;

      if (!ALLOWED_KINDS.has(kind)) {
        diagnostics.push({
          level: 'error',
          code: 'ADF_INVARIANT_KIND',
          message: `${id}: unknown invariant kind '${kind}'.`,
          where: `confluence:${page.id}#${id}`,
        });
        continue;
      }
      const specError = validateSpec(kind, block.spec);
      if (specError) {
        diagnostics.push({
          level: 'error',
          code: 'ADF_INVARIANT_SPEC',
          message: `${id}: ${specError}`,
          where: `confluence:${page.id}#${id}`,
        });
        continue;
      }
      const existing = seenIds.get(id);
      if (existing) {
        diagnostics.push({
          level: 'error',
          code: 'ADF_INVARIANT_DUPLICATE',
          message: `${id} is declared twice (also on page ${existing}); the first declaration wins.`,
          where: `confluence:${page.id}#${id}`,
        });
        continue;
      }
      seenIds.set(id, page.id);
      authorIds.push(id);

      const severity = (['blocker', 'major', 'minor'] as Severity[]).includes(
        block.severity as Severity,
      )
        ? (block.severity as Severity)
        : 'major';

      const invariant = buildInvariant({
        id,
        kind,
        title: String(block.title ?? id),
        severity,
        rationale: String(block.rationale ?? `Derived from ${page.title}`),
        origin: 'adr-block',
        source: {
          type: 'confluence-page',
          id: page.id,
          title: page.title,
          detail: `${header.adrId ?? ''} v${page.version}`.trim(),
        },
        spec: block.spec as InvariantSpec,
      });

      if (replacement) {
        const stale: Invariant = { ...invariant, status: 'superseded', supersededBy: replacement };
        allInvariants.push({ ...stale, hash: hashCanonical(stale) });
        diagnostics.push({
          level: 'warning',
          code: 'INVARIANT_SUPERSEDED',
          message: `${id} is inactive: ${page.title} was superseded by ${replacement}.`,
          where: `confluence:${page.id}#${id}`,
        });
        continue;
      }

      invariants.push(invariant);
      allInvariants.push(invariant);
    }

    compiledPages.push({
      pageId: page.id,
      title: page.title,
      version: page.version,
      spaceKey: page.spaceKey,
      lastUpdatedAt: page.lastUpdatedAt,
      effectiveReviewAt: effectiveReviewAt(snapshot, page.id, page.lastUpdatedAt),
      ownerTeamId: header.ownerTeamId,
      reviewIntervalDays: header.reviewIntervalDays,
      adrTopic: header.topic,
      adrNumber: header.number,
      invariants: authorIds,
      checklistItemIds: tasks.map((t) => t.id),
    });
  }

  /* ---------------- pass 2: derived invariants ---------------- */
  const derived: Invariant[] = [];
  const idPool = new Set(seenIds.keys());

  const addDerived = (inv: Invariant): void => {
    if (idPool.has(inv.id)) return;
    idPool.add(inv.id);
    derived.push(inv);
  };

  // (a) Unchecked review items -> coverage rule.
  for (const list of checklistOut) {
    const record = governingPages.find((r) => r.page.id === list.pageId);
    if (!record || list.items.length === 0) continue;
    const authored = invariants.some(
      (i) => i.kind === 'checklist-coverage' && (i.spec as { pageId: string }).pageId === list.pageId,
    );
    if (authored) continue;
    if (superseded.has(list.pageId)) continue;
    addDerived(
      buildInvariant({
        id: derivedId(idPool, 'CHECK'),
        kind: 'checklist-coverage',
        title: `Complete the review checklist on ${record.page.title}`,
        severity: 'major',
        rationale: `The ADR ships ${list.items.length} review item(s). A change cannot be called done while its governing checklist still has ${list.items.filter((i) => !i.checked).length} open item(s).`,
        origin: 'derived-checklist',
        source: {
          type: 'confluence-page',
          id: record.page.id,
          title: record.page.title,
          detail: `${list.items.filter((i) => !i.checked).length}/${list.items.length} open`,
        },
        spec: { pageId: record.page.id, requireAll: true },
      }),
    );
  }

  // (b) Teamwork Graph goal alignment. Suppression is per-goal: an authored rule about one
  // goal must not silence a different goal that also governs this issue.
  const goalLinks = snapshot.twg.issueGoals.filter((g) => g.issueKey === issueKey);
  for (const link of goalLinks) {
    const goal = snapshot.twg.goals.find((g) => g.id === link.goalId);
    if (!goal) continue;
    const authored = invariants.some(
      (i) => i.kind === 'goal-alignment' && (i.spec as { goalId: string }).goalId === goal.id,
    );
    if (authored) continue;
    const team = snapshot.twg.teams.find((t) => t.id === goal.ownerTeamId);
    addDerived(
      buildInvariant({
        id: derivedId(idPool, 'GOAL'),
        kind: 'goal-alignment',
        title: `Align with goal: ${goal.name}`,
        severity: goal.status === 'at-risk' ? 'blocker' : 'major',
        rationale: `This work item contributes to "${goal.name}" owned by ${team?.name ?? goal.ownerTeamId}. At-risk goals require an explicit rollback plan before merge.`,
        origin: 'derived-goal',
        source: {
          type: 'twg-goal',
          id: goal.id,
          title: goal.name,
          detail: `status=${goal.status} · target=${goal.targetDate}`,
        },
        spec: {
          goalId: goal.id,
          allowedGoalStatuses: ['on-track', 'at-risk'],
          requireRollbackWhenAtRisk: true,
          whenPathsTouch: [],
        },
      }),
    );
  }

  // (c) Blocking prerequisites declared on the Jira issue. Suppression is per-target: an ADR
  // that already gates PAY-91 must not silence a second prerequisite nobody wrote a rule for.
  for (const link of issue.links) {
    if (link.type !== 'blocks' && link.type !== 'depends-on') continue;
    const authored = invariants.some(
      (i) => i.kind === 'required-link' && (i.spec as { issueKey: string }).issueKey === link.key,
    );
    if (authored) continue;
    {
      const target = snapshot.jira.issues.find((i) => i.key === link.key);
      addDerived(
        buildInvariant({
          id: derivedId(idPool, 'LINK'),
          kind: 'required-link',
          title: `Prerequisite must be closed: ${link.key}`,
          severity: 'blocker',
          rationale: `${issueKey} declares ${link.type} ${link.key}. Shipping while the prerequisite is open would release a change that depends on unfinished work.`,
          origin: 'derived-link',
          source: {
            type: 'jira-issue',
            id: link.key,
            title: target?.summary ?? link.key,
            detail: `status=${target?.status ?? 'unknown'}`,
          },
          spec: { issueKey: link.key, requireStatus: ['Done', 'Closed', 'Resolved'] },
        }),
      );
    }
  }

  // (d) Owning-team approval, using the page's declared review cadence.
  for (const compiled of compiledPages) {
    if (!compiled.ownerTeamId || !compiled.reviewIntervalDays) continue;
    if (superseded.has(compiled.pageId)) continue;
    const authored = invariants.some(
      (i) => i.kind === 'ownership-approval' && (i.spec as { teamId: string }).teamId === compiled.ownerTeamId,
    );
    if (authored) continue;
    const team = snapshot.twg.teams.find((t) => t.id === compiled.ownerTeamId);
    addDerived(
      buildInvariant({
        id: derivedId(idPool, 'OWN'),
        kind: 'ownership-approval',
        title: `${team?.name ?? compiled.ownerTeamId} must re-approve within ${compiled.reviewIntervalDays}d`,
        severity: 'major',
        rationale: `${team?.name ?? compiled.ownerTeamId} owns ${compiled.title} with a ${compiled.reviewIntervalDays}-day review cadence, so a change touching it needs a fresh owner approval.`,
        origin: 'derived-checklist',
        source: {
          type: 'twg-team',
          id: compiled.ownerTeamId,
          title: team?.name ?? compiled.ownerTeamId,
          detail: `cadence=${compiled.reviewIntervalDays}d`,
        },
        spec: {
          teamId: compiled.ownerTeamId,
          maxAgeDays: compiled.reviewIntervalDays,
          whenPathsTouch: [],
        },
      }),
    );
  }

  for (const inv of derived) {
    invariants.push(inv);
    allInvariants.push(inv);
  }

  invariants.sort(compareInvariants);
  allInvariants.sort(compareInvariants);

  const active = invariants.filter((i) => i.status === 'active');
  const fingerprint = hashCanonical({
    issueKey,
    issue: {
      status: issue.status,
      labels: [...issue.labels].sort(),
      links: issue.links.map((l) => `${l.type}:${l.key}`).sort(),
    },
    invariants: active.map((i) => ({ id: i.id, hash: i.hash })),
    pages: compiledPages.map((p) => ({
      id: p.pageId,
      version: p.version,
      reviewedAt: p.effectiveReviewAt,
    })),
    goals: goalLinks.map((g) => `${g.goalId}:${g.role}`).sort(),
  });

  return {
    ok: active.length > 0,
    issueKey,
    compiledAt: snapshot.now,
    invariants: active,
    all: allInvariants,
    pages: compiledPages,
    checklist: checklistOut,
    diagnostics,
    fingerprint,
  };
}
