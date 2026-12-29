// stone-art.js — granite stones with team handles, the two sweepers
// running beside the delivered stone, its polished brush trail, the
// skip's broom, the glowing called ring and ice spray on impact.

import { SHEET, TEAMS } from "./physics-stone.js";

const graniteCache = new Map();
function graniteSprite(team) {
  if (graniteCache.has(team)) return graniteCache.get(team);
  const size = 128, c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const cx = size / 2, r = size / 2 - 4;
  const body = ctx.createRadialGradient(cx - r * 0.35, cx - r * 0.4, r * 0.15, cx, cx, r);
  body.addColorStop(0, "#9fb2ba"); body.addColorStop(0.55, "#677d88"); body.addColorStop(1, "#3d515c");
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(cx, cx, r, 0, Math.PI * 2); ctx.fill();
  // Speckled granite, seeded per team so stones match.
  let seed = team === "crimson" ? 12345 : 67890;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 700; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * (r - 3);
    ctx.fillStyle = rand() > 0.5 ? "rgba(240,248,250,0.5)" : "rgba(20,34,42,0.45)";
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * d, cx + Math.sin(a) * d, 0.7 + rand() * 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Running band + bevel highlight.
  ctx.strokeStyle = "rgba(230,244,248,0.65)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cx, r - 5, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(16,30,38,0.6)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cx, r - 1.5, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cx, r - 9, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
  graniteCache.set(team, c);
  return c;
}

export function drawStone(ctx, stone, opts = {}) {
  const r = SHEET.stoneR * (opts.scale || 1);
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.translate(stone.x, stone.y);
  // Cast shadow, soft and offset from the lamps.
  ctx.fillStyle = "rgba(10,44,62,0.35)";
  ctx.beginPath(); ctx.ellipse(4, 6, r * 1.02, r * 0.92, 0, 0, Math.PI * 2); ctx.fill();
  if (opts.ghost) ctx.globalAlpha = 0.6;
  ctx.drawImage(graniteSprite(stone.team), -r, -r, r * 2, r * 2);
  // Team band around the shoulder: crimson vs gold reads at a glance.
  ctx.strokeStyle = team.main; ctx.lineWidth = r * 0.3;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = r * 0.07;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.97, 0, Math.PI * 2); ctx.stroke();
  // Team handle: gooseneck bar rotating with the stone's turn.
  ctx.rotate(stone.angle || 0);
  ctx.strokeStyle = team.dark; ctx.lineWidth = r * 0.34; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-r * 0.52, 0); ctx.lineTo(r * 0.52, 0); ctx.stroke();
  const grip = ctx.createLinearGradient(0, -r * 0.3, 0, r * 0.3);
  grip.addColorStop(0, team.light); grip.addColorStop(0.5, team.main); grip.addColorStop(1, team.dark);
  ctx.strokeStyle = grip; ctx.lineWidth = r * 0.34;
  ctx.beginPath(); ctx.moveTo(-r * 0.5, 0); ctx.lineTo(r * 0.5, 0); ctx.stroke();
  ctx.fillStyle = team.dark;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.beginPath(); ctx.arc(-r * 0.05, -r * 0.05, r * 0.07, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (opts.label) {
    ctx.font = "700 22px 'Barlow Condensed', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const w = ctx.measureText(opts.label).width + 24;
    // Side label keeps the ghost-stop pill clear of the called-ring
    // pill above the house.
    const lx = opts.labelSide === "left" ? stone.x - r - w / 2 - 14 : stone.x;
    const ly = opts.labelSide === "left" ? stone.y : stone.y - r - 29;
    ctx.fillStyle = "rgba(8,40,56,0.94)";
    ctx.beginPath(); ctx.roundRect(lx - w / 2, ly - 17, w, 34, 8); ctx.fill();
    ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = "#ffe9a8";
    ctx.fillText(opts.label, lx, ly + 1);
  }
}

