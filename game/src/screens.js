// Lantern Vale — full screens: title, codex, map, crafting, help, finale.
// Each draws over the living world so the vale is always in frame.

import { REGIONS, CREATURES, RECIPES, MATERIALS, BAND, TAGLINE, WORLD } from './data.js';
import { panel, text, drawBand, lanternShape, drawCreatureShape, FONT } from './render.js';
import { ROAD_EDGES, ROAD_NODES } from './world.js';

function dim(G, a = 0.34) {
  G.ctx.fillStyle = `rgba(30,26,40,${a})`;
  G.ctx.fillRect(0, 0, G.W, G.H);
}

export function drawTitle(G) {
  const { ctx, W } = G;
  dim(G, 0.16);
  // Title block with lanterns either side.
  lanternShape(ctx, W / 2 - 330, 128, 34, '#ff8a4d', true);
  lanternShape(ctx, W / 2 + 330, 128, 34, '#ff8a4d', true);
  ctx.font = `900 96px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(90,52,16,0.85)';
  ctx.strokeText('Lantern Vale', W / 2, 138);
  const grad = ctx.createLinearGradient(0, 84, 0, 178);
  grad.addColorStop(0, '#fff7dd');
  grad.addColorStop(1, '#ffb84d');
  ctx.fillStyle = grad;
  ctx.fillText('Lantern Vale', W / 2, 138);
  text(ctx, TAGLINE, W / 2, 196, 30, '#fffaf0', 800, 'center');
  text(ctx, 'Ride the lantern deer across snow, bamboo, village and marsh —', W / 2, 232, 20, 'rgba(255,250,240,0.95)', 700, 'center');
  text(ctx, 'gather, craft, fight the shadow, and bring the light home.', W / 2, 258, 20, 'rgba(255,250,240,0.95)', 700, 'center');

  G.buttons = [];
  const mkButton = (label, sub, y, action, primary) => {
    const w = 380, h = 66, x = W / 2 - w / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(40,30,10,0.45)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = primary ? '#c96f2e' : 'rgba(255,250,238,0.95)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = primary ? '#ffe9bd' : '#c96f2e';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.stroke();
    text(ctx, label, W / 2, y + (sub ? 26 : 34), 28, primary ? '#fff7dd' : '#5a3c14', 900, 'center');
    if (sub) text(ctx, sub, W / 2, y + 50, 16, primary ? '#ffe9bd' : '#8a6a44', 700, 'center');
    G.buttons.push({ x, y, w, h, action });
  };
  mkButton(G.hasSave ? '▶  Continue the Lighting' : '▶  Begin the Lighting',
    G.hasSave ? `Quest ${Math.min(G.questIndex + 1, 30)} of 30 · ${G.litCount} lanterns lit` : 'A fresh vale, twenty dark lanterns',
    300, 'start', true);
  mkButton('📖  Creature Codex', '12 kin of the vale', 382, 'codex', false);
  mkButton('?  How to Play', 'WASD ride · E talk · F gather · Space fight', 464, 'help', false);

  text(ctx, `✦ Today: ${G.daily.name} — ${G.daily.desc}`, W / 2, 574, 19, '#fffaf0', 800, 'center');
  drawBand(G, 606);
  text(ctx, 'Keyboard + mouse · saves in your browser · no network needed', W / 2, 682, 16, 'rgba(255,250,240,0.9)', 700, 'center');
  void BAND;
}

export function drawCodex(G) {
  const { ctx, W, H } = G;
  dim(G, 0.42);
  panel(ctx, 56, 40, W - 112, H - 80, 0.97);
  text(ctx, '📖  Codex of the Vale', 92, 84, 36, '#3a2c18', 900);
  const found = CREATURES.filter((c) => G.discovered.has(c.id)).length;
  text(ctx, `${found} / 12 creatures recorded`, W - 92, 84, 22, '#c96f2e', 900, 'right');
  text(ctx, 'Walk near a creature to record it. Four regions, one vale, every lantern counted.', 92, 116, 18, '#6a5638', 700);

  // Four region cards across the top.
  const cardW = (W - 112 - 72 - 3 * 16) / 4;
  REGIONS.forEach((r, i) => {
    const x = 92 + i * (cardW + 16);
    const y = 140;
    ctx.fillStyle = r.ground2;
    ctx.beginPath(); ctx.roundRect(x, y, cardW, 118, 14); ctx.fill();
    ctx.strokeStyle = r.accent;
    ctx.lineWidth = 3; ctx.stroke();
    lanternShape(ctx, x + 30, y + 36, 14, '#ff8a4d', true);
    text(ctx, r.name, x + 54, y + 30, 21, '#3a2c18', 900);
    text(ctx, r.sub, x + 18, y + 58, 14.5, '#5a4a30', 700);
    text(ctx, `★ ${r.landmark}`, x + 18, y + 84, 16, '#8c5a2a', 900);
    const lit = G.world.lanterns.filter((l) => l.region === r.id && l.lit).length;
    text(ctx, `🏮 ${lit} / 5 lanterns lit`, x + 18, y + 104, 15, '#5a3c14', 800);
  });

  // Twelve creature cells, all readable at once.
  const cols = 4, rows = 3;
  const gx = 92, gy = 278;
  const cw = (W - 112 - 72 - (cols - 1) * 16) / cols;
  const ch = (H - 80 - 278 + 40 - (rows - 1) * 14 - 44) / rows;
  CREATURES.forEach((c, i) => {
    const x = gx + (i % cols) * (cw + 16);
    const y = gy + Math.floor(i / cols) * (ch + 14);
    const seen = G.discovered.has(c.id);
    ctx.fillStyle = seen ? '#fff6e0' : 'rgba(146,128,100,0.18)';
    ctx.beginPath(); ctx.roundRect(x, y, cw, ch, 14); ctx.fill();
    ctx.strokeStyle = seen ? '#d8a85a' : 'rgba(146,128,100,0.5)';
    ctx.lineWidth = 2.4; ctx.stroke();
    if (seen) {
      drawCreatureShape(ctx, c.kind, c.color, x + 52, y + ch - 22, 0.82, G.time * 2.4 + i, 1);
    } else {
      text(ctx, '?', x + 52, y + ch / 2, 44, 'rgba(106,86,56,0.55)', 900, 'center');
    }
    text(ctx, seen ? c.name : 'Unrecorded', x + 98, y + 26, 19, '#3a2c18', 900);
    const region = REGIONS.find((r) => r.id === c.region);
    text(ctx, region.name, x + 98, y + 48, 14, '#c96f2e', 800);
    if (seen) {
      ctx.font = `600 13.5px ${FONT}`;
      ctx.fillStyle = '#6a5638';
      ctx.textAlign = 'left';
      const words = c.note.split(' ');
      let line = '', ly = y + 70;
      for (const w of words) {
        if (ctx.measureText(line + w).width > cw - 112 && line) {
          ctx.fillText(line, x + 98, ly);
          ly += 17; line = '';
          if (ly > y + ch - 8) break;
        }
        line += w + ' ';
      }
      if (line && ly <= y + ch - 8) ctx.fillText(line, x + 98, ly);
    } else {
      text(ctx, 'Still out there,', x + 98, y + 72, 14, '#8a7a5c', 700);
      text(ctx, 'waiting to be met.', x + 98, y + 90, 14, '#8a7a5c', 700);
    }
  });
  text(ctx, 'B or Esc to close', W / 2, H - 62, 17, '#8a6a44', 800, 'center');
}

export function drawBigMap(G) {
  const { ctx, W, H } = G;
  dim(G, 0.42);
  const mw = W - 220, mh = H - 170, mx = 110, my = 66;
  panel(ctx, mx - 14, my - 14, mw + 28, mh + 84, 0.97);
  text(ctx, '🗺  The Vale — one road, four regions', mx + 6, my - 34 + 66 - 66 + 24, 30, '#3a2c18', 900);
  const sx = (x) => mx + (x / WORLD.w) * mw;
  const sy = (y) => my + 44 + (y / WORLD.h) * (mh - 44);
  for (const r of REGIONS) {
    ctx.fillStyle = r.ground2;
    ctx.fillRect(sx(r.x), sy(r.y), (r.w / WORLD.w) * mw, (r.h / WORLD.h) * (mh - 44));
    text(ctx, r.name, sx(r.x + r.w / 2), sy(r.y + 120), 26, 'rgba(58,44,24,0.9)', 900, 'center');
    text(ctx, r.landmark, sx(r.lx), sy(r.ly) + 26, 17, '#8c5a2a', 800, 'center');
  }
  ctx.fillStyle = '#6fc3dd';
  ctx.beginPath();
  ctx.ellipse(sx(G.world.lake.x), sy(G.world.lake.y), 112, 64, 0, 0, 7);
  ctx.fill();
  text(ctx, 'Mirror Lake', sx(G.world.lake.x), sy(G.world.lake.y), 17, '#1f5a72', 800, 'center');
  const nodeById = new Map(ROAD_NODES.map((n) => [n.id, n]));
  ctx.strokeStyle = 'rgba(255,250,238,0.95)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (const [a, b] of ROAD_EDGES) {
    const A = nodeById.get(a), B = nodeById.get(b);
    ctx.beginPath(); ctx.moveTo(sx(A.x), sy(A.y)); ctx.lineTo(sx(B.x), sy(B.y)); ctx.stroke();
  }
  if (G.route && G.route.length > 1) {
    ctx.strokeStyle = '#ff9a2e';
    ctx.lineWidth = 7;
    ctx.setLineDash([14, 11]);
    ctx.lineDashOffset = -G.time * 44;
    ctx.beginPath();
    G.route.forEach((pt, i) => (i ? ctx.lineTo(sx(pt.x), sy(pt.y)) : ctx.moveTo(sx(pt.x), sy(pt.y))));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const l of G.world.lanterns) {
    if (l.lit) lanternShape(ctx, sx(l.x), sy(l.y), 9, '#ffb84d', true);
    else {
      ctx.fillStyle = 'rgba(90,70,50,0.6)';
      ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), 5, 0, 7); ctx.fill();
    }
  }
  for (const npc of G.npcs) {
    ctx.fillStyle = npc.color;
    ctx.beginPath(); ctx.arc(sx(npc.x), sy(npc.y), 7, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, npc.name, sx(npc.x), sy(npc.y) - 16, 14, '#3a2c18', 800, 'center');
  }
  if (G.questPoint) {
    const qx = sx(G.questPoint.x), qy = sy(G.questPoint.y);
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath(); ctx.arc(qx, qy, 17, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '★', qx, qy + 1, 20, '#7a4a12', 900, 'center');
  }
  const px = sx(G.player.x), py = sy(G.player.y);
  ctx.fillStyle = '#1f7a7d';
  ctx.beginPath(); ctx.arc(px, py, 11, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.stroke();
  text(ctx, 'YOU', px, py - 24, 15, '#14555c', 900, 'center');
  text(ctx, 'Follow the orange route · M or Esc to close', W / 2, my + mh + 44, 18, '#8a6a44', 800, 'center');
}

export function drawCraft(G) {
  const { ctx, W, H } = G;
  dim(G, 0.4);
  const w = 640, h = 470, x = W / 2 - w / 2, y = H / 2 - h / 2;
  panel(ctx, x, y, w, h, 0.97);
  text(ctx, '⚒  Crafting Satchel', x + 36, y + 46, 32, '#3a2c18', 900);
  text(ctx, 'Press 1–4 or click. Materials come from glowing nodes.', x + 36, y + 78, 17, '#6a5638', 700);
  G.buttons = [];
  RECIPES.forEach((r, i) => {
    const ry = y + 104 + i * 84;
    const can = Object.entries(r.needs).every(([m, n]) => (G.player.bag[m] || 0) >= n);
    ctx.fillStyle = can ? 'rgba(255,184,77,0.28)' : 'rgba(146,104,52,0.12)';
    ctx.beginPath(); ctx.roundRect(x + 28, ry, w - 56, 72, 14); ctx.fill();
    ctx.strokeStyle = can ? '#d8a85a' : 'rgba(146,128,100,0.45)';
    ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, `${i + 1}`, x + 58, ry + 37, 26, '#c96f2e', 900, 'center');
    text(ctx, r.icon, x + 104, ry + 37, 34, '#3a2c18', 900, 'center');
    text(ctx, r.name, x + 142, ry + 26, 23, '#3a2c18', 900);
    text(ctx, r.desc, x + 142, ry + 52, 15.5, '#6a5638', 700);
    const needs = Object.entries(r.needs)
      .map(([m, n]) => `${MATERIALS[m].icon} ${G.player.bag[m] || 0}/${n}`)
      .join('   ');
    text(ctx, needs, x + w - 44, ry + 37, 18, can ? '#3f7d3a' : '#a33a2a', 900, 'right');
    G.buttons.push({ x: x + 28, y: ry, w: w - 56, h: 72, action: `craft:${r.id}` });
  });
  text(ctx, 'C or Esc to close', W / 2, y + h - 24, 16, '#8a6a44', 800, 'center');
}

export function drawHelp(G) {
  const { ctx, W, H } = G;
  dim(G, 0.44);
  const w = 720, h = 560, x = W / 2 - w / 2, y = H / 2 - h / 2;
  panel(ctx, x, y, w, h, 0.97);
  lanternShape(ctx, x + 52, y + 52, 20, '#ff8a4d', true);
  text(ctx, 'How to Play', x + 88, y + 52, 36, '#3a2c18', 900);
  const rows = [
    ['W A S D / ←↑↓→', 'Walk the vale. The camera follows; the world is one map.'],
    ['Shift', 'Sprint.  R — summon or dismiss the lantern deer (much faster).'],
    ['E', 'Talk to people, light great lanterns, read the road.'],
    ['F', 'Gather from glowing herbs, ore, shoots, reeds and embers.'],
    ['Space / Click', 'Swing the lantern blade. Shadow beasts bite back.'],
    ['Q', 'Drink a Vale Tonic.   C — craft tonics, oil, feasts, charms.'],
    ['M / Tab', 'The big map, with your glowing route.   B — creature codex.'],
    ['P / Esc', 'Pause.   H — this page.'],
  ];
  rows.forEach(([key, desc], i) => {
    const ry = y + 108 + i * 46;
    ctx.fillStyle = 'rgba(255,184,77,0.3)';
    ctx.beginPath(); ctx.roundRect(x + 36, ry - 17, 168, 34, 9); ctx.fill();
    text(ctx, key, x + 120, ry, 17, '#5a3c14', 900, 'center');
    text(ctx, desc, x + 222, ry, 17.5, '#4a3a22', 700);
  });
  text(ctx, 'Thirty quests chain across four regions. Follow the orange route,', x + 36, y + h - 74, 18, '#6a5638', 700);
  text(ctx, 'light all twenty great lanterns, and bring the vale home.', x + 36, y + h - 48, 18, '#6a5638', 700);
  drawBand(G, y + h + 16 > H - 60 ? H - 58 : y + h + 16);
}

export function drawDialog(G) {
  const { ctx, W, H } = G;
  const d = G.dialog;
  if (!d) return;
  const w = 820, h = 150, x = W / 2 - w / 2, y = H - h - 138;
  panel(ctx, x, y, w, h, 0.97);
  ctx.fillStyle = d.color;
  ctx.beginPath(); ctx.arc(x + 62, y + 62, 34, 0, 7); ctx.fill();
  text(ctx, d.name[0], x + 62, y + 64, 34, '#fff7dd', 900, 'center');
  text(ctx, d.name, x + 116, y + 38, 26, '#3a2c18', 900);
  text(ctx, d.role, x + 116 + ctx.measureText(d.name).width + 96, y + 38, 16, '#c96f2e', 800);
  ctx.font = `600 20px ${FONT}`;
  ctx.fillStyle = '#4a3a22';
  ctx.textAlign = 'left';
  const words = d.line.split(' ');
  let line = '', ly = y + 76;
  for (const word of words) {
    if (ctx.measureText(line + word).width > w - 160 && line) {
      ctx.fillText(line, x + 116, ly);
      ly += 27; line = '';
    }
    line += word + ' ';
  }
  if (line) ctx.fillText(line, x + 116, ly);
  text(ctx, 'E ▸', x + w - 44, y + h - 26, 18, '#c96f2e', 900, 'right');
}

export function drawClear(G) {
  const { ctx, W, H } = G;
  dim(G, 0.22);
  lanternShape(ctx, W / 2 - 360, 116, 36, '#ff8a4d', true);
  lanternShape(ctx, W / 2 + 360, 116, 36, '#ff8a4d', true);
  ctx.font = `900 74px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 9;
  ctx.strokeStyle = 'rgba(90,52,16,0.85)';
  ctx.strokeText('Every Lantern Lit', W / 2, 122);
  const grad = ctx.createLinearGradient(0, 70, 0, 150);
  grad.addColorStop(0, '#fff7dd');
  grad.addColorStop(1, '#ffb84d');
  ctx.fillStyle = grad;
  ctx.fillText('Every Lantern Lit', W / 2, 122);
  text(ctx, 'Snow, bamboo, village and marsh shine as one vale again.', W / 2, 172, 24, '#fffaf0', 800, 'center');
  text(ctx, TAGLINE + '  You did.', W / 2, 204, 21, '#ffe9bd', 800, 'center');

  const stats = [
    ['QUESTS', `${Math.min(G.questIndex, 30)} / 30`, '🗺'],
    ['LANTERNS LIT', `${G.litCount} / 20`, '🏮'],
    ['CREATURES', `${G.discovered.size} / 12`, '🦌'],
    ['SHADOWS FELLED', `${G.stats.felled}`, '⚔'],
    ['TIME IN VALE', G.stats.timeText, '☀'],
    ['COINS EARNED', `${G.stats.coins}`, '🪙'],
  ];
  const cw = 252, ch = 118, gx = W / 2 - (cw * 3 + 32) / 2, gy = 238;
  stats.forEach(([label, value, icon], i) => {
    const x = gx + (i % 3) * (cw + 16);
    const y = gy + Math.floor(i / 3) * (ch + 16);
    panel(ctx, x, y, cw, ch, 0.95);
    text(ctx, icon, x + cw / 2, y + 32, 30, '#3a2c18', 900, 'center');
    text(ctx, value, x + cw / 2, y + 68, 32, '#3a2c18', 900, 'center');
    text(ctx, label, x + cw / 2, y + 96, 15, '#c96f2e', 900, 'center');
  });

  // Rank seal.
  const rank = G.rank;
  ctx.save();
  ctx.translate(W / 2 + 452, 330);
  ctx.rotate(0.16);
  ctx.fillStyle = '#b03a3a';
  ctx.beginPath(); ctx.arc(0, 0, 58, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffe9bd';
  ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 47, 0, 7); ctx.stroke();
  text(ctx, rank, 0, 2, 52, '#fff7dd', 900, 'center');
  ctx.restore();
  text(ctx, 'KEEPER RANK', W / 2 + 452, 408, 15, '#fffaf0', 900, 'center');

  drawBand(G, 532);
  G.buttons = [];
  const w = 400, h = 62, x = W / 2 - w / 2, y = 596;
  ctx.fillStyle = '#c96f2e';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#ffe9bd';
  ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'Keep Roaming the Vale', W / 2, y + 32, 25, '#fff7dd', 900, 'center');
  G.buttons.push({ x, y, w, h, action: 'roam' });
  text(ctx, 'Daily events keep turning. The deer is not tired. Neither are you.', W / 2, y + 92, 17, 'rgba(255,250,240,0.95)', 700, 'center');
  void H;
}
