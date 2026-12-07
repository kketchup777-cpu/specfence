/**
 * Forge action handlers for `modules.action`.
 *
 * These are thin adapters: validate the shape, call `SpecFenceService`, return Markdown
 * for Rovo plus structured JSON for MCP clients. No business logic lives here, so the
 * same verdict is produced by tests that never load Forge.
 *
 * Authorisation note (brief Gotcha 3): we never trust an account id supplied in `inputs`.
 * The `context` object Forge passes is the only source of identity.
 */

import {
  SpecFenceService,
  handleGetContext,
  handleSabotage,
  handleVerifyChange,
  requireIssueKey,
} from './service.ts';
import { createGateway } from './runtime.ts';
import { resolveSpecFenceConfig } from './config.ts';
import { buildReceipt } from '../core/receipt.ts';
import { receiptMarkdown } from '../core/receipt.ts';
import { verifyChange } from '../core/verifier.ts';

interface ForgeActionContext {
  accountId?: string;
  cloudId?: string;
  extension?: { issue?: { key?: string } };
  issue?: { key?: string };
}

interface ForgeActionPayload {
  issueKey?: string;
  diff?: string;
  rollbackPlan?: string;
  checklist?: string;
  linkedIssues?: string;
  approvals?: string;
  spaceKey?: string;
  projectKey?: string;
}

function readIssueKey(payload: ForgeActionPayload, context: ForgeActionContext): string {
  return (
    payload.issueKey ??
    context.extension?.issue?.key ??
    context.issue?.key ??
    ''
  );
}

async function bootstrap(now?: string): Promise<{ service: SpecFenceService; config: ReturnType<typeof resolveSpecFenceConfig> }> {
  const config = resolveSpecFenceConfig();
  const bundle = await createGateway({ forceFixture: config.demoMode, now });
  const service = new SpecFenceService({
    gateway: bundle.gateway,
    store: bundle.store,
    now: () => now ?? new Date().toISOString(),
  });
  return { service, config };
}

export async function getContext(payload: ForgeActionPayload, context: ForgeActionContext) {
  const { service } = await bootstrap();
  return handleGetContext(service, {
    issueKey: readIssueKey(payload, context),
    accountId: context.accountId ?? '',
  });
}

export async function verifyChangeAction(payload: ForgeActionPayload, context: ForgeActionContext) {
  const { service } = await bootstrap();
  return handleVerifyChange(service, {
    issueKey: readIssueKey(payload, context),
    diff: payload.diff,
    rollbackPlan: payload.rollbackPlan,
    checklist: payload.checklist,
    linkedIssues: payload.linkedIssues,
    approvals: payload.approvals,
    accountId: context.accountId ?? '',
  });
}

export async function sabotageCheck(payload: ForgeActionPayload, context: ForgeActionContext) {
  const { service } = await bootstrap();
  return handleSabotage(service, {
    issueKey: readIssueKey(payload, context),
    diff: payload.diff,
    rollbackPlan: payload.rollbackPlan,
    checklist: payload.checklist,
    linkedIssues: payload.linkedIssues,
    approvals: payload.approvals,
    accountId: context.accountId ?? '',
  });
}

/**
 * The only writing action. It is deliberately `actionVerb: CREATE` so Atlassian
 * automation-triggered agents cannot craft receipts without a human present.
 */
export async function recordReceipt(payload: ForgeActionPayload, context: ForgeActionContext) {
  const issueKey = requireIssueKey({ issueKey: readIssueKey(payload, context) });
  if (!payload.diff) {
    return { ok: false, message: 'diff is required.', error: 'DIFF_REQUIRED' };
  }
  const { service } = await bootstrap();
  const snapshot = await service.loadSnapshot(issueKey);
  const proposal = (await service.evaluate({
    issueKey,
    diff: payload.diff,
    rollbackPlan: payload.rollbackPlan,
    checklist: payload.checklist,
    linkedIssues: payload.linkedIssues,
    approvals: payload.approvals,
  })).proposal;

  const compiled = await service.compile(issueKey);
  const report = verifyChange(compiled, proposal, snapshot);
  const previous = await service.receiptChain(issueKey);
  const receipt = buildReceipt(report, previous.length > 0 ? previous[previous.length - 1] : null);

  return {
    ok: report.verdict !== 'FAIL',
    message: receiptMarkdown(receipt),
    data: { receipt, verdict: report.verdict, counts: report.counts },
  };
}

export default {
  'action-get-context': getContext,
  'action-verify-change': verifyChangeAction,
  'action-sabotage-check': sabotageCheck,
  'action-record-receipt': recordReceipt,
};
