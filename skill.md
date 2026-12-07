---
name: specfence-gate
description: Verify a code change against the architecture decisions, Jira prerequisites and Teamwork Graph goals your Atlassian site has recorded, before you open a pull request or mark a ticket done. Use when finishing a Jira-linked change, when a reviewer asks whether a change is allowed by the ADRs, or when you need to prove a rule set still catches violations. Works with any MCP client (Claude Code, Cursor, Codex, MCP Inspector).
license: MIT
allowed-tools: get-decision-context verify-change-invariants run-sabotage-check record-verification-receipt
---

# SpecFence gate for coding agents

SpecFence is an Atlassian Forge app that compiles decisions stored outside your repository
— Confluence ADRs, Jira blocking links, Teamwork Graph goals — into typed invariants, and
checks a diff against them deterministically. It exposes those checks as MCP tools so you
can run the same gate an Atlassian reviewer sees in Jira.

There is no model in the verdict. Your client's model writes code; SpecFence decides whether
the change is allowed, and cites the document that says so.

## 1. Connect

The MCP endpoint is `https://mcp.atlassian.com/forge/<appId>`, where `<appId>` is the UUID in
the app's `manifest.yml` (`ari:cloud:ecosystem::app/<appId>`). Authentication is OAuth 2.1
through your Atlassian account.

Two admin prerequisites, both intentional and both reversible:

1. A site or organization admin must enable the app's tools under
   **Atlassian Administration → Apps → Sites → `<site>` → Connected apps**. External MCP
   exposure is off by default.
2. You complete the OAuth consent screen on first use.

Claude Code:

```bash
claude mcp add --transport http specfence https://mcp.atlassian.com/forge/<appId>
```

Cursor / generic MCP client (`mcp.json`):

```json
{
  "mcpServers": {
    "specfence": {
      "transport": "http",
      "url": "https://mcp.atlassian.com/forge/<appId>"
    }
  }
}
```

Codex and any client that speaks the MCP HTTP transport use the same URL. If your client
supports tool listing, you should see four tools after consent.

## 2. Discover the rules for an issue

Call `get-decision-context` with the Jira issue key:

```
get-decision-context({ issueKey: "PAY-4" })
```

The response lists every active invariant with its severity and the document it came from,
plus `requiredAttestations`:

- `checklistIds` — review items the verify call will demand, as `item-1`, `item-2`, …
- `linkedIssues` — prerequisite issue keys the change must declare
- `needsRollbackPlan` — true when a linked Teamwork Graph goal is at risk

If it returns zero invariants, stop and say so. Nothing governs the issue, and a PASS would
mean nothing was checked.

## 3. Verify the diff

```js
verify-change-invariants({
  issueKey: "PAY-4",
  diff: "<output of git diff --no-color>",
  checklist: '[{"id":"item-1","checked":true},{"id":"item-2","checked":true}]',
  linkedIssues: "PAY-91",
  rollbackPlan: "Revert image to 2026.11.4, drop rate_limit_bucket, replay ledger warmup."
})
```

Rules for honest use:

- Send the real diff, including `diff --git` headers. The tool parses files, added lines and
  `package.json` dependency additions from it.
- Attest checklist items by their real state. Marking an item `true` when the review did not
  happen is the exact failure this gate exists to catch.
- Include `rollbackPlan` only when you actually have one. An empty string is a failure, not
  an omission.

Response shape:

```json
{
  "ok": false,
  "message": "FAIL: 5/13 invariant(s) passed for PAY-4.\n…",
  "data": {
    "verdict": "FAIL",
    "counts": { "active": 13, "passed": 5, "failed": 8, "blockersFailed": 3 },
    "receipt": { "receiptId": "PAY-4-r1", "hash": "…", "previousHash": null },
    "checks": [
      {
        "invariantId": "INV-AUTH-03",
        "verdict": "fail",
        "severity": "blocker",
        "reason": "Prerequisite PAY-91 is closed but PAY-4 never declares the link…",
        "citation": { "type": "confluence-page", "title": "ADR-AUTH-03: Authentication & Crypto Policy v3" }
      }
    ]
  }
}
```

## 4. Prove the gate itself

```
run-sabotage-check({ issueKey: "PAY-4", diff: "<same diff>" })
```

This injects realistic violations into the current rule set and reports
`violationsDetected/violations`, `falsePasses`, `falseAlarms`, and rule-kind `coverage`.
A violation only counts as detected if the report fails *and* the targeted invariant is
among the failures — an unrelated failure does not score. If `falsePasses` is non-empty,
the gate missed a real violation; say so instead of trusting the previous verdict.

## 5. Record it

```
record-verification-receipt({ issueKey: "PAY-4", diff: "<same diff>" })
```

Writes a hash-chained receipt to Forge storage and posts the verdict as a Jira comment.
Receipts chain by `previousHash`, so editing an older receipt breaks every later hash. This
tool is a `CREATE` action: Atlassian automation-triggered agents cannot call it without a
human in the loop.

## Reporting rules for the agent

1. Lead with the verdict word: `PASS`, `WARN`, or `FAIL`.
2. List every failure as `rule id — what broke — the document that says so`.
3. Never downgrade a blocker to a suggestion.
4. Never claim a tool ran if it errored; report the error text.
5. `WARN` means a rule could not be evaluated. It is not permission to merge.
6. Quote the receipt id when you report a PASS, so the verdict is traceable in Jira.

## What this skill deliberately does not do

- It does not read your repository. You send the diff.
- It does not call an external model or an external service. All computation is inside the
  Atlassian platform (Forge functions), which is why the app qualifies as Runs on Atlassian.
- It does not approve anything. It reports. A human still merges.
