# Lantern Vale — 4 REGIONS · 30 QUESTS · 12 CREATURES + DAILY

![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)
![rank](https://make.fun/badge/best-open-world-game-20261224-0000/bright-sparrow-38/lantern-vale/rank.svg)
![reward](https://make.fun/badge/best-open-world-game-20261224-0000/bright-sparrow-38/lantern-vale/reward.svg)

*Light every lantern in the vale.*

An over-the-shoulder open-world ride up one long valley. You are the new
lantern keeper, mounted on the glow deer whose antlers carry the light.
Four regions — **Lantern Village**, **Bamboo Sea**, **Mirror Lake** and
**Snow Ridge** — join along a single route to the Summit Lantern, and
thirty quests chain the whole road: talk, gather, fight shadow beasts,
deliver, and light the six great lanterns.

Entered in the make.fun bounty
[Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000).

## How to play

Open `game/index.html` in a desktop browser. No build step, no network:
every pixel is procedural canvas art drawn by the game's own code.

| Key | Action |
| --- | --- |
| WASD / arrows | Ride the vale (camera over your shoulder) |
| Shift | Gallop |
| E | Talk, deliver, light lanterns |
| F | Gather herbs and materials |
| Space | Fight shadow beasts |
| Q | Craft lantern oil from 2 herbs |
| M | Full vale map and journey ledger |
| C | Creature codex (12 neighbours) |
| N | Turn the time of day |

Follow the light pillar and the compass star to the next quest. The map
matches the world: landmarks carry their names and walking distances, and
the dashed route runs from the village gate to the summit. A daily seed
stirs one event in the vale each day.

Route choice has a price you can read before you take it: spur paths
leave the main road for the pier and the falls, the fork signpost names
what each way costs — a fight with the lake wraith, or one flask of oil
to light the falls lantern — and oil itself is pressed from two herbs,
so gathering, crafting, lighting and fighting trade against each other
all the way up the valley.

## Architecture

One mutable state, one owner: `game/src/main.js` holds the game state
and every rule that changes it (movement, the lantern aura that shadow
beasts cannot enter, quests, gathering, crafting, fighting, saving).
Everything else reads state and draws:

| Module | Owns | Depends on |
| --- | --- | --- |
| `world.js` | Regions, quests, creatures, landmarks, scatter builders | nothing |
| `projection.js` | Camera constants, world→screen projection | nothing |
| `persistence.js` | Save keys, checksum envelope, dual-copy storage | nothing |
| `render.js` | Drawing the world: sky, ground, landmarks, beasts, hero | world, projection |
| `hud.js` | Quest panel, compass, minimap, decision badges | render, world |
| `screens.js` | Full map, creature codex, settlement | render, hud, world |
| `main.js` | State, rules, input, save validation, frame loop | all of the above |

Progress counts are derived, never stored twice: lit lanterns and met
creatures are id sets in state, and every screen reads the same derived
counts, so HUD, map, codex and settlement cannot disagree. Saves are
checksummed and written to two copies; a corrupted primary heals from
the backup instead of zeroing the journey.
