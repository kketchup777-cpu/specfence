/**
 * Minimal YAML subset parser for Forge manifests.
 *
 * Why not a library: SpecFence's whole pitch is "the gate runs offline, deterministically,
 * with nothing installed". Manifest linting is part of `eval.sh`, so it must not depend on
 * a registry fetch. This parser supports exactly the constructs a Forge manifest uses —
 * block mappings, block sequences, quoted and plain scalars, inline `[a, b]` sequences,
 * comments and `|` block scalars — and fails loudly on anything outside that subset
 * instead of guessing.
 *
 * It is NOT a general YAML implementation and must not be used as one.
 */

export class YamlParseError extends Error {
  readonly line: number;
  readonly source: string;

  constructor(message: string, line: number, source: string) {
    super(`${message} (line ${line}): ${source}`);
    this.name = 'YamlParseError';
    this.line = line;
    this.source = source;
  }
}

type Value = string | number | boolean | null | Value[] | { [key: string]: Value };

interface Line {
  indent: number;
  text: string;
  number: number;
  raw: string;
}

function tokenize(input: string): Line[] {
  const out: Line[] = [];
  const rawLines = input.split(/\r?\n/);
  for (let i = 0; i < rawLines.length; i += 1) {
    const raw = rawLines[i];
    if (/^\s*$/.test(raw)) continue;
    if (/^\s*#/.test(raw)) continue;
    const indent = raw.length - raw.replace(/^ +/, '').length;
    if (/^\t/.test(raw.slice(indent))) {
      throw new YamlParseError('tabs are not allowed for indentation', i + 1, raw);
    }
    out.push({ indent, text: raw.slice(indent), number: i + 1, raw });
  }
  return out;
}

function stripComment(text: string): string {
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '#' && (i === 0 || /\s/.test(text[i - 1]))) return text.slice(0, i).trimEnd();
  }
  return text.trimEnd();
}

/**
 * Splits `key: value` at the *first* colon that is followed by a space or ends the line.
 * Plain scalars may contain colons (`avi:confluence:updated:page`), and values may too
 * (`https://example.com`), so a plain `split(':')` is wrong in both directions.
 */
export function splitKeyValue(text: string): { key: string; rest: string } | null {
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] !== ':') continue;
    const next = text[i + 1];
    if (next === undefined || next === ' ') {
      return { key: text.slice(0, i), rest: (text.slice(i + 1) ?? '').trim() };
    }
  }
  return null;
}

function parseScalar(raw: string, line: Line): Value {
  const text = stripComment(raw).trim();
  if (text === '') return null;
  if (text === 'null' || text === '~') return null;
  if (text === 'true') return true;
  if (text === 'false') return false;
  if (/^-?\d+$/.test(text)) return Number(text);
  if (/^-?\d+\.\d+$/.test(text)) return Number(text);
  if (text.startsWith('"') && text.endsWith('"') && text.length >= 2) {
    return text.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, '\n');
  }
  if (text.startsWith("'") && text.endsWith("'") && text.length >= 2) {
    return text.slice(1, -1).replace(/''/g, "'");
  }
  if (text.startsWith('[')) {
    if (!text.endsWith(']')) {
      throw new YamlParseError('unterminated inline sequence', line.number, line.raw);
    }
    const body = text.slice(1, -1).trim();
    if (body === '') return [];
    return splitInline(body).map((part) => parseScalar(part, line));
  }
  if (text.startsWith('{')) {
    throw new YamlParseError(
      'inline mappings are not supported by the manifest subset parser',
      line.number,
      line.raw,
    );
  }
  return text;
}

function splitInline(body: string): string[] {
  const parts: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  for (const ch of body) {
    if (quote) {
      current += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === ',') {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim() !== '') parts.push(current.trim());
  return parts;
}

interface ParseState {
  lines: Line[];
  index: number;
}

function parseBlock(state: ParseState, indent: number): Value {
  const first = state.lines[state.index];
  if (!first) return null;

  if (first.text.startsWith('- ') || first.text === '-') {
    const seq: Value[] = [];
    while (state.index < state.lines.length) {
      const line = state.lines[state.index];
      if (line.indent !== indent || !(line.text.startsWith('- ') || line.text === '-')) break;
      state.index += 1;
      const rest = line.text === '-' ? '' : line.text.slice(2);
      if (rest.trim() === '') {
        const next = state.lines[state.index];
        if (next && next.indent > indent) {
          seq.push(parseBlock(state, next.indent));
        } else {
          seq.push(null);
        }
        continue;
      }
      const keyMatch = /^["']/.test(rest) ? null : splitKeyValue(rest);
      if (keyMatch) {
        // Sequence item that opens a mapping: rewrite as a virtual line.
        const syntheticIndent = indent + 2;
        state.lines.splice(state.index, 0, {
          indent: syntheticIndent,
          text: rest,
          number: line.number,
          raw: line.raw,
        });
        seq.push(parseBlock(state, syntheticIndent));
        continue;
      }
      seq.push(parseScalar(rest, line));
    }
    return seq;
  }

  const map: { [key: string]: Value } = {};
  while (state.index < state.lines.length) {
    const line = state.lines[state.index];
    if (line.indent !== indent) break;
    if (line.text.startsWith('- ')) break;
    const split = splitKeyValue(line.text);
    if (!split) {
      throw new YamlParseError(`expected "key: value", saw "${line.text}"`, line.number, line.raw);
    }
    const key = split.key;
    const rest = split.rest;
    state.index += 1;

    if (rest === '') {
      const next = state.lines[state.index];
      if (next && next.indent > indent) {
        map[key] = parseBlock(state, next.indent);
      } else if (next && next.indent === indent && next.text.startsWith('- ')) {
        map[key] = parseBlock(state, indent);
      } else {
        map[key] = null;
      }
      continue;
    }

    if (rest === '|' || rest === '>' || /^[|>][-+]?$/.test(rest)) {
      const blockLines: string[] = [];
      const blockIndent = state.lines[state.index]?.indent ?? indent + 2;
      while (state.index < state.lines.length && state.lines[state.index].indent >= blockIndent) {
        const child = state.lines[state.index];
        blockLines.push(
          child.raw.slice(Math.min(blockIndent, child.indent)),
        );
        state.index += 1;
      }
      map[key] = rest.startsWith('>')
        ? blockLines.join(' ').trim()
        : blockLines.join('\n').replace(/\n+$/, '');
      continue;
    }

    map[key] = parseScalar(rest, line);
  }
  return map;
}

export function parseYaml(input: string): Value {
  const lines = tokenize(input);
  if (lines.length === 0) return null;
  const state: ParseState = { lines, index: 0 };
  const value = parseBlock(state, lines[0].indent);
  if (state.index !== lines.length) {
    const stray = lines[state.index];
    throw new YamlParseError('unexpected indentation', stray.number, stray.raw);
  }
  return value;
}

/* ------------------------------------------------------------------ */
/* Typed access helpers used by the lint rules                         */
/* ------------------------------------------------------------------ */

export type YamlMap = { [key: string]: YamlValue };
export type YamlValue = Value;

export function isMap(value: unknown): value is YamlMap {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function asMap(value: unknown): YamlMap {
  return isMap(value) ? value : {};
}

export function asArray<T>(value: unknown, guard: (v: unknown) => v is T): T[] {
  return Array.isArray(value) ? value.filter(guard) : [];
}

export function asString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

export function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}
