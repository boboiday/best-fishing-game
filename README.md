[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/boboiday/best-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/boboiday/best-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Lanternfin Lagoon

A complete little fishing game in a single canvas: cast from a lantern-lit
pier into a dusk lagoon, read the bobber, hook on the dip, and fight the fish
by reading its runs — reel while it rests, give line while it surges, and lean
the rod against the pull before the line snaps.

Three spots (Reed Shallows, Lantern Pier, Moonpool Deep) and a full
dawn → day → dusk → night clock change which of the ten original species are
biting, from the cheerful Puddle Perch to the glowing five-star Aurora Fin.
Every catch is weighed, priced, paid on the pier, and written into the catch
log with the day's total worth. Spend coins in the tackle shop on rods that
cast farther, lures that draw rarer fish, and lines that forgive a hard reel,
and chase the daily goal as the light changes.

No build step, no libraries, no network, no asset files: every fish, ripple,
lantern, and sound is drawn or synthesised in code.

## Run it

Open `game/index.html` in a desktop browser, or serve the folder statically:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000/game/
```

## Controls

- **Mouse** — aim the cast ring
- **Hold mouse / Space, release** — charge power and cast
- **Click / Space on the bite (!)** — hook the fish (too early scares it)
- **Hold mouse / Space during the fight** — reel (only while it rests or
  runs toward you; reeling into a surge spikes tension)
- **A / D or ← / →** — lean the rod against the fish's run
- **1 / 2 / 3** — switch spot (Reed Shallows / Lantern Pier / Moonpool Deep)
- **B** — tackle shop · **L / Tab** — catch log · **H** — help
- **M** — mute · **P** — pause

Progress (coins, gear, log) is saved in `localStorage` when available and
quietly skipped when it is not, so the game also runs from `file://`.

## Source layout

- `game/src/species.js` — spots, species, and gear catalogue
- `game/src/state.js` — game state, day clock, catch log, goal, saving
- `game/src/fight.js` — cast, bite, hook, and fight rules
- `game/src/render.js` — sky, hills, pier, angler, and layered water
- `game/src/fish-art.js` — procedural drawing for every species
- `game/src/hud.js` — HUD, log strip, shop/log panels, catch card
- `game/src/input.js` — mouse and keyboard
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/shots.js` — deterministic screenshot scenes
  (`?shot=cover|bite|shop|night&seed=1`)
- `game/src/main.js` — canvas, loop, and wiring
- `main.ts` — packaging entry point (Node 22, standard library only)

## Licence

MIT — see `LICENSE`.
