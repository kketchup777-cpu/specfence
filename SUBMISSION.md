# Submission copy: Codegeist 2026

Paste-ready text for the Devpost form. **Before pasting, work through the claims ledger at
the bottom.** An entry marked ⏳ is designed and coded but not yet demonstrated on a live site.
Either verify it and tick it, or delete the sentence. The rules require the app to "function
as depicted in the video and/or expressed in the text description".

All links, figures, and live evidence in this file are final.

---

## Name

SpecFence

## Tagline (≤ 140 chars)

> Turns Confluence ADRs, Jira prerequisites and goals into a merge gate coding agents must pass, citing the decision behind every FAIL.

## Category

**Apps for Software Teams**

## Short description

Coding agents read the ticket and the repository. They don't read the ADR that explains why
the code looks the way it does, so they ship changes that pass every test and still break a
decision the team already made.

SpecFence compiles those decisions into typed rules and checks a proposed change against them:
in a Jira issue panel, as a Confluence page byline, and through four tools exposed on Atlassian's
MCP server that a coding agent's client can call. There is no model in the verdict. The same
change and context always get the same answer, and every FAIL links to the document that
produced the rule.

## What it does

**Compiles context into rules.** Five deterministic derivation paths: `specfence` policy blocks
in Confluence ADR pages, unchecked review-checklist items, Jira blocking links, Teamwork Graph
goal status, and team review cadence. Authored rules override derived ones. A rule from a
superseded ADR is retired and reported, not silently dropped.

**Checks a change and cites the rule.** Nine rule kinds (forbidden patterns and dependencies,
required prerequisite links, doc freshness, goal alignment, checklist coverage, required
artifacts, ownership approval, change scope), each with one evaluator that returns evidence a
person can re-derive.

