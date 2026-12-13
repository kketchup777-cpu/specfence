/**
 * Fence Line layout — a pure function, so it is testable without a browser.
 *
 * DESIGN.md §1: every compiled invariant is a fence post, every failing one is a snapped post
 * with the rails broken on both sides. This module owns the geometry and the grouping; the
 * renderer only draws what it returns.
 *
 * Kept free of DOM access on purpose: `tests/ui.fence.test.ts` asserts the exact bays, post
 * counts and rail gaps from DESIGN.md §10.1–10.3 against this, and a DOM-coupled layout would
 * make those assertions untestable.
 */

/** Post height by severity (DESIGN.md §1.1). */
export const POST_HEIGHT = { blocker: 44, major: 36, minor: 28 };
export const POST_WIDTH = 8;
export const POST_GAP = 14;
export const BAY_GAP = 28;
export const RAIL_TOP = 0.3;
export const RAIL_BOTTOM = 0.62;
export const RAIL_BREAK = 5;

/**
 * Label metrics. Every label in the drawing is drawn at 12px and the SVG is drawn 1:1 (the panel
 * measures its real width first), so these estimates are what keeps labels from colliding.
 *   rule ids: 12px monospace, 0.6em advance, rounded up.
 *   bay labels: 12px system sans with mostly capitals and digits, a conservative average.
 */
export const LABEL_CHAR_PX = 7.3;
export const LABEL_ROW_STEP = 16;
export const BAY_LABEL_CHAR_PX = 6.9;
export const BAY_LABEL_ROW_STEP = 16;
const BAY_LABEL_GAP = 8;
const LABEL_PAD_PX = 8;

const bayLabelWidth = (text) => Math.ceil(String(text).length * BAY_LABEL_CHAR_PX);

/** Bay order: Confluence pages, then goals, then teams, then Jira, then policy. */
const BAY_ORDER = { 'confluence-page': 0, 'twg-goal': 1, 'twg-team': 2, 'jira-issue': 3, policy: 4 };

/**
 * Short bay label: `ADR-AUTH-03 · v7`.
 * Takes the citation title up to the first colon and the version out of `detail`.
 */
export function bayLabel(citation) {
  const short = String(citation.title ?? citation.id ?? '').split(':')[0].trim();
  const version = /v(\d+)/.exec(String(citation.detail ?? ''));
  return version ? `${short} · v${version[1]}` : short;
}

/**
 * Narrow bay label: `AUTH-03` for an ADR page, the issue key for a Jira bay.
 * In a 262px panel the full `ADR-AUTH-03 · v7` is wider than its bay; the full label stays in the
 * SVG <title> and in every breach row's source line.
 */
export function shortBayLabel(citation, label) {
  if (citation?.type === 'jira-issue' && citation.id) return String(citation.id);
  if (citation?.type === 'confluence-page') return String(label).split(' · ')[0].replace(/^ADR-/, '');
  return label;
}

/**
 * Places one label per bay under the ground line, left-aligned to the bay, moving a label to a
 * second row only when it would run into its neighbour, and never past the drawing's right edge.
 */
function packBayLabels(bays, groundY, maxRight, narrow) {
  const rowRight = [];
  return bays.map((bay) => {
    let text = narrow ? bay.shortLabel : bay.label;
    let width = bayLabelWidth(text);
    if (width > maxRight) {
      const chars = Math.max(4, Math.floor(maxRight / BAY_LABEL_CHAR_PX) - 1);
      text = `${text.slice(0, chars).trimEnd()}…`;
      width = bayLabelWidth(text);
    }
    const x = bay.x0 + width > maxRight ? Math.max(0, maxRight - width) : bay.x0;
    let row = 0;
    while (row < rowRight.length && x < rowRight[row] + BAY_LABEL_GAP) row += 1;
    rowRight[row] = x + width;
    return {
      key: bay.key,
      text,
      full: bay.fullLabel || bay.label,
      x,
      y: groundY + 16 + row * BAY_LABEL_ROW_STEP,
      row,
      width,
    };
  });
}

