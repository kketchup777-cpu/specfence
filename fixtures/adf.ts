/**
 * ADF builders.
 *
 * Fixtures are written as code rather than hand-edited JSON so a malformed document
 * is a type error rather than a mysterious "policy silently never fires" bug. The
 * builders emit exactly the node shapes Confluence accepts, which means the same
 * documents can be POSTed by the seeder in `src/forge/seed.ts`.
 */

import type { AdfDocument, AdfNode } from '../src/core/types.ts';

export const doc = (...content: AdfNode[]): AdfDocument => ({ type: 'doc', version: 1, content });

export const text = (value: string, strong = false): AdfNode => ({
  type: 'text',
  text: value,
  ...(strong ? { marks: [{ type: 'strong' }] } : {}),
});

export const paragraph = (...nodes: AdfNode[] | string[]): AdfNode => ({
  type: 'paragraph',
  content: (nodes as (AdfNode | string)[]).map((n) => (typeof n === 'string' ? text(n) : n)),
});

export const heading = (level: number, value: string): AdfNode => ({
  type: 'heading',
  attrs: { level },
  content: [text(value)],
});

export const codeBlock = (language: string, value: string): AdfNode => ({
  type: 'codeBlock',
  attrs: { language },
  content: [text(value)],
});

export const panel = (panelType: string, ...content: AdfNode[]): AdfNode => ({
  type: 'panel',
  attrs: { panelType },
  content,
});

export const bulletList = (items: string[]): AdfNode => ({
  type: 'bulletList',
  content: items.map((item) => ({
    type: 'listItem',
    content: [paragraph(item)],
  })),
});

export const table = (header: string[], rows: string[][]): AdfNode => ({
  type: 'table',
  attrs: { isNumberColumnEnabled: false, layout: 'default' },
  content: [header, ...rows].map((cells, rowIndex) => ({
    type: 'tableRow',
    content: cells.map((cell) => ({
      type: rowIndex === 0 ? 'tableHeader' : 'tableCell',
      content: [paragraph(cell)],
    })),
  })),
});

export interface TaskSeed {
  text: string;
  done?: boolean;
}

/** A single `taskList`; Confluence renders these as real checkboxes editors can tick. */
export const taskList = (items: TaskSeed[]): AdfNode => ({
  type: 'taskList',
  attrs: { localId: 'specfence-checklist' },
  content: items.map((item, i) => ({
    type: 'taskItem',
    attrs: { localId: `specfence-task-${i + 1}`, state: item.done ? 'DONE' : 'TODO' },
    content: [text(item.text)],
  })),
});

export const mention = (displayName: string, id = displayName): AdfNode => ({
  type: 'mention',
  attrs: { id, text: `@${displayName}`, accessLevel: 'CONTAINER' },
});

/** The machine-readable policy block: a `specfence` code block holding one JSON invariant. */
export const invariantCode = (payload: unknown): AdfNode =>
  codeBlock('specfence', JSON.stringify(payload, null, 2));

export const rule = (...content: AdfNode[]): AdfNode => ({
  type: 'rule',
  ...(content.length > 0 ? { content } : {}),
});