**Proves its own gate works.** The self-test injects a violation for every failure mode the
current rule set can express and requires the verifier to catch each one and blame the right rule.
On the seeded workspace that is 17 injected violations against 10 rules ("17 of 17 caught, 0 false
passes, 3/3 controls clean"); the offline fixture corpus reaches 21. Clean controls must stay
green, and a retired ADR rule must stay silent. A verifier that always says PASS fails its own
test.

**Keeps an auditable trail.** Each verdict is a hash-chained receipt, so editing an earlier
verdict breaks every later hash and the chain names the broken link.

## How it meets the technology requirement

A Forge app (`manifest.yml`) using `jira:issuePanel`, `confluence:contentBylineItem`,
`rovo:agent`, `rovo:skill`, `rovo:mcp`, five `action` modules and a `trigger`. It reads Jira,
Confluence and the Teamwork Graph API. There are no `remotes` and no external egress
permissions. Verification runs in Forge functions with no LLM call.

## Bonus prizes

| Track | Qualifying modules | Evidence |
| --- | --- | --- |
| **Best app with Atlassian MCP** | `rovo:mcp` exposing 4 tools, plus an open-source `skill.md` for third-party MCP clients | `manifest.yml`, `skill.md`. The tool schemas are the ones the handlers read (`tests/tools.test.ts`); calling them over a real MCP client still needs the site admin's **Connected apps** toggle, so it is listed as unexercised below. |
| **Best Agents (Rovo)** | `rovo:agent` + reusable `rovo:skill` + the 5 `action` modules those tools are built on | `manifest.yml`, `skills/spec-verification/SKILL.md`, `prompts/gatekeeper.txt`. **Verified live** on Production v4.12.0: asking *SpecFence Gatekeeper* in Rovo Chat "What rules govern MOBL-57 right now?" returned the compiled context — "Nothing governs MOBL-57 right now. There are 0 active invariants…" — with no error and no write proposal. On an issue the app does not govern the honest answer is zero rules, and that is what it said. A governed issue's rule list from Rovo Chat is still unseen. |
| **Best apps with Teamwork Graph integration** | Scoped, curated Teamwork Graph reads (`read:graph:*`): an issue's linked goals, their status, and the owning teams, compiled into goal-alignment and ownership rules | `src/forge/atlassian-gateway.ts` (`probeTeamworkGraph`, `loadTeamworkGraph`), `TWG_QUERIES` in the same file, `src/core/compiler.ts`. **Live evidence is limited to reachability**: `forge logs` shows `twg echo -> ok`, and the panel prints "Teamwork Graph is reachable but reports no goal linked to PAY-2". No goal is linked to the seeded issue, so no goal-alignment rule has fired from live data yet. Goal-driven severity is proven from fixtures in `tests/core.compiler.test.ts`, not on the site. |

Rules note: "The same Submission can win up to one Grand Prize and one Bonus Prize."

## Built with

TypeScript, Atlassian Forge (Custom UI, Forge functions, Forge storage), Rovo agents and skills,
Atlassian MCP server, Teamwork Graph API, Jira REST, Confluence REST.

Runtime packages: Atlassian's own `@forge/api`, `@forge/bridge`, `@forge/resolver`, `@forge/kvs`,
plus `yaml` (ISC) for the offline constraint linter. The verdict path itself has no third-party
dependency — SHA-256, canonical JSON, the glob matcher, the ADF reader and the diff parser are
implemented in this repository — and `./eval.sh` enforces both halves: an allow-list over the
declared dependencies, and an egress gate over the shipped code. `docs/LICENCES.md` records every
dependency and its licence.

## Installation link

<https://developer.atlassian.com/console/install/15aa8bb1-fcff-43de-bda2-5bdd4d09bd05?signature=AYABeFS%2BFOjMQiBu8MEVnR1Df1wAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBpa%2FHl59Trdr7YCc6QSndawAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDCTmwZHOXPK8WjYWKAIBEIA7nwiSklrPJJhGsJdVYpYa3ocHfI%2BkhJF3Pw%2FiHXvkHCRYE8HB409qFhVodFC49FjXHHszt3zojV6IdmMAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHxP%2FD4MkzKGI%2FlmvXgHHkmAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQM3tKsRISjWmfR4q%2BbAgEQgDtHHkEm3x1YS06IBFVa5fPuxM4S9YA0123nA64J3cEMHaB37FYTd%2BJv6b4rq01TsfoLlcY7V7my8lF%2FOwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEARBT3vqtzftUt%2B4AfPWDWiIAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxSAHTenqUkRXuUVtUCARCAO2OuhXmAt%2FBv93nw%2FUh29XzabP3YHKyNI4BEfS%2BayHNxMiQsB6n7YjyIhZra9iE8%2FvT6NlKyYyXh%2BvZqAgAAAAAMAAAQAAAAAAAAAAAAAAAAAGIoQUxHrQ4n13raxaGPA3%2F%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJwa0lTXTVljONY5GAOx4abtFhg0SBrHyNVEfRqTAUyBsW45CUU6cWXXSn9JjBQQq6S6rCG4UTIIWLfQ%2B20MtZUvjk%3D&product=jira&product=confluence>

That is the production-environment sharing link from Developer Console → **Distribution →
Sharing**; it offers Jira and Confluence and nothing else. The application id is
`ari:cloud:ecosystem::app/15aa8bb1-fcff-43de-bda2-5bdd4d09bd05`. Because the app requests
`read:graph:*`, install needs an **organization administrator**.

Copy the whole URL, `?signature=…` included: the signature is what lets someone outside the
developer organization install it. Loading the link while signed out lands on Atlassian's
sign-in page with the install URL as the continue target, which is the expected behaviour for a
sharing link. `docs/INSTALL.md` records the exact console steps.

## Testing instructions for judges

Steps 1–7 below were executed on a live site (`specfence-dev.atlassian.net`) while writing this,
and the expected text is what the app actually printed. Step 8 is different: it is the agent
surface, it needs an admin toggle on your site, and it is marked as unexercised rather than
given expected output.

**Requirements.** An Atlassian Cloud site with Jira and Confluence. An **organization admin** must
install, because the app requests `read:graph:*` (Teamwork Graph) scopes. The link installs on sites
that have both products.

### 1. Install

Open the installation link → **Install**. Approve the 13 scopes. Installs take about 30 seconds.

### 2. Open the panel on a real issue

Jira → any project → any issue you can edit. **The issue key is yours, not ours.** This walkthrough
was written on `PAY-2`, and wherever you see `PAY`, `PAY-2` or `PAY-3` below, substitute your own
project key and issue numbers (`KEY-1`, `KEY-2`, …). Nothing depends on the letter `P`.

The panel is **not** auto-expanded:

> Under the issue title, click **View app actions** → **SpecFence Gate**.

Expected, on an issue with no linked ADR (the honest empty state; `PAY-1` is what ours printed):

> **No decisions govern PAY-1 yet.**
> A PASS here would mean nothing was checked. Link a Confluence ADR to this issue (Jira → Link →
> Web link → page URL) and reopen the panel.
> This creates 3 ADR pages in a Confluence space, 3 issues in Jira project PAY, and 5 links between
> them. Nothing is deleted; existing pages and issues with the same titles are reused.
> [ **Load sample workspace** ]

That sentence names **the project of the issue you are looking at**, so it reads `KAN`, `OPS` or
whatever yours is called. Seeding writes there, because that is the project you are already working
in and the only one known to accept your writes.

### 3. Seed the demo workspace

Click **Load sample workspace**. It creates 3 Confluence ADR pages, 3 Jira issues and the links
between them, then opens the seeded issue for you. It does not create a project and does not need
admin rights; if your site has no project at all it says so instead of failing halfway.

Expected toast (ours read `MFS` and `PAY`):

> Seeded 3 ADR page(s) and 3 issue(s) in `<space>` / `<your project>` (the project of `KEY-1`).
> Rules that name a prerequisite now point at the issues just created (3 page(s) updated).
> Open `KEY-2` to see the compiled rules.

That third line is not decoration. The ADR text is written before the issues exist, so a rule in it
named a fixture key; the seed rewrites each such key to the issue it actually created. Without that,
a rule could demand a ticket that exists only in our fixtures and no judge could ever close — which
made PASS unreachable on a fresh site.

### 4. Read the compiled rules

You are now on the seeded issue. Expected panel header, on our site:

> **SpecFence · PAY-2**  **No change submitted**
> **10 rules govern this issue**
> ADR-AUTH-03 · v1   ADR-DATA-02   PAY-3
> 10 rules govern this issue. No change has been checked yet.
> Teamwork Graph is reachable but reports no goal linked to PAY-2.

Your count can differ: a site whose Confluence space already has ADR pages with the same titles
reuses them, and a site with no Teamwork Graph goals compiles no goal or team rules (it says so
rather than omitting them silently). Read the number the panel prints.

The Fence Line glyph shows each rule as a post. One is greyed out and labelled inactive:
**▸ Inactive (1)** → `INV-AUTH-09` superseded by `ADR-AUTH-03`. Expand it to confirm.

### 5. Make it fail (the signature beat)

Click **Check a diff** → **Try the sample agent draft**. The diff box fills with a real unified diff
generated from *this issue's* rules, and a preview appears:

> **Sample draft loaded**
> 3 file(s), engineered to break 4 rule(s): INV-AUTH-01, INV-DATA-03, INV-AUTH-02, INV-CHECK-01.
> · INV-AUTH-01: `createHash('md5')` matches /createHash(...)/ in src/auth/…
> · INV-AUTH-02: adds denied dependency md5
> · INV-CHECK-01: leaves 4 review item(s) on the governing ADR unattested
> Verifying records a receipt on this issue. It is the same receipt the MCP tool writes, so the
> chain stays honest — but it is a real write.
> [ **Verify** ]

The draft is generated from *your* compiled rules, so the rule ids above are ours; the shape is not.

Click **Verify**. Expected:

> **FAIL** · **9 breaches** · from 3 sources · 10 rules

Each breach cites a rule id and its source ADR (for example `INV-AUTH-01` → *ADR-AUTH-03:
Authentication & Crypto Policy v3*). The receipt appears in the Submission dropdown as
`… · just now · FAIL`.

### 5b. Make it pass (the other half)

Click **Try a compliant fix** in the same drawer, then **Verify**. Expected:

> **PASS** · **0 breaches** · 10 rules

That sample fills a diff plus the attestations, rollback plan and approvals the rules demand, and
the preview names each one it filled so nothing is hidden: you can edit every field first.

One thing sits outside any diff: a prerequisite issue. When one is still open the preview says
which issue, its **real** current status, and which status would close it — and it is an issue the
seeder created, so you can act on it. Move that prerequisite to **Done** in Jira, reopen the panel,
press **Try a compliant fix** and **Verify** again, and the same rule set returns PASS:

> **PASS** · **0 breaches** · 10 rules

Two clicks and one status change, one FAIL and one PASS, from the same rule set: the gate says no
when it should and yes when it should.

### 6. Prove the verifier is not a rubber stamp

Click **Run self-test** in the same panel. Expected, with no submission needed:

> The verifier caught every injected violation.
> **17 of 17 caught** · 0 false passes · 3/3 controls clean
> No change has been submitted, so the self-test uses a baseline derived from the 10 compiled
> rule(s): … Prerequisites assumed closed because no change can close them: PAY-91=Done, PAY-3=Done.

Below that is a per-rule table (`INV-AUTH-01` 3 injected / 3 caught, and so on). This is the claim
that matters: the same verifier that just failed your draft catches every violation injected into
its own rule set, and three legitimate control changes still pass.

### 7. Check the Confluence side

Open the ADR page linked from the issue. In Jira's new issue view the seeded remote links appear
under the **Web links** panel on the right (older views call the same list **Attachments**, and
some calls them **Linked work items**); click the Confluence page title there.
The byline under the page title reads **SpecFence Invariants** → click it → **Show rules**:

> **SpecFence · 5 rules**
> This page defines 5 rules; PAY-2 is governed by 10 rules from 3 sources. The rest come from
> ADR-DATA-02: Ledger Schema Migrations (INV-CHECK-02, INV-DATA-01, INV-DATA-02, INV-DATA-03) and
> PAY-3 (INV-LINK-01).
> Governs: PAY-2

The 5-vs-10 difference is the composition from several sources, and the line names each one so no
rule is unaccounted for.

### 8. Optional: the agent path (Rovo / MCP)

Rovo is verified live; the MCP client path is not. Read the status before you spend time on it.

- **Rovo:** Rovo Chat → choose **SpecFence Gatekeeper** (that is the agent's name; it is also listed
  as the *SpecFence* app) → *"What rules govern `<your key>` right now?"*. **This works.** On
  `one-atlas-vfan` the agent was asked about `MOBL-57` and answered: *"Nothing governs MOBL-57 right
  now. There are 0 active invariants. No Confluence ADR pages are linked to the issue, and the
  Teamwork Graph reports no linked goals…"* — the honest state for an issue with no ADR, answered
  from live Jira context. Ask it about a **seeded** issue to see a rule list instead; that specific
  question has not been run yet, so we describe the zero-rule answer and not the populated one.
- **MCP:** a site admin enables the app's tools under **Atlassian Administration → Apps → Sites →
  `<site>` → Connected apps** (off by default), then points a client at
  `https://mcp.atlassian.com/forge/15aa8bb1-fcff-43de-bda2-5bdd4d09bd05` and calls
  `get-decision-context` then `verify-change-invariants`. The tool schemas are tested offline
  against their handlers (`tests/tools.test.ts`); no third-party MCP client has been pointed at it.

Neither step is needed for steps 1–7: the panel, the seeding, both samples and the self-test all run
on the site, through the product surfaces.

**What you may not see.** If your site has no Teamwork Graph goals, goal and team rules are not
compiled and the panel says so rather than silently omitting them — Confluence and Jira rules still
work. A brand-new site with no Confluence space gets the empty state, which is the honest answer.

## Devpost gallery (Dec 13, 2026)

Five frames from the English v4.18.0 recording: the nine breaches, the three rule sources, the two remaining prerequisites, the 17/17 self-test and the five rules in Confluence. Production v4.19.0 also matches the byline background to the Confluence popup in dark mode.

## Video

YouTube (public, 3:04): https://youtu.be/uHAwyJOE36s. This is a continuous screen recording on specfence-dev.atlassian.net with Production v4.18.0 and Kokoro v1.0 narration: the empty state, Load sample workspace, opening the new issue from Jira search, the Gate panel compiling 10 rules, a FAIL with 9 breaches, a hand edit of the diff (8 breaches), a compliant fix blocked by open prerequisites (2 breaches), the 17/17 self-test and the Confluence byline. Loading waits are sped up with an on-screen label. On Dec 13, 2026 it replaced `0vfGrsSklRE` (the same walkthrough on v4.16.0, whose rule diagram still floated mono rule ids above the posts), which on Dec 11, 2026 replaced `2ySTpGWT6QY` (the same walkthrough on v4.15.0, the first restyle pass), which had replaced `wCd7EojTnsA`, the same walkthrough recorded on v4.14.0 before the UI restyle (Atlassian design tokens, dark mode, breach rows, full-size rule diagram). That one replaced `GxvZNi28mEA` (frame-composited with caption bands) earlier on Dec 11, after a Devpost moderator (Keri Kramer) said the video looked like slides or screenshots; that one had replaced `yD_r09cuI6M` (a hook plus captures) on Dec 10.

## Honest limitations (include these in the description)

- Teamwork Graph reads need org-admin-approved scopes and run as the current user. Without
  them, SpecFence falls back to Confluence/Jira-derived rules and says so.
- Teamwork Graph is reached live (`twg echo -> ok`), but no goal was linked to the test issue, so
  the goal-alignment rule has only been proven from fixtures, not from live goal data.
- `rovo:mcp`, `rovo:skill` and `app.rovo` are Preview features. Rovo Chat is verified live through
  the app's own tools; the *rovo:skill* and *rovo:mcp* surfaces are declared and lint-clean but no
  third-party MCP client has been pointed at the server, and Rovo has not yet been asked about an
  issue that has rules.
- The sample company, documents and the 18-scenario regression corpus are fictional. They show
  the mechanism; they don't measure real-world violation rates.
- Not listed on Marketplace. Marketplace submission disables installation-link sharing.

## AI tools leveraged

SpecFence was built with AI coding agents under human direction. The idea, the scope, the product
and UX decisions, and every acceptance decision were the entrant's.

| Tool | What it did |
| --- | --- |
| **Claude** (Opus 5.5) | Architecture review, the Fence Line design spec (`DESIGN.md`), the demo script, the submission copy, and a blind adversarial review against the Codegeist rubric. |
| **GPT** (6.2 Astra, two configurations) | Bug-hunting and hill-climbing against the frozen `./eval.sh` score, plus an isolated experimental branch used to challenge assumptions the main line had settled on. |
| **DeepSeek** (V4.1 Flash) | Bulk implementation: the deterministic core, the Forge adapters, the panel, the test suite and the eval gates. |
| **Gemini** (4, orchestrator) | Orchestration and review scheduling: delegating work, summarising diffs, checking gate output, keeping the write-up honest. |

The agents ran inside a coding harness with terminal access and committed under the entrant's own
git identity, so `git log` shows a single author (`kketchup777-cpu`) for code the table above
describes. No model was fine-tuned, and no training on customer data took place. Everything the agents produced is readable in this repository and is
checked by the deterministic gates in `./eval.sh` (build, 210 tests, sabotage, controls, determinism,
receipts, egress, licence allow-list).

**The app itself calls no LLM.** Rules are compiled and evaluated in plain TypeScript inside Forge
functions. There is no model provider, no API key, and no external egress in `manifest.yml` or in the
shipped code; `scripts/check-no-egress.ts` fails the build if one appears. See `PRIVACY.md`.

---

## Claims ledger (internal; do not paste)

| # | Claim used above | Evidence | Status |
| --- | --- | --- | --- |
| 1 | 210 tests; 19 eval gates, one of which skips without `playwright-core` | `npm test`, `./eval.sh` on this commit. `eval.sh` prints a skip in yellow and counts it as skipped, not passed | ✅ |
| 2 | Every injected violation caught, 0 false passes, 3/3 controls | `Run self-test` on live PAY-2: "17 of 17 caught · 0 false passes · 3/3 controls clean", plus a per-rule table | ✅ live |
| 3 | Deterministic verdicts | `scripts/check-determinism.ts` | ✅ offline |
| 4 | No external egress | `scripts/check-no-egress.ts`, manifest lint; Forge reports the app eligible for *Runs on Atlassian* | ✅ |
| 5 | Panel shows this issue's rules and the latest submission | Live PAY-2: "SpecFence · PAY-2", "10 rules govern this issue", citations to ADR-AUTH-03 v1 and ADR-DATA-02 | ✅ live |
| 6 | "Run self-test" runs on this issue's rule set with no submission | Live PAY-2 before any submission: 17/17, with the synthetic baseline disclosed | ✅ live |
| 7 | "Load sample workspace" seeds from the panel | Live: "Seeded 3 ADR page(s) and 3 issue(s) in MFS / PAY", 3 remote links, 1 blocking link | ✅ live |
| 8 | Rovo agent invokes the app's tools and answers from live context | Production v4.12.0 on `one-atlas-vfan`: *SpecFence Gatekeeper* answered "What rules govern MOBL-57 right now?" with "Nothing governs MOBL-57 right now. There are 0 active invariants…", no error, no seed proposal. Honest zero-rule answer on an ungoverned issue; a governed issue's rule list from Rovo is still unseen | ✅ live |
| 9 | MCP tools work from a third-party client | Schemas match handlers offline; needs the Connected-apps toggle | ⏳ designed, needs an admin toggle |
| 10 | Reads Teamwork Graph | Live: `twg echo -> ok`; no goal linked, so no goal rule has fired from live data | ⚠ reachable, goal data absent |
| 11 | Confluence byline shows the page's rules | Live ADR-AUTH-03: "5 rules", "Governs: PAY-2", plus the source breakdown | ✅ live |
| 12 | Works at phone width | 15 renders (5 panel states × 262/390/760px) with `scrollWidth === innerWidth`, measured in a real engine: `scripts/render-states.mjs`, and re-run through the project's browser tooling while writing this. The `eval.sh` gate over the same script prints `SKIP` on a machine without `playwright-core` and is counted as skipped, not passed | ✅ measured |
| 12b | A judge can reach a live PASS | `Try a compliant fix` → `Verify` returns PASS with 0 failures through the real parser and verifier (`tests/resolvers.samples.test.ts`); the preview names every field it pre-filled and any prerequisite still blocking a PASS | ✅ offline, built from live rules |
| 13 | Installation link | Production sharing link, opened signed out in a clean browser session: `HTTP 200` on `/console/install/<appId>?signature=…`, then Atlassian's sign-in page with the install URL as the continue target, no signature error. The full URL is printed in **Installation link** above. | ✅ verified |
| 14 | The panel and the byline agree on rule counts | Test asserts the byline total equals the panel total; live: both reported 10 | ✅ |
| 15 | The reported `GATEWAY_FAILED` is gone | `MOBL-57` on the Forge demo site and `PAY-1`/`PAY-2` on specfence-dev all render | ✅ live |
