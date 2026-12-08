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
| Legitimate changes are not blocked | 2 control cases stay PASS; retired-rule trap stays silent | `scripts/check-controls.ts`, `scripts/check-supersession.ts` |
| 18 realistic agent-authored scenarios get the right verdict | `fixtures/scenarios.ts` | `scripts/run-scenarios.ts` → 18/18 |
| Verdicts are tamper-evident | Hash-chained receipts; 3 forgery attacks localised to the exact receipt | `scripts/check-receipts.ts` |
| The manifest satisfies the Codegeist constraints | `app.rovo` limits, ≤1 `rovo:mcp`, no egress, scope count | `scripts/lint-manifest.ts` |
| The manifest satisfies **Forge's own** schema | Real `forge lint` | `scripts/check-forge-lint.ts` |
| **Runs on Atlassian** | No `remotes`, no `permissions.external.fetch`, KVS storage only | `scripts/check-no-egress.ts` + `forge deploy` prints "eligible for the Runs on Atlassian program" |
| The panel calls a real backend | `@forge/bridge` `invoke('getPanel')`, `view.getContext()`, no static payload | `tests/resolvers.test.ts` |
| The Fence Line layout matches its spec | Bays, snapped posts, rail gaps, 21 drill dots, ghost post, controls | `tests/ui.test.ts` (DESIGN.md §10.1–10.3) |
| The page never scrolls horizontally | `scrollWidth === innerWidth` at 390px and 760px | headless render (see below) |
| Every tool a judge can call is callable with its declared inputs | Manifest schema vs handler fields | `tests/tools.test.ts` |
| No third-party runtime in the verdict path | SHA-256, canonical JSON, glob, ADF reader, diff parser are first-party | `docs/LICENCES.md` |

Reproduce: `npm test` (151 tests) and `./eval.sh` (17 gates).

---

## B — verified on the live site

| Claim | Evidence |
| --- | --- |
| The app deploys to Forge | `forge deploy -e production` → "Deployed SpecFence to the production environment" |
| Forge confirms Runs on Atlassian eligibility | deploy output: "version 2.x.x … is eligible for the Runs on Atlassian program" |
| The app installs from the CLI onto a real site | `forge install --site specfence-dev.atlassian.net --product jira` → "Install in Jira complete"; same for Confluence; 4 installations registered |
| The org grants every scope without a manual approval step | install listed all 13 scopes (incl. `read:graph:*`) and completed |
| A real Jira project and issue exist for the demo | `PAY` / `PAY-1` on specfence-dev |
| A product event reaches the app | tunnel log: `invocation: 6b1745ae… forge/actions.consumerHandler` |
| Every installation is current on both sites | `forge install list`: specfence-dev Jira v5 / Confluence v5; production v3 on both; one-atlas-vfan v3 on both — all `Up-to-date` |
| Forge validates module requirements at install time | Adding a `jira:globalPage` module made `forge install` fail for missing scopes, then succeed once reverted. So a module that Forge considers invalid cannot install silently — the panel's absence is not an ignored manifest error. |

**Not yet verified on the live site:** the issue panel did not appear in Jira's issue view. Jira's
own roster query returned `uiModifications: []`, so no Forge UI module was offered for the issue —
including after a clean reinstall, a production deploy, and a panel-only manifest with all Rovo
modules removed. The resolver was therefore never invoked from the browser. This is a deployment
blocker, not a code path that can be asserted: see "Open blockers" below.

---

## C — not demonstrated, stated as unproven

| Claim | Status | Why, and what would settle it |
| --- | --- | --- |
| **Teamwork Graph integration, live** | **Not demonstrated** | The gateway is written against the documented curated queries (`jiraWorkItemGoals`, `jiraWorkItemLinkedExternalPullRequests`, `jiraWorkItemLinkedExternalDeployments`) called as a user with Relay `edges`. It has never executed against a live graph, because no UI module ran and because a fresh site has no linked goals. Without the scope or data the compiler emits `TWG_UNAVAILABLE`, so a verdict never silently omits goal rules. Settled by: a seeded goal linked to the issue plus one `get-decision-context` call. |
| Goal rules driving rule severity | Partially demonstrated | Asserted in `tests/core.compiler.test.ts` from fixture data (an at-risk goal escalates its rule to `blocker`). The same code reads live data. |
| Page ownership → approval window | **Not demonstrated** | No curated query exposes page-owner review timestamps, so `pageOwners` is empty live and the ownership rule is skipped rather than invented. |
| `rovo:agent` / `rovo:skill` / `rovo:mcp` at runtime | **Not demonstrated** | Declared in the manifest and accepted by `forge lint`; Rovo availability on this site is unknown. The tools themselves are covered offline (`tests/tools.test.ts`). |
| Confluence byline rendering | **Not demonstrated** | Own resource (`byline-ui`) and resolver (`getPageRules`); never rendered because the seeded pages were not created on the live site. |
| One-click seeding on a fresh site | **Not demonstrated live** | `src/forge/onboarding.ts` finds or **creates** the Jira project, resolves the Confluence space, maps created page ids into remote links, and creates the `blocks` link. Covered by the seed-plan test; never completed end to end on a site. |
| `verify-change-invariants` over a real MCP client | **Not demonstrated** | Requires the Connected-apps toggle and OAuth consent by an admin. |

---

## Open blockers (need a human)

1. **Issue panel not offered by Jira.** `uiModifications: []` for `PAY-1` in `IssueView` context, on a
   production install, after a clean reinstall, and with a panel-only manifest. Ruled out: manifest
   schema (`forge lint` clean), resource packaging (three hosted resources uploaded), installation
   (4 installations, `Up-to-date`), scopes (granted), icon form, and Rovo Preview modules.
   Further ruled out: the account is a site **admin** (`ADMINISTER: true`); the install is scoped
   to `workspace/fec0fd4c-…` rather than the whole site; and Forge does reject invalid modules at
   install time (proved with a temporary `jira:globalPage`), so the module is not being silently
   dropped as malformed.
   Most likely remaining cause: the site was created outside `forge site provision`, so the
   workspace-level Forge UI registration never happened. Next step is a Forge-provisioned demo
   site — `one-atlas-vfan.atlassian.net` already has the app installed in production — signed in
   as the entrant (it requires its own login).
2. **Teamwork Graph goal data.** Needs an *At risk* goal linked to the seeded issue so
   `INV-GOAL-*` can appear from live data.
3. **Rovo enablement.** Unknown whether this site has Rovo; needed for the agent/skill/MCP beats.
4. **MCP Connected apps toggle + OAuth consent** for the external-client demo.
5. **Production install link**: Developer Console → Distribution → Sharing (blocked until the
   panel renders, since the rules require the app to "function as depicted").
