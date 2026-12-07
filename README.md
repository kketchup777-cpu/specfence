# SpecFence

**Checks agent-written code against the decisions your team already wrote down.**

SpecFence is an Atlassian Forge app for Jira and Confluence. It compiles the architecture
decisions, blocking prerequisites and goal commitments that live *outside* your repository into
typed, hashable rules (invariants). It then checks a proposed change against them
deterministically and returns `PASS`, `WARN` or `FAIL`, citing the document behind each rule.

It is built for two surfaces: a Jira issue panel, and four tools exposed through Atlassian's
MCP server (`rovo:mcp`) that a coding agent's MCP client can call before it marks a ticket
done. The same tools back a Rovo agent and a Rovo skill.

- **No model in the verdict.** Rules are compiled and evaluated by plain TypeScript, so the
  same change and context always produce the same result, at no Forge LLM cost.
- **No remotes, no external fetch.** The manifest declares no `remotes` and no
  `permissions.external`, and `scripts/check-no-egress.ts` fails the build if either appears.
  This is designed to qualify for Atlassian's *Runs on Atlassian* programme. Eligibility is
  confirmed by `forge eligibility` after deploy, which has not been run yet.
- **Offline test harness.** `npm test` and `./eval.sh` need Node 22.6+ and nothing else.

## Status (2026-12-07)

| Part | State |
| --- | --- |
| Deterministic core (`src/core/`) | Done. 133 offline tests pass; `./eval.sh` 15/15. |
| Offline panel (`npm run serve:demo`) | Works, with fixture data only. |
| Forge deployment | **Not deployed yet.** Needs the owner's Atlassian developer site. |
| Live Jira/Confluence/Teamwork Graph reads | Written, **not yet run on a site**, with known fixes outstanding (`docs/JUDGE-REPORT.md` R1, R5). |
| In-product UI redesign | Specified in `DESIGN.md`, not yet built. |

Everything below describes what the code does today unless it says otherwise.

---

## The problem

Coding agents read the ticket and the repository. They don't read the ADR that explains why
the repository looks the way it does. So they can ship something that passes every unit test
and still breaks a decision the team made a year ago.

The bundled sample ("Vaultline Payments", fictional) shows four of these:

| What the agent does | What was recorded | What SpecFence reports |
| --- | --- | --- |
| Swaps SHA-256 for MD5 | ADR-AUTH-03 forbids weak hash primitives | `FAIL INV-AUTH-01`, blocker, cites the ADR |
| Ships toward an at-risk goal with no rollback plan | The PCI cutover goal is *at risk* | `FAIL INV-GOAL-01`, blocker |
| Reuses an old security approval | Security team review cadence is 21 days | `FAIL INV-OWN-01`, 24.2 days old, limit 21 |
| Adds the `md5` package | ADR-AUTH-03 dependency deny list | `FAIL INV-AUTH-02` (sabotage case) |

None of these are style opinions. Each is a machine-checkable consequence of a document a
person already signed off.

## How it works

**Rules are compiled, not typed into SpecFence.** `src/core/compiler.ts` derives rules from
five sources: `specfence` policy blocks in Confluence ADF, unchecked review-checklist items, Jira
blocking links, Teamwork Graph goal status, and team review cadence. Authored rules override
derived ones. A rule from a superseded ADR version is retired and reported, not silently
dropped.

**Nine rule kinds, one evaluator each** (`src/core/verifier.ts`): forbidden pattern,
forbidden dependency, required link, doc freshness, goal alignment, checklist coverage,
required artifact, ownership approval, change scope. Each check returns evidence a person
can re-derive by hand.

**The verifier tests itself.** `src/core/sabotage.ts` injects 21 realistic violations into the
current rule set and requires the real verifier to catch each one *and* attribute it to the
targeted rule. Controls must stay green, and a trap case checks that a retired ADR rule doesn't
fire. On the sample rule set:

```
21/21 violations caught · 0 false passes · 3/3 controls clean · 100% rule coverage
```

**Verdicts are hash-chained receipts** (`src/core/receipt.ts`). Editing an earlier receipt
breaks every later hash. `scripts/check-receipts.ts` runs three tampering attacks and requires
the chain to name the exact broken link.

**Determinism is a build gate.** `scripts/check-determinism.ts` compiles the same context
twice, permutes every collection in the proposal, and requires byte-identical results. It
caught a real ordering bug during development.

## Forge surfaces (`manifest.yml`)

| Module | Purpose |
| --- | --- |
| `jira:issuePanel` | SpecFence panel on each issue |
| `confluence:contentBylineItem` | Rules a page contributes (spec in `DESIGN.md` §7; not yet separate from the issue panel) |
| `rovo:agent` *SpecFence Gatekeeper* | Rovo Chat agent using the actions below |
| `rovo:skill` `spec-verification` | Reusable skill (`skills/spec-verification/SKILL.md`) |
| `rovo:mcp` | Exposes `get-decision-context`, `verify-change-invariants`, `run-sabotage-check`, `record-verification-receipt` |
| `action` ×5 | The four tools above, plus `seed-demo-workspace` |
| `trigger` | Recompiles context on page/issue update |

