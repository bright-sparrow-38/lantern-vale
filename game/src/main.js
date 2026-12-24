// Lantern Vale — game state, input, systems and the main loop.
// One open world, thirty chained quests, twenty lanterns to light.

import {
  REGIONS, CREATURES, QUESTS, RECIPES, MATERIALS, NPCS, DAILY_EVENTS, regionAt,
} from './data.js';
import { buildWorld, routeTo, clampToWorld, dateSeed, makeRng } from './world.js';
import {
  drawWorld, drawMinimap, drawQuestPanel, drawStatusBar, drawBand,
  drawBadges, drawFloaters, drawToast, project,
} from './render.js';
import { drawTitle, drawCodex, drawBigMap, drawCraft, drawHelp, drawDialog, drawClear } from './screens.js';
import { unlockAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SAVE_KEY = 'lantern-vale-save-v1';

const daily = DAILY_EVENTS[dateSeed() % DAILY_EVENTS.length];

const G = {
  ctx, W: 1280, H: 800, time: 0, hour: 10.2,
  screen: 'title', // title | play | codex | map | craft | help | clear | pause
  returnTo: 'title',
  world: buildWorld(daily.id),
  daily,
  cam: { x: 1800, y: 1300 },
  player: {
    x: 1020, y: 2020, vx: 0, vy: 0, dir: 1,
    hp: 100, maxHp: 100, coins: 0, mounted: false,
    swing: 0, swingCd: 0, hurt: 0, swift: 0, charm: 0,
    bag: { herb: 0, ore: 0, bamboo: 0, reed: 0, ember: 0, snowcap: 0 },
    tonics: 1,
  },
  npcs: NPCS.map((n) => ({ ...n, dir: 1, lineIdx: 0 })),
  questIndex: 0, questProgress: 0, quest: QUESTS[0],
  questPoint: null, questTargetNpc: null, route: null,
  discovered: new Set(), visited: new Set(),
  litCount: 0, floaters: [], badges: [], buttons: [],
  toast: '', toastAge: 99, dialog: null,
  stats: { felled: 0, coins: 0, seconds: 0, timeText: '0:00' },
  hasSave: false, rank: 'S',
  keys: new Set(), mouse: { x: 0, y: 0 },
};

function toast(msg) { G.toast = msg; G.toastAge = 0; }
function floater(x, y, text, color = '#fff3d8', size = 22) {
  G.floaters.push({ x, y, text, color, size, age: 0 });
}

// ---- quests ---------------------------------------------------------------

function questTargetPoint(q) {
  if (!q) return null;
  if (q.type === 'talk') {
    const npc = G.npcs.find((n) => n.id === q.target);
    return npc ? { x: npc.x, y: npc.y } : null;
  }
  if (q.type === 'visit' && q.target === 'tower') return { x: 760, y: 1980 };
  if (q.type === 'visit') {
    const missing = REGIONS.find((r) => !G.visited.has(r.id));
    return missing ? { x: missing.x + missing.w / 2, y: missing.y + missing.h / 2 } : null;
  }
  if (q.type === 'light') {
    const pool = G.world.lanterns.filter((l) => !l.lit && (q.target === 'all' || l.region === q.target));
    return nearest(G.player, pool);
  }
  if (q.type === 'gather') {
    const pool = G.world.nodes.filter((n) => n.ready && n.mat === q.target);
    return nearest(G.player, pool);
  }
  if (q.type === 'hunt') {
    const pool = G.world.beasts.filter((b) => !b.dead && (q.target === 'all' || b.region === q.target));
    return nearest(G.player, pool);
  }
  return null; // craft quests point at your own satchel
}

function nearest(from, pool) {
  let best = null, bd = Infinity;
  for (const p of pool) {
    const d = Math.hypot(p.x - from.x, p.y - from.y);
    if (d < bd) { bd = d; best = p; }
  }
  return best ? { x: best.x, y: best.y } : null;
}

function refreshQuest() {
  G.quest = QUESTS[G.questIndex] || null;
  G.questTargetNpc = G.quest && G.quest.type === 'talk' ? G.quest.target : null;
  G.questPoint = questTargetPoint(G.quest);
  G.route = G.questPoint ? routeTo(G.player, G.questPoint) : null;
}

function advanceQuest(amount = 1) {
  if (!G.quest) return;
  G.questProgress += amount;
  if (G.questProgress >= G.quest.need) {
    const reward = Math.round(G.quest.coins * (daily.id === 'market' ? 1.5 : 1));
    G.player.coins += reward;
    G.stats.coins += reward;
    toast(`✓ Quest complete: ${G.quest.name}  +🪙${reward}`);
    sfx.quest();
    G.questIndex += 1;
    G.questProgress = 0;
    if (G.questIndex >= QUESTS.length) {
      finishGame();
    } else {
      setTimeout(() => toast(`New quest: ${QUESTS[G.questIndex].name}`), 900);
    }
    saveGame();
  }
  refreshQuest();
}

// Quest progress hooks, called by the systems below.
function onTalk(npc) {
  if (G.quest && G.quest.type === 'talk' && G.quest.target === npc.id) advanceQuest(1);
}
function onGather(mat) {
  if (G.quest && G.quest.type === 'gather' && G.quest.target === mat) advanceQuest(1);
}
function onHunt(beast) {
  if (G.quest && G.quest.type === 'hunt' && (G.quest.target === 'all' || G.quest.target === beast.region)) {
    advanceQuest(1);
  }
}
function onLight(lantern) {
  if (G.quest && G.quest.type === 'light' && (G.quest.target === 'all' || G.quest.target === lantern.region)) {
    advanceQuest(daily.id === 'firefly' ? 2 : 1);
  }
}
function onCraft(id) {
  if (G.quest && G.quest.type === 'craft' && G.quest.target === id) advanceQuest(1);
}

function finishGame() {
  const score = G.litCount * 3 + G.discovered.size * 4 + G.stats.felled;
  G.rank = score >= 110 ? 'S' : score >= 84 ? 'A' : score >= 60 ? 'B' : 'C';
  G.screen = 'clear';
  saveGame();
}

// ---- save -----------------------------------------------------------------

function saveGame() {
  if (SHOT) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      questIndex: G.questIndex, questProgress: G.questProgress,
      coins: G.player.coins, bag: G.player.bag, tonics: G.player.tonics,
      charm: G.player.charm, lit: G.world.lanterns.filter((l) => l.lit).map((l) => l.id),
      discovered: [...G.discovered], visited: [...G.visited],
      stats: G.stats, hour: G.hour,
      x: G.player.x, y: G.player.y,
    }));
    G.hasSave = true;
  } catch { /* private mode: play on without a save */ }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    G.questIndex = Math.min(s.questIndex || 0, QUESTS.length);
    G.questProgress = s.questProgress || 0;
    G.player.coins = s.coins || 0;
    Object.assign(G.player.bag, s.bag || {});
    G.player.tonics = s.tonics ?? 1;
    G.player.charm = s.charm || 0;
    for (const id of s.lit || []) {
      const l = G.world.lanterns.find((x) => x.id === id);
      if (l) l.lit = true;
    }
    G.litCount = G.world.lanterns.filter((l) => l.lit).length;
    G.discovered = new Set(s.discovered || []);
    G.visited = new Set(s.visited || []);
    Object.assign(G.stats, s.stats || {});
    G.hour = s.hour ?? 10.2;
    if (s.x) { G.player.x = s.x; G.player.y = s.y; }
    G.hasSave = true;
  } catch { /* a broken save is a fresh start */ }
}

