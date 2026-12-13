/**
 * Panel and Fence Line tests — DESIGN.md §10 acceptance tests 1–6.
 *
 * The layout is a pure module (`src/ui/fence.js`) precisely so these assertions can exist: bay
 * grouping, post counts, rail gaps and drill dot placement are checked as data, not by reading
 * pixels. The headless render checks for horizontal overflow live in
 * `scripts/render-states.mjs`, which needs a browser and is therefore a separate gate.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { layoutFence, layoutDrill, fenceCaption, POST_HEIGHT } from '../src/ui/fence.js';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

/** The PAY-4 sample report from DESIGN.md §10.1, built by the real core rather than typed in. */
async function sampleReports() {
  const core = await import('../src/core/compiler');
  const verifier = await import('../src/core/verifier');
  const sabotage = await import('../src/core/sabotage');
  const diff = await import('../src/core/diff');
  const fixtures = await import('../fixtures/snapshot');

  const compiled = core.compileContext(fixtures.demoSnapshot, 'PAY-4');
  const draft = diff.parseUnifiedDiff(fixtures.badDiff, {
    issueKey: 'PAY-4',
    submittedAt: fixtures.demoSnapshot.now,
    checklist: fixtures.badProposal.checklist,
    approvals: fixtures.badProposal.approvals,
    linkedIssues: fixtures.badProposal.linkedIssues,
    artifacts: { rollbackPlan: fixtures.badProposal.artifacts.rollbackPlan },
  });
  const clean = diff.parseUnifiedDiff(fixtures.baselineDiff, {
    issueKey: 'PAY-4',
    submittedAt: fixtures.demoSnapshot.now,
    checklist: fixtures.baselineProposal.checklist,
    approvals: fixtures.baselineProposal.approvals,
    linkedIssues: fixtures.baselineProposal.linkedIssues,
    artifacts: { rollbackPlan: fixtures.baselineProposal.artifacts.rollbackPlan },
  });

  return {
    draft: verifier.verifyChange(compiled, draft, fixtures.demoSnapshot, { now: fixtures.demoSnapshot.now }),
    clean: verifier.verifyChange(compiled, clean, fixtures.demoSnapshot, { now: fixtures.demoSnapshot.now }),
    drill: sabotage.runSabotage(compiled, clean, fixtures.demoSnapshot, { now: fixtures.demoSnapshot.now }),
  };
}

/* ------------------------- DESIGN.md §10.1 ------------------------- */

test('the fence groups posts into bays by citation and marks exactly the breached posts', async () => {
  const { draft } = await sampleReports();
  const layout = layoutFence(draft.checks, { width: 640 });

  assert.equal(layout.posts.length, draft.checks.length);
  assert.equal(layout.counts.broken, 3, 'the draft breaches three rules');

  const brokenIds = layout.broken.map((p) => p.invariantId).sort();
  assert.deepEqual(brokenIds, ['INV-AUTH-01', 'INV-GOAL-01', 'INV-OWN-01']);

  /**
   * Rail geometry: a rail must never cross a snapped post, and a break must be *visible* — a
   * snapped post in the middle of a bay splits that bay's rail into two segments. A snapped post
   * on a bay edge legitimately produces one segment fewer, because there is nothing beyond it to
   * draw, so the assertion is "no overlap plus a gap on every side that has a neighbour".
   */
  for (const bay of layout.bays) {
    const snapped = bay.posts.filter((p) => p.snapped);
    if (snapped.length === 0) {
      assert.equal(bay.rails.length, 1, `${bay.label} has no break so it needs one rail`);
      continue;
    }
    for (const post of snapped) {
      for (const [start, end] of bay.rails) {
        const overlaps = post.x < end && post.x + post.width > start;
        assert.ok(!overlaps, `a rail crosses the snapped post ${post.invariantId}`);
      }
      // Any neighbouring post on the same side must be separated by a real gap.
      const left = bay.posts.filter((p) => p.x + p.width <= post.x);
      const right = bay.posts.filter((p) => p.x >= post.x + post.width);
      const covered = (x: number) => bay.rails.some(([a, b]) => x >= a && x <= b);
      if (left.length > 0) {
        const prev = left[left.length - 1];
        assert.ok(covered(prev.x), `the rail stops short of ${prev.invariantId} before a break`);
      }
      if (right.length > 0) {
        assert.ok(covered(right[0].x), `the rail does not resume after ${post.invariantId}`);
      }
    }
  }
});

