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
import type {
  ChangedFile,
  ChangeProposal,
  CompileResult,
  ForbiddenDependencySpec,
  ForbiddenPatternSpec,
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
