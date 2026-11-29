// Game: the controller that owns the run — states, mining, placing, gravity
// flips, the beacon, and the camera that follows it all.

import { REACH, PLACE_COOLDOWN, SHARDS_TO_WIN, VISIBLE_ROWS, TITLE_SEED } from './config.js';
import { B, BLOCKS } from './blocks.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Effects } from './effects.js';
import {
  drawBackground,
  drawWorld,
  drawBeacon,
  drawPlayer,
  drawTarget,
  drawParticles,
  drawVignette,
  worldPointFromScreen,
  tileSize,
} from './render.js';
import { drawHud, drawTitle, drawWin, drawDead } from './hud.js';

export class Game {
  constructor(sfx, input) {
    this.sfx = sfx;
    this.input = input;
    this.state = 'title';
    this.seed = TITLE_SEED;
    this.clock = 0;
    this.elapsed = 0;
    this.view = { w: 1280, h: 720 };
    this.cam = { x: 100, y: 90 };
    this.mine = { x: -1, y: -1, progress: 0 };
    this.target = null;
    this.placeTimer = 0;
    this.shake = 0;
    this.staged = false;
    this.startRun(TITLE_SEED, 'title');
  }

  startRun(seed, state = 'play') {
    this.seed = seed >>> 0;
    this.world = new World(this.seed);
    this.player = new Player(this.world);
    this.effects = new Effects();
    this.state = state;
    this.elapsed = 0;
    this.mine = { x: -1, y: -1, progress: 0 };
    this.target = null;
    this.placeTimer = 0;
    this.shake = 0;
    const t = tileSize(this.view);
    this.cam.x = this.player.cx;
    this.cam.y = this.player.cy;
    this._viewTile = t;
  }

  setView(w, h) {
    this.view.w = w;
    this.view.h = h;
  }

  clampCamera() {
    const t = tileSize(this.view);
    const halfW = this.view.w / (2 * t);
    const halfH = this.view.h / (2 * t);
    const loX = Math.min(halfW, this.world.w / 2);
    const hiX = Math.max(this.world.w - halfW, this.world.w / 2);
    this.cam.x = Math.max(loX, Math.min(hiX, this.cam.x));
    this.cam.y = Math.max(halfH, Math.min(this.world.h - halfH, this.cam.y));
  }

  tileUnderMouse() {
    const pt = worldPointFromScreen(this.view, this.cam, this.input.mouseX, this.input.mouseY);
    return { x: Math.floor(pt.x), y: Math.floor(pt.y), fx: pt.x, fy: pt.y };
  }

  withinReach(tile) {
    const dx = tile.x + 0.5 - this.player.cx;
    const dy = tile.y + 0.5 - this.player.cy;
    return dx * dx + dy * dy <= REACH * REACH;
  }

  update(dt) {
    this.clock += dt;
    const input = this.input;

    for (const action of input.takeActions()) {
      if (action.type !== 'key') continue;
      const k = action.key;
      if (k === 'enter' && this.state === 'title') {
        this.sfx.unlock();
        this.startRun(this.seed, 'play');
      } else if (k === 'f' || k === 'e') {
        if (this.state === 'play' && this.player.flip(this.world, this.effects)) {
          this.sfx.flip();
          this.effects.ring(this.player.cx, this.player.cy, '#7fe6ff');
          this.shake = 0.35;
          this.mine.progress = 0;
        }
      } else if (k >= '1' && k <= '3') {
        const slots = [B.LOAM, B.RIME, B.BLOOM];
        this.player.selected = slots[Number(k) - 1];
      } else if (k === 'r' && this.state !== 'title') {
        this.startRun(this.seed, 'play');
      }
    }

    if (this.state === 'title' && input.takeClick()) {
      this.sfx.unlock();
      this.startRun(this.seed, 'play');
    } else {
      input.takeClick();
    }

    this.effects.update(dt);
    this.shake = Math.max(0, this.shake - dt * 1.6);

    if (this.state === 'play') {
      this.elapsed += dt;
      this.player.update(dt, this.world, input);
      this.updateInteractions(dt);

      if (this.player.dead) {
        this.state = 'dead';
        this.sfx.die();
      } else {
        const dx = this.player.cx - this.world.beacon.x;
        const dy = this.player.cy - this.world.beacon.y;
        if (this.player.shards >= SHARDS_TO_WIN && dx * dx + dy * dy < 3.2) {
          this.state = 'win';
          this.sfx.win();
        }
      }
    }

    // Camera: follow the diver, leaning a little toward the pointer.
    if (this.world) {
      const pt = worldPointFromScreen(this.view, this.cam, this.input.mouseX, this.input.mouseY);
      const lead = this.state === 'play' ? 0.14 : 0.02;
      const targetX = this.player.cx + (pt.x - this.player.cx) * lead;
      const targetY = this.player.cy + (pt.y - this.player.cy) * lead;
      const k = this.state === 'play' ? 4.2 : 1.2;
      this.cam.x += (targetX - this.cam.x) * Math.min(1, dt * k);
      this.cam.y += (targetY - this.cam.y) * Math.min(1, dt * k);
      this.clampCamera();
    }
  }

