// AURORA HOUSE — sweep the light, bend the stone.
// A complete curling game: 8 ends × 8 stones, hammer, free guard zone,
// AI shot planner, 3 ice moods, and sweeping that bends the aurora ribbon
// (and with it, the stone's line). Keyboard + mouse, no network, no assets.
import { createMatchState, TEAMS, SHEET, scoreEnd, otherTeam, isFreeGuardZoneStone, stonesThrownThisEnd } from './state.js';
import { launchStone, stepStonePhysics, resolveStoneCollisions, removeOutOfPlayStones, anyStoneMoving, previewAimPath } from './physics.js';
import { planAiShot, describeShotCall } from './ai.js';
import { renderFrame, VIEW, worldToScreen } from './render.js';
import { attachInput } from './input.js';
import { applyDemoSetup, demoNameFromUrl } from './demo.js';
import { ensureAudioContext, playStoneClick, playDeliveryRumble, playAuroraChime, playScoreHorn, setSweepSwish } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w; canvas.height = VIEW.h;
let state = createMatchState();
const demoName = demoNameFromUrl(window.location.search);
if (demoName) applyDemoSetup(state, demoName);
let spaceHeld = false, mouseSide = 0, fgzSnapshot = [];

function beginTurn() {
  state.phase = 'aim';
  state.shotCall = describeShotCall(state, state.turnTeam);
  state.message = state.turnTeam === 0
    ? 'Your stone. Aim, weight, curl — SPACE to deliver!'
    : 'AI is planning its shot…';
  state.aiTimer = 0.9;
  if (state.turnTeam === 0 && !state.stones.some(s => s.y < 1)) {
    // Stone waiting in the hack (visual only, replaced on delivery).
    state.hackStone = true;
  }
}
function deliver(team, angle, power, curl, label) {
  fgzSnapshot = state.stones.filter(isFreeGuardZoneStone).map(s => ({ ...s }));
  const stone = launchStone(state, team, angle, power, curl);
  state.thrown[team]++;
  state.phase = 'sliding';
  state.lastShotLabel = label || '';
  state.message = label || (power > 0.76 ? 'TAKE-OUT WEIGHT!' : power < 0.46 ? 'Guard weight…' : 'Draw weight — sweep to bend it!');
  playDeliveryRumble();
  return stone;
}
function finishShot() {
  setSweepSwish(false); state.sweeping = false;
  // Free guard zone: before the 5th stone of the end, an opponent guard
  // cannot be removed — it is restored and the delivered stone is removed.
  if (stonesThrownThisEnd(state) <= 4 && fgzSnapshot.length) {
    for (const guard of fgzSnapshot) {
      if (guard.team !== state.turnTeam && !state.stones.some(s => s.id === guard.id)) {
        state.stones = state.stones.filter(s => s !== state.activeStone);
        state.stones.push({ ...guard, vx: 0, vy: 0, moving: false });
        state.message = 'FREE GUARD ZONE! Guard restored, stone removed.';
      }
    }
  }
  state.activeStone = null;
  if (state.thrown[0] >= state.stonesPerTeam && state.thrown[1] >= state.stonesPerTeam) return finishEnd();
  state.turnTeam = otherTeam(state.turnTeam);
  beginTurn();
}
function finishEnd() {
  const result = scoreEnd(state);
  const row = [0, 0];
  let stealNote = '';
  if (!result.blank) {
    row[result.team] = result.points;
    if (result.team !== state.hammerTeam) { row[result.team] += 1; stealNote = ' +1 STEAL BONUS!'; }
    state.hammerTeam = otherTeam(result.team); // scored-against team gets hammer
  }
  state.scores[state.endNumber - 1] = row;
  state.totals[0] += row[0]; state.totals[1] += row[1];
  state.phase = 'endSummary'; state.summaryTimer = 3.2;
  state.bannerTitle = result.blank ? `END ${state.endNumber}: BLANK END` :
    `END ${state.endNumber}: ${TEAMS[result.team].name} SCORES ${row[result.team]}!`;
  state.bannerSub = stealNote || `hammer to ${TEAMS[state.hammerTeam].name} 🔨`;
  state.message = `RED ${state.totals[0]} — ${state.totals[1]} BLUE`;
  playScoreHorn(row[0] + row[1]);
  if (result.points >= 3) playAuroraChime();
}
function nextEndOrGameOver() {
  if (state.endNumber >= state.totalEnds) {
    state.phase = 'gameOver';
    const winner = state.totals[0] === state.totals[1] ? 'A DRAWN MATCH!' :
      `${state.totals[0] > state.totals[1] ? 'RED' : 'BLUE'} WINS THE AURORA HOUSE!`;
    state.bannerTitle = winner;
    state.bannerSub = `final: RED ${state.totals[0]} — ${state.totals[1]} BLUE · press R`;
    state.message = 'Press R to play another match.';
    return;
  }
  state.endNumber++;
  state.stones = []; state.thrown = [0, 0]; state.activeStone = null;
  state.turnTeam = otherTeam(state.hammerTeam);
  beginTurn();
}
function spawnIceSpray(stone, strength) {
  for (let i = 0; i < 10 + strength * 22; i++) {
    state.particles.push({
      x: stone.x, y: stone.y,
      vx: (Math.random() - 0.5) * 1.6, vy: (Math.random() - 0.5) * 1.6,
      life: 0.9, size: 2 + Math.random() * 3,
    });
  }
}
function updateSliding(dt) {
  const keySide = input.sweepKeysHeld();
  const side = keySide || mouseSide || state.sweepSide || 1;
  state.sweeping = spaceHeld && state.turnTeam === 0 && state.activeStone && state.activeStone.moving;
  state.sweepSide = side;
  setSweepSwish(!!state.sweeping);
  const sweep = { active: !!state.sweeping, side };
  const sub = 3;
  for (let i = 0; i < sub; i++) {
    for (const s of state.stones) stepStonePhysics(state, s, dt / sub, sweep);
    resolveStoneCollisions(state, (strength, hit) => { playStoneClick(strength); spawnIceSpray(hit, strength); });
  }
  removeOutOfPlayStones(state);
  if (!anyStoneMoving(state)) {
    state.phase = 'settle'; state.settleTimer = 0.7;
  }
}
function updateCamera(dt) {
  let target = SHEET.teeY - 1.2;
  if (state.phase === 'aim' && state.turnTeam === 0) target = 22.6;
  if (state.activeStone && state.activeStone.moving) target = Math.max(6, Math.min(SHEET.teeY - 0.8, state.activeStone.y + 3.2));
  if (state.demo) target = state.cameraY;
  state.cameraY += (target - state.cameraY) * Math.min(1, dt * 2.4);
}
const input = attachInput(canvas, state, {
  onFirstGesture: () => ensureAudioContext(),
  onSpaceDown: () => {
    ensureAudioContext(); spaceHeld = true;
    if (state.phase === 'aim' && state.turnTeam === 0 && !state.demo) {
      deliver(0, state.aimAngle, state.aimPower, state.aimCurl);
    } else if (state.phase === 'endSummary') nextEndOrGameOver();
  },
  onSpaceUp: () => { spaceHeld = false; },
  onConfirm: () => { if (state.phase === 'endSummary') nextEndOrGameOver(); },
  onRestart: () => { state = createMatchState(); beginTurn(); },
  onPointerAim: () => {},
  onPointerMove: (e, dragging) => {
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) / rect.width * VIEW.w;
    if (state.phase === 'aim' && state.turnTeam === 0 && !dragging) {
      const centre = VIEW.sheetX + VIEW.sheetW / 2;
      state.aimAngle = Math.max(-0.16, Math.min(0.16, (mx - centre) / VIEW.sheetW * 0.30));
    }
    if (state.activeStone) {
      const p = worldToScreen(state, state.activeStone.x, state.activeStone.y);
      mouseSide = mx < p.x ? -1 : 1;
    }
  },
  onPointerUp: () => {},
});
if (!demoName) beginTurn();
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  state.time += dt;
  input.pollAimKeys(dt);
  if (!state.demo) {
    if (state.phase === 'aim' && state.turnTeam === 1) {
      state.aiTimer -= dt;
      if (state.aiTimer <= 0) {
        const plan = planAiShot(state, 1, Math.random);
        state.shotCall = plan.label;
        deliver(1, plan.angle, plan.power, plan.curl, plan.label + '!');
      }
    } else if (state.phase === 'sliding') updateSliding(dt);
    else if (state.phase === 'settle') { state.settleTimer -= dt; if (state.settleTimer <= 0) finishShot(); }
    else if (state.phase === 'endSummary') { state.summaryTimer -= dt; if (state.summaryTimer <= 0) nextEndOrGameOver(); }
  }
  for (const pt of state.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt * 1.4; }
  state.particles = state.particles.filter(pt => pt.life > 0);
  updateCamera(dt);
  const aimPath = state.phase === 'aim' && state.turnTeam === 0
    ? previewAimPath(state, state.aimAngle, state.aimPower, state.aimCurl) : null;
  renderFrame(ctx, state, aimPath);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
