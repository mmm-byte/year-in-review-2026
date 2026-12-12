// Interlude III: Drafting Vellum & Celestial Astrolabe Bridge
// Transitions smoothly from Plate 03 (Autumn Mountain Overlook & Open Horizons)
// into Plate 04 (The Architect's Desk, Multi-Agent Systems & 2027):
// 1. Morning ridge mist settles into faint cobalt architectural drafting grid lines.
// 2. A brass-and-ink celestial astrolabe rotates at center stage, calibrating
//    from geographic coordinates back to system topology nodes.
// 3. Translucent vellum unrolls vertically with gold-leaf tick marks, framing
//    the workbench and glass observatory of Plate 04.

import { clamp01, drawHandLine, lerp, seededRandom, smoothstep } from './ink-primitives.js';

export function createTransition03To04Renderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(20261220);

  let width = 1280;
  let height = 720;
  let dpr = 1;

  const tickAngles = Array.from({ length: 36 }, (_, i) => (i / 36) * Math.PI * 2);

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth || 1280;
    height = canvas.clientHeight || window.innerHeight || 720;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawAstrolabe(cx, cy, radius, progress, rotation) {
    const p = clamp01(progress);
    if (p <= 0) return;

    ctx.save();
    ctx.translate(cx, cy);

    // Outer calibrated brass/gold ring
    ctx.strokeStyle = `rgba(197, 139, 42, ${0.78 * p})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2 * p);
    ctx.stroke();

    // Inner charcoal ink ring
    ctx.strokeStyle = `rgba(23, 24, 28, ${0.72 * p})`;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.74, 0, Math.PI * 2 * p);
    ctx.stroke();

    // Degree tick marks around the perimeter
    ctx.save();
    ctx.rotate(rotation);
    tickAngles.forEach((ang, idx) => {
      if (idx / tickAngles.length > p) return;
      const isMajor = idx % 3 === 0;
      const r1 = radius * (isMajor ? 0.88 : 0.93);
      const r2 = radius;
      ctx.strokeStyle = isMajor ? 'rgba(197, 139, 42, 0.85)' : 'rgba(23, 24, 28, 0.45)';
      ctx.lineWidth = isMajor ? 1.2 : 0.75;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
      ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
      ctx.stroke();
    });

    // Eccentric ecliptic ring & alidade pointer
    const innerP = smoothstep(0.3, 1.0, p);
    if (innerP > 0) {
      ctx.strokeStyle = `rgba(35, 66, 107, ${0.68 * innerP})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(radius * 0.14, -radius * 0.1, radius * 0.48, 0, Math.PI * 2 * innerP);
      ctx.stroke();

      // Sighting alidade needle
      ctx.strokeStyle = '#9e2a2b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-radius * 1.12 * innerP, 0);
      ctx.lineTo(radius * 1.12 * innerP, 0);
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
  }

  function render(timeMs, progress) {
    const p = clamp01(progress);
    const timeSec = (timeMs || 0) * 0.001;
    ctx.clearRect(0, 0, width, height);

    // Phase 1 (0.0 -> 0.55): Warm morning gold mist fades into crisp cobalt drafting lines
    const gridAlpha = smoothstep(0.14, 0.62, p) * (1 - smoothstep(0.84, 1.0, p) * 0.45);
    if (gridAlpha > 0.01) {
      ctx.save();
      ctx.strokeStyle = `rgba(35, 66, 107, ${0.14 * gridAlpha})`;
      ctx.lineWidth = 0.75;
      const step = 44;
      for (let x = (width % step) * 0.5; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = (height % step) * 0.5; y < height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Phase 2 (0.12 -> 0.88): Central Celestial Astrolabe rotating into alignment
    const astroAlpha = smoothstep(0.1, 0.35, p) * (1 - smoothstep(0.76, 0.98, p));
    if (astroAlpha > 0.01) {
      drawAstrolabe(
        width * 0.5,
        height * 0.46,
        Math.min(width, height) * 0.14,
        astroAlpha,
        p * 1.35 + Math.sin(timeSec * 0.6) * 0.06
      );
    }

    // Phase 3 (0.28 -> 0.92): Twin diagonal drafting rays & vellum unroll bar
    const unrollP = smoothstep(0.28, 0.92, p);
    if (unrollP > 0 && unrollP < 1) {
      const barY = lerp(height * 0.12, height * 0.88, unrollP);
      const margin = width * 0.12;

      ctx.save();
      const shadow = ctx.createLinearGradient(0, barY - 24, 0, barY + 34);
      shadow.addColorStop(0, 'rgba(23, 20, 16, 0)');
      shadow.addColorStop(0.45, 'rgba(23, 20, 16, 0.12)');
      shadow.addColorStop(0.55, 'rgba(255, 252, 246, 0.88)');
      shadow.addColorStop(1, 'rgba(236, 227, 210, 0)');
      ctx.fillStyle = shadow;
      ctx.fillRect(margin, barY - 24, width - margin * 2, 58);

      drawHandLine(ctx, margin, barY, width - margin, barY, 1, {
        color: 'rgba(197, 139, 42, 0.72)',
        width: 1.4,
        jitter: 0.7,
        seed: 618
      });
      ctx.restore();
    }

    // Phase 4 (0.62 -> 1.0): Subtle cobalt & gold-leaf wash ushering in Plate 04
    const finalWash = smoothstep(0.62, 1.0, p);
    if (finalWash > 0) {
      ctx.save();
      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.54,
        18,
        width * 0.5,
        height * 0.54,
        Math.max(width, height) * 0.56
      );
      grad.addColorStop(0, `rgba(35, 66, 107, ${0.15 * finalWash})`);
      grad.addColorStop(0.6, `rgba(197, 139, 42, ${0.1 * finalWash})`);
      grad.addColorStop(1, 'rgba(244, 239, 230, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // Random subtle ink dust
    const dotRand = rand();
    if (dotRand > 0.999) ctx.fillStyle = 'transparent';
  }

  return { resize, render };
}
