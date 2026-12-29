/**
 * src/app.js
 * Interactive UI controller & accessible SVG renderer for Pāṇini Sheaf.
 */

import { computeCoboundary } from "./sheaf.js";
import { LEVELS } from "./levels.js";

const SVG_NS = "http://w3.org";

const state = {
  levelIndex: 0,
  scriptMode: "both", // "both" | "devanagari" | "iast"
  assignment: {},
  completedLevels: new Set(),
};

const els = {
  scriptMode: document.getElementById("script-mode"),
  levelSelect: document.getElementById("level-select"),
  prevBtn: document.getElementById("prev-level-btn"),
  resetBtn: document.getElementById("reset-level-btn"),
  nextBtn: document.getElementById("next-level-btn"),
  levelBadge: document.getElementById("level-badge"),
  levelCategory: document.getElementById("level-category"),
  levelHeading: document.getElementById("level-heading"),
  levelGoal: document.getElementById("level-goal"),
  levelHint: document.getElementById("level-hint"),
  svgEdges: document.getElementById("svg-edges"),
  svgVertices: document.getElementById("svg-vertices"),
  diagnostics: document.getElementById("edge-diagnostics"),
  sectionCounter: document.getElementById("section-counter"),
  stalksContainer: document.getElementById("stalks-container"),
  victoryBanner: document.getElementById("victory-banner"),
  victoryDevanagari: document.getElementById("victory-devanagari"),
  victoryIast: document.getElementById("victory-iast"),
  victoryTranslation: document.getElementById("victory-translation"),
  victoryTakeaway: document.getElementById("victory-takeaway"),
};

function currentLevel() {
  return LEVELS[state.levelIndex];
}

function createSvgElement(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, String(value));
  }
  return node;
}

function populateLevelSelect() {
  els.levelSelect.innerHTML = "";
  LEVELS.forEach((lvl, idx) => {
    const opt = document.createElement("option");
    opt.value = String(idx);
    const doneMark = state.completedLevels.has(lvl.id) ? " ✓" : "";
    opt.textContent = `Level ${lvl.number}: ${lvl.title}${doneMark}`;
    opt.selected = idx === state.levelIndex;
    els.levelSelect.appendChild(opt);
  });
}

function loadLevel(index) {
  state.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
  state.assignment = {};
  populateLevelSelect();
  renderAll();
}

function formatMorphemeLabels(morpheme) {
  if (state.scriptMode === "devanagari") {
    return {
      primary: morpheme.devanagari,
      primaryLang: "sa",
      secondary: morpheme.iast,
      secondaryLang: "sa-Latn",
    };
  }
  if (state.scriptMode === "iast") {
    return {
      primary: morpheme.iast,
      primaryLang: "sa-Latn",
      secondary: morpheme.devanagari,
      secondaryLang: "sa",
    };
  }
  return {
    primary: morpheme.devanagari,
    primaryLang: "sa",
    secondary: morpheme.iast,
    secondaryLang: "sa-Latn",
  };
}

function renderMission(level) {
  els.levelBadge.textContent = `Level ${level.number} of ${LEVELS.length}`;
  els.levelCategory.textContent = level.category;
  els.levelHeading.textContent = level.title;
  els.levelGoal.textContent = level.goal;
  els.levelHint.textContent = level.hint;

  els.prevBtn.disabled = state.levelIndex === 0;
  els.nextBtn.disabled = state.levelIndex >= LEVELS.length - 1;
}

function renderStalkControls(level) {
  els.stalksContainer.innerHTML = "";
  const assignedCount = level.vertices.filter((v) => Boolean(state.assignment[v.id])).length;
  els.sectionCounter.textContent = `${assignedCount} / ${level.vertices.length} assigned`;

  for (const vertex of level.vertices) {
    const fieldset = document.createElement("fieldset");
    fieldset.className = "stalk-fieldset";

    const legend = document.createElement("legend");
    legend.innerHTML = `${vertex.label} · <span lang="sa">${vertex.sanskritLabel}</span>`;
    fieldset.appendChild(legend);

    const roleHint = document.createElement("p");
    roleHint.className = "stalk-role-hint";
    roleHint.textContent = vertex.roleHint;
    fieldset.appendChild(roleHint);

    const optionsGrid = document.createElement("div");
    optionsGrid.className = "morpheme-options";

    const selected = state.assignment[vertex.id];
    const stalkItems = level.stalks[vertex.id] || [];

    for (const morpheme of stalkItems) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "morpheme-btn";
      const isSelected = selected?.id === morpheme.id;
      btn.setAttribute("aria-pressed", String(isSelected));

      const labels = formatMorphemeLabels(morpheme);

      const primarySpan = document.createElement("span");
      primarySpan.className = "morpheme-primary";
      primarySpan.lang = labels.primaryLang;
      primarySpan.textContent = labels.primary;

      const secondarySpan = document.createElement("span");
      secondarySpan.className = "morpheme-secondary";
      secondarySpan.lang = labels.secondaryLang;
      secondarySpan.textContent = labels.secondary;

      const glossSpan = document.createElement("span");
      glossSpan.className = "morpheme-gloss";
      glossSpan.textContent = morpheme.gloss;

      btn.append(primarySpan, secondarySpan, glossSpan);
      btn.addEventListener("click", () => {
        if (state.assignment[vertex.id]?.id === morpheme.id) {
          delete state.assignment[vertex.id];
        } else {
          state.assignment[vertex.id] = morpheme;
        }
        renderAll();
      });

      optionsGrid.appendChild(btn);
    }

    fieldset.appendChild(optionsGrid);
    els.stalksContainer.appendChild(fieldset);
  }
}

