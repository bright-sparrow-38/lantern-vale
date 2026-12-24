# Lantern Vale — 4 REGIONS · 30 QUESTS · 12 CREATURES + DAILY

![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)
![rank](https://make.fun/badge/best-open-world-game-20261224-0000/bright-sparrow-38/lantern-vale/rank.svg)
![reward](https://make.fun/badge/best-open-world-game-20261224-0000/bright-sparrow-38/lantern-vale/reward.svg)

*Light every lantern in the vale.*

An open-world lantern-keeping adventure in the browser. One continuous map
joins four regions at the Crossroads Lantern — **Snow Ridge**, **Bamboo Sea**,
**Lantern Village** and **Lake Marsh** — and twenty great lanterns stand dark
across them. You are the new keeper. Ride the lantern deer, follow the glowing
route, and bring the light home.

Entered in the make.fun bounty
[Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000).

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and visit
the printed address). No build step, no network: every pixel is procedural
canvas art and every sound is synthesized WebAudio.

| Key | Action |
| --- | --- |
| WASD / arrows | Walk the vale (camera follows, one open map) |
| Shift | Sprint |
| R | Summon / dismiss the lantern deer mount |
| E | Talk to people, light great lanterns |
| F | Gather from glowing nodes (herbs, ore, shoots, reeds, embers) |
| Space / click | Swing the lantern blade at shadow beasts |
| Q | Drink a Vale Tonic |
| C | Crafting satchel (tonics, lantern oil, feasts, star charms) |
| M / Tab | Big map with your glowing route |
| B | Creature codex (12 kin of the vale) |
| P / Esc, H | Pause, help |

## The systems

- **A world you can cross.** 3600×2600 of continuous land with a road network
  (crossroads, village gate, pine pass, herbalist grove, reed ford and the four
  landmarks). The quest route is pathfound over those roads and drawn as a
  marching dashed line with chevrons, a destination beacon, and the same route
  on the minimap and big map.
- **30 chained quests** from a data table: talk, gather, hunt, light, visit and
  craft, paying coins and walking you through every region and system, ending
  at the Grand Lantern Tower.
- **Gather → craft.** Six materials from glowing nodes feed four recipes; a
  star charm permanently sharpens your blade, lantern oil lights a great
  lantern from anywhere.
- **Combat with weight.** Shadow beasts prowl, chase and bite; your swing has
  an arc, knockback, damage numbers and health bars. Falling sends you home.
- **A living clock.** Day turns to night over 36 minutes; lanterns you lit
  punch warm light into the dark, and glow koi surface under them.
- **A daily event** seeded by the date — meteor night, lantern market, beast
  tide, herb bloom, tailwind, firefly festival — shared by everyone that day.
- **12 creatures** wander their home regions; walking near one records it in
  the codex with its story. The codex screen shows all four regions and all
  twelve kin at once.
- **Saves** live in `localStorage`: quests, lanterns, codex, satchel, clock.

## Source layout

- `game/index.html` — the page and canvas.
- `game/src/data.js` — regions, 30 quests, 12 creatures, recipes, people, daily events.
- `game/src/world.js` — seeded world generation and road pathfinding.
- `game/src/render.js` — oblique 2.5D procedural rendering, HUD, minimap, route.
- `game/src/screens.js` — title, codex, big map, crafting, help, dialog, finale.
- `game/src/audio.js` — synthesized sound effects.
- `game/src/main.js` — state, input, systems, quest engine, screenshot staging.
- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes the dossier).
- `serve.ts` — a tiny static server for local play.

Screenshots are real renders staged with `?shot=play|title|codex|clear`
(fixed seed, fixed morning light, the game's own code).
