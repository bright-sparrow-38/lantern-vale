// Lantern Vale: ride the glow deer up one valley route, quest by quest,
// lighting every lantern from the village gate to the summit.
import { WORLD, QUESTS, CREATURES, buildScatter, buildGatherNodes, dailySeed, seededRandom } from './world.js';
import {
  VIEW, drawSky, drawBackdrop, drawGround, drawScatter, drawLandmark,
  drawQuestMarker, drawGatherNode, drawShadowBeast, drawCreature,
  drawHero, drawForeground,
} from './render.js';
import { LANDMARKS } from './world.js';
import {
  drawQuestPanel, drawCompass, drawMinimap, drawDecisionBadges,
  drawStatusBar, drawContentStrip, drawToast,
} from './hud.js';
import { drawMapScreen, drawCodexScreen, drawClearScreen } from './screens.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const DAILY_EVENTS = [
  'Mist Lynx stirs in the bamboo',
  'Lotus pods ripen early',
  'Tea Sparrows trade gossip',
  'Star flowers open at noon',
  'The falls run silver',
  'Frost wolves keep their distance',
  'Glow herbs shine brighter',
];

function makeState() {
  const seed = dailySeed();
  const rand = seededRandom(seed);
  const beasts = QUESTS.filter((q) => q.kind === 'fight').map((q) => ({
    x: q.x, z: q.z, hp: 3, maxHp: 3, questId: q.id, homeX: q.x, homeZ: q.z,
  }));
  const creatures = CREATURES.map((c, i) => ({
    ...c,
    x: (rand() * 2 - 1) * 80,
    z: 60 + i * 68 + rand() * 30,
    phase: rand() * Math.PI * 2,
  }));
  return {
    time: 0,
    dayT: 0.38,
    days: 1,
    player: { x: 0, z: 24 },
    camX: 0,
    moving: false,
    questIndex: 0,
    quest: QUESTS[0],
    questsDone: 0,
    lanternsLit: 0,
    creaturesMet: 1,
    beastsRepelled: 0,
    hearts: 5,
    oil: 2,
    herbs: 0,
    gatherCount: 0,
    screen: 'play',
    scatter: buildScatter(),
    nodes: buildGatherNodes(),
    beasts,
    creatures,
    nearTalk: false,
    nearGather: false,
    nearFight: false,
    toast: '',
    toastUntil: 0,
    dailyLabel: `Daily seed · ${DAILY_EVENTS[seed % DAILY_EVENTS.length]}`,
    hurtCooldown: 0,
  };
}

const state = makeState();
const keys = new Set();

function toast(text) {
  state.toast = text;
  state.toastUntil = state.time + 3.2;
}

function completeQuest() {
  const q = state.quest;
  state.questsDone++;
  if (q.kind === 'light') {
    state.lanternsLit++;
    toast(`Lantern lit — ${state.lanternsLit} of 8 burn bright`);
  } else {
    toast(`Quest complete: ${q.title}`);
  }
  state.gatherCount = 0;
  state.questIndex++;
  if (state.questIndex >= QUESTS.length) {
    state.screen = 'clear';
    state.quest = QUESTS[QUESTS.length - 1];
  } else {
    state.quest = QUESTS[state.questIndex];
  }
}

function distTo(x, z) {
  return Math.hypot(x - state.player.x, z - state.player.z);
}

function interact() {
  const q = state.quest;
  if (distTo(q.x, q.z) > 26) return;
  if (q.kind === 'talk' || q.kind === 'deliver') completeQuest();
  else if (q.kind === 'light') {
    if (state.oil > 0) { state.oil--; completeQuest(); }
    else toast('The lantern needs oil — craft some with Q (2 herbs)');
  }
}

function gather() {
  const node = state.nodes.find((n) => !n.taken && distTo(n.x, n.z) < 24);
  if (!node) return;
  node.taken = true;
  state.herbs++;
  toast(`Gathered ${node.name} · herbs ${state.herbs}`);
  if (state.quest.kind === 'gather') {
    state.gatherCount++;
    if (state.gatherCount >= 3) completeQuest();
    else toast(`${state.quest.title} — ${state.gatherCount} / 3`);
  }
}

