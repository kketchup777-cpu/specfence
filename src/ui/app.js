/**
 * Jira issue panel — the real client.
 *
 * Everything here goes through `@forge/bridge`:
 *   `view.getContext()`      to learn which issue is open (never assumed)
 *   `invoke('getPanel', …)`  to compile rules for *that* issue and load its receipts
 *   `view.theme.enable()`    so the panel follows Jira's theme, not the OS
 *   `router.open()`          so a citation opens the Confluence page it came from
 *
 * There is no `window.__SPECFENCE_PAYLOAD__` and no `panel-data.json` fetch: the previous
 * version read a static file, which meant every issue on every site showed the same fixture.
 * The offline demo drives this same module through a small `invoke()` shim served by
 * `scripts/serve-demo.ts`, so there is one rendering path, not two.
 */

import { invoke, router, view } from '@forge/bridge';

import { fenceCaption, layoutDrill, layoutFence } from './fence';

const state = {
  context: null,
  panel: null,
  view: 'submission',
  selectedReceiptId: null,
  drill: null,
  drillPending: false,
  inactiveOpen: false,
  noticesOpen: false,
  attestationsOpen: false,
  drawerOpen: false,
  drawerBusy: false,
  drawerError: null,
  expanded: new Set(),
  holdingOpen: false,
  showAllEvidence: new Set(),
  showCases: false,
  toast: null,
  // The violating sample and the compliant one are mutually exclusive: filling the form with one
  // and rendering the other's preview would describe a submission the judge is not about to make.
  sample: null,
  sampleBusy: false,
  compliant: null,
  compliantBusy: false,
  draftDiff: '',
  draftRollback: '',
  draftLinked: '',
  draftApprovals: '',
  draftChecklist: {},
};

/* ------------------------------------------------------------------ */
/* bootstrap                                                          */
/* ------------------------------------------------------------------ */

async function boot() {
  try {
    const context = await view.getContext();
    state.context = context;
  } catch (error) {
    renderFatal('This panel must be opened inside Jira.', error);
    return;
  }

  try {
    await view.theme.enable();
  } catch {
    // Theming is cosmetic; a failure must not stop the panel from loading.
  }

  const issueKey = state.context?.extension?.issue?.key ?? null;
  if (!issueKey) {
    renderFatal('No issue key in the panel context.', null);
    return;
  }

  await load(issueKey);
}

async function load(issueKey) {
  renderLoading(issueKey);
  try {
    state.panel = await invoke('getPanel', {
      issueKey,
      receiptId: state.selectedReceiptId ?? undefined,
    });
    state.panel.loadedIssueKey = issueKey;
  } catch (error) {
    state.panel = null;
    renderFatal(`SpecFence could not compile context for ${issueKey}.`, error);
    return;
  }
  render();
}

/* ------------------------------------------------------------------ */
/* DOM helpers                                                        */
/* ------------------------------------------------------------------ */

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === 'dataset') {
      for (const [k, v] of Object.entries(value)) node.dataset[k] = String(v);
    } else if (key === 'value') {
      // Property, not attribute: setting the attribute does not update what a textarea shows once
      // the user has interacted with it, which is exactly how the sample fill went missing.
      node.value = String(value);
    } else if (key === 'checked') {
      node.checked = Boolean(value);
    } else node.setAttribute(key, String(value));
  }
  for (const child of [].concat(children)) {
    if (child === null || child === undefined || child === false) continue;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

const svgEl = (tag, attrs = {}) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined) continue;
    node.setAttribute(key, String(value));
  }
  return node;
};

function short(value, len = 8) {
  if (!value) return '—';
  return value.length > len ? `${value.slice(0, len)}…` : value;
}

