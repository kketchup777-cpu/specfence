/**
 * Proposal normalisation.
 *
 * Every entry point (Jira panel paste, Rovo action, MCP tool, eval harness) funnels
 * through `normalizeProposal` so that ordering differences in the submitted payload
 * cannot change a verdict or a receipt hash. Sorting here — not in the verifier — keeps
 * the verifier's evaluators simple and the fingerprints stable.
 */

import { hashCanonical } from './hash.ts';
import type { ChangeProposal, ChecklistItem } from './types.ts';

export function normalizeProposal(p: ChangeProposal): ChangeProposal {
  return {
    ...p,
    changedFiles: [...p.changedFiles]
      .map((f) => ({
        ...f,
        path: f.path.trim().replace(/^\.\//, ''),
        addedLines: [...f.addedLines],
        removedLines: [...f.removedLines],
      }))
      .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)),
    addedDependencies: [...p.addedDependencies].sort((a, b) =>
      a.name === b.name ? (a.scope < b.scope ? -1 : 1) : a.name < b.name ? -1 : 1,
    ),
    linkedIssues: Array.from(new Set(p.linkedIssues)).sort(),
    checklist: [...p.checklist]
      .map((c) => ({ id: c.id, text: c.text, checked: c.checked }))
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
    approvals: [...p.approvals].sort((a, b) =>
      a.teamId === b.teamId ? (a.approvedAt < b.approvedAt ? -1 : 1) : a.teamId < b.teamId ? -1 : 1,
    ),
    artifacts: {
      migrations: Array.from(new Set(p.artifacts.migrations)).sort(),
      runbook: p.artifacts.runbook,
      rollbackPlan: p.artifacts.rollbackPlan,
    },
  };
}

/** Compact digest of everything the verifier looked at, embedded in the receipt. */
export function proposalFingerprint(p: ChangeProposal): string {
  const normalized = normalizeProposal(p);
  return hashCanonical({
    issueKey: normalized.issueKey,
    files: normalized.changedFiles.map((f) => ({
      path: f.path,
      status: f.status,
      added: f.addedLines.length,
      removed: f.removedLines.length,
      addedHash: hashCanonical(f.addedLines),
      removedHash: hashCanonical(f.removedLines),
    })),
    deps: normalized.addedDependencies.map((d) => `${d.name}@${d.version}:${d.scope}`),
    links: normalized.linkedIssues,
    checklist: normalized.checklist.map((c) => `${c.id}:${c.checked}`),
    approvals: normalized.approvals.map((a) => `${a.teamId}:${a.approvedAt}`),
    artifacts: normalized.artifacts,
  });
}

export function checklistItems(items: { id: string; text: string; checked: boolean }[]): ChecklistItem[] {
  return items.map((i) => ({ id: i.id, text: i.text, checked: i.checked }));
}
