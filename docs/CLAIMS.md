# Claims ledger

Every claim this submission makes, and the evidence behind it. **Tier** says how far the evidence
goes:

| Tier | Meaning |
| --- | --- |
| **A — verified locally** | A command in this repo proves it, offline, on demand. |
| **B — verified on the live site** | Confirmed against `specfence-dev.atlassian.net` with the app installed. |
| **C — not demonstrated** | Designed and coded, but no evidence on a live site. Must be described as unproven. |

If a claim drifts to a lower tier, change the submission copy — do not soften the ledger.

---

## A — verified locally

| Claim | Evidence | Check |
| --- | --- | --- |
| The gate compiles Confluence ADRs, Jira links and Teamwork Graph goals into typed invariants | `src/core/compiler.ts`; 5 derivation paths; 13 invariants from the fixture | `tests/core.compiler.test.ts` (17 tests) |
| The verifier is deterministic | Same context + diff → identical checks, fingerprints, receipt hashes | `scripts/check-determinism.ts`; permutes every collection |
| The verifier catches real violations | 21 injected violations, 0 false passes, 0 false alarms, 100% rule coverage | `scripts/check-sabotage.ts` |
| Legitimate changes are not blocked | 2 control cases plus the retired-rule trap all stay PASS, i.e. 3/3 non-violation cases clean | `scripts/check-controls.ts`, `scripts/check-supersession.ts` |
| 18 realistic agent-authored scenarios get the right verdict | `fixtures/scenarios.ts` | `scripts/run-scenarios.ts` → 18/18 |
| Verdicts are tamper-evident | Hash-chained receipts; 3 forgery attacks localised to the exact receipt | `scripts/check-receipts.ts` |
| The manifest satisfies the Codegeist constraints | `app.rovo` limits, ≤1 `rovo:mcp`, no egress, scope count | `scripts/lint-manifest.ts` |
| The manifest satisfies **Forge's own** schema | Real `forge lint` | `scripts/check-forge-lint.ts` |
| **Runs on Atlassian** | No `remotes`, no `permissions.external.fetch`, KVS storage only | `scripts/check-no-egress.ts` + `forge deploy` prints "eligible for the Runs on Atlassian program" |
| No data leaves the site and no model is called at runtime | Manifest has no `remotes`/`permissions.external`; the verdict path is plain TypeScript | `scripts/check-no-egress.ts`, `manifest.yml`, `PRIVACY.md` |
| The panel calls a real backend | `@forge/bridge` `invoke('getPanel')`, `view.getContext()`, no static payload | `tests/resolvers.test.ts` |
| The Fence Line layout matches its spec | Bays, snapped posts, rail gaps, 21 drill dots, ghost post, controls | `tests/ui.test.ts` (DESIGN.md §10.1–10.3) |
| The page never scrolls horizontally | `scrollWidth === innerWidth` at 262/390/760px across 5 states | `scripts/render-states.mjs` (needs `playwright-core`; otherwise it prints `SKIP` and proves nothing) |
| Every tool a judge can call is callable with its declared inputs | Manifest schema vs handler fields | `tests/tools.test.ts` |
| No third-party runtime in the verdict path | SHA-256, canonical JSON, glob, ADF reader, diff parser are first-party | `docs/LICENCES.md` |

Reproduce: `npm test` (206 tests) and `./eval.sh` (19 gates; one, the headless layout render,
prints `SKIP` unless `playwright-core` is installed, and `eval.sh` now counts a skip as skipped
rather than as a pass).

---

## B — verified on the live site