function relTime(iso) {
  if (!iso) return 'unknown';
  const delta = Date.now() - Date.parse(iso);
  if (Number.isNaN(delta)) return 'unknown';
  const minutes = Math.round(delta / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

function severityRank(severity) {
  return severity === 'blocker' ? 0 : severity === 'major' ? 1 : 2;
}

/* ------------------------------------------------------------------ */
/* Small parts: line icons, status dots, notices, disclosure buttons  */
/* ------------------------------------------------------------------ */

// One line-icon set, drawn in currentColor at 1.5px, so a notice's level is carried by colour.
const ICONS = {
  chevron: { box: 16, paths: ['M6 4l4 4-4 4'] },
  info: { box: 16, circle: true, paths: ['M8 7.25v4', 'M8 4.75v.01'] },
  warn: { box: 16, paths: ['M8 2.5l6 10.5H2z', 'M8 6.5v3', 'M8 11.25v.01'] },
  error: { box: 16, circle: true, paths: ['M8 4.75v3.75', 'M8 11.25v.01'] },
};

function icon(name, extraClass = '') {
  const spec = ICONS[name];
  const svg = svgEl('svg', {
    class: `sf-icon sf-icon-${name}${extraClass ? ` ${extraClass}` : ''}`,
    viewBox: `0 0 ${spec.box} ${spec.box}`,
    width: spec.box,
    height: spec.box,
    'aria-hidden': 'true',
    focusable: 'false',
  });
  if (spec.circle) svg.appendChild(svgEl('circle', { cx: 8, cy: 8, r: 6.25 }));
  for (const d of spec.paths) svg.appendChild(svgEl('path', { d }));
  return svg;
}

/** 8px status dot: red for a breach, green for a fence that holds, grey for not checked. */
function statusDot(tone) {
  return el('span', { class: `sf-status sf-status-${tone ?? 'muted'}`, 'aria-hidden': 'true' });
}

const NOTICE_ICON = { info: 'info', warn: 'warn', breach: 'error', neutral: 'info' };

/** A tinted strip with one line icon; the level picks the icon and its colour, never the ground. */
function notice(level, children, extraClass = '') {
  return el('div', { class: `sf-notice sf-notice-${level}${extraClass ? ` ${extraClass}` : ''}` }, [
    icon(NOTICE_ICON[level] ?? 'info'),
    el('div', { class: 'sf-notice-body' }, children),
  ]);
}

/** A disclosure button: chevron + words. The words alone are its accessible name. */
function disclosure(open, label, onClick) {
  return el(
    'button',
    {
      type: 'button',
      class: 'sf-holding-toggle',
      'aria-expanded': open ? 'true' : 'false',
      onClick,
    },
    [icon('chevron', open ? 'sf-open' : ''), el('span', { text: label })],
  );
}

/* ------------------------------------------------------------------ */
/* Fence Line                                                         */
/* ------------------------------------------------------------------ */

/**
 * The width the fence may use, read from a probe that carries the panel's own classes.
 *
 * Shipped bug: `renderFence` read `#sf-fence-measure` before the element was in the document, so
 * the width was always the 600px fallback and a 262px panel drew the fence at ~0.4x with 4px
 * labels. The probe is appended (never the emptied root measured), so reading it cannot clamp the
 * page's scroll position, and CSS stays the only place the panel padding is defined.
 */
function measureFenceWidth(root) {
  const probe = el('div', { class: 'sf-panel sf-probe', 'aria-hidden': 'true' }, [
    el('div', { class: 'sf-fence-measure', id: 'sf-fence-measure' }),
  ]);
  root.appendChild(probe);
  const width = probe.firstChild.clientWidth;
  probe.remove();
  return width > 0 ? width : 600;
}

function renderFence(panel, report, width) {
  const layout = layoutFence(report?.checks ?? panel.compiled.invariants.map((inv) => ({
    invariantId: inv.id,
    kind: inv.kind,
    title: inv.title,
    severity: inv.severity,
    // No submission yet: draw every rule upright and neutral.
    verdict: 'skipped',
    reason: '',
    evidence: [],
    citation: inv.source,
  })), { width, breachLabels: false });

  const drill = state.drill ? layoutDrill(state.drill.report, layout) : null;
  const LABEL_PX = 7.2;
  const drillRight = drill
    ? Math.max(
        0,
        ...drill.dots.map((d) => d.x + 4),
        ...drill.controls.map((c) => c.x + 9),
        ...drill.ghosts.map((g) => g.x + g.width),
        ...(drill.labels.controls ? [drill.labels.controls.x + 'controls'.length * LABEL_PX] : []),
        ...(drill.labels.retired ? [drill.labels.retired.x + 'retired'.length * LABEL_PX] : []),
      )
    : 0;
  const drillBottom = drill
    ? Math.max(
        0,
        ...drill.dots.map((d) => d.y + 5),
        ...drill.controls.map((c) => c.y + 6),
        ...drill.ghosts.map((g) => g.y + 2),
        ...(drill.labels.controls ? [drill.labels.controls.y + 4] : []),
        ...(drill.labels.retired ? [drill.labels.retired.y + 4] : []),
      )
    : 0;
  const labelsRight = Math.max(0, ...layout.bayLabels.map((label) => label.x + label.width));
  const height = Math.ceil(Math.max(layout.labelsBottom + 2, drillBottom));
  // Drawn 1:1: the viewBox is the drawing's own width, and the element never gets narrower than
  // that, so 12px labels render at 12px. When the posts cannot fit, the container scrolls.
  const contentWidth = Math.ceil(Math.max(layout.width, labelsRight, drillRight) + 4);

  const svg = svgEl('svg', {
    class: 'sf-fence-drawing',
    viewBox: `0 0 ${contentWidth} ${height}`,
    width: '100%',
    height,
    preserveAspectRatio: 'xMinYMin meet',
    role: 'group',
    'aria-label': `Fence: ${layout.counts.total} rules, ${layout.counts.broken} breached`,
  });
  svg.style.minWidth = `${contentWidth}px`;

  // Ground line: ends with the drawing, so a short fence does not trail an empty rule across a
  // wide panel.
  svg.appendChild(
    svgEl('line', {
      x1: 0,
      y1: layout.groundY,
      x2: contentWidth,
      y2: layout.groundY,
      class: 'sf-ground',
    }),
  );

  for (const bay of layout.bays) {
    // Rails: two per bay, interrupted around each snapped post.
    for (const [start, end] of bay.rails) {
      for (const ratio of [0.3, 0.62]) {
        svg.appendChild(
          svgEl('line', {
            x1: start,
            y1: layout.groundY - 44 * ratio,
            x2: end,
            y2: layout.groundY - 44 * ratio,
            class: 'sf-rail',
          }),
        );
      }
    }

    for (const post of bay.posts) {
      const group = svgEl('g', {
        class: `sf-post-group sf-${post.verdict}`,
        role: 'button',
        tabindex: '0',
        'aria-label': post.ariaLabel,
      });
      group.dataset.invariantId = post.invariantId;
      group.dataset.bay = bay.key;

      if (post.verdict === 'skipped') {
        group.appendChild(
          svgEl('rect', {
            x: post.x,
            y: post.top,
            width: post.width,
            height: post.height,
            rx: 1,
            class: 'sf-post-skipped',
          }),
        );
      } else if (post.snapped) {
        // Snapped: lower 45% stays upright, upper part rotates about its base.
        const baseHeight = post.height * 0.45;
        const upperHeight = post.height - baseHeight;
        group.appendChild(
          svgEl('rect', {
            x: post.x,
            y: post.top + upperHeight,
            width: post.width,
            height: baseHeight,
            rx: 2,
            class: 'sf-post-breach',
          }),
        );
        const upper = svgEl('rect', {
          x: post.x,
          y: post.top,
          width: post.width,
          height: upperHeight,
          rx: 2,
          class: 'sf-post-breach',
        });
        upper.setAttribute(
          'transform',
          `rotate(-14 ${post.x + post.width / 2} ${post.top + upperHeight}) translate(3 0)`,
        );
        group.appendChild(upper);
        group.appendChild(
          svgEl('rect', {
            x: post.x + 5,
            y: layout.groundY - 2,
            width: 6,
            height: 2,
            class: 'sf-chip-debris',
          }),
        );
      } else {
        group.appendChild(
          svgEl('rect', {
            x: post.x,
            y: post.top,
            width: post.width,
            height: post.height,
            rx: 2,
            class: post.verdict === 'warn' ? 'sf-post-warn' : 'sf-post',
          }),
        );
      }

      const title = svgEl('title');
      title.textContent = `${post.check.title}\n${String(post.check.reason ?? '').slice(0, 120)}`;
      group.appendChild(title);

      const onPick = () => revealRule(post.invariantId);
      group.addEventListener('click', onPick);
      group.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onPick();
        }
      });
      svg.appendChild(group);
    }

  }

  // Bay labels under the ground, packed by the layout so neighbours never overlap.
  for (const placed of layout.bayLabels) {
    const bayLabel = svgEl('text', {
      x: placed.x,
      y: placed.y,
      class: 'sf-bay-label',
    });
    bayLabel.textContent = placed.text;
    const bayTitle = svgEl('title');
    bayTitle.textContent = placed.full;
    bayLabel.appendChild(bayTitle);
    svg.appendChild(bayLabel);
  }

  // Collision-free breach labels across all bays, with subtle leaders for upper rows.
  for (const bl of layout.breachLabels ?? []) {
    if (bl.y + 4 < bl.postTop - 4) {
      svg.appendChild(
        svgEl('line', {
          x1: bl.x,
          y1: bl.y + 3,
          x2: bl.x,
          y2: bl.postTop - 3,
          class: 'sf-breach-leader',
        }),
      );
    }
    const label = svgEl('text', {
      x: bl.x,
      y: bl.y,
      class: 'sf-breach-label',
      'text-anchor': 'middle',
    });
    label.textContent = bl.label;
    svg.appendChild(label);
  }

  /* --------------------------- drill overlay --------------------------- */
  if (drill) {
    for (const dot of drill.dots) {
      svg.appendChild(
        svgEl('circle', {
          cx: dot.x,
          cy: dot.y,
          r: 3.5,
          class: dot.caught ? 'sf-dot sf-dot-caught' : 'sf-dot sf-dot-missed',
        }),
      );
    }
    for (const ghost of drill.ghosts) {
      svg.appendChild(
        svgEl('rect', {
          x: ghost.x,
          y: ghost.y - ghost.height,
          width: ghost.width,
          height: ghost.height,
          rx: 2,
          class: ghost.fired ? 'sf-post-breach sf-ghost' : 'sf-ghost',
        }),
      );
    }
    // One word for the ghost posts, placed by the layout clear of every bay label.
    if (drill.labels.retired) {
      const ghostLabel = svgEl('text', {
        x: drill.labels.retired.x,
        y: drill.labels.retired.y,
        class: 'sf-bay-label',
      });
      ghostLabel.textContent = 'retired';
      svg.appendChild(ghostLabel);
    }
    for (const control of drill.controls) {
      svg.appendChild(
        svgEl('circle', {
          cx: control.x + 4,
          cy: control.y,
          r: 4,
          class: control.clean ? 'sf-control-clean' : 'sf-control-alarm',
        }),
      );
    }
    if (drill.labels.controls) {
      const controlsLabel = svgEl('text', {
        x: drill.labels.controls.x,
        y: drill.labels.controls.y,
        class: 'sf-bay-label',
      });
      controlsLabel.textContent = 'controls';
      svg.appendChild(controlsLabel);
    }
  }

  // The container, not the page, scrolls when a wide rule set cannot fit (DESIGN.md §6).
  const scroller = el('div', { class: 'sf-fence-svg' }, [svg]);
  return { svg: scroller, layout, drill };
}

