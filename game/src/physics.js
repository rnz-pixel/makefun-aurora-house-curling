// Stone physics: constant friction + FCV1-style curl.
// Curl acceleration grows as the stone slows (lateral accel ∝ rotation / speed,
// clamped), so the stone bends ever more sharply at the end of its slide —
// the signature of real curling. Sweeping melts a film of water: less friction,
// and in Aurora House the swept aurora ribbon visibly bends the line sideways.
import { SHEET, iceMoodForEnd } from './state.js';

export const DELIVERY_SPEED_MIN = 2.4;
export const DELIVERY_SPEED_MAX = 5.2;
export function deliverySpeedForPower(power) {
  return DELIVERY_SPEED_MIN + power * (DELIVERY_SPEED_MAX - DELIVERY_SPEED_MIN);
}
export function launchStone(state, team, angle, power, curl) {
  const speed = deliverySpeedForPower(power);
  const stone = {
    id: state.stones.length + Math.random(), team,
    x: 0, y: SHEET.hackY + 0.4,
    vx: Math.sin(angle) * speed, vy: Math.cos(angle) * speed,
    spin: curl, moving: true, trail: [], brushTrail: [],
    bornAtShot: state.thrown[0] + state.thrown[1] + 1,
  };
  state.stones.push(stone);
  state.activeStone = stone;
  return stone;
}
export function curlAcceleration(stone, speed, mood) {
  // FCV1-inspired: a_curl = clamp(k * rotation / max(speed, floor)).
  const raw = mood.curlGain * stone.spin / Math.max(speed, 0.32);
  return Math.max(-0.45, Math.min(0.45, raw));
}
export function stepStonePhysics(state, stone, dt, sweep) {
  if (!stone.moving) return;
  const mood = iceMoodForEnd(state.endNumber);
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed <= 0.015) { stone.vx = 0; stone.vy = 0; stone.moving = false; return; }
  const ux = stone.vx / speed, uy = stone.vy / speed;
  // Perpendicular (right of travel) gets the curl acceleration.
  const aCurl = curlAcceleration(stone, speed, mood);
  stone.vx += uy * aCurl * dt;
  stone.vy += -ux * aCurl * dt;
  // Aurora sweep: brushing bends the ribbon, and the ribbon bends the stone.
  if (sweep && sweep.active && stone === state.activeStone) {
    const bend = 0.55 * sweep.side;              // strong, visible bend
    stone.vx += bend * dt;
    stone.brushTrail.push({ x: stone.x, y: stone.y - 0.55, side: sweep.side, age: 0 });
    if (stone.brushTrail.length > 90) stone.brushTrail.shift();
  }
  // Constant friction (less while sweeping), applied against travel.
  let friction = mood.friction * (sweep && sweep.active && stone === state.activeStone ? 0.45 : 1);
  const newSpeed = Math.max(0, speed - friction * dt);
  const s2 = Math.hypot(stone.vx, stone.vy) || 1;
  stone.vx *= newSpeed / s2; stone.vy *= newSpeed / s2;
  stone.x += stone.vx * dt; stone.y += stone.vy * dt;
  stone.trail.push({ x: stone.x, y: stone.y });
  if (stone.trail.length > 1000) stone.trail.shift();
  if (newSpeed <= 0.015) { stone.vx = 0; stone.vy = 0; stone.moving = false; }
}
export function resolveStoneCollisions(state, onHit) {
  const r = SHEET.stoneRadius, minD = r * 2;
  for (let i = 0; i < state.stones.length; i++) for (let j = i + 1; j < state.stones.length; j++) {
    const a = state.stones[i], b = state.stones[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d === 0 || d >= minD) continue;
    const nx = dx / d, ny = dy / d, overlap = (minD - d) / 2;
    a.x -= nx * overlap; a.y -= ny * overlap; b.x += nx * overlap; b.y += ny * overlap;
    // Equal-mass elastic exchange along the normal, slight energy loss (granite click).
    const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (rel > 0) {
      const impulse = rel * 0.94;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = Math.hypot(a.vx, a.vy) > 0.015;
      b.moving = Math.hypot(b.vx, b.vy) > 0.015;
      if (onHit) onHit(Math.min(1, rel / 2.2), b);
    }
  }
}
export function removeOutOfPlayStones(state) {
  const removed = [];
  state.stones = state.stones.filter(s => {
    const out = Math.abs(s.x) > SHEET.halfWidth + 0.1 || s.y > SHEET.backY + 0.6 || s.y < -0.5;
    if (out) removed.push(s);
    return !out;
  });
  return removed;
}
export function anyStoneMoving(state) { return state.stones.some(s => s.moving); }
export function simulateShotOutcome(state, team, angle, power, curl) {
  // Clone-and-roll for the AI planner and the aim preview: same physics, no side effects.
  const ghost = {
    endNumber: state.endNumber, thrown: [...state.thrown], activeStone: null,
    stones: state.stones.map(s => ({ ...s, vx: 0, vy: 0, moving: false, trail: [], brushTrail: [] })),
  };
  const stone = launchStone(ghost, team, angle, power, curl);
  ghost.activeStone = stone;
  for (let t = 0; t < 40 && anyStoneMoving(ghost); t += 1 / 60) {
    for (const s of ghost.stones) stepStonePhysics(ghost, s, 1 / 60, null);
    resolveStoneCollisions(ghost, null);
  }
  removeOutOfPlayStones(ghost);
  return ghost;
}
export function previewAimPath(state, angle, power, curl) {
  const ghost = simulateShotOutcome(
    { ...state, stones: [] }, state.turnTeam, angle, power, curl);
  return ghost.stones[0] ? ghost.stones[0].trail : [];
}
