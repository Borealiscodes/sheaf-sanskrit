/**
 * src/sheaf.js
 * Pure cellular sheaf engine for Sanskrit morphological & phonological puzzles.
 *
 * Mathematical mapping:
 *  - 0-cells (vertices): Syntactic or phonological slots (e.g., Agent, Object, Action).
 *  - Stalks F(v): Finite sets of candidate Morpheme sections over each vertex v.
 *  - 1-cells (edges): Directed incidence relations e = (u -> v) carrying restriction rules.
 *  - Coboundary delta^0(s): Evaluates compatibility F_{u <= e}(s_u) == F_{v <= e}(s_v) on every edge.
 *  - Global Section H^0(X; F): An assignment s where every edge has zero coboundary tension.
 */

const VOWELS = new Set(["a", "ā", "i", "ī", "u", "ū", "ṛ", "ṝ", "ḷ", "e", "ai", "o", "au"]);

/**
 * Registry of restriction map compatibility rules for 1-cells (edges).
 * Each rule returns { ok: boolean, state: "pass" | "tension", message: string }.
 */
export const RESTRICTION_RULES = {
  /**
   * Kartṛ (Agent) <-> Kriyā (Verb):
   * Agent must be in Nominative (1st) case and agree in grammatical number & person with the verb.
   */
  karta_verb(edge, su, sv) {
    if (su.case !== "nom") {
      return {
        ok: false,
        state: "tension",
        message: `Coboundary tension on ${edge.u} → ${edge.v}: Agent (Kartṛ) must be Nominative (1st case), but "${su.iast}" is ${su.caseLabel}.`,
      };
    }
    if (su.number !== sv.number) {
      return {
        ok: false,
        state: "tension",
        message: `Coboundary tension on ${edge.u} → ${edge.v}: Number mismatch — "${su.iast}" is ${su.numberLabel}, while "${sv.iast}" is ${sv.numberLabel}.`,
      };
    }
    const expectedPerson = su.person || 3;
    if (expectedPerson !== sv.person) {
      return {
        ok: false,
        state: "tension",
        message: `Coboundary tension on ${edge.u} → ${edge.v}: Person mismatch — "${su.iast}" requires ${expectedPerson}p, while "${sv.iast}" is ${sv.person}p.`,
      };
    }
    return {
      ok: true,
      state: "pass",
      message: `Agree: "${su.iast}" (Nominative, ${su.numberLabel}) aligns with "${sv.iast}".`,
    };
  },

  /**
   * Kriyā (Transitive Verb) <-> Karman (Direct Object):
   * Direct object must stand in Accusative (2nd) case.
   */
  karma_case(edge, _su, sv) {
    if (sv.case !== "acc") {
      return {
        ok: false,
        state: "tension",
        message: `Coboundary tension on ${edge.u} → ${edge.v}: Direct object (Karman) requires Accusative (2nd case), but "${sv.iast}" is ${sv.caseLabel}.`,
      };
    }
    return {
      ok: true,
      state: "pass",
      message: `Agree: "${sv.iast}" is in Accusative (2nd) case.`,
    };
  },

  /**
   * Viśeṣaṇa (Adjective/Modifier) <-> Viśeṣya (Head Noun):
   * Must agree in gender, case, and number (samānādhikaraṇa).
   */
  modifier_noun(edge, su, sv) {
    if (su.gender !== sv.gender || su.case !== sv.case || su.number !== sv.number) {
      return {
        ok: false,
        state: "tension",
        message: `Coboundary tension on ${edge.u} → ${edge.v}: Modifier "${su.iast}" (${su.gender}, ${su.caseLabel}, ${su.numberLabel}) must match "${sv.iast}" (${sv.gender}, ${sv.caseLabel}, ${sv.numberLabel}).`,
      };
    }
    return {
      ok: true,
      state: "pass",
      message: `Agree: "${su.iast}" and "${sv.iast}" share gender, case, and number.`,
    };
  },

  /**
   * Guṇa Vowel Sandhi (-a/-ā + i-/ī- -> -e-):
   * Checks boundary phonemes across adjacent 0-cells.
   */
  guna_sandhi(edge, su, sv) {
    const validEnd = su.endSound === "a" || su.endSound === "ā";
    const validStart = sv.startSound === "i" || sv.startSound === "ī";
    if (validEnd && validStart) {
      return {
        ok: true,
        state: "pass",
        message: `Agree: Guṇa Sandhi triggers (-${su.endSound} + ${sv.startSound}- → -e-), yielding "${edge.mergedPreview || `${su.iast} + ${sv.iast}`}".`,
      };
    }
    return {
      ok: false,
      state: "tension",
      message: `Coboundary tension on ${edge.u} → ${edge.v}: Guṇa Sandhi needs final -a/-ā meeting initial i-/ī-, got -${su.endSound} + ${sv.startSound}-.`,
    };
  },

  /**
   * Savarṇa-dīrgha (Homogeneous Long Vowel) Sandhi (-a/-ā + a-/ā- -> -ā-):
   */
  dirgha_sandhi(edge, su, sv) {
    const validEnd = su.endSound === "a" || su.endSound === "ā";
    const validStart = sv.startSound === "a" || sv.startSound === "ā";
    if (validEnd && validStart) {
      return {
        ok: true,
        state: "pass",
        message: `Agree: Savarṇa-dīrgha Sandhi lengthens (-${su.endSound} + ${sv.startSound}- → -ā-), yielding "${edge.mergedPreview || `${su.iast} + ${sv.iast}`}".`,
      };
    }
    return {
      ok: false,
      state: "tension",
      message: `Coboundary tension on ${edge.u} → ${edge.v}: Homogeneous long vowel sandhi requires -a/-ā + a-/ā-, got -${su.endSound} + ${sv.startSound}-.`,
    };
  },

  /**
   * Voiced Consonant / Visarga-to-o Sandhi (-aḥ + voiced consonant -> -o):
   */
  visarga_o_sandhi(edge, su, sv) {
    const isAh = su.endSound === "aḥ";
    const isVoicedNonVowel = sv.voiced === true && !VOWELS.has(sv.startSound);
    if (isAh && isVoicedNonVowel) {
      return {
        ok: true,
        state: "pass",
        message: `Agree: Final -aḥ before voiced "${sv.startSound}-" transforms to -o ("${edge.mergedPreview || `${su.iast} + ${sv.iast}`}").`,
      };
    }
    return {
      ok: false,
      state: "tension",
      message: `Coboundary tension on ${edge.u} → ${edge.v}: Requires final -aḥ followed by a voiced consonant, got -${su.endSound} + ${sv.startSound}-.`,
    };
  },
};

