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

function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function createScene01Renderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const rand = seededRandom(20260704);

  let width = 0;
  let height = 0;
  let dpr = 1;
  let lastTimeMs = null;

  // Offscreen radial glow sprite for crisp, high-FPS night light bloom
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 160;
  glowCanvas.height = 160;
  const glowCtx = glowCanvas.getContext('2d');
  const gGrad = glowCtx.createRadialGradient(80, 80, 2, 80, 80, 80);
  gGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gGrad.addColorStop(0.25, 'rgba(255, 224, 174, 0.58)');
  gGrad.addColorStop(0.62, 'rgba(255, 152, 84, 0.16)');
  gGrad.addColorStop(1, 'rgba(255, 152, 84, 0)');
  glowCtx.fillStyle = gGrad;
  glowCtx.fillRect(0, 0, 160, 160);

  // Stars visible in high aerial night sky
  const stars = Array.from({ length: 110 }, () => ({
    x: rand(),
    y: rand() * 0.45,
    r: 0.5 + rand() * 1.25,
    baseAlpha: 0.16 + rand() * 0.48,
    phase: rand() * Math.PI * 2,
    speed: 0.0007 + rand() * 0.0015
  }));

  // High-angle city grid blocks (seen from above in early scroll, foreshortened into side profile later)
  const gridBlocks = Array.from({ length: 44 }, (_, i) => {
    const col = i % 11;
    const row = Math.floor(i / 11);
    return {
      u: (col - 5) * 0.13 + (rand() - 0.5) * 0.03,
      v: 0.14 + row * 0.21 + (rand() - 0.5) * 0.04,
      w: 0.065 + rand() * 0.045,
      d: 0.055 + rand() * 0.045,
      h: 0.022 + rand() * 0.058,
      warmWindow: rand() > 0.35
    };
  });

  // Side-profile skyline towers rising along a continuous horizontal perspective line
  const sideTowers = [
    { xR: 0.14, wR: 0.044, hR: 0.22, crown: 'flat', tint: 'warm' },
    { xR: 0.2, wR: 0.048, hR: 0.29, crown: 'stepped', tint: 'cool' },
    { xR: 0.268, wR: 0.056, hR: 0.37, crown: 'fountain', tint: 'warm' },
    { xR: 0.342, wR: 0.062, hR: 0.44, crown: 'bofa', tint: 'emerald' },
    { xR: 0.562, wR: 0.06, hR: 0.41, crown: 'comerica', tint: 'warm' },
    { xR: 0.638, wR: 0.052, hR: 0.34, crown: 'stepped', tint: 'cool' },
    { xR: 0.708, wR: 0.048, hR: 0.27, crown: 'spire', tint: 'warm' },
    { xR: 0.772, wR: 0.045, hR: 0.21, crown: 'flat', tint: 'cool' }
  ];

  // Pre-seeded lit window rows/columns for side towers
  const sideWindows = sideTowers.map((t, idx) => {
    const tr = seededRandom(880 + idx * 53);
    const cols = 10;
    const rows = 26;
    const list = [];
    for (let r = 1; r < rows; r++) {
      if (r === 9 || r === 18) continue;
      for (let c = 1; c < cols; c++) {
        if (tr() < 0.3) {
          list.push({
            cRatio: c / cols,
            rRatio: r / rows,
            warm: tr() > 0.3,
            phase: tr() * Math.PI * 2,
            speed: 0.0008 + tr() * 0.0012
          });
        }
      }
    }
    return list;
  });

  // Freeway / Trinity corridor light trails visible in aerial & side views
  const trafficRibbons = Array.from({ length: 64 }, () => {
    const depth = rand();
    const dir = rand() > 0.47 ? 1 : -1;
    return {
      depth,
      dir,
      uLane: (rand() - 0.5) * 1.1,
      vLane: rand(),
      xNorm: rand(),
      length: lerp(0.03, 0.14, depth) * (0.8 + rand() * 0.5),
      speed: lerp(0.025, 0.115, depth) * (0.8 + rand() * 0.45) * dir,
      warm: dir === 1 || rand() > 0.25,
      alpha: lerp(0.2, 0.78, depth)
    };
  });

  // Drifting smoke & night mist puffs illuminated by fireworks
  const smokePuffs = Array.from({ length: 22 }, () => ({
    x: 0.15 + rand() * 0.7,
    y: 0.22 + rand() * 0.42,
    r: 28 + rand() * 54,
    vx: (rand() - 0.5) * 0.008,
    vy: -0.002 - rand() * 0.004,
    phase: rand() * Math.PI * 2,
    alpha: 0.04 + rand() * 0.05
  }));

  // Active fireworks rockets & sparks
  const rockets = [];
  const sparks = [];
  const ambientFlashes = []; // { x, y, radius, color, life, maxLife }

  let nextRocketAtMs = 350;

  const palettes = [
    [
      [255, 214, 130],
      [255, 148, 72],
      [255, 244, 214]
    ],
    [
      [255, 162, 132],
      [232, 92, 128],
      [255, 224, 196]
    ],
    [
      [146, 222, 255],
      [255, 212, 138],
      [218, 245, 255]
    ],
    [
      [130, 246, 206],
      [255, 208, 122],
      [230, 255, 245]
    ]
  ];

  function spawnRocket(timeMs, progress) {
    const sideMix = smoothstep(0.18, 0.85, progress);
    const launchFromTower = rand() < 0.42;
    const startX = launchFromTower
      ? width * (0.455 + (rand() - 0.5) * 0.05 + (sideMix - 0.5) * -0.06)
      : width * (0.22 + rand() * 0.56);
    const startY = height * lerp(0.76, 0.72, sideMix);
    const targetX = startX + (rand() - 0.5) * width * 0.14;
    const targetY = height * lerp(0.24, 0.17, sideMix) + (rand() - 0.5) * height * 0.12;
    const palette = palettes[Math.floor(rand() * palettes.length)];

    rockets.push({
      x: startX,
      y: startY,
      targetX,
      targetY,
      vx: (targetX - startX) * 1.15,
      vy: (targetY - startY) * 1.15 - 95,
      palette,
      trail: [],
      bornMs: timeMs,
      burstType: rand() > 0.45 ? 'willow' : 'peony'
    });
  }

  function detonateRocket(r) {
    const count = r.burstType === 'willow' ? 76 : 62;
    const baseAngleOffset = rand() * Math.PI * 2;

    ambientFlashes.push({
      x: r.x,
      y: r.y,
      radius: Math.min(width, height) * 0.34,
      rgb: r.palette[0],
      life: 0,
      maxLife: 0.75
    });

    for (let i = 0; i < count; i++) {
      const angle = baseAngleOffset + (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.09;
      const speedScale = r.burstType === 'willow' ? 0.65 + rand() * 0.65 : 0.45 + rand() * 0.85;
      const speed = Math.min(width, height) * 0.24 * speedScale;
      const color = r.palette[i % r.palette.length];

      sparks.push({
        x: r.x,
        y: r.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (r.burstType === 'willow' ? 28 : 10),
        drag: r.burstType === 'willow' ? 0.962 : 0.948,
        gravity: r.burstType === 'willow' ? 118 : 148,
        life: 0,
        maxLife: r.burstType === 'willow' ? 1.85 + rand() * 0.75 : 1.2 + rand() * 0.55,
        size: 1.4 + rand() * 1.6,
        rgb: color,
        willow: r.burstType === 'willow'
      });
    }
  }

  function updateFireworks(timeMs, dt, progress) {
    // Keep opening frame immediately alive with an early burst if needed
    if (timeMs >= nextRocketAtMs && rockets.length < 5) {
      spawnRocket(timeMs, progress);
      const pace = lerp(1350, 720, progress) + rand() * 480;
      nextRocketAtMs = timeMs + pace;
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 10) r.trail.shift();

      const dx = r.targetX - r.x;
      const dy = r.targetY - r.y;
      r.vx += dx * 2.4 * dt;
      r.vy += (dy * 2.4 - 70) * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;

      if (Math.hypot(dx, dy) < 26 || r.vy > 15) {
        detonateRocket(r);
        rockets.splice(i, 1);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        sparks.splice(i, 1);
        continue;
      }
      const damping = Math.pow(s.drag, dt * 60);
      s.vx *= damping;
      s.vy = s.vy * damping + s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }

    for (let i = ambientFlashes.length - 1; i >= 0; i--) {
      const f = ambientFlashes[i];
      f.life += dt;
      if (f.life >= f.maxLife) {
        ambientFlashes.splice(i, 1);
      }
    }
  }

  function drawBloom(cx, cy, radius, alpha) {
    if (alpha <= 0.008 || radius <= 1) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(glowCanvas, cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  function drawSky(timeMs, progress) {
    const sideMix = smoothstep(0.15, 0.85, progress);

    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, '#02050d');
    skyGrad.addColorStop(0.35, sideMix > 0.5 ? '#071329' : '#091833');
    skyGrad.addColorStop(0.7, '#162647');
    skyGrad.addColorStop(1, '#2b2438');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle warm horizon glow beneath the skyline
    const hGlow = ctx.createRadialGradient(
      width * lerp(0.5, 0.44, sideMix),
      height * lerp(0.74, 0.68, sideMix),
      15,
      width * 0.5,
      height * 0.72,
      width * 0.6
    );
    hGlow.addColorStop(0, 'rgba(255, 164, 92, 0.18)');
    hGlow.addColorStop(0.55, 'rgba(116, 84, 134, 0.08)');
    hGlow.addColorStop(1, 'rgba(5, 10, 22, 0)');
    ctx.fillStyle = hGlow;
    ctx.fillRect(0, 0, width, height);

    // Stars in upper sky
    for (const st of stars) {
      const tw = 0.68 + 0.32 * Math.sin(timeMs * st.speed + st.phase);
      ctx.fillStyle = `rgba(234, 242, 255, ${st.baseAlpha * tw * lerp(1, 0.65, sideMix)})`;
      ctx.beginPath();
      ctx.arc(st.x * width, st.y * height, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fireworks sky illumination flashes
    for (const f of ambientFlashes) {
      const t = f.life / f.maxLife;
      const env = Math.sin(Math.min(1, t * 1.3) * Math.PI) * (1 - t);
      const [r, g, b] = f.rgb;
      const flashGrad = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, f.radius * (0.7 + t * 0.5));
      flashGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${env * 0.16})`);
      flashGrad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${env * 0.06})`);
      flashGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = flashGrad;
      ctx.fillRect(0, 0, width, height);
    }
  }

  // Top-down / high aerial city grid that tilts smoothly into side-profile perspective on scroll
  function drawAerialToSideGrid(timeMs, progress) {
    const sideMix = smoothstep(0.12, 0.88, progress);
    const horizonY = height * lerp(0.42, 0.72, sideMix);
    const groundBottom = height;
    const panX = (progress - 0.5) * width * -0.07;

    ctx.save();
    ctx.translate(panX, 0);

    // Ground plane
    const groundGrad = ctx.createLinearGradient(0, horizonY, 0, groundBottom);
    groundGrad.addColorStop(0, '#0a1326');
    groundGrad.addColorStop(0.45, '#060c19');
    groundGrad.addColorStop(1, '#03060e');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(-width * 0.1, horizonY, width * 1.2, groundBottom - horizonY);

    // Perspective grid lines (stronger in top/aerial opening, flattening toward horizon as side view emerges)
    const gridOpacity = lerp(0.22, 0.04, sideMix);
    ctx.strokeStyle = `rgba(128, 178, 232, ${gridOpacity})`;
    ctx.lineWidth = 1;

    const vanishX = width * lerp(0.5, 0.46, sideMix);
    const vanishY = height * lerp(0.16, 0.71, sideMix);

    for (let i = -8; i <= 8; i++) {
      const bottomX = width * 0.5 + i * width * 0.11;
      ctx.beginPath();
      ctx.moveTo(vanishX + i * width * 0.025, vanishY);
      ctx.lineTo(bottomX, groundBottom);
      ctx.stroke();
    }

    for (let r = 1; r <= 7; r++) {
      const t = r / 7;
      const y = lerp(horizonY, groundBottom, Math.pow(t, lerp(1.15, 1.7, sideMix)));
      ctx.beginPath();
      ctx.moveTo(-width * 0.1, y);
      ctx.lineTo(width * 1.1, y);
      ctx.stroke();
    }

    // Rooftop / block footprints visible from high angle, receding as side towers take over
    const blockAlpha = lerp(0.9, 0.12, sideMix);
    for (const b of gridBlocks) {
      const yNorm = lerp(b.v * 0.62 + 0.36, 0.73 + b.v * 0.25, sideMix);
      const bx = width * 0.5 + b.u * width * lerp(1.15, 1.35, sideMix);
      const by = height * yNorm;
      const bw = width * b.w * lerp(1.0, 0.72, sideMix);
      const bh = height * lerp(b.d * 0.55, 0.008, sideMix);
      const extrudeY = b.h * height * lerp(0.75, 0.15, sideMix);

      ctx.fillStyle = `rgba(17, 29, 54, ${blockAlpha})`;
      ctx.fillRect(bx - bw * 0.5, by - extrudeY, bw, bh + extrudeY);

      ctx.strokeStyle = `rgba(168, 208, 248, ${blockAlpha * 0.24})`;
      ctx.strokeRect(bx - bw * 0.5, by - extrudeY, bw, bh + extrudeY);

      if (b.warmWindow) {
        const pulse = 0.65 + 0.35 * Math.sin(timeMs * 0.0015 + b.u * 30);
        ctx.fillStyle = `rgba(255, 204, 122, ${blockAlpha * 0.42 * pulse})`;
        ctx.fillRect(bx - bw * 0.25, by - extrudeY + 2, bw * 0.5, Math.max(2, bh * 0.45));
      }
    }

    ctx.restore();
  }

  // Side-angle Downtown Dallas skyline & Reunion Tower
  function drawSideSkylineAndReunion(timeMs, progress) {
    const sideMix = smoothstep(0.14, 0.88, progress);
    const groundY = height * lerp(0.64, 0.73, sideMix);
    const heightScale = lerp(0.46, 1.04, sideMix);
    const parallaxX = (progress - 0.5) * width * -0.075;

    ctx.save();
    ctx.translate(parallaxX, 0);

    sideTowers.forEach((t, idx) => {
      const tx = t.xR * width;
      const tw = Math.max(30, t.wR * width * lerp(0.8, 1.05, sideMix));
      const th = t.hR * height * heightScale;
      const ty = groundY - th;

      const grad = ctx.createLinearGradient(tx, ty, tx + tw, groundY);
      grad.addColorStop(0, '#182948');
      grad.addColorStop(0.62, '#0c1528');
      grad.addColorStop(1, '#060b16');
      ctx.fillStyle = grad;

      if (t.crown === 'fountain') {
        ctx.beginPath();
        ctx.moveTo(tx, groundY);
        ctx.lineTo(tx + tw * 0.16, ty);
        ctx.lineTo(tx + tw, ty + th * 0.13);
        ctx.lineTo(tx + tw * 0.86, groundY);
        ctx.closePath();
        ctx.fill();
      } else if (t.crown === 'comerica') {
        ctx.fillRect(tx + tw * 0.22, ty - th * 0.05, tw * 0.56, th * 0.05);
        ctx.fillRect(tx, ty, tw, th + height * 0.2);
      } else {
        ctx.fillRect(tx, ty, tw, th + height * 0.2);
      }

      // Edge rim light
      ctx.fillStyle = 'rgba(182, 218, 255, 0.2)';
      ctx.fillRect(tx, ty, 1.5, th);

      // Bank of America Plaza crown glow
      if (t.crown === 'bofa') {
        const crownH = Math.max(8, Math.min(22, th * 0.08));
        drawBloom(tx + tw * 0.5, ty + crownH * 0.5, tw * 0.72, 0.45);
        ctx.strokeStyle = 'rgba(110, 248, 206, 0.86)';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(tx + 2, ty + 2, tw - 4, crownH);
      }

      // Windows
      const wins = sideWindows[idx] || [];
      for (const w of wins) {
        const pulse = 0.65 + 0.35 * Math.sin(timeMs * w.speed + w.phase);
        const wx = tx + w.cRatio * (tw - 6) + 2;
        const wy = ty + w.rRatio * (th - 12) + 5;
        ctx.fillStyle = w.warm
          ? `rgba(255, 206, 128, ${0.44 * pulse})`
          : `rgba(164, 218, 255, ${0.28 * pulse})`;
        ctx.fillRect(wx, wy, 2, 3);
      }
    });

    // Reunion Tower in side profile between left and right tower clusters
    const rBaseX = width * 0.458;
    const rBaseY = groundY + 2;
    const rShaftH = height * 0.26 * heightScale;
    const rShaftTop = rBaseY - rShaftH;
    const rRadius = Math.min(width, height) * lerp(0.036, 0.056, sideMix);
    const rCenterY = rShaftTop - rRadius * 0.55;

    drawBloom(rBaseX, rCenterY, rRadius * 2.8, 0.68);

    ctx.strokeStyle = '#b4c7dc';
    ctx.lineWidth = lerp(1.5, 2.3, sideMix);
    ctx.beginPath();
    ctx.moveTo(rBaseX - 10 * heightScale, rBaseY);
    ctx.lineTo(rBaseX - 2.5 * heightScale, rShaftTop);
    ctx.moveTo(rBaseX + 10 * heightScale, rBaseY);
    ctx.lineTo(rBaseX + 2.5 * heightScale, rShaftTop);
    ctx.moveTo(rBaseX, rBaseY);
    ctx.lineTo(rBaseX, rShaftTop);
    ctx.stroke();

    const sphereGrad = ctx.createRadialGradient(
      rBaseX - rRadius * 0.25,
      rCenterY - rRadius * 0.25,
      2,
      rBaseX,
      rCenterY,
      rRadius
    );
    sphereGrad.addColorStop(0, '#fff7e2');
    sphereGrad.addColorStop(0.55, '#ffb55a');
    sphereGrad.addColorStop(1, '#c85725');
    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(rBaseX, rCenterY, rRadius, 0, Math.PI * 2);
    ctx.fill();

    // Geodesic dome rings + rotating light arc
    ctx.strokeStyle = 'rgba(255, 248, 226, 0.55)';
    ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i++) {
      const ry = rRadius * (0.22 * i);
      const span = Math.sqrt(Math.max(0, rRadius * rRadius - ry * ry));
      ctx.beginPath();
      ctx.moveTo(rBaseX - span, rCenterY + ry);
      ctx.quadraticCurveTo(
        rBaseX,
        rCenterY + ry + Math.sin(timeMs * 0.002 + i) * 2.5,
        rBaseX + span,
        rCenterY + ry
      );
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(rBaseX, rCenterY);
    ctx.rotate(timeMs * 0.0008 + progress * Math.PI * 1.4);
    ctx.strokeStyle = 'rgba(255, 224, 152, 0.92)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0, 0, rRadius * 1.16, -0.45, 0.78);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawTrafficAndSmoke(timeMs, dt, progress) {
    const sideMix = smoothstep(0.15, 0.85, progress);
    const roadTop = height * lerp(0.66, 0.74, sideMix);
    const roadH = height - roadTop;

    // Drifting smoke & night mist illuminated softly by fireworks
    for (const p of smokePuffs) {
      p.x = (((p.x + p.vx * dt) % 1.2) + 1.2) % 1.2 - 0.1;
      p.y += p.vy * dt;
      if (p.y < 0.14) p.y = 0.64;

      const px = p.x * width;
      const py = p.y * height;
      const puffGrad = ctx.createRadialGradient(px, py, 2, px, py, p.r);
      puffGrad.addColorStop(0, `rgba(176, 194, 226, ${p.alpha})`);
      puffGrad.addColorStop(1, 'rgba(176, 194, 226, 0)');
      ctx.fillStyle = puffGrad;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Highway light ribbons
    const speedMult = lerp(1, 1.85, progress);
    for (const tr of trafficRibbons) {
      tr.xNorm += tr.speed * dt * speedMult;
      if (tr.xNorm > 1.18) tr.xNorm = -0.18;
      if (tr.xNorm < -0.18) tr.xNorm = 1.18;

      const sy = roadTop + tr.vLane * Math.max(24, roadH * 0.84);
      const sx = tr.xNorm * width;
      const len = tr.length * width * lerp(0.85, 1.25, sideMix);
      const lw = lerp(1.0, 2.2, tr.depth);

      const grad = ctx.createLinearGradient(sx, sy, sx - tr.dir * len, sy);
      if (tr.warm) {
        grad.addColorStop(0, `rgba(255, 208, 124, ${tr.alpha})`);
        grad.addColorStop(1, 'rgba(255, 142, 66, 0)');
      } else {
        grad.addColorStop(0, `rgba(174, 224, 255, ${tr.alpha * 0.85})`);
        grad.addColorStop(1, 'rgba(116, 184, 255, 0)');
      }

      ctx.strokeStyle = grad;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - tr.dir * len, sy);
      ctx.stroke();
    }
  }

  function drawFireworksLayer() {
    // Rising rockets
    for (const r of rockets) {
      if (r.trail.length > 1) {
        ctx.strokeStyle = 'rgba(255, 224, 168, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(r.trail[0].x, r.trail[0].y);
        for (let i = 1; i < r.trail.length; i++) {
          ctx.lineTo(r.trail[i].x, r.trail[i].y);
        }
        ctx.stroke();
      }
      drawBloom(r.x, r.y, 14, 0.65);
      ctx.fillStyle = '#fff5dc';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bursting sparks with gravity & trailing arcs
    for (const s of sparks) {
      const lifeRatio = s.life / s.maxLife;
      const fade = Math.pow(1 - lifeRatio, 1.45);
      if (fade <= 0.01) continue;

      const [r, g, b] = s.rgb;
      const tailLen = s.willow ? 0.11 : 0.055;
      const tx = s.x - s.vx * tailLen;
      const ty = s.y - s.vy * tailLen;

      if (fade > 0.35 && s.size > 2.2) {
        drawBloom(s.x, s.y, s.size * 5.5, fade * 0.28);
      }

      const grad = ctx.createLinearGradient(s.x, s.y, tx, ty);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${fade})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(1, s.size * fade);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
  }

  function render(timeMs, progress) {
    if (!width || !height) resize();
    const dt = lastTimeMs ? Math.min(0.05, Math.max(0.001, (timeMs - lastTimeMs) / 1000)) : 1 / 60;

    updateFireworks(timeMs, dt, progress);
    drawSky(timeMs, progress);
    drawAerialToSideGrid(timeMs, progress);
    drawSideSkylineAndReunion(timeMs, progress);
    drawTrafficAndSmoke(timeMs, dt, progress);
    drawFireworksLayer();

    lastTimeMs = timeMs;
  }

  return { resize, render };
}