function bayKeyOf(check) {
  const type = check.citation?.type ?? 'policy';
  // Goals and teams each collapse into a single bay.
  if (type === 'twg-goal') return 'bay:goals';
  if (type === 'twg-team') return 'bay:teams';
  if (type === 'policy') return 'bay:policy';
  return `bay:${type}:${check.citation?.id ?? 'unknown'}`;
}

/**
 * Groups checks into bays and assigns geometry.
 *
 * @param {Array} checks report.checks
 * @param {{ width?: number }} options available width in CSS px
 */
export function layoutFence(checks, options = {}) {
  const width = options.width ?? 640;
  // The panel passes `breachLabels: false`: the breach rows under the drawing already name every
  // broken rule as a chip, so the drawing carries no floating mono ids (design review, Dec 13).
  const withBreachLabels = options.breachLabels !== false;
  const bays = new Map();

  for (const check of checks ?? []) {
    const key = bayKeyOf(check);
    if (!bays.has(key)) {
      bays.set(key, {
        key,
        type: check.citation?.type ?? 'policy',
        citation: check.citation,
        label: check.citation?.type === 'twg-goal'
          ? 'Goals'
          : check.citation?.type === 'twg-team'
            ? 'Teams'
            : check.citation?.type === 'policy'
              ? 'Policy'
              : bayLabel(check.citation ?? {}),
        fullLabel: check.citation?.title ?? '',
        posts: [],
      });
    }
    bays.get(key).posts.push(check);
  }

  const ordered = [...bays.values()].sort((a, b) => {
    const ao = BAY_ORDER[a.type] ?? 9;
    const bo = BAY_ORDER[b.type] ?? 9;
    if (ao !== bo) return ao - bo;
    return a.label < b.label ? -1 : a.label > b.label ? 1 : 0;
  });

  // Narrow layouts need tighter geometry (DESIGN.md §6).
  const narrow = width < 480;
  const mid = width >= 480 && width < 720;
  const postWidth = narrow ? 6 : POST_WIDTH;
  const postGap = narrow ? 7 : mid ? 12 : POST_GAP;
  const bayGap = narrow ? 14 : BAY_GAP;

  /**
   * Left inset.
   *
   * A breach label is centred on its post, so a failed post at x=0 would have its label clipped
   * by the SVG viewBox — visible as `UTH-01` instead of `AUTH-01` at phone width. The inset is
   * sized from the widest label that actually has to be drawn, which keeps wide layouts tight
   * and narrow layouts correct.
   */
  const labelled = [...bays.values()]
    .flatMap((bay) => bay.posts)
    .filter((check) => check.verdict === 'fail')
    .map((check) => (narrow ? String(check.invariantId).replace(/^INV-/, '') : check.invariantId));
  const widestLabel = withBreachLabels ? labelled.reduce((max, label) => Math.max(max, label.length), 0) : 0;
  // Half the widest 12px mono label must fit to the left of the first post centre.
  const padLeft = withBreachLabels ? Math.ceil((widestLabel * LABEL_CHAR_PX) / 2) + postWidth + 4 : 2;

  /**
   * First pass: place bays and posts horizontally so we can pack breach labels without collision.
   *
   * `spread` gives a bay at least the width of its own label, so `Goals` and `Teams` (two posts
   * each, narrower than their words) do not push each other's label onto a second row. It is used
   * only when the drawing still fits the panel; otherwise the compact geometry wins and the label
   * packer takes a second row.
   */
  const placeBays = (spread) => {
    let cursor = padLeft;
    const placed = ordered.map((bay, bayIndex) => {
      const x0 = cursor;
      const shortLabel = shortBayLabel(bay.citation, bay.label);
      const posts = bay.posts.map((check, i) => {
        const height = POST_HEIGHT[check.severity] ?? POST_HEIGHT.major;
        const x = x0 + i * (postWidth + postGap);
        return {
          check,
          x,
          width: postWidth,
          height,
          verdict: check.verdict,
          snapped: check.verdict === 'fail',
          severity: check.severity,
          invariantId: check.invariantId,
          label: narrow ? String(check.invariantId).replace(/^INV-/, '') : check.invariantId,
          ariaLabel: `${check.invariantId}, ${check.severity}, ${check.verdict}s. ${check.title}. Source: ${
            String(check.citation?.title ?? '').split(':')[0]
          }.`,
        };
      });

      const first = posts[0];
      const last = posts[posts.length - 1];
      const railStart = first.x;
      const railEnd = last.x + postWidth;

      const segments = [];
      let segmentStart = railStart;
      for (const post of posts) {
        if (!post.snapped) continue;
        if (post.x - RAIL_BREAK > segmentStart) {
          segments.push([segmentStart, post.x - RAIL_BREAK]);
        }
        segmentStart = Math.max(segmentStart, post.x + postWidth + RAIL_BREAK);
      }
      if (railEnd > segmentStart) segments.push([segmentStart, railEnd]);

      const bayRight = railEnd;
      const labelRight = x0 + bayLabelWidth(narrow ? shortLabel : bay.label);
      cursor = spread ? Math.max(bayRight + bayGap, labelRight + BAY_LABEL_GAP) : bayRight + bayGap;

      return {
        bayIndex,
        key: bay.key,
        type: bay.type,
        label: bay.label,
        shortLabel,
        fullLabel: bay.fullLabel,
        x0,
        x1: bayRight,
        labelRight,
        posts,
        rails: segments,
        breachCount: posts.filter((p) => p.snapped).length,
      };
    });
    // Right-most ink: a post, a bay label, or half a breach label past its post.
    const right = Math.max(
      0,
      ...placed.map((bay) => Math.max(bay.x1, bay.labelRight)),
      ...placed.flatMap((bay) =>
        bay.posts
          .filter((post) => post.snapped && withBreachLabels)
          .map((post) => post.x + post.width / 2 + (post.label.length * LABEL_CHAR_PX + LABEL_PAD_PX) / 2 + 6),
      ),
    );
    return { placed, cursor, right };
  };

  const compact = placeBays(false);
  const spreadOut = placeBays(true);
  const chosen = spreadOut.right + 2 <= width ? spreadOut : compact;
  const prelimBays = chosen.placed;
  const cursor = chosen.cursor;

  // Pack breach labels across ALL bays into non-overlapping horizontal rows above the tallest post.
  const rowRightEdges = [];
  const packedLabels = [];
  let maxLabelRight = 0;

  for (const bay of prelimBays) {
    for (const post of bay.posts) {
      if (!post.snapped || !withBreachLabels) continue;
      const cx = post.x + post.width / 2;
      const boxW = Math.ceil(post.label.length * LABEL_CHAR_PX) + LABEL_PAD_PX;
      const left = cx - boxW / 2;
      const right = cx + boxW / 2;
      let row = 0;
      while (row < rowRightEdges.length && left < rowRightEdges[row] + 6) {
        row += 1;
      }
      rowRightEdges[row] = right;
      if (right > maxLabelRight) maxLabelRight = right;
      packedLabels.push({
        invariantId: post.invariantId,
        label: post.label,
        x: cx,
        row,
        left,
        right,
        post,
      });
    }
  }

  const labelRows = rowRightEdges.length;
  const labelHeight = !withBreachLabels ? 10 : labelRows === 0 ? 18 : Math.max(18, labelRows * LABEL_ROW_STEP + 12);
  const groundY = labelHeight + POST_HEIGHT.blocker + 8;

  const laidOutBays = prelimBays.map((bay) => ({
    ...bay,
    posts: bay.posts.map((post) => ({
      ...post,
      // Posts stand on the ground: a shorter post is shorter, not raised.
      top: groundY - post.height,
      bottom: groundY,
    })),
  }));

  const breachLabels = packedLabels.map((item) => ({
    invariantId: item.invariantId,
    label: item.label,
    x: item.x,
    y: groundY - POST_HEIGHT.blocker - 7 - item.row * LABEL_ROW_STEP,
    row: item.row,
    postTop: groundY - item.post.height,
    left: item.left,
    right: item.right,
  }));

  const totalWidth = Math.max(0, cursor - bayGap, Math.ceil(maxLabelRight) + 6);
  const broken = laidOutBays.flatMap((bay) => bay.posts.filter((p) => p.snapped));
  const bayLabels = packBayLabels(laidOutBays, groundY, Math.max(totalWidth, width), narrow);
  const bayLabelRows = bayLabels.reduce((max, label) => Math.max(max, label.row + 1), 0);

  return {
    width: totalWidth,
    narrow,
    bayLabels,
    bayLabelRows,
    // Bottom of the last bay-label row, so the drill can stack its dots below it.
    labelsBottom: groundY + 16 + Math.max(0, bayLabelRows - 1) * BAY_LABEL_ROW_STEP + 4,
    padLeft,
    availableWidth: width,
    overflow: totalWidth > width,
    groundY,
    labelHeight,
    bays: laidOutBays,
    posts: laidOutBays.flatMap((bay) => bay.posts),
    broken,
    breachLabels,
    counts: {
      total: (checks ?? []).length,
      broken: broken.length,
      sources: new Set(broken.map((p) => bayKeyOf(p.check))).size,
    },
  };
}

