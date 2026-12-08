# Submission copy: Codegeist 2026

Paste-ready text for the Devpost form. **Before pasting, work through the claims ledger at
the bottom.** Any line marked ⏳ describes behaviour that has not yet been seen on a live site.
Either verify it and tick it, or delete the sentence. The rules require the app to "function
as depicted in the video and/or expressed in the text description".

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
in a Jira issue panel, in Rovo Chat, and through Atlassian's MCP server from the agent's own
client. There is no model in the verdict. The same change and context always get the same
answer, and every FAIL links to the document that produced the rule.

## What it does

**Compiles context into rules.** Five deterministic derivation paths: `specfence` policy blocks
in Confluence ADR pages, unchecked review-checklist items, Jira blocking links, Teamwork Graph
goal status, and team review cadence. Authored rules override derived ones. A rule from a
superseded ADR is retired and reported, not silently dropped.

**Checks a change and cites the rule.** Nine rule kinds (forbidden patterns and dependencies,
required prerequisite links, doc freshness, goal alignment, checklist coverage, required
artifacts, ownership approval, change scope), each with one evaluator that returns evidence a
person can re-derive.

**Proves its own gate works.** The self-test injects 21 realistic violations into a copy of the
current rule set and requires the verifier to catch each one and blame the right rule. Clean
controls must stay green, and a retired ADR rule must stay silent. A verifier that always says
PASS fails its own test.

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
| **Best app with Atlassian MCP** | `rovo:mcp` exposing 4 tools, plus an open-source `skill.md` for third-party MCP clients | `manifest.yml`, `skill.md` |
| **Best Agents (Rovo)** | `rovo:agent` + reusable `rovo:skill` + `action` modules | `manifest.yml`, `skills/spec-verification/SKILL.md`, `prompts/gatekeeper.txt` |
| **Best apps with Teamwork Graph integration** ⏳ | Goal status drives rule severity; team review cadence sets the approval window | `src/core/compiler.ts`, `src/forge/atlassian-gateway.ts`. **Select only after JUDGE-REPORT R5 is verified on a site.** The current call shape doesn't match the API. |

Rules note: "The same Submission can win up to one Grand Prize and one Bonus Prize."

## Built with

TypeScript, Atlassian Forge (Custom UI, Forge functions, Forge storage), Rovo agents and skills,
Atlassian MCP server, Teamwork Graph API, Jira REST, Confluence REST.

First-party Atlassian packages: `@forge/api`, `@forge/bridge`, `@forge/resolver`, `@forge/kvs`.
No third-party runtime libraries; the zero-dependency gate in `./eval.sh` enforces that and
`docs/LICENCES.md` records every dependency and its licence.

## Installation link

Created in the Developer Console: **Distribution → Sharing**. See `docs/INSTALL.md` for the exact
steps and the two settings that must be on. The application id is
`ari:cloud:ecosystem::app/15aa8bb1-fcff-43de-bda2-5bdd4d09bd05`.

## Testing instructions for judges

Every step below was executed on a live site (`specfence-dev.atlassian.net`) while writing this; the
expected text is what the app actually printed.

**Requirements.** An Atlassian Cloud site with Jira and Confluence. An **organization admin** must
install, because the app requests `read:graph:*` (Teamwork Graph) scopes. The link installs on sites
that have both products.

### 1. Install

Open the installation link → **Install**. Approve the 13 scopes. Installs take about 30 seconds.

### 2. Open the panel on a real issue

Jira → any project → any issue. The panel is **not** auto-expanded:

> Under the issue title, click **View app actions** → **SpecFence Gate**.

Expected, on an issue with no linked ADR (the honest empty state):

> **No decisions govern PAY-1 yet.**
> A PASS here would mean nothing was checked. Link a Confluence ADR to this issue (Jira → Link →
> Web link → page URL) and reopen the panel.
> This creates 3 ADR pages in a Confluence space, 3 issues in Jira project PAY, and 5 links between
> them. Nothing is deleted; existing pages and issues with the same titles are reused.
> [ **Load sample workspace** ]

### 3. Seed the demo workspace

Click **Load sample workspace**. It creates 3 Confluence ADR pages, 3 Jira issues and the links
between them, then opens the seeded issue for you.

Expected toast:

> Seeded 3 ADR page(s) and 3 issue(s) in `<space>` / PAY (using existing project PAY). Open PAY-2 to
> see the compiled rules.

### 4. Read the compiled rules

You are now on the seeded issue. Expected panel header:

> **SpecFence · PAY-2**  **No change submitted**
> **10 rules govern this issue**
> ADR-AUTH-03 · v1   ADR-DATA-02   PAY-3
> 10 rules govern this issue. No change has been checked yet.
> Teamwork Graph is reachable but reports no goal linked to PAY-2.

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

