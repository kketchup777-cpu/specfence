# Submission copy — Codegeist 2026

Everything below is ready to paste into the Devpost form. Numbers are produced by `./eval.sh`
and `npm run scenarios`; re-run them before submitting so nothing here goes stale.

---

## Elevator pitch (140 chars)

> SpecFence compiles your Confluence ADRs, Jira prerequisites and Teamwork Graph goals into a
> merge gate that AI coding agents must pass — deterministically, with a citation for every FAIL.

## Short description

AI coding agents read the ticket and the repository. They do not read the ADR that explains why
the code looks like that. SpecFence closes that gap: it compiles the decisions your team already
made into typed, hashed invariants and verifies a proposed change against them — inside Jira, in
Rovo Chat, and over MCP from Claude Code, Cursor or Codex.

The verdict is deterministic, so it is reproducible months later and free to run. Every FAIL cites
the document that produced the rule. Every verdict is a hash-chained receipt, so "the agent proved
this" is auditable after the fact.

## What it does (submission body)

**1. Compile context, don't ask a model.** Five deterministic derivation paths turn organisational
knowledge into rules: authored `specfence` policy blocks in Confluence ADF, unchecked review
checklist items, Teamwork Graph goal status and ownership, Jira blocking links, and team review
cadence. Authored rules always win over derived ones; a superseded ADR is retired and reported
rather than silently dropped.

**2. Verify a change, cite the rule.** Nine invariant kinds — forbidden patterns and dependencies,
required prerequisite links, doc freshness, goal alignment, checklist coverage, required artifacts,
ownership approval, change scope. Each has exactly one evaluator and returns evidence a human can
re-derive by hand.

**3. Prove the verifier works.** One click injects 21 realistic violations into the live rule set
and requires the real verifier to catch every one, with attribution to the targeted rule. Three
controls must stay green; a trap case proves a retired ADR rule does not fire. A verifier that
always says PASS fails its own test.

**4. Make the verdict auditable.** Receipts chain by hash. Editing an older receipt breaks every
later hash, and the chain names the link that broke.

## Bonus tracks targeted

| Track | How this submission qualifies | Where to look |
| --- | --- | --- |
| **Best app with Atlassian MCP** | `modules.rovo:mcp` exposes 4 tools; repo ships open-source `skill.md` for Claude Code, Cursor and Codex with the exact connect path | `manifest.yml`, `skill.md` |
| **Best Agents (Rovo)** | `rovo:agent` + reusable `rovo:skill` + 5 `action` modules | `manifest.yml`, `skills/spec-verification/SKILL.md` |
| **Best apps with Teamwork Graph integration** | Goal status drives rule severity; page-owner review cadence becomes the approval window; goals, teams and owners are read through curated queries | `src/core/compiler.ts`, `src/forge/atlassian-gateway.ts` |

Category: **Apps for Software Teams**.

`Runs on Atlassian`: **yes** — no `remotes`, no `permissions.external.fetch`, no external model
calls. `scripts/check-no-egress.ts` fails the build otherwise.

## Verified numbers

```
npm test            125 tests, 125 pass, 0 fail
./eval.sh           13/13 gates pass, exit 0
npm run scenarios   18/18 scenarios match pinned verdicts
sabotage            21/21 violations caught · 0 false passes · 3/3 controls clean · 100% rule coverage
manifest            0 errors · Runs on Atlassian: true · 12 scopes · 5 actions · 1 rovo:mcp
demo                draft FAIL (3 findings, 3 distinct rule kinds) → compliant fix PASS
egress              zero external hosts across 35 scanned files
```

## Judging rubric, criterion by criterion

**Technological Implementation.** A pure-TypeScript invariant compiler and deterministic verifier
with no model in the decision path, a 9-kind rule engine, canonical-JSON SHA-256 hashing implemented
without `node:crypto` so the same code runs in a Forge function, hash-chained receipts, a manifest
linter that encodes the platform's own constraints, and a sabotage harness that fails the build if
detection ever drops below 100%. Verified by 125 offline tests and 13 frozen gates.

**Design.** The panel is a receipt, not a dashboard: verdict first, cited rule second, evidence
third. It opens on the agent's broken draft so the product's value is visible before anyone clicks,
with a one-control switch to the compliant fix. No framework, no CDN, no external font — it renders
on a locked-down site, which is what keeps the Runs on Atlassian claim true. Mobile checked at 390px.

