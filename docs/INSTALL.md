# Installation link — exact steps

The app is deployed and installed on two sites. What is still missing is the **public installation
link** a judge clicks. That link is created in the Developer Console, not by the CLI, and it needs
one decision from you: **which environments** the link offers.

Application id: `ari:cloud:ecosystem::app/15aa8bb1-fcff-43de-bda2-5bdd4d09bd05`

---

## What you click

1. Open <https://developer.atlassian.com/console/myapps/>.
2. Select **SpecFence** (`15aa8bb1-fcff-43de-bda2-5bdd4d09bd05`).
3. Left sidebar → **Distribution**.
4. In the **Sharing** section, click **Enable sharing** (label may read *Edit* if sharing was
   enabled before).
5. Choose the environment(s) to share:
   - **Production only.** Recommended. Production is at `4.x` and is what I have verified: the
     seeded workspace on `specfence-dev` shows *10 rules govern this issue*, the sample draft returns
     FAIL with 9 breaches, and the self-test returns *17 of 17 caught*.
   - Do **not** share `development`. I uninstalled it from `specfence-dev` precisely so a judge
     cannot land on a second, differently-versioned panel. Sharing dev would reintroduce that.
6. Set the install permissions / scopes display: leave the 13 scopes as declared.
7. Save. The console shows a link shaped like:

   ```
   https://developer.atlassian.com/console/install/15aa8bb1-fcff-43de-bda2-5bdd4d09bd05?signature=…
   ```

8. Copy that whole URL, including the `?signature=` query string. The signature is what makes the
   link installable by someone outside your org list; a bare `/install/<id>` URL will not work.

---

## Two settings that must be on, or the demo silently underperforms

| Setting | Where | Why it matters |
| --- | --- | --- |
| **Teamwork Graph scopes approved** | Shown during install as `read:graph:*` | Without them the panel prints `TWG_UNAVAILABLE` and goal rules never compile. The judge sees a diagnostic instead of that feature. |
| **Connected apps** (optional, for the MCP beat only) | `admin.atlassian.com` → **Apps → Sites → `<site>` → Connected apps** | Off by default. Only needed if you want the external MCP client step in the video. The panel and the self-test do not need it. |

---

## What to send back

Paste the `https://developer.atlassian.com/console/install/…` URL. I will then:

1. open it in a signed-out browser profile and confirm it renders the install screen for the
   production environment only;
2. re-run the judge path in `SUBMISSION.md` against a fresh site using that link, so the published
   instructions are tested against the published artifact rather than against my dev install.

---

## Why this is the last manual step

The link cannot be created from the CLI: `forge` has `deploy`, `install`, `uninstall` and
`register`, but no command that enables distribution sharing. It also encodes the environment
choice, which is a decision about what a judge is allowed to run — deliberately left to a human.
