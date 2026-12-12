// Interlude II: Kintsugi Gold-Leaf Seams & Botanical Compass Bridge
// Transitions organically from Plate 02 (SMU May 2026 Commencement)
// into Plate 03 (Personal Recovery, Shared Companionship & Travel):
// 1. Soft rainwater ink-wash droplets ripple across the parchment, gently dissolving
//    the academic bustle into quiet stillness.
// 2. Jagged hairline fissures appear in charcoal ink—and are immediately mended by luminous
//    24k gold-leaf kintsugi veins branching across the page.
// 3. A botanical olive-and-sage wreath frames a hand-drawn flight & horizon arc,
//    leading directly into the mountain overlook and open sky of Plate 03.

import { clamp01, drawHandLine, lerp, seededRandom, smoothstep } from './ink-primitives.js';

export function createTransition02To03Renderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(20260915);

  let width = 1280;
  let height = 720;
  let dpr = 1;

  // Pre-seeded kintsugi crack networks with organic jagged vertices
  const kintsugiVeins = [
    {
      points: [
        [0.14, 0.68],
        [0.26, 0.58],
        [0.37, 0.61],
        [0.49, 0.49],
        [0.62, 0.52],
        [0.75, 0.39],
        [0.88, 0.34]
      ],
      delay: 0.08
    },
    {
      points: [
        [0.37, 0.61],
        [0.43, 0.72],
        [0.54, 0.77],
        [0.66, 0.71]
      ],
      delay: 0.24
    },
    {
      points: [
        [0.49, 0.49],
        [0.45, 0.36],
        [0.53, 0.26],
        [0.64, 0.21]
      ],
      delay: 0.32
    }
  ];

  // Rain-wash watercolor rings
  const rainRings = Array.from({ length: 11 }, (_, i) => ({
    rx: 0.18 + rand() * 0.64,
    ry: 0.22 + rand() * 0.52,
    maxR: 34 + rand() * 54,
    offset: (i / 11) * 0.55
  }));

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth || 1280;
    height = canvas.clientHeight || window.innerHeight || 720;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawKintsugiNetwork(progress, timeSec) {
    kintsugiVeins.forEach((vein, vIdx) => {
      const localP = smoothstep(vein.delay, vein.delay + 0.62, progress);
      if (localP <= 0) return;

      const totalSegs = vein.points.length - 1;
      const activeFloat = localP * totalSegs;

      for (let i = 0; i < totalSegs; i++) {
        const segP = clamp01(activeFloat - i);
        if (segP <= 0) break;

        const [x1n, y1n] = vein.points[i];
        const [x2n, y2n] = vein.points[i + 1];
        const x1 = x1n * width;
        const y1 = y1n * height;
        const x2 = x2n * width;
        const y2 = y2n * height;

        // 1. Hairline charcoal fissure drawn slightly ahead
        drawHandLine(ctx, x1, y1, x2, y2, segP, {
          color: 'rgba(23, 24, 28, 0.42)',
          width: 2.3,
          jitter: 1.4,
          seed: 900 + vIdx * 31 + i
        });

        // 2. Warm 24k gold-leaf lacquer filling the seam right behind the fissure
        const goldP = smoothstep(0.18, 1.0, segP);
        if (goldP > 0) {
          const shimmer = 0.78 + 0.22 * Math.sin(timeSec * 2.4 + i + vIdx);
          drawHandLine(ctx, x1, y1, x2, y2, goldP, {
            color: `rgba(218, 158, 48, ${shimmer})`,
            width: 1.75,
            jitter: 1.1,
            seed: 900 + vIdx * 31 + i
          });
        }
      }
    });
  }

  function drawBotanicalSprig(cx, cy, scale, progress) {
    const p = clamp01(progress);
    if (p <= 0) return;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Curved ink stem
    ctx.strokeStyle = 'rgba(42, 62, 52, 0.8)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * p;
      const sx = lerp(-55, 55, t);
      const sy = -Math.sin(t * Math.PI) * 18;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Paired sage-olive watercolor leaves along the stem
    const leafPositions = [0.22, 0.42, 0.62, 0.82];
    leafPositions.forEach((lp, idx) => {
      const leafGrow = smoothstep(lp - 0.1, lp + 0.18, p);
      if (leafGrow <= 0) return;

      const lx = lerp(-55, 55, lp);
      const ly = -Math.sin(lp * Math.PI) * 18;
      const side = idx % 2 === 0 ? -1 : 1;

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(side * 0.62);
      ctx.scale(leafGrow, leafGrow);

      ctx.fillStyle = 'rgba(74, 107, 93, 0.24)';
      ctx.strokeStyle = 'rgba(34, 52, 44, 0.72)';
      ctx.lineWidth = 0.95;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(9, -7, 20, 0);
      ctx.quadraticCurveTo(9, 7, 0, 0);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    });

    ctx.restore();
  }

  function render(timeMs, progress) {
    const p = clamp01(progress);
    const timeSec = (timeMs || 0) * 0.001;
    ctx.clearRect(0, 0, width, height);

    // Phase 1 (0.0 -> 0.55): Gentle rainwater watercolor ripples clearing the page
    rainRings.forEach((ring) => {
      const rp = smoothstep(ring.offset, ring.offset + 0.45, p);
      if (rp <= 0 || rp >= 1) return;

      const alpha = Math.sin(rp * Math.PI) * 0.24;
      ctx.save();
      ctx.strokeStyle = `rgba(74, 107, 93, ${alpha})`;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.arc(ring.rx * width, ring.ry * height, ring.maxR * rp, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Phase 2 (0.08 -> 0.85): Gold-leaf kintsugi seams knitting across the paper
    drawKintsugiNetwork(p, timeSec);

    // Phase 3 (0.45 -> 0.95): Olive botanical branch & delicate horizon arc
    const sprigP = smoothstep(0.45, 0.92, p) * (1 - smoothstep(0.88, 1.0, p) * 0.35);
    if (sprigP > 0.01) {
      drawBotanicalSprig(width * 0.5, height * 0.42, 1.15, sprigP);
    }

    // Phase 4 (0.65 -> 1.0): Warm amber & sage-mist dawn bloom ushering in Plate 03
    const dawnP = smoothstep(0.65, 1.0, p);
    if (dawnP > 0) {
      ctx.save();
      const grad = ctx.createRadialGradient(
        width * 0.66,
        height * 0.34,
        16,
        width * 0.66,
        height * 0.34,
        Math.max(width, height) * 0.62
      );
      grad.addColorStop(0, `rgba(226, 168, 72, ${0.22 * dawnP})`);
      grad.addColorStop(0.55, `rgba(74, 107, 93, ${0.12 * dawnP})`);
      grad.addColorStop(1, 'rgba(244, 239, 230, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  return { resize, render };
}
