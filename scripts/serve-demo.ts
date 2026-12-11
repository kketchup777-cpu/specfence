/**
 * Offline demo server.
 *
 * Serves `demo/ui` (the panel built with `@forge/bridge` aliased to a local shim) and answers the
 * shim's `invoke()` calls. The answers come from the same `SpecFenceService` the real resolver
 * uses, pointed at a fixture gateway — so what a reviewer sees here is the product's real render
 * path, not a mock of it.
 *
 * This is a *review* tool: it binds to loopback, reads a fixture snapshot, and is never packaged
 * into the app.
 *
 * Query parameters:
 *   ?issue=PAY-4      which seeded issue to open
 *   ?submission=r1|r2 which stored submission to select
 *   ?state=<name>     force a state for screenshots (no-context, error, unchallenged, …)
 *   ?theme=dark|light sets the demo page theme (the panel itself follows the host)
 */

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compileContext } from '../src/core/compiler';
import { runSabotage } from '../src/core/sabotage';
import { verifyChange } from '../src/core/verifier';
import { buildReceipt } from '../src/core/receipt';
import type { ChangeProposal, VerificationReport } from '../src/core/types';
import { baselineDiff, badDiff, demoSnapshot } from '../fixtures/snapshot';
import { parseUnifiedDiff } from '../src/core/diff';
import { FixtureGateway } from '../src/forge/fixture-gateway';
import { MemoryStore } from '../src/forge/receipt-store';
import { SpecFenceService } from '../src/forge/service';
import { panelFor, emptyPanel } from '../src/forge/panel';
import { attestationsRequired } from '../src/forge/service';
import { buildSeedPlan } from '../src/forge/seed';
import { buildCompliantDraft, buildSampleDraft } from '../src/core/sample-draft';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const uiDir = join(repoRoot, 'demo', 'ui');
const port = Number(process.env.PORT ?? 4321);

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

/* ------------------------------------------------------------------ */
/* Fixture session                                                    */
/* ------------------------------------------------------------------ */

interface Submission {
  receiptId: string;
  author: string;
  report: VerificationReport;
  proposal: ChangeProposal;
  submittedAt: string;
  /** Set for submissions verified in this session; the seeded ones derive it from the report. */
  hash?: string;
}

/**
 * The demo's stored submissions, built once at startup from the fixture snapshot through the real
 * service. Order matters: the first entry is the newest in the panel's dropdown.
 */
function buildSession() {
  const service = new SpecFenceService({
    gateway: new FixtureGateway(),
    store: new MemoryStore(),
    now: () => demoSnapshot.now,
  });

  const workspace = JSON.parse(
    readFileSyncUtf8(join(repoRoot, 'demo', 'workspace.json')),
  ) as {
    submissions: { receiptId: string; author: string; report: VerificationReport; proposal: ChangeProposal; submittedAt: string }[];
    defaultSubmission: string;
  };

  return { service, workspace, live: [] as Submission[] };
}

function readFileSyncUtf8(path: string): string {
  if (!existsSync(path)) {
    throw new Error(`missing ${path}; run \`npm run build:demo\` first`);
  }
  return readFileSync(path, 'utf8');
}

function submissionsFor(issueKey: string): Submission[] {
  const { workspace } = session;
  // Newest first: submissions verified in this browser session outrank the seeded ones.
  return [...session.live, ...workspace.submissions]
    .filter(() => issueKey === workspace.issueKey)
    .map((s) => ({
      receiptId: s.receiptId,
      author: s.author,
      report: s.report,
      proposal: s.proposal,
      submittedAt: s.submittedAt,
    }));
}

let session: ReturnType<typeof buildSession>;

/* ------------------------------------------------------------------ */
/* Resolver shims                                                     */
/* ------------------------------------------------------------------ */

