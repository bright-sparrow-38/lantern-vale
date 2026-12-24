// Lantern Vale — rendering. Oblique 2.5D: the ground squashes toward the
// horizon, everything standing casts a shadow and rises toward the sky.
// All art is procedural canvas drawing; there are no image files.

import { WORLD, REGIONS, MATERIALS, BAND, TAGLINE } from './data.js';
import { ROAD_EDGES, ROAD_NODES } from './world.js';

export const SQUASH = 0.74;
export const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

// Oblique projection with a real horizon: ground far north compresses
// toward the ridge line instead of running off the top of the screen.
export function project(G, x, y) {
  const d = y - G.cam.y;
  const sy = d >= 0
    ? G.H * 0.56 + d * 0.78
    : G.H * 0.56 - 300 * (1 - Math.exp(d / 620));
  return { x: x - G.cam.x + G.W / 2, y: sy };
}

// Standing things shrink with distance, matching the ground compression.
export function depthScale(G, y) {
  const d = y - G.cam.y;
  if (d >= 0) return Math.min(1.18, 1 + d / 2600);
  return 0.42 + 0.58 * Math.exp(d / 640);
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.save();
  ctx.shadowColor = 'rgba(40,30,10,0.35)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = `rgba(255,250,238,${alpha})`;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(146,104,52,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, size, color = '#3a2c18', weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Daylight factor 0..1 from the clock; drives sky, tint and lantern glow.
export function daylight(hour) {
  const t = (hour - 6) / 12; // 6h dawn, 18h dusk
  return Math.max(0, Math.min(1, Math.sin(Math.max(0, Math.min(1, t)) * Math.PI) * 1.25));
}

function drawSky(G, horizonOnly = false) {
  const { ctx, W, H } = G;
  const day = daylight(G.hour);
  if (!horizonOnly) {
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.42);
  sky.addColorStop(0, day > 0.5 ? '#7ec8f2' : '#2c3e63');
  sky.addColorStop(0.6, day > 0.5 ? '#bfe6f7' : '#5a5a86');
  sky.addColorStop(1, day > 0.5 ? '#fdf3d8' : '#c97b5a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Sun (or moon) with a soft halo.
  const sunX = W * (0.14 + 0.72 * ((G.hour - 6) / 12));
  const sunY = H * 0.3 - Math.sin(Math.max(0, Math.min(1, (G.hour - 6) / 12)) * Math.PI) * H * 0.2;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  halo.addColorStop(0, day > 0.25 ? 'rgba(255,236,170,0.95)' : 'rgba(220,230,255,0.8)');
  halo.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = day > 0.25 ? '#fff3c4' : '#e8eefc';
  ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, 7); ctx.fill();

  // Clouds drift with the camera, slower than the land.
  ctx.fillStyle = `rgba(255,255,255,${0.55 + day * 0.4})`;
  for (let i = 0; i < 7; i++) {
    const cx = ((hash(i * 3 + 1) * (W + 420) - G.cam.x * 0.06 - G.time * 4) % (W + 420) + W + 420) % (W + 420) - 210;
    const cy = 34 + hash(i * 7 + 2) * 92;
    const s = 0.7 + hash(i * 5) * 0.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 20 * s, 0, 0, 7);
    ctx.ellipse(cx + 44 * s, cy + 6, 52 * s, 16 * s, 0, 0, 7);
    ctx.ellipse(cx - 48 * s, cy + 7, 46 * s, 14 * s, 0, 0, 7);
    ctx.fill();
  }

  }
  // The Snow Ridge horizon: two ranges, snow on the far one, pines on the near.
  const base = H * 0.335;
  const par = -G.cam.x * 0.045;
  const range = (lift, color, snow, seed) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-40, base + 30);
    const peaks = [];
    for (let x = -40; x <= W + 40; x += 90) {
      const px = x + ((par % 90) + 90) % 90 - 45;
      const idx = Math.floor((x - par) / 90);
      const py = base - lift - hash(idx * 13 + seed) * 105;
      peaks.push([px, py]);
      ctx.lineTo(px, py);
      ctx.lineTo(px + 45, base - lift * 0.35 - hash(idx * 17 + seed) * 34);
    }
    ctx.lineTo(W + 40, base + 30);
    ctx.closePath();
    ctx.fill();
    if (snow) {
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      for (const [px, py] of peaks) {
        if (py > base - lift - 42) continue;
        ctx.beginPath();
        ctx.moveTo(px - 26, py + 34);
        ctx.lineTo(px, py);
        ctx.lineTo(px + 26, py + 34);
        ctx.lineTo(px + 10, py + 26);
        ctx.lineTo(px, py + 36);
        ctx.lineTo(px - 12, py + 25);
        ctx.closePath();
        ctx.fill();
      }
    }
  };
  range(88, day > 0.4 ? '#8fb4d8' : '#46587e', true, 3);
  range(26, day > 0.4 ? '#5d8a68' : '#33475a', false, 11);
}

function drawGround(G) {
  const { ctx } = G;
  for (const r of REGIONS) {
    const a = project(G, r.x, r.y);
    const b = project(G, r.x + r.w, r.y + r.h);
    if (b.x < 0 || a.x > G.W || b.y < 0 || a.y > G.H) continue;
    const grad = ctx.createLinearGradient(0, a.y, 0, b.y);
    grad.addColorStop(0, r.ground);
    grad.addColorStop(1, r.ground2);
    ctx.fillStyle = grad;
    ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
    // Soft meadow patches, fixed to the land by a hash grid.
    const cell = 210;
    const x0 = Math.floor(Math.max(r.x, G.cam.x - G.W / 2) / cell);
    const x1 = Math.floor(Math.min(r.x + r.w, G.cam.x + G.W / 2) / cell);
    const y0 = Math.floor(Math.max(r.y, G.cam.y - G.H) / cell);
    const y1 = Math.floor(Math.min(r.y + r.h, G.cam.y + G.H) / cell);
    for (let gx = x0; gx <= x1; gx++) {
      for (let gy = y0; gy <= y1; gy++) {
        const h = hash(gx * 31 + gy * 57 + r.x);
        if (h < 0.42) continue;
        const p = project(G, gx * cell + h * 130, gy * cell + hash(gx + gy * 9) * 130);
        ctx.fillStyle = h > 0.72 ? 'rgba(255,255,255,0.13)' : 'rgba(60,90,40,0.10)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 74 + h * 60, 30 + h * 22, 0, 0, 7);
        ctx.fill();
      }
    }
  }

  // Roads: pale packed earth with a darker worn centre.
  const nodeById = new Map(ROAD_NODES.map((n) => [n.id, n]));
  ctx.lineCap = 'round';
  for (const [a, b] of ROAD_EDGES) {
    const A = nodeById.get(a), B = nodeById.get(b);
    const pa = project(G, A.x, A.y), pb = project(G, B.x, B.y);
    const mx = (pa.x + pb.x) / 2 + (hash(a.length * 7 + b.length) - 0.5) * 90;
    const my = (pa.y + pb.y) / 2 + (hash(a.length + b.length * 11) - 0.5) * 50;
    for (const [w, color] of [[34, 'rgba(196,164,110,0.85)'], [24, 'rgba(222,196,146,0.95)']]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.quadraticCurveTo(mx, my, pb.x, pb.y);
      ctx.stroke();
    }
  }

  // Lake and pond, with a bright rim and moving glints.
  for (const lake of [G.world.lake, G.world.pond]) {
    const p = project(G, lake.x, lake.y);
    if (p.x < -lake.rx || p.x > G.W + lake.rx) continue;
    const grad = ctx.createRadialGradient(p.x, p.y - 20, 30, p.x, p.y, lake.rx);
    grad.addColorStop(0, '#bfeef7');
    grad.addColorStop(0.75, '#6fc3dd');
    grad.addColorStop(1, '#4a9ec4');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, lake.rx, lake.ry * SQUASH, 0, 0, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const gx = p.x + (hash(i * 19 + lake.x) - 0.5) * lake.rx * 1.3;
      const gy = p.y + (hash(i * 23) - 0.5) * lake.ry * SQUASH;
      const len = 26 + 18 * Math.sin(G.time * 1.6 + i * 2.1);
      ctx.beginPath(); ctx.moveTo(gx - len / 2, gy); ctx.lineTo(gx + len / 2, gy); ctx.stroke();
    }
  }
}

