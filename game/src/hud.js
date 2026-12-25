// Heads-up display: quest panel, compass, minimap, decision badges and the
// content strip. Everything sits outside the hero's space, big and readable.
import { VIEW, roundRect, drawLanternGlow, drawLanternDim } from './render.js';
import { WORLD, REGIONS, LANDMARKS, LANTERN_TOTAL, QUESTS, CREATURES, regionAt } from './world.js';

const INK = '#fff7e0';
const PANEL = 'rgba(18,36,30,0.72)';

export function drawQuestPanel(ctx, state) {
  const quest = state.quest;
  const x = 26, y = 24, w = 414, h = 142;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.65)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  drawLanternGlow(ctx, x + 40, y + 44, 17);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd97a';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(`QUEST ${quest.id} / ${QUESTS.length} · ${quest.region.toUpperCase()}`, x + 74, y + 40);
  ctx.fillStyle = INK;
  // Long titles shrink to fit the panel instead of spilling past its edge.
  let titleSize = 27;
  ctx.font = `700 ${titleSize}px system-ui, sans-serif`;
  while (ctx.measureText(quest.title).width > w - 92 && titleSize > 17) {
    titleSize -= 1;
    ctx.font = `700 ${titleSize}px system-ui, sans-serif`;
  }
  ctx.fillText(quest.title, x + 74, y + 76);
  const dist = Math.round(Math.hypot(quest.x - state.player.x, quest.z - state.player.z));
  ctx.fillStyle = '#bfe3c8';
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText(`Follow the light pillar · Distance ${dist}m`, x + 74, y + 104);
  // The loop in one line: quests light lanterns, lanterns open the road.
  ctx.fillStyle = '#ffd97a';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(`Lanterns ${state.lanternsLit} / ${LANTERN_TOTAL} · Creatures ${state.creaturesMet} / ${CREATURES.length}`, x + 74, y + 128);
  const barX = x + 74, barW = w - 98;
  ctx.fillStyle = 'rgba(255,247,224,0.25)';
  roundRect(ctx, barX, y + 134, barW, 5, 2.5); ctx.fill();
  ctx.fillStyle = '#ffd65a';
  roundRect(ctx, barX, y + 134, barW * state.questsDone / QUESTS.length, 5, 2.5); ctx.fill();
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
  // Enlarged (R3 review): route, landmarks and the quest star must stay
  // readable at thumbnail size.
  const w = 240, h = 308, x = VIEW.w - w - 24, y = 22;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.65)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  const mapX = (wx) => x + 18 + (wx + WORLD.width / 2) / WORLD.width * (w - 36);
  const mapY = (wz) => y + h - 20 - wz / WORLD.length * (h - 52);
  // Region bands, saturated enough to tell the four regions apart.
  for (const r of REGIONS) {
    ctx.fillStyle = r.groundFar;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(x + 12, mapY(r.zTo), w - 24, mapY(r.zFrom) - mapY(r.zTo));
    ctx.globalAlpha = 1;
  }
  // Mirror Lake water so the map matches the world at a glance.
  ctx.fillStyle = '#57b6d9';
  ctx.beginPath();
  ctx.ellipse(mapX(-72), mapY(592), 34, 20, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // The route: white casing under a bold dashed line, village to summit.
  for (const [style, width] of [['rgba(255,251,238,0.9)', 7], ['#a33b2a', 3.6]]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.setLineDash([7, 5]);
    // The road in the world runs straight up the valley at x=0; the map
    // draws that same road, not a prettier invented curve.
    ctx.beginPath();
    ctx.moveTo(mapX(0), mapY(10));
    ctx.lineTo(mapX(0), mapY(880));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Landmark lanterns: the ones already lit burn, the rest wait grey —
  // the map shows the same world state as the road (R3 review).
  for (const lm of LANDMARKS) {
    if (lm.lanternQuestId === null) {
      ctx.fillStyle = 'rgba(74,50,8,0.75)';
      ctx.beginPath(); ctx.arc(mapX(lm.x), mapY(lm.z), 3, 0, Math.PI * 2); ctx.fill();
    } else if (state.litLanterns.includes(lm.lanternQuestId)) {
      drawLanternGlow(ctx, mapX(lm.x), mapY(lm.z), 6);
    } else {
      drawLanternDim(ctx, mapX(lm.x), mapY(lm.z), 6);
    }
  }
  const qx = mapX(state.quest.x), qy = mapY(state.quest.z);
  ctx.fillStyle = '#ffd65a';
  ctx.strokeStyle = '#a86a00';
  ctx.lineWidth = 2;
  star(ctx, qx, qy, 14, 6.5);
  ctx.fill(); ctx.stroke();
  // Player arrow with a white ring so it never gets lost.
  const px = mapX(state.player.x), py = mapY(state.player.z);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(px, py, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1d5f66';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px, py - 12); ctx.lineTo(px - 8, py + 9); ctx.lineTo(px + 8, py + 9);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VALE MAP · M', x + w / 2, y + 24);
  ctx.fillStyle = '#ffd65a';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('N ↑', x + w - 40, y + 24);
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
    // Available actions burn amber; unavailable ones sit dim and quiet so
    // the eye lands on what can actually be done right now (R3 review).
    ctx.fillStyle = active ? 'rgba(255,196,84,0.95)' : 'rgba(18,36,30,0.42)';
    roundRect(ctx, x, y, bw, bh, 14); ctx.fill();
    ctx.strokeStyle = active ? '#a86a00' : 'rgba(255,217,122,0.28)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, bw, bh, 14); ctx.stroke();
    ctx.fillStyle = active ? '#5c3a00' : 'rgba(255,217,122,0.55)';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(key, x + 34, y + 37);
    ctx.fillStyle = active ? '#3d2700' : 'rgba(255,247,224,0.55)';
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
  // No fake hearts: the aura keeps beasts off, so the bar shows only real
  // state — the day count and the supplies the loop actually spends.
  ctx.fillStyle = '#ffd97a';
  ctx.fillText(`Day ${state.days}`, x + 18, y + 37);
  drawLanternGlow(ctx, x + 196, y + 27, 11);
  ctx.fillStyle = INK;
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText(`Oil ${state.oil} · Herbs ${state.herbs}`, x + 220, y + 37);
}

// Content strip along the bottom edge, plus the one-line promise. Text
// keeps a clear safe margin from the frame edge at any window size
// (R3 review, third round).
export function drawContentStrip(ctx, state) {
  const h = 60;
  const grad = ctx.createLinearGradient(0, VIEW.h - h, 0, VIEW.h);
  grad.addColorStop(0, 'rgba(14,32,26,0.55)');
  grad.addColorStop(1, 'rgba(14,32,26,0.9)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.h - h, VIEW.w, h);
  const baseline = VIEW.h - 21;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(`${REGIONS.length} REGIONS · ${QUESTS.length} QUESTS · ${CREATURES.length} CREATURES + DAILY`, VIEW.w / 2, baseline);
  ctx.fillStyle = 'rgba(255,247,224,0.92)';
  ctx.font = 'italic 600 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Light every lantern in the vale.', 26, baseline);
  ctx.textAlign = 'right';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText(state.dailyLabel, VIEW.w - 26, baseline);
}

export function drawToast(ctx, state) {
  if (!state.toast || state.time > state.toastUntil) return;
  ctx.font = '700 24px system-ui, sans-serif';
  const tw = ctx.measureText(state.toast).width;
  const x = VIEW.w / 2 - tw / 2 - 22, y = 204;
  ctx.fillStyle = 'rgba(18,36,30,0.85)';
  roundRect(ctx, x, y, tw + 44, 48, 24); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.7)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, tw + 44, 48, 24); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(state.toast, VIEW.w / 2, y + 33);
}
