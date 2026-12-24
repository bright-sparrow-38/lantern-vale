// Lantern Vale — world generation. One seeded layout: roads, landmarks,
// houses, trees, great lanterns, gather nodes, beasts and wandering kin.

import { WORLD, REGIONS, CREATURES, regionAt } from './data.js';

// Small deterministic RNG so the vale is the same vale every visit.
export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function dateSeed(d = new Date()) {
  return d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();
}

// Road network: the crossroads lantern joins four landmark roads, and a
// ring road ties the landmarks together. Routes walk this graph.
export const CROSSROADS = { x: 1800, y: 1300 };
export const ROAD_NODES = [
  { id: 'cross', x: 1800, y: 1300, name: 'Crossroads Lantern' },
  { id: 'tower', x: 760, y: 1980, name: 'Grand Lantern Tower' },
  { id: 'shrine', x: 620, y: 470, name: 'Ridge Shrine' },
  { id: 'mill', x: 2920, y: 480, name: 'Windmill of Reeds' },
  { id: 'pier', x: 2720, y: 2020, name: 'Mirror Lake Pier' },
  { id: 'gate', x: 1300, y: 1620, name: 'Village Gate' },
  { id: 'ford', x: 2280, y: 1580, name: 'Reed Ford' },
  { id: 'pass', x: 1250, y: 820, name: 'Pine Pass' },
  { id: 'grove', x: 2380, y: 860, name: 'Herbalist Grove' },
];
export const ROAD_EDGES = [
  ['cross', 'gate'], ['gate', 'tower'], ['cross', 'pass'], ['pass', 'shrine'],
  ['cross', 'grove'], ['grove', 'mill'], ['cross', 'ford'], ['ford', 'pier'],
  ['shrine', 'mill'], ['tower', 'pier'],
];

const nodeById = new Map(ROAD_NODES.map((n) => [n.id, n]));

// Shortest road route from a point to a point, as world-space waypoints.
// The glowing route the player follows is drawn along these.
export function routeTo(from, to) {
  const ids = ROAD_NODES.map((n) => n.id);
  const dist = new Map(ids.map((id) => [id, Infinity]));
  const prev = new Map();
  const near = (p) => ROAD_NODES.reduce((a, b) =>
    (Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b));
  const start = near(from).id;
  const goal = near(to).id;
  dist.set(start, Math.hypot(from.x - nodeById.get(start).x, from.y - nodeById.get(start).y));
  const open = new Set(ids);
  while (open.size) {
    let cur = null;
    for (const id of open) if (cur === null || dist.get(id) < dist.get(cur)) cur = id;
    open.delete(cur);
    if (cur === goal) break;
    for (const [a, b] of ROAD_EDGES) {
      const other = a === cur ? b : b === cur ? a : null;
      if (!other || !open.has(other)) continue;
      const w = Math.hypot(nodeById.get(a).x - nodeById.get(b).x,
        nodeById.get(a).y - nodeById.get(b).y);
      if (dist.get(cur) + w < dist.get(other)) {
        dist.set(other, dist.get(cur) + w);
        prev.set(other, cur);
      }
    }
  }
  const chain = [goal];
  while (chain[0] !== start && prev.has(chain[0])) chain.unshift(prev.get(chain[0]));
  const pts = [{ x: from.x, y: from.y }];
  for (const id of chain) pts.push({ x: nodeById.get(id).x, y: nodeById.get(id).y });
  pts.push({ x: to.x, y: to.y });
  // Drop waypoints that double back, keep the line honest and short.
  return pts.filter((p, i) => i === 0 || Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) > 60);
}

function scatter(rng, region, count, margin = 90) {
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push({
      x: region.x + margin + rng() * (region.w - margin * 2),
      y: region.y + margin + rng() * (region.h - margin * 2),
      s: 0.75 + rng() * 0.7,
      v: rng(),
    });
  }
  return out;
}

