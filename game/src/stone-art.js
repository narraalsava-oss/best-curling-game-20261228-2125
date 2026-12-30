// stone-art.js — granite stones with team handles, two human sweepers
// running beside the delivered stone (torso, head, arms, striding
// legs, brush head on the ice), its polished S brush trail, the
// skip's broom, the glowing called ring, the measure caliper and
// ice spray on impact.

import { SHEET, TEAMS, dist, inHouse } from "./physics-stone.js";

const graniteCache = new Map();
function graniteSprite(team) {
  if (graniteCache.has(team)) return graniteCache.get(team);
  const size = 192, c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const cx = size / 2, r = size / 2 - 5;
  const body = ctx.createRadialGradient(cx - r * 0.38, cx - r * 0.42, r * 0.12, cx, cx, r);
  body.addColorStop(0, "#c3d4db"); body.addColorStop(0.5, "#7d939e"); body.addColorStop(1, "#3d515c");
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(cx, cx, r, 0, Math.PI * 2); ctx.fill();
  // Speckled granite, seeded per team so stones match.
  let seed = team === "crimson" ? 12345 : 67890;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 1300; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * (r - 4);
    ctx.fillStyle = rand() > 0.5 ? "rgba(245,252,253,0.55)" : "rgba(16,30,40,0.5)";
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * d, cx + Math.sin(a) * d, 0.9 + rand() * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Running band, bevel highlight and a dark striking edge.
  ctx.strokeStyle = "rgba(235,248,252,0.8)"; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.arc(cx, cx, r - 7, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(10,24,34,0.75)"; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(cx, cx, r - 2, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(cx, cx, r - 13, Math.PI * 1.02, Math.PI * 1.58); ctx.stroke();
  graniteCache.set(team, c);
  return c;
}

export function drawStone(ctx, stone, opts = {}) {
  const r = SHEET.stoneR * (opts.scale || 1);
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.translate(stone.x, stone.y);
  // Cast shadow, soft and offset from the lamps.
  ctx.fillStyle = "rgba(2,16,28,0.5)";
  ctx.beginPath(); ctx.ellipse(6, 9, r * 1.05, r * 0.94, 0, 0, Math.PI * 2); ctx.fill();
  if (opts.ghost) ctx.globalAlpha = 0.62;
  ctx.drawImage(graniteSprite(stone.team), -r, -r, r * 2, r * 2);
  // Team band around the shoulder: crimson vs gold reads at a glance.
  ctx.strokeStyle = team.main; ctx.lineWidth = r * 0.3;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = r * 0.07;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.97, 0, Math.PI * 2); ctx.stroke();
  // Gooseneck handle: two posts and a grip bar, turning with the stone.
  ctx.rotate(stone.angle || 0);
  ctx.fillStyle = team.dark;
  for (const px of [-r * 0.42, r * 0.42]) {
    ctx.beginPath(); ctx.ellipse(px, 0, r * 0.14, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = team.dark; ctx.lineWidth = r * 0.4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-r * 0.54, 0); ctx.lineTo(r * 0.54, 0); ctx.stroke();
  const grip = ctx.createLinearGradient(0, -r * 0.3, 0, r * 0.3);
  grip.addColorStop(0, team.light); grip.addColorStop(0.5, team.main); grip.addColorStop(1, team.dark);
  ctx.strokeStyle = grip; ctx.lineWidth = r * 0.36;
  ctx.beginPath(); ctx.moveTo(-r * 0.52, 0); ctx.lineTo(r * 0.52, 0); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = r * 0.09;
  ctx.beginPath(); ctx.moveTo(-r * 0.44, -r * 0.1); ctx.lineTo(r * 0.44, -r * 0.1); ctx.stroke();
  ctx.fillStyle = team.dark;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath(); ctx.arc(-r * 0.05, -r * 0.05, r * 0.07, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (opts.label) {
    ctx.font = "700 26px 'Barlow Condensed', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const w = ctx.measureText(opts.label).width + 28;
    const lx = opts.labelSide === "left" ? stone.x - r - w / 2 - 16 : stone.x;
    const ly = opts.labelSide === "left" ? stone.y : stone.y - r - 34;
    ctx.fillStyle = "rgba(6,32,46,0.95)";
    ctx.beginPath(); ctx.roundRect(lx - w / 2, ly - 20, w, 40, 9); ctx.fill();
    ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 2; ctx.stroke();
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
  // Glowing polished lane on the dark ice: deep edge, bright body.
  for (const [width, style] of [
    [66, "rgba(70,190,235,0.30)"],
    [52, "rgba(215,245,253,0.66)"],
    [40, "rgba(240,253,255,0.82)"],
  ]) {
    ctx.strokeStyle = style; ctx.lineWidth = width;
    trailPath(ctx, points, 0); ctx.stroke();
  }
  // The two brush lanes, two tones: one broom each side of the stone.
  ctx.lineWidth = 15;
  ctx.strokeStyle = "rgba(80,195,240,0.95)";
  trailPath(ctx, points, -14); ctx.stroke();
  ctx.strokeStyle = "rgba(255,190,80,0.95)";
  trailPath(ctx, points, 14); ctx.stroke();
  // Heat line down the middle, crimson at the hack warming to gold.
  ctx.lineWidth = 7 + heat * 3;
  for (let i = 1; i < points.length; i++) {
    const f = i / (points.length - 1);
    const r = Math.round(220 + (255 - 220) * f);
    const g = Math.round(45 + (195 - 45) * f);
    const b = Math.round(70 + (55 - 70) * f);
    ctx.strokeStyle = `rgba(${r},${g},${b},${0.65 + heat * 0.35})`;
    ctx.beginPath();
    ctx.moveTo(points[i - 1].x, points[i - 1].y);
    ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
  }
  // Chevron ticks across the lane, pointing the way the stone ran.
  ctx.strokeStyle = "rgba(8,60,92,0.55)"; ctx.lineWidth = 4;
  for (let i = 3; i < points.length - 1; i += 4) {
    const a = points[i - 1], b = points[i + 1], p = points[i];
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len, px = -uy, py = ux;
    ctx.beginPath();
    ctx.moveTo(p.x - ux * 9 + px * 20, p.y - uy * 9 + py * 20);
    ctx.lineTo(p.x + ux * 11, p.y + uy * 11);
    ctx.lineTo(p.x - ux * 9 - px * 20, p.y - uy * 9 - py * 20);
    ctx.stroke();
  }
  ctx.restore();
}

// A human sweeper from a slight top angle, running right (+x local):
// striding legs with shoes, team jacket torso with zipper and stripe,
// two arms reaching to the brush shaft, head with team cap, cast
// shadow, and a wide brush head scrubbing the ice. Local height is
// ~52 units; drawn at hero scale beside the stone.
function drawSweeperFigure(ctx, x, y, lean, team, phase, brushX, brushY) {
  const colours = TEAMS[team];
  const S = 2.05;
  ctx.save();
  ctx.translate(x, y);
  // Cast shadow on the ice, thrown down-left from the lamps.
  ctx.fillStyle = "rgba(2,16,28,0.45)";
  ctx.beginPath(); ctx.ellipse(-8, 34, 52, 30, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.scale(S, S);
  ctx.rotate(lean * 0.08);
  const bx = (brushX - x) / S, by = (brushY - y) / S;
  const stride = Math.sin(phase);
  const bob = Math.abs(Math.cos(phase)) * 1.6;

  // Legs in stride: dark trousers, bent knees, shoes with team trim.
  const leg = (hipX, kneeX, kneeY, footX, footY) => {
    ctx.strokeStyle = "#14262f"; ctx.lineWidth = 7.5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(hipX, 10 - bob); ctx.lineTo(kneeX, kneeY); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(kneeX, kneeY); ctx.lineTo(footX, footY); ctx.stroke();
    ctx.save(); ctx.translate(footX, footY); ctx.rotate(0.25);
    ctx.fillStyle = "#eef6f8";
    ctx.beginPath(); ctx.roundRect(-3, -3.4, 13, 6.8, 3); ctx.fill();
    ctx.fillStyle = colours.main;
    ctx.beginPath(); ctx.roundRect(4, -3.4, 6, 6.8, 3); ctx.fill();
    ctx.restore();
  };
  // Back leg trailing, front leg driving — opposite phase.
  leg(-4, -13 - stride * 6, 20, -20 - stride * 11, 30 - Math.max(0, -stride) * 5);
  leg(3, 9 + stride * 6, 20, 15 + stride * 11, 30 - Math.max(0, stride) * 5);

  // Torso: team jacket leaning into the run, shoulders broad.
  const jacket = ctx.createLinearGradient(-14, -16, 14, 14);
  jacket.addColorStop(0, colours.light); jacket.addColorStop(0.45, colours.main);
  jacket.addColorStop(1, colours.dark);
  ctx.fillStyle = jacket;
  ctx.beginPath();
  ctx.moveTo(-11, 12 - bob);
  ctx.quadraticCurveTo(-16, -4 - bob, -9, -13 - bob);
  ctx.quadraticCurveTo(0, -19 - bob, 10, -14 - bob);
  ctx.quadraticCurveTo(16, -3 - bob, 12, 12 - bob);
  ctx.quadraticCurveTo(0, 17 - bob, -11, 12 - bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(16,8,8,0.5)"; ctx.lineWidth = 1.6; ctx.stroke();
  // Chest stripe + zipper + shoulder shading.
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(-12, -6 - bob); ctx.quadraticCurveTo(0, -1 - bob, 13, -7 - bob); ctx.stroke();
  ctx.strokeStyle = "rgba(20,10,10,0.55)"; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(2, -15 - bob); ctx.lineTo(1, 13 - bob); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath(); ctx.ellipse(-6, -10 - bob, 6, 4, -0.5, 0, Math.PI * 2); ctx.fill();

  // Arms: sleeves reaching forward-down to grip the brush shaft,
  // hands on the shaft, far arm darker than near arm.
  const gripNear = { x: 13 + (bx - 13) * 0.34, y: -2 - bob + (by + 2) * 0.34 };
  const gripFar = { x: 13 + (bx - 13) * 0.58, y: -2 - bob + (by + 2) * 0.58 };
  const arm = (shoulderX, shoulderY, elbowX, elbowY, hand, sleeve) => {
    ctx.strokeStyle = sleeve; ctx.lineWidth = 6.4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(shoulderX, shoulderY);
    ctx.quadraticCurveTo(elbowX, elbowY, hand.x, hand.y); ctx.stroke();
    ctx.fillStyle = "#e8b48c";
    ctx.beginPath(); ctx.arc(hand.x, hand.y, 3.6, 0, Math.PI * 2); ctx.fill();
  };
  // Shaft under the hands, down to the brush head.
  ctx.strokeStyle = "#8a5a2c"; ctx.lineWidth = 3.6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(gripNear.x - 4, gripNear.y - 3); ctx.lineTo(bx, by); ctx.stroke();
  ctx.strokeStyle = "rgba(255,220,170,0.5)"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(gripNear.x - 4, gripNear.y - 4.4); ctx.lineTo(bx, by - 1.4); ctx.stroke();
  arm(8, -11 - bob, 18, -12 - bob, gripFar, colours.dark);
  arm(10, -6 - bob, 19, 2 - bob, gripNear, colours.main);

  // Brush head scrubbing the ice: wide pad, team top, white bristles.
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(0.38 + Math.sin(phase * 2) * 0.12);
  ctx.fillStyle = "rgba(2,16,28,0.4)";
  ctx.beginPath(); ctx.ellipse(2, 4, 16, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  const pad = ctx.createLinearGradient(0, -5.5, 0, 5.5);
  pad.addColorStop(0, "#e8a558"); pad.addColorStop(1, "#a86a30");
  ctx.fillStyle = pad;
  ctx.beginPath(); ctx.roundRect(-16, -5.5, 32, 11, 4); ctx.fill();
  ctx.strokeStyle = "rgba(70,40,14,0.8)"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = colours.main;
  ctx.beginPath(); ctx.roundRect(-16, -5.5, 32, 4.6, 3); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = 1.9;
  for (let i = -13; i <= 13; i += 3.6) {
    ctx.beginPath(); ctx.moveTo(i, 5.5); ctx.lineTo(i + Math.sin(phase * 2) * 3, 10.5); ctx.stroke();
  }
  ctx.restore();

  // Head: skin, hair under a team cap with a brim pointing the run.
  const hx = 5, hy = -21 - bob;
  ctx.fillStyle = "#e8b48c";
  ctx.beginPath(); ctx.arc(hx, hy, 8.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(90,55,30,0.9)";
  ctx.beginPath(); ctx.arc(hx - 2.5, hy + 2.5, 6.4, Math.PI * 0.5, Math.PI * 1.35); ctx.fill();
  const cap = ctx.createLinearGradient(hx - 9, hy - 9, hx + 9, hy + 4);
  cap.addColorStop(0, colours.light); cap.addColorStop(1, colours.dark);
  ctx.fillStyle = cap;
  ctx.beginPath(); ctx.arc(hx, hy - 1.5, 9.2, Math.PI * 0.92, Math.PI * 2.08); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx + 10, hy - 3.5, 6, 2.8, 0.18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath(); ctx.arc(hx, hy - 9.5, 2.2, 0, Math.PI * 2); ctx.fill();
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
    const fx = stone.x - ux * 6 + px * side * 90;
    const fy = stone.y - uy * 6 + py * side * 90;
    const bx = stone.x + ux * (SHEET.stoneR + 20) + px * side * 17;
    const by = stone.y + uy * (SHEET.stoneR + 20) + py * side * 17;
    drawSweeperFigure(ctx, fx, fy, sweep.carve || side * 0.3, stone.team,
                      phase + side * 1.7, bx, by);
  }
  if (sweep.active && showPill) {
    // Direction chevrons: the carve, readable at a glance.
    ctx.save();
    ctx.translate(Math.max(190, stone.x - 196), stone.y - SHEET.stoneR - 66);
    const dir = sweep.carve < 0 ? -1 : sweep.carve > 0 ? 1 : 0;
    ctx.font = "700 30px 'Barlow Condensed', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const text = dir < 0 ? "◀◀ CARVE LEFT" : dir > 0 ? "CARVE RIGHT ▶▶" : "HARD SWEEP ▲▲";
    const w = ctx.measureText(text).width + 34;
    ctx.fillStyle = "rgba(6,32,46,0.94)";
    ctx.beginPath(); ctx.roundRect(-w / 2, -26, w, 44, 10); ctx.fill();
    ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = "#ffd968";
    ctx.fillText(text, 0, -3);
    ctx.restore();
  }
}

// The skip stands at the far end, broom planted on the aim line.
export function drawSkipBroom(ctx, aimY, team, showLabel = true) {
  const x = SHEET.teeX + 138;
  ctx.save();
  ctx.strokeStyle = "rgba(40,24,4,0.5)"; ctx.lineWidth = 7; ctx.setLineDash([3, 10]);
  ctx.beginPath(); ctx.moveTo(SHEET.hackX, SHEET.centreY); ctx.lineTo(x, aimY); ctx.stroke();
  ctx.strokeStyle = "rgba(255,217,104,0.98)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(SHEET.hackX, SHEET.centreY); ctx.lineTo(x, aimY); ctx.stroke();
  ctx.setLineDash([]);
  drawSweeperFigure(ctx, x + 26, aimY + 10, 0, team, 0.6, x, aimY);
  if (showLabel) {
    ctx.font = "700 26px 'Barlow Condensed', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const w = ctx.measureText("SKIP'S BROOM").width + 28;
    ctx.fillStyle = "rgba(6,32,46,0.94)";
    ctx.beginPath(); ctx.roundRect(x - w / 2, aimY - 118, w, 40, 9); ctx.fill();
    ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffd968";
    ctx.fillText("SKIP'S BROOM", x, aimY - 97);
  }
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
  glow.addColorStop(0, made ? "rgba(120,255,170,0.4)" : `rgba(255,205,80,${0.28 + pulse * 0.16})`);
  glow.addColorStop(1, "rgba(255,205,80,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, target.r * 1.65, 0, Math.PI * 2); ctx.fill();
  ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const x1 = Math.cos(a) * (target.r + 6), y1 = Math.sin(a) * (target.r + 6);
    const x2 = Math.cos(a) * (target.r + 24), y2 = Math.sin(a) * (target.r + 24);
    ctx.strokeStyle = "rgba(40,24,4,0.88)"; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = accent; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  ctx.setLineDash([20, 12]); ctx.lineDashOffset = -time * 34;
  ctx.strokeStyle = "rgba(40,24,4,0.9)"; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.arc(0, 0, target.r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = accent; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(0, 0, target.r, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([11, 9]); ctx.lineDashOffset = time * 26;
  ctx.strokeStyle = "rgba(40,24,4,0.55)"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(0, 0, target.r * 0.66, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(0, 0, target.r * 0.66, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  if (!showLabel) { ctx.restore(); return; }
  ctx.font = "700 29px 'Barlow Condensed', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const label = `CALL: ${target.label}`;
  const w = ctx.measureText(label).width + 34;
  const pillY = Math.max(196 - target.y, -target.r - 88);
  ctx.strokeStyle = "rgba(40,24,4,0.75)"; ctx.lineWidth = 4;
  ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(0, pillY + 24); ctx.lineTo(0, -target.r - 10); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = accent; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(0, pillY + 24); ctx.lineTo(0, -target.r - 10); ctx.stroke();
  ctx.fillStyle = "rgba(66,42,6,0.96)";
  ctx.beginPath(); ctx.roundRect(-w / 2, pillY - 24, w, 48, 10); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText(label, 0, pillY + 1);
  ctx.restore();
}

// The release point at the hack, labelled clear above the trail.
export function drawReleaseMarker(ctx) {
  const x = SHEET.hackX, y = SHEET.centreY;
  ctx.save();
  ctx.strokeStyle = "rgba(225,246,253,0.85)"; ctx.lineWidth = 3;
  ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x, y - 64); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = "700 25px 'Barlow Condensed', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const w = ctx.measureText("RELEASE").width + 28;
  ctx.fillStyle = "rgba(6,32,46,0.94)";
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 106, w, 40, 9); ctx.fill();
  ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText("RELEASE", x, y - 85);
  ctx.restore();
}

// The measure: caliper lines from the button to each team's closest
// stone, distances in centimetres (1px ≈ 1cm at the house). Shown in
// the impact camera and at rest, where shot stone is argued over.
function closestMeasure(stones) {
  const closest = {};
  for (const team of ["crimson", "gold"]) {
    const inPlay = stones.filter((s) => !s.removed && s.team === team && inHouse(s))
      .sort((a, b) => dist(a.x, a.y, SHEET.teeX, SHEET.centreY)
                    - dist(b.x, b.y, SHEET.teeX, SHEET.centreY));
    if (inPlay.length) closest[team] = inPlay[0];
  }
  return closest;
}

// "MEASURE · CRIMSON 85 cm · GOLD 81 cm TO BUTTON", or "" if the
// house is empty. The impact camera sets this in its bottom bar.
export function measureSummary(stones) {
  const closest = closestMeasure(stones);
  const parts = [];
  for (const team of ["crimson", "gold"]) {
    const s = closest[team];
    if (s) parts.push(`${TEAMS[team].name} ${Math.round(dist(s.x, s.y, SHEET.teeX, SHEET.centreY) * 0.98)} cm`);
  }
  return parts.length ? `MEASURE · ${parts.join(" · ")} TO BUTTON` : "";
}

export function drawMeasure(ctx, stones, showPill = true) {
  const closest = closestMeasure(stones);
  if (!closest.crimson && !closest.gold) return;
  ctx.save();
  ctx.lineCap = "round";
  const parts = [];
  for (const team of ["crimson", "gold"]) {
    const s = closest[team];
    if (!s) continue;
    const cm = Math.round(dist(s.x, s.y, SHEET.teeX, SHEET.centreY) * 0.98);
    parts.push(`${TEAMS[team].name} ${cm} cm`);
    ctx.strokeStyle = "rgba(10,30,44,0.8)"; ctx.lineWidth = 6;
    ctx.setLineDash([10, 7]);
    ctx.beginPath(); ctx.moveTo(SHEET.teeX, SHEET.centreY); ctx.lineTo(s.x, s.y); ctx.stroke();
    ctx.strokeStyle = TEAMS[team].light; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(SHEET.teeX, SHEET.centreY); ctx.lineTo(s.x, s.y); ctx.stroke();
    ctx.setLineDash([]);
    // Caliper jaws at the stone and the button.
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(s.x, s.y, SHEET.stoneR + 7, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(SHEET.teeX, SHEET.centreY, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#123c5e"; ctx.lineWidth = 2.4; ctx.stroke();
  if (!showPill) { ctx.restore(); return; }
  // The verdict pill under the house.
  const text = `MEASURE · ${parts.join(" · ")} TO BUTTON`;
  ctx.font = "700 25px 'Barlow Condensed', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const w = ctx.measureText(text).width + 34;
  const cx = SHEET.teeX, cy = SHEET.centreY + SHEET.houseR + 34;
  ctx.fillStyle = "rgba(6,32,46,0.96)";
  ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - 22, w, 44, 10); ctx.fill();
  ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText(text, cx, cy + 1);
  ctx.restore();
}

export function drawIceSpray(ctx, particles) {
  ctx.save();
  for (const p of particles) {
    const alpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = `rgba(30,90,125,${alpha * 0.6})`;
    ctx.beginPath(); ctx.arc(p.x + 3, p.y + 4, p.r * 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(250,254,255,${alpha * 0.97})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