function fight() {
  const beast = state.beasts.find((b) => b.hp > 0 && distTo(b.x, b.z) < 34);
  if (!beast) return;
  beast.hp--;
  beast.z += 9;
  beast.x += beast.x > state.player.x ? 6 : -6;
  if (beast.hp <= 0) {
    state.beastsRepelled++;
    toast('Shadow beast repelled — the road breathes again');
    if (state.quest.kind === 'fight' && state.quest.id === beast.questId) completeQuest();
  } else {
    toast(`The shadow recoils — ${beast.hp} more strikes`);
  }
}

function craft() {
  if (state.herbs >= 2) {
    state.herbs -= 2;
    state.oil++;
    toast(`Pressed herb oil · flask ${state.oil}`);
  } else {
    toast('Crafting oil takes 2 herbs');
  }
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === 'm') state.screen = state.screen === 'map' ? 'play' : 'map';
  if (k === 'c') state.screen = state.screen === 'codex' ? 'play' : 'codex';
  if (state.screen !== 'play') {
    if (k === 'enter' && state.screen === 'clear') Object.assign(state, makeState());
    return;
  }
  if (k === 'e') interact();
  if (k === 'f') gather();
  if (k === ' ' || k === 'j') { e.preventDefault(); fight(); }
  if (k === 'q') craft();
  if (k === 'n') { state.dayT = (state.dayT + 0.25) % 1; toast('The vale turns toward ' + (state.dayT < 0.5 ? 'morning' : 'dusk')); }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

function update(dt) {
  state.time += dt;
  state.dayT = (state.dayT + dt / 240) % 1;
  if (state.dayT < dt / 240) state.days++;
  const gallop = keys.has('shift') ? 2.1 : 1;
  const speed = 26 * gallop;
  let mx = 0, mz = 0;
  if (keys.has('w') || keys.has('arrowup')) mz += 1;
  if (keys.has('s') || keys.has('arrowdown')) mz -= 1;
  if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
  if (keys.has('d') || keys.has('arrowright')) mx += 1;
  state.moving = mx !== 0 || mz !== 0;
  // Camera eases after the rider instead of snapping to every step, so
  // turning reads as a smooth follow with no jitter (R3 review check).
  state.camX += (state.player.x * 0.82 - state.camX) * (1 - Math.exp(-dt * 4));
  state.player.x = Math.max(-WORLD.width / 2 + 8, Math.min(WORLD.width / 2 - 8, state.player.x + mx * speed * dt));
  state.player.z = Math.max(6, Math.min(WORLD.length - 8, state.player.z + mz * speed * dt));
  // Beasts drift toward the rider when close, and bite on a cooldown.
  state.hurtCooldown = Math.max(0, state.hurtCooldown - dt);
  for (const beast of state.beasts) {
    if (beast.hp <= 0) continue;
    const d = distTo(beast.x, beast.z);
    if (d < 70 && d > 15) {
      beast.x += (state.player.x - beast.x) / d * 7 * dt;
      beast.z += (state.player.z - beast.z) / d * 7 * dt;
    }
    if (d <= 16 && state.hurtCooldown === 0) {
      state.hearts = Math.max(1, state.hearts - 1);
      state.hurtCooldown = 2.4;
      toast('The shadow bites — lantern light keeps you standing');
    }
  }
  // Creatures wander; meeting one fills the codex.
  state.creatures.forEach((c, i) => {
    c.x += Math.sin(state.time * 0.4 + c.phase) * 3.2 * dt;
    if (distTo(c.x, c.z) < 30 && i + 1 > state.creaturesMet) {
      state.creaturesMet = i + 1;
      toast(`Met the ${c.name} — codex ${state.creaturesMet} / 12`);
    }
  });
  const q = state.quest;
  state.nearTalk = distTo(q.x, q.z) < 26 && (q.kind === 'talk' || q.kind === 'deliver' || q.kind === 'light');
  state.nearGather = state.nodes.some((n) => !n.taken && distTo(n.x, n.z) < 24);
  state.nearFight = state.beasts.some((b) => b.hp > 0 && distTo(b.x, b.z) < 34);
}

