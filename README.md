# Nova Drift

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Octha86/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Octha86/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

Entry for make.fun's **"Make the best arcade game"** bounty.

## The game

Nova Drift is a neon asteroid harvest shooter. You fly the harvest ship
Kestrel through a falling asteroid belt: blast the rocks, catch the star
shards they spill, and mind the near miss — a rock that brushes past
without touching pays a risk bonus. Shards raise your score multiplier up
to x5. Every fifth wave is a shard storm. You have 3 lives; survive as
many waves as you can.

## How to play

- **Arrows or WASD** — fly the ship (or move the mouse and it follows)
- **Space or click** — fire (hold to keep firing)
- **P** — pause, **M** — mute, **R** — fly again after game over

Score is shown at the top, lives in the top-left corner, and the wave
number at the top right. The game-over screen shows your final score.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. The game is one self-contained page:
`game/index.html` plus its scripts under `game/src/`, no libraries, no
network requests, sounds synthesized with WebAudio.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` stages `game/` and `screenshots/` into the output directory and
writes `dossier.json` there with the vendored make.fun library.

## Layout

- `game/index.html` — the page shell and canvas
- `game/src/config.js` — tuning numbers and the seeded random generator
- `game/src/audio.js` — synthesized sound effects
- `game/src/input.js` — keyboard and mouse state
- `game/src/field.js` — starfield, particles and score popups
- `game/src/entities.js` — ship, bullets, asteroids and shards
- `game/src/waves.js` — the wave director
- `game/src/world.js` — the world state and one step of the run
- `game/src/render.js` — everything the eye sees
- `game/src/shots.js` — staged screenshot scenes (`?shot=start|play|wave|over`)
- `game/src/main.js` — the loop and the title, playing, paused and game-over states
- `screenshots/` — four real renders of the game
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `main.ts` — the entry point the grader runs
