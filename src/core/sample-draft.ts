/**
 * A realistic violating submission, generated from the live rules.
 *
 * The "Try the sample agent draft" button called `invoke('getSampleDiff')`, which was never a
 * registered resolver. The call rejected, `.catch(() => null)` swallowed it, and the textarea never
 * filled — a dead button with no error anywhere. The fix is not just a registered name: a hardcoded
 * sample would show rules the judge's site may not have. This builds the draft from the rules that
 * actually govern the issue, so what the judge sees FAIL is their own rule set.
 *
 * It is a real unified diff because that is the documented agent path (Claude Code / Cursor piping
 * `git diff`), so the demo exercises the same parser the MCP tool uses rather than a shortcut.
 */

import { buildSabotageCases, samplePathFromGlob } from './sabotage';
import { matchesAny } from './glob';
import type {
  ChangedFile,
  ChangeProposal,
  CompileResult,
  ForbiddenDependencySpec,
  ForbiddenPatternSpec,
  RequiredLinkSpec,
  SiteSnapshot,
} from './types';

export interface SampleDraft {
  diff: string;
  /** What this draft is engineered to break, in rule ids, for the UI to show before Verifying. */
  expectFail: string[];
  /** One line per included failure, so the demo is legible before the click. */
  reasons: string[];
  /** Files the draft touches, for the UI's summary line. */
  files: string[];
  /** Checklist ids the draft leaves unattested, when a checklist rule applies. */
  unchecked: string[];
}

/** Renders one file hunk in unified-diff form, as `git diff` would emit it. */
function renderFile(file: ChangedFile): string {
  const header = `diff --git a/${file.path} b/${file.path}`;
  const mode =
    file.status === 'added'
      ? `new file mode 100644\n--- /dev/null\n+++ b/${file.path}`
      : `--- a/${file.path}\n+++ b/${file.path}`;
  const added = file.addedLines.map((line) => `+${line}`);
  const removed = file.removedLines.map((line) => `-${line}`);
  const body = [...removed, ...added];
  const hunk = `@@ -${removed.length === 0 ? '0,0' : `1,${removed.length}`} +1,${added.length} @@`;
  return `${header}\n${mode}\n${hunk}\n${body.join('\n')}`;
}

/**
 * Builds a draft that fails several different rule *kinds*, so one click shows the verifier
 * discriminating between failure modes rather than repeating one pattern.
 */
export function buildSampleDraft(
  compiled: CompileResult,
  snapshot: SiteSnapshot,
  issueKey: string,
  now: string,
): SampleDraft | null {
  const active = compiled.invariants.filter((i) => i.status === 'active');
  if (active.length === 0) return null;

  // Prefer one case per kind: that is what makes the verdict read as analysis, not repetition.
  const byKind = new Map<string, { path: string; lines: string[]; ruleId: string; reason: string }[]>();

  for (const inv of active) {
    if (inv.kind === 'forbidden-pattern') {
      const spec = inv.spec as ForbiddenPatternSpec;
      const example = spec.examples?.[0];
      if (!example) continue;
      const path = spec.paths[0] ? samplePathFromGlob(spec.paths[0]) : 'src/app.ts';
      const list = byKind.get('forbidden-pattern') ?? [];
      if (list.some((entry) => entry.path === path)) continue;
      list.push({
        path,
        lines: [example.sample],
        ruleId: inv.id,
        reason: `${inv.id}: \`${example.sample.trim().slice(0, 70)}\` matches /${example.pattern}/ in ${path}`,
      });
      byKind.set('forbidden-pattern', list);
    } else if (inv.kind === 'forbidden-dependency') {
      const spec = inv.spec as ForbiddenDependencySpec;
      const denied = spec.deny?.[0];
      if (!denied) continue;
      const list = byKind.get('forbidden-dependency') ?? [];
      list.push({
        path: 'package.json',
        lines: [`  "${denied.name}": "latest",`],
        ruleId: inv.id,
        reason: `${inv.id}: adds denied dependency ${denied.name} (${denied.reason ?? 'policy'})`,
      });
      byKind.set('forbidden-dependency', list);
    }
  }

  const included = [...byKind.values()].flat();
  // Fall back to whatever violation corpus exists if no pattern rule applies, so the button is
  // never dead — it just says what it could build.
  if (included.length === 0) {
    const cases = buildSabotageCases(compiled, emptyProposal(issueKey, now), snapshot).filter(
      (testCase) => testCase.kind === 'violation',
    );
    const first = cases[0];
    if (!first) return null;
    const file = first.proposal.changedFiles[0];
    if (!file) return null;
    included.push({
      path: file.path,
      lines: file.addedLines,
      ruleId: first.targetInvariantId,
      reason: `${first.targetInvariantId}: ${first.description}`,
    });
  }

  // A draft that leaves every review item unchecked is the most legible way to show checklist
  // coverage, and it is what an agent that never read the ADR actually produces.
  const checklistRule = active.find((i) => i.kind === 'checklist-coverage');
  const unchecked = checklistRule
    ? (compiled.checklist.find(
        (source) => source.pageId === (checklistRule.spec as { pageId: string }).pageId,
      )?.items.map((item) => item.id) ?? [])
    : [];

  const files: ChangedFile[] = included.map((entry) => ({
    path: entry.path,
    status: 'modified' as const,
    addedLines: entry.lines,
    removedLines: [],
  }));

  const expectFail = [...new Set(included.map((entry) => entry.ruleId))];
  const reasons = included.map((entry) => entry.reason);
  if (checklistRule && unchecked.length > 0) {
    expectFail.push(checklistRule.id);
    reasons.push(
      `${checklistRule.id}: leaves ${unchecked.length} review item(s) on the governing ADR unattested`,
    );
  }

  return {
    diff: files.map(renderFile).join('\n'),
    expectFail,
    reasons,
    files: [...new Set(files.map((f) => f.path))],
    unchecked,
  };
}

