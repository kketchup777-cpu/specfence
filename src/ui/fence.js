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
  const postGap = narrow ? 9 : mid ? 12 : POST_GAP;
  const bayGap = narrow ? 18 : BAY_GAP;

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
  const widestLabel = labelled.reduce((max, label) => Math.max(max, label.length), 0);
  // 10px mono with 0.02em tracking is ~6.4px/char; half the label must fit to the left of the first post centre.
  const padLeft = Math.ceil((widestLabel * 6.4) / 2) + postWidth + 4;

  // First pass: place bays and posts horizontally so we can pack breach labels without collision.
  let cursor = padLeft;
  const prelimBays = ordered.map((bay, bayIndex) => {
    const x0 = cursor;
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
    cursor = bayRight + bayGap;

    return {
      bayIndex,
      key: bay.key,
      type: bay.type,
      label: bay.label,
      fullLabel: bay.fullLabel,
      x0,
      x1: bayRight,
      posts,
      rails: segments,
      breachCount: posts.filter((p) => p.snapped).length,
    };
  });

  // Pack breach labels across ALL bays into non-overlapping horizontal rows above the tallest post.
  const LABEL_CHAR_PX = 6.4;
  const LABEL_PAD_PX = 8;
  const LABEL_ROW_STEP = 14;
  const rowRightEdges = [];
  const packedLabels = [];
  let maxLabelRight = 0;

  for (const bay of prelimBays) {
    for (const post of bay.posts) {
      if (!post.snapped) continue;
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
  const labelHeight = labelRows === 0 ? 18 : Math.max(18, labelRows * LABEL_ROW_STEP + 10);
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

  return {
    width: totalWidth,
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
    return { dots: [], controls: [], ghosts: [], caption: null };
  }

  const postByInvariant = new Map(layout.posts.map((post) => [post.check.invariantId, post]));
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
        // Clear of the bay-label line (ground + 14) so the two never overlap.
        y: layout.groundY + 26 + depth * 11,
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
      y: layout.groundY + 26,
      clean: testCase.ok,
      falseAlarm: !testCase.ok,
      description: testCase.description,
    });
  }

  const violations = report.violations ?? 0;
  const caught = report.violationsDetected ?? 0;
  const trapCount = ghosts.length;
  const trapSilent = ghosts.every((ghost) => !ghost.fired);

  return {
    dots,
    controls,
    ghosts,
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