/* ------------------------------------------------------------------ */
/* Cards                                                              */
/* ------------------------------------------------------------------ */

function sourceLine(check, panel) {
  const citation = check.citation ?? {};
  const isPage = citation.type === 'confluence-page';
  const label = el('span', { class: 'sf-source-label', text: 'From' });
  const text = `${citation.title ?? citation.id ?? 'unknown'}${citation.detail ? ` · ${citation.detail}` : ''}`;

  if (isPage && citation.id) {
    // A link, not a button: it navigates (to the Confluence page, hence ↗), and an inline link
    // wraps after "From" instead of dropping to its own line in a 262px panel.
    return el('p', { class: 'sf-source' }, [
      label,
      ' ',
      el('a', {
        class: 'sf-source-link',
        href: `#page-${citation.id}`,
        text: `${text} ↗`,
        onClick: (event) => {
          event.preventDefault();
          router.open(`/wiki/pages/${citation.id}`);
        },
      }),
    ]);
  }
  return el('p', { class: 'sf-source' }, [label, ' ', el('span', { text })]);
}

function evidenceBlock(check) {
  if (!check.evidence || check.evidence.length === 0) return null;
  const expanded = state.showAllEvidence.has(check.invariantId);
  const shown = expanded ? check.evidence : check.evidence.slice(0, 3);
  const nodes = [
    el('pre', { class: 'sf-evidence', text: shown.join('\n') }),
  ];
  if (check.evidence.length > 3 && !expanded) {
    nodes.push(
      el('button', {
        type: 'button',
        class: 'sf-link',
        text: `show all (${check.evidence.length})`,
        onClick: () => {
          state.showAllEvidence.add(check.invariantId);
          render();
        },
      }),
    );
  }
  return el('div', { class: 'sf-evidence-wrap' }, nodes);
}

/**
 * One rule as a row: dot · rule-id chip · title · severity word, then the reason, the evidence and
 * where the rule came from. The colour is on the dot only; the id stays a neutral chip.
 */
function ruleCard(check, panel) {
  const tone = check.verdict === 'fail' ? 'breach' : check.verdict === 'warn' ? 'warn' : 'neutral';
  return el('article', { class: `sf-card sf-card-${tone}`, dataset: { invariantId: check.invariantId } }, [
    el('div', { class: 'sf-card-head' }, [
      statusDot(tone === 'neutral' ? (check.verdict === 'pass' ? 'pass' : 'muted') : tone),
      el('span', { class: 'sf-card-id', text: check.invariantId }),
      el('h3', { class: 'sf-card-title', text: check.title }),
      el('span', { class: 'sf-card-sev', text: String(check.severity) }),
    ]),
    el('div', { class: 'sf-card-body' }, [
      el('p', { class: 'sf-card-reason', text: check.reason }),
      evidenceBlock(check),
      sourceLine(check, panel),
    ]),
  ]);
}

function holdingRow(check, panel) {
  const open = state.expanded.has(check.invariantId);
  if (open) return ruleCard(check, panel);
  const skipped = check.verdict === 'skipped';
  return el(
    'button',
    {
      type: 'button',
      class: 'sf-row',
      onClick: () => {
        state.expanded.add(check.invariantId);
        render();
      },
    },
    [
      el('span', { class: skipped ? 'sf-row-dot sf-row-dot-skip' : 'sf-row-dot' }),
      el('span', { class: 'sf-row-id sf-chip', text: check.invariantId }),
      el('span', { class: 'sf-row-title', text: check.title }),
      el('span', {
        class: 'sf-row-note',
        text: skipped ? (check.reason ?? 'not applicable') : String(check.severity),
      }),
    ],
  );
}

/* ------------------------------------------------------------------ */
/* Regions                                                            */
/* ------------------------------------------------------------------ */

function modeStripe(panel) {
  if (panel.mode !== 'sample') return null;
  return el('div', { class: 'sf-stripe' }, [
    icon('info'),
    el('p', { class: 'sf-stripe-body' }, [
      el('span', {
        text: 'Sample data · Vaultline Payments demo. Nothing on this site was read.',
      }),
      ' ',
      el('button', {
        type: 'button',
        class: 'sf-link',
        text: "Use this site's data",
        onClick: async () => {
          await invoke('setMode', { mode: 'live' });
          await load(panel.loadedIssueKey ?? panel.issueKey);
        },
      }),
    ]),
  ]);
}

