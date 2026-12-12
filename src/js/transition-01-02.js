// Interlude I: Sketchbook Page-Turn & Compass Ink Bridge
// Seamlessly transitions from Plate 01 (Midnight Over Downtown Dallas)
// to Plate 02 (SMU Dallas Hall & May 2026 Commencement):
// 1. Midnight indigo wash lifts back into warm cotton-rag paper as an artist's pen
//    draws a dashed surveyor's ink path from the Trinity River north along Hillcrest Ave.
// 2. A translucent vellum folio curls across the viewport with soft paper shadow,
//    carrying a hand-drawn compass rose & coordinate callout (32.8412° N, 96.7845° W).
// 3. Crimson & gold watercolor ribbons bloom out as the page settles into SMU's main quad.

import { clamp01, drawHandLine, lerp, seededRandom, smoothstep } from './ink-primitives.js';

export function createTransition01To02Renderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(778899);

  let width = 1280;
  let height = 720;
  let dpr = 1;

  const dustMotifs = Array.from({ length: 28 }, (_, i) => ({
    rx: rand(),
    ry: rand(),
    r: 1.1 + rand() * 2.1,
    gold: i % 2 === 0,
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

  function drawCompassRose(cx, cy, radius, progress, angleOffset) {
    const p = clamp01(progress);
    if (p <= 0) return;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angleOffset);

    // Outer double surveyor rings
    ctx.strokeStyle = `rgba(23, 24, 28, ${0.78 * p})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2 * p);
    ctx.stroke();

    ctx.strokeStyle = `rgba(197, 139, 42, ${0.65 * p})`;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.82, 0, Math.PI * 2 * p);
    ctx.stroke();

    // Cardinal needles (North in SMU Crimson, E/S/W in charcoal ink)
    const needleP = smoothstep(0.25, 1.0, p);
    if (needleP > 0) {
      const dirs = [
        { ang: -Math.PI / 2, len: radius * 1.18, color: '#9e2a2b', label: 'N · HILLCREST' },
        { ang: 0, len: radius * 0.88, color: '#17181c', label: 'E' },
        { ang: Math.PI / 2, len: radius * 0.88, color: '#17181c', label: 'S · DOWNTOWN' },
        { ang: Math.PI, len: radius * 0.88, color: '#17181c', label: 'W' }
      ];

      dirs.forEach((d) => {
        const ex = Math.cos(d.ang) * d.len * needleP;
        const ey = Math.sin(d.ang) * d.len * needleP;
        ctx.strokeStyle = d.color;
        ctx.lineWidth = d.ang === -Math.PI / 2 ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      });
    }

    ctx.restore();
  }

  function render(timeMs, progress) {
    const p = clamp01(progress);
    const timeSec = (timeMs || 0) * 0.001;
    ctx.clearRect(0, 0, width, height);

    // Phase 1 (0.0 -> 0.42): Residual midnight indigo wash dissolves upward into daylight paper
    const residualNight = 1.0 - smoothstep(0.0, 0.42, p);
    if (residualNight > 0.01) {
      ctx.save();
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, `rgba(14, 24, 44, ${0.84 * residualNight})`);
      grad.addColorStop(0.65, `rgba(26, 44, 76, ${0.52 * residualNight})`);
      grad.addColorStop(1, 'rgba(244, 239, 230, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // Phase 2 (0.12 -> 0.78): Hand-inked curved route line & compass rose from Downtown to SMU
    const routeP = smoothstep(0.1, 0.65, p);
    if (routeP > 0) {
      const startX = width * 0.24;
      const startY = height * 0.72;
      const ctrlX = width * 0.48;
      const ctrlY = height * 0.34;
      const endX = width * 0.76;
      const endY = height * 0.44;

      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = 'rgba(23, 24, 28, 0.62)';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      const segs = 36;
      for (let i = 0; i <= segs; i++) {
        const t = (i / segs) * routeP;
        const inv = 1 - t;
        const px = inv * inv * startX + 2 * inv * t * ctrlX + t * t * endX;
        const py = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Origin & destination ink pins
      ctx.fillStyle = '#17181c';
      ctx.beginPath();
      ctx.arc(startX, startY, 3.5, 0, Math.PI * 2);
      ctx.fill();

      if (routeP > 0.92) {
        ctx.fillStyle = '#9e2a2b';
        ctx.beginPath();
        ctx.arc(endX, endY, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Handwritten surveyor annotations
      ctx.font = 'italic 13px Georgia, serif';
      ctx.fillStyle = 'rgba(23, 24, 28, 0.72)';
      ctx.fillText('Trinity River · 00:01', startX - 24, startY + 22);
      if (routeP > 0.85) {
        ctx.fillStyle = '#9e2a2b';
        ctx.fillText('Bishop Blvd & Dallas Hall · 32.8412° N', endX - 115, endY - 16);
      }
      ctx.restore();
    }

    // Center Compass Rose rotating gently as the folio turns
    const compassAlpha = smoothstep(0.15, 0.4, p) * (1 - smoothstep(0.75, 0.98, p));
    if (compassAlpha > 0.01) {
      drawCompassRose(
        width * 0.5,
        height * 0.48,
        Math.min(width, height) * 0.11,
        compassAlpha,
        (p - 0.3) * 0.45
      );
    }

    // Phase 3 (0.35 -> 1.0): Vellum Sketchbook Folio Curl Sweeping Right-to-Left
    const curlP = smoothstep(0.32, 0.98, p);
    if (curlP > 0 && curlP < 1) {
      const foldX = lerp(width * 1.06, -width * 0.08, curlP);
      const bandW = Math.min(180, width * 0.16);

      ctx.save();
      // Drop shadow cast onto the lower sheet by the turning vellum page
      const shadowGrad = ctx.createLinearGradient(foldX - bandW * 0.65, 0, foldX + bandW, 0);
      shadowGrad.addColorStop(0, 'rgba(23, 20, 16, 0)');
      shadowGrad.addColorStop(0.45, 'rgba(23, 20, 16, 0.16)');
      shadowGrad.addColorStop(0.55, 'rgba(255, 252, 245, 0.85)');
      shadowGrad.addColorStop(0.78, 'rgba(236, 227, 210, 0.55)');
      shadowGrad.addColorStop(1, 'rgba(236, 227, 210, 0)');

      ctx.fillStyle = shadowGrad;
      ctx.fillRect(foldX - bandW * 0.65, 0, bandW * 1.65, height);

      // Hairline gold-leaf edge along the turning sheet crease
      drawHandLine(ctx, foldX, 0, foldX, height, 1, {
        color: 'rgba(197, 139, 42, 0.65)',
        width: 1.4,
        jitter: 1.1,
        seed: 314
      });
      ctx.restore();
    }

    // Phase 4 (0.62 -> 1.0): Crimson & Gold watercolor wash blooming to herald Plate 02
    const heraldP = smoothstep(0.62, 1.0, p);
    if (heraldP > 0) {
      ctx.save();
      const wash = ctx.createRadialGradient(
        width * 0.5,
        height * 0.52,
        12,
        width * 0.5,
        height * 0.52,
        Math.max(width, height) * 0.55
      );
      wash.addColorStop(0, `rgba(158, 42, 43, ${0.14 * heraldP})`);
      wash.addColorStop(0.55, `rgba(197, 139, 42, ${0.11 * heraldP})`);
      wash.addColorStop(1, 'rgba(244, 239, 230, 0)');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // Floating gold-leaf & ink dust motes
    ctx.save();
    for (const m of dustMotifs) {
      const mx = m.rx * width + Math.sin(timeSec * 0.9 + m.phase) * 16;
      const my = m.ry * height + Math.cos(timeSec * 0.7 + m.phase) * 12;
      ctx.fillStyle = m.gold ? 'rgba(197, 139, 42, 0.36)' : 'rgba(23, 24, 28, 0.22)';
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  return { resize, render };
}
