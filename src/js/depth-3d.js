// 3D Sketchbook Depth & Isometric Architectural Geometry Primitives
// Provides true perspective projection, rotated 3D isometric cuboids/monoliths,
// 3D wireframe polyhedra, and tactile ink-ripple flourishes.

import { clamp01, drawHandLine } from './ink-primitives.js';

/**
 * Projects a 3D point (x, y, z) onto 2D canvas coordinates around vanishing point (vpX, vpY).
 * Positive z moves away from the viewer (depth foreshortening).
 */
export function project3D(x, y, z, vpX, vpY, focalLength = 760) {
  const safeZ = Math.max(-focalLength * 0.7, z);
  const scale = focalLength / (focalLength + safeZ);
  return {
    x: vpX + (x - vpX) * scale,
    y: vpY + (y - vpY) * scale,
    scale
  };
}

/**
 * Renders an extruded 3D architectural building/prism with shaded side face,
 * roof cap, and hand-inked edges for true spatial depth in skyline & campus plates.
 */
export function drawExtruded3DPrism(ctx, opts) {
  const {
    x,
    y,
    w,
    h,
    depthX = 14,
    depthY = -9,
    progress = 1,
    frontFill = 'rgba(234, 226, 212, 0.94)',
    sideFill = 'rgba(202, 191, 173, 0.96)',
    topFill = 'rgba(248, 244, 236, 0.98)',
    strokeColor = '#17181c',
    goldAccent = false,
    seed = 1
  } = opts;

  const p = clamp01(progress);
  if (p <= 0.01) return;

  const curH = h * p;
  const topY = y - curH;

  ctx.save();

  // Right/Side 3D extruded wall
  ctx.fillStyle = sideFill;
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w + depthX, y + depthY);
  ctx.lineTo(x + w + depthX, topY + depthY);
  ctx.lineTo(x + w, topY);
  ctx.closePath();
  ctx.fill();

  // Roof 3D cap
  ctx.fillStyle = topFill;
  ctx.beginPath();
  ctx.moveTo(x, topY);
  ctx.lineTo(x + depthX, topY + depthY);
  ctx.lineTo(x + w + depthX, topY + depthY);
  ctx.lineTo(x + w, topY);
  ctx.closePath();
  ctx.fill();

  // Front facade
  ctx.fillStyle = frontFill;
  ctx.fillRect(x, topY, w, curH);

  // Hand-inked 3D edges
  drawHandLine(ctx, x, y, x, topY, 1, { color: strokeColor, width: 1.2, jitter: 0.45, seed });
  drawHandLine(ctx, x + w, y, x + w, topY, 1, { color: strokeColor, width: 1.2, jitter: 0.45, seed: seed + 1 });
  drawHandLine(ctx, x, topY, x + w, topY, 1, { color: strokeColor, width: 1.25, jitter: 0.45, seed: seed + 2 });
  drawHandLine(ctx, x + w + depthX, y + depthY, x + w + depthX, topY + depthY, 1, {
    color: strokeColor,
    width: 1.05,
    jitter: 0.45,
    seed: seed + 3
  });
  drawHandLine(ctx, x, topY, x + depthX, topY + depthY, 1, {
    color: strokeColor,
    width: 1.0,
    jitter: 0.4,
    seed: seed + 4
  });
  drawHandLine(ctx, x + w, topY, x + w + depthX, topY + depthY, 1, {
    color: goldAccent ? '#c58b2a' : strokeColor,
    width: goldAccent ? 1.35 : 1.05,
    jitter: 0.4,
    seed: seed + 5
  });
  drawHandLine(ctx, x + depthX, topY + depthY, x + w + depthX, topY + depthY, 1, {
    color: goldAccent ? '#c58b2a' : strokeColor,
    width: goldAccent ? 1.35 : 1.05,
    jitter: 0.4,
    seed: seed + 6
  });

  ctx.restore();
}

/**
 * Renders a rotating 3D wireframe polyhedron (icosahedron / octahedron / compass ring)
 * drawn in fine fountain-pen ink & 24k gold leaf vertices.
 */
export function drawRotating3DPolyhedron(ctx, opts) {
  const {
    cx,
    cy,
    radius = 64,
    rotX = 0.4,
    rotY = 0.6,
    alpha = 1,
    inkColor = 'rgba(23, 24, 28, 0.55)',
    goldColor = '#c58b2a'
  } = opts;

  if (alpha <= 0.01) return;

  const t = (1 + Math.sqrt(5)) / 2;
  const rawVerts = [
    [-1, t, 0],
    [1, t, 0],
    [-1, -t, 0],
    [1, -t, 0],
    [0, -1, t],
    [0, 1, t],
    [0, -1, -t],
    [0, 1, -t],
    [t, 0, -1],
    [t, 0, 1],
    [-t, 0, -1],
    [-t, 0, 1]
  ];

  const edges = [
    [0, 11], [0, 5], [0, 1], [0, 7], [0, 10],
    [1, 5], [5, 11], [11, 10], [10, 7], [7, 1],
    [3, 9], [3, 4], [3, 2], [3, 6], [3, 8],
    [4, 9], [2, 4], [6, 2], [8, 6], [9, 8],
    [4, 5], [9, 5], [9, 1], [8, 1], [8, 7],
    [6, 7], [6, 10], [2, 10], [2, 11], [4, 11]
  ];

  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const norm = Math.hypot(1, t);

  const projected = rawVerts.map(([vx, vy, vz]) => {
    const nx = vx / norm;
    const ny = vy / norm;
    const nz = vz / norm;

    // Rotate Y
    const x1 = nx * cosY - nz * sinY;
    const z1 = nx * sinY + nz * cosY;
    // Rotate X
    const y2 = ny * cosX - z1 * sinX;
    const z2 = ny * sinX + z1 * cosX;

    const persp = 2.6 / (2.6 + z2);
    return {
      x: cx + x1 * radius * persp,
      y: cy + y2 * radius * persp,
      z: z2
    };
  });

  ctx.save();
  ctx.globalAlpha = clamp01(alpha);

  edges.forEach(([aIdx, bIdx]) => {
    const a = projected[aIdx];
    const b = projected[bIdx];
    const frontFacing = (a.z + b.z) * 0.5 < 0.1;
    ctx.strokeStyle = frontFacing ? goldColor : inkColor;
    ctx.lineWidth = frontFacing ? 1.15 : 0.65;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  });

  projected.forEach((pt) => {
    if (pt.z < 0.2) {
      ctx.fillStyle = goldColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  ctx.restore();
}
