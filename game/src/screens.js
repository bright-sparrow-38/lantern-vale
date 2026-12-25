// Full-screen proof screens: the vale map that matches the world, the
// creature codex, and the settlement ledger when the summit lantern burns.
import { VIEW, roundRect, drawLanternGlow } from './render.js';
import { star } from './hud.js';
import { WORLD, REGIONS, LANDMARKS, CREATURES, QUESTS } from './world.js';

function parchment(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, '#fdf6df');
  grad.addColorStop(1, '#f3e3ba');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.strokeStyle = '#b98a4a';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, VIEW.w - 28, VIEW.h - 28);
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, VIEW.w - 56, VIEW.h - 56);
}

export function drawMapScreen(ctx, state) {
  parchment(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5c3a12';
  ctx.font = '800 44px Georgia, serif';
  ctx.fillText('THE LANTERN VALE', VIEW.w / 2, 84);
  ctx.font = 'italic 600 21px Georgia, serif';
  ctx.fillStyle = '#8a6428';
  ctx.fillText('One route, four regions — every lantern you light stays lit.', VIEW.w / 2, 118);
  // Map field.
  const mx = 150, my = 146, mw = 700, mh = 580;
  const mapX = (wx) => mx + (wx + WORLD.width / 2) / WORLD.width * mw;
  const mapY = (wz) => my + mh - wz / WORLD.length * mh;
  for (const r of REGIONS) {
    ctx.fillStyle = r.groundFar;
    ctx.fillRect(mx, mapY(r.zTo), mw, mapY(r.zFrom) - mapY(r.zTo));
  }
  // Mirror Lake water and the falls stream.
  ctx.fillStyle = '#7cc7e4';
  ctx.beginPath();
  ctx.ellipse(mapX(-78), mapY(590), 120, 62, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#57b6d9';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(mapX(66), mapY(625));
  ctx.quadraticCurveTo(mapX(30), mapY(585), mapX(-30), mapY(592));
  ctx.stroke();
  // Region names over the water and bands.
  ctx.fillStyle = 'rgba(60,44,16,0.85)';
  ctx.font = '800 24px Georgia, serif';
  ctx.textAlign = 'left';
  for (const r of REGIONS) ctx.fillText(r.name.toUpperCase(), mx + 22, mapY(r.zFrom) - 16);
  // Snow peaks along the north edge.
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#9db8c8';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const px = mx + 60 + i * 98;
    ctx.beginPath();
    ctx.moveTo(px - 52, my + 66); ctx.lineTo(px, my + 6); ctx.lineTo(px + 52, my + 66);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // The route: dashed ink from village gate to summit lantern.
  ctx.strokeStyle = '#a33b2a';
  ctx.lineWidth = 5;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(mapX(0), mapY(16));
  ctx.quadraticCurveTo(mapX(-30), mapY(300), mapX(10), mapY(520));
  ctx.quadraticCurveTo(mapX(26), mapY(720), mapX(0), mapY(868));
  ctx.stroke();
  ctx.setLineDash([]);
  // Landmarks with names and walking distances from the village.
  ctx.font = '700 20px system-ui, sans-serif';
  for (const lm of LANDMARKS) {
    const lx = mapX(lm.x), ly = mapY(lm.z);
    drawLanternGlow(ctx, lx, ly, 13);
    ctx.fillStyle = '#4a3208';
    ctx.textAlign = lm.x > 30 ? 'right' : 'left';
    const tx = lm.x > 30 ? lx - 24 : lx + 24;
    ctx.fillText(`${lm.label} · ${lm.z}m`, tx, ly + 7);
  }
  // Quest star and player arrow.
  const qx = mapX(state.quest.x), qy = mapY(state.quest.z);
  ctx.fillStyle = '#ffd65a';
  ctx.strokeStyle = '#a86a00';
  ctx.lineWidth = 2;
  star(ctx, qx, qy, 20, 9);
  ctx.fill(); ctx.stroke();
  const px = mapX(state.player.x), py = mapY(state.player.z);
  ctx.fillStyle = '#1d5f66';
  ctx.beginPath();
  ctx.moveTo(px, py - 17); ctx.lineTo(px - 11, py + 13); ctx.lineTo(px + 11, py + 13);
  ctx.closePath(); ctx.fill();
  // Side ledger: quest progress and region checklist.
  const lx = 900, lw = 320;
  ctx.fillStyle = 'rgba(255,251,238,0.85)';
  roundRect(ctx, lx, my, lw, mh, 18); ctx.fill();
  ctx.strokeStyle = '#b98a4a';
  ctx.lineWidth = 2.5;
  roundRect(ctx, lx, my, lw, mh, 18); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#5c3a12';
  ctx.font = '800 27px Georgia, serif';
  ctx.fillText('Journey Ledger', lx + 26, my + 48);
  ctx.font = '700 22px system-ui, sans-serif';
  const rows = [
    `Quests done   ${state.questsDone} / 30`,
    `Lanterns lit  ${state.lanternsLit} / 8`,
    `Creatures met ${state.creaturesMet} / 12`,
    `Herbs carried ${state.herbs}`,
    `Oil in flask  ${state.oil}`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, lx + 26, my + 102 + i * 40));
  ctx.font = '800 23px Georgia, serif';
  ctx.fillText('Regions', lx + 26, my + 330);
  REGIONS.forEach((r, i) => {
    const done = state.player.z >= r.zTo;
    const here = state.player.z >= r.zFrom && state.player.z < r.zTo;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillStyle = done ? '#2e7d4f' : here ? '#a86a00' : '#8a7a5a';
    ctx.fillText(`${done ? '✓' : here ? '➤' : '·'} ${r.name}`, lx + 26, my + 374 + i * 38);
  });
  ctx.fillStyle = '#8a6428';
  ctx.font = 'italic 600 19px Georgia, serif';
  ctx.fillText(state.dailyLabel, lx + 26, my + mh - 26);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5c3a12';
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText('M — back to the road', VIEW.w / 2, VIEW.h - 44);
}

export function drawCodexScreen(ctx, state) {
  parchment(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5c3a12';
  ctx.font = '800 44px Georgia, serif';
  ctx.fillText('CREATURES OF THE VALE', VIEW.w / 2, 84);
  ctx.font = 'italic 600 21px Georgia, serif';
  ctx.fillStyle = '#8a6428';
  ctx.fillText(`Twelve neighbours, four regions — you have met ${state.creaturesMet}.`, VIEW.w / 2, 118);
  const cols = 4, cardW = 272, cardH = 196, gapX = 24, gapY = 16;
  const startX = (VIEW.w - cols * cardW - (cols - 1) * gapX) / 2;
  const startY = 140;
  CREATURES.forEach((c, i) => {
    const x = startX + (i % cols) * (cardW + gapX);
    const y = startY + Math.floor(i / cols) * (cardH + gapY);
    const met = i < state.creaturesMet;
    ctx.fillStyle = met ? 'rgba(255,251,238,0.95)' : 'rgba(232,220,190,0.8)';
    roundRect(ctx, x, y, cardW, cardH, 18); ctx.fill();
    ctx.strokeStyle = met ? '#b98a4a' : '#c4b28a';
    ctx.lineWidth = 2.5;
    roundRect(ctx, x, y, cardW, cardH, 18); ctx.stroke();
    // Portrait: body, head, ear, eye — same shapes as the living world.
    const cx = x + cardW / 2, cy = y + 62;
    ctx.fillStyle = met ? c.color : '#b8a888';
    ctx.beginPath(); ctx.ellipse(cx, cy + 18, 48, 32, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 44, cy - 10, 25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 30, cy - 36, 9, 19, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e2e2e';
    ctx.beginPath(); ctx.arc(cx + 52, cy - 15, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = met ? c.color : '#b8a888';
    for (const dx of [-30, 28]) ctx.fillRect(cx + dx - 5, cy + 38, 10, 24);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4a3208';
    ctx.font = '800 24px Georgia, serif';
    ctx.fillText(met ? c.name : '???', cx, y + 140);
    ctx.fillStyle = '#a86a00';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(c.region.toUpperCase(), cx, y + 162);
    ctx.fillStyle = '#6a5426';
    ctx.font = '600 15.5px system-ui, sans-serif';
    wrapText(ctx, met ? c.note : 'Not yet met on the road.', cx, y + 178, cardW - 30, 17);
  });
  ctx.fillStyle = '#5c3a12';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('C — back to the road', VIEW.w / 2, VIEW.h - 14);
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = word; yy += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

export function drawClearScreen(ctx, state) {
  // Dusk over the lit vale: every lantern answers the summit.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, '#2c3a6e');
  grad.addColorStop(0.55, '#7a5a8a');
  grad.addColorStop(1, '#e8906a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Valley silhouette with a chain of lit lanterns up the route.
  ctx.fillStyle = '#2e4a3e';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.h);
  ctx.lineTo(0, 560); ctx.lineTo(300, 470); ctx.lineTo(560, 540);
  ctx.lineTo(820, 440); ctx.lineTo(1080, 520); ctx.lineTo(VIEW.w, 480);
  ctx.lineTo(VIEW.w, VIEW.h);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const lx = 90 + t * (VIEW.w - 180);
    const ly = 640 - Math.sin(t * Math.PI) * 130 - t * 60;
    drawLanternGlow(ctx, lx, ly, 9 + (i % 3) * 3);
  }
  drawLanternGlow(ctx, VIEW.w / 2, 300, 44);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3cf';
  ctx.font = '800 62px Georgia, serif';
  ctx.fillText('THE VALE IS LIT', VIEW.w / 2, 150);
  ctx.font = 'italic 600 26px Georgia, serif';
  ctx.fillStyle = '#ffe3b0';
  ctx.fillText('Every lantern answers the summit. The road home is bright.', VIEW.w / 2, 196);
  // Settlement ledger card.
  const cardW = 640, cardH = 300, x = VIEW.w / 2 - cardW / 2, y = 400;
  ctx.fillStyle = 'rgba(253,246,223,0.96)';
  roundRect(ctx, x, y, cardW, cardH, 22); ctx.fill();
  ctx.strokeStyle = '#b98a4a';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, cardW, cardH, 22); ctx.stroke();
  const grade = state.questsDone >= 30 ? 'S' : state.questsDone >= 22 ? 'A' : 'B';
  ctx.fillStyle = '#a33b2a';
  ctx.font = '800 96px Georgia, serif';
  ctx.fillText(grade, x + 96, y + 138);
  ctx.fillStyle = '#8a6428';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText('RANK', x + 96, y + 172);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#4a3208';
  ctx.font = '700 26px system-ui, sans-serif';
  const rows = [
    ['Quests completed', `${state.questsDone} / 30`],
    ['Lanterns lit', `${state.lanternsLit} / 8`],
    ['Creatures met', `${state.creaturesMet} / 12`],
    ['Shadow beasts repelled', `${state.beastsRepelled}`],
    ['Days on the road', `${state.days}`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 66 + i * 46;
    ctx.fillText(label, x + 190, ry);
    ctx.textAlign = 'right';
    ctx.fillText(value, x + cardW - 40, ry);
    ctx.textAlign = 'left';
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3cf';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('Enter — ride the vale again', VIEW.w / 2, VIEW.h - 42);
}

export function questKindLabel(kind) {
  return { talk: 'Talk', gather: 'Gather', fight: 'Fight', deliver: 'Deliver', light: 'Light' }[kind] || kind;
}

export { QUESTS };
