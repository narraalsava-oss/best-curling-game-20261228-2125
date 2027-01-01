// scoreboard-hud.js — art-deco club furniture: the top match bar, the
// call menu and weight dial along the bottom, banners, and the full
// season board: ends and hammer marks up top, the 24-puzzle Hammer
// Puzzles grid with its star total, and the six-rival season ladder.

import { VIEW, TEAMS, weightBandName } from "./physics-stone.js";
import { CALLS } from "./called-shot.js";
import { RIVAL_LADDER, ENDS_IN_MATCH } from "./match-rules.js";
import { CONTROLS_LINE } from "./input-controls.js";
import { TOTAL_PUZZLES, TOTAL_STARS, drawPuzzleGrid, chapterStars,
         progressSummary, puzzleChapter } from "./hammer-puzzles.js";

const INK = "#eaf7fb", DIM = "#9fc6d4", COPPER = "#d08a4a", GOLD = "#ffd968";

function panel(ctx, x, y, w, h, fill = "rgba(6,32,44,0.92)") {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = COPPER; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = "rgba(255,217,104,0.35)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 7); ctx.stroke();
}
function text(ctx, str, x, y, size, colour = INK, align = "center", weight = 600, family = "'Barlow Condensed'") {
  ctx.font = `${weight} ${size}px ${family}, sans-serif`;
  ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}
