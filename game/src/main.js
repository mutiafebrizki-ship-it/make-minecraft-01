// Bootstrap: canvas sizing, the fixed-step-ish loop, and the hook the
// screenshot pass waits on.

import { Game } from './game.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d', { alpha: false });
const params = new URLSearchParams(location.search);
const staged = params.has('shot');

// Temporary: surface a thrown error in the title so a headless run can see it.
window.addEventListener('error', (e) => {
  document.title = 'ERR: ' + e.message;
  window.__hollowturnError = e.message;
});

const input = new Input(canvas);
const sfx = new Sfx();
const game = new Game(sfx, input);
game.setView(canvas.width, canvas.height);
applyShot(game, params);

function resize() {
  if (staged) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(640, Math.round(window.innerWidth * dpr));
  const h = Math.max(360, Math.round(window.innerHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
    game.setView(w, h);
  }
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
let frames = 0;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;

  game.update(dt);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  game.draw(ctx);

  if (staged) {
    frames += 1;
    if (frames === 3) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__hollowturn = { game, input, sfx };
