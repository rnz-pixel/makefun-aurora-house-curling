// Deterministic demo setups (?demo=cover|aim|sweep|score) so screenshots are
// real renders of the game in its most complete, readable states.
import { SHEET } from './state.js';
function place(state, team, x, y, spin = 1) {
  const s = { id: state.stones.length + 1, team, x, y, vx: 0, vy: 0, spin, moving: false, trail: [], brushTrail: [], bornAtShot: 1 };
  state.stones.push(s); return s;
}
function brushArc(state, stone) {
  // A swept aurora ribbon curling in behind the moving stone.
  for (let i = 0; i <= 46; i++) {
    const t = i / 46;
    stone.brushTrail.push({
      x: stone.x - 1.15 + t * 1.15 + Math.sin(t * 4.6) * 0.55 * (1 - t),
      y: stone.y - 4.6 + t * 4.35, side: 1, age: 0,
    });
    stone.trail.push({ x: stone.x - 1.15 + t * 1.15 + Math.sin(t * 4.6) * 0.55 * (1 - t), y: stone.y - 4.6 + t * 4.6 });
  }
}
function crowdedHouse(state) {
  place(state, 0, 0.18, SHEET.teeY + 0.22, 1);          // red shot stone on the button
  place(state, 1, -0.52, SHEET.teeY - 0.30, -1);        // blue counter
  place(state, 0, 0.95, SHEET.teeY - 0.62, -1);
  place(state, 1, -1.15, SHEET.teeY + 0.55, 1);
  place(state, 1, 0.62, SHEET.teeY + 1.05, -1);
  place(state, 0, -0.85, SHEET.teeY + 1.25, 1);
  place(state, 0, 0.05, SHEET.teeY - 2.55, 1);          // centre guard
  place(state, 1, -1.35, SHEET.teeY - 3.15, -1);        // corner guard
}
export function applyDemoSetup(state, demoName) {
  state.demo = demoName;
  state.scores = [[2, 0], [0, 1], [1, 0], [0, 2]];
  state.totals = [3, 3];
  if (demoName === 'cover') {
    state.endNumber = 5; state.hammerTeam = 0; state.turnTeam = 0;
    state.thrown = [5, 5]; state.phase = 'sliding'; state.sweeping = true; state.sweepSide = 1;
    crowdedHouse(state);
    place(state, 1, 1.45, SHEET.teeY - 3.30, 1);        // blue corner guard: 5 thrown each
    const active = place(state, 0, 0.72, SHEET.teeY - 1.50, 1);
    active.moving = true; active.vy = 1.1; state.activeStone = active;
    brushArc(state, active);
    state.cameraY = SHEET.teeY - 1.1;
    state.shotCall = 'DRAW AROUND THE GUARD!';
    state.message = 'SWEEPING BENDS THE AURORA — stone curling into the house!';
    state.aimPower = 0.68;
  } else if (demoName === 'aim') {
    state.endNumber = 3; state.hammerTeam = 0; state.turnTeam = 0;
    state.scores = [[2, 0], [0, 1]]; state.totals = [2, 1];
    state.thrown = [1, 2]; state.phase = 'aim';
    place(state, 1, -0.55, SHEET.teeY + 0.45, -1);
    place(state, 0, -0.75, SHEET.teeY - 0.55, 1);
    place(state, 1, 0.0, SHEET.teeY - 2.7, 1);
    state.cameraY = 22.6; state.aimAngle = 0.09; state.aimPower = 0.63; state.aimCurl = -1;
    state.shotCall = 'DRAW TO THE BUTTON';
    state.message = 'Aim, set the weight, choose your curl turn — SPACE to deliver!';
  } else if (demoName === 'sweep') {
    state.endNumber = 6; state.hammerTeam = 1; state.turnTeam = 0;
    state.scores = [[2, 0], [0, 1], [1, 0], [0, 2], [3, 0]]; state.totals = [6, 3];
    state.thrown = [5, 4]; state.phase = 'sliding'; state.sweeping = true; state.sweepSide = -1;
    crowdedHouse(state);
    const active = place(state, 0, -1.02, SHEET.teeY - 2.05, -1); state.aimCurl = -1;
    active.moving = true; active.vy = 0.9; state.activeStone = active;
    brushArc(state, active);
    state.cameraY = SHEET.teeY - 1.4;
    state.shotCall = 'HOLD SPACE + A/D TO BEND IT';
    state.message = 'Brush trail lit! Sweeping visibly bends the stone around the guard.';
    state.aimPower = 0.52;
  } else if (demoName === 'score') {
    state.endNumber = 5; state.hammerTeam = 1; state.turnTeam = 1;
    state.thrown = [8, 8]; state.phase = 'endSummary';
    place(state, 0, 0.15, SHEET.teeY + 0.18, 1);
    place(state, 0, -0.55, SHEET.teeY - 0.35, -1);
    place(state, 0, 0.72, SHEET.teeY - 0.55, 1);
    place(state, 1, -1.25, SHEET.teeY + 0.75, -1);
    place(state, 1, 1.30, SHEET.teeY + 0.55, 1);
    place(state, 1, 0.10, SHEET.teeY - 2.55, -1);
    place(state, 0, -1.40, SHEET.teeY - 3.10, 1);
    state.scores = [[2, 0], [0, 1], [1, 0], [0, 2], [3, 0]];
    state.totals = [6, 3];
    state.cameraY = SHEET.teeY - 0.7;
    state.bannerTitle = 'END 5: RED SCORES 3!';
    state.bannerSub = 'hammer passes to BLUE 🔨';
    state.shotCall = 'END COMPLETE';
    state.message = 'RED 6 — 3 BLUE after 5 ends. Three ends to play!';
  }
  return state;
}
export function demoNameFromUrl(search) {
  const params = new URLSearchParams(search || '');
  const name = params.get('demo') || params.get('shot');
  const aliases = { start: 'aim', play: 'cover', end: 'score' };
  return aliases[name] || name;
}
