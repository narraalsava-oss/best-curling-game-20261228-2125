// hammer-puzzles.js — Hammer Puzzles: 24 set-piece hammer ends in a
// six-chapter season, four puzzles per rival skip. Each puzzle presets
// the stones, hands crimson the hammer (sometimes with a rival reply
// in between), and grades the rested end in stars: score, score two
// or make the call, then the big end. Progress saves locally; solving
// a puzzle unlocks the next. Played through the same physics,
// sweeping and called shots as the match — no separate mini-game.

import { VIEW, TEAMS } from "./physics-stone.js";
import { RIVAL_LADDER, scoreEnd } from "./match-rules.js";

export const PUZZLES_PER_CHAPTER = 4;
export const TOTAL_PUZZLES = 24;
export const TOTAL_STARS = TOTAL_PUZZLES * 3;
export const CHAPTER_SHORT = ["MARTA", "ELIAS", "SOFIA", "TOMAS", "INGRID", "OLD SKIP"];
const SAVE_KEY = "call-it-carve-it-hammer-puzzles-v1";

// Puzzle stones are [team, x, y] on the sheet (house centre 1032,392).
// kind "score": stars for scoring. kind "save": gold is counting and
// the first star is killing the steal. throws lists who delivers, in
// order; crimson always holds the last stone.
export const PUZZLES = [
  // Chapter 1 — Marta Voss: draw school.
  { name: "Open Button", call: "draw", kind: "score",
    brief: "One gold stone wide, yours second. Draw to the button and make it two.",
    stones: [["gold", 1104, 458], ["crimson", 1006, 448]] },
  { name: "Behind Your Guard", call: "draw", kind: "score",
    brief: "Your centre guard is up. Come around it and bury the draw.",
    stones: [["crimson", 872, 392], ["gold", 1078, 344], ["crimson", 1018, 452]] },
  { name: "Corner Door", call: "draw", kind: "score",
    brief: "Gold guards the corner, the centre is open. Walk through the door.",
    stones: [["gold", 884, 512], ["gold", 1052, 330], ["crimson", 996, 420]] },
  { name: "Freeze the Counter", call: "freeze", kind: "score",
    brief: "Gold sits shot. Freeze on it — or hit it out and stay for two.",
    stones: [["gold", 1044, 384], ["crimson", 1002, 448], ["gold", 1120, 452]] },
  // Chapter 2 — Elias Brant: guards and come-arounds.
  { name: "Centre Wall", call: "draw", kind: "score",
    brief: "A gold wall on the centre line. Carve around it, late and quiet.",
    stones: [["gold", 872, 392], ["gold", 1064, 428], ["crimson", 1008, 344]] },
  { name: "Double Guard", call: "draw", kind: "score",
    brief: "Two staggered guards, gold shot behind them. Thread it or take it out.",
    stones: [["gold", 856, 356], ["gold", 888, 428], ["gold", 1048, 392],
             ["crimson", 1010, 458]] },
  { name: "Corner Pair", call: "draw", kind: "score",
    brief: "Both corners are yours and you sit shot. Draw the second counter in.",
    stones: [["crimson", 876, 282], ["crimson", 876, 502], ["gold", 1088, 392],
             ["crimson", 1000, 392]] },
  { name: "Kill the Steal", call: "hit", kind: "save",
    brief: "Gold is shot behind its guard. Kill the steal before it kills the end.",
    stones: [["gold", 872, 392], ["gold", 1040, 380], ["crimson", 1006, 436]] },
  // Chapter 3 — Sofia Lindqvist: takeout school.
  { name: "Remove the Counter", call: "hit", kind: "score",
    brief: "Hit and roll behind your guard. Counter out, shooter stays.",
    stones: [["gold", 1046, 352], ["crimson", 1002, 448], ["gold", 1138, 452],
             ["crimson", 872, 392]] },
  { name: "Double Trouble", call: "hit", kind: "score",
    brief: "Two gold counters side by side. One stone, both gone — that is the shot.",
    stones: [["gold", 1024, 368], ["gold", 1058, 404], ["crimson", 990, 446],
             ["crimson", 1108, 330]] },
  { name: "Hit Behind Cover", call: "hit", kind: "score",
    brief: "The counter hides behind a guard. Take the angle, not the guard.",
    stones: [["gold", 884, 330], ["gold", 1068, 348], ["crimson", 1016, 452],
             ["gold", 1112, 430]] },
  { name: "Roll to the Button", call: "hit", kind: "score",
    brief: "Gold shot, yours wide. Hit it and roll to the button for two.",
    stones: [["gold", 1018, 404], ["crimson", 1076, 330], ["gold", 1104, 462],
             ["crimson", 964, 320]] },
  // Chapter 4 — Tomas Reyes: freezes, raises, first rival replies.
  { name: "Freeze Frame", call: "freeze", kind: "score",
    brief: "Gold is frozen on the button. Freeze onto it or blast it out.",
    stones: [["gold", 1036, 398], ["crimson", 1000, 452], ["gold", 1092, 330]] },
  { name: "Raise It In", call: "draw", kind: "score",
    brief: "Your short stone waits in front. Raise it in and follow it home.",
    stones: [["crimson", 952, 392], ["gold", 1052, 428], ["crimson", 1008, 330]] },
  { name: "Peel and Score", call: "peel", kind: "score",
    brief: "Peel the guard, survive the reply, then draw with hammer.",
    throws: ["crimson", "gold", "crimson"],
    stones: [["gold", 872, 392], ["gold", 1060, 420], ["crimson", 1006, 352]] },
  { name: "Corner Freeze", call: "freeze", kind: "score",
    brief: "Freeze the corner counter, answer the reply, finish with hammer.",
    throws: ["crimson", "gold", "crimson"],
    stones: [["gold", 1066, 444], ["crimson", 1012, 340], ["gold", 888, 300]] },
  // Chapter 5 — Ingrid Halvorsen: steal-killers.
  { name: "Steal Killer", call: "hit", kind: "save",
    brief: "Gold counts two behind a guard. This is the steal that ends seasons.",
    stones: [["gold", 872, 392], ["gold", 1030, 386], ["gold", 1062, 424],
             ["crimson", 998, 448]] },
  { name: "Cluttered Four-Foot", call: "draw", kind: "save",
    brief: "Four stones in the four-foot and gold is shot. Find the one gap.",
    stones: [["gold", 1018, 372], ["gold", 1050, 416], ["crimson", 1002, 420],
             ["crimson", 1088, 352], ["gold", 1124, 448]] },
  { name: "Guarded Steal", call: "hit", kind: "save",
    brief: "Two guards, gold shot. Peel, hit, draw — just do not let it steal.",
    stones: [["gold", 856, 368], ["gold", 892, 424], ["gold", 1044, 392],
             ["crimson", 1006, 456]] },
  { name: "Two to Save", call: "hit", kind: "save",
    brief: "Two stones and a rival reply between them. Save the end in stages.",
    throws: ["crimson", "gold", "crimson"],
    stones: [["gold", 1026, 404], ["gold", 1070, 360], ["crimson", 996, 352],
             ["crimson", 876, 500]] },
  // Chapter 6 — The Old Skip: championship set pieces.
  { name: "The Legend's Guard", call: "draw", kind: "score",
    brief: "A double wall with one gap. The Old Skip left it open on purpose.",
    stones: [["gold", 864, 344], ["gold", 864, 440], ["gold", 1058, 392],
             ["crimson", 1008, 448], ["crimson", 1096, 320]] },
  { name: "Split the House", call: "hit", kind: "score",
    brief: "You sit shot, gold owns both sides. Split them and count two.",
    stones: [["crimson", 1000, 392], ["gold", 1052, 356], ["gold", 1052, 428],
             ["gold", 872, 392]] },
  { name: "Hammer or Nothing", call: "draw", kind: "score",
    brief: "Set it up, take the reply, convert with hammer. Or nothing.",
    throws: ["crimson", "gold", "crimson"],
    stones: [["gold", 1040, 378], ["crimson", 1004, 440], ["gold", 1108, 448],
             ["gold", 880, 300], ["crimson", 880, 492]] },
  { name: "The Last Stone", call: "hit", kind: "save",
    brief: "Gold on the button, guards up, season on the line. Last stone wins.",
    throws: ["crimson", "gold", "crimson"],
    stones: [["gold", 1028, 390], ["gold", 1056, 430], ["crimson", 1002, 448],
             ["crimson", 1092, 330], ["gold", 868, 356], ["gold", 896, 436]] },
];

