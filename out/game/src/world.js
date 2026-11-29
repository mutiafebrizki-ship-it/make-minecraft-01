// World: two stone realms hanging around one chasm, the void above and below,
// Emberglass veins to mine, Bloom on exposed faces, floating islands, and three
// Sunshards hidden far apart. Pure generation plus tile queries; no rendering.

import { WORLD_W, WORLD_H, VOID_TOP_ROWS, VOID_BOTTOM_ROWS, SHARDS_TO_WIN } from './config.js';
import { B, isSolidId } from './blocks.js';
import { mulberry32, hash2 } from './random.js';

export class World {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.w = WORLD_W;
    this.h = WORLD_H;
    this.tiles = new Uint8Array(this.w * this.h);
    this.overBottom = new Int16Array(this.w);
    this.underTop = new Int16Array(this.w);
    this.islands = [];
    this.shardTiles = [];
    this.spawn = { x: 44.5, y: 90 };
    this.beacon = { x: 44.5, y: 91 };
    this.generate();
  }

  at(x, y) {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return B.EMPTY;
    return this.tiles[y * this.w + x];
  }

  put(x, y, id) {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return;
    this.tiles[y * this.w + x] = id;
  }

  solid(x, y) {
    return isSolidId(this.at(x, y));
  }

  // Open void at the very top and bottom of the world.
  isVoid(x, y) {
    if (x < 0 || x >= this.w) return true;
    return y < VOID_TOP_ROWS || y >= this.h - VOID_BOTTOM_ROWS;
  }

  stoneFor(x, y) {
    return hash2(x >> 1, y >> 1, this.seed) > 0.72 ? B.LOAM : B.RIME;
  }

  generate() {
    const rnd = mulberry32(this.seed);
    const { w, h } = this;

    // Two undulating realm edges, mirrored around the chasm.
    for (let x = 0; x < w; x++) {
      this.overBottom[x] = Math.round(23 + 3.2 * Math.sin(x * 0.055 + 0.7) + 2.1 * Math.sin(x * 0.17 + 2.3));
      this.underTop[x] = Math.round(h - 27 + 3.4 * Math.sin(x * 0.048 + 2.4) + 1.9 * Math.sin(x * 0.21 + 0.4));
    }

    for (let x = 0; x < w; x++) {
      for (let y = VOID_TOP_ROWS; y <= this.overBottom[x]; y++) this.put(x, y, this.stoneFor(x, y));
      for (let y = this.underTop[x]; y < h - VOID_BOTTOM_ROWS; y++) this.put(x, y, this.stoneFor(x, y));
    }

    // Solid side walls so the hollow has an edge you cannot walk off.
    for (let y = VOID_TOP_ROWS; y < h - VOID_BOTTOM_ROWS; y++) {
      this.put(0, y, B.RIME);
      this.put(1, y, B.RIME);
      this.put(w - 2, y, B.RIME);
      this.put(w - 1, y, B.RIME);
    }

    // Worms carve the cave networks through both realms.
    for (let i = 0; i < 30; i++) {
      const inOver = i % 2 === 0;
      const x = 4 + Math.floor(rnd() * (w - 8));
      const y = inOver
        ? VOID_TOP_ROWS + 2 + Math.floor(rnd() * Math.max(1, this.overBottom[x] - VOID_TOP_ROWS - 3))
        : this.underTop[x] + 2 + Math.floor(rnd() * Math.max(1, h - VOID_BOTTOM_ROWS - this.underTop[x] - 3));
      this.carveWorm(rnd, x, y, 26 + Math.floor(rnd() * 46), 1.1 + rnd() * 1.3);
    }

    // Three mined-through shafts in each realm: the hazard that makes a fall
    // into the sky or the gloom possible.
    for (let i = 0; i < 3; i++) {
      const x = 14 + Math.floor(rnd() * (w - 30));
      const width = 1 + (rnd() < 0.5 ? 1 : 0);
      for (let k = 0; k < width; k++) {
        for (let y = VOID_TOP_ROWS; y <= this.overBottom[x + k]; y++) this.put(x + k, y, B.EMPTY);
      }
      const x2 = 14 + Math.floor(rnd() * (w - 30));
      for (let k = 0; k < width; k++) {
        for (let y = this.underTop[x2 + k]; y < h - VOID_BOTTOM_ROWS; y++) this.put(x2 + k, y, B.EMPTY);
      }
    }

    // Floating islands out in the chasm.
    for (let i = 0; i < 7; i++) {
      const cx = 12 + Math.floor(rnd() * (w - 24));
      const room = this.underTop[cx] - this.overBottom[cx] - 14;
      if (room < 5) continue;
      const cy = this.overBottom[cx] + 7 + Math.floor(rnd() * room);
      const r = 2.6 + rnd() * 2.8;
      for (let y = Math.floor(cy - r); y <= cy + r; y++) {
        for (let x = Math.floor(cx - r); x <= cx + r; x++) {
          const d = ((x - cx) * (x - cx)) / (r * r) + ((y - cy) * (y - cy)) / (r * 0.58 * (r * 0.58));
          if (d <= 1) this.put(x, y, hash2(x, y, this.seed) > 0.74 ? B.LOAM : B.RIME);
        }
      }
      if (rnd() < 0.7) this.put(cx, Math.round(cy), B.EMBER);
      this.islands.push({ x: cx, y: cy, r });
    }

    // Emberglass: the mineral gravity runs on.
    for (let i = 0; i < 130; i++) {
      let x = 3 + Math.floor(rnd() * (w - 6));
      let y = 3 + Math.floor(rnd() * (h - 6));
      if (!this.solid(x, y)) continue;
      const len = 2 + Math.floor(rnd() * 5);
      for (let k = 0; k < len; k++) {
        if (!this.solid(x, y)) break;
        this.put(x, y, B.EMBER);
        x += Math.floor(rnd() * 3) - 1;
        y += Math.floor(rnd() * 3) - 1;
      }
    }

    // Bloom grows on exposed faces, so the hollow reads at a glance.
    for (let x = 2; x < w - 2; x++) {
      const yb = this.overBottom[x];
      const bottom = this.at(x, yb);
      if ((bottom === B.RIME || bottom === B.LOAM) && this.at(x, yb + 1) === B.EMPTY && rnd() < 0.18) {
        this.put(x, yb, B.BLOOM);
      }
      const yt = this.underTop[x];
      const top = this.at(x, yt);
      if ((top === B.RIME || top === B.LOAM) && this.at(x, yt - 1) === B.EMPTY && rnd() < 0.18) {
        this.put(x, yt, B.BLOOM);
      }
    }

    // A cleared shelf around the beacon so the start is readable.
    const spawnX = 40 + Math.floor(rnd() * 16);
    const surface = this.underTop[spawnX];
    for (let x = spawnX - 4; x <= spawnX + 3; x++) {
      for (let y = surface - 6; y <= surface - 1; y++) this.put(x, y, B.EMPTY);
    }
    this.spawn = { x: spawnX + 0.5, y: surface - 1.9 };
    this.beacon = { x: spawnX + 0.5, y: surface - 1 };

    // Three Sunshards, far apart: deep under, high over, out on an island.
    const deep = this.findPocket(rnd, h - 17, h - 6, 2);
    if (deep) this.placeShard(deep.x, deep.y);
    const high = this.findPocket(rnd, 5, 15, 2);
    if (high) this.placeShard(high.x, high.y);
    const island = this.islands.slice().sort((a, b) => b.r - a.r)[0];
    if (island) {
      const sx = Math.round(island.x);
      const sy = Math.round(island.y - island.r * 0.5);
      this.put(sx, sy, B.SHARD);
      this.shardTiles.push({ x: sx, y: sy });
    }
    // Should generation have been unlucky, top the count up where it is safe.
    let guard = 0;
    while (this.shardTiles.length < SHARDS_TO_WIN && guard++ < 500) {
      const p = this.findPocket(rnd, 8, h - 8, 1);
      if (p) this.placeShard(p.x, p.y);
    }
  }

  placeShard(x, y) {
    this.put(x, y, B.SHARD);
    this.shardTiles.push({ x, y });
  }

  findPocket(rnd, minY, maxY, needSolid) {
    for (let tries = 0; tries < 3000; tries++) {
      const x = 4 + Math.floor(rnd() * (this.w - 8));
      const y = minY + Math.floor(rnd() * Math.max(1, maxY - minY));
      if (this.at(x, y) !== B.EMPTY) continue;
      let solid = 0;
      if (this.solid(x + 1, y)) solid++;
      if (this.solid(x - 1, y)) solid++;
      if (this.solid(x, y + 1)) solid++;
      if (this.solid(x, y - 1)) solid++;
      if (solid >= needSolid) return { x, y };
    }
    return null;
  }

  carveWorm(rnd, x, y, length, radius) {
    let angle = rnd() * Math.PI * 2;
    for (let i = 0; i < length; i++) {
      this.carveCircle(x, y, radius * (0.7 + 0.5 * rnd()));
      angle += (rnd() - 0.5) * 0.9;
      x += Math.cos(angle) * 1.3;
      y += Math.sin(angle) * 1.3;
      if (x < 3 || x > this.w - 4 || y < 3 || y > this.h - 4) return;
    }
  }

  carveCircle(cx, cy, r) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) {
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) this.put(x, y, B.EMPTY);
      }
    }
  }
}
