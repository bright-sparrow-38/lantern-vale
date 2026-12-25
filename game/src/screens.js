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
  // Region texture: bamboo stalks, village roofs, snow pines, so each band
  // reads as a different place before a single label is read.
  ctx.strokeStyle = 'rgba(46,125,79,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const bx = mx + 36 + (i * 53) % (mw - 72);
    const by = mapY(258 + (i * 37) % 200);
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 3, by - 26); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(181,80,47,0.55)';
  for (let i = 0; i < 16; i++) {
    const hx = mx + 44 + (i * 83) % (mw - 88);
    const hy = mapY(36 + (i * 29) % 180);
    ctx.beginPath();
    ctx.moveTo(hx - 11, hy); ctx.lineTo(hx, hy - 10); ctx.lineTo(hx + 11, hy);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(46,110,94,0.6)';
  for (let i = 0; i < 18; i++) {
    const tx2 = mx + 40 + (i * 67) % (mw - 80);
    const ty2 = mapY(716 + (i * 23) % 150);
    ctx.beginPath();
    ctx.moveTo(tx2 - 9, ty2); ctx.lineTo(tx2, ty2 - 22); ctx.lineTo(tx2 + 9, ty2);
    ctx.closePath(); ctx.fill();
  }
  // The route: pale casing under dashed ink, village gate to summit lantern,
  // so labels crossing it stay readable (R3 review).
  for (const [style, width] of [['rgba(255,251,238,0.85)', 11], ['#a33b2a', 5]]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(mapX(0), mapY(16));
    ctx.quadraticCurveTo(mapX(-30), mapY(300), mapX(10), mapY(520));
    ctx.quadraticCurveTo(mapX(26), mapY(720), mapX(0), mapY(868));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Landmarks with names and walking distances; every label carries a
  // parchment halo and sits clear of the route line.
  ctx.font = '700 20px system-ui, sans-serif';
  for (const lm of LANDMARKS) {
    const lx = mapX(lm.x), ly = mapY(lm.z);
    drawLanternGlow(ctx, lx, ly, 13);
    ctx.fillStyle = '#7a4d00';
    ctx.beginPath(); ctx.arc(lx, ly, 3.5, 0, Math.PI * 2); ctx.fill();
    const east = lm.x > 30;
    ctx.textAlign = east ? 'right' : 'left';
    const tx = east ? lx - 26 : lx + 26;
    const label = `${lm.label} · ${lm.z}m`;
    ctx.strokeStyle = 'rgba(253,246,223,0.92)';
    ctx.lineWidth = 5;
    ctx.strokeText(label, tx, ly + 7);
    ctx.fillStyle = '#4a3208';
    ctx.fillText(label, tx, ly + 7);
  }
  // Quest star and player arrow.
  const qx = mapX(state.quest.x), qy = mapY(state.quest.z);
  ctx.fillStyle = '#ffd65a';
  ctx.strokeStyle = '#a86a00';
  ctx.lineWidth = 2;
  star(ctx, qx, qy, 20, 9);
  ctx.fill(); ctx.stroke();
  const px = mapX(state.player.x), py = mapY(state.player.z);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(px, py, 21, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#1d5f66';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(px, py, 21, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#1d5f66';
  ctx.beginPath();
  ctx.moveTo(px, py - 16); ctx.lineTo(px - 10, py + 12); ctx.lineTo(px + 10, py + 12);
  ctx.closePath(); ctx.fill();
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(253,246,223,0.92)';
  ctx.lineWidth = 5;
  ctx.strokeText('YOU', px + 26, py + 6);
  ctx.fillStyle = '#1d5f66';
  ctx.fillText('YOU', px + 26, py + 6);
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
    // Portrait with a silhouette per species, then name / region / note in
    // padded rows: two note lines always fit inside the card (R3 review).
    const cx = x + cardW / 2, cy = y + 56;
    drawCreaturePortrait(ctx, c, cx, cy, met ? c.color : '#b8a888');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4a3208';
    ctx.font = '800 23px Georgia, serif';
    ctx.fillText(met ? c.name : '???', cx, y + 128);
    ctx.fillStyle = '#a86a00';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(c.region.toUpperCase(), cx, y + 148);
    ctx.fillStyle = '#6a5426';
    ctx.font = '600 15px system-ui, sans-serif';
    wrapText(ctx, met ? c.note : 'Not yet met on the road.', cx, y + 166, cardW - 44, 16, 2);
  });
  ctx.fillStyle = '#5c3a12';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('C — back to the road', VIEW.w / 2, VIEW.h - 14);
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines = 3) {
  const words = text.split(' ');
  let line = '', yy = y, lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      lines++;
      if (lines >= maxLines) return;
      line = word; yy += lineH;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, yy);
}

