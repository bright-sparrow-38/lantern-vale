// Lantern Vale — data tables: regions, quests, creatures, recipes, people.
// Everything the systems run on is declared here as plain data.

export const WORLD = { w: 3600, h: 2600 };
export const BAND = '4 REGIONS · 30 QUESTS · 12 CREATURES + DAILY';
export const TAGLINE = 'Light every lantern in the vale.';

// The vale is one continuous map. Four regions meet at the Crossroads
// Lantern, so a single ride crosses snow, bamboo, village and marsh.
export const REGIONS = [
  {
    id: 'snow', name: 'Snow Ridge', sub: 'the white shoulder',
    x: 0, y: 0, w: 1800, h: 1300,
    ground: '#dfe9f2', ground2: '#c9d9ea', accent: '#7fa6c9',
    landmark: 'Ridge Shrine', lx: 620, ly: 420,
    blurb: 'Pines hold their breath under snow. The shrine bell rings itself when shadow beasts climb.',
  },
  {
    id: 'bamboo', name: 'Bamboo Sea', sub: 'a green tide that whispers',
    x: 1800, y: 0, w: 1800, h: 1300,
    ground: '#b7dc9a', ground2: '#93c474', accent: '#3f7d3a',
    landmark: 'Windmill of Reeds', lx: 2920, ly: 430,
    blurb: 'Ten thousand culms lean the same way. Herbalists swear the sea hums the old road-song.',
  },
  {
    id: 'village', name: 'Lantern Village', sub: 'where every door wears light',
    x: 0, y: 1300, w: 1800, h: 1300,
    ground: '#f2dfae', ground2: '#e6cb8d', accent: '#c96f2e',
    landmark: 'Grand Lantern Tower', lx: 760, ly: 1960,
    blurb: 'Paper lanterns on every eave. When the tower is lit, no shadow dares the square.',
  },
  {
    id: 'marsh', name: 'Lake Marsh', sub: 'still water, bright reeds',
    x: 1800, y: 1300, w: 1800, h: 1300,
    ground: '#a8d8c8', ground2: '#84bfa9', accent: '#2e7d8c',
    landmark: 'Mirror Lake Pier', lx: 2720, ly: 1980,
    blurb: 'Cranes fish at dawn. Fireflies keep the pier lanterns company until you light them.',
  },
];

export function regionAt(x, y) {
  for (const r of REGIONS) {
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return r;
  }
  return REGIONS[2];
}

// Twelve creatures of the vale. Walking near one records it in the codex.
export const CREATURES = [
  { id: 'lantern-deer', name: 'Lantern Deer', region: 'village', color: '#e8a04c', kind: 'deer',
    note: 'Antlers bud with paper lanterns each spring. Your mount, and proud of it.' },
  { id: 'snow-fox', name: 'Snow Fox', region: 'snow', color: '#f4f7fa', kind: 'fox',
    note: 'Leaves no prints. Follows travellers it approves of, at a polite distance.' },
  { id: 'ridge-goat', name: 'Ridge Goat', region: 'snow', color: '#b9c4cf', kind: 'goat',
    note: 'Stands on ledges no wider than a coin and judges everyone below.' },
  { id: 'pine-owl', name: 'Pine Owl', region: 'snow', color: '#8a6a4a', kind: 'owl',
    note: 'Hoots the hour. Wrong twice a year, and offended if you mention it.' },
  { id: 'bamboo-panda', name: 'Bamboo Panda', region: 'bamboo', color: '#f2f2ee', kind: 'panda',
    note: 'Eats one shoot, naps one hour. The sea parts around its naps.' },
  { id: 'jade-frog', name: 'Jade Frog', region: 'bamboo', color: '#57b96a', kind: 'frog',
    note: 'Its croak is exactly the note the windmill blades hum back.' },
  { id: 'silk-moth', name: 'Silk Moth', region: 'bamboo', color: '#f6e7c8', kind: 'moth',
    note: 'Wings like lantern paper. Weavers follow them to the finest thread.' },
  { id: 'ember-cat', name: 'Ember Cat', region: 'village', color: '#d96f3a', kind: 'cat',
    note: 'Sleeps in cold hearths and wakes them warm. Village cats, village rules.' },
  { id: 'paper-crane', name: 'Paper Crane', region: 'village', color: '#ffffff', kind: 'crane',
    note: 'Folded by children, flown by wishes. A few never came down.' },
  { id: 'mirror-crane', name: 'Mirror Crane', region: 'marsh', color: '#eaf4f6', kind: 'crane',
    note: 'Fishes its own reflection and occasionally catches something better.' },
  { id: 'reed-otter', name: 'Reed Otter', region: 'marsh', color: '#9a6a45', kind: 'otter',
    note: 'Trades shiny pebbles for fish, at rates it sets and defends.' },
  { id: 'glow-koi', name: 'Glow Koi', region: 'marsh', color: '#ffb84d', kind: 'koi',
    note: 'Surfaces only under lit lanterns, as if checking your work.' },
];