export function puzzleChapter(index) { return Math.floor(index / PUZZLES_PER_CHAPTER); }
export function puzzleThrows(puzzle) { return puzzle.throws || ["crimson"]; }

// Star goals, in words for the brief panel and the select screen.
export function starGoals(puzzle) {
  return puzzle.kind === "save"
    ? ["Kill the steal — gold scores 0", "Score 1 with hammer",
       "Score 2, or score 1 + call MADE"]
    : ["Score 1 with hammer", "Score 2, or score 1 + call MADE",
       "Score 3, or score 2 + call MADE"];
}

// Grade a rested puzzle end. callMade = the final crimson call graded
// MADE. Returns stars 0..3 with the counting score for the banner.
export function evaluatePuzzle(puzzle, stones, callMade) {
  const result = scoreEnd(stones);
  const mine = result.team === "crimson" ? result.points : 0;
  const theirs = result.team === "gold" ? result.points : 0;
  let stars = 0;
  if (puzzle.kind === "save") {
    if (theirs === 0) stars = 1;
    if (mine >= 1) stars = 2;
    if (mine >= 2 || (mine >= 1 && callMade)) stars = 3;
  } else {
    if (mine >= 1) stars = 1;
    if (mine >= 2 || (mine >= 1 && callMade)) stars = 2;
    if (mine >= 3 || (mine >= 2 && callMade)) stars = 3;
  }
  const note = mine > 0 ? `CRIMSON SCORES ${mine}`
    : theirs > 0 ? `GOLD STEALS ${theirs}` : "BLANK — NO SCORE";
  return { stars, mine, theirs, note };
}

