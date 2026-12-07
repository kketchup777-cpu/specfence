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

TypeScript, Atlassian Forge (Custom UI, Forge functions, Forge storage), Rovo agents and
skills, Atlassian MCP server, Teamwork Graph API, Jira REST, Confluence REST.
No third-party runtime libraries. ⏳ After JUDGE-REPORT R1, add `@forge/api`,
`@forge/bridge`, `@forge/resolver`, `@forge/kvs`.

## Testing instructions for judges ⏳ (final form depends on JUDGE-REPORT R3)

**Requirements.** An Atlassian Cloud site with Jira, Confluence and Rovo. You need
**organization admin** to install, because the app requests Teamwork Graph scopes. The
installation link only installs on sites that have both Jira and Confluence.

1. Open the installation link and install on your site.
2. Open any Jira issue and find the **SpecFence** panel. An issue with no linked ADR shows
   *"No decisions govern … yet"*. This is intended: SpecFence won't show a PASS when nothing was
   checked.
3. Click **Load sample workspace** in that panel and choose a Confluence space and Jira
   project. SpecFence creates three ADR pages and three linked issues, then tells you which
   issue to open.
4. Open that issue. The panel lists the rules compiled from the new pages. Click **Check a
   diff → Try the sample agent draft → Verify**: FAIL, with each finding linked to its ADR.
   Then paste the compliant diff (in the repo at `fixtures/snapshot.ts`, `baselineDiff`):
   PASS.
5. Click **Run self-test**: the injected-violation sweep runs on this issue's rule set.
6. **Rovo:** open Rovo Chat, choose *SpecFence Gatekeeper*, and ask *"What rules govern
   <issue key> right now?"*
7. **MCP (optional, admin):** under **Atlassian Administration → Apps → Sites → `<site>` →
   Connected apps**, enable SpecFence's tools (off by default). Then, in an MCP client:
   `https://mcp.atlassian.com/forge/<appId>`. Call `get-decision-context` with the issue key,
   then `verify-change-invariants` with a diff. Full steps are in `skill.md`.

Without Teamwork Graph goals on your site, goal and team rules aren't compiled and the panel
shows a diagnostic saying so. Confluence and Jira rules still work.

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

| # | Claim used above | Evidence today | Status |
| --- | --- | --- | --- |
| 1 | 133 tests, 15/15 eval gates, 18/18 scenarios | `npm test`, `./eval.sh`, `npm run scenarios` at 1f19dbc + docs commit | ✅ offline (re-run on the final commit) |
| 2 | 21/21 caught, 0 false passes, 3/3 controls, 100% coverage | `scripts/check-sabotage.ts` on the fixture rule set | ✅ offline · ⏳ on a live rule set |
| 3 | Deterministic verdicts | `scripts/check-determinism.ts` | ✅ |
| 4 | No remotes / no external egress | `scripts/check-no-egress.ts`, manifest lint | ✅ static · ⏳ `forge eligibility` + Runs on Atlassian badge |
| 5 | Panel shows this issue's rules and the latest submission | Panel renders static `panel-data.json` (`src/ui/app.js:37-42`) | ❌ until R1 + R4 |
| 6 | "Run self-test" runs on the issue's rule set | Button replays precomputed data (`src/ui/app.js:343-349`) | ❌ until R1 + R4 |
| 7 | "Load sample workspace" seeds from the panel | Seed action unreachable; links to fixture page ids | ❌ until R3 |
| 8 | Rovo agent answers with rule ids | Not run | ⏳ needs deploy |
| 9 | MCP tools work from a third-party client | `run-sabotage-check` fails without `diff`; `approvals` not in schema | ❌ until R2 · ⏳ deploy |
| 10 | Reads Teamwork Graph | Call shape wrong (`asApp`, object arg, non-ARI ids) | ❌ until R5 · ⏳ deploy |
| 11 | Confluence byline shows the page's rules | Uses the issue-panel UI | ❌ until R8 |
| 12 | Works at phone width | 390 px render overflows horizontally | ❌ until R7 (claim removed from copy) |
| 13 | Installation link | Not deployed | ⏳ user action |
