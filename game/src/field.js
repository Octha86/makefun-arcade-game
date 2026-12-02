// The starfield and the particle bursts: background motion and feedback.
// Neither one affects play; both make the motion readable.

import { PALETTE } from './config.js';

// A field of stars in three depth layers, drifting down at different speeds.
export class Starfield {
  constructor(width, height, random) {
    this.width = width;
    this.height = height;
    this.stars = [];
    for (let i = 0; i < 130; i += 1) {
      const layer = i % 3;
      this.stars.push({
        x: random() * width,
        y: random() * height,
        size: layer === 0 ? 1 : layer === 1 ? 1.6 : 2.4,
        speed: 12 + layer * 22,
        twinkle: random() * Math.PI * 2,
      });
    }
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
  }

  update(dt) {
    for (const star of this.stars) {
      star.y += star.speed * dt;
      star.twinkle += dt * 2;
      if (star.y > this.height + 2) {
        star.y = -2;
        star.x = Math.random() * this.width;
      }
    }
  }

  draw(ctx) {
    for (const star of this.stars) {
      const alpha = 0.35 + 0.3 * Math.sin(star.twinkle);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = PALETTE.star;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }
}

// Short-lived sparks: shatter bursts, engine trails and pickup flashes.
export class Particles {
  constructor() {
    this.list = [];
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const power = speed * (0.3 + Math.random() * 0.7);
      this.list.push({
        x,
        y,
        vx: Math.cos(angle) * power,
        vy: Math.sin(angle) * power,
        life: 0.5 + Math.random() * 0.4,
        age: 0,
        size: 1.5 + Math.random() * 2.5,
        color,
      });
    }
  }

  trail(x, y, color) {
    this.list.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 30,
      vy: 60 + Math.random() * 40,
      life: 0.35,
      age: 0,
      size: 2,
      color,
    });
  }

  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 1.8 * dt;
      p.vy *= 1 - 1.8 * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(ctx) {
    for (const p of this.list) {
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
}

// A floating score popup: "+50", "RISK +125", "WAVE CLEAR +300".
export class Popups {
  constructor() {
    this.list = [];
  }

  add(x, y, text, color) {
    this.list.push({ x, y, text, color, age: 0, life: 1.1 });
  }

  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      p.y -= 42 * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(ctx) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of this.list) {
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }
}