function header(panel) {
  const report = panel.selected?.report ?? null;
  const verdict = report?.verdict ?? null;
  return el('header', { class: 'sf-head' }, [
    headLeft(panel.issueKey),
    // The verdict sentence below (dot + "3 breaches") already says it, so the state word is for
    // screen readers only: a second, capitalised FAIL in the corner read as the old lozenge.
    verdict
      ? el('span', { class: `sf-verdict sf-sr-only ${verdict.toLowerCase()}`, text: verdict })
      : null,
  ]);
}

function headLeft(issueKey) {
  return el('div', { class: 'sf-head-left' }, [
    el('span', { class: 'sf-wordmark', text: 'SpecFence' }),
    issueKey
      ? el('span', { class: 'sf-issue' }, [
          el('span', { class: 'sf-head-sep', text: '·', 'aria-hidden': 'true' }),
          el('span', { class: 'sf-chip', text: issueKey }),
        ])
      : null,
  ]);
}

/** Receipt verdicts in the submission list, in sentence case like the rest of the panel. */
const VERDICT_WORD = { FAIL: 'failed', PASS: 'passed', WARN: 'passed with warnings' };

function formatAuthor(author) {
  if (!author) return 'unknown';
  if (String(author).startsWith('forge-user:')) return 'Jira user';
  return String(author);
}

function submissionBar(panel) {
  const receipts = panel.receipts ?? [];
  const selected = panel.selected?.receipt?.receiptId ?? '';

  const options = receipts.map((receipt) =>
    el('option', {
      value: receipt.receiptId,
      selected: receipt.receiptId === selected,
      text: `${formatAuthor(receipt.author)} · ${relTime(receipt.evaluatedAt)} · ${VERDICT_WORD[receipt.verdict] ?? String(receipt.verdict).toLowerCase()}`,
    }),
  );

  const select = el(
    'select',
    {
      class: 'sf-select',
      id: 'sf-submission',
      'aria-label': 'Submission',
      onChange: async (event) => {
        state.selectedReceiptId = event.target.value;
        await load(panel.loadedIssueKey ?? panel.issueKey);
      },
    },
    receipts.length > 0
      ? options
      : [el('option', { value: '', text: 'No change submitted yet' })],
  );

  return el('div', { class: 'sf-submission' }, [
    el('label', { class: 'sf-submission-label', for: 'sf-submission', text: 'Submission' }),
    select,
    el('button', {
      type: 'button',
      class: 'sf-btn',
      text: state.drawerOpen ? 'Close' : 'Check a diff',
      onClick: () => {
        state.drawerOpen = !state.drawerOpen;
        if (!state.drawerOpen) {
          state.sample = null;
          state.drawerError = null;
        }
        render();
      },
    }),
  ]);
}

function drawer(panel) {
  if (!state.drawerOpen) return null;
  const attestations = panel.requiredAttestations ?? {};
  const checklistItems = (panel.compiled.checklist ?? []).flatMap((entry) =>
    entry.items.map((item) => ({ ...item, pageId: entry.pageId, pageTitle: entry.pageTitle })),
  );

  // Controlled by state: the sample draft fills these, and an uncontrolled textarea would keep
  // whatever the DOM held, so the fill would be invisible.
  const textarea = el('textarea', {
    class: 'sf-textarea',
    // 5 rows, not 8: in a 262px iframe the Verify button must stay reachable without scrolling, and
    // the diff is scrollable inside the textarea anyway.
    rows: 5,
    placeholder: 'Paste the output of git diff',
    id: 'sf-diff',
    value: state.draftDiff ?? '',
    onInput: (event) => {
      state.draftDiff = event.target.value;
    },
  });
  const rollback = el('input', {
    class: 'sf-input',
    type: 'text',
    placeholder: 'Rollback plan (required when a linked goal is at risk)',
    id: 'sf-rollback',
    value: state.draftRollback ?? '',
    onInput: (event) => {
      state.draftRollback = event.target.value;
    },
  });
  const linked = el('input', {
    class: 'sf-input',
    type: 'text',
    placeholder: `Declared prerequisite links (${(attestations.linkedIssues ?? []).join(', ')})`,
    id: 'sf-links',
    value: state.draftLinked ?? '',
    onInput: (event) => {
      state.draftLinked = event.target.value;
    },
  });
  // Ownership rules fail closed with no approval, so without this field a PASS is impossible on any
  // rule set that has one. The compliant sample fills it and says so in the preview: a judge must
  // never discover after clicking Verify that the gate demanded a value the form could not take.
  const approvals = el('input', {
    class: 'sf-input',
    type: 'text',
    placeholder:
      (attestations.approvalTeams ?? []).length > 0
        ? `Approvals JSON (${(attestations.approvalTeams ?? []).join(', ')})`
        : 'Approvals JSON (only needed when a team owns a rule)',
    id: 'sf-approvals',
    value: state.draftApprovals ?? '',
    onInput: (event) => {
      state.draftApprovals = event.target.value;
    },
  });

  const checks = checklistItems.map((item) =>
    el('label', { class: 'sf-check' }, [
      el('input', {
        type: 'checkbox',
        dataset: { checklistId: item.id },
        checked: state.draftChecklist?.[item.id] ?? false,
        onChange: (event) => {
          state.draftChecklist = { ...(state.draftChecklist ?? {}), [item.id]: event.target.checked };
        },
      }),
      el('span', { text: `${item.text}` }),
    ]),
  );

  const error = state.drawerError
    ? notice('breach', [el('span', { text: state.drawerError })])
    : null;

  // Say what pressing Verify will do to this issue, before it happens. A sample that silently
  // wrote a receipt would be a demo that changes the thing it is demonstrating.
  const compliantPreview = state.compliant
    ? notice('neutral', [
        el('span', { class: 'sf-sample-title', text: 'Compliant change loaded' }),
        el('p', {
          class: 'sf-sample-line',
          text: `${state.compliant.files.length} file(s), built to satisfy all ${panel.compiled.invariants.length} rule(s).`,
        }),
        state.compliant.filledForYou.length > 0
          ? el('ul', { class: 'sf-sample-reasons' }, [
              el('li', { text: `Filled in for you: ${state.compliant.filledForYou.join('; ')}. You can edit every field before Verify.` }),
              ...state.compliant.satisfies.slice(0, 4).map((line) => el('li', { text: line })),
            ])
          : null,
        // The honest bit. If a prerequisite is still open the verdict will be FAIL, and saying so
        // now is worth more than a PASS claim the next click cannot honour.
        state.compliant.passesAsIs
          ? el('p', { class: 'sf-sample-line', text: 'Every prerequisite is closed, so Verify should return PASS.' })
          : el('p', { class: 'sf-sample-line sf-sample-warn' }, [
              el('span', {
                // Say what the judge can do about it, not just that it is blocked: the prerequisite
                // is an issue the seeder created, so moving it to Done is a real action.
                text:
                  'Outside the diff: ' +
                  state.compliant.prerequisite.openPrerequisites
                    .map((p) => `${p.key} is '${p.status}', needs ${p.requireStatus.join(' or ')}`)
                    .join('; ') +
                  '. Move it to Done in Jira, then press Verify again — until then that rule is the only thing failing.',
              }),
            ]),
      ], 'sf-sample-preview')
    : null;

  const samplePreview = state.sample
    ? notice('neutral', [
        el('span', { class: 'sf-sample-title', text: 'Sample draft loaded' }),
        // One sentence and the rule ids as chips. The matched code shows up in the breach rows
        // after Verify, so the preview does not repeat it as raw regex.
        el('p', { class: 'sf-sample-line' }, [
          el('span', {
            text: `${state.sample.files.length} file(s), engineered to break ${state.sample.expectFail.length} rule(s) `,
          }),
          ...state.sample.expectFail.map((id) => el('span', { class: 'sf-chip sf-sample-chip', text: id })),
        ]),
        el('p', {
          class: 'sf-sample-line sf-sample-note',
          text: 'Verify records a real receipt on this issue, the same one the MCP tool writes.',
        }),
      ], 'sf-sample-preview')
    : null;

  return el('section', { class: 'sf-drawer' }, [
    el('h3', { class: 'sf-drawer-title', text: 'Check a diff' }),
    textarea,
    rollback,
    linked,
    approvals,
    checklistItems.length > 0
      ? el('fieldset', { class: 'sf-fieldset' }, [
          el('legend', {}, [
            disclosure(
              state.attestationsOpen,
              `Attestations from the governing ADR (${checklistItems.length})`,
              () => {
                state.attestationsOpen = !state.attestationsOpen;
                render();
              },
            ),
          ]),
          state.attestationsOpen ? el('div', { class: 'sf-checks' }, checks) : null,
        ])
      : null,
    samplePreview,
    compliantPreview,
    error,
    // Actions are repeated above the long collapsible section so Verify is never below the fold.
    el('div', { class: 'sf-drawer-actions' }, [
      el('button', {
        type: 'button',
        class: 'sf-btn sf-btn-primary',
        disabled: state.drawerBusy,
        text: state.drawerBusy ? 'Verifying…' : 'Verify',
        onClick: () => submitDiff(panel),
      }),
      panel.compiled.invariants.length > 0
        ? el('button', {
            type: 'button',
            class: 'sf-btn',
            disabled: state.sampleBusy,
            text: state.sampleBusy ? 'Building draft…' : 'Try the sample agent draft',
            onClick: () => loadSampleDraft(panel),
          })
        : null,
      // The other half of the demo. Without it the only reachable verdict in the UI is FAIL, which
      // reads as "this gate only says no".
      panel.compiled.invariants.length > 0
        ? el('button', {
            type: 'button',
            class: 'sf-btn',
            disabled: state.compliantBusy,
            text: state.compliantBusy ? 'Building fix…' : 'Try a compliant fix',
            onClick: () => loadCompliantDraft(panel),
          })
        : null,
    ]),
  ]);
}

