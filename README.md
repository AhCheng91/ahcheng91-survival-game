# EMBERFALL — Ash & Beacon

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/AhCheng91/ahcheng91-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/AhCheng91/ahcheng91-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberfall** — a hand-drawn 2D survival game that runs offline in a desktop browser. A hooded wanderer gathers wood, stone and berries by day, crafts an axe, a spear, torches, campfires and palisade walls, and rebuilds the broken stone beacon at the heart of the heath. When dusk falls the hollow wolves come out of the treeline, and the world shrinks to the reach of your fire. Keep the beacon burning for five dawns.

The game is plain static files under `game/`: no build step, no library, no network request. Every tree, creature, icon, particle and sound is made in code — canvas 2D for the world and WebAudio for the sound. `main.ts` is the hand-in program: it copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's `buildDossier`.

## Play it

```sh
node serve.ts --port 8080
# then open http://localhost:8080
```

WASD to move, Shift to sprint, mouse to aim, click to swing the tool, `E` to gather or feed the beacon, `Space` to roll, `B` to craft and build, `1`–`6` to pick an inventory slot.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=2se0v5jr&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
