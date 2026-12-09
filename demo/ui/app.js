// src/ui/demo-bridge.js
async function invoke(key, payload = {}) {
  const forcedState = new URLSearchParams(globalThis.location?.search ?? "").get("state");
  const body = { ...payload ?? {} };
  if (key === "getPanel" && forcedState) body.__state = forcedState;
  const res = await fetch(`/__resolver/${key}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(`resolver ${key} failed: ${res.status}`);
  return res.json();
}
var view = {
  async getContext() {
    const params = new URLSearchParams(globalThis.location?.search ?? "");
    return {
      extension: {
        issue: { key: params.get("issue") ?? "PAY-4" },
        content: { id: params.get("page") ?? null }
      },
      cloudId: "demo"
    };
  },
  theme: {
    // The demo page supplies its own light/dark switch; nothing to enable.
    async enable() {
    }
  }
};
var router = {
  open(url) {
    if (globalThis.location) globalThis.location.hash = `page:${url}`;
  }
};

// src/ui/fence.js
var POST_HEIGHT = { blocker: 44, major: 36, minor: 28 };
var POST_WIDTH = 8;
var POST_GAP = 14;
var BAY_GAP = 28;
var RAIL_BREAK = 5;
var BAY_ORDER = { "confluence-page": 0, "twg-goal": 1, "twg-team": 2, "jira-issue": 3, policy: 4 };
function bayLabel(citation) {
  const short2 = String(citation.title ?? citation.id ?? "").split(":")[0].trim();
  const version = /v(\d+)/.exec(String(citation.detail ?? ""));
  return version ? `${short2} \xB7 v${version[1]}` : short2;
}
function bayKeyOf(check) {
  const type = check.citation?.type ?? "policy";
  if (type === "twg-goal") return "bay:goals";
  if (type === "twg-team") return "bay:teams";
  if (type === "policy") return "bay:policy";
  return `bay:${type}:${check.citation?.id ?? "unknown"}`;
}
function layoutFence(checks, options = {}) {
  const width = options.width ?? 640;
  const bays = /* @__PURE__ */ new Map();
  for (const check of checks ?? []) {
    const key = bayKeyOf(check);
    if (!bays.has(key)) {
      bays.set(key, {
        key,
        type: check.citation?.type ?? "policy",
        citation: check.citation,
        label: check.citation?.type === "twg-goal" ? "Goals" : check.citation?.type === "twg-team" ? "Teams" : check.citation?.type === "policy" ? "Policy" : bayLabel(check.citation ?? {}),
        fullLabel: check.citation?.title ?? "",
        posts: []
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
  const narrow = width < 480;
  const mid = width >= 480 && width < 720;
  const postWidth = narrow ? 6 : POST_WIDTH;
  const postGap = narrow ? 9 : mid ? 12 : POST_GAP;
  const bayGap = narrow ? 18 : BAY_GAP;
  const labelled = [...bays.values()].flatMap((bay) => bay.posts).filter((check) => check.verdict === "fail").map((check) => narrow ? String(check.invariantId).replace(/^INV-/, "") : check.invariantId);
  const widestLabel = labelled.reduce((max, label) => Math.max(max, label.length), 0);
  const padLeft = Math.ceil(widestLabel * 6.4 / 2) + postWidth + 4;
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
        snapped: check.verdict === "fail",
        severity: check.severity,
        invariantId: check.invariantId,
        label: narrow ? String(check.invariantId).replace(/^INV-/, "") : check.invariantId,
        ariaLabel: `${check.invariantId}, ${check.severity}, ${check.verdict}s. ${check.title}. Source: ${String(check.citation?.title ?? "").split(":")[0]}.`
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
      breachCount: posts.filter((p) => p.snapped).length
    };
  });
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
        post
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
      bottom: groundY
    }))
  }));
  const breachLabels = packedLabels.map((item) => ({
    invariantId: item.invariantId,
    label: item.label,
    x: item.x,
    y: groundY - POST_HEIGHT.blocker - 7 - item.row * LABEL_ROW_STEP,
    row: item.row,
    postTop: groundY - item.post.height,
    left: item.left,
    right: item.right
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
      sources: new Set(broken.map((p) => bayKeyOf(p.check))).size
    }
  };
}
function fenceCaption(report, layout) {
  const total = layout.counts.total;
  const broken = layout.counts.broken;
  const sources = layout.counts.sources;
  const warns = (report?.checks ?? []).filter((c) => c.verdict === "warn").length;
  const hold = (report?.checks ?? []).filter((c) => c.verdict === "pass").length;
  if (!report) {
    return { headline: "No change submitted", detail: `${total} rule${total === 1 ? "" : "s"} govern this issue`, tone: "muted" };
  }
  if (report.verdict === "FAIL") {
    return {
      headline: `${broken} breach${broken === 1 ? "" : "es"}`,
      detail: `from ${sources} source${sources === 1 ? "" : "s"} \xB7 ${total} rules`,
      tone: "breach"
    };
  }
  if (report.verdict === "WARN") {
    return {
      headline: `${warns} rule${warns === 1 ? "" : "s"} unverified`,
      detail: `${hold} hold \xB7 ${total} rules`,
      tone: "warn"
    };
  }
  return { headline: "Fence intact", detail: `${total} of ${total} rules hold`, tone: "pass" };
}
function layoutDrill(report, layout) {
  if (!report || !Array.isArray(report.cases)) {
    return { dots: [], controls: [], ghosts: [], caption: null };
  }
  const postByInvariant = new Map(layout.posts.map((post) => [post.check.invariantId, post]));
  const stacks = /* @__PURE__ */ new Map();
  const dots = [];
  const controls = [];
  const ghosts = [];
  for (const testCase of report.cases) {
    if (testCase.kind === "violation") {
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
        description: testCase.description
      });
      continue;
    }
    if (testCase.kind === "superseded-trap") {
      const rightEdge = Math.max(0, ...layout.bays.map((bay) => bay.x1));
      const x = rightEdge + 34 + ghosts.length * 14;
      ghosts.push({
        caseId: testCase.id,
        invariantId: testCase.targetInvariantId,
        x,
        y: layout.groundY,
        height: POST_HEIGHT.major,
        width: POST_WIDTH,
        fired: testCase.actualVerdict === "FAIL",
        description: testCase.description
      });
      continue;
    }
    const lastBay = layout.bays[layout.bays.length - 1];
    const baseX = (lastBay ? lastBay.x1 : 0) + 28 + controls.length * 18;
    controls.push({
      caseId: testCase.id,
      x: baseX,
      y: layout.groundY + 26,
      clean: testCase.ok,
      falseAlarm: !testCase.ok,
      description: testCase.description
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
      detail: `${report.falsePasses?.length ?? 0} false passes \xB7 ${report.controlsClean ?? 0}/${report.controls ?? 0} controls clean` + (trapCount > 0 ? trapSilent ? " \xB7 retired rule silent" : " \xB7 RETIRED RULE FIRED" : "") + (report.uncoveredRuleIds?.length ? ` \xB7 ${report.uncoveredRuleIds.length} rule${report.uncoveredRuleIds.length === 1 ? "" : "s"} asserted, not proven` : ""),
      tone: report.passed ? "pass" : "breach"
    }
  };
}

// src/ui/app.js
var state = {
  context: null,
  panel: null,
  view: "submission",
  selectedReceiptId: null,
  drill: null,
  drillPending: false,
  inactiveOpen: false,
  noticesOpen: false,
  attestationsOpen: false,
  drawerOpen: false,
  drawerBusy: false,
  drawerError: null,
  expanded: /* @__PURE__ */ new Set(),
  holdingOpen: false,
  showAllEvidence: /* @__PURE__ */ new Set(),
  showCases: false,
  toast: null,
  // The violating sample and the compliant one are mutually exclusive: filling the form with one
  // and rendering the other's preview would describe a submission the judge is not about to make.
  sample: null,
  sampleBusy: false,
  compliant: null,
  compliantBusy: false,
  draftDiff: "",
  draftRollback: "",
  draftLinked: "",
  draftApprovals: "",
  draftChecklist: {}
};
async function boot() {
  try {
    const context = await view.getContext();
    state.context = context;
  } catch (error) {
    renderFatal("This panel must be opened inside Jira.", error);
    return;
  }
  try {
    await view.theme.enable();
  } catch {
  }
  const issueKey = state.context?.extension?.issue?.key ?? null;
  if (!issueKey) {
    renderFatal("No issue key in the panel context.", null);
    return;
  }
  await load(issueKey);
}
async function load(issueKey) {
  renderLoading(issueKey);
  try {
    state.panel = await invoke("getPanel", {
      issueKey,
      receiptId: state.selectedReceiptId ?? void 0
    });
    state.panel.loadedIssueKey = issueKey;
  } catch (error) {
    state.panel = null;
    renderFatal(`SpecFence could not compile context for ${issueKey}.`, error);
    return;
  }
  render();
}
function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === void 0 || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key.startsWith("on") && typeof value === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === "dataset") {
      for (const [k, v] of Object.entries(value)) node.dataset[k] = String(v);
    } else if (key === "value") {
      node.value = String(value);
    } else if (key === "checked") {
      node.checked = Boolean(value);
    } else node.setAttribute(key, String(value));
  }
  for (const child of [].concat(children)) {
    if (child === null || child === void 0 || child === false) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}
var svgEl = (tag, attrs = {}) => {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === void 0) continue;
    node.setAttribute(key, String(value));
  }
  return node;
};
function short(value, len = 8) {
  if (!value) return "\u2014";
  return value.length > len ? `${value.slice(0, len)}\u2026` : value;
}
function relTime(iso) {
  if (!iso) return "unknown";
  const delta = Date.now() - Date.parse(iso);
  if (Number.isNaN(delta)) return "unknown";
  const minutes = Math.round(delta / 6e4);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}
function severityRank(severity) {
  return severity === "blocker" ? 0 : severity === "major" ? 1 : 2;
}
function renderFence(panel, report) {
  const width = document.getElementById("sf-fence-measure")?.clientWidth ?? 600;
  const layout = layoutFence(report?.checks ?? panel.compiled.invariants.map((inv) => ({
    invariantId: inv.id,
    kind: inv.kind,
    title: inv.title,
    severity: inv.severity,
    // No submission yet: draw every rule upright and neutral.
    verdict: "skipped",
    reason: "",
    evidence: [],
    citation: inv.source
  })), { width });
  const drill = state.drill ? layoutDrill(state.drill.report, layout) : null;
  const drillDepth = drill && drill.dots.length > 0 ? Math.max(...drill.dots.map((d) => d.y)) - layout.groundY + 16 : 0;
  const height = layout.groundY + 22 + (drill ? drillDepth : 0);
  const svg = svgEl("svg", {
    class: "sf-fence-svg",
    // The viewBox starts at 0; `layout.padLeft` already reserves room for left-most labels.
    viewBox: `0 0 ${Math.max(layout.width + 4, width)} ${height}`,
    width: "100%",
    height,
    role: "group",
    "aria-label": `Fence: ${layout.counts.total} rules, ${layout.counts.broken} breached`
  });
  svg.appendChild(
    svgEl("line", {
      x1: 0,
      y1: layout.groundY,
      x2: Math.max(layout.width, width - 4),
      y2: layout.groundY,
      class: "sf-ground"
    })
  );
  for (const bay of layout.bays) {
    for (const [start, end] of bay.rails) {
      for (const ratio of [0.3, 0.62]) {
        svg.appendChild(
          svgEl("line", {
            x1: start,
            y1: layout.groundY - 44 * ratio,
            x2: end,
            y2: layout.groundY - 44 * ratio,
            class: "sf-rail"
          })
        );
      }
    }
    for (const post of bay.posts) {
      const group = svgEl("g", {
        class: `sf-post-group sf-${post.verdict}`,
        role: "button",
        tabindex: "0",
        "aria-label": post.ariaLabel
      });
      group.dataset.invariantId = post.invariantId;
      group.dataset.bay = bay.key;
      if (post.verdict === "skipped") {
        group.appendChild(
          svgEl("rect", {
            x: post.x,
            y: post.top,
            width: post.width,
            height: post.height,
            rx: 1,
            class: "sf-post-skipped"
          })
        );
      } else if (post.snapped) {
        const baseHeight = post.height * 0.45;
        const upperHeight = post.height - baseHeight;
        group.appendChild(
          svgEl("rect", {
            x: post.x,
            y: post.top + upperHeight,
            width: post.width,
            height: baseHeight,
            rx: 2,
            class: "sf-post-breach"
          })
        );
        const upper = svgEl("rect", {
          x: post.x,
          y: post.top,
          width: post.width,
          height: upperHeight,
          rx: 2,
          class: "sf-post-breach"
        });
        upper.setAttribute(
          "transform",
          `rotate(-14 ${post.x + post.width / 2} ${post.top + upperHeight}) translate(3 0)`
        );
        group.appendChild(upper);
        group.appendChild(
          svgEl("rect", {
            x: post.x + 5,
            y: layout.groundY - 2,
            width: 6,
            height: 2,
            class: "sf-chip"
          })
        );
      } else {
        group.appendChild(
          svgEl("rect", {
            x: post.x,
            y: post.top,
            width: post.width,
            height: post.height,
            rx: 2,
            class: post.verdict === "warn" ? "sf-post-warn" : "sf-post"
          })
        );
      }
      const title = svgEl("title");
      title.textContent = `${post.check.title}
${String(post.check.reason ?? "").slice(0, 120)}`;
      group.appendChild(title);
      const onPick = () => revealRule(post.invariantId);
      group.addEventListener("click", onPick);
      group.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onPick();
        }
      });
      svg.appendChild(group);
    }
    const bayLabel2 = svgEl("text", {
      x: bay.x0,
      y: layout.groundY + 14,
      class: "sf-bay-label"
    });
    bayLabel2.textContent = bay.label;
    const bayTitle = svgEl("title");
    bayTitle.textContent = bay.fullLabel;
    bayLabel2.appendChild(bayTitle);
    svg.appendChild(bayLabel2);
  }
  for (const bl of layout.breachLabels ?? []) {
    if (bl.y + 4 < bl.postTop - 4) {
      svg.appendChild(
        svgEl("line", {
          x1: bl.x,
          y1: bl.y + 3,
          x2: bl.x,
          y2: bl.postTop - 3,
          class: "sf-breach-leader"
        })
      );
    }
    const label = svgEl("text", {
      x: bl.x,
      y: bl.y,
      class: "sf-breach-label",
      "text-anchor": "middle"
    });
    label.textContent = bl.label;
    svg.appendChild(label);
  }
  if (drill) {
    for (const dot of drill.dots) {
      svg.appendChild(
        svgEl("circle", {
          cx: dot.x,
          cy: dot.y,
          r: 3.5,
          class: dot.caught ? "sf-dot sf-dot-caught" : "sf-dot sf-dot-missed"
        })
      );
    }
    for (const ghost of drill.ghosts) {
      svg.appendChild(
        svgEl("rect", {
          x: ghost.x,
          y: ghost.y - ghost.height,
          width: ghost.width,
          height: ghost.height,
          rx: 2,
          class: ghost.fired ? "sf-post-breach sf-ghost" : "sf-ghost"
        })
      );
      const ghostLabel = svgEl("text", { x: ghost.x, y: ghost.y + 14, class: "sf-bay-label" });
      ghostLabel.textContent = "retired";
      svg.appendChild(ghostLabel);
      svg.appendChild(
        svgEl("line", {
          x1: ghost.x + ghost.width / 2,
          y1: ghost.y,
          x2: ghost.x + ghost.width / 2,
          y2: ghost.y + 22,
          class: "sf-ghost-leader"
        })
      );
    }
    for (const control of drill.controls) {
      svg.appendChild(
        svgEl("circle", {
          cx: control.x + 4,
          cy: control.y,
          r: 4,
          class: control.clean ? "sf-control-clean" : "sf-control-alarm"
        })
      );
    }
    if (drill.controls.length > 0) {
      const controlsLabel = svgEl("text", {
        x: (drill.controls[0]?.x ?? 0) - 2,
        y: layout.groundY + 46,
        class: "sf-bay-label"
      });
      controlsLabel.textContent = "controls";
      svg.appendChild(controlsLabel);
    }
  }
  return { svg, layout, drill };
}
function sourceLine(check, panel) {
  const citation = check.citation ?? {};
  const isPage = citation.type === "confluence-page";
  const label = el("span", { class: "sf-source-label", text: "Source" });
  const text = `${citation.title ?? citation.id ?? "unknown"}${citation.detail ? ` \xB7 ${citation.detail}` : ""}`;
  if (isPage && citation.id) {
    return el("div", { class: "sf-source" }, [
      label,
      el("button", {
        type: "button",
        class: "sf-source-link",
        text,
        onClick: () => {
          router.open(`/wiki/pages/${citation.id}`);
        }
      })
    ]);
  }
  return el("div", { class: "sf-source" }, [label, el("span", { text })]);
}
function evidenceBlock(check) {
  if (!check.evidence || check.evidence.length === 0) return null;
  const expanded = state.showAllEvidence.has(check.invariantId);
  const shown = expanded ? check.evidence : check.evidence.slice(0, 3);
  const nodes = [
    el("pre", { class: "sf-evidence", text: shown.join("\n") })
  ];
  if (check.evidence.length > 3 && !expanded) {
    nodes.push(
      el("button", {
        type: "button",
        class: "sf-link",
        text: `show all (${check.evidence.length})`,
        onClick: () => {
          state.showAllEvidence.add(check.invariantId);
          render();
        }
      })
    );
  }
  return el("div", { class: "sf-evidence-wrap" }, nodes);
}
function ruleCard(check, panel) {
  const tone = check.verdict === "fail" ? "breach" : check.verdict === "warn" ? "warn" : "neutral";
  return el("article", { class: `sf-card sf-card-${tone}`, dataset: { invariantId: check.invariantId } }, [
    el("div", { class: "sf-card-head" }, [
      el("span", { class: "sf-card-id", text: check.invariantId }),
      el("h3", { class: "sf-card-title", text: check.title }),
      el("span", { class: "sf-card-sev", text: String(check.severity).toUpperCase() })
    ]),
    el("p", { class: "sf-card-reason", text: check.reason }),
    evidenceBlock(check),
    sourceLine(check, panel)
  ]);
}
function holdingRow(check, panel) {
  const open = state.expanded.has(check.invariantId);
  if (open) return ruleCard(check, panel);
  const skipped = check.verdict === "skipped";
  return el(
    "button",
    {
      type: "button",
      class: "sf-row",
      onClick: () => {
        state.expanded.add(check.invariantId);
        render();
      }
    },
    [
      el("span", { class: skipped ? "sf-row-dot sf-row-dot-skip" : "sf-row-dot" }),
      el("span", { class: "sf-row-id", text: check.invariantId }),
      el("span", { class: "sf-row-title", text: check.title }),
      el("span", {
        class: "sf-row-note",
        text: skipped ? check.reason ?? "not applicable" : String(check.severity)
      })
    ]
  );
}
function modeStripe(panel) {
  if (panel.mode !== "sample") return null;
  return el("div", { class: "sf-stripe" }, [
    el("span", {
      text: "Sample data \xB7 Vaultline Payments demo. Nothing on this site was read."
    }),
    el("button", {
      type: "button",
      class: "sf-link",
      text: "Use this site's data",
      onClick: async () => {
        await invoke("setMode", { mode: "live" });
        await load(panel.loadedIssueKey ?? panel.issueKey);
      }
    })
  ]);
}
function header(panel) {
  const report = panel.selected?.report ?? null;
  const verdict = report?.verdict ?? null;
  return el("header", { class: "sf-head" }, [
    el("div", { class: "sf-head-left" }, [
      el("span", { class: "sf-wordmark", text: "SpecFence" }),
      el("span", { class: "sf-issue", text: `\xB7 ${panel.issueKey}` })
    ]),
    el("span", {
      class: `sf-verdict ${verdict ? verdict.toLowerCase() : "none"}`,
      text: verdict ?? "\u2014"
    })
  ]);
}
function formatAuthor(author) {
  if (!author) return "unknown";
  if (String(author).startsWith("forge-user:")) return "Jira user";
  return String(author);
}
function submissionBar(panel) {
  const receipts = panel.receipts ?? [];
  const selected = panel.selected?.receipt?.receiptId ?? "";
  const options = receipts.map(
    (receipt) => el("option", {
      value: receipt.receiptId,
      selected: receipt.receiptId === selected,
      text: `${formatAuthor(receipt.author)} \xB7 ${relTime(receipt.evaluatedAt)} \xB7 ${receipt.verdict}`
    })
  );
  const select = el(
    "select",
    {
      class: "sf-select",
      "aria-label": "Submission",
      onChange: async (event) => {
        state.selectedReceiptId = event.target.value;
        await load(panel.loadedIssueKey ?? panel.issueKey);
      }
    },
    receipts.length > 0 ? options : [el("option", { value: "", text: "No change submitted yet" })]
  );
  return el("div", { class: "sf-submission" }, [
    el("label", { class: "sf-submission-label", text: "Submission" }),
    select,
    el("button", {
      type: "button",
      class: "sf-btn",
      text: state.drawerOpen ? "Close" : "Check a diff",
      onClick: () => {
        state.drawerOpen = !state.drawerOpen;
        if (!state.drawerOpen) {
          state.sample = null;
          state.drawerError = null;
        }
        render();
      }
    })
  ]);
}
function drawer(panel) {
  if (!state.drawerOpen) return null;
  const attestations = panel.requiredAttestations ?? {};
  const checklistItems = (panel.compiled.checklist ?? []).flatMap(
    (entry) => entry.items.map((item) => ({ ...item, pageId: entry.pageId, pageTitle: entry.pageTitle }))
  );
  const textarea = el("textarea", {
    class: "sf-textarea",
    // 5 rows, not 8: in a 262px iframe the Verify button must stay reachable without scrolling, and
    // the diff is scrollable inside the textarea anyway.
    rows: 5,
    placeholder: "Paste the output of git diff",
    id: "sf-diff",
    value: state.draftDiff ?? "",
    onInput: (event) => {
      state.draftDiff = event.target.value;
    }
  });
  const rollback = el("input", {
    class: "sf-input",
    type: "text",
    placeholder: "Rollback plan (required when a linked goal is at risk)",
    id: "sf-rollback",
    value: state.draftRollback ?? "",
    onInput: (event) => {
      state.draftRollback = event.target.value;
    }
  });
  const linked = el("input", {
    class: "sf-input",
    type: "text",
    placeholder: `Declared prerequisite links (${(attestations.linkedIssues ?? []).join(", ")})`,
    id: "sf-links",
    value: state.draftLinked ?? "",
    onInput: (event) => {
      state.draftLinked = event.target.value;
    }
  });
  const approvals = el("input", {
    class: "sf-input",
    type: "text",
    placeholder: (attestations.approvalTeams ?? []).length > 0 ? `Approvals JSON (${(attestations.approvalTeams ?? []).join(", ")})` : "Approvals JSON (only needed when a team owns a rule)",
    id: "sf-approvals",
    value: state.draftApprovals ?? "",
    onInput: (event) => {
      state.draftApprovals = event.target.value;
    }
  });
  const checks = checklistItems.map(
    (item) => el("label", { class: "sf-check" }, [
      el("input", {
        type: "checkbox",
        dataset: { checklistId: item.id },
        checked: state.draftChecklist?.[item.id] ?? false,
        onChange: (event) => {
          state.draftChecklist = { ...state.draftChecklist ?? {}, [item.id]: event.target.checked };
        }
      }),
      el("span", { text: `${item.text}` })
    ])
  );
  const error = state.drawerError ? el("div", { class: "sf-notice sf-notice-breach" }, [el("span", { text: state.drawerError })]) : null;
  const compliantPreview = state.compliant ? el("div", { class: "sf-notice sf-sample-preview" }, [
    el("span", { class: "sf-sample-title", text: "Compliant change loaded" }),
    el("p", {
      class: "sf-sample-line",
      text: `${state.compliant.files.length} file(s), built to satisfy all ${panel.compiled.invariants.length} rule(s).`
    }),
    state.compliant.filledForYou.length > 0 ? el("ul", { class: "sf-sample-reasons" }, [
      el("li", { text: `Filled in for you: ${state.compliant.filledForYou.join("; ")}. You can edit every field before Verify.` }),
      ...state.compliant.satisfies.slice(0, 4).map((line) => el("li", { text: line }))
    ]) : null,
    // The honest bit. If a prerequisite is still open the verdict will be FAIL, and saying so
    // now is worth more than a PASS claim the next click cannot honour.
    state.compliant.passesAsIs ? el("p", { class: "sf-sample-line", text: "Every prerequisite is closed, so Verify should return PASS." }) : el("p", { class: "sf-sample-line sf-sample-warn" }, [
      el("span", {
        // Say what the judge can do about it, not just that it is blocked: the prerequisite
        // is an issue the seeder created, so moving it to Done is a real action.
        text: "Outside the diff: " + state.compliant.prerequisite.openPrerequisites.map((p) => `${p.key} is '${p.status}', needs ${p.requireStatus.join(" or ")}`).join("; ") + ". Move it to Done in Jira, then press Verify again \u2014 until then that rule is the only thing failing."
      })
    ])
  ]) : null;
  const samplePreview = state.sample ? el("div", { class: "sf-notice sf-sample-preview" }, [
    el("span", { class: "sf-sample-title", text: "Sample draft loaded" }),
    el("p", {
      class: "sf-sample-line",
      text: `${state.sample.files.length} file(s), engineered to break ${state.sample.expectFail.length} rule(s): ${state.sample.expectFail.join(", ")}.`
    }),
    el("ul", { class: "sf-sample-reasons" }, state.sample.reasons.map((reason) => el("li", { text: reason }))),
    el("p", {
      class: "sf-sample-line sf-sample-warn",
      text: "Verifying records a receipt on this issue. It is the same receipt the MCP tool writes, so the chain stays honest \u2014 but it is a real write."
    })
  ]) : null;
  return el("section", { class: "sf-drawer" }, [
    el("h3", { class: "sf-drawer-title", text: "Check a diff" }),
    textarea,
    rollback,
    linked,
    approvals,
    checklistItems.length > 0 ? el("fieldset", { class: "sf-fieldset" }, [
      el("legend", {}, [
        el("button", {
          type: "button",
          class: "sf-holding-toggle",
          "aria-expanded": state.attestationsOpen ? "true" : "false",
          text: `${state.attestationsOpen ? "\u25BE" : "\u25B8"} Attestations from the governing ADR (${checklistItems.length})`,
          onClick: () => {
            state.attestationsOpen = !state.attestationsOpen;
            render();
          }
        })
      ]),
      state.attestationsOpen ? el("div", {}, checks) : null
    ]) : null,
    samplePreview,
    compliantPreview,
    error,
    // Actions are repeated above the long collapsible section so Verify is never below the fold.
    el("div", { class: "sf-drawer-actions" }, [
      el("button", {
        type: "button",
        class: "sf-btn sf-btn-primary",
        disabled: state.drawerBusy,
        text: state.drawerBusy ? "Verifying\u2026" : "Verify",
        onClick: () => submitDiff(panel)
      }),
      panel.compiled.invariants.length > 0 ? el("button", {
        type: "button",
        class: "sf-btn",
        disabled: state.sampleBusy,
        text: state.sampleBusy ? "Building draft\u2026" : "Try the sample agent draft",
        onClick: () => loadSampleDraft(panel)
      }) : null,
      // The other half of the demo. Without it the only reachable verdict in the UI is FAIL, which
      // reads as "this gate only says no".
      panel.compiled.invariants.length > 0 ? el("button", {
        type: "button",
        class: "sf-btn",
        disabled: state.compliantBusy,
        text: state.compliantBusy ? "Building fix\u2026" : "Try a compliant fix",
        onClick: () => loadCompliantDraft(panel)
      }) : null
    ])
  ]);
}
async function loadSampleDraft(panel) {
  state.sampleBusy = true;
  state.drawerError = null;
  render();
  try {
    const result = await invoke("getSampleDraft", { issueKey: panel.issueKey });
    if (!result?.ok || !result.draft) {
      state.drawerError = result?.message ?? "The sample draft could not be generated for this issue.";
      return;
    }
    state.sample = result.draft;
    state.compliant = null;
    state.draftDiff = result.draft.diff;
    state.draftRollback = "";
    state.draftLinked = "";
    state.draftChecklist = (result.draft.unchecked ?? []).length > 0 ? Object.fromEntries((result.draft.unchecked ?? []).map((id) => [id, false])) : {};
  } catch (error) {
    state.drawerError = `The sample draft could not be generated: ${error?.message ?? error}`;
  } finally {
    state.sampleBusy = false;
    render();
  }
}
async function loadCompliantDraft(panel) {
  state.compliantBusy = true;
  state.drawerError = null;
  render();
  try {
    const result = await invoke("getCompliantDraft", { issueKey: panel.issueKey });
    if (!result?.ok || !result.draft) {
      state.drawerError = result?.message ?? "A compliant change could not be built for this issue.";
      return;
    }
    const draft = result.draft;
    state.compliant = draft;
    state.sample = null;
    state.draftDiff = draft.diff;
    state.draftRollback = draft.form.rollbackPlan ?? "";
    state.draftLinked = draft.form.linkedIssues ?? "";
    state.draftApprovals = draft.form.approvals ?? "";
    state.draftChecklist = Object.fromEntries(
      (draft.form.checklist ?? []).map((item) => [item.id, item.checked])
    );
  } catch (error) {
    state.drawerError = `The compliant fix could not be generated: ${error?.message ?? error}`;
  } finally {
    state.compliantBusy = false;
    render();
  }
}
async function submitDiff(panel) {
  const diff = state.draftDiff ?? "";
  const rollbackPlan = state.draftRollback ?? "";
  const linked = state.draftLinked ?? "";
  const checklist = Object.entries(state.draftChecklist ?? {}).map(([id, checked]) => ({
    id,
    checked
  }));
  if (!diff.trim()) {
    state.drawerError = "Paste the output of `git diff` first.";
    render();
    return;
  }
  state.drawerBusy = true;
  state.drawerError = null;
  render();
  try {
    const result = await invoke("verifyDiff", {
      issueKey: panel.issueKey,
      diff,
      rollbackPlan: rollbackPlan || void 0,
      linkedIssues: linked || void 0,
      approvals: state.draftApprovals || void 0,
      checklist: JSON.stringify(checklist)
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
  const failing = report.checks.filter((c) => c.verdict === "fail").sort((a, b) => severityRank(a.severity) - severityRank(b.severity));
  const warns = report.checks.filter((c) => c.verdict === "warn");
  if (failing.length === 0 && warns.length === 0) return null;
  return el("section", { class: "sf-region" }, [
    el("h2", { class: "sf-region-title", text: failing.length > 0 ? "Breaches" : "Unverified" }),
    ...[...failing, ...warns].map((check) => ruleCard(check, panel))
  ]);
}
function holdingRegion(panel) {
  const report = panel.selected?.report;
  const checks = report ? report.checks.filter((c) => c.verdict === "pass" || c.verdict === "skipped") : [];
  if (checks.length === 0) return null;
  const hold = checks.filter((c) => c.verdict === "pass").length;
  const skip = checks.length - hold;
  const label = `${hold} rule${hold === 1 ? "" : "s"} hold${skip > 0 ? ` \xB7 ${skip} not applicable` : ""}`;
  return el("section", { class: "sf-region" }, [
    el("button", {
      type: "button",
      class: "sf-holding-toggle",
      "aria-expanded": state.holdingOpen ? "true" : "false",
      text: `${state.holdingOpen ? "\u25BE" : "\u25B8"} ${label}`,
      onClick: () => {
        state.holdingOpen = !state.holdingOpen;
        render();
      }
    }),
    state.holdingOpen ? el("div", { class: "sf-holding" }, checks.map((c) => holdingRow(c, panel))) : null
  ]);
}
function inactiveRegion(panel) {
  const superseded = panel.compiled?.superseded ?? [];
  if (superseded.length === 0) return null;
  const count = superseded.length;
  return el("section", { class: "sf-region sf-inactive" }, [
    el("button", {
      type: "button",
      class: "sf-holding-toggle",
      "aria-expanded": state.inactiveOpen ? "true" : "false",
      text: `${state.inactiveOpen ? "\u25BE" : "\u25B8"} Inactive (${count})`,
      onClick: () => {
        state.inactiveOpen = !state.inactiveOpen;
        render();
      }
    }),
    state.inactiveOpen ? el("div", { class: "sf-holding" }, [
      el("p", {
        class: "sf-empty-note",
        text: "Compiled from superseded ADRs. They are recorded, cited if a change violates them, and never enforced."
      }),
      ...superseded.map(
        (inv) => el("div", { class: "sf-holding-row" }, [
          el("span", { class: "sf-case-id", text: inv.id }),
          el("span", { class: "sf-holding-title", text: inv.title }),
          el("span", {
            class: "sf-holding-verdict",
            text: inv.supersededBy ? `superseded by ${inv.supersededBy}` : "superseded"
          })
        ])
      )
    ]) : null
  ]);
}
function drillRegion(panel) {
  const drill = state.drill ? layoutDrill(state.drill.report, { posts: [], bays: [], groundY: 0, counts: { total: 0, broken: 0, sources: 0 } }) : null;
  const caption = state.drill?.report ? {
    headline: `${state.drill.report.violationsDetected} of ${state.drill.report.violations} caught`,
    detail: `${state.drill.report.falsePasses?.length ?? 0} false passes \xB7 ${state.drill.report.controlsClean}/${state.drill.report.controls} controls clean`,
    tone: state.drill.report.passed ? "pass" : "breach"
  } : null;
  void drill;
  return el("section", { class: "sf-region sf-drill" }, [
    el("div", { class: "sf-drill-head" }, [
      el("div", {}, [
        el("h2", { class: "sf-region-title sf-region-title-inline", text: "Self-test" }),
        el("p", {
          class: "sf-drill-hint",
          text: state.drill?.report ? state.drill.report.passed ? "The verifier caught every injected violation." : "The verifier missed a violation. Treat this issue\u2019s verdicts as unreliable." : "Inject violations into a copy of these rules and check they are all caught."
        })
      ]),
      el("button", {
        type: "button",
        class: "sf-btn",
        disabled: state.drillPending,
        text: state.drillPending ? "Injecting\u2026" : state.drill ? "Re-run" : "Run self-test",
        onClick: () => runDrill(panel)
      })
    ]),
    state.drillPending ? el("div", { class: "sf-progress", role: "status", "aria-live": "polite" }, [
      el("span", { text: "Injecting violations into a copy of this rule set\u2026" })
    ]) : null,
    state.drill?.message ? el("div", { class: "sf-notice" }, [el("span", { text: state.drill.message })]) : null,
    caption ? el("div", { class: `sf-caption sf-caption-${caption.tone}` }, [
      el("span", { class: "sf-caption-headline", text: caption.headline }),
      el("span", { class: "sf-caption-detail", text: caption.detail })
    ]) : null,
    state.drill?.baselineNote ? el("p", { class: "sf-drill-baseline", text: state.drill.baselineNote }) : null,
    state.drill?.report ? el("div", {}, [
      ruleRollupTable(state.drill.report),
      el("button", {
        type: "button",
        class: "sf-link",
        text: state.showCases ? "Hide cases" : "Show cases",
        onClick: () => {
          state.showCases = !state.showCases;
          render();
        }
      }),
      state.showCases ? casesTable(state.drill.report) : null
    ]) : null
  ]);
}
function perRuleRollup(report) {
  const byRule = /* @__PURE__ */ new Map();
  for (const testCase of report.cases) {
    if (testCase.kind !== "violation") continue;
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
  return el("table", { class: "sf-cases sf-rollup" }, [
    el("tr", {}, [
      el("th", { text: "Rule" }),
      el("th", { text: "Injected" }),
      el("th", { text: "Caught" })
    ]),
    ...rows.map(
      (row) => el("tr", { class: row.caught === row.injected ? "ok" : "bad" }, [
        el("td", { class: "sf-case-id", text: row.id }),
        el("td", { text: String(row.injected) }),
        el("td", { text: `${row.caught}/${row.injected}` })
      ])
    ),
    ...[...uncovered].map(
      (id) => el("tr", { class: "bad" }, [
        el("td", { class: "sf-case-id", text: id }),
        el("td", { text: "0" }),
        el("td", { text: "no corpus" })
      ])
    )
  ]);
}
function casesTable(report) {
  const rows = [...report.cases].sort((a, b) => a.ok === b.ok ? 0 : a.ok ? 1 : -1);
  return el(
    "table",
    { class: "sf-cases" },
    rows.map(
      (testCase) => el("tr", { class: testCase.ok ? "ok" : "bad" }, [
        el("td", { class: "sf-case-mark", text: testCase.ok ? "ok" : "miss" }),
        el("td", { class: "sf-case-id", text: testCase.id }),
        el("td", { class: "sf-case-desc", text: testCase.description })
      ])
    )
  );
}
function receiptFooter(panel) {
  const receipt = panel.selected?.receipt;
  const chain = panel.chain ?? { length: 0, intact: true, brokenAt: null };
  if (!chain.intact) {
    return el("div", { class: "sf-notice sf-notice-breach sf-ribbon" }, [
      el("span", {
        text: `Receipt chain broken at ${chain.brokenAt}. An earlier verdict was edited after it was recorded.`
      })
    ]);
  }
  if (!receipt) {
    return el("p", { class: "sf-footer", text: "No receipt yet. The first accepted or rejected change starts the chain." });
  }
  return el("div", { class: "sf-footer" }, [
    el("span", { text: `${receipt.receiptId} \xB7 ${short(receipt.hash, 8)}` }),
    el("span", { text: `\u2190 ${receipt.previousHash ? short(receipt.previousHash, 8) : "first receipt"}` }),
    el("span", { text: `chain intact (${chain.length})` }),
    el("span", { text: `set ${short(panel.compiled.fingerprint, 8)}` })
  ]);
}
var INFO_CODES = /* @__PURE__ */ new Set(["INVARIANT_SUPERSEDED", "TWG_EMPTY", "NO_ADR_LINKS"]);
function contextNotice(panel) {
  const notes = panel.contextDiagnostics ?? [];
  if (notes.length === 0) return null;
  const errors = notes.filter((note) => note.level === "error");
  const rest = notes.filter((note) => note.level !== "error");
  const render2 = (note) => el("div", {
    class: `sf-notice sf-notice-${note.level === "error" ? "breach" : INFO_CODES.has(note.code) ? "info" : "warn"}`
  }, [el("span", { text: note.message })]);
  return el("div", { class: "sf-notice-list" }, [
    ...errors.map(render2),
    rest.length === 0 ? null : el("div", {}, [
      el("button", {
        type: "button",
        class: "sf-holding-toggle",
        "aria-expanded": state.noticesOpen ? "true" : "false",
        text: `${state.noticesOpen ? "\u25BE" : "\u25B8"} ${rest.length} context note${rest.length === 1 ? "" : "s"}`,
        onClick: () => {
          state.noticesOpen = !state.noticesOpen;
          render2();
        }
      }),
      state.noticesOpen ? el("div", {}, rest.map(render2)) : null
    ])
  ]);
}
function emptyState(panel) {
  const isNoContext = panel.state === "no-context";
  return el("div", { class: "sf-empty" }, [
    el("h2", { class: "sf-empty-title", text: `No decisions govern ${panel.issueKey} yet.` }),
    el("p", {
      class: "sf-empty-body",
      text: "A PASS here would mean nothing was checked. Link a Confluence ADR to this issue (Jira \u2192 Link \u2192 Web link \u2192 page URL) and reopen the panel."
    }),
    panel.canSeed ? el("div", { class: "sf-seed" }, [
      // Name the write before it happens: the seeder creates Confluence pages and Jira issues.
      el("p", {
        class: "sf-empty-note",
        text: panel.seedPlan ? `This creates ${panel.seedPlan.pages} ADR pages in a Confluence space, ${panel.seedPlan.issues} issues in Jira project ${panel.seedPlan.projectKey}, and ${panel.seedPlan.links} links between them. Nothing is deleted; existing pages and issues with the same titles are reused.` : "This creates sample ADR pages in Confluence and issues in Jira. Nothing is deleted."
      }),
      el("button", {
        type: "button",
        class: "sf-btn sf-btn-primary",
        text: "Load sample workspace",
        onClick: () => runSeed(panel)
      })
    ]) : null,
    el("p", {
      class: "sf-empty-note",
      text: isNoContext ? "Nothing has been submitted for this issue, and no rule was compiled from its context." : ""
    })
  ]);
}
async function runSeed(panel) {
  state.toast = "Creating the sample workspace\u2026";
  render();
  try {
    const result = await invoke("seedSample", {});
    state.toast = result?.message ?? "Seeding finished.";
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
    const result = await invoke("runDrill", {
      issueKey: panel.issueKey,
      receiptId: panel.selected?.receipt?.receiptId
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
    card.scrollIntoView({ block: "nearest", behavior: "smooth" });
    card.classList.add("sf-card-flash");
    setTimeout(() => card.classList.remove("sf-card-flash"), 600);
    return;
  }
  state.holdingOpen = true;
  state.expanded.add(invariantId);
  render();
  requestAnimationFrame(() => {
    const opened = document.querySelector(`[data-invariant-id="${invariantId}"].sf-card`);
    opened?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
}
function renderLoading(issueKey) {
  const root = document.getElementById("root");
  root.textContent = "";
  root.appendChild(
    el("div", { class: "sf-panel", "aria-busy": "true" }, [
      el("header", { class: "sf-head" }, [
        el("div", { class: "sf-head-left" }, [
          el("span", { class: "sf-wordmark", text: "SpecFence" }),
          el("span", { class: "sf-issue", text: `\xB7 ${issueKey}` })
        ])
      ]),
      el("div", { class: "sf-skeleton", role: "status", "aria-live": "polite" }, [
        el("span", { class: "sf-skeleton-text", text: `Compiling the decisions that govern ${issueKey}\u2026` })
      ])
    ])
  );
}
function renderFatal(message, error) {
  const root = document.getElementById("root");
  root.textContent = "";
  root.appendChild(
    el("div", { class: "sf-panel" }, [
      el("header", { class: "sf-head" }, [el("span", { class: "sf-wordmark", text: "SpecFence" })]),
      el("div", { class: "sf-notice sf-notice-breach" }, [
        el("strong", { text: message }),
        error ? el("pre", { class: "sf-evidence", text: String(error?.message ?? error) }) : null,
        el("p", { class: "sf-empty-note", text: "Nothing was verified." })
      ]),
      el("button", {
        type: "button",
        class: "sf-btn",
        text: "Retry",
        onClick: () => boot()
      })
    ])
  );
}
function render() {
  const root = document.getElementById("root");
  const panel = state.panel;
  root.textContent = "";
  if (!panel) return;
  const wrap = el("div", { class: "sf-panel" });
  if (state.toast) {
    wrap.appendChild(
      el("div", { class: "sf-notice" }, [
        el("span", { text: state.toast }),
        el("button", {
          type: "button",
          class: "sf-link",
          text: "Dismiss",
          onClick: () => {
            state.toast = null;
            render();
          }
        })
      ])
    );
  }
  if (panel.state === "error") {
    wrap.appendChild(header(panel));
    wrap.appendChild(
      el("div", { class: "sf-notice sf-notice-breach" }, [
        el("strong", { text: `SpecFence could not compile context for ${panel.issueKey}.` }),
        el("pre", { class: "sf-evidence", text: `${panel.error?.code}: ${panel.error?.message}` }),
        el("p", { class: "sf-empty-note", text: "Nothing was verified." })
      ])
    );
    wrap.appendChild(el("button", { type: "button", class: "sf-btn", text: "Retry", onClick: () => boot() }));
    root.appendChild(wrap);
    return;
  }
  const stripe = modeStripe(panel);
  if (stripe) wrap.appendChild(stripe);
  wrap.appendChild(header(panel));
  if (panel.state === "no-context") {
    const notice = contextNotice(panel);
    if (notice) wrap.appendChild(notice);
    wrap.appendChild(emptyState(panel));
    root.appendChild(wrap);
    return;
  }
  const report = panel.selected?.report ?? null;
  const measure = el("div", { class: "sf-fence-measure", id: "sf-fence-measure" });
  const fence = renderFence(panel, report);
  const caption = panel.state === "unchallenged" ? { headline: "No change submitted", detail: `${panel.compiled.invariants.length} rules govern this issue`, tone: "muted" } : fenceCaption(report, fence.layout);
  wrap.appendChild(
    el("section", { class: "sf-fence" }, [
      el("div", { class: `sf-caption sf-caption-${caption.tone}` }, [
        el("span", { class: "sf-caption-headline", text: caption.headline }),
        el("span", { class: "sf-caption-detail", text: caption.detail })
      ]),
      measure,
      fence.svg
    ])
  );
  if (panel.state === "unchallenged") {
    wrap.appendChild(
      el("div", { class: "sf-notice sf-notice-info" }, [
        el("span", {
          text: `${panel.compiled.invariants.length} rules govern this issue. No change has been checked yet.`
        }),
        el("span", {
          class: "sf-empty-note",
          text: "Agents submit through the verify-change-invariants MCP tool or Rovo. You can also paste a diff."
        })
      ])
    );
  }
  wrap.appendChild(submissionBar(panel));
  for (const region of [
    drawer(panel),
    // Context warnings sit below the verdict, collapsed: a judge should meet the verdict first and
    // decide for themselves whether to read the reasons it may be incomplete.
    contextNotice(panel),
    breachesRegion(panel),
    holdingRegion(panel),
    inactiveRegion(panel),
    drillRegion(panel),
    receiptFooter(panel)
  ]) {
    if (region) wrap.appendChild(region);
  }
  root.appendChild(wrap);
}
boot();
