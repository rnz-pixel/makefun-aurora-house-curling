// Keyboard + mouse: aim, weight, curl turn, delivery, aurora sweeping.
export function attachInput(canvas, state, actions) {
  const keys = new Set();
  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (e.code === 'Space') { e.preventDefault(); actions.onSpaceDown(); }
    if (e.code === 'KeyQ') state.aimCurl = -1;
    if (e.code === 'KeyE') state.aimCurl = 1;
    if (e.code === 'KeyR') actions.onRestart();
    if (e.code === 'Enter') actions.onConfirm();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (e.code === 'Space') actions.onSpaceUp();
  });
  let dragging = false, dragStartY = 0, dragStartPower = 0;
  canvas.addEventListener('pointerdown', (e) => {
    actions.onFirstGesture();
    dragging = true; dragStartY = e.clientY; dragStartPower = state.aimPower;
    actions.onPointerAim(e);
  });
  canvas.addEventListener('pointermove', (e) => {
    actions.onPointerMove(e, dragging);
    if (dragging && state.phase === 'aim') {
      // Drag down = heavier weight, like pulling back the delivery.
      state.aimPower = clamp01(dragStartPower + (e.clientY - dragStartY) / 320);
    }
  });
  canvas.addEventListener('pointerup', (e) => { dragging = false; actions.onPointerUp(e); });
  return {
    keys,
    pollAimKeys(dt) {
      if (state.phase !== 'aim') return;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) state.aimAngle -= 0.55 * dt;
      if (keys.has('ArrowRight') || keys.has('KeyD')) state.aimAngle += 0.55 * dt;
      if (keys.has('ArrowUp') || keys.has('KeyW')) state.aimPower = clamp01(state.aimPower + 0.55 * dt);
      if (keys.has('ArrowDown') || keys.has('KeyS')) state.aimPower = clamp01(state.aimPower - 0.55 * dt);
      state.aimAngle = Math.max(-0.16, Math.min(0.16, state.aimAngle));
    },
    sweepKeysHeld() {
      // A/D or ←/→ while sliding chooses which way the aurora ribbon bends.
      if (keys.has('KeyA') || keys.has('ArrowLeft')) return -1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) return 1;
      return 0;
    },
  };
}
export function clamp01(v) { return Math.max(0.05, Math.min(1, v)); }
export const CONTROLS_TEXT = [
  'MOUSE move = aim · drag ↓ = weight',
  'Q / E = curl turn · SPACE = deliver',
  'While sliding: HOLD SPACE + A/D',
  '  sweep to BEND the aurora line!',
  'R = restart match',
];
