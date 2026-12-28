// AI shot planner: simulates candidate draws, take-outs and guards with the
// real physics, scores each resulting house, and plays the best plan.
import { SHEET, scoreEnd, distanceToButton, countStonesInHouse } from './state.js';
import { simulateShotOutcome } from './physics.js';

export function evaluateHouseForTeam(state, team) {
  const result = scoreEnd(state);
  let value = 0;
  if (result.team === team) value += 3 + result.points * 2.2;
  if (result.team === 1 - team) value -= 3 + result.points * 2.2;
  for (const s of state.stones) {
    const d = distanceToButton(s);
    if (d <= SHEET.houseRadius) value += (s.team === team ? 1 : -1) * (1.6 - d * 0.6);
  }
  value += countStonesInHouse(state, team) * 0.25;
  return value;
}
function angleToTarget(fromX, fromY, toX, toY) { return Math.atan2(toX - fromX, toY - fromY); }
export function candidateShots(state, team) {
  const shots = [];
  const oppBest = state.stones.filter(s => s.team !== team && distanceToButton(s) <= SHEET.houseRadius)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];
  const ownBest = state.stones.filter(s => s.team === team && distanceToButton(s) <= SHEET.houseRadius)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];
  // Draws to button / wings, both curls, a spread of weights.
  for (const tx of [0, -0.8, 0.8, -0.45, 0.45]) for (const curl of [1, -1])
    for (const power of [0.38, 0.46, 0.54, 0.62, 0.70])
      shots.push({ kind: 'DRAW', angle: angleToTarget(0, 0.4, tx - curl * 0.55, SHEET.teeY), power, curl });
  // Take-outs on the opponent's best stone, hit weight.
  if (oppBest) for (const curl of [1, -1]) for (const power of [0.78, 0.86, 0.94])
    shots.push({ kind: 'TAKE-OUT', angle: angleToTarget(0, 0.4, oppBest.x - curl * 0.35, oppBest.y), power, curl });
  // Guard in front of own shot stone / centre guard.
  const guardX = ownBest ? ownBest.x : 0;
  for (const curl of [1, -1]) for (const power of [0.30, 0.38, 0.46])
    shots.push({ kind: 'GUARD', angle: angleToTarget(0, 0.4, guardX - curl * 0.4, SHEET.teeY - 3.4), power, curl });
  // Freeze / tap-back when behind.
  if (oppBest) for (const power of [0.50, 0.60])
    shots.push({ kind: 'FREEZE', angle: angleToTarget(0, 0.4, oppBest.x, oppBest.y - 0.7), power, curl: oppBest.x >= 0 ? -1 : 1 });
  return shots;
}
export function planAiShot(state, team, rng) {
  const before = evaluateHouseForTeam(state, team);
  let best = null;
  for (const shot of candidateShots(state, team)) {
    const outcome = simulateShotOutcome(state, team, shot.angle, shot.power, shot.curl);
    // Small execution wobble so the AI is beatable; planner itself is exact.
    const value = evaluateHouseForTeam(outcome, team) + (rng ? rng() * 0.35 : 0);
    if (!best || value > best.value) best = { ...shot, value, gain: value - before };
  }
  // Humanise: tiny aim error, bigger on take-outs.
  const err = (rng ? rng() - 0.5 : 0) * (best.kind === 'TAKE-OUT' ? 0.006 : 0.004);
  return { ...best, angle: best.angle + err, label: 'AI PLAYS ' + best.kind };
}
export function describeShotCall(state, team) {
  const result = scoreEnd(state);
  if (result.team === 1 - team && result.points >= 2) return 'TAKE-OUT THE SHOT STONE!';
  if (result.team === team) return 'GUARD YOUR SHOT STONE';
  if (state.thrown[team] === state.stonesPerTeam - 1 && state.hammerTeam === team) return 'HAMMER SHOT — FOR THE WIN';
  return 'DRAW TO THE BUTTON';
}
