// Plate 03: Personal Recovery, Shared Companionship & New Horizons
// Hand-drawn ink, sage-emerald & warm amber watercolor illustration:
// - Layered mountain ridges & pine valleys sketched in organic fountain-pen contours
// - Two silhouettes standing side-by-side at a wooden scenic overlook rail,
//   watching golden sunrise light break through morning valley mist
// - Shimmering alpine lake reflections, drifting paper-ink birds, and a delicate
//   hand-drawn flight arc & luggage/compass vignette as scroll advances.

import {
  clamp01,
  drawHandLine,
  drawHatchBlock,
  drawInkTree,
  lerp,
  seededRandom,
  smoothstep
} from './ink-primitives.js';

export function createScene03Renderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(20261108);
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 1280;
  let height = 720;
  let dpr = 1;

  // Pre-seeded mountain ridge control points (far, mid, near)
  const ridges = [
    {
      baseY: 0.56,
      amp: 0.17,
      freq: 2.3,
      phase: 0.4,
      wash: 'rgba(74, 107, 93, 0.22)',
      ink: 'rgba(23, 24, 28, 0.55)',
      delay: 0.15
    },
    {
      baseY: 0.62,
      amp: 0.13,
      freq: 3.1,
      phase: 1.9,
      wash: 'rgba(54, 84, 74, 0.30)',
      ink: 'rgba(23, 24, 28, 0.78)',
      delay: 0.45
    },
    {
      baseY: 0.68,
      amp: 0.08,
      freq: 4.2,
      phase: 3.4,
      wash: 'rgba(36, 56, 52, 0.36)',
      ink: '#17181c',
      delay: 0.75
    }
  ];

  // Graceful soaring ink birds across the golden valley
  const birds = Array.from({ length: 7 }, (_, i) => ({
    rx: 0.54 + i * 0.042 + (rand() - 0.5) * 0.02,
    ry: 0.25 + (rand() - 0.5) * 0.08,
    span: 7 + rand() * 6,
    phase: rand() * Math.PI * 2
  }));

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth || 1280;
    height = canvas.clientHeight || window.innerHeight || 720;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function sampleRidgeY(ridge, nx, horizonY) {
    const wave1 = Math.sin(nx * Math.PI * ridge.freq + ridge.phase);
    const wave2 = 0.45 * Math.cos(nx * Math.PI * (ridge.freq * 2.1) - ridge.phase * 0.7);
    const crest = Math.max(-0.4, wave1 + wave2);
    return horizonY - (1 - ridge.baseY) * height * 0.35 - crest * height * ridge.amp;
  }

  function drawMountainRidge(ridge, horizonY, drawP, sunLift) {
    if (drawP <= 0) return;

    const steps = 64;
    const maxStep = Math.floor(steps * drawP);
    if (maxStep < 2) return;

    ctx.save();
    // Watercolor mountain wash fill beneath the ridge contour
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let i = 0; i <= maxStep; i++) {
      const nx = i / steps;
      const px = nx * width;
      const py = sampleRidgeY(ridge, nx, horizonY);
      ctx.lineTo(px, py);
    }
    ctx.lineTo((maxStep / steps) * width, horizonY);
    ctx.closePath();
    ctx.fillStyle = ridge.wash;
    ctx.fill();

    // Hand-inked mountain crest contour
    ctx.strokeStyle = ridge.ink;
    ctx.lineWidth = 1.45;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= maxStep; i++) {
      const nx = i / steps;
      const px = nx * width;
      const py = sampleRidgeY(ridge, nx, horizonY);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Delicate slope cross-hatching on sunlit shadow flanks
    const hatchP = smoothstep(0.45, 1.0, drawP);
    if (hatchP > 0) {
      for (let s = 6; s < maxStep - 4; s += 9) {
        const nx = s / steps;
        const sx = nx * width;
        const sy = sampleRidgeY(ridge, nx, horizonY) + 6;
        const hLen = Math.min(34, (horizonY - sy) * 0.45) * hatchP;
        if (hLen > 5) {
          drawHandLine(ctx, sx, sy, sx + hLen * 0.65, sy + hLen, 1, {
            color: `rgba(23, 24, 28, ${lerp(0.24, 0.14, sunLift)})`,
            width: 0.75,
            jitter: 0.4,
            seed: 400 + s
          });
        }
      }
    }

    ctx.restore();
  }

  function drawSunAndSky(sunLift, buildP, timeSec) {
    const sunX = width * 0.67;
    const sunY = height * lerp(0.46, 0.27, sunLift);
    const sunR = Math.min(width, height) * 0.055;

    if (buildP <= 0.1) return;
    const alpha = smoothstep(0.1, 0.65, buildP);

    ctx.save();
    // Warm golden-amber watercolor sunrise halo
    const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 5.2);
    halo.addColorStop(0, `rgba(238, 184, 78, ${0.42 * alpha})`);
    halo.addColorStop(0.45, `rgba(214, 142, 62, ${0.16 * alpha})`);
    halo.addColorStop(1, 'rgba(244, 239, 230, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 5.2, 0, Math.PI * 2);
    ctx.fill();

    // Gold-leaf sun disc with hand-inked concentric rings
    ctx.fillStyle = `rgba(232, 174, 68, ${0.86 * alpha})`;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(23, 24, 28, ${0.65 * alpha})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR + 4, 0, Math.PI * 2);
    ctx.stroke();

    // Soaring ink birds near the sun
    const birdP = smoothstep(0.45, 0.95, buildP);
    if (birdP > 0) {
      ctx.strokeStyle = `rgba(23, 24, 28, ${0.72 * birdP})`;
      ctx.lineWidth = 1.15;
      birds.forEach((b, idx) => {
        const bx = b.rx * width + Math.sin(timeSec * 0.55 + b.phase) * 14;
        const by = b.ry * height - sunLift * 24 + Math.cos(timeSec * 0.7 + idx) * 5;
        const flap = Math.sin(timeSec * 3.4 + b.phase) * 3.2;
        ctx.beginPath();
        ctx.moveTo(bx - b.span, by + flap);
        ctx.quadraticCurveTo(bx - b.span * 0.45, by - 4.5, bx, by);
        ctx.quadraticCurveTo(bx + b.span * 0.45, by - 4.5, bx + b.span, by + flap);
        ctx.stroke();
      });
    }

    ctx.restore();
  }

  function drawOverlookAndCompanions(horizonY, buildP, sunLift, timeSec) {
    const figP = smoothstep(0.55, 1.0, buildP);
    if (figP <= 0) return;

    const lakeTop = horizonY + 2;
    const lakeH = height - lakeTop;

    // 1. Calm Alpine Lake Watercolor Wash & Gold Sunrise Reflection
    ctx.save();
    const lakeGrad = ctx.createLinearGradient(0, lakeTop, 0, height);
    lakeGrad.addColorStop(0, `rgba(74, 107, 93, ${0.22 * figP})`);
    lakeGrad.addColorStop(1, `rgba(38, 62, 64, ${0.38 * figP})`);
    ctx.fillStyle = lakeGrad;
    ctx.fillRect(0, lakeTop, width, lakeH);

    // Shimmering golden path on the water beneath the rising sun
    const sunX = width * 0.67;
    const rRand = seededRandom(8812);
    for (let i = 0; i < 32; i++) {
      const t = i / 32;
      const ry = lakeTop + 10 + t * lakeH * 0.78;
      const rw = (14 + rRand() * 44) * (1 - t * 0.35);
      const rx = sunX + (rRand() - 0.5) * (40 + t * 110) + Math.sin(timeSec * 1.4 + i) * 5;
      ctx.strokeStyle =
        rRand() > 0.35
          ? `rgba(226, 168, 72, ${(0.58 - t * 0.36) * figP})`
          : `rgba(23, 24, 28, ${(0.28 - t * 0.18) * figP})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(rx - rw * 0.5, ry);
      ctx.lineTo(rx + rw * 0.5, ry);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Foreground Scenic Overlook Terrace & Wooden Timber Railing (Left-Center)
    const deckY = height * 0.86;
    const deckRightX = width * 0.44;
    const railTopY = deckY - 34;

    // Terraced stone/timber promontory fill
    ctx.save();
    ctx.fillStyle = `rgba(236, 228, 214, ${0.95 * figP})`;
    ctx.beginPath();
    ctx.moveTo(0, deckY);
    ctx.lineTo(deckRightX, deckY);
    ctx.lineTo(deckRightX + 28, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    drawHatchBlock(ctx, 12, deckY + 6, deckRightX - 16, height - deckY - 10, figP, {
      color: 'rgba(23, 24, 28, 0.22)',
      spacing: 7
    });
    ctx.restore();

    // Top & mid wooden overlook rails
    drawHandLine(ctx, 0, deckY, deckRightX, deckY, figP, { color: '#17181c', width: 1.7, seed: 801 });
    drawHandLine(ctx, 0, railTopY, deckRightX - 6, railTopY, figP, { color: '#17181c', width: 1.55, seed: 802 });
    drawHandLine(ctx, 0, railTopY + 16, deckRightX - 6, railTopY + 16, figP, {
      color: 'rgba(23, 24, 28, 0.65)',
      width: 1.0,
      seed: 803
    });

    // Vertical railing posts
    for (let px = width * 0.06; px <= deckRightX - 10; px += width * 0.075) {
      drawHandLine(ctx, px, deckY, px, railTopY, figP, { color: '#17181c', width: 1.5, seed: Math.floor(px) });
    }

    // 3. Two Companions Standing Side-by-Side at the Overlook Facing the Sunrise
    const p1X = deckRightX - 78;
    const p2X = deckRightX - 50;
    drawCompanionFigure(p1X, deckY, 54, figP, false, timeSec);
    drawCompanionFigure(p2X, deckY, 50, figP, true, timeSec);

    // Subtle handwritten travel compass arc rising from the overlook toward the eastern horizon
    const arcP = smoothstep(0.35, 0.92, sunLift);
    if (arcP > 0.01) {
      const startX = p2X + 14;
      const startY = deckY - 56;
      const endX = width * 0.67;
      const endY = height * lerp(0.46, 0.27, sunLift) + 26;
      const ctrlX = lerp(startX, endX, 0.48);
      const ctrlY = Math.min(startY, endY) - 68;

      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = `rgba(197, 139, 42, ${0.78 * arcP})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      const segs = 32;
      for (let i = 0; i <= segs; i++) {
        const t = (i / segs) * arcP;
        const inv = 1 - t;
        const ax = inv * inv * startX + 2 * inv * t * ctrlX + t * t * endX;
        const ay = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY;
        if (i === 0) ctx.moveTo(ax, ay);
        else ctx.lineTo(ax, ay);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      if (arcP > 0.72) {
        ctx.font = 'italic 13px Georgia, serif';
        ctx.fillStyle = `rgba(23, 24, 28, ${(arcP - 0.72) * 3.2})`;
        ctx.fillText('New chapters · Gratitude & Flight', ctrlX - 68, ctrlY - 10);
      }
      ctx.restore();
    }

    // Pine tree framing the far left edge of the overlook
    drawInkTree(ctx, width * 0.07, deckY, height * 0.22, figP, 303);
  }

  function drawCompanionFigure(footX, footY, h, progress, hasScarf, timeSec) {
    const p = clamp01(progress);
    if (p <= 0) return;

    const headY = footY - h * 0.86;
    const shoulderY = footY - h * 0.72;
    const hipY = footY - h * 0.42;

    ctx.save();
    ctx.globalAlpha = smoothstep(0.0, 0.35, p);

    // Head in charcoal ink
    ctx.fillStyle = '#17181c';
    ctx.beginPath();
    ctx.arc(footX, headY, 4.6, 0, Math.PI * 2);
    ctx.fill();

    // Coat silhouette in ink & cross-hatch
    ctx.fillStyle = hasScarf ? '#2a3d45' : '#1c222b';
    ctx.beginPath();
    ctx.moveTo(footX - 6.5, shoulderY);
    ctx.lineTo(footX + 6.5, shoulderY);
    ctx.lineTo(footX + 8.5, hipY + 4);
    ctx.lineTo(footX - 8.5, hipY + 4);
    ctx.closePath();
    ctx.fill();

    // Legs standing steadily on the timber overlook
    drawHandLine(ctx, footX - 3, hipY + 4, footX - 4, footY, 1, { color: '#17181c', width: 1.8, seed: 61 });
    drawHandLine(ctx, footX + 3, hipY + 4, footX + 4, footY, 1, { color: '#17181c', width: 1.8, seed: 62 });

    // Flowing gold-ochre scarf catching the morning ridge breeze
    if (hasScarf) {
      const flutter = Math.sin(timeSec * 2.8) * 3.5;
      ctx.strokeStyle = '#d4942a';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(footX - 2, shoulderY + 1);
      ctx.quadraticCurveTo(footX - 11, shoulderY + 4 + flutter, footX - 18, shoulderY + 9 - flutter * 0.5);
      ctx.stroke();
    }

    ctx.restore();
  }

  function render(timeMs, scrollProgress, localActiveSec) {
    const timeSec = (timeMs || 0) * 0.001;
    ctx.clearRect(0, 0, width, height);

    const autoBuild = prefersReducedMotion ? 1 : smoothstep(0.15, 2.3, localActiveSec);
    const scrollBuild = smoothstep(0.0, 0.32, scrollProgress);
    const buildP = Math.max(autoBuild, scrollBuild);

    // Scroll lifts the sunrise higher over the mountain pass and reveals the flight arc
    const sunLift = smoothstep(0.18, 0.88, scrollProgress);
    const horizonY = height * 0.67;

    // 1. Sunrise & soaring ink birds
    drawSunAndSky(sunLift, buildP, timeSec);

    // 2. Layered mountain ridges (far to near)
    ridges.forEach((ridge) => {
      const rP = prefersReducedMotion ? 1 : smoothstep(ridge.delay, ridge.delay + 1.15, Math.max(localActiveSec, scrollProgress * 2.6));
      drawMountainRidge(ridge, horizonY, rP, sunLift);
    });

    // 3. Horizon shoreline stroke
    const lineP = smoothstep(0.05, 0.85, buildP);
    if (lineP > 0) {
      const cx = width * 0.5;
      const span = width * 0.45 * lineP;
      drawHandLine(ctx, cx - span, horizonY, cx + span, horizonY, 1, {
        color: '#17181c',
        width: 1.45,
        seed: 950
      });
    }

    // 4. Alpine lake reflection, wooden overlook & two companions facing the dawn
    drawOverlookAndCompanions(horizonY, buildP, sunLift, timeSec);
  }

  return { resize, render };
}
