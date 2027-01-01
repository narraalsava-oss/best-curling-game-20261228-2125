// main-game.js — CALL IT, CARVE IT. Orchestrates the match and the
// Hammer Puzzles season: the skip calls a ring, the player aims /
// weights / spins / throws, then the broom steers the sliding stone.
// Rival skips answer through the AI in both modes (P opens puzzles).

import { VIEW, SHEET, TEAMS, clamp, anyMoving, makeStone, launchStone,
         stepStones, simulateThrow, inFreeGuardZone } from "./physics-stone.js";
import { CALLS, callById, callTarget, gradeCall } from "./called-shot.js";
import { newMatch, teamToThrow, shotNumberFor, finishEnd, guardsProtected,
         hogLineRemoval, RIVAL_LADDER } from "./match-rules.js";
import { chooseRivalThrow } from "./rival-skip-ai.js";
import { newSweepState, updateSweep, resetSweep } from "./sweep-control.js";
import { buildSheetTexture, drawFreeGuardZone } from "./ice-sheet-render.js";
import { drawStone, drawBrushTrail, drawSweepers, drawSkipBroom,
         drawCalledRing, drawIceSpray, drawReleaseMarker } from "./stone-art.js";
import { drawTopBar, drawBottomBar, drawBanner, drawScoreboard } from "./scoreboard-hud.js";
import { drawPlanPanels } from "./plan-panels.js";
import { bindInput } from "./input-controls.js";
import { PUZZLES, puzzleChapter, puzzleThrows, evaluatePuzzle,
         loadProgress, recordResult, puzzleUnlocked, progressSummary,
         drawPuzzleChip, drawPuzzleSelect, drawPuzzleBrief,
         drawPuzzleResult } from "./hammer-puzzles.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const sheetTexture = buildSheetTexture(2);

const game = {
  match: newMatch(0),
  phase: "aim",               // aim | ai-think | sliding | settle | board | match-end
  phaseTime: 0, time: 0, speed: 1, paused: false, showBoard: false,
  aimY: SHEET.centreY - 58, weight: 56, spin: 1, callId: "draw",
  shotTeam: "crimson", shotNo: 1, liveStone: null,
  callSnapshot: null, guardsBefore: [], trail: [], spray: [],
  sweep: newSweepState(), banner: null, bannerTime: 0,
  message: "call the ring, then throw", aiPlan: null, frozen: false,
  boardHint: "", resultLine: "",
  // Camera: full sheet, or a tight in-game crop on the house / the
  // impact (C cycles). Focus cameras also switch the HUD to its
  // huge-text layout so every label survives a small contact cell.
  camera: { mode: "sheet", cx: 640, cy: 392, zoom: 1 },
  callHistory: [], hardSweepTime: 0,
  // Hammer Puzzles season: mode match | puzzle-select | puzzle.
  // The match state is stashed whole while puzzles run, then restored.
  mode: "match", progress: loadProgress(), puzzle: null,
  selectCursor: 0, selectRects: [], stashedMatch: null,
};
const CAMERAS = {
  sheet: { mode: "sheet", cx: 640, cy: 392, zoom: 1 },
  house: { mode: "house", cx: 960, cy: 392, zoom: 1.55 },
  impact: { mode: "impact", cx: 985, cy: 392, zoom: 1.9 },
};
let input = null;

function rival() { return RIVAL_LADDER[game.match.rivalIndex]; }
function currentTarget() {
  // While the stone slides, the ring stays on the target that was
  // called at release — it must not jump to another stone mid-shot.
  if (game.phase === "sliding" && game.callSnapshot) return game.callSnapshot.target;
  return callTarget(game.callId, game.match.stones, "crimson");
}
function setBanner(title, sub, tone = "info", seconds = 2.4) {
  game.banner = { title, sub, tone }; game.bannerTime = seconds;
}
function announce(text) { statusEl.textContent = text; }

function beginTurn() {
  const match = game.match;
  game.shotTeam = teamToThrow(match);
  game.shotNo = shotNumberFor(match, game.shotTeam);
  game.liveStone = null; game.trail = []; resetSweep(game.sweep);
  game.phaseTime = 0;
  if (game.shotTeam === "crimson") {
    game.phase = "aim";
    game.message = "SPACE / click to throw";
    announce(`End ${match.end}. Your stone ${game.shotNo} of 8. Call ${callById(game.callId).name}.`);
  } else {
    game.phase = "ai-think";
    game.aiPlan = chooseRivalThrow(match, "gold", rival());
    game.aimY = game.aiPlan.aimY; game.weight = game.aiPlan.weight; game.spin = game.aiPlan.spin;
    game.message = `${rival().name} calls ${game.aiPlan.label}`;
    announce(`Gold skip ${rival().name} is thinking.`);
  }
}