function hammerMark(ctx, x, y, colour, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.6); ctx.scale(scale, scale);
  ctx.fillStyle = colour;
  ctx.fillRect(-2.4, -3, 4.8, 17);
  ctx.beginPath(); ctx.roundRect(-10, -11, 20, 9, 3); ctx.fill();
  ctx.restore();
}
function stonePips(ctx, x, y, thrown, team) {
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i < thrown ? TEAMS[team].main : "rgba(234,247,251,0.22)";
    ctx.strokeStyle = "rgba(234,247,251,0.5)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x + i * 17, y, 6.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

// Top bar: title, end, hammer, score, shot — the brief in one strip.
// Under the house/impact camera (focus) the same facts are set huge
// and the small print drops away, so the strip reads in a small cell.
export function drawTopBar(ctx, view, focus = false) {
  const { match, rival, shotTeam, shotNo, phase } = view;
  panel(ctx, 14, 8, VIEW.w - 28, 58);
  if (view.puzzle) {
    // Puzzle mode: which set piece, whose chapter, hammer last.
    const p = view.puzzle;
    text(ctx, `PUZZLE ${p.index + 1} / ${TOTAL_PUZZLES}`, 30, 30, 30, GOLD, "left", 700, "'Cinzel'");
    text(ctx, `hammer puzzles · chapter ${p.chapter + 1} of 6`, 31, 52, 16, DIM, "left", 500);
    text(ctx, p.name.toUpperCase(), 520, 30, 30, INK, "center", 700);
    text(ctx, phase, 520, 52, 15, DIM, "center", 500);
    hammerMark(ctx, 796, 36, GOLD, 1.4);
    text(ctx, "HAMMER", 820, 38, 22, GOLD, "left", 700);
    text(ctx, `RIVAL SKIP: ${rival.name}`, 1246, 26, 19, GOLD, "right", 700);
    text(ctx, `${rival.title} · season chapter ${p.chapter + 1}`, 1246, 49, 16, DIM, "right", 500);
    return;
  }
  if (focus) {
    const endLabel = match.extraEnd ? "EXTRA END" : `END ${match.end} / ${ENDS_IN_MATCH}`;
    text(ctx, endLabel, 44, 38, 36, INK, "left", 700);
    text(ctx, `CRIMSON ${match.score.crimson} — ${match.score.gold} GOLD`,
         560, 38, 40, INK, "center", 700);
    hammerMark(ctx, match.hammer === "crimson" ? 330 : 792, 36, GOLD, 1.9);
    text(ctx, `SHOT ${shotNo} / 8 · HAMMER ${TEAMS[match.hammer].name}`,
         1236, 38, 31, GOLD, "right", 700);
    return;
  }
  text(ctx, "CALL IT, CARVE IT", 30, 30, 27, GOLD, "left", 700, "'Cinzel'");
  text(ctx, "called-shot curling · midnight mountain club", 31, 52, 16, DIM, "left", 500);
  const endLabel = match.extraEnd ? "EXTRA END" : `END ${match.end} / ${ENDS_IN_MATCH}`;
  text(ctx, endLabel, 392, 26, 25, INK, "center", 700);
  text(ctx, phase, 392, 50, 15, DIM, "center", 500);
  // Score block with hammer mark beside whoever holds it.
  text(ctx, "CRIMSON", 560, 22, 17, TEAMS.crimson.light, "center", 700);
  text(ctx, String(match.score.crimson), 560, 44, 29, INK, "center", 700);
  text(ctx, "—", 612, 38, 24, DIM);
  text(ctx, "GOLD", 662, 22, 17, TEAMS.gold.light, "center", 700);
  text(ctx, String(match.score.gold), 662, 44, 29, INK, "center", 700);
  if (match.hammer === "crimson") hammerMark(ctx, 516, 36, GOLD);
  else hammerMark(ctx, 706, 36, GOLD);
  text(ctx, `HAMMER ${TEAMS[match.hammer].name}`, 612, 59, 13.5, GOLD, "center", 700);
  // Shot + pips for the team delivering.
  text(ctx, `SHOT ${shotNo} / 8 · ${TEAMS[shotTeam].name} TO THROW`, 880, 24, 19, INK, "center", 700);
  const thrownBy = (team) => match.stones.filter((s) => s.team === team).length
    + (view.liveStone && view.liveStone.team === team ? 0 : 0);
  stonePips(ctx, 806, 48, Math.min(8, thrownBy("crimson") + (shotTeam === "crimson" ? 0 : 0)), "crimson");
  stonePips(ctx, 946, 48, Math.min(8, thrownBy("gold")), "gold");
  text(ctx, `RIVAL SKIP: ${rival.name}`, 1246, 26, 19, GOLD, "right", 700);
  text(ctx, `${rival.title} · ladder ${match.rivalIndex + 1} of 6`, 1246, 49, 16, DIM, "right", 500);
}

// Bottom bar: call menu, weight dial, spin, sweep state, controls.
// Camera modes: "call" sets the menu + weight dial huge under the
// house camera; "impact" keeps three facts huge and nothing else.
export function drawBottomBar(ctx, view, mode = "sheet") {
  const { callId, weight, spin, sweep, tally, message } = view;
  if (mode === "call") {
    panel(ctx, 14, 668, VIEW.w - 28, 124);
    text(ctx, "THE CALL", 34, 690, 21, GOLD, "left", 700);
    CALLS.forEach((call, i) => {
      const x = 30 + i * 152, chosen = call.id === callId;
      ctx.fillStyle = chosen ? "#c1273f" : "rgba(234,247,251,0.10)";
      ctx.beginPath(); ctx.roundRect(x, 706, 142, 50, 10); ctx.fill();
      ctx.strokeStyle = chosen ? GOLD : "rgba(159,198,212,0.5)";
      ctx.lineWidth = chosen ? 3 : 1.4; ctx.stroke();
      text(ctx, `${call.key} ${call.name}`, x + 71, 732, 28,
           chosen ? "#ffffff" : INK, "center", 700);
    });
    text(ctx, spin > 0 ? "SPIN IN-TURN ↻ CURLS RIGHT" : "SPIN OUT-TURN ↺ CURLS LEFT",
         30, 776, 23, DIM, "left", 700);
    const dx = 812, dw = 438;
    text(ctx, `WEIGHT ${Math.round(weight)} · ${weightBandName(weight)}`,
         dx + dw / 2, 694, 40, INK, "center", 700);
    const bands = [["GUARD", 34, 50, "#3f7f9e"], ["DRAW", 50, 63, "#2e9e6b"],
                   ["BACK", 63, 76, "#c98a2d"], ["TAKEOUT", 76, 100, "#c1273f"]];
    for (const [name, lo, hi, colour] of bands) {
      const bx = dx + (lo - 30) / 72 * dw, bw = (hi - lo) / 72 * dw;
      ctx.fillStyle = colour;
      ctx.beginPath(); ctx.roundRect(bx + 1, 718, bw - 2, 30, 5); ctx.fill();
      text(ctx, name, bx + bw / 2, 734, 20, "#ffffff", "center", 700);
    }
    const needle = dx + (weight - 30) / 72 * dw;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(needle, 750); ctx.lineTo(needle - 9, 762); ctx.lineTo(needle + 9, 762);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(needle - 2, 716, 4, 36);
    text(ctx, `CALLS  MADE ${tally.MADE} · CLOSE ${tally.CLOSE} · MISSED ${tally.MISSED}`,
         dx + dw / 2, 778, 24, GOLD, "center", 700);
    return;
  }
  if (mode === "impact") {
    panel(ctx, 14, 688, VIEW.w - 28, 104);
    const call = CALLS.find((c) => c.id === callId) || CALLS[0];
    text(ctx, `${call.key} ${call.name}`, 44, 726, 42, "#ffffff", "left", 700);
    text(ctx, `WEIGHT ${Math.round(weight)} · ${weightBandName(weight)}`,
         640, 726, 42, INK, "center", 700);
    text(ctx, sweep.hard ? "HARD SWEEP ▲▲" : sweep.active ? sweep.label : "SWEEP READY",
         1236, 726, 34, GOLD, "right", 700);
    text(ctx, "COUNTER OUT → SHOOTER ROLLS BEHIND THE GUARD",
         640, 768, 27, DIM, "center", 700);
    return;
  }
  panel(ctx, 14, 716, VIEW.w - 28, 76);
  // Call menu 1–5.
  text(ctx, "THE CALL", 34, 730, 15, GOLD, "left", 700);
  CALLS.forEach((call, i) => {
    const x = 30 + i * 118, chosen = call.id === callId;
    ctx.fillStyle = chosen ? "#c1273f" : "rgba(234,247,251,0.10)";
    ctx.beginPath(); ctx.roundRect(x, 739, 110, 30, 8); ctx.fill();
    ctx.strokeStyle = chosen ? GOLD : "rgba(159,198,212,0.5)"; ctx.lineWidth = chosen ? 2.2 : 1.2;
    ctx.stroke();
    text(ctx, `${call.key} ${call.name}`, x + 55, 755, 19, chosen ? "#ffffff" : INK, "center", 700);
  });
  // Weight dial with named bands.
  const dx = 640, dw = 292;
  text(ctx, `WEIGHT ${Math.round(weight)} · ${weightBandName(weight)}`, dx + dw / 2, 730, 20, INK, "center", 700);
  const bands = [["GUARD", 34, 50, "#3f7f9e"], ["DRAW", 50, 63, "#2e9e6b"],
                 ["BACK", 63, 76, "#c98a2d"], ["TAKEOUT", 76, 100, "#c1273f"]];
  for (const [name, lo, hi, colour] of bands) {
    const bx = dx + (lo - 30) / 72 * dw, bw = (hi - lo) / 72 * dw;
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.roundRect(bx + 1, 742, bw - 2, 18, 4); ctx.fill();
    text(ctx, name, bx + bw / 2, 751, 14, "#ffffff", "center", 700);
  }
  const needle = dx + (weight - 30) / 72 * dw;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(needle, 762); ctx.lineTo(needle - 7, 771); ctx.lineTo(needle + 7, 771);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(needle - 1.6, 740, 3.2, 24);
  text(ctx, `CALLS  MADE ${tally.MADE} · CLOSE ${tally.CLOSE} · MISSED ${tally.MISSED}`,
       dx + dw / 2, 780, 16, GOLD, "center", 700);
  // Spin + sweep state, clear of the dial.
  text(ctx, spin > 0 ? "SPIN: IN-TURN ↻ curls right" : "SPIN: OUT-TURN ↺ curls left",
       1106, 730, 18, INK, "center", 700);
  const sweepText = sweep.active ? sweep.label
    : view.phaseKind === "sliding" ? "← CARVE · HARD SWEEP ↓ · CARVE →" : message;
  text(ctx, sweepText, 1106, 752, 17, sweep.active ? GOLD : DIM, "center", 700);
  // Brush heat.
  ctx.fillStyle = "rgba(234,247,251,0.16)";
  ctx.beginPath(); ctx.roundRect(1014, 768, 184, 8, 4); ctx.fill();
  const heat = ctx.createLinearGradient(1014, 0, 1198, 0);
  heat.addColorStop(0, "#ffd968"); heat.addColorStop(1, "#ff6a3d");
  ctx.fillStyle = heat;
  if (sweep.heat > 0.01) {
    ctx.beginPath(); ctx.roundRect(1014, 768, 184 * sweep.heat, 8, 4); ctx.fill();
  }
  text(ctx, "BRUSH HEAT", 1006, 772, 12, DIM, "right", 600);
  text(ctx, CONTROLS_LINE, 30, 782, 14, DIM, "left", 500);
}

// Centre banner: call grades, end words, match result. Under a
// focus camera it becomes the one quantified consequence banner,
// set huge enough to read in a 256px cell.
export function drawBanner(ctx, banner, focus = false) {
  if (!banner) return;
  const { title, sub, tone } = banner;
  if (focus) {
    const w = 900;
    panel(ctx, VIEW.w / 2 - w / 2, 84, w, sub ? 128 : 92,
          tone === "made" ? "rgb(10,64,40)" : tone === "miss" ? "rgb(74,18,28)" : "rgb(6,32,44)");
    text(ctx, title, VIEW.w / 2, sub ? 124 : 130, 56,
         tone === "made" ? "#7dffb0" : tone === "miss" ? "#ff9aa6" : GOLD,
         "center", 700, "'Cinzel'");
    if (sub) text(ctx, sub, VIEW.w / 2, 178, 38, INK, "center", 700);
    return;
  }
  ctx.font = "500 19px 'Barlow Condensed', sans-serif";
  const subW = sub ? ctx.measureText(sub).width + 56 : 0;
  const w = Math.min(920, Math.max(430, title.length * 21 + 90, subW));
  panel(ctx, VIEW.w / 2 - w / 2, 104, w, sub ? 78 : 56,
        tone === "made" ? "rgba(10,64,40,0.94)" : tone === "miss" ? "rgba(74,18,28,0.94)" : "rgba(6,32,44,0.94)");
  text(ctx, title, VIEW.w / 2, sub ? 130 : 132, 34,
       tone === "made" ? "#7dffb0" : tone === "miss" ? "#ff9aa6" : GOLD, "center", 700, "'Cinzel'");
  if (sub) text(ctx, sub, VIEW.w / 2, 160, 19, INK, "center", 500);
}

// Full season board (Tab / between ends / match end): near-fullscreen
// deco board — giant end numerals and hammer marks up top, then the
// Hammer Puzzles season (24-cell grid, star total huge) beside the
// six-rival ladder with chapter stars. Set to read in a small
// contact-sheet cell, so every number is huge and decoration is cut.
export function drawScoreboard(ctx, view) {
  const { match, tally, resultLine, progress } = view;
  const sum = progressSummary(progress);
  ctx.fillStyle = "rgba(3,18,26,0.97)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const x = 36, y = 28, w = 1208, h = 744;
  panel(ctx, x, y, w, h, "rgb(7,36,50)");
  text(ctx, "MIDNIGHT MOUNTAIN CLUB", VIEW.w / 2, y + 46, 46, GOLD, "center", 700, "'Cinzel'");
  text(ctx, resultLine || `END ${Math.min(match.end, ENDS_IN_MATCH)} OF ${ENDS_IN_MATCH} · HAMMER ${TEAMS[match.hammer].name}`,
       VIEW.w / 2, y + 88, 28, INK, "center", 700);
  hammerMark(ctx, x + 84, y + 48, GOLD, 2.6);
  hammerMark(ctx, x + w - 84, y + 48, GOLD, 2.6);
  // Ends table: giant numerals, bright cells, big hammer marks.
  const tx = x + 52, ty = y + 128, colW = 122;
  text(ctx, "END", tx + 58, ty, 25, DIM, "center", 700);
  for (let e = 0; e < ENDS_IN_MATCH; e++) text(ctx, String(e + 1), tx + 184 + e * colW, ty, 29, INK, "center", 700);
  text(ctx, "TOTAL", tx + 184 + ENDS_IN_MATCH * colW, ty, 25, GOLD, "center", 700);
  const rows = [["crimson", ty + 48], ["gold", ty + 110]];
  for (const [team, ry] of rows) {
    text(ctx, TEAMS[team].name, tx + 58, ry, 33, TEAMS[team].light, "center", 700);
    for (let e = 0; e < ENDS_IN_MATCH; e++) {
      const row = match.endScores[e];
      const cx = tx + 184 + e * colW;
      ctx.fillStyle = row && row[team] ? "rgba(255,217,104,0.20)" : "rgba(234,247,251,0.11)";
      ctx.beginPath(); ctx.roundRect(cx - 52, ry - 27, 104, 54, 10); ctx.fill();
      ctx.strokeStyle = "rgba(159,198,212,0.4)"; ctx.lineWidth = 1.4; ctx.stroke();
      if (row) {
        text(ctx, String(row[team]), cx - 8, ry + 2, 46, row[team] ? INK : DIM, "center", 700);
        if (row.hammer === team) hammerMark(ctx, cx + 34, ry - 12, GOLD, 1.7);
      } else text(ctx, "·", cx, ry, 38, DIM, "center", 700);
    }
    text(ctx, String(match.score[team]), tx + 184 + ENDS_IN_MATCH * colW, ry + 2, 64, GOLD, "center", 700);
  }
  if (match.lastEndWord) text(ctx, match.lastEndWord, VIEW.w / 2, ty + 158, 29, GOLD, "center", 700);
  // Hammer Puzzles season: 24-cell grid, star total set huge.
  const gx = x + 52, gy = y + 372;
  text(ctx, `HAMMER PUZZLES — ${TOTAL_PUZZLES} SET-PIECE ENDS`, gx + 285, y + 326, 30, GOLD, "center", 700);
  drawPuzzleGrid(ctx, gx, gy, 90, 56, progress);
  text(ctx, `${sum.stars} / ${TOTAL_STARS} STARS`, gx, y + 652, 46, GOLD, "left", 700);
  text(ctx, sum.complete ? `${sum.solved}/${TOTAL_PUZZLES} SOLVED · SEASON COMPLETE`
       : `${sum.solved}/${TOTAL_PUZZLES} SOLVED · NEXT #${sum.nextIndex + 1}`,
       gx + 570, y + 652, 29, INK, "right", 700);
  // Rival season ladder: each skip owns a chapter of four puzzles.
  const lx = x + 668, lw = 496;
  text(ctx, "RIVAL SEASON — 6 SKIPS × 4 PUZZLES", lx + lw / 2, y + 326, 30, GOLD, "center", 700);
  const activeChapter = puzzleChapter(sum.nextIndex);
  RIVAL_LADDER.forEach((rival, i) => {
    const ry = y + 390 + i * 42;
    const current = i === match.rivalIndex;
    const beaten = i < match.rivalIndex;
    ctx.fillStyle = current ? "rgba(193,39,63,0.92)" : "rgba(234,247,251,0.10)";
    ctx.beginPath(); ctx.roundRect(lx, ry - 19, lw, 38, 9); ctx.fill();
    if (i === activeChapter && !sum.complete) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
    }
    text(ctx, `${i + 1}. ${rival.name}`, lx + 18, ry + 1, 27,
         beaten ? DIM : INK, "left", 700);
    const status = beaten ? "BEATEN ✓" : current ? "PLAYING NOW" : rival.title.toUpperCase();
    text(ctx, `${chapterStars(progress, i)}/12 STARS · ${status}`,
         lx + lw - 16, ry + 1, 21, current ? GOLD : DIM, "right", 700);
  });
  text(ctx, `CALLED SHOTS  MADE ${tally.MADE} · CLOSE ${tally.CLOSE} · MISSED ${tally.MISSED}`,
       lx + lw / 2, y + 652, 28, INK, "center", 700);
  text(ctx, view.boardHint || "TAB close · P hammer puzzles · R restart match",
       VIEW.w / 2, y + h - 24, 24, INK, "center", 600);
}
