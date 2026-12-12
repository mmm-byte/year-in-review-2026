// Hand-Drawn Architectural Pen-and-Ink + Watercolor + Gold-Leaf Atelier Renderer
// Draws Downtown Dallas live stroke-by-stroke on archival cotton paper,
// then blooms Prussian-indigo midnight wash & gold-leaf New Year fireworks.

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// Organic fountain-pen stroke helper with subtle nib pressure & hand tremor
function drawHandLine(ctx, x1, y1, x2, y2, progress, options = {}) {
  const p = clamp01(progress);
  if (p <= 0) return;

  const {
    color = '#17181c',
    width = 1.25,
    jitter = 0.75,
    seed = 1,
    overshoot = 0
  } = options;

  const rand = seededRandom(seed);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return;

  const nx = -dy / len;
  const ny = dx / len;
  const steps = Math.max(4, Math.min(28, Math.floor(len / 14)));

  const startFrac = overshoot > 0 ? -overshoot / len : 0;
  const endFrac = p + (overshoot > 0 && p > 0.96 ? overshoot / len : 0);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = lerp(startFrac, endFrac, i / steps);
    const wave = (rand() - 0.5) * jitter * Math.sin((i / steps) * Math.PI);
    const px = x1 + dx * t + nx * wave;
    const py = y1 + dy * t + ny * wave;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

// Hand-drawn cross-hatching for architectural shadow faces
function drawHatchBlock(ctx, x, y, w, h, progress, options = {}) {
  const p = clamp01(progress);
  if (p <= 0 || w < 2 || h < 2) return;

  const {
    color = 'rgba(23, 24, 28, 0.34)',
    spacing = 6,
    angle = -0.58,
    width = 0.85
  } = options;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h * p);
  ctx.clip();

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';

  const diag = Math.hypot(w, h);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;

  ctx.beginPath();
  for (let d = -diag; d <= diag; d += spacing) {
    const px = cx + d * cos;
    const py = cy + d * sin;
    ctx.moveTo(px - sin * diag, py + cos * diag);
    ctx.lineTo(px + sin * diag, py - cos * diag);
  }
  ctx.stroke();
  ctx.restore();
}