// Puzzle turn: the preset layout is already on the sheet; crimson
// throws the hammer stones, the chapter rival answers in between
// where the set piece calls for a reply.
function beginPuzzleTurn() {
  const puzzle = game.puzzle;
  const team = puzzle.sequence[puzzle.turn];
  game.shotTeam = team;
  game.shotNo = shotNumberFor(game.match, team);
  game.liveStone = null; game.trail = []; resetSweep(game.sweep);
  game.phaseTime = 0;
  if (team === "crimson") {
    game.phase = "aim";
    game.message = puzzle.turn === puzzle.sequence.length - 1
      ? "hammer stone — SPACE / click to throw" : "set it up — SPACE / click to throw";
    announce(`Puzzle ${puzzle.index + 1}, ${PUZZLES[puzzle.index].name}. Your stone.`);
  } else {
    game.phase = "ai-think";
    game.aiPlan = chooseRivalThrow(game.match, "gold", rival());
    game.aimY = game.aiPlan.aimY; game.weight = game.aiPlan.weight; game.spin = game.aiPlan.spin;
    game.message = `${rival().name} answers: ${game.aiPlan.label}`;
    announce(`${rival().name} answers.`);
  }
}

function startPuzzle(index) {
  const def = PUZZLES[index];
  const chapter = puzzleChapter(index);
  game.mode = "puzzle";
  game.match = newMatch(chapter);
  game.match.hammer = "crimson";
  game.match.end = chapter + 1;
  const sequence = puzzleThrows(def);
  // Late-end set piece: the preset stones are already delivered, so
  // the sheet reads as the last stones of an end, hammer crimson.
  game.match.thrownThisEnd = 16 - sequence.length;
  for (const [team, x, y] of def.stones) {
    const s = makeStone(team, x, y);
    s.delivered = true; s.crossedHog = true; s.angle = (x + y) % 3;
    game.match.stones.push(s);
  }
  game.puzzle = { index, sequence, turn: 0, lastGrade: null, result: null };
  game.callId = def.call;
  game.weight = callById(def.call).weight;
  game.spin = 1; game.aimY = SHEET.centreY - 58;
  game.camera = { ...CAMERAS.sheet };
  game.showBoard = false; game.banner = null;
  game.callHistory = [];
  beginPuzzleTurn();
}

function throwCurrent(team, aimY, weight, spin) {
  const match = game.match;
  game.guardsBefore = match.stones
    .filter((s) => !s.removed && inFreeGuardZone(s))
    .map((s) => ({ id: s.id, x: s.x, y: s.y }));
  game.callSnapshot = team === "crimson"
    ? { callId: game.callId, target: currentTarget(),
        before: match.stones.map((s) => ({ ...s })) }
    : null;
  const stone = launchStone(team, aimY, weight, spin);
  match.stones.push(stone);
  match.thrownThisEnd++;
  game.hardSweepTime = 0;
  game.liveStone = stone;
  game.trail = [{ x: stone.x, y: stone.y }];
  game.phase = "sliding"; game.phaseTime = 0;
  game.message = team === "crimson" ? "carve it onto the ring!" : "gold stone sliding";
}

function settleStone() {
  const match = game.match, stone = game.liveStone;
  let note = "";
  // Five-rock rule: a protected guard knocked out is restored, and the
  // delivered stone is removed instead.
  if (guardsProtected(match.thrownThisEnd - 1) && stone) {
    for (const guard of game.guardsBefore) {
      const now = match.stones.find((s) => s.id === guard.id);
      if (now && (now.removed || !inFreeGuardZone(now))) {
        now.x = guard.x; now.y = guard.y; now.vx = now.vy = 0; now.removed = false;
        stone.removed = true;
        note = "FREE-GUARD VIOLATION — guard restored, shooter removed";
        break;
      }
    }
  }
  if (stone && hogLineRemoval(stone)) {
    stone.removed = true;
    note = "HOGGED — never crossed the hog line, stone removed";
  }
  if (game.callSnapshot && stone) {
    const { callId, target, before } = game.callSnapshot;
    const graded = gradeCall(callId, target, stone, before, match.stones);
    match.tally[graded.level]++;
    game.callHistory.push(graded.level);
    if (game.mode === "puzzle" && game.puzzle) game.puzzle.lastGrade = graded.level;
    // Quantified sweep consequence: hard sweeping on a polished lane
    // buys roughly a metre per second of brush work.
    const gain = game.hardSweepTime >= 0.8
      ? `SWEEP +${(game.hardSweepTime * 1.1).toFixed(1)}m — ` : "";
    setBanner(`CALL ${graded.level}`, `${gain}${callById(callId).name} — ${graded.note}`,
              graded.level === "MADE" ? "made" : graded.level === "MISSED" ? "miss" : "info", 2.6);
    announce(`Call ${graded.level}. ${graded.note}.`);
    game.callSnapshot = null;
  } else if (note) {
    setBanner("RULES", note, "miss", 2.6);
  }
  game.liveStone = null;
  game.phase = "settle"; game.phaseTime = 0;
}