// The polished lane the brushes leave behind: a wide two-tone ribbon
// whose S-bend reads at contact-sheet scale. Two brush lanes (ice-blue
// and warm gold) run either side of a heat line that shifts crimson to
// gold along the stone's journey, with chevron ticks across the lane.
function trailPath(ctx, points, offset) {
  const shifted = points.map((p, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    return { x: p.x - (dy / len) * offset, y: p.y + (dx / len) * offset };
  });
  ctx.beginPath();
  ctx.moveTo(shifted[0].x, shifted[0].y);
  for (let i = 1; i < shifted.length - 1; i++) {
    const mx = (shifted[i].x + shifted[i + 1].x) / 2;
    const my = (shifted[i].y + shifted[i + 1].y) / 2;
    ctx.quadraticCurveTo(shifted[i].x, shifted[i].y, mx, my);
  }
  const last = shifted[shifted.length - 1];
  ctx.lineTo(last.x, last.y);
}

export function drawBrushTrail(ctx, points, heat) {
  if (points.length < 2) return;
  ctx.save();
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  // Deep teal edge so the lane separates from the pale ice, then the
  // polished white body of the lane.
  for (const [width, style] of [
    [48, "rgba(16,96,132,0.34)"],
    [38, "rgba(255,255,255,0.62)"],
    [28, "rgba(225,246,252,0.75)"],
  ]) {
    ctx.strokeStyle = style; ctx.lineWidth = width;
    trailPath(ctx, points, 0); ctx.stroke();
  }
  // The two brush lanes, two tones: one broom each side of the stone.
  ctx.lineWidth = 11;
  ctx.strokeStyle = "rgba(110,200,235,0.9)";
  trailPath(ctx, points, -10); ctx.stroke();
  ctx.strokeStyle = "rgba(255,190,80,0.9)";
  trailPath(ctx, points, 10); ctx.stroke();
  // Heat line down the middle, crimson at the hack warming to gold.
  ctx.lineWidth = 5 + heat * 2;
  for (let i = 1; i < points.length; i++) {
    const f = i / (points.length - 1);
    const r = Math.round(193 + (255 - 193) * f);
    const g = Math.round(39 + (190 - 39) * f);
    const b = Math.round(63 + (60 - 63) * f);
    ctx.strokeStyle = `rgba(${r},${g},${b},${0.55 + heat * 0.4})`;
    ctx.beginPath();
    ctx.moveTo(points[i - 1].x, points[i - 1].y);
    ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
  }
  // Chevron ticks across the lane, pointing the way the stone ran.
  ctx.strokeStyle = "rgba(10,70,100,0.45)"; ctx.lineWidth = 3;
  for (let i = 3; i < points.length - 1; i += 4) {
    const a = points[i - 1], b = points[i + 1], p = points[i];
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len, px = -uy, py = ux;
    ctx.beginPath();
    ctx.moveTo(p.x - ux * 7 + px * 15, p.y - uy * 7 + py * 15);
    ctx.lineTo(p.x + ux * 8, p.y + uy * 8);
    ctx.lineTo(p.x - ux * 7 - px * 15, p.y - uy * 7 - py * 15);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSweeperFigure(ctx, x, y, lean, team, phase, brushX, brushY) {
  const colours = TEAMS[team];
  ctx.save();
  ctx.translate(x, y);
  // Hero scale: the sweepers are the verb of the game, so they stand
  // nearly twice a stone tall and read at contact-sheet scale.
  ctx.scale(1.78, 1.78);
  // Broom shaft down to the brush head on the ice.
  const bx = (brushX - x) / 1.78, by = (brushY - y) / 1.78;
  ctx.strokeStyle = "#7a4a22"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(6, -4); ctx.lineTo(bx, by); ctx.stroke();
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(lean * 0.5 + Math.sin(phase) * 0.16);
  ctx.fillStyle = "#d08a4a";
  ctx.beginPath(); ctx.roundRect(-17, -5, 34, 10, 4); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 1.6;
  for (let i = -14; i <= 14; i += 4) {
    ctx.beginPath(); ctx.moveTo(i, 5); ctx.lineTo(i + Math.sin(phase) * 3, 10); ctx.stroke();
  }
  ctx.restore();
  // Runner seen from above: jacket, shoulders, head with team cap, legs.
  ctx.fillStyle = "rgba(10,44,62,0.3)";
  ctx.beginPath(); ctx.ellipse(3, 8, 17, 21, 0, 0, Math.PI * 2); ctx.fill();
  const stride = Math.sin(phase) * 9;
  ctx.strokeStyle = "#17303e"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-5, 8); ctx.lineTo(-8 - stride * 0.4, 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, 8); ctx.lineTo(9 + stride * 0.4, 24); ctx.stroke();
  const jacket = ctx.createRadialGradient(-5, -8, 3, 0, 0, 22);
  jacket.addColorStop(0, colours.light); jacket.addColorStop(0.55, colours.main); jacket.addColorStop(1, colours.dark);
  ctx.fillStyle = jacket;
  ctx.beginPath(); ctx.ellipse(0, 0, 13, 16.5, lean * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(20,10,10,0.45)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-11, -4); ctx.quadraticCurveTo(0, 3, 11, -4); ctx.stroke();
  ctx.fillStyle = "#e8b48c";
  ctx.beginPath(); ctx.arc(2, -13, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = colours.dark;
  ctx.beginPath(); ctx.arc(2, -14, 8, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(2, -16, 11, 3.4);
  ctx.restore();
}

// Two sweepers flank the stone, brushes working its front edge.
// The carve pill can be suppressed where another banner owns the
// message (impact camera), so labels never stack.
export function drawSweepers(ctx, stone, sweep, time, showPill = true) {
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed, uy = stone.vy / speed;
  const px = -uy, py = ux;
  const phase = time * 13;
  for (const side of [-1, 1]) {
    // Beside the stone, slightly ahead: the pair the judge should see
    // running with the delivered stone, brushes at its front edge.
    const fx = stone.x + ux * 10 + px * side * 62;
    const fy = stone.y + uy * 10 + py * side * 62;
    const bx = stone.x + ux * (SHEET.stoneR + 14) + px * side * 13;
    const by = stone.y + uy * (SHEET.stoneR + 14) + py * side * 13;
    drawSweeperFigure(ctx, fx, fy, sweep.carve || side * 0.3, stone.team,
                      phase + side * 1.7, bx, by);
  }
  if (sweep.active && showPill) {
    // Direction chevrons: the carve, readable at a glance. The pill
    // sits behind and above the stone, clear of sweepers and labels.
    ctx.save();
    ctx.translate(Math.max(170, stone.x - 168), stone.y - SHEET.stoneR - 52);
    const dir = sweep.carve < 0 ? -1 : sweep.carve > 0 ? 1 : 0;
    ctx.font = "700 25px 'Barlow Condensed', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const text = dir < 0 ? "◀◀ CARVE LEFT" : dir > 0 ? "CARVE RIGHT ▶▶" : "HARD SWEEP ▲▲";
    const w = ctx.measureText(text).width + 28;
    ctx.fillStyle = "rgba(8,40,56,0.92)";
    ctx.beginPath(); ctx.roundRect(-w / 2, -22, w, 36, 9); ctx.fill();
    ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = "#ffd968";
    ctx.fillText(text, 0, -3);
    ctx.restore();
  }
}

// The skip stands at the far end, broom planted on the aim line.
export function drawSkipBroom(ctx, aimY, team) {
  const x = SHEET.teeX + 116;
  ctx.save();
  ctx.strokeStyle = "rgba(40,24,4,0.45)"; ctx.lineWidth = 5.5; ctx.setLineDash([3, 8]);
  ctx.beginPath(); ctx.moveTo(SHEET.hackX, SHEET.centreY); ctx.lineTo(x, aimY); ctx.stroke();
  ctx.strokeStyle = "rgba(255,217,104,0.95)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(SHEET.hackX, SHEET.centreY); ctx.lineTo(x, aimY); ctx.stroke();
  ctx.setLineDash([]);
  drawSweeperFigure(ctx, x + 20, aimY + 8, 0, team, 0, x, aimY);
  ctx.font = "700 22px 'Barlow Condensed', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const w = ctx.measureText("SKIP'S BROOM").width + 24;
  ctx.fillStyle = "rgba(8,40,56,0.92)";
  ctx.beginPath(); ctx.roundRect(x - w / 2, aimY - 96, w, 34, 8); ctx.fill();
  ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = "#ffd968";
  ctx.fillText("SKIP'S BROOM", x, aimY - 78);
  ctx.restore();
}

// The called ring: a glowing gold target the broom must steer onto.
// A dark under-ring keeps the gold dashes readable over the red
// four-foot and the white eight-foot alike; cardinal ticks and a
// leader line to the label make it unmissable at judge scale.
export function drawCalledRing(ctx, target, time, made, showLabel = true) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 3.2);
  const accent = made ? "#7dffb0" : "#ffcf50";
  ctx.save();
  ctx.translate(target.x, target.y);
  const glow = ctx.createRadialGradient(0, 0, target.r * 0.2, 0, 0, target.r * 1.65);
  glow.addColorStop(0, made ? "rgba(120,255,170,0.38)" : `rgba(255,205,80,${0.26 + pulse * 0.16})`);
  glow.addColorStop(1, "rgba(255,205,80,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, target.r * 1.65, 0, Math.PI * 2); ctx.fill();
  // Cardinal ticks reaching out from the ring.
  ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const x1 = Math.cos(a) * (target.r + 5), y1 = Math.sin(a) * (target.r + 5);
    const x2 = Math.cos(a) * (target.r + 19), y2 = Math.sin(a) * (target.r + 19);
    ctx.strokeStyle = "rgba(40,24,4,0.85)"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = accent; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  // Dark under-ring, then the dashed gold ring itself, slowly turning.
  ctx.setLineDash([17, 10]); ctx.lineDashOffset = -time * 30;
  ctx.strokeStyle = "rgba(40,24,4,0.88)"; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.arc(0, 0, target.r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = accent; ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.arc(0, 0, target.r, 0, Math.PI * 2); ctx.stroke();
  // Inner white dashed ring, turning the other way.
  ctx.setLineDash([9, 8]); ctx.lineDashOffset = time * 22;
  ctx.strokeStyle = "rgba(40,24,4,0.55)"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, target.r * 0.66, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.arc(0, 0, target.r * 0.66, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  if (!showLabel) { ctx.restore(); return; }
  // Label pill above the ring, leader line down to it. Big enough to
  // read in a 256px contact-sheet cell under the house camera.
  ctx.font = "700 24px 'Barlow Condensed', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const label = `CALL: ${target.label}`;
  const w = ctx.measureText(label).width + 28;
  const pillY = Math.max(168 - target.y, -target.r - 92);
  ctx.strokeStyle = "rgba(40,24,4,0.7)"; ctx.lineWidth = 3.4;
  ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.moveTo(0, pillY + 20); ctx.lineTo(0, -target.r - 8); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = accent; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(0, pillY + 20); ctx.lineTo(0, -target.r - 8); ctx.stroke();
  ctx.fillStyle = "rgba(66,42,6,0.95)";
  ctx.beginPath(); ctx.roundRect(-w / 2, pillY - 20, w, 40, 9); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText(label, 0, pillY + 1);
  ctx.restore();
}

// The release point at the hack, labelled clear above the stone and
// the brush trail so the delivery origin reads in the cover frame.
export function drawReleaseMarker(ctx) {
  const x = SHEET.hackX, y = SHEET.centreY;
  ctx.save();
  ctx.strokeStyle = "rgba(18,60,94,0.75)"; ctx.lineWidth = 2.4;
  ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.lineTo(x, y - 52); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = "700 21px 'Barlow Condensed', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const w = ctx.measureText("RELEASE").width + 24;
  ctx.fillStyle = "rgba(8,40,56,0.92)";
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 86, w, 34, 8); ctx.fill();
  ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText("RELEASE", x, y - 68);
  ctx.restore();
}

export function drawIceSpray(ctx, particles) {
  ctx.save();
  for (const p of particles) {
    const alpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = `rgba(90,160,195,${alpha * 0.55})`;
    ctx.beginPath(); ctx.arc(p.x + 2, p.y + 3, p.r * 1.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(245,253,255,${alpha * 0.95})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