function shadow(ctx, x, y, rx) {
  ctx.fillStyle = 'rgba(50,60,40,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, rx * 0.34, 0, 0, 7);
  ctx.fill();
}

function drawTree(G, t, p) {
  const { ctx } = G;
  const s = t.s;
  shadow(ctx, p.x + 8 * s, p.y, 30 * s);
  if (t.kind === 'pine') {
    ctx.fillStyle = '#6a4a32';
    ctx.fillRect(p.x - 4 * s, p.y - 26 * s, 8 * s, 26 * s);
    const tiers = [[46, 30], [36, 62], [25, 92]];
    for (const [w, lift] of tiers) {
      ctx.fillStyle = '#2e5d46';
      ctx.beginPath();
      ctx.moveTo(p.x - w * s, p.y - lift * s);
      ctx.lineTo(p.x, p.y - (lift + 52) * s);
      ctx.lineTo(p.x + w * s, p.y - lift * s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.moveTo(p.x - w * 0.45 * s, p.y - (lift + 30) * s);
      ctx.lineTo(p.x, p.y - (lift + 52) * s);
      ctx.lineTo(p.x + w * 0.45 * s, p.y - (lift + 30) * s);
      ctx.closePath(); ctx.fill();
    }
  } else if (t.kind === 'bamboo') {
    for (let i = -2; i <= 2; i++) {
      const bx = p.x + i * 13 * s;
      const h = (118 + hash(t.x + i) * 46) * s;
      const sway = Math.sin(G.time * 0.9 + t.x * 0.01 + i) * 4;
      ctx.strokeStyle = i % 2 ? '#4d9a4d' : '#67b95c';
      ctx.lineWidth = 7 * s;
      ctx.beginPath();
      ctx.moveTo(bx, p.y);
      ctx.quadraticCurveTo(bx + sway * 0.4, p.y - h * 0.6, bx + sway, p.y - h);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(30,80,30,0.5)';
      ctx.lineWidth = 2;
      for (let j = 1; j < 4; j++) {
        const yy = p.y - (h * j) / 4;
        ctx.beginPath(); ctx.moveTo(bx - 4 * s, yy); ctx.lineTo(bx + 4 * s, yy); ctx.stroke();
      }
      ctx.fillStyle = '#7cc96a';
      for (let j = 0; j < 4; j++) {
        const lx = bx + sway + (hash(t.y + i * 7 + j) - 0.5) * 44 * s;
        const ly = p.y - h + j * 15 * s;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 17 * s, 5 * s, (hash(j + i) - 0.5) * 1.2, 0, 7);
        ctx.fill();
      }
    }
  } else if (t.kind === 'willow') {
    ctx.fillStyle = '#7a5a3c';
    ctx.beginPath();
    ctx.moveTo(p.x - 7 * s, p.y);
    ctx.quadraticCurveTo(p.x - 3 * s, p.y - 52 * s, p.x + 4 * s, p.y - 74 * s);
    ctx.lineTo(p.x + 10 * s, p.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(96,168,110,0.85)';
    ctx.lineWidth = 5 * s;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(p.x + 2 * s, p.y - 76 * s);
      ctx.quadraticCurveTo(p.x + i * 15 * s, p.y - 52 * s, p.x + i * 17 * s, p.y - 8 * s);
      ctx.stroke();
    }
    ctx.fillStyle = '#79bd7e';
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 80 * s, 44 * s, 20 * s, 0, 0, 7); ctx.fill();
  } else {
    // Plum tree, village pink.
    ctx.fillStyle = '#6a4a32';
    ctx.beginPath();
    ctx.moveTo(p.x - 5 * s, p.y);
    ctx.quadraticCurveTo(p.x, p.y - 40 * s, p.x + 6 * s, p.y - 58 * s);
    ctx.lineTo(p.x + 11 * s, p.y);
    ctx.closePath(); ctx.fill();
    const blobs = [[0, -78, 33], [-27, -62, 24], [27, -64, 25], [-10, -94, 22], [13, -92, 21]];
    for (const [dx, dy, r] of blobs) {
      ctx.fillStyle = '#f4a9c4';
      ctx.beginPath(); ctx.arc(p.x + dx * s, p.y + dy * s, r * s, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.arc(p.x + (dx - 8) * s, p.y + (dy - 9) * s, r * 0.55 * s, 0, 7); ctx.fill();
    }
  }
}

function drawHouse(G, h, p) {
  const { ctx } = G;
  const s = h.s;
  shadow(ctx, p.x + 14 * s, p.y, 78 * s);
  // Walls with a warm gradient, timber frame, glowing windows.
  const wall = ctx.createLinearGradient(p.x, p.y - 74 * s, p.x, p.y);
  wall.addColorStop(0, '#fff6e0');
  wall.addColorStop(1, '#ecd9ae');
  ctx.fillStyle = wall;
  ctx.fillRect(p.x - 62 * s, p.y - 74 * s, 124 * s, 74 * s);
  ctx.strokeStyle = 'rgba(120,84,44,0.7)';
  ctx.lineWidth = 3;
  ctx.strokeRect(p.x - 62 * s, p.y - 74 * s, 124 * s, 74 * s);
  ctx.beginPath();
  ctx.moveTo(p.x - 62 * s, p.y - 38 * s); ctx.lineTo(p.x + 62 * s, p.y - 38 * s);
  ctx.stroke();
  // Roof: two slabs with upturned eaves and a ridge beam.
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(p.x - 82 * s, p.y - 66 * s);
  ctx.quadraticCurveTo(p.x - 40 * s, p.y - 104 * s, p.x, p.y - 112 * s);
  ctx.quadraticCurveTo(p.x + 40 * s, p.y - 104 * s, p.x + 82 * s, p.y - 66 * s);
  ctx.quadraticCurveTo(p.x + 40 * s, p.y - 80 * s, p.x, p.y - 84 * s);
  ctx.quadraticCurveTo(p.x - 40 * s, p.y - 80 * s, p.x - 82 * s, p.y - 66 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 112 * s);
  ctx.quadraticCurveTo(p.x + 40 * s, p.y - 104 * s, p.x + 82 * s, p.y - 66 * s);
  ctx.quadraticCurveTo(p.x + 40 * s, p.y - 80 * s, p.x, p.y - 84 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(p.x - 30 * s, p.y - 118 * s, 60 * s, 7 * s);
  // Door and windows.
  ctx.fillStyle = '#7a5230';
  rr(ctx, p.x - 13 * s, p.y - 46 * s, 26 * s, 46 * s, 5 * s); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  rr(ctx, p.x - 48 * s, p.y - 58 * s, 24 * s, 24 * s, 3 * s); ctx.fill();
  rr(ctx, p.x + 24 * s, p.y - 58 * s, 24 * s, 24 * s, 3 * s); ctx.fill();
  ctx.strokeStyle = 'rgba(120,84,44,0.8)';
  ctx.lineWidth = 2;
  ctx.strokeRect(p.x - 48 * s, p.y - 58 * s, 24 * s, 24 * s);
  ctx.strokeRect(p.x + 24 * s, p.y - 58 * s, 24 * s, 24 * s);
  // A string of paper lanterns under the eaves — the village signature.
  for (let i = 0; i < 5; i++) {
    const lx = p.x + (-52 + i * 26) * s;
    const ly = p.y - 62 * s + Math.sin(G.time * 1.4 + h.v * 9 + i) * 1.6;
    lanternShape(ctx, lx, ly, 8.5 * s, ['#ff7a59', '#ffb84d', '#ff5a7a'][i % 3], true);
  }
}

export function lanternShape(ctx, x, y, r, color, lit) {
  if (lit) {
    const glow = ctx.createRadialGradient(x, y, 1, x, y, r * 3.4);
    glow.addColorStop(0, 'rgba(255,196,90,0.55)');
    glow.addColorStop(1, 'rgba(255,196,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8);
  }
  ctx.fillStyle = lit ? color : '#cbbfa8';
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.82, r, 0, 0, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,20,0.45)';
  ctx.lineWidth = Math.max(1, r * 0.09);
  for (const k of [-0.45, 0, 0.45]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(r * 0.82 * (1 - Math.abs(k))) + 0.5, r, 0, 0, 7);
    ctx.stroke();
    void k;
  }
  ctx.fillStyle = '#8c5a2a';
  ctx.fillRect(x - r * 0.34, y - r - r * 0.22, r * 0.68, r * 0.24);
  ctx.fillRect(x - r * 0.34, y + r, r * 0.68, r * 0.2);
  ctx.strokeStyle = '#c96f2e';
  ctx.lineWidth = Math.max(1.4, r * 0.14);
  ctx.beginPath();
  ctx.moveTo(x, y + r * 1.2);
  ctx.lineTo(x, y + r * 1.75);
  ctx.stroke();
}