function afterSettle() {
  const match = game.match;
  if (game.mode === "puzzle" && game.puzzle) {
    game.puzzle.turn++;
    if (game.puzzle.turn < game.puzzle.sequence.length) {
      beginPuzzleTurn();
      return;
    }
    // Set piece rested: grade the end in stars and save the best.
    const def = PUZZLES[game.puzzle.index];
    const callMade = game.puzzle.lastGrade === "MADE";
    const result = { ...evaluatePuzzle(def, match.stones, callMade), callMade };
    result.isBest = recordResult(game.progress, game.puzzle.index, result.stars);
    game.puzzle.result = result;
    game.phase = "puzzle-done"; game.phaseTime = 0;
    game.banner = null;
    announce(`Puzzle ${game.puzzle.index + 1}: ${result.stars} stars. ${result.note}.`);
    return;
  }
  if (match.thrownThisEnd >= 16) {
    const { result, word } = finishEnd(match);
    const scorer = result.team ? TEAMS[result.team].name : "nobody";
    if (match.winner) {
      game.phase = "match-end";
      game.resultLine = match.winner === "crimson"
        ? `YOU BEAT ${rival().name} ${match.score.crimson}–${match.score.gold}`
        : `${rival().name} WINS ${match.score.gold}–${match.score.crimson}`;
      game.boardHint = match.winner === "crimson" && match.rivalIndex < RIVAL_LADDER.length - 1
        ? "ENTER / click — face the next skip up the ladder · R rematch"
        : "R — play the match again";
      setBanner(match.winner === "crimson" ? "MATCH WON" : "MATCH LOST",
                `${word} · final ${match.score.crimson}–${match.score.gold}`,
                match.winner === "crimson" ? "made" : "miss", 4);
    } else {
      game.phase = "board"; game.phaseTime = 0;
      game.resultLine = `END ${match.endScores.length} DONE — ${scorer} scored · hammer ${TEAMS[match.hammer].name}`;
      game.boardHint = "ENTER / click — next end";
      setBanner(word.split(" — ")[0], `${word} · score ${match.score.crimson}–${match.score.gold}`, "info", 3.4);
    }
    announce(`${word}. Score crimson ${match.score.crimson}, gold ${match.score.gold}.`);
    return;
  }
  beginTurn();
}

function aiSweepKeys(stone) {
  // The rival sweeps with intent: carve toward the button line, hard
  // sweep a stone that is dying short of the house.
  const keys = { left: false, right: false, hard: false };
  if (!stone || stone.x < SHEET.hogX - 120) return keys;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (Math.abs(stone.y - SHEET.centreY) > 52 && speed < 230) {
    if (stone.y > SHEET.centreY) keys.left = true; else keys.right = true;
  } else if (speed < 130 && stone.x < SHEET.teeX - 90) keys.hard = true;
  return keys;
}

function update(dt) {
  if (game.paused || game.frozen) return;
  game.time += dt;
  game.phaseTime += dt;
  if (game.bannerTime > 0) { game.bannerTime -= dt; if (game.bannerTime <= 0) game.banner = null; }
  for (const p of game.spray) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; p.life -= dt * 1.6;
  }
  game.spray = game.spray.filter((p) => p.life > 0);

  if (game.phase === "ai-think" && game.phaseTime > 1.0) {
    throwCurrent("gold", game.aiPlan.aimY, game.aiPlan.weight, game.aiPlan.spin);
  } else if (game.phase === "sliding") {
    const stone = game.liveStone;
    const keys = stone && stone.team === "crimson" ? input.keys : aiSweepKeys(stone);
    const sweep = updateSweep(game.sweep, keys, dt, !!stone);
    if (sweep.hard && stone && stone.team === "crimson") game.hardSweepTime += dt;
    const steps = Math.max(1, Math.round(dt / (1 / 240)));
    for (let i = 0; i < steps; i++) {
      const events = [];
      stepStones(game.match.stones, dt / steps, stone ? stone.id : -1, sweep, events);
      for (const e of events) {
        const n = Math.min(42, 10 + e.power * 0.14);
        for (let j = 0; j < n; j++) {
          const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * e.power * 0.55;
          game.spray.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
                            r: 1 + Math.random() * 2.6, life: 0.55 + Math.random() * 0.5 });
        }
      }
    }
    if (stone && !stone.removed) {
      const last = game.trail[game.trail.length - 1];
      if (!last || Math.hypot(stone.x - last.x, stone.y - last.y) > 9) {
        game.trail.push({ x: stone.x, y: stone.y });
      }
    }
    if (game.phaseTime > 0.4 && !anyMoving(game.match.stones)) settleStone();
  } else if (game.phase === "settle" && game.phaseTime > 1.7) {
    afterSettle();
  } else if (game.phase === "board" && game.phaseTime > 6) {
    game.phase = "aim"; beginTurn();
  }
}

function phaseLabel() {
  if (game.paused) return "PAUSED";
  if (game.mode === "puzzle" && game.puzzle) {
    if (game.phase === "aim") return "YOUR CALL — aim · weight · carve";
    if (game.phase === "ai-think") return `${rival().name} IS ANSWERING`;
    if (game.phase === "sliding") return game.shotTeam === "crimson"
      ? "SLIDING — ←/→ CARVE · ↓ HARD" : "GOLD STONE SLIDING";
    if (game.phase === "puzzle-done") return "PUZZLE COMPLETE";
    return "STONE AT REST";
  }
  switch (game.phase) {
    case "aim": return "YOUR CALL — aim · weight · carve";
    case "ai-think": return `${rival().name} IS CALLING`;
    case "sliding": return game.shotTeam === "crimson"
      ? "SLIDING — ←/→ CARVE · ↓ HARD" : "GOLD STONE SLIDING";
    case "settle": return game.match.lastEndWord || "STONE AT REST";
    case "board": return "END COMPLETE";
    case "match-end": return "MATCH COMPLETE";
    default: return "";
  }
}

