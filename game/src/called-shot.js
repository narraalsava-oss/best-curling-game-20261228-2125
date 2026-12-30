// called-shot.js — the skip's call: five named shots, a glowing target
// ring on the ice, and a MADE / CLOSE / MISSED grade when the stone rests.
// The match score stays pure curling; the call is the plan made visible.

import { SHEET, dist, inHouse, inFreeGuardZone } from "./physics-stone.js";

export const CALLS = [
  { key: "1", id: "draw",  name: "DRAW",       ring: "THE FOUR-FOOT", weight: 54 },
  { key: "2", id: "guard", name: "GUARD",      ring: "CENTRE GUARD",  weight: 40 },
  { key: "3", id: "hit",   name: "HIT & ROLL", ring: "THE COUNTER",   weight: 82 },
  { key: "4", id: "freeze",name: "FREEZE",     ring: "ON THE COUNTER",weight: 56 },
  { key: "5", id: "peel",  name: "PEEL",       ring: "THE GUARD",     weight: 86 },
];

export function callById(id) { return CALLS.find((c) => c.id === id) || CALLS[0]; }

function nearestOpponent(stones, team, filter) {
  const foes = stones.filter((s) => !s.removed && s.team !== team && filter(s));
  foes.sort((a, b) => dist(a.x, a.y, SHEET.teeX, SHEET.centreY)
                    - dist(b.x, b.y, SHEET.teeX, SHEET.centreY));
  return foes[0] || null;
}

// Where the skip's broom sits for this call, and how big the ring is.
export function callTarget(callId, stones, team) {
  const tee = { x: SHEET.teeX, y: SHEET.centreY };
  if (callId === "guard") return { x: 742, y: SHEET.centreY, r: 62, label: "CENTRE GUARD" };
  if (callId === "hit" || callId === "freeze") {
    const counter = nearestOpponent(stones, team, inHouse);
    if (counter) {
      if (callId === "freeze") {
        // Freeze: come to rest touching the counter's near side.
        const back = Math.atan2(counter.y - SHEET.centreY, counter.x - SHEET.hackX);
        return { x: counter.x - Math.cos(back) * 52, y: counter.y - Math.sin(back) * 52,
                 r: 58, label: "FREEZE ON IT", stoneId: counter.id };
      }
      return { x: counter.x, y: counter.y, r: 64, label: "REMOVE + ROLL", stoneId: counter.id };
    }
  }
  if (callId === "peel") {
    const guard = nearestOpponent(stones, team, inFreeGuardZone);
    if (guard) return { x: guard.x, y: guard.y, r: 64, label: "PEEL THE GUARD", stoneId: guard.id };
  }
  return { ...tee, r: 74, label: callId === "draw" ? "DRAW TO THE FOUR-FOOT" : "DRAW TO THE BUTTON" };
}

// Grade a rested throw against the call that was on the ice.
export function gradeCall(callId, target, thrown, stonesBefore, stonesAfter) {
  const was = new Map(stonesBefore.map((s) => [s.id, s]));
  const targetStoneGone = target.stoneId != null
    && stonesAfter.every((s) => s.id !== target.stoneId || s.removed || !inHouse(s));
  const guardGone = target.stoneId != null
    && stonesAfter.every((s) => s.id !== target.stoneId || s.removed);
  const d = dist(thrown.x, thrown.y, target.x, target.y);
  const shooterInHouse = !thrown.removed && inHouse(thrown);

  if (callId === "hit") {
    if (targetStoneGone && shooterInHouse) return grade("MADE", "counter gone, shooter stayed");
    if (targetStoneGone) return grade("CLOSE", "counter gone, shooter rolled out");
    if (shooterInHouse && d < 132) return grade("CLOSE", "rolled in, counter survived");
    return grade("MISSED", "the counter still counts");
  }
  if (callId === "peel") {
    if (guardGone && thrown.removed) return grade("MADE", "guard peeled, shooter followed it out");
    if (guardGone) return grade("CLOSE", "guard gone, shooter stayed in play");
    return grade("MISSED", "the guard still stands");
  }
  if (callId === "freeze") {
    const counter = stonesAfter.find((s) => s.id === target.stoneId);
    if (counter && !counter.removed && !thrown.removed) {
      const gap = dist(thrown.x, thrown.y, counter.x, counter.y);
      if (gap < 62) return grade("MADE", "frozen onto the counter");
      if (gap < 112) return grade("CLOSE", "nearly touching");
    }
    return grade("MISSED", "no freeze — it sits open");
  }
  if (callId === "guard") {
    if (!thrown.removed && inFreeGuardZone(thrown) && d < 106) return grade("MADE", "guard on the centre line");
    if (!thrown.removed && inFreeGuardZone(thrown)) return grade("CLOSE", "a guard, off the call");
    return grade("MISSED", thrown.removed ? "through the house — no guard" : "it slid into the house");
  }
  // Draw (and the fallback call when no counter exists).
  if (!thrown.removed && d <= 78) return grade("MADE", "on the called ring");
  if (!thrown.removed && inHouse(thrown)) return grade("CLOSE", "in the house, off the ring");
  void was;
  return grade("MISSED", thrown.removed ? "never reached the house" : "short of the rings");
}

function grade(level, note) {
  return { level, note, points: level === "MADE" ? 2 : level === "CLOSE" ? 1 : 0 };
}

export function emptyTally() { return { MADE: 0, CLOSE: 0, MISSED: 0 }; }