Click **Verify**. Expected:

> **FAIL** · **9 breaches** · from 3 sources · 10 rules

Each breach cites a rule id and its source ADR (for example `INV-AUTH-01` → *ADR-AUTH-03:
Authentication & Crypto Policy v3*). The receipt appears in the Submission dropdown as
`… · just now · FAIL`.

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

Open the ADR page linked from the issue (Jira → the web link under *첨부 파일* / Attachments). The
byline under the title reads **SpecFence Invariants** → click it → **Show rules**:

> **SpecFence · 5 rules**
> This page defines 5 rules; PAY-2 is governed by 10 rules from 3 sources. The rest come from
> ADR-DATA-02: Ledger Schema Migrations (INV-CHECK-02, INV-DATA-01, INV-DATA-02, INV-DATA-03) and
> PAY-3 (INV-LINK-01).
> Governs: PAY-2

The 5-vs-10 difference is the composition from several sources, and the line names each one so no
rule is unaccounted for.

### 8. Optional: the agent path (Rovo / MCP)

- **Rovo:** Rovo Chat → choose the SpecFence agent → *"What rules govern PAY-2 right now?"*
- **MCP:** a site admin enables the app's tools under **Atlassian Administration → Apps → Sites →
  `<site>` → Connected apps** (off by default), then points a client at
  `https://mcp.atlassian.com/forge/15aa8bb1-fcff-43de-bda2-5bdd4d09bd05` and calls
  `get-decision-context` then `verify-change-invariants`.

**What you may not see.** If your site has no Teamwork Graph goals, goal and team rules are not
compiled and the panel says so rather than silently omitting them — Confluence and Jira rules still
work. A brand-new site with no Confluence space gets the empty state, which is the honest answer.

## Video

YouTube (public): ⏳ `<link>`. Script: `docs/DEMO.md`.

## Honest limitations (include these in the description)

- Teamwork Graph reads need org-admin-approved scopes and run as the current user. Without
  them, SpecFence falls back to Confluence/Jira-derived rules and says so.
- `rovo:mcp`, `rovo:skill` and `app.rovo` are Preview features.
- The sample company, documents and the 18-scenario regression corpus are fictional. They show
  the mechanism; they don't measure real-world violation rates.
- Not listed on Marketplace. Marketplace submission disables installation-link sharing.

---

## Claims ledger (internal; do not paste)

| # | Claim used above | Evidence | Status |
| --- | --- | --- | --- |
| 1 | 181 tests, 19/19 eval gates | `npm test`, `./eval.sh` on this commit | ✅ |
| 2 | Every injected violation caught, 0 false passes, 3/3 controls | `Run self-test` on live PAY-2: "17 of 17 caught · 0 false passes · 3/3 controls clean", plus a per-rule table | ✅ live |
| 3 | Deterministic verdicts | `scripts/check-determinism.ts` | ✅ offline |
| 4 | No external egress | `scripts/check-no-egress.ts`, manifest lint; Forge reports the app eligible for *Runs on Atlassian* | ✅ |
| 5 | Panel shows this issue's rules and the latest submission | Live PAY-2: "SpecFence · PAY-2", "10 rules govern this issue", citations to ADR-AUTH-03 v1 and ADR-DATA-02 | ✅ live |
| 6 | "Run self-test" runs on this issue's rule set with no submission | Live PAY-2 before any submission: 17/17, with the synthetic baseline disclosed | ✅ live |
| 7 | "Load sample workspace" seeds from the panel | Live: "Seeded 3 ADR page(s) and 3 issue(s) in MFS / PAY", 3 remote links, 1 blocking link | ✅ live |
| 8 | Rovo agent answers with rule ids | Not run | ⏳ needs Rovo on the site |
| 9 | MCP tools work from a third-party client | Schemas match handlers offline; needs the Connected-apps toggle | ⏳ admin |
| 10 | Reads Teamwork Graph | Live: `twg echo -> ok`; no goal linked, so no goal rule has fired from live data | ⚠ reachable, goal data absent |
| 11 | Confluence byline shows the page's rules | Live ADR-AUTH-03: "5 rules", "Governs: PAY-2", plus the source breakdown | ✅ live |
| 12 | Works at phone width | `scripts/render-states.mjs`: no horizontal overflow at 262 / 390 / 760 px | ✅ |
| 13 | Installation link | Steps in `docs/INSTALL.md` | ⏳ user action |
| 14 | The panel and the byline agree on rule counts | Test asserts the byline total equals the panel total; live: both reported 10 | ✅ |
| 15 | The reported `GATEWAY_FAILED` is gone | `MOBL-57` on the Forge demo site and `PAY-1`/`PAY-2` on specfence-dev all render | ✅ live |
