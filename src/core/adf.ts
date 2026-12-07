/**
 * Atlassian Document Format (ADF) traversal helpers.
 *
 * SpecFence only reads a small, well-defined subset of ADF: code blocks, panel nodes,
 * tables, headings, bullet lists and a dedicated `bodiedExtension` node that carries
 * machine-readable invariant blocks. Everything is defensive because page bodies are
 * authored by humans and by a seeder that is not guaranteed to be in sync with the code.
 */

import type { AdfDocument, AdfNode, ChecklistItem } from './types.ts';

export function textOf(node: AdfNode | undefined): string {
  if (!node) return '';
  const parts: string[] = [];
  if (typeof node.text === 'string') parts.push(node.text);
  if (Array.isArray(node.content)) {
    for (const child of node.content) parts.push(textOf(child));
  }
  return parts.join('');
}

export function walk(node: AdfNode | undefined, visit: (n: AdfNode) => void): void {
  if (!node) return;
  visit(node);
  if (Array.isArray(node.content)) {
    for (const child of node.content) walk(child, visit);
  }
}

export function findByType(node: AdfNode | undefined, type: string): AdfNode[] {
  const out: AdfNode[] = [];
  walk(node, (n) => {
    if (n.type === type) out.push(n);
  });
  return out;
}

export interface CodeBlock {
  language: string;
  text: string;
  /** Panel type of the enclosing panel, when the block sits inside one. */
  panelType: string | null;
  index: number;
}

/**
 * Collects every `codeBlock` in document order, remembering whether it is nested in
 * a `panel` so callers can distinguish authoritative policy blocks from prose examples.
 */
export function codeBlocks(doc: AdfDocument): CodeBlock[] {
  const out: CodeBlock[] = [];
  let counter = 0;

  const visit = (node: AdfNode, panelType: string | null): void => {
    if (node.type === 'codeBlock') {
      out.push({
        language: String(node.attrs?.language ?? 'text'),
        text: textOf(node),
        panelType,
        index: counter++,
      });
      return;
    }
    const nextPanel = node.type === 'panel' ? String(node.attrs?.panelType ?? 'info') : panelType;
    if (Array.isArray(node.content)) {
      for (const child of node.content) visit(child, nextPanel);
    }
  };

  visit(doc as unknown as AdfNode, null);
  return out;
}

export interface AdfTable {
  headers: string[];
  rows: string[][];
}

export function tables(doc: AdfDocument): AdfTable[] {
  return findByType(doc as unknown as AdfNode, 'table').map((table) => {
    const rows: string[][] = [];
    for (const row of table.content ?? []) {
      if (row.type !== 'tableRow') continue;
      const cells = (row.content ?? []).map((cell) => textOf(cell).trim());
      rows.push(cells);
    }
    const [header, ...body] = rows;
    return { headers: header ?? [], rows: body };
  });
}

export interface HeadedSection {
  title: string;
  text: string;
  nodes: AdfNode[];
}

/** Splits a document into `heading -> nodes` sections (headings are not retained). */
export function sections(doc: AdfDocument): HeadedSection[] {
  const out: HeadedSection[] = [];
  let current: HeadedSection | null = null;
  for (const node of doc.content ?? []) {
    if (node.type === 'heading') {
      if (current) out.push(current);
      current = { title: textOf(node).trim(), text: '', nodes: [] };
      continue;
    }
    if (!current) {
      current = { title: '', text: '', nodes: [] };
    }
    current.nodes.push(node);
    current.text += `${textOf(node)}\n`;
  }
  if (current) out.push(current);
  return out;
}

/**
 * Reads checklist state out of a task list.
 *
 * Ids are namespaced by page (`910103:item-2`) because two governed ADRs both number their
 * items from 1. Without a namespace, attesting `item-1` for the auth page would silently satisfy
 * the data page too — the exact "silence counted as evidence" failure SpecFence exists to stop.
 */
export function taskItems(doc: AdfDocument, pageNamespace?: string): ChecklistItem[] {
  const tasks = findByType(doc as unknown as AdfNode, 'taskItem');
  return tasks.map((task, i) => ({
    id: pageNamespace ? `${pageNamespace}:item-${i + 1}` : `item-${i + 1}`,
    text: textOf(task).trim(),
    checked: task.attrs?.state === 'DONE',
  }));
}

export interface InvariantBlock {
  /** Raw JSON payload of the invariant, unparsed. */
  payload: unknown;
  /** 1-based index of the block inside the document. */
  index: number;
}

/**
 * SpecFence persists invariants as a `codeBlock` with `language: specfence` (or
 * `specfence-invariant`) inside the appendix of an ADR page. Seeding through ADF keeps
 * everything inside Confluence — no external storage and no data egress.
 */
export function invariantBlocks(doc: AdfDocument): InvariantBlock[] {
  const out: InvariantBlock[] = [];
  for (const block of codeBlocks(doc)) {
    if (block.language !== 'specfence' && block.language !== 'specfence-invariant') continue;
    try {
      out.push({ payload: JSON.parse(block.text), index: block.index });
    } catch {
      out.push({ payload: null, index: block.index });
    }
  }
  return out;
}

/** Counts `@mention` nodes so the compiler can derive ownership-approval rules. */
export function mentions(doc: AdfDocument): string[] {
  return findByType(doc as unknown as AdfNode, 'mention').map((n) =>
    String(n.attrs?.text ?? n.attrs?.id ?? ''),
  );
}
