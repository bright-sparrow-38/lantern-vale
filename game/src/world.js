// Lantern Vale world data: four regions laid along one northbound valley route,
// thirty quests in a single chain, twelve creatures, landmarks and gather nodes.
// Coordinates are world units: x runs west(-) to east(+), z runs south(0) to north(900).
// Ownership: world.js is pure data plus deterministic builders; it imports
// nothing and holds no mutable state, so every other module may depend on
// it and it depends on none of them.

export const WORLD = { width: 260, length: 900 };
export const FORK_SIGN = { x: -6, z: 495 };

export const REGIONS = [
  { id: 'village', name: 'Lantern Village', zFrom: 0, zTo: 240, ground: '#7ec850', groundFar: '#a8dc7a', accent: '#ffb347' },
  { id: 'bamboo', name: 'Bamboo Sea', zFrom: 240, zTo: 480, ground: '#4fae5e', groundFar: '#8fd07e', accent: '#2e7d4f' },
  { id: 'lake', name: 'Mirror Lake', zFrom: 480, zTo: 700, ground: '#6fc46a', groundFar: '#b5e39a', accent: '#3fa7c4' },
  { id: 'snow', name: 'Snow Ridge', zFrom: 700, zTo: 900, ground: '#dceef2', groundFar: '#ffffff', accent: '#7fb6d9' },
];

export function regionAt(z) {
  for (const r of REGIONS) if (z >= r.zFrom && z < r.zTo) return r;
  return REGIONS[REGIONS.length - 1];
}

// Landmarks pull the eye forward: each is a tall named structure on the route.
// Six of them carry a great lantern, lit by exactly one light quest each;
// lanternQuestId is that quest, so every screen derives lit state from the
// same set of completed light quests (self-audit: one source of truth).
export const LANDMARKS = [
  { name: 'Village Gate', x: 0, z: 60, kind: 'gate', label: 'Lantern Village Gate', lanternQuestId: null },
  { name: 'Old Mill', x: -52, z: 150, kind: 'mill', label: 'Old Mill', lanternQuestId: 3 },
  { name: 'Bamboo Arch', x: 0, z: 265, kind: 'arch', label: 'Bamboo Arch', lanternQuestId: 24 },
  { name: 'Panda Rock', x: 58, z: 360, kind: 'rock', label: 'Panda Rock', lanternQuestId: 9 },
  { name: 'Lake Pier', x: -40, z: 540, kind: 'pier', label: 'Mirror Lake Pier', lanternQuestId: null },
  { name: 'Falls', x: 66, z: 625, kind: 'falls', label: 'Silver Falls', lanternQuestId: 15 },
  { name: 'Crescent Arch', x: -39, z: 690, kind: 'stoneArch', label: 'Crescent Arch', lanternQuestId: null },
  { name: 'Shrine Steps', x: 0, z: 725, kind: 'shrine', label: 'Shrine Steps', lanternQuestId: 20 },
  { name: 'Summit Lantern', x: 0, z: 868, kind: 'summit', label: 'Summit Lantern', lanternQuestId: 29 },
];

