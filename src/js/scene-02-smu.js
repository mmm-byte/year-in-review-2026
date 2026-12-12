// Plate 02: SMU Exams & May 2026 Commencement
// Hand-drawn fountain-pen, crimson & gold-leaf atelier illustration with 3D depth:
// - Dallas Hall's Neoclassical portico rendered with 3D extruded columns & stepped stylobate
// - Rotunda dome & lantern cupola
// - Rotating 3D wireframe polyhedron & M.S. CS Mortarboard Cap + Diploma Scroll

import {
  clamp01,
  drawHandLine,
  drawHatchBlock,
  lerp,
  seededRandom,
  smoothstep
} from './ink-primitives.js';
import { drawExtruded3DPrism, drawRotating3DPolyhedron } from './depth-3d.js';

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

  const goldPetals = Array.from({ length: 34 }, () => ({
    nx: 0.18 + rand() * 0.64,
    ny: 0.2 + rand() * 0.45,
    vx: (rand() - 0.5) * 0.06,
    vy: 0.03 + rand() * 0.06,
    size: 2.2 + rand() * 2.6,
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

  function drawDallasHall(groundY, buildP, celebration) {
    if (buildP <= 0) return;

    const cx = width * 0.5;
    const minDim = Math.min(width, height);
    const wingSpan = Math.min(width * 0.42, minDim * 0.62);
    const porticoW = wingSpan * 0.56;
    const colH = minDim * 0.23;
    const entablatureY = groundY - colH - 18;
    const pedimentPeakY = entablatureY - minDim * 0.095;
    const domeR = porticoW * 0.44;

    const ink = '#17181c';
    const crimson = `rgba(158, 42, 43, ${lerp(0.14, 0.34, celebration)})`;
    const gold = '#c58b2a';

    // 1. Grand Approach Steps (Stylobate)
    const stepP = clamp01(buildP / 0.28);
    if (stepP > 0) {
      for (let s = 0; s < 4; s++) {
        const sw = porticoW * (1.28 - s * 0.05);
        const sy = groundY - s * 4.5;
        drawHandLine(ctx, cx - sw * 0.5, sy, cx + sw * 0.5, sy, stepP, {
          color: ink,
          width: s === 0 ? 1.6 : 1.0,
          jitter: 0.4,
          seed: 10 + s
        });
      }
    }

    // 2. Flanking Georgian Red-Brick Wings rendered as 3D Extruded Prisms
    const wingP = smoothstep(0.14, 0.52, buildP);
    if (wingP > 0) {
      const wingH = colH * 0.86;
      const wingW = (wingSpan - porticoW * 0.52);

      // Left Wing 3D Prism
      drawExtruded3DPrism(ctx, {
        x: cx - wingSpan,
        y: groundY - 14,
        w: wingW,
        h: wingH,
        depthX: -12,
        depthY: -7,
        progress: wingP,
        frontFill: 'rgba(234, 224, 210, 0.94)',
        sideFill: 'rgba(198, 184, 166, 0.96)',
        topFill: 'rgba(246, 240, 230, 0.98)',
        strokeColor: ink,
        seed: 20
      });

      // Right Wing 3D Prism
      drawExtruded3DPrism(ctx, {
        x: cx + porticoW * 0.52,
        y: groundY - 14,
        w: wingW,
        h: wingH,
        depthX: 12,
        depthY: -7,
        progress: wingP,
        frontFill: 'rgba(234, 224, 210, 0.94)',
        sideFill: 'rgba(198, 184, 166, 0.96)',
        topFill: 'rgba(246, 240, 230, 0.98)',
        strokeColor: ink,
        seed: 24
      });

      if (wingP > 0.55) {
        const curWingTop = groundY - 14 - wingH * wingP;
        drawHatchBlock(ctx, cx - wingSpan + 6, curWingTop + 8, wingW - 12, wingH * wingP - 14, wingP, {
          color: crimson,
          spacing: 6,
          angle: 0.08
        });
        drawHatchBlock(ctx, cx + porticoW * 0.52 + 6, curWingTop + 8, wingW - 12, wingH * wingP - 14, wingP, {
          color: crimson,
          spacing: 6,
          angle: 0.08
        });
      }
    }

    // 3. Six 3D Extruded Corinthian Columns
    const colP = smoothstep(0.24, 0.65, buildP);
    if (colP > 0) {
      const colTop = groundY - 18 - colH * colP;
      const colCount = 6;
      for (let i = 0; i < colCount; i++) {
        const t = i / (colCount - 1);
        const colX = lerp(cx - porticoW * 0.44, cx + porticoW * 0.44, t);
        // Column shadow shaft + main shaft
        drawHandLine(ctx, colX + 3, groundY - 18, colX + 3, colTop, 1, {
          color: 'rgba(23, 24, 28, 0.25)',
          width: 1.4,
          jitter: 0.25,
          seed: 55 + i
        });
        drawHandLine(ctx, colX - 2.5, groundY - 18, colX - 2.5, colTop, 1, {
          color: ink,
          width: 1.35,
          jitter: 0.35,
          seed: 40 + i
        });
        drawHandLine(ctx, colX + 1.5, groundY - 18, colX + 1.5, colTop, 1, {
          color: ink,
          width: 1.0,
          jitter: 0.35,
          seed: 50 + i
        });

        if (colP > 0.85) {
          drawHandLine(ctx, colX - 5, colTop, colX + 5, colTop, 1, {
            color: gold,
            width: 1.5,
            jitter: 0.2,
            seed: 60 + i
          });
        }
      }
    }

    // 4. Classical Triangular Pediment & Entablature
    const pedP = smoothstep(0.46, 0.78, buildP);
    if (pedP > 0) {
      const leftPedX = cx - porticoW * 0.52;
      const rightPedX = cx + porticoW * 0.52;

      drawHandLine(ctx, leftPedX, entablatureY, rightPedX, entablatureY, pedP, {
        color: ink,
        width: 1.6,
        seed: 70
      });
      drawHandLine(ctx, leftPedX, entablatureY - 5, rightPedX, entablatureY - 5, pedP, {
        color: gold,
        width: 1.1,
        seed: 71
      });
      drawHandLine(ctx, leftPedX, entablatureY - 5, cx, pedimentPeakY, pedP, {
        color: ink,
        width: 1.65,
        seed: 72
      });
      drawHandLine(ctx, rightPedX, entablatureY - 5, cx, pedimentPeakY, pedP, {
        color: ink,
        width: 1.65,
        seed: 73
      });
    }

    // 5. Rotunda Drum, Dome & Lantern Cupola
    const domeP = smoothstep(0.62, 1.0, buildP);
    if (domeP > 0) {
      const drumBaseY = pedimentPeakY + 4;
      const drumH = domeR * 0.42;
      const drumTopY = drumBaseY - drumH;

      drawHandLine(ctx, cx - domeR * 0.92, drumBaseY, cx - domeR * 0.92, drumTopY, domeP, {
        color: ink,
        width: 1.35,
        seed: 80
      });
      drawHandLine(ctx, cx + domeR * 0.92, drumBaseY, cx + domeR * 0.92, drumTopY, domeP, {
        color: ink,
        width: 1.35,
        seed: 81
      });

      ctx.save();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, drumTopY, domeR * 0.92, Math.PI, Math.PI + Math.PI * domeP);
      ctx.stroke();

      for (let r = -2; r <= 2; r++) {
        ctx.strokeStyle = 'rgba(197, 139, 42, 0.55)';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.ellipse(
          cx,
          drumTopY,
          Math.abs(r) * domeR * 0.28 + 3,
          domeR * 0.92,
          0,
          Math.PI,
          Math.PI + Math.PI * domeP
        );
        ctx.stroke();
      }

      if (domeP > 0.8) {
        const cupolaBase = drumTopY - domeR * 0.92;
        drawHandLine(ctx, cx - 7, cupolaBase, cx - 7, cupolaBase - 14, 1, { color: ink, width: 1.2, seed: 85 });
        drawHandLine(ctx, cx + 7, cupolaBase, cx + 7, cupolaBase - 14, 1, { color: ink, width: 1.2, seed: 86 });
        drawHandLine(ctx, cx, cupolaBase - 14, cx, cupolaBase - 26, 1, { color: gold, width: 1.6, seed: 87 });
      }
      ctx.restore();
    }
  }

  function drawCommencementCrest(groundY, celebration, timeSec) {
    if (celebration <= 0.02) return;

    const cx = width * 0.5;
    const capY = groundY + height * 0.11;
    const bob = prefersReducedMotion ? 0 : Math.sin(timeSec * 1.8) * 3;

    ctx.save();
    ctx.globalAlpha = celebration;

    // 3D Wireframe Geometric Astrolabe Halo behind the Mortarboard
    drawRotating3DPolyhedron(ctx, {
      cx,
      cy: capY + bob,
      radius: 56 * celebration,
      rotX: 0.55,
      rotY: timeSec * 0.5,
      alpha: 0.35 * celebration,
      inkColor: 'rgba(29, 53, 87, 0.4)',
      goldColor: '#c58b2a'
    });

    // Mortarboard Diamond Top
    const boardW = 68;
    const boardH = 22;
    ctx.fillStyle = '#1d3557';
    ctx.strokeStyle = '#17181c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, capY - boardH + bob);
    ctx.lineTo(cx + boardW, capY + bob);
    ctx.lineTo(cx, capY + boardH + bob);
    ctx.lineTo(cx - boardW, capY + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Skullcap band
    ctx.fillStyle = '#162842';
    ctx.beginPath();
    ctx.moveTo(cx - 32, capY + 8 + bob);
    ctx.lineTo(cx - 28, capY + 26 + bob);
    ctx.quadraticCurveTo(cx, capY + 34 + bob, cx + 28, capY + 26 + bob);
    ctx.lineTo(cx + 32, capY + 8 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crimson & Gold Tassel draped to the right
    ctx.strokeStyle = '#9e2a2b';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(cx, capY + bob);
    ctx.quadraticCurveTo(cx + 36, capY + 4 + bob, cx + 46, capY + 28 + bob);
    ctx.stroke();

    ctx.fillStyle = '#c58b2a';
    ctx.beginPath();
    ctx.arc(cx, capY + bob, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Rolled Parchment Diploma tied with Crimson Ribbon below cap
    const scrollY = capY + 48 + bob * 0.5;
    ctx.fillStyle = '#faf5eb';
    ctx.strokeStyle = '#17181c';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(cx - 54, scrollY - 8, 108, 16, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#9e2a2b';
    ctx.fillRect(cx - 5, scrollY - 9, 10, 18);

    // Floating Gold-Leaf Commencement Sparkles
    goldPetals.forEach((p, idx) => {
      const driftX = prefersReducedMotion ? 0 : Math.sin(timeSec * 1.3 + p.phase) * 14;
      const driftY = prefersReducedMotion ? 0 : ((timeSec * 22 + idx * 11) % 70) - 35;
      const px = p.nx * width + driftX;
      const py = p.ny * height + driftY;

      ctx.fillStyle = idx % 3 === 0 ? 'rgba(158, 42, 43, 0.62)' : 'rgba(214, 156, 46, 0.78)';
      ctx.beginPath();
      ctx.ellipse(px, py, p.size, p.size * 0.55, timeSec + p.phase, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  function render(timeMs, scrollProgress, localActiveSec) {
    const timeSec = (timeMs || 0) * 0.001;
    ctx.clearRect(0, 0, width, height);

    const autoBuild = prefersReducedMotion ? 1 : smoothstep(0.15, 2.4, localActiveSec);
    const scrollBuild = smoothstep(0.0, 0.35, scrollProgress);
    const buildP = Math.max(autoBuild, scrollBuild);

    const celebration = smoothstep(0.28, 0.85, scrollProgress);
    const groundY = height * 0.68;

    drawDallasHall(groundY, buildP, celebration);
    drawCommencementCrest(groundY, celebration, timeSec);
  }

  return { resize, render };
}
