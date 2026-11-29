// Renderer: the hollow drawn side-on — cold violet stone, amber Emberglass,
// teal Bloom, a black chasm, and the player's lamp.

import { VISIBLE_ROWS, VOID_TOP_ROWS, VOID_BOTTOM_ROWS, PALETTE } from './config.js';
import { B, BLOCKS } from './blocks.js';
import { hash2 } from './random.js';

export function tileSize(view) {
  return view.h / VISIBLE_ROWS;
}

export function screenFor(view, cam, tx, ty) {
  const t = tileSize(view);
  return {
    x: (tx - cam.x) * t + view.w / 2,
    y: (ty - cam.y) * t + view.h / 2,
    t,
  };
}

export function worldPointFromScreen(view, cam, sx, sy) {
  const t = tileSize(view);
  return {
    x: (sx - view.w / 2) / t + cam.x,
    y: (sy - view.h / 2) / t + cam.y,
  };
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (n & 255) + amount));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

export function drawBackground(ctx, view, cam, time, gdir) {
  const grad = ctx.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.34, PALETTE.skyMid);
  grad.addColorStop(0.68, PALETTE.skyLow);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);

  // Distant dust, parallaxed against the camera.
  const t = tileSize(view);
  const cols = Math.ceil(view.w / t) + 8;
  for (let i = 0; i < 90; i++) {
    const wx = ((i * 37.7 + cam.x * 0.22) % cols + cols) % cols;
    const wy = ((i * 61.3 + cam.y * 0.16) % (VISIBLE_ROWS + 6) + VISIBLE_ROWS + 6) % (VISIBLE_ROWS + 6);
    const x = wx * t - 4 * t;
    const y = wy * t - 3 * t;
    const a = 0.10 + 0.22 * hash2(i, 7, 91);
    ctx.fillStyle = `rgba(159,180,255,${a})`;
    const s = hash2(i, 3, 41) > 0.82 ? 2.4 : 1.3;
    ctx.fillRect(x, y, s, s);
  }

  // With gravity turned, motes stream the other way: an always-on cue.
  if (gdir < 0) {
    ctx.strokeStyle = 'rgba(127,230,255,0.10)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 14; i++) {
      const x = (i / 14) * view.w + 20 * Math.sin(time * 0.4 + i);
      const y = (view.h - ((time * 120 + i * 97) % (view.h + 160))) + 80;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 46);
      ctx.stroke();
    }
  }
}

