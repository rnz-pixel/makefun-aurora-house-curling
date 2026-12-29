// Canvas rendering: aurora-night rink from above, house, stones, glowing
// brush trails, HUD with end / hammer / scoreboard. Big readable text.
import { SHEET, TEAMS, iceMoodForEnd, stonesRemaining, scoreEnd, distanceToButton } from './state.js';
import { CONTROLS_TEXT } from './input.js';

export const VIEW = { w: 1280, h: 720, sheetX: 408, sheetW: 464, sheetY: 18, sheetH: 684, scale: 72 };
export function worldToScreen(state, x, y) {
  const cx = VIEW.sheetX + VIEW.sheetW / 2;
  const cy = VIEW.sheetY + VIEW.sheetH / 2;
  return { x: cx + x * VIEW.scale, y: cy - (y - state.cameraY) * VIEW.scale };
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,18,38,0.88)'; roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(120,230,200,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}
function text(ctx, str, x, y, size, color, align = 'left', weight = '800') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(str, x, y);
}
export function drawAuroraSky(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#06122e'); g.addColorStop(0.55, '#0a2148'); g.addColorStop(1, '#123a5e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Stars (deterministic) + sweeping aurora ribbons.
  for (let i = 0; i < 130; i++) {
    const sx = (i * 173) % VIEW.w, sy = (i * 97) % VIEW.h;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + ((i * 37) % 60) / 100})`;
    ctx.fillRect(sx, sy, 2, 2);
  }
  for (let i = 0; i < 46; i++) {
    const rx = (i * 61) % VIEW.w, rh = 90 + ((i * 37) % 130);
    const rg = ctx.createLinearGradient(0, 0, 0, rh);
    rg.addColorStop(0, i % 3 ? 'rgba(64,255,170,0.20)' : 'rgba(190,120,255,0.18)');
    rg.addColorStop(1, 'rgba(64,255,170,0)');
    ctx.fillStyle = rg; ctx.fillRect(rx, 0, 14, rh);
  }
  const ribbons = [['rgba(64,255,170,0.55)', 44, 0], ['rgba(80,200,255,0.42)', 104, 2.1], ['rgba(190,120,255,0.38)', 164, 4.2]];
  for (const [color, baseY, phase] of ribbons) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 16) {
      const y = baseY + Math.sin(x / 190 + phase + state.time * 0.35) * 34 + Math.sin(x / 61 + phase) * 9;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color; ctx.lineWidth = 48; ctx.lineCap = 'round'; ctx.stroke();
  }
}
export function drawIceSheet(ctx, state) {
  const mood = iceMoodForEnd(state.endNumber);
  const { sheetX: x, sheetY: y, sheetW: w, sheetH: h } = VIEW;
  ctx.save(); roundRect(ctx, x, y, w, h, 22); ctx.clip();
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#eaf8ff'); g.addColorStop(0.5, mood.tint); g.addColorStop(1, '#cfeeff');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  // Aurora reflected in the ice: soft green/violet bands across the sheet.
  for (const [color, off] of [['rgba(64,255,170,0.26)', 0], ['rgba(190,120,255,0.20)', 130], ['rgba(80,200,255,0.22)', 270]]) {
    ctx.beginPath();
    for (let px = x; px <= x + w; px += 16) {
      const py = y + 90 + off + Math.sin(px / 120 + off) * 26;
      px === x ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.strokeStyle = color; ctx.lineWidth = 54; ctx.lineCap = 'round'; ctx.stroke();
  }
  // Pebbled ice speckle + skate scratches (deterministic pattern).
  for (let i = 0; i < 420; i++) {
    const px = x + ((i * 211) % w), py = y + ((i * 167) % h);
    ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.5)' : 'rgba(140,190,225,0.35)';
    ctx.beginPath(); ctx.arc(px, py, 1.6, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(120,175,215,0.35)'; ctx.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    const px = x + ((i * 149) % w), py = y + ((i * 191) % h);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 26, py + 44); ctx.stroke();
  }
  const line = (wy, color, width, label) => {
    const p = worldToScreen(state, 0, wy);
    if (p.y < y - 30 || p.y > y + h + 30) return;
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x + 8, p.y); ctx.lineTo(x + w - 8, p.y); ctx.stroke();
    if (label) text(ctx, label, x + 16, p.y - 13, 15, 'rgba(20,70,120,0.85)');
  };
  // Centre line
  ctx.strokeStyle = 'rgba(40,110,180,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  line(SHEET.nearHogY, '#e63b4e', 7, 'HOG LINE');
  line(SHEET.farHogY, '#e63b4e', 7, 'HOG LINE');
  line(SHEET.teeY, 'rgba(40,110,180,0.65)', 3, 'TEE LINE');
  line(SHEET.backY, '#2f7fe0', 6, 'BACK LINE');
  // Hacks
  const hack = worldToScreen(state, 0, SHEET.hackY);
  if (hack.y < y + h + 20) {
    ctx.fillStyle = '#274b73';
    roundRect(ctx, hack.x - 42, hack.y - 8, 34, 16, 5); ctx.fill();
    roundRect(ctx, hack.x + 8, hack.y - 8, 34, 16, 5); ctx.fill();
    text(ctx, 'HACK', hack.x, hack.y + 26, 15, 'rgba(20,70,120,0.9)', 'center');
  }
  drawHouseRings(ctx, state);
  ctx.restore();
  ctx.strokeStyle = 'rgba(160,240,255,0.8)'; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 22); ctx.stroke();
}
export function drawHouseRings(ctx, state) {
  const c = worldToScreen(state, 0, SHEET.teeY), s = VIEW.scale;
  const rings = [[1.83, '#2f7fe0'], [1.22, '#ffffff'], [0.61, '#e63b4e'], [0.20, '#ffffff']];
  for (const [r, color] of rings) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(c.x, c.y, r * s, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,60,110,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = '#123a5e'; ctx.beginPath(); ctx.arc(c.x, c.y, 5, 0, 7); ctx.fill();
  text(ctx, 'HOUSE', c.x, c.y - 1.83 * s + 24, 19, '#ffffff', 'center');
}
export function drawBrushTrail(ctx, state, stone) {
  // Glowing swept aurora ribbon behind the stone — sweeping made visible.
  const pts = stone.brushTrail || [];
  if (pts.length < 2) return;
  for (let i = 1; i < pts.length; i++) {
    const a = worldToScreen(state, pts[i - 1].x, pts[i - 1].y);
    const b = worldToScreen(state, pts[i].x, pts[i].y);
    const fade = i / pts.length;
    ctx.strokeStyle = `rgba(170,110,255,${0.18 + fade * 0.42})`;
    ctx.lineWidth = 14 + fade * 30; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = `rgba(32,230,150,${0.35 + fade * 0.65})`;
    ctx.lineWidth = 7 + fade * 18; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  if (stone === state.activeStone) {
    const gp = worldToScreen(state, stone.x, stone.y);
    ctx.strokeStyle = 'rgba(125,255,200,0.95)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(gp.x, gp.y, SHEET.stoneRadius * VIEW.scale + 9, 0, 7); ctx.stroke();
  }
  // Brush head: two brooms flanking the stone while sweeping.
  if (state.sweeping && stone === state.activeStone) {
    const p = worldToScreen(state, stone.x, stone.y);
    for (const side of [-1, 1]) {
      const bx = p.x + side * 29, by = p.y + 30 + Math.sin(state.time * 26 + side) * 7;
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - side * 16, by + 52); ctx.stroke();
      ctx.fillStyle = '#ff9f1c'; roundRect(ctx, bx - 17, by - 8, 34, 14, 6); ctx.fill();
    }
    ctx.fillStyle = 'rgba(6,40,30,0.88)'; roundRect(ctx, VIEW.sheetX + 14, VIEW.h - 66, 196, 42, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(125,255,200,0.7)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, 'SWEEP! BEND IT!', VIEW.sheetX + 112, VIEW.h - 45, 23, '#7dffc8', 'center');
  }
}
export function drawStone(ctx, state, stone) {
  const p = worldToScreen(state, stone.x, stone.y);
  const r = SHEET.stoneRadius * VIEW.scale, team = TEAMS[stone.team];
  ctx.fillStyle = 'rgba(20,50,90,0.30)';
  ctx.beginPath(); ctx.ellipse(p.x + 4, p.y + 7, r, r * 0.9, 0, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.2, p.x, p.y, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#c9d6e2'); g.addColorStop(1, '#7e93a8');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#54687c'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = team.stone; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.80, 0, 7); ctx.fill();
  ctx.strokeStyle = team.dark; ctx.lineWidth = 3; ctx.stroke();
  // Handle, rotated by spin so curl direction reads at a glance.
  const a = -Math.PI / 2 + stone.spin * 0.7;
  ctx.lineCap = 'round';
  ctx.strokeStyle = team.dark; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(p.x - Math.cos(a) * r * 0.42, p.y - Math.sin(a) * r * 0.42);
  ctx.lineTo(p.x + Math.cos(a) * r * 0.42, p.y + Math.sin(a) * r * 0.42); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(p.x - Math.cos(a) * r * 0.42, p.y - Math.sin(a) * r * 0.42);
  ctx.lineTo(p.x + Math.cos(a) * r * 0.42, p.y + Math.sin(a) * r * 0.42); ctx.stroke();
  if (distanceToButton(stone) <= SHEET.houseRadius + SHEET.stoneRadius) {
    ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(p.x, p.y, r + 5, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  }
}
export function drawAimPreview(ctx, state, pathPoints) {
  if (!pathPoints || pathPoints.length < 2) return;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 9; ctx.setLineDash([10, 9]);
  ctx.beginPath();
  pathPoints.forEach((pt, i) => {
    const p = worldToScreen(state, pt.x, pt.y);
    i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230,59,78,0.95)'; ctx.lineWidth = 5; ctx.setLineDash([10, 9]);
  ctx.beginPath();
  pathPoints.forEach((pt, i) => {
    const p = worldToScreen(state, pt.x, pt.y);
    i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
  });
  ctx.stroke(); ctx.setLineDash([]);
  const end = worldToScreen(state, pathPoints[pathPoints.length - 1].x, pathPoints[pathPoints.length - 1].y);
  const gr = SHEET.stoneRadius * VIEW.scale;
  ctx.fillStyle = 'rgba(230,59,78,0.55)';
  ctx.beginPath(); ctx.arc(end.x, end.y, gr, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.setLineDash([7, 5]);
  ctx.beginPath(); ctx.arc(end.x, end.y, gr, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(end.x - gr * 0.4, end.y); ctx.lineTo(end.x + gr * 0.4, end.y); ctx.stroke();
  const lx = Math.max(VIEW.sheetX + 86, Math.min(VIEW.sheetX + VIEW.sheetW - 86, end.x + 92));
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; roundRect(ctx, lx - 82, end.y - 52, 164, 34, 10); ctx.fill();
  ctx.strokeStyle = '#e63b4e'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'CURLS TO REST HERE', lx, end.y - 35, 15, '#8f1626', 'center');
}
export function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    const p = worldToScreen(state, pt.x, pt.y);
    ctx.fillStyle = `rgba(255,255,255,${Math.max(0, pt.life)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, pt.size, 0, 7); ctx.fill();
  }
}
export function drawLeftHud(ctx, state) {
  panel(ctx, 18, 18, 372, 684);
  text(ctx, 'AURORA HOUSE', 38, 58, 39, '#7dffc8');
  text(ctx, 'sweep the light · bend the stone', 38, 94, 21, '#bfe9ff', 'left', '700');
  text(ctx, '8 ends × 8 stones · 3 ice moods', 38, 122, 19, '#ffd166');
  text(ctx, 'sweeping bends the line!', 38, 148, 19, '#ffd166');
  const mood = iceMoodForEnd(state.endNumber);
  text(ctx, `END ${state.endNumber} / ${state.totalEnds}`, 38, 196, 38, '#ffffff');
  const hammer = TEAMS[state.hammerTeam];
  ctx.fillStyle = hammer.stone; roundRect(ctx, 38, 222, 330, 48, 12); ctx.fill();
  text(ctx, `🔨 HAMMER: ${hammer.name}`, 203, 247, 27, '#ffffff', 'center');
  text(ctx, mood.name, 38, 302, 27, '#7dffc8');
  text(ctx, mood.note, 38, 330, 18, '#bfe9ff', 'left', '600');
  text(ctx, 'STONES LEFT', 38, 350, 15, '#9fc6e8');
  // Stones remaining, counted as stone icons.
  for (let t = 0; t < 2; t++) {
    const y = 372 + t * 46;
    text(ctx, TEAMS[t].name, 38, y, 22, TEAMS[t].glow);
    for (let i = 0; i < state.stonesPerTeam; i++) {
      ctx.fillStyle = i < stonesRemaining(state, t) ? TEAMS[t].stone : 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(128 + i * 30, y, 12, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    }
    text(ctx, String(stonesRemaining(state, t)), 372, y, 20, TEAMS[t].glow, 'right');
  }
  // Aim / weight / curl meters.
  text(ctx, 'WEIGHT', 38, 478, 20, '#ffffff');
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, 140, 464, 228, 26, 8); ctx.fill();
  const wg = ctx.createLinearGradient(140, 0, 368, 0);
  wg.addColorStop(0, '#57d977'); wg.addColorStop(0.65, '#ffd166'); wg.addColorStop(1, '#e63b4e');
  ctx.fillStyle = wg; roundRect(ctx, 140, 464, 228 * state.aimPower, 26, 8); ctx.fill();
  text(ctx, state.aimPower < 0.40 ? 'GUARD' : state.aimPower < 0.72 ? 'DRAW' : 'TAKE-OUT!', 150, 477, 18, '#06122e');
  text(ctx, 'CURL', 38, 522, 20, '#ffffff');
  text(ctx, state.aimCurl < 0 ? '◀◀ IN-TURN LEFT' : 'IN-TURN RIGHT ▶▶', 140, 522, 23, '#7dffc8');
  text(ctx, 'CALL', 38, 560, 20, '#ffffff');
  text(ctx, state.shotCall, 38, 590, 23, '#ffd166');
  CONTROLS_TEXT.forEach((line, i) => text(ctx, line, 38, 614 + i * 18, 16, '#9fc6e8', 'left', '600'));
}
export function drawScoreboard(ctx, state) {
  panel(ctx, 890, 18, 372, 684);
  text(ctx, 'SCOREBOARD', 1076, 56, 34, '#ffffff', 'center');
  // Per-end table, sport style.
  const x0 = 910, colW = 32, y0 = 104;
  text(ctx, 'END', x0 + 30, y0, 17, '#9fc6e8', 'center');
  for (let e = 1; e <= 8; e++) text(ctx, String(e), x0 + 106 + (e - 1) * colW, y0, 20, e === state.endNumber ? '#ffd166' : '#ffffff', 'center');
  for (let t = 0; t < 2; t++) {
    const y = y0 + 44 + t * 48;
    ctx.fillStyle = TEAMS[t].stone; ctx.beginPath(); ctx.arc(x0 + 14, y, 13, 0, 7); ctx.fill();
    text(ctx, TEAMS[t].name, x0 + 34, y, 19, TEAMS[t].glow);
    for (let e = 1; e <= 8; e++) {
      const v = state.scores[e - 1] ? state.scores[e - 1][t] : null;
      text(ctx, v === null ? '·' : String(v), x0 + 106 + (e - 1) * colW, y, 24, v > 0 ? '#ffd166' : '#dbeeff', 'center');
    }
  }
  text(ctx, `RED ${state.totals[0]}  —  ${state.totals[1]} BLUE`, 1076, 252, 40, '#ffffff', 'center');
  const live = scoreEnd(state);
  text(ctx, live.blank ? 'HOUSE EMPTY' :
    `${TEAMS[live.team].name} SITTING ${live.points}`, 1076, 296, 27, live.blank ? '#9fc6e8' : TEAMS[live.team].glow, 'center');
  text(ctx, `in house:  RED ${state.stones.filter(s => s.team === 0 && distanceToButton(s) <= SHEET.houseRadius + SHEET.stoneRadius).length}` +
    ` · BLUE ${state.stones.filter(s => s.team === 1 && distanceToButton(s) <= SHEET.houseRadius + SHEET.stoneRadius).length}`,
    1076, 332, 21, '#bfe9ff', 'center');
  const turnLabel = state.phase === 'endSummary' ? '✓ END COMPLETE' :
    state.phase === 'gameOver' ? '🏆 MATCH COMPLETE' :
    state.turnTeam === 0 ? '▶ YOUR STONE (RED)' : '▶ AI STONE (BLUE)';
  text(ctx, turnLabel, 1076, 378, 26,
    state.phase === 'aim' || state.phase === 'sliding' ? TEAMS[state.turnTeam].glow : '#7dffc8', 'center');
  // Message banner, wrapped by hand into big lines.
  const words = state.message.split(' '); const lines = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).length > 22) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
  if (cur) lines.push(cur);
  lines.slice(0, 4).forEach((line, i) => text(ctx, line, 1076, 424 + i * 33, 24, '#ffffff', 'center', '700'));
  text(ctx, 'FREE GUARD ZONE: first 4', 1076, 586, 19, '#7dffc8', 'center');
  text(ctx, 'guards are protected', 1076, 612, 19, '#7dffc8', 'center');
  text(ctx, 'steal without hammer = +1 bonus', 1076, 650, 19, '#ffd166', 'center');
}
export function drawBanner(ctx, title, subtitle, color = '#7dffc8') {
  ctx.fillStyle = 'rgba(4,12,28,0.82)'; roundRect(ctx, 434, 556, 412, 112, 20); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
  let titleSize = 40;
  ctx.font = `800 ${titleSize}px system-ui, sans-serif`;
  while (ctx.measureText(title).width > 424 && titleSize > 22) {
    titleSize -= 2; ctx.font = `800 ${titleSize}px system-ui, sans-serif`;
  }
  text(ctx, title, 640, 596, titleSize, color, 'center');
  text(ctx, subtitle, 640, 638, 23, '#ffffff', 'center', '700');
}
export function renderFrame(ctx, state, aimPath) {
  drawAuroraSky(ctx, state);
  drawIceSheet(ctx, state);
  ctx.save(); roundRect(ctx, VIEW.sheetX, VIEW.sheetY, VIEW.sheetW, VIEW.sheetH, 22); ctx.clip();
  for (const s of state.stones) {
    // Replay trail of the last delivered stone.
    if (s.trail && s.trail.length > 1 && (s.moving || s === state.activeStone)) {
      ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 4; ctx.setLineDash([4, 8]);
      ctx.beginPath();
      s.trail.forEach((pt, i) => { const p = worldToScreen(state, pt.x, pt.y); i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); });
      ctx.stroke(); ctx.setLineDash([]);
    }
    drawBrushTrail(ctx, state, s);
  }
  for (const s of state.stones) drawStone(ctx, state, s);
  if (state.phase === 'aim' && state.turnTeam === 0) drawAimPreview(ctx, state, aimPath);
  drawParticles(ctx, state);
  ctx.restore();
  drawLeftHud(ctx, state);
  drawScoreboard(ctx, state);
  if (state.phase === 'endSummary') drawBanner(ctx, state.bannerTitle || '', state.bannerSub || '');
  if (state.phase === 'gameOver') drawBanner(ctx, state.bannerTitle || '', state.bannerSub || '', '#ffd166');
}
