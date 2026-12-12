// Plate 04: The Architect's Desk, Multi-Agent Systems & Looking Ahead to 2027
// Hand-drawn fountain-pen, cobalt-blueprint & gold-leaf atelier illustration:
// - Wide arched studio window looking out onto the pre-dawn Dallas horizon & 2027 crescent moon
// - An architect's wooden drafting table with cross-hatched shadow depth
// - Open leather-bound sketchbook & brass inkwell with feather quill
// - Floating above the desk: a luminous hand-inked 8-node Multi-Agent Reasoning Graph
//   (representing Kairon, LabGenie consensus graphs & ParkingPro systems) whose edges
//   illuminate in 24k gold leaf as the viewer scrolls toward 2027.

import {
  clamp01,
  drawHandLine,
  drawHatchBlock,
  lerp,
  seededRandom,
  smoothstep
} from './ink-primitives.js';

export function createScene04Renderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(20270101);
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 1280;
  let height = 720;
  let dpr = 1;

  // Hand-drawn multi-agent reasoning graph nodes hovering above the drafting desk
  const graphNodes = [
    { id: 'ORCH', nx: 0.5, ny: 0.43, r: 9, gold: true },
    { id: 'NLI', nx: 0.36, ny: 0.37, r: 6.5, gold: false },
    { id: 'RISK', nx: 0.64, ny: 0.37, r: 6.5, gold: false },
    { id: 'RAG', nx: 0.31, ny: 0.49, r: 6, gold: false },
    { id: 'GATE', nx: 0.69, ny: 0.49, r: 6, gold: false },
    { id: 'EXEC', nx: 0.42, ny: 0.53, r: 6, gold: true },
    { id: 'EVAL', nx: 0.58, ny: 0.53, r: 6, gold: true }
  ];

  const graphEdges = [
    [0, 1],
    [0, 2],
    [0, 5],
    [0, 6],
    [1, 3],
    [2, 4],
    [3, 5],
    [4, 6],
    [5, 6],
    [1, 2]
  ];

  const starMotifs = Array.from({ length: 18 }, () => ({
    rx: 0.28 + rand() * 0.44,
    ry: 0.24 + rand() * 0.24,
    size: 1.4 + rand() * 1.8,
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

  function drawStudioWindow(deskY, buildP, dawn2027, timeSec) {
    if (buildP <= 0) return;

    const minDim = Math.min(width, height);
    const winW = Math.min(width * 0.54, minDim * 0.84);
    const winH = minDim * 0.42;
    const cx = width * 0.5;
    const leftX = cx - winW * 0.5;
    const rightX = cx + winW * 0.5;
    const archSpringY = deskY - winH * 0.62;
    const archR = winW * 0.5;

    const frameP = clamp01(buildP / 0.6);
    ctx.save();

    // Twilight-to-2027-dawn sky wash inside the arched atelier window
    if (frameP > 0.2) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(leftX, deskY);
      ctx.lineTo(leftX, archSpringY);
      ctx.arc(cx, archSpringY, archR, Math.PI, 0);
      ctx.lineTo(rightX, deskY);
      ctx.closePath();
      ctx.clip();

      const skyGrad = ctx.createLinearGradient(0, archSpringY - archR, 0, deskY);
      skyGrad.addColorStop(0, `rgba(22, 38, 66, ${lerp(0.26, 0.14, dawn2027) * frameP})`);
      skyGrad.addColorStop(0.58, `rgba(54, 82, 114, ${lerp(0.16, 0.12, dawn2027) * frameP})`);
      skyGrad.addColorStop(1, `rgba(228, 174, 78, ${lerp(0.14, 0.34, dawn2027) * frameP})`);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(leftX, archSpringY - archR, winW, winH + archR);

      // Subtle pre-dawn stars & delicate crescent moon
      starMotifs.forEach((st) => {
        const twinkle = 0.5 + 0.5 * Math.sin(timeSec * 2.2 + st.phase);
        ctx.fillStyle = `rgba(212, 148, 42, ${0.65 * twinkle * frameP})`;
        ctx.beginPath();
        ctx.arc(st.rx * width, st.ry * height, st.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // Gold-leaf crescent moon in upper-right arch
      const moonX = cx + archR * 0.48;
      const moonY = archSpringY - archR * 0.38;
      ctx.fillStyle = `rgba(232, 176, 72, ${0.85 * frameP})`;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lerp(0.26, 0.14, dawn2027) > 0.2 ? '#d7dce2' : '#efe7d8';
      ctx.beginPath();
      ctx.arc(moonX + 5, moonY - 3, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Hand-inked arched window mullions & casement frame
    drawHandLine(ctx, leftX, deskY, leftX, archSpringY, frameP, { color: '#17181c', width: 1.6, seed: 101 });
    drawHandLine(ctx, rightX, deskY, rightX, archSpringY, frameP, { color: '#17181c', width: 1.6, seed: 102 });

    ctx.strokeStyle = '#17181c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, archSpringY, archR, Math.PI, Math.PI + Math.PI * frameP);
    ctx.stroke();

    // Inner casement mullions
    const mullionP = smoothstep(0.35, 0.85, buildP);
    if (mullionP > 0) {
      drawHandLine(ctx, cx - winW * 0.18, deskY, cx - winW * 0.18, archSpringY - archR * 0.92, mullionP, {
        color: 'rgba(23, 24, 28, 0.48)',
        width: 1.0,
        seed: 103
      });
      drawHandLine(ctx, cx + winW * 0.18, deskY, cx + winW * 0.18, archSpringY - archR * 0.92, mullionP, {
        color: 'rgba(23, 24, 28, 0.48)',
        width: 1.0,
        seed: 104
      });
      drawHandLine(ctx, leftX, archSpringY, rightX, archSpringY, mullionP, {
        color: 'rgba(23, 24, 28, 0.55)',
        width: 1.15,
        seed: 105
      });
    }

    ctx.restore();
  }

  function drawArchitectWorkbench(deskY, buildP, dawn2027, timeSec) {
    const deskP = smoothstep(0.18, 0.85, buildP);
    if (deskP <= 0) return;

    const cx = width * 0.5;
    const deskSpan = width * 0.44 * deskP;

    // Tactile warm parchment/oak tabletop fill
    ctx.save();
    ctx.fillStyle = `rgba(236, 227, 212, ${0.96 * deskP})`;
    ctx.fillRect(cx - deskSpan, deskY, deskSpan * 2, height - deskY);

    drawHatchBlock(ctx, cx - deskSpan + 12, deskY + 12, deskSpan * 2 - 24, height - deskY - 20, deskP, {
      color: 'rgba(23, 24, 28, 0.14)',
      spacing: 8,
      angle: 0
    });
    ctx.restore();

    // Double-ruled tabletop edge
    drawHandLine(ctx, cx - deskSpan, deskY, cx + deskSpan, deskY, 1, {
      color: '#17181c',
      width: 1.75,
      seed: 201
    });
    drawHandLine(ctx, cx - deskSpan * 0.96, deskY + 6, cx + deskSpan * 0.96, deskY + 6, 1, {
      color: 'rgba(197, 139, 42, 0.6)',
      width: 1.0,
      seed: 202
    });

    // Open Leather-Bound Sketchbook & Brass Inkwell on Desk
    const propP = smoothstep(0.5, 1.0, buildP);
    if (propP > 0) {
      const bookW = Math.min(220, width * 0.22);
      const bookH = 34;
      const bookTop = deskY - 6;

      // Left & right open folio pages in perspective
      ctx.save();
      ctx.fillStyle = '#faf6ee';
      ctx.strokeStyle = '#17181c';
      ctx.lineWidth = 1.25;

      // Left page
      ctx.beginPath();
      ctx.moveTo(cx, bookTop + 4);
      ctx.quadraticCurveTo(cx - bookW * 0.25, bookTop - 6, cx - bookW * 0.5, bookTop + 2);
      ctx.lineTo(cx - bookW * 0.54, bookTop + bookH);
      ctx.quadraticCurveTo(cx - bookW * 0.25, bookTop + bookH - 5, cx, bookTop + bookH + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Right page
      ctx.beginPath();
      ctx.moveTo(cx, bookTop + 4);
      ctx.quadraticCurveTo(cx + bookW * 0.25, bookTop - 6, cx + bookW * 0.5, bookTop + 2);
      ctx.lineTo(cx + bookW * 0.54, bookTop + bookH);
      ctx.quadraticCurveTo(cx + bookW * 0.25, bookTop + bookH - 5, cx, bookTop + bookH + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Gold ribbon bookmark draping over desk edge
      ctx.strokeStyle = '#c58b2a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx, bookTop + bookH + 2);
      ctx.quadraticCurveTo(cx + 8, bookTop + bookH + 22, cx + 3, bookTop + bookH + 38);
      ctx.stroke();

      // Brass Inkwell & Upright Fountain Nib to the right of the sketchbook
      const wellX = cx + bookW * 0.68;
      const wellY = deskY + 12;
      ctx.fillStyle = 'rgba(35, 66, 107, 0.85)';
      ctx.strokeStyle = '#17181c';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(wellX - 11, wellY - 12, 22, 16, 3);
      ctx.fill();
      ctx.stroke();

      // Fountain pen resting diagonally in the inkwell
      drawHandLine(ctx, wellX, wellY - 8, wellX + 26, wellY - 46, propP, {
        color: '#c58b2a',
        width: 2.0,
        jitter: 0.3,
        seed: 222
      });

      // Warm Brass Desk Lamp on Left Edge casting golden pool
      const lampBaseX = cx - bookW * 0.78;
      const lampBaseY = deskY + 14;
      drawHandLine(ctx, lampBaseX - 14, lampBaseY, lampBaseX + 14, lampBaseY, propP, {
        color: '#17181c',
        width: 2.2,
        seed: 230
      });
      drawHandLine(ctx, lampBaseX, lampBaseY, lampBaseX - 10, lampBaseY - 68, propP, {
        color: '#17181c',
        width: 1.6,
        seed: 231
      });
      drawHandLine(ctx, lampBaseX - 10, lampBaseY - 68, lampBaseX + 18, lampBaseY - 84, propP, {
        color: '#17181c',
        width: 1.5,
        seed: 232
      });

      // Lamp shade & warm ambient glow
      const shadeX = lampBaseX + 22;
      const shadeY = lampBaseY - 80;
      const lampGlow = ctx.createRadialGradient(shadeX, shadeY + 14, 4, shadeX + 18, shadeY + 55, 110);
      lampGlow.addColorStop(0, `rgba(238, 184, 78, ${0.34 * propP})`);
      lampGlow.addColorStop(1, 'rgba(238, 184, 78, 0)');
      ctx.fillStyle = lampGlow;
      ctx.beginPath();
      ctx.arc(shadeX + 18, shadeY + 55, 110, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#c58b2a';
      ctx.beginPath();
      ctx.moveTo(shadeX - 10, shadeY);
      ctx.lineTo(shadeX + 14, shadeY - 8);
      ctx.lineTo(shadeX + 22, shadeY + 8);
      ctx.lineTo(shadeX - 4, shadeY + 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    // Floating Multi-Agent Architecture Graph sketched in Cobalt & Gold Leaf above the open folio
    const graphP = smoothstep(0.45, 1.0, buildP);
    if (graphP > 0) {
      ctx.save();
      const nodesPos = graphNodes.map((n, idx) => ({
        ...n,
        x: n.nx * width + Math.cos(timeSec * 1.1 + idx) * 3.5,
        y: n.ny * height + Math.sin(timeSec * 1.3 + idx * 1.4) * 3.5
      }));

      // Edges
      graphEdges.forEach(([aIdx, bIdx], eIdx) => {
        const edgeP = smoothstep(eIdx * 0.05, eIdx * 0.05 + 0.45, graphP);
        if (edgeP <= 0) return;

        const a = nodesPos[aIdx];
        const b = nodesPos[bIdx];
        const isLit = dawn2027 > 0.25 && (a.gold || b.gold);
        drawHandLine(ctx, a.x, a.y, b.x, b.y, edgeP, {
          color: isLit ? `rgba(197, 139, 42, ${lerp(0.45, 0.9, dawn2027)})` : 'rgba(35, 66, 107, 0.42)',
          width: isLit ? 1.35 : 0.95,
          jitter: 0.4,
          seed: 500 + eIdx
        });
      });

      // Nodes
      nodesPos.forEach((n, idx) => {
        const nodeP = smoothstep(idx * 0.06, idx * 0.06 + 0.35, graphP);
        if (nodeP <= 0) return;

        ctx.fillStyle = n.gold ? '#d4942a' : '#23426b';
        ctx.strokeStyle = '#faf6ee';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * nodeP, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (nodeP > 0.75) {
          ctx.font = '700 9px ui-monospace, monospace';
          ctx.fillStyle = 'rgba(23, 24, 28, 0.72)';
          ctx.fillText(n.id, n.x - 11, n.y - n.r - 5);
        }
      });

      ctx.restore();
    }
  }

  function render(timeMs, scrollProgress, localActiveSec) {
    const timeSec = (timeMs || 0) * 0.001;
    ctx.clearRect(0, 0, width, height);

    const autoBuild = prefersReducedMotion ? 1 : smoothstep(0.15, 2.3, localActiveSec);
    const scrollBuild = smoothstep(0.0, 0.32, scrollProgress);
    const buildP = Math.max(autoBuild, scrollBuild);

    // Scroll illuminates the multi-agent graph in gold leaf and warms the window into 2027 dawn
    const dawn2027 = smoothstep(0.22, 0.88, scrollProgress);
    const deskY = height * 0.73;

    drawStudioWindow(deskY, buildP, dawn2027, timeSec);
    drawArchitectWorkbench(deskY, buildP, dawn2027, timeSec);
  }

  return { resize, render };
}