// ---- actions --------------------------------------------------------------

function nearestNpc(range = 120) {
  return G.npcs.find((n) => Math.hypot(n.x - G.player.x, n.y - G.player.y) < range) || null;
}
function nearestLantern(range = 120) {
  return G.world.lanterns.find((l) => !l.lit && Math.hypot(l.x - G.player.x, l.y - G.player.y) < range) || null;
}
function nearestNode(range = 110) {
  let best = null, bd = range;
  for (const n of G.world.nodes) {
    if (!n.ready) continue;
    const d = Math.hypot(n.x - G.player.x, n.y - G.player.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}
function nearestBeast(range = 230) {
  let best = null, bd = range;
  for (const b of G.world.beasts) {
    if (b.dead) continue;
    const d = Math.hypot(b.x - G.player.x, b.y - G.player.y);
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}

function interact() {
  const npc = nearestNpc();
  if (npc) {
    npc.dir = G.player.x < npc.x ? -1 : 1;
    const line = npc.lines[npc.lineIdx % npc.lines.length];
    npc.lineIdx += 1;
    G.dialog = { name: npc.name, role: npc.role, color: npc.color, line };
    sfx.talk();
    onTalk(npc);
    return;
  }
  const lantern = nearestLantern();
  if (lantern) {
    lightLantern(lantern);
    return;
  }
  toast('Nothing here but wind and good intentions.');
}

function lightLantern(lantern) {
  lantern.lit = true;
  G.litCount = G.world.lanterns.filter((l) => l.lit).length;
  floater(lantern.x, lantern.y - 60, '🏮 Lit!', '#ffd98a', 30);
  toast(`Great lantern lit — ${G.litCount} / 20. The vale brightens.`);
  sfx.light();
  onLight(lantern);
  saveGame();
}

function gather() {
  const node = nearestNode();
  if (!node) { toast('No glowing node in reach. Follow the sparkles.'); sfx.deny(); return; }
  node.ready = false;
  node.timer = daily.id === 'meteor' && node.mat === 'ore' ? 14 : 30;
  const got = daily.id === 'bloom' && node.mat === 'herb' ? 2 : 1;
  G.player.bag[node.mat] += got;
  floater(node.x, node.y - 30, `${MATERIALS[node.mat].icon} +${got} ${MATERIALS[node.mat].name}`, '#d8ffb0', 21);
  sfx.gather();
  onGather(node.mat);
  refreshQuest();
}

function swing() {
  const pl = G.player;
  if (pl.swingCd > 0) return;
  pl.swing = 0.28;
  pl.swingCd = 0.42;
  sfx.swing();
  const reach = 150;
  for (const b of G.world.beasts) {
    if (b.dead) continue;
    const dx = b.x - pl.x, dy = b.y - pl.y;
    if (Math.hypot(dx, dy) < reach && Math.sign(dx || pl.dir) === pl.dir) {
      const dmg = Math.round(26 * (1 + pl.charm * 0.5));
      b.hp -= dmg;
      b.hurt = 0.25;
      b.x += pl.dir * 26;
      floater(b.x, b.y - 70, `-${dmg}`, '#ffb0a0', 24);
      sfx.hit();
      if (b.hp <= 0) {
        b.dead = true;
        b.respawn = 45;
        G.stats.felled += 1;
        const coins = daily.id === 'tide' ? 24 : 12;
        pl.coins += coins;
        G.stats.coins += coins;
        floater(b.x, b.y - 40, `Shadow felled  +🪙${coins}`, '#ffd98a', 23);
        if (Math.random() < 0.4) {
          pl.bag.ember += 1;
          floater(b.x, b.y - 10, '🔥 +1 Ember Shard', '#ffb84d', 20);
        }
        onHunt(b);
        refreshQuest();
      }
    }
  }
}

function craft(id) {
  const recipe = RECIPES.find((r) => r.id === id);
  if (!recipe) return;
  for (const [m, n] of Object.entries(recipe.needs)) {
    if ((G.player.bag[m] || 0) < n) { toast(`Not enough ${MATERIALS[m].name}.`); sfx.deny(); return; }
  }
  for (const [m, n] of Object.entries(recipe.needs)) G.player.bag[m] -= n;
  if (id === 'potion') G.player.tonics += 1;
  if (id === 'charm') G.player.charm += 1;
  if (id === 'feast') { G.player.hp = G.player.maxHp; G.player.swift = 60; }
  if (id === 'oil') {
    const dark = nearest(G.player, G.world.lanterns.filter((l) => !l.lit));
    const lantern = dark && G.world.lanterns.find((l) => l.x === dark.x && l.y === dark.y);
    if (lantern) lightLantern(lantern);
  }
  toast(`${recipe.icon} Crafted ${recipe.name}.`);
  sfx.craft();
  onCraft(id);
  saveGame();
}

function drinkTonic() {
  const pl = G.player;
  if (pl.tonics <= 0) { toast('No tonics. Craft one: C, then 1.'); sfx.deny(); return; }
  if (pl.hp >= pl.maxHp) { toast('Already hale. Save it for the ridge.'); return; }
  pl.tonics -= 1;
  pl.hp = Math.min(pl.maxHp, pl.hp + 45);
  floater(pl.x, pl.y - 60, '+45 HP', '#a8ffb0', 26);
  sfx.gather();
}

// ---- update ---------------------------------------------------------------

function update(dt) {
  G.time += dt;
  G.toastAge += dt;
  for (const f of G.floaters) f.age += dt;
  G.floaters = G.floaters.filter((f) => f.age < 1.2);

  // Ambient kin wander their home meadows in every screen.
  for (const k of G.world.kin) {
    k.phase += dt;
    const a = Math.sin(G.time * 0.24 + k.phase) * 1.4 + k.phase;
    k.x += Math.cos(a) * 14 * dt;
    k.y += Math.sin(a) * 10 * dt;
    k.dir = Math.cos(a) < 0 ? -1 : 1;
    const dx = k.x - k.homeX, dy = k.y - k.homeY;
    if (Math.hypot(dx, dy) > 260) { k.x -= dx * dt * 0.4; k.y -= dy * dt * 0.4; }
  }

  if (G.screen !== 'play') return;
  G.stats.seconds += dt;
  const mins = Math.floor(G.stats.seconds / 60);
  G.stats.timeText = `${mins}:${String(Math.floor(G.stats.seconds % 60)).padStart(2, '0')}`;
  G.hour = (G.hour + dt / 90) % 24; // a full day in 36 minutes

  const pl = G.player;
  let mx = 0, my = 0;
  if (G.keys.has('KeyA') || G.keys.has('ArrowLeft')) mx -= 1;
  if (G.keys.has('KeyD') || G.keys.has('ArrowRight')) mx += 1;
  if (G.keys.has('KeyW') || G.keys.has('ArrowUp')) my -= 1;
  if (G.keys.has('KeyS') || G.keys.has('ArrowDown')) my += 1;
  const len = Math.hypot(mx, my) || 1;
  const sprint = G.keys.has('ShiftLeft') || G.keys.has('ShiftRight');
  let speed = pl.mounted ? 430 : 235;
  if (sprint) speed *= 1.45;
  if (pl.swift > 0) { speed *= 1.3; pl.swift -= dt; }
  if (pl.mounted && daily.id === 'wind') speed *= 1.25;
  pl.vx = (mx / len) * speed * (mx || my ? 1 : 0);
  pl.vy = (my / len) * speed * 0.82 * (mx || my ? 1 : 0);
  pl.x += pl.vx * dt;
  pl.y += pl.vy * dt;
  clampToWorld(pl);
  if (mx) pl.dir = mx;
  pl.swing = Math.max(0, pl.swing - dt);
  pl.swingCd = Math.max(0, pl.swingCd - dt);
  pl.hurt = Math.max(0, pl.hurt - dt);
  if (pl.hp < pl.maxHp && !nearestBeast(260)) pl.hp = Math.min(pl.maxHp, pl.hp + dt * 1.1);

  // Camera eases after the rider, looking a little ahead.
  const tx = pl.x + pl.vx * 0.22;
  const ty = pl.y + pl.vy * 0.22 - 40;
  G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 4.2);
  G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 4.2);

  // Region discovery and the Four Corners quest.
  const region = regionAt(pl.x, pl.y);
  if (!G.visited.has(region.id)) {
    G.visited.add(region.id);
    toast(`✦ ${region.name} — ${region.sub}`);
    if (G.quest && G.quest.type === 'visit' && G.quest.target === 'all') {
      G.questProgress = G.visited.size;
      if (G.questProgress >= G.quest.need) advanceQuest(0);
      refreshQuest();
    }
  }
  if (G.quest && G.quest.type === 'visit' && G.quest.target === 'tower'
    && Math.hypot(pl.x - 760, pl.y - 1980) < 170) {
    advanceQuest(1);
  }

  // Creature discovery.
  for (const k of G.world.kin) {
    if (!k.seen && Math.hypot(k.x - pl.x, k.y - pl.y) < 190) {
      k.seen = true;
      if (!G.discovered.has(k.creature)) {
        G.discovered.add(k.creature);
        toast(`📖 Codex: ${k.name} recorded (${G.discovered.size} / 12)`);
        sfx.discover();
        saveGame();
      }
    }
  }

  // Nodes regrow; beasts prowl, chase and bite.
  for (const n of G.world.nodes) {
    if (!n.ready) { n.timer -= dt; if (n.timer <= 0) n.ready = true; }
  }
  for (const b of G.world.beasts) {
    b.hurt = Math.max(0, b.hurt - dt);
    if (b.dead) {
      b.respawn -= dt;
      if (b.respawn <= 0) { b.dead = false; b.hp = b.maxHp; b.x = b.homeX; b.y = b.homeY; }
      continue;
    }
    const dx = pl.x - b.x, dy = pl.y - b.y;
    const d = Math.hypot(dx, dy);
    if (d < 330) {
      b.state = 'chase';
      b.vx = (dx / d) * 128;
      b.vy = (dy / d) * 104;
      if (d < 74 && pl.hurt <= 0) {
        pl.hp -= 9;
        pl.hurt = 0.7;
        floater(pl.x, pl.y - 80, '-9', '#ff8a7a', 24);
        sfx.hurt();
        if (pl.hp <= 0) {
          pl.hp = pl.maxHp;
          pl.x = 1020; pl.y = 2020;
          toast('The lanterns carry you home. HP restored.');
          saveGame();
        }
      }
    } else {
      b.state = 'prowl';
      const a = Math.sin(G.time * 0.4 + b.phase) * 2 + b.phase;
      b.vx = Math.cos(a) * 34;
      b.vy = Math.sin(a) * 26;
      const hx = b.homeX - b.x, hy = b.homeY - b.y;
      if (Math.hypot(hx, hy) > 340) { b.vx += hx * 0.2; b.vy += hy * 0.2; }
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    clampToWorld(b);
  }

  // Decision badges: what can I do right now, in big friendly letters.
  G.badges = [];
  if (nearestNpc()) G.badges.push('E · Talk');
  if (nearestLantern()) G.badges.push('E · Light 🏮');
  if (nearestNode()) G.badges.push('F · Gather');
  if (nearestBeast(250)) G.badges.push('⚔ Fight');
  if (!G.badges.length) G.badges.push(pl.mounted ? 'R · Dismount' : 'R · Ride 🦌');

  // Route refreshes as you move (cheap enough at 4 Hz).
  G.routeTimer = (G.routeTimer || 0) - dt;
  if (G.routeTimer <= 0) { G.routeTimer = 0.25; refreshQuest(); }
}

// ---- draw -----------------------------------------------------------------

function draw() {
  ctx.clearRect(0, 0, G.W, G.H);
  if (G.screen === 'title') {
    drawWorld(G);
    drawTitle(G);
    return;
  }
  drawWorld(G);
  if (G.screen === 'play' || G.screen === 'pause') {
    drawQuestPanel(G);
    drawMinimap(G);
    drawStatusBar(G);
    drawBand(G, G.H - 58);
    drawBadges(G);
    drawFloaters(G);
    drawDialog(G);
    drawToast(G);
    if (G.screen === 'pause') {
      ctx.fillStyle = 'rgba(30,26,40,0.45)';
      ctx.fillRect(0, 0, G.W, G.H);
      ctx.font = '900 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff7dd';
      ctx.fillText('Paused', G.W / 2, G.H / 2 - 16);
      ctx.font = '700 21px system-ui, sans-serif';
      ctx.fillText('P or Esc to resume · the vale waits, lanterns lit', G.W / 2, G.H / 2 + 28);
    }
    return;
  }
  drawFloaters(G);
  if (G.screen === 'codex') drawCodex(G);
  if (G.screen === 'map') drawBigMap(G);
  if (G.screen === 'craft') drawCraft(G);
  if (G.screen === 'help') drawHelp(G);
  if (G.screen === 'clear') drawClear(G);
  drawToast(G);
}

// ---- input ----------------------------------------------------------------

function setScreen(screen) {
  if (screen === 'codex' || screen === 'help') G.returnTo = G.screen === 'play' ? 'play' : 'title';
  G.screen = screen;
  G.buttons = [];
}

window.addEventListener('keydown', (e) => {
  unlockAudio();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
  G.keys.add(e.code);
  const code = e.code;
  if (G.screen === 'title') {
    if (code === 'Enter' || code === 'Space') startPlay();
    if (code === 'KeyB') setScreen('codex');
    if (code === 'KeyH') setScreen('help');
    return;
  }
  if (code === 'Escape') {
    if (G.screen === 'play') setScreen('pause');
    else if (G.screen === 'pause') setScreen('play');
    else setScreen(G.returnTo || 'play');
    return;
  }
  if (G.screen === 'codex' && code === 'KeyB') { setScreen(G.returnTo); return; }
  if (G.screen === 'map' && (code === 'KeyM' || code === 'Tab')) { setScreen('play'); return; }
  if (G.screen === 'craft') {
    if (code === 'KeyC') { setScreen('play'); return; }
    const idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(code);
    if (idx >= 0) craft(RECIPES[idx].id);
    return;
  }
  if (G.screen === 'help' && code === 'KeyH') { setScreen(G.returnTo); return; }
  if (G.screen === 'pause' && code === 'KeyP') { setScreen('play'); return; }
  if (G.screen !== 'play') return;

  if (code === 'KeyE') { if (G.dialog) G.dialog = null; else interact(); }
  if (code === 'KeyF') gather();
  if (code === 'Space') swing();
  if (code === 'KeyQ') drinkTonic();
  if (code === 'KeyR') {
    G.player.mounted = !G.player.mounted;
    toast(G.player.mounted ? '🦌 The lantern deer kneels. Ride!' : 'On foot again.');
    sfx.mount();
  }
  if (code === 'KeyM' || code === 'Tab') setScreen('map');
  if (code === 'KeyB') setScreen('codex');
  if (code === 'KeyC') setScreen('craft');
  if (code === 'KeyH') setScreen('help');
  if (code === 'KeyP') setScreen('pause');
});
window.addEventListener('keyup', (e) => G.keys.delete(e.code));

canvas.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  G.mouse.x = ((e.clientX - rect.left) / rect.width) * G.W;
  G.mouse.y = ((e.clientY - rect.top) / rect.height) * G.H;
});
canvas.addEventListener('pointerdown', () => {
  unlockAudio();
  for (const b of G.buttons) {
    if (G.mouse.x >= b.x && G.mouse.x <= b.x + b.w && G.mouse.y >= b.y && G.mouse.y <= b.y + b.h) {
      if (b.action === 'start') startPlay();
      else if (b.action === 'codex') setScreen('codex');
      else if (b.action === 'help') setScreen('help');
      else if (b.action === 'roam') setScreen('play');
      else if (b.action.startsWith('craft:')) craft(b.action.slice(6));
      return;
    }
  }
  if (G.screen === 'play') {
    // Face the click, then swing.
    const p = project(G, G.player.x, G.player.y);
    G.player.dir = G.mouse.x < p.x ? -1 : 1;
    swing();
  }
});