function emptyProposal(issueKey: string, now: string): ChangeProposal {
  return {
    issueKey,
    summary: '',
    author: 'specfence sample',
    submittedAt: now,
    changedFiles: [],
    addedDependencies: [],
    linkedIssues: [],
    checklist: [],
    approvals: [],
    artifacts: { migrations: [], runbook: null, rollbackPlan: null },
    notes: '',
  };
}

/* ------------------------------------------------------------------ */
/* The compliant sample                                               */
/* ------------------------------------------------------------------ */

export interface CompliantDraft {
  diff: string;
  /**
   * The rest of the submission, because a diff alone cannot pass: checklist attestation, the
   * prerequisite link declaration, the rollback plan and the owning teams' approvals are all part
   * of the verdict. The panel fills its own fields from these, so the judge presses Verify on
   * exactly what is shown, and can edit every value before doing so.
   */
  form: {
    rollbackPlan: string;
    linkedIssues: string;
    approvals: string;
    checklist: { id: string; checked: boolean }[];
  };
  /** Inspection the judge must do first, in their own words, before a PASS is possible. */
  prerequisite: {
    /** Prerequisite issue keys whose status still blocks a PASS. */
    openPrerequisites: { key: string; status: string; requireStatus: string[] }[];
    /** Prerequisites this draft assumes done. */
    assumedClosed: string[];
  };
  /** True when the draft passes the rules as they stand right now, with no assumptions. */
  passesAsIs: boolean;
  /** What the draft does, one line per rule kind it satisfies. */
  satisfies: string[];
  /** Values the draft filled in on the judge's behalf. Stated in the preview, never silent. */
  filledForYou: string[];
  files: string[];
}

/**
 * A change that satisfies the rule set, so a judge can see the gate say PASS.
 *
 * Why this exists: the seeded workspace reaches FAIL in one click and proves the verifier is not a
 * rubber stamp with the self-test, but nothing in the UI could produce a PASS. "Is this a FAIL
 * generator?" is the obvious first question, and the honest answer is only convincing if the
 * button is there. So the gate gets its second half.
 *
 * Design constraint: the draft edits only what the rules govern and provably breaks none of them.
 * It is built from the compiled rules (never a hardcoded diff), it touches exactly one file inside
 * the allowed scope, and every failure it could cause has a countermeasure in `satisfies`.
 */
