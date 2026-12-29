// sweep-control.js — the broom is the steering wheel. Holding a side
// key carves the stone toward that side; holding hard-sweep polishes the
// lane so the stone runs farther and straighter. Brush heat makes the
// effort visible and stops mindless holding from being free.

export function newSweepState() {
  return { carve: 0, hard: 0, heat: 0, active: false, label: "" };
}

// keys: {left, right, hard} booleans for this frame. Returns the sweep
// input the physics integrator consumes, and updates brush heat.
export function updateSweep(state, keys, dt, stoneMoving) {
  state.carve = keys.left ? -1 : keys.right ? 1 : 0;
  state.hard = keys.hard ? 1 : 0;
  state.active = stoneMoving && (state.carve !== 0 || state.hard !== 0);
  if (state.active) state.heat = Math.min(1, state.heat + dt * 0.55);
  else state.heat = Math.max(0, state.heat - dt * 0.8);
  state.label = !state.active ? ""
    : state.carve < 0 ? "CARVING LEFT"
    : state.carve > 0 ? "CARVING RIGHT"
    : "HARD SWEEP — HOLD IT STRAIGHT";
  // A cold brush carves at full bite; a smoking-hot one fades a little,
  // so timing the carve late (when curl bites) is the skill.
  const bite = 1 - state.heat * 0.25;
  return { carve: state.carve * bite, hard: state.hard };
}

export function resetSweep(state) {
  state.carve = 0; state.hard = 0; state.heat = 0; state.active = false; state.label = "";
}
