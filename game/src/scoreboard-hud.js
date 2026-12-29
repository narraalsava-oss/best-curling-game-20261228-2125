// scoreboard-hud.js — art-deco club furniture: the top match bar, the
// call menu and weight dial along the bottom, banners, and the full
// scoreboard with ends, hammer marks, call tally and the rival ladder.

import { VIEW, TEAMS, weightBandName } from "./physics-stone.js";
import { CALLS } from "./called-shot.js";
import { RIVAL_LADDER, ENDS_IN_MATCH } from "./match-rules.js";
import { CONTROLS_LINE } from "./input-controls.js";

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
function hammerMark(ctx, x, y, colour) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.6);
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
export function drawTopBar(ctx, view) {
  const { match, rival, shotTeam, shotNo, phase } = view;
  panel(ctx, 14, 8, VIEW.w - 28, 58);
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
export function drawBottomBar(ctx, view) {
  const { callId, weight, spin, sweep, tally, message } = view;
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

// Centre banner: call grades, end words, match result.
export function drawBanner(ctx, banner) {
  if (!banner) return;
  const { title, sub, tone } = banner;
  ctx.font = "500 19px 'Barlow Condensed', sans-serif";
  const subW = sub ? ctx.measureText(sub).width + 56 : 0;
  const w = Math.min(920, Math.max(430, title.length * 21 + 90, subW));
  panel(ctx, VIEW.w / 2 - w / 2, 104, w, sub ? 78 : 56,
        tone === "made" ? "rgba(10,64,40,0.94)" : tone === "miss" ? "rgba(74,18,28,0.94)" : "rgba(6,32,44,0.94)");
  text(ctx, title, VIEW.w / 2, sub ? 130 : 132, 34,
       tone === "made" ? "#7dffb0" : tone === "miss" ? "#ff9aa6" : GOLD, "center", 700, "'Cinzel'");
  if (sub) text(ctx, sub, VIEW.w / 2, 160, 19, INK, "center", 500);
}

// Full scoreboard (Tab / between ends / match end): deco board, ends
// table with hammer marks, call tally, and the six-rival ladder.
export function drawScoreboard(ctx, view) {
  const { match, tally, resultLine } = view;
  ctx.fillStyle = "rgba(3,18,26,0.78)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const x = 104, y = 82, w = 1072, h = 624;
  panel(ctx, x, y, w, h, "rgba(7,36,50,0.98)");
  // Deco sunburst corners.
  ctx.strokeStyle = "rgba(208,138,74,0.7)"; ctx.lineWidth = 2;
  for (const [cx, cy, sx, sy] of [[x + 26, y + 26, 1, 1], [x + w - 26, y + 26, -1, 1],
                                  [x + 26, y + h - 26, 1, -1], [x + w - 26, y + h - 26, -1, -1]]) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 4) * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 44 * sx, cy + Math.sin(a) * 44 * sy); ctx.stroke();
    }
  }
  text(ctx, "MIDNIGHT MOUNTAIN CLUB", VIEW.w / 2, y + 46, 41, GOLD, "center", 700, "'Cinzel'");
  text(ctx, resultLine || `END ${Math.min(match.end, ENDS_IN_MATCH)} OF ${ENDS_IN_MATCH} · HAMMER ${TEAMS[match.hammer].name}`,
       VIEW.w / 2, y + 84, 23, INK, "center", 700);
  // Ends table: big numerals, bright cells, hammer marks.
  const tx = x + 64, ty = y + 122, colW = 104;
  text(ctx, "END", tx + 44, ty, 20, DIM, "center", 700);
  for (let e = 0; e < ENDS_IN_MATCH; e++) text(ctx, String(e + 1), tx + 128 + e * colW, ty, 23, INK, "center", 700);
  text(ctx, "TOTAL", tx + 128 + ENDS_IN_MATCH * colW + 34, ty, 20, GOLD, "center", 700);
  const rows = [["crimson", ty + 50], ["gold", ty + 106]];
  for (const [team, ry] of rows) {
    text(ctx, TEAMS[team].name, tx + 44, ry, 25, TEAMS[team].light, "center", 700);
    for (let e = 0; e < ENDS_IN_MATCH; e++) {
      const row = match.endScores[e];
      const cx = tx + 128 + e * colW;
      ctx.fillStyle = row && row[team] ? "rgba(255,217,104,0.16)" : "rgba(234,247,251,0.11)";
      ctx.beginPath(); ctx.roundRect(cx - 40, ry - 23, 80, 46, 8); ctx.fill();
      ctx.strokeStyle = "rgba(159,198,212,0.35)"; ctx.lineWidth = 1; ctx.stroke();
      if (row) {
        text(ctx, String(row[team]), cx, ry + 1, 33, row[team] ? INK : DIM, "center", 700);
        if (row.hammer === team) hammerMark(ctx, cx + 28, ry - 10, GOLD);
      } else text(ctx, "·", cx, ry, 28, DIM, "center", 700);
    }
    text(ctx, String(match.score[team]), tx + 146 + ENDS_IN_MATCH * colW, ry + 1, 44, GOLD, "center", 700);
  }
  if (match.lastEndWord) text(ctx, match.lastEndWord, VIEW.w / 2, ty + 152, 24, GOLD, "center", 700);
  // Call tally: three big counters.
  const cy = ty + 196;
  text(ctx, "CALLED SHOTS THIS MATCH", x + 262, cy, 23, GOLD, "center", 700);
  const tallyCells = [["MADE", tally.MADE, "#7dffb0"], ["CLOSE", tally.CLOSE, GOLD], ["MISSED", tally.MISSED, "#ff9aa6"]];
  tallyCells.forEach(([name, n, colour], i) => {
    const cx = x + 118 + i * 144;
    ctx.fillStyle = "rgba(234,247,251,0.11)";
    ctx.beginPath(); ctx.roundRect(cx - 64, cy + 20, 128, 92, 10); ctx.fill();
    ctx.strokeStyle = "rgba(159,198,212,0.4)"; ctx.lineWidth = 1.2; ctx.stroke();
    text(ctx, String(n), cx, cy + 56, 48, colour, "center", 700);
    text(ctx, name, cx, cy + 94, 19, INK, "center", 700);
  });
  text(ctx, "CARVE LEFT / RIGHT · HARD SWEEP HOLDS IT STRAIGHT",
       x + 262, cy + 142, 18, DIM, "center", 700);
  // Rival ladder: tall rows, names and state readable in a small cell.
  const lx = x + 586;
  text(ctx, "RIVAL SKIP LADDER", lx + 210, cy, 23, GOLD, "center", 700);
  RIVAL_LADDER.forEach((rival, i) => {
    const ry = cy + 40 + i * 44;
    const current = i === match.rivalIndex;
    const beaten = i < match.rivalIndex;
    ctx.fillStyle = current ? "rgba(193,39,63,0.9)" : "rgba(234,247,251,0.10)";
    ctx.beginPath(); ctx.roundRect(lx, ry - 20, 420, 41, 9); ctx.fill();
    if (current) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke(); }
    text(ctx, `${i + 1}. ${rival.name}`, lx + 18, ry + 1, 23,
         beaten ? DIM : INK, "left", 700);
    text(ctx, beaten ? "BEATEN ✓" : current ? "PLAYING NOW" : rival.title,
         lx + 402, ry + 1, 19, current ? GOLD : DIM, "right", 700);
  });
  text(ctx, view.boardHint || "TAB close · R restart match · beat the skip to climb the ladder",
       VIEW.w / 2, y + h - 17, 19, INK, "center", 600);
}