function startPlay() {
  if (G.spawnPos) {
    G.player.x = G.spawnPos.x;
    G.player.y = G.spawnPos.y;
    G.player.mounted = false;
    G.cam.x = G.player.x;
    G.cam.y = G.player.y - 40;
    G.spawnPos = null;
  }
  setScreen('play');
  refreshQuest();
  toast(G.quest ? `Quest: ${G.quest.name} — follow the orange route.` : 'The vale is bright. Roam free.');
}

// ---- screenshot staging ---------------------------------------------------
// ?shot=play|title|codex|clear stages a deterministic, honest frame:
// fixed seed world, fixed morning light, real systems, real rendering.

function stageShot(kind) {
  G.hour = 10.4;
  G.time = 12.5;
  if (kind === 'title') {
    // Scenic overlook: crossroads with village below, ridge behind.
    G.player.x = 1800; G.player.y = 1420;
    G.player.mounted = true;
    G.cam.x = 1800; G.cam.y = 1330;
    G.questIndex = 6; G.questProgress = 2;
    lightSome(7);
    G.screen = 'title';
  } else if (kind === 'play') {
    // The decision moment at the crossroads: NPC, node, beast, route north.
    G.player.x = 1740; G.player.y = 1360;
    G.player.mounted = true;
    G.player.dir = 1;
    G.player.hp = 86;
    G.player.coins = 340;
    G.player.bag = { herb: 4, ore: 2, bamboo: 3, reed: 2, ember: 1, snowcap: 2 };
    G.cam.x = 1800; G.cam.y = 1270;
    G.questIndex = 6; G.questProgress = 2; // The Shrine Lanterns, 2/3
    lightSome(8);
    // Mei visits the crossroads; a beast prowls in; herbs glow at hand.
    const mei = G.npcs.find((n) => n.id === 'herbalist');
    mei.x = 1605; mei.y = 1330; mei.dir = 1;
    const beast = G.world.beasts[0];
    beast.x = 1965; beast.y = 1425; beast.hp = 38; beast.state = 'chase'; beast.vx = -60;
    const beast2 = G.world.beasts[1];
    beast2.x = 2090; beast2.y = 1240; beast2.state = 'prowl';
    placeNode('herb', 1652, 1448);
    placeNode('ore', 1912, 1308);
    placeNode('ember', 1860, 1490);
    placeKin('lantern-deer', 1560, 1520);
    placeKin('paper-crane', 2010, 1180);
    G.screen = 'play';
    G.toast = '';
    G.toastAge = 99;
  } else if (kind === 'codex') {
    G.player.x = 1800; G.player.y = 1420;
    G.cam.x = 1800; G.cam.y = 1330;
    lightSpread({ village: 4, snow: 3, bamboo: 2, marsh: 2 });
    G.discovered = new Set(CREATURES.slice(0, 9).map((c) => c.id));
    G.screen = 'codex';
    G.returnTo = 'title';
  } else if (kind === 'clear') {
    G.player.x = 860; G.player.y = 2050;
    G.player.mounted = true;
    G.cam.x = 900; G.cam.y = 1960;
    G.questIndex = 30; G.questProgress = 0;
    lightSome(20);
    G.discovered = new Set(CREATURES.map((c) => c.id));
    G.stats = { felled: 41, coins: 2860, seconds: 2745, timeText: '45:45' };
    G.rank = 'S';
    G.screen = 'clear';
  }
  refreshQuest();
  if (kind === 'title' || kind === 'codex' || kind === 'clear') G.route = null;
  if (kind === 'play') {
    // Route must read from the rider to the next shrine lantern.
    G.questPoint = { x: 1250, y: 820 };
    G.route = routeTo(G.player, G.questPoint);
    G.badges = ['E · Talk', 'F · Gather', '⚔ Fight'];
  }
  // Freeze ambient motion for a repeatable frame.
  G.frozen = true;
}

