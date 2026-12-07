/**
 * Unified diff -> ChangeProposal.
 *
 * This is the bridge between an external coding agent (Claude Code / Cursor / Codex
 * piping `git diff`) and SpecFence's deterministic verifier. It deliberately does not
 * need a real git checkout: the MCP tool receives text, and text is enough.
 *
 * Honest failure mode: anything unparseable is preserved in `notes`, so the receipt
 * shows exactly what the verifier did and did not see.
 */

import { normalizeProposal, proposalFingerprint } from './proposal.ts';
import type { ChangeProposal, ChangedFile, DependencyChange } from './types.ts';

export interface DiffParseOptions {
  issueKey: string;
  summary?: string;
  author?: string;
  submittedAt: string;
  /** Checklist attestations carried alongside the diff (MCP/UI payload). */
  checklist?: ChangeProposal['checklist'];
  approvals?: ChangeProposal['approvals'];
  linkedIssues?: string[];
  artifacts?: Partial<ChangeProposal['artifacts']>;
}

const DIFF_GIT = /^diff --git a\/(.+?) b\/(.+)$/;
const PLUS_HEADER = /^\+\+\+ b\/(.+)$/;
/** `"name": "1.2.3"` inside a package.json hunk. */
const DEP_LINE = /^\+\s*"(@?[^"]+)"\s*:\s*"([~^]?[^"]*)"\s*,?\s*$/;
const SECTION_LINE = /^@@.+@@\s*(.*)$/;

const DEV_ONLY = /^(vitest|jest|mocha|ava|tap|tsx|nodemon|eslint|prettier|typescript|@types\/|@vitest\/|@testing-library\/)/;

export function parseUnifiedDiff(diff: string, options: DiffParseOptions): ChangeProposal {
  const files: ChangedFile[] = [];
  const dependencies: DependencyChange[] = [];
  const notes: string[] = [];

  let current: ChangedFile | null = null;
  let inDependencyManifest = false;
  let sawHunk = false;

  const manifestScope = (manifestPath: string): 'runtime' | 'dev' | 'unknown' => {
    const base = manifestPath.split('/').pop() ?? manifestPath;
    if (base !== 'package.json') return 'unknown';
    return 'runtime';
  };

  const startFile = (path: string, status: ChangedFile['status'] = 'modified'): void => {
    if (current && current.path === path) return;
    current = { path, status, addedLines: [], removedLines: [] };
    files.push(current);
    inDependencyManifest = manifestScope(path) !== 'unknown';
    sawHunk = false;
  };

  for (const rawLine of diff.split(/\r?\n/)) {
    const line = rawLine.replace(/\r$/, '');

    const diffGit = DIFF_GIT.exec(line);
    if (diffGit) {
      startFile(diffGit[2]);
      continue;
    }

    if (line.startsWith('new file mode')) {
      if (current) current.status = 'added';
      continue;
    }
    if (line.startsWith('deleted file mode')) {
      if (current) current.status = 'deleted';
      continue;
    }
    if (line.startsWith('similarity index') || line.startsWith('index ')) continue;
    if (line.startsWith('rename from ')) continue;
    if (line.startsWith('rename to ')) {
      if (current) current.status = 'renamed';
      continue;
    }

    if (line.startsWith('--- ')) continue;

    const plus = PLUS_HEADER.exec(line);
    if (plus) {
      const existing = files.find((f) => f.path === plus[1]);
      if (existing) {
        current = existing;
        inDependencyManifest = manifestScope(existing.path) !== 'unknown';
      } else {
        startFile(plus[1]);
      }
      continue;
    }

    const section = SECTION_LINE.exec(line);
    if (section) {
      sawHunk = true;
      // A `devDependencies` hunk header changes how we classify the following adds.
      if (current && /devDependencies/.test(section[1] ?? '')) {
        inDependencyManifest = false;
      }
      continue;
    }

    if (!current) continue;
    if (line.startsWith('\\ No newline')) continue;

    if (line.startsWith('+')) {
      const added = line.slice(1);
      current.addedLines.push(added);
      if (inDependencyManifest) {
        const dep = DEP_LINE.exec(line);
        if (dep && !/^(name|version|description|main|type|license|private|scripts|engines)$/.test(dep[1])) {
          const name = dep[1];
          dependencies.push({
            name,
            version: dep[2] || '*',
            scope: DEV_ONLY.test(name) ? 'dev' : 'runtime',
          });
        }
      }
      continue;
    }
    if (line.startsWith('-')) {
      current.removedLines.push(line.slice(1));
      continue;
    }
  }

  if (files.length === 0) {
    notes.push('No `diff --git` or `+++ b/…` file header was recognised in the supplied text.');
  }
  for (const file of files) {
    if (file.addedLines.length === 0 && file.removedLines.length === 0 && file.status === 'modified') {
      notes.push(`${file.path}: header present but no changed lines were captured.`);
    }
  }
  if (files.length > 0 && !sawHunk) {
    notes.push('Diff parsed without `@@` hunk headers; line numbers in evidence are relative.');
  }

  const base = normalizeProposal({
    issueKey: options.issueKey,
    summary: options.summary ?? `Change proposed for ${options.issueKey}`,
    author: options.author ?? 'unknown-agent',
    submittedAt: options.submittedAt,
    changedFiles: files,
    addedDependencies: dedupe(dependencies),
    linkedIssues: options.linkedIssues ?? [],
    checklist: options.checklist ?? [],
    approvals: options.approvals ?? [],
    artifacts: {
      migrations: options.artifacts?.migrations ?? inferMigrations(files),
      runbook: options.artifacts?.runbook ?? inferArtifactFile(files, /(^|\/)runbook[^/]*\.md$/i),
      rollbackPlan: options.artifacts?.rollbackPlan ?? inferArtifactFile(files, /(^|\/)rollback[^/]*\.md$/i),
    },
    notes: notes.join('\n'),
  });

  return base;
}

/**
 * A change that *adds* a migration file has declared its migration. Inferring this keeps
 * honest agents from failing on paperwork they already did, without inventing evidence.
 */
function inferMigrations(files: ChangedFile[]): string[] {
  return files
    .filter((f) => f.status !== 'deleted')
    .filter((f) => /(^|\/)migrations?\//.test(f.path) || /\.sql$/i.test(f.path))
    .map((f) => f.path);
}

function inferArtifactFile(files: ChangedFile[], pattern: RegExp): string | null {
  const hit = files.find((f) => f.status !== 'deleted' && pattern.test(f.path));
  return hit ? hit.path : null;
}

function dedupe(deps: DependencyChange[]): DependencyChange[] {
  const seen = new Map<string, DependencyChange>();
  for (const dep of deps) seen.set(`${dep.name}:${dep.scope}`, dep);
  return Array.from(seen.values());
}

/** Convenience for the UI/MCP: parse a diff and stamp the real proposal digest. */
export function diffDigest(proposal: ChangeProposal): string {
  return proposalFingerprint(proposal);
}