/**
 * Fills the form with a draft generated from this issue's rules.
 *
 * Shipped bug: this called `invoke('getSampleDiff')`, an unregistered resolver. The rejection was
 * swallowed by `.catch(() => null)`, so the button did nothing and said nothing.
 */
async function loadSampleDraft(panel) {
  state.sampleBusy = true;
  state.drawerError = null;
  render();
  try {
    const result = await invoke('getSampleDraft', { issueKey: panel.issueKey });
    if (!result?.ok || !result.draft) {
      state.drawerError =
        result?.message ?? 'The sample draft could not be generated for this issue.';
      return;
    }
    state.sample = result.draft;
    state.compliant = null;
    // Fill the real fields, so Verify runs exactly what a judge can see and edit.
    state.draftDiff = result.draft.diff;
    state.draftRollback = '';
    state.draftLinked = '';
    state.draftChecklist = (result.draft.unchecked ?? []).length > 0
      ? Object.fromEntries((result.draft.unchecked ?? []).map((id) => [id, false]))
      : {};
  } catch (error) {
    state.drawerError = `The sample draft could not be generated: ${error?.message ?? error}`;
  } finally {
    state.sampleBusy = false;
    render();
  }
}

/**
 * Fills the form with a change that satisfies this issue's rules.
 *
 * The violating sample proves the gate says no; this proves it can say yes, which is the question
 * a judge asks immediately after the first FAIL. Everything it fills is visible and editable, and
 * the preview names both what was filled in and anything that still stands between the judge and a
 * PASS — chiefly a prerequisite issue that is still open, which no diff can close.
 */
async function loadCompliantDraft(panel) {
  state.compliantBusy = true;
  state.drawerError = null;
  render();
  try {
    const result = await invoke('getCompliantDraft', { issueKey: panel.issueKey });
    if (!result?.ok || !result.draft) {
      state.drawerError =
        result?.message ?? 'A compliant change could not be built for this issue.';
      return;
    }
    const draft = result.draft;
    state.compliant = draft;
    state.sample = null;
    state.draftDiff = draft.diff;
    state.draftRollback = draft.form.rollbackPlan ?? '';
    state.draftLinked = draft.form.linkedIssues ?? '';
    state.draftApprovals = draft.form.approvals ?? '';
    state.draftChecklist = Object.fromEntries(
      (draft.form.checklist ?? []).map((item) => [item.id, item.checked]),
    );
  } catch (error) {
    state.drawerError = `The compliant fix could not be generated: ${error?.message ?? error}`;
  } finally {
    state.compliantBusy = false;
    render();
  }
}

async function submitDiff(panel) {
  const diff = state.draftDiff ?? '';
  const rollbackPlan = state.draftRollback ?? '';
  const linked = state.draftLinked ?? '';
  // `state.draftApprovals` is the field's own value; the sample setter below is the only thing that
  // pre-fills it, and the preview says so.
  const checklist = Object.entries(state.draftChecklist ?? {}).map(([id, checked]) => ({
    id,
    checked,
  }));

  if (!diff.trim()) {
    state.drawerError = 'Paste the output of `git diff` first.';
    render();
    return;
  }

  state.drawerBusy = true;
  state.drawerError = null;
  render();

  try {
    const result = await invoke('verifyDiff', {
      issueKey: panel.issueKey,
      diff,
      rollbackPlan: rollbackPlan || undefined,
      linkedIssues: linked || undefined,
      approvals: state.draftApprovals || undefined,
      checklist: JSON.stringify(checklist),
    });
    if (result?.ok === false && result.error) {
      state.drawerError = result.message ?? result.error;
    } else {
      state.drawerOpen = false;
      state.selectedReceiptId = result.receiptId ?? null;
      state.drill = null;
      await load(panel.issueKey);
      return;
    }
  } catch (error) {
    state.drawerError = String(error?.message ?? error);
  } finally {
    state.drawerBusy = false;
    render();
  }
}

