// Plate 01: Midnight Over Downtown Dallas
// Hand-drawn fountain-pen & watercolor atelier illustration with 3D extruded skyline prisms:
// - Dallas Skyline (Bank of America Plaza, Reunion Tower geodesic sphere, Fountain Place, Chase Tower)
// - Margaret Hunt Hill Bridge 3D perspective parabolic arch & radiating suspension cables
// - Trinity River reflection & hand-inked gold-leaf fireworks bursts

import {
  clamp01,
  drawHandLine,
  drawHatchBlock,
  lerp,
  seededRandom,
  smoothstep
} from './ink-primitives.js';
import { drawExtruded3DPrism, drawRotating3DPolyhedron } from './depth-3d.js';

export function createScene01Renderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(20260101);
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 1280;
  let height = 720;
  let dpr = 1;

  const buildings = [
    { nx: 0.08, nw: 0.042, nh: 0.17, hatch: true, windows: false, depth: 12 },
    { nx: 0.135, nw: 0.052, nh: 0.25, hatch: false, windows: true, depth: 15 },
    { nx: 0.20, nw: 0.045, nh: 0.21, hatch: true, windows: false, depth: 13 },
    { nx: 0.26, nw: 0.058, nh: 0.31, hatch: false, windows: true, prism: true, depth: 18 },
    { nx: 0.33, nw: 0.042, nh: 0.19, hatch: true, windows: false, depth: 12 },
    { nx: 0.388, nw: 0.064, nh: 0.41, hatch: false, windows: true, neonGreen: true, depth: 20 },
    { nx: 0.468, nw: 0.048, nh: 0.27, hatch: true, windows: false, depth: 14 },
    { nx: 0.532, nw: 0.056, nh: 0.34, hatch: false, windows: true, keyhole: true, depth: 17 },
    { nx: 0.605, nw: 0.045, nh: 0.22, hatch: true, windows: false, depth: 13 },
    { nx: 0.665, nw: 0.052, nh: 0.28, hatch: false, windows: true, depth: 15 },
    { nx: 0.81, nw: 0.052, nh: 0.23, hatch: true, windows: false, depth: 14 },
    { nx: 0.875, nw: 0.046, nh: 0.18, hatch: false, windows: true, depth: 12 }
  ];

  const stars = Array.from({ length: 48 }, () => ({
    nx: rand(),
    ny: rand() * 0.52,
    size: 0.8 + rand() * 1.4,
    phase: rand() * Math.PI * 2
  }));

  const fireworkBursts = [
    { nx: 0.26, ny: 0.23, radius: 74, rays: 24, triggerScroll: 0.06, color: '#e6b450' },
    { nx: 0.51, ny: 0.18, radius: 92, rays: 30, triggerScroll: 0.22, color: '#f3cf7a' },
    { nx: 0.74, ny: 0.24, radius: 80, rays: 26, triggerScroll: 0.42, color: '#e6b450' },
    { nx: 0.38, ny: 0.15, radius: 66, rays: 22, triggerScroll: 0.60, color: '#d89b3c' },
    { nx: 0.64, ny: 0.16, radius: 72, rays: 24, triggerScroll: 0.74, color: '#f6d88c' }
  ];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth || 1280;
    height = canvas.clientHeight || window.innerHeight || 720;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawSkyAndStars(midnight, timeSec) {
    if (midnight <= 0.01) return;

    ctx.save();
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.72);
    skyGrad.addColorStop(0, `rgba(14, 24, 44, ${0.84 * midnight})`);
    skyGrad.addColorStop(0.55, `rgba(26, 44, 74, ${0.62 * midnight})`);
    skyGrad.addColorStop(1, `rgba(232, 222, 206, ${0.08 * midnight})`);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height * 0.72);

    stars.forEach((s) => {
      const twinkle = 0.55 + 0.45 * Math.sin(timeSec * 1.9 + s.phase);
      ctx.fillStyle = `rgba(247, 236, 208, ${0.78 * midnight * twinkle})`;
      ctx.beginPath();
      ctx.arc(s.nx * width, s.ny * height, s.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawSkyline(horizonY, sketchP, midnight, timeSec) {
    const inkColor = midnight > 0.55 ? '#e8dfd0' : '#17181c';
    const subtleInk = midnight > 0.55 ? 'rgba(232, 223, 208, 0.34)' : 'rgba(23, 24, 28, 0.26)';

    buildings.forEach((b, idx) => {
      const localP = clamp01((sketchP - idx * 0.035) / 0.58);
      if (localP <= 0) return;

      const bx = b.nx * width;
      const bw = b.nw * width;
      const fullH = b.nh * height;

      // Render true 3D extruded skyscraper prism
      drawExtruded3DPrism(ctx, {
        x: bx,
        y: horizonY,
        w: bw,
        h: fullH,
        depthX: b.depth,
        depthY: -b.depth * 0.62,
        progress: localP,
        frontFill:
          midnight > 0.45
            ? `rgba(22, 32, 52, ${0.9 * midnight})`
            : 'rgba(236, 229, 217, 0.94)',
        sideFill:
          midnight > 0.45
            ? `rgba(13, 20, 34, ${0.94 * midnight})`
            : 'rgba(208, 198, 182, 0.96)',
        topFill:
          midnight > 0.45
            ? `rgba(38, 54, 84, ${0.92 * midnight})`
            : 'rgba(249, 245, 237, 0.98)',
        strokeColor: inkColor,
        goldAccent: Boolean(b.neonGreen),
        seed: idx * 17 + 3
      });

      const bh = fullH * localP;
      const topY = horizonY - bh;

      if (b.prism && localP > 0.7) {
        drawHandLine(ctx, bx, topY + 26, bx + bw, topY, 1, {
          color: inkColor,
          width: 1.05,
          seed: idx * 31
        });
      }

      if (b.neonGreen && localP > 0.45) {
        const glowAlpha = lerp(0.32, 0.92, midnight);
        ctx.save();
        ctx.strokeStyle = `rgba(92, 214, 146, ${glowAlpha})`;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(bx + 2, horizonY);
        ctx.lineTo(bx + 2, topY);
        ctx.lineTo(bx + bw - 2, topY);
        ctx.lineTo(bx + bw - 2, horizonY);
        ctx.stroke();
        ctx.restore();
      }

      if (b.keyhole && localP > 0.8) {
        const holeW = bw * 0.34;
        const holeH = bh * 0.14;
        const hx = bx + (bw - holeW) * 0.5;
        const hy = topY + bh * 0.14;
        ctx.save();
        ctx.fillStyle = midnight > 0.5 ? '#162440' : '#f4efe6';
        ctx.fillRect(hx, hy, holeW, holeH);
        ctx.strokeStyle = inkColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(hx, hy, holeW, holeH);
        ctx.restore();
      }

      if (b.hatch && localP > 0.55) {
        drawHatchBlock(ctx, bx + 4, topY + 8, bw - 8, bh - 12, localP, {
          color: subtleInk,
          spacing: 6,
          angle: 0.42
        });
      }

      if (b.windows && localP > 0.65) {
        const rows = Math.max(3, Math.floor(bh / 16));
        const cols = Math.max(2, Math.floor(bw / 11));
        for (let r = 1; r < rows; r++) {
          for (let c = 1; c < cols; c++) {
            const wx = bx + (bw / cols) * c;
            const wy = topY + (bh / rows) * r;
            const lit = (r * 7 + c * 13 + idx) % 5 === 0;
            ctx.fillStyle =
              lit && midnight > 0.35
                ? `rgba(235, 185, 82, ${0.88 * midnight})`
                : subtleInk;
            ctx.fillRect(wx - 1.5, wy - 1.5, 2.6, 2.6);
          }
        }
      }
    });

    // Reunion Tower (3D Geodesic Wireframe Dome + Shaft)
    const rtP = clamp01((sketchP - 0.32) / 0.55);
    if (rtP > 0) {
      const rx = width * 0.745;
      const towerH = height * 0.34 * rtP;
      const topY = horizonY - towerH;
      const domeR = Math.min(28, width * 0.024);

      [-7, 0, 7].forEach((offset, i) => {
        drawHandLine(ctx, rx + offset, horizonY, rx + offset * 0.65, topY + domeR * 0.7, 1, {
          color: inkColor,
          width: i === 1 ? 1.5 : 1.0,
          jitter: 0.4,
          seed: 90 + i
        });
      });

      if (rtP > 0.6) {
        const domeP = clamp01((rtP - 0.6) / 0.4);
        drawRotating3DPolyhedron(ctx, {
          cx: rx,
          cy: topY,
          radius: domeR * domeP,
          rotX: 0.42,
          rotY: timeSec * 0.45,
          alpha: 1,
          inkColor: inkColor,
          goldColor: '#e6b450'
        });
      }
    }
  }

  function drawMargaretHuntHillBridge(horizonY, sketchP, midnight) {
    const bridgeP = clamp01((sketchP - 0.25) / 0.68);
    if (bridgeP <= 0) return;

    const inkColor = midnight > 0.55 ? '#efe7d8' : '#17181c';
    const cableColor = midnight > 0.55 ? 'rgba(230, 180, 80, 0.44)' : 'rgba(23, 24, 28, 0.3)';

    const deckY = horizonY + 8;
    const leftX = width * 0.04;
    const rightX = width * 0.96;

    // 3D perspective bridge deck + shadow edge
    drawHandLine(ctx, leftX, deckY, rightX, deckY, bridgeP, {
      color: inkColor,
      width: 1.7,
      jitter: 0.45,
      seed: 301
    });
    drawHandLine(ctx, leftX, deckY + 5, rightX, deckY + 5, bridgeP, {
      color: cableColor,
      width: 0.9,
      jitter: 0.35,
      seed: 302
    });

    const archCenterX = width * 0.47;
    const archSpan = width * 0.34;
    const archPeakY = horizonY - height * 0.27;
    const startX = archCenterX - archSpan * 0.5;
    const endX = archCenterX + archSpan * 0.5;

    // Dual offset 3D parabolic steel arch ribs
    [0, 7].forEach((offsetX, layerIdx) => {
      ctx.save();
      ctx.strokeStyle = layerIdx === 0 ? inkColor : cableColor;
      ctx.lineWidth = layerIdx === 0 ? 2.1 : 1.15;
      ctx.beginPath();
      const steps = 40;
      const maxStep = Math.floor(steps * bridgeP);
      for (let i = 0; i <= maxStep; i++) {
        const t = i / steps;
        const px = lerp(startX + offsetX, endX + offsetX, t);
        const py = deckY - Math.sin(t * Math.PI) * (deckY - archPeakY);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    });

    const cableP = clamp01((bridgeP - 0.35) / 0.65);
    if (cableP > 0) {
      const cableCount = 22;
      for (let i = 1; i < cableCount; i++) {
        const t = i / cableCount;
        if (t > cableP) break;
        const ax = lerp(startX, endX, t);
        const ay = deckY - Math.sin(t * Math.PI) * (deckY - archPeakY);
        const dx = lerp(archCenterX - width * 0.26, archCenterX + width * 0.26, t);

        drawHandLine(ctx, ax, ay, dx, deckY, 1, {
          color: cableColor,
          width: 0.8,
          jitter: 0.25,
          seed: 400 + i
        });
      }
    }
  }

  function drawTrinityReflection(horizonY, midnight, timeSec) {
    const waterTop = horizonY + 13;
    const waterH = height - waterTop;
    if (waterH <= 0) return;

    ctx.save();
    const waterGrad = ctx.createLinearGradient(0, waterTop, 0, height);
    waterGrad.addColorStop(0, midnight > 0.45 ? 'rgba(18, 30, 52, 0.55)' : 'rgba(222, 212, 194, 0.45)');
    waterGrad.addColorStop(1, midnight > 0.45 ? 'rgba(10, 16, 28, 0.85)' : 'rgba(206, 194, 174, 0.65)');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, waterTop, width, waterH);

    const rippleCount = 26;
    for (let i = 0; i < rippleCount; i++) {
      const ratio = i / rippleCount;
      const ry = waterTop + ratio * ratio * waterH * 0.92 + 6;
      const wave = prefersReducedMotion ? 0 : Math.sin(timeSec * 1.4 + i * 0.9) * 6;
      const span = lerp(width * 0.14, width * 0.42, ratio);
      const cx = width * 0.48 + wave;

      ctx.strokeStyle =
        midnight > 0.45
          ? `rgba(230, 180, 80, ${0.26 * (1 - ratio * 0.5)})`
          : `rgba(23, 24, 28, ${0.18 * (1 - ratio * 0.5)})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(cx - span * 0.5, ry);
      ctx.lineTo(cx + span * 0.5, ry);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFireworks(scrollProgress, timeSec) {
    fireworkBursts.forEach((fw, idx) => {
      const local = clamp01((scrollProgress - fw.triggerScroll) / 0.24);
      if (local <= 0.01) return;

      const cx = fw.nx * width;
      const cy = fw.ny * height;
      const expand = smoothstep(0, 0.65, local);
      const fade = 1 - smoothstep(0.72, 1.0, local) * 0.55;
      const r = fw.radius * expand;

      ctx.save();
      ctx.globalAlpha = fade;

      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 1.15);
      glow.addColorStop(0, 'rgba(246, 214, 134, 0.34)');
      glow.addColorStop(1, 'rgba(246, 214, 134, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < fw.rays; i++) {
        const angle = (i / fw.rays) * Math.PI * 2 + idx * 0.2;
        const innerR = r * 0.16;
        const outerR = r * (0.78 + 0.22 * Math.sin(i * 3 + timeSec * 2));
        const x1 = cx + Math.cos(angle) * innerR;
        const y1 = cy + Math.sin(angle) * innerR;
        const x2 = cx + Math.cos(angle) * outerR;
        const y2 = cy + Math.sin(angle) * outerR + expand * 7;

        ctx.strokeStyle = fw.color;
        ctx.lineWidth = i % 2 === 0 ? 1.35 : 0.85;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(
          (x1 + x2) * 0.5,
          (y1 + y2) * 0.5 - 3,
          x2,
          y2
        );
        ctx.stroke();

        ctx.fillStyle = '#fff5d6';
        ctx.beginPath();
        ctx.arc(x2, y2, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
  }

  function render(timeMs, scrollProgress, introElapsedSec) {
    const timeSec = (timeMs || 0) * 0.001;
    ctx.clearRect(0, 0, width, height);

    const autoSketch = prefersReducedMotion ? 1 : smoothstep(0.15, 2.7, introElapsedSec);
    const scrollSketch = smoothstep(0.0, 0.22, scrollProgress);
    const sketchP = Math.max(autoSketch, scrollSketch);

    const midnight = smoothstep(0.06, 0.52, scrollProgress);
    const horizonY = height * 0.67;

    drawSkyAndStars(midnight, timeSec);
    drawSkyline(horizonY, sketchP, midnight, timeSec);
    drawMargaretHuntHillBridge(horizonY, sketchP, midnight);
    drawTrinityReflection(horizonY, midnight, timeSec);
    drawFireworks(scrollProgress, timeSec);
  }

  return { resize, render };
}
