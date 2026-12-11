export class CanvasFxEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.particles = [];
    this.sceneIndex = 0;
    this.pointerX = 0.5;
    this.pointerY = 0.4;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.loop();
  }

  resize() {
    if (!this.canvas || !this.ctx) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, rect.width);
    this.height = Math.max(360, rect.height);
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setScene(index) {
    this.sceneIndex = index;
    if (index === 0) {
      this.spawnFireworkBurst(this.width * 0.55, this.height * 0.3);
      this.spawnFireworkBurst(this.width * 0.32, this.height * 0.25);
    }
  }

  setPointer(nx, ny) {
    this.pointerX = nx;
    this.pointerY = ny;
  }

  spawnFireworkBurst(x, y, colors = ['#f59e0b', '#38bdf8', '#fb7185', '#fde68a']) {
    for (let i = 0; i < 36; i += 1) {
      const angle = (Math.PI * 2 * i) / 36;
      const speed = 1.4 + Math.random() * 3.4;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
        alpha: 1,
        color: colors[i % colors.length],
        size: 2 + Math.random() * 2.2
      });
    }
  }

  drawDallasSkyline(horizonY) {
    const ctx = this.ctx;
    const shift = (this.pointerX - 0.5) * -36;
    ctx.save();
    ctx.translate(shift, 0);

    // Trinity River reflection band
    const riverGrad = ctx.createLinearGradient(0, horizonY, 0, this.height);
    riverGrad.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
    riverGrad.addColorStop(1, 'rgba(7, 11, 20, 0.85)');
    ctx.fillStyle = riverGrad;
    ctx.fillRect(-60, horizonY, this.width + 120, this.height - horizonY);

    // Skyline blocks
    ctx.fillStyle = 'rgba(6, 10, 20, 0.92)';
    const baseX = this.width * 0.42;
    const buildings = [
      [-140, 95, 38], [-92, 130, 30], [-52, 80, 44], [6, 145, 36],
      [54, 105, 42], [108, 120, 34], [152, 85, 48]
    ];
    for (const [dx, h, w] of buildings) {
      ctx.fillRect(baseX + dx, horizonY - h, w, h);
    }

    // Reunion Tower sphere & spire
    const towerX = baseX + 24;
    const towerTop = horizonY - 195;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(towerX, horizonY);
    ctx.lineTo(towerX, towerTop);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(towerX, towerTop + 14, 15, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.stroke();
    ctx.restore();
  }

  loop() {
    if (this.ctx) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      const horizonY = this.height * 0.68;

      if (this.sceneIndex === 0) {
        this.drawDallasSkyline(horizonY);
        if (Math.random() < 0.045) {
          this.spawnFireworkBurst(
            this.width * (0.2 + Math.random() * 0.65),
            this.height * (0.14 + Math.random() * 0.28)
          );
        }
      } else if (this.sceneIndex === 4) {
        // Calm waveform line during recovery pause
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const t = performance.now() * 0.002;
        for (let x = 0; x <= this.width; x += 12) {
          const y = horizonY - 40 + Math.sin(x * 0.015 + t) * 8;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else if (this.sceneIndex === 6) {
        // Warm golden horizon glow
        const sunGrad = ctx.createRadialGradient(
          this.width * 0.72,
          horizonY - 50,
          10,
          this.width * 0.72,
          horizonY - 50,
          this.width * 0.45
        );
        sunGrad.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
        sunGrad.addColorStop(1, 'rgba(251, 113, 133, 0)');
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, this.width, this.height);
      }

      // Update & render particles
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.045;
        p.alpha -= 0.016;
        if (p.alpha <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    requestAnimationFrame(() => this.loop());
  }
}