export function createScene01Renderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(20261231);
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 1280;
  let height = 720;
  let dpr = 1;
  let lastTimeMs = null;

  // Pre-seed delicate watercolor wash blooms & gold-leaf sparks
  const washBlobs = Array.from({ length: 14 }, (_, i) => ({
    rx: 0.14 + rand() * 0.72,
    ry: 0.16 + rand() * 0.42,
    radius: 0.14 + rand() * 0.18,
    hue: i % 3 === 0 ? 'rgba(25, 48, 84, 0.16)' : i % 3 === 1 ? 'rgba(42, 68, 108, 0.12)' : 'rgba(197, 139, 42, 0.08)',
    phase: rand() * Math.PI * 2
  }));

  // Hand-drawn gold-leaf & vermilion New Year firework bursts in the sky
  const bursts = [
    { rx: 0.25, ry: 0.27, radius: 0.11, rays: 46, delay: 2.35, color: '#d4942a', accent: '#b84a39' },
    { rx: 0.74, ry: 0.24, radius: 0.125, rays: 54, delay: 2.65, color: '#e2a63b', accent: '#28527a' },
    { rx: 0.52, ry: 0.19, radius: 0.14, rays: 62, delay: 2.95, color: '#c98824', accent: '#a83c32' },
    { rx: 0.16, ry: 0.37, radius: 0.075, rays: 32, delay: 3.35, color: '#d89b34', accent: '#2d5a88' },
    { rx: 0.84, ry: 0.35, radius: 0.08, rays: 34, delay: 3.55, color: '#c88622', accent: '#9e382e' }
  ].map((b) => ({
    ...b,
    spokes: Array.from({ length: b.rays }, (_, idx) => {
      const baseAngle = (idx / b.rays) * Math.PI * 2 + (rand() - 0.5) * 0.09;
      return {
        angle: baseAngle,
        lenFactor: 0.55 + rand() * 0.52,
        droop: 0.14 + rand() * 0.22,
        hasDot: rand() > 0.32,
        isAccent: rand() > 0.72,
        seed: 500 + idx * 17
      };
    })
  }));

  // Architectural Dallas Skyline Plate Definitions (normalized to viewport width & horizon line)
  // Ordered back-to-front so overlapping pen lines have authentic architectural depth
  const skylineBuildings = [
    // Background mid-rise silhouettes
    { nx: -0.39, nw: 0.042, nh: 0.14, style: 'flat', delay: 0.35, shadowSide: 'right' },
    { nx: -0.33, nw: 0.048, nh: 0.19, style: 'stepped', delay: 0.45, shadowSide: 'right' },
    { nx: 0.31, nw: 0.046, nh: 0.18, style: 'flat', delay: 0.52, shadowSide: 'left' },
    { nx: 0.37, nw: 0.04, nh: 0.13, style: 'flat', delay: 0.58, shadowSide: 'left' },

    // Hero Dallas Landmarks
    // 1. Fountain Place (slanted faceted prism)
    { nx: -0.25, nw: 0.056, nh: 0.27, style: 'fountain', delay: 0.72, shadowSide: 'right' },
    // 2. Bank of America Plaza (tallest landmark with signature green/gold illuminated vertical outline)
    { nx: -0.155, nw: 0.064, nh: 0.37, style: 'bofa', delay: 0.88, shadowSide: 'right' },
    // 3. Renaissance / Elm Place mid-tower
    { nx: -0.075, nw: 0.048, nh: 0.22, style: 'flat', delay: 1.02, shadowSide: 'right' },
    // 4. Comerica Bank Tower (stepped art-deco crown)
    { nx: 0.135, nw: 0.06, nh: 0.33, style: 'comerica', delay: 1.15, shadowSide: 'left' },
    // 5. Chase Tower / Keyhole & Spire neighbor
    { nx: 0.225, nw: 0.054, nh: 0.26, style: 'spire', delay: 1.28, shadowSide: 'left' },
    // 6. Low foreground civic/bridge structures
    { nx: -0.29, nw: 0.052, nh: 0.09, style: 'low', delay: 1.38, shadowSide: 'right' },
    { nx: 0.27, nw: 0.055, nh: 0.095, style: 'low', delay: 1.44, shadowSide: 'left' }
  ];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth || 1280;
    height = canvas.clientHeight || window.innerHeight || 720;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawWatercolorSky(nightMix, timeSec) {
    if (nightMix <= 0.005) return;

    ctx.save();
    // Deep Prussian blue & twilight sepia wash across upper sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.72);
    skyGrad.addColorStop(0, `rgba(14, 24, 44, ${0.92 * nightMix})`);
    skyGrad.addColorStop(0.55, `rgba(26, 44, 76, ${0.78 * nightMix})`);
    skyGrad.addColorStop(0.88, `rgba(68, 56, 52, ${0.42 * nightMix})`);
    skyGrad.addColorStop(1, 'rgba(244, 239, 230, 0)');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height * 0.74);

    // Organic wet-on-wet pigment blooms
    for (const blob of washBlobs) {
      const bx = blob.rx * width + Math.sin(timeSec * 0.25 + blob.phase) * 14;
      const by = blob.ry * height * 0.65;
      const rad = blob.radius * Math.max(width, height);
      const g = ctx.createRadialGradient(bx, by, rad * 0.08, bx, by, rad);
      g.addColorStop(0, blob.hue);
      g.addColorStop(1, 'rgba(24, 42, 72, 0)');
      ctx.globalAlpha = nightMix;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBuildingInk(b, horizonY, introSec, nightMix, panX) {
    const drawP = prefersReducedMotion ? 1 : smoothstep(b.delay, b.delay + 0.85, introSec);
    if (drawP <= 0) return;

    const minDim = Math.min(width, height);
    const scaleW = Math.max(width * 0.86, 760);
    const cx = width * 0.5 + b.nx * scaleW + panX;
    const w = b.nw * scaleW;
    const h = b.nh * minDim * 1.15;
    const x = cx - w * 0.5;
    const topY = horizonY - h;

    const inkColor = nightMix > 0.55 ? 'rgba(245, 238, 224, 0.88)' : '#17181c';
    const faintInk = nightMix > 0.55 ? 'rgba(245, 238, 224, 0.34)' : 'rgba(23, 24, 28, 0.32)';

    // Subtle opaque paper/twilight fill inside tower silhouette so back towers don't bleed through
    const fillP = smoothstep(0.25, 0.95, drawP);
    if (fillP > 0) {
      ctx.save();
      ctx.fillStyle =
        nightMix > 0.55
          ? `rgba(18, 27, 46, ${0.88 * fillP})`
          : `rgba(241, 235, 223, ${0.94 * fillP})`;
      ctx.fillRect(x, horizonY - h * fillP, w, h * fillP);
      ctx.restore();
    }

    // Left & Right vertical structural ink lines rising from the Trinity horizon
    const riseP = clamp01(drawP / 0.65);
    const curTopY = horizonY - h * riseP;
    drawHandLine(ctx, x, horizonY, x, curTopY, 1, {
      color: inkColor,
      width: 1.45,
      jitter: 0.8,
      seed: Math.floor(Math.abs(b.nx * 1000)) + 11,
      overshoot: 4
    });
    drawHandLine(ctx, x + w, horizonY, x + w, curTopY, 1, {
      color: inkColor,
      width: 1.45,
      jitter: 0.8,
      seed: Math.floor(Math.abs(b.nx * 1000)) + 29,
      overshoot: 4
    });

    // Roofline & signature architectural crown details
    const roofP = smoothstep(0.55, 0.95, drawP);
    if (roofP > 0) {
      if (b.style === 'fountain') {
        // Slanted faceted roof of Fountain Place
        drawHandLine(ctx, x, topY + h * 0.1, x + w, topY, roofP, {
          color: inkColor,
          width: 1.4,
          seed: 101
        });
        drawHandLine(ctx, x, topY + h * 0.1, x + w * 0.65, topY + h * 0.24, roofP, {
          color: faintInk,
          width: 1.0,
          seed: 102
        });
      } else if (b.style === 'bofa') {
        // Bank of America Plaza double-tiered crown + signature illuminated edge
        drawHandLine(ctx, x, topY, x + w, topY, roofP, { color: inkColor, width: 1.5, seed: 201 });
        drawHandLine(ctx, x + w * 0.14, topY - h * 0.05, x + w * 0.86, topY - h * 0.05, roofP, {
          color: inkColor,
          width: 1.3,
          seed: 202
        });
        // Gold/emerald architectural trim glow as night falls
        if (nightMix > 0.15) {
          ctx.save();
          ctx.strokeStyle = `rgba(112, 232, 184, ${0.72 * nightMix * roofP})`;
          ctx.lineWidth = 1.8;
          ctx.strokeRect(x + 1.5, topY + 1.5, w - 3, h - 2);
          ctx.restore();
        }
      } else if (b.style === 'comerica') {
        // Comerica Bank Tower stepped crown
        drawHandLine(ctx, x, topY + h * 0.06, x + w, topY + h * 0.06, roofP, {
          color: inkColor,
          width: 1.35,
          seed: 301
        });
        drawHandLine(ctx, x + w * 0.18, topY, x + w * 0.82, topY, roofP, {
          color: inkColor,
          width: 1.4,
          seed: 302
        });
        drawHandLine(ctx, x + w * 0.18, topY + h * 0.06, x + w * 0.18, topY, roofP, {
          color: inkColor,
          width: 1.2,
          seed: 303
        });
        drawHandLine(ctx, x + w * 0.82, topY + h * 0.06, x + w * 0.82, topY, roofP, {
          color: inkColor,
          width: 1.2,
          seed: 304
        });
      } else if (b.style === 'spire') {
        drawHandLine(ctx, x, topY, x + w, topY, roofP, { color: inkColor, width: 1.4, seed: 401 });
        drawHandLine(ctx, x + w * 0.5, topY, x + w * 0.5, topY - h * 0.16, roofP, {
          color: inkColor,
          width: 1.15,
          seed: 402
        });
      } else {
        drawHandLine(ctx, x, topY, x + w, topY, roofP, { color: inkColor, width: 1.4, seed: 501 });
      }
    }

    // Architectural cross-hatching & vertical mullion pen lines
    const detailP = smoothstep(0.45, 1.0, drawP);
    if (detailP > 0) {
      const hatchX = b.shadowSide === 'right' ? x + w * 0.56 : x + 2;
      drawHatchBlock(ctx, hatchX, topY + 6, w * 0.42, h - 8, detailP, {
        color: nightMix > 0.55 ? 'rgba(230, 180, 80, 0.22)' : 'rgba(23, 24, 28, 0.24)',
        spacing: 5.5
      });

      // Vertical architectural mullions
      for (let m = 1; m <= 3; m++) {
        const mx = x + (w * m) / 4;
        drawHandLine(ctx, mx, horizonY, mx, horizonY - h * detailP, 1, {
          color: faintInk,
          width: 0.75,
          jitter: 0.45,
          seed: 700 + m * 19
        });
      }

      // Warm illuminated window flecks in gold leaf
      if (nightMix > 0.1) {
        const winRand = seededRandom(Math.floor(Math.abs(b.nx * 9000)) + 77);
        ctx.save();
        ctx.fillStyle = `rgba(235, 182, 82, ${0.75 * nightMix * detailP})`;
        for (let wy = topY + 12; wy < horizonY - 10; wy += 9) {
          for (let wx = x + 5; wx < x + w - 6; wx += 7) {
            if (winRand() < 0.34) {
              ctx.fillRect(wx, wy, 3.2, 2.2);
            }
          }
        }
        ctx.restore();
      }
    }
  }

  function drawReunionTowerInk(horizonY, introSec, nightMix, timeSec, panX) {
    const drawP = prefersReducedMotion ? 1 : smoothstep(1.25, 2.35, introSec);
    if (drawP <= 0) return;

    const minDim = Math.min(width, height);
    const cx = width * 0.5 + panX * 1.15;
    const shaftH = minDim * 0.32;
    const sphereY = horizonY - shaftH;
    const sphereR = Math.max(18, minDim * 0.036);

    const inkColor = nightMix > 0.55 ? '#f7f1e3' : '#17181c';
    const goldColor = '#d4942a';

    // Four slender structural legs rising to support the geodesic sphere
    const shaftP = clamp01(drawP / 0.65);
    const offsets = [-8, -2.8, 2.8, 8];
    offsets.forEach((off, idx) => {
      const topOff = off * 0.55;
      drawHandLine(
        ctx,
        cx + off,
        horizonY,
        lerp(cx + off, cx + topOff, shaftP),
        lerp(horizonY, sphereY + sphereR * 0.6, shaftP),
        1,
        {
          color: inkColor,
          width: idx === 1 || idx === 2 ? 1.5 : 1.1,
          jitter: 0.5,
          seed: 810 + idx
        }
      );
    });

    // Geodesic dome drawn with hand-inked latitude/longitude arcs & gold-leaf node dots
    const domeP = smoothstep(0.5, 1.0, drawP);
    if (domeP > 0) {
      ctx.save();
      // Subtle paper/midnight backdrop behind sphere
      ctx.fillStyle = nightMix > 0.55 ? 'rgba(18, 28, 48, 0.92)' : 'rgba(246, 241, 232, 0.96)';
      ctx.beginPath();
      ctx.arc(cx, sphereY, sphereR * domeP, 0, Math.PI * 2);
      ctx.fill();

      // Hand-inked outer double circle
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      ctx.arc(cx, sphereY, sphereR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * domeP);
      ctx.stroke();

      // Geodesic lattice lines
      if (domeP > 0.45) {
        const latP = smoothstep(0.45, 1.0, domeP);
        ctx.strokeStyle = nightMix > 0.55 ? 'rgba(235, 182, 82, 0.65)' : 'rgba(23, 24, 28, 0.42)';
        ctx.lineWidth = 0.9;
        for (let r = -0.6; r <= 0.6; r += 0.4) {
          ctx.beginPath();
          ctx.ellipse(cx, sphereY, sphereR * Math.abs(Math.cos(r * 1.1)), sphereR, r * 0.5, 0, Math.PI * 2 * latP);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.ellipse(cx, sphereY, sphereR, sphereR * 0.36, 0, 0, Math.PI * 2 * latP);
        ctx.stroke();

        // Illuminated Reunion Tower crown lights (pulsing warm gold)
        const pulse = 0.72 + 0.28 * Math.sin(timeSec * 2.6);
        const nodeCount = 16;
        for (let n = 0; n < nodeCount; n++) {
          const ang = (n / nodeCount) * Math.PI * 2 + timeSec * 0.25;
          const nx = cx + Math.cos(ang) * (sphereR + 3.5);
          const ny = sphereY + Math.sin(ang) * (sphereR + 3.5);
          ctx.fillStyle = nightMix > 0.2 ? `rgba(238, 184, 78, ${pulse * latP})` : `rgba(197, 139, 42, ${0.85 * latP})`;
          ctx.beginPath();
          ctx.arc(nx, ny, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Subtle hand-written architectural callout arrow & label next to Reunion Tower
    const noteP = smoothstep(2.1, 2.8, introSec);
    if (noteP > 0) {
      ctx.save();
      ctx.globalAlpha = noteP * 0.82;
      ctx.font = '500 17px "Caveat", cursive';
      ctx.fillStyle = goldColor;
      ctx.fillText('Reunion Tower · 12:00 AM', cx + sphereR + 18, sphereY - 6);
      drawHandLine(ctx, cx + sphereR + 6, sphereY - 2, cx + sphereR + 15, sphereY - 7, 1, {
        color: goldColor,
        width: 1.0,
        seed: 912
      });
      ctx.restore();
    }
  }

  function drawHandDrawnFireworks(introSec, nightMix, timeSec, panX) {
    const minDim = Math.min(width, height);

    bursts.forEach((b, bIdx) => {
      const localT = introSec - b.delay;
      if (localT <= 0 && !prefersReducedMotion) return;

      // Gentle looping bloom after initial reveal so the sky feels alive
      const cycleT = prefersReducedMotion ? 1.4 : localT < 2.6 ? localT : ((localT - 2.6) % 4.6);
      const expand = prefersReducedMotion ? 0.92 : smoothstep(0.0, 0.95, cycleT);
      const fade = prefersReducedMotion ? 0.9 : 1.0 - smoothstep(2.6, 4.4, cycleT);
      if (expand <= 0.01 || fade <= 0.01) return;

      const bx = b.rx * width + panX * 0.45;
      const by = b.ry * height;
      const maxR = b.radius * minDim;

      ctx.save();
      ctx.globalAlpha = fade * lerp(0.75, 1.0, nightMix);

      // Soft warm gold-leaf watercolor halo behind burst
      const halo = ctx.createRadialGradient(bx, by, 2, bx, by, maxR * expand * 1.15);
      halo.addColorStop(0, 'rgba(238, 186, 86, 0.24)');
      halo.addColorStop(0.55, 'rgba(197, 139, 42, 0.08)');
      halo.addColorStop(1, 'rgba(197, 139, 42, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(bx, by, maxR * expand * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Pen-and-gold-leaf starburst strokes with delicate willow gravity droop
      for (let s = 0; s < b.spokes.length; s++) {
        const sp = b.spokes[s];
        const r = maxR * sp.lenFactor * expand;
        const droopY = Math.pow(expand, 1.8) * maxR * sp.droop;
        const ex = bx + Math.cos(sp.angle) * r;
        const ey = by + Math.sin(sp.angle) * r + droopY;

        const strokeCol = sp.isAccent ? b.accent : b.color;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = sp.isAccent ? 1.05 : 1.25;
        ctx.lineCap = 'round';

        ctx.beginPath();
        const midX = lerp(bx, ex, 0.52);
        const midY = lerp(by, ey, 0.46) - droopY * 0.25;
        ctx.moveTo(lerp(bx, ex, 0.14), lerp(by, ey, 0.14));
        ctx.quadraticCurveTo(midX, midY, ex, ey);
        ctx.stroke();

        // Gold-leaf ink tip fleck
        if (sp.hasDot && expand > 0.35) {
          const twinkle = 0.65 + 0.35 * Math.sin(timeSec * 6.5 + s * 1.7 + bIdx);
          ctx.fillStyle = strokeCol;
          ctx.globalAlpha = fade * twinkle;
          ctx.beginPath();
          ctx.arc(ex, ey, 1.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = fade * lerp(0.75, 1.0, nightMix);
        }
      }
      ctx.restore();
    });
  }

  function drawTrinityRiverReflection(horizonY, introSec, nightMix, timeSec, panX) {
    const lineP = prefersReducedMotion ? 1 : smoothstep(0.05, 0.95, introSec);
    if (lineP <= 0) return;

    const inkColor = nightMix > 0.55 ? 'rgba(245, 238, 224, 0.82)' : '#17181c';
    const waterTop = horizonY + 2;
    const waterH = height - waterTop;

    // Subtle ink-wash tint in the Trinity River below the horizon
    if (nightMix > 0.08) {
      ctx.save();
      const riverGrad = ctx.createLinearGradient(0, waterTop, 0, height);
      riverGrad.addColorStop(0, `rgba(22, 36, 62, ${0.48 * nightMix})`);
      riverGrad.addColorStop(1, `rgba(12, 20, 36, ${0.78 * nightMix})`);
      ctx.fillStyle = riverGrad;
      ctx.fillRect(0, waterTop, width, waterH);
      ctx.restore();
    }

    // Main double-ruled horizon stroke drawn from center outward
    const halfSpan = width * 0.44 * lineP;
    const cx = width * 0.5;
    drawHandLine(ctx, cx - halfSpan, horizonY, cx + halfSpan, horizonY, 1, {
      color: inkColor,
      width: 1.6,
      jitter: 0.6,
      seed: 12
    });
    drawHandLine(ctx, cx - halfSpan * 0.88, horizonY + 4, cx + halfSpan * 0.88, horizonY + 4, 1, {
      color: nightMix > 0.55 ? 'rgba(235, 182, 82, 0.45)' : 'rgba(23, 24, 28, 0.28)',
      width: 0.9,
      jitter: 0.5,
      seed: 19
    });

    // Margaret Hunt Hill Bridge delicate parabolic arch silhouette on the left Trinity bank
    const bridgeP = prefersReducedMotion ? 1 : smoothstep(1.5, 2.4, introSec);
    if (bridgeP > 0) {
      const bxStart = width * 0.08 + panX * 0.75;
      const bxEnd = width * 0.27 + panX * 0.75;
      const archPeakY = horizonY - Math.min(width, height) * 0.11;

      ctx.save();
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      const segs = 24;
      for (let i = 0; i <= segs; i++) {
        const t = (i / segs) * bridgeP;
        const px = lerp(bxStart, bxEnd, t);
        const py = horizonY - Math.sin(t * Math.PI) * (horizonY - archPeakY);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Fine stay cables fanned from the arch
      ctx.strokeStyle = nightMix > 0.55 ? 'rgba(245, 238, 224, 0.28)' : 'rgba(23, 24, 28, 0.22)';
      ctx.lineWidth = 0.7;
      for (let c = 2; c <= 10; c += 2) {
        const t = c / 12;
        if (t > bridgeP) break;
        const ax = lerp(bxStart, bxEnd, t);
        const ay = horizonY - Math.sin(t * Math.PI) * (horizonY - archPeakY);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(lerp(bxStart, bxEnd, t * 0.96), horizonY);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Horizontal ink & gold-leaf ripple strokes reflecting the skyline in the Trinity River
    const rippleP = prefersReducedMotion ? 1 : smoothstep(1.1, 2.5, introSec);
    if (rippleP > 0) {
      const rRand = seededRandom(4040);
      ctx.save();
      for (let i = 0; i < 46; i++) {
        const rowT = i / 46;
        if (rowT > rippleP) break;

        const ry = waterTop + 12 + rowT * (waterH * 0.78);
        const spread = (1 - rowT * 0.55) * width * 0.34;
        const rx = width * 0.5 + (rRand() - 0.5) * spread * 1.6 + Math.sin(timeSec * 1.1 + i) * 6 + panX * 0.6;
        const rw = (18 + rRand() * 68) * (1 - rowT * 0.45);
        const isGold = rRand() > 0.55 && nightMix > 0.2;

        ctx.strokeStyle = isGold
          ? `rgba(226, 168, 66, ${(0.55 - rowT * 0.35) * nightMix})`
          : nightMix > 0.55
            ? `rgba(245, 238, 224, ${0.32 - rowT * 0.2})`
            : `rgba(23, 24, 28, ${0.34 - rowT * 0.22})`;
        ctx.lineWidth = 1.15 - rowT * 0.45;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rx - rw * 0.5, ry);
        ctx.lineTo(rx + rw * 0.5, ry);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function render(timeMs, scrollProgress, introSec) {
    const timeSec = (timeMs || 0) * 0.001;
    lastTimeMs = timeMs;

    ctx.clearRect(0, 0, width, height);

    // Night watercolor wash blooms automatically after ink structure forms (2.0s -> 3.4s)
    // and deepens further as the viewer scrolls into midnight
    const autoNight = prefersReducedMotion ? 0.55 : smoothstep(1.95, 3.35, introSec) * 0.52;
    const nightMix = clamp01(autoNight + scrollProgress * 0.48);

    // Subtle parallax camera glide on scroll
    const horizonY = height * lerp(0.66, 0.62, scrollProgress);
    const panX = lerp(0, -width * 0.045, scrollProgress);

    // 1. Watercolor twilight wash
    drawWatercolorSky(nightMix, timeSec);

    // 2. Gold-leaf & vermilion New Year fireworks sketched behind the skyline
    drawHandDrawnFireworks(introSec, nightMix, timeSec, panX);

    // 3. Hand-inked Downtown Dallas skyline towers
    for (const b of skylineBuildings) {
      drawBuildingInk(b, horizonY, introSec, nightMix, panX);
    }

    // 4. Reunion Tower centerpiece
    drawReunionTowerInk(horizonY, introSec, nightMix, timeSec, panX);

    // 5. Trinity River horizon, Margaret Hunt Hill Bridge & ink/gold reflections
    drawTrinityRiverReflection(horizonY, introSec, nightMix, timeSec, panX);
  }

  return { resize, render };
}
