// Full-screen proof screens: the vale map that matches the world, the
// creature codex, and the settlement ledger when the summit lantern burns.
import { VIEW, roundRect, drawLanternGlow, drawLanternDim } from './render.js';
import { star } from './hud.js';
import { WORLD, REGIONS, LANDMARKS, CREATURES, QUESTS, LANTERN_TOTAL } from './world.js';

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
  ctx.strokeStyle = 'rgba(46,125,79,0.26)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const bx = mx + 36 + (i * 53) % (mw - 72);
    const by = mapY(258 + (i * 37) % 200);
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 3, by - 26); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(181,80,47,0.3)';
  for (let i = 0; i < 16; i++) {
    const hx = mx + 44 + (i * 83) % (mw - 88);
    const hy = mapY(36 + (i * 29) % 180);
    ctx.beginPath();
    ctx.moveTo(hx - 11, hy); ctx.lineTo(hx, hy - 10); ctx.lineTo(hx + 11, hy);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(46,110,94,0.32)';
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
    // Same straight valley road the rider actually travels (x=0).
    ctx.beginPath();
    ctx.moveTo(mapX(0), mapY(16));
    ctx.lineTo(mapX(0), mapY(868));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Landmarks with names and how far north up the valley they stand (the
  // HUD's number is distance-to-target; the map's is position — never the
  // same unit wearing two meanings). Lit lanterns burn, unlit wait grey.
  ctx.font = '700 19px system-ui, sans-serif';
  LANDMARKS.forEach((lm) => {
    const lx = mapX(lm.x), ly = mapY(lm.z);
    const lit = lm.lanternQuestId !== null && state.litLanterns.includes(lm.lanternQuestId);
    if (lm.lanternQuestId === null) {
      ctx.fillStyle = 'rgba(74,50,8,0.8)';
      ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.fill();
    } else if (lit) drawLanternGlow(ctx, lx, ly, 13);
    else drawLanternDim(ctx, lx, ly, 13);
    ctx.fillStyle = lit ? '#7a4d00' : '#8a9290';
    ctx.beginPath(); ctx.arc(lx, ly, 3.5, 0, Math.PI * 2); ctx.fill();
    const east = lm.x > 30;
    ctx.textAlign = east ? 'right' : 'left';
    // Silver Falls sits far east: its label hugs its own lantern above
    // the stream instead of drifting back across the route.
    const falls = lm.label === 'Silver Falls';
    if (falls) ctx.textAlign = 'center';
    const tx = falls ? lx : east ? lx - 26 : lx + 26;
    const ty = falls ? ly - 24 : ly + 7;
    const label = `${lm.label} · ${lm.z}m north`;
    ctx.strokeStyle = 'rgba(253,246,223,0.92)';
    ctx.lineWidth = 5;
    ctx.strokeText(label, tx, ty);
    ctx.fillStyle = '#4a3208';
    ctx.fillText(label, tx, ty);
  });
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
    `Quests done   ${state.questsDone} / ${QUESTS.length}`,
    `Lanterns lit  ${state.lanternsLit} / ${LANTERN_TOTAL}`,
    `Creatures met ${state.creaturesMet} / ${CREATURES.length}`,
    `Herbs carried ${state.herbs}`,
    `Oil in flask  ${state.oil}`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, lx + 26, my + 98 + i * 37));
  ctx.font = '800 23px Georgia, serif';
  ctx.fillText('Regions', lx + 26, my + 300);
  REGIONS.forEach((r, i) => {
    const done = state.player.z >= r.zTo;
    const here = state.player.z >= r.zFrom && state.player.z < r.zTo;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillStyle = done ? '#2e7d4f' : here ? '#a86a00' : '#8a7a5a';
    ctx.fillText(`${done ? '✓' : here ? '➤' : '·'} ${r.name}`, lx + 26, my + 340 + i * 35);
  });
  // Minimal legend (R3 review): four marks, four meanings, no guessing.
  ctx.fillStyle = '#5c3a12';
  ctx.font = '800 23px Georgia, serif';
  ctx.fillText('Legend', lx + 26, my + 498);
  const legendY = my + 526;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = '#4a3208';
  // You: ringed arrow.
  ctx.strokeStyle = '#1d5f66';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(lx + 38, legendY - 6, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#1d5f66';
  ctx.beginPath();
  ctx.moveTo(lx + 38, legendY - 15); ctx.lineTo(lx + 32, legendY + 2); ctx.lineTo(lx + 44, legendY + 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a3208';
  ctx.fillText('You', lx + 58, legendY);
  // Main route: red dashed line.
  ctx.strokeStyle = '#a33b2a';
  ctx.lineWidth = 4;
  ctx.setLineDash([7, 5]);
  ctx.beginPath(); ctx.moveTo(lx + 118, legendY - 6); ctx.lineTo(lx + 150, legendY - 6); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillText('Route', lx + 158, legendY);
  // Quest target: gold star. Lit lantern: warm glow.
  ctx.fillStyle = '#ffd65a';
  ctx.strokeStyle = '#a86a00';
  ctx.lineWidth = 1.5;
  star(ctx, lx + 238, legendY - 6, 12, 5.5);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4a3208';
  ctx.fillText('Quest', lx + 256, legendY);
  drawLanternGlow(ctx, lx + 38, legendY + 26, 9);
  ctx.fillText('Lit lantern', lx + 58, legendY + 32);
  drawLanternDim(ctx, lx + 180, legendY + 26, 9);
  ctx.fillText('Unlit', lx + 198, legendY + 32);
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
  ctx.fillText(`Twelve neighbours, four regions — you have met ${state.creaturesMet} of ${CREATURES.length}.`, VIEW.w / 2, 118);
  const cols = 4, cardW = 272, cardH = 190, gapX = 24, gapY = 14;
  const startX = (VIEW.w - cols * cardW - (cols - 1) * gapX) / 2;
  const startY = 140;
  CREATURES.forEach((c, i) => {
    const x = startX + (i % cols) * (cardW + gapX);
    const y = startY + Math.floor(i / cols) * (cardH + gapY);
    const met = state.metCreatures.includes(i);
    ctx.fillStyle = met ? 'rgba(255,251,238,0.95)' : 'rgba(232,220,190,0.8)';
    roundRect(ctx, x, y, cardW, cardH, 18); ctx.fill();
    ctx.strokeStyle = met ? '#b98a4a' : '#c4b28a';
    ctx.lineWidth = 2.5;
    roundRect(ctx, x, y, cardW, cardH, 18); ctx.stroke();
    // Portrait with a silhouette per species, then name / region / note in
    // padded rows: two note lines always fit inside the card (R3 review).
    const cx = x + cardW / 2, cy = y + 52;
    drawCreaturePortrait(ctx, c, cx, cy, met ? c.color : '#b8a888');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4a3208';
    ctx.font = '800 23px Georgia, serif';
    ctx.fillText(met ? c.name : '???', cx, y + 122);
    ctx.fillStyle = '#a86a00';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(c.region.toUpperCase(), cx, y + 141);
    ctx.fillStyle = '#6a5426';
    ctx.font = '600 15px system-ui, sans-serif';
    // Two note lines end well inside the card: bottom safe margin holds
    // at any window size (R3 review, third round).
    wrapText(ctx, met ? c.note : 'Not yet met on the road.', cx, y + 159, cardW - 44, 15, 2);
  });
  ctx.fillStyle = '#5c3a12';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('C — back to the road', VIEW.w / 2, VIEW.h - 36);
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
      // Cream spots and a white tail flag: deer, not horse.
      ctx.fillStyle = 'rgba(255,240,210,0.9)';
      for (const [dx, dy] of [[-24, 2], [2, 16], [-8, 24], [18, 4]]) {
        ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, 6, 4.5, 0.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.beginPath(); ctx.ellipse(cx - 50, cy + 2, 9, 15, 0.3, 0, Math.PI * 2); ctx.fill();
      eye(50, -16);
      break;
    }
    case 'Tea Sparrow': {
      body(40, 30, 14); head(36, -18, 19);
      // Crest tuft and a forked tail: sparrow, not chick.
      ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (const a of [-0.5, -0.15, 0.2]) {
        ctx.beginPath();
        ctx.moveTo(cx + 32, cy - 34);
        ctx.lineTo(cx + 32 + Math.sin(a) * 20, cy - 34 - Math.cos(a) * 20);
        ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(cx - 6, cy + 12, 26, 15, -0.5, 0, Math.PI * 2); ctx.fill();
      // Two pale wing bars across the folded wing.
      ctx.strokeStyle = 'rgba(255,246,220,0.9)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 24, cy + 4); ctx.lineTo(cx + 8, cy + 16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 20, cy + 14); ctx.lineTo(cx + 6, cy + 24); ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillStyle = '#e8862a';
      ctx.beginPath();
      ctx.moveTo(cx + 52, cy - 20); ctx.lineTo(cx + 72, cy - 13); ctx.lineTo(cx + 52, cy - 6);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(cx - 36, cy + 18); ctx.lineTo(cx - 66, cy - 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 36, cy + 26); ctx.lineTo(cx - 64, cy + 16); ctx.stroke();
      legs(16, 14); eye(42, -22);
      break;
    }
    case 'Bamboo Panda': {
      body(48, 34); head(40, -14, 26);
      // Black ears, both eye patches, black arm: panda at a glance.
      ctx.fillStyle = '#2e2e2e';
      ctx.beginPath(); ctx.arc(cx + 22, cy - 36, 11, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 58, cy - 36, 11, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 30, cy - 18, 7, 11, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 50, cy - 18, 7, 11, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 16, cy + 22, 11, 22, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx + 31, cy - 20, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 49, cy - 20, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2e2e2e';
      ctx.beginPath(); ctx.ellipse(cx + 40, cy - 6, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      // A bamboo culm held in the black arm, leaves on top.
      ctx.strokeStyle = '#3f9e57'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + 26, cy + 44); ctx.lineTo(cx + 34, cy - 30); ctx.stroke();
      ctx.fillStyle = '#57b96a';
      for (const [dx, dy, a] of [[46, -34, -0.6], [24, -40, 0.5], [38, -48, -0.2]]) {
        ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, 13, 4.5, a, 0, Math.PI * 2); ctx.fill();
      }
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
      // Pale throat pouch mid-croak and long toe fans.
      ctx.fillStyle = 'rgba(230,255,220,0.9)';
      ctx.beginPath(); ctx.ellipse(cx + 38, cy + 22, 17, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + s * 52, cy + 44);
          ctx.lineTo(cx + s * 52 + i * 9, cy + 54);
          ctx.stroke();
        }
      }
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.ellipse(cx - 44, cy + 40, 18, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 44, cy + 40, 18, 9, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'Mirror Carp': {
      body(50, 26, 14); head(40, 2, 20);
      // Forked tail fin, gill arc and barbels: fish, not shrimp.
      ctx.beginPath();
      ctx.moveTo(cx - 44, cy + 14); ctx.lineTo(cx - 78, cy - 12); ctx.lineTo(cx - 66, cy + 14);
      ctx.lineTo(cx - 78, cy + 40); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx - 2, cy - 14, 20, 10, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 6, cy + 36, 16, 8, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,40,20,0.55)'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(cx + 28, cy + 6, 17, -1.1, 1.1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
      for (const dx of [-18, 2]) {
        ctx.beginPath(); ctx.arc(cx + dx, cy + 14, 15, -0.9, 0.9); ctx.stroke();
      }
      ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + 56, cy + 12); ctx.quadraticCurveTo(cx + 70, cy + 18, cx + 68, cy + 28); ctx.stroke();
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
      // Folded wing arcs on the body, longer dagger beak: crane.
      ctx.strokeStyle = 'rgba(120,130,140,0.65)'; ctx.lineWidth = 3.5;
      for (const r of [16, 26]) {
        ctx.beginPath(); ctx.arc(cx - 6, cy + 14, r, -0.4, 1.5); ctx.stroke();
      }
      ctx.fillStyle = '#e8862a';
      ctx.beginPath();
      ctx.moveTo(cx + 64, cy - 49); ctx.lineTo(cx + 96, cy - 41); ctx.lineTo(cx + 64, cy - 37);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d94f3d';
      ctx.beginPath(); ctx.arc(cx + 50, cy - 58, 6, 0, Math.PI * 2); ctx.fill();
      // Black tail plumes sweeping behind the body.
      ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(cx - 36, cy + 14 + i * 7);
        ctx.quadraticCurveTo(cx - 62, cy + 22 + i * 8, cx - 76, cy + 40 + i * 6);
        ctx.stroke();
      }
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
      // Hooded head, trailing sleeve arms, no legs at all: a reflection
      // that refused to go home.
      ctx.beginPath();
      ctx.moveTo(cx + 14, cy - 38);
      ctx.quadraticCurveTo(cx + 40, cy - 56, cx + 62, cy - 34);
      ctx.quadraticCurveTo(cx + 44, cy - 30, cx + 38, cy - 44);
      ctx.quadraticCurveTo(cx + 28, cy - 30, cx + 14, cy - 38);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + 30, cy + 12);
      ctx.quadraticCurveTo(cx + 58, cy + 24, cx + 72, cy + 44);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy + 12);
      ctx.quadraticCurveTo(cx - 52, cy + 26, cx - 60, cy + 46);
      ctx.stroke();
      ctx.fillStyle = '#ffd65a';
      ctx.beginPath(); ctx.arc(cx + 44, cy - 24, 4.5, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'Frost Wolf': {
      // Long low body, wedge snout, straight brush tail held level.
      body(54, 27, 18); head(48, -8, 21);
      ctx.beginPath();
      ctx.moveTo(cx + 62, cy - 14); ctx.lineTo(cx + 88, cy - 2); ctx.lineTo(cx + 62, cy + 6);
      ctx.closePath(); ctx.fill();
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + 42 + s * 13 - 7, cy - 24);
        ctx.lineTo(cx + 42 + s * 13, cy - 46);
        ctx.lineTo(cx + 42 + s * 13 + 8, cy - 24);
        ctx.closePath(); ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(cx - 50, cy + 10); ctx.lineTo(cx - 86, cy + 2); ctx.lineTo(cx - 84, cy + 22);
      ctx.lineTo(cx - 50, cy + 28); ctx.closePath(); ctx.fill();
      // Shaggy chest mane spikes and a pale saddle: pack hunter.
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + 34 - i * 4, cy + 18 + i * 6);
        ctx.lineTo(cx + 48 - i * 4, cy + 30 + i * 6);
        ctx.lineTo(cx + 28 - i * 4, cy + 30 + i * 6);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath(); ctx.ellipse(cx - 8, cy + 2, 30, 10, -0.08, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color;
      legs(34, 22); eye(54, -12);
      break;
    }
    case 'Snow Plum Fox': {
      // Small body, oversized triangle ears, huge plume tail.
      body(40, 27, 20); head(40, -10, 20);
      ctx.beginPath();
      ctx.moveTo(cx + 54, cy - 14); ctx.lineTo(cx + 76, cy - 4); ctx.lineTo(cx + 54, cy + 4);
      ctx.closePath(); ctx.fill();
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + 38 + s * 17 - 11, cy - 24);
        ctx.lineTo(cx + 38 + s * 17, cy - 62);
        ctx.lineTo(cx + 38 + s * 17 + 12, cy - 24);
        ctx.closePath(); ctx.fill();
      }
      ctx.beginPath(); ctx.ellipse(cx - 58, cy + 2, 30, 17, -0.7, 0, Math.PI * 2); ctx.fill();
      // White cheek ruff and dark ear backs.
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(cx + 34, cy + 4, 15, 11, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(90,70,60,0.8)';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + 38 + s * 17 - 6, cy - 30);
        ctx.lineTo(cx + 38 + s * 17, cy - 56);
        ctx.lineTo(cx + 38 + s * 17 + 7, cy - 30);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(cx - 80, cy - 14, 13, 9, -0.7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color;
      legs(26, 18); eye(46, -14);
      break;
    }
    case 'Ridge Shadow': {
      // Tall hunched wraith: no legs, wispy hem, two ember eyes.
      ctx.beginPath();
      ctx.moveTo(cx - 42, cy + 52);
      ctx.quadraticCurveTo(cx - 52, cy - 30, cx - 6, cy - 52);
      ctx.quadraticCurveTo(cx + 44, cy - 66, cx + 48, cy - 6);
      ctx.quadraticCurveTo(cx + 50, cy + 30, cx + 40, cy + 52);
      for (let i = 0; i < 4; i++) {
        const wx = cx + 40 - i * 21;
        ctx.lineTo(wx - 10, cy + 34);
        ctx.lineTo(wx - 21, cy + 52);
      }
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 30, cy - 44); ctx.lineTo(cx + 62, cy - 72); ctx.lineTo(cx + 44, cy - 30);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd65a';
      ctx.beginPath(); ctx.arc(cx + 14, cy - 26, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 34, cy - 26, 4.5, 0, Math.PI * 2); ctx.fill();
      // Long clawed arm reaching out of the dark.
      ctx.strokeStyle = color; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + 40, cy + 6);
      ctx.quadraticCurveTo(cx + 68, cy + 16, cx + 80, cy + 34);
      ctx.stroke();
      ctx.lineWidth = 4;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + 80, cy + 34);
        ctx.lineTo(cx + 92 + i * 4, cy + 48 + Math.abs(i) * -4);
        ctx.stroke();
      }
      break;
    }
    case 'Shadow Pup': {
      // Round pup body, floppy ears, stub tail wagging up, tongue out:
      // a scrap of night that learned to bark, not a small wolf.
      body(44, 32, 18); head(40, -14, 25); legs(26, 18);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(cx + 40 + s * 24, cy - 12, 10, 24, s * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 42, cy + 12);
      ctx.quadraticCurveTo(cx - 62, cy - 2, cx - 58, cy - 24);
      ctx.stroke();
      ctx.fillStyle = '#e88aa0';
      ctx.beginPath(); ctx.ellipse(cx + 58, cy + 2, 7, 11, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd65a';
      ctx.beginPath(); ctx.arc(cx + 48, cy - 18, 4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'Mist Lynx': {
      // Tall ear tufts, cheek ruff, bobtail, faint spots: the lynx is
      // all ears and attitude, nothing like the pup.
      body(46, 29, 18); head(42, -16, 23); legs(28, 22);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + 42 + s * 15 - 8, cy - 32);
        ctx.lineTo(cx + 42 + s * 15, cy - 58);
        ctx.lineTo(cx + 42 + s * 15 + 9, cy - 32);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + 42 + s * 15, cy - 56);
        ctx.lineTo(cx + 42 + s * 19, cy - 72);
        ctx.stroke();
        // Cheek ruff spikes.
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx + 42 + s * 20, cy - 8);
        ctx.lineTo(cx + 42 + s * 36, cy + 2);
        ctx.lineTo(cx + 42 + s * 18, cy + 8);
        ctx.closePath(); ctx.fill();
      }
      // Bobtail with a dark tip.
      ctx.beginPath(); ctx.ellipse(cx - 50, cy + 6, 13, 10, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(40,60,80,0.55)';
      ctx.beginPath(); ctx.ellipse(cx - 58, cy - 1, 7, 6, -0.6, 0, Math.PI * 2); ctx.fill();
      for (const [dx, dy] of [[-22, 8], [2, 20], [-6, 2], [16, 12]]) {
        ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      eye(50, -20);
      break;
    }
    default: {
      body(46, 30); head(42, -12, 24); legs(); eye(50, -16);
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
  drawLanternGlow(ctx, VIEW.w / 2, 362, 24);
  ctx.textAlign = 'center';
  // One formal name on every screen (R3 review): THE LANTERN VALE is the
  // game; "the vale is lit" is only this screen's subtitle.
  ctx.fillStyle = '#fff3cf';
  ctx.font = '800 62px Georgia, serif';
  ctx.fillText('THE LANTERN VALE', VIEW.w / 2, 150);
  ctx.font = 'italic 600 26px Georgia, serif';
  ctx.fillStyle = '#ffe3b0';
  ctx.fillText('The vale is lit — every lantern answers the summit.', VIEW.w / 2, 196);
  // Stage marker, earned piece by piece: JOURNEY COMPLETE for finishing
  // the chain, FULL COLLECTION only when every lantern and creature is in.
  const collected = state.lanternsLit >= LANTERN_TOTAL && state.creaturesMet >= CREATURES.length;
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillStyle = '#ffd65a';
  ctx.fillText(collected ? '— JOURNEY COMPLETE · FULL COLLECTION —' : '— JOURNEY COMPLETE —', VIEW.w / 2, 238);
  // Four region stamps: the journey's chapters, each sealed as crossed.
  ctx.font = '800 17px system-ui, sans-serif';
  REGIONS.forEach((r, i) => {
    // A stamp is earned only when every quest in that region is done —
    // the chain completes in order, so done ids are 1..questsDone.
    const regionQuests = QUESTS.filter((q) => q.region === r.name);
    const sealed = regionQuests.length > 0 && regionQuests.every((q) => q.id <= state.questsDone);
    const sx = VIEW.w / 2 + (i - 1.5) * 232;
    ctx.save();
    ctx.translate(sx, 292);
    ctx.rotate((i % 2 ? 1 : -1) * 0.045);
    ctx.strokeStyle = sealed ? 'rgba(255,214,90,0.9)' : 'rgba(200,190,170,0.45)';
    ctx.lineWidth = 2.5;
    roundRect(ctx, -104, -24, 208, 48, 10); ctx.stroke();
    ctx.fillStyle = sealed ? '#ffe9b8' : 'rgba(220,210,190,0.55)';
    ctx.fillText(`${sealed ? '✓' : '·'} ${r.name.toUpperCase()}`, 0, 7);
    ctx.restore();
  });
  // Settlement ledger card.
  const cardW = 640, cardH = 300, x = VIEW.w / 2 - cardW / 2, y = 400;
  ctx.fillStyle = 'rgba(253,246,223,0.96)';
  roundRect(ctx, x, y, cardW, cardH, 22); ctx.fill();
  ctx.strokeStyle = '#b98a4a';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, cardW, cardH, 22); ctx.stroke();
  // S is earned, not default: all quests, all lanterns, all creatures.
  const full = state.questsDone >= QUESTS.length && state.lanternsLit >= LANTERN_TOTAL && state.creaturesMet >= CREATURES.length;
  const grade = full ? 'S' : state.questsDone >= Math.ceil(QUESTS.length * 0.73) ? 'A' : 'B';
  ctx.fillStyle = '#a33b2a';
  ctx.font = '800 96px Georgia, serif';
  ctx.fillText(grade, x + 96, y + 138);
  ctx.fillStyle = '#8a6428';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText('RANK', x + 96, y + 172);
  // The rank explains itself on its face (R3 review).
  ctx.fillStyle = '#8a6428';
  ctx.font = 'italic 600 16px Georgia, serif';
  ctx.fillText('S = every quest, lantern', x + 96, y + 202);
  ctx.fillText('and creature complete', x + 96, y + 224);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#4a3208';
  ctx.font = '700 26px system-ui, sans-serif';
  const rows = [
    ['Quests completed', `${state.questsDone} / ${QUESTS.length}`],
    ['Lanterns lit', `${state.lanternsLit} / ${LANTERN_TOTAL}`],
    ['Creatures met', `${state.creaturesMet} / ${CREATURES.length}`],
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