// Thick dotted called path with a dark underlay, readable in a small
// contact-sheet cell, ending in a ringed ghost stone at the rest point.
function drawDottedPath(path, ghostStone, label) {
  if (path.length < 2) return;
  ctx.save();
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const [width, style] of [
    [10, "rgba(40,24,4,0.40)"],
    [6.5, "rgba(255,207,80,0.98)"],
  ]) {
    ctx.strokeStyle = style; ctx.lineWidth = width;
    ctx.setLineDash([2.5, 13]);
    ctx.beginPath();
    path.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  if (ghostStone && !ghostStone.removed) {
    ctx.strokeStyle = "rgba(40,24,4,0.7)"; ctx.lineWidth = 7;
    ctx.setLineDash([11, 8]);
    ctx.beginPath(); ctx.arc(ghostStone.x, ghostStone.y, 37, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#ffcf50"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(ghostStone.x, ghostStone.y, 37, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    drawStone(ctx, { ...ghostStone, angle: 0.6 },
              { ghost: true, scale: 1.45, label, labelSide: "left" });
  }
  ctx.restore();
}

function drawPreview() {
  const sim = simulateThrow(game.match.stones, "crimson", game.aimY, game.weight, game.spin);
  drawDottedPath(sim.path, sim.thrown, "GHOST STOP");
}

// While a stone slides, the same integrator projects where it will
// rest if the broom stops now: the bending dotted line the player
// steers against, ghost stone on the called ring when the carve is on.
function drawLivePrediction() {
  const live = game.liveStone;
  if (!live || live.removed || Math.hypot(live.vx, live.vy) < 24) return;
  const world = game.match.stones.filter((s) => !s.removed).map((s) => ({ ...s }));
  const ghost = world.find((s) => s.id === live.id);
  if (!ghost) return;
  const path = [{ x: ghost.x, y: ghost.y }];
  const dt = 1 / 120;
  for (let t = 0; t < 9; t += dt) {
    stepStones(world, dt, ghost.id, { carve: 0, hard: 0 }, null);
    const last = path[path.length - 1];
    if (Math.hypot(ghost.x - last.x, ghost.y - last.y) > 15) {
      path.push({ x: ghost.x, y: ghost.y });
    }
    if (!anyMoving(world)) break;
  }
  path.push({ x: ghost.x, y: ghost.y });
  drawDottedPath(path, ghost, null);
}

// The world layer: sheet, plan panels, trail, stones, sweepers.
// Drawn in world coordinates so the camera can crop it tight.
function drawWorld() {
  const match = game.match;
  ctx.drawImage(sheetTexture, 0, 0, VIEW.w, VIEW.h);
  if (game.mode === "puzzle" && game.puzzle) {
    drawPuzzleBrief(ctx, { index: game.puzzle.index, progress: game.progress,
                           throwsLeft: game.puzzle.sequence.length - game.puzzle.turn });
  } else {
    drawPlanPanels(ctx, { match, weight: game.weight, shotNo: game.shotNo,
                          callHistory: game.callHistory, liveStone: game.liveStone });
  }
  if (guardsProtected(match.thrownThisEnd) && game.phase !== "match-end") {
    drawFreeGuardZone(ctx, 0.5 + 0.5 * Math.sin(game.time * 2.4));
  }
  const showCall = game.shotTeam === "crimson" && ["aim", "sliding"].includes(game.phase);
  if (showCall) drawCalledRing(ctx, currentTarget(), game.time, false,
                               game.camera.mode !== "impact");
  // The release marker would sit on the puzzle brief panel.
  if (game.mode === "match") drawReleaseMarker(ctx);
  drawBrushTrail(ctx, game.trail, game.sweep.heat);
  // Impact cam is the clean hit view: trail, spray and banner only,
  // no prediction ghost doubling the shooter.
  if (game.phase === "sliding" && game.camera.mode !== "impact") drawLivePrediction();
  if (game.phase === "aim") { drawSkipBroom(ctx, game.aimY, "crimson"); drawPreview(); }
  if (game.phase === "ai-think") drawSkipBroom(ctx, game.aimY, "gold");
  // The next stone waiting in the hack, handle set for the called turn.
  if (game.phase === "aim" || game.phase === "ai-think") {
    drawStone(ctx, { team: game.shotTeam, x: SHEET.hackX, y: SHEET.centreY,
                     angle: game.spin * 0.5 }, { scale: 1.15 });
  }
  // Sweepers first, stones over them: the delivered stone stays the
  // hero of the frame, brushes working at its front edge.
  if (game.phase === "sliding" && game.liveStone && !game.liveStone.removed
      && Math.hypot(game.liveStone.vx, game.liveStone.vy) > 12) {
    drawSweepers(ctx, game.liveStone, game.sweep, game.time,
                 game.camera.mode !== "impact");
  }
  const sorted = [...match.stones].filter((s) => !s.removed)
    .sort((a, b) => a.y - b.y);
  for (const stone of sorted) drawStone(ctx, stone);
  drawIceSpray(ctx, game.spray);
}