/**
 * Caption copy (DESIGN.md §8, exact strings).
 */
export function fenceCaption(report, layout) {
  const total = layout.counts.total;
  const broken = layout.counts.broken;
  const sources = layout.counts.sources;
  const warns = (report?.checks ?? []).filter((c) => c.verdict === 'warn').length;
  const hold = (report?.checks ?? []).filter((c) => c.verdict === 'pass').length;

  if (!report) {
    return { headline: 'No change submitted', detail: `${total} rule${total === 1 ? '' : 's'} govern this issue`, tone: 'muted' };
  }
  if (report.verdict === 'FAIL') {
    return {
      headline: `${broken} breach${broken === 1 ? '' : 'es'}`,
      detail: `from ${sources} source${sources === 1 ? '' : 's'} · ${total} rules`,
      tone: 'breach',
    };
  }
  if (report.verdict === 'WARN') {
    return {
      headline: `${warns} rule${warns === 1 ? '' : 's'} unverified`,
      detail: `${hold} hold · ${total} rules`,
      tone: 'warn',
    };
  }
  return { headline: 'Fence intact', detail: `${total} of ${total} rules hold`, tone: 'pass' };
}

/**
 * Breach Drill layout (DESIGN.md §1.3): one dot per injected violation, stacked under the
 * post whose invariant it targeted; control rings in their own bay at the right end; a ghost
 * post for each retired rule.
 */
