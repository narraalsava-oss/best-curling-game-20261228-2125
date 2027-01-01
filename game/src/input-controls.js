// input-controls.js — keyboard and mouse, translated into game actions.
// Aim is the skip's broom (mouse), weight is the wheel or up/down, spin
// is Q/E, the throw is Space or click, sweeping lives on the arrows,
// C cycles the camera (full sheet, house cam, impact cam), and P opens
// the Hammer Puzzles season (arrows/click choose, Enter plays, Esc
// returns to the match).

export function bindInput(canvas, view, actions) {
  const keys = { left: false, right: false, hard: false };
  const toView = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * view.w,
      y: (event.clientY - rect.top) / rect.height * view.h,
    };
  };

  canvas.addEventListener("pointermove", (event) => actions.aim(toView(event)));
  canvas.addEventListener("pointerdown", (event) => {
    // Puzzle select / result screens claim the click first.
    if (actions.click && actions.click(toView(event))) return;
    actions.aim(toView(event));
    actions.throwStone();
  });
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    actions.adjustWeight(event.deltaY < 0 ? 1 : -1);
  }, { passive: false });

  const down = (event) => {
    const k = event.key;
    if (k === "ArrowLeft") { if (!actions.keyNav(-1, 0)) keys.left = true; event.preventDefault(); }
    else if (k === "ArrowRight") { if (!actions.keyNav(1, 0)) keys.right = true; event.preventDefault(); }
    else if (k === "ArrowDown") {
      if (!actions.keyNav(0, 1)) { keys.hard = true; actions.adjustWeight(-1); }
      event.preventDefault();
    }
    else if (k === "ArrowUp") { if (!actions.keyNav(0, -1)) actions.adjustWeight(1); event.preventDefault(); }
    else if (k === " ") { keys.hard = true; actions.throwStone(); event.preventDefault(); }
    else if (k >= "1" && k <= "5") actions.chooseCall(Number(k) - 1);
    else if (k === "q" || k === "Q" || k === "a" || k === "A") actions.setSpin(-1);
    else if (k === "e" || k === "E" || k === "d" || k === "D") actions.setSpin(1);
    else if (k === "c" || k === "C") actions.cycleCamera();
    else if (k === "f" || k === "F") actions.cycleSpeed();
    else if (k === "r" || k === "R") actions.restart();
    else if (k === "Tab") { actions.toggleScoreboard(); event.preventDefault(); }
    else if (k === "p" || k === "P") actions.togglePuzzles();
    else if (k === "Pause") actions.togglePause();
    else if (k === "Escape") actions.escape();
    else if (k === "Enter") actions.confirm();
  };
  const up = (event) => {
    const k = event.key;
    if (k === "ArrowLeft") keys.left = false;
    else if (k === "ArrowRight") keys.right = false;
    else if (k === "ArrowDown" || k === " ") keys.hard = false;
  };
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  return { keys };
}

export const CONTROLS_LINE =
  "MOUSE aim · WHEEL weight · Q/E spin · SPACE throw · ←/→ carve · ↓ hard · C cam · TAB board · P puzzles · R restart";
