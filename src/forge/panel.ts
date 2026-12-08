import type { StoredReport } from './receipt-store';

/**
 * `getPanel` payload assembly — the contract DESIGN.md §5 specifies.
 *
 * Pure module: it takes already-loaded receipts/reports and shapes the panel payload. The
 * resolver does the I/O, so the payload shape is unit-testable without Forge, and the panel
 * and the offline demo render from the exact same structure.
 */

/**
 * @param {PanelInput} input
 * @param {'live'|'sample'} input.mode
 * @param {string} input.issueKey
 * @param {object} input.compiled           CompileResult
 * @param {object} input.requiredAttestations
 * @param {Array}  input.receipts           VerificationReceipt[]
 * @param {Array}  input.reports            stored StoredReport[] (may be null per index)
 * @param {string|null} input.selectedReceiptId
 * @param {string|null} input.brokenAt
 * @param {boolean} input.canSeed
 * @param {boolean} input.hasSample
 * @param {Array}  input.contextDiagnostics
 */
export interface PanelInput {
  mode: 'live' | 'sample';
  issueKey: string;
  site?: { cloudId: string; key: string; name: string } | null;
  compiled: {
    invariants: unknown[];
    pages: unknown[];
    checklist: unknown[];
    diagnostics: unknown[];
    fingerprint: string | null;
    all?: unknown[];
  } | null | undefined;
  requiredAttestations?: unknown;
  receipts?: { receiptId: string; verdict: string; evaluatedAt: string; hash: string; previousHash: string | null }[];
  reports?: (StoredReport | null)[];
  selectedReceiptId?: string | null;
  brokenAt: string | null;
  canSeed: boolean;
  hasSample: boolean;
  contextDiagnostics?: unknown[];
  /** What the seeder will create, so the button can say so before it is pressed. */
  seedPlan?: {
    spaceKey: string | null;
    projectKey: string;
    pages: number;
    issues: number;
    links: number;
  } | null;
}

export interface PanelPayload {
  ok: boolean;
  mode: 'live' | 'sample';
  state: string;
  issueKey: string | null;
  error?: { code: string; message: string } | null;
  site: { cloudId: string; key: string; name: string } | null;
  compiled: {
    invariants: unknown[];
    pages: unknown[];
    checklist: unknown[];
    diagnostics: unknown[];
    fingerprint: string | null;
    superseded: unknown[];
  };
  requiredAttestations: unknown;
  receipts: unknown[];
  selected: { receipt: unknown; report: unknown; author: string | null } | null;
  chain: { length: number; intact: boolean; brokenAt: string | null };
  canSeed: boolean;
  hasSample: boolean;
  contextDiagnostics: unknown[];
  /** What the seeder will create, so the button can say so before it is pressed. */
  seedPlan: {
    spaceKey: string | null;
    projectKey: string;
    pages: number;
    issues: number;
    links: number;
  } | null;
  report: unknown;
}

export function panelFor(input: PanelInput): PanelPayload {
  const receipts = input.receipts ?? [];
  const reports = input.reports ?? [];

  const summaries = receipts
    .map((receipt, index) => {
      const stored = reports[index] ?? null;
      return {
        receiptId: receipt.receiptId,
        verdict: receipt.verdict,
        author: stored?.author ?? null,
        evaluatedAt: receipt.evaluatedAt,
        hash: receipt.hash,
        previousHash: receipt.previousHash,
        count: stored?.report?.counts ?? null,
      };
    })
    .reverse();

  const wanted = input.selectedReceiptId ?? summaries[0]?.receiptId ?? null;
  const selectedIndex = receipts.findIndex((r) => r.receiptId === wanted);
  const selected =
    selectedIndex >= 0 && reports[selectedIndex]
      ? {
          receipt: receipts[selectedIndex],
          report: reports[selectedIndex].report,
          author: reports[selectedIndex].author ?? null,
        }
      : null;

  const state = deriveState({
    invariants: input.compiled?.invariants ?? [],
    receipts,
    selected,
    brokenAt: input.brokenAt,
    mode: input.mode,
  });

  return {
    ok: true,
    mode: input.mode,
    state,
    issueKey: input.issueKey,
    site: input.site ?? null,
    compiled: {
      invariants: input.compiled?.invariants ?? [],
      pages: input.compiled?.pages ?? [],
      checklist: input.compiled?.checklist ?? [],
      diagnostics: input.compiled?.diagnostics ?? [],
      fingerprint: input.compiled?.fingerprint ?? null,
      superseded: (input.compiled?.all ?? []).filter(
        (inv) => (inv as { status?: string }).status === 'superseded',
      ),
    },
    requiredAttestations: input.requiredAttestations ?? {
      checklistIds: [],
      linkedIssues: [],
      approvalTeams: [],
      needsRollbackPlan: false,
    },
    receipts: summaries,
    selected,
    chain: {
      length: receipts.length,
      intact: input.brokenAt === null,
      brokenAt: input.brokenAt,
    },
    canSeed: Boolean(input.canSeed),
    hasSample: Boolean(input.hasSample),
    seedPlan: input.seedPlan ?? null,
    contextDiagnostics: input.contextDiagnostics ?? [],
    // `report` is duplicated at the top level because the fence renderer reads it directly.
    report: selected?.report ?? null,
  };
}

function deriveState(input: {
  invariants: unknown[];
  receipts: unknown[];
  selected: unknown;
  brokenAt: string | null;
  mode: 'live' | 'sample';
}): string {
  const { invariants, receipts, selected, brokenAt, mode } = input;
  if (brokenAt) return 'chain-broken';
  if (invariants.length === 0) return 'no-context';
  if (receipts.length === 0 || !selected) return 'unchallenged';
  if (mode === 'sample') return 'sample';
  return 'checked';
}

/**
 * Explicit empty/error payload. Never returns fixture data: DESIGN.md §4's hard rule is that
 * a failed live compile shows `error` or `no-context`, not a demo.
 */
export function emptyPanel(
  state: 'error' | 'no-context',
  code: string,
  message: string,
  extras: {
    issueKey?: string | null;
    mode?: 'live' | 'sample';
    /**
     * Whether the viewer can run the seeder. A `no-context` panel without this is a dead end:
     * the whole point of the empty state is to offer a way out, and a judge installing from a
     * link cannot run a CLI action.
     */
    canSeed?: boolean;
    /** What the seeder will create, in the reader's words, before they press the button. */
    seedPlan?: PanelPayload['seedPlan'];
  } = {},
) {
  return {
    ok: state !== 'error',
    mode: extras.mode ?? 'live',
    state,
    issueKey: extras.issueKey ?? null,
    error: state === 'error' ? { code, message } : null,
    site: null,
    compiled: { invariants: [], pages: [], checklist: [], diagnostics: [], fingerprint: null, superseded: [] },
    requiredAttestations: { checklistIds: [], linkedIssues: [], approvalTeams: [], needsRollbackPlan: false },
    receipts: [],
    selected: null,
    chain: { length: 0, intact: true, brokenAt: null },
    canSeed: Boolean(extras.canSeed),
    seedPlan: extras.seedPlan ?? null,
    hasSample: false,
    contextDiagnostics: [],
    report: null,
  };
}
