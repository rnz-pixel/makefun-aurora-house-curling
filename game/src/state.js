// AURORA HOUSE match state: 8 ends, 8 stones per team, hammer, 3 ice moods.
export const SHEET = {
  halfWidth: 3.0,          // metres from centre line to each side line
  hackY: 0,                // delivery hack
  nearHogY: 6.4,
  farHogY: 21.0,
  teeY: 25.4,              // centre of the house
  backY: 27.4,
  houseRadius: 1.83,       // 12-foot ring
  stoneRadius: 0.29,       // slightly generous so stones read from above
};
export const ICE_MOODS = [
  { id: 'fast',    name: 'FAST ICE',    friction: 0.300, curlGain: 0.050, tint: '#bfe9ff', note: 'low friction, late sharp curl' },
  { id: 'pebbled', name: 'PEBBLED ICE', friction: 0.340, curlGain: 0.068, tint: '#d9f4ff', note: 'grippy pebble, honest curl' },
  { id: 'glass',   name: 'GLASS ICE',   friction: 0.260, curlGain: 0.036, tint: '#e8fbff', note: 'slick glass, runs forever' },
];
export const TEAMS = [
  { id: 'red',  name: 'RED',  label: 'YOU · RED',  stone: '#e63b4e', dark: '#8f1626', glow: '#ff8a96' },
  { id: 'blue', name: 'BLUE', label: 'AI · BLUE',  stone: '#2f7fe0', dark: '#144a8a', glow: '#8fc4ff' },
];
export function iceMoodForEnd(endNumber) { return ICE_MOODS[(endNumber - 1) % ICE_MOODS.length]; }
export function otherTeam(teamIndex) { return 1 - teamIndex; }

export function createMatchState() {
  return {
    phase: 'aim',            // aim | sliding | settle | endSummary | gameOver
    endNumber: 1, totalEnds: 8, stonesPerTeam: 8,
    hammerTeam: 0,           // team with last stone this end
    stones: [],              // {x,y,vx,vy,team,spin,moving,trail[],id}
    thrown: [0, 0],          // stones delivered this end, per team
    turnTeam: 1,             // non-hammer throws first
    scores: [],              // per-end [red, blue]
    totals: [0, 0],
    aimAngle: 0, aimPower: 0.62, aimCurl: 1,   // curl -1 left, +1 right (in-turn)
    sweepSide: 0, sweeping: false, sweepEnergy: 0,
    activeStone: null, cameraY: 19, time: 0,
    message: 'Aim with mouse or ← →, set weight, release!',
    shotCall: 'DRAW TO THE BUTTON',
    lastShotLabel: '', particles: [], replayTrail: [],
    aiTimer: 0, settleTimer: 0, summaryTimer: 0,
    stealBonus: 0, guardProtected: true,
    demo: null,
  };
}
export function stonesRemaining(state, team) { return state.stonesPerTeam - state.thrown[team]; }
export function stonesThrownThisEnd(state) { return state.thrown[0] + state.thrown[1]; }
export function isFreeGuardZoneStone(stone) {
  // Between far hog line and tee line, outside the house.
  const d = Math.hypot(stone.x, stone.y - SHEET.teeY);
  return stone.y > SHEET.farHogY && stone.y < SHEET.teeY && d > SHEET.houseRadius;
}
export function distanceToButton(stone) { return Math.hypot(stone.x, stone.y - SHEET.teeY); }
export function countStonesInHouse(state, team) {
  return state.stones.filter(s => s.team === team && distanceToButton(s) <= SHEET.houseRadius + SHEET.stoneRadius).length;
}
export function scoreEnd(state) {
  // Closest stone wins; count that team's stones closer than opponent's best.
  const inHouse = state.stones
    .filter(s => distanceToButton(s) <= SHEET.houseRadius + SHEET.stoneRadius)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (!inHouse.length) return { team: -1, points: 0, blank: true };
  const winner = inHouse[0].team;
  const bestOther = inHouse.find(s => s.team !== winner);
  const limit = bestOther ? distanceToButton(bestOther) : Infinity;
  const points = inHouse.filter(s => s.team === winner && distanceToButton(s) < limit).length;
  return { team: winner, points, blank: false };
}
export function currentShotNumber(state) { return stonesThrownThisEnd(state) + 1; }
export function hammerLabel(state) { return TEAMS[state.hammerTeam].name + ' HAS HAMMER 🔨'; }
