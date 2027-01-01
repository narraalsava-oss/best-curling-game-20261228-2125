// ice-sheet-render.js — the midnight mountain club, painted once into
// an offscreen cache at supersampled resolution. The sheet sits inside
// a top-down club floor plan: wood floor and carpet walkways around the
// ice, benches, labelled stone racks, a broom rack, the scorekeeper's
// table and the club banner. The ice itself is layered: fBm depth,
// club lettering frozen under the surface, a crest, pebbled sparkle,
// skate scuffs, reflection streaks and warm pools from hanging lamps.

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

function label(ctx, text, x, y, size = 14, colour = "rgba(255,233,190,0.92)") {
  ctx.font = `700 ${size}px 'Barlow Condensed', sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

// ---- Club furniture, seen from above ----------------------------------

// A waiting stone in a rack: granite disc, team band, handle bar.
function rackStone(ctx, x, y, r, team, angle) {
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath(); ctx.ellipse(x + 2, y + 3, r, r * 0.9, 0, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r);
  body.addColorStop(0, "#a7bcc4"); body.addColorStop(0.6, "#6d848f"); body.addColorStop(1, "#42565f");
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = TEAMS[team].main; ctx.lineWidth = r * 0.34;
  ctx.beginPath(); ctx.arc(x, y, r * 0.78, 0, Math.PI * 2); ctx.stroke();
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.strokeStyle = TEAMS[team].dark; ctx.lineWidth = r * 0.34; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-r * 0.48, 0); ctx.lineTo(r * 0.48, 0); ctx.stroke();
  ctx.restore();
}

// A labelled rack of waiting stones for one team.
function stoneRack(ctx, x, y, team, count) {
  const w = count * 34 + 18, h = 46;
  ctx.fillStyle = "#4a2e16";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = "#d08a4a"; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = "#2e1c0c";
  ctx.beginPath(); ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 6); ctx.fill();
  for (let i = 0; i < count; i++) {
    rackStone(ctx, x + 26 + i * 34, y + 31, 11.5, team, i * 0.7 + 0.3);
  }
  label(ctx, `${TEAMS[team].name} STONES`, x + w / 2, y + 10, 13,
        team === "crimson" ? "#ff9aa6" : "#ffd968");
  return w;
}

// A bench with cushions, a leaning broom and mugs left on the slats.
function bench(ctx, x, y, w) {
  const h = 40;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.roundRect(x + 3, y + 5, w, h, 9); ctx.fill();
  const wood = ctx.createLinearGradient(0, y, 0, y + h);
  wood.addColorStop(0, "#96662f"); wood.addColorStop(0.5, "#7c4f22"); wood.addColorStop(1, "#5f3a17");
  ctx.fillStyle = wood;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = "rgba(46,26,10,0.8)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = "rgba(255,210,150,0.28)"; ctx.lineWidth = 1.2;
  for (const dy of [10, 20, 30]) {
    ctx.beginPath(); ctx.moveTo(x + 6, y + dy); ctx.lineTo(x + w - 6, y + dy); ctx.stroke();
  }
  const cushions = ["#14586e", "#8e1f33", "#14586e"];
  cushions.forEach((colour, i) => {
    const cx = x + 16 + i * ((w - 32) / 3);
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.roundRect(cx, y + 7, (w - 48) / 3, h - 14, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,220,170,0.35)"; ctx.lineWidth = 1; ctx.stroke();
  });
  // Mugs and a folded towel on the end of the bench.
  for (const mx of [x + w - 26, x + w - 12]) {
    ctx.fillStyle = "#eaf7fb";
    ctx.beginPath(); ctx.arc(mx, y + 13, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#6e4526";
    ctx.beginPath(); ctx.arc(mx, y + 13, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#e8dcc2";
  ctx.beginPath(); ctx.roundRect(x + 8, y + h - 15, 30, 9, 3); ctx.fill();
}

// Brush heads in a row with handles fanned out: the broom rack.
function broomRack(ctx, x, y, count, vertical = false) {
  ctx.save();
  ctx.translate(x, y);
  if (vertical) ctx.rotate(Math.PI / 2);
  const w = count * 30 + 14;
  ctx.fillStyle = "#4a2e16";
  ctx.beginPath(); ctx.roundRect(-w / 2, -22, w, 44, 8); ctx.fill();
  ctx.strokeStyle = "#d08a4a"; ctx.lineWidth = 1.8; ctx.stroke();
  for (let i = 0; i < count; i++) {
    const bx = -w / 2 + 24 + i * 30;
    ctx.strokeStyle = "#a8743c"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(bx, 14); ctx.lineTo(bx + (i - count / 2) * 2.2, -16); ctx.stroke();
    ctx.fillStyle = i % 2 ? "#c1273f" : "#e0a51c";
    ctx.beginPath(); ctx.roundRect(bx - 12, 12, 24, 8, 3); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 1.2;
    for (let s = -9; s <= 9; s += 3) {
      ctx.beginPath(); ctx.moveTo(bx + s, 20); ctx.lineTo(bx + s, 24); ctx.stroke();
    }
  }
  ctx.restore();
}

// The scorekeeper's table: score sheet with a grid, pencil, small lamp.
function scorekeeperTable(ctx, x, y) {
  const w = 168, h = 46;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.roundRect(x + 3, y + 5, w, h, 8); ctx.fill();
  ctx.fillStyle = "#54371a";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = "#d08a4a"; ctx.lineWidth = 1.8; ctx.stroke();
  // The paper score sheet, ends across, two rows of scores.
  ctx.save(); ctx.translate(x + 52, y + h / 2); ctx.rotate(-0.05);
  ctx.fillStyle = "#f4ecd8";
  ctx.beginPath(); ctx.roundRect(-42, -18, 84, 36, 3); ctx.fill();
  ctx.strokeStyle = "rgba(70,90,110,0.55)"; ctx.lineWidth = 1;
  for (let i = 1; i < 7; i++) {
    ctx.beginPath(); ctx.moveTo(-42 + i * 12, -18); ctx.lineTo(-42 + i * 12, 18); ctx.stroke();
  }
  for (const dy of [-6, 6]) {
    ctx.beginPath(); ctx.moveTo(-42, dy); ctx.lineTo(42, dy); ctx.stroke();
  }
  ctx.font = "700 11px 'Barlow Condensed', sans-serif"; ctx.textAlign = "center";
  const marks = [["2", -30, -11, "#c1273f"], ["1", -6, 1, "#8f6408"],
                 ["3", 18, -11, "#c1273f"], ["1", 30, 1, "#8f6408"]];
  for (const [n, mx, my, colour] of marks) { ctx.fillStyle = colour; ctx.fillText(n, mx, my + 4); }
  ctx.restore();
  // Pencil and the keeper's lamp.
  ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x + 104, y + 34); ctx.lineTo(x + 130, y + 16); ctx.stroke();
  const lamp = ctx.createRadialGradient(x + 148, y + 16, 2, x + 148, y + 16, 20);
  lamp.addColorStop(0, "rgba(255,230,170,0.95)"); lamp.addColorStop(0.35, "rgba(255,205,110,0.5)");
  lamp.addColorStop(1, "rgba(255,205,110,0)");
  ctx.fillStyle = lamp;
  ctx.beginPath(); ctx.arc(x + 148, y + 16, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2e4a3a";
  ctx.beginPath(); ctx.ellipse(x + 148, y + 16, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Short label tucked right of the score sheet, clear of paper,
  // pencil and lamp (the full word ran under all three).
  label(ctx, "SCORES", x + 132, y + h - 8, 12);
}

// The club banner strung along the bottom walkway.
function clubBanner(ctx, cx, cy, w) {
  const h = 46;
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath(); ctx.roundRect(cx - w / 2 + 3, cy - h / 2 + 5, w, h, 6); ctx.fill();
  const cloth = ctx.createLinearGradient(0, cy - h / 2, 0, cy + h / 2);
  cloth.addColorStop(0, "#a31f36"); cloth.addColorStop(0.5, "#7e1226"); cloth.addColorStop(1, "#5d0d1d");
  ctx.fillStyle = cloth;
  ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 6); ctx.fill();
  ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.strokeStyle = "rgba(255,217,104,0.55)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(cx - w / 2 + 5, cy - h / 2 + 5, w - 10, h - 10, 4); ctx.stroke();
  // Mountain peaks at each end of the cloth.
  for (const side of [-1, 1]) {
    const px = cx + side * (w / 2 - 44);
    ctx.fillStyle = "rgba(234,247,251,0.9)";
    ctx.beginPath();
    ctx.moveTo(px - 20, cy + 12); ctx.lineTo(px - 6, cy - 13); ctx.lineTo(px + 2, cy - 2);
    ctx.lineTo(px + 10, cy - 16); ctx.lineTo(px + 22, cy + 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffd968";
    ctx.beginPath(); ctx.arc(px + 16, cy - 13, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = "700 29px 'Cinzel', serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText("MIDNIGHT MOUNTAIN CLUB", cx, cy + 1);
}

// Wood floor, carpet walkways and all the furniture around the sheet.
function paintClubFloor(ctx, rand) {
  const x0 = 22, y0 = 72, x1 = VIEW.w - 22, y1 = 712;
  const wood = ctx.createLinearGradient(0, y0, 0, y1);
  wood.addColorStop(0, "#7a4e26"); wood.addColorStop(0.5, "#8f5f30"); wood.addColorStop(1, "#6b421f");
  ctx.fillStyle = wood;
  ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 18); ctx.fill();
  // Floor planks running the length of the club, with grain.
  ctx.strokeStyle = "rgba(46,26,10,0.5)"; ctx.lineWidth = 1.4;
  for (let y = y0 + 26; y < y1; y += 26) {
    ctx.beginPath(); ctx.moveTo(x0 + 4, y); ctx.lineTo(x1 - 4, y); ctx.stroke();
  }
  for (let i = 0; i < 420; i++) {
    const x = x0 + rand() * (x1 - x0), y = y0 + rand() * (y1 - y0);
    ctx.strokeStyle = `rgba(255,205,140,${0.05 + rand() * 0.09})`;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 22 + rand() * 42, y); ctx.stroke();
  }
  // Carpet walkway ringing the ice, crimson stripe on deep teal.
  ctx.fillStyle = "#0d3d4d";
  ctx.beginPath(); ctx.roundRect(SHEET.left - 16, SHEET.top - 16,
    SHEET.right - SHEET.left + 32, SHEET.bottom - SHEET.top + 32, 14); ctx.fill();
  ctx.strokeStyle = "#c1273f"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(SHEET.left - 11, SHEET.top - 11,
    SHEET.right - SHEET.left + 22, SHEET.bottom - SHEET.top + 22, 11); ctx.stroke();
  ctx.strokeStyle = "rgba(255,217,104,0.6)"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(SHEET.left - 5, SHEET.top - 5,
    SHEET.right - SHEET.left + 10, SHEET.bottom - SHEET.top + 10, 8); ctx.stroke();

  // Top walkway: both teams' stone racks, a bench, the broom rack.
  stoneRack(ctx, 84, 78, "crimson", 6);
  bench(ctx, 348, 80, 252);
  label(ctx, "TEAM BENCH", 474, 121, 12.5);
  stoneRack(ctx, 640, 78, "gold", 6);
  // No label on the broom rack: brush heads fill its bottom edge and
  // handles its top, so any text there sits under the brooms.
  broomRack(ctx, 945, 100, 5);
  scorekeeperTable(ctx, 1078, 78);

  // Bottom walkway: bench, the club banner, spare stones.
  bench(ctx, 84, 666, 224);
  clubBanner(ctx, 640, 686, 560);
  stoneRack(ctx, 972, 662, "crimson", 3);
  stoneRack(ctx, 1096, 662, "gold", 3);

  // Left end: the waiting stones column beside the hack.
  ctx.fillStyle = "#4a2e16";
  ctx.beginPath(); ctx.roundRect(30, 168, 34, 448, 10); ctx.fill();
  ctx.strokeStyle = "#d08a4a"; ctx.lineWidth = 1.6; ctx.stroke();
  for (let i = 0; i < 7; i++) {
    rackStone(ctx, 47, 198 + i * 62, 13, i % 2 ? "gold" : "crimson", i * 0.9);
  }
  // No vertical label here: the column is only as wide as its stones,
  // so rotated text ran over the stones and the ice edge.

  // Right end: spare brooms standing by the back line.
  broomRack(ctx, 1234, 300, 5, true);
  broomRack(ctx, 1234, 500, 5, true);
  // No vertical label: it sat on the brush heads at the racks' edge.

  // Copper trim around the whole floor.
  ctx.strokeStyle = "#d08a4a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4, 16); ctx.stroke();
}

// Hanging lamps over the sheet edges: brass shades seen from above,
// warm pools spilling onto the ice.
function paintLamps(ctx) {
  const lamps = [[300, SHEET.top - 4], [640, SHEET.top - 4], [980, SHEET.top - 4],
                 [470, SHEET.bottom + 4], [810, SHEET.bottom + 4]];
  for (const [lx, ly] of lamps) {
    const pool = ctx.createRadialGradient(lx, ly, 10, lx, ly, 240);
    pool.addColorStop(0, "rgba(255,216,150,0.20)");
    pool.addColorStop(0.55, "rgba(255,216,150,0.08)");
    pool.addColorStop(1, "rgba(255,216,150,0)");
    ctx.fillStyle = pool;
    ctx.beginPath(); ctx.ellipse(lx, ly, 240, 150, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (const [lx, ly] of lamps) {
    ctx.fillStyle = "rgba(10,44,62,0.35)";
    ctx.beginPath(); ctx.ellipse(lx + 4, ly + 6, 17, 15, 0, 0, Math.PI * 2); ctx.fill();
    const shadeGrad = ctx.createRadialGradient(lx - 5, ly - 5, 2, lx, ly, 17);
    shadeGrad.addColorStop(0, "#f0c078"); shadeGrad.addColorStop(0.6, "#c07f3a");
    shadeGrad.addColorStop(1, "#7c4f22");
    ctx.fillStyle = shadeGrad;
    ctx.beginPath(); ctx.arc(lx, ly, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(70,40,14,0.8)"; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = "#fff3cf";
    ctx.beginPath(); ctx.arc(lx, ly, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.beginPath(); ctx.arc(lx - 2, ly - 2, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

// ---- The ice -----------------------------------------------------------

// Value-noise fBm sampled on a coarse grid, painted as soft blotches.
function paintFbmIce(ctx, rand) {
  const cell = 88;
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
      const warm = v > 0.66;
      ctx.fillStyle = warm ? "rgba(255,244,214,0.05)" : `rgba(60,140,175,${0.02 + v * 0.045})`;
      ctx.beginPath(); ctx.ellipse(x + 6, y + 6, 17, 12, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Lengthwise lane shading so the sheet reads as one long surface.
  for (let i = 0; i < 6; i++) {
    if (i % 2) continue;
    ctx.fillStyle = "rgba(70,150,190,0.05)";
    ctx.fillRect(SHEET.left + i * 190, SHEET.top, 190, SHEET.bottom - SHEET.top);
  }
}

// Club lettering and crest frozen under the ice. Kept small and
// pushed to the quiet ice — bottom centre-right and a small crest
// top-centre — so neither collides with the S brush trail, the plan
// panels on the left ice, or the house.
function paintUnderIceLettering(ctx) {
  ctx.save();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "700 27px 'Cinzel', serif";
  ctx.fillStyle = "rgba(16,76,108,0.22)";
  ctx.fillText("MIDNIGHT MOUNTAIN CLUB", 768, 622);
  ctx.font = "700 22px 'Cinzel', serif";
  ctx.fillStyle = "rgba(161,31,54,0.20)";
  ctx.fillText("CALL IT · CARVE IT", 768, 592);
  // The club crest: peaks and a star inside a ring, small, on the
  // quiet ice between the plan panel and the hog line.
  ctx.translate(604, 196);
  ctx.strokeStyle = "rgba(16,76,108,0.32)"; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "rgba(16,76,108,0.28)";
  ctx.beginPath();
  ctx.moveTo(-24, 16); ctx.lineTo(-9, -15); ctx.lineTo(-1, -3);
  ctx.lineTo(8, -20); ctx.lineTo(24, 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.moveTo(-13, -7); ctx.lineTo(-9, -15); ctx.lineTo(-5, -7); ctx.lineTo(-9, -10);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, -12); ctx.lineTo(8, -20); ctx.lineTo(12, -12); ctx.lineTo(8, -15);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(224,165,28,0.6)";
  ctx.beginPath(); ctx.arc(17, -17, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function paintPebbleAndScuffs(ctx, rand) {
  // The pebble: thousands of frozen droplets catching the light,
  // contrast high enough to read as texture at contact-sheet scale.
  for (let i = 0; i < 9500; i++) {
    const x = SHEET.left + rand() * (SHEET.right - SHEET.left);
    const y = SHEET.top + rand() * (SHEET.bottom - SHEET.top);
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.36)" : "rgba(70,140,175,0.22)";
    ctx.beginPath(); ctx.arc(x, y, 0.8 + rand() * 1.9, 0, Math.PI * 2); ctx.fill();
  }
  // Bright sparkle crosses where a pebble crown catches a lamp.
  ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 1.1;
  for (let i = 0; i < 280; i++) {
    const x = SHEET.left + rand() * (SHEET.right - SHEET.left);
    const y = SHEET.top + rand() * (SHEET.bottom - SHEET.top);
    const s = 2.4 + rand() * 2.6;
    ctx.beginPath();
    ctx.moveTo(x - s, y); ctx.lineTo(x + s, y);
    ctx.moveTo(x, y - s); ctx.lineTo(x, y + s);
    ctx.stroke();
  }
  // Skate scuffs and old brush lanes, mostly down the middle.
  ctx.lineCap = "round";
  for (let i = 0; i < 240; i++) {
    const x = SHEET.left + rand() * (SHEET.right - SHEET.left);
    const y = SHEET.centreY + (rand() * 2 - 1) * 235;
    const len = 30 + rand() * 110, bend = (rand() * 2 - 1) * 20;
    ctx.strokeStyle = rand() > 0.3
      ? `rgba(255,255,255,${0.08 + rand() * 0.15})`
      : `rgba(60,130,165,${0.08 + rand() * 0.12})`;
    ctx.lineWidth = 1.2 + rand() * 2.6;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y + bend, x + len, y + bend * 0.4); ctx.stroke();
  }
  // Long reflection streaks raking across the sheet from the lamps.
  ctx.save();
  ctx.translate(SHEET.left, SHEET.top);
  ctx.rotate(-0.16);
  for (let i = 0; i < 16; i++) {
    const y = rand() * (SHEET.bottom - SHEET.top + 260) - 60;
    const x = rand() * 500 - 80, len = 340 + rand() * 560;
    const streak = ctx.createLinearGradient(x, 0, x + len, 0);
    streak.addColorStop(0, "rgba(255,255,255,0)");
    streak.addColorStop(0.5, `rgba(255,250,230,${0.06 + rand() * 0.07})`);
    streak.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = streak;
    ctx.fillRect(x, y, len, 5 + rand() * 13);
  }
  ctx.restore();
}

function paintHouseAndLines(ctx) {
  const { teeX, centreY, houseR } = SHEET;
  // Regulation rings: 12-foot blue, 8-foot white, 4-foot red, button.
  const rings = [
    [houseR, "#1d5fa8"], [houseR * 0.68, "#f4f8fa"],
    [houseR * 0.38, "#c1273f"], [houseR * 0.13, "#f4f8fa"],
  ];
  for (const [r, colour] of rings) {
    const g = ctx.createRadialGradient(teeX - r * 0.3, centreY - r * 0.35, r * 0.1, teeX, centreY, r);
    g.addColorStop(0, colour); g.addColorStop(1, shade(colour, -26));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(teeX, centreY, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(10,50,80,0.4)"; ctx.lineWidth = 1.8; ctx.stroke();
  }
  ctx.fillStyle = "#123c5e";
  ctx.beginPath(); ctx.arc(teeX, centreY, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.font = "700 17px 'Barlow Condensed', sans-serif";
  ctx.fillStyle = "rgba(18,60,94,0.8)";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("12", teeX, centreY - houseR + 21);
  ctx.fillText("8", teeX, centreY - houseR * 0.68 + 20);
  ctx.fillText("4", teeX, centreY - houseR * 0.38 + 19);

  ctx.strokeStyle = "rgba(24,84,120,0.7)"; ctx.lineWidth = 2.6;
  const vLine = (x) => { ctx.beginPath(); ctx.moveTo(x, SHEET.top); ctx.lineTo(x, SHEET.bottom); ctx.stroke(); };
  vLine(SHEET.hogX); vLine(SHEET.backX);
  ctx.strokeStyle = "rgba(24,84,120,0.45)"; ctx.lineWidth = 1.8;
  vLine(SHEET.teeX);
  ctx.beginPath(); ctx.moveTo(SHEET.left, centreY); ctx.lineTo(SHEET.right, centreY); ctx.stroke();
  // Hack: two footholds where every delivery begins.
  ctx.fillStyle = "#33566e";
  for (const dy of [-16, 16]) {
    ctx.beginPath(); ctx.roundRect(SHEET.hackX - 24, centreY + dy - 5.5, 33, 11, 4); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.font = "700 18px 'Barlow Condensed', sans-serif";
  ctx.fillStyle = "rgba(18,60,94,0.85)";
  // Hog label sits well above the centre line, clear of the sweepers
  // and brush trail that cross the line at centre height.
  ctx.save(); ctx.translate(SHEET.hogX - 11, centreY - 105); ctx.rotate(-Math.PI / 2);
  ctx.fillText("HOG LINE", 0, 0); ctx.restore();
  ctx.save(); ctx.translate(SHEET.backX + 18, centreY); ctx.rotate(-Math.PI / 2);
  ctx.fillText("BACK LINE", 0, 0); ctx.restore();
  ctx.fillText("THE HACK", SHEET.hackX - 2, centreY + 56);
}

function paintSurround(ctx, rand) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  bg.addColorStop(0, "#072733"); bg.addColorStop(0.55, "#0a3542"); bg.addColorStop(1, "#051c26");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = "rgba(220,240,250,0.7)";
  for (let i = 0; i < 70; i++) ctx.fillRect(rand() * VIEW.w, rand() * 62, 1.6, 1.6);
}

// Build the whole static rink once, supersampled.
export function buildSheetTexture(scale) {
  const canvas = document.createElement("canvas");
  canvas.width = VIEW.w * scale; canvas.height = VIEW.h * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  const rand = mulberry(20261228);
  paintSurround(ctx, rand);
  paintClubFloor(ctx, rand);
  const ice = ctx.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
  ice.addColorStop(0, "#c9e6f1"); ice.addColorStop(0.5, "#e9f7fb"); ice.addColorStop(1, "#bedeec");
  ctx.fillStyle = ice;
  ctx.beginPath(); ctx.roundRect(SHEET.left, SHEET.top,
    SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 6); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(SHEET.left, SHEET.top,
    SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 6); ctx.clip();
  paintFbmIce(ctx, rand);
  paintUnderIceLettering(ctx);
  paintHouseAndLines(ctx);
  paintPebbleAndScuffs(ctx, rand);
  // Board shadow falling onto the ice edges.
  const ao = ctx.createLinearGradient(0, SHEET.top, 0, SHEET.top + 30);
  ao.addColorStop(0, "rgba(8,40,56,0.30)"); ao.addColorStop(1, "rgba(8,40,56,0)");
  ctx.fillStyle = ao; ctx.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, 30);
  const ao2 = ctx.createLinearGradient(0, SHEET.bottom, 0, SHEET.bottom - 30);
  ao2.addColorStop(0, "rgba(8,40,56,0.30)"); ao2.addColorStop(1, "rgba(8,40,56,0)");
  ctx.fillStyle = ao2; ctx.fillRect(SHEET.left, SHEET.bottom - 30, SHEET.right - SHEET.left, 30);
  ctx.restore();
  paintLamps(ctx);
  return canvas;
}

// The five-rock free-guard zone, shaded while guards are protected.
export function drawFreeGuardZone(ctx, pulse) {
  const x0 = SHEET.hogX, x1 = SHEET.teeX - SHEET.houseR * 0.55;
  ctx.save();
  ctx.fillStyle = `rgba(224,165,28,${0.12 + pulse * 0.06})`;
  ctx.fillRect(x0, SHEET.top + 4, x1 - x0, SHEET.bottom - SHEET.top - 8);
  ctx.strokeStyle = "rgba(180,120,20,0.6)"; ctx.lineWidth = 1.8;
  ctx.setLineDash([7, 6]);
  ctx.strokeRect(x0, SHEET.top + 4, x1 - x0, SHEET.bottom - SHEET.top - 8);
  ctx.setLineDash([]);
  // One big label low in the zone: it stays inside the house-camera
  // frame, clear of the called-ring pill above the house, and reads
  // in a 256px contact-sheet cell.
  ctx.font = "700 30px 'Barlow Condensed', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const text = "FREE-GUARD ZONE · PROTECTED";
  const w = ctx.measureText(text).width + 32;
  const cx = (x0 + x1) / 2, pillY = SHEET.bottom - 128;
  ctx.fillStyle = "rgba(66,42,6,0.94)";
  ctx.beginPath(); ctx.roundRect(cx - w / 2, pillY, w, 46, 10); ctx.fill();
  ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#ffd968";
  ctx.fillText(text, cx, pillY + 24);
  ctx.restore();
}
