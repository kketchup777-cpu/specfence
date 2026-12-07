# Third-party licences

Every dependency is listed here with the licence it ships under. `scripts/check-zero-deps.ts`
fails the build if a package appears in `package.json` without an entry below.

## Runtime dependencies

| Package | Version | Licence | Why it is here |
| --- | --- | --- | --- |
| `@forge/api` | 8.6.0 | Atlassian Developer Terms | Jira and Confluence REST access from Forge functions, and the `route` helper. |
| `@forge/bridge` | 7.5.0 | Atlassian Developer Terms | Custom UI → resolver `invoke()`, `view.getContext()`, `view.theme`, `router.open`. |
| `@forge/kvs` | 2.1.4 | Atlassian Developer Terms | Forge Storage for receipts, reports and the per-installation sample/live setting. |
| `@forge/resolver` | 2.0.2 | Atlassian Developer Terms | Declares the resolver functions the panel and byline call. |
| `yaml` | 2.9.1 | ISC | Parses `manifest.yml` for the offline constraint linter. Replaced a hand-written subset parser that rejected valid folded scalars. |

The `@forge/*` packages are Atlassian's own SDKs, distributed under the
[Atlassian Developer Terms](https://developer.atlassian.com/platform/marketplace/atlassian-developer-terms/).
They are not open-source licensed, and they are not redistributed by this project: they are
bundled into an app that runs on Atlassian's platform, which is their intended use.

## Development dependencies

| Package | Version | Licence | Why it is here |
| --- | --- | --- | --- |
| `esbuild` | 0.28.2 | MIT | Bundles the Custom UI resources, because `@forge/bridge` cannot be resolved at runtime. |
| `@types/node` | 24.19.4 | MIT | Type definitions for the offline scripts. |
| `typescript` | installed on demand | Apache-2.0 | Optional strict type check (`TSC_BIN=…`). Not vendored; `eval.sh` reports SKIP when absent. |

## First-party code

The deterministic core (`src/core/`) has no dependencies. SHA-256, canonical JSON, globbing, the
ADF reader and the unified-diff parser are implemented in this repository so the verdict path has
no supply-chain surface and no runtime that could behave differently inside Forge.

## Fonts and assets

No web fonts, no icon packs, no CDN. The panel uses the system font stack and Atlassian design
tokens. `src/ui/icon.svg` is drawn for this project.

## Test fixtures

The "Vaultline Payments" demo company, its ADR pages, and the reviewer names are invented. They
contain no real personal data, no customer data, and no third-party trademarks.