// ---- Progress: one star count per puzzle, saved in localStorage. ----
export function emptyProgress() { return { stars: Array(TOTAL_PUZZLES).fill(0) }; }

export function loadProgress() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw);
    const progress = emptyProgress();
    if (Array.isArray(parsed.stars)) {
      parsed.stars.slice(0, TOTAL_PUZZLES).forEach((n, i) => {
        progress.stars[i] = Math.max(0, Math.min(3, Math.round(Number(n) || 0)));
      });
    }
    return progress;
  } catch { return emptyProgress(); }
}

export function saveProgress(progress) {
  try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); }
  catch { /* private mode: progress lives for the session only */ }
}

// Record a result; returns true when it improved the stored best.
export function recordResult(progress, index, stars) {
  if (stars <= progress.stars[index]) return false;
  progress.stars[index] = stars;
  saveProgress(progress);
  return true;
}

export function puzzleUnlocked(progress, index) {
  return index === 0 || progress.stars[index - 1] > 0;
}
export function chapterStars(progress, chapter) {
  let total = 0;
  for (let i = 0; i < PUZZLES_PER_CHAPTER; i++) {
    total += progress.stars[chapter * PUZZLES_PER_CHAPTER + i];
  }
  return total;
}
export function progressSummary(progress) {
  const solved = progress.stars.filter((n) => n > 0).length;
  const stars = progress.stars.reduce((a, b) => a + b, 0);
  const nextIndex = progress.stars.findIndex((n) => n === 0);
  return { solved, stars, nextIndex: nextIndex === -1 ? TOTAL_PUZZLES - 1 : nextIndex,
           complete: nextIndex === -1 };
}

