/**
 * Path globbing and time helpers shared by the invariant compiler and verifier.
 *
 * `matchesAny` deliberately implements a small, predictable glob dialect
 * (`*`, `**`, `?`) that is compiled to a regular expression once per call site.
 * No dependencies means no supply-chain surface for a security-adjacent tool.
 */

export function globToRegExp(glob: string): RegExp {
  const normalised = glob.trim().replace(/^\.\//, '');
  let out = '^';
  for (let i = 0; i < normalised.length; i += 1) {
    const ch = normalised[i];
    if (ch === '*') {
      if (normalised[i + 1] === '*') {
        // `**/` may match zero or more path segments.
        if (normalised[i + 2] === '/') {
          out += '(?:.*/)?';
          i += 2;
          continue;
        }
        out += '.*';
        i += 1;
        continue;
      }
      out += '[^/]*';
      continue;
    }
    if (ch === '?') {
      out += '[^/]';
      continue;
    }
    if ('\\^$.|+()[]{}'.includes(ch)) {
      out += `\\${ch}`;
      continue;
    }
    out += ch;
  }
  out += '$';
  return new RegExp(out);
}

const globCache = new Map<string, RegExp>();

export function matchesGlob(path: string, glob: string): boolean {
  let re = globCache.get(glob);
  if (!re) {
    re = globToRegExp(glob);
    globCache.set(glob, re);
  }
  return re.test(path.trim().replace(/^\.\//, ''));
}

export function matchesAny(path: string, globs: readonly string[]): boolean {
  if (globs.length === 0) return true;
  return globs.some((g) => matchesGlob(path, g));
}

export function touchedPaths(globs: readonly string[], paths: readonly string[]): string[] {
  if (globs.length === 0) return [...paths];
  return paths.filter((p) => matchesAny(p, globs));
}

export const MS_PER_DAY = 86_400_000;

export function parseInstant(iso: string): number {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) throw new Error(`invalid ISO timestamp: ${iso}`);
  return t;
}

export function daysBetween(earlierIso: string, laterIso: string): number {
  return (parseInstant(laterIso) - parseInstant(earlierIso)) / MS_PER_DAY;
}

export function addDays(iso: string, days: number): string {
  return new Date(parseInstant(iso) + days * MS_PER_DAY).toISOString();
}

export function newestInstant(candidates: readonly string[]): string {
  const valid = candidates.filter((c) => typeof c === 'string' && c.length > 0);
  if (valid.length === 0) throw new Error('newestInstant requires at least one timestamp');
  return valid.reduce((a, b) => (parseInstant(b) > parseInstant(a) ? b : a));
}

export function formatAge(fromIso: string, toIso: string): string {
  const days = daysBetween(fromIso, toIso);
  if (days < 1) {
    const hours = days * 24;
    return hours < 1 ? `${Math.round(hours * 60)}m` : `${hours.toFixed(1)}h`;
  }
  return `${days.toFixed(days < 10 ? 1 : 0)}d`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function unique<T>(items: readonly T[]): T[] {
  return Array.from(new Set(items));
}