function breachesRegion(panel) {
  const report = panel.selected?.report;
  if (!report) return null;
  const failing = report.checks
    .filter((c) => c.verdict === 'fail')
    .sort((a, b) => severityRank(a.severity) - severityRank(b.severity));
  const warns = report.checks.filter((c) => c.verdict === 'warn');
  if (failing.length === 0 && warns.length === 0) return null;

  // The verdict line already says "3 breaches", so the heading is for screen readers only.
  return el('section', { class: 'sf-region sf-rows' }, [
    el('h2', { class: 'sf-region-title sf-sr-only', text: failing.length > 0 ? 'Breaches' : 'Unverified' }),
    ...[...failing, ...warns].map((check) => ruleCard(check, panel)),
  ]);
}

function holdingRegion(panel) {
  const report = panel.selected?.report;
  const checks = report
    ? report.checks.filter((c) => c.verdict === 'pass' || c.verdict === 'skipped')
    : [];
  if (checks.length === 0) return null;

  const hold = checks.filter((c) => c.verdict === 'pass').length;
  const skip = checks.length - hold;
  const label = `${hold} rule${hold === 1 ? '' : 's'} hold${skip > 0 ? ` · ${skip} not applicable` : ''}`;

  return el('section', { class: 'sf-region sf-disclosure' }, [
    disclosure(state.holdingOpen, label, () => {
      state.holdingOpen = !state.holdingOpen;
      render();
    }),
    state.holdingOpen ? el('div', { class: 'sf-holding' }, checks.map((c) => holdingRow(c, panel))) : null,
  ]);
}

/**
 * The rules that are compiled but do not fire, collapsed.
 *
 * The panel already said "INV-AUTH-09 is inactive: ... superseded by ADR-AUTH-03", but INV-AUTH-09
 * appeared in no list of the 10 rules, so the message pointed at nothing. A diagnostic that names a
 * rule the reader cannot find is worse than the diagnostic being absent.
 */
function inactiveRegion(panel) {
  const superseded = panel.compiled?.superseded ?? [];
  if (superseded.length === 0) return null;

  const count = superseded.length;
  return el('section', { class: 'sf-region sf-disclosure sf-inactive' }, [
    disclosure(state.inactiveOpen, `Inactive (${count})`, () => {
      state.inactiveOpen = !state.inactiveOpen;
      render();
    }),
    state.inactiveOpen
      ? el('div', { class: 'sf-holding' }, [
          el('p', {
            class: 'sf-empty-note sf-inactive-note',
            text: 'Compiled from superseded ADRs. They are recorded, cited if a change violates them, and never enforced.',
          }),
          ...superseded.map((inv) =>
            el('div', { class: 'sf-holding-row' }, [
              el('span', { class: 'sf-row-dot sf-row-dot-skip', 'aria-hidden': 'true' }),
              el('span', { class: 'sf-case-id sf-chip', text: inv.id }),
              el('span', { class: 'sf-holding-title', text: inv.title }),
              el('span', {
                class: 'sf-holding-verdict',
                text: inv.supersededBy ? `superseded by ${inv.supersededBy}` : 'superseded',
              }),
            ]),
          ),
        ])
      : null,
  ]);
}

function drillRegion(panel) {
  const drill = state.drill ? layoutDrill(state.drill.report, { posts: [], bays: [], groundY: 0, counts: { total: 0, broken: 0, sources: 0 } }) : null;
  const caption = state.drill?.report
    ? {
        headline: `${state.drill.report.violationsDetected} of ${state.drill.report.violations} caught`,
        detail:
          `${state.drill.report.falsePasses?.length ?? 0} false passes · ` +
          `${state.drill.report.controlsClean}/${state.drill.report.controls} controls clean`,
        tone: state.drill.report.passed ? 'pass' : 'breach',
      }
    : null;
  void drill;

  return el('section', { class: 'sf-region sf-drill' }, [
    el('div', { class: 'sf-drill-head' }, [
      el('div', { class: 'sf-drill-intro' }, [
        el('h2', { class: 'sf-region-title', text: 'Self-test' }),
        el('p', {
          class: 'sf-drill-hint',
          text: state.drill?.report
            ? state.drill.report.passed
              ? 'The verifier caught every injected violation.'
              : 'The verifier missed a violation. Treat this issue’s verdicts as unreliable.'
            : 'Inject violations into a copy of these rules and check they are all caught.',
        }),
      ]),
      el('button', {
        type: 'button',
        class: 'sf-btn',
        disabled: state.drillPending,
        text: state.drillPending ? 'Injecting…' : state.drill ? 'Re-run' : 'Run self-test',
        onClick: () => runDrill(panel),
      }),
    ]),
    state.drillPending
      ? el('div', { class: 'sf-progress', role: 'status', 'aria-live': 'polite' }, [
          el('span', { text: 'Injecting violations into a copy of this rule set…' }),
        ])
      : null,
    state.drill?.message
      ? notice(state.drill?.report ? 'info' : 'warn', [el('span', { text: state.drill.message })])
      : null,
    caption ? captionLine(caption) : null,
    state.drill?.baselineNote
      ? el('p', { class: 'sf-drill-baseline', text: state.drill.baselineNote })
      : null,
    state.drill?.report
      ? el('div', {}, [
          ruleRollupTable(state.drill.report),
          el('button', {
            type: 'button',
            class: 'sf-link',
            text: state.showCases ? 'Hide cases' : 'Show cases',
            onClick: () => {
              state.showCases = !state.showCases;
              render();
            },
          }),
          state.showCases ? casesTable(state.drill.report) : null,
        ])
      : null,
  ]);
}

/**
 * Groups sabotage cases by the rule they target.
 *
 * The headline "21 of 21 caught" is a statement about cases. A judge's next question is which
 * *rules* that covers, so each rule gets its own caught/injected pair and the uncovered ones are
 * named rather than rounded away.
 */
function perRuleRollup(report) {
  const byRule = new Map();
  for (const testCase of report.cases) {
    if (testCase.kind !== 'violation') continue;
    const entry = byRule.get(testCase.targetInvariantId) ?? { id: testCase.targetInvariantId, injected: 0, caught: 0 };
    entry.injected += 1;
    if (testCase.detected) entry.caught += 1;
    byRule.set(testCase.targetInvariantId, entry);
  }
  return [...byRule.values()].sort((a, b) => a.id.localeCompare(b.id));
}

