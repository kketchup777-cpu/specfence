# SpecFence

**[Watch the 2:52 demo →](https://youtu.be/rj_p-h4Kdeg)**. It embeds the continuous screen recording made on Dec 13, 2026 in our own Jira and Confluence site with Production v4.18.0 (74.4% genuine live footage with pointer, clicks and typing as they happened), framed with brief English chapter callouts. Loading waits play faster where the on-screen label says so. The narration is a synthetic voice.

**Checks agent-written code against the decisions your team already wrote down.**

SpecFence is an Atlassian Forge app for Jira and Confluence. It compiles the architecture
decisions, blocking prerequisites and goal commitments that live *outside* your repository into
typed, hashable rules (invariants). It then checks a proposed change against them
deterministically and returns `PASS`, `WARN` or `FAIL`, citing the document behind each rule.

It is built for two surfaces: a Jira issue panel, and four tools exposed through Atlassian's
MCP server (`rovo:mcp`) that a coding agent's MCP client can call before it marks a ticket
done. The same tools back a Rovo agent and a Rovo skill.

**[Install from the Atlassian Developer Console](https://developer.atlassian.com/console/install/15aa8bb1-fcff-43de-bda2-5bdd4d09bd05?signature=AYABeFS%2BFOjMQiBu8MEVnR1Df1wAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBpa%2FHl59Trdr7YCc6QSndawAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDCTmwZHOXPK8WjYWKAIBEIA7nwiSklrPJJhGsJdVYpYa3ocHfI%2BkhJF3Pw%2FiHXvkHCRYE8HB409qFhVodFC49FjXHHszt3zojV6IdmMAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHxP%2FD4MkzKGI%2FlmvXgHHkmAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQM3tKsRISjWmfR4q%2BbAgEQgDtHHkEm3x1YS06IBFVa5fPuxM4S9YA0123nA64J3cEMHaB37FYTd%2BJv6b4rq01TsfoLlcY7V7my8lF%2FOwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEARBT3vqtzftUt%2B4AfPWDWiIAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxSAHTenqUkRXuUVtUCARCAO2OuhXmAt%2FBv93nw%2FUh29XzabP3YHKyNI4BEfS%2BayHNxMiQsB6n7YjyIhZra9iE8%2FvT6NlKyYyXh%2BvZqAgAAAAAMAAAQAAAAAAAAAAAAAAAAAGIoQUxHrQ4n13raxaGPA3%2F%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJwa0lTXTVljONY5GAOx4abtFhg0SBrHyNVEfRqTAUyBsW45CUU6cWXXSn9JjBQQq6S6rCG4UTIIWLfQ%2B20MtZUvjk%3D&product=jira&product=confluence)**
— the production sharing link, Jira and Confluence. An **organization admin** has to install,
because the app requests the Teamwork Graph scopes. Judge-facing walkthrough:
[`SUBMISSION.md`](SUBMISSION.md). What the app stores and where:
[`PRIVACY.md`](PRIVACY.md).

- **No model in the verdict.** Rules are compiled and evaluated by plain TypeScript, so the
  same change and context always produce the same result, at no Forge LLM cost.
- **No remotes, no external fetch.** The manifest declares no `remotes` and no
  `permissions.external`, and `scripts/check-no-egress.ts` fails the build if either appears.
  `forge deploy` reports the version is *eligible for the Runs on Atlassian program*.
- **Offline test harness.** 210 tests and 19 `eval.sh` gates, no network, Node 22.6+.

## Status (2026-12-09)

| Part | State |
| --- | --- |
| Deterministic core (`src/core/`) | Done. 210 offline tests; `./eval.sh` 19 gates (one, the headless layout render, skips unless `playwright-core` is installed). |
| Panel wired to a real backend | Done: `@forge/bridge` `invoke('getPanel')` + `view.getContext()`; no static payload. |
| Fence Line UI + all panel states | Done, with collision-free multi-row breach labels (`v4.14.0`), a calm theme-aware restyle on Atlassian design tokens with the fence measured after mount so it draws at full size (`v4.15.0`), a sentence-first verdict without a second capitalised FAIL and a one-line sample-draft preview (`v4.16.0`), a drawing without floating mono rule ids, since the breach rows already carry them as chips (`v4.17.0`), a byline that matches the Confluence popup background in dark mode (`v4.19.0`), masked `Jira user` submission labels, and `?state=` renders gated for horizontal overflow at 390/760px. |
| Forge deployment | **Deployed to production (`v4.19.0`, Runs on Atlassian eligible)**; installed on `specfence-dev` and `one-atlas-vfan` (Jira + Confluence each). The development environment was deliberately uninstalled, so a judge cannot land on a second, differently-versioned copy. |
| Jira issue panel on the live site | **Works.** `jira:issuePanel` is not auto-expanded: open **View app actions** under the issue title and add *SpecFence Gate*. On `PAY-2` it reports "10 rules govern this issue". |
| Live Jira/Confluence reads | **Verified**, with status codes in `forge logs` (`200` on issue, remote-link and page reads). |
| One-click seeding | **Verified** on specfence-dev: 3 ADR pages, 3 issues, 3 remote links, 1 blocking link. The button states what it will create before the click. |
| Self-test ("prove the verifier works") | **Verified live on a fresh issue**: 17 of 17 caught, 0 false passes, 3/3 controls, with a per-rule table. Runs without any submitted change. |
| Sample agent draft | **Verified live**: fills a real diff generated from this issue's rules, then Verify returns FAIL with 9 breaches from 3 sources. |
| Compliant sample (the PASS path) | **Verified offline and built from live rules**: `Try a compliant fix` fills a diff plus the attestations, rollback plan and approvals the rules demand, and Verify returns PASS with 0 failures. Where a prerequisite issue is still open the preview names it, its **real** Jira status, and what would close it. Seeding now rewrites a rule's fixture key to the issue it actually created, so closing that one prerequisite genuinely reaches PASS on a judge's site. |
| Confluence byline | **Verified**: `ADR-AUTH-03` shows "5 rules" and "Governs: PAY-2". |
| Teamwork Graph, live | **Reachable** (`twg echo -> ok`) and the panel says so; goal *data* still absent, so no goal rule has fired. |
| Rovo agent, live | **Verified** on Production v4.12.0: *SpecFence Gatekeeper* in Rovo Chat answered "What rules govern MOBL-57 right now?" with the real compiled context — "Nothing governs MOBL-57 right now. There are 0 active invariants…" — no error, no write proposal. A governed issue's rule list from Rovo is still unseen. |
| `rovo:skill` / `rovo:mcp` at runtime | Declared and lint-clean; **not demonstrated**. Tool schemas are tested offline; no third-party MCP client has been pointed at the server. |

Every claim is tiered in **[`docs/CLAIMS.md`](docs/CLAIMS.md)** — verified locally, verified on the
live site, or not demonstrated. Read that before quoting this file. Everything below describes
what the code does today unless it says otherwise.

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

**The verifier tests itself.** `src/core/sabotage.ts` injects a violation for every failure mode
the current rule set can express and requires the real verifier to catch each one *and* attribute
it to the targeted rule. Controls must stay green, and a trap case checks that a retired ADR rule
doesn't fire. The count is a property of the rule set, not a constant: 21 on the offline fixture
corpus, and **17 on the seeded live workspace** against its 10 compiled rules.

```
21/21 violations caught · 0 false passes · 3/3 controls clean · 100% rule coverage   (fixtures)
17 of 17 caught       · 0 false passes · 3/3 controls clean                          (live PAY-2)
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
| `confluence:contentBylineItem` | Rules a page contributes. It has its own resource (`build/byline`) and its own resolver entry point, and reconciles its count against the issue panel's (`DESIGN.md` §7). |
| `rovo:agent` *SpecFence Gatekeeper* | Rovo Chat agent using the actions below |
| `rovo:skill` `spec-verification` | Reusable skill (`skills/spec-verification/SKILL.md`) |
| `rovo:mcp` | Exposes `get-decision-context`, `verify-change-invariants`, `run-sabotage-check`, `record-verification-receipt` |
| `action` ×5 | The four tools above, plus `seed-demo-workspace` |
| `trigger` | Recompiles context on page/issue update |

`skill.md` is an open-source skill file for third-party MCP clients, with the connect steps.

## Repository map

```
manifest.yml                 Forge manifest
PRIVACY.md                   Data posture: what is read, what is stored, what leaves the site
LICENSE                      MIT
skill.md                     MCP skill file for third-party agents
skills/spec-verification/    SKILL.md for the rovo:skill module
prompts/gatekeeper.txt       Rovo agent prompt (resource, not inline)
DESIGN.md                    In-product UI spec (Fence Line, states, resolver contract)
docs/DEMO.md                 Demo video script

src/core/                    Pure TypeScript: no Forge imports, no network, no wall clock
  compiler.ts                ADR + Jira + Teamwork Graph -> typed invariants
  verifier.ts                One deterministic evaluator per invariant kind
  sabotage.ts                Violation injection, controls, supersession trap
  receipt.ts                 Hash-chained verification receipts
  adf.ts / diff.ts           Confluence ADF traversal; unified diff -> proposal
  hash.ts / glob.ts          Canonical JSON + pure-JS SHA-256; path and time helpers

src/forge/                   Platform adapters (the only code that touches Atlassian)
  service.ts                 One code path behind the panel, Rovo actions and MCP tools
  atlassian-gateway.ts       Live Jira / Confluence / Teamwork Graph reads
  fixture-gateway.ts         Offline gateway used by tests, eval and the demo
  actions.ts, resolvers.ts   Forge handlers
  seed.ts, consumer.ts       Sample-workspace seeder; context refresh on updates
  receipt-store.ts           Forge storage receipt chain

src/ui/                      Panel: no framework, no CDN, no external font
  app.js                     Real @forge/bridge client (invoke / view / router)
  fence.js                   Fence Line layout — pure, unit-tested
  byline.js                  Confluence byline (own resource and resolver)
  demo-bridge.js             Loopback shim used only by the offline demo build
src/lint/                    Manifest linter for documented Forge/Rovo limits
fixtures/                    Sample site snapshot + 18-scenario regression corpus
tests/                       210 tests, offline
scripts/                     eval gates and the offline demo server
```

## Run it locally

```bash
npm test            # 210 tests, no network
./eval.sh           # 19 gates; exits non-zero on failure
npm run scenarios   # 18 scenarios with pinned verdicts
npm run build:ui    # bundle build/ui + build/byline (inline @forge/bridge)
npm run build:demo  # rebuild the offline demo workspace
npm run serve:demo  # http://127.0.0.1:4321, the panel with fixture data, no Atlassian account
```

The strict TypeScript gate runs when a `tsc` binary is available (set `TSC_BIN`); otherwise it
reports that it skipped.

## Deploying

Deploy and install are done, and the production sharing link is the install link at the top of
this file. What is still open is listed in [`docs/CLAIMS.md`](docs/CLAIMS.md) under
"Open items".

```bash
npm install -g @forge/cli && forge login          # API token from id.atlassian.com
npm run build:ui                                  # Forge serves build/ui, not src/ui
forge deploy -e production
forge install --site <site> --product jira       -e production
forge install --site <site> --product confluence -e production
forge lint                                        # gated in ./eval.sh
```

Then: run the `seed-demo-workspace` action (or press **Load sample workspace** on an issue with no
rules), and open a seeded issue. For external MCP clients, a site or org admin enables the app's
tools under **Atlassian Administration → Apps → Sites → `<site>` → Connected apps** (off by
default) and connects a client to `https://mcp.atlassian.com/forge/<appId>`. An installation link
comes from Developer Console → Distribution → Sharing, and needs an **org admin** installer
because of the Teamwork Graph scopes.
## Known limitations

- **The panel has to be added once per issue view.** `jira:issuePanel` is not auto-expanded, so it
  appears under the issue title in **View app actions** and the view remembers it per user. An
  earlier version of this file called that a deployment blocker after checking Jira's
  `uiModifications` roster query, which covers a different module class. That was a misdiagnosis.
- **Teamwork Graph, live goal data.** Reads run as the user and the site granted `read:graph:*`;
  a probe returns `twg echo -> ok`. No goal is linked to the seeded issue yet, so no goal rule has
  fired from live data, and the panel says exactly that. Without goal data a `TWG_UNAVAILABLE`
  diagnostic is recorded rather than a silent omission. Curated queries only (no raw Cypher).
- **Preview features.** `rovo:mcp`, `rovo:skill` and the `app.rovo` block are Preview.
  `src/lint/manifest.ts` enforces the documented limits (one `rovo:mcp`, `tag` ≤ 8 chars,
  description ≤ 100, keywords ≤ 50 combined, names ≤ 30), but Preview behaviour can change.
- **Synthetic corpus.** The 18 scenarios and the sample site are fictional. They form a
  regression corpus, not a measurement of real-world violation rates.
- **Write actions.** `record-verification-receipt` is a `CREATE` action on purpose:
  automation-triggered Rovo agents can't invoke it.

## AI disclosure

This project was built with AI coding agents under human direction. The idea, scope, product and
UX decisions, and every acceptance decision were the entrant's. The Devpost entry repeats this
list; `SUBMISSION.md` § **AI tools leveraged** is the submission copy.

| Tool | Role |
| --- | --- |
| **DeepSeek V4.1 Flash** | Bulk implementation across the deterministic core, Forge adapters, panel, tests and gates. |
| **Claude Opus 5.5** | Architecture review, the Fence Line design spec, the demo script, submission copy, and a blind adversarial review against the Codegeist rubric. |
| **GPT 6.2 Astra** | Bug-hunting and hill-climbing against the frozen `./eval.sh` score, plus an isolated experimental branch that challenged settled assumptions. |
| **Gemini 4** | Orchestration: task delegation, diff summaries, gate output checks, keeping the write-up honest. |
| **Claude Opus 5.5**, via the pi coding-agent harness | Replacement demo video (Dec 10, 2026): drove the live Jira and Confluence session in the entrant's own browser, recorded it, and added captions and Kokoro narration. |

The agents committed under the entrant's git identity, so `git log` shows one author
(`kketchup777-cpu`) for all of it. All generated code is checked by the deterministic gates in
`./eval.sh`, and every claim in this repository is tiered in `docs/CLAIMS.md`. The app itself calls no model at runtime: rules are
compiled and evaluated in plain TypeScript inside Forge functions, with no external egress (see
`PRIVACY.md`).

## Licence

MIT, see `LICENSE`. Runtime dependencies are Atlassian's own Forge SDKs plus `yaml`, all
recorded with their licences in [`docs/LICENCES.md`](docs/LICENCES.md). There is no third-party
library in the verdict path: SHA-256, canonical JSON, the glob matcher, the ADF reader and the
diff parser are implemented in this repository.