export function drawWorld(ctx, view, cam, world, time) {
  const t = tileSize(view);
  const cols = Math.ceil(view.w / t) + 2;
  const x0 = Math.floor(cam.x - cols / 2);
  const x1 = Math.ceil(cam.x + cols / 2);
  const y0 = Math.max(0, Math.floor(cam.y - VISIBLE_ROWS / 2) - 1);
  const y1 = Math.min(world.h - 1, Math.ceil(cam.y + VISIBLE_ROWS / 2) + 1);

  // The two voids, drawn as bands so their danger reads before you fall in.
  const topBand = screenFor(view, cam, 0, 0);
  const bottomBand = screenFor(view, cam, 0, world.h - VOID_BOTTOM_ROWS);
  const topH = VOID_TOP_ROWS * t;
  const bottomH = VOID_BOTTOM_ROWS * t;

  ctx.save();
  const skyGrad = ctx.createLinearGradient(0, topBand.y, 0, topBand.y + topH * 2.4);
  skyGrad.addColorStop(0, 'rgba(94,140,255,0.30)');
  skyGrad.addColorStop(1, 'rgba(94,140,255,0)');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, topBand.y - t * 2, view.w, topH * 2.6);

  const gloomGrad = ctx.createLinearGradient(0, bottomBand.y + bottomH, 0, bottomBand.y - t * 1.6);
  gloomGrad.addColorStop(0, 'rgba(255,90,120,0.26)');
  gloomGrad.addColorStop(1, 'rgba(255,90,120,0)');
  ctx.fillStyle = gloomGrad;
  ctx.fillRect(0, bottomBand.y - t * 1.8, view.w, bottomH + t * 2.4);
  ctx.restore();

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const id = world.at(x, y);
      if (id === B.EMPTY) continue;
      const def = BLOCKS[id];
      const sx = (x - cam.x) * t + view.w / 2;
      const sy = (y - cam.y) * t + view.h / 2;
      const jitter = Math.floor((hash2(x, y, world.seed) - 0.5) * 16);

      if (id === B.SHARD) continue; // drawn in the glow pass, as a gem

      ctx.fillStyle = shade(def.base, jitter);
      ctx.fillRect(sx, sy, t + 0.6, t + 0.6);
      // Lit top lip, shaded underside: a chunky, readable voxel face.
      ctx.fillStyle = shade(def.light, jitter);
      ctx.fillRect(sx, sy, t + 0.6, Math.max(2, t * 0.16));
      ctx.fillStyle = shade(def.dark, jitter);
      ctx.fillRect(sx, sy + t - Math.max(2, t * 0.18), t + 0.6, Math.max(2, t * 0.18));
      if (hash2(x, y, world.seed + 5) > 0.86) {
        ctx.fillStyle = shade(def.dark, -6);
        ctx.fillRect(sx + t * 0.28, sy + t * 0.42, t * 0.22, t * 0.16);
      }
    }
  }

  // Glow pass: additive light from Emberglass, Bloom and Sunshards.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const id = world.at(x, y);
      if (id !== B.EMBER && id !== B.BLOOM && id !== B.SHARD) continue;
      const def = BLOCKS[id];
      const sx = (x - cam.x) * t + view.w / 2 + t / 2;
      const sy = (y - cam.y) * t + view.h / 2 + t / 2;
      const pulse = id === B.SHARD ? 1 + Math.sin(time * 3 + x) * 0.18 : 1 + Math.sin(time * 2 + x * 0.7) * 0.08;
      const r = t * (id === B.SHARD ? 1.5 : 1.05) * pulse;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      g.addColorStop(0, id === B.BLOOM ? 'rgba(79,227,208,0.55)' : id === B.SHARD ? 'rgba(255,209,102,0.95)' : 'rgba(255,179,71,0.5)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
      if (id === B.SHARD) {
        // A four-point glint so the objective is unmistakable at distance.
        ctx.fillStyle = 'rgba(255,243,196,0.95)';
        const s = t * 0.5 * pulse;
        ctx.beginPath();
        ctx.moveTo(sx, sy - s);
        ctx.lineTo(sx + s * 0.28, sy);
        ctx.lineTo(sx, sy + s);
        ctx.lineTo(sx - s * 0.28, sy);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(sx - s, sy);
        ctx.lineTo(sx, sy - s * 0.28);
        ctx.lineTo(sx + s, sy);
        ctx.lineTo(sx, sy + s * 0.28);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

export function drawBeacon(ctx, view, cam, game) {
  const { beacon } = game.world;
  const { x, y, t } = screenFor(view, cam, beacon.x, beacon.y);
  const ready = game.player.shards >= 3;
  const pulse = 0.6 + 0.4 * Math.sin(game.clock * 2.4);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const beam = ctx.createLinearGradient(x, y, x, y - view.h * 0.55);
  const c = ready ? '255,225,150' : '120,180,255';
  beam.addColorStop(0, `rgba(${c},${0.5 * pulse})`);
  beam.addColorStop(1, `rgba(${c},0)`);
  ctx.fillStyle = beam;
  ctx.fillRect(x - t * 0.55, y - view.h * 0.55, t * 1.1, view.h * 0.55);
  ctx.restore();

  // Plinth
  ctx.fillStyle = ready ? '#ffd166' : '#6f7fae';
  ctx.fillRect(x - t * 0.8, y - t * 0.55, t * 1.6, t * 0.55);
  ctx.fillStyle = ready ? '#fff3c4' : '#93a4d4';
  ctx.fillRect(x - t * 0.8, y - t * 0.55, t * 1.6, t * 0.16);

  // Shard sockets: filled as you bring them home.
  for (let i = 0; i < 3; i++) {
    const sx = x - t * 0.62 + i * t * 0.62;
    ctx.beginPath();
    ctx.arc(sx, y - t * 0.95, t * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = i < game.player.shards ? '#ffd166' : 'rgba(180,200,255,0.22)';
    ctx.fill();
  }
}

export function drawPlayer(ctx, view, cam, player, time) {
  const { x, y, t } = screenFor(view, cam, player.x, player.y);
  const w = player.w * t;
  const h = player.h * t;
  const cx = x + w / 2;
  const cy = y + h / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, player.gdir);

  // Lamp glow, so the diver is visible against any stone.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const lamp = ctx.createRadialGradient(0, 0, 0, 0, 0, t * 2.1);
  lamp.addColorStop(0, 'rgba(255,214,140,0.30)');
  lamp.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(-t * 2.1, -t * 2.1, t * 4.2, t * 4.2);
  ctx.restore();

  const bob = Math.sin(player.stepPhase) * t * 0.06;

  // Cloak
  ctx.fillStyle = '#d94865';
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, h * 0.5 + bob);
  ctx.quadraticCurveTo(-w * 0.55, h * 0.02, -w * 0.30, -h * 0.30);
  ctx.lineTo(w * 0.30, -h * 0.30);
  ctx.quadraticCurveTo(w * 0.55, h * 0.02, w * 0.42, h * 0.5 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a83350';
  ctx.fillRect(-w * 0.42, h * 0.36 + bob, w * 0.84, h * 0.12);

  // Boots
  ctx.fillStyle = '#241a33';
  const leg = Math.sin(player.stepPhase) * t * 0.08;
  ctx.fillRect(-w * 0.32, h * 0.46 + leg, w * 0.24, h * 0.14);
  ctx.fillRect(w * 0.08, h * 0.46 - leg, w * 0.24, h * 0.14);

  // Head and visor
  ctx.fillStyle = '#2b1e3a';
  ctx.beginPath();
  ctx.arc(0, -h * 0.33, w * 0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(0, -h * 0.33, w * 0.26, -0.4, Math.PI + 0.4);
  ctx.fill();

  // Pack
  ctx.fillStyle = '#6f7fae';
  ctx.fillRect(-w * 0.62, -h * 0.14, w * 0.22, h * 0.26);

  ctx.restore();

  if (player.flipFlash > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = t * (1.4 + (1 - player.flipFlash) * 2.2);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(160,240,255,${0.35 * player.flipFlash})`);
    g.addColorStop(1, 'rgba(160,240,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
  }
}

export function drawTarget(ctx, view, cam, game) {
  if (game.state !== 'play' || !game.target) return;
  const { x, y, t } = screenFor(view, cam, game.target.x, game.target.y);
  const ok = game.target.reachable;
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ok ? 'rgba(255,255,255,0.55)' : 'rgba(255,120,120,0.4)';
  ctx.strokeRect(x + 1, y + 1, t - 2, t - 2);
  if (ok && game.mine.progress > 0) {
    const p = Math.min(1, game.mine.progress);
    ctx.strokeStyle = 'rgba(255,225,150,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + t / 2, y + t / 2, t * 0.34, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(20,16,32,0.5)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI + p;
      ctx.beginPath();
      ctx.moveTo(x + t * 0.5 - Math.cos(a) * t * 0.3, y + t * 0.5 - Math.sin(a) * t * 0.3);
      ctx.lineTo(x + t * 0.5 + Math.cos(a) * t * 0.3, y + t * 0.5 + Math.sin(a) * t * 0.3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawParticles(ctx, view, cam, effects) {
  const t = tileSize(view);
  for (const p of effects.particles) {
    const sx = (p.x - cam.x) * t + view.w / 2;
    const sy = (p.y - cam.y) * t + view.h / 2;
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6));
    ctx.fillStyle = p.color;
    ctx.fillRect(sx - p.size / 2, sy - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  for (const r of effects.rings) {
    const sx = (r.x - cam.x) * t + view.w / 2;
    const sy = (r.y - cam.y) * t + view.h / 2;
    const k = 1 - r.life / 0.5;
    ctx.globalAlpha = Math.max(0, r.life * 1.4);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, t * (0.4 + k * 2.2), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawVignette(ctx, view) {
  const g = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.36, view.w / 2, view.h / 2, view.h * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(3,4,10,0.62)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, view.w, view.h);
}
