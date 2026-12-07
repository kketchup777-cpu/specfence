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
- **[BLOCKED-ON Rn]** don't record until fix *Rn* in `docs/JUDGE-REPORT.md` has landed and
  been checked on the site. Recording it earlier would show behaviour the app
  doesn't have.

The script assumes the DESIGN.md panel (Fence Line, submission bar, Breach Drill). If those
aren't built by recording day, use the fallback cut in section 4.

---

## 0. Pre-flight (do this before pressing record)

1. Production deploy, installed on the developer site. Seed has run. The seeded issue is open
   in a browser tab. Note its real key; this script says `PAY-4`, so substitute the real one
   in the voice-over.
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
| **0:20–0:35** | Jira issue `PAY-4`, panel visible, **unchallenged** state: 13 grey upright posts. | "This is the payments ticket an agent is working on. SpecFence compiled 13 rules for it: from two ADR pages, a blocking prerequisite in Jira, and the goal and team this work belongs to. Nothing has been submitted yet." | [LIVE] [BLOCKED-ON R1,R4] |
| **0:35–1:05** | Terminal (cropped, no logos). Agent session finishes the ticket and calls `verify-change-invariants` with `bad.diff`. Response text: `FAIL: 9/13 … INV-AUTH-01 … INV-GOAL-01 … INV-OWN-01`. | "The agent finishes and, following the open-source skill file, calls SpecFence over MCP before marking the ticket done. The answer is FAIL, with the rule ids and the documents they came from. That goes back to the agent, so it can fix the change itself." | [LIVE+ADMIN] |
| **1:05–1:40** | Back to Jira, refresh the panel. The fence redraws: three snapped posts, labels `INV-AUTH-01`, `INV-GOAL-01`, `INV-OWN-01`. Click the first post; the card scrolls into view with the `md5` evidence line and the ADR link. | "In Jira, the reviewer sees the same submission: three breaks in the fence, each from a different source. The agent used MD5, which ADR-AUTH-03 forbids, and here is the exact line. The PCI cutover goal is at risk, so a rollback plan is mandatory, and there isn't one. And the security team's approval is twenty-four days old against a twenty-one-day review cadence." | [LIVE] [BLOCKED-ON R1,R4,R7] |
| **1:40–1:55** | Click the ADR link in the card: the Confluence page opens on the rule. Back. | "Every finding links to the decision behind it. Nobody has to trust SpecFence's opinion, because SpecFence has no opinion of its own. It applies what your team already wrote down." | [LIVE] |
| **1:55–2:20** | Panel, **Check a diff**, paste `fix.diff`, fill the rollback plan, tick the attestations, **Verify**. Fence animates intact: "Fence intact · 13 of 13 rules hold". Receipt footer: chain length 2. | "Same issue, same rules, fixed change: SHA-256 and a rollback plan. It passes. Each verdict is stored as a hash-chained receipt, so you can't quietly edit an old approval later without breaking the chain." | [LIVE] [BLOCKED-ON R1,R4] |
| **2:20–2:55** | **Run self-test**. Pending bar ("Injecting 21 violations…"), then dots drop under the posts. Caption "21 of 21 caught · 0 false passes · 3/3 controls clean · retired rule silent". Hover the ghost post. | "How do you know the gate actually catches anything? Ask it to prove it. SpecFence injects 21 realistic violations into a copy of this rule set and checks that the real verifier catches every one, and blames the right rule. Clean controls have to stay green. This faded post is a rule from a superseded version of the ADR, and it has to stay silent. A gate that always says PASS fails this test." | [LIVE] [BLOCKED-ON R1,R4,R7] |
| **2:55–3:15** | Rovo Chat, SpecFence Gatekeeper agent, conversation starter "What rules govern PAY-4 right now?" → answer lists invariant ids with sources. | "The same tools are a Rovo agent and a Rovo skill, so people who never open a terminal can ask in plain language. The agent calls the same code path and cites the same rules." | [LIVE] |
| **3:15–3:25** | The second issue with no ADR: `no-context` state. | "And where no decision has been recorded, SpecFence says so, rather than showing a green light that means nothing." | [LIVE] [BLOCKED-ON R1,R4] |
| **3:25–3:40** | Split: `manifest.yml` scrolled to `rovo:mcp` / `rovo:agent` / `rovo:skill`, then terminal `./eval.sh` final line `EVAL PASS 15/15`. End card: repo URL. | "It runs entirely on Atlassian: no remote servers, no outbound calls, and no model in the verdict, so the same change gets the same answer every time. Built for teams shipping with coding agents. SpecFence." | [OFFLINE] |