// Build the whole vale. `daily` is today's event id; it only changes
// densities, never the shape of the land.
export function buildWorld(dailyId) {
  const rng = makeRng(20261224);
  const world = {
    trees: [], houses: [], lanterns: [], nodes: [], beasts: [],
    kin: [], rocks: [], flowers: [], reeds: [], lamps: [],
  };

  for (const r of REGIONS) {
    const treeKind = r.id === 'bamboo' ? 'bamboo' : r.id === 'snow' ? 'pine'
      : r.id === 'marsh' ? 'willow' : 'plum';
    for (const t of scatter(rng, r, r.id === 'bamboo' ? 150 : 85)) {
      // Keep the crossroads plaza and landmark aprons clear of trees.
      if (Math.hypot(t.x - CROSSROADS.x, t.y - CROSSROADS.y) < 330) continue;
      if (ROAD_NODES.some((n) => Math.hypot(t.x - n.x, t.y - n.y) < 150)) continue;
      world.trees.push({ ...t, kind: treeKind, region: r.id });
    }
    for (const t of scatter(rng, r, 26)) world.rocks.push({ ...t, region: r.id });
    for (const t of scatter(rng, r, 70)) world.flowers.push({ ...t, region: r.id });
    if (r.id === 'marsh') for (const t of scatter(rng, r, 90)) world.reeds.push(t);
  }

  // Village houses cluster around the tower and along the gate road.
  const houseSpots = [
    [560, 1860], [700, 1820], [920, 1840], [1040, 1960], [600, 2080],
    [940, 2100], [1080, 2140], [470, 1980], [1180, 1780], [1240, 1960],
    [760, 2240], [980, 2280], [1330, 1700], [1420, 1860], [380, 2160],
  ];
  houseSpots.forEach(([x, y], i) => {
    world.houses.push({ x, y, s: 0.9 + (i % 4) * 0.14, roof: ['#b03a3a', '#c96f2e', '#7d4a8c', '#2e7d8c'][i % 4], v: rng() });
  });
  // A hut for the herbalist, a cabin for the warden, a shack at the pier.
  world.houses.push({ x: 2430, y: 700, s: 0.85, roof: '#3f7d3a', v: 0.3 });
  world.houses.push({ x: 760, y: 430, s: 0.85, roof: '#4a6a8c', v: 0.6 });
  world.houses.push({ x: 2580, y: 2120, s: 0.8, roof: '#2e7d8c', v: 0.1 });

  // Great lanterns: five per region on tall posts. Lighting them is the game.
  const lanternSpots = {
    village: [[760, 1900], [560, 2020], [1020, 2000], [1300, 1620], [1800, 1300]],
    snow: [[620, 400], [900, 640], [1250, 820], [420, 900], [1500, 420]],
    bamboo: [[2920, 380], [2380, 860], [2620, 640], [3150, 900], [2050, 520]],
    marsh: [[2720, 1920], [2280, 1580], [2980, 2220], [2420, 2260], [3200, 1700]],
  };
  for (const [region, spots] of Object.entries(lanternSpots)) {
    spots.forEach(([x, y], i) => {
      world.lanterns.push({ id: `${region}-${i}`, x, y, region, lit: false, s: 1 });
    });
  }
  // Small lamps line the roads; they glow at night on their own.
  for (const [a, b] of ROAD_EDGES) {
    const A = nodeById.get(a), B = nodeById.get(b);
    const steps = Math.floor(Math.hypot(B.x - A.x, B.y - A.y) / 260);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      world.lamps.push({
        x: A.x + (B.x - A.x) * t + (rng() - 0.5) * 40,
        y: A.y + (B.y - A.y) * t + (rng() - 0.5) * 40,
        v: rng(),
      });
    }
  }

  // Gather nodes by region material.
  const nodePlan = [
    ['herb', 'village', dailyId === 'bloom' ? 26 : 16],
    ['herb', 'bamboo', 10],
    ['snowcap', 'snow', 14],
    ['ore', 'snow', dailyId === 'meteor' ? 18 : 12],
    ['bamboo', 'bamboo', 16],
    ['reed', 'marsh', 16],
    ['ember', 'village', 8],
    ['ember', 'marsh', 6],
    ['ember', 'bamboo', 6],
  ];
  const regionById = Object.fromEntries(REGIONS.map((r) => [r.id, r]));
  let nodeId = 0;
  for (const [mat, region, count] of nodePlan) {
    for (const t of scatter(rng, regionById[region], count, 120)) {
      world.nodes.push({ id: nodeId++, mat, region, x: t.x, y: t.y, s: t.s, ready: true, timer: 0 });
    }
  }

  // Shadow beasts den away from the village heart.
  const beastCount = dailyId === 'tide' ? 34 : 24;
  for (let i = 0; i < beastCount; i++) {
    const r = REGIONS[i % 4];
    const x = r.x + 200 + rng() * (r.w - 400);
    const y = r.y + 200 + rng() * (r.h - 400);
    world.beasts.push({
      id: i, x, y, homeX: x, homeY: y, region: r.id,
      hp: 60, maxHp: 60, state: 'prowl', vx: 0, vy: 0,
      phase: rng() * Math.PI * 2, hurt: 0, dead: false, respawn: 0,
    });
  }

  // Ambient kin: one wandering creature per codex entry, in its region.
  CREATURES.forEach((c, i) => {
    const r = regionById[c.region];
    const x = r.x + 260 + rng() * (r.w - 520);
    const y = r.y + 260 + rng() * (r.h - 520);
    world.kin.push({
      creature: c.id, kind: c.kind, color: c.color, name: c.name,
      x, y, homeX: x, homeY: y, phase: rng() * Math.PI * 2, dir: 1, seen: false,
    });
    void i;
  });

  world.lake = { x: 2820, y: 2060, rx: 430, ry: 250 };
  world.pond = { x: 2320, y: 1830, rx: 200, ry: 120 };
  return world;
}

export function clampToWorld(p, pad = 40) {
  p.x = Math.max(pad, Math.min(WORLD.w - pad, p.x));
  p.y = Math.max(pad, Math.min(WORLD.h - pad, p.y));
  return p;
}

export { regionAt };
