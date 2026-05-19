/**
 * 星尘粒子系统 - 幻想学院背景特效
 * Creates a floating starfield with golden dust particles
 */
class Starfield {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.stars = [];
    this.mouse = { x: -1000, y: -1000 };
    this.init();
  }

  init() {
    this.resize();
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });

    // Create stars (background layer)
    for (let i = 0; i < 120; i++) {
      this.stars.push(this.createStar());
    }

    // Create floating particles (foreground layer)
    for (let i = 0; i < 45; i++) {
      this.particles.push(this.createParticle());
    }

    this.animate();
  }

  resize() {
    this.width = this.canvas.width = window.innerWidth;
    this.height = this.canvas.height = window.innerHeight;
  }

  createStar() {
    return {
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      radius: Math.random() * 1.5 + 0.4,
      alpha: Math.random() * 0.7 + 0.2,
      twinkleSpeed: Math.random() * 0.008 + 0.003,
      twinkleOffset: Math.random() * Math.PI * 2,
      hue: Math.random() < 0.15 ? 42 : 220, // gold or blue
    };
  }

  createParticle() {
    return {
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      radius: Math.random() * 2.5 + 0.8,
      speedX: (Math.random() - 0.5) * 0.3,
      speedY: (Math.random() - 0.5) * 0.3 - 0.1,
      alpha: Math.random() * 0.5 + 0.1,
      alphaDir: Math.random() > 0.5 ? 1 : -1,
      alphaSpeed: Math.random() * 0.003 + 0.001,
      hue: Math.random() < 0.3 ? 42 : 220,
    };
  }

  animate() {
    const { ctx, width, height } = this;

    // Dark gradient background
    const bg = ctx.createRadialGradient(
      width / 2, height / 2, 0,
      width / 2, height / 2, Math.max(width, height) * 0.7
    );
    bg.addColorStop(0, '#12122a');
    bg.addColorStop(1, '#06060f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Mouse glow
    const glow = ctx.createRadialGradient(
      this.mouse.x, this.mouse.y, 0,
      this.mouse.x, this.mouse.y, 180
    );
    glow.addColorStop(0, 'rgba(240, 200, 80, 0.06)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Draw stars (twinkling)
    for (const star of this.stars) {
      const alpha = star.alpha +
        Math.sin(Date.now() * star.twinkleSpeed + star.twinkleOffset) * 0.25;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fillStyle = star.hue === 42
        ? `rgba(240, 200, 80, ${Math.max(0.1, alpha)})`
        : `rgba(78, 200, 220, ${Math.max(0.1, alpha)})`;
      ctx.fill();
    }

    // Draw floating particles
    for (const p of this.particles) {
      p.x += p.speedX;
      p.y += p.speedY;
      p.alpha += p.alphaSpeed * p.alphaDir;

      if (p.alpha >= 0.5) p.alphaDir = -1;
      if (p.alpha <= 0.1) p.alphaDir = 1;

      // Wrap around edges
      if (p.x < -20) p.x = width + 20;
      if (p.x > width + 20) p.x = -20;
      if (p.y < -20) p.y = height + 20;
      if (p.y > height + 20) p.y = -20;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.hue === 42
        ? `rgba(240, 200, 80, ${p.alpha})`
        : `rgba(78, 200, 220, ${p.alpha})`;
      ctx.fill();

      // Glow effect for larger particles
      if (p.radius > 1.8) {
        const glowRadius = p.radius * 4;
        const glowGrad = ctx.createRadialGradient(
          p.x, p.y, 0, p.x, p.y, glowRadius
        );
        glowGrad.addColorStop(0, p.hue === 42
          ? `rgba(240, 200, 80, ${p.alpha * 0.4})`
          : `rgba(78, 200, 220, ${p.alpha * 0.4})`);
        glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.beginPath();
        ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2);
        ctx.fillStyle = glowGrad;
        ctx.fill();
      }
    }

    requestAnimationFrame(() => this.animate());
  }
}

// Auto-init when included
document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('starfield-canvas');
  if (canvas) {
    new Starfield(canvas);
  }
});
