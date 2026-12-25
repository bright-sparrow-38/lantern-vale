// Heads-up display: quest panel, compass, minimap, decision badges and the
// content strip. Everything sits outside the hero's space, big and readable.
import { VIEW, roundRect, drawLanternGlow } from './render.js';
import { WORLD, REGIONS, LANDMARKS, regionAt } from './world.js';

const INK = '#fff7e0';
const PANEL = 'rgba(18,36,30,0.72)';

export function drawQuestPanel(ctx, state) {
  const quest = state.quest;
  const x = 26, y = 24, w = 398, h = 118;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.65)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  drawLanternGlow(ctx, x + 40, y + 44, 17);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd97a';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(`QUEST ${quest.id} / 30 · ${quest.region.toUpperCase()}`, x + 74, y + 40);
  ctx.fillStyle = INK;
  ctx.font = '700 27px system-ui, sans-serif';
  ctx.fillText(quest.title, x + 74, y + 76);
  const dist = Math.round(Math.hypot(quest.x - state.player.x, quest.z - state.player.z));
  ctx.fillStyle = '#bfe3c8';
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText(`Follow the light pillar · ${dist}m north`, x + 74, y + 104);
}

export function drawCompass(ctx, state) {
  const w = 380, x = VIEW.w / 2 - w / 2, y = 22;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, 40, 20); ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = '800 20px system-ui, sans-serif';
  const marks = [['W', -130], ['NW', -65], ['N', 0], ['NE', 65], ['E', 130]];
  for (const [label, dx] of marks) {
    ctx.fillStyle = label === 'N' ? '#ffd65a' : '#cfe8d8';
    ctx.fillText(label, VIEW.w / 2 + dx, y + 28);
  }
  // Quest bearing tick on the compass.
  const bearing = Math.atan2(state.quest.x - state.player.x, state.quest.z - state.player.z);
  const tickX = VIEW.w / 2 + Math.max(-210, Math.min(210, bearing * 190));
  ctx.fillStyle = '#ffd65a';
  ctx.beginPath();
  ctx.moveTo(tickX, y + 40); ctx.lineTo(tickX - 8, y + 54); ctx.lineTo(tickX + 8, y + 54);
  ctx.closePath(); ctx.fill();
  ctx.font = '700 21px system-ui, sans-serif';
  const regionName = regionAt(state.player.z).name;
  const rw = ctx.measureText(regionName).width;
  ctx.fillStyle = PANEL;
  roundRect(ctx, VIEW.w / 2 - rw / 2 - 16, y + 56, rw + 32, 34, 17); ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillText(regionName, VIEW.w / 2, y + 80);
}

export function drawMinimap(ctx, state) {
  const w = 196, h = 252, x = VIEW.w - w - 26, y = 24;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.65)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  const mapX = (wx) => x + 16 + (wx + WORLD.width / 2) / WORLD.width * (w - 32);
  const mapY = (wz) => y + h - 18 - wz / WORLD.length * (h - 44);
  // Region bands.
  for (const r of REGIONS) {
    ctx.fillStyle = r.groundFar;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x + 12, mapY(r.zTo), w - 24, mapY(r.zFrom) - mapY(r.zTo));
    ctx.globalAlpha = 1;
  }
  // The route, dashed, village to summit.
  ctx.strokeStyle = '#a86a2a';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(mapX(0), mapY(10));
  ctx.quadraticCurveTo(mapX(-24), mapY(320), mapX(8), mapY(560));
  ctx.quadraticCurveTo(mapX(20), mapY(730), mapX(0), mapY(880));
  ctx.stroke();
  ctx.setLineDash([]);
  // Landmarks and quest star.
  ctx.fillStyle = '#7a4d00';
  for (const lm of LANDMARKS) {
    ctx.beginPath(); ctx.arc(mapX(lm.x), mapY(lm.z), 4, 0, Math.PI * 2); ctx.fill();
  }
  const qx = mapX(state.quest.x), qy = mapY(state.quest.z);
  ctx.fillStyle = '#ffd65a';
  ctx.strokeStyle = '#a86a00';
  ctx.lineWidth = 1.5;
  star(ctx, qx, qy, 11, 5);
  ctx.fill(); ctx.stroke();
  // Player arrow.
  const px = mapX(state.player.x), py = mapY(state.player.z);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1d5f66';
  ctx.beginPath();
  ctx.moveTo(px, py - 11); ctx.lineTo(px - 7, py + 8); ctx.lineTo(px + 7, py + 8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VALE MAP · M', x + w / 2, y + 22);
}

