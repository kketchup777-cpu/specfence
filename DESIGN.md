# SpecFence — in-product design spec

Owner: Opus-Architect-Judge. Implementer: DeepSeek. Status: spec, not yet built.
Scope: `src/ui/*` (Jira issue panel + Confluence byline), and the resolver contract they need.
Nothing here changes the deterministic core (`src/core/*`).

> **Update, v4.15.0 (Dec 11, 2026).** The panel and byline were restyled after this spec was written. The structure in §1–§3 still holds, but the look changed: every colour comes from Atlassian design tokens with light fallbacks and follows the Jira theme (dark mode included); the verdict leads as a sentence with a status dot ("3 breaches · from 3 sources · 13 rules"); fence posts are grey and only broken posts are red; breaches are hairline rows with a neutral mono rule-id chip instead of striped cards; caps labels are gone ("Submission", "From", "Self-test", lowercase severity). The fence is now measured after it is mounted, so it draws at full scale with 12px labels. v4.16.0 (same day) made the corner FAIL screen-reader only (the dot + breach-count sentence carries the verdict), wrote receipt verdicts as "failed / passed", and cut the sample-draft preview to one sentence with rule-id chips in a hairline box. Where §1–§3 name colours, cards or caps labels, `src/ui/app.css` is the source of truth.

---

## 0. What the panel is for

Two people open the SpecFence panel on a Jira issue:

1. **The reviewer** (tech lead, assignee, release manager) asks: *can this agent-written
   change merge, and if not, which of our decisions does it break?*
2. **The person running the agent** asks: *what does the gate want from me before I mark this
   done?*

The panel answers with **the latest change submitted for this issue**, checked against the
rules compiled for **this issue**. Today it doesn't. The deployed panel renders a static
`panel-data.json` for every issue (`src/ui/app.js:37-42`). The resolver always verifies the
fixture `badDiff` (`src/forge/resolvers.ts:80-98`). Unknown issues fall back to PAY-4
(`src/forge/resolvers.ts:69-74`). A judge who opens any other issue sees the PAY-4 fixture,
which is the "single hardcoded demo path" the Technological Implementation criterion
penalises. Sections 3–5 fix the product model first. The visuals in sections 1–2 sit on top of
it.

---

## 1. Signature object: the Fence Line

