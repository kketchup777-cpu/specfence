#!/usr/bin/env bash
#
# SpecFence frozen evaluation.
#
# This is the single command Astra optimises against and the command quoted in the
# submission. It is deterministic, offline, and fails loudly. It never touches the network
# and never installs anything.
#
# Exit codes:
#   0  every gate passed
#   1  a gate failed
#   2  a prerequisite was missing (wrong Node version, missing file)
#
set -uo pipefail

cd "$(dirname "$0")" || exit 2

PASS=0
FAIL=0
GATE_NAMES=()
GATE_RESULTS=()

green() { printf '\033[32m%s\033[0m' "$1"; }
red() { printf '\033[31m%s\033[0m' "$1"; }
dim() { printf '\033[2m%s\033[0m' "$1"; }

gate() {
  local name="$1"
  shift
  printf '  %-52s' "$name"
  local output
  local started
  started=$(date +%s%N)
  if output=$("$@" 2>&1); then
    local elapsed=$(( ($(date +%s%N) - started) / 1000000 ))
    printf '%s %s\n' "$(green 'PASS')" "$(dim "${elapsed}ms")"
    PASS=$((PASS + 1))
    GATE_NAMES+=("$name")
    GATE_RESULTS+=("pass")
    return 0
  fi
  local elapsed=$(( ($(date +%s%N) - started) / 1000000 ))
  printf '%s %s\n' "$(red 'FAIL')" "$(dim "${elapsed}ms")"
  printf '%s\n' "$output" | sed 's/^/      /' | head -40
  FAIL=$((FAIL + 1))
  GATE_NAMES+=("$name")
  GATE_RESULTS+=("fail")
  return 1
}

printf '\nSpecFence frozen evaluation\n'
printf '%s\n' "$(dim 'offline · deterministic · no model calls · no network')"
printf '\n'

# ---------------------------------------------------------------- prerequisites
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)
if [ "$NODE_MAJOR" -lt 22 ]; then
  printf '  %s Node %s found; need >= 22.6 for native TypeScript execution.\n' "$(red 'BLOCKED')" "$(node -v 2>/dev/null || echo 'none')"
  exit 2
fi

for required in manifest.yml package.json skill.md skills/spec-verification/SKILL.md prompts/gatekeeper.txt src/ui/index.html; do
  if [ ! -f "$required" ]; then
    printf '  %s missing required file: %s\n' "$(red 'BLOCKED')" "$required"
    exit 2
  fi
done

# ---------------------------------------------------------------- 1. build checks
printf 'Build\n'
gate "demo payload regenerates from source" node scripts/build-demo.ts
gate "manifest lints clean (all brief constraints)" node scripts/lint-manifest.ts
gate "strict TypeScript type check (when tsc is present)" node scripts/check-types.ts

# ---------------------------------------------------------------- 2. behaviour
printf '\nBehaviour\n'
gate "unit + integration suite (node --test)" node --test tests/
gate "verifier catches 100% of injected violations" node scripts/check-sabotage.ts
gate "verifier produces zero false alarms on controls" node scripts/check-controls.ts
gate "retired ADR rules stay inactive (supersession trap)" node scripts/check-supersession.ts
gate "18-scenario regression corpus matches its verdicts" node scripts/run-scenarios.ts

# ---------------------------------------------------------------- 3. determinism
printf '\nDeterminism\n'
gate "same context compiles to the same fingerprint" node scripts/check-determinism.ts
gate "receipt chain is tamper-evident" node scripts/check-receipts.ts
gate "committed demo payload matches a fresh build" node scripts/check-freshness.ts
gate "in-Jira resolver agrees with the offline panel" node --test tests/resolvers.test.ts

# ---------------------------------------------------------------- 4. submission
printf '\nSubmission readiness\n'
gate "no external egress anywhere in the app bundle" node scripts/check-no-egress.ts
gate "skill.md documents connect + tools + honest failure" node scripts/check-skilldocs.ts
gate "nothing in node_modules is required to run" node scripts/check-zero-deps.ts

# ---------------------------------------------------------------- summary
TOTAL=$((PASS + FAIL))
printf '\n%s\n' "$(dim '────────────────────────────────────────────────────────────')"
if [ "$FAIL" -eq 0 ]; then
  printf '  %s  %d/%d gates passed\n' "$(green 'EVAL PASS')" "$PASS" "$TOTAL"
  printf '  %s\n' "$(dim "sabotage detection 100% · false passes 0 · offline · $(node -v)")"
  printf '\n'
  exit 0
fi
printf '  %s  %d/%d gates passed, %d failed\n' "$(red 'EVAL FAIL')" "$PASS" "$TOTAL" "$FAIL"
printf '\n'
for i in "${!GATE_NAMES[@]}"; do
  if [ "${GATE_RESULTS[$i]}" = "fail" ]; then
    printf '  %s %s\n' "$(red '✗')" "${GATE_NAMES[$i]}"
  fi
done
printf '\n'
exit 1
