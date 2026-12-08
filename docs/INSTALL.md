# Installation link

The app is deployed to **both** environments and the production sharing link exists. This file
records the link, how it was produced, and how it was checked.

Application id: `ari:cloud:ecosystem::app/15aa8bb1-fcff-43de-bda2-5bdd4d09bd05`

## The link

```
https://developer.atlassian.com/console/install/15aa8bb1-fcff-43de-bda2-5bdd4d09bd05?signature=…&product=jira&product=confluence
```

The full URL, signature included, is printed in `SUBMISSION.md` § **Installation link** and
`README.md`. It is copy from Developer Console, not something to retype: the `?signature=` value
is what lets someone outside the developer organization install the app, and a bare
`/console/install/<appId>` URL will not work.

It offers **Jira and Confluence**, from the **production** environment only.

## How it was created

1. <https://developer.atlassian.com/console/myapps/> → **SpecFence**
   (`15aa8bb1-fcff-43de-bda2-5bdd4d09bd05`).
2. Left sidebar → **Distribution** → **Sharing** → **Enable sharing**.
3. Share **Production** only. The development environment is deliberately left uninstalled from
   `specfence-dev` so a judge cannot land on a second, differently-versioned panel.
4. Leave the 13 declared scopes as they are.
5. Copy the whole generated URL.

## How it was verified

Opened in a clean, signed-out browser session (no Atlassian cookies, no prior login):

| Check | Result |
| --- | --- |
| `GET /console/install/15aa8bb1-…?signature=…` | `HTTP 200`, no invalid-signature or expired-link error |
| Where the flow continues | `id.atlassian.com/login?continue=<the install URL>`, i.e. Atlassian's sign-in page with this install as the target — the expected behaviour for a sharing link, and what a judge sees before signing in |
| Invalid-link control | A deliberately corrupted signature and a non-existent app id both behave like any other unauthenticated developer-console route, so a bare `200` is not by itself proof that a link is valid. The signature itself is an Atlassian KMS-signed envelope (three `aws-kms` key ARNs, two regions) attached to the real app id, and the console issued it for this app. **Anyone using this link should still confirm the install screen names SpecFence and requests 13 scopes.** |

The last row is the honest limit of a signed-out check: the developer console requires an
Atlassian session before it renders the install page for any link, valid or not. Confirming the
rendered install screen with the app's name and its 13 scopes needs a signed-in Atlassian
account, which is a human step.

## Two settings that must be on, or the demo underperforms

| Setting | Where | Why it matters |
| --- | --- | --- |
| **Teamwork Graph scopes approved** | Shown during install as `read:graph:*`; needs an **organization administrator** to install | Without them the panel prints `TWG_UNAVAILABLE` and goal rules never compile. The judge sees a diagnostic instead of that feature. |
| **Connected apps** (optional, for the MCP beat only) | `admin.atlassian.com` → **Apps → Sites → `<site>` → Connected apps** | Off by default. Only needed for the external MCP client step. The panel and the self-test do not need it. |

## Why the CLI can't do this

`forge` has `deploy`, `install`, `uninstall` and `register`, but no command that enables
distribution sharing, and the link encodes the environment choice — a decision about what a judge
is allowed to run, which is why it was made deliberately.