function render() {
  const scaleX = canvas.width / VIEW.w, scaleY = canvas.height / VIEW.h;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  if (game.mode === "puzzle-select") {
    game.selectRects = drawPuzzleSelect(ctx, { progress: game.progress,
                                               cursor: game.selectCursor });
    return;
  }
  const match = game.match;
  const cam = game.camera, focus = cam.mode !== "sheet";
  if (!focus) {
    drawWorld();
  } else {
    // Focus camera: clip to the rink viewport between the HUD bars
    // and crop the world tight on the house / the impact. The empty
    // left ice is cut away; stones, labels and spray all scale up.
    ctx.fillStyle = "#06222b";
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(14, 72, VIEW.w - 28, 640, 14); ctx.clip();
    ctx.translate(VIEW.w / 2, 392);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.cx, -cam.cy);
    drawWorld();
    ctx.restore();
    ctx.strokeStyle = "#d08a4a"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(14, 72, VIEW.w - 28, 640, 14); ctx.stroke();
    // Camera tag, so the crop reads as a deliberate in-game camera.
    ctx.font = "700 23px 'Barlow Condensed', sans-serif";
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    const tag = cam.mode === "house" ? "HOUSE CAM ×1.6" : "IMPACT CAM ×1.9";
    const tw = ctx.measureText(tag).width + 28;
    // House cam tags top-left; impact cam tags bottom-left so the
    // consequence banner owns the top of its frame.
    const tagY = cam.mode === "house" ? 86 : 636;
    ctx.fillStyle = "rgba(8,40,56,0.92)";
    ctx.beginPath(); ctx.roundRect(28, tagY, tw, 38, 9); ctx.fill();
    ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = "#ffd968";
    ctx.fillText(tag, 42, tagY + 20);
  }
  // One small season chip on the full-sheet ice; focus cameras and
  // the puzzle brief already carry the numbers, so it stays off there.
  if (game.mode === "match" && !focus && !game.showBoard
      && game.phase !== "board" && game.phase !== "match-end") {
    drawPuzzleChip(ctx, game.progress);
  }
  drawTopBar(ctx, { match, rival: rival(), shotTeam: game.shotTeam,
                    shotNo: game.shotNo, phase: phaseLabel(), liveStone: game.liveStone,
                    puzzle: game.mode === "puzzle" && game.puzzle
                      ? { index: game.puzzle.index,
                          chapter: puzzleChapter(game.puzzle.index),
                          name: PUZZLES[game.puzzle.index].name } : null },
             focus);
  drawBottomBar(ctx, { callId: game.callId, weight: game.weight, spin: game.spin,
                       sweep: game.sweep, tally: match.tally,
                       message: game.message, phaseKind: game.phase },
                cam.mode === "house" ? "call" : cam.mode === "impact" ? "impact" : "sheet");
  drawBanner(ctx, game.banner, focus);
  if (game.mode === "puzzle" && game.phase === "puzzle-done" && game.puzzle?.result) {
    const next = game.puzzle.index + 1;
    drawPuzzleResult(ctx, { index: game.puzzle.index, result: game.puzzle.result,
                            isBest: game.puzzle.result.isBest,
                            hasNext: next < PUZZLES.length
                              && puzzleUnlocked(game.progress, next) });
  }
  if (game.showBoard || game.phase === "board" || game.phase === "match-end") {
    drawScoreboard(ctx, { match, tally: match.tally, progress: game.progress,
                          resultLine: game.resultLine, boardHint: game.boardHint });
  }
}

function resize() {
  const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
}
window.addEventListener("resize", resize);

function restartMatch(rivalIndex = game.match.rivalIndex) {
  game.mode = "match"; game.puzzle = null; game.stashedMatch = null;
  game.match = newMatch(rivalIndex);
  game.callId = "draw"; game.weight = 56; game.spin = 1;
  game.aimY = SHEET.centreY - 58;
  game.banner = null; game.showBoard = false; game.resultLine = ""; game.boardHint = "";
  game.callHistory = []; game.hardSweepTime = 0;
  beginTurn();
}

// Entering puzzles stashes the whole match; Esc/P back restores it
// exactly where it was left, mid-end included.
function stashMatch() {
  if (game.stashedMatch) return;
  game.stashedMatch = {
    match: game.match, phase: game.phase, shotTeam: game.shotTeam,
    shotNo: game.shotNo, callId: game.callId, weight: game.weight,
    spin: game.spin, aimY: game.aimY, callHistory: game.callHistory,
    message: game.message, resultLine: game.resultLine,
    boardHint: game.boardHint, camera: game.camera,
  };
}
function restoreMatch() {
  const s = game.stashedMatch;
  game.mode = "match"; game.puzzle = null; game.showBoard = false;
  game.banner = null; game.liveStone = null; game.trail = [];
  if (!s) { restartMatch(0); return; }
  Object.assign(game, s);
  game.stashedMatch = null;
  game.phaseTime = 0;
}
function openPuzzleSelect() {
  if (game.mode === "match") stashMatch();
  game.mode = "puzzle-select";
  game.selectCursor = progressSummary(game.progress).nextIndex;
  game.showBoard = false; game.banner = null;
}

