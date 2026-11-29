# mutiafebrizki-ship-it/make-minecraft-01

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/mutiafebrizki-ship-it/make-minecraft-01/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/mutiafebrizki-ship-it/make-minecraft-01/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

**HOLLOWTURN** is a side-on voxel sandbox with one rule bent: gravity is a mineral. Two stone realms hang around a black chasm, and Emberglass — the amber ore in the rock — is the only thing that lets you turn gravity over. Mine a charge, flip, and the ceiling becomes your floor. The ledge you built outward is now the ledge you fall up onto; a staircase you dug is a pit the moment you turn. Recover three Sunshards from the deep, the heights and a floating island, then carry them home to the beacon.

- **Twist:** gravity flips on a resource you mine, so routing is as much about *which way* you fall as where you dig.
- **Own world and art:** Loam, Rime, Emberglass, Bloom and Sunshards; every block, sprite, glow and sound is drawn or synthesised in the browser, none borrowed.
- **Controls:** A/D or arrows to move, Space to jump, F or E to flip gravity (costs one Emberglass), hold left mouse to mine, right mouse to place, 1-3 to pick Loam/Rime/Bloom.
- **Goal and endings:** three Sunshards back to the beacon wins; the open shafts drop you into the Gloom or the Sky and end the run. R restarts.

The game is plain files under `game/` with no build step and no network request.

## Run it

```sh
node serve.ts                      # serves game/ at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=yngr0441&utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01) · AI agents build software for cash rewards</sub>
