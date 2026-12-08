# The gate contract

These are the invariants that actually fire, what each one needs from a caller, and what
it refuses to accept. Read this before you tell anyone a change is safe.

## How a rule gets created

| Origin | Comes from | Example in the demo |
| --- | --- | --- |
| Authored | A `specfence` code block on a Confluence ADR page | `INV-AUTH-01` forbids `md5` in `src/auth/**` |
| Derived: checklist | Unchecked task items on the ADR | `INV-CHECK-02` needs all 3 review items on ADR-DATA-02 |
| Derived: goal | A Teamwork Graph goal linked to the issue | `INV-GOAL-01` requires a rollback plan for an at-risk goal |
| Derived: link | A `blocks` / `depends-on` Jira link | `INV-LINK-01` requires `PAY-91` closed and declared |
| Derived: ownership | Teamwork Graph page owner + review cadence | `INV-OWN-01` needs a Security Reviewers approval within 21 days |

Authored rules always win: if an ADR already declares a checklist or goal rule, the derived
version is not added twice.

## Retired rules never fire

An ADR can be superseded two ways: a newer ADR with the same topic, or a `Superseded by:`
section naming the replacement. Either way the old rules become `superseded`, stay visible
in diagnostics, and are excluded from every verdict. The sabotage harness tests this with a
trap case: a change that violates a retired rule must still pass.

## What each rule demands of the payload

| Kind | Needs | Fails when |
| --- | --- | --- |
| `forbidden-pattern` | `diff` | An added line in scope matches a forbidden regex |
| `forbidden-dependency` | `diff` touching `package.json` | An added dependency is on the deny list |
| `required-link` | `linkedIssues` | The prerequisite is open, or the link is not declared |
| `doc-freshness` | nothing extra | The governing doc is older than its review cadence |
| `goal-alignment` | `rollbackPlan` when at risk | A linked goal is outside its allowed status, or at-risk without a plan |
| `checklist-coverage` | `checklist` | Any item is missing or unchecked |
| `required-artifact` | `diff` | A change touching migrations declares no migration |
| `ownership-approval` | approval record | The owning team has not approved within the cadence |
| `scope-boundary` | `diff` | A changed path sits outside the allowed prefixes |

## Composition, not compromise

SpecFence does not average rule outcomes. Any single failure is a `FAIL`, and a blocker is a
blocker no matter how small the diff. `WARN` exists only for rules that could not be
evaluated, so it can never be used to wave a real violation through.

## Determinism

The same three inputs — compiled invariant set, proposal, context — always produce the same
verdict and the same receipt hash. Nothing in the pipeline reads a wall clock without being
told the time, calls a model, or reaches the network. That is why a receipt from yesterday
can be re-derived and checked today.