One horizontal strip at the top of the panel. **Every compiled invariant is a fence post.
Every failing invariant is a snapped post with the rails broken on both sides.** It is the
product name drawn literally. A judge who sees it once can describe it afterwards ("the fence
with the broken posts"), and it states the verdict, the count and the provenance in one
glance before any text is read.

### 1.1 Anatomy (desktop, content width ≥ 560 px)

```
  INV-AUTH-01                    INV-GOAL-01      INV-OWN-01          <- breach labels (danger, 10px mono)
      ╎                               ╎                ╎
  ┃  ╱ ┃  ┃  ┃  ┃      ┃  ┃  ┃  ┃      ╱  ┃         ╱  ┃             <- posts; ╱ = snapped
 ━┃━   ┃━━┃━━┃━━┃━━  ━━┃━━┃━━┃━━┃━━  ━   ━┃━━     ━   ━┃━━            <- upper rail, gaps beside breaches
 ━┃━ ▁ ┃━━┃━━┃━━┃━━  ━━┃━━┃━━┃━━┃━━  ━ ▁ ━┃━━     ━ ▁ ━┃━━            <- lower rail
 ─┸───┸──┸──┸──┸────────┸──┸──┸──┸──────┸──┸────────┸──┸───  ground
  ADR-AUTH-03 · v7      ADR-DATA-02 · v4     Goals            Teams     <- bay labels (11px)
```

- **Bays** group posts by `check.citation` (`type` + `id`). Bay order: Confluence pages in
  compile order, then `twg-goal`, then `twg-team`, then `jira-issue`, then `policy`. Goals
  and teams each collapse into one bay labelled `Goals` / `Teams`. Inside a bay, posts keep
  `report.checks` order.
- **Post height encodes severity**: blocker 44 px, major 36 px, minor 28 px. Width 8 px,
  radius 2 px, 14 px between posts inside a bay, 28 px between bays.
- **Rails**: two 2 px horizontal lines per bay at 30% and 62% of the blocker height, running
  from the first to the last post in the bay. Rails sit *behind* posts.
- **Post states** (`check.verdict`):
  | verdict | post | rails beside it |
  | --- | --- | --- |
  | `pass` | solid, `--sf-post` | continuous |
  | `fail` | **snapped**: lower 45% stays upright, upper part rotated −14° about its base and offset 3 px right, 4 px gap; colour `--sf-breach`. A 6 px chip of the same colour lies on the ground (the `▁`). | both rails stop 5 px before the post on each side |
  | `warn` | solid, `--sf-warn`, small `!` cap | continuous |
  | `skipped` | 1 px dashed outline only, `--sf-muted` | continuous |
- **Breach label**: above each failed post, its `invariantId` in 10 px mono, `--sf-breach`,
  joined to the post top by a 1 px dotted leader. When two labels would overlap (posts closer
  than 64 px), stagger alternate labels onto a second line, 12 px higher.
- **Ground**: 1 px line under the full fence, `--sf-border`.
- **Bay label**: under the ground, 11 px, `--sf-muted`. Pages show `ADR-AUTH-03 · v7` (short
  title from `citation.title` up to the first `:` plus version from `citation.detail`). Truncate
  with an ellipsis to the bay width and put the full title in `title=`.
- **Caption** (right of the fence on ≥ 720 px, above it otherwise), the only large text in the
  panel:
  - FAIL: `3 breaches` (24 px, 600, `--sf-breach`) + line 2 `from 3 sources · 13 rules`
    (12 px, `--sf-muted`). "Sources" = number of distinct bays that contain a failed post.
  - WARN: `1 rule unverified` (`--sf-warn`) + `12 hold · 13 rules`.
  - PASS: `Fence intact` (`--sf-text`) + `13 of 13 rules hold`.
  - Unchallenged (no submission yet): `No change submitted` (`--sf-muted`).

### 1.2 Interaction

- Each post is a `<button>` inside an SVG `foreignObject`-free layout. Implement as an
  inline `<svg>` with `<g role="button" tabindex="0">` per post, or absolutely positioned
  `<button>`s over a CSS-drawn fence. Either way, every post is keyboard-focusable in
  `report.checks` order.
- `aria-label`: `INV-AUTH-01, blocker, fails. Weak hash or unverified token handling. Source:
  ADR-AUTH-03.`
- Hover/focus: post gets a 2 px focus ring (`--sf-focus`) and a tooltip (title + one-line
  reason, max 2 lines).
- Click/Enter: expand that rule's card in the list below and scroll it into view
  (`block: 'nearest'`). If the rule is in the collapsed "holding" group, expand the group
  first.
- Switching submissions (section 3.3) redraws the fence. Snapped posts animate from upright to
  snapped over 180 ms ease-out, staggered 40 ms. With `prefers-reduced-motion: reduce`, no
  animation.

### 1.3 The Breach Drill (sabotage self-test, drawn on the same fence)

The self-test reuses the fence's x-axis, so the proof sits directly under the rules it tests.

```
  ┃  ┃  ┃  ┃  ┃  ┊      ┃  ┃  ┃  ┃      ┃  ┃      ┃  ┃          (fence, all posts upright = baseline)
 ─┸──┸──┸──┸──┸──┊──────┸──┸──┸──┸──────┸──┸──────┸──┸─────
  ●  ●  ●  ●  ●  ○      ●  ●  ●  ●      ●  ●      ●  ●     ◎ ◎
  ●  ●     ●              ●  ●              ●      ●            <- one dot per injected violation,
  ●                                                                 stacked under the post it targeted
  ADR-AUTH-03 · v7      ADR-DATA-02 · v4  Goals   Teams     controls
```

- Runs against the baseline (compliant) proposal, as today
  (`src/forge/resolvers.ts:105-109`). During the drill the fence is drawn all-upright and
  labelled `Baseline: compliant fix`.
- **One dot per `SabotageCaseResult` with `kind: 'violation'`**, stacked downward under the
  post whose `invariantId === targetInvariantId`. Dot 7 px, 4 px vertical gap.
  - caught (`ok && detected`): filled `--sf-post`.
  - missed (`!ok`): hollow ring, 2 px `--sf-breach`, and the post above it turns
    `--sf-breach`. Missed dots sort first in the case list.
- **Controls** (`kind: 'control'`, `targetInvariantId: '*'`): rings `◎` in a separate
  `controls` bay at the right end. Clean = `--sf-pass` ring; false alarm = filled
  `--sf-breach`.
- **Superseded trap** (`kind: 'superseded-trap'`): draw the retired rule as a **ghost post**
  (dotted outline, 35% opacity) at the end of its page's bay, labelled `retired` in 10 px.
  The `┊` above shows where it goes. The trap dot sits under it: a ring if the retired rule
  stayed silent, filled `--sf-breach` if it fired.
- Uncovered rules (`uncoveredRuleIds`): post gets a small `?` under the ground and the caption
  says `1 rule asserted, not proven`.
- Caption while the drill is shown: `21 of 21 caught` (24 px) + `0 false passes · 3/3
  controls clean · retired rule silent`. `report.controls` counts the two clean controls plus
  the superseded trap (3 for PAY-4). Counts come from the report and are never typed in.
- **Honesty rule**: the drill animation starts only after the resolver returns a real
  `SabotageReport`. While the call is pending, show `Injecting 21 violations…` with an
  indeterminate 2 px bar under the fence. No `setTimeout` theatre. The current offline path
  (`src/ui/app.js:343-349`) waits a fixed 240 ms and replays precomputed data, so it must say
  `Sample result (precomputed)` when it does that.
- Dot reveal: 25 ms stagger, left to right, top to bottom. Total ≤ 600 ms. Reduced motion:
  render final state.

---

## 2. Visual system

### 2.1 Theme: follow Jira, not the OS

The current CSS switches on `prefers-color-scheme` (`src/ui/app.css:378`). Inside Jira that
means a judge whose OS is dark and whose Jira is light gets a black panel in a white page.
Call `view.theme.enable()` from `@forge/bridge` at startup and use Atlassian design tokens
with fallbacks. Remove the `prefers-color-scheme` block.

| Role | Variable | Token (fallback) |
| --- | --- | --- |
| text | `--sf-text` | `var(--ds-text, #172B4D)` |
| muted | `--sf-muted` | `var(--ds-text-subtlest, #626F86)` |
| surface | `--sf-surface` | `var(--ds-surface, #FFFFFF)` |
| sunken | `--sf-sunken` | `var(--ds-surface-sunken, #F7F8F9)` |
| border | `--sf-border` | `var(--ds-border, #091E4224)` |
| post (holding) | `--sf-post` | `var(--ds-icon-subtle, #626F86)` |
| breach | `--sf-breach` | `var(--ds-icon-danger, #C9372C)` |
| breach text | `--sf-breach-text` | `var(--ds-text-danger, #AE2E24)` |
| breach wash | `--sf-breach-wash` | `var(--ds-background-danger, #FFECEB)` |
| warn | `--sf-warn` | `var(--ds-icon-warning, #E2B203)` |
| pass | `--sf-pass` | `var(--ds-icon-success, #22A06B)` |
| focus | `--sf-focus` | `var(--ds-border-focused, #388BFF)` |

Holding posts are **neutral, not green**. Green is used only for the PASS verdict chip and
clean-control rings. A fence of thirteen green posts reads as decoration; neutral posts with
three red breaks read as a defect report.

### 2.2 Type

- System stack, no web fonts (keeps the no-egress claim true): `--sf-sans` as today.
- 14/20 body, 12/16 secondary, 11/16 labels, 24/28 caption numbers (600). Mono 12/16 for rule
  ids, hashes and evidence.
- Only the fence caption and the verdict chip are bigger than 14 px. The current 40-ish px
  `FAIL` figure (`.verdict .figure`) is removed. The fence is the headline now.

### 2.3 Spacing

4 px grid. Panel padding 12 px (Jira already pads the panel). Section gap 16 px. Card
padding 12 px. Card radius 6 px. Hairlines 1 px `--sf-border`.

---

## 3. Panel layout (Jira `jira:issuePanel`)

Top to bottom. Heights are targets at 640 px content width with the PAY-4 sample.

| # | Region | Content | Height |
| --- | --- | --- | --- |
| A | **Mode stripe** (conditional) | Sample mode only: `Sample data · Vaultline Payments demo. Nothing on this site was read.` + link `Use this site's data`. 28 px, `--sf-sunken`, 12 px text. | 28 |
| B | **Header row** | Left: `SpecFence` (14 px 600) + `· PAY-4` muted. Right: verdict chip (`FAIL` / `WARN` / `PASS` / `—`). | 24 |
| C | **Fence Line** | Section 1. Caption right (≥ 720) or above (< 720). | 110–140 |
| D | **Submission bar** | Section 3.3. | 36 |
| E | **Breaches** | Expanded cards for `fail` then `warn` checks. | auto |
| F | **Holding rules** | Collapsed by default: `9 rules hold · 1 not applicable ▸`. Expanded: compact rows. | 32 collapsed |
| G | **Breach Drill** | Header row `Self-test` + button. Body = section 1.3 when run. | 36 collapsed |
| H | **Receipt footer** | One line, 11 px mono: `R-0003 · 9f2c…a1 ← 41be…07 · chain intact (3) · set c451…` with a `details` toggle for the full provenance list. | 20 |

The first viewport (≈ 360 px tall in a medium issue panel) must contain A–D and the first
breach card's title. That is the 3-second test: someone glancing at the issue sees a broken
fence, three red ids, and who submitted the change.

### 3.1 Breach card (region E)

```
┌──────────────────────────────────────────────────────────────┐
│▌ INV-AUTH-01  Weak hash or unverified token handling    BLOCKER│
│▌ src/api/rate-limit.ts:11 adds createHash('md5')               │
│▌ ┌──────────────────────────────────────────────────────────┐ │
│▌ │ + const bucket = createHash('md5').update(tenantId)…     │ │  evidence, max 3 lines,
│▌ └──────────────────────────────────────────────────────────┘ │  "show all (n)" if more
│▌ Source  ADR-AUTH-03: Authentication & Crypto Policy v3 · v7 ↗ │
└──────────────────────────────────────────────────────────────┘
```

- 3 px left bar `--sf-breach` (warn: `--sf-warn`). Background `--sf-surface`, border
  `--sf-border`.
- Line 1: id (mono 12, `--sf-breach-text`), title (14/600), severity at the right edge as
  plain uppercase 11 px text, **no chip**. Drop the `kind` and `verdict` chips: the fence and
  the bar already say it. `kind` moves into the post tooltip.
- Line 2: `check.reason` (13 px muted).
- Evidence block: `--sf-sunken`, mono 12, `white-space: pre-wrap; overflow-wrap: anywhere`,
  max 3 lines, then a `show all (n)` toggle.
- Source line: `Source` label (11 px muted) + `citation.title` + `citation.detail`. For
  `confluence-page` citations, the title is a link to the page that opens in a new tab via
  `router.open` from `@forge/bridge`. For `twg-goal`, link to the goal if the gateway supplies
  a URL, otherwise plain text.
- Card order: blocker fails, then major fails, then minor fails, then warns.

### 3.2 Holding rules (region F)

Compact rows, 28 px each: `●` (`--sf-post`, 6 px) · id (mono 12) · title (13) · bay label
(11 muted, right-aligned). Skipped rows use a dashed ring and append `not applicable: <reason>`.
Clicking a row expands it into a full card (same layout as 3.1, with a neutral bar).

### 3.3 Submission bar (region D): where changes come from

This turns a demo screen into a product. A **submission** is one call to
`verify-change-invariants` for this issue (from MCP, from Rovo, or from the panel itself).
Every such call already appends a receipt (`SpecFenceService.verify`,
`src/forge/service.ts:139-151`).

```
 Submission  [ claude-code via MCP · 12 min ago · FAIL ▾ ]   [ Check a diff ]
```

- Dropdown of the last 10 receipts for the issue, newest first. Each option: author ·
  relative time · verdict. Selecting one loads its report and redraws C/E/F.
- Default selection: the newest receipt. With no receipts, show the **unchallenged** state
  (section 4).
- `Check a diff` opens an inline drawer (not a modal). It has a `textarea` (mono 12, 8 rows,
  placeholder `Paste the output of git diff`), an optional `Rollback plan` input, checkboxes
  generated from `requiredAttestations.checklistIds` (labelled with the ADR item text), and
  `Verify` (primary). It also has a `Try the sample agent draft` link, which fills the
  textarea with `fixtures/snapshot.ts` `badDiff` and is shown only when the issue has a
  compiled rule set. On submit, call the `verifyDiff` resolver. The new receipt becomes the
  selected submission.
- In sample mode the dropdown has exactly two entries, `Sample: agent draft (FAIL)` and
  `Sample: compliant fix (PASS)`. That replaces today's two-button switch
  (`renderSwitch`, `src/ui/app.js:96-122`). The pair is the strongest 10 seconds of the video,
  so keep it, but only in sample mode.

### 3.4 Receipt footer (region H)

One line by default. The `details` toggle reveals today's provenance list
(`renderProvenance`): issue, submitted by, invariant set, context, proposal, receipt, previous
hash, evaluated, mode. If `chain.intact === false`, the footer turns into a 28 px
`--sf-breach-wash` ribbon: `Receipt chain broken at R-0002. An earlier verdict was edited after
it was recorded.`

---

## 4. States

Every state below must be reachable in the offline demo through a query parameter
(`?state=<name>`, read by `scripts/serve-demo.ts`/`build-demo.ts`) so they can be screenshotted
and tested without a site.

| State | Trigger | Fence | Copy | Actions |
| --- | --- | --- | --- | --- |
| `loading` | resolver pending | 13 grey skeleton posts at 25% opacity, no rails | `Compiling the decisions that govern PAY-4…` | — |
| `no-context` | 0 active invariants | dashed ground line only | **No decisions govern PAY-12 yet.** A PASS here would mean nothing was checked. Link a Confluence ADR to this issue (Jira → Link → Web link → page URL) and reopen the panel. | `Load sample workspace` (only if the viewer can run the seed), `How rules are written` (opens README section) |
| `unchallenged` | invariants > 0, 0 receipts | all posts upright, `--sf-muted`, rails dashed | **13 rules govern this issue. No change has been checked yet.** Agents submit through the `verify-change-invariants` MCP tool or Rovo. You can also paste a diff. | `Check a diff` (opens drawer) |
| `fail` | latest report FAIL | section 1 | caption + cards | `Check a diff`, `Run self-test` |
| `warn` | latest report WARN | warn posts | `1 rule unverified`. Card reason explains what input was missing. | same |
| `pass` | latest report PASS | intact | `Fence intact · 13 of 13 rules hold` | same |
| `partial-context` | `compiled.diagnostics` non-empty | as data allows | Notice under header: `Teamwork Graph returned no goals for PAY-4 (missing scope or permission), so goal rules were not compiled.` One line per diagnostic code, max 3, then `+n more`. | — |
| `drill-running` | `runDrill` pending | all upright + 2 px indeterminate bar | `Injecting 21 violations into a copy of this rule set…` | button disabled |
| `drill-pass` | report.passed | dots per 1.3 | `21 of 21 caught` | `Re-run` |
| `drill-fail` | !report.passed | missed dots + red posts | **Self-test failed: 1 violation got through.** Treat this issue's verdicts as unreliable until the rule is fixed. | `Re-run` |
| `chain-broken` | chain.intact false | unchanged | ribbon (3.4) | — |
| `error` | resolver threw | none | **SpecFence could not compile context for PAY-4.** `<error code>: <message>` (mono 12). Nothing was verified. | `Retry` |
| `sample` | sample mode on | as data | mode stripe (A) | `Use this site's data` |

Hard rule: **never fall back to fixture data silently.** If live compilation fails, show
`error` or `no-context`. Sample data appears only when sample mode is on, and the mode stripe
says so.

---

## 5. Resolver contract the UI needs

Replace the single "compute everything for PAY-4" resolver with explicit calls. All go
through `@forge/bridge` `invoke()`; `window.__SPECFENCE_PAYLOAD__` is deleted. Offline,
`scripts/serve-demo.ts` serves a shim `invoke()` that calls the same functions against the
fixture gateway. That keeps one code path.

| Resolver key | Input | Output | Notes |
| --- | --- | --- | --- |
| `getPanel` | `{ issueKey, receiptId? }` from `view.getContext()` | `{ mode: 'live'\|'sample', issueKey, compiled: { invariants, pages, diagnostics, checklist, fingerprint }, requiredAttestations, receipts: ReceiptSummary[], selected: { report, receipt } \| null, chain: { length, intact, brokenAt }, canSeed }` | `ReceiptSummary = { receiptId, verdict, author, evaluatedAt, hash }`. `selected` = newest receipt's stored report (store the report next to the receipt; today only the receipt is kept). |
| `verifyDiff` | `{ issueKey, diff, rollbackPlan?, checklist?, linkedIssues?, approvals? }` | same shape as `handleVerifyChange().data` + `receiptId` | Uses `SpecFenceService.verify` (appends). Author = `forge-user:<accountId>` from resolver context, never from input. |
| `runDrill` | `{ issueKey, receiptId? }` | `SabotageReport` | Live; if no baseline proposal is stored for the issue, use the newest PASS receipt's proposal, else `DIFF_REQUIRED`. Sample mode uses `baselineProposal`. |
| `seedSample` | `{ spaceKey, projectKey }` | `{ createdPages, createdIssues, openIssueKey }` | Admin-only (check `context.accountId` has admin permission via Jira `mypermissions`). |
| `setMode` | `{ mode }` | `{ mode }` | Stores sample/live per installation in Forge storage. This replaces the `SPECFENCE_DEMO_MODE` environment variable, which a judge installing from a link cannot set. |

Payload budget: `getPanel` ≤ 200 KB. Do not ship the full sabotage case list in `getPanel`;
`runDrill` returns it on demand.

---

## 6. Responsive rules

Issue panels are rendered narrow in the right column, wide in full-page issue view, and on
mobile web.

- **≥ 720 px**: caption sits right of the fence; fence max width = content width − 200 px.
- **480–719 px**: caption above the fence; posts 8 px wide, 12 px gaps.
- **< 480 px**: posts 6 px, 9 px gaps, bay gap 18 px; breach labels show only the numeric
  suffix (`AUTH-01`). If the fence is still wider than the container, the fence container
  (only) gets `overflow-x: auto` with a 12 px right fade. **The page itself never scrolls
  horizontally.**
- Evidence blocks wrap (`overflow-wrap: anywhere`) instead of overflowing. Today's 390 px
  render clips the verdict line and every citation on the right edge.
- Submission bar: dropdown takes the full width; `Check a diff` drops to its own row under
  480 px.

---

## 7. Confluence byline (`confluence:contentBylineItem`)

Today the byline uses the issue panel's resource and resolver (`manifest.yml:24-30`), so it
would render the Jira issue panel on a Confluence page. The `bylineResolver` that exists is
fixture-only and isn't wired up (`src/forge/resolvers.ts:148-167`).

Spec:
- Own resource `byline-ui` (can share `app.css`) and resolver key `getPageRules`.
- Byline text: `SpecFence · 5 rules` (or `SpecFence · no rules` if the page has none).
- Popup (max 360 px wide): mini fence of **this page's bay only**, rules listed as compact
  rows (id, title, severity, kind). Below that, `Governs: PAY-4, PAY-7` (issues whose remote
  links point at this page, from the consumer's page→issue map), and diagnostics for this
  page (e.g. `superseded by ADR-AUTH-03 v7`; that row is the supersession story told where
  ADR authors look).
- Data source: live page ADF via the gateway. In sample mode, use the fixture.

---

## 8. Copy deck (exact strings)

| Key | String |
| --- | --- |
| panel.title | `SpecFence` |
| caption.fail | `{n} breach` / `{n} breaches` · `from {s} source(s) · {total} rules` |
| caption.warn | `{n} rule unverified` / `{n} rules unverified` · `{hold} hold · {total} rules` |
| caption.pass | `Fence intact` · `{total} of {total} rules hold` |
| caption.unchallenged | `No change submitted` · `{total} rules govern this issue` |
| holding.toggle | `{p} rules hold · {k} not applicable` |
| drill.button | `Run self-test` / `Re-run` |
| drill.pending | `Injecting {n} violations into a copy of this rule set…` |
| drill.caption | `{caught} of {n} caught` · `{fp} false passes · {cc}/{c} controls clean{trap}` where trap = ` · retired rule silent` |
| drill.sample | `Sample result (precomputed)` |
| footer.intact | `chain intact ({n})` |
| footer.genesis | `first receipt` |

Avoid in the UI: "AI", "smart", "magic", "guaranteed", "100% safe". The numbers carry the
claim.

---

## 9. Accessibility

- Every post is focusable with a full `aria-label` (1.2). The fence has `role="group"`
  `aria-label="Fence: 13 rules, 3 breached"`.
- Verdict is never conveyed by colour alone: snapped geometry, the id label and the caption
  text carry it too.
- Contrast: all text ≥ 4.5:1 on its surface in both Jira themes (tokens guarantee this when
  used as specified).
- The drill's dot field has an equivalent table (today's `cases` table), visually hidden
  until `Show cases` is pressed, and always available to screen readers.

---

## 10. Acceptance tests for the implementer

Offline (no site; add to `tests/ui.test.ts` or a new `tests/ui.fence.test.ts`):

1. `layoutFence(report.checks)` (a pure function exported from a new `src/ui/fence.js`)
   returns posts grouped into bays by `citation.type`+`id`. With the PAY-4 sample: 13 posts,
   bays `[ADR-AUTH-03 (5), ADR-DATA-02 (4), Goals (2), Teams (2)]`, broken posts at
   `INV-AUTH-01`, `INV-GOAL-01`, `INV-OWN-01`, and rails gapped on both sides of exactly those
   three.
2. The compliant-fix sample gives 0 broken posts and the caption `Fence intact`.
3. `layoutDrill(sabotageReport, layout)` places 21 violation dots so that the dot count under
   each post equals the number of cases targeting it. Expected PAY-4 counts: AUTH-01 3,
   AUTH-03 2, CHECK-01 2, CHECK-02 2, DATA-03 2, OWN-01 2, OWN-02 2, every other post 1.
   It also places 2 control rings and 1 ghost post for `INV-AUTH-09`.
4. No `setTimeout` in the drill code path (grep test), and `app.js` no longer reads
   `window.__SPECFENCE_PAYLOAD__` or fetches `panel-data.json` when `@forge/bridge` is present.
5. Headless render (Chrome `--window-size=390,1400` and `760,2400`) of each `?state=` value:
   `document.documentElement.scrollWidth <= window.innerWidth` (no horizontal overflow), and
   the first 360 px contain the fence and the first breach title.
6. `app.css` contains no `prefers-color-scheme` rule; every colour comes from an `--sf-*`
   variable that maps to a `--ds-*` token with a fallback.

Live (needs the developer site):

7. Open an issue with no linked ADR: `no-context` state, no PAY-4 data anywhere.
8. From an MCP client, call `verify-change-invariants` on the seeded issue with the bad diff.
   Reopen the panel: the new receipt is selected, the fence shows 3 breaks, and the author
   reads `forge-user:<id>`.
9. Paste the compliant diff into `Check a diff`: PASS, the fence animates intact, and the
   footer shows the chain length + 1.
10. Switch Jira to dark theme: the panel follows without a reload.