**Potential Impact.** Every team adopting coding agents in 2026 hits the same failure: agents pass
tests and break decisions. Existing tools review code; none of them enforce the *recorded decision*.
SpecFence makes the ADR load-bearing instead of decorative, and does it inside the tools the team
already uses.

**Innovation.** Two ideas that are not in the market: (1) organisational context compiled into
typed invariants with an explicit authority order, and (2) a verifier that ships with an
adversarial self-test proving its own detection rate. The sabotage harness turns "trust our checks"
into a number a judge can re-run.

**Presentation.** A sub-5-minute demo shows one change being blocked for three independent reasons,
the compliant fix passing, the self-test proving the gate, and the same verdict arriving through
MCP in a terminal — the whole loop, no slides.

## Testing instructions for judges

The app must work on a site with no seeded data, so it ships two modes.

**Fastest path (no setup):** set the app variable `SPECFENCE_DEMO_MODE=1`. The panel is pinned to
the bundled snapshot from `fixtures/snapshot.ts`, so `PAY-4` shows 13 compiled invariants and the
sabotage button works immediately. This exists so a judge cannot fail on empty-site friction.

**Real path:** run the `seed-demo-workspace` action (Confluence space key + Jira project key). It
creates three ADR pages, three issues, and the remote links between them. Then open `PAY-4`.

**MCP path:** a site or org admin enables the app's tools under
**Atlassian Administration → Apps → Sites → `<site>` → Connected apps**. Then:

```bash
claude mcp add --transport http specfence https://mcp.atlassian.com/forge/<appId>
```

Call `get-decision-context` with `PAY-4`, then `verify-change-invariants` with the diff from
`fixtures/snapshot.ts` (`baselineDiff` for a pass, or swap `sha256` for `md5` to see a blocker).

Requirements: Atlassian Cloud site with Rovo enabled. Teamwork Graph reads need Org Admin for the
`read:graph:*` scopes; without them SpecFence still works from Confluence and Jira context and
records a diagnostic instead of pretending it saw goals.

## YouTube demo script (under 5:00)

| Time | On screen | Say |
| --- | --- | --- |
| 0:00–0:20 | Jira `PAY-4`, panel showing FAIL with 3 findings | "An agent finished this ticket. It passes every unit test. SpecFence says do not merge, and here is why." |
| 0:20–0:50 | Expand `INV-AUTH-01` | "The agent used MD5. This rule was not written by us today — it was compiled from ADR-AUTH-03, which the security team signed off in December. The evidence line is the exact added line." |
| 0:50–1:15 | `INV-GOAL-01`, `INV-OWN-01` | "Two more, from two different sources: Teamwork Graph says the PCI goal is at risk, so a rollback plan is mandatory; and the security approval is 24 days old against a 21-day cadence. Three findings, three mechanisms." |
| 1:15–1:40 | Click **Compliant fix** | "Same change, same rules, SHA-256 and a rollback plan. PASS. This gate is anti-regression, not anti-agent." |
| 1:40–2:20 | Click **Run test** | "How do you know the rules work? Inject 21 realistic violations and see. Twenty-one caught, zero false passes, three controls still green. A verifier that always says PASS fails this test." |
| 2:20–2:50 | Receipt block | "Every verdict is a hash-chained receipt. Edit an old one and every later hash breaks — so an agent cannot backdate approval." |
| 2:50–3:40 | Terminal, MCP client | "Same rules, same verdicts, from the agent's own terminal, using the open-source skill file. The agent gets the citation, not just a red light." |
| 3:40–4:20 | Rovo Chat | "And in Rovo Chat, the Gatekeeper agent answers the same question with the same rule ids." |
| 4:20–4:50 | `manifest.yml`, eval output | "Runs on Atlassian, no external egress, no model cost. 125 tests and 13 gates, all offline. The gate is real." |

## Honest limitations (state these, judges reward it)

- The Teamwork Graph gateway is written against documented curated queries but has not been run
  against a live org, because that requires Org Admin. Missing scopes degrade to
  Confluence/Jira-derived rules with a visible diagnostic.
- `rovo:mcp`, `rovo:skill` and `app.rovo` are Preview. The manifest encodes every documented limit
  and CI enforces them, but Preview behaviour can change.
- The 18 scenarios are a regression corpus, not a claim about real-world violation distribution.
- No Marketplace listing: that path disables installation-link sharing and needs 10–15 business
  days of review, which would put the judge install link at risk.