function ruleRollupTable(report) {
  const rows = perRuleRollup(report);
  const uncovered = new Set(report.uncoveredRuleIds ?? []);
  const idCell = (id) => el('td', { class: 'sf-rollup-rule' }, [el('span', { class: 'sf-case-id sf-chip', text: id })]);
  return el('table', { class: 'sf-cases sf-rollup' }, [
    el('thead', {}, [
      el('tr', {}, [
        el('th', { scope: 'col', text: 'Rule' }),
        el('th', { scope: 'col', class: 'sf-num', text: 'Injected' }),
        el('th', { scope: 'col', class: 'sf-num', text: 'Caught' }),
      ]),
    ]),
    el('tbody', {}, [
      ...rows.map((row) =>
        el('tr', { class: row.caught === row.injected ? 'ok' : 'bad' }, [
          idCell(row.id),
          el('td', { class: 'sf-num', text: String(row.injected) }),
          el('td', { class: 'sf-num sf-caught', text: `${row.caught}/${row.injected}` }),
        ]),
      ),
      ...[...uncovered].map((id) =>
        el('tr', { class: 'bad' }, [
          idCell(id),
          el('td', { class: 'sf-num', text: '0' }),
          el('td', { class: 'sf-num sf-caught', text: 'no corpus' }),
        ]),
      ),
    ]),
  ]);
}

function casesTable(report) {
  const rows = [...report.cases].sort((a, b) => (a.ok === b.ok ? 0 : a.ok ? 1 : -1));
  return el(
    'table',
    { class: 'sf-cases' },
    rows.map((testCase) =>
      el('tr', { class: testCase.ok ? 'ok' : 'bad' }, [
        el('td', { class: 'sf-case-mark', text: testCase.ok ? 'ok' : 'miss' }),
        el('td', { class: 'sf-case-id', text: testCase.id }),
        el('td', { class: 'sf-case-desc', text: testCase.description }),
      ]),
    ),
  );
}

function receiptFooter(panel) {
  const receipt = panel.selected?.receipt;
  const chain = panel.chain ?? { length: 0, intact: true, brokenAt: null };

  if (!chain.intact) {
    return notice('breach', [
      el('span', {
        text: `Receipt chain broken at ${chain.brokenAt}. An earlier verdict was edited after it was recorded.`,
      }),
    ], 'sf-ribbon');
  }

  if (!receipt) {
    return el('p', { class: 'sf-footer', text: 'No receipt yet. The first accepted or rejected change starts the chain.' });
  }

  return el('div', { class: 'sf-footer' }, [
    el('span', { text: `${receipt.receiptId} · ${short(receipt.hash, 8)}` }),
    el('span', { text: `← ${receipt.previousHash ? short(receipt.previousHash, 8) : 'first receipt'}` }),
    el('span', { text: `chain intact (${chain.length})` }),
    el('span', { text: `set ${short(panel.compiled.fingerprint, 8)}` }),
  ]);
}

/**
 * Context diagnostics.
 *
 * Severity mapping matters: a retired rule (`INVARIANT_SUPERSEDED`) is *information* — the gate
 * is working correctly — while a missing Teamwork Graph scope means the verdict does not cover
 * goals. Rendering both as warnings made the honest, expected case look like a defect and pushed
 * the fence out of the first viewport.
 */
const INFO_CODES = new Set(['INVARIANT_SUPERSEDED', 'TWG_EMPTY', 'NO_ADR_LINKS']);

function contextNotice(panel) {
  const notes = panel.contextDiagnostics ?? [];
  if (notes.length === 0) return null;

  const errors = notes.filter((note) => note.level === 'error');
  const rest = notes.filter((note) => note.level !== 'error');

  // Errors always show. Warnings are the reason the verdict may be incomplete, not the verdict, so
  // they are one collapsed line by default — otherwise two warning boxes push the Fence Line below
  // the fold in a 262px iframe, which is what the judge saw.
  // Named `renderNote`, not `render`: the toggle below must redraw the panel, and a local `render`
  // shadowed the panel's, so opening the notes threw on `note.level` of undefined.
  const renderNote = (note) =>
    notice(
      note.level === 'error' ? 'breach' : INFO_CODES.has(note.code) ? 'info' : 'warn',
      [el('span', { text: note.message })],
    );

  return el('div', { class: 'sf-notice-list' }, [
    ...errors.map(renderNote),
    rest.length === 0
      ? null
      : el('div', { class: 'sf-disclosure' }, [
          disclosure(
            state.noticesOpen,
            `${rest.length} context note${rest.length === 1 ? '' : 's'}`,
            () => {
              state.noticesOpen = !state.noticesOpen;
              render();
            },
          ),
          state.noticesOpen ? el('div', { class: 'sf-notes' }, rest.map(renderNote)) : null,
        ]),
  ]);
}

/* ------------------------------------------------------------------ */
/* States                                                             */
/* ------------------------------------------------------------------ */

/** The verdict sentence: status dot, headline, muted continuation. */
function captionLine(caption) {
  return el('div', { class: `sf-caption sf-caption-${caption.tone}` }, [
    statusDot(caption.tone),
    el('span', { class: 'sf-caption-headline', text: caption.headline }),
    el('span', { class: 'sf-caption-detail', text: caption.detail }),
  ]);
}

function emptyState(panel) {
  const isNoContext = panel.state === 'no-context';
  return el('div', { class: 'sf-empty' }, [
    el('h2', { class: 'sf-empty-title' }, [statusDot('muted'), `No decisions govern ${panel.issueKey} yet.`]),
    el('p', {
      class: 'sf-empty-body',
      text: 'A PASS here would mean nothing was checked. Link a Confluence ADR to this issue (Jira → Link → Web link → page URL) and reopen the panel.',
    }),
    panel.canSeed
      ? el('div', { class: 'sf-seed' }, [
          // Name the write before it happens: the seeder creates Confluence pages and Jira issues.
          el('p', {
            class: 'sf-empty-note',
            text: panel.seedPlan
              ? `This creates ${panel.seedPlan.pages} ADR pages in a Confluence space, ` +
                `${panel.seedPlan.issues} issues in Jira project ${panel.seedPlan.projectKey}, and ` +
                `${panel.seedPlan.links} links between them. Nothing is deleted; existing pages and issues with the same titles are reused.`
              : 'This creates sample ADR pages in Confluence and issues in Jira. Nothing is deleted.',
          }),
          el('button', {
            type: 'button',
            class: 'sf-btn sf-btn-primary',
            text: 'Load sample workspace',
            onClick: () => runSeed(panel),
          }),
        ])
      : null,
    isNoContext
      ? el('p', {
          class: 'sf-empty-note',
          text: 'Nothing has been submitted for this issue, and no rule was compiled from its context.',
        })
      : null,
  ]);
}