test('bay order follows the design: pages, then goals, then teams', async () => {
  const { draft } = await sampleReports();
  const layout = layoutFence(draft.checks, { width: 640 });

  const types = layout.bays.map((b) => b.type);
  const order = types.map((t) => (t === 'confluence-page' ? 0 : t === 'twg-goal' ? 1 : t === 'twg-team' ? 2 : 3));
  assert.deepEqual(order, [...order].sort((a, b) => a - b), `unexpected bay order: ${types.join(', ')}`);

  assert.ok(layout.bays.some((b) => b.label === 'Goals'), 'goals collapse into one bay');
  assert.ok(layout.bays.some((b) => b.label === 'Teams'), 'teams collapse into one bay');
});

test('post height encodes severity', async () => {
  const { draft } = await sampleReports();
  const layout = layoutFence(draft.checks, { width: 640 });

  for (const post of layout.posts) {
    assert.equal(post.height, POST_HEIGHT[post.severity], `${post.invariantId} height`);
    assert.equal(post.bottom, layout.groundY, 'every post stands on the ground');
  }
  assert.ok(POST_HEIGHT.blocker > POST_HEIGHT.major && POST_HEIGHT.major > POST_HEIGHT.minor);
});

/* ------------------------- DESIGN.md §10.2 ------------------------- */

test('the compliant fix produces no broken posts and the intact caption', async () => {
  const { clean } = await sampleReports();
  const layout = layoutFence(clean.checks, { width: 640 });
  const caption = fenceCaption(clean, layout);

  assert.equal(layout.counts.broken, 0);
  assert.equal(caption.headline, 'Fence intact');
  assert.match(caption.detail, /of \d+ rules hold/);
  for (const bay of layout.bays) {
    assert.equal(bay.rails.length, 1, 'no breaks means one continuous rail pair per bay');
  }
});

test('the draft caption reports breaches and distinct sources', async () => {
  const { draft } = await sampleReports();
  const layout = layoutFence(draft.checks, { width: 640 });
  const caption = fenceCaption(draft, layout);

  assert.equal(caption.headline, '3 breaches');
  assert.match(caption.detail, /from 3 sources/);
  assert.equal(caption.tone, 'breach');
});

test('an unchallenged issue gets the muted caption, not a PASS', async () => {
  const caption = fenceCaption(null, { counts: { total: 13, broken: 0, sources: 0 } });
  assert.equal(caption.headline, 'No change submitted');
  assert.match(caption.detail, /13 rules govern/);
});

/* ------------------------- DESIGN.md §10.3 ------------------------- */

test('drill dots stack under the post each violation targets', async () => {
  const { clean, drill } = await sampleReports();
  const layout = layoutFence(clean.checks, { width: 640 });
  const placed = layoutDrill(drill, layout);

  assert.equal(placed.dots.length, drill.violations, 'one dot per injected violation');

  const perPost = new Map();
  for (const testCase of drill.cases.filter((c) => c.kind === 'violation')) {
    perPost.set(testCase.targetInvariantId, (perPost.get(testCase.targetInvariantId) ?? 0) + 1);
  }
  const placedPerPost = new Map();
  for (const dot of placed.dots) {
    placedPerPost.set(dot.invariantId, (placedPerPost.get(dot.invariantId) ?? 0) + 1);
  }
  assert.deepEqual([...placedPerPost.entries()].sort(), [...perPost.entries()].sort());

  // Every dot aligns with its post's x centre.
  for (const dot of placed.dots) {
    const post = layout.posts.find((p) => p.check.invariantId === dot.invariantId);
    assert.ok(post, `dot targets an unknown post: ${dot.invariantId}`);
    assert.equal(dot.x, post.x + post.width / 2);
    assert.ok(dot.y > layout.groundY, 'dots sit under the ground line');
  }
});

test('controls and the retired-rule ghost are placed in their own bays', async () => {
  const { clean, drill } = await sampleReports();
  const layout = layoutFence(clean.checks, { width: 640 });
  const placed = layoutDrill(drill, layout);

  const controlCases = drill.cases.filter((c) => c.kind === 'control');
  assert.equal(placed.controls.length, controlCases.length);
  assert.ok(placed.controls.every((c) => c.clean), 'controls must be clean');

  const traps = drill.cases.filter((c) => c.kind === 'superseded-trap');
  assert.equal(placed.ghosts.length, traps.length);
  assert.ok(placed.ghosts.every((g) => !g.fired), 'the retired rule must stay silent');

  // Ghost posts sit to the right of every real bay.
  const lastBayRight = Math.max(...layout.bays.map((b) => b.x1));
  for (const ghost of placed.ghosts) {
    assert.ok(ghost.x > lastBayRight, 'a ghost post must not overlap a live bay');
  }
});

