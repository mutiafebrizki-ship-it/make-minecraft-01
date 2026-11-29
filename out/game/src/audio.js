// Sound: every effect is synthesised on the spot with WebAudio, so the game
// ships no audio files and makes no network request.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) {
      this.enabled = false;
      return;
    }
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.22;
    this.master.connect(this.ctx.destination);
  }

  tone({ freq = 320, to = null, dur = 0.12, type = 'square', gain = 0.4, delay = 0 }) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise({ dur = 0.12, gain = 0.3, filter = 900 }) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const frames = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = filter;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start();
  }

  mine(id) {
    if (id === 3) this.tone({ freq: 720, to: 380, dur: 0.18, type: 'triangle', gain: 0.32 });
    else if (id === 4) this.tone({ freq: 980, to: 1320, dur: 0.14, type: 'sine', gain: 0.3 });
    else this.noise({ dur: 0.1, gain: 0.22, filter: 620 + Math.random() * 400 });
  }

  place() {
    this.tone({ freq: 180, to: 120, dur: 0.1, type: 'square', gain: 0.24 });
    this.noise({ dur: 0.05, gain: 0.1, filter: 400 });
  }

  flip() {
    this.tone({ freq: 260, to: 900, dur: 0.22, type: 'sawtooth', gain: 0.22 });
    this.tone({ freq: 520, to: 180, dur: 0.3, type: 'sine', gain: 0.16, delay: 0.04 });
  }

  shard() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone({ freq: f, dur: 0.24, type: 'triangle', gain: 0.24, delay: i * 0.07 }));
  }

  win() {
    [392, 523, 659, 784, 1046].forEach((f, i) => this.tone({ freq: f, dur: 0.5, type: 'triangle', gain: 0.22, delay: i * 0.12 }));
  }

  die() {
    this.tone({ freq: 320, to: 48, dur: 0.7, type: 'sawtooth', gain: 0.26 });
    this.noise({ dur: 0.5, gain: 0.16, filter: 240 });
  }
}