| Claim | Evidence |
| --- | --- |
| The app deploys to Forge | `forge deploy -e production` → "Deployed SpecFence to the production environment" |
| Forge confirms Runs on Atlassian eligibility | deploy output: "version 2.x.x … is eligible for the Runs on Atlassian program" |
| The app installs from the CLI onto a real site | `forge install --site specfence-dev.atlassian.net --product jira` → "Install in Jira complete"; same for Confluence. |
| The production sharing link resolves to a real Atlassian install entry point | Opened signed out in a clean browser session: `HTTP 200` on `/console/install/15aa8bb1-…?signature=…`, no signature/invalid-app error, and the flow continues at `id.atlassian.com/login` with the install URL as `continue`. The URL is the one printed in `SUBMISSION.md` § Installation link and `README.md`. |
| The org grants every scope without a manual approval step | install listed all 13 scopes (incl. `read:graph:*`) and completed |
| A real Jira project and issue exist for the demo | `PAY` / `PAY-1` on specfence-dev |
| A product event reaches the app | tunnel log: `invocation: 6b1745ae… forge/actions.consumerHandler` |
| Every installation is current | `forge install list -e production`: specfence-dev Jira/Confluence and one-atlas-vfan Jira/Confluence, all `Up-to-date`. The development environment is uninstalled everywhere on purpose, so only one version of the app can ever answer on a site. |
| The reported `GATEWAY_FAILED` is gone on both sites | Before the route fix, `MOBL-57` on one-atlas-vfan showed "GATEWAY_FAILED: Reading MOBL-57 failed: Disallowing path manipulation attempt". After upgrading to v4 it shows "No decisions govern MOBL-57 yet" with Teamwork Graph reachable. Same on `PAY-2` (10 rules) and `PAY-1` (no-context) on specfence-dev. |
| `one-atlas-vfan.atlassian.net` is a Forge demo site | `forge site provision` reports "You already have a demo site": one-atlas-vfan, active, expires 2027-03-08. It holds unrelated demo content (e.g. `MOBL-57`), which was read but never written to. |
| Forge validates module requirements at install time | Adding a `jira:globalPage` module made `forge install` fail for missing scopes, then succeed once reverted. So a module that Forge considers invalid cannot install silently — the panel's absence is not an ignored manifest error. |

**Correction — the panel was never missing.** An earlier entry here claimed Jira did not offer the
issue panel, based on Jira's `uiModifications` roster query returning `[]`. That query covers a
different module class: `jira:issuePanel` is not auto-expanded, it appears under the issue title in
**View app actions** and is added to the view when clicked. The roster query was the wrong
instrument, and the "blocker" below was a misdiagnosis. The panel renders and calls the resolver.

| Claim | Evidence |
| --- | --- |
| The issue panel renders on a live issue and calls the resolver | `PAY-2` on specfence-dev: panel shows `SpecFence · PAY-2` and "No change submitted · 10 rules govern this issue" |
| Live product reads succeed with real status codes | `forge logs`: `jira /rest/api/3/issue/PAY-2?fields=… -> 200 144ms`, `jira /rest/api/3/issue/PAY-2/remotelink -> 200 155ms`, `confluence /wiki/api/v2/pages/458754?body-format=atlas_doc_format -> 200 99ms` |
| Teamwork Graph is reachable from the app | `forge logs`: `twg echo -> ok`; the panel states "Teamwork Graph is reachable but reports no goal linked to PAY-2" rather than omitting goal rules silently |
| The panel is honest when nothing governs the issue | `PAY-1` before seeding: "No decisions govern PAY-1 yet. A PASS here would mean nothing was checked", with the real issue key and no fixture data |
| One-click seeding works end to end on a fresh site | Panel toast: "Seeded 3 ADR page(s) and 3 issue(s) in MFS / PAY (using existing project PAY)" — 3 Confluence pages created, `PAY-2`/`PAY-3` created, 3 ADR remote links written, `PAY-3` blocking link created |
| The self-test runs before any change is submitted | Live on `PAY-2` with no submission: "17 of 17 caught · 0 false passes · 3/3 controls clean", plus a per-rule Injected/Caught table and a note naming the synthetic baseline and the prerequisites it assumes closed |
| The sample agent draft fills a real diff and fails | Live `PAY-2`: "3 file(s), engineered to break 4 rule(s): INV-AUTH-01, INV-DATA-03, INV-AUTH-02, INV-CHECK-01"; Verify returned FAIL with 9 breaches from 3 sources |
| The byline explains its count against the panel's | Live `ADR-AUTH-03`: "This page defines 5 rules; PAY-2 is governed by 10 rules from 3 sources. The rest come from ADR-DATA-02 … (INV-CHECK-02, INV-DATA-01, INV-DATA-02, INV-DATA-03) and PAY-3 (INV-LINK-01)." |
| Only one SpecFence panel is offered per issue | The development environment is uninstalled from specfence-dev; `forge install list -e development` is empty and the issue view shows one "SpecFence Gate" section |
| Superseded ADRs stop firing, from live page data | `PAY-2` panel: "INV-AUTH-09 is inactive: ADR-AUTH-02: Session Token Format (superseded) was superseded by ADR-AUTH-03" |
| **Rovo Chat answers through the live app** (`rovo:agent` → `get-decision-context` → Jira/Confluence/Teamwork Graph) | On `one-atlas-vfan.atlassian.net`, Production v4.12.0: *SpecFence Gatekeeper* was asked **"What rules govern MOBL-57 right now?"** and answered, with no error and no seed proposal:<br><br>"Nothing governs MOBL-57 right now. There are 0 active invariants. No Confluence ADR pages are linked to the issue, and the Teamwork Graph reports no linked goals. Without these links, a PASS verdict would be meaningless as no authored rules apply. To enforce specific decisions, you must link an ADR page as a Jira web link or label the issue with adr-\<topic\> to match a page."<br><br>This is the honest-0-rule state on an issue the app governs nothing on, and it is the *correct* answer: the agent read real Jira context, found no ADR link, and said so instead of inventing a rule. Two defects found on the way (a `cloudId` assumption and an offered seed card) are fixed in this commit. |
| The Confluence byline renders and lists the page's rules | `ADR-AUTH-03` (page 458754) byline: "SpecFence Invariants (Development)" → "· 5 rules" → INV-AUTH-01..04, INV-CHECK-01 with severities, and "Governs: PAY-2" |