// One readable silhouette per species: antlers, beak, eye patches, frog
// eyes, carp tail, crane neck — the codex proves twelve neighbours, not
// one rabbit in twelve colours.
function drawCreaturePortrait(ctx, c, cx, cy, color) {
  ctx.fillStyle = color;
  const body = (rx, ry, dy = 16) => {
    ctx.beginPath(); ctx.ellipse(cx, cy + dy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,40,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  };
  const head = (dx, dy, r) => {
    ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,40,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  };
  const legs = (spread = 28, len = 20) => {
    for (const dx of [-spread, spread]) ctx.fillRect(cx + dx - 5, cy + 34, 10, len);
  };
  const eye = (dx, dy) => {
    ctx.fillStyle = '#2e2e2e';
    ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color;
  };
  switch (c.name) {
    case 'Glow Deer': {
      body(46, 30); head(42, -12, 23); legs();
      ctx.strokeStyle = '#7a4d28';
      ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + 42 + s * 8, cy - 32);
        ctx.quadraticCurveTo(cx + 42 + s * 26, cy - 54, cx + 42 + s * 34, cy - 58);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + 42 + s * 20, cy - 48);
        ctx.lineTo(cx + 42 + s * 36, cy - 52);
        ctx.stroke();
      }
      drawLanternGlow(ctx, cx + 80, cy - 32, 10);
      eye(50, -16);
      break;
    }
    case 'Tea Sparrow': {
      body(40, 32, 14); head(34, -16, 21);
      ctx.beginPath(); ctx.ellipse(cx - 6, cy + 12, 26, 16, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8862a';
      ctx.beginPath();
      ctx.moveTo(cx + 52, cy - 18); ctx.lineTo(cx + 70, cy - 12); ctx.lineTo(cx + 52, cy - 6);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 38, cy + 22); ctx.lineTo(cx - 62, cy + 6); ctx.stroke();
      legs(16, 14); eye(40, -20);
      break;
    }
    case 'Bamboo Panda': {
      body(48, 34); head(40, -14, 26);
      head(22, -36, 11); head(58, -36, 11);
      ctx.fillStyle = '#2e2e2e';
      ctx.beginPath(); ctx.ellipse(cx + 48, cy - 18, 8, 11, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx + 50, cy - 20, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color; legs(30);
      break;
    }
    case 'Jade Frog': {
      body(48, 28, 20);
      head(24, -12, 13); head(52, -12, 13);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx + 24, cy - 14, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 52, cy - 14, 7, 0, Math.PI * 2); ctx.fill();
      eye(24, -14); eye(52, -14);
      ctx.strokeStyle = 'rgba(20,80,40,0.6)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx + 38, cy + 2, 16, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.ellipse(cx - 44, cy + 40, 18, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 44, cy + 40, 18, 9, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'Mirror Carp': {
      body(50, 26, 14); head(40, 2, 20);
      ctx.beginPath();
      ctx.moveTo(cx - 46, cy + 14); ctx.lineTo(cx - 74, cy - 8); ctx.lineTo(cx - 70, cy + 34);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx - 2, cy - 14, 20, 10, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
      for (const dx of [-18, 2, 22]) {
        ctx.beginPath(); ctx.arc(cx + dx, cy + 14, 15, -0.9, 0.9); ctx.stroke();
      }
      eye(48, -2);
      break;
    }
    case 'Lotus Crane': {
      body(42, 26, 18);
      ctx.strokeStyle = color; ctx.lineWidth = 13; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + 34, cy + 8);
      ctx.quadraticCurveTo(cx + 56, cy - 18, cx + 50, cy - 42);
      ctx.stroke();
      head(52, -46, 14);
      ctx.fillStyle = '#e8862a';
      ctx.beginPath();
      ctx.moveTo(cx + 64, cy - 48); ctx.lineTo(cx + 88, cy - 42); ctx.lineTo(cx + 64, cy - 38);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d94f3d';
      ctx.beginPath(); ctx.arc(cx + 50, cy - 58, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx, cy + 40); ctx.lineTo(cx, cy + 62); ctx.stroke();
      eye(56, -48);
      break;
    }
    case 'Lake Wraith': {
      body(44, 34, 8); head(38, -20, 23);
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const wx = cx - 40 + i * 20;
        ctx.moveTo(wx, cy + 34);
        ctx.lineTo(wx + 10, cy + 52);
        ctx.lineTo(wx + 20, cy + 34);
      }
      ctx.fill();
      ctx.fillStyle = '#ffd65a';
      ctx.beginPath(); ctx.arc(cx + 44, cy - 24, 4.5, 0, Math.PI * 2); ctx.fill();
      break;
    }
    default: {
      // Pup, lynx, wolf, fox, shadow: pointed ears, fox gets a white tip.
      body(46, 30); head(42, -12, 24); legs();
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + 42 + s * 16 - 8, cy - 28);
        ctx.lineTo(cx + 42 + s * 16, cy - 54);
        ctx.lineTo(cx + 42 + s * 16 + 9, cy - 28);
        ctx.closePath(); ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(cx - 44, cy + 8);
      ctx.quadraticCurveTo(cx - 70, cy - 6, cx - 66, cy - 30);
      ctx.quadraticCurveTo(cx - 48, cy - 16, cx - 38, cy + 20);
      ctx.closePath(); ctx.fill();
      if (c.name === 'Snow Plum Fox') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(cx - 66, cy - 28, 8, 0, Math.PI * 2); ctx.fill();
      }
      if (c.name === 'Mist Lynx') {
        ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(cx + 42 + s * 16, cy - 52);
          ctx.lineTo(cx + 42 + s * 20, cy - 66);
          ctx.stroke();
        }
      }
      eye(50, -16);
    }
  }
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