const actions = {
  aim(point) {
    if (game.phase === "aim") game.aimY = clamp(point.y, SHEET.centreY - 270, SHEET.centreY + 270);
  },
  adjustWeight(delta) {
    if (game.phase === "aim") game.weight = clamp(game.weight + delta, 30, 100);
  },
  chooseCall(index) {
    if (game.phase !== "aim" || game.mode === "puzzle-select") return;
    game.callId = CALLS[index].id;
    game.weight = CALLS[index].weight;
    game.message = `call: ${CALLS[index].name} to ${CALLS[index].ring.toLowerCase()}`;
  },
  setSpin(spin) { if (game.phase === "aim") game.spin = spin; },
  throwStone() {
    if (game.mode === "puzzle-select") return;
    if (game.phase === "puzzle-done") { actions.confirm(); return; }
    if (game.phase === "board") { beginTurn(); return; }
    if (game.phase === "match-end") { actions.confirm(); return; }
    if (game.phase === "aim" && !game.paused) {
      throwCurrent("crimson", game.aimY, game.weight, game.spin);
    }
  },
  togglePuzzles() {
    if (game.mode === "puzzle-select") {
      if (game.puzzle) game.mode = "puzzle"; else restoreMatch();
      return;
    }
    // Never abandon a sliding stone: puzzles open between stones.
    if (["sliding", "ai-think", "settle"].includes(game.phase)) return;
    openPuzzleSelect();
  },
  escape() {
    if (game.mode === "puzzle-select" || game.mode === "puzzle") restoreMatch();
  },
  keyNav(dx, dy) {
    if (game.mode !== "puzzle-select") return false;
    const ch = Math.min(5, Math.max(0, puzzleChapter(game.selectCursor) + dx));
    const row = Math.min(3, Math.max(0, (game.selectCursor % 4) + dy));
    game.selectCursor = ch * 4 + row;
    return true;
  },
  click(point) {
    if (game.mode === "puzzle-select") {
      const rect = game.selectRects.find((r) =>
        point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h);
      if (rect) {
        game.selectCursor = rect.index;
        if (puzzleUnlocked(game.progress, rect.index)) startPuzzle(rect.index);
        else game.message = "locked — solve the previous puzzle";
      }
      return true;
    }
    if (game.phase === "puzzle-done") { actions.confirm(); return true; }
    return false;
  },
  cycleCamera() {
    const next = game.camera.mode === "sheet" ? "house"
      : game.camera.mode === "house" ? "impact" : "sheet";
    game.camera = { ...CAMERAS[next] };
    game.message = next === "sheet" ? "sheet camera"
      : next === "house" ? "house camera — C for impact" : "impact camera — C for sheet";
  },
  cycleSpeed() { game.speed = game.speed >= 3 ? 1 : game.speed + 1; game.message = `speed ×${game.speed}`; },
  togglePause() { game.paused = !game.paused; },
  restart() {
    if (game.mode === "puzzle" && game.puzzle) startPuzzle(game.puzzle.index);
    else if (game.mode === "match") restartMatch();
  },
  toggleScoreboard() { if (game.mode === "match") game.showBoard = !game.showBoard; },
  confirm() {
    if (game.mode === "puzzle-select") {
      if (puzzleUnlocked(game.progress, game.selectCursor)) {
        startPuzzle(game.selectCursor);
      }
      return;
    }
    if (game.phase === "puzzle-done" && game.puzzle) {
      const next = game.puzzle.index + 1;
      if (next < PUZZLES.length && puzzleUnlocked(game.progress, next)) {
        startPuzzle(next);
      } else openPuzzleSelect();
      return;
    }
    if (game.phase === "board") beginTurn();
    else if (game.phase === "match-end") {
      const next = game.match.winner === "crimson"
        ? Math.min(game.match.rivalIndex + 1, RIVAL_LADDER.length - 1)
        : game.match.rivalIndex;
      restartMatch(next);
    }
  },
};
input = bindInput(canvas, VIEW, actions);

// ---- Screenshot scenes: real match states set up through the game's own
// functions, frozen at the decisive moment. Default play is unaffected.
function placeStone(team, x, y, angle = 0.4) {
  const s = makeStone(team, x, y);
  s.delivered = true; s.angle = angle; s.crossedHog = true;
  game.match.stones.push(s);
  return s;
}
function sceneBase({ end, score, hammer, thrown, rivalIndex = 1, tally }) {
  game.match = newMatch(rivalIndex);
  game.match.end = end; game.match.score = { ...score };
  game.match.hammer = hammer; game.match.thrownThisEnd = thrown;
  if (tally) game.match.tally = { ...tally };
  game.frozen = true; game.time = 1.35;
}
function scriptedSlide(team, aimY, weight, spin, sweepAt, stopWhen) {
  const stone = launchStone(team, aimY, weight, spin);
  game.match.stones.push(stone);
  game.liveStone = stone; game.trail = [{ x: stone.x, y: stone.y }];
  let t = 0; const dt = 1 / 240; const events = [];
  while (t < 12) {
    const sweep = sweepAt(t, stone);
    stepStones(game.match.stones, dt, stone.id, sweep, events);
    t += dt;
    const last = game.trail[game.trail.length - 1];
    if (Math.hypot(stone.x - last.x, stone.y - last.y) > 9) game.trail.push({ x: stone.x, y: stone.y });
    if (stopWhen(stone, events, t)) break;
    if (!anyMoving(game.match.stones)) break;
  }
  return { stone, events };
}

