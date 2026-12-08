# SpecFence — demo video script

Target length **3:40**. Hard ceiling 4:50. The rules say the video "should be less than five
(5) minutes. Judges are not required to watch beyond five minutes". It must be public on
YouTube and must "include footage that shows the Project functioning on the device for which
it was built". For a Forge app, that device is an Atlassian Cloud site, so **most of this video
can only be recorded after `forge deploy -e production` and install.**

Legend:
- **[LIVE]** needs the deployed app on the developer site.
- **[LIVE+ADMIN]** also needs a site/org admin toggle (MCP Connected apps, Teamwork Graph
  scopes).
- **[OFFLINE]** can be recorded from `npm run serve:demo` / a terminal, with no site.

Recording rule: nothing spoken or shown may be behaviour the deployed app does not have. The
panel, seeding, the sample draft and the self-test all work on the live site today, so the only
beats that can still let you down are the ones marked **[LIVE+ADMIN]** and the goal/team lines.

The script assumes the DESIGN.md panel (Fence Line, submission bar, Breach Drill). If those
aren't built by recording day, use the fallback cut in section 4.

---

## 0. Pre-flight (do this before pressing record)

1. Production deploy, installed on the developer site. Seed has run. The seeded issue is open
   in a browser tab. Note its real key; this script says `PAY-2`, so substitute the real one
   in the voice-over if it differs.
2. A second Jira issue with **no** linked ADR exists (for the 5-second honesty beat).
3. MCP client connected to `https://mcp.atlassian.com/forge/<appId>`, Connected apps toggle
   on, OAuth consent already done off-camera.
4. Two diffs saved locally: `bad.diff` (MD5, no rollback plan) and `fix.diff` (SHA-256 +
   rollback plan). They are `badDiff` / `baselineDiff` from `fixtures/snapshot.ts`.
5. Jira in **light** theme, browser zoom 110%, 1920×1080, notifications off, bookmarks bar
   hidden, no personal data in the account avatar or name.
6. Trademarks: the rules forbid third-party trademarks without permission. Atlassian is the
   Sponsor. **Do not show third-party logos or splash screens** (MCP client branding, IDE
   logos, OS dock). Crop to the terminal text or use a plain terminal. Say "an MCP client" in
   the voice-over and name the client only in the README.
7. No music, or only music you own. Add English captions (YouTube auto-captions, corrected).

---

## 1. Script

| Time | Shot | Voice-over (read verbatim or close) | Needs |
| --- | --- | --- | --- |
| **0:00–0:20** | Title card, 3 s: "SpecFence: your team's decisions, enforced on agent-written code". Then a Confluence ADR page, "ADR-AUTH-03: Authentication & Crypto Policy", scrolled to its `specfence` policy block. | "Teams adopting coding agents get pull requests that pass every test and still break a decision the team made months ago, because the agent read the ticket and the repo but never this page. SpecFence is a Forge app that turns decisions like this into rules, and checks agent changes against them." | [LIVE] |
| **0:20–0:35** | Jira issue `PAY-2`, panel visible, **unchallenged** state: 10 grey upright posts. | "This is the payments ticket an agent is working on. SpecFence compiled ten rules for it from two architecture decisions and a blocking prerequisite in Jira. Nothing has been submitted yet, so every rule stands unchallenged." | [LIVE] |
| **0:35–1:05** | Terminal (cropped, no logos). Agent session finishes the ticket and calls `verify-change-invariants` with `bad.diff`. Response text: `FAIL`, then the failing rule ids — `INV-AUTH-01`, `INV-AUTH-02`, `INV-DATA-03`, `INV-CHECK-01` — each with its ADR. | "The agent finishes and, following the open-source skill file, calls SpecFence over MCP before marking the ticket done. The answer is FAIL, with the rule ids and the documents they came from. That goes back to the agent, so it can fix the change itself." | [LIVE+ADMIN] |
| **1:05–1:40** | Back to Jira, refresh the panel. The fence redraws with snapped posts, labels `INV-AUTH-01`, `INV-DATA-03`, `INV-CHECK-01`. Click the first post; the card scrolls into view with the `md5` evidence line and the ADR link. | "In Jira, the reviewer sees the same submission: the breach in the fence, cited to a different source each time. The agent used MD5, which ADR-AUTH-03 forbids, and here is the exact line. Nobody has to trust a summary." | [LIVE] |
| **1:40–1:55** | Click the ADR link in the card: the Confluence page opens on the rule. Back. | "Every finding links to the decision behind it. Nobody has to trust SpecFence's opinion, because SpecFence has no opinion of its own. It applies what your team already wrote down." | [LIVE] |
| **1:55–2:20** | Panel, **Check a diff** → **Try a compliant fix** → **Verify**. The fence redraws intact and the verdict reads **PASS** with 0 breaches. Receipt footer: chain length 2. | "Same issue, same rules, a change that satisfies them: SHA-256 and a rollback plan, with the attestations and approvals the rules asked for. It passes. And each verdict is stored as a hash-chained receipt, so you can't quietly edit an old approval later without breaking the chain." | [LIVE] |
| **2:20–2:55** | **Run self-test**. Pending bar, then dots drop under the posts. Caption as the live site prints it: "17 of 17 caught · 0 false passes · 3/3 controls clean", with the per-rule table. | "How do you know the gate actually catches anything? Ask it to prove it. SpecFence injects realistic violations into a copy of this rule set and checks that the real verifier catches every one, and blames the right rule. Clean controls have to stay green. This faded post is a rule from a superseded version of the ADR, and it has to stay silent. A gate that always says PASS fails this test." | [LIVE] |
| **2:55–3:15** | Rovo Chat, SpecFence Gatekeeper agent, conversation starter "What rules govern PAY-2 right now?" → answer lists invariant ids with sources. | "The same tools are a Rovo agent and a Rovo skill, so people who never open a terminal can ask in plain language. The agent calls the same code path and cites the same rules." | [LIVE+ADMIN] |
| **3:15–3:25** | The second issue with no ADR: `no-context` state. | "And where no decision has been recorded, SpecFence says so, rather than showing a green light that means nothing." | [LIVE] |
| **3:25–3:40** | Split: `manifest.yml` scrolled to `rovo:mcp` / `rovo:agent` / `rovo:skill`, then terminal `./eval.sh` final line `EVAL PASS 19/19`. End card: repo URL. | "It runs entirely on Atlassian: no remote servers, no outbound calls, and no model in the verdict, so the same change gets the same answer every time. Built for teams shipping with coding agents. SpecFence." | [OFFLINE] |