// Gatherable materials and what they become.
export const MATERIALS = {
  herb: { name: 'Glow Herb', color: '#7ee08a', icon: '✿' },
  ore: { name: 'Star Ore', color: '#9fd8ff', icon: '◆' },
  bamboo: { name: 'Bamboo Shoot', color: '#a8e063', icon: '🎋' },
  reed: { name: 'Silver Reed', color: '#d8f2e8', icon: '🌾' },
  ember: { name: 'Ember Shard', color: '#ff9a4d', icon: '🔥' },
  snowcap: { name: 'Snowcap Mushroom', color: '#ffffff', icon: '🍄' },
};

export const RECIPES = [
  { id: 'potion', name: 'Vale Tonic', icon: '🧪', needs: { herb: 2, reed: 1 },
    desc: 'Restores 45 HP. Press Q to drink.' },
  { id: 'oil', name: 'Lantern Oil', icon: '🏮', needs: { ember: 1, bamboo: 1 },
    desc: 'Lights a great lantern without a quest. +1 lantern lit.' },
  { id: 'feast', name: 'Ridge Feast', icon: '🍲', needs: { snowcap: 1, bamboo: 2, herb: 1 },
    desc: 'Full HP and swift feet for 60 seconds.' },
  { id: 'charm', name: 'Star Charm', icon: '✨', needs: { ore: 2, ember: 1 },
    desc: 'Your lantern blade hits 50% harder, forever. Stacks.' },
];

export const NPCS = [
  { id: 'elder', name: 'Elder Wen', role: 'Keeper of the Tower', x: 820, y: 2050, color: '#b03a3a',
    lines: ['The vale went dark one lantern at a time. It will come back the same way.',
      'Follow the glowing route, child. It only ever points at honest work.'] },
  { id: 'herbalist', name: 'Mei the Herbalist', role: 'Bamboo Sea', x: 2380, y: 760, color: '#3f7d3a',
    lines: ['Glow herbs, fresh off the stalk. Mind the shadow beasts, they hate the smell.',
      'A tonic a day keeps the ridge wind away.'] },
  { id: 'smith', name: 'Old Bao', role: 'Village Smith', x: 560, y: 2180, color: '#5a4632',
    lines: ['Star ore, eh? Falls on the ridge, sings in the forge.',
      'Your blade is a lantern that learned to argue. Keep it lit.'] },
  { id: 'fisher', name: 'Auntie Lu', role: 'Mirror Lake Pier', x: 2660, y: 2080, color: '#2e7d8c',
    lines: ['The koi check the lanterns every night. Do not embarrass me.',
      'Reeds, cranes, and patience. That is the whole recipe.'] },
  { id: 'warden', name: 'Warden Shen', role: 'Ridge Shrine', x: 700, y: 520, color: '#4a6a8c',
    lines: ['Shadow beasts climb when the shrine lanterns sleep. Wake them.',
      'Snow remembers every footprint except the fox. Be like the fox.'] },
  { id: 'child', name: 'Little Pi', role: 'Lantern Runner', x: 980, y: 1880, color: '#e8a04c',
    lines: ['I folded a crane and it FLEW. It is in the codex now, probably.',
      'Race you to the crossroads! On the deer. Obviously on the deer.'] },
];