// Staged season progress for the screenshot scenes: chapter 1 solved
// (8 stars), chapter 2 under way — 7/24 solved, 13/72 stars, puzzle
// #8 next, matching the cover chip and the season board exactly.
function seedSceneProgress() {
  game.progress = { stars: [3, 2, 2, 1, 2, 2, 1, ...Array(17).fill(0)] };
}

function setupScene(name) {
  if (name === "cover") {
    seedSceneProgress();
    sceneBase({ end: 3, score: { crimson: 4, gold: 2 }, hammer: "crimson",
                thrown: 11, rivalIndex: 1, tally: { MADE: 3, CLOSE: 2, MISSED: 1 } });
    placeStone("gold", 1076, 350, 0.9);        // gold counter near the button
    placeStone("crimson", 998, 448, 2.1);      // crimson in the four-foot
    placeStone("gold", 1100, 452, 1.4);
    placeStone("crimson", 1016, 348, 0.2);
    placeStone("crimson", 860, 318, 1.1);      // guard above the centre line
    placeStone("gold", 890, 500, 2.6);         // corner guard
    placeStone("gold", 956, 296, 0.7);
    placeStone("crimson", 1146, 344, 1.9);
    placeStone("gold", 812, 292, 1.6);         // gold guard, wide of centre
    placeStone("gold", 985, 508, 0.4);         // gold on the house edge
    game.shotTeam = "crimson"; game.shotNo = 6;
    game.callId = "draw"; game.weight = 56; game.spin = -1; game.phase = "sliding";
    // The carve, frozen mid-sheet: aim low and sweep right so the stone
    // dives below the centre line, then sweep left to bend it back up
    // across the line toward the called ring. The two-tone brush trail
    // is a clear S, the sweepers run beside the stone at ~62% of its
    // journey, and the no-sweep prediction bends onto the four-foot.
    scriptedSlide("crimson", SHEET.centreY + 90, 56, -1,
      (t) => t < 0.75 ? { carve: 1, hard: 0 } : t < 1.9 ? { carve: -1, hard: 0 } : { carve: 1, hard: 0 },
      (stone) => stone.x > 690);
    game.sweep = { carve: -1, hard: 0, heat: 0.72, active: true, label: "CARVING LEFT" };
    game.message = "carve it onto the ring!";
    game.camera = { ...CAMERAS.sheet };
    game.callHistory = ["MADE", "CLOSE", "MADE", "MISSED", "MADE", "CLOSE"];
  } else if (name === "call") {
    sceneBase({ end: 2, score: { crimson: 1, gold: 2 }, hammer: "gold",
                thrown: 4, rivalIndex: 1, tally: { MADE: 1, CLOSE: 1, MISSED: 0 } });
    placeStone("gold", 1086, 438, 0.8);        // gold counter, low in the house
    placeStone("crimson", 872, 392, 1.2);      // protected centre guard
    placeStone("gold", 812, 262, 2.2);         // wide guard, clear of the call pill
    placeStone("crimson", 1002, 452, 0.3);
    placeStone("gold", 908, 498, 1.7);         // corner guard
    game.shotTeam = "crimson"; game.shotNo = 3;
    game.callId = "draw"; game.weight = 58; game.spin = 1;
    // Aim high with in-turn: the thick dotted called path hooks back
    // down and the ghost stone rests top of the house, inside the ring.
    // House camera crops the empty left ice away: guard, ghost stop,
    // called ring and free-guard label all read at cell scale.
    game.aimY = SHEET.centreY - 110; game.phase = "aim";
    game.message = "SPACE / click to throw";
    game.camera = { ...CAMERAS.house };
    game.callHistory = ["MADE", "CLOSE"];
  } else if (name === "takeout") {
    sceneBase({ end: 4, score: { crimson: 5, gold: 4 }, hammer: "crimson",
                thrown: 13, rivalIndex: 2, tally: { MADE: 3, CLOSE: 2, MISSED: 1 } });
    const counter = placeStone("gold", 1046, 352, 0.6); // the counter being removed
    placeStone("crimson", 1002, 448, 1.8);
    placeStone("gold", 1138, 452, 2.4);
    placeStone("crimson", 872, 392, 1.0);      // centre guard to roll behind
    placeStone("gold", 896, 512, 0.5);
    placeStone("crimson", 940, 282, 2.9);
    game.shotTeam = "crimson"; game.shotNo = 7;
    game.callId = "hit"; game.weight = 82; game.spin = 1; game.phase = "sliding";
    game.callSnapshot = { callId: "hit",
      target: { x: counter.x, y: counter.y, r: 46, label: "REMOVE + ROLL", stoneId: counter.id },
      before: [] };
    // Hard sweep the whole way in: the polished lane buys the extra
    // metres the banner credits, and holds the line straight.
    const { events } = scriptedSlide("crimson", SHEET.centreY - 46, 82, 1,
      () => ({ carve: 0, hard: 1 }),
      (stone, ev) => ev.length > 0 && stone.x > 985);
    // More steps so the gold counter is visibly leaving the house
    // while the shooter rolls toward the guard.
    for (let i = 0; i < 80; i++) stepStones(game.match.stones, 1 / 240, game.liveStone.id,
                                            { carve: 0, hard: 0 }, events);
    const hit = events[events.length - 1] || { x: 1044, y: 384, power: 300 };
    let seed = 4242;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 110; i++) {
      const a = rand() * Math.PI * 2, v = 26 + rand() * 170;
      const spread = 10 + rand() * 34;
      game.spray.push({ x: hit.x + Math.cos(a) * spread, y: hit.y + Math.sin(a) * spread,
                        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
                        r: 1.6 + rand() * 3.4, life: 0.55 + rand() * 0.5 });
    }
    game.sweep = { carve: 0, hard: 1, heat: 0.5, active: true, label: "HARD SWEEP — HOLD IT STRAIGHT" };
    game.hardSweepTime = 2.2;
    // One quantified consequence banner over the impact camera.
    setBanner("CALL MADE", "SWEEP +2.4m SAVES THE CALL", "made", 99);
    game.message = "hit and roll!";
    game.camera = { ...CAMERAS.impact };
    game.callHistory = ["MADE", "CLOSE", "MADE", "MISSED", "MADE", "CLOSE"];
  } else if (name === "scoreboard") {
    seedSceneProgress();
    sceneBase({ end: 5, score: { crimson: 6, gold: 4 }, hammer: "gold",
                thrown: 0, rivalIndex: 1, tally: { MADE: 5, CLOSE: 3, MISSED: 2 } });
    game.match.endScores = [
      { crimson: 2, gold: 0, hammer: "crimson", word: "DEUCE — hammer converted for two" },
      { crimson: 0, gold: 1, hammer: "gold", word: "FORCED to 1 — hammer held to a single" },
      { crimson: 1, gold: 0, hammer: "crimson", word: "FORCED to 1 — hammer held to a single" },
      { crimson: 3, gold: 0, hammer: "gold", word: "STEAL of 3 — no hammer, still scored" },
    ];
    game.match.score = { crimson: 6, gold: 1 };
    game.match.lastEndWord = "STEAL of 3 — no hammer, still scored";
    game.shotTeam = "crimson"; game.shotNo = 1; game.phase = "aim";
    game.showBoard = true;
    game.resultLine = "END 5 OF 6 · HAMMER GOLD · BEAT ELIAS BRANT TO CLIMB";
    game.boardHint = "TAB close · P hammer puzzles · R restart match";
    game.message = "SPACE / click to throw";
    game.camera = { ...CAMERAS.sheet };
    game.callHistory = ["MADE", "CLOSE", "MADE", "MISSED", "MADE", "CLOSE"];
  } else if (name === "puzzles") {
    // QA scene (not a submitted frame): the season select screen.
    seedSceneProgress();
    game.frozen = true;
    openPuzzleSelect();
  } else if (name === "puzzle") {
    // QA scene: puzzle #8 live, the next unsolved set piece.
    seedSceneProgress();
    game.frozen = true;
    stashMatch();
    startPuzzle(7);
  }
}

