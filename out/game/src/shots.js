// Screenshot staging: ?shot=title|flip|build|win&seed=N sets up one exact
// moment of the game so each screenshot is a real render of a scene the game
// can actually be in.

import { TITLE_SEED } from './config.js';
import { B } from './blocks.js';

// A column of the ceiling island with open air beneath it.
function ceilingColumn(world, fromX) {
  for (let i = 0; i < world.w - 8; i++) {
    const x = 4 + ((fromX + i) % (world.w - 8));
    const yb = world.overBottom[x];
    if (world.solid(x, yb) && !world.solid(x, yb + 1) && !world.solid(x, yb + 2) && !world.solid(x, yb + 3)) {
      return { x, y: yb };
    }
  }
  return { x: 40, y: 22 };
}

export function applyShot(game, params) {
  const shot = params.get('shot');
  if (!shot) return false;

  document.body.classList.add('staged');
  game.staged = true;
  const seed = Number(params.get('seed') || TITLE_SEED);

  if (shot === 'title') {
    game.startRun(seed, 'title');
    const w = game.world;
    game.cam.x = w.beacon.x + 4;
    game.cam.y = w.beacon.y - 9;
    game.clampCamera();
    return true;
  }

  game.startRun(seed, 'play');
  const world = game.world;
  const player = game.player;

  if (shot === 'flip') {
    const col = ceilingColumn(world, 58);
    player.x = col.x + 0.5 - player.w / 2;
    player.y = col.y + 1.02;
    player.gdir = -1;
    player.onGround = true;
    player.charges = 3;
    player.shards = 1;
    player.flips = 2;
    player.flipFlash = 0.9;
    game.elapsed = 64;
    game.effects.burst(player.cx, player.cy, '#7fe6ff', 28, 7);
    game.effects.ring(player.cx, player.cy, '#7fe6ff');
    game.effects.toast('Gravity flipped — the ceiling is your floor now');
    game.cam.x = player.cx + 1;
    game.cam.y = player.cy + 4.5;
    game.clampCamera();
    return true;
  }

  if (shot === 'build') {
    const island = world.islands.slice().sort((a, b) => b.r - a.r)[0] || { x: 104, y: 56, r: 5 };
    const deck = Math.round(island.y - island.r * 0.58);
    const bx = island.x + 2;

    // A plank bridge struck out from the island, then a raised watchtower.
    for (let k = 0; k < 13; k++) {
      const x = bx + k;
      const y = k >= 8 ? deck - 1 : deck;
      if (world.at(x, y) === B.EMPTY) world.put(x, y, B.LOAM);
      if (k % 4 === 2 && world.at(x, y - 2) === B.EMPTY) world.put(x, y - 2, B.BLOOM);
    }
    for (let k = 0; k < 3; k++) world.put(bx + 12, deck - 2 - k, B.RIME);
    world.put(bx + 11, deck - 3, B.EMBER);

    player.x = bx + 2.5;
    player.y = deck - player.h;
    player.vy = 0;
    player.gdir = 1;
    player.onGround = true;
    player.charges = 2;
    player.shards = 2;
    player.blocksPlaced = 19;
    game.elapsed = 132;
    game.effects.burst(player.cx + 1.4, player.cy - 0.6, '#75577e', 10, 3);
    game.effects.toast('Build out over the chasm before you turn gravity');
    game.cam.x = player.cx + 3.2;
    game.cam.y = player.cy + 3.4;
    game.clampCamera();
    return true;
  }

  if (shot === 'win') {
    player.shards = 3;
    player.blocksPlaced = 34;
    player.flips = 6;
    player.x = world.beacon.x - player.w / 2;
    player.y = world.beacon.y - player.h;
    player.vy = 0;
    player.onGround = true;
    game.elapsed = 187;
    game.state = 'win';
    game.cam.x = world.beacon.x;
    game.cam.y = world.beacon.y - 8.5;
    game.clampCamera();
    return true;
  }

  return false;
}
