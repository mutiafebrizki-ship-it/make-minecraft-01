// HUD and screens: the shard goal, Emberglass charges, gravity state, hotbar,
// time, title card, and the two endings.

import { SHARDS_TO_WIN, PALETTE } from './config.js';
import { B, BLOCKS } from './blocks.js';
import { tileSize } from './render.js';

const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
const DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function panel(ctx, x, y, w, h, alpha = 0.62) {
  ctx.fillStyle = `rgba(8,10,22,${alpha})`;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(160,180,255,0.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function label(ctx, text, x, y, color = PALETTE.dim, size = 12) {
  ctx.font = `600 ${size}px ${MONO}`;
  ctx.fillStyle = color;
  ctx.fillText(text.toUpperCase(), x, y);
}

function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function shardIcon(ctx, x, y, r, filled) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.62, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * 0.62, y);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    ctx.strokeStyle = '#fff3c4';
  } else {
    ctx.fillStyle = 'rgba(150,170,220,0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,170,220,0.45)';
  }
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawHud(ctx, view, game) {
  const p = game.player;
  const t = tileSize(view);

  // Objective, top centre.
  const objective = p.shards >= SHARDS_TO_WIN
    ? 'All three Sunshards — return to the beacon'
    : `Recover ${SHARDS_TO_WIN} Sunshards, then return to the beacon`;
  ctx.font = `600 13px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = p.shards >= SHARDS_TO_WIN ? '#ffe9a8' : 'rgba(220,228,255,0.72)';
  ctx.fillText(objective.toUpperCase(), view.w / 2, 34);
  ctx.textAlign = 'left';

  // Sunshards.
  panel(ctx, 24, 24, 176, 60);
  label(ctx, 'Sunshards', 38, 46);
  for (let i = 0; i < SHARDS_TO_WIN; i++) shardIcon(ctx, 52 + i * 34, 66, 11, i < p.shards);

  // Clock and build tally.
  panel(ctx, view.w - 200, 24, 176, 60);
  label(ctx, 'Time', view.w - 186, 46);
  ctx.font = `700 20px ${MONO}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(fmtTime(game.elapsed), view.w - 186, 72);
  label(ctx, `${p.blocksPlaced} placed`, view.w - 78, 72, PALETTE.dim, 11);

  // Emberglass charges and gravity state, in two well-separated columns.
  panel(ctx, 24, view.h - 96, 300, 68);
  label(ctx, 'Emberglass', 38, view.h - 74);
  ctx.font = `700 18px ${MONO}`;
  ctx.fillStyle = p.charges > 0 ? '#ffc46b' : 'rgba(255,196,107,0.35)';
  ctx.fillText(`\u25C6 ${p.charges}`, 38, view.h - 46);
  label(ctx, 'Gravity', 190, view.h - 74);
  ctx.fillStyle = p.gdir > 0 ? '#9fb4ff' : '#7fe6ff';
  ctx.font = `700 18px ${MONO}`;
  ctx.fillText(p.gdir > 0 ? 'DOWN \u2193' : 'UP \u2191', 190, view.h - 46);
  label(ctx, 'F', 282, view.h - 44, 'rgba(200,210,240,0.5)', 11);

  // Hotbar.
  const slots = [B.LOAM, B.RIME, B.BLOOM];
  const slotW = 96;
  const slotH = 64;
  const totalW = slots.length * slotW + (slots.length - 1) * 10;
  const hx = view.w / 2 - totalW / 2;
  const hy = view.h - slotH - 22;
  slots.forEach((id, i) => {
    const x = hx + i * (slotW + 10);
    const selected = p.selected === id;
    panel(ctx, x, hy, slotW, slotH, selected ? 0.8 : 0.55);
    if (selected) {
      ctx.strokeStyle = 'rgba(255,225,150,0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, hy + 1, slotW - 2, slotH - 2);
    }
    const def = BLOCKS[id];
    ctx.fillStyle = def.base;
    ctx.fillRect(x + 10, hy + 10, 26, 26);
    ctx.fillStyle = def.light;
    ctx.fillRect(x + 10, hy + 10, 26, 5);
    ctx.font = `600 12px ${MONO}`;
    ctx.fillStyle = 'rgba(220,228,255,0.8)';
    ctx.fillText(def.name, x + 44, hy + 26);
    ctx.font = `700 16px ${MONO}`;
    ctx.fillStyle = PALETTE.ink;
    const count = p.inv[id] ?? 0;
    ctx.fillText(`${count}`, x + 44, hy + 48);
    label(ctx, `${i + 1}`, x + 10, hy + 56, 'rgba(200,210,240,0.55)', 10);
  });

  // Toasts, just above the hotbar.
  ctx.textAlign = 'center';
  game.effects.toasts.forEach((toast, i) => {
    const alpha = Math.min(1, toast.life);
    ctx.font = `600 13px ${MONO}`;
    ctx.fillStyle = `rgba(255,233,168,${alpha})`;
    ctx.fillText(toast.text.toUpperCase(), view.w / 2, hy - 26 - i * 20);
  });
  ctx.textAlign = 'left';

  // Crosshair at the pointer, in play only.
  if (game.state === 'play') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(game.input.mouseX, game.input.mouseY, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawTitle(ctx, view, game) {
  ctx.fillStyle = 'rgba(6,8,18,0.60)';
  ctx.fillRect(0, 0, view.w, view.h);

  const cx = view.w / 2;
  let y = view.h * 0.30;

  ctx.textAlign = 'center';
  ctx.save();
  if ('letterSpacing' in ctx) ctx.letterSpacing = '14px';
  ctx.font = `800 ${Math.round(view.h * 0.115)}px ${DISPLAY}`;
  ctx.fillStyle = '#f3f1ff';
  ctx.shadowColor = 'rgba(127,230,255,0.55)';
  ctx.shadowBlur = 34;
  ctx.fillText('HOLLOWTURN', cx, y);
  ctx.restore();

  y += 46;
  ctx.font = `500 19px ${MONO}`;
  ctx.fillStyle = 'rgba(220,228,255,0.86)';
  ctx.fillText('Gravity is a mineral. Mine it, and the world turns over.', cx, y);

  y += 26;
  ctx.font = `500 15px ${MONO}`;
  ctx.fillStyle = 'rgba(160,180,220,0.72)';
  ctx.fillText('Two realms hang over a black chasm. Three Sunshards are lost in it.', cx, y);

  // Controls card
  const cw = 560;
  const ch = 132;
  const cxp = cx - cw / 2;
  const cyp = y + 30;
  panel(ctx, cxp, cyp, cw, ch, 0.5);
  const rows = [
    ['A / D  or  \u2190 \u2192', 'move'],
    ['SPACE', 'jump (in the direction gravity pulls)'],
    ['F  or  E', 'flip gravity \u00b7 costs 1 Emberglass'],
    ['MOUSE', 'hold left to mine \u00b7 right to place \u00b7 1-3 pick block'],
  ];
  ctx.font = `600 13px ${MONO}`;
  rows.forEach((row, i) => {
    const ry = cyp + 30 + i * 26;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(row[0], cxp + 24, ry);
    ctx.fillStyle = 'rgba(220,228,255,0.75)';
    ctx.fillText(row[1], cxp + 208, ry);
  });
  ctx.textAlign = 'center';

  const pulse = 0.55 + 0.45 * Math.sin(game.clock * 2.6);
  ctx.font = `700 16px ${MONO}`;
  ctx.fillStyle = `rgba(255,233,168,${pulse})`;
  ctx.fillText('CLICK  OR  PRESS ENTER  TO DESCEND', cx, cyp + ch + 52);

  ctx.font = `500 12px ${MONO}`;
  ctx.fillStyle = 'rgba(150,165,200,0.55)';
  ctx.fillText(`SEED ${game.seed}  \u00b7  A MINED WORLD, NEVER A COPIED ONE`, cx, view.h - 34);
  ctx.textAlign = 'left';
}

export function drawWin(ctx, view, game) {
  ctx.fillStyle = 'rgba(8,10,24,0.74)';
  ctx.fillRect(0, 0, view.w, view.h);
  const cw = 560;
  const ch = 300;
  const x = view.w / 2 - cw / 2;
  const y = view.h / 2 - ch / 2;
  panel(ctx, x, y, cw, ch, 0.85);
  ctx.textAlign = 'center';

  ctx.font = `800 40px ${DISPLAY}`;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('THE BEACON BURNS', view.w / 2, y + 78);
  ctx.font = `500 15px ${MONO}`;
  ctx.fillStyle = 'rgba(220,228,255,0.8)';
  ctx.fillText('Three Sunshards carried home. The hollow turns with you.', view.w / 2, y + 112);

  const stats = [
    ['Time', fmtTime(game.elapsed)],
    ['Blocks placed', `${game.player.blocksPlaced}`],
    ['Gravity flips', `${game.player.flips}`],
  ];
  stats.forEach((s, i) => {
    const sy = y + 168 + i * 30;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(160,180,220,0.8)';
    ctx.font = `600 14px ${MONO}`;
    ctx.fillText(s[0].toUpperCase(), view.w / 2 - 150, sy);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 18px ${MONO}`;
    ctx.fillText(s[1], view.w / 2 + 150, sy);
  });

  ctx.textAlign = 'center';
  const pulse = 0.55 + 0.45 * Math.sin(game.clock * 2.6);
  ctx.font = `700 15px ${MONO}`;
  ctx.fillStyle = `rgba(255,233,168,${pulse})`;
  ctx.fillText('PRESS R TO DESCEND AGAIN', view.w / 2, y + ch - 26);
  ctx.textAlign = 'left';
}

export function drawDead(ctx, view, game) {
  ctx.fillStyle = 'rgba(14,6,14,0.76)';
  ctx.fillRect(0, 0, view.w, view.h);
  const cw = 560;
  const ch = 262;
  const x = view.w / 2 - cw / 2;
  const y = view.h / 2 - ch / 2;
  panel(ctx, x, y, cw, ch, 0.85);
  ctx.textAlign = 'center';

  ctx.font = `800 38px ${DISPLAY}`;
  ctx.fillStyle = '#ff8fa3';
  ctx.fillText('THE HOLLOW KEPT YOU', view.w / 2, y + 74);
  ctx.font = `500 15px ${MONO}`;
  ctx.fillStyle = 'rgba(220,228,255,0.8)';
  ctx.fillText(`${game.player.causeOfDeath} took you. Mind the open shafts.`, view.w / 2, y + 108);

  ctx.font = `700 16px ${MONO}`;
  ctx.fillStyle = 'rgba(200,212,255,0.9)';
  ctx.fillText(`${game.player.shards} / ${SHARDS_TO_WIN} sunshards  \u00b7  ${fmtTime(game.elapsed)}  \u00b7  ${game.player.blocksPlaced} placed`, view.w / 2, y + 156);

  const pulse = 0.55 + 0.45 * Math.sin(game.clock * 2.6);
  ctx.font = `700 15px ${MONO}`;
  ctx.fillStyle = `rgba(255,233,168,${pulse})`;
  ctx.fillText('PRESS R TO TRY AGAIN', view.w / 2, y + ch - 34);
  ctx.textAlign = 'left';
}
