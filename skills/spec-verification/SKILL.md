---
name: spec-verification
description: Check a code change against architecture decision records, Jira prerequisites and Teamwork Graph goals, and report the exact rule that breaks. Use when finishing work on a Jira issue, before opening a pull request, or when someone asks whether a change is allowed by a decision recorded in Confluence.
allowed-tools: get-decision-context verify-change-invariants run-sabotage-check
---

# Verify a change against recorded decisions

SpecFence compiles the decisions that live outside the repository into typed invariants:
ADR pages in Confluence, blocking prerequisites in Jira, and goals in Teamwork Graph.
Your job is to run that gate and report what it says. You do not decide whether code is
good. The rules decide, and every rule cites the document that produced it.

## Procedure

1. **Compile the context.** Call `get-decision-context` with the issue key.
   Read `requiredAttestations` carefully:
   - `checklistIds` — review items from the governing ADR that will be demanded.
   - `linkedIssues` — prerequisites the change must declare.
   - `needsRollbackPlan` — set when a linked goal is at risk and a rollback plan is mandatory.

   If the response has zero invariants, stop. Tell the person nothing governs this issue,
   and that a PASS would mean nothing was checked. Do not invent rules.

2. **Verify.** Call `verify-change-invariants` with:
   - `issueKey` — the same key,
   - `diff` — the full unified diff including `diff --git` headers,
   - `checklist` — a JSON array of `{id, checked}` for every id from step 1,
   - `linkedIssues` — a comma separated list of the prerequisite keys,
   - `rollbackPlan` — required only when step 1 said so.

   Attest checklist items honestly. Marking an item `true` when the review did not happen
   is the failure mode this tool exists to stop.

3. **Report.** For each failing invariant give the rule id, the rule title, the tool's own
   reason string, and the cited document. Do not paraphrase a blocker into a suggestion.

## What the verdicts mean

| Verdict | Meaning | What you do |
| --- | --- | --- |
| `PASS` | Every active invariant holds | Say so, and give the receipt id |
| `WARN` | No failure, but a rule could not be evaluated | Say which rule was skipped and why |
| `FAIL` | At least one invariant is broken | List every failure with its citation. Do not merge |

A rule that is `skipped` was out of scope for this diff (for example a migration rule when
no migration path changed). That is not a pass.

## Trust check

When asked to justify the gate itself, call `run-sabotage-check` with the same payload.
It injects violations into the current rule set and reports:
`violationsDetected/violations`, `falsePasses`, `falseAlarms`, and rule-kind `coverage`.
Report those numbers exactly. If `falsePasses` is non-empty, the verifier missed a real
violation and you must say the gate is currently unreliable.

## Failure handling

- Tool error: report the error text. Never substitute your own judgement for a tool result.
- Empty diff: that is a bad payload, not a pass. Ask for `git diff` output.
- Unknown issue key: the issue is not in the compiled context. Say so; do not guess a key.