export function layoutDrill(report, layout) {
  if (!report || !Array.isArray(report.cases)) {
    return { dots: [], controls: [], ghosts: [], labels: { controls: null, retired: null }, lane: false, caption: null };
  }

  const postByInvariant = new Map(layout.posts.map((post) => [post.check.invariantId, post]));
  // Dots start under the bay labels; one label row is the common case (ground + 26, as before).
  const dotTop = (layout.labelsBottom ?? layout.groundY + 20) + 6;
  const stacks = new Map();
  const dots = [];
  const controls = [];
  const ghosts = [];

  for (const testCase of report.cases) {
    if (testCase.kind === 'violation') {
      const post = postByInvariant.get(testCase.targetInvariantId);
      if (!post) continue;
      const depth = stacks.get(post.check.invariantId) ?? 0;
      stacks.set(post.check.invariantId, depth + 1);
      dots.push({
        caseId: testCase.id,
        invariantId: testCase.targetInvariantId,
        x: post.x + post.width / 2,
        // Clear of the bay-label rows so the two never overlap.
        y: dotTop + depth * 11,
        caught: Boolean(testCase.detected),
        missed: !testCase.detected,
        description: testCase.description,
      });
      continue;
    }

    if (testCase.kind === 'superseded-trap') {
      // Ghost posts sit after every live bay and after the controls bay, so they cannot be
      // mistaken for a rule that still governs the issue.
      const rightEdge = Math.max(0, ...layout.bays.map((bay) => bay.x1));
      const x = rightEdge + 34 + ghosts.length * 14;
      ghosts.push({
        caseId: testCase.id,
        invariantId: testCase.targetInvariantId,
        x,
        y: layout.groundY,
        height: POST_HEIGHT.major,
        width: POST_WIDTH,
        fired: testCase.actualVerdict === 'FAIL',
        description: testCase.description,
      });
      continue;
    }

    // Controls live in their own bay at the right end.
    const lastBay = layout.bays[layout.bays.length - 1];
    const baseX = (lastBay ? lastBay.x1 : 0) + 28 + controls.length * 18;
    controls.push({
      caseId: testCase.id,
      x: baseX,
      y: dotTop,
      clean: testCase.ok,
      falseAlarm: !testCase.ok,
      description: testCase.description,
    });
  }

  // Cases arrive in any order, so the ghosts are moved past the controls bay once its width is
  // known; otherwise a ghost and a control ring could share an x and read as one mark.
  if (controls.length > 0) {
    const controlsRight = Math.max(...controls.map((control) => control.x)) + 8;
    ghosts.forEach((ghost, index) => {
      ghost.x = Math.max(ghost.x, controlsRight + 20 + index * 14);
    });
  }

  // Word labels for the two extra marks. By default: `controls` under the rings, `retired` over
  // the ghost post.
  const WORD_PX = 7.2;
  const labels = {
    controls: controls.length > 0 ? { x: controls[0].x - 2, y: dotTop + 20 } : null,
    retired: ghosts.length > 0 ? { x: ghosts[0].x - 2, y: ghosts[0].y - ghosts[0].height - 6 } : null,
  };

  /**
   * Narrow panels (262px in Jira) have no room right of the last bay. There the rings and the
   * ghost move to one lane under the dot stacks, each followed by its word, so the self-test never
   * makes the fence scroll sideways. They stay outside every bay, so neither reads as a live rule.
   */
  const rightmost = Math.max(
    0,
    ...controls.map((control) => control.x + 9),
    ...ghosts.map((ghost) => ghost.x + 'retired'.length * WORD_PX),
  );
  let lane = false;
  if (layout.narrow && layout.availableWidth && rightmost > layout.availableWidth) {
    lane = true;
    const laneY = Math.max(dotTop, ...dots.map((dot) => dot.y)) + 22;
    let x = (layout.bays[0]?.x0 ?? 0) + 4;
    controls.forEach((control, index) => {
      control.x = x + index * 14;
      control.y = laneY;
    });
    if (controls.length > 0) {
      // The ring is drawn at x + 4 with r 4, so the word starts 6px clear of it.
      x = controls[controls.length - 1].x + 14;
      labels.controls = { x, y: laneY + 4 };
      x += 'controls'.length * WORD_PX + 16;
    }
    ghosts.forEach((ghost, index) => {
      ghost.x = x + index * 12;
      ghost.height = 20;
      ghost.y = laneY + 10;
    });
    if (ghosts.length > 0) {
      labels.retired = { x: ghosts[ghosts.length - 1].x + POST_WIDTH + 6, y: laneY + 4 };
    }
  }

  const violations = report.violations ?? 0;
  const caught = report.violationsDetected ?? 0;
  const trapCount = ghosts.length;
  const trapSilent = ghosts.every((ghost) => !ghost.fired);

  return {
    dots,
    controls,
    ghosts,
    labels,
    lane,
    caption: {
      headline: `${caught} of ${violations} caught`,
      detail:
        `${report.falsePasses?.length ?? 0} false passes · ${report.controlsClean ?? 0}/${report.controls ?? 0} controls clean` +
        (trapCount > 0 ? (trapSilent ? ' · retired rule silent' : ' · RETIRED RULE FIRED') : '') +
        (report.uncoveredRuleIds?.length
          ? ` · ${report.uncoveredRuleIds.length} rule${report.uncoveredRuleIds.length === 1 ? '' : 's'} asserted, not proven`
          : ''),
      tone: report.passed ? 'pass' : 'breach',
    },
  };
}
