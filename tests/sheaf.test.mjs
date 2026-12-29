/**
 * tests/sheaf.test.mjs
 * Zero-dependency Node.js test suite (node:test + node:assert/strict)
 * verifying cellular sheaf restriction maps, coboundary obstructions,
 * and H^0 global-section solvability across all Sanskrit levels.
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  RESTRICTION_RULES,
  evaluateEdge,
  computeCoboundary,
  findGlobalSections,
} from "../src/sheaf.js";
import { LEVELS } from "../src/levels.js";

test("Every curriculum level has at least one valid H^0 global section", () => {
  assert.ok(LEVELS.length >= 5, "Expected at least 5 progressive levels");

  for (const level of LEVELS) {
    const solutions = findGlobalSections(level);
    assert.ok(
      solutions.length >= 1,
      `Level "${level.id}" has 0 global sections (H^0 is empty)!`
    );
  }
});

test("Every level has a bounded, non-empty set of valid H^0 global sections", () => {
  const expectedCounts = {
    "level-1-karaka-triangle": 2, // singular ("vīraḥ ... paśyati") & plural ("vīrāḥ ... paśyanti")
    "level-2-guna-sandhi": 1,
    "level-3-modifier-agreement": 1,
    "level-4-dirgha-sandhi": 1,
    "level-5-visarga-o-sandhi": 1,
  };

  for (const level of LEVELS) {
    const solutions = findGlobalSections(level);
    assert.equal(
      solutions.length,
      expectedCounts[level.id],
      `Level "${level.id}" expected ${expectedCounts[level.id]} global section(s), found ${solutions.length}.`
    );
  }
});

test("Level 1 (Kāraka Triangle): detects case & number coboundary tension", () => {
  const level1 = LEVELS[0];
  const agentNomSg = level1.stalks.agent.find((m) => m.id === "virah");
  const agentAccSg = level1.stalks.agent.find((m) => m.id === "viram");
  const agentNomPl = level1.stalks.agent.find((m) => m.id === "virah-pl");
  const verbSg = level1.stalks.action.find((m) => m.id === "pasyati");
  const objNomSg = level1.stalks.object.find((m) => m.id === "candrah");
  const objAccSg = level1.stalks.object.find((m) => m.id === "candram");

  // 1. Valid global section: vīraḥ candram paśyati
  const valid = computeCoboundary(level1, {
    agent: agentNomSg,
    action: verbSg,
    object: objAccSg,
  });
  assert.equal(valid.isGlobalSection, true);
  assert.equal(valid.tensionCount, 0);

  // 2. Accusative agent causes tension on Kartṛ -> Kriyā
  const badCase = computeCoboundary(level1, {
    agent: agentAccSg,
    action: verbSg,
    object: objAccSg,
  });
  assert.equal(badCase.isGlobalSection, false);
  assert.equal(badCase.tensionCount, 1);

  // 3. Plural agent + singular verb causes number tension
  const badNumber = computeCoboundary(level1, {
    agent: agentNomPl,
    action: verbSg,
    object: objAccSg,
  });
  assert.equal(badNumber.isGlobalSection, false);
  assert.match(badNumber.edgeResults[0].message, /Number mismatch/);

  // 4. Nominative object causes tension on Kriyā -> Karman
  const badObject = computeCoboundary(level1, {
    agent: agentNomSg,
    action: verbSg,
    object: objNomSg,
  });
  assert.equal(badObject.isGlobalSection, false);
  assert.match(badObject.edgeResults[1].message, /Accusative/);
});

test("Level 2 (Guṇa Sandhi): -ā + i- passes while -t + i- or -ā + a- fails", () => {
  const level2 = LEVELS[1];
  const tatha = level2.stalks.left_word.find((m) => m.id === "tatha");
  const tat = level2.stalks.left_word.find((m) => m.id === "tat");
  const iti = level2.stalks.right_word.find((m) => m.id === "iti");
  const atra = level2.stalks.right_word.find((m) => m.id === "atra");

  assert.equal(
    computeCoboundary(level2, { left_word: tatha, right_word: iti }).isGlobalSection,
    true
  );
  assert.equal(
    computeCoboundary(level2, { left_word: tat, right_word: iti }).isGlobalSection,
    false
  );
  assert.equal(
    computeCoboundary(level2, { left_word: tatha, right_word: atra }).isGlobalSection,
    false
  );
});

test("Level 3 (Samānādhikaraṇa): enforces gender, case, and number agreement", () => {
  const level3 = LEVELS[2];
  const prajnahM = level3.stalks.modifier.find((m) => m.id === "prajnah");
  const prajnaF = level3.stalks.modifier.find((m) => m.id === "prajna-f");
  const munih = level3.stalks.agent.find((m) => m.id === "munih");
  const vadati = level3.stalks.action.find((m) => m.id === "vadati");
  const satyam = level3.stalks.object.find((m) => m.id === "satyam");

  // Feminine adjective with masculine noun fails
  const genderMismatch = computeCoboundary(level3, {
    modifier: prajnaF,
    agent: munih,
    action: vadati,
    object: satyam,
  });
  assert.equal(genderMismatch.isGlobalSection, false);
  assert.equal(genderMismatch.tensionCount, 1);

  // Masculine adjective with masculine noun succeeds
  const valid = computeCoboundary(level3, {
    modifier: prajnahM,
    agent: munih,
    action: vadati,
    object: satyam,
  });
  assert.equal(valid.isGlobalSection, true);
});

test("Level 5 (Dual-Edge Visarga-to-O Sandhi): enforces both syntax and voiced consonant boundary", () => {
  const level5 = LEVELS[4];
  const ramah = level5.stalks.agent.find((m) => m.id === "ramah");
  const harih = level5.stalks.agent.find((m) => m.id === "harih");
  const gacchati = level5.stalks.action.find((m) => m.id === "gacchati");
  const tisthati = level5.stalks.action.find((m) => m.id === "tiṣṭhati");
  const vanam = level5.stalks.destination.find((m) => m.id === "vanam");

  // hariḥ (ends in -iḥ, not -aḥ) passes syntax edge but fails visarga_o_sandhi edge
  const wrongEndSound = computeCoboundary(level5, {
    agent: harih,
    action: gacchati,
    destination: vanam,
  });
  assert.equal(wrongEndSound.isGlobalSection, false);
  assert.equal(wrongEndSound.tensionCount, 1);

  // rāmaḥ + tiṣṭhati (unvoiced t-) fails visarga_o_sandhi edge
  const unvoicedFollow = computeCoboundary(level5, {
    agent: ramah,
    action: tisthati,
    destination: vanam,
  });
  assert.equal(unvoicedFollow.isGlobalSection, false);
  assert.equal(unvoicedFollow.tensionCount, 1);

  // rāmaḥ + gacchati + vanam passes all 3 edges
  const valid = computeCoboundary(level5, {
    agent: ramah,
    action: gacchati,
    destination: vanam,
  });
  assert.equal(valid.isGlobalSection, true);
});

test("Incomplete assignments report 'incomplete' state cleanly without throwing", () => {
  const level1 = LEVELS[0];
  const res = computeCoboundary(level1, {});
  assert.equal(res.isGlobalSection, false);
  assert.equal(res.incompleteCount, level1.edges.length);
  assert.equal(res.tensionCount, 0);
});

test("All edge ruleTypes referenced in LEVELS exist in RESTRICTION_RULES", () => {
  for (const level of LEVELS) {
    for (const edge of level.edges) {
      assert.ok(
        Object.hasOwn(RESTRICTION_RULES, edge.ruleType),
        `Unknown ruleType "${edge.ruleType}" in level "${level.id}"`
      );
      const incomplete = evaluateEdge(edge, undefined, undefined);
      assert.equal(incomplete.state, "incomplete");
    }
  }
});