Words: about 430, which fits 3:40 at a natural pace. If the cut runs long, trim the 1:40 and
3:15 beats first.

---

## 2. Claims in the voice-over, and their evidence

Read nothing aloud that isn't true on the recorded site. Check each before recording.

| Claim | Evidence to check on recording day |
| --- | --- |
| "10 rules" for the seeded issue | Panel caption on the **live seeded** issue (`PAY-2` printed "10 rules govern this issue"). Read the number the panel shows, not the one in this script. |
| "from two ADR pages, a blocking prerequisite" | `compiled.pages` and bays on the live panel, plus the byline breakdown. Do **not** claim goal or team context unless the panel shows a goal bay: on the test site Teamwork Graph answers but has no goal linked to the issue. |
| "17 of 17 caught · 0 false passes · 3/3 controls" | Drill caption on the live site, not `panel-data.json`. The offline harness injects 21 violations; the live run on `PAY-2` printed **17 of 17** against the 10 compiled rules, so use the live number. |
| "no remote servers, no outbound calls" | `forge eligibility` output + Developer Console Runs on Atlassian badge. |
| "same answer every time" | `scripts/check-determinism.ts` gate in `./eval.sh`. |
| "EVAL PASS 19/19" | Fresh `./eval.sh` run on the commit you submit. |

The INV-GOAL-01 / INV-OWN-01 findings you see in the fixture come from Teamwork Graph goal
status and team review cadence, and neither is available on a fresh site. If you want that beat
in the video, create the goal in Atlassian Goals, set it to *At risk*, link it to the seeded
issue and re-open the panel first; if the panel still reports no linked goal, record the
AUTH-only version and say "one source" honestly. Page ownership stays empty either way: no
curated query exposes page-owner review timestamps.

---

## 3. Shot list for B-roll (all [OFFLINE], usable any time)

- `npm run serve:demo` → `http://127.0.0.1:4321` panel (sample mode stripe must be visible).
- `./eval.sh` full run (19 gates).
- `npm run scenarios` (18/18).
- `skill.md` scrolled through the connect section.

Use B-roll only for the 3:25 beat or as cut-aways under voice-over. **Never present the
offline panel as Jira.** If it appears, the sample-mode stripe or the browser URL
`127.0.0.1` must be visible.

---

## 4. Fallback cut (if the MCP/Rovo admin toggles can't be arranged)

The panel, seeding, the sample draft and the self-test all work live, so the main cut stands. The
fallback only applies to the two beats that need an admin toggle — the MCP client call at
0:35–1:05 and the Rovo conversation at 2:55–3:15. If neither toggle can be arranged, replace
those 50 seconds with:

1. 0:35–1:05 → **Check a diff** → **Try the sample agent draft** → **Verify** returning `FAIL`,
   with each breach cited to the ADR that produced it, plus the receipt appearing in the
   Submission dropdown. (The seeded run reports 9 breaches from 3 sources; read the number the
   panel prints on the day.)
2. 2:55–3:15 → `skill.md` scrolled through its connect section, with the honest line "an MCP
   client calls the same four tools; the site admin's Connected apps toggle is the only step not
   shown here" [OFFLINE].

Everything else in the main script already holds on the live site.

---

## 5. Upload checklist

- [ ] Length < 5:00 (target 3:40)
- [ ] YouTube visibility **Public** (not unlisted) and the link pasted in the Devpost form
- [ ] English voice-over and captions
- [ ] No third-party logos or copyrighted music
- [ ] No API tokens, emails or cloud ids visible (blur the MCP URL's appId only if you don't
      want it public; it is not a secret)
- [ ] Every spoken number re-checked against the recorded site (section 2)