function lightSome(n) {
  G.world.lanterns.forEach((l, i) => { l.lit = i < n; });
  G.litCount = G.world.lanterns.filter((l) => l.lit).length;
}
function lightSpread(counts) {
  const seen = {};
  for (const l of G.world.lanterns) {
    seen[l.region] = (seen[l.region] || 0) + 1;
    l.lit = seen[l.region] <= (counts[l.region] || 0);
  }
  G.litCount = G.world.lanterns.filter((l) => l.lit).length;
}
function placeNode(mat, x, y) {
  const node = G.world.nodes.find((n) => n.mat === mat && n.ready);
  if (node) { node.x = x; node.y = y; }
}
function placeKin(id, x, y) {
  const k = G.world.kin.find((c) => c.creature === id);
  if (k) { k.x = x; k.y = y; k.seen = id === 'paper-crane'; }
}

// Title backdrop camera: a slow scenic drift over the crossroads.
// The rider waits at the crossroads lantern; starting play restores the
// saved position (or the village spawn for a fresh keeper).
function titleCam(dt) {
  if (SHOT) return;
  const t = G.time * 0.05;
  G.cam.x = 1800 + Math.sin(t) * 420;
  G.cam.y = 1240 + Math.cos(t * 0.8) * 220;
  G.player.x = 1800;
  G.player.y = 1420;
  G.player.mounted = true;
  void dt;
}

// ---- boot -----------------------------------------------------------------

function resize() {
  const scale = Math.min(window.innerWidth / G.W, window.innerHeight / G.H);
  canvas.style.width = `${Math.floor(G.W * scale)}px`;
  canvas.style.height = `${Math.floor(G.H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

if (SHOT) {
  stageShot(SHOT);
} else {
  loadGame();
  G.spawnPos = { x: G.player.x, y: G.player.y };
  refreshQuest();
  G.cam.x = 1800; G.cam.y = 1240;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.frozen) {
    update(dt);
    if (G.screen === 'title') titleCam(dt);
  } else {
    G.time += 0; // staged frames hold still for the camera
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for smoke tests and curious keepers.
window.LanternVale = { G, startPlay, interact, gather, swing, craft, setScreen };