export function star(ctx, x, y, rOuter, rInner) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? rInner : rOuter;
    const a = i * Math.PI / 5 - Math.PI / 2;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

// The decision moment, three readable choices at the bottom right.
export function drawDecisionBadges(ctx, state) {
  const badges = [
    ['E', 'Talk', state.nearTalk],
    ['F', 'Gather', state.nearGather],
    ['⚔', 'Fight', state.nearFight],
  ];
  const bw = 148, bh = 54, gap = 12;
  let x = VIEW.w - 26 - bw * 3 - gap * 2;
  const y = VIEW.h - 128;
  for (const [key, label, active] of badges) {
    ctx.fillStyle = active ? 'rgba(255,196,84,0.95)' : PANEL;
    roundRect(ctx, x, y, bw, bh, 14); ctx.fill();
    ctx.strokeStyle = active ? '#a86a00' : 'rgba(255,217,122,0.5)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, bw, bh, 14); ctx.stroke();
    ctx.fillStyle = active ? '#5c3a00' : '#ffd97a';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(key, x + 34, y + 37);
    ctx.fillStyle = active ? '#3d2700' : INK;
    ctx.font = '700 23px system-ui, sans-serif';
    ctx.fillText(label, x + bw / 2 + 18, y + 37);
    x += bw + gap;
  }
}

export function drawStatusBar(ctx, state) {
  const x = 26, y = VIEW.h - 128;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, 330, 54, 14); ctx.fill();
  ctx.textAlign = 'left';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillStyle = '#ff8f7a';
  ctx.fillText('♥'.repeat(Math.max(0, state.hearts)) + '♡'.repeat(Math.max(0, 5 - state.hearts)), x + 18, y + 37);
  drawLanternGlow(ctx, x + 196, y + 27, 11);
  ctx.fillStyle = INK;
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText(`Oil ${state.oil} · Herbs ${state.herbs}`, x + 220, y + 37);
}

// Content strip along the bottom edge, plus the one-line promise.
export function drawContentStrip(ctx, state) {
  const h = 52;
  const grad = ctx.createLinearGradient(0, VIEW.h - h, 0, VIEW.h);
  grad.addColorStop(0, 'rgba(14,32,26,0.55)');
  grad.addColorStop(1, 'rgba(14,32,26,0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.h - h, VIEW.w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillText('4 REGIONS · 30 QUESTS · 12 CREATURES + DAILY', VIEW.w / 2, VIEW.h - 17);
  ctx.fillStyle = 'rgba(255,247,224,0.92)';
  ctx.font = 'italic 600 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Light every lantern in the vale.', 26, VIEW.h - 17);
  ctx.textAlign = 'right';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText(state.dailyLabel, VIEW.w - 26, VIEW.h - 17);
}

export function drawToast(ctx, state) {
  if (!state.toast || state.time > state.toastUntil) return;
  ctx.font = '700 24px system-ui, sans-serif';
  const tw = ctx.measureText(state.toast).width;
  const x = VIEW.w / 2 - tw / 2 - 22, y = 150;
  ctx.fillStyle = 'rgba(18,36,30,0.85)';
  roundRect(ctx, x, y, tw + 44, 48, 24); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.7)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, tw + 44, 48, 24); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(state.toast, VIEW.w / 2, y + 33);
}