Words: about 430, which fits 3:40 at a natural pace. If the cut runs long, trim the 1:40 and
3:15 beats first.

---

## 2. Claims in the voice-over, and their evidence

Read nothing aloud that isn't true on the recorded site. Check each before recording.

| Claim | Evidence to check on recording day |
| --- | --- |
| "13 rules" for the seeded issue | Panel caption on the **live seeded** issue (may differ from the fixture's 13 if Teamwork Graph goals/teams aren't available; then say the real number). |
| "from two ADR pages, a blocking prerequisite, the goal and team" | `compiled.pages` and bays on the live panel. If the site returns no goals (no Teamwork Graph data or no org-admin scopes), **drop the goal/team words and the INV-GOAL/INV-OWN beat**. |
| "21 violations… 0 false passes… 3/3 controls" | Drill caption on the live site, not `panel-data.json`. |
| "no remote servers, no outbound calls" | `forge eligibility` output + Developer Console Runs on Atlassian badge. |
| "same answer every time" | `scripts/check-determinism.ts` gate in `./eval.sh`. |
| "EVAL PASS 15/15" | Fresh `./eval.sh` run on the commit you submit. |

The INV-GOAL-01 / INV-OWN-01 findings in the fixture come from Teamwork Graph goal status and
team review cadence. On a fresh developer site, Teamwork Graph won't have the "Zero-Downtime
PCI Cutover" goal unless you create it in Atlassian Goals and link it to the issue. Either
create it before recording (Goals app, status *At risk*, link to the seeded issue), or record
the AUTH-only version and say "one break" honestly.

---

## 3. Shot list for B-roll (all [OFFLINE], usable any time)

- `npm run serve:demo` → `http://127.0.0.1:4321` panel (sample mode stripe must be visible).
- `./eval.sh` full run (15 gates).
- `npm run scenarios` (18/18).
- `skill.md` scrolled through the connect section.

Use B-roll only for the 3:25 beat or as cut-aways under voice-over. **Never present the
offline panel as Jira.** If it appears, the sample-mode stripe or the browser URL
`127.0.0.1` must be visible.

---

## 4. Fallback cut (if DESIGN.md UI fixes are not in by recording day)

If the panel still renders a static payload (R1 not done), **do not record the
Jira panel at all**. It would show behaviour the installed app doesn't have, and the rules
require the app to "function as depicted in the video". Record instead:

1. 0:00–0:20 problem beat (ADR page) [LIVE]
2. 0:20–1:40 MCP client: `get-decision-context` → `verify-change-invariants` with
   `bad.diff` (FAIL + citations) → with `fix.diff` (PASS) [LIVE+ADMIN, BLOCKED-ON R2 for the
   approvals input]
3. 1:40–2:20 Rovo Chat, same questions [LIVE]
4. 2:20–3:00 offline panel, clearly labelled "local preview of the panel" [OFFLINE]
5. 3:00–3:20 eval + manifest [OFFLINE]

This cut scores lower on Design and Presentation, but everything in it is true.

---

## 5. Upload checklist

- [ ] Length < 5:00 (target 3:40)
- [ ] YouTube visibility **Public** (not unlisted) and the link pasted in the Devpost form
- [ ] English voice-over and captions
- [ ] No third-party logos or copyrighted music
- [ ] No API tokens, emails or cloud ids visible (blur the MCP URL's appId only if you don't
      want it public; it is not a secret)
- [ ] Every spoken number re-checked against the recorded site (section 2)
