// Plate 03: Personal Recovery, Shared Journeys & Open Horizons
// Hand-drawn ink, sage watercolor & golden-hour atelier illustration with 3D depth:
// - Layered mountain ridges rendered with perspective depth scaling & atmospheric mist
// - Scenic stone overlook parapet & winding trail
// - Two companion silhouettes standing side-by-side looking toward the rising sun
// - 3D rotating celestial compass & migrating ink birds

import {
  clamp01,
  drawHandLine,
  drawHatchBlock,
  lerp,
  seededRandom,
  smoothstep
} from './ink-primitives.js';
import { drawRotating3DPolyhedron } from './depth-3d.js';

export function createScene03Renderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(20260918);
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 1280;
  let height = 720;
  let dpr = 1;

  const birds = Array.from({ length: 7 }, (_, i) => ({
    nx: 0.56 + i * 0.032 + rand() * 0.015,
    ny: 0.24 + (i % 3) * 0.035,
    span: 7 + (i % 3) * 2.5,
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

  function drawSunAndRays(dawnP, timeSec) {
    if (dawnP <= 0.01) return;

    const sunX = width * 0.68;
    const sunY = lerp(height * 0.52, height * 0.34, dawnP);
    const sunR = Math.min(width, height) * 0.065;

    ctx.save();
    const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 4.2);
    halo.addColorStop(0, `rgba(244, 198, 96, ${0.42 * dawnP})`);
    halo.addColorStop(0.55, `rgba(218, 146, 68, ${0.16 * dawnP})`);
    halo.addColorStop(1, 'rgba(244, 239, 230, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 4.2, 0, Math.PI * 2);
    ctx.fill();

    // 3D Celestial Astrolabe Ring orbiting the rising sun
    drawRotating3DPolyhedron(ctx, {
      cx: sunX,
      cy: sunY,
      radius: sunR * 1.75,
      rotX: 0.48,
      rotY: timeSec * 0.35,
      alpha: 0.38 * dawnP,
      inkColor: 'rgba(197, 139, 42, 0.35)',
      goldColor: '#e6b450'
    });

    ctx.fillStyle = `rgba(232, 166, 58, ${0.85 * dawnP})`;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(197, 139, 42, ${0.72 * dawnP})`;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + timeSec * 0.08;
      const r1 = sunR * 1.24;
      const r2 = sunR * (i % 2 === 0 ? 1.85 : 1.52);
      ctx.beginPath();
      ctx.moveTo(sunX + Math.cos(ang) * r1, sunY + Math.sin(ang) * r1);
      ctx.lineTo(sunX + Math.cos(ang) * r2, sunY + Math.sin(ang) * r2);
      ctx.stroke();
    }

    birds.forEach((b, idx) => {
      const bx = b.nx * width + (prefersReducedMotion ? 0 : Math.sin(timeSec * 0.6 + idx) * 8);
      const by = b.ny * height + (prefersReducedMotion ? 0 : Math.cos(timeSec * 0.9 + b.phase) * 4);
      const flap = prefersReducedMotion ? 3 : 2.5 + Math.sin(timeSec * 4.5 + b.phase) * 2.2;

      ctx.strokeStyle = `rgba(23, 24, 28, ${0.65 * dawnP})`;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(bx - b.span, by + flap);
      ctx.quadraticCurveTo(bx - b.span * 0.45, by - flap, bx, by);
      ctx.quadraticCurveTo(bx + b.span * 0.45, by - flap, bx + b.span, by + flap);
      ctx.stroke();
    });

    ctx.restore();
  }

  function drawMountainRidges(overlookY, buildP, dawnP) {
    if (buildP <= 0) return;

    const layers = [
      {
        baseY: overlookY - height * 0.13,
        amp: height * 0.14,
        freq: 2.3,
        phase: 0.4,
        fill: `rgba(134, 156, 148, ${lerp(0.24, 0.36, dawnP)})`,
        stroke: 'rgba(23, 24, 28, 0.45)'
      },
      {
        baseY: overlookY - height * 0.07,
        amp: height * 0.11,
        freq: 3.1,
        phase: 1.9,
        fill: `rgba(94, 124, 112, ${lerp(0.32, 0.46, dawnP)})`,
        stroke: 'rgba(23, 24, 28, 0.68)'
      },
      {
        baseY: overlookY - height * 0.015,
        amp: height * 0.075,
        freq: 4.0,
        phase: 3.2,
        fill: `rgba(64, 88, 78, ${lerp(0.38, 0.54, dawnP)})`,
        stroke: '#17181c'
      }
    ];

    layers.forEach((layer, idx) => {
      const lp = smoothstep(idx * 0.14, idx * 0.14 + 0.55, buildP);
      if (lp <= 0) return;

      const maxX = width * lp;
      const steps = 48;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, overlookY + 20);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = maxX * t;
        const ridge =
          Math.sin(t * Math.PI * layer.freq + layer.phase) * 0.58 +
          Math.cos(t * Math.PI * (layer.freq * 1.7) + idx) * 0.42;
        const py = layer.baseY - Math.max(-0.2, ridge) * layer.amp;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(maxX, overlookY + 20);
      ctx.closePath();
      ctx.fillStyle = layer.fill;
      ctx.fill();

      ctx.strokeStyle = layer.stroke;
      ctx.lineWidth = idx === 2 ? 1.5 : 1.05;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = maxX * t;
        const ridge =
          Math.sin(t * Math.PI * layer.freq + layer.phase) * 0.58 +
          Math.cos(t * Math.PI * (layer.freq * 1.7) + idx) * 0.42;
        const py = layer.baseY - Math.max(-0.2, ridge) * layer.amp;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawOverlookAndCompanions(overlookY, buildP, dawnP, timeSec) {
    const wallP = smoothstep(0.32, 0.82, buildP);
    if (wallP <= 0) return;

    const ink = '#17181c';
    const stoneFill = 'rgba(224, 214, 198, 0.96)';

    ctx.save();
    ctx.fillStyle = stoneFill;
    ctx.fillRect(0, overlookY, width * wallP, height - overlookY);

    drawHatchBlock(ctx, 14, overlookY + 12, width * wallP - 28, height - overlookY - 20, wallP, {
      color: 'rgba(23, 24, 28, 0.2)',
      spacing: 7,
      angle: 0.12
    });
    ctx.restore();

    drawHandLine(ctx, 0, overlookY, width * wallP, overlookY, 1, {
      color: ink,
      width: 1.7,
      seed: 701
    });
    drawHandLine(ctx, 0, overlookY + 7, width * wallP, overlookY + 7, 1, {
      color: 'rgba(197, 139, 42, 0.58)',
      width: 1.0,
      seed: 702
    });

    const figP = smoothstep(0.55, 1.0, buildP);
    if (figP > 0) {
      const baseX = width * 0.36;
      const sway = prefersReducedMotion ? 0 : Math.sin(timeSec * 1.5) * 1.4;

      ctx.save();
      ctx.globalAlpha = figP;
      ctx.fillStyle = '#17181c';
      ctx.strokeStyle = '#17181c';
      ctx.lineWidth = 1.4;

      // Companion 1 (left)
      const x1 = baseX;
      const y1 = overlookY;
      ctx.beginPath();
      ctx.arc(x1, y1 - 54, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x1 - 8, y1);
      ctx.lineTo(x1 - 6, y1 - 44);
      ctx.quadraticCurveTo(x1, y1 - 47, x1 + 6, y1 - 44);
      ctx.lineTo(x1 + 8, y1);
      ctx.closePath();
      ctx.fill();

      // Companion 2 (right — standing beside, looking east toward the sun)
      const x2 = baseX + 24;
      const y2 = overlookY;
      ctx.beginPath();
      ctx.arc(x2 + sway * 0.4, y2 - 50, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x2 - 8, y2);
      ctx.lineTo(x2 - 5 + sway * 0.3, y2 - 41);
      ctx.quadraticCurveTo(x2, y2 - 44, x2 + 5 + sway * 0.3, y2 - 41);
      ctx.lineTo(x2 + 9, y2);
      ctx.closePath();
      ctx.fill();

      // Subtle golden scarf/breeze line between them
      ctx.strokeStyle = '#c58b2a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x2 + 2, y2 - 42);
      ctx.quadraticCurveTo(x2 + 16, y2 - 44 + sway, x2 + 28, y2 - 38 - sway);
      ctx.stroke();

      ctx.restore();
    }

    // Minimalist Compass Rose Engraved in Lower-Right Corner
    const compassP = smoothstep(0.45, 0.95, dawnP);
    if (compassP > 0) {
      const cx = width * 0.84;
      const cy = overlookY + (height - overlookY) * 0.52;
      const r = 28;

      ctx.save();
      ctx.globalAlpha = compassP * 0.85;
      ctx.strokeStyle = '#17181c';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      drawHandLine(ctx, cx, cy - r - 6, cx, cy + r + 6, 1, { color: '#17181c', width: 1.0, seed: 810 });
      drawHandLine(ctx, cx - r - 6, cy, cx + r + 6, cy, 1, { color: '#17181c', width: 1.0, seed: 811 });

      ctx.fillStyle = '#c58b2a';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r - 5);
      ctx.lineTo(cx + 4.5, cy);
      ctx.lineTo(cx, cy + 5);
      ctx.lineTo(cx - 4.5, cy);
      ctx.closePath();
      ctx.fill();

      ctx.font = '600 9px ui-monospace, monospace';
      ctx.fillStyle = '#17181c';
      ctx.fillText('E', cx + r + 9, cy + 3);
      ctx.restore();
    }
  }

  function render(timeMs, scrollProgress, localActiveSec) {
    const timeSec = (timeMs || 0) * 0.001;
    ctx.clearRect(0, 0, width, height);

    const autoBuild = prefersReducedMotion ? 1 : smoothstep(0.15, 2.3, localActiveSec);
    const scrollBuild = smoothstep(0.0, 0.32, scrollProgress);
    const buildP = Math.max(autoBuild, scrollBuild);

    const dawnP = smoothstep(0.18, 0.82, scrollProgress);
    const overlookY = height * 0.72;

    drawSunAndRays(dawnP, timeSec);
    drawMountainRidges(overlookY, buildP, dawnP);
    drawOverlookAndCompanions(overlookY, buildP, dawnP, timeSec);
  }

  return { resize, render };
}