function renderGraph(level, coboundary) {
  els.svgEdges.innerHTML = "";
  els.svgVertices.innerHTML = "";

  const vertexMap = new Map(level.vertices.map((v) => [v.id, v]));

  // Count parallel edges between the same pair so Level 5's dual edges curve apart cleanly
  const pairTotals = new Map();
  for (const res of coboundary.edgeResults) {
    const key = [res.edge.u, res.edge.v].sort().join("::");
    pairTotals.set(key, (pairTotals.get(key) || 0) + 1);
  }
  const pairSeen = new Map();

  for (const res of coboundary.edgeResults) {
    const u = vertexMap.get(res.edge.u);
    const v = vertexMap.get(res.edge.v);
    if (!u || !v) continue;

    const key = [u.id, v.id].sort().join("::");
    const total = pairTotals.get(key) || 1;
    const index = pairSeen.get(key) || 0;
    pairSeen.set(key, index + 1);

    const mx = (u.x + v.x) / 2;
    const my = (u.y + v.y) / 2;
    const dx = v.x - u.x;
    const dy = v.y - u.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    // Offset parallel edges symmetrically
    const offset = total > 1 ? (index === 0 ? -36 : 36) : 0;
    const cx = mx + nx * offset;
    const cy = my + ny * offset;

    const markerId =
      res.state === "pass"
        ? "url(#arrow-pass)"
        : res.state === "tension"
          ? "url(#arrow-tension)"
          : "url(#arrow-neutral)";

    const pathD =
      offset === 0
        ? `M ${u.x} ${u.y} L ${v.x} ${v.y}`
        : `M ${u.x} ${u.y} Q ${cx} ${cy} ${v.x} ${v.y}`;

    const path = createSvgElement("path", {
      d: pathD,
      class: `edge-line ${res.state}`,
      "marker-end": markerId,
    });
    els.svgEdges.appendChild(path);

    // Label pill positioned at quadratic midpoint
    const lx = offset === 0 ? mx : 0.25 * u.x + 0.5 * cx + 0.25 * v.x;
    const ly = offset === 0 ? my : 0.25 * u.y + 0.5 * cy + 0.25 * v.y;
    const pillWidth = Math.max(96, res.edge.label.length * 6.3);

    const pill = createSvgElement("rect", {
      x: lx - pillWidth / 2,
      y: ly - 11,
      width: pillWidth,
      height: 22,
      rx: 6,
      class: "edge-label-pill",
    });
    const labelText = createSvgElement("text", {
      x: lx,
      y: ly + 4,
      class: "edge-label-text",
    });
    labelText.textContent = res.edge.label;

    els.svgEdges.append(pill, labelText);
  }

  for (const vertex of level.vertices) {
    const assigned = state.assignment[vertex.id];
    const group = createSvgElement("g");

    const circle = createSvgElement("circle", {
      cx: vertex.x,
      cy: vertex.y,
      r: 34,
      class: assigned ? "vertex-circle assigned" : "vertex-circle",
    });

    const titleText = createSvgElement("text", {
      x: vertex.x,
      y: vertex.y - 44,
      class: "vertex-title",
    });
    titleText.textContent = vertex.label;

    const valueText = createSvgElement("text", {
      x: vertex.x,
      y: vertex.y + 5,
      class: "vertex-value",
    });

    if (assigned) {
      valueText.textContent = state.scriptMode === "iast" ? assigned.iast : assigned.devanagari;
    } else {
      valueText.textContent = vertex.sanskritLabel;
    }

    group.append(circle, titleText, valueText);
    els.svgVertices.appendChild(group);
  }
}

function renderDiagnostics(level, coboundary) {
  els.diagnostics.innerHTML = "";

  for (const res of coboundary.edgeResults) {
    const li = document.createElement("li");
    li.className = `diag-item ${res.state}`;
    const prefix =
      res.state === "pass" ? "[PASS]" : res.state === "tension" ? "[TENSION]" : "[PENDING]";
    li.textContent = `${prefix} ${res.message}`;
    els.diagnostics.appendChild(li);
  }

  if (coboundary.isGlobalSection) {
    state.completedLevels.add(level.id);
    populateLevelSelect();
    els.victoryBanner.classList.remove("hidden");
    els.victoryDevanagari.textContent = level.solutionSummary.devanagari;
    els.victoryIast.textContent = level.solutionSummary.iast;
    els.victoryTranslation.textContent = `Translation: "${level.solutionSummary.translation}"`;
    els.victoryTakeaway.textContent = `Takeaway: ${level.solutionSummary.takeaway}`;
  } else {
    els.victoryBanner.classList.add("hidden");
  }
}

function renderAll() {
  const level = currentLevel();
Use code with caution.
const coboundary = computeCoboundary(level, state.assignment);
renderMission(level);
renderStalkControls(level);
renderGraph(level, coboundary);
renderDiagnostics(level, coboundary);
}
// Event Listeners
els.scriptMode.addEventListener("change", (e) => {
state.scriptMode = e.target.value;
renderAll();
});
els.levelSelect.addEventListener("change", (e) => {
loadLevel(Number(e.target.value));
});
els.prevBtn.addEventListener("click", () => {
loadLevel(state.levelIndex - 1);
});
els.nextBtn.addEventListener("click", () => {
loadLevel(state.levelIndex + 1);
});
els.resetBtn.addEventListener("click", () => {
state.assignment = {};
renderAll();
});
// Initialize
loadLevel(0);

