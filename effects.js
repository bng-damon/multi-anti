/* =========================================================
   effects.js — Canvas Battle VFX (Projectiles, Debris,
   Shield Rings, Shield Shatter & Victory Confetti)
   ========================================================= */

class BattleEffects {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.rings = [];
    this.projectile = null;
    this.running = false;
    this.rafId = null;

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _startLoop() {
    if (this.running) return;
    this.running = true;
    const tick = (now) => {
      this._update(now);
      this._draw();
      if (this.projectile || this.particles.length > 0 || this.rings.length > 0) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.running = false;
        this.ctx.clearRect(0, 0, this.width, this.height);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  clear() {
    this.projectile = null;
    this.particles = [];
    this.rings = [];
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  // Launch parabolic cannonball from (startX, startY) to (endX, endY)
  fireCannonball({ startX, startY, endX, endY, isPowerUp, team, onImpact }) {
    this.resize();
    const duration = isPowerUp ? 520 : 480;
    const arcHeight = Math.min(this.height * 0.48, isPowerUp ? 125 : 105);

    // Muzzle flash burst
    this._spawnBurst(startX, startY, isPowerUp ? 22 : 12, isPowerUp ? ['#fde047', '#f97316', '#ffffff'] : ['#e2e8f0', '#fbbf24', '#94a3b8'], 4.5);

    this.projectile = {
      startX,
      startY,
      endX,
      endY,
      arcHeight,
      isPowerUp,
      team,
      startTime: performance.now(),
      duration,
      x: startX,
      y: startY,
      onImpact,
    };
    this._startLoop();
  }

  spawnExplosion(x, y, colorHex, intensity = 1) {
    const count = Math.round(24 * intensity);
    const colors = [colorHex, '#fde047', '#fb923c', '#ffffff', '#ef4444'];
    this._spawnBurst(x, y, count, colors, 6.2 * Math.sqrt(intensity), true);
    this.rings.push({
      x,
      y,
      r: 8,
      maxR: 62 * intensity,
      alpha: 1,
      color: intensity > 1.2 ? '#f97316' : '#fde047',
      lineWidth: intensity > 1.2 ? 7 : 5,
    });
    this._startLoop();
  }

  spawnShieldBounce(x, y) {
    this._spawnBurst(x, y, 20, ['#67e8f9', '#38bdf8', '#ffffff', '#fde047'], 5.2, false);
    this.rings.push({
      x,
      y,
      r: 12,
      maxR: 72,
      alpha: 1,
      color: '#22d3ee',
      lineWidth: 6,
    });
    this._startLoop();
  }

  spawnShieldShatter(x, y) {
    this._spawnBurst(x, y, 36, ['#67e8f9', '#a5f3fc', '#fde047', '#f97316', '#ffffff'], 7.8, true);
    this.rings.push({
      x,
      y,
      r: 14,
      maxR: 96,
      alpha: 1,
      color: '#fde047',
      lineWidth: 8,
    });
    this._startLoop();
  }

  _spawnBurst(x, y, count, colors, speed, squareDebris = false) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = (0.35 + Math.random() * 0.95) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - (squareDebris ? 2.2 : 0.8),
        size: squareDebris ? 5 + Math.random() * 7 : 3 + Math.random() * 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        decay: 0.022 + Math.random() * 0.022,
        gravity: squareDebris ? 0.24 : 0.08,
        isSquare: squareDebris && Math.random() > 0.35,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.3,
      });
    }
  }

  _update(now) {
    // Update projectile
    if (this.projectile) {
      const p = this.projectile;
      const t = Math.min(1, (now - p.startTime) / p.duration);
      p.x = p.startX + (p.endX - p.startX) * t;
      p.y = p.startY + (p.endY - p.startY) * t - Math.sin(t * Math.PI) * p.arcHeight;

      // Trail particles
      const trailCount = p.isPowerUp ? 3 : 1;
      for (let i = 0; i < trailCount; i++) {
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * (p.isPowerUp ? 12 : 4),
          y: p.y + (Math.random() - 0.5) * (p.isPowerUp ? 12 : 4),
          vx: (Math.random() - 0.5) * 1.2,
          vy: (Math.random() - 0.5) * 1.2,
          size: p.isPowerUp ? 6 + Math.random() * 6 : 4 + Math.random() * 3,
          color: p.isPowerUp
            ? ['#fde047', '#f97316', '#ef4444', '#ffffff'][Math.floor(Math.random() * 4)]
            : p.team === 'a'
              ? '#93c5fd'
              : '#fda4af',
          alpha: 0.9,
          decay: 0.055,
          gravity: 0.02,
          isSquare: false,
          rot: 0,
          vRot: 0,
        });
      }

      if (t >= 1) {
        const cb = p.onImpact;
        this.projectile = null;
        if (cb) cb();
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += pt.gravity;
      pt.rot += pt.vRot;
      pt.alpha -= pt.decay;
      if (pt.alpha <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // Update rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.r += (r.maxR - r.r) * 0.22 + 2.5;
      r.alpha -= 0.055;
      if (r.alpha <= 0) {
        this.rings.splice(i, 1);
      }
    }
  }

  _draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Draw expanding shockwave rings
    for (const r of this.rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Draw particles
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.alpha);
      ctx.fillStyle = pt.color;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      if (pt.isSquare) {
        ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Draw active cannonball
    if (this.projectile) {
      const p = this.projectile;
      ctx.save();
      if (p.isPowerUp) {
        // Super glowing comet fireball!
        const grad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 28);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.35, '#fde047');
        grad.addColorStop(0.7, '#f97316');
        grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 28, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Cute cartoon iron cannonball with highlight
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = p.team === 'a' ? '#60a5fa' : '#fb7185';
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.arc(p.x - 4, p.y - 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

class ConfettiFX {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.pieces = [];
    this.rafId = null;
  }

  start() {
    this.stop();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const palette = ['#fde047', '#38bdf8', '#fb7185', '#4ade80', '#a78bfa', '#fb923c'];
    this.pieces = Array.from({ length: 110 }, () => ({
      x: Math.random() * w,
      y: Math.random() * -h,
      w: 7 + Math.random() * 8,
      h: 5 + Math.random() * 6,
      vy: 2 + Math.random() * 3.4,
      vx: (Math.random() - 0.5) * 2.2,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.14,
      color: palette[Math.floor(Math.random() * palette.length)],
    }));

    const loop = () => {
      this.ctx.clearRect(0, 0, w, h);
      for (const p of this.pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        if (p.y > h + 20) {
          p.y = -20;
          p.x = Math.random() * w;
        }
        this.ctx.save();
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rot);
        this.ctx.fillStyle = p.color;
        this.ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        this.ctx.restore();
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
}

window.BattleEffects = BattleEffects;
window.ConfettiFX = ConfettiFX;
