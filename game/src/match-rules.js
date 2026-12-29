// match-rules.js — real curling bookkeeping: six ends, eight stones a
// team, hammer transfer, steal / force / blank language, the five-rock
// free-guard rule, an extra end on a tie, and the rival-skip ladder.

import { SHEET, dist, inHouse, inFreeGuardZone } from "./physics-stone.js";
import { emptyTally } from "./called-shot.js";

export const ENDS_IN_MATCH = 6;
export const STONES_PER_TEAM = 8;

// Six rival skips of the midnight mountain club, rising in accuracy.
// error = aim/weight scatter the AI adds after choosing its best line.
export const RIVAL_LADDER = [
  { name: "MARTA VOSS",    title: "Club Rookie",      error: 26 },
  { name: "ELIAS BRANT",   title: "League Regular",   error: 20 },
  { name: "SOFIA LINDQVIST", title: "Regional Skip",  error: 15 },
  { name: "TOMAS REYES",   title: "National Circuit", error: 11 },
  { name: "INGRID HALVORSEN", title: "Tour Veteran",  error: 7 },
  { name: "THE OLD SKIP",  title: "Mountain Legend",  error: 4 },
];

export function newMatch(rivalIndex = 0) {
  return {
    rivalIndex,
    end: 1, extraEnd: false,
    hammer: "gold",                 // rival starts with hammer; earn it back
    score: { crimson: 0, gold: 0 },
    endScores: [],                  // {crimson, gold, hammer, word}
    stones: [], thrownThisEnd: 0,
    tally: emptyTally(),
    lastEndWord: "",
    winner: null,
  };
}

// Non-hammer throws first, then teams alternate: 16 stones an end.
export function teamToThrow(match) {
  const first = match.hammer === "crimson" ? "gold" : "crimson";
  return match.thrownThisEnd % 2 === 0 ? first : match.hammer;
}
export function shotNumberFor(match, team) {
  let n = 0;
  for (let i = 0; i < match.thrownThisEnd; i++) {
    const first = match.hammer === "crimson" ? "gold" : "crimson";
    if ((i % 2 === 0 ? first : match.hammer) === team) n++;
  }
  return Math.min(n + 1, STONES_PER_TEAM);
}

// Only the team closest to the button scores, one per stone inside the
// opponent's best, and only stones touching the house count.
export function scoreEnd(stones) {
  const counting = stones.filter((s) => !s.removed && inHouse(s))
    .map((s) => ({ team: s.team, d: dist(s.x, s.y, SHEET.teeX, SHEET.centreY) }))
    .sort((a, b) => a.d - b.d);
  if (!counting.length) return { team: null, points: 0 };
  const team = counting[0].team;
  let points = 0;
  for (const c of counting) { if (c.team !== team) break; points++; }
  return { team, points };
}

export function endWord(match, result) {
  if (!result.team) return "BLANK END — hammer stays";
  const hammerScored = result.team === match.hammer;
  if (!hammerScored) return `STEAL of ${result.points} — no hammer, still scored`;
  if (result.points === 1) return "FORCED to 1 — hammer held to a single";
  if (result.points === 2) return "DEUCE — hammer converted for two";
  return `BIG END — ${result.points} with hammer`;
}

// Apply a finished end: score, hammer transfer, next end or match result.
export function finishEnd(match) {
  const result = scoreEnd(match.stones);
  const word = endWord(match, result);
  const row = { crimson: 0, gold: 0, hammer: match.hammer, word };
  if (result.team) {
    row[result.team] = result.points;
    match.score[result.team] += result.points;
    match.hammer = result.team === "crimson" ? "gold" : "crimson"; // scorer gives it up
  }
  match.endScores.push(row);
  match.lastEndWord = word;
  const endsPlayed = match.endScores.length;
  if (endsPlayed >= ENDS_IN_MATCH && match.score.crimson !== match.score.gold) {
    match.winner = match.score.crimson > match.score.gold ? "crimson" : "gold";
  } else if (endsPlayed >= ENDS_IN_MATCH) {
    match.extraEnd = true;          // tied: one more end decides it
    match.end = ENDS_IN_MATCH + 1;
  } else {
    match.end = endsPlayed + 1;
  }
  match.stones = [];
  match.thrownThisEnd = 0;
  return { result, word };
}

// Five-rock rule: guards in the free-guard zone may not be removed until
// the fifth stone of the end has been delivered.
export function guardsProtected(thrownThisEnd) { return thrownThisEnd < 5; }
export function protectedGuards(stones, thrownThisEnd) {
  if (!guardsProtected(thrownThisEnd)) return [];
  return stones.filter((s) => !s.removed && inFreeGuardZone(s));
}

// A stone that never reaches the hog line (and touched nothing) is gone.
export function hogLineRemoval(stone) {
  return !stone.removed && !stone.hitSomething && stone.x + SHEET.stoneR < SHEET.hogX;
}