/**
 * Evaluate a single 1-cell (edge) under a local assignment.
 */
export function evaluateEdge(edge, su, sv) {
  if (!su || !sv) {
    const missing = !su && !sv ? `"${edge.u}" and "${edge.v}"` : !su ? `"${edge.u}"` : `"${edge.v}"`;
    return {
      ok: false,
      state: "incomplete",
      message: `Incomplete edge ${edge.u} → ${edge.v}: Select a form for ${missing}.`,
    };
  }
  const ruleFn = RESTRICTION_RULES[edge.ruleType];
  if (!ruleFn) {
    return {
      ok: false,
      state: "error",
      message: `Unknown restriction rule "${edge.ruleType}" on edge ${edge.u} → ${edge.v}.`,
    };
  }
  return ruleFn(edge, su, sv);
}

/**
 * Compute the full 0-coboundary delta^0(s) across all 1-cells of a puzzle level.
 */
export function computeCoboundary(level, assignment) {
  const edgeResults = level.edges.map((edge) => ({
    edge,
    ...evaluateEdge(edge, assignment[edge.u], assignment[edge.v]),
  }));

  const isGlobalSection = edgeResults.length > 0 && edgeResults.every((r) => r.ok);
  const tensionCount = edgeResults.filter((r) => r.state === "tension").length;
  const incompleteCount = edgeResults.filter((r) => r.state === "incomplete").length;

  return {
    isGlobalSection,
    tensionCount,
    incompleteCount,
    edgeResults,
  };
}

/**
 * Enumerate all valid global sections H^0(X; F) for a given level.
 * Used by tests/sheaf.test.js to guarantee every puzzle is mathematically solvable.
 */
export function findGlobalSections(level) {
  const vertexIds = level.vertices.map((v) => v.id);
  const solutions = [];

  function backtrack(idx, current) {
    if (idx === vertexIds.length) {
      const { isGlobalSection } = computeCoboundary(level, current);
      if (isGlobalSection) {
        solutions.push({ ...current });
      }
      return;
    }
    const vid = vertexIds[idx];
    const stalk = level.stalks[vid] || [];
    for (const morpheme of stalk) {
      current[vid] = morpheme;
      backtrack(idx + 1, current);
    }
    delete current[vid];
  }

  backtrack(0, {});
  return solutions;
}