// Thirty quests, one chain up the valley: talk, gather, fight, deliver, light.
const QUEST_DEFS = [
  ['talk', 'Meet Elder Mei at the gate', 0, 66],
  ['gather', 'Gather 3 glow herbs', -30, 110],
  ['light', 'Light the mill lantern', -52, 150],
  ['fight', 'Drive off the shadow pup', 34, 185],
  ['deliver', 'Carry oil to the tea house', 22, 215],
  ['talk', 'Ask the bamboo cutter', -18, 275],
  ['gather', 'Cut 3 spring bamboo', 40, 320],
  ['fight', 'Face the mist lynx', -44, 355],
  ['light', 'Light the Panda Rock lantern', 58, 360],
  ['gather', 'Gather 3 jade mushrooms', -36, 405],
  ['deliver', 'Bring mushrooms to the hermit', 14, 445],
  ['talk', 'Hear the ferryman', -40, 535],
  ['gather', 'Pick 3 lotus pods', -58, 575],
  ['fight', 'Repel the lake wraith', -32, 552],
  ['light', 'Light the falls lantern', 66, 625],
  ['deliver', 'Take spring water uphill', 10, 665],
  ['talk', 'Greet the shrine keeper', 0, 720],
  ['gather', 'Gather 3 snow plums', -48, 755],
  ['fight', 'Break the frost wolf pack', 42, 785],
  ['light', 'Light the shrine lantern', 0, 725],
  ['deliver', 'Carry the keeper\'s letter down', -12, 700],
  ['gather', 'Gather 3 ember stones', 52, 660],
  ['fight', 'Duel the bamboo guardian', -30, 470],
  ['light', 'Light the bamboo arch lantern', 0, 265],
  ['talk', 'Report to Elder Mei', 0, 66],
  ['gather', 'Gather 3 star flowers', 60, 815],
  ['fight', 'Face the ridge shadow', -26, 838],
  ['deliver', 'Bring star flowers to the summit', 0, 860],
  ['light', 'Light the Summit Lantern', 0, 868],
  ['talk', 'Watch the vale light up', 0, 850],
];

// Gather quests each want three of one named item; the item lives on the
// quest so nodes, toasts and counting all read the same truth.
export const GATHER_NEED = 3;
const GATHER_ITEMS = {
  2: 'Glow Herb', 7: 'Spring Bamboo', 10: 'Jade Mushroom', 13: 'Lotus Pod',
  18: 'Snow Plum', 22: 'Ember Stone', 26: 'Star Flower',
};

export const QUESTS = QUEST_DEFS.map((q, i) => ({
  id: i + 1, kind: q[0], title: q[1], x: q[2], z: q[3],
  region: regionAt(q[3]).name,
  item: GATHER_ITEMS[i + 1] || null,
}));

// The great lanterns are exactly the light quests — six, not a number any
// screen gets to invent. Totals everywhere derive from this list.
export const LANTERN_QUESTS = QUESTS.filter((q) => q.kind === 'light');
export const LANTERN_TOTAL = LANTERN_QUESTS.length;

export const CREATURES = [
  { name: 'Glow Deer', region: 'Lantern Village', color: '#c98a4b', note: 'Your mount. Antlers hold two small lanterns.' },
  { name: 'Tea Sparrow', region: 'Lantern Village', color: '#e8b04b', note: 'Nests in the tea house eaves, steals sugar.' },
  { name: 'Shadow Pup', region: 'Lantern Village', color: '#4a4a6a', note: 'A scrap of night that learned to bark.' },
  { name: 'Bamboo Panda', region: 'Bamboo Sea', color: '#f2f2f2', note: 'Sleeps upright against Panda Rock.' },
  { name: 'Mist Lynx', region: 'Bamboo Sea', color: '#9fb8c8', note: 'Only its ear tufts show above the mist.' },
  { name: 'Jade Frog', region: 'Bamboo Sea', color: '#3fae6a', note: 'Croaks in tune with the stream.' },
  { name: 'Mirror Carp', region: 'Mirror Lake', color: '#e8734a', note: 'Leaps at dawn, lands without a ripple.' },
  { name: 'Lake Wraith', region: 'Mirror Lake', color: '#5a7a9a', note: 'A reflection that refused to go home.' },
  { name: 'Lotus Crane', region: 'Mirror Lake', color: '#ffffff', note: 'Stands one-legged on the biggest leaf.' },
  { name: 'Frost Wolf', region: 'Snow Ridge', color: '#cfdce8', note: 'Hunts in threes, fears lantern light.' },
  { name: 'Snow Plum Fox', region: 'Snow Ridge', color: '#f0e6da', note: 'Buries plums and forgets where, yearly.' },
  { name: 'Ridge Shadow', region: 'Snow Ridge', color: '#2e2e4a', note: 'The last dark the Summit Lantern must burn.' },
];

