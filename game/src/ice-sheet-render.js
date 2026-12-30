// ice-sheet-render.js — the midnight mountain club at night, painted
// once into an offscreen cache at supersampled resolution. The sheet
// is cinematic and compressed: dark layered teal-blue ice fills the
// frame between slim copper boards, warm lamp pools rake across
// visible pebble, scuffs and skate marks cut the surface, and the
// regulation house owns the right third. Slim top/bottom boards carry
// the waiting stones, the ice-condition readout and the club banner —
// furniture never competes with the ice.

import { VIEW, SHEET, TEAMS } from "./physics-stone.js";

// Deterministic RNG so the rink is identical on every load.
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

function label(ctx, text, x, y, size = 14, colour = "rgba(255,233,190,0.95)") {
  ctx.font = `700 ${size}px 'Barlow Condensed', sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

// ---- Slim boards around the ice ---------------------------------------

// A waiting stone on a board: granite disc, team band, handle bar.
function rackStone(ctx, x, y, r, team, angle) {
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath(); ctx.ellipse(x + 2, y + 3, r, r * 0.9, 0, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r);
  body.addColorStop(0, "#b6c9d1"); body.addColorStop(0.6, "#748b96"); body.addColorStop(1, "#42565f");
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = TEAMS[team].main; ctx.lineWidth = r * 0.36;
  ctx.beginPath(); ctx.arc(x, y, r * 0.78, 0, Math.PI * 2); ctx.stroke();
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.strokeStyle = TEAMS[team].dark; ctx.lineWidth = r * 0.36; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-r * 0.48, 0); ctx.lineTo(r * 0.48, 0); ctx.stroke();
  ctx.restore();
}

// Dark wood boards, copper trim, waiting stones, ice readout, banner.
function paintBoards(ctx, rand) {
  const x0 = 14, y0 = 66, x1 = VIEW.w - 14, y1 = 714;
  const wood = ctx.createLinearGradient(0, y0, 0, y1);
  wood.addColorStop(0, "#4c2f16"); wood.addColorStop(0.5, "#5f3c1d"); wood.addColorStop(1, "#3e2712");
  ctx.fillStyle = wood;
  ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 16); ctx.fill();
  ctx.strokeStyle = "rgba(30,16,6,0.55)"; ctx.lineWidth = 1.3;
  for (let y = y0 + 22; y < y1; y += 22) {
    ctx.beginPath(); ctx.moveTo(x0 + 4, y); ctx.lineTo(x1 - 4, y); ctx.stroke();
  }
  for (let i = 0; i < 260; i++) {
    const x = x0 + rand() * (x1 - x0), y = y0 + rand() * (y1 - y0);
    ctx.strokeStyle = `rgba(255,205,140,${0.04 + rand() * 0.07})`;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 20 + rand() * 40, y); ctx.stroke();
  }
  // Carpet ring hugging the ice, crimson stripe on deep teal.
  ctx.fillStyle = "#0a2e3e";
  ctx.beginPath(); ctx.roundRect(SHEET.left - 14, SHEET.top - 14,
    SHEET.right - SHEET.left + 28, SHEET.bottom - SHEET.top + 28, 13); ctx.fill();
  ctx.strokeStyle = "#c1273f"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(SHEET.left - 9, SHEET.top - 9,
    SHEET.right - SHEET.left + 18, SHEET.bottom - SHEET.top + 18, 10); ctx.stroke();
  ctx.strokeStyle = "rgba(255,217,104,0.65)"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(SHEET.left - 4, SHEET.top - 4,
    SHEET.right - SHEET.left + 8, SHEET.bottom - SHEET.top + 8, 7); ctx.stroke();

  // Top board: waiting stones each end, ice condition in the middle.
  for (let i = 0; i < 6; i++) rackStone(ctx, 96 + i * 40, 88, 11.5, "crimson", i * 0.7 + 0.3);
  for (let i = 0; i < 6; i++) rackStone(ctx, 984 + i * 40, 88, 11.5, "gold", i * 0.8 + 0.2);
  ctx.fillStyle = "rgba(4,26,38,0.92)";
  ctx.beginPath(); ctx.roundRect(418, 71, 444, 32, 8); ctx.fill();
  ctx.strokeStyle = "#d08a4a"; ctx.lineWidth = 1.6; ctx.stroke();
  label(ctx, "ICE −4.2°C · FRESH PEBBLE · CURL 1.1m", 640, 88, 20, "#bfe9f7");

  // Bottom board: the club banner, spare stones at each end.
  for (let i = 0; i < 3; i++) rackStone(ctx, 96 + i * 40, 696, 12, "crimson", i * 0.9);
  for (let i = 0; i < 3; i++) rackStone(ctx, 1104 + i * 40, 696, 12, "gold", i * 0.9 + 0.4);
  const cloth = ctx.createLinearGradient(0, 680, 0, 712);
  cloth.addColorStop(0, "#a31f36"); cloth.addColorStop(0.5, "#7e1226"); cloth.addColorStop(1, "#5d0d1d");
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath(); ctx.roundRect(323, 684, 634, 32, 6); ctx.fill();
  ctx.fillStyle = cloth;
  ctx.beginPath(); ctx.roundRect(320, 680, 634, 32, 6); ctx.fill();
  ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 2; ctx.stroke();
  ctx.font = "700 23px 'Cinzel', serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText("▲ MIDNIGHT MOUNTAIN CLUB ▲", 637, 697);

  // Side boards: waiting stones left, spare brooms right.
  for (let i = 0; i < 6; i++) {
    rackStone(ctx, 35, 176 + i * 88, 12.5, i % 2 ? "gold" : "crimson", i * 0.9);
  }
  for (let i = 0; i < 5; i++) {
    const bx = 1245, by = 196 + i * 96;
    ctx.strokeStyle = "#a8743c"; ctx.lineWidth = 3.6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(bx, by - 34); ctx.lineTo(bx, by + 16); ctx.stroke();
    ctx.fillStyle = i % 2 ? "#c1273f" : "#e0a51c";
    ctx.beginPath(); ctx.roundRect(bx - 13, by + 14, 26, 11, 3); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 1.3;
    for (let s = -10; s <= 10; s += 4) {
      ctx.beginPath(); ctx.moveTo(bx + s, by + 25); ctx.lineTo(bx + s, by + 30); ctx.stroke();
    }
  }
  ctx.strokeStyle = "#d08a4a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4, 14); ctx.stroke();
}

// Hanging lamps over the sheet edges: brass shades seen from above,
// warm pools spilling deep onto the dark ice.
function paintLamps(ctx) {
  const lamps = [[392, SHEET.top - 2], [640, SHEET.top - 2], [888, SHEET.top - 2],
                 [252, SHEET.bottom + 2], [1028, SHEET.bottom + 2]];
  for (const [lx, ly] of lamps) {
    const pool = ctx.createRadialGradient(lx, ly, 10, lx, ly, 300);
    pool.addColorStop(0, "rgba(255,216,150,0.30)");
    pool.addColorStop(0.55, "rgba(255,216,150,0.12)");
    pool.addColorStop(1, "rgba(255,216,150,0)");
    ctx.fillStyle = pool;
    ctx.beginPath(); ctx.ellipse(lx, ly, 300, 190, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (const [lx, ly] of lamps) {
    ctx.fillStyle = "rgba(4,20,30,0.5)";
    ctx.beginPath(); ctx.ellipse(lx + 4, ly + 6, 16, 14, 0, 0, Math.PI * 2); ctx.fill();
    const shadeGrad = ctx.createRadialGradient(lx - 5, ly - 5, 2, lx, ly, 16);
    shadeGrad.addColorStop(0, "#f0c078"); shadeGrad.addColorStop(0.6, "#c07f3a");
    shadeGrad.addColorStop(1, "#7c4f22");
    ctx.fillStyle = shadeGrad;
    ctx.beginPath(); ctx.arc(lx, ly, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(70,40,14,0.85)"; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = "#fff3cf";
    ctx.beginPath(); ctx.arc(lx, ly, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.beginPath(); ctx.arc(lx - 2, ly - 2, 2.4, 0, Math.PI * 2); ctx.fill();
  }
}

// ---- The dark ice ------------------------------------------------------

// Value-noise fBm sampled on a coarse grid, painted as soft blotches
// of deeper and lighter teal so the surface has depth, not flat fill.
function paintFbmIce(ctx, rand) {
  const cell = 92;
  const grid = [];
  for (let gy = 0; gy <= Math.ceil((SHEET.bottom - SHEET.top) / cell) + 1; gy++) {
    grid.push(Array.from({ length: Math.ceil((SHEET.right - SHEET.left) / cell) + 2 }, () => rand()));
  }
  for (let y = SHEET.top; y < SHEET.bottom; y += 12) {
    for (let x = SHEET.left; x < SHEET.right; x += 12) {
      const gx = (x - SHEET.left) / cell, gy = (y - SHEET.top) / cell;
      const ix = Math.floor(gx), iy = Math.floor(gy);
      const fx = gx - ix, fy = gy - iy;
      const v = (grid[iy][ix] * (1 - fx) + grid[iy][ix + 1] * fx) * (1 - fy)
              + (grid[iy + 1][ix] * (1 - fx) + grid[iy + 1][ix + 1] * fx) * fy;
      ctx.fillStyle = v > 0.62
        ? `rgba(140,220,240,${0.05 + v * 0.07})`
        : `rgba(4,26,42,${0.06 + (0.62 - v) * 0.16})`;
      ctx.beginPath(); ctx.ellipse(x + 6, y + 6, 18, 12, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Lengthwise lane shading so the sheet reads as one long surface.
  for (let i = 0; i < 6; i++) {
    if (i % 2) continue;
    ctx.fillStyle = "rgba(160,225,245,0.045)";
    ctx.fillRect(SHEET.left + i * 195, SHEET.top, 195, SHEET.bottom - SHEET.top);
  }
  // Deep vignette at the corners: night at the edges, play in the light.
  for (const [cx, cy] of [[SHEET.left, SHEET.top], [SHEET.right, SHEET.top],
                          [SHEET.left, SHEET.bottom], [SHEET.right, SHEET.bottom]]) {
    const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, 430);
    g.addColorStop(0, "rgba(2,16,28,0.42)"); g.addColorStop(1, "rgba(2,16,28,0)");
    ctx.fillStyle = g;
    ctx.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  }
}

// Club lettering and crest frozen under the dark ice, pale enough to
// glow through. Kept on the quiet ice, clear of trail and house.
function paintUnderIceLettering(ctx) {
  ctx.save();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "700 30px 'Cinzel', serif";
  ctx.fillStyle = "rgba(190,235,250,0.20)";
  ctx.fillText("MIDNIGHT MOUNTAIN CLUB", 600, 638);
  ctx.font = "700 24px 'Cinzel', serif";
  ctx.fillStyle = "rgba(255,170,180,0.20)";
  ctx.fillText("CALL IT · CARVE IT", 600, 604);
  // The club crest: peaks and a star inside a ring, on the quiet ice
  // between the plan panel and the hog line.
  ctx.translate(548, 196);
  ctx.strokeStyle = "rgba(190,235,250,0.34)"; ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "rgba(190,235,250,0.30)";
  ctx.beginPath();
  ctx.moveTo(-25, 17); ctx.lineTo(-9, -16); ctx.lineTo(-1, -3);
  ctx.lineTo(8, -21); ctx.lineTo(25, 17); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.beginPath();
  ctx.moveTo(-13, -8); ctx.lineTo(-9, -16); ctx.lineTo(-5, -8); ctx.lineTo(-9, -11);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, -13); ctx.lineTo(8, -21); ctx.lineTo(12, -13); ctx.lineTo(8, -16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,217,104,0.75)";
  ctx.beginPath(); ctx.arc(18, -18, 3.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function paintPebbleAndScuffs(ctx, rand) {
  // The pebble: thousands of frozen droplets catching the light —
  // bright crowns on dark ice, readable as texture at judge scale.
  for (let i = 0; i < 7000; i++) {
    const x = SHEET.left + rand() * (SHEET.right - SHEET.left);
    const y = SHEET.top + rand() * (SHEET.bottom - SHEET.top);
    ctx.fillStyle = rand() > 0.45
      ? `rgba(230,250,255,${0.13 + rand() * 0.24})`
      : `rgba(6,34,52,${0.12 + rand() * 0.2})`;
    ctx.beginPath(); ctx.arc(x, y, 0.9 + rand() * 2, 0, Math.PI * 2); ctx.fill();
  }
  // Bright sparkle crosses where a pebble crown catches a lamp.
  ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 1.2;
  for (let i = 0; i < 190; i++) {
    const x = SHEET.left + rand() * (SHEET.right - SHEET.left);
    const y = SHEET.top + rand() * (SHEET.bottom - SHEET.top);
    const s = 2.6 + rand() * 3;
    ctx.beginPath();
    ctx.moveTo(x - s, y); ctx.lineTo(x + s, y);
    ctx.moveTo(x, y - s); ctx.lineTo(x, y + s);
    ctx.stroke();
  }
  // Skate scuffs and old brush lanes, mostly down the middle.
  ctx.lineCap = "round";
  for (let i = 0; i < 300; i++) {
    const x = SHEET.left + rand() * (SHEET.right - SHEET.left);
    const y = SHEET.centreY + (rand() * 2 - 1) * 250;
    const len = 34 + rand() * 130, bend = (rand() * 2 - 1) * 22;
    ctx.strokeStyle = rand() > 0.25
      ? `rgba(235,250,255,${0.10 + rand() * 0.20})`
      : `rgba(8,40,60,${0.12 + rand() * 0.16})`;
    ctx.lineWidth = 1.3 + rand() * 3;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y + bend, x + len, y + bend * 0.4); ctx.stroke();
  }
  // Long reflection streaks raking across the sheet from the lamps.
  ctx.save();
  ctx.translate(SHEET.left, SHEET.top);
  ctx.rotate(-0.16);
  for (let i = 0; i < 18; i++) {
    const y = rand() * (SHEET.bottom - SHEET.top + 260) - 60;
    const x = rand() * 500 - 80, len = 360 + rand() * 580;
    const streak = ctx.createLinearGradient(x, 0, x + len, 0);
    streak.addColorStop(0, "rgba(255,240,210,0)");
    streak.addColorStop(0.5, `rgba(255,240,210,${0.07 + rand() * 0.08})`);
    streak.addColorStop(1, "rgba(255,240,210,0)");
    ctx.fillStyle = streak;
    ctx.fillRect(x, y, len, 6 + rand() * 15);
  }
  ctx.restore();
}

function paintHouseAndLines(ctx) {
  const { teeX, centreY, houseR } = SHEET;
  // Regulation rings: 12-foot blue, 8-foot white, 4-foot red, button.
  // On dark ice the blue lifts brighter and every ring gets a pale
  // edge so the house reads as one glowing target.
  const rings = [
    [houseR, "#2a7fc4"], [houseR * 0.68, "#f4f8fa"],
    [houseR * 0.38, "#c1273f"], [houseR * 0.13, "#f4f8fa"],
  ];
  // Halo under the house.
  const halo = ctx.createRadialGradient(teeX, centreY, houseR * 0.4, teeX, centreY, houseR * 1.28);
  halo.addColorStop(0, "rgba(120,210,245,0.20)"); halo.addColorStop(1, "rgba(120,210,245,0)");
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(teeX, centreY, houseR * 1.28, 0, Math.PI * 2); ctx.fill();
  for (const [r, colour] of rings) {
    const g = ctx.createRadialGradient(teeX - r * 0.3, centreY - r * 0.35, r * 0.1, teeX, centreY, r);
    g.addColorStop(0, shade(colour, 22)); g.addColorStop(1, shade(colour, -30));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(teeX, centreY, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(235,250,255,0.75)"; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = "rgba(6,34,52,0.45)"; ctx.lineWidth = 1.2; ctx.stroke();
  }
  ctx.fillStyle = "#123c5e";
  ctx.beginPath(); ctx.arc(teeX, centreY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.font = "700 24px 'Barlow Condensed', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(240,252,255,0.95)";
  ctx.fillText("12", teeX, centreY - houseR + 30);
  ctx.fillStyle = "rgba(18,60,94,0.9)";
  ctx.fillText("8", teeX, centreY - houseR * 0.68 + 28);
  ctx.fillStyle = "rgba(255,240,240,0.95)";
  ctx.fillText("4", teeX, centreY - houseR * 0.38 + 27);

  ctx.strokeStyle = "rgba(210,240,252,0.85)"; ctx.lineWidth = 3.2;
  const vLine = (x) => { ctx.beginPath(); ctx.moveTo(x, SHEET.top); ctx.lineTo(x, SHEET.bottom); ctx.stroke(); };
  vLine(SHEET.hogX); vLine(SHEET.backX);
  ctx.strokeStyle = "rgba(210,240,252,0.5)"; ctx.lineWidth = 2.2;
  vLine(SHEET.teeX);
  ctx.beginPath(); ctx.moveTo(SHEET.left, centreY); ctx.lineTo(SHEET.right, centreY); ctx.stroke();
  // Hack: two footholds where every delivery begins.
  ctx.fillStyle = "#d7eef7";
  for (const dy of [-20, 20]) {
    ctx.beginPath(); ctx.roundRect(SHEET.hackX - 30, centreY + dy - 7, 42, 14, 5); ctx.fill();
    ctx.strokeStyle = "rgba(10,50,74,0.8)"; ctx.lineWidth = 1.4; ctx.stroke();
  }
  ctx.font = "700 22px 'Barlow Condensed', sans-serif";
  ctx.fillStyle = "rgba(225,246,253,0.95)";
  ctx.save(); ctx.translate(SHEET.hogX - 14, centreY - 140); ctx.rotate(-Math.PI / 2);
  ctx.fillText("HOG LINE", 0, 0); ctx.restore();
  ctx.save(); ctx.translate(SHEET.backX + 20, centreY); ctx.rotate(-Math.PI / 2);
  ctx.fillText("BACK LINE", 0, 0); ctx.restore();
  ctx.fillText("THE HACK", SHEET.hackX - 2, centreY + 72);
}

function paintSurround(ctx, rand) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  bg.addColorStop(0, "#04161f"); bg.addColorStop(0.55, "#072733"); bg.addColorStop(1, "#031118");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = "rgba(220,240,250,0.75)";
  for (let i = 0; i < 80; i++) ctx.fillRect(rand() * VIEW.w, rand() * 60, 1.7, 1.7);
}

// Build the whole static rink once, supersampled.
export function buildSheetTexture(scale) {
  const canvas = document.createElement("canvas");
  canvas.width = VIEW.w * scale; canvas.height = VIEW.h * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  const rand = mulberry(20261228);
  paintSurround(ctx, rand);
  paintBoards(ctx, rand);
  // Deep teal-blue ice, lighter toward the house light.
  const ice = ctx.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
  ice.addColorStop(0, "#17455e"); ice.addColorStop(0.45, "#1e5f7a");
  ice.addColorStop(0.75, "#256e87"); ice.addColorStop(1, "#164257");
  ctx.fillStyle = ice;
  ctx.beginPath(); ctx.roundRect(SHEET.left, SHEET.top,
    SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 6); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(SHEET.left, SHEET.top,
    SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 6); ctx.clip();
  paintFbmIce(ctx, rand);
  paintUnderIceLettering(ctx);
  paintPebbleAndScuffs(ctx, rand);
  paintHouseAndLines(ctx);
  // Board shadows falling onto the ice edges.
  const ao = ctx.createLinearGradient(0, SHEET.top, 0, SHEET.top + 44);
  ao.addColorStop(0, "rgba(2,14,24,0.5)"); ao.addColorStop(1, "rgba(2,14,24,0)");
  ctx.fillStyle = ao; ctx.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, 44);
  const ao2 = ctx.createLinearGradient(0, SHEET.bottom, 0, SHEET.bottom - 44);
  ao2.addColorStop(0, "rgba(2,14,24,0.5)"); ao2.addColorStop(1, "rgba(2,14,24,0)");
  ctx.fillStyle = ao2; ctx.fillRect(SHEET.left, SHEET.bottom - 44, SHEET.right - SHEET.left, 44);
  const ao3 = ctx.createLinearGradient(SHEET.left, 0, SHEET.left + 36, 0);
  ao3.addColorStop(0, "rgba(2,14,24,0.45)"); ao3.addColorStop(1, "rgba(2,14,24,0)");
  ctx.fillStyle = ao3; ctx.fillRect(SHEET.left, SHEET.top, 36, SHEET.bottom - SHEET.top);
  ctx.restore();
  paintLamps(ctx);
  return canvas;
}

// The five-rock free-guard zone, shaded while guards are protected.
export function drawFreeGuardZone(ctx, pulse) {
  const x0 = SHEET.hogX, x1 = SHEET.teeX - SHEET.houseR - 12;
  ctx.save();
  ctx.fillStyle = `rgba(255,190,60,${0.13 + pulse * 0.07})`;
  ctx.fillRect(x0, SHEET.top + 4, x1 - x0, SHEET.bottom - SHEET.top - 8);
  ctx.strokeStyle = "rgba(255,205,90,0.75)"; ctx.lineWidth = 2.2;
  ctx.setLineDash([8, 7]);
  ctx.strokeRect(x0, SHEET.top + 4, x1 - x0, SHEET.bottom - SHEET.top - 8);
  ctx.setLineDash([]);
  // One big label low in the zone, inside the house-camera frame and
  // clear of the bottom bar.
  ctx.font = "700 28px 'Barlow Condensed', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const text = "FREE-GUARD ZONE";
  const w = ctx.measureText(text).width + 30;
  const cx = (x0 + x1) / 2, pillY = SHEET.bottom - 168;
  ctx.fillStyle = "rgba(66,42,6,0.95)";
  ctx.beginPath(); ctx.roundRect(cx - w / 2, pillY, w, 42, 10); ctx.fill();
  ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = "#ffd968";
  ctx.fillText(text, cx, pillY + 22);
  ctx.restore();
}