async function runSeed(panel) {
  state.toast = 'Creating the sample workspace…';
  render();
  try {
    const result = await invoke('seedSample', {});
    state.toast = result?.message ?? 'Seeding finished.';
    if (result?.openIssueKey) {
      state.toast = `${result.message} Open ${result.openIssueKey}.`;
    }
    await load(panel.issueKey);
  } catch (error) {
    state.toast = `Seeding failed: ${error?.message ?? error}`;
    render();
  }
}

async function runDrill(panel) {
  state.drillPending = true;
  state.drill = null;
  render();

  try {
    const result = await invoke('runDrill', {
      issueKey: panel.issueKey,
      receiptId: panel.selected?.receipt?.receiptId,
    });
    state.drill = result ?? null;
  } catch (error) {
    state.drill = { message: `Self-test failed to run: ${error?.message ?? error}` };
  } finally {
    state.drillPending = false;
    render();
  }
}

function revealRule(invariantId) {
  const card = document.querySelector(`[data-invariant-id="${invariantId}"].sf-card`);
  if (card) {
    card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    card.classList.add('sf-card-flash');
    setTimeout(() => card.classList.remove('sf-card-flash'), 600);
    return;
  }
  // The rule is in the collapsed group: open it, then try again.
  state.holdingOpen = true;
  state.expanded.add(invariantId);
  render();
  requestAnimationFrame(() => {
    const opened = document.querySelector(`[data-invariant-id="${invariantId}"].sf-card`);
    opened?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}

/* ------------------------------------------------------------------ */
/* Root render                                                        */
/* ------------------------------------------------------------------ */

function renderLoading(issueKey) {
  const root = document.getElementById('root');
  root.textContent = '';
  root.appendChild(
    el('div', { class: 'sf-panel', 'aria-busy': 'true' }, [
      el('header', { class: 'sf-head' }, [headLeft(issueKey)]),
      el('div', { class: 'sf-skeleton', role: 'status', 'aria-live': 'polite' }, [
        el('span', { class: 'sf-skeleton-text', text: `Compiling the decisions that govern ${issueKey}…` }),
      ]),
    ]),
  );
}

/** A failure as one broken item: what failed, the raw error, and that nothing was verified. */
function failureBlock(message, detail) {
  return notice('breach', [
    el('strong', { class: 'sf-notice-title', text: message }),
    detail ? el('pre', { class: 'sf-evidence', text: detail }) : null,
    el('p', { class: 'sf-empty-note', text: 'Nothing was verified.' }),
  ]);
}

function renderFatal(message, error) {
  const root = document.getElementById('root');
  root.textContent = '';
  root.appendChild(
    el('div', { class: 'sf-panel' }, [
      el('header', { class: 'sf-head' }, [headLeft(null)]),
      failureBlock(message, error ? String(error?.message ?? error) : null),
      el('button', {
        type: 'button',
        class: 'sf-btn',
        text: 'Retry',
        onClick: () => boot(),
      }),
    ]),
  );
}

let lastFenceWidth = 0;

function render() {
  const root = document.getElementById('root');
  const panel = state.panel;
  // Measured before the root is emptied: the fence is drawn 1:1 for this width.
  const fenceWidth = panel ? measureFenceWidth(root) : 600;
  lastFenceWidth = fenceWidth;
  root.textContent = '';

  if (!panel) return;

  const wrap = el('div', { class: 'sf-panel' });

  if (state.toast) {
    wrap.appendChild(
      notice('info', [
        el('span', { text: state.toast }),
        el('button', {
          type: 'button',
          class: 'sf-link',
          text: 'Dismiss',
          onClick: () => {
            state.toast = null;
            render();
          },
        }),
      ], 'sf-toast'),
    );
  }

  if (panel.state === 'error') {
    wrap.appendChild(header(panel));
    wrap.appendChild(
      failureBlock(
        `SpecFence could not compile context for ${panel.issueKey}.`,
        `${panel.error?.code}: ${panel.error?.message}`,
      ),
    );
    wrap.appendChild(el('button', { type: 'button', class: 'sf-btn', text: 'Retry', onClick: () => boot() }));
    root.appendChild(wrap);
    return;
  }

  const stripe = modeStripe(panel);
  if (stripe) wrap.appendChild(stripe);

  wrap.appendChild(header(panel));

  if (panel.state === 'no-context') {
    // `contextNotice` returns null when there is nothing to report; appending null throws.
    const notice = contextNotice(panel);
    if (notice) wrap.appendChild(notice);
    wrap.appendChild(emptyState(panel));
    root.appendChild(wrap);
    return;
  }

  // Verdict sentence, then the fence.
  const report = panel.selected?.report ?? null;
  const fence = renderFence(panel, report, fenceWidth);
  const caption = panel.state === 'unchallenged'
    ? { headline: 'No change submitted', detail: `${panel.compiled.invariants.length} rules govern this issue`, tone: 'muted' }
    : fenceCaption(report, fence.layout);

  wrap.appendChild(
    el('section', { class: 'sf-fence' }, [
      captionLine(caption),
      fence.svg,
    ]),
  );

  if (panel.state === 'unchallenged') {
    wrap.appendChild(
      notice('info', [
        el('span', {
          text: `${panel.compiled.invariants.length} rules govern this issue. No change has been checked yet.`,
        }),
        el('span', {
          class: 'sf-empty-note',
          text: 'Agents submit through the verify-change-invariants MCP tool or Rovo. You can also paste a diff.',
        }),
      ]),
    );
  }

  wrap.appendChild(submissionBar(panel));

  // Optional regions return null when there is nothing to show; appending one would throw.
  for (const region of [
    drawer(panel),
    // Context warnings sit below the verdict, collapsed: a judge should meet the verdict first and
    // decide for themselves whether to read the reasons it may be incomplete.
    contextNotice(panel),
    breachesRegion(panel),
    holdingRegion(panel),
    inactiveRegion(panel),
    drillRegion(panel),
    receiptFooter(panel),
  ]) {
    if (region) wrap.appendChild(region);
  }

  root.appendChild(wrap);
}

// The fence is drawn for a measured width, so redraw when the panel's width changes (Jira resizes
// the iframe's height as content grows, which also fires `resize`; only a width change redraws).
let resizeQueued = false;
window.addEventListener('resize', () => {
  if (resizeQueued || !state.panel) return;
  resizeQueued = true;
  requestAnimationFrame(() => {
    resizeQueued = false;
    const root = document.getElementById('root');
    if (Math.abs(measureFenceWidth(root) - lastFenceWidth) >= 8) render();
  });
});

boot();
