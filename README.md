# 🧭 Kartografer Kabut — Chart the Fogbound Vale

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/kiko719/kartografer-kabut-onesession/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/kiko719/kartografer-kabut-onesession/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

An original open-world charting game for the make.fun bounty
[Make the best open world game](https://make.fun/c/best-open-world-game-20261224-0000)
($175 shared by the top 50, deadline 27 December 2026 07:00 WIB).

Fog swallowed every road on the official map. You are the valley's last
cartographer: cross one continuous open world (3400×2500) on foot, by
hand-cart and by reed boat; chart **8 landmarks** — the Observatory of First
Light, the Sunken Bell Tower, the Windmill of Nine Sails, the Bridge of Two
Lanterns, the Standing Stones of Aru, the Fogmarket of Brume, Whispering
Falls and the Lighthouse of the Lake — gather **12 ink shards**, lift the
fog-of-war cell by cell, and deliver the finished chart to the observatory.

## Play

Static files, no build step, no network: serve `game/` with any static HTTP
server (or run `node serve.ts`, then open http://localhost:8080) in desktop
Chrome.

- **WASD / arrows** — move · **Shift** — sprint (stamina) · **E** — chart a
  landmark, board/leave the cart or boat, deliver the chart
- **Space** — charting pulse (peels fog back) · **M** — your chart (parchment
  map with fog cells, landmarks, roads, river and lake) · **F** — lantern
- **Click** — pin a waypoint and follow the dotted route
- Roads make the cart fast; water is the boat's road; wading is slow.
  Weather turns (clear, breeze, rain, thick fog), day warms at dawn/dusk,
  NPCs gossip, deer wander, birds cross the vale.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `/output/dossier.json`
with `buildDossier` from the kit's unchanged `vendor/makefun-game.ts`.
Screenshots are real renders of the game's own code in headless Chrome
(`?shot=start|play|map|end`). MIT licensed — see `LICENSE`.