  updateInteractions(dt) {
    const input = this.input;
    const player = this.player;
    this.placeTimer = Math.max(0, this.placeTimer - dt);

    const tile = this.tileUnderMouse();
    const reachable = this.withinReach(tile);
    const id = this.world.at(tile.x, tile.y);
    this.target = { x: tile.x, y: tile.y, reachable, id };

    if (this.mine.x !== tile.x || this.mine.y !== tile.y) {
      this.mine = { x: tile.x, y: tile.y, progress: 0 };
    }

    // Mine: hold the left button on a solid tile within reach.
    if (input.mouseDown && reachable && id !== B.EMPTY && BLOCKS[id]) {
      const hardness = BLOCKS[id].hardness;
      this.mine.progress += dt;
      if (Math.random() < dt * 22) {
        this.effects.burst(tile.x + 0.5, tile.y + 0.5, BLOCKS[id].light, 1, 3);
      }
      if (this.mine.progress >= hardness) {
        this.mine.progress = 0;
        this.breakBlock(tile.x, tile.y);
      }
    } else {
      this.mine.progress = 0;
    }

    // Place: hold the right button on an empty tile touching stone.
    if (input.rightDown && reachable && this.placeTimer <= 0) {
      this.tryPlace(tile.x, tile.y);
    }
  }

  breakBlock(x, y) {
    const id = this.world.at(x, y);
    if (id === B.EMPTY) return;
    const def = BLOCKS[id];

    if (id === B.SHARD) {
      const complete = this.player.collectShard();
      this.sfx.shard();
      this.effects.ring(x + 0.5, y + 0.5, '#ffd166');
      this.effects.burst(x + 0.5, y + 0.5, '#ffe9a8', 30, 8);
      this.effects.toast(complete ? 'Third sunshard — get it to the beacon' : `Sunshard ${this.player.shards} of ${SHARDS_TO_WIN}`);
      this.shake = 0.3;
    } else if (id === B.EMBER) {
      this.player.addCharge(1);
      this.sfx.mine(id);
      this.effects.burst(x + 0.5, y + 0.5, '#ffc46b', 16, 6);
      this.effects.ring(x + 0.5, y + 0.5, '#ffb347');
      this.effects.toast('Emberglass — one flip charge');
    } else {
      if (def.yields) this.player.inv[def.yields] = (this.player.inv[def.yields] ?? 0) + 1;
      this.sfx.mine(id);
      this.effects.burst(x + 0.5, y + 0.5, def.light, 12, 5);
    }

    this.world.put(x, y, B.EMPTY);
  }

  tryPlace(x, y) {
    const id = this.player.selected;
    if ((this.player.inv[id] ?? 0) <= 0) return false;
    if (this.world.at(x, y) !== B.EMPTY) return false;
    if (!this.withinReach({ x, y })) return false;

    // Needs a neighbour to build against.
    const supported =
      this.world.solid(x + 1, y) ||
      this.world.solid(x - 1, y) ||
      this.world.solid(x, y + 1) ||
      this.world.solid(x, y - 1);
    if (!supported) return false;

    // Never seal yourself inside a block.
    const p = this.player;
    const overlaps =
      x + 1 > p.x + 0.04 && x < p.x + p.w - 0.04 && y + 1 > p.y + 0.04 && y < p.y + p.h - 0.04;
    if (overlaps) return false;

    this.world.put(x, y, id);
    this.player.inv[id] -= 1;
    this.player.blocksPlaced += 1;
    this.placeTimer = PLACE_COOLDOWN;
    this.sfx.place();
    this.effects.burst(x + 0.5, y + 0.5, BLOCKS[id].light, 6, 3);
    return true;
  }

  draw(ctx) {
    const { view, cam } = this;
    const shakeX = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 14 : 0;
    const shakeY = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 14 : 0;
    const shaky = { x: cam.x + shakeX / tileSize(view), y: cam.y + shakeY / tileSize(view) };

    drawBackground(ctx, view, shaky, this.clock, this.player.gdir);
    drawWorld(ctx, view, shaky, this.world, this.clock);
    drawBeacon(ctx, view, shaky, this);
    drawTarget(ctx, view, shaky, this);
    drawParticles(ctx, view, shaky, this.effects);
    drawPlayer(ctx, view, shaky, this.player, this.clock);
    drawVignette(ctx, view);

    if (this.state === 'title') drawTitle(ctx, view, this);
    else {
      drawHud(ctx, view, this);
      if (this.state === 'win') drawWin(ctx, view, this);
      if (this.state === 'dead') drawDead(ctx, view, this);
    }
  }
}

export { VISIBLE_ROWS };