// ---- Drawing: chip, select screen, brief panel, result, grid. ----
const INK = "#eaf7fb", DIM = "#9fc6d4", COPPER = "#d08a4a", GOLD = "#ffd968";

function panel(ctx, x, y, w, h, fill = "rgba(6,32,44,0.94)") {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = COPPER; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = "rgba(255,217,104,0.4)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 8); ctx.stroke();
}
function text(ctx, str, x, y, size, colour = INK, align = "center", weight = 700) {
  ctx.font = `${weight} ${size}px 'Barlow Condensed', sans-serif`;
  ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}
// A drawn five-point star: no reliance on a star glyph in the font.
export function drawStar(ctx, x, y, r, filled) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.46;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (filled) { ctx.fillStyle = GOLD; ctx.fill(); }
  ctx.strokeStyle = filled ? "#8f6408" : "rgba(159,198,212,0.75)";
  ctx.lineWidth = Math.max(1, r * 0.14); ctx.stroke();
}
export function drawStarRow(ctx, cx, y, r, earned, gap = r * 2.5) {
  for (let i = 0; i < 3; i++) drawStar(ctx, cx + (i - 1) * gap, y, r, i < earned);
}

// The one small HUD chip on the cover ice: season progress, honest
// numbers, clear of the trail, the plan panels and the call pill.
export function drawPuzzleChip(ctx, progress) {
  const sum = progressSummary(progress);
  const title = `HAMMER PUZZLES ${sum.solved}/${TOTAL_PUZZLES}`;
  const sub = `${sum.stars}/${TOTAL_STARS} STARS · PRESS P`;
  ctx.font = "700 27px 'Barlow Condensed', sans-serif";
  const w = Math.max(ctx.measureText(title).width,
                     ctx.measureText(sub).width * 1.35) + 64;
  const x = 536, y = 146, h = 58;
  panel(ctx, x, y, w, h);
  drawStar(ctx, x + 26, y + 21, 12, true);
  text(ctx, title, x + 46, y + 21, 27, GOLD, "left");
  text(ctx, sub, x + 46, y + 44, 17, DIM, "left", 600);
}

// 24-cell season grid: six chapter columns, four puzzles each. Used
// by the scoreboard frame; the select screen draws its own big cells.
export function drawPuzzleGrid(ctx, gx, gy, cellW, cellH, progress) {
  const sum = progressSummary(progress);
  const gap = 6;
  for (let ch = 0; ch < 6; ch++) {
    text(ctx, CHAPTER_SHORT[ch], gx + ch * (cellW + gap) + cellW / 2, gy - 14,
         19, DIM, "center", 700);
  }
  PUZZLES.forEach((puzzle, i) => {
    const ch = puzzleChapter(i), row = i % PUZZLES_PER_CHAPTER;
    const x = gx + ch * (cellW + gap), y = gy + row * (cellH + gap);
    const earned = progress.stars[i];
    const unlocked = puzzleUnlocked(progress, i);
    const isNext = i === sum.nextIndex && !sum.complete;
    ctx.fillStyle = earned > 0 ? "rgba(255,217,104,0.18)"
      : isNext ? "rgba(193,39,63,0.85)" : "rgba(234,247,251,0.09)";
    ctx.beginPath(); ctx.roundRect(x, y, cellW, cellH, 9); ctx.fill();
    ctx.strokeStyle = isNext ? GOLD : "rgba(159,198,212,0.45)";
    ctx.lineWidth = isNext ? 3 : 1.4; ctx.stroke();
    text(ctx, `#${i + 1}`, x + cellW / 2, y + cellH * 0.32, 27,
         unlocked ? INK : "rgba(159,198,212,0.55)");
    if (isNext) text(ctx, "NEXT", x + cellW / 2, y + cellH * 0.72, 19, GOLD);
    else if (unlocked) drawStarRow(ctx, x + cellW / 2, y + cellH * 0.72, 9, earned, 23);
    else text(ctx, "LOCKED", x + cellW / 2, y + cellH * 0.72, 16,
              "rgba(159,198,212,0.55)", "center", 600);
  });
  return PUZZLES_PER_CHAPTER * cellH + (PUZZLES_PER_CHAPTER - 1) * gap;
}

