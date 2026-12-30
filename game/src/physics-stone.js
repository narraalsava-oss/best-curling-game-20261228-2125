// physics-stone.js — sheet geometry and the one stone integrator every
// system shares: live play, the called-path preview and the rival AI all
// step stones through stepStones(), so a ghost stop is an honest promise.

export const VIEW = { w: 1280, h: 800 };
export const SHEET = {
  // Cinematic compressed sheet: the ice fills the frame between slim
  // copper boards, the house takes the right third and a stone reads
  // at contact-sheet scale. 1px ≈ 1cm at the house (R186 ≈ 1.83m).
  left: 56, right: 1224, top: 108, bottom: 676,
  hackX: 148, hogX: 612, teeX: 1006, backX: 1196,
  centreY: 392, houseR: 186, stoneR: 27,
};
export const TEAMS = {
  crimson: { name: "CRIMSON", main: "#c1273f", dark: "#7e1226", light: "#ff7a86" },
  gold:    { name: "GOLD",    main: "#e0a51c", dark: "#8f6408", light: "#ffd968" },
};

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const stoneSpeed = (s) => Math.hypot(s.vx, s.vy);

// Weight is the number players repeat: same number, same throw.
export function weightToSpeed(weight) { return 150 + weight * 3.6; }
export function weightBandName(weight) {
  if (weight < 47) return "GUARD";
  if (weight < 61) return "DRAW";
  if (weight < 74) return "BACK";
  return "TAKEOUT";
}

let nextStoneId = 1;
export function makeStone(team, x, y) {
  return { id: nextStoneId++, team, x, y, vx: 0, vy: 0, spin: 1, angle: 0,
           moving: false, removed: false, delivered: false, hitSomething: false };
}
export function cloneStone(s) { return { ...s }; }

// Sweep input for one step: carve -1 (left/up) .. +1 (right/down), hard 0/1.
export const NO_SWEEP = Object.freeze({ carve: 0, hard: 0 });

const BASE_FRICTION = 70;      // px/s^2 of pebble drag on a draw
const HARD_FRICTION = 44;      // a polished lane lets the stone run farther
const CARVE_FRICTION = 60;
const CARVE_ACCEL = 135;       // sideways steering from one-sided sweeping: strong
                               // enough that the broom visibly bends the line
const CURL_MAX = 11.5;         // lateral curl acceleration at walking pace

function curlAccel(speed, spin, hard) {
  // The bend sharpens as the stone slows: the late hook. Hard sweeping
  // holds the line straighter, exactly as a melted film should.
  const late = clamp(1.22 - speed / 380, 0.1, 1);
  return spin * CURL_MAX * late * (hard ? 0.42 : 1);
}

function integrateStone(s, dt, sweep, events) {
  const speed = stoneSpeed(s);
  if (speed <= 0) { s.moving = false; return; }
  const ux = s.vx / speed, uy = s.vy / speed;
  const friction = sweep.hard ? HARD_FRICTION : (sweep.carve ? CARVE_FRICTION : BASE_FRICTION);
  // Curl acts across the line of travel, toward the rotation.
  const curl = curlAccel(speed, s.spin, sweep.hard);
  let ax = -ux * friction + -uy * curl;
  let ay = -uy * friction + ux * curl;
  if (sweep.carve) ay += sweep.carve * CARVE_ACCEL; // the broom steers
  s.vx += ax * dt; s.vy += ay * dt;
  const newSpeed = stoneSpeed(s);
  if (newSpeed < 7 && speed < 26) { s.vx = 0; s.vy = 0; s.moving = false; return; }
  // Never let drag reverse a stone.
  if (s.vx * ux + s.vy * uy < 0) { s.vx = 0; s.vy = 0; s.moving = false; return; }
  s.x += s.vx * dt; s.y += s.vy * dt;
  s.angle += s.spin * dt * (0.55 + speed / 260);
  s.moving = stoneSpeed(s) > 0;
  if (events && s.x > SHEET.hogX) s.crossedHog = true;
}