// Deterministic scatter so every run and screenshot shows the same vale.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function dailySeed(date = new Date()) {
  return date.getFullYear() * 372 + (date.getMonth() + 1) * 31 + date.getDate();
}

export function buildScatter() {
  const rand = seededRandom(20261224);
  const items = [];
  const kinds = ['tree', 'bamboo', 'rock', 'flower', 'lanternPost', 'house', 'pine'];
  const crescentArch = LANDMARKS.find((landmark) => landmark.kind === 'stoneArch');
  for (let i = 0; i < 520; i++) {
    const z = 8 + rand() * (WORLD.length - 16);
    let x = (rand() * 2 - 1) * (WORLD.width / 2);
    if (Math.abs(x) < 13) x += x < 0 ? -16 : 16; // keep the route clear
    const region = regionAt(z);
    let kind = kinds[Math.floor(rand() * kinds.length)];
    // Each region owns its scatter so the four read apart before any label:
    // houses and lantern posts in the village, a bamboo wall, reeds and
    // shore houses at the lake, snow pines and bare rock on the ridge.
    if (region.id === 'bamboo' && rand() < 0.82) kind = 'bamboo';
    if (region.id === 'snow' && rand() < 0.78) kind = 'pine';
    if (region.id === 'snow' && kind === 'flower') kind = 'rock';
    if (region.id === 'village' && Math.abs(x) < 70 && rand() < 0.55) kind = 'house';
    if (region.id === 'village' && kind === 'pine') kind = 'tree';
    if (region.id === 'lake' && x < -40 && rand() < 0.65) kind = 'reed';
    if (region.id === 'lake' && x < -26 && kind === 'house') kind = 'reed'; // no houses on the water
    if (region.id === 'lake' && x > 38 && rand() < 0.34) kind = 'house';
    if (region.id === 'lake' && kind === 'bamboo') kind = 'tree';
    if (region.id === 'snow' && kind === 'house') kind = 'pine'; // nobody lives on the ridge
    if (region.id === 'bamboo' && kind === 'house') kind = 'bamboo';
    const archApproach = z >= crescentArch.z - 70 && z < crescentArch.z && Math.abs(x - crescentArch.x) <= 24;
    if (archApproach && (kind === 'tree' || kind === 'pine' || kind === 'house')) kind = 'flower';
    const item = { kind, x, z, s: 0.8 + rand() * 0.7, tone: rand() };
    if (kind !== 'reed' || z < 524 || z > 551 || x < -58 || x > -24) items.push(item);
  }
  // Lantern posts line the whole route, alternating sides.
  for (let z = 30; z < WORLD.length - 20; z += 46) {
    items.push({ kind: 'lanternPost', x: (z / 46) % 2 < 1 ? -11 : 11, z, s: 1, tone: 0.5 });
  }
  return items.sort((a, b) => b.z - a.z);
}

export function buildGatherNodes() {
  const rand = seededRandom(777);
  const nodes = [];
  // Every gather quest gets five nodes of its own item around its target,
  // so the named item is always findable where the quest sends you (and
  // regrowth means pre-gathering can never starve it).
  for (const q of QUESTS) {
    if (q.kind !== 'gather') continue;
    for (let i = 0; i < 5; i++) {
      nodes.push({
        name: q.item,
        x: Math.max(-112, Math.min(112, q.x + (rand() * 2 - 1) * 42)),
        z: Math.max(18, Math.min(884, q.z + (rand() * 2 - 1) * 46)),
        taken: false,
      });
    }
  }
  // Ambient nodes carry the item of the region they grow in, never a
  // lotus pod in the snow.
  const regionItem = {
    village: 'Glow Herb', bamboo: 'Jade Mushroom',
    lake: 'Lotus Pod', snow: 'Snow Plum',
  };
  for (let i = 0; i < 14; i++) {
    const z = 40 + rand() * 800;
    nodes.push({
      name: regionItem[regionAt(z).id],
      x: (rand() * 2 - 1) * 95,
      z,
      taken: false,
    });
  }
  return nodes;
}