`skill.md` is an open-source skill file for third-party MCP clients, with the connect steps.

## Repository map

```
manifest.yml                 Forge manifest
skill.md                     MCP skill file for third-party agents
skills/spec-verification/    SKILL.md for the rovo:skill module
prompts/gatekeeper.txt       Rovo agent prompt (resource, not inline)
DESIGN.md                    In-product UI spec (Fence Line, states, resolver contract)
docs/DEMO.md                 Demo video script
docs/JUDGE-REPORT.md         Rubric review, ranked fix list, rules compliance

src/core/                    Pure TypeScript: no Forge imports, no network, no wall clock
  compiler.ts                ADR + Jira + Teamwork Graph -> typed invariants
  verifier.ts                One deterministic evaluator per invariant kind
  sabotage.ts                Violation injection, controls, supersession trap
  receipt.ts                 Hash-chained verification receipts
  adf.ts / diff.ts           Confluence ADF traversal; unified diff -> proposal
  hash.ts / glob.ts          Canonical JSON + pure-JS SHA-256; path and time helpers

src/forge/                   Platform adapters (the only code that touches Atlassian)
  service.ts                 One code path behind the panel, Rovo actions and MCP tools
  atlassian-gateway.ts       Live Jira / Confluence / Teamwork Graph reads (not yet run live)
  fixture-gateway.ts         Offline gateway used by tests, eval and the demo
  actions.ts, resolvers.ts   Forge handlers
  seed.ts, consumer.ts       Sample-workspace seeder; context refresh on updates
  receipt-store.ts           Forge storage receipt chain

src/ui/                      Panel: no framework, no CDN, no external font
src/lint/                    Manifest linter for documented Forge/Rovo limits
fixtures/                    Sample site snapshot + 18-scenario regression corpus
tests/                       133 tests, offline
scripts/                     eval gates and the offline demo server
```

## Run it locally

```bash
npm test            # 133 tests, no dependencies, no network
./eval.sh           # 15 gates; exits non-zero on failure
npm run scenarios   # 18 scenarios with pinned verdicts
npm run build:demo  # regenerate src/ui/panel-data.json
npm run serve:demo  # http://127.0.0.1:4321, the panel with fixture data, no Atlassian account
```

The strict TypeScript gate runs when a `tsc` binary is available (set `TSC_BIN`); otherwise it
reports that it skipped.

## Deploying

These steps need an Atlassian account and haven't been carried out yet:

1. `npm install -g @forge/cli`, then `forge login` with an API token from
   `https://id.atlassian.com/manage/api-tokens`.
2. `forge site provision` for a developer site with Jira, Confluence and Rovo.
3. `forge register` and put the real id in `manifest.yml` `app.id` (the current value is a
   placeholder).
4. `forge deploy -e production`, then Developer Console → Distribution → Sharing for an
   installation link. Because the app requests Teamwork Graph scopes, the installer must be
   an **organization admin**.
5. For external MCP clients, a site or org admin enables the app's tools under
   **Atlassian Administration → Apps → Sites → `<site>` → Connected apps** (off by default),
   then connects a client to `https://mcp.atlassian.com/forge/<appId>`.

## Known limitations

- **Live path unverified.** The Forge glue (UI ↔ resolver wiring, `@forge/*` packages,
  Teamwork Graph call shape, seeder links) has open defects listed in
  `docs/JUDGE-REPORT.md` §2. Until those land and are exercised on a site, treat the in-Jira
  behaviour as unproven.
- **Teamwork Graph.** Reads must run as the user and need org-admin-approved
  `read:graph:*` scopes. Without them, goal and team rules aren't compiled and a diagnostic is
  recorded instead.
- **Preview features.** `rovo:mcp`, `rovo:skill` and the `app.rovo` block are Preview.
  `src/lint/manifest.ts` enforces the documented limits (one `rovo:mcp`, `tag` ≤ 8 chars,
  description ≤ 100, keywords ≤ 50 combined, names ≤ 30), but Preview behaviour can change.
- **Synthetic corpus.** The 18 scenarios and the sample site are fictional. They form a
  regression corpus, not a measurement of real-world violation rates.
- **Write actions.** `record-verification-receipt` is a `CREATE` action on purpose:
  automation-triggered Rovo agents can't invoke it.

## AI disclosure

This project was built with AI coding agents under human direction. The idea, scope and product
decisions were the entrant's.

- **Implementation:** DeepSeek V4.1 Flash (agent "DeepSeek-Hive"; commit author
  `Codegeist-DeepSeek-Impl`).
- **Architecture review, design spec, judging review and documentation:** Claude Opus 5.5
  (agent "Opus-Architect-Judge").
- **Orchestration:** the "Neon" orchestrator agent.

<!-- Owner: confirm this list before submitting (add GPT-6.2 Astra or any other model if it
touched the repo, and Neon's underlying model). -->

All generated code is checked by the deterministic gates in `./eval.sh`. The app itself calls
no model at runtime.

## Licence

MIT (the `LICENSE` file is still to be added by the owner). No third-party runtime
dependencies today. SHA-256, the YAML subset parser and the UI are implemented in this
repository.
