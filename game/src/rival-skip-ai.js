// rival-skip-ai.js — the rival skip thinks in candidate throws: it
// simulates aim / weight / spin combinations through the same physics,
// scores each resting position by match state, and plays the best line
// with scatter set by its ladder rank. No random heaves.

import { SHEET, clamp, dist, inHouse, inFreeGuardZone, simulateThrow } from "./physics-stone.js";
import { scoreEnd, guardsProtected } from "./match-rules.js";

// How good a resting sheet is for `team`: counting stones dominate, then
// shot stone, guards in front of counters, and stones buried behind cover.
export function evaluateSheet(stones, team, thrownThisEnd) {
  const foe = team === "crimson" ? "gold" : "crimson";
  const result = scoreEnd(stones);
  let value = 0;
  if (result.team === team) value += 34 * result.points;
  if (result.team === foe) value -= 34 * result.points;
  for (const s of stones) {
    if (s.removed) continue;
    const d = dist(s.x, s.y, SHEET.teeX, SHEET.centreY);
    const sign = s.team === team ? 1 : -1;
    if (inHouse(s)) value += sign * clamp(30 - d / 9, 4, 30);
    if (inFreeGuardZone(s)) {
      // A centre guard is a wall; a corner guard is a door left open.
      const centre = 1 - Math.min(1, Math.abs(s.y - SHEET.centreY) / 260);
      value += sign * (5 + 13 * centre) * (guardsProtected(thrownThisEnd) ? 1.25 : 0.8);
    }
  }
  // Shot stone (closest to the button) is worth its own premium.
  const inPlay = stones.filter((s) => !s.removed && inHouse(s))
    .sort((a, b) => dist(a.x, a.y, SHEET.teeX, SHEET.centreY)
                  - dist(b.x, b.y, SHEET.teeX, SHEET.centreY));
  if (inPlay.length) value += inPlay[0].team === team ? 16 : -16;
  return value;
}

function candidatePlans(match, team) {
  const plans = [];
  const foeCounters = match.stones.filter((s) => !s.removed && s.team !== team && inHouse(s));
  const ownCounters = match.stones.filter((s) => !s.removed && s.team === team && inHouse(s));
  const hasHammer = match.hammer === team;
  const early = match.thrownThisEnd < 6;
  const late = match.thrownThisEnd >= 12;

  const add = (label, aimY, weights, bonus) => {
    for (const spin of [1, -1]) for (const weight of weights) {
      plans.push({ label, aimY, weight, spin, bonus });
    }
  };
  // Draws to the button and the four-foot, both turns.
  for (const dy of [-92, -46, 0, 46, 92]) add("draw", SHEET.centreY + dy, [52, 54, 56, 58], 0);
  // Guards: centre without hammer early, corners with hammer (play for two).
  if (early && !hasHammer) for (const dy of [-36, 0, 36]) add("centre guard", SHEET.centreY + dy, [38, 40, 42], 7);
  if (early && hasHammer) for (const dy of [-172, -136, 136, 172]) add("corner guard", SHEET.centreY + dy, [38, 40, 42], 7);
  // Come around a guard: draw weight aimed wide of the house centre.
  for (const dy of [-168, -130, 130, 168]) add("come-around", SHEET.centreY + dy, [53, 55, 57], 2);
  // Takeouts and peels on whatever is standing.
  for (const s of foeCounters) {
    add("takeout", s.y, [78, 84, 90], late ? 5 : 1);
    add("hit & roll", s.y + (s.y < SHEET.centreY ? -34 : 34), [72, 77], 3);
    add("freeze", s.y, [55, 57, 59], 2);
  }
  for (const s of match.stones.filter((x) => !x.removed && x.team !== team && inFreeGuardZone(x))) {
    if (!guardsProtected(match.thrownThisEnd)) add("peel", s.y, [82, 88], 4);
  }
  // With hammer late and nothing to beat, a blank keeps hammer: throw through.
  if (hasHammer && late && ownCounters.length === 0 && foeCounters.length === 0) {
    add("blank it", SHEET.centreY, [94], 9);
  }
  return plans;
}

// Pick the rival's throw. `rand` is injected so scenes stay deterministic.
export function chooseRivalThrow(match, team, rival, rand = Math.random) {
  let best = null;
  for (const plan of candidatePlans(match, team)) {
    const sim = simulateThrow(match.stones, team, plan.aimY, plan.weight, plan.spin);
    let value = evaluateSheet(sim.stones, team, match.thrownThisEnd + 1) + plan.bonus;
    // Burning a protected guard is illegal play; the AI never plans it.
    if (guardsProtected(match.thrownThisEnd)) {
      const before = match.stones.filter((s) => !s.removed && inFreeGuardZone(s)).length;
      const after = sim.stones.filter((s) => !s.removed && inFreeGuardZone(s) && s.id !== sim.thrown.id).length;
      if (after < before) value -= 400;
    }
    if (!best || value > best.value) best = { ...plan, value };
  }
  // Ladder scatter: legends repeat their weight, rookies wander.
  const aimY = best.aimY + (rand() * 2 - 1) * rival.error * 1.6;
  const weight = clamp(best.weight + (rand() * 2 - 1) * rival.error * 0.22, 34, 100);
  return { aimY, weight, spin: best.spin, label: best.label };
}