test('the drill caption counts come from the report, never typed in', async () => {
  const { clean, drill } = await sampleReports();
  const layout = layoutFence(clean.checks, { width: 640 });
  const placed = layoutDrill(drill, layout);

  assert.equal(placed.caption.headline, `${drill.violationsDetected} of ${drill.violations} caught`);
  assert.match(placed.caption.detail, new RegExp(`${drill.controlsClean}/${drill.controls} controls clean`));
  assert.match(placed.caption.detail, /retired rule silent/);
});

/* ------------------------- DESIGN.md §10.4 ------------------------- */

test('the drill code path contains no setTimeout and no precomputed replay', () => {
  const panel = readFileSync(join(repoRoot, 'src', 'ui', 'app.js'), 'utf8');
  const fence = readFileSync(join(repoRoot, 'src', 'ui', 'fence.js'), 'utf8');

  // The only setTimeout allowed is the flash hint, which is not the drill.
  const drillRegion = panel.slice(panel.indexOf('async function runDrill'), panel.indexOf('function revealRule'));
  assert.ok(!drillRegion.includes('setTimeout'), 'the drill must wait on the resolver, not a timer');
  assert.match(drillRegion, /invoke\('runDrill'/, 'the drill must call the resolver');

  assert.ok(!fence.includes('setTimeout'), 'layout must be synchronous and pure');
});

/* ------------------------- DESIGN.md §10.6 ------------------------- */

test('every colour is an --sf-* variable mapped to a design token, with no OS theme switch', () => {
  const css = readFileSync(join(repoRoot, 'src', 'ui', 'app.css'), 'utf8');
  const body = css.slice(css.indexOf('* {'));

  // A comment may mention the removal; an actual rule would be the defect.
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(
    !/@media[^{]*prefers-color-scheme/.test(withoutComments),
    'the panel must follow Jira, not the OS',
  );

  // Every declaration that sets a colour must reference a variable, not a raw hex.
  const colourDecls = [...body.matchAll(/^\s*(color|background|border(?:-\w+)?|fill|stroke)\s*:\s*([^;]+);/gm)];
  const offenders = colourDecls.filter(
    ([, prop, value]) =>
      /#[0-9a-f]{3,8}\b/i.test(value) && !value.includes('var(--sf-') && !value.includes('var(--ds-'),
  );
  assert.deepEqual(offenders.map(([full]) => full.trim()), [], 'raw colours outside the token layer');

  // The token layer itself must map every --sf-* colour to a --ds-* token with a fallback.
  for (const name of ['--sf-text', '--sf-muted', '--sf-surface', '--sf-border', '--sf-breach', '--sf-pass', '--sf-focus']) {
    const decl = new RegExp(`${name}:\\s*var\\(--ds-[a-z-]+,\\s*[^)]+\\)`).test(css);
    assert.ok(decl, `${name} must map to a --ds-* token with a fallback`);
  }
});

test('the panel never scrolls horizontally: only the fence container may', () => {
  const css = readFileSync(join(repoRoot, 'src', 'ui', 'app.css'), 'utf8');
  assert.match(css, /html,\s*\nbody\s*\{[^}]*overflow-x:\s*hidden/);
  assert.match(css, /\.sf-panel\s*\{[^}]*overflow-x:\s*hidden/);
  assert.match(css, /\.sf-fence-svg\s*\{[^}]*overflow-x:\s*auto/);
  // Evidence must wrap rather than extend the page.
  assert.match(css, /\.sf-evidence\s*\{[^}]*overflow-wrap:\s*anywhere/);
});

test('the UI references no external asset', () => {
  // `http://www.w3.org/2000/svg` is the XML namespace identifier, not a request. Everything
  // else that looks like a URL would be real egress from the panel.
  const allowed = [/http:\/\/www\.w3\.org\/2000\/svg/g];
  for (const file of ['app.css', 'index.html', 'fence.js', 'app.js', 'byline.js']) {
    let source = readFileSync(join(repoRoot, 'src', 'ui', file), 'utf8');
    for (const pattern of allowed) source = source.replace(pattern, '');
    for (const forbidden of ['http://', 'https://cdn', '//unpkg', 'fonts.googleapis']) {
      assert.ok(!source.includes(forbidden), `${file} references ${forbidden}`);
    }
  }
});

test('the panel ships system fonts only', () => {
  const css = readFileSync(join(repoRoot, 'src', 'ui', 'app.css'), 'utf8');
  assert.ok(!css.includes('@import'), 'no imported stylesheet');
  assert.ok(!/@font-face/.test(css), 'no web font');
  assert.match(css, /-apple-system|system-ui/);
});

test('the byline asset exists so the manifest resource resolves', () => {
  assert.ok(existsSync(join(repoRoot, 'build', 'byline', 'app.js')), 'run `npm run build:ui`');
  assert.ok(existsSync(join(repoRoot, 'build', 'byline', 'index.html')));
});

test('the byline sits on the popup overlay surface, not the page surface (dark mode)', () => {
  const html = readFileSync(join(repoRoot, 'build', 'byline', 'index.html'), 'utf8');
  const css = readFileSync(join(repoRoot, 'build', 'byline', 'app.css'), 'utf8');
  assert.match(html, /<body class="sf-byline-doc">/);
  assert.match(css, /body\.sf-byline-doc\s*\{\s*background:\s*var\(--ds-surface-overlay,\s*#ffffff\)/);
});

test('the fence renders inside the container at narrow widths without overflow', async () => {
  const { draft } = await sampleReports();
  const wide = layoutFence(draft.checks, { width: 760 });
  const narrow = layoutFence(draft.checks, { width: 390 });

  // Narrow layouts pack tighter so more rules fit before the container needs its own scroll.
  assert.ok(narrow.posts[0].width < wide.posts[0].width, 'posts shrink at narrow widths');
  assert.ok(narrow.width < wide.width, 'the narrow fence must be smaller, not larger');

  // Breach labels shorten to the numeric suffix so they cannot collide.
  const narrowLabel = narrow.broken[0].label;
  assert.ok(!narrowLabel.startsWith('INV-'), `narrow labels drop the prefix, got ${narrowLabel}`);
});

test('bay labels never overlap on a row and stay inside the drawing, at 262px too', async () => {
  const { draft, clean } = await sampleReports();
  // 246 is the fence width inside Jira's 262px issue-panel iframe (8px panel padding each side).
  for (const report of [draft, clean]) {
    for (const width of [246, 390, 736]) {
      const layout = layoutFence(report.checks, { width });
      assert.equal(layout.bayLabels.length, layout.bays.length, 'one label per bay');
      const right = Math.max(layout.width, width);
      for (const label of layout.bayLabels) {
        assert.ok(label.x >= 0 && label.x + label.width <= right, `${label.text} leaves the drawing at ${width}px`);
        assert.ok(label.y > layout.groundY, `${label.text} must sit under the ground line`);
      }
      for (let i = 0; i < layout.bayLabels.length; i++) {
        for (let j = i + 1; j < layout.bayLabels.length; j++) {
          const a = layout.bayLabels[i];
          const b = layout.bayLabels[j];
          if (a.row !== b.row) continue;
          assert.ok(a.x + a.width <= b.x || b.x + b.width <= a.x, `${a.text} and ${b.text} overlap at ${width}px`);
        }
      }
      // The sample fits a 262px panel without the fence container scrolling.
      if (width === 246) assert.ok(layout.width <= width, `the fence needs ${layout.width}px of ${width}px`);
    }
  }
});

test('at 262px the self-test keeps every drill mark inside the panel', async () => {
  const { clean, drill } = await sampleReports();
  const layout = layoutFence(clean.checks, { width: 246 });
  const placed = layoutDrill(drill, layout);

  assert.ok(placed.lane, 'controls and the retired post move to a lane under the dots');
  const marks = [
    ...placed.dots.map((d) => d.x + 4),
    ...placed.controls.map((c) => c.x + 9),
    ...placed.ghosts.map((g) => g.x + g.width),
    placed.labels.controls ? placed.labels.controls.x + 'controls'.length * 7.2 : 0,
    placed.labels.retired ? placed.labels.retired.x + 'retired'.length * 7.2 : 0,
  ];
  assert.ok(Math.max(...marks) <= 246, `a drill mark reaches ${Math.max(...marks)}px of 246px`);
  const deepestDot = Math.max(...placed.dots.map((d) => d.y));
  for (const control of placed.controls) assert.ok(control.y > deepestDot, 'the lane sits under the dots');
  assert.ok(placed.ghosts.every((g) => !g.fired), 'the retired rule must stay silent');
});

test('dense multi-bay breach labels never overlap or clip out of bounds', () => {
  const checks = [
    { invariantId: 'INV-AUTH-01', severity: 'blocker', verdict: 'fail', title: 'r1', citation: { type: 'confluence-page', id: 'p1', title: 'ADR-AUTH-03: Auth', detail: 'v1' } },
    { invariantId: 'INV-AUTH-02', severity: 'blocker', verdict: 'fail', title: 'r2', citation: { type: 'confluence-page', id: 'p1', title: 'ADR-AUTH-03: Auth', detail: 'v1' } },
    { invariantId: 'INV-AUTH-03', severity: 'blocker', verdict: 'fail', title: 'r3', citation: { type: 'confluence-page', id: 'p1', title: 'ADR-AUTH-03: Auth', detail: 'v1' } },
    { invariantId: 'INV-CHECK-01', severity: 'major', verdict: 'fail', title: 'r4', citation: { type: 'confluence-page', id: 'p1', title: 'ADR-AUTH-03: Auth', detail: 'v1' } },
    { invariantId: 'INV-CHECK-02', severity: 'major', verdict: 'fail', title: 'r5', citation: { type: 'confluence-page', id: 'p1', title: 'ADR-AUTH-03: Auth', detail: 'v1' } },
    { invariantId: 'INV-DATA-01', severity: 'blocker', verdict: 'fail', title: 'r6', citation: { type: 'confluence-page', id: 'p2', title: 'ADR-DATA-02: Data', detail: 'v1' } },
    { invariantId: 'INV-DATA-02', severity: 'blocker', verdict: 'fail', title: 'r7', citation: { type: 'confluence-page', id: 'p2', title: 'ADR-DATA-02: Data', detail: 'v1' } },
    { invariantId: 'INV-DATA-03', severity: 'major', verdict: 'fail', title: 'r8', citation: { type: 'confluence-page', id: 'p2', title: 'ADR-DATA-02: Data', detail: 'v1' } },
    { invariantId: 'INV-LINK-01', severity: 'blocker', verdict: 'fail', title: 'r9', citation: { type: 'jira-issue', id: 'PAY-3', title: 'PAY-3: Rotate keys', detail: '' } },
  ];

  for (const width of [640, 480, 390]) {
    const layout = layoutFence(checks, { width });
    assert.equal(layout.breachLabels.length, 9);
    for (const bl of layout.breachLabels) {
      assert.ok(bl.left >= 0, `label ${bl.label} clips left at width=${width}: ${bl.left}`);
      assert.ok(bl.right <= layout.width, `label ${bl.label} clips right at width=${width}: ${bl.right} > ${layout.width}`);
      assert.ok(bl.y >= 10, `label ${bl.label} clips top at width=${width}: y=${bl.y}`);
      assert.ok(bl.y < layout.groundY - POST_HEIGHT.blocker, `label ${bl.label} collides with blocker post`);
    }
    for (let i = 0; i < layout.breachLabels.length; i++) {
      for (let j = i + 1; j < layout.breachLabels.length; j++) {
        const a = layout.breachLabels[i];
        const b = layout.breachLabels[j];
        if (a.row !== b.row) continue;
        assert.ok(
          a.right <= b.left || b.right <= a.left,
          `labels ${a.label} and ${b.label} overlap on row ${a.row} at width=${width}`,
        );
      }
    }
  }
});

test('the panel draws no floating rule ids: breachLabels:false keeps posts, bays and counts, drops the labels', async () => {
  const { draft } = await sampleReports();
  for (const width of [760, 390, 262]) {
    const plain = layoutFence(draft.checks, { width, breachLabels: false });
    const labelled = layoutFence(draft.checks, { width });
    assert.equal(plain.breachLabels.length, 0);
    assert.deepEqual(plain.counts, labelled.counts);
    assert.equal(plain.posts.length, labelled.posts.length);
    assert.equal(plain.broken.length, labelled.broken.length);
    assert.deepEqual(plain.bayLabels.map((b) => b.text), labelled.bayLabels.map((b) => b.text));
    // Without label rows above the posts, the drawing is no taller than the labelled one.
    assert.ok(plain.groundY <= labelled.groundY, `groundY ${plain.groundY} > ${labelled.groundY} at width=${width}`);
  }
  const app = readFileSync(join(repoRoot, 'src', 'ui', 'app.js'), 'utf8');
  assert.match(app, /breachLabels: false/);
});