function collidePair(a, b, events) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy), min = SHEET.stoneR * 2;
  if (d === 0 || d >= min) return;
  const nx = dx / d, ny = dy / d;
  const overlap = (min - d) / 2;
  a.x -= nx * overlap; a.y -= ny * overlap;
  b.x += nx * overlap; b.y += ny * overlap;
  // Equal masses: swap the normal components, keep the tangential roll,
  // lose a little to the crack of granite (restitution 0.92).
  const avn = a.vx * nx + a.vy * ny, bvn = b.vx * nx + b.vy * ny;
  const closing = avn - bvn;
  if (closing <= 0) return;
  const impulse = closing * 0.96;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
  a.moving = b.moving = true;
  a.hitSomething = b.hitSomething = true;
  if (events) events.push({ type: "hit", x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
                             power: closing, aId: a.id, bId: b.id });
}

// One fixed step for every stone on the sheet. `sweep` applies to the
// delivered stone only (the one the sweepers are running with).
export function stepStones(stones, dt, sweepStoneId = -1, sweep = NO_SWEEP, events = null) {
  for (const s of stones) {
    if (s.removed) continue;
    integrateStone(s, dt, s.id === sweepStoneId ? sweep : NO_SWEEP, events);
  }
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      if (!stones[i].removed && !stones[j].removed) collidePair(stones[i], stones[j], events);
    }
  }
  for (const s of stones) {
    if (s.removed) continue;
    // Out of play: past the back line, or off either side line.
    if (s.x - SHEET.stoneR > SHEET.backX || s.y < SHEET.top + 6 || s.y > SHEET.bottom - 6) {
      if (s.moving || s.delivered) { s.removed = true; s.moving = false; s.vx = s.vy = 0; }
    }
  }
}

export function anyMoving(stones) {
  return stones.some((s) => !s.removed && stoneSpeed(s) > 0.5);
}

// Throw a fresh stone from the hack toward an aim point at a set weight.
export function launchStone(team, aimY, weight, spin) {
  const s = makeStone(team, SHEET.hackX, SHEET.centreY);
  const angle = Math.atan2(aimY - SHEET.centreY, SHEET.teeX - SHEET.hackX);
  const speed = weightToSpeed(weight);
  s.vx = Math.cos(angle) * speed;
  s.vy = Math.sin(angle) * speed;
  s.spin = spin; s.moving = true; s.delivered = true;
  return s;
}

// Simulate a whole throw on clones. Returns the resting stones, the path
// of the thrown stone, and every impact — used by preview and AI alike.
export function simulateThrow(stones, team, aimY, weight, spin, sweepPlan = null) {
  const world = stones.filter((s) => !s.removed).map(cloneStone);
  const thrown = launchStone(team, aimY, weight, spin);
  world.push(thrown);
  const path = [{ x: thrown.x, y: thrown.y }];
  const events = [];
  const dt = 1 / 120;
  for (let t = 0; t < 14; t += dt) {
    const sweep = sweepPlan ? sweepPlan(t, thrown) : NO_SWEEP;
    stepStones(world, dt, thrown.id, sweep, events);
    if (path.length === 0 || dist(path[path.length - 1].x, path[path.length - 1].y, thrown.x, thrown.y) > 14) {
      path.push({ x: thrown.x, y: thrown.y });
    }
    if (!anyMoving(world)) break;
  }
  return { stones: world, thrown, path, events };
}

export function inHouse(s) {
  return dist(s.x, s.y, SHEET.teeX, SHEET.centreY) <= SHEET.houseR + SHEET.stoneR;
}
export function inFreeGuardZone(s) {
  // Between hog line and tee line, outside the house: a guard.
  return s.x > SHEET.hogX && s.x < SHEET.teeX && !inHouse(s)
      && s.y > SHEET.top + SHEET.stoneR && s.y < SHEET.bottom - SHEET.stoneR;
}
