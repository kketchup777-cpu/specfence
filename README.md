# SpecFence

**The decisions your team already made, enforced against the code an agent just wrote.**

SpecFence is an Atlassian Forge app for Jira and Confluence. It compiles the architecture
decisions, blocking prerequisites and goal commitments that live *outside* your repository into
typed, hashable invariants — then deterministically verifies a proposed change against them and
returns `PASS`, `WARN` or `FAIL` with the exact document that says so.

It runs on two surfaces at once: a Jira issue panel that anyone can open, and four MCP tools
that Claude Code, Cursor or Codex can call before they mark a ticket done.

- **Runs on Atlassian.** Zero `remotes`, zero `permissions.external.fetch`, zero external
  model calls. `eval.sh` fails the build if that ever changes.
- **Zero Forge LLM cost.** There is no model in the verdict. Rules are compiled and evaluated
  deterministically, which is also why verdicts are reproducible months later.
- **Nothing to install.** No npm dependencies. `npm test` and `./eval.sh` run offline on Node 22+.

---

## The problem this actually solves

In 2026 a large share of pull requests are authored by coding agents that read the ticket and
the repository, but not the ADR that says *why* the repository looks like that. The agent ships
something that passes every unit test and quietly violates a decision made eighteen months ago:

| What the agent does | What was recorded | What SpecFence reports |
| --- | --- | --- |
| Swaps SHA-256 for MD5 | ADR-AUTH-03 forbids weak hash primitives | `FAIL INV-AUTH-01` — blocker, cites the ADR |
| Ships toward an at-risk goal with no rollback plan | Teamwork Graph says the PCI goal is at-risk | `FAIL INV-GOAL-01` — blocker |
| Reuses last quarter's security approval | ADR review cadence is 21 days | `FAIL INV-OWN-01` — 24.2d old, limit 21d |
| Adds the `md5` package "because it's shorter" | ADR-AUTH-03 deny list, with reasons | `FAIL INV-AUTH-02` |

None of those are style opinions. Each is a machine-checkable consequence of a document a human
already signed off on.

## What makes it more than a wrapper

**The rules are compiled, not typed in.** `src/core/compiler.ts` reads ADF from Confluence
metadata tables, `specfence` policy blocks, task lists, Jira links, and Teamwork Graph goals and
team ownership. Five derivation paths, one authority order, every rule traceable to a citation.

**The verifier is falsifiable.** A verifier that always says `PASS` is indistinguishable from no
verifier. `src/core/sabotage.ts` injects 21 realistic violations into the live rule set and
requires the real verifier to catch every one — with attribution to the targeted rule, plus three
control cases that must stay green and a trap case proving a retired ADR rule does not fire.

```
100% · 21/21 violations caught · 0 false passes · 3/3 controls clean · 100% rule coverage
```

**Verdicts are receipts, not screenshots.** Each verdict is stored as a hash-chained receipt. Edit
an older receipt and every later hash breaks; `scripts/check-receipts.ts` forges three separate
attacks and requires the chain to name the exact broken link.

**Determinism is a build gate.** `scripts/check-determinism.ts` compiles the same context twice,
permutes every collection in the proposal, and requires byte-identical check results. This caught a
real ordering bug during development: evidence arrays followed proposal order until normalisation
moved to the verifier boundary.

## How a judge sees it in 60 seconds

1. Open the seeded `PAY-4` issue. The panel opens on the **agent's draft** and shows `FAIL` with
   three independent findings from three different rule kinds.
2. Switch to **Compliant fix**: the same change, same rules, `PASS`. The rules are not
   anti-agent; they are anti-regression.
3. Press **Run test**. The sabotage sweep reports 21/21 caught, 0 false passes, 100% rule coverage.
4. Open Rovo Chat, ask *"Does this diff violate any of our ADRs?"* — the `SpecFence Gatekeeper`
   agent calls the same tools and cites the same rules.
5. In a terminal, the same tools are available over MCP via `skill.md`.

## Repository map