// Full-screen puzzle select (P): six rival chapters, click or arrow
// to a puzzle, Enter to play it. Returns cell rects for click tests.
export function drawPuzzleSelect(ctx, view) {
  const { progress, cursor } = view;
  const sum = progressSummary(progress);
  ctx.fillStyle = "rgba(3,18,26,0.97)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const x = 36, y = 28, w = 1208, h = 744;
  panel(ctx, x, y, w, h, "rgb(7,36,50)");
  text(ctx, "HAMMER PUZZLES", x + 56, y + 52, 54, GOLD, "left", 700);
  ctx.font = "700 54px 'Cinzel', serif";
  text(ctx, `${sum.stars} / ${TOTAL_STARS} STARS`, x + w - 56, y + 46, 46, INK, "right");
  text(ctx, `${sum.solved} / ${TOTAL_PUZZLES} SOLVED`, x + w - 56, y + 84, 24, DIM, "right", 600);
  text(ctx, "24 SET-PIECE HAMMER ENDS · 6 RIVAL SKIPS · SOLVE ONE TO UNLOCK THE NEXT",
       x + 58, y + 94, 23, INK, "left", 600);
  const colW = 176, gap = 14, x0 = x + 41, headerY = y + 140, cellY = y + 196;
  const cellH = 104, cellGap = 14;
  const rects = [];
  for (let ch = 0; ch < 6; ch++) {
    const cx = x0 + ch * (colW + gap);
    const rival = RIVAL_LADDER[ch];
    text(ctx, `CH ${ch + 1} · ${rival.name}`, cx + colW / 2, headerY, 21,
         ch === puzzleChapter(sum.nextIndex) ? GOLD : INK);
    text(ctx, rival.title.toUpperCase(), cx + colW / 2, headerY + 24, 16, DIM, "center", 600);
    text(ctx, `${chapterStars(progress, ch)} / 12 STARS`, cx + colW / 2,
         headerY + 46, 18, GOLD, "center", 600);
    for (let row = 0; row < PUZZLES_PER_CHAPTER; row++) {
      const i = ch * PUZZLES_PER_CHAPTER + row;
      const cy = cellY + row * (cellH + cellGap);
      const earned = progress.stars[i];
      const unlocked = puzzleUnlocked(progress, i);
      const isNext = i === sum.nextIndex && !sum.complete;
      ctx.fillStyle = earned > 0 ? "rgba(255,217,104,0.16)"
        : isNext ? "rgba(193,39,63,0.88)" : "rgba(234,247,251,0.08)";
      ctx.beginPath(); ctx.roundRect(cx, cy, colW, cellH, 11); ctx.fill();
      ctx.strokeStyle = i === cursor ? GOLD : "rgba(159,198,212,0.45)";
      ctx.lineWidth = i === cursor ? 4 : 1.5; ctx.stroke();
      text(ctx, `#${i + 1}`, cx + 18, cy + 26, 32,
           unlocked ? INK : "rgba(159,198,212,0.5)", "left");
      if (isNext) text(ctx, "NEXT", cx + colW - 16, cy + 26, 21, GOLD, "right");
      text(ctx, PUZZLES[i].name.toUpperCase(), cx + colW / 2, cy + 58, 20,
           unlocked ? INK : "rgba(159,198,212,0.5)");
      if (unlocked) drawStarRow(ctx, cx + colW / 2, cy + 84, 11, earned, 29);
      else text(ctx, "LOCKED", cx + colW / 2, cy + 84, 18,
                "rgba(159,198,212,0.5)", "center", 600);
      rects.push({ index: i, x: cx, y: cy, w: colW, h: cellH });
    }
  }
  text(ctx, "ARROWS / CLICK choose · ENTER play · P or ESC back to the match",
       VIEW.w / 2, y + h - 30, 24, INK, "center", 600);
  return rects;
}

