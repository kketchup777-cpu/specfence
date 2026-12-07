/**
 * Manifest parsing for the linter.
 *
 * Uses the `yaml` package (ISC licence, recorded in README). The hand-written subset parser
 * this replaced could not handle folded plain scalars, so a manifest re-wrapped by an editor
 * produced a bogus `MANIFEST_PARSE` error — a linter that fails on valid input is worse than
 * no linter. `forge lint` remains the authority on Forge's own schema; this layer only checks
 * the Codegeist constraints and the product invariants (no egress, resolvable tool graph).
 */

import { parse as parseYamlDocument } from 'yaml';

import type { LintFinding, ManifestLintReport } from '../core/types';

export type YamlMap = Record<string, unknown>;
export type YamlValue = unknown;

export class YamlParseError extends Error {
  readonly line: number;

  constructor(message: string, line = 0) {
    super(line > 0 ? `${message} (line ${line})` : message);
    this.name = 'YamlParseError';
    this.line = line;
  }
}

export function parseYaml(input: string): unknown {
  try {
    return parseYamlDocument(input, { prettyErrors: true });
  } catch (error) {
    const err = error as { message?: string; linePos?: { start?: { line?: number } }[] };
    throw new YamlParseError(err.message ?? 'invalid YAML', err.linePos?.[0]?.start?.line ?? 0);
  }
}

/* ------------------------------------------------------------------ */
/* Typed access helpers used by the lint rules                         */
/* ------------------------------------------------------------------ */

export function isMap(value: unknown): value is YamlMap {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function asMap(value: unknown): YamlMap {
  return isMap(value) ? value : {};
}

export function asString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

export function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

export function asArray<T>(value: unknown, guard: (v: unknown) => v is T): T[] {
  return Array.isArray(value) ? value.filter(guard) : [];
}
