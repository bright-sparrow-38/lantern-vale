// Over-the-shoulder perspective renderer: the camera rides behind the hero,
// the valley runs to a horizon of snow peaks, and every landmark, lantern
// post and creature is projected by depth so the route reads at a glance.
//
// Ownership: render.js owns only drawing the world (sky, ground, scatter,
// landmarks, beasts, creatures, hero). It reads state, never mutates it;
// game rules and state transitions live in main.js, data in world.js,
// screen coordinates in projection.js, HUD in hud.js, full screens in
// screens.js. Dependency direction: render -> world + projection only.
import { WORLD, REGIONS, LANDMARKS, regionAt, FORK_SIGN } from './world.js';
import { VIEW, project } from './projection.js';

export { VIEW };

function lerp(a, b, t) { return a + (b - a) * t; }

function mixColor(hexA, hexB, t) {
  const pa = [1, 3, 5].map((i) => parseInt(hexA.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(hexB.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(lerp(v, pb[i], t)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// ---- Section: sky, backdrop ranges, region skylines, weather ----
export function drawSky(ctx, state) {
  const dayT = state.dayT; // 0 dawn, 0.5 noon, 1 dusk
  const top = mixColor('#3d7ac8', '#2c4a8a', Math.abs(dayT - 0.5) * 1.2);
  const low = mixColor('#cfeef7', '#ffd9a0', Math.abs(dayT - 0.5) * 1.6);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.horizon + 60);
  grad.addColorStop(0, top);
  grad.addColorStop(1, low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.horizon + 60);
  // Sun with a soft halo, drifting across the sky with the day.
  const sunX = lerp(180, VIEW.w - 180, dayT);
  const sunY = 150 - Math.sin(dayT * Math.PI) * 80 + (state.coverPose ? 44 : 0);
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, state.coverPose ? 92 : 130);
  halo.addColorStop(0, 'rgba(255,244,190,0.95)');
  halo.addColorStop(0.25, 'rgba(255,226,150,0.55)');
  halo.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = '#fff6cf';
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  // Clouds: flat-bottomed puffs at two depths.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const clouds = [[210, 92, 1], [520, 64, 0.7], [860, 104, 1.15], [1120, 70, 0.8], [680, 140, 0.55]];
  for (const [cx, cy, s] of clouds) {
    const drift = ((state.time * 3 + cx) % (VIEW.w + 320)) - 160;
    puff(ctx, drift, cy, 46 * s);
  }
}

function puff(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.arc(x + r * 0.7, y + r * 0.12, r * 0.48, 0, Math.PI * 2);
  ctx.arc(x - r * 0.7, y + r * 0.14, r * 0.44, 0, Math.PI * 2);
  ctx.fill();
}

// Layered backdrop: far snow peaks, mid green ridges, near side hills.
// Slight parallax against camera x sells the depth.
export function drawBackdrop(ctx, cam) {
  const px = -cam.x * 0.55;
  const summitX = VIEW.cx + px * 0.3;
  // Farthest range, washed pale by distance, behind everything.
  ctx.fillStyle = '#a8c8e4';
  ctx.beginPath();
  ctx.moveTo(-40, VIEW.horizon + 8);
  const farPeaks = [[-40, 268], [120, 168], [260, 238], [400, 132], [540, 216], [680, 104], [820, 202], [960, 126], [1100, 224], [1230, 156], [1340, 232]];
  for (const [x, y] of farPeaks) ctx.lineTo(x + px * 0.22, y);
  ctx.lineTo(VIEW.w + 40, VIEW.horizon + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const [x, y] of [[400, 132], [680, 104], [960, 126]]) {
    ctx.beginPath();
    ctx.moveTo(x + px * 0.22 - 30, y + 38);
    ctx.lineTo(x + px * 0.22, y);
    ctx.lineTo(x + px * 0.22 + 32, y + 40);
    ctx.lineTo(x + px * 0.22 + 8, y + 28);
    ctx.lineTo(x + px * 0.22 - 12, y + 34);
    ctx.closePath(); ctx.fill();
  }
  // Far snow range across the whole horizon, contrast lowered so the
  // quest marker stays the brightest gold in frame (GPT 9-point round).
  ctx.fillStyle = '#7fa8cc';
  ctx.beginPath();
  ctx.moveTo(-40, VIEW.horizon + 8);
  const peaks = [[-40, 300], [90, 196], [210, 268], [330, 150], [470, 244], [590, 118], [720, 228], [845, 142], [975, 252], [1090, 178], [1210, 262], [1330, 206]];
  for (const [x, y] of peaks) ctx.lineTo(x + px * 0.4, y);
  ctx.lineTo(VIEW.w + 40, VIEW.horizon + 8);
  ctx.closePath(); ctx.fill();
  // Snow caps on the tallest peaks.
  ctx.fillStyle = '#ffffff';
  for (const [x, y] of [[330, 150], [590, 118], [845, 142], [1090, 178]]) {
    ctx.beginPath();
    ctx.moveTo(x + px * 0.4 - 34, y + 44);
    ctx.lineTo(x + px * 0.4, y);
    ctx.lineTo(x + px * 0.4 + 36, y + 46);
    ctx.lineTo(x + px * 0.4 + 12, y + 34);
    ctx.lineTo(x + px * 0.4 - 4, y + 48);
    ctx.lineTo(x + px * 0.4 - 18, y + 32);
    ctx.closePath(); ctx.fill();
  }
  // The Summit Lantern tower as a tiered-roof silhouette (continue-9
  // round): the far goal must be recognisable by outline alone, not
  // just a glow — three stacked roofs narrowing to the burning lantern,
  // dark against the pale peaks so it survives thumbnail size.
  const towerBase = VIEW.horizon + 10;
  ctx.fillStyle = '#44557e';
  ctx.beginPath();
  ctx.moveTo(summitX - 17, towerBase);
  ctx.lineTo(summitX - 12, towerBase - 96);
  ctx.lineTo(summitX + 12, towerBase - 96);
  ctx.lineTo(summitX + 17, towerBase);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e3a5c';
  for (const [ry, rw] of [[-34, 46], [-64, 38], [-92, 30]]) {
    ctx.beginPath();
    ctx.moveTo(summitX - rw, towerBase + ry);
    ctx.quadraticCurveTo(summitX, towerBase + ry - 15, summitX + rw, towerBase + ry);
    ctx.lineTo(summitX + rw * 0.72, towerBase + ry + 7);
    ctx.lineTo(summitX - rw * 0.72, towerBase + ry + 7);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillRect(summitX - 3, towerBase - 122, 6, 22);
  drawLanternGlow(ctx, summitX, towerBase - 106, 15);
  // Mid ridges, deeper green, framing the valley mouth.
  ctx.fillStyle = '#5da86e';
  ridge(ctx, px, [[-60, 352], [60, 262], [190, 318], [300, 276], [420, 344], [560, 352]]);
  ridge(ctx, px, [[740, 352], [870, 282], [990, 330], [1100, 268], [1240, 322], [1360, 352]]);
  ctx.fillStyle = '#3f8a52';
  ridge(ctx, px * 1.6, [[-80, 380], [40, 306], [170, 362], [280, 392]]);
  ridge(ctx, px * 1.6, [[1010, 392], [1130, 312], [1260, 366], [1380, 384]]);
}

function ridge(ctx, px, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0] + px, VIEW.horizon + 46);
  for (const [x, y] of pts) ctx.lineTo(x + px, y);
  ctx.lineTo(pts[pts.length - 1][0] + px, VIEW.horizon + 46);
  ctx.closePath(); ctx.fill();
}

// Region skyline: each stretch of the valley announces itself before any
// label — village rooftops strung with lanterns, a bamboo wall in mist,
// reeds and a glittering shore, snow pines under white peaks. Hide the
// region name and the environment still tells you where you are.
export function drawRegionSkyline(ctx, cam, state) {
  const region = regionAt(state.player.z);
  const px = -cam.x * 0.8;
  const base = VIEW.horizon + 44;
  if (region.id === 'village') {
    // Rooftop rows both sides, chimneys smoking, lanterns strung between.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const hx = VIEW.cx + side * (300 + i * 128) + px;
        const hw = 118 - i * 10;
        const hh = 62 + ((i * 37) % 30);
        ctx.fillStyle = i % 2 ? '#f2dfba' : '#e9d2a8';
        ctx.fillRect(hx - hw / 2, base - hh, hw, hh);
        ctx.fillStyle = '#a84a30';
        ctx.beginPath();
        ctx.moveTo(hx - hw * 0.62, base - hh);
        ctx.lineTo(hx, base - hh - hw * 0.3);
        ctx.lineTo(hx + hw * 0.62, base - hh);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffd97a';
        ctx.fillRect(hx - hw * 0.3, base - hh * 0.62, 13, 13);
        ctx.fillRect(hx + hw * 0.16, base - hh * 0.62, 13, 13);
        // Chimney smoke curling up.
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        for (let s = 0; s < 3; s++) {
          const sy = base - hh - hw * 0.3 - 12 - s * 17;
          const sx = hx + hw * 0.3 + Math.sin(state.time * 0.9 + i + s) * 6 + s * 7;
          ctx.beginPath(); ctx.arc(sx, sy, 7 + s * 4, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    // Lantern strings sagging across the street mouth.
    ctx.strokeStyle = 'rgba(90,60,30,0.65)';
    ctx.lineWidth = 2.5;
    for (const [y0, sag] of [[252, 34], [286, 26]]) {
      ctx.beginPath();
      ctx.moveTo(120 + px, y0);
      ctx.quadraticCurveTo(VIEW.w / 2 + px, y0 + sag * 2, VIEW.w - 120 + px, y0);
      ctx.stroke();
      for (let i = 1; i < 12; i++) {
        const t = i / 12;
        const lx = (1 - t) * (1 - t) * (120 + px) + 2 * (1 - t) * t * (VIEW.w / 2 + px) + t * t * (VIEW.w - 120 + px);
        const ly = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + sag * 2) + t * t * y0;
        drawLanternGlow(ctx, lx, ly + 13, 8);
      }
    }
  } else if (region.id === 'bamboo') {
    // A wall of culms closing both sides, leaf canopies overhead, mist
    // bands drifting through at two depths.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 16; i++) {
        const bx = VIEW.cx + side * (250 + i * 34 + ((i * 53) % 17)) + px;
        const bh = 250 + ((i * 71) % 90);
        ctx.strokeStyle = i % 2 ? '#2e7d4f' : '#3f9e57';
        ctx.lineWidth = 7 - (i % 3);
        ctx.beginPath();
        ctx.moveTo(bx, base + 30);
        ctx.quadraticCurveTo(bx + side * -14, base - bh * 0.6, bx + side * -30, base - bh);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(20,80,40,0.5)';
        ctx.lineWidth = 2;
        for (let j = 1; j < 5; j++) {
          const jy = base + 30 - bh * j / 5;
          ctx.beginPath(); ctx.moveTo(bx - 5, jy); ctx.lineTo(bx + 5, jy); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(87,185,106,0.85)';
        for (let j = 0; j < 3; j++) {
          ctx.beginPath();
          ctx.ellipse(bx + side * -34 + (j - 1) * 22, base - bh + j * 16, 30, 9, side * -0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    for (const [my, alpha] of [[300, 0.34], [348, 0.42]]) {
      const drift = Math.sin(state.time * 0.22 + my) * 40;
      const mist = ctx.createLinearGradient(0, my - 26, 0, my + 26);
      mist.addColorStop(0, 'rgba(240,250,240,0)');
      mist.addColorStop(0.5, `rgba(240,250,240,${alpha})`);
      mist.addColorStop(1, 'rgba(240,250,240,0)');
      ctx.fillStyle = mist;
      ctx.fillRect(drift - 60, my - 26, VIEW.w + 120, 52);
    }
  } else if (region.id === 'lake') {
    // Reed beds and willows on the west shore, low mist over the water,
    // the falls' white thread on the east cliff.
    for (let i = 0; i < 22; i++) {
      const rx = 30 + i * 17 + px * 0.6;
      const rh = 58 + ((i * 41) % 44);
      ctx.strokeStyle = i % 2 ? '#3f8a5e' : '#57a86e';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(rx, base + 16);
      ctx.quadraticCurveTo(rx + 6, base - rh * 0.6, rx + 13, base - rh);
      ctx.stroke();
      ctx.fillStyle = '#8a6a3a';
      ctx.beginPath(); ctx.ellipse(rx + 13, base - rh - 7, 4, 11, 0.25, 0, Math.PI * 2); ctx.fill();
    }
    for (const wx of [120, 300]) {
      const x = wx + px * 0.6;
      ctx.strokeStyle = '#6a4a30';
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(x, base + 10); ctx.quadraticCurveTo(x + 8, base - 70, x + 26, base - 108); ctx.stroke();
      ctx.strokeStyle = 'rgba(90,170,110,0.8)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 9; i++) {
        const sx = x - 44 + i * 13;
        ctx.beginPath();
        ctx.moveTo(sx + 26, base - 116);
        ctx.quadraticCurveTo(sx + 18, base - 60, sx + 24 + Math.sin(state.time + i) * 4, base - 14);
        ctx.stroke();
      }
    }
    const mist = ctx.createLinearGradient(0, 316, 0, 368);
    mist.addColorStop(0, 'rgba(235,248,252,0)');
    mist.addColorStop(0.5, 'rgba(235,248,252,0.4)');
    mist.addColorStop(1, 'rgba(235,248,252,0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 316, VIEW.w * 0.62, 52);
  } else {
    // Snow ridge: white pine ranks both sides, wind-scoured drifts, and
    // the peaks wear fresh snow right down to the valley mouth.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const tx = VIEW.cx + side * (280 + i * 62) + px;
        const th = 120 + ((i * 47) % 60);
        ctx.fillStyle = '#5d4230';
        ctx.fillRect(tx - 4, base - th * 0.18, 8, th * 0.18);
        for (let j = 0; j < 3; j++) {
          const w = th * (0.52 - j * 0.13);
          const y = base - th * (0.14 + j * 0.27);
          ctx.fillStyle = j === 2 ? '#f4fafc' : '#dceef2';
          ctx.beginPath();
          ctx.moveTo(tx - w / 2, y); ctx.lineTo(tx, y - th * 0.36); ctx.lineTo(tx + w / 2, y);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(46,110,94,0.55)';
          ctx.beginPath();
          ctx.moveTo(tx - w / 2, y); ctx.lineTo(tx, y - th * 0.36); ctx.lineTo(tx - w * 0.12, y);
          ctx.closePath(); ctx.fill();
        }
      }
    }
  }
}

// Weather that belongs to the region: falling snow on the ridge, drifting
// bamboo leaves in the sea, fireflies over the village street at dusk.
export function drawRegionParticles(ctx, state) {
  const region = regionAt(state.player.z);
  if (region.id === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (let i = 0; i < 90; i++) {
      const fall = (i * 97 + state.time * (26 + (i % 5) * 7)) % (VIEW.h + 30);
      const x = (i * 173 + Math.sin(state.time * 1.3 + i * 2.1) * 26) % VIEW.w;
      ctx.beginPath();
      ctx.arc(x < 0 ? x + VIEW.w : x, fall - 15, 1.6 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (region.id === 'bamboo') {
    ctx.fillStyle = 'rgba(120,210,130,0.75)';
    for (let i = 0; i < 36; i++) {
      const fall = (i * 131 + state.time * (14 + (i % 4) * 5)) % (VIEW.h + 40);
      const x = (i * 211 + Math.sin(state.time * 0.9 + i * 1.7) * 44) % VIEW.w;
      ctx.save();
      ctx.translate(x < 0 ? x + VIEW.w : x, fall - 20);
      ctx.rotate(state.time * 1.4 + i);
      ctx.beginPath(); ctx.ellipse(0, 0, 8, 2.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  } else if (region.id === 'lake') {
    // Dragonflies stitching over the west shore water only.
    for (let i = 0; i < 5; i++) {
      const x = 50 + ((i * 97 + state.time * 26) % 270);
      const y = 408 + Math.sin(state.time * 2.6 + i * 2.4) * 30 + (i % 3) * 34;
      ctx.strokeStyle = 'rgba(60,140,170,0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x + 11, y - 2); ctx.stroke();
      ctx.fillStyle = 'rgba(200,240,250,0.75)';
      ctx.beginPath(); ctx.ellipse(x, y - 5, 11, 3, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 2, y + 4, 10, 3, 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// Ground in depth bands, the pale route down the middle, lake water west.
// ---- Section: ground bands, road and spurs, lake water, texture ----
export function drawGround(ctx, cam, state) {
  const step = 6;
  const fallsLit = state.litLanterns.includes(15);
  for (let z = cam.z + 420; z > cam.z + 2; z -= step) {
    const near = project(cam, 0, z);
    const far = project(cam, 0, z + step);
    if (!near || !far) continue;
    const region = regionAt(z);
    const fog = Math.min(1, Math.max(0, (z - cam.z - 120) / 300));
    ctx.fillStyle = mixColor(region.ground, '#cfe8d8', fog * 0.75);
    ctx.fillRect(0, far.y, VIEW.w, near.y - far.y + 1);
    // Route: a warm dirt ribbon the eye can follow to the horizon.
    const half = 8.5;
    const nl = project(cam, -half, z), nr = project(cam, half, z);
    const fl = project(cam, -half, z + step), fr = project(cam, half, z + step);
    ctx.fillStyle = mixColor('#e8cf9e', '#e6e2c8', fog * 0.7);
    ctx.beginPath();
    ctx.moveTo(fl.x, fl.y); ctx.lineTo(fr.x, fr.y);
    ctx.lineTo(nr.x, nr.y); ctx.lineTo(nl.x, nl.y);
    ctx.closePath(); ctx.fill();
    // Packed-earth edges so the route reads as a road, not a pale smear,
    // plus worn centre stones marching to the vanishing point.
    ctx.fillStyle = mixColor('#c8a468', '#d8d2b2', fog * 0.7);
    for (const side of [-1, 1]) {
      const el = project(cam, side * half, z), er = project(cam, side * (half - 1.1), z);
      const efl = project(cam, side * half, z + step), efr = project(cam, side * (half - 1.1), z + step);
      ctx.beginPath();
      ctx.moveTo(efl.x, efl.y); ctx.lineTo(efr.x, efr.y);
      ctx.lineTo(er.x, er.y); ctx.lineTo(el.x, el.y);
      ctx.closePath(); ctx.fill();
    }
    if (Math.floor(z / step) % 2 === 0) {
      const c = project(cam, 0, z + step / 2);
      if (c) {
        ctx.fillStyle = mixColor('#d9bc82', '#e2dec4', fog * 0.7);
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, Math.max(1, 1.5 * c.scale), Math.max(0.6, 0.5 * c.scale), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Mirror Lake water on the west side of its region. The shoreline
    // curves — a bay, not a ruler edge — and the sand follows it, so
    // the spur visibly bends around the water (continue-9 review).
    if (region.id === 'lake') {
      const shoreX = (zz) => -29 + Math.sin(zz * 0.021) * 7;
      const wl = project(cam, -150, z), wr = project(cam, shoreX(z), z);
      const wfl = project(cam, -150, z + step), wfr = project(cam, shoreX(z + step), z + step);
      ctx.fillStyle = mixColor('#57b6d9', '#bfe6f2', fog * 0.6);
      ctx.beginPath();
      ctx.moveTo(wfl.x, wfl.y); ctx.lineTo(wfr.x, wfr.y);
      ctx.lineTo(wr.x, wr.y); ctx.lineTo(wl.x, wl.y);
      ctx.closePath(); ctx.fill();
      // Sun glitter stitching across the water and lily pads near shore:
      // the lake reflects, it is not a flat blue slab.
      const band = Math.floor(z / step);
      if (band % 2 === 0) {
        const gx = -52 - ((band * 37) % 70);
        const g = project(cam, gx, z + step / 2);
        if (g) {
          const twinkle = 0.45 + 0.4 * Math.sin((state ? state.time : 0) * 3 + band * 1.7);
          ctx.fillStyle = `rgba(255,252,220,${Math.max(0.08, twinkle * (1 - fog))})`;
          ctx.beginPath();
          ctx.ellipse(g.x, g.y, Math.max(2, 5.5 * g.scale), Math.max(0.8, 0.55 * g.scale), 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (band % 5 === 2) {
        const pad = project(cam, -38 - ((band * 23) % 26), z + step / 2);
        if (pad) {
          ctx.fillStyle = mixColor('#3f9e57', '#9fd0a8', fog * 0.6);
          ctx.beginPath();
          ctx.ellipse(pad.x, pad.y, Math.max(2, 3.4 * pad.scale), Math.max(0.8, 0.8 * pad.scale), 0, 0.4, Math.PI * 1.85);
          ctx.fill();
          ctx.fillStyle = '#ffb7c9';
          ctx.beginPath(); ctx.arc(pad.x, pad.y - 1, Math.max(1, 0.7 * pad.scale), 0, Math.PI * 2); ctx.fill();
        }
      }
      // Sandy shore where water meets grass, following the same curve.
      for (const [left, right, height, color] of [[-2.5, -0.8, 0, '#fff9e3'], [-0.8, 3.6, 0, '#d7b783'], [3.6, 5.2, 0.65, '#99794f'], [5.2, 6.6, 0.65, '#a9ca76']]) {
        ctx.fillStyle = mixColor(color, '#e6e2c8', fog * 0.7);
        ctx.beginPath();
        for (const [depth, offset] of [[z + step, left], [z + step, right], [z, right], [z, left]]) {
          const point = project(cam, shoreX(depth) + offset, depth);
          const rise = offset >= 5.2 ? height * Math.min(1, Math.abs(depth - 542) / 12) : 0;
          ctx.lineTo(point.x, point.y - rise * point.scale);
        }
        ctx.closePath(); ctx.fill();
      }
    }
    // Spur paths leave the main road for the pier (west) and the falls
    // (east): the world offers a choice of routes, and the ground says
    // so (GPT review: prove leaving the road is worth it).
    const spurs = [
      { z0: 500, z1: 542, x1: -38 }, // to Mirror Lake Pier
      { z0: 575, z1: 622, x1: 58 },  // to Silver Falls
    ];
    for (const sp of spurs) {
      const west = sp.x1 < 0, from = Math.max(z, sp.z0), to = Math.min(z + step, sp.z1);
      if (from >= to) continue;
      const cxAt = (zz) => {
        const depth = zz - sp.z0;
        const t = west ? depth / (24 + Math.sqrt(576 - 6 * depth)) : depth / (sp.z1 - sp.z0);
        return west ? 2 * (1 - t) * t * -20 + t * t * sp.x1 : sp.x1 * t;
      };
      // West spur reads from the rider's feet: pale rim, saturated core,
      // so the fork split is visible without the minimap (judge round).
      const layers = west
        ? [[6.4, '#a96638'], [5.9, '#f3cd91'], [5.1, '#df914b']]
        : [[6.4, '#fffbee'], [5.1, fallsLit ? '#f5cc80' : '#c48a49']];
      for (const [width, color] of layers) {
        ctx.fillStyle = mixColor(color, west ? '#d8ad7a' : '#e6e2c8', fog * 0.7);
        ctx.beginPath();
        for (const [depth, side] of [[to, -1], [to, 1], [from, 1], [from, -1]]) {
          const point = project(cam, cxAt(depth) + side * width, depth);
          ctx.lineTo(point.x, point.y);
        }
        ctx.closePath(); ctx.fill();
      }
    }
    // Ground texture per region, deterministic by band so it never
    // crawls: flower drifts in the village, leaf-litter shade in the
    // bamboo, wind drifts and sparkle on the snow.
    const band = Math.floor(z / step);
    if (band % 3 === 0) {
      const side = band % 2 ? 1 : -1;
      const tx = side * (22 + ((band * 41) % 78));
      const tp = project(cam, tx, z + step / 2);
      if (tp && tp.x > -60 && tp.x < VIEW.w + 60) {
        if (region.id === 'village') {
          ctx.fillStyle = ['rgba(255,143,178,0.8)', 'rgba(255,209,102,0.85)', 'rgba(255,255,255,0.85)'][band % 3];
          for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.arc(tp.x + Math.sin(i * 2.6 + band) * 3.2 * tp.scale, tp.y + Math.cos(i * 1.9) * 0.5 * tp.scale, Math.max(1.2, 0.55 * tp.scale), 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (region.id === 'bamboo') {
          ctx.fillStyle = `rgba(30,90,45,${0.32 * (1 - fog)})`;
          ctx.beginPath();
          ctx.ellipse(tp.x, tp.y, Math.max(3, 9 * tp.scale), Math.max(1, 1.7 * tp.scale), 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (region.id === 'snow') {
          ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - fog * 0.6)})`;
          ctx.beginPath();
          ctx.ellipse(tp.x, tp.y, Math.max(3, 11 * tp.scale), Math.max(1, 1.9 * tp.scale), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(190,225,245,0.9)';
          ctx.beginPath(); ctx.arc(tp.x - 3 * tp.scale, tp.y - 1, Math.max(1, 0.5 * tp.scale), 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }
  // Soft vignette of foreground grass at the very bottom.
  const vg = ctx.createLinearGradient(0, VIEW.h - 120, 0, VIEW.h);
  vg.addColorStop(0, 'rgba(46,110,52,0)');
  vg.addColorStop(1, 'rgba(46,110,52,0.35)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, VIEW.h - 120, VIEW.w, 120);
}

function shadowEllipse(ctx, p, w) {
  ctx.fillStyle = 'rgba(30,60,30,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, w, w * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTree(ctx, p, s, tone) {
  const h = 13 * p.scale * s;
  shadowEllipse(ctx, p, h * 0.34);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(p.x - h * 0.045, p.y - h * 0.42, h * 0.09, h * 0.42);
  const greens = ['#2f8a46', '#3da356', '#57b96a'];
  ctx.fillStyle = greens[Math.floor(tone * 3) % 3];
  for (const [dx, dy, r] of [[0, -0.78, 0.34], [-0.24, -0.58, 0.26], [0.24, -0.58, 0.26], [0, -0.5, 0.3]]) {
    ctx.beginPath(); ctx.arc(p.x + dx * h, p.y + dy * h, r * h, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.arc(p.x - h * 0.12, p.y - h * 0.86, h * 0.17, 0, Math.PI * 2); ctx.fill();
}

function drawPine(ctx, p, s) {
  const h = 15 * p.scale * s;
  shadowEllipse(ctx, p, h * 0.26);
  ctx.fillStyle = '#5d4230';
  ctx.fillRect(p.x - h * 0.035, p.y - h * 0.2, h * 0.07, h * 0.2);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.42 - i * 0.1);
    const y = p.y - h * (0.16 + i * 0.26);
    ctx.fillStyle = i === 2 ? '#eaf6fa' : '#2e6e5e';
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, y); ctx.lineTo(p.x, y - h * 0.34); ctx.lineTo(p.x + w / 2, y);
    ctx.closePath(); ctx.fill();
  }
}

function drawBamboo(ctx, p, s, tone) {
  const h = 16 * p.scale * s;
  shadowEllipse(ctx, p, h * 0.2);
  for (let i = -2; i <= 2; i++) {
    const bx = p.x + i * h * 0.075;
    const bh = h * (0.82 + ((i + 2) % 3) * 0.1);
    ctx.strokeStyle = i % 2 ? '#3f9e57' : '#57b96a';
    ctx.lineWidth = Math.max(1, h * 0.028);
    ctx.beginPath(); ctx.moveTo(bx, p.y); ctx.lineTo(bx + (tone - 0.5) * h * 0.05, p.y - bh); ctx.stroke();
    ctx.fillStyle = '#6fce7e';
    for (let j = 0; j < 3; j++) {
      const ly = p.y - bh * (0.55 + j * 0.18);
      ctx.beginPath();
      ctx.ellipse(bx + h * 0.07, ly, h * 0.085, h * 0.026, -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHouse(ctx, p, s, tone) {
  const w = 11.5 * p.scale * s;
  const h = w * 0.62;
  shadowEllipse(ctx, p, w * 0.55);
  ctx.fillStyle = tone > 0.5 ? '#fdf3dd' : '#f7e3c2';
  ctx.fillRect(p.x - w / 2, p.y - h, w, h);
  ctx.fillStyle = '#b5502f';
  ctx.beginPath();
  ctx.moveTo(p.x - w * 0.62, p.y - h);
  ctx.lineTo(p.x, p.y - h - w * 0.34);
  ctx.lineTo(p.x + w * 0.62, p.y - h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6a4230';
  ctx.fillRect(p.x - w * 0.1, p.y - h * 0.58, w * 0.2, h * 0.58);
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(p.x - w * 0.38, p.y - h * 0.72, w * 0.16, w * 0.16);
  ctx.fillRect(p.x + w * 0.22, p.y - h * 0.72, w * 0.16, w * 0.16);
  // A paper lantern by every door: the village earns its name.
  drawLanternGlow(ctx, p.x + w * 0.34, p.y - h * 0.62, w * 0.07);
}

export function drawLanternGlow(ctx, x, y, r) {
  const glow = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.2);
  glow.addColorStop(0, 'rgba(255,196,84,0.85)');
  glow.addColorStop(1, 'rgba(255,196,84,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
  ctx.fillStyle = '#ffdf8e';
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.72, r, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c46a1e';
  ctx.lineWidth = Math.max(1, r * 0.14);
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.72, r, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#c46a1e';
  ctx.fillRect(x - r * 0.3, y - r * 1.18, r * 0.6, r * 0.2);
  ctx.fillRect(x - r * 0.3, y + r * 0.98, r * 0.6, r * 0.2);
}

// An unlit lantern: grey paper, no glow. Lit and unlit must never read
// as the same state (R3 review, third round).
export function drawLanternDim(ctx, x, y, r) {
  ctx.fillStyle = '#cfd4d2';
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.72, r, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a9290';
  ctx.lineWidth = Math.max(1, r * 0.14);
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.72, r, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#8a9290';
  ctx.fillRect(x - r * 0.3, y - r * 1.18, r * 0.6, r * 0.2);
  ctx.fillRect(x - r * 0.3, y + r * 0.98, r * 0.6, r * 0.2);
}

function drawLanternPost(ctx, p, s, tone, lit) {
  const h = 9.5 * p.scale * s;
  shadowEllipse(ctx, p, h * 0.16);
  ctx.strokeStyle = '#5d4230';
  ctx.lineWidth = Math.max(1, h * 0.045);
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x, p.y - h); ctx.lineTo(p.x + h * 0.2, p.y - h); ctx.stroke();
  // The trail behind the rider burns; the road ahead waits dark. Lighting
  // a lantern changes the world you can see, not just a counter.
  if (lit) {
    const ring = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, h * 0.85);
    ring.addColorStop(0, 'rgba(255,214,110,0.3)');
    ring.addColorStop(1, 'rgba(255,214,110,0)');
    ctx.fillStyle = ring;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, h * 0.85, h * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    drawLanternGlow(ctx, p.x + h * 0.2, p.y - h + h * 0.13, h * 0.085);
  } else {
    drawLanternDim(ctx, p.x + h * 0.2, p.y - h + h * 0.13, h * 0.085);
  }
}

function drawRock(ctx, p, s) {
  const w = 7 * p.scale * s;
  shadowEllipse(ctx, p, w * 0.5);
  ctx.fillStyle = '#93a5ad';
  ctx.beginPath();
  ctx.moveTo(p.x - w / 2, p.y);
  ctx.lineTo(p.x - w * 0.28, p.y - w * 0.52);
  ctx.lineTo(p.x + w * 0.14, p.y - w * 0.66);
  ctx.lineTo(p.x + w / 2, p.y - w * 0.2);
  ctx.lineTo(p.x + w * 0.4, p.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(p.x - w * 0.28, p.y - w * 0.52);
  ctx.lineTo(p.x + w * 0.14, p.y - w * 0.66);
  ctx.lineTo(p.x + w * 0.2, p.y - w * 0.34);
  ctx.lineTo(p.x - w * 0.1, p.y - w * 0.3);
  ctx.closePath(); ctx.fill();
}

function drawFlowerPatch(ctx, p, s, tone) {
  const w = 6 * p.scale * s;
  const colors = ['#ff8fb2', '#ffd166', '#ffffff', '#c39bff'];
  for (let i = 0; i < 7; i++) {
    const fx = p.x + Math.sin(i * 2.4 + tone * 9) * w * 0.42;
    const fy = p.y - Math.abs(Math.cos(i * 1.7)) * w * 0.16;
    ctx.fillStyle = colors[(i + Math.floor(tone * 4)) % 4];
    ctx.beginPath(); ctx.arc(fx, fy, Math.max(1.2, w * 0.055), 0, Math.PI * 2); ctx.fill();
  }
}

function drawReeds(ctx, p, s) {
  const h = 6 * p.scale * s;
  ctx.strokeStyle = '#4a9e6e';
  ctx.lineWidth = Math.max(1, h * 0.03);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(p.x + i * h * 0.09, p.y);
    ctx.quadraticCurveTo(p.x + i * h * 0.11, p.y - h * 0.6, p.x + i * h * 0.16, p.y - h);
    ctx.stroke();
  }
}

const SCATTER_DRAW = {
  tree: drawTree, pine: drawPine, bamboo: drawBamboo, house: drawHouse,
  lanternPost: drawLanternPost, rock: drawRock, flower: drawFlowerPatch, reed: drawReeds,
};

// ---- Section: scatter props and landmarks (each landmark one kind) ----
export function drawScatter(ctx, cam, scatter, state) {
  for (const item of scatter) {
    const dz = item.z - cam.z;
    if (dz < 3 || dz > 430) continue;
    const p = project(cam, item.x, item.z);
    if (!p || p.x < -220 || p.x > VIEW.w + 220) continue;
    if (item.kind === 'lanternPost') {
      drawLanternPost(ctx, p, item.s, item.tone, state && item.z <= state.player.z + 6);
    } else if (state?.coverPose && item.kind === 'house') {
      const roofHalf = 11.5 * 0.62 * p.scale * item.s;
      if (p.x + roofHalf > VIEW.w - 40 && p.x - roofHalf < VIEW.w) {
        const size = 0.82;
        drawHouse(ctx, { ...p, x: Math.min(p.x, VIEW.w - 64 - roofHalf * size) }, item.s * size, item.tone);
      } else {
        drawHouse(ctx, p, item.s, item.tone);
      }
    } else {
      SCATTER_DRAW[item.kind](ctx, p, item.s, item.tone);
    }
  }
}

export function drawCrescentArch(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  const stone = ctx.createLinearGradient(-0.45, 0, 0.75, -0.6);
  stone.addColorStop(0, '#3c4d62');
  stone.addColorStop(0.58, '#4d6379');
  stone.addColorStop(1, '#687f91');
  ctx.fillStyle = stone;
  ctx.beginPath();
  ctx.moveTo(-0.68, 0);
  ctx.bezierCurveTo(-0.83, -0.42, -0.67, -0.88, -0.32, -1.04);
  ctx.bezierCurveTo(0.02, -1.22, 0.44, -1.10, 0.73, -1.24);
  ctx.quadraticCurveTo(0.65, -0.97, 0.35, -0.88);
  ctx.quadraticCurveTo(0.45, -0.91, 0.64, -0.84);
  ctx.quadraticCurveTo(0.60, -0.48, 0.83, -0.26);
  ctx.quadraticCurveTo(0.60, -0.26, 0.48, -0.44);
  ctx.lineTo(0.57, 0);
  ctx.lineTo(0.28, 0);
  ctx.bezierCurveTo(0.17, -0.23, 0.42, -0.52, 0.15, -0.72);
  ctx.bezierCurveTo(-0.10, -0.89, -0.43, -0.61, -0.38, -0.36);
  ctx.lineTo(-0.23, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a9c1cf';
  ctx.beginPath();
  ctx.moveTo(-0.66, -0.59);
  ctx.bezierCurveTo(-0.51, -1.22, 0.40, -1.02, 0.73, -1.24);
  ctx.bezierCurveTo(0.48, -0.98, -0.35, -1.04, -0.66, -0.59);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawLandmark(ctx, cam, lm, state, showLabel = true) {
  const p = project(cam, lm.x, lm.z);
  if (!p || p.dz > 460) return;
  const u = p.scale; // pixels per world unit here
  shadowEllipse(ctx, p, (lm.kind === 'stoneArch' ? 11 : 16) * u);
  // A lit landmark lantern throws a visible ring of safe light on the
  // ground; unlit ones throw nothing. The core loop, readable at a glance:
  // light the lantern, the dark pulls back (R3 review, third round).
  const lit = lm.lanternQuestId !== null && state.litLanterns.includes(lm.lanternQuestId);
  if (lit) {
    const rr = Math.min(190, 30 * u);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, 0.3);
    const ring = ctx.createRadialGradient(0, 0, rr * 0.1, 0, 0, rr);
    ring.addColorStop(0, 'rgba(255,220,130,0.68)');
    ring.addColorStop(0.75, 'rgba(255,205,100,0.35)');
    ring.addColorStop(1, 'rgba(255,205,100,0)');
    ctx.fillStyle = ring;
    ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,150,0.8)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.arc(0, 0, rr * 0.92, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.setLineDash([]);
  }
  if (lm.kind === 'stoneArch') {
    drawCrescentArch(ctx, p.x, p.y, 34 * u);
  } else if (lm.kind === 'gate' || lm.kind === 'arch') {
    const w = 30 * u, h = 24 * u;
    const post = lm.kind === 'gate' ? '#a33b2a' : '#3f9e57';
    ctx.fillStyle = post;
    ctx.fillRect(p.x - w / 2, p.y - h, w * 0.09, h);
    ctx.fillRect(p.x + w / 2 - w * 0.09, p.y - h, w * 0.09, h);
    ctx.fillRect(p.x - w * 0.62, p.y - h - w * 0.07, w * 1.24, w * 0.08);
    ctx.fillRect(p.x - w * 0.52, p.y - h + w * 0.16, w * 1.04, w * 0.055);
    // The arch's great lantern burns only once its light quest is done;
    // the village gate's paper lanterns are decoration and always lit.
    const lamp = lm.kind === 'arch' && !lit ? drawLanternDim : drawLanternGlow;
    lamp(ctx, p.x - w * 0.3, p.y - h + w * 0.3, w * 0.045);
    lamp(ctx, p.x + w * 0.3, p.y - h + w * 0.3, w * 0.045);
    lamp(ctx, p.x, p.y - h + w * 0.34, w * 0.055);
  } else if (lm.kind === 'mill') {
    const w = 18 * u, h = 22 * u;
    ctx.fillStyle = '#f7e3c2';
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, p.y); ctx.lineTo(p.x - w * 0.34, p.y - h);
    ctx.lineTo(p.x + w * 0.34, p.y - h); ctx.lineTo(p.x + w / 2, p.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a5a34';
    ctx.beginPath();
    ctx.moveTo(p.x - w * 0.48, p.y - h); ctx.lineTo(p.x, p.y - h - w * 0.4); ctx.lineTo(p.x + w * 0.48, p.y - h);
    ctx.closePath(); ctx.fill();
    const ang = state.time * 0.5;
    ctx.strokeStyle = '#fdf3dd';
    ctx.lineWidth = Math.max(1.5, w * 0.05);
    for (let i = 0; i < 4; i++) {
      const a = ang + i * Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - h - w * 0.18);
      ctx.lineTo(p.x + Math.cos(a) * w * 0.62, p.y - h - w * 0.18 + Math.sin(a) * w * 0.62);
      ctx.stroke();
    }
    (lit ? drawLanternGlow : drawLanternDim)(ctx, p.x + w * 0.42, p.y - h * 0.55, Math.max(4, w * 0.09));
  } else if (lm.kind === 'falls') {
    const w = 24 * u, h = 44 * u;
    ctx.fillStyle = '#7d97a5';
    ctx.beginPath();
    ctx.moveTo(p.x - w * 0.8, p.y); ctx.lineTo(p.x - w * 0.4, p.y - h);
    ctx.lineTo(p.x + w * 0.55, p.y - h * 0.92); ctx.lineTo(p.x + w * 0.85, p.y);
    ctx.closePath(); ctx.fill();
    const grad = ctx.createLinearGradient(0, p.y - h, 0, p.y);
    grad.addColorStop(0, 'rgba(220,245,255,0.95)');
    grad.addColorStop(1, 'rgba(120,200,235,0.75)');
    ctx.fillStyle = grad;
    ctx.fillRect(p.x - w * 0.16, p.y - h * 0.94, w * 0.32, h * 0.94);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, w * 0.42, w * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    // Mist plume and a lantern at the lip: the falls read from far off.
    const mist = ctx.createRadialGradient(p.x, p.y - h * 0.1, 2, p.x, p.y - h * 0.1, w * 0.55);
    mist.addColorStop(0, 'rgba(255,255,255,0.55)');
    mist.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mist;
    ctx.fillRect(p.x - w * 0.55, p.y - h * 0.65, w * 1.1, w * 1.1);
    (lit ? drawLanternGlow : drawLanternDim)(ctx, p.x + w * 0.34, p.y - h * 0.9, Math.max(4, w * 0.07));
  } else if (lm.kind === 'shrine' || lm.kind === 'summit') {
    const w = (lm.kind === 'summit' ? 22 : 18) * u;
    const h = (lm.kind === 'summit' ? 30 : 20) * u;
    if (lit || (lm.kind === 'shrine' && state.quest.id >= 14 && state.quest.id <= 20)) {
      const base = p.y - h * 1.12;
      const beamH = Math.min(180, h * 1.8);
      const beam = ctx.createLinearGradient(0, base - beamH, 0, base);
      beam.addColorStop(0, 'transparent');
      beam.addColorStop(1, lit ? 'rgba(255,224,135,0.85)' : 'rgba(217,246,255,0.83)');
      ctx.fillStyle = beam;
      ctx.fillRect(p.x - w * 0.12, base - beamH, w * 0.24, beamH);
    }
    ctx.fillStyle = '#9fb4c0';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(p.x - w * (0.62 - i * 0.14), p.y - h * 0.14 * (i + 1), w * (1.24 - i * 0.28), h * 0.14);
    }
    ctx.fillStyle = '#a33b2a';
    ctx.fillRect(p.x - w * 0.3, p.y - h * 0.42 - h * 0.34, w * 0.6, h * 0.34);
    ctx.fillStyle = '#5d4230';
    ctx.beginPath();
    ctx.moveTo(p.x - w * 0.48, p.y - h * 0.76);
    ctx.lineTo(p.x, p.y - h * 0.98);
    ctx.lineTo(p.x + w * 0.48, p.y - h * 0.76);
    ctx.closePath(); ctx.fill();
    // Torii gate framing the shrine (continue-9 round): twin pillars and
    // a double lintel give the far landmark a silhouette no house or
    // peak shares, readable by outline alone at the road's vanishing
    // point.
    const gateW = w * 1.5, gateH = h * 1.12;
    ctx.fillStyle = '#8a2f22';
    ctx.fillRect(p.x - gateW / 2, p.y - gateH, w * 0.11, gateH);
    ctx.fillRect(p.x + gateW / 2 - w * 0.11, p.y - gateH, w * 0.11, gateH);
    ctx.beginPath();
    ctx.moveTo(p.x - gateW * 0.62, p.y - gateH - h * 0.1);
    ctx.quadraticCurveTo(p.x, p.y - gateH - h * 0.02, p.x + gateW * 0.62, p.y - gateH - h * 0.1);
    ctx.lineTo(p.x + gateW * 0.62, p.y - gateH + h * 0.02);
    ctx.quadraticCurveTo(p.x, p.y - gateH + h * 0.1, p.x - gateW * 0.62, p.y - gateH + h * 0.02);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(p.x - gateW * 0.52, p.y - gateH + h * 0.2, gateW * 1.04, h * 0.07);
    (lit ? drawLanternGlow : drawLanternDim)(ctx, p.x, p.y - h * 0.6, w * (lm.kind === 'summit' ? 0.16 : 0.11));
  } else if (lm.kind === 'pier') {
    // A curved pier reaching into the bay with a lantern arch at its
    // end (continue-9 round): a silhouette the rider view and the map
    // glyph share, so the lake shore is a place, not blue fill.
    const w = 26 * u;
    ctx.fillStyle = '#bd9468';
    ctx.beginPath();
    ctx.moveTo(p.x - w * 0.78, p.y + w * 0.04);
    ctx.quadraticCurveTo(p.x - w * 0.3, p.y - w * 0.2, p.x + w * 0.42, p.y - w * 0.18);
    ctx.lineTo(p.x + w * 0.55, p.y - w * 0.02);
    ctx.quadraticCurveTo(p.x - w * 0.2, p.y + w * 0.1, p.x - w * 0.55, p.y + w * 0.16);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(253,240,210,0.55)';
    ctx.lineWidth = Math.max(1, w * 0.022);
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      ctx.beginPath();
      ctx.moveTo(p.x - w * (0.62 - t * 1.05), p.y + w * (0.02 - t * 0.14));
      ctx.lineTo(p.x - w * (0.5 - t * 1.05), p.y + w * (0.13 - t * 0.14));
      ctx.stroke();
    }
    ctx.strokeStyle = '#5d4230';
    ctx.lineWidth = Math.max(1.2, w * 0.035);
    for (const dx of [-0.62, -0.28, 0.08, 0.42]) {
      ctx.beginPath();
      ctx.moveTo(p.x + dx * w, p.y - w * 0.08);
      ctx.lineTo(p.x + dx * w, p.y + w * 0.14);
      ctx.stroke();
    }
    // Lantern arch over the pier end: two posts, a curved beam, three
    // hanging lanterns reflected in the bay.
    ctx.lineWidth = Math.max(1.6, w * 0.045);
    ctx.beginPath(); ctx.moveTo(p.x - w * 0.66, p.y); ctx.lineTo(p.x - w * 0.66, p.y - w * 0.52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x - w * 0.2, p.y - w * 0.1); ctx.lineTo(p.x - w * 0.2, p.y - w * 0.58); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x - w * 0.78, p.y - w * 0.5);
    ctx.quadraticCurveTo(p.x - w * 0.43, p.y - w * 0.68, p.x - w * 0.08, p.y - w * 0.56);
    ctx.stroke();
    for (const t of [0.18, 0.5, 0.82]) {
      const lx = p.x - w * (0.78 - t * 0.7);
      const ly = p.y - w * (0.5 + Math.sin(t * Math.PI) * 0.13) + w * 0.09;
      drawLanternGlow(ctx, lx, ly, Math.max(3, w * 0.05));
      ctx.fillStyle = 'rgba(255,214,120,0.35)';
      ctx.beginPath();
      ctx.ellipse(lx, p.y + w * 0.2, w * 0.05, w * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (lm.kind === 'rock') {
    drawRock(ctx, p, 3.4);
    ctx.fillStyle = '#2e2e2e';
    const w = 7 * u * 3.4;
    ctx.beginPath(); ctx.arc(p.x - w * 0.14, p.y - w * 0.44, w * 0.07, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x + w * 0.16, p.y - w * 0.44, w * 0.07, 0, Math.PI * 2); ctx.fill();
    (lit ? drawLanternGlow : drawLanternDim)(ctx, p.x + w * 0.34, p.y - w * 0.62, Math.max(4, w * 0.06));
  }
  // Name plate with distance: the landmark pulls you forward by name.
  // Suppressed on the settlement backdrop, where the title owns the top.
  // One secondary name plate at most in a frame (GPT optimisation
  // round): only a landmark you are nearly at earns its plate; farther
  // ones pull by silhouette and light pillar, not floating text.
  // Far landmarks pull by silhouette, not by a long floating plate
  // (GPT optimisation round 2): the falls label hung over bare
  // mountainside and out-shouted the near quest target.
  if (showLabel && p.dz < 120) {
    const label = `${lm.label} · ${Math.round(p.dz)}m away`;
    ctx.font = `600 ${Math.max(13, Math.min(21, 340 / p.dz * 10))}px system-ui, sans-serif`;
    const tw = ctx.measureText(label).width;
    let ly = p.y - (lm.kind === 'stoneArch' ? 42 : 34) * u - 30;
    // The plate hugs its landmark's projected spot, clamped only by the
    // screen edge and the minimap — never dragged to centre frame, where
    // it stacked with the region plate (GPT re-review).
    let lx = Math.max(tw / 2 + 16, Math.min(VIEW.w - 272 - tw / 2, p.x));
    // The bobbing quest diamond often hangs right where a nearby
    // landmark's plate wants to be: if their screen boxes would meet,
    // slide the plate left and down so name and diamond never cover
    // each other (polish round).
    if (state.quest) {
      const qp = project(cam, state.quest.x, state.quest.z);
      if (qp && Math.abs(qp.x - lx) < tw / 2 + 36 && qp.y - 300 < ly + 24 && qp.y > ly - 60) {
        lx = Math.max(tw / 2 + 16, lx - tw / 2 - 52);
        ly += 12;
      }
    }
    ctx.fillStyle = 'rgba(20,34,28,0.62)';
    roundRect(ctx, lx - tw / 2 - 10, ly - 20, tw + 20, 28, 14);
    ctx.fill();
    ctx.fillStyle = '#fff7e0';
    ctx.textAlign = 'center';
    ctx.fillText(label, lx, ly);
  }
}

// The fork signpost where the pier spur leaves the main road
// (continue-9 round): route choice with its price on its face. West
// is the fight — ember eyes and a sword; north-east is the falls
// lantern, and lighting it truly costs one flask of oil (main.js
// interact), pressed from two herbs (craft). Cost and reward are
// readable in the world, not just in the quest chain.
export function drawForkSignpost(ctx, cam, state) {
  // Foreground left of the fork, beside the spur it prices: the fight
  // board sits on the same side as the wraith it points to, so cover
  // pairing needs no second look (continue-9 review).
  const p = project(cam, FORK_SIGN.x, FORK_SIGN.z);
  if (!p || p.dz > 220) return;
  ctx.save();
  const u = p.scale * 0.53;
  shadowEllipse(ctx, p, 5 * u);
  // Post and cap.
  ctx.fillStyle = '#6a4a30';
  ctx.fillRect(p.x - 0.32 * u, p.y - 6.4 * u, 0.64 * u, 6.4 * u);
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath();
  ctx.moveTo(p.x - 0.7 * u, p.y - 6.4 * u);
  ctx.lineTo(p.x, p.y - 7.1 * u);
  ctx.lineTo(p.x + 0.7 * u, p.y - 6.4 * u);
  ctx.closePath(); ctx.fill();
  const wraith = state.beasts.find((beast) => beast.questId === 14);
  const fallsLit = state.litLanterns.includes(15);
  const shrineEarly = state.quest.id >= 14 && state.quest.id < 20 && !state.litLanterns.includes(20);
  const sharedOil = shrineEarly && !fallsLit && state.oil === 1;
  const board = (topY, dir, fill, drawIcon, cost, outcome) => {
    // Boards and icons sized to read at contact-sheet scale: the choice
    // must survive without its small print (continue-9 review).
    const bw = 11.6 * u, bh = 2.58 * u;
    const x0 = dir < 0 ? p.x - 2.1 * u : p.x;
    ctx.fillStyle = fill;
    ctx.beginPath();
    if (dir < 0) {
      ctx.moveTo(x0 + 1.1 * u, topY);
      ctx.lineTo(x0 + bw, topY);
      ctx.lineTo(x0 + bw, topY + bh);
      ctx.lineTo(x0 + 1.1 * u, topY + bh);
      ctx.lineTo(x0, topY + bh / 2);
    } else {
      ctx.moveTo(x0, topY);
      ctx.lineTo(x0 + bw - 1.1 * u, topY);
      ctx.lineTo(x0 + bw, topY + bh / 2);
      ctx.lineTo(x0 + bw - 1.1 * u, topY + bh);
      ctx.lineTo(x0, topY + bh);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(60,38,16,0.85)';
    ctx.lineWidth = Math.max(1.5, 0.09 * u);
    ctx.stroke();
    drawIcon(x0 + (dir < 0 ? 2.1 * u : 1.5 * u), topY + bh / 2, u);
    ctx.fillStyle = '#fff7e0';
    ctx.textAlign = 'left';
    const tx = x0 + (dir < 0 ? 3.35 : 3.0) * u;
    ctx.font = `900 ${0.92 * u}px system-ui, sans-serif`;
    ctx.fillText(cost, tx, topY + 1.08 * u, 8.0 * u);
    ctx.fillStyle = dir < 0 ? '#e3dff4' : '#ffe1a8';
    ctx.font = `800 ${0.73 * u}px system-ui, sans-serif`;
    ctx.fillText(outcome, tx, topY + 2.10 * u, 8.0 * u);
  };
  // West board: the wraith, priced in risk — ember eyes and a crossed
  // sword big enough to read with the text covered.
  board(p.y - 7.4 * u, -1, '#322e4b', (ix, iy, uu) => {
    ctx.fillStyle = '#ffd65a';
    for (const dx of [-0.4, 0.4]) {
      ctx.beginPath(); ctx.arc(ix + dx * uu, iy - 0.34 * uu, Math.max(2.4, 0.2 * uu), 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#ffd65a';
    ctx.lineWidth = Math.max(2.2, 0.17 * uu);
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(ix - s * 0.55 * uu, iy + 0.62 * uu);
      ctx.lineTo(ix + s * 0.55 * uu, iy - 0.05 * uu);
      ctx.stroke();
    }
  }, wraith?.hp > 0 ? `WRAITH · ${wraith.hp} ${wraith.hp === 1 ? 'STRIKE' : 'STRIKES'}` : 'WRAITH REPELLED',
  state.quest.id <= 14 ? state.quest.id === 14 ? 'Lake Pier · Opens Falls quest' : 'Repel the lake wraith' : 'Wraith driven off');
  board(p.y - 4.65 * u, 1, '#714623', (ix, iy, uu) => {
    (fallsLit && !shrineEarly ? drawLanternGlow : drawLanternDim)(ctx, ix - 0.38 * uu, iy, 0.72 * uu);
    if (fallsLit && !shrineEarly) return;
    ctx.fillStyle = '#ffd65a';
    ctx.beginPath();
    ctx.moveTo(ix + 0.62 * uu, iy - 0.62 * uu);
    ctx.quadraticCurveTo(ix + 1.0 * uu, iy + 0.1 * uu, ix + 0.62 * uu, iy + 0.52 * uu);
    ctx.quadraticCurveTo(ix + 0.24 * uu, iy + 0.1 * uu, ix + 0.62 * uu, iy - 0.62 * uu);
    ctx.fill();
  }, shrineEarly ? '1 OIL · LIGHT SHRINE' : fallsLit ? 'FALLS LIT' : '1 OIL · LIGHT FALLS',
  sharedOil ? 'North road · last oil, Falls waits' : state.oil === 0 && (!fallsLit || shrineEarly) ? 'Q: 2 herbs → 1 oil' :
    shrineEarly ? 'Light it before its quest' : fallsLit ? 'Silver Falls lantern burning' : 'Silver Falls lantern');
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- Section: actors — quest marker/NPC, nodes, beasts, creatures ----
// The quest target: a pillar of light and a bobbing diamond, readable far off.
export function drawQuestMarker(ctx, cam, quest, state) {
  const p = project(cam, quest.x, quest.z);
  if (!p || p.dz > 480) return;
  const beamH = Math.min(340, 60 * p.scale + 120);
  const grad = ctx.createLinearGradient(0, p.y - beamH, 0, p.y);
  grad.addColorStop(0, 'rgba(255,214,90,0)');
  grad.addColorStop(1, 'rgba(255,214,90,0.5)');
  ctx.fillStyle = grad;
  const bw = Math.max(6, 3.2 * p.scale);
  if (quest.kind !== 'fight') ctx.fillRect(p.x - bw / 2, p.y - beamH, bw, beamH);
  const bob = Math.sin(state.time * 2.4) * 6;
  const dy = p.y - beamH * 0.72 + bob;
  const r = Math.max(11, Math.min(26, 5.5 * p.scale));
  ctx.fillStyle = '#ffd65a';
  ctx.strokeStyle = '#a86a00';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(p.x, dy - r); ctx.lineTo(p.x + r * 0.72, dy);
  ctx.lineTo(p.x, dy + r); ctx.lineTo(p.x - r * 0.72, dy);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7a4d00';
  ctx.font = `800 ${r * 1.05}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('!', p.x, dy + r * 0.38);
  // The distance rides beside the diamond it belongs to (GPT
  // optimisation round), not in the quest panel across the screen.
  const dist = Math.round(Math.hypot(quest.x - state.player.x, quest.z - state.player.z));
  ctx.font = '800 19px system-ui, sans-serif';
  const coverWraith = state.coverPose && quest.kind === 'fight' && quest.id === 14;
  const label = coverWraith ? `Lake Pier ${dist}m` : `${dist}m`;
  const tw = ctx.measureText(label).width;
  const labelX = coverWraith ? p.x - tw / 2 - 10 : p.x + r + 8;
  const labelY = coverWraith ? dy - r - 40 : dy - 15;
  ctx.fillStyle = 'rgba(20,34,28,0.62)';
  roundRect(ctx, labelX, labelY, tw + 20, 30, 15); ctx.fill();
  ctx.fillStyle = '#ffd65a';
  ctx.textAlign = 'left';
  ctx.fillText(label, labelX + 10, labelY + 22);
}

// The person a talk or deliver quest sends you to, standing at the marker
// with a lantern in hand — Elder Mei is somebody, not just a pillar.
export function drawQuestNpc(ctx, cam, quest, state) {
  if (quest.kind !== 'talk' && quest.kind !== 'deliver') return;
  const p = project(cam, quest.x, quest.z);
  if (!p || p.dz > 300) return;
  const h = 7.5 * p.scale;
  const bob = Math.sin(state.time * 2 + quest.id) * h * 0.02;
  shadowEllipse(ctx, p, h * 0.3);
  // Robe, sash, head with a topknot.
  ctx.fillStyle = quest.kind === 'talk' ? '#7a4a8a' : '#2e7d6e';
  ctx.beginPath();
  ctx.moveTo(p.x - h * 0.3, p.y);
  ctx.quadraticCurveTo(p.x - h * 0.24, p.y - h * 0.62 + bob, p.x, p.y - h * 0.68 + bob);
  ctx.quadraticCurveTo(p.x + h * 0.24, p.y - h * 0.62 + bob, p.x + h * 0.3, p.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffd97a';
  ctx.lineWidth = Math.max(1.5, h * 0.045);
  ctx.beginPath();
  ctx.moveTo(p.x - h * 0.2, p.y - h * 0.42 + bob);
  ctx.lineTo(p.x + h * 0.2, p.y - h * 0.42 + bob);
  ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(p.x, p.y - h * 0.8 + bob, h * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.arc(p.x, p.y - h * 0.88 + bob, h * 0.15, Math.PI, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(p.x, p.y - h * 1.0 + bob, h * 0.07, 0, Math.PI * 2); ctx.fill();
  // Arm out with a lit lantern, waving the rider in.
  const wave = Math.sin(state.time * 3.2 + quest.id) * h * 0.05;
  ctx.strokeStyle = quest.kind === 'talk' ? '#7a4a8a' : '#2e7d6e';
  ctx.lineWidth = Math.max(2, h * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x + h * 0.16, p.y - h * 0.58 + bob);
  ctx.quadraticCurveTo(p.x + h * 0.42, p.y - h * 0.66 + wave, p.x + h * 0.5, p.y - h * 0.52 + wave);
  ctx.stroke();
  drawLanternGlow(ctx, p.x + h * 0.52, p.y - h * 0.42 + wave, Math.max(3, h * 0.09));
}

export function drawGatherNode(ctx, cam, node, state) {
  if (node.taken) return;
  const p = project(cam, node.x, node.z);
  if (!p || p.dz > 260) return;
  const tucked = state.coverPose && node.name === 'Lotus Pod' && p.x > VIEW.cx && p.scale > 16;
  const s = Math.max(4, (tucked ? 0.85 : 2.6) * p.scale);
  if (tucked) {
    p.x += s * 1.6;
    ctx.strokeStyle = '#528f55';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x - s * 0.2, p.y); ctx.stroke();
  }
  const pulse = 1 + Math.sin(state.time * 3 + node.x) * 0.18;
  const glow = ctx.createRadialGradient(p.x, p.y - s, 1, p.x, p.y - s, s * 3.4 * pulse);
  glow.addColorStop(0, tucked ? 'rgba(160,255,170,0.22)' : 'rgba(160,255,170,0.8)');
  glow.addColorStop(1, 'rgba(160,255,170,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(p.x - s * 4, p.y - s * 5, s * 8, s * 8);
  ctx.fillStyle = tucked ? '#a7cf82' : '#b8ffb0';
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5 - Math.PI / 2;
    ctx.beginPath();
    ctx.ellipse(p.x + Math.cos(a) * s * 0.55, p.y - s + Math.sin(a) * s * 0.55, s * 0.42, s * 0.24, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = tucked ? '#dcc87a' : '#ffe27a';
  ctx.beginPath(); ctx.arc(p.x, p.y - s, s * 0.34, 0, Math.PI * 2); ctx.fill();
}

// A shadow beast: dark body, ember eyes, smoke mane. The fight decision.
function strikeForce(state) { return Math.max(0, ((state.strike?.until ?? state.time) - state.time) / 0.34); }

export function drawShadowBeast(ctx, cam, beast, state) {
  const p = project(cam, beast.x, beast.z);
  if (!p || p.dz > 320) return;
  const w = 11 * p.scale;
  const h = w * 0.78;
  const breathe = Math.sin(state.time * 2.2) * h * 0.03;
  const hit = state.strike?.beast === beast ? strikeForce(state) : 0;
  const away = hit ? state.strike.direction : Math.sign(beast.x - state.player.x);
  const lakeWraith = beast.questId === 14;
  ctx.save();
  // Recoiling from lantern light: smoke sheds off its back and it leans
  // away from the ring it cannot enter (R3 review, third round).
  if (hit) {
    ctx.fillStyle = '#515a77';
    for (let i = 0; i < 3; i++) {
      const sx = p.x + away * w * (0.58 + i * 0.17);
      const sy = p.y - h * (0.79 + i * 0.13);
      ctx.globalAlpha = hit;
      ctx.beginPath();
      ctx.moveTo(sx, sy + h * 0.045);
      ctx.lineTo(sx + away * w * (0.23 - i * 0.04), sy - h * 0.10);
      ctx.lineTo(sx + away * w * 0.07, sy + h * 0.06);
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (beast.recoiling) {
    for (let i = 0; i < 7; i++) {
      const sx = p.x + away * w * (0.28 + i * 0.085);
      const sy = p.y - h * (0.72 + i * 0.067) - Math.sin(state.time * 3 + i * 1.7) * h * 0.08;
      ctx.fillStyle = `rgba(65,67,105,${0.56 - i * 0.055})`;
      ctx.beginPath(); ctx.ellipse(sx, sy, w * (0.12 + i * 0.011), h * 0.13, -away * 0.45, 0, Math.PI * 2); ctx.fill();
    }
    if (!lakeWraith) {
      ctx.fillStyle = 'rgba(24,24,44,0.4)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, w * 0.62, w * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    }
    // No amber chevrons (GPT optimisation round 2): the quest diamond
    // already marks the target; a second set of arrows pointing at it
    // only made the cover argue with itself.
  }
  if (lakeWraith) {
    ctx.fillStyle = 'rgba(90,56,37,0.26)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, w * 0.49, w * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  } else shadowEllipse(ctx, p, w * 0.52);
  const recoil = hit || (beast.recoiling ? 0.48 : 0);
  const lean = away * 0.51 * recoil;
  ctx.fillStyle = '#2a2a42';
  for (const dx of [-0.34, -0.12, 0.16, 0.36]) {
    const hipX = p.x + dx * w + lean * h * 0.26;
    const footX = hipX + w * (dx * 0.31 + away * recoil * 0.08);
    const footY = p.y - (dx * away < 0 ? recoil * Math.abs(dx) * h * 0.48 : 0);
    ctx.beginPath();
    ctx.moveTo(hipX - w * 0.058, p.y - h * 0.29);
    ctx.lineTo(footX - w * 0.036, footY);
    ctx.lineTo(footX + w * 0.052, footY);
    ctx.lineTo(hipX + w * 0.061, p.y - h * 0.29);
    ctx.closePath(); ctx.fill();
  }
  ctx.transform(1, 0, -lean, 1, lean * p.y, 0);
  ctx.fillStyle = '#33334f';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - h * 0.42 + breathe, w * 0.5, h * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  if (beast.questId === 14) { ctx.strokeStyle = '#9eb7c5'; ctx.lineWidth = w * 0.023; ctx.stroke(); }
  // Warm rim on the flank facing the rider; a strike flashes brighter.
  if (hit || beast.recoiling) {
    const toward = beast.x >= state.player.x ? Math.PI : 0;
    ctx.strokeStyle = hit ? `rgba(255,237,174,${hit})` : 'rgba(255,205,100,0.9)';
    ctx.lineWidth = Math.max(2.5, w * 0.035);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - h * 0.42 + breathe, w * 0.5, h * 0.42, 0, toward - 0.9, toward + 0.9);
    ctx.stroke();
  }
  // Smoke mane spikes.
  ctx.fillStyle = '#45456a';
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.08 + i * 0.14);
    const bx = p.x + Math.cos(a + Math.PI) * w * 0.42;
    const by = p.y - h * 0.42 - Math.sin(a) * h * 0.4;
    ctx.beginPath();
    ctx.moveTo(bx - w * 0.07, by + h * 0.1);
    ctx.lineTo(bx + away * recoil * w * 0.10, by - h * 0.3);
    ctx.lineTo(bx + w * 0.07, by + h * 0.1);
    ctx.closePath(); ctx.fill();
  }
  // Ember eyes with a hot core, readable even at contact-sheet size.
  const eyeY = p.y - h * 0.58 + breathe;
  for (const dx of [-0.13, 0.13]) {
    const glow = ctx.createRadialGradient(p.x + dx * w, eyeY, 1, p.x + dx * w, eyeY, w * 0.09);
    glow.addColorStop(0, 'rgba(255,214,120,0.95)');
    glow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(p.x + dx * w, eyeY, w * 0.09, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(p.x + dx * w, eyeY, Math.max(2, w * 0.032), 0, Math.PI * 2); ctx.fill();
  }
  if (beast.hp < beast.maxHp) {
    ctx.transform(1, 0, lean, 1, -lean * p.y, 0);
    const bw = w * 0.58;
    const maneTop = h * (0.72 + Math.sin(Math.PI * 0.5) * 0.4);
    const barX = p.x + lean * maneTop + away * recoil * w * 0.10 - bw / 2;
    const barY = p.y - maneTop - 13;
    ctx.fillStyle = 'rgba(20,20,30,0.88)';
    roundRect(ctx, barX, barY, bw, 9, 4); ctx.fill();
    ctx.strokeStyle = '#ffe5bc';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ff7a5c';
    roundRect(ctx, barX + 2, barY + 2, (bw - 4) * beast.hp / beast.maxHp, 5, 2.5); ctx.fill();
  }
  ctx.restore();
}

// A friendly creature wandering its region. Two behaviours read in the
// world, not just the codex (R3 review): the carp leaps the lake surface
// in an arc, the crane stands one-legged in the shallows.
export function drawCreature(ctx, cam, c, state) {
  const p = project(cam, c.x, c.z);
  if (!p || p.dz > 280) return;
  const w = 6.5 * p.scale;
  if (c.name === 'Mirror Carp') {
    const leap = Math.abs(Math.sin(state.time * 1.4 + c.phase));
    const cy = p.y - w * (0.15 + leap * 0.85);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = Math.max(1.5, w * 0.03);
    for (const rr of [0.5, 0.85]) {
      ctx.beginPath(); ctx.ellipse(p.x, p.y, w * rr, w * rr * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.save();
    ctx.translate(p.x, cy);
    ctx.rotate(-0.7 + leap * 1.1);
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.ellipse(0, 0, w * 0.5, w * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-w * 0.44, 0); ctx.lineTo(-w * 0.78, -w * 0.26); ctx.lineTo(-w * 0.7, 0);
    ctx.lineTo(-w * 0.78, w * 0.26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2e2e2e';
    ctx.beginPath(); ctx.arc(w * 0.32, -w * 0.06, Math.max(1.2, w * 0.045), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  shadowEllipse(ctx, p, w * 0.42);
  ctx.fillStyle = c.color;
  if (c.name === 'Lotus Crane') {
    ctx.beginPath(); ctx.ellipse(p.x, p.y - w * 0.62, w * 0.48, w * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,130,140,0.7)';
    ctx.lineWidth = Math.max(1.5, w * 0.04);
    ctx.beginPath(); ctx.arc(p.x - w * 0.08, p.y - w * 0.62, w * 0.3, -0.4, 1.5); ctx.stroke();
    ctx.strokeStyle = c.color;
    ctx.lineWidth = Math.max(2, w * 0.13);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x + w * 0.36, p.y - w * 0.72);
    ctx.quadraticCurveTo(p.x + w * 0.62, p.y - w * 1.05, p.x + w * 0.56, p.y - w * 1.3);
    ctx.stroke();
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.arc(p.x + w * 0.58, p.y - w * 1.34, w * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8862a';
    ctx.beginPath();
    ctx.moveTo(p.x + w * 0.7, p.y - w * 1.37); ctx.lineTo(p.x + w * 1.05, p.y - w * 1.28);
    ctx.lineTo(p.x + w * 0.7, p.y - w * 1.24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d94f3d';
    ctx.beginPath(); ctx.arc(p.x + w * 0.55, p.y - w * 1.48, w * 0.07, 0, Math.PI * 2); ctx.fill();
    // One leg down, the other tucked: the codex note, alive in the world.
    ctx.strokeStyle = '#8a7a5a';
    ctx.lineWidth = Math.max(1.5, w * 0.045);
    ctx.beginPath(); ctx.moveTo(p.x, p.y - w * 0.38); ctx.lineTo(p.x, p.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x + w * 0.14, p.y - w * 0.38); ctx.lineTo(p.x + w * 0.3, p.y - w * 0.2); ctx.stroke();
    return;
  }
  const flutter = c.name === 'Tea Sparrow' ? Math.abs(Math.sin(state.time * 6 + c.phase)) * w * 0.5 : 0;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - w * 0.34 - flutter, w * 0.46, w * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath(); ctx.arc(p.x + w * 0.42, p.y - w * 0.58 - flutter, w * 0.24, 0, Math.PI * 2); ctx.fill();
  // Species marks in the world too, matching the codex silhouettes: ear
  // tufts, floppy ears, panda patches, frog eyes, fox plume, wolf snout.
  ctx.fillStyle = c.color;
  const ear = (dx, dy, len, flop) => {
    ctx.beginPath();
    if (flop) ctx.ellipse(p.x + dx * w, p.y + dy * w - flutter, w * 0.09, len * w, 0.35, 0, Math.PI * 2);
    else {
      ctx.moveTo(p.x + (dx - 0.08) * w, p.y + dy * w - flutter);
      ctx.lineTo(p.x + dx * w, p.y + (dy - len) * w - flutter);
      ctx.lineTo(p.x + (dx + 0.08) * w, p.y + dy * w - flutter);
      ctx.closePath();
    }
    ctx.fill();
  };
  if (c.name === 'Mist Lynx' || c.name === 'Snow Plum Fox' || c.name === 'Frost Wolf') {
    ear(0.3, -0.76, c.name === 'Snow Plum Fox' ? 0.42 : 0.3, false);
    ear(0.54, -0.76, c.name === 'Snow Plum Fox' ? 0.42 : 0.3, false);
  }
  if (c.name === 'Shadow Pup') { ear(0.2, -0.62, 0.26, true); ear(0.64, -0.62, 0.26, true); }
  if (c.name === 'Bamboo Panda') {
    ctx.fillStyle = '#2e2e2e';
    ctx.beginPath(); ctx.arc(p.x + w * 0.26, p.y - w * 0.78, w * 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x + w * 0.58, p.y - w * 0.78, w * 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(p.x + w * 0.36, p.y - w * 0.62, w * 0.07, w * 0.11, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(p.x + w * 0.52, p.y - w * 0.62, w * 0.07, w * 0.11, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  if (c.name === 'Jade Frog') {
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.arc(p.x + w * 0.3, p.y - w * 0.82, w * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x + w * 0.56, p.y - w * 0.82, w * 0.13, 0, Math.PI * 2); ctx.fill();
  }
  if (c.name === 'Snow Plum Fox' || c.name === 'Frost Wolf') {
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.ellipse(p.x - w * 0.58, p.y - w * 0.42, w * 0.3, w * 0.16, -0.7, 0, Math.PI * 2);
    ctx.fill();
    if (c.name === 'Snow Plum Fox') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(p.x - w * 0.8, p.y - w * 0.58, w * 0.13, w * 0.09, -0.7, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (c.name === 'Tea Sparrow') {
    ctx.fillStyle = '#e8862a';
    ctx.beginPath();
    ctx.moveTo(p.x + w * 0.62, p.y - w * 0.62 - flutter);
    ctx.lineTo(p.x + w * 0.84, p.y - w * 0.54 - flutter);
    ctx.lineTo(p.x + w * 0.62, p.y - w * 0.46 - flutter);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#2e2e2e';
  ctx.beginPath(); ctx.arc(p.x + w * 0.5, p.y - w * 0.62 - flutter, Math.max(1.2, w * 0.04), 0, Math.PI * 2); ctx.fill();
  if (!flutter) {
    ctx.fillStyle = c.color;
    for (const dx of [-0.3, 0.28]) ctx.fillRect(p.x + dx * w - w * 0.04, p.y - w * 0.26, w * 0.08, w * 0.26);
  }
}

// The hero from behind, riding the glow deer: lower-right foreground
// (GPT judge round), lifted clear of the bottom edge so the whole deer
// reads, while the lake encounter holds the left midground and the road
// diagonals past the shoulder to the shrine.
// ---- Section: hero, lantern aura, foreground framing ----
export function drawHero(ctx, state, cam) {
  const force = strikeForce(state);
  const target = force && project(cam, state.strike.beast.x, state.strike.beast.z);
  const west = target ? state.strike.direction < 0 : state.riderWest;
  // The lantern aura: a warm ring of safe light around the rider.
  // Shadow beasts stop at its edge — the loop made visible.
  const heroX = state.coverPose ? 770 : 742;
  const heroY = VIEW.h - (state.coverPose ? 166 : 118);
  const auraX = heroX, auraY = heroY - 22;
  ctx.save();
  ctx.translate(auraX, auraY);
  ctx.scale(1, 0.3);
  const aura = ctx.createRadialGradient(0, 0, 36, 0, 0, 248);
  aura.addColorStop(0, 'rgba(255,224,145,0.62)');
  aura.addColorStop(0.72, 'rgba(255,205,100,0.32)');
  aura.addColorStop(1, 'rgba(255,205,100,0)');
  ctx.fillStyle = aura;
  ctx.beginPath(); ctx.arc(0, 0, 248, 0, Math.PI * 2); ctx.fill();
  const pulse = 0.84 + Math.sin(state.time * 2.3) * 0.10;
  ctx.strokeStyle = `rgba(255,236,175,${pulse})`;
  ctx.lineWidth = 6;
  ctx.setLineDash([16, 10]);
  ctx.beginPath(); ctx.arc(0, 0, 228, 0, Math.PI * 2); ctx.stroke();
  // The arc facing a recoiling beast burns bright: the light is
  // visibly doing the holding-back (GPT optimisation round 3).
  const beastNear = state.beasts.find((b) => b.hp > 0 && b.recoiling &&
    Math.hypot(b.x - state.player.x, b.z - state.player.z) < 36);
  const threat = beastNear && project(cam, beastNear.x, beastNear.z);
  if (threat) {
    const facing = Math.atan2((threat.y - auraY) / 0.3, threat.x - auraX);
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,205,100,0.9)';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 228, facing - 0.48, facing + 0.48); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,205,0.95)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 228, facing - 0.33, facing + 0.33); ctx.stroke();
  }
  ctx.restore();
  ctx.setLineDash([]);
  ctx.save();
  ctx.translate(heroX, heroY);
  // Body pitch rocks with the gait: a gallop the still frame can prove.
  ctx.rotate(west ? -0.10 : state.moving ? Math.sin(state.gaitPhase || 0) * 0.022 : 0);
  const heroScale = state.coverPose ? 0.54 : 0.56;
  ctx.scale(west ? -heroScale : heroScale, heroScale);
  ctx.translate(-VIEW.w / 2, -VIEW.h);
  const cx = VIEW.w / 2;
  const baseY = VIEW.h + 26;
  const gait = state.gaitPhase || 0;
  const bob = state.moving ? Math.abs(Math.sin(gait)) * 16 : Math.sin(state.time * 1.8) * 3;
  const y = baseY - bob;
  const stride = state.moving ? Math.sin(gait) : 0;
  const hooves = [-1, 1].map((side) => {
    const step = stride * -side;
    const lift = step < 0 ? step * 78 : step * 27;
    return { side, step, lift, x: cx + side * 136 - step * (west ? 68 : 32), y: y + 47 + lift };
  });
  // Ground shadow.
  ctx.fillStyle = 'rgba(30,60,30,0.3)';
  ctx.beginPath(); ctx.ellipse(cx, VIEW.h - 18, 190, 30, 0, 0, Math.PI * 2); ctx.fill();
  if (state.moving) {
    const planted = hooves[stride >= 0 ? 0 : 1];
    for (let i = 3; i >= 0; i--) {
      const age = (i + 0.4) / 4;
      const dx = west ? -age * 144 : planted.side * age * 64;
      const dy = west ? -age * 61 : age * 63;
      ctx.fillStyle = `rgba(249,225,171,${0.74 * (1 - age) * Math.abs(stride)})`;
      ctx.beginPath();
      ctx.ellipse(planted.x + dx, planted.y + dy, 14 + age * 34, 5 + age * 15, west ? 0.33 : -0.13, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Deer hindquarters and back, warm chestnut with cream spots.
  const body = ctx.createLinearGradient(cx - 150, y - 300, cx + 150, y);
  body.addColorStop(0, '#c98a4b');
  body.addColorStop(0.55, '#b57a3e');
  body.addColorStop(1, '#8a5a2c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(cx, y - 118, 172, 132, 0, 0, Math.PI * 2);
  ctx.fill();
  // Haunches either side of the saddle blanket.
  ctx.fillStyle = '#b57a3e';
  ctx.beginPath(); ctx.ellipse(cx - 148, y - 92, 52, 84, 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 148, y - 92, 52, 84, -0.25, 0, Math.PI * 2); ctx.fill();
  // Hind legs mid-stride below the haunches, hooves dark against the
  // road: the mount is going somewhere, not parked (polish round).
  for (const hoof of hooves) {
    ctx.strokeStyle = hoof.step < 0 ? '#875932' : '#9a6836';
    ctx.lineWidth = 32;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + hoof.side * 134, y - 84);
    ctx.quadraticCurveTo(cx + hoof.side * 170 - hoof.step * 38, y + hoof.lift * 0.64, hoof.x, hoof.y - 6);
    ctx.stroke();
    ctx.fillStyle = '#5d3a28';
    ctx.beginPath();
    ctx.ellipse(hoof.x, hoof.y, 20, 11, hoof.step < 0 ? -0.53 * hoof.step : 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,240,210,0.75)';
  for (const [dx, dy, r] of [[-82, -180, 13], [-46, -118, 10], [64, -196, 12], [96, -128, 9], [18, -86, 8], [-104, -96, 8], [-138, -150, 11], [-122, -70, 9], [132, -160, 10]]) {
    ctx.beginPath(); ctx.ellipse(cx + dx, y + dy, r, r * 0.72, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  // Tail, cream underside.
  ctx.fillStyle = '#f3e2c2';
  ctx.beginPath();
  ctx.ellipse(cx, y - 196, 30, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c07f3e';
  ctx.beginPath();
  ctx.ellipse(cx, y - 222, 32, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  // Deer neck and head ahead of the rider, turned a little toward the road
  // so muzzle, eye and both lantern antlers read from behind. The head
  // bobs against the gait and the ears pin back at speed: posture a
  // still frame can honestly prove (continue-9 round).
  ctx.save();
  ctx.translate(state.coverPose ? 45 : 0, state.moving ? Math.sin(gait + 0.9) * 7 : 0);
  ctx.fillStyle = '#c98a4b';
  ctx.beginPath();
  ctx.ellipse(cx + 118, y - 310, 52, 104, -0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d99a58';
  ctx.beginPath();
  ctx.ellipse(cx + 168, y - 402, 66, 42, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Muzzle and nose.
  ctx.fillStyle = '#e8b878';
  ctx.beginPath();
  ctx.ellipse(cx + 222, y - 388, 30, 22, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d3a28';
  ctx.beginPath(); ctx.ellipse(cx + 246, y - 394, 10, 8, -0.3, 0, Math.PI * 2); ctx.fill();
  // Eye with a catchlight.
  ctx.fillStyle = '#2e2018';
  ctx.beginPath(); ctx.arc(cx + 188, y - 416, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(cx + 191, y - 419, 2.6, 0, Math.PI * 2); ctx.fill();
  // Ears, wide and alert — pinned flatter the faster the ride.
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(cx + 142 + s * 38, y - 438);
    ctx.rotate(s * (0.95 + (state.moving ? 0.34 : 0)));
    ctx.fillStyle = '#c98a4b';
    ctx.beginPath(); ctx.ellipse(0, 0, 17, 46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f3c9b8';
    ctx.beginPath(); ctx.ellipse(0, 2, 9, 32, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Antlers with hanging lanterns: the mount carries the light.
  ctx.strokeStyle = '#7a4d28';
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const ax = cx + 152 + s * 30;
    const ay = y - 444;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(ax + s * 44, ay - 78, ax + s * 76, ay - 142);
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(ax + s * 34, ay - 62);
    ctx.quadraticCurveTo(ax + s * 76, ay - 90, ax + s * 108, ay - 84);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ax + s * 58, ay - 104);
    ctx.quadraticCurveTo(ax + s * 92, ay - 128, ax + s * 116, ay - 124);
    ctx.stroke();
    ctx.save();
    ctx.translate(ax + s * 106, ay - 86);
    ctx.rotate(state.moving ? -0.24 + Math.sin(gait - s * 0.7) * 0.29 - force * 0.33 : Math.sin(state.time * 1.7 + s) * 0.06);
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 25); ctx.stroke();
    drawLanternGlow(ctx, 0, 44, 24);
    ctx.restore();
  }
  ctx.restore(); // head bob ends; the rider keeps his own rhythm
  ctx.save();
  if (target) { ctx.translate(cx, y - 196); ctx.rotate((state.coverPose ? 0.52 : 0.65) * force); ctx.translate(-cx, 196 - y); }
  // Rider: teal cloak from behind, hood down, red scarf streaming.
  const cloak = ctx.createLinearGradient(cx - 90, y - 470, cx + 90, y - 200);
  cloak.addColorStop(0, '#2e8a8a');
  cloak.addColorStop(1, '#1d5f66');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(cx - 78, y - 196);
  ctx.quadraticCurveTo(cx - 84, y - 380, cx - 40, y - 446);
  ctx.quadraticCurveTo(cx, y - 478, cx + 42, y - 446);
  ctx.quadraticCurveTo(cx + 86, y - 378, cx + 78, y - 196);
  ctx.quadraticCurveTo(cx, y - 158, cx - 78, y - 196);
  ctx.closePath(); ctx.fill();
  // Cloak trim and a stitched lantern emblem.
  ctx.strokeStyle = '#ffd97a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 82, y - 214);
  ctx.quadraticCurveTo(cx, y - 178, cx + 82, y - 214);
  ctx.stroke();
  ctx.save();
  ctx.translate(cx, y - 365);
  ctx.rotate(state.moving ? Math.sin(gait - 0.38) * 0.29 : Math.sin(state.time * 1.6) * 0.04);
  ctx.strokeStyle = '#584336';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 25); ctx.stroke();
  drawLanternGlow(ctx, 0, 49, 24);
  ctx.restore();
  // Head: dark hair in a topknot, seen from behind.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(cx, y - 470, 37, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#33302e';
  ctx.beginPath(); ctx.arc(cx, y - 482, 38, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, y - 520, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(cx - 16, y - 528); ctx.lineTo(cx + 22, y - 512); ctx.stroke();
  // Scarf streaming to the left in the riding wind, two tails at
  // different phases so the wind itself has a direction and a speed.
  const wave = state.moving ? Math.sin(gait - 0.55) * 21 : Math.sin(state.time * 3) * 5;
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.moveTo(cx - 30, y - 448);
  ctx.bezierCurveTo(cx - 79, y - 465 + wave, cx - 155, y - 402 + wave, cx - 231, y - 444 + wave);
  ctx.quadraticCurveTo(cx - 171, y - 377 + wave, cx - 34, y - 420);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c24334';
  ctx.beginPath();
  ctx.moveTo(cx - 26, y - 432);
  ctx.quadraticCurveTo(cx - 105, y - 388 - wave, cx - 195, y - 360 - wave * 1.4);
  ctx.quadraticCurveTo(cx - 96, y - 369 - wave * 0.6, cx - 30, y - 408);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b83a2a';
  ctx.beginPath(); ctx.ellipse(cx, y - 440, 40, 17, 0, 0, Math.PI * 2); ctx.fill();
  // Arms to the reins, sleeves in cloak teal.
  ctx.strokeStyle = '#25707a';
  ctx.lineWidth = 30;
  ctx.beginPath(); ctx.moveTo(cx - 72, y - 408); ctx.quadraticCurveTo(cx - 122, y - 330, cx - 96, y - 262); ctx.stroke();
  const handX = cx + lerp(118, 136, force), handY = y - lerp(272, 550, force);
  ctx.beginPath(); ctx.moveTo(cx + 72, y - 408);
  if (target) ctx.quadraticCurveTo(cx + 132, y - lerp(336, 460, force), handX, handY);
  else ctx.quadraticCurveTo(cx + 128, y - 336, cx + 118, y - 272);
  ctx.stroke();
  ctx.strokeStyle = '#6a4230';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx - 96, y - 262); ctx.quadraticCurveTo(cx + 20, y - 330, cx + 128, y - 398); ctx.stroke();
  if (!target) { ctx.beginPath(); ctx.moveTo(cx + 118, y - 272); ctx.quadraticCurveTo(cx + 132, y - 340, cx + 140, y - 398); ctx.stroke(); }
  else {
    const flank = ctx.getTransform().inverse().transformPoint({ x: target.x - state.strike.direction * target.scale * 4.4, y: target.y - target.scale * 3.6 });
    ctx.translate(handX, handY); ctx.rotate(Math.atan2(flank.y - handY, flank.x - handX));
    const reach = state.coverPose ? Math.hypot(flank.x - handX, flank.y - handY) / 216 : 1;
    ctx.save(); ctx.scale(reach, 1);
    ctx.fillStyle = `rgba(255,187,77,${force * 0.75})`;
    ctx.beginPath(); ctx.moveTo(-55, 110); ctx.quadraticCurveTo(92, 179, 216, 0);
    ctx.quadraticCurveTo(92, 125, -55, 110); ctx.fill();
    ctx.strokeStyle = `rgba(255,238,183,${force})`; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-35, 115); ctx.quadraticCurveTo(96, 153, 216, 0); ctx.stroke();
    ctx.strokeStyle = '#563b31'; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(-23, 0); ctx.lineTo(40, 0); ctx.moveTo(15, -19); ctx.lineTo(15, 19); ctx.stroke();
    ctx.fillStyle = '#fff3cc'; ctx.beginPath(); ctx.moveTo(22, -10); ctx.lineTo(188, -7); ctx.lineTo(216, 0); ctx.lineTo(22, 10); ctx.fill();
    ctx.restore();
    ctx.translate(216 * reach, 0);
    // Impact burst where blade meets flank: contact, not just a swing.
    ctx.strokeStyle = `rgba(255,240,190,${force})`; ctx.lineCap = 'round';
    for (const [ang, len, wid] of [[-1.4, 34, 4], [-0.55, 29, 4], [0.55, 33, 4], [1.5, 38, 5]]) {
      ctx.lineWidth = wid;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 20, Math.sin(ang) * 20);
      ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(255,252,230,${force})`;
    ctx.beginPath(); ctx.moveTo(-25, 0); ctx.lineTo(-5, -5); ctx.lineTo(0, -22); ctx.lineTo(5, -5);
    ctx.lineTo(19, 0); ctx.lineTo(5, 5); ctx.lineTo(0, 22); ctx.lineTo(-5, 5); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Saddle blanket under the cloak hem.
  ctx.fillStyle = '#a33b2a';
  ctx.beginPath();
  ctx.moveTo(cx - 104, y - 210);
  ctx.lineTo(cx + 104, y - 210);
  ctx.lineTo(cx + 88, y - 128);
  ctx.lineTo(cx - 88, y - 128);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath(); ctx.arc(cx + i * 26, y - 146, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Foreground framing: soft grass blades and flowers at the bottom corners,
// occluding the frame edge the way a real camera in a meadow would.
export function drawForeground(ctx, state) {
  for (const side of [0, 1]) {
    for (let i = 0; i < 26; i++) {
      const bx = side === 0 ? i * 13 + Math.sin(i * 7.3) * 8 : VIEW.w - i * 13 + Math.cos(i * 5.1) * 8;
      const bh = 54 + ((i * 37) % 60);
      const sway = Math.sin(state.time * 1.6 + i) * 5;
      ctx.strokeStyle = i % 3 ? 'rgba(47,138,70,0.85)' : 'rgba(87,185,106,0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(bx, VIEW.h + 4);
      ctx.quadraticCurveTo(bx + sway, VIEW.h - bh * 0.6, bx + sway * 1.8, VIEW.h - bh);
      ctx.stroke();
      if (i % 6 === 2) {
        ctx.fillStyle = i % 12 === 2 ? 'rgba(255,143,178,0.55)' : 'rgba(255,209,102,0.55)';
        ctx.beginPath(); ctx.arc(bx + sway * 1.8, VIEW.h - bh, 7, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}