```
manifest.yml                 Forge manifest — rovo:agent, rovo:skill, rovo:mcp, action, UI modules
skill.md                     Open-source MCP skill for Claude Code / Cursor / Codex
skills/spec-verification/    SKILL.md consumed by the rovo:skill module
prompts/gatekeeper.txt       Rovo agent prompt (resource, not inline)

src/core/                    Pure TypeScript, no Forge imports, no network, no wall clock
  compiler.ts                ADR + Jira + Teamwork Graph -> typed invariants
  verifier.ts                One deterministic evaluator per invariant kind
  sabotage.ts                Violation injection, controls, supersession trap
  receipt.ts                 Hash-chained verification receipts
  adf.ts                     Confluence ADF traversal
  diff.ts                    Unified diff -> structured proposal
  hash.ts                    Canonical JSON + pure-JS SHA-256
  glob.ts                    Path matching and time arithmetic

src/forge/                   Platform adapters (the only place Atlassian is touched)
  gateway.ts                 ContextGateway interface — fixture vs live
  fixture-gateway.ts         Offline implementation used by tests and eval
  atlassian-gateway.ts       Teamwork Graph curated queries + Confluence/Jira REST
  service.ts                 The one code path behind UI, Rovo actions and MCP tools
  actions.ts                 modules.action handlers
  resolvers.ts               Jira issue panel + Confluence byline resolvers
  seed.ts                    1-click demo seeder
  consumer.ts                Recompiles context on ADR/issue change
  receipt-store.ts           Forge Storage receipt chain

src/ui/                      Panel: no framework, no CDN, no external font
src/lint/                    Manifest linter — the brief's constraints as executable rules
fixtures/                    Demo site snapshot + 18-scenario regression corpus
tests/                       125 tests, offline
scripts/                     eval gates and the offline demo server
```

## Run it

```bash
npm test        # 125 tests, no dependencies, no network
./eval.sh       # 13 frozen gates; this is the command quoted in the submission
npm run scenarios   # 18-scenario regression corpus with pinned verdicts
npm run build:demo  # regenerate src/ui/panel-data.json
npm run serve:demo  # http://127.0.0.1:4321 — the panel with no Atlassian account
```

`eval.sh` prints a pass/fail line per gate and exits non-zero on the first failure that matters.
Nothing in it installs a package or opens a socket.

## Deploying (what is still required)

Local verification is complete; these are the steps that need your Atlassian account:

1. `npm install -g @forge/cli` and `forge login` (an API token from
   `https://id.atlassian.com/manage/api-tokens`).
2. `forge site provision` — one free developer site with Jira, Confluence and Rovo.
3. Replace `app.id` in `manifest.yml` with the id `forge create` assigns, then
   `forge deploy -e development` and `forge install --upgrade`.
4. Seed the demo: run the `seed-demo-workspace` action, or set `SPECFENCE_DEMO_MODE=1` to pin the
   app to the bundled snapshot so the panel is populated before anyone authors an ADR.
5. For the MCP bonus track: a site/org admin enables the app's tools under
   **Atlassian Administration → Apps → Sites → `<site>` → Connected apps** (off by default), then
   connect a client to `https://mcp.atlassian.com/forge/<appId>`.

Everything above is documented for judges in `skill.md` with the exact click path.

## Honest limitations

- The Teamwork Graph gateway is written against the documented curated queries
  (`jiraWorkItemGoals`, `jiraWorkItemLinkedExternalPullRequests`, `jiraWorkItemLinkedExternalDeployments`,
  `confluencePageLinkedConfluencePages`) and has **not** been executed against a live org, because
  that needs Org Admin rights. Missing scopes silently return no rows, so the compiler degrades to
  Confluence/Jira-derived rules and records diagnostics rather than pretending it saw goals.
- `rovo:mcp`, `rovo:skill` and the `app.rovo` metadata block are Preview features. The manifest
  encodes the documented constraints (one `rovo:mcp`, tag ≤ 8 chars, description ≤ 100 chars,
  keywords ≤ 50 chars combined, names ≤ 30 chars) and `src/lint/manifest.ts` enforces every one of
  them in CI, but Preview behaviour can still shift.
- The 18 scenarios are synthetic but shaped like real material. They are a regression corpus, not
  a claim about the distribution of real-world violations.
- `record-verification-receipt` is a `CREATE` action on purpose: Atlassian automation-triggered
  agents cannot mint receipts for themselves.

## AI disclosure

Built with AI coding agents, disclosed as the rules require. The specification, architecture,
fixture design, test corpus and every product decision were human-directed; implementation was
written with agent assistance and verified by the deterministic gates in `eval.sh`. No generated
code is asserted to work on the strength of a model's opinion — that is the entire premise of the
product.

Licence: MIT.