function drawGreatLantern(G, l, p) {
  const { ctx } = G;
  shadow(ctx, p.x + 8, p.y, 34);
  ctx.fillStyle = '#6a4a32';
  ctx.fillRect(p.x - 5, p.y - 118, 10, 118);
  ctx.fillRect(p.x - 34, p.y - 124, 68, 8);
  // Stone base.
  ctx.fillStyle = '#9aa4ac';
  ctx.beginPath(); ctx.ellipse(p.x, p.y - 4, 30, 11, 0, 0, 7); ctx.fill();
  const bob = Math.sin(G.time * 1.2 + l.x * 0.01) * 2;
  lanternShape(ctx, p.x, p.y - 88 + bob, 30, '#ff8a4d', l.lit);
  if (!l.lit) {
    // A gentle question mark of light: this one still sleeps.
    const pulse = 0.6 + 0.4 * Math.sin(G.time * 3);
    ctx.fillStyle = `rgba(255,170,60,${pulse})`;
    ctx.beginPath(); ctx.arc(p.x, p.y - 152 + bob, 11, 0, 7); ctx.fill();
    text(ctx, '!', p.x, p.y - 151 + bob, 17, '#fff', 900, 'center');
  }
}

function drawLandmark(G, kind, p) {
  const { ctx } = G;
  if (kind === 'tower') {
    shadow(ctx, p.x + 20, p.y, 110);
    const tiers = [[96, 0], [76, -88], [56, -164]];
    tiers.forEach(([w, lift], i) => {
      ctx.fillStyle = i % 2 ? '#f7ead0' : '#fff6e0';
      ctx.fillRect(p.x - w / 2, p.y + lift - 78, w, 78);
      ctx.strokeStyle = 'rgba(120,84,44,0.7)';
      ctx.lineWidth = 3;
      ctx.strokeRect(p.x - w / 2, p.y + lift - 78, w, 78);
      ctx.fillStyle = '#b03a3a';
      ctx.beginPath();
      ctx.moveTo(p.x - w / 2 - 26, p.y + lift - 70);
      ctx.quadraticCurveTo(p.x, p.y + lift - 118, p.x + w / 2 + 26, p.y + lift - 70);
      ctx.quadraticCurveTo(p.x, p.y + lift - 88, p.x - w / 2 - 26, p.y + lift - 70);
      ctx.closePath(); ctx.fill();
      for (let j = -1; j <= 1; j++) {
        lanternShape(ctx, p.x + j * (w / 2 - 8), p.y + lift - 52, 10, '#ffb84d', true);
      }
    });
    lanternShape(ctx, p.x, p.y - 282, 34, '#ff7a59', true);
    ctx.strokeStyle = '#8c5a2a';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 316); ctx.lineTo(p.x, p.y - 252); ctx.stroke();
  } else if (kind === 'shrine') {
    shadow(ctx, p.x + 12, p.y, 84);
    ctx.fillStyle = '#a83a32';
    ctx.fillRect(p.x - 66, p.y - 128, 13, 128);
    ctx.fillRect(p.x + 53, p.y - 128, 13, 128);
    ctx.beginPath();
    ctx.moveTo(p.x - 92, p.y - 132);
    ctx.quadraticCurveTo(p.x, p.y - 152, p.x + 92, p.y - 132);
    ctx.lineTo(p.x + 92, p.y - 116);
    ctx.quadraticCurveTo(p.x, p.y - 134, p.x - 92, p.y - 116);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(p.x - 66, p.y - 102, 132, 9);
    lanternShape(ctx, p.x - 40, p.y - 76, 13, '#ffb84d', true);
    lanternShape(ctx, p.x + 40, p.y - 76, 13, '#ffb84d', true);
    // Shrine stone and snow cap.
    ctx.fillStyle = '#8d99a4';
    rr(ctx, p.x - 26, p.y - 52, 52, 52, 6); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 54, 32, 9, 0, 0, 7); ctx.fill();
    lanternShape(ctx, p.x, p.y - 30, 12, '#ff8a4d', true);
  } else if (kind === 'mill') {
    shadow(ctx, p.x + 16, p.y, 76);
    ctx.fillStyle = '#f2e3c2';
    ctx.beginPath();
    ctx.moveTo(p.x - 44, p.y);
    ctx.lineTo(p.x - 26, p.y - 148);
    ctx.lineTo(p.x + 26, p.y - 148);
    ctx.lineTo(p.x + 44, p.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,84,44,0.7)';
    ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#3f7d3a';
    ctx.beginPath();
    ctx.moveTo(p.x - 40, p.y - 144);
    ctx.lineTo(p.x, p.y - 196);
    ctx.lineTo(p.x + 40, p.y - 144);
    ctx.closePath(); ctx.fill();
    // Reed sails turning in the bamboo wind.
    const hub = { x: p.x, y: p.y - 158 };
    for (let i = 0; i < 4; i++) {
      const a = G.time * 0.55 + (i * Math.PI) / 2;
      const ex = hub.x + Math.cos(a) * 86;
      const ey = hub.y + Math.sin(a) * 86;
      ctx.strokeStyle = '#8c5a2a';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(hub.x, hub.y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.fillStyle = 'rgba(246,231,200,0.92)';
      const px = Math.cos(a + Math.PI / 2) * 22;
      const py = Math.sin(a + Math.PI / 2) * 22;
      ctx.beginPath();
      ctx.moveTo(hub.x + Math.cos(a) * 26, hub.y + Math.sin(a) * 26);
      ctx.lineTo(ex, ey);
      ctx.lineTo(ex + px, ey + py);
      ctx.lineTo(hub.x + Math.cos(a) * 26 + px, hub.y + Math.sin(a) * 26 + py);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#8c5a2a';
    ctx.beginPath(); ctx.arc(hub.x, hub.y, 9, 0, 7); ctx.fill();
    lanternShape(ctx, p.x - 34, p.y - 40, 11, '#ffb84d', true);
    lanternShape(ctx, p.x + 34, p.y - 40, 11, '#ffb84d', true);
  } else if (kind === 'pier') {
    // Planks out over the mirror water, a boat, two lantern posts.
    ctx.fillStyle = '#9a7448';
    ctx.beginPath();
    ctx.moveTo(p.x - 90, p.y + 26);
    ctx.lineTo(p.x + 120, p.y - 6);
    ctx.lineTo(p.x + 132, p.y + 16);
    ctx.lineTo(p.x - 78, p.y + 48);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,64,36,0.6)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      ctx.beginPath();
      ctx.moveTo(p.x - 86 + t * 210, p.y + 30 - t * 32);
      ctx.lineTo(p.x - 74 + t * 210, p.y + 50 - t * 32);
      ctx.stroke();
    }
    for (const dx of [-60, 40, 118]) {
      ctx.fillStyle = '#6a4a32';
      ctx.fillRect(p.x + dx - 3, p.y - 66 - dx * 0.14, 6, 66);
      lanternShape(ctx, p.x + dx, p.y - 76 - dx * 0.14, 12, '#ffb84d', true);
    }
    // Little boat bobbing.
    const bob = Math.sin(G.time * 1.3) * 3;
    ctx.fillStyle = '#7a5230';
    ctx.beginPath();
    ctx.moveTo(p.x + 60, p.y + 62 + bob);
    ctx.quadraticCurveTo(p.x + 110, p.y + 84 + bob, p.x + 168, p.y + 58 + bob);
    ctx.lineTo(p.x + 152, p.y + 42 + bob);
    ctx.lineTo(p.x + 76, p.y + 44 + bob);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a4632';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(p.x + 114, p.y + 44 + bob); ctx.lineTo(p.x + 114, p.y - 16 + bob); ctx.stroke();
    ctx.fillStyle = '#fdf6e3';
    ctx.beginPath();
    ctx.moveTo(p.x + 116, p.y - 14 + bob);
    ctx.lineTo(p.x + 116, p.y + 38 + bob);
    ctx.lineTo(p.x + 150, p.y + 38 + bob);
    ctx.closePath(); ctx.fill();
  }
}

