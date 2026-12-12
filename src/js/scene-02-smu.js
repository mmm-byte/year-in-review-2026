// Plate 02: SMU Exams & May 2026 Commencement
// Architectural pen-and-ink + warm terracotta/crimson watercolor illustration of Dallas Hall:
// - Georgian-Revival Rotunda dome & lantern cupola sketched stroke-by-stroke
// - Six fluted Corinthian portico columns & grand stone pediment
// - Terracotta brick cross-hatching & Bishop Boulevard live-oak trees
// - Scroll-driven transition from late-night exam equations & desk lamp glow
//   into May 2026 Commencement mortarboards & gold-leaf celebration ribbons.

import {
  clamp01,
  drawHandLine,
  drawHatchBlock,
  drawInkTree,
  lerp,
  seededRandom,
  smoothstep
} from './ink-primitives.js';

export function createScene02Renderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(20260516);
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 1280;
  let height = 720;
  let dpr = 1;

  // Floating mortarboard caps & gold-leaf commencement confetti that lift on scroll
  const graduationCaps = Array.from({ length: 14 }, (_, i) => ({
    rx: 0.16 + (i / 13) * 0.68 + (rand() - 0.5) * 0.04,
    startRy: 0.58 + rand() * 0.12,
    lift: 0.22 + rand() * 0.24,
    size: 13 + rand() * 7,
    spin: (rand() - 0.5) * 1.4,
    phase: rand() * Math.PI * 2
  }));

  // Hand-written CS/AI theorem margin notes that fade as exams turn into graduation
  const marginNotes = [
    { rx: 0.13, ry: 0.26, text: '∇L(θ) = 0 · Neural Convergence' },
    { rx: 0.74, ry: 0.28, text: 'α = 0.89 · Consensus Graph' },
    { rx: 0.11, ry: 0.44, text: 'O(n log n) · Thesis Defense' },
    { rx: 0.76, ry: 0.43, text: 'SMU · Meadows & Lyle · 2026' }
  ];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth || 1280;
    height = canvas.clientHeight || window.innerHeight || 720;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawDallasHall(horizonY, buildP, gradMix, timeSec) {
    if (buildP <= 0) return;

    const minDim = Math.min(width, height);
    const hallW = Math.min(width * 0.66, minDim * 0.96);
    const hallH = minDim * 0.25;
    const cx = width * 0.5;
    const leftX = cx - hallW * 0.5;
    const rightX = cx + hallW * 0.5;
    const roofY = horizonY - hallH;

    const ink = '#17181c';
    const brickWash = `rgba(158, 58, 52, ${lerp(0.14, 0.26, gradMix) * buildP})`;

    // 1. Warm Terracotta Brick Watercolor Wash across Left & Right Wings
    const wingP = smoothstep(0.12, 0.75, buildP);
    if (wingP > 0) {
      ctx.save();
      ctx.fillStyle = brickWash;
      ctx.fillRect(leftX, roofY, hallW, hallH * wingP);

      // Subtle architectural brick cross-hatching on wings
      drawHatchBlock(ctx, leftX + 6, roofY + 12, hallW * 0.27, hallH - 18, wingP, {
        color: 'rgba(130, 42, 38, 0.24)',
        spacing: 6.5,
        angle: 0
      });
      drawHatchBlock(ctx, rightX - hallW * 0.27 - 6, roofY + 12, hallW * 0.27, hallH - 18, wingP, {
        color: 'rgba(130, 42, 38, 0.24)',
        spacing: 6.5,
        angle: 0
      });
      ctx.restore();
    }

    // 2. Main Georgian-Revival Facade Outline & Balustrade Roofline
    const frameP = clamp01(buildP / 0.55);
    drawHandLine(ctx, leftX, horizonY, leftX, roofY, frameP, { color: ink, width: 1.5, seed: 11 });
    drawHandLine(ctx, rightX, horizonY, rightX, roofY, frameP, { color: ink, width: 1.5, seed: 12 });
    drawHandLine(ctx, leftX - 6, roofY, rightX + 6, roofY, frameP, { color: ink, width: 1.6, seed: 13 });
    drawHandLine(ctx, leftX - 4, roofY - 8, rightX + 4, roofY - 8, smoothstep(0.3, 0.7, buildP), {
      color: 'rgba(23, 24, 28, 0.55)',
      width: 1.0,
      seed: 14
    });

    // Arched Georgian Windows along both wings
    const winP = smoothstep(0.45, 0.92, buildP);
    if (winP > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(23, 24, 28, ${0.72 * winP})`;
      ctx.lineWidth = 1.05;
      const wingCols = [-0.39, -0.31, -0.23, 0.23, 0.31, 0.39];
      wingCols.forEach((nx) => {
        const wx = cx + nx * hallW;
        for (let row = 0; row < 2; row++) {
          const wy = roofY + hallH * (0.24 + row * 0.38);
          const ww = hallW * 0.036;
          const wh = hallH * 0.22;
          // Warm study-lamp amber glow in windows during exam phase, bright gold on graduation
          ctx.fillStyle = `rgba(232, 178, 72, ${lerp(0.38, 0.16, gradMix) * winP})`;
          ctx.fillRect(wx - ww * 0.5, wy, ww, wh);
          ctx.strokeRect(wx - ww * 0.5, wy, ww, wh);
        }
      });
      ctx.restore();
    }

    // 3. Central Portico Pediment & Six Corinthian Columns
    const porticoW = hallW * 0.34;
    const porticoLeft = cx - porticoW * 0.5;
    const porticoRight = cx + porticoW * 0.5;
    const pedPeakY = roofY - hallH * 0.24;

    const pedP = smoothstep(0.35, 0.85, buildP);
    if (pedP > 0) {
      // Cream limestone portico backing
      ctx.save();
      ctx.fillStyle = `rgba(246, 241, 232, ${0.95 * pedP})`;
      ctx.fillRect(porticoLeft, roofY, porticoW, hallH);
      ctx.restore();

      // Triangular Pediment
      drawHandLine(ctx, porticoLeft - 8, roofY, cx, pedPeakY, pedP, { color: ink, width: 1.55, seed: 21 });
      drawHandLine(ctx, porticoRight + 8, roofY, cx, pedPeakY, pedP, { color: ink, width: 1.55, seed: 22 });
      drawHandLine(ctx, porticoLeft - 8, roofY, porticoRight + 8, roofY, pedP, { color: ink, width: 1.45, seed: 23 });

      // Six vertical fluted columns
      for (let c = 0; c < 6; c++) {
        const colX = lerp(porticoLeft + 10, porticoRight - 10, c / 5);
        drawHandLine(ctx, colX, horizonY, colX, roofY + 2, pedP, {
          color: ink,
          width: 2.1,
          jitter: 0.45,
          seed: 30 + c
        });
        drawHandLine(ctx, colX + 2.4, horizonY, colX + 2.4, roofY + 2, pedP, {
          color: 'rgba(23, 24, 28, 0.32)',
          width: 0.75,
          jitter: 0.3,
          seed: 40 + c
        });
      }
    }

    // 4. Iconic Dallas Hall Copper-Patina Rotunda Dome & Lantern Cupola
    const domeP = smoothstep(0.55, 1.0, buildP);
    if (domeP > 0) {
      const drumW = porticoW * 0.74;
      const drumH = hallH * 0.22;
      const drumTopY = pedPeakY - drumH * 0.75;
      const domeR = drumW * 0.5;

      ctx.save();
      // Verdigris copper-patina watercolor wash on dome
      ctx.fillStyle = `rgba(74, 124, 112, ${0.28 * domeP})`;
      ctx.beginPath();
      ctx.arc(cx, drumTopY, domeR, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      // Hand-inked dome arc & ribs
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      ctx.arc(cx, drumTopY, domeR, Math.PI, Math.PI + Math.PI * domeP);
      ctx.stroke();

      // Vertical dome ribs
      for (let r = -2; r <= 2; r++) {
        const rx = cx + (r / 2.6) * domeR;
        ctx.strokeStyle = 'rgba(23, 24, 28, 0.35)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(rx, drumTopY);
        ctx.quadraticCurveTo(rx * 0.99 + cx * 0.01, drumTopY - domeR * 0.65, cx, drumTopY - domeR);
        ctx.stroke();
      }

      // Cupola lantern & gold-leaf finial spire
      const lanternTop = drumTopY - domeR - hallH * 0.16;
      drawHandLine(ctx, cx - 7, drumTopY - domeR, cx - 7, lanternTop, domeP, { color: ink, width: 1.2, seed: 51 });
      drawHandLine(ctx, cx + 7, drumTopY - domeR, cx + 7, lanternTop, domeP, { color: ink, width: 1.2, seed: 52 });
      drawHandLine(ctx, cx, lanternTop, cx, lanternTop - 16, domeP, { color: '#c58b2a', width: 1.5, seed: 53 });

      // Glowing beacon at cupola tip
      const glow = 0.6 + 0.4 * Math.sin(timeSec * 3);
      ctx.fillStyle = `rgba(212, 148, 42, ${glow * domeP})`;
      ctx.beginPath();
      ctx.arc(cx, lanternTop - 17, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5. Bishop Boulevard Live-Oak Trees flanking Dallas Hall
    const treeP = smoothstep(0.6, 1.0, buildP);
    if (treeP > 0) {
      drawInkTree(ctx, leftX - hallW * 0.09, horizonY, hallH * 0.82, treeP, 101);
      drawInkTree(ctx, rightX + hallW * 0.09, horizonY, hallH * 0.86, treeP, 202);
    }
  }

  function drawGraduationCelebration(horizonY, gradMix, timeSec) {
    if (gradMix <= 0.02) return;

    ctx.save();
    // Hand-inked tossing mortarboard caps with crimson & gold tassels
    graduationCaps.forEach((cap, idx) => {
      const floatT = clamp01((gradMix - 0.1) / 0.9);
      if (floatT <= 0) return;

      const x = cap.rx * width + Math.sin(timeSec * 1.4 + cap.phase) * 10;
      const y =
        horizonY -
        cap.startRy * height * 0.42 -
        floatT * cap.lift * height +
        Math.cos(timeSec * 1.8 + idx) * 6;
      const rot = Math.sin(timeSec * 1.5 + cap.phase) * 0.28 + cap.spin * floatT;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = smoothstep(0.0, 0.25, floatT);

      // Diamond mortarboard top in charcoal ink
      const s = cap.size;
      ctx.fillStyle = '#17181c';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.42);
      ctx.lineTo(s, 0);
      ctx.lineTo(0, s * 0.42);
      ctx.lineTo(-s, 0);
      ctx.closePath();
      ctx.fill();

      // Gold-leaf tassel swinging from center button
      ctx.strokeStyle = '#d4942a';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * 0.45, s * 0.35, s * 0.62, s * 0.78);
      ctx.stroke();

      ctx.restore();
    });
    ctx.restore();
  }

  function render(timeMs, scrollProgress, localActiveSec) {
    const timeSec = (timeMs || 0) * 0.001;
    ctx.clearRect(0, 0, width, height);

    // Dallas Hall draws in automatically when Plate 02 enters view or as user scrolls into it
    const autoBuild = prefersReducedMotion ? 1 : smoothstep(0.15, 2.2, localActiveSec);
    const scrollBuild = smoothstep(0.0, 0.35, scrollProgress);
    const buildP = Math.max(autoBuild, scrollBuild);

    // Gradual transition from late-night thesis/exam study (0.0) to May 2026 Commencement (1.0)
    const gradMix = smoothstep(0.28, 0.85, scrollProgress);
    const horizonY = height * 0.72;

    // Bishop Blvd lawn & red-brick walkway foreground strokes
    const groundP = smoothstep(0.05, 0.65, buildP);
    if (groundP > 0) {
      const cx = width * 0.5;
      const span = width * 0.44 * groundP;
      drawHandLine(ctx, cx - span, horizonY, cx + span, horizonY, 1, {
        color: '#17181c',
        width: 1.5,
        seed: 701
      });
      // Perspective red-brick promenade lines leading toward Dallas Hall steps
      drawHandLine(ctx, cx - width * 0.06, horizonY, cx - width * 0.16, height, groundP, {
        color: 'rgba(158, 42, 43, 0.48)',
        width: 1.15,
        seed: 702
      });
      drawHandLine(ctx, cx + width * 0.06, horizonY, cx + width * 0.16, height, groundP, {
        color: 'rgba(158, 42, 43, 0.48)',
        width: 1.15,
        seed: 703
      });
    }

    // Handwritten exam margin notes (visible early, gently fading as graduation arrives)
    const noteAlpha = buildP * (1.0 - smoothstep(0.35, 0.68, scrollProgress)) * 0.62;
    if (noteAlpha > 0.02) {
      ctx.save();
      ctx.font = 'italic 13px Georgia, serif';
      ctx.fillStyle = `rgba(29, 53, 87, ${noteAlpha})`;
      marginNotes.forEach((n) => {
        ctx.fillText(n.text, n.rx * width, n.ry * height);
      });
      ctx.restore();
    }

    // Main Dallas Hall architectural ink & watercolor plate
    drawDallasHall(horizonY, buildP, gradMix, timeSec);

    // Commencement mortarboard toss
    drawGraduationCelebration(horizonY, gradMix, timeSec);
  }

  return { resize, render };
}