---

## C — not demonstrated, stated as unproven

| Claim | Status | Why, and what would settle it |
| --- | --- | --- |
| **Teamwork Graph integration, live** | **Reachable, goal data absent** | The gateway calls the documented curated queries (`jiraWorkItemGoals`, `jiraWorkItemLinkedExternalPullRequests`, `jiraWorkItemLinkedExternalDeployments`) as the user with Relay `edges`. On the live site `forge logs` shows `twg echo -> ok`, so the graph answers; no goal is linked to the seeded issue, so no goal-alignment rule has fired from live data. Without the scope or data the compiler emits `TWG_UNAVAILABLE`, so a verdict never silently omits goal rules. Settled by: a goal in any status linked to the issue, then one `get-decision-context` call. |
| Goal rules driving rule severity | Partially demonstrated | Asserted in `tests/core.compiler.test.ts` from fixture data (an at-risk goal escalates its rule to `blocker`). The same code reads live data. |
| Page ownership → approval window | **Not demonstrated** | No curated query exposes page-owner review timestamps, so `pageOwners` is empty live and the ownership rule is skipped rather than invented. |
| `rovo:skill` / `rovo:mcp` at runtime | **Not demonstrated** | Declared in the manifest and accepted by `forge lint`, and the tool schemas are exercised offline (`tests/tools.test.ts`). The Rovo skill and the MCP client path have not been run. |
| Rovo answer on a *governed* issue | **Not demonstrated** | The live run below was on an issue with no linked ADR, so the agent had nothing to cite. A governed issue's rule list from Rovo Chat has not been seen. |
| `verify-change-invariants` over a real MCP client | **Not demonstrated** | Requires the Connected-apps toggle and OAuth consent by an admin. |

---

## Open items (need a human or an admin toggle)

1. **Teamwork Graph goal data.** Needs a goal linked to the seeded issue so `INV-GOAL-*` can
   appear from live data. The graph itself answers (`twg echo -> ok`); it is the goal link that
   is missing, so goal-alignment is proven from fixtures only.
2. **Rovo on a governed issue.** Rovo Chat now works live (tier B above) on an issue with no linked
   ADR. What is still unseen is the same question on an issue the app *does* govern, which would
   return the compiled rule list. One question on a seeded issue settles it.
3. **MCP Connected apps toggle + OAuth consent** for the external-client demo.
4. **Demo video.** Everything else in the submission is verified; the YouTube URL is the last
   empty field.