const LANDMARKS = [
  { kind: 'tower', x: 760, y: 1980, name: 'Grand Lantern Tower' },
  { kind: 'shrine', x: 620, y: 470, name: 'Ridge Shrine' },
  { kind: 'mill', x: 2920, y: 480, name: 'Windmill of Reeds' },
  { kind: 'pier', x: 2720, y: 2020, name: 'Mirror Lake Pier' },
];

function drawNode(G, n, p) {
  const { ctx } = G;
  if (!n.ready) return;
  const mat = MATERIALS[n.mat];
  const pulse = 0.75 + 0.25 * Math.sin(G.time * 3 + n.id);
  const glow = ctx.createRadialGradient(p.x, p.y - 16, 2, p.x, p.y - 16, 44 * pulse);
  glow.addColorStop(0, mat.color + 'cc');
  glow.addColorStop(1, mat.color + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(p.x - 48, p.y - 64, 96, 96);
  shadow(ctx, p.x, p.y, 20);
  if (n.mat === 'herb') {
    ctx.strokeStyle = '#3f9a4d';
    ctx.lineWidth = 4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo(p.x + i * 9, p.y - 22, p.x + i * 14, p.y - 36 - Math.abs(i) * -4);
      ctx.stroke();
    }
    ctx.fillStyle = '#b8ffb0';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.arc(p.x + i * 15, p.y - 40, 7, 0, 7); ctx.fill();
    }
  } else if (n.mat === 'ore') {
    ctx.fillStyle = '#7d8a96';
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 6, 26, 14, 0, 0, 7); ctx.fill();
    for (const [dx, h, lean] of [[-12, 34, -8], [2, 46, 2], [14, 28, 10]]) {
      ctx.fillStyle = '#bfe6ff';
      ctx.beginPath();
      ctx.moveTo(p.x + dx - 8, p.y - 8);
      ctx.lineTo(p.x + dx + lean, p.y - h);
      ctx.lineTo(p.x + dx + 9, p.y - 8);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.moveTo(p.x + dx + lean, p.y - h);
      ctx.lineTo(p.x + dx + 9, p.y - 8);
      ctx.lineTo(p.x + dx + 1, p.y - 8);
      ctx.closePath(); ctx.fill();
    }
  } else if (n.mat === 'bamboo') {
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = '#8fd45e';
      ctx.beginPath();
      ctx.moveTo(p.x + i * 15 - 8, p.y);
      ctx.quadraticCurveTo(p.x + i * 15, p.y - 44, p.x + i * 15 + 8, p.y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(50,110,40,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p.x + i * 15 - 6, p.y - 16); ctx.lineTo(p.x + i * 15 + 6, p.y - 16); ctx.stroke();
    }
  } else if (n.mat === 'reed') {
    ctx.strokeStyle = '#5aa88c';
    ctx.lineWidth = 4;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(p.x + i * 8, p.y);
      ctx.quadraticCurveTo(p.x + i * 10, p.y - 34, p.x + i * 13, p.y - 52);
      ctx.stroke();
      ctx.fillStyle = '#e8f6ee';
      ctx.beginPath(); ctx.ellipse(p.x + i * 13, p.y - 56, 5, 11, i * 0.12, 0, 7); ctx.fill();
    }
  } else if (n.mat === 'ember') {
    ctx.fillStyle = '#5a4632';
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 4, 22, 10, 0, 0, 7); ctx.fill();
    for (const [dx, dy, r] of [[-10, -14, 9], [4, -20, 12], [14, -10, 7]]) {
      ctx.fillStyle = '#ff9a4d';
      ctx.beginPath(); ctx.arc(p.x + dx, p.y + dy, r, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath(); ctx.arc(p.x + dx - 2, p.y + dy - 3, r * 0.45, 0, 7); ctx.fill();
    }
  } else {
    // Snowcap mushroom.
    ctx.fillStyle = '#f2e3c2';
    ctx.fillRect(p.x - 6, p.y - 22, 12, 22);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 24, 24, 13, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(140,170,200,0.7)';
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#bcd6ea';
    ctx.beginPath(); ctx.arc(p.x - 8, p.y - 30, 4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x + 9, p.y - 27, 3, 0, 7); ctx.fill();
  }
  // Sparkles so the eye finds it at distance.
  ctx.fillStyle = 'rgba(255,255,220,0.95)';
  for (let i = 0; i < 3; i++) {
    const a = G.time * 2 + n.id + i * 2.1;
    const sx = p.x + Math.cos(a) * 24;
    const sy = p.y - 30 + Math.sin(a * 1.3) * 12;
    ctx.beginPath(); ctx.arc(sx, sy, 2.6, 0, 7); ctx.fill();
  }
}

