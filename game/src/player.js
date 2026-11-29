// Player: a small diver in the hollow. Gravity has a sign, and flipping it is
// the whole twist — the same ledge is a floor or a ceiling depending on where
// Emberglass has left you.

import { GRAVITY, MAX_FALL, RUN_SPEED, ACCEL, AIR_ACCEL, JUMP_SPEED, COYOTE_TIME, SHARDS_TO_WIN } from './config.js';
import { B } from './blocks.js';

const EPS = 0.0015;

export class Player {
  constructor(world) {
    this.w = 0.62;
    this.h = 1.72;
    this.x = world.spawn.x - this.w / 2;
    this.y = world.spawn.y - this.h;
    this.vx = 0;
    this.vy = 0;
    this.gdir = 1; // +1 falls down, -1 falls up
    this.onGround = false;
    this.coyote = 0;
    this.charges = 1;
    this.shards = 0;
    this.inv = { [B.LOAM]: 24, [B.RIME]: 16, [B.BLOOM]: 0 };
    this.selected = B.LOAM;
    this.blocksPlaced = 0;
    this.flips = 0;
    this.flipFlash = 0;
    this.stepPhase = 0;
    this.dead = false;
    this.won = false;
    this.causeOfDeath = '';
  }

  get cx() {
    return this.x + this.w / 2;
  }

  get cy() {
    return this.y + this.h / 2;
  }

  hits(world) {
    const x0 = Math.floor(this.x + EPS);
    const x1 = Math.floor(this.x + this.w - EPS);
    const y0 = Math.floor(this.y + EPS);
    const y1 = Math.floor(this.y + this.h - EPS);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (world.solid(x, y)) return true;
      }
    }
    return false;
  }

  update(dt, world, input) {
    if (this.dead || this.won) return;

    this.flipFlash = Math.max(0, this.flipFlash - dt * 2.2);

    const axis = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const speed = this.onGround ? ACCEL : AIR_ACCEL;
    const target = axis * RUN_SPEED;
    if (axis !== 0) {
      this.vx += Math.sign(target - this.vx) * Math.min(Math.abs(target - this.vx), speed * dt);
    } else {
      this.vx -= Math.sign(this.vx) * Math.min(Math.abs(this.vx), (this.onGround ? 52 : 12) * dt);
    }

    if (this.onGround) this.coyote = COYOTE_TIME;
    else this.coyote = Math.max(0, this.coyote - dt);

    if (input.jumpQueued && this.coyote > 0) {
      this.vy = -JUMP_SPEED * this.gdir;
      this.coyote = 0;
      input.jumpQueued = false;
    }

    this.vy += GRAVITY * this.gdir * dt;
    this.vy = Math.max(-MAX_FALL, Math.min(MAX_FALL, this.vy));

    this.onGround = false;
    this.moveAndCollide(world, this.vx * dt, this.vy * dt);

    if (this.onGround && Math.abs(this.vx) > 0.2) this.stepPhase += dt * 9;

    const footY = this.gdir > 0 ? this.y + this.h : this.y;
    if (world.isVoid(Math.floor(this.cx), Math.floor(footY))) {
      this.die(this.gdir > 0 ? 'the Gloom' : 'the Sky');
    }
  }

  moveAndCollide(world, dx, dy) {
    const steps = Math.max(1, Math.ceil((Math.abs(dx) + Math.abs(dy)) / 0.18));
    for (let i = 0; i < steps; i++) {
      this.x += dx / steps;
      if (this.hits(world)) {
        // Nudge back out rather than sharing a tile with stone.
        for (let k = 0; k < 8 && this.hits(world); k++) this.x -= (dx / steps) / 8;
        this.vx = 0;
      }
      this.y += dy / steps;
      if (this.hits(world)) {
        for (let k = 0; k < 8 && this.hits(world); k++) this.y -= (dy / steps) / 8;
        if (Math.sign(dy) === this.gdir) this.onGround = true;
        this.vy = 0;
      }
    }
  }

  // Flipping gravity costs one Emberglass charge.
  flip(world, fx) {
    if (this.dead || this.won) return false;
    if (this.charges <= 0) {
      fx.toast('No Emberglass — mine the amber veins');
      return false;
    }
    this.charges -= 1;
    this.flips += 1;
    this.gdir *= -1;
    this.vy = 2.6 * this.gdir;
    this.flipFlash = 1;
    this.onGround = false;
    fx.burst(this.cx, this.cy, this.gdir > 0 ? '#7fe6ff' : '#ffb347', 26, 7);
    return true;
  }

  addCharge(n = 1) {
    this.charges += n;
  }

  collectShard() {
    this.shards += 1;
    return this.shards >= SHARDS_TO_WIN;
  }

  die(cause) {
    if (this.dead) return;
    this.dead = true;
    this.causeOfDeath = cause;
  }
}
