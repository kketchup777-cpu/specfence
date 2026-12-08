/**
 * Confluence byline — DESIGN.md §7.
 *
 * `SpecFence · 5 rules` as the byline text, with a popup showing this page's own bay, the
 * issues it governs, and any supersession note. It reads through `getPageRules`, which is a
 * separate resolver from `getPanel`: the previous version reused the Jira panel's resource and
 * resolver, so Confluence would have rendered the Jira panel inside a page byline.
 */

import { invoke, view } from '@forge/bridge';

const root = document.getElementById('root');

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else node.setAttribute(key, String(value));
  }
  for (const child of [].concat(children)) {
    if (child === null || child === undefined || child === false) continue;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

function statusLine(data) {
  if (data.state === 'no-context') {
    return el('p', { class: 'sf-empty-note', text: 'This page does not author any rule yet.' });
  }
  return null;
}

/**
 * Explains the difference between the rules this page defines and the rules the issue is held to.
 *
 * Without this, "5 rules" on the ADR and "10 rules govern this issue" in the panel read as a
 * contradiction rather than as a composition from several sources.
 */
function summaryLine(data) {
  const summary = data.summary;
  if (!summary || !summary.governedIssue) return null;

  const parts = [
    `This page defines ${summary.authoredOnPage} rule${summary.authoredOnPage === 1 ? '' : 's'};`,
    `${summary.governedIssue} is governed by ${summary.governedOnIssue} rule${summary.governedOnIssue === 1 ? '' : 's'} from ${summary.sourceCount} source${summary.sourceCount === 1 ? '' : 's'}`,
  ];

  const others = (summary.otherSources ?? []).map(
    (source) => `${source.title ?? source.id} (${(source.invariantIds ?? []).join(', ')})`,
  );
  const tail = others.length > 0 ? `. The rest come from ${others.join(' and ')}` : '';

  return el('p', { class: 'sf-empty-note sf-byline-summary', text: `${parts.join(' ')}${tail}.` });
}

function render(data) {
  root.textContent = '';

  const count = data.invariants?.length ?? 0;
  const byline = el('div', { class: 'sf-byline' }, [
    el('span', { class: 'sf-wordmark', text: 'SpecFence' }),
    el('span', { class: 'sf-issue', text: `· ${count === 0 ? 'no rules' : `${count} rule${count === 1 ? '' : 's'}`}` }),
  ]);

  const panel = el('div', { class: 'sf-byline-panel', hidden: 'hidden' }, [
    count > 0
      ? el(
          'ul',
          { class: 'sf-byline-list' },
          data.invariants.map((inv) =>
            el('li', { class: 'sf-byline-item' }, [
              el('span', { class: 'sf-card-id', text: inv.id }),
              el('span', { class: 'sf-byline-title', text: inv.title }),
              el('span', { class: 'sf-card-sev', text: String(inv.severity).toUpperCase() }),
            ]),
          ),
        )
      : statusLine(data),
    // One line explaining why this page says 5 and the issue says 10, so neither number looks wrong.
    summaryLine(data),
    data.governs?.length
      ? el('p', { class: 'sf-empty-note', text: `Governs: ${data.governs.join(', ')}` })
      : null,
    ...(data.diagnostics ?? []).map((diag) =>
      el('p', { class: 'sf-notice sf-notice-warn', text: `${diag.code}: ${diag.message}` }),
    ),
  ]);

  const toggle = el('button', {
    type: 'button',
    class: 'sf-link',
    text: 'Show rules',
    'aria-expanded': 'false',
    onClick: () => {
      const open = panel.hasAttribute('hidden');
      if (open) panel.removeAttribute('hidden');
      else panel.setAttribute('hidden', 'hidden');
      toggle.textContent = open ? 'Hide rules' : 'Show rules';
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    },
  });

  root.appendChild(el('div', { class: 'sf-panel sf-byline-root' }, [byline, toggle, panel]));
}

async function boot() {
  try {
    await view.theme?.enable?.();
  } catch {
    /* theming is cosmetic */
  }

  let context = {};
  try {
    context = await view.getContext();
  } catch {
    context = {};
  }

  const pageId = context?.extension?.content?.id ?? null;
  if (!pageId) {
    root.textContent = 'SpecFence could not read the page id for this byline.';
    return;
  }

  try {
    const data = await invoke('getPageRules', { pageId });
    if (!data?.ok) {
      root.textContent = data?.message ?? 'SpecFence could not load this page.';
      return;
    }
    render(data);
  } catch (error) {
    root.textContent = `SpecFence could not load this page: ${error?.message ?? error}`;
  }
}

boot();