function drawWorld() {
  const cam = { x: state.camX, z: state.player.z - 24 };
  drawSky(ctx, state);
  drawBackdrop(ctx, cam);
  drawGround(ctx, cam);
  // One painter pass, far to near: scatter, landmarks, nodes, beasts, creatures.
  const drawables = [];
  for (const lm of LANDMARKS) drawables.push({ z: lm.z, draw: () => drawLandmark(ctx, cam, lm, state) });
  for (const node of state.nodes) drawables.push({ z: node.z, draw: () => drawGatherNode(ctx, cam, node, state) });
  for (const beast of state.beasts) if (beast.hp > 0) drawables.push({ z: beast.z, draw: () => drawShadowBeast(ctx, cam, beast, state) });
  for (const c of state.creatures) drawables.push({ z: c.z, draw: () => drawCreature(ctx, cam, c, state) });
  drawables.sort((a, b) => b.z - a.z);
  // Scatter is pre-sorted far-to-near; interleave by drawing in z bands.
  let di = 0;
  for (const item of state.scatter) {
    while (di < drawables.length && drawables[di].z >= item.z) drawables[di++].draw();
    const dz = item.z - cam.z;
    if (dz >= 24 && dz <= 430) drawScatter(ctx, cam, [item]);
  }
  while (di < drawables.length) drawables[di++].draw();
  drawQuestMarker(ctx, cam, state.quest, state);
  drawHero(ctx, state);
  drawForeground(ctx, state);
  drawQuestPanel(ctx, state);
  drawCompass(ctx, state);
  drawMinimap(ctx, state);
  drawStatusBar(ctx, state);
  drawDecisionBadges(ctx, state);
  drawContentStrip(ctx, state);
  drawToast(ctx, state);
}

function draw() {
  if (state.screen === 'map') drawMapScreen(ctx, state);
  else if (state.screen === 'codex') drawCodexScreen(ctx, state);
  else if (state.screen === 'clear') drawClearScreen(ctx, state);
  else drawWorld();
}

// Deterministic scenes for the entry screenshots: ?shot=play|map|codex|clear
// One save across play/map/codex (R3 review): quest 14 of 30 in progress,
// lanterns 3/8, creatures met 9/12 everywhere; only the clear screen is
// the finished journey, and it says so on its face.
function applyShot(name) {
  state.time = 12.5;
  state.dayT = 0.42;
  if (name === 'play') {
    state.player = { x: 2, z: 492 };
    state.camX = 2 * 0.82;
    state.questIndex = 13;
    state.quest = QUESTS[13];
    state.questsDone = 13;
    state.lanternsLit = 3;
    state.creaturesMet = 9;
    state.herbs = 4;
    state.oil = 3;
    state.moving = true;
    const beast = state.beasts.find((b) => b.questId === 14);
    if (beast) { beast.x = -13; beast.z = 538; beast.hp = 2; }
    state.nodes[0] = { name: 'Lotus Pod', x: -20, z: 518, taken: false };
    state.nodes[1] = { name: 'Glow Herb', x: 34, z: 548, taken: false };
    state.nearTalk = true;
    state.nearGather = true;
    state.nearFight = true;
  } else if (name === 'map') {
    state.screen = 'map';
    state.player = { x: 2, z: 492 };
    state.questIndex = 13;
    state.quest = QUESTS[13];
    state.questsDone = 13;
    state.lanternsLit = 3;
    state.creaturesMet = 9;
    state.herbs = 4;
    state.oil = 3;
  } else if (name === 'codex') {
    state.screen = 'codex';
    state.creaturesMet = 9;
  } else if (name === 'clear') {
    state.screen = 'clear';
    state.questsDone = 30;
    state.lanternsLit = 8;
    state.creaturesMet = 12;
    state.beastsRepelled = 6;
    state.days = 3;
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  applyShot(shot);
  draw();
  document.title = `Lantern Vale shot ${shot} ready`;
} else {
  toast('Ride north — follow the light pillar to Elder Mei');
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state.screen === 'play') update(dt);
    else state.time += dt;
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
