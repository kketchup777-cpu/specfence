/**
 * Runtime configuration.
 *
 * `SPECFENCE_DEMO_MODE=1` pins the app to the seeded fixture snapshot. That is what makes
 * judging reliable: the panel has a working rule set on a site where nobody has authored
 * an ADR yet, and the live path can still be exercised deliberately.
 */

export interface SpecFenceConfig {
  demoMode: boolean;
  defaultSpaceKey: string;
  defaultProjectKey: string;
  maxDiffBytes: number;
  maxInvariants: number;
}

const DEFAULT_MAX_DIFF = 200_000;
const DEFAULT_MAX_INVARIANTS = 200;

function readEnv(name: string): string | undefined {
  if (typeof process === 'undefined') return undefined;
  const value = process.env?.[name];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export function resolveSpecFenceConfig(env: Record<string, string | undefined> = {}): SpecFenceConfig {
  const read = (name: string): string | undefined => env[name] ?? readEnv(name);
  return {
    demoMode: read('SPECFENCE_DEMO_MODE') === '1',
    defaultSpaceKey: read('SPECFENCE_SPACE_KEY') ?? 'PAY',
    defaultProjectKey: read('SPECFENCE_PROJECT_KEY') ?? 'PAY',
    maxDiffBytes: Number(read('SPECFENCE_MAX_DIFF_BYTES') ?? DEFAULT_MAX_DIFF),
    maxInvariants: Number(read('SPECFENCE_MAX_INVARIANTS') ?? DEFAULT_MAX_INVARIANTS),
  };
}

/** Guards payload size before parsing; a 5MB action payload must not become a 5MB regex run. */
export function assertDiffSize(diff: string, maxBytes: number): void {
  const size = new TextEncoder().encode(diff).length;
  if (size > maxBytes) {
    throw new Error(`diff is ${size} bytes; the limit is ${maxBytes}. Split the change into smaller proposals.`);
  }
}
