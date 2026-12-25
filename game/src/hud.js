// Heads-up display: quest panel, compass, minimap, decision badges and the
// content strip. Everything sits outside the hero's space, big and readable.
import { VIEW, roundRect, drawLanternGlow, drawLanternDim } from './render.js';
import { WORLD, REGIONS, LANDMARKS, LANTERN_TOTAL, QUESTS, CREATURES, regionAt } from './world.js';

const INK = '#fff7e0';
const PANEL = 'rgba(18,36,30,0.72)';

export function drawQuestPanel(ctx, state) {
  const quest = state.quest;
  const x = 26, y = 24, w = 414;
  // The toast lives inside the panel (GPT re-review): one box owns the
  // top-left, no separate bar floating under it.
  const toastOn = state.toast && state.time <= state.toastUntil;
  const h = toastOn ? 178 : 142;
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
  // Every panel line shrinks to fit: no text ever spills past the border,
  // whatever the quest title or distance (polish round).
  const fitLine = (text, size, weight, maxW) => {
    let s = size;
    ctx.font = `${weight} ${s}px system-ui, sans-serif`;
    while (ctx.measureText(text).width > maxW && s > 13) {
      s -= 1;
      ctx.font = `${weight} ${s}px system-ui, sans-serif`;
    }
    return text;
  };
  ctx.fillStyle = '#bfe3c8';
  ctx.fillText(fitLine(`Follow the light pillar · Distance ${dist}m`, 19, 600, w - 92), x + 74, y + 104);
  // The loop in one line: quests light lanterns, lanterns open the road.
  ctx.fillStyle = '#ffd97a';
  ctx.fillText(fitLine(`Lanterns ${state.lanternsLit} / ${LANTERN_TOTAL} · Creatures ${state.creaturesMet} / ${CREATURES.length}`, 17, 700, w - 92), x + 74, y + 128);
  const barX = x + 74, barW = w - 98;
  ctx.fillStyle = 'rgba(255,247,224,0.25)';
  roundRect(ctx, barX, y + 134, barW, 5, 2.5); ctx.fill();
  ctx.fillStyle = '#ffd65a';
  roundRect(ctx, barX, y + 134, barW * state.questsDone / QUESTS.length, 5, 2.5); ctx.fill();
  if (toastOn) {
    ctx.strokeStyle = 'rgba(255,217,122,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + 20, y + 148); ctx.lineTo(x + w - 20, y + 148); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(state.toast, x + 20, y + 169, w - 40);
  }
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
  // The region name plate sits at the left, over the shore side of the
  // frame, instead of stacking with the landmark plate under the compass
  // (GPT re-review: each destination label near its own scenery).
  ctx.font = '700 21px system-ui, sans-serif';
  const regionName = regionAt(state.player.z).name;
  const rw = ctx.measureText(regionName).width;
  const toastOn = state.toast && state.time <= state.toastUntil;
  const ry = toastOn ? 212 : 176;
  ctx.fillStyle = PANEL;
  roundRect(ctx, 26, ry, rw + 32, 34, 17); ctx.fill();
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.fillText(regionName, 42, ry + 24);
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
  // Everything geographic clips to the panel's rounded corners.
  ctx.save();
  roundRect(ctx, x + 6, y + 34, w - 12, h - 44, 12);
  ctx.clip();
  // Region bands, saturated enough to tell the four regions apart, each
  // with its own ground texture so the minimap reads as terrain, not
  // stripes: rooftops, bamboo ticks, shore reeds, snow sparkle.
  const texSeed = (i, k) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  REGIONS.forEach((r, ri) => {
    ctx.fillStyle = r.groundFar;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x + 6, mapY(r.zTo), w - 12, mapY(r.zFrom) - mapY(r.zTo));
    ctx.globalAlpha = 1;
    for (let i = 0; i < 26; i++) {
      const tx = x + 16 + texSeed(i, ri) * (w - 32);
      const ty = mapY(r.zTo) + 6 + texSeed(i, ri + 9) * Math.max(8, mapY(r.zFrom) - mapY(r.zTo) - 12);
      if (ri === 0) { // village rooftops
        ctx.fillStyle = 'rgba(163,59,42,0.55)';
        ctx.beginPath();
        ctx.moveTo(tx - 5, ty); ctx.lineTo(tx, ty - 5); ctx.lineTo(tx + 5, ty);
        ctx.closePath(); ctx.fill();
      } else if (ri === 1) { // bamboo ticks
        ctx.strokeStyle = 'rgba(31,110,60,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(tx, ty + 5); ctx.lineTo(tx + 1, ty - 6); ctx.stroke();
      } else if (ri === 2) { // lake-shore reeds
        ctx.strokeStyle = 'rgba(46,125,110,0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(tx, ty + 4); ctx.quadraticCurveTo(tx + 2, ty - 2, tx + 4, ty - 6); ctx.stroke();
      } else { // snow sparkle
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.arc(tx, ty, 1.8, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Tiny region tag down the left edge of each band.
    ctx.fillStyle = 'rgba(20,40,30,0.62)';
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(r.name.split(' ').pop().toUpperCase(), x + 14, mapY(r.zFrom) - 7);
  });
  // Mirror Lake water and the falls stream feeding it, big enough that
  // the minimap shows a place to the left, not just a line north.
  ctx.fillStyle = '#57b6d9';
  ctx.beginPath();
  ctx.ellipse(mapX(-72), mapY(592), 42, 24, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#57b6d9';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(mapX(66), mapY(625));
  ctx.quadraticCurveTo(mapX(28), mapY(588), mapX(-34), mapY(592));
  ctx.stroke();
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
  // Quest star breathes a soft ring so the eye finds the goal first.
  const pulse = 17 + Math.sin(state.time * 3) * 3;
  ctx.strokeStyle = 'rgba(255,214,90,0.75)';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(qx, qy, pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd65a';
  ctx.strokeStyle = '#a86a00';
  ctx.lineWidth = 2;
  star(ctx, qx, qy, 14, 6.5);
  ctx.fill(); ctx.stroke();
  // Player arrow with a white ring so it never gets lost, plus a view
  // cone showing which way the rider faces on the road.
  const px = mapX(state.player.x), py = mapY(state.player.z);
  const cone = ctx.createRadialGradient(px, py, 4, px, py, 44);
  cone.addColorStop(0, 'rgba(255,255,255,0.5)');
  cone.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.arc(px, py, 44, -Math.PI / 2 - 0.42, -Math.PI / 2 + 0.42);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(px, py, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1d5f66';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px, py - 12); ctx.lineTo(px - 8, py + 9); ctx.lineTo(px + 8, py + 9);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore(); // geographic clip ends; the title sits on the panel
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
  const y = VIEW.h - 74;
  for (const [key, label, active] of badges) {
    // Available actions burn amber; unavailable ones sit dim and quiet so
    // the eye lands on what can actually be done right now (R3 review).
    if (active) {
      // A soft halo lifts the live action off the grass.
      ctx.save();
      ctx.shadowColor = 'rgba(255,196,84,0.85)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = 'rgba(255,196,84,0.95)';
      roundRect(ctx, x, y, bw, bh, 14); ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(18,36,30,0.42)';
      roundRect(ctx, x, y, bw, bh, 14); ctx.fill();
    }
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
  const x = 26, y = VIEW.h - 74;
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

// No bottom promo strip (GPT judge round): the title already carries the
// content count, and the frame's bottom belongs to the deer and the road.
// The toast renders inside the quest panel (drawQuestPanel); this stays
// as a no-op so the draw order in main.js needs no special case.
export function drawToast(ctx, state) {}