function wrapText(ctx, str, x, y, maxW, size, colour, lineH) {
  ctx.font = `600 ${size}px 'Barlow Condensed', sans-serif`;
  const words = str.split(" ");
  let line = "", lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      text(ctx, line, x, y + lines * lineH, size, colour, "left", 600);
      line = word; lines++;
    } else line = trial;
  }
  if (line) { text(ctx, line, x, y + lines * lineH, size, colour, "left", 600); lines++; }
  return lines;
}

// Left-ice brief while a puzzle is live: which puzzle, the situation,
// the three star goals, and how many stones are left to throw.
export function drawPuzzleBrief(ctx, view) {
  const { index, progress, throwsLeft } = view;
  const puzzle = PUZZLES[index];
  const ch = puzzleChapter(index);
  const x = 92, w = 424;
  panel(ctx, x, 144, w, 216);
  text(ctx, `PUZZLE ${index + 1}/${TOTAL_PUZZLES} · ${RIVAL_LADDER[ch].name}`,
       x + 22, 168, 23, GOLD, "left");
  text(ctx, puzzle.name.toUpperCase(), x + 22, 198, 34, INK, "left");
  drawStarRow(ctx, x + w - 62, 198, 13, progress.stars[index], 34);
  const lines = wrapText(ctx, puzzle.brief, x + 22, 230, w - 44, 21, DIM, 25);
  const goalsY = 230 + lines * 25 + 12;
  starGoals(puzzle).forEach((goal, i) => {
    const ry = goalsY + i * 27;
    drawStarRow(ctx, x + 52, ry, 9, i + 1, 22);
    text(ctx, goal, x + 96, ry, 20, INK, "left", 600);
  });
  // Season progress strip on the bottom-left ice.
  const sum = progressSummary(progress);
  panel(ctx, x, 506, w, 140);
  text(ctx, "HAMMER PUZZLES SEASON", x + 22, 532, 22, GOLD, "left");
  text(ctx, `${sum.stars}/${TOTAL_STARS} STARS`, x + w - 22, 532, 24, INK, "right");
  text(ctx, `SOLVED ${sum.solved}/${TOTAL_PUZZLES} · CHAPTER ${ch + 1} OF 6 · ${CHAPTER_SHORT[ch]} ${chapterStars(progress, ch)}/12`,
       x + 22, 564, 21, INK, "left", 600);
  text(ctx, throwsLeft > 1 ? `${throwsLeft} STONES TO THROW — HAMMER LAST`
       : "LAST STONE — HAMMER", x + 22, 594, 21, TEAMS.crimson.light, "left");
  text(ctx, "P PUZZLES · R RETRY · ESC MATCH", x + 22, 624, 19, DIM, "left", 600);
}

// Result overlay over the rested sheet: stars huge, next step clear.
export function drawPuzzleResult(ctx, view) {
  const { index, result, isBest, hasNext } = view;
  const w = 640, h = 300, x = VIEW.w / 2 - w / 2, y = 196;
  panel(ctx, x, y, w, h, "rgba(6,32,44,0.96)");
  text(ctx, result.stars > 0 ? `PUZZLE ${index + 1} SOLVED` : `PUZZLE ${index + 1} — NO STARS`,
       VIEW.w / 2, y + 52, 42, result.stars > 0 ? "#7dffb0" : "#ff9aa6");
  drawStarRow(ctx, VIEW.w / 2, y + 126, 44, result.stars, 112);
  text(ctx, `${result.note}${result.callMade ? " · CALL MADE" : ""}`,
       VIEW.w / 2, y + 196, 30, INK);
  text(ctx, isBest ? "NEW BEST — PROGRESS SAVED" : "BEST STARS KEPT",
       VIEW.w / 2, y + 232, 22, GOLD, "center", 600);
  text(ctx, hasNext ? "ENTER next puzzle · R retry · P puzzles · ESC match"
       : "ENTER puzzles · R retry · ESC match",
       VIEW.w / 2, y + 268, 23, DIM, "center", 600);
}