export function drawCreatureShape(ctx, kind, color, x, y, s, phase, dir = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * s, s);
  const bob = Math.sin(phase) * 2;
  ctx.translate(0, bob);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (kind === 'deer' || kind === 'goat') {
    ctx.lineWidth = 6.5;
    ctx.strokeStyle = color;
    for (const lx of [-24, -13, 16, 27]) {
      ctx.beginPath(); ctx.moveTo(lx, -18); ctx.lineTo(lx + Math.sin(phase + lx) * 5, 0); ctx.stroke();
    }
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(0, -30, 37, 18, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,244,214,0.85)';
    ctx.beginPath(); ctx.ellipse(-4, -24, 24, 10, 0, 0, 7); ctx.fill();
    // Neck rising to a proud head.
    ctx.strokeStyle = color;
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(28, -38); ctx.quadraticCurveTo(40, -52, 44, -62); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(48, -64, 13, 9.5, 0.35, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(38, -70, 8, 4.5, -0.7, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8c5a2a';
    ctx.lineWidth = 3.4;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(44, -72);
      ctx.quadraticCurveTo(38 + sgn * 6, -94, 28 + sgn * 12, -102);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(38 + sgn * 4, -86);
      ctx.lineTo(44 + sgn * 12, -96);
      ctx.stroke();
    }
    if (kind === 'deer') {
      lanternShape(ctx, 20, -88, 7, '#ffb84d', true);
      lanternShape(ctx, 52, -82, 6, '#ff8a4d', true);
    }
    ctx.fillStyle = '#3a2c18';
    ctx.beginPath(); ctx.arc(52, -66, 2.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(59, -60, 2.2, 0, 7); ctx.fill();
  } else if (kind === 'fox' || kind === 'cat' || kind === 'otter') {
    ctx.beginPath(); ctx.ellipse(0, -16, 24, 12, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(24, -26, 10, 0, 7); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(17, -33); ctx.lineTo(19, -44); ctx.lineTo(24, -35);
    ctx.moveTo(25, -35); ctx.lineTo(30, -44); ctx.lineTo(31, -33);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-22, -18);
    ctx.quadraticCurveTo(-40, -26 + Math.sin(phase * 1.4) * 5, -44, -10);
    ctx.stroke();
    if (kind === 'fox') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-44, -10, 6, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#3a2c18';
    ctx.beginPath(); ctx.arc(28, -27, 2, 0, 7); ctx.fill();
  } else if (kind === 'panda') {
    ctx.beginPath(); ctx.ellipse(0, -20, 27, 19, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(24, -34, 14, 0, 7); ctx.fill();
    ctx.fillStyle = '#333';
    ctx.beginPath(); ctx.arc(14, -46, 6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(34, -46, 6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(28, -36, 4.6, 6, 0.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -14, 12, 9, 0, 0, 7); ctx.fill();
  } else if (kind === 'crane' || kind === 'owl' || kind === 'moth') {
    ctx.beginPath(); ctx.ellipse(0, -22, 20, 12, -0.2, 0, 7); ctx.fill();
    const flap = Math.sin(phase * 2.2) * 14;
    ctx.beginPath();
    ctx.moveTo(-4, -28);
    ctx.quadraticCurveTo(-34, -48 - flap, -48, -30 - flap);
    ctx.quadraticCurveTo(-24, -22, -2, -18);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(14, -30);
    ctx.quadraticCurveTo(28, -44, 34, -40);
    ctx.stroke();
    ctx.fillStyle = '#e8a04c';
    ctx.beginPath();
    ctx.moveTo(36, -42); ctx.lineTo(50, -38); ctx.lineTo(36, -35);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8c5a2a';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-2, -12); ctx.lineTo(-6, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -12); ctx.lineTo(8, 0); ctx.stroke();
  } else if (kind === 'frog') {
    ctx.beginPath(); ctx.ellipse(0, -12, 20, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-9, -24, 6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(9, -24, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#20301c';
    ctx.beginPath(); ctx.arc(-9, -24, 3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(9, -24, 3, 0, 7); ctx.fill();
  } else {
    // Koi, gliding.
    ctx.beginPath(); ctx.ellipse(0, -8, 26, 10, 0, 0, 7); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-24, -8);
    ctx.lineTo(-40, -18 + Math.sin(phase * 2) * 4);
    ctx.lineTo(-40, 2 + Math.sin(phase * 2) * 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3d8';
    ctx.beginPath(); ctx.ellipse(6, -10, 10, 5, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawBeast(G, b, p) {
  const { ctx } = G;
  if (b.dead) return;
  shadow(ctx, p.x, p.y, 40);
  const dir = b.vx < -4 ? -1 : 1;
  const lunge = b.state === 'chase' ? Math.sin(G.time * 9 + b.phase) * 3 : Math.sin(G.time * 2 + b.phase) * 1.6;
  ctx.save();
  ctx.translate(p.x, p.y + lunge);
  ctx.scale(dir, 1);
  // Smoke body with a ragged mane.
  ctx.fillStyle = b.hurt > 0 ? '#7a4a5a' : '#33283e';
  ctx.beginPath();
  ctx.ellipse(0, -34, 44, 26, 0, 0, 7);
  ctx.fill();
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.75 + i * 0.22);
    const mx = Math.cos(a) * 40;
    const my = -34 + Math.sin(a) * 24;
    ctx.beginPath();
    ctx.moveTo(mx - 8, my);
    ctx.lineTo(mx + Math.cos(a) * 16, my + Math.sin(a) * 16 - 6);
    ctx.lineTo(mx + 8, my + 4);
    ctx.closePath(); ctx.fill();
  }
  // Legs mid-stride.
  ctx.strokeStyle = '#2a2034';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  for (const [lx, ph] of [[-28, 0], [-14, 2.4], [20, 3.4], [34, 1.2]]) {
    const swing = b.state === 'chase' ? Math.sin(G.time * 10 + ph) * 12 : 0;
    ctx.beginPath();
    ctx.moveTo(lx, -20);
    ctx.lineTo(lx + swing, 0);
    ctx.stroke();
  }
  // Head, horns, ember eyes, teeth.
  ctx.fillStyle = b.hurt > 0 ? '#8a5568' : '#3e3049';
  ctx.beginPath(); ctx.ellipse(44, -52, 22, 17, 0.25, 0, 7); ctx.fill();
  ctx.strokeStyle = '#cbb8d8';
  ctx.lineWidth = 5;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(34 + sgn * 6, -66);
    ctx.quadraticCurveTo(24 + sgn * 10, -88, 34 + sgn * 16, -96);
    ctx.stroke();
  }
  ctx.fillStyle = '#ff5a3a';
  ctx.beginPath(); ctx.arc(52, -56, 4.2, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(40, -58, 3.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(52 + i * 6, -42);
    ctx.lineTo(55 + i * 6, -34);
    ctx.lineTo(58 + i * 6, -42);
    ctx.closePath(); ctx.fill();
  }
  // Tail smoke.
  ctx.strokeStyle = 'rgba(60,45,80,0.75)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-42, -40);
  ctx.quadraticCurveTo(-66, -56 + Math.sin(G.time * 3 + b.phase) * 6, -78, -34);
  ctx.stroke();
  ctx.restore();
  // Health bar when engaged.
  if (b.hp < b.maxHp) {
    ctx.fillStyle = 'rgba(30,20,30,0.65)';
    rr(ctx, p.x - 34, p.y - 116, 68, 9, 4); ctx.fill();
    ctx.fillStyle = '#ff6a4d';
    rr(ctx, p.x - 32, p.y - 114, 64 * Math.max(0, b.hp / b.maxHp), 5, 3); ctx.fill();
  }
}

function drawPerson(G, x, y, opts) {
  const { ctx } = G;
  const s = opts.scale || 1;
  const walk = opts.walk || 0;
  const bob = Math.abs(Math.sin(walk)) * 4 * s;
  shadow(ctx, x, y, 26 * s);
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale((opts.dir || 1) * s, s);
  // Robe: a bell of cloth with a sash.
  const robe = ctx.createLinearGradient(0, -86, 0, 0);
  robe.addColorStop(0, opts.color);
  robe.addColorStop(1, opts.colorDark || opts.color);
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(-13, -84);
  ctx.quadraticCurveTo(-24, -40, -27 + Math.sin(walk) * 4, -2);
  ctx.lineTo(27 - Math.sin(walk) * 4, -2);
  ctx.quadraticCurveTo(24, -40, 13, -84);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,244,214,0.9)';
  ctx.fillRect(-15, -58, 30, 8);
  ctx.fillStyle = '#c96f2e';
  ctx.fillRect(-4, -58, 8, 14);
  // Arms.
  ctx.strokeStyle = opts.color;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  const armSwing = Math.sin(walk) * 9;
  ctx.beginPath(); ctx.moveTo(-12, -78); ctx.lineTo(-24, -46 + armSwing); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -78); ctx.lineTo(24, -46 - armSwing); ctx.stroke();
  // Head, hair bun, face.
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath(); ctx.arc(0, -98, 15, 0, 7); ctx.fill();
  ctx.fillStyle = opts.hair || '#3a2c22';
  ctx.beginPath(); ctx.arc(0, -106, 15, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -120, 7.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#3a2c18';
  ctx.beginPath(); ctx.arc(6, -98, 2.1, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(160,90,60,0.8)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(7, -91, 4, 0.2, 1.6); ctx.stroke();
  if (opts.hat) {
    ctx.fillStyle = '#e8cf96';
    ctx.beginPath(); ctx.ellipse(0, -110, 30, 8, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -116, 16, 9, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#c96f2e';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -112, 17, 5, 0, 0, Math.PI); ctx.stroke();
  }
  ctx.restore();
  return bob;
}

function drawPlayer(G, p) {
  const { ctx } = G;
  const pl = G.player;
  const moving = Math.hypot(pl.vx, pl.vy) > 12;
  if (pl.mounted) {
    // The lantern deer, large and proud; rider above.
    shadow(ctx, p.x, p.y, 58);
    drawCreatureShape(ctx, 'deer', '#e8a04c', p.x, p.y, 1.95, moving ? G.time * 9 : G.time * 1.6, pl.dir);
    // Saddle blanket.
    ctx.fillStyle = '#b03a3a';
    rr(ctx, p.x - 36, p.y - 82, 68, 24, 6); ctx.fill();
    ctx.fillStyle = '#ffb84d';
    ctx.fillRect(p.x - 36, p.y - 62, 68, 5);
    drawPerson(G, p.x - 2, p.y - 64, {
      color: '#1f7a7d', colorDark: '#14555c', scale: 1.02, dir: pl.dir,
      walk: moving ? G.time * 9 : 0, hat: true,
    });
  } else {
    drawPerson(G, p.x, p.y, {
      color: '#1f7a7d', colorDark: '#14555c', scale: 1.18, dir: pl.dir,
      walk: moving ? G.time * 10 : 0, hat: true,
    });
  }
  // Lantern staff in hand; swing arc when attacking.
  const handX = p.x + pl.dir * 30;
  const handY = p.y - (pl.mounted ? 118 : 78);
  const swingT = pl.swing > 0 ? 1 - pl.swing / 0.28 : -1;
  const staffAngle = swingT >= 0
    ? pl.dir * (-1.9 + swingT * 2.6)
    : pl.dir * 0.5 + Math.sin(G.time * 1.8) * 0.06;
  const tipX = handX + Math.sin(staffAngle) * 62;
  const tipY = handY - Math.cos(staffAngle) * 62;
  if (swingT >= 0) {
    ctx.strokeStyle = 'rgba(255,205,110,0.55)';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(handX, handY, 66, pl.dir > 0 ? -2.2 : Math.PI - 0.9, pl.dir > 0 ? -2.2 + swingT * 2.4 : Math.PI - 0.9 - swingT * 2.4, pl.dir < 0);
    ctx.stroke();
  }
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(handX, handY + 16); ctx.lineTo(tipX, tipY); ctx.stroke();
  lanternShape(ctx, tipX, tipY + 14, 15, '#ffb84d', true);
  if (pl.hurt > 0) {
    ctx.strokeStyle = 'rgba(255,90,70,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 60, 44, 62, 0, 0, 7); ctx.stroke();
  }
}

function drawRoute(G) {
  const { ctx } = G;
  if (!G.route || G.route.length < 2) return;
  const pts = G.route.map((pt) => project(G, pt.x, pt.y));
  // Under-glow, then marching dashes.
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,170,60,0.35)';
  ctx.lineWidth = 13;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.strokeStyle = '#ffb84d';
  ctx.lineWidth = 6;
  ctx.setLineDash([16, 13]);
  ctx.lineDashOffset = -G.time * 46;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.setLineDash([]);
  // Chevrons pointing the way.
  ctx.fillStyle = '#fff3d8';
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    for (let d = 70 - (acc % 70); d < len; d += 70) {
      const t = d / len;
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(11, 0); ctx.lineTo(-7, -8); ctx.lineTo(-3, 0); ctx.lineTo(-7, 8);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    acc += len;
  }
  // Destination beacon: pillar of light and a bouncing star.
  const end = pts[pts.length - 1];
  if (end.x > -80 && end.x < G.W + 80) {
    const grad = ctx.createLinearGradient(0, end.y - 230, 0, end.y);
    grad.addColorStop(0, 'rgba(255,205,110,0)');
    grad.addColorStop(1, 'rgba(255,205,110,0.5)');
    ctx.fillStyle = grad;
    ctx.fillRect(end.x - 17, end.y - 230, 34, 230);
    const bobY = end.y - 128 + Math.sin(G.time * 3.2) * 8;
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath(); ctx.arc(end.x, bobY, 19, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff3d8';
    ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '★', end.x, bobY + 1, 21, '#7a4a12', 900, 'center');
  }
}

function drawForeground(G) {
  const { ctx, W, H } = G;
  // Near grass and a lantern pole frame the shot; they slide past fastest.
  const off = ((G.cam.x * 1.35) % 150 + 150) % 150;
  for (let x = -150; x < W + 150; x += 150) {
    const gx = x - off + hash(Math.floor((x + G.cam.x * 1.35) / 150)) * 60;
    const gy = H + 6;
    ctx.strokeStyle = 'rgba(63,125,58,0.9)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + i * 9, gy);
      ctx.quadraticCurveTo(gx + i * 12, gy - 34, gx + i * 17 + Math.sin(G.time * 1.6 + i + gx) * 3, gy - 54 - Math.abs(i) * -5);
      ctx.stroke();
    }
    if (hash(gx) > 0.55) {
      ctx.fillStyle = '#ffb84d';
      ctx.beginPath(); ctx.arc(gx + 14, gy - 40, 5, 0, 7); ctx.fill();
    }
  }
}

export function drawWorld(G) {
  const { ctx } = G;
  drawSky(G);
  // Ground lives below the horizon line; the ridge ranges sit on top of it.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, G.H * 0.325, G.W, G.H);
  ctx.clip();
  drawGround(G);
  ctx.restore();
  drawSky(G, true);

  // Everything standing, sorted by depth.
  const items = [];
  const push = (y, p, fn) => items.push({ y, p, fn });
  const inView = (p, m = 190) => p.x > -m && p.x < G.W + m && p.y > -m && p.y < G.H + m;

  for (const f of G.world.flowers) {
    const p = project(G, f.x, f.y);
    if (!inView(p, 40)) continue;
    push(f.y - 400, p, () => {
      ctx.fillStyle = ['#ffffff', '#ffd1e3', '#ffe28a'][Math.floor(f.v * 3) % 3];
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(p.x + (hash(f.x + i) - 0.5) * 26, p.y + (hash(f.y + i) - 0.5) * 12, 3.2, 0, 7);
        ctx.fill();
      }
    });
  }
  for (const r of G.world.reeds) {
    const p = project(G, r.x, r.y);
    if (!inView(p, 60)) continue;
    push(r.y, p, () => {
      ctx.strokeStyle = 'rgba(70,150,120,0.9)';
      ctx.lineWidth = 3.4;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(p.x + i * 7, p.y);
        ctx.quadraticCurveTo(p.x + i * 9, p.y - 30 * r.s, p.x + i * 12, p.y - 46 * r.s);
        ctx.stroke();
      }
    });
  }
  for (const r of G.world.rocks) {
    const p = project(G, r.x, r.y);
    if (!inView(p, 80)) continue;
    push(r.y, p, () => {
      shadow(ctx, p.x, p.y, 26 * r.s);
      ctx.fillStyle = '#9aa4ac';
      ctx.beginPath();
      ctx.moveTo(p.x - 26 * r.s, p.y);
      ctx.lineTo(p.x - 12 * r.s, p.y - 26 * r.s);
      ctx.lineTo(p.x + 10 * r.s, p.y - 32 * r.s);
      ctx.lineTo(p.x + 27 * r.s, p.y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(p.x - 12 * r.s, p.y - 26 * r.s);
      ctx.lineTo(p.x + 10 * r.s, p.y - 32 * r.s);
      ctx.lineTo(p.x + 4 * r.s, p.y - 12 * r.s);
      ctx.closePath(); ctx.fill();
    });
  }
  for (const lamp of G.world.lamps) {
    const p = project(G, lamp.x, lamp.y);
    if (!inView(p, 70)) continue;
    push(lamp.y, p, () => {
      ctx.fillStyle = '#6a4a32';
      ctx.fillRect(p.x - 3, p.y - 62, 6, 62);
      lanternShape(ctx, p.x, p.y - 72, 12, '#ffb84d', true);
    });
  }
  for (const t of G.world.trees) {
    const p = project(G, t.x, t.y);
    if (!inView(p, 230)) continue;
    push(t.y, p, () => drawTree(G, t, p));
  }
  for (const h of G.world.houses) {
    const p = project(G, h.x, h.y);
    if (!inView(p, 260)) continue;
    push(h.y, p, () => drawHouse(G, h, p));
  }
  for (const lm of LANDMARKS) {
    const p = project(G, lm.x, lm.y);
    if (!inView(p, 380)) continue;
    push(lm.y, p, () => {
      drawLandmark(G, lm.kind, p);
      // Name plate so landmarks read as places, not props.
      ctx.font = `800 17px ${FONT}`;
      const w = ctx.measureText(lm.name).width + 26;
      panel(ctx, p.x - w / 2, p.y + 14, w, 30, 0.85);
      text(ctx, lm.name, p.x, p.y + 30, 17, '#5a3c14', 800, 'center');
    });
  }
  for (const l of G.world.lanterns) {
    const p = project(G, l.x, l.y);
    if (!inView(p, 200)) continue;
    push(l.y, p, () => drawGreatLantern(G, l, p));
  }
  for (const n of G.world.nodes) {
    if (!n.ready) continue;
    const p = project(G, n.x, n.y);
    if (!inView(p, 90)) continue;
    push(n.y, p, () => drawNode(G, n, p));
  }
  for (const k of G.world.kin) {
    const p = project(G, k.x, k.y);
    if (!inView(p, 140)) continue;
    push(k.y, p, () => {
      shadow(ctx, p.x, p.y, 26);
      drawCreatureShape(ctx, k.kind, k.color, p.x, p.y, 0.95, G.time * 3 + k.phase, k.dir);
      if (k.seen) text(ctx, k.name, p.x, p.y + 18, 14, 'rgba(58,44,24,0.85)', 700, 'center');
    });
  }
  for (const npc of G.npcs) {
    const p = project(G, npc.x, npc.y);
    if (!inView(p, 160)) continue;
    push(npc.y, p, () => {
      drawPerson(G, p.x, p.y, { color: npc.color, colorDark: npc.color, scale: 1.0, dir: npc.dir || 1, walk: 0 });
      ctx.font = `800 16px ${FONT}`;
      const w = ctx.measureText(npc.name).width + 24;
      panel(ctx, p.x - w / 2, p.y - 168, w, 28, 0.88);
      text(ctx, npc.name, p.x, p.y - 153, 16, '#5a3c14', 800, 'center');
      if (G.questTargetNpc === npc.id) {
        const bobY = p.y - 196 + Math.sin(G.time * 3.4) * 5;
        ctx.fillStyle = '#ffb84d';
        ctx.beginPath(); ctx.arc(p.x, bobY, 14, 0, 7); ctx.fill();
        text(ctx, '!', p.x, bobY + 1, 18, '#7a4a12', 900, 'center');
      }
    });
  }
  for (const b of G.world.beasts) {
    if (b.dead) continue;
    const p = project(G, b.x, b.y);
    if (!inView(p, 220)) continue;
    push(b.y, p, () => drawBeast(G, b, p));
  }
  const pp = project(G, G.player.x, G.player.y);
  push(G.player.y + 1, pp, () => drawPlayer(G, pp));

  items.sort((a, b) => a.y - b.y);
  for (const it of items) {
    const s = depthScale(G, it.y);
    if (Math.abs(s - 1) < 0.02) { it.fn(); continue; }
    ctx.save();
    ctx.translate(it.p.x, it.p.y);
    ctx.scale(s, s);
    ctx.translate(-it.p.x, -it.p.y);
    it.fn();
    ctx.restore();
  }
  // The route rides on top: it is guidance, not paint on the road.
  drawRoute(G);

  // Night tint with lantern light punched back in.
  const day = daylight(G.hour);
  if (day < 0.92) {
    ctx.fillStyle = `rgba(24,32,72,${(0.92 - day) * 0.52})`;
    ctx.fillRect(0, 0, G.W, G.H);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glowAt = (x, y, r, a) => {
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, `rgba(255,190,90,${a})`);
      g.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    glowAt(pp.x + G.player.dir * 30, pp.y - 90, 190, 0.5);
    for (const l of G.world.lanterns) {
      if (!l.lit) continue;
      const p = project(G, l.x, l.y);
      if (inView(p, 220)) glowAt(p.x, p.y - 88, 210, 0.55);
    }
    ctx.restore();
  }

  drawForeground(G);
}

// ---- HUD -----------------------------------------------------------------

export function drawMinimap(G) {
  const { ctx, W } = G;
  const mw = 304, mh = 220, mx = W - mw - 18, my = 18;
  panel(ctx, mx - 8, my - 8, mw + 16, mh + 16, 0.92);
  const sx = (x) => mx + (x / WORLD.w) * mw;
  const sy = (y) => my + (y / WORLD.h) * mh;
  for (const r of REGIONS) {
    ctx.fillStyle = r.ground2;
    ctx.fillRect(sx(r.x), sy(r.y), (r.w / WORLD.w) * mw, (r.h / WORLD.h) * mh);
  }
  ctx.fillStyle = '#6fc3dd';
  ctx.beginPath();
  ctx.ellipse(sx(G.world.lake.x), sy(G.world.lake.y), 36, 21, 0, 0, 7);
  ctx.fill();
  // Roads and the glowing route.
  const nodeById = new Map(ROAD_NODES.map((n) => [n.id, n]));
  ctx.strokeStyle = 'rgba(255,250,238,0.9)';
  ctx.lineWidth = 3;
  for (const [a, b] of ROAD_EDGES) {
    const A = nodeById.get(a), B = nodeById.get(b);
    ctx.beginPath(); ctx.moveTo(sx(A.x), sy(A.y)); ctx.lineTo(sx(B.x), sy(B.y)); ctx.stroke();
  }
  if (G.route && G.route.length > 1) {
    ctx.strokeStyle = '#ff9a2e';
    ctx.lineWidth = 4;
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -G.time * 30;
    ctx.beginPath();
    G.route.forEach((pt, i) => (i ? ctx.lineTo(sx(pt.x), sy(pt.y)) : ctx.moveTo(sx(pt.x), sy(pt.y))));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Landmarks with tiny labels.
  for (const lm of LANDMARKS) {
    ctx.fillStyle = '#b03a3a';
    ctx.beginPath(); ctx.arc(sx(lm.x), sy(lm.y), 5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2; ctx.stroke();
  }
  for (const l of G.world.lanterns) {
    ctx.fillStyle = l.lit ? '#ffb84d' : 'rgba(90,70,50,0.55)';
    ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), 3.4, 0, 7); ctx.fill();
  }
  const labels = [
    ['Snow Ridge', 900, 300], ['Bamboo Sea', 2700, 300],
    ['Lantern Village', 900, 2380], ['Lake Marsh', 2700, 2380],
  ];
  for (const [name, x, y] of labels) {
    text(ctx, name, sx(x), sy(y), 15, 'rgba(58,44,24,0.92)', 800, 'center');
  }
  // Quest star and player arrow.
  if (G.questPoint) {
    const qx = sx(G.questPoint.x), qy = sy(G.questPoint.y);
    const pulse = 11 + Math.sin(G.time * 4) * 2.4;
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath(); ctx.arc(qx, qy, pulse, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, '★', qx, qy + 1, 15, '#7a4a12', 900, 'center');
  }
  const px = sx(G.player.x), py = sy(G.player.y);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(Math.atan2(G.player.vy, G.player.vx || 0.001) || 0);
  if (Math.hypot(G.player.vx, G.player.vy) < 5) ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#1f7a7d';
  ctx.beginPath();
  ctx.moveTo(11, 0); ctx.lineTo(-8, -7); ctx.lineTo(-4, 0); ctx.lineTo(-8, 7);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  text(ctx, 'MAP · M', mx + mw / 2, my + mh - 9, 13, 'rgba(90,60,20,0.85)', 800, 'center');
}

export function drawQuestPanel(G) {
  const { ctx } = G;
  const q = G.quest;
  panel(ctx, 18, 18, 392, 128, 0.92);
  lanternShape(ctx, 48, 52, 15, '#ff8a4d', true);
  text(ctx, `QUEST ${Math.min(G.questIndex + 1, 30)} / 30`, 74, 42, 15, '#c96f2e', 900);
  text(ctx, q ? q.name : 'The Vale Is Bright', 74, 68, 27, '#3a2c18', 900);
  if (q) {
    ctx.font = `600 16px ${FONT}`;
    ctx.fillStyle = '#6a5638';
    ctx.textAlign = 'left';
    const words = q.text.split(' ');
    let line = '', ly = 98;
    for (const w of words) {
      if (ctx.measureText(line + w).width > 344 && line) {
        ctx.fillText(line, 34, ly);
        ly += 20; line = '';
        if (ly > 118) break;
      }
      line += w + ' ';
    }
    if (line && ly <= 118) ctx.fillText(line, 34, ly);
    // Progress bar and reward.
    const frac = Math.min(1, G.questProgress / q.need);
    ctx.fillStyle = 'rgba(146,104,52,0.25)';
    rr(ctx, 34, 124, 252, 13, 6); ctx.fill();
    ctx.fillStyle = '#ff9a2e';
    if (frac > 0) { rr(ctx, 34, 124, Math.max(13, 252 * frac), 13, 6); ctx.fill(); }
    text(ctx, `${Math.min(G.questProgress, q.need)} / ${q.need}`, 296, 131, 16, '#5a3c14', 900);
    text(ctx, `🪙 ${q.coins}`, 392, 131, 16, '#5a3c14', 900, 'right');
  } else {
    text(ctx, TAGLINE + '  Done, and done well.', 34, 102, 17, '#6a5638', 700);
  }
}

export function drawStatusBar(G) {
  const { ctx, H } = G;
  const pl = G.player;
  panel(ctx, 18, H - 118, 392, 100, 0.92);
  // HP
  text(ctx, 'HP', 34, H - 92, 15, '#b03a3a', 900);
  ctx.fillStyle = 'rgba(146,104,52,0.25)';
  rr(ctx, 66, H - 100, 210, 16, 8); ctx.fill();
  ctx.fillStyle = pl.hp > 30 ? '#57b96a' : '#e8543a';
  rr(ctx, 66, H - 100, Math.max(8, 210 * (pl.hp / pl.maxHp)), 16, 8); ctx.fill();
  text(ctx, `${Math.ceil(pl.hp)} / ${pl.maxHp}`, 286, H - 92, 15, '#5a3c14', 900);
  // Coins, lanterns, clock.
  const hh = Math.floor(G.hour);
  const mm = Math.floor((G.hour - hh) * 60);
  text(ctx, `🪙 ${pl.coins}`, 34, H - 62, 18, '#5a3c14', 900);
  text(ctx, `🏮 ${G.litCount} / 20 lit`, 128, H - 62, 18, '#5a3c14', 900);
  text(ctx, `${G.hour >= 6 && G.hour < 18 ? '☀' : '☾'} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, 392, H - 62, 18, '#5a3c14', 900, 'right');
  // Inventory chips.
  let ix = 34;
  for (const [id, mat] of Object.entries(MATERIALS)) {
    const n = pl.bag[id] || 0;
    ctx.fillStyle = n > 0 ? 'rgba(255,184,77,0.35)' : 'rgba(146,104,52,0.14)';
    rr(ctx, ix, H - 46, 52, 26, 8); ctx.fill();
    text(ctx, `${mat.icon}${n}`, ix + 26, H - 32, 15, n > 0 ? '#5a3c14' : 'rgba(106,86,56,0.6)', 800, 'center');
    ix += 58;
  }
  // Daily event ribbon, top centre.
  const label = `✦ TODAY: ${G.daily.name} — ${G.daily.desc}`;
  ctx.font = `800 16px ${FONT}`;
  const w = Math.min(760, ctx.measureText(label).width + 40);
  panel(ctx, G.W / 2 - w / 2, 16, w, 34, 0.88);
  text(ctx, label, G.W / 2, 34, 16, '#5a3c14', 800, 'center');
}

export function drawBand(G, y) {
  const { ctx, W } = G;
  ctx.font = `900 24px ${FONT}`;
  const w = ctx.measureText(BAND).width + 56;
  ctx.fillStyle = 'rgba(58,44,24,0.92)';
  rr(ctx, W / 2 - w / 2, y, w, 42, 21);
  ctx.fill();
  ctx.strokeStyle = '#ffb84d';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  text(ctx, BAND, W / 2, y + 22, 24, '#ffe9bd', 900, 'center');
}

export function drawBadges(G) {
  const { ctx } = G;
  if (!G.badges.length) return;
  const p = project(G, G.player.x, G.player.y);
  const labels = G.badges;
  ctx.font = `900 21px ${FONT}`;
  const widths = labels.map((l) => ctx.measureText(l).width + 38);
  const total = widths.reduce((a, b) => a + b, 0) + (labels.length - 1) * 14;
  let x = p.x - total / 2;
  const y = p.y - (G.player.mounted ? 252 : 208);
  labels.forEach((label, i) => {
    const w = widths[i];
    const hot = label.includes('Fight');
    ctx.save();
    ctx.shadowColor = 'rgba(40,30,10,0.4)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = hot ? '#b03a3a' : '#fffaf0';
    rr(ctx, x, y, w, 44, 22);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = hot ? '#ffb84d' : '#c96f2e';
    ctx.lineWidth = 2.6;
    rr(ctx, x, y, w, 44, 22);
    ctx.stroke();
    text(ctx, label, x + w / 2, y + 23, 21, hot ? '#fff3d8' : '#5a3c14', 900, 'center');
    x += w + 14;
  });
}

export function drawFloaters(G) {
  const { ctx } = G;
  for (const f of G.floaters) {
    const p = project(G, f.x, f.y);
    const a = Math.max(0, 1 - f.age / 1.15);
    ctx.globalAlpha = a;
    ctx.font = `900 ${f.size || 22}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(58,44,24,0.75)';
    const yy = p.y - 90 - f.age * 52;
    ctx.strokeText(f.text, p.x, yy);
    ctx.fillStyle = f.color || '#fff3d8';
    ctx.fillText(f.text, p.x, yy);
    ctx.globalAlpha = 1;
  }
}

export function drawToast(G) {
  if (!G.toast || G.toastAge > 3.4) return;
  const { ctx, W } = G;
  const a = G.toastAge < 0.25 ? G.toastAge / 0.25 : G.toastAge > 2.9 ? (3.4 - G.toastAge) / 0.5 : 1;
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.font = `900 25px ${FONT}`;
  const w = ctx.measureText(G.toast).width + 64;
  panel(ctx, W / 2 - w / 2, 62, w, 50, 0.95);
  text(ctx, G.toast, W / 2, 88, 25, '#5a3c14', 900, 'center');
  ctx.globalAlpha = 1;
}
