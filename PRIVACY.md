# Privacy and data handling

SpecFence is an Atlassian Forge app. Everything it reads and writes stays inside the
customer's own Atlassian Cloud site. There is no SpecFence backend, no SpecFence server to
operate, and no data delivery to the app's author.

Contact for anything on this page: **sr.junsoo.park@gmail.com**

## What the app can read

Declared in `manifest.yml` and granted at install time. Nothing outside this list is reachable.

| Scope | Why |
| --- | --- |
| `read:jira-work`, `write:jira-work` | Read the issue, its links and its fields; write the demo workspace's issues, links and receipt comments when a reviewer presses **Load sample workspace** or verifies a change. |
| `read:page:confluence`, `read:space:confluence`, `read:confluence-content.summary` | Read the ADR pages and checklists a rule comes from. |
| `write:page:confluence` | Create the three sample ADR pages when **Load sample workspace** is pressed. |
| `read:graph:*` (issue, project, page, goal, team, user) | Curated Teamwork Graph reads, used to attribute goal and team context. Never raw Cypher. |
| `storage:app` | Forge-hosted key-value storage, scoped to this app's installation on the site. |

Every read and write runs as the user who triggered it (`asUser()`), so Atlassian's own permissions
bound what the app can read and where it can write. That matters most on the agent surfaces: a Rovo agent or an MCP client
can pass any issue key, and the app must not be able to use that key to read an issue the caller
cannot see, or to comment on it. Running as the user makes the product's own authorisation the
only authorisation, and the gateway does not hold an app-scoped client at all.

## What the app stores

Forge-hosted storage only (`@forge/kvs`, the `storage:app` scope). The keys are visible in
`src/forge/receipt-store.ts`, `src/forge/consumer.ts` and `src/forge/resolvers.ts`:

| Stored | Contents |
| --- | --- |
| Verification receipts | Issue key, verdict (`PASS`/`WARN`/`FAIL`), the rule ids checked with their severities, the invariant-set hash, the proposal fingerprint, a timestamp, and the previous receipt's hash. This is the audit chain. |
| Stored reports | The same verdict plus the checks' evidence lines and the submitted change proposal (changed file paths, added/removed diff lines, dependency names, checklist attestations, approvals, artifacts). Kept so the panel can redraw the fence from a receipt id alone. |
| Context version cache | Issue key, context fingerprint, rule count, compile timestamp, source, and a `complete` flag. Used to invalidate stale compilations on page/issue updates. |
| Mode setting | One value per site (`sample` or `live`), remembering whether the demo workspace was seeded. |

The author of a submission is recorded as a stable pseudonymous handle: either the Forge account
id (`forge-user:<accountId>`) or the agent name the caller supplied. No email address, display
name, avatar or profile content is stored.

Nothing else is persisted. No analytics, no telemetry, no usage counters, no crash reporting.
The chain is capped at the last 100 receipts per issue.

## What leaves the site

**Nothing.** The manifest declares no `remotes` block and no `permissions.external` scope, so
there is no outbound network path configured for the app. `scripts/check-no-egress.ts` fails the
build if a `fetch` to an external host, a webhook URL, an external SDK import or a remote asset
reference ever appears in the shipped app, and `forge deploy` reports the version as eligible for
the **Runs on Atlassian** program.

That check covers the panel and the Confluence byline too: no CDN, no web font, no third-party
script. The only network calls in the app are Atlassian product REST calls and Teamwork Graph
queries, both to the site itself, through the Forge platform's own routing.

## No model sees your data

Verification is plain TypeScript: rules are compiled from your pages and issues, and each rule
kind has one evaluator that returns a verdict plus the evidence a person can re-derive. There is
no LLM call in the verdict path and no external model provider is configured anywhere in the
manifest or the code. The rationale sits in `docs/LICENCES.md` and `docs/CLAIMS.md`.

The app's own AI-assisted development is disclosed in `README.md`. Development tooling has no
connection to a customer's installation.

## Diagnostics

The app writes short structured lines (`route`, HTTP status, latency) to `forge logs`, which
Atlassian hosts for the installation. They are visible to site administrators and to the app's
developers through the Forge CLI. When a product read fails, the failing response body is
included in the log line so the failure can be diagnosed; that content is Atlassian's own data
from the site. There is no log shipping, no aggregator, and no third-party log service.

## Demo workspace is clearly synthetic

The sample workspace seeds a fictional company ("Vaultline Payments"), fictional ADR pages and
reviewer names into the customer's own site, and only when a reviewer clicks the button that
says what it will create. It contains no real personal data. Deleting the created pages and
issues removes it.

## Retention and deletion

- **Uninstall.** Removing the app removes its installation from the site. Requests are refused
  once the installation is gone, and the Forge-hosted storage is tied to that installation, so
  what happens to the stored keys is governed by Atlassian's Forge storage data lifecycle, not by
  anything this app can reach. The app's author holds no copy and operates no separate store.
- **Individual data.** Deleting an issue or page removes that context from future compilations.
  The receipts already written for that issue stay in Forge storage until the app is uninstalled,
  because the chain's value is that past verdicts cannot be edited afterwards.
- **As-app operator.** Forge app logs are visible to the app's developers through the Forge CLI,
  which is how the live behaviour in `docs/CLAIMS.md` was measured. There is no other
  app-access path into customer installs, and no separate service that could read them.

## Summary

| Question | Answer |
| --- | --- |
| Where is data processed? | On Atlassian's Forge platform, in Atlassian's cloud, inside the customer's own site. |
| Is there an external SpecFence service? | No. |
| Are there external LLM/API calls? | No. |
| Is any data copied to a SpecFence service? | No. |
| Can the developer see anything? | Only what Atlassian's platform shows app developers: `forge logs` for the installation, which is how the live behaviour in `docs/CLAIMS.md` was measured. Those logs carry route names, HTTP status codes, latencies, and the response body of a failed read. They are not shipped anywhere else, and they are not a copy of your content |
| What is stored beyond the verdict? | The submitted diff and attestations needed to reproduce the verdict, plus the hash chain that makes it tamper-evident. |
| Where does uninstall leave it? | Governed by Atlassian's Forge storage lifecycle for the removed installation. |

Questions: **sr.junsoo.park@gmail.com**