// Thirty quests, one chain. Types: talk, gather, hunt, light, visit, craft.
// target: npc id / material / region / landmark name. need: count.
export const QUESTS = [
  { name: 'First Light', type: 'talk', target: 'elder', need: 1, coins: 20,
    text: 'Elder Wen is waiting by the Grand Lantern Tower.' },
  { name: 'Herbs for the Tower', type: 'gather', target: 'herb', need: 3, coins: 30,
    text: 'Gather Glow Herbs around the village lanes.' },
  { name: 'Light the Square', type: 'light', target: 'village', need: 2, coins: 40,
    text: 'Light great lanterns in Lantern Village (walk up, press E).' },
  { name: 'Shadows at the Gate', type: 'hunt', target: 'village', need: 3, coins: 50,
    text: 'Drive shadow beasts from the village gate. Space or click to swing.' },
  { name: 'A Letter North', type: 'talk', target: 'warden', need: 1, coins: 40,
    text: 'Carry Elder Wen\'s letter to Warden Shen at the Ridge Shrine.' },
  { name: 'Snowcap Season', type: 'gather', target: 'snowcap', need: 3, coins: 50,
    text: 'Pick Snowcap Mushrooms under the ridge pines.' },
  { name: 'The Shrine Lanterns', type: 'light', target: 'snow', need: 3, coins: 70,
    text: 'Light the great lanterns of Snow Ridge.' },
  { name: 'Teeth in the Snow', type: 'hunt', target: 'snow', need: 4, coins: 80,
    text: 'Shadow beasts den along the ridge path. Clear them out.' },
  { name: 'Starfall Ore', type: 'gather', target: 'ore', need: 3, coins: 70,
    text: 'Mine Star Ore where the ridge glitter shows through snow.' },
  { name: 'The Smith\'s Price', type: 'talk', target: 'smith', need: 1, coins: 50,
    text: 'Old Bao wants to see the ore with his own eyes.' },
  { name: 'Forge a Charm', type: 'craft', target: 'charm', need: 1, coins: 90,
    text: 'Craft a Star Charm (press C). 2 Star Ore, 1 Ember Shard.' },
  { name: 'East, Into Green', type: 'talk', target: 'herbalist', need: 1, coins: 60,
    text: 'Mei the Herbalist keeps a hut in the Bamboo Sea.' },
  { name: 'Shoot the Breeze', type: 'gather', target: 'bamboo', need: 4, coins: 60,
    text: 'Cut Bamboo Shoots in the sea of green.' },
  { name: 'Lanterns in the Sea', type: 'light', target: 'bamboo', need: 3, coins: 90,
    text: 'Light the great lanterns of the Bamboo Sea.' },
  { name: 'What the Bamboo Hides', type: 'hunt', target: 'bamboo', need: 4, coins: 100,
    text: 'Something with teeth nests between the culms.' },
  { name: 'Tonic for the Road', type: 'craft', target: 'potion', need: 2, coins: 80,
    text: 'Brew two Vale Tonics (press C). 2 Glow Herbs, 1 Silver Reed each.' },
  { name: 'South to Still Water', type: 'talk', target: 'fisher', need: 1, coins: 70,
    text: 'Auntie Lu waits at Mirror Lake Pier.' },
  { name: 'Silver Reeds', type: 'gather', target: 'reed', need: 4, coins: 70,
    text: 'Gather Silver Reeds along the marsh shore.' },
  { name: 'Pier Lights', type: 'light', target: 'marsh', need: 3, coins: 110,
    text: 'Light the great lanterns of Lake Marsh for the koi.' },
  { name: 'Mist with Teeth', type: 'hunt', target: 'marsh', need: 5, coins: 120,
    text: 'Shadow beasts hunt the marsh mist. Hunt them back.' },
  { name: 'Embers of the Vale', type: 'gather', target: 'ember', need: 3, coins: 100,
    text: 'Collect Ember Shards from fallen lantern hearts.' },
  { name: 'Oil for Every Door', type: 'craft', target: 'oil', need: 2, coins: 120,
    text: 'Press two flasks of Lantern Oil (press C).' },
  { name: 'The Runner\'s Challenge', type: 'talk', target: 'child', need: 1, coins: 60,
    text: 'Little Pi has opinions about your deer. Hear them.' },
  { name: 'Four Corners', type: 'visit', target: 'all', need: 4, coins: 150,
    text: 'Stand in all four regions. The vale is yours to cross.' },
  { name: 'The Ridge, Again', type: 'hunt', target: 'snow', need: 6, coins: 160,
    text: 'The beasts return to the ridge in force. So do you.' },
  { name: 'A Feast for Keepers', type: 'craft', target: 'feast', need: 1, coins: 140,
    text: 'Cook a Ridge Feast for the four keepers.' },
  { name: 'Every Lantern', type: 'light', target: 'all', need: 6, coins: 200,
    text: 'Light six more great lanterns, anywhere in the vale.' },
  { name: 'The Long Night', type: 'hunt', target: 'all', need: 8, coins: 220,
    text: 'One last sweep. Eight shadow beasts, any region.' },
  { name: 'Home by Lanternlight', type: 'talk', target: 'elder', need: 1, coins: 150,
    text: 'Return to Elder Wen. Tell her the vale is bright.' },
  { name: 'Light Every Lantern', type: 'visit', target: 'tower', need: 1, coins: 300,
    text: 'Climb to the Grand Lantern Tower and finish the lighting.' },
];

// Daily events, chosen by the date seed so every player shares a day.
export const DAILY_EVENTS = [
  { id: 'meteor', name: 'Meteor Night', desc: 'Star Ore nodes glow twice as bright and respawn fast.' },
  { id: 'market', name: 'Lantern Market', desc: 'Quest coins +50% today. The square smells of sesame.' },
  { id: 'tide', name: 'Beast Tide', desc: 'Shadow beasts roam in greater numbers — and pay double.' },
  { id: 'bloom', name: 'Herb Bloom', desc: 'Glow Herbs everywhere. Gather with both hands.' },
  { id: 'wind', name: 'Tailwind Day', desc: 'Your deer runs 25% faster under a kind sky.' },
  { id: 'firefly', name: 'Firefly Festival', desc: 'The marsh sparkles. Lanterns lit today count double.' },
];