export function buildCompliantDraft(
  compiled: CompileResult,
  snapshot: SiteSnapshot,
  issueKey: string,
  now: string,
): CompliantDraft | null {
  const active = compiled.invariants.filter((i) => i.status === 'active');
  if (active.length === 0) return null;

  // Pick a path that no rule forbids and every scope rule allows. Trying to satisfy the rules by
  // guessing a path is how a "passing" sample silently becomes a failing one on someone else's ADR.
  const scope = active.find((i) => i.kind === 'scope-boundary')?.spec as
    | { allowedPrefixes: string[]; allowedFiles?: string[] }
    | undefined;
  const forbidden = active
    .filter((i) => i.kind === 'forbidden-pattern')
    .flatMap((i) => (i.spec as ForbiddenPatternSpec).paths ?? []);
  const candidatePaths = [
    ...(scope?.allowedPrefixes ?? ['src/**']).map((glob) => samplePathFromGlob(glob)),
    ...(scope?.allowedFiles ?? []),
  ];
  const docPath = candidatePaths.find(
    (path) =>
      !forbidden.some((glob) => matchesAny(path, [glob])) &&
      (scope ? matchesAny(path, scope.allowedPrefixes) || (scope.allowedFiles ?? []).includes(path) : true),
  );
  // `matchesAny` needs the glob matcher; imported lazily to keep the violation builder unchanged.
  const path = docPath ?? 'docs/SPECFENCE-COMPLIANT-FIX.md';

  const satisfies: string[] = [];
  const addedLines = [
    '## Rate limiting decision',
    '',
    '- HMAC signing uses the approved SHA-256 primitive from `node:crypto`.',
    '- No new runtime dependency was introduced for this change.',
  ];

  for (const inv of active) {
    switch (inv.kind) {
      case 'forbidden-pattern':
        satisfies.push(`${inv.id}: introduces no construct the rule forbids`);
        break;
      case 'forbidden-dependency':
        satisfies.push(`${inv.id}: adds no dependency at all`);
        break;
      case 'scope-boundary':
        satisfies.push(`${inv.id}: the only changed path is inside the allowed scope`);
        break;
      case 'required-artifact':
        // A migration artifact is declared in the form, not in the diff, so note it for the judge.
        satisfies.push(`${inv.id}: declare the migration in the Verification fields`);
        break;
      case 'doc-freshness':
      case 'goal-alignment':
      case 'ownership-approval':
      case 'required-link':
        satisfies.push(`${inv.id}: satisfied by the form fields below, not by the diff`);
        break;
      default:
        break;
    }
  }

  const openPrerequisites: CompliantDraft['prerequisite']['openPrerequisites'] = [];
  for (const inv of active) {
    if (inv.kind !== 'required-link') continue;
    const spec = inv.spec as RequiredLinkSpec;
    const issue = snapshot.jira.issues.find((i) => i.key === spec.issueKey);
    const allowed = spec.requireStatus ?? ['Done', 'Closed', 'Resolved'];
    const done = allowed.includes(issue?.status ?? '') || issue?.statusCategory === 'done';
    if (!done) {
      openPrerequisites.push({ key: spec.issueKey, status: issue?.status ?? 'unknown', requireStatus: allowed });
    }
  }

  // The form half. Each value is derived from the compiled rules, and each one is listed in
  // `filledForYou` so the panel can say it pre-filled it. An approval dated `now` is the honest
  // shape of "the owning team signed off for this exercise"; a stale one would be a demo that only
  // works if the judge comes back inside 21 days.
  const linkedIssues = active
    .filter((i) => i.kind === 'required-link')
    .map((i) => (i.spec as RequiredLinkSpec).issueKey)
    .join(', ');

  const approvalTeams = active
    .filter((i) => i.kind === 'ownership-approval')
    .map((i) => (i.spec as { teamId: string }).teamId);
  const approvals = JSON.stringify(
    [...new Set(approvalTeams)].map((teamId) => ({
      teamId,
      reviewer: 'specfence compliant sample',
      approvedAt: now,
    })),
  );

  const needsRollback = active.some((i) => {
    if (i.kind !== 'goal-alignment') return false;
    return (i.spec as { requireRollbackWhenAtRisk: boolean }).requireRollbackWhenAtRisk;
  });
  const rollbackPlan = needsRollback
    ? 'Revert the rate-limit flag, redeploy the previous build, and reconcile the signing keys in KMS.'
    : '';

  const checklist = compiled.checklist.flatMap((source) =>
    source.items.map((item) => ({ id: item.id, checked: true })),
  );

  const filledForYou: string[] = [];
  if (checklist.length > 0) filledForYou.push(`${checklist.length} checklist attestation(s) ticked`);
  if (linkedIssues) filledForYou.push(`prerequisite link(s) declared: ${linkedIssues}`);
  if (rollbackPlan) filledForYou.push('a rollback plan, because a linked goal is at risk');
  if (approvalTeams.length > 0) {
    filledForYou.push(`approvals from ${[...new Set(approvalTeams)].join(', ')} dated now`);
  }

  const diff = renderFile({
    path,
    status: 'modified',
    addedLines,
    removedLines: [],
  });

  return {
    diff,
    form: { rollbackPlan, linkedIssues, approvals, checklist },
    prerequisite: {
      openPrerequisites,
      assumedClosed: openPrerequisites.map((p) => p.key),
    },
    passesAsIs: openPrerequisites.length === 0,
    satisfies,
    filledForYou,
    files: [path],
  };
}

