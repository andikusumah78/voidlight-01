// VOIDLIGHT — input. One job: turn keyboard and mouse into a thrust
// vector and a navigation target. The game never reads events directly.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    keys,
    // A clicked point in world space the ship steers toward, or null.
    nav: null,
    // Set true on the frame a key is pressed (for one-shot actions).
    pressed: new Set(),
  };
  const code = (e) => e.code;
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code(e))) {
      e.preventDefault();
    }
    if (!keys.has(code(e))) state.pressed.add(code(e));
    keys.add(code(e));
  });
  window.addEventListener('keyup', (e) => keys.delete(code(e)));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    state.nav = {
      sx: (e.clientX - rect.left) * (canvas.width / rect.width),
      sy: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  });
  return state;
}

// WASD / arrows into a unit thrust vector; a navigation target steers the
// ship gently toward it when no thrust key is held.
export function thrustVector(input, ship, cam) {
  let x = 0;
  let y = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) y -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) y += 1;
  if (x === 0 && y === 0 && input.nav) {
    const wx = cam.x + input.nav.sx;
    const wy = cam.y + input.nav.sy;
    const dx = wx - ship.x;
    const dy = wy - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 24) {
      x = dx / d;
      y = dy / d;
    } else {
      input.nav = null;
    }
  }
  const m = Math.hypot(x, y);
  return m > 1 ? { x: x / m, y: y / m } : { x, y };
}
