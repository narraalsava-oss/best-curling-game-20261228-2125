// plan-panels.js — the systems board on the left ice: the end plan
// for whoever holds hammer, the named weight ladder with the live
// weight marked, and the called-shot history as graded stones. The
// plan (criterion: an end that rewards a plan) stays visible all
// match instead of living only in the bottom bar.

import { TEAMS, weightBandName } from "./physics-stone.js";

const INK = "#eaf7fb", DIM = "#9fc6d4", COPPER = "#d08a4a", GOLD = "#ffd968";

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(6,36,50,0.90)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = COPPER; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = "rgba(255,217,104,0.4)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 9); ctx.stroke();
}
function text(ctx, str, x, y, size, colour = INK, align = "left", weight = 700) {
  ctx.font = `${weight} ${size}px 'Barlow Condensed', sans-serif`;
  ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

const PLANS = {
  crimson: {
    title: "HAMMER CRIMSON · 2+",
    rows: ["CORNER GUARDS — OPEN CENTRE",
           "DRAW BEHIND COVER → 4-FOOT",
           "HAMMER LAST — CONVERT FOR 2+"],
  },
  gold: {
    title: "HAMMER GOLD · FORCE 1",
    rows: ["CENTRE GUARD — BLOCK THE DRAW",
           "CLUTTER THE FOUR-FOOT",
           "FORCE 1 — OR STEAL THE END"],
  },
};
const LADDER = [["GUARD", 30, 46, "#3f7f9e"], ["DRAW", 47, 60, "#2e9e6b"],
                ["BACK", 61, 73, "#c98a2d"], ["TAKEOUT", 74, 100, "#c1273f"]];
const GRADE_STYLE = { MADE: ["#2e9e6b", "✓"], CLOSE: ["#c98a2d", "~"],
                      MISSED: ["#c1273f", "✕"] };

// view: { match, weight, shotNo, callHistory, liveStone }
export function drawPlanPanels(ctx, view) {
  const { match, weight, shotNo, callHistory } = view;
  ctx.save();
  // Fade while a stone is sliding through the left ice so the board
  // never hides the delivery.
  if (view.liveStone && !view.liveStone.removed && view.liveStone.x < 580) {
    ctx.globalAlpha = 0.42;
  }
  const x = 74, w = 372;

  // --- End plan (top-left ice, compact so the house owns the frame) ---
  const plan = PLANS[match.hammer];
  panel(ctx, x, 124, w, 138);
  text(ctx, `END PLAN · END ${Math.min(match.end, 6)}`, x + 20, 148, 23, GOLD);
  text(ctx, plan.title, x + w - 20, 148, 19, TEAMS[match.hammer].light, "right");
  const activeRow = shotNo <= 2 ? 0 : shotNo <= 6 ? 1 : 2;
  plan.rows.forEach((row, i) => {
    const ry = 182 + i * 30;
    if (i === activeRow) {
      ctx.fillStyle = "rgba(193,39,63,0.85)";
      ctx.beginPath(); ctx.roundRect(x + 14, ry - 15, w - 28, 30, 8); ctx.fill();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke();
    }
    ctx.fillStyle = i < activeRow ? "#2e9e6b" : i === activeRow ? GOLD : "rgba(234,247,251,0.35)";
    ctx.beginPath(); ctx.arc(x + 36, ry, 11, 0, Math.PI * 2); ctx.fill();
    text(ctx, i < activeRow ? "✓" : String(i + 1), x + 36, ry + 1, 16,
         i === activeRow ? "#3a2403" : "#ffffff", "center");
    text(ctx, row, x + 56, ry + 1, 21.5, i === activeRow ? "#ffffff" : INK);
    if (i === activeRow) text(ctx, "NOW", x + w - 26, ry + 1, 19, GOLD, "right");
  });

  // --- Weight ladder + call history (bottom-left ice) ---
  panel(ctx, x, 522, w, 140);
  text(ctx, "WEIGHT LADDER", x + 20, 546, 22, GOLD);
  text(ctx, `NOW ${Math.round(weight)}`,
       x + 216, 546, 21, INK, "right");
  LADDER.forEach(([name, lo, hi, colour], i) => {
    const ry = 574 + i * 21, chosen = weightBandName(weight) === name;
    text(ctx, `${name} ${lo}–${hi}`, x + 20, ry, 19,
         chosen ? "#ffffff" : DIM);
    ctx.fillStyle = "rgba(234,247,251,0.14)";
    ctx.beginPath(); ctx.roundRect(x + 138, ry - 7, 82, 14, 4); ctx.fill();
    ctx.fillStyle = colour;
    const bw = 82 * (hi - lo + 1) / 71;
    ctx.beginPath(); ctx.roundRect(x + 138, ry - 7, bw, 14, 4); ctx.fill();
    if (chosen) {
      const mx = x + 138 + 82 * (weight - 30) / 71;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(mx, ry - 12); ctx.lineTo(mx - 6, ry - 20); ctx.lineTo(mx + 6, ry - 20);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(mx - 1.6, ry - 8, 3.2, 16);
    }
  });
  // Divider, then the graded call history as stones.
  ctx.strokeStyle = "rgba(208,138,74,0.55)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x + 234, 538); ctx.lineTo(x + 234, 648); ctx.stroke();
  text(ctx, "CALL HISTORY", x + 304, 546, 21, GOLD, "center");
  const recent = callHistory.slice(-6);
  for (let i = 0; i < 6; i++) {
    const cx = x + 264 + (i % 3) * 40, cy = 582 + Math.floor(i / 3) * 38;
    const grade = recent[i];
    if (!grade) {
      ctx.strokeStyle = "rgba(159,198,212,0.4)"; ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      continue;
    }
    const [colour, mark] = GRADE_STYLE[grade];
    ctx.fillStyle = "rgba(10,44,62,0.4)";
    ctx.beginPath(); ctx.ellipse(cx + 2, cy + 3, 16, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7d939e";
    ctx.beginPath(); ctx.arc(cx, cy, 15.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = colour; ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.arc(cx, cy, 12.4, 0, Math.PI * 2); ctx.stroke();
    text(ctx, mark, cx, cy + 1, 17, "#ffffff", "center");
  }
  const tally = match.tally;
  text(ctx, `${tally.MADE}✓  ${tally.CLOSE}~  ${tally.MISSED}✕`,
       x + 304, 648, 20, INK, "center");
  ctx.restore();
}
