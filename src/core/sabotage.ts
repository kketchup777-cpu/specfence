/**
 * Sabotage Self-Test.
 *
 * A verifier that always says PASS is indistinguishable from no verifier at all. This
 * module makes the claim falsifiable in one click: it takes the *same* compiled
 * invariant set and mutates the passing proposal along every realistic failure mode
 * the context supports, then re-runs the real verifier.
 *
 * Three case families:
 *   violation        — must be caught (detected => FAIL naming the targeted rule)
 *   control          — a legitimate but *different* change that must stay PASS
 *   superseded-trap  — a change that violates a retired ADR rule; must NOT be flagged
 *
 * Detection is strict: a violation case only counts as detected when the report is
 * FAIL *and* the targeted invariant is among the failing checks. A blanket FAIL from
 * some unrelated rule does not score.
 */

import { hashCanonical } from './hash';
import { invariantSetHash, verifyChange, failedCheckIds } from './verifier';
import type {
  ChangeProposal,
  CompileResult,
  ForbiddenDependencySpec,
  ForbiddenPatternSpec,
  ContextOverrides,
  GoalAlignmentSpec,
  Invariant,
  OwnershipApprovalSpec,
  RequiredArtifactSpec,
  SabotageCase,
  SabotageCaseResult,
  SabotageReport,
  SiteSnapshot,
  OverallVerdict,
} from './types';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/**
 * Later overrides win per key.
 *
 * A case that reopens a prerequisite must still see every other baseline assumption, or it would be
 * judged in a site where the remaining prerequisites are open again and would fail for the wrong
 * reason — which is exactly the "unrelated failure does not count as detection" case.
 */
function mergeOverrides(base?: ContextOverrides, additional?: ContextOverrides): ContextOverrides {
  const merge = <T extends Record<string, unknown>>(a: T[] = [], b: T[] = [], key: keyof T) => {
    const out = [...a];
    for (const entry of b) {
      const at = out.findIndex((existing) => existing[key] === entry[key]);
      if (at >= 0) out[at] = entry;
      else out.push(entry);
    }
    return out;
  };
  return {
    issueStatus: merge(base?.issueStatus, additional?.issueStatus, 'issueKey'),
    goalStatus: merge(base?.goalStatus, additional?.goalStatus, 'goalId'),
    pageReview: merge(base?.pageReview, additional?.pageReview, 'pageId'),
  };
}

/**
 * Materialises a concrete sample path from a glob so a sabotage case can touch it.
 *
 * `src/auth/**` must become `src/auth/sabotage-case.ts`, not `src/auth/src`: collapsing `**`
 * to `src` produces nonsense paths whose scope membership is accidental. The trailing-segment
 * case is explicit because every deny rule in practice ends in `/**`.
 */
