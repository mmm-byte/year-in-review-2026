// Shared Fountain-Pen Ink, Cross-Hatch & Botanical Drawing Primitives

export function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function drawHandLine(ctx, x1, y1, x2, y2, progress, options = {}) {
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

export function drawHatchBlock(ctx, x, y, w, h, progress, options = {}) {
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

export function drawInkTree(ctx, baseX, baseY, height, progress, seed = 41) {
  const p = clamp01(progress);
  if (p <= 0) return;

  const rand = seededRandom(seed);
  const trunkH = height * 0.42;
  const canopyR = height * 0.38;

  // Trunk
  drawHandLine(ctx, baseX, baseY, baseX + (rand() - 0.5) * 4, baseY - trunkH * clamp01(p * 1.5), 1, {
    color: '#231f1d',
    width: 2.1,
    jitter: 0.6,
    seed
  });

  // Scumbled ink foliage clusters
  const leafP = smoothstep(0.35, 1.0, p);
  if (leafP > 0) {
    ctx.save();
    const cy = baseY - trunkH - canopyR * 0.45;
    // Soft sage-olive watercolor wash under foliage
    const grad = ctx.createRadialGradient(baseX, cy, 4, baseX, cy, canopyR * 1.15);
    grad.addColorStop(0, `rgba(62, 92, 68, ${0.26 * leafP})`);
    grad.addColorStop(0.7, `rgba(88, 114, 78, ${0.14 * leafP})`);
    grad.addColorStop(1, 'rgba(88, 114, 78, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(baseX, cy, canopyR * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Hand-sketched contour loops
    ctx.strokeStyle = `rgba(28, 36, 28, ${0.78 * leafP})`;
    ctx.lineWidth = 1.05;
    for (let k = 0; k < 5; k++) {
      const ox = (rand() - 0.5) * canopyR * 0.85;
      const oy = (rand() - 0.5) * canopyR * 0.55;
      const r = canopyR * (0.42 + rand() * 0.28) * leafP;
      ctx.beginPath();
      ctx.arc(baseX + ox, cy + oy, r, 0.2, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.restore();
  }
}
