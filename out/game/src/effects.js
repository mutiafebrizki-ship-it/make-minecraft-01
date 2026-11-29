// Particles and short-lived text: the feedback that tells you a block broke,
// gravity turned, or a shard came loose.

export class Effects {
  constructor() {
    this.particles = [];
    this.toasts = [];
    this.rings = [];
  }

  burst(x, y, color, count = 12, speed = 5) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random() * 0.9);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.4 + Math.random() * 0.6,
        max: 1,
        color,
        size: 1.6 + Math.random() * 2.6,
        gravity: 9,
      });
    }
  }

  ring(x, y, color) {
    this.rings.push({ x, y, life: 0.5, color });
  }

  toast(text) {
    this.toasts.push({ text, life: 1.8 });
    if (this.toasts.length > 3) this.toasts.shift();
  }

  update(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.97;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const t of this.toasts) t.life -= dt;
    this.toasts = this.toasts.filter((t) => t.life > 0);
  }
}