const params = new URLSearchParams(window.location.search);
const scene = params.get("scene")
  || { cover: "cover", "call-the-shot": "call", call: "call",
       takeout: "takeout", scoreboard: "scoreboard" }[params.get("shot")];
if (scene) setupScene(scene); else beginTurn();
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000) * game.speed;
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Small handle for automated smoke tests; not used by the game itself.
window.__callItCarveIt = {
  snapshot: () => ({
    phase: game.phase, end: game.match.end, thrown: game.match.thrownThisEnd,
    score: { ...game.match.score }, stones: game.match.stones.filter((s) => !s.removed).length,
    tally: { ...game.match.tally }, hammer: game.match.hammer,
    camera: game.camera.mode, callHistory: [...game.callHistory],
    mode: game.mode, selectCursor: game.selectCursor,
    puzzle: game.puzzle ? { index: game.puzzle.index, turn: game.puzzle.turn,
                            result: game.puzzle.result } : null,
    progress: progressSummary(game.progress),
    savedStars: [...game.progress.stars],
  }),
  throwNow: () => actions.throwStone(),
  openPuzzles: () => actions.togglePuzzles(),
  startPuzzle: (index) => { if (game.mode === "match") stashMatch(); startPuzzle(index); },
  confirm: () => actions.confirm(),
  escape: () => actions.escape(),
  setAim: (y) => { game.aimY = y; },
  setWeight: (w) => { game.weight = w; },
  setSpin: (s) => { game.spin = s; },
  setSweep: (left, right, hard) => { input.keys.left = left; input.keys.right = right; input.keys.hard = hard; },
};