function getPanel(payload: Record<string, unknown>) {
  const forced = String(payload.__state ?? '');
  const issueKey = String(payload.issueKey ?? session.workspace.issueKey);

  if (forced === 'error') {
    return emptyPanel('error', 'GATEWAY_FAILED', `Reading ${issueKey} failed: simulated network error.`, {
      issueKey,
      mode: 'sample',
    });
  }
  if (forced === 'no-context') {
    return emptyPanel('no-context', 'ISSUE_NOT_FOUND', '', {
      issueKey,
      mode: 'sample',
      canSeed: true,
    });
  }

  const compiled = compileContext(demoSnapshot, issueKey);
  const submissions = submissionsFor(issueKey);

  if (forced === 'unchallenged') {
    return panelFor({
      mode: 'sample',
      issueKey,
      site: demoSnapshot.site,
      compiled,
      requiredAttestations: attestationsRequired(compiled),
      receipts: [],
      reports: [],
      selectedReceiptId: null,
      brokenAt: null,
      canSeed: false,
      hasSample: true,
      contextDiagnostics: [],
    });
  }

  const receipts = submissions.map((s) => ({
    receiptId: s.receiptId,
    verdict: s.report.verdict,
    evaluatedAt: s.submittedAt,
    hash: s.hash ?? buildReceipt(s.report, null).hash,
    previousHash: null,
  }));

  const reports = submissions.map((s) => ({
    receiptId: s.receiptId,
    issueKey,
    author: s.author,
    report: s.report,
    proposal: s.proposal,
    storedAt: s.submittedAt,
  }));

  return panelFor({
    mode: 'sample',
    issueKey,
    site: demoSnapshot.site,
    compiled,
    requiredAttestations: attestationsRequired(compiled),
    receipts,
    reports,
    // Default to the failing draft so the first thing rendered is the gate doing its job; the
    // panel's dropdown still lists every submission, newest first.
    selectedReceiptId: String(payload.receiptId ?? '') || session.workspace.defaultSubmission,
    brokenAt: forced === 'chain-broken' ? 'PAY-4-r1' : null,
    canSeed: false,
    hasSample: true,
    contextDiagnostics: compiled.diagnostics,
  });
}

function verifyDiff(payload: Record<string, unknown>) {
  const issueKey = String(payload.issueKey ?? session.workspace.issueKey);
  const diff = String(payload.diff ?? '');
  if (!diff.trim()) {
    return { ok: false, error: 'DIFF_REQUIRED', message: 'Paste the output of `git diff`.' };
  }

  const compiled = compileContext(demoSnapshot, issueKey);
  let checklist: { id: string; checked: boolean }[] = [];
  let approvals: { teamId: string; reviewer: string; approvedAt: string }[] = [];
  try {
    checklist = payload.checklist ? JSON.parse(String(payload.checklist)) : [];
    approvals = payload.approvals ? JSON.parse(String(payload.approvals)) : [];
  } catch {
    return { ok: false, error: 'BAD_REQUEST', message: 'checklist/approvals must be JSON.' };
  }

  const proposal: ChangeProposal = {
    issueKey,
    summary: 'Submitted from the offline demo',
    author: 'demo-user',
    submittedAt: demoSnapshot.now,
    changedFiles: [],
    addedDependencies: [],
    linkedIssues: String(payload.linkedIssues ?? '')
      .split(/[,\s]+/)
      .filter(Boolean),
    checklist,
    approvals,
    artifacts: {
      migrations: [],
      runbook: null,
      rollbackPlan: String(payload.rollbackPlan ?? '') || null,
    },
    notes: '',
  };

  // Parse the pasted diff with the real parser so the demo exercises it.
  const parsed = parseUnifiedDiff(diff, {
    issueKey,
    submittedAt: demoSnapshot.now,
    checklist,
    approvals,
    linkedIssues: proposal.linkedIssues,
    artifacts: { rollbackPlan: proposal.artifacts.rollbackPlan },
  });

  const report = verifyChange(compiled, parsed, demoSnapshot, { now: demoSnapshot.now });

  // Remember it, so the panel redraws the fence from this submission instead of resetting to the
  // seeded one. The real resolver writes a receipt and reloads; a demo that answered with a
  // verdict and then kept showing the old one would be the same lie in a smaller place.
  const receiptId = `demo-r${session.live.length + 90}`;
  const receipt = buildReceipt(report, null, receiptId);
  session.live.unshift({
    receiptId,
    author: 'demo-user',
    report,
    proposal: parsed,
    submittedAt: demoSnapshot.now,
    hash: receipt.hash,
  });

  return {
    ok: report.verdict !== 'FAIL',
    verdict: report.verdict,
    counts: report.counts,
    receiptId,
    invariantSetHash: report.invariantSetHash,
    checks: report.checks,
    warnings: report.warnings,
  };
}

function runDrill() {
  const compiled = compileContext(demoSnapshot, session.workspace.issueKey);
  const cleanSubmission = submissionsFor(session.workspace.issueKey).find(
    (s) => s.report.verdict === 'PASS',
  );
  if (!cleanSubmission) {
    return { ok: false, message: 'No passing submission to use as a baseline.' };
  }
  const report = runSabotage(compiled, cleanSubmission.proposal, demoSnapshot, {
    now: demoSnapshot.now,
  });
  return { ok: report.passed, report, baseline: cleanSubmission.receiptId };
}