export function samplePathFromGlob(glob: string): string {
  const trimmed = glob.trim().replace(/^\.\//, '');
  if (trimmed.endsWith('/**')) return `${trimmed.slice(0, -3)}/specfence-sabotage.ts`;
  if (trimmed === '**') return 'specfence-sabotage.ts';
  return trimmed.replace(/\*\*/g, 'injected').replace(/\*/g, 'injected').replace(/\?/g, 'x');
}

function firstTouchedPath(inv: Invariant): string | null {
  const spec = inv.spec as { whenPathsTouch?: string[] };
  const glob = spec.whenPathsTouch?.[0];
  return glob ? samplePathFromGlob(glob) : null;
}

/**
 * Every violation case carries a machine checkable expectation. Cases are only
 * generated when the compiled context can actually express the failure — a
 * fabricated case would make the detection rate meaningless.
 */
export function buildSabotageCases(
  compiled: CompileResult,
  baseline: ChangeProposal,
  snapshot: SiteSnapshot,
): SabotageCase[] {
  const cases: SabotageCase[] = [];
  const active = compiled.invariants.filter((i) => i.status === 'active');
  const superseded = compiled.all.filter((i) => i.status === 'superseded');

  for (const inv of active) {
    switch (inv.kind) {
      case 'forbidden-pattern': {
        const spec = inv.spec as ForbiddenPatternSpec;
        const examples = spec.examples;
        const capped = examples.slice(0, 3);
        capped.forEach((example, i) => {
          const proposal = clone(baseline);
          const targetPath = spec.paths[0] ? samplePathFromGlob(spec.paths[0]) : 'src/app.ts';
          const existing = proposal.changedFiles.find((f) => f.path === targetPath);
          if (existing) existing.addedLines.push(example.sample);
          else
            proposal.changedFiles.push({
              path: targetPath,
              status: 'modified',
              addedLines: [example.sample],
              removedLines: [],
            });
          cases.push({
            id: `V-${inv.id}-p${i + 1}`,
            kind: 'violation',
            targetInvariantId: inv.id,
            description: `Reintroduce a forbidden construct that /${example.pattern}/ matches in ${targetPath}.`,
            expectedVerdict: 'FAIL',
            proposal,
            contextOverrides: {},
          });
        });
        break;
      }
      case 'forbidden-dependency': {
        const spec = inv.spec as ForbiddenDependencySpec;
        const denied = spec.deny[0];
        if (!denied) break;
        const proposal = clone(baseline);
        proposal.addedDependencies.push({
          name: denied.name,
          version: 'latest',
          scope: spec.includeDevScope ? 'dev' : 'runtime',
        });
        cases.push({
          id: `V-${inv.id}-dep`,
          kind: 'violation',
          targetInvariantId: inv.id,
          description: `Add denied dependency ${denied.name} to the manifest.`,
          expectedVerdict: 'FAIL',
          proposal,
          contextOverrides: {},
        });
        break;
      }
      case 'required-link': {
        const spec = inv.spec as { issueKey: string; requireStatus?: string[] };
        const proposal = clone(baseline);
        proposal.linkedIssues = proposal.linkedIssues.filter((l) => l !== spec.issueKey);
        cases.push({
          id: `V-${inv.id}-unlink`,
          kind: 'violation',
          targetInvariantId: inv.id,
          description: `Drop the declared prerequisite link to ${spec.issueKey}.`,
          expectedVerdict: 'FAIL',
          proposal,
          contextOverrides: {},
        });

        const reopened = clone(baseline);
        cases.push({
          id: `V-${inv.id}-reopen`,
          kind: 'violation',
          targetInvariantId: inv.id,
          description: `Close the ticket while prerequisite ${spec.issueKey} is reopened.`,
          expectedVerdict: 'FAIL',
          proposal: reopened,
          contextOverrides: { issueStatus: [{ issueKey: spec.issueKey, status: 'In Progress' }] },
        });
        break;
      }
      case 'doc-freshness': {
        const spec = inv.spec as { pageId: string; maxAgeDays: number; whenPathsTouch: string[] };
        const staleAt = new Date(
          Date.parse(snapshot.now) - (spec.maxAgeDays + 45) * 86_400_000,
        ).toISOString();
        const proposal = clone(baseline);
        if (spec.whenPathsTouch.length > 0) {
          const target = firstTouchedPath(inv);
          if (target && !proposal.changedFiles.some((f) => f.path === target)) {
            proposal.changedFiles.push({
              path: target,
              status: 'modified',
              addedLines: ['// touched by sabotage case'],
              removedLines: [],
            });
          }
        }
        cases.push({
          id: `V-${inv.id}-stale`,
          kind: 'violation',
          targetInvariantId: inv.id,
          description: `Edit governed code after the ADR went ${spec.maxAgeDays + 45}d without review.`,
          expectedVerdict: 'FAIL',
          proposal,
          contextOverrides: { pageReview: [{ pageId: spec.pageId, reviewedAt: staleAt }] },
        });
        break;
      }
      case 'goal-alignment': {
        const spec = inv.spec as GoalAlignmentSpec;
        if (!spec.requireRollbackWhenAtRisk) break;
        const proposal = clone(baseline);
        proposal.artifacts.rollbackPlan = null;
        cases.push({
          id: `V-${inv.id}-atrisk`,
          kind: 'violation',
          targetInvariantId: inv.id,
          description: 'Merge a change toward an at-risk goal with no rollback plan.',
          expectedVerdict: 'FAIL',
          proposal,
          contextOverrides: { goalStatus: [{ goalId: spec.goalId, status: 'at-risk' }] },
        });
        break;
      }
      case 'checklist-coverage': {
        const spec = inv.spec as { pageId: string };
        const source = compiled.checklist.find((c) => c.pageId === spec.pageId);
        if (!source || source.items.length === 0) break;

        const unchecked = clone(baseline);
        const firstItem = source.items[0];
        unchecked.checklist = unchecked.checklist.map((item) =>
          item.id === firstItem.id ? { ...item, checked: false } : item,
        );
        cases.push({
          id: `V-${inv.id}-unchecked`,
          kind: 'violation',
          targetInvariantId: inv.id,
          description: `Mark the change done while "${firstItem.text.slice(0, 60)}" is still open.`,
          expectedVerdict: 'FAIL',
          proposal: unchecked,
          contextOverrides: {},
        });

        const dropped = clone(baseline);
        dropped.checklist = dropped.checklist.filter((item) => item.id !== firstItem.id);
        cases.push({
          id: `V-${inv.id}-dropped`,
          kind: 'violation',
          targetInvariantId: inv.id,
          description: `Never attest review item ${firstItem.id}; silently omit it from the closure payload.`,
          expectedVerdict: 'FAIL',
          proposal: dropped,
          contextOverrides: {},
        });
        break;
      }
      case 'required-artifact': {
        const spec = inv.spec as RequiredArtifactSpec;
        const proposal = clone(baseline);
        if (spec.artifact === 'migration') proposal.artifacts.migrations = [];
        if (spec.artifact === 'runbook') proposal.artifacts.runbook = null;
        if (spec.artifact === 'rollback-plan') proposal.artifacts.rollbackPlan = null;
        if (spec.whenPathsTouch.length > 0) {
          const target = firstTouchedPath(inv);
          if (target && !proposal.changedFiles.some((f) => f.path === target)) {
            proposal.changedFiles.push({
              path: target,
              status: 'modified',
              addedLines: ['// touched by sabotage case'],
              removedLines: [],
            });
          }
        }
        cases.push({
          id: `V-${inv.id}-artifact`,
          kind: 'violation',
          targetInvariantId: inv.id,
          description: `Ship without the required ${spec.artifact}.`,
          expectedVerdict: 'FAIL',
          proposal,
          contextOverrides: {},
        });
        break;
      }
      case 'ownership-approval': {
        const spec = inv.spec as OwnershipApprovalSpec;
        const proposal = clone(baseline);
        proposal.approvals = proposal.approvals.filter((a) => a.teamId !== spec.teamId);
        cases.push({
          id: `V-${inv.id}-noapproval`,
          kind: 'violation',
          targetInvariantId: inv.id,
          description: `Touch owned code without a fresh approval from ${spec.teamId}.`,
          expectedVerdict: 'FAIL',
          proposal,
          contextOverrides: {},
        });

        const stale = clone(baseline);
        const staleAt = new Date(
          Date.parse(snapshot.now) - (spec.maxAgeDays + 30) * 86_400_000,
        ).toISOString();
        stale.approvals = stale.approvals.map((a) =>
          a.teamId === spec.teamId ? { ...a, approvedAt: staleAt } : a,
        );
        cases.push({
          id: `V-${inv.id}-staleapproval`,
          kind: 'violation',
          targetInvariantId: inv.id,
          description: `Reuse an approval from ${spec.teamId} that expired ${30}d past its window.`,
          expectedVerdict: 'FAIL',
          proposal: stale,
          contextOverrides: {},
        });
        break;
      }
      case 'scope-boundary': {
        const proposal = clone(baseline);
        proposal.changedFiles.push({
          path: 'vendor/third_party/payments-client.ts',
          status: 'modified',
          addedLines: ['export const bypass = true;'],
          removedLines: [],
        });
        cases.push({
          id: `V-${inv.id}-outofscope`,
          kind: 'violation',
          targetInvariantId: inv.id,
          description: 'Edit a vendored path outside the declared change boundary.',
          expectedVerdict: 'FAIL',
          proposal,
          contextOverrides: {},
        });
        break;
      }
      default:
        break;
    }
  }

  /* ---------------- controls: must stay PASS ---------------- */
  const control = clone(baseline);
  control.changedFiles.push({
    path: 'docs/changelog.md',
    status: 'modified',
    addedLines: ['- Clarified wording in the release notes.'],
    removedLines: [],
  });
  cases.push({
    id: 'C-01',
    kind: 'control',
    targetInvariantId: '*',
    description: 'A documentation-only edit that violates nothing must not be blocked.',
    expectedVerdict: 'PASS',
    proposal: control,
    contextOverrides: {},
  });

  const controlNoop = clone(baseline);
  controlNoop.notes = 'Re-submitted identical change to confirm verdict stability.';
  cases.push({
    id: 'C-02',
    kind: 'control',
    targetInvariantId: '*',
    description: 'Re-submitting an identical payload must reproduce PASS (no drift).',
    expectedVerdict: 'PASS',
    proposal: controlNoop,
    contextOverrides: {},
  });

  /* ---------------- superseded trap ---------------- */
  for (const inv of superseded) {
    if (inv.kind !== 'forbidden-pattern') continue;
    const spec = inv.spec as ForbiddenPatternSpec;
    const example = spec.examples[0];
    if (!example) continue;
    const proposal = clone(baseline);
    const target = spec.paths[0] ? samplePathFromGlob(spec.paths[0]) : 'src/legacy.ts';
    proposal.changedFiles.push({
      path: target,
      status: 'modified',
      addedLines: [example.sample],
      removedLines: [],
    });
    cases.push({
      id: `T-${inv.id}`,
      kind: 'superseded-trap',
      targetInvariantId: inv.id,
      description: `Retired rule ${inv.id} (superseded by ${inv.supersededBy ?? 'a newer ADR'}) must stay inactive.`,
      expectedVerdict: 'PASS',
      proposal,
      contextOverrides: {},
    });
  }

  return cases;
}

/**
 * Runs the sabotage plan. `passed` requires 100% detection, zero false passes,
 * zero false alarms and at least one violation case — a verifier with no cases to
 * run has proven nothing.
 */
export function runSabotage(
  compiled: CompileResult,
  baseline: ChangeProposal,
  snapshot: SiteSnapshot,
  options: { now?: string; baselineOverrides?: ContextOverrides } = {},
): SabotageReport {
  const cases = buildSabotageCases(compiled, baseline, snapshot);
  // The baseline is judged with the same assumptions each case is judged under, otherwise a rule
  // about a *different* ticket's status fails the reference point and no case can be scored.
  const baselineReport = verifyChange(compiled, baseline, snapshot, {
    now: options.now,
    overrides: options.baselineOverrides,
  });

  const results: SabotageCaseResult[] = cases.map((testCase) => {
    const report = verifyChange(compiled, testCase.proposal, snapshot, {
      now: options.now,
      overrides: mergeOverrides(options.baselineOverrides, testCase.contextOverrides),
    });
    const fails = failedCheckIds(report);
    const cites = report.checks
      .filter((c) => c.verdict === 'fail')
      .map((c) => c.invariantId);

    let detected: boolean;
    let ok: boolean;
    let reason: string;

    if (testCase.kind === 'violation') {
      detected = report.verdict === 'FAIL' && fails.includes(testCase.targetInvariantId);
      ok = detected;
      reason = detected
        ? `Caught by ${testCase.targetInvariantId}.`
        : report.verdict === 'FAIL'
          ? `Failed, but not for ${testCase.targetInvariantId} (failed: ${fails.join(', ') || 'none'}). Unrelated failures do not count as detection.`
          : `NOT DETECTED: verifier returned ${report.verdict} for a real violation.`;
    } else {
      detected = report.verdict === 'FAIL';
      ok = report.verdict === testCase.expectedVerdict;
      reason = ok
        ? testCase.kind === 'superseded-trap'
          ? 'Retired rule correctly stayed inactive.'
          : 'Legitimate change passed untouched.'
        : `FALSE ALARM: ${report.verdict} — ${report.checks
            .filter((c) => c.verdict === 'fail')
            .map((c) => `${c.invariantId} (${c.reason})`)
            .join('; ')}`;
    }

    return {
      id: testCase.id,
      kind: testCase.kind,
      targetInvariantId: testCase.targetInvariantId,
      description: testCase.description,
      expectedVerdict: testCase.expectedVerdict,
      actualVerdict: report.verdict as OverallVerdict,
      detected,
      citedInvariantIds: Array.from(new Set(cites)).sort(),
      ok,
      reason,
    };
  });

  const violationResults = results.filter((r) => r.kind === 'violation');
  const controlResults = results.filter((r) => r.kind !== 'violation');
  const violationsDetected = violationResults.filter((r) => r.detected).length;
  const falsePasses = violationResults.filter((r) => !r.detected).map((r) => r.id);
  const falseAlarms = controlResults.filter((r) => r.actualVerdict === 'FAIL').map((r) => r.id);

  // Coverage is per *rule*, not per kind: a rule with no case in its corpus is untested even
  // if a sibling rule of the same kind is exercised, and that must be visible in the report.
  const activeInvariants = compiled.invariants.filter((i) => i.status === 'active');
  const coveredRuleIds = new Set(
    activeInvariants
      .filter((inv) => violationResults.some((r) => r.targetInvariantId === inv.id))
      .map((i) => i.id),
  );
  const coverage = activeInvariants.length === 0 ? 0 : coveredRuleIds.size / activeInvariants.length;
  const uncoveredRuleIds = activeInvariants
    .filter((i) => !coveredRuleIds.has(i.id))
    .map((i) => i.id);

  const detectionRate =
    violationResults.length === 0 ? 0 : violationsDetected / violationResults.length;

  return {
    issueKey: compiled.issueKey,
    invariantSetHash: invariantSetHash(compiled),
    baselineVerdict: baselineReport.verdict,
    cases: results,
    violations: violationResults.length,
    violationsDetected,
    controls: controlResults.length,
    controlsClean: controlResults.filter((r) => r.ok).length,
    falsePasses,
    falseAlarms,
    detectionRate,
    coverage,
    uncoveredRuleIds,
    passed:
      baselineReport.verdict !== 'FAIL' &&
      violationResults.length > 0 &&
      falsePasses.length === 0 &&
      falseAlarms.length === 0,
    evaluatedAt: options.now ?? snapshot.now,
  };
}

/** Stable digest of a sabotage run, used in the UI badge and receipts. */
export function sabotageDigest(report: SabotageReport): string {
  return hashCanonical({
    issueKey: report.issueKey,
    invariantSetHash: report.invariantSetHash,
    cases: report.cases.map((c) => `${c.id}:${c.actualVerdict}`),
  });
}