function getPageRules(payload: Record<string, unknown>) {
  const pageId = String(payload.pageId ?? '');
  const page = demoSnapshot.confluence.pages.find((p) => p.id === pageId);
  if (!page) {
    return { ok: true, mode: 'sample', pageId, title: null, invariants: [], governs: [], diagnostics: [], state: 'no-context' };
  }
  const governing = demoSnapshot.jira.issues.filter((i) => i.adrPageIds.includes(pageId));
  const compiled = governing.length > 0 ? compileContext(demoSnapshot, governing[0].key) : null;
  return {
    ok: true,
    mode: 'sample',
    pageId,
    title: page.title,
    version: page.version,
    invariants: compiled ? compiled.all.filter((inv) => inv.source.id === pageId) : [],
    governs: governing.map((i) => i.key),
    diagnostics: compiled ? compiled.diagnostics.filter((d) => d.where.includes(pageId)) : [],
    state: 'rules',
  };
}

function seedSample() {
  const plan = buildSeedPlan(demoSnapshot);
  return {
    ok: true,
    openIssueKey: plan.issues[0]?.key ?? null,
    message: `Sample workspace already loaded: ${plan.pages.length} ADR pages and ${plan.issues.length} issues.`,
  };
}

const SHIMS: Record<string, (payload: Record<string, unknown>) => unknown> = {
  getPanel,
  verifyDiff,
  runDrill: () => runDrill(),
  getPageRules,
  seedSample: () => seedSample(),
  setMode: (payload) => ({ mode: payload.mode === 'live' ? 'live' : 'sample' }),
  getMode: () => ({ mode: 'sample' }),
  getSampleDiff: (payload) => {
      return { diff: payload.kind === 'clean' ? baselineDiff : badDiff };
  },
  // The demo panel has to offer the same two buttons as the real one, or the offline review shows a
  // product that does not exist. Both are generated from the compiled rules, exactly as on a site.
  getSampleDraft: (payload) => {
    const issueKey = String(payload.issueKey ?? 'PAY-4');
    const compiled = compileContext(demoSnapshot, issueKey);
    const draft = buildSampleDraft(compiled, demoSnapshot, issueKey, demoSnapshot.now);
    return draft ? { ok: true, draft } : { ok: false, message: 'No violation is expressible here.' };
  },
  getCompliantDraft: (payload) => {
    const issueKey = String(payload.issueKey ?? 'PAY-4');
    const compiled = compileContext(demoSnapshot, issueKey);
    const draft = buildCompliantDraft(compiled, demoSnapshot, issueKey, demoSnapshot.now);
    return draft ? { ok: true, draft } : { ok: false, message: 'No compliant change could be built.' };
  },
};

/* ------------------------------------------------------------------ */
/* HTTP                                                               */
/* ------------------------------------------------------------------ */

async function readBody(req: import('node:http').IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString('utf8');
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${port}`);

  if (url.pathname.startsWith('/__resolver/')) {
    const key = url.pathname.replace('/__resolver/', '');
    const shim = SHIMS[key];
    if (!shim) {
      res.writeHead(404, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: 'unknown resolver' }));
      return;
    }
    try {
      const body = await readBody(req);
      const payload = body ? (JSON.parse(body) as Record<string, unknown>) : {};
      const result = await shim(payload);
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (error) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'resolver_failed', message: String((error as Error).message ?? error) }));
    }
    return;
  }

  const requested = url.pathname === '/' ? '/index.html' : url.pathname;
  const safe = normalize(requested).replace(/^(\.\.[/\\])+/, '');
  const path = join(uiDir, safe);

  if (!path.startsWith(uiDir)) {
    res.writeHead(403).end('forbidden');
    return;
  }

  try {
    const body = await readFile(path);
    res.writeHead(200, {
      'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('not found');
  }
});

session = buildSession();

server.listen(port, '127.0.0.1', () => {
  console.log(`SpecFence demo: http://127.0.0.1:${port}`);
  console.log('  ?issue=PAY-4  ?submission=r1|r2  ?state=no-context|unchallenged|chain-broken|error');
  console.log('  /byline/index.html?page=910101  the Confluence byline popup for ADR-AUTH-03');
  console.log('Loopback only. Data: fixtures/snapshot.ts through the real service.');
});
