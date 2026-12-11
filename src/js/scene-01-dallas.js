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
  const rand = seededRandom(20260102);

  let width = 0;
  let height = 0;
  let dpr = 1;
  let lastTimeMs = null;

  // Offscreen sprite canvas for soft optical light bloom without per-frame shadowBlur overhead
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const glowCtx = glowCanvas.getContext('2d');
  const radialGlow = glowCtx.createRadialGradient(64, 64, 2, 64, 64, 64);
  radialGlow.addColorStop(0, 'rgba(255, 255, 255, 1)');
  radialGlow.addColorStop(0.28, 'rgba(255, 224, 172, 0.55)');
  radialGlow.addColorStop(0.65, 'rgba(255, 165, 92, 0.14)');
  radialGlow.addColorStop(1, 'rgba(255, 165, 92, 0)');
  glowCtx.fillStyle = radialGlow;
  glowCtx.fillRect(0, 0, 128, 128);

  // Upper twilight stars and distant aircraft beacon
  const stars = Array.from({ length: 95 }, () => ({
    x: rand(),
    y: rand() * 0.42,
    r: 0.45 + rand() * 1.2,
    baseAlpha: 0.12 + rand() * 0.42,
    phase: rand() * Math.PI * 2,
    speed: 0.0007 + rand() * 0.0014
  }));

  const aircraft = {
    xNorm: 0.15,
    yNorm: 0.22,
    speedX: 0.011,
    speedY: -0.0012,
    phase: 0.6
  };

  // Multi-layered volumetric dusk clouds and atmospheric valley fog
  const cloudBanks = Array.from({ length: 9 }, (_, i) => ({
    xR: rand(),
    yR: 0.24 + (i % 5) * 0.075,
    wR: 0.24 + rand() * 0.28,
    hR: 0.045 + rand() * 0.045,
    drift: (i % 2 === 0 ? 1 : -1) * (0.004 + rand() * 0.006),
    warmth: i >= 5 ? 0.65 : 0.2,
    alpha: 0.06 + (i % 3) * 0.025
  }));

  const hazeBands = Array.from({ length: 8 }, (_, i) => ({
    yRatio: 0.49 + i * 0.048,
    speed: (i % 2 === 0 ? 1 : -1) * (0.000014 + rand() * 0.000022),
    phase: rand() * 1000,
    alpha: 0.03 + (i % 3) * 0.014,
    heightRatio: 0.055 + (i % 2) * 0.03
  }));

  // Far horizon silhouette layer (Uptown / West End / perimeter towers)
  const farTowers = Array.from({ length: 18 }, (_, i) => {
    const xR = 0.02 + i * 0.054;
    const hR = 0.12 + ((i * 7) % 5) * 0.032 + (i > 5 && i < 13 ? 0.05 : 0);
    return {
      xR,
      wR: 0.034 + ((i * 3) % 3) * 0.01,
      hR,
      hasSpire: i % 5 === 2
    };
  });

  // Mid-ground skyline towers with architectural setbacks & curtain-wall lines
  const midTowers = [
    { xR: 0.055, wR: 0.046, hR: 0.21, crown: 'flat' },
    { xR: 0.108, wR: 0.042, hR: 0.28, crown: 'stepped' },
    { xR: 0.158, wR: 0.052, hR: 0.24, crown: 'flat' },
    { xR: 0.216, wR: 0.045, hR: 0.33, crown: 'spire' },
    { xR: 0.268, wR: 0.049, hR: 0.26, crown: 'stepped' },
    { xR: 0.675, wR: 0.048, hR: 0.3, crown: 'stepped' },
    { xR: 0.73, wR: 0.054, hR: 0.37, crown: 'spire' },
    { xR: 0.79, wR: 0.044, hR: 0.25, crown: 'flat' },
    { xR: 0.842, wR: 0.05, hR: 0.32, crown: 'stepped' },
    { xR: 0.9, wR: 0.056, hR: 0.23, crown: 'flat' }
  ];

  // Hero skyline towers: Fountain Place, Bank of America Plaza, Comerica Bank Tower, and glass high-rise
  const heroTowers = [
    { xR: 0.332, wR: 0.058, hR: 0.41, style: 'fountain' },
    { xR: 0.398, wR: 0.064, hR: 0.47, style: 'bofa' },
    { xR: 0.566, wR: 0.062, hR: 0.44, style: 'comerica' },
    { xR: 0.634, wR: 0.05, hR: 0.35, style: 'glass' }
  ];

  // Pre-seed lit window matrix + architectural floor bands per hero tower
  const towerWindows = heroTowers.map((t, idx) => {
    const tRand = seededRandom(510 + idx * 41);
    const cols = 12;
    const rows = 30;
    const cells = [];
    for (let r = 1; r < rows; r++) {
      // Occasional dark mechanical floor
      if (r === 10 || r === 20) continue;
      for (let c = 1; c < cols; c++) {
        if (tRand() < 0.31) {
          cells.push({
            cRatio: c / cols,
            rRatio: r / rows,
            warmth: tRand(),
            twinklePhase: tRand() * Math.PI * 2,
            twinkleSpeed: 0.0007 + tRand() * 0.0014
          });
        }
      }
    }
    return cells;
  });

  // Highway / Trinity viaduct multi-lane light streaks with perspective depth
  const streaks = Array.from({ length: 56 }, () => {
    const depth = rand(); // 0 = farther along highway, 1 = closer to camera
    const dir = rand() > 0.48 ? 1 : -1;
    return {
      depth,
      dir,
      yLane: rand(),
      xNorm: rand(),
      length: lerp(0.025, 0.13, depth) * (0.75 + rand() * 0.5),
      speed: lerp(0.025, 0.12, depth) * (0.75 + rand() * 0.5) * dir,
      warm: dir === 1 || rand() > 0.25,
      alpha: lerp(0.18, 0.72, depth)
    };
  });

  // Ambient floating city light motes / lens dust
  const motes = Array.from({ length: 28 }, () => ({
    x: rand(),
    y: 0.22 + rand() * 0.68,
    r: 0.8 + rand() * 1.8,
    driftX: (rand() - 0.5) * 0.008,
    driftY: -0.003 - rand() * 0.006,
    phase: rand() * Math.PI * 2,
    alpha: 0.08 + rand() * 0.18
  }));

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawBloomSprite(cx, cy, radius, colorTint, alpha) {
    if (alpha <= 0.005 || radius <= 1) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(glowCanvas, cx - radius, cy - radius, radius * 2, radius * 2);
    if (colorTint) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = colorTint;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSkyAndAtmosphere(timeMs, progress) {
    const nightMix = smoothstep(0.05, 0.95, progress);

    // Rich Texas blue-hour to copper-amber twilight gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.82);
    skyGrad.addColorStop(0, nightMix > 0.5 ? '#030712' : '#061024');
    skyGrad.addColorStop(0.28, nightMix > 0.5 ? '#0a162e' : '#12264a');
    skyGrad.addColorStop(0.58, '#233356');
    skyGrad.addColorStop(0.82, '#4c3747');
    skyGrad.addColorStop(1, '#78493c');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Warm sunset/dusk horizon glow along the western/southern skyline rim
    const sunGlowX = width * lerp(0.56, 0.44, progress);
    const sunGlowY = height * lerp(0.65, 0.61, progress);
    const horizonGlow = ctx.createRadialGradient(
      sunGlowX,
      sunGlowY,
      12,
      sunGlowX,
      sunGlowY,
      width * 0.58
    );
    horizonGlow.addColorStop(0, `rgba(255, 168, 92, ${lerp(0.28, 0.11, nightMix)})`);
    horizonGlow.addColorStop(0.38, `rgba(214, 108, 92, ${lerp(0.16, 0.07, nightMix)})`);
    horizonGlow.addColorStop(0.75, `rgba(88, 66, 118, ${lerp(0.09, 0.04, nightMix)})`);
    horizonGlow.addColorStop(1, 'rgba(10, 18, 36, 0)');
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, 0, width, height);

    // Twinkling stars
    for (const st of stars) {
      const tw = 0.65 + 0.35 * Math.sin(timeMs * st.speed + st.phase);
      const fadeByScroll = Math.max(0.12, 1 - nightMix * 0.72);
      ctx.fillStyle = `rgba(236, 243, 255, ${st.baseAlpha * tw * fadeByScroll})`;
      ctx.beginPath();
      ctx.arc(st.x * width, st.y * height, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant high-altitude aircraft with subtle blinking strobes
    const dt = lastTimeMs ? Math.min(0.05, (timeMs - lastTimeMs) / 1000) : 1 / 60;
    aircraft.xNorm += aircraft.speedX * dt * lerp(1, 1.5, progress);
    aircraft.yNorm += aircraft.speedY * dt;
    if (aircraft.xNorm > 1.08) {
      aircraft.xNorm = -0.08;
      aircraft.yNorm = 0.16 + ((timeMs * 0.0001) % 0.12);
    }
    const strobe = 0.5 + 0.5 * Math.sin(timeMs * 0.011 + aircraft.phase);
    if (strobe > 0.72) {
      const ax = aircraft.xNorm * width;
      const ay = aircraft.yNorm * height;
      drawBloomSprite(ax, ay, 8, 'rgba(255, 240, 220, 0.45)', (strobe - 0.72) * 2.2);
      ctx.fillStyle = 'rgba(255, 246, 232, 0.9)';
      ctx.beginPath();
      ctx.arc(ax, ay, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Drifting twilight clouds catching warm lower-edge dusk light
    const cloudParallaxX = (progress - 0.5) * width * 0.018;
    for (const c of cloudBanks) {
      const cx =
        (((c.xR + timeMs * c.drift * 0.0004 + cloudParallaxX / Math.max(1, width)) % 1.35) +
          1.35) %
          1.35 -
        0.18;
      const drawX = cx * width;
      const drawY = height * lerp(c.yR, c.yR - 0.025, progress);
      const cw = width * c.wR;
      const ch = height * c.hR;

      const cGrad = ctx.createLinearGradient(drawX, drawY - ch * 0.5, drawX, drawY + ch * 0.5);
      cGrad.addColorStop(0, `rgba(28, 42, 74, ${c.alpha * 0.55})`);
      cGrad.addColorStop(
        0.75,
        `rgba(${Math.round(lerp(66, 212, c.warmth))}, ${Math.round(
          lerp(78, 128, c.warmth)
        )}, ${Math.round(lerp(116, 104, c.warmth))}, ${c.alpha})`
      );
      cGrad.addColorStop(1, 'rgba(255, 165, 104, 0)');

      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.ellipse(drawX, drawY, cw * 0.5, ch * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFarSkyline(progress) {
    const horizonY = height * lerp(0.7, 0.65, progress);
    const parallaxX = (progress - 0.5) * width * 0.015;

    ctx.save();
    ctx.translate(parallaxX, 0);

    for (const b of farTowers) {
      const bx = b.xR * width;
      const bw = b.wR * width;
      const bh = b.hR * height;
      const by = horizonY - bh;

      ctx.fillStyle = 'rgba(13, 23, 44, 0.85)';
      ctx.fillRect(bx, by, bw, bh + height * 0.25);

      if (b.hasSpire) {
        ctx.strokeStyle = 'rgba(155, 188, 226, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(bx + bw * 0.5, by);
        ctx.lineTo(bx + bw * 0.5, by - height * 0.038);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawMidgroundSkyline(timeMs, progress) {
    const horizonY = height * lerp(0.71, 0.665, progress);
    const parallaxX = (progress - 0.5) * width * 0.036;

    ctx.save();
    ctx.translate(parallaxX, 0);

    for (const b of midTowers) {
      const bx = b.xR * width;
      const bw = b.wR * width;
      const bh = b.hR * height;
      const by = horizonY - bh;

      const grad = ctx.createLinearGradient(bx, by, bx + bw, horizonY);
      grad.addColorStop(0, '#101d36');
      grad.addColorStop(1, '#091020');
      ctx.fillStyle = grad;
      ctx.fillRect(bx, by, bw, bh + height * 0.25);

      // Left-side twilight rim reflection
      ctx.fillStyle = 'rgba(164, 202, 244, 0.16)';
      ctx.fillRect(bx, by, 1.5, bh);

      if (b.crown === 'stepped') {
        ctx.fillRect(bx + bw * 0.18, by - bh * 0.08, bw * 0.64, bh * 0.08);
      } else if (b.crown === 'spire') {
        ctx.strokeStyle = 'rgba(186, 218, 252, 0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(bx + bw * 0.5, by);
        ctx.lineTo(bx + bw * 0.5, by - height * 0.055);
        ctx.stroke();

        // Aviation warning beacon blink
        const blink = 0.5 + 0.5 * Math.sin(timeMs * 0.004 + b.xR * 20);
        if (blink > 0.78) {
          ctx.fillStyle = 'rgba(255, 92, 92, 0.85)';
          ctx.beginPath();
          ctx.arc(bx + bw * 0.5, by - height * 0.056, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  function drawHeroTowers(timeMs, progress) {
    const groundY = height * lerp(0.745, 0.705, progress);
    const parallaxX = (progress - 0.5) * width * -0.072;

    ctx.save();
    ctx.translate(parallaxX, 0);

    heroTowers.forEach((t, idx) => {
      const tx = t.xR * width;
      const tw = Math.max(36, t.wR * width);
      const th = t.hR * height;
      const ty = groundY - th;

      const bodyGrad = ctx.createLinearGradient(tx, ty, tx + tw, groundY);
      bodyGrad.addColorStop(0, '#162642');
      bodyGrad.addColorStop(0.58, '#0d162a');
      bodyGrad.addColorStop(1, '#070d1a');
      ctx.fillStyle = bodyGrad;

      if (t.style === 'fountain') {
        // Slanted geometric crown inspired by Fountain Place
        ctx.beginPath();
        ctx.moveTo(tx, groundY);
        ctx.lineTo(tx + tw * 0.16, ty);
        ctx.lineTo(tx + tw, ty + th * 0.13);
        ctx.lineTo(tx + tw * 0.86, groundY);
        ctx.closePath();
        ctx.fill();
      } else if (t.style === 'comerica') {
        // Stepped ziggurat crown inspired by Comerica Bank Tower
        ctx.fillRect(tx + tw * 0.22, ty - th * 0.05, tw * 0.56, th * 0.05);
        ctx.fillRect(tx + tw * 0.08, ty - th * 0.02, tw * 0.84, th * 0.02);
        ctx.fillRect(tx, ty, tw, th + height * 0.25);
      } else {
        ctx.fillRect(tx, ty, tw, th + height * 0.25);
      }

      // Subtle vertical curtain-wall mullions
      ctx.strokeStyle = 'rgba(140, 184, 232, 0.07)';
      ctx.lineWidth = 1;
      for (let m = 1; m < 5; m++) {
        const mx = tx + (tw * m) / 5;
        ctx.beginPath();
        ctx.moveTo(mx, ty + 4);
        ctx.lineTo(mx, groundY);
        ctx.stroke();
      }

      // Twilight edge highlight along sunlit side
      ctx.fillStyle = 'rgba(255, 196, 134, 0.22)';
      ctx.fillRect(tx, ty, 1.5, th);

      // Bank of America Plaza emerald-cyan crown light outline
      if (t.style === 'bofa') {
        const crownH = Math.min(24, th * 0.085);
        drawBloomSprite(
          tx + tw * 0.5,
          ty + crownH * 0.5,
          tw * 0.75,
          'rgba(66, 238, 186, 0.24)',
          0.55
        );
        ctx.strokeStyle = 'rgba(112, 248, 206, 0.88)';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 2.5, ty + 2.5, tw - 5, crownH);
      }

      // Lit office windows with gentle breathing/twinkle
      const winList = towerWindows[idx] || [];
      for (const w of winList) {
        const pulse = 0.68 + 0.32 * Math.sin(timeMs * w.twinkleSpeed + w.twinklePhase);
        const wx = tx + w.cRatio * (tw - 6) + 2;
        const wy = ty + w.rRatio * (th - 14) + 6;
        ctx.fillStyle =
          w.warmth > 0.34
            ? `rgba(255, 206, 128, ${0.46 * pulse})`
            : `rgba(164, 218, 255, ${0.3 * pulse})`;
        ctx.fillRect(wx, wy, 2.2, 3.2);
      }
    });

    ctx.restore();
  }

  function drawReunionTower(timeMs, progress) {
    const parallaxX = (progress - 0.5) * width * -0.088;
    const scale = lerp(1, 1.22, smoothstep(0, 1, progress));
    const baseX = width * 0.486 + parallaxX;
    const baseY = height * lerp(0.755, 0.72, progress);
    const shaftTopY = baseY - height * 0.3 * scale;
    const domeRadius = Math.min(width, height) * 0.054 * scale;
    const domeCenterY = shaftTopY - domeRadius * 0.55;

    ctx.save();

    // Soft atmospheric bloom behind the dome
    drawBloomSprite(
      baseX,
      domeCenterY,
      domeRadius * 2.7,
      'rgba(255, 166, 82, 0.24)',
      0.75
    );

    // Structural observation legs & central shaft
    ctx.strokeStyle = '#a8bdd4';
    ctx.lineWidth = Math.max(1.5, 2.2 * scale);
    ctx.beginPath();
    ctx.moveTo(baseX - 11.5 * scale, baseY);
    ctx.lineTo(baseX - 3 * scale, shaftTopY);
    ctx.moveTo(baseX + 11.5 * scale, baseY);
    ctx.lineTo(baseX + 3 * scale, shaftTopY);
    ctx.moveTo(baseX, baseY);
    ctx.lineTo(baseX, shaftTopY);
    ctx.stroke();

    // Geodesic dome sphere
    const sphereGrad = ctx.createRadialGradient(
      baseX - domeRadius * 0.26,
      domeCenterY - domeRadius * 0.26,
      2,
      baseX,
      domeCenterY,
      domeRadius
    );
    sphereGrad.addColorStop(0, '#fff5de');
    sphereGrad.addColorStop(0.52, '#ffb65c');
    sphereGrad.addColorStop(1, '#c85826');

    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(baseX, domeCenterY, domeRadius, 0, Math.PI * 2);
    ctx.fill();

    // Geodesic latitude/longitude lattice lines
    ctx.strokeStyle = 'rgba(255, 248, 228, 0.55)';
    ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i++) {
      const ry = domeRadius * (0.22 * i);
      const halfSpan = Math.sqrt(Math.max(0, domeRadius * domeRadius - ry * ry));
      ctx.beginPath();
      ctx.moveTo(baseX - halfSpan, domeCenterY + ry);
      ctx.quadraticCurveTo(
        baseX,
        domeCenterY + ry + Math.sin(timeMs * 0.0018 + i) * 2.5,
        baseX + halfSpan,
        domeCenterY + ry
      );
      ctx.stroke();
    }

    // Animated light ring sweeping around the sphere
    const ringAngle = timeMs * 0.00075 + progress * Math.PI * 1.5;
    ctx.save();
    ctx.translate(baseX, domeCenterY);
    ctx.rotate(ringAngle);
    ctx.strokeStyle = 'rgba(255, 222, 152, 0.9)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0, 0, domeRadius * 1.16, -0.5, 0.8);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawCorridorAndTraffic(timeMs, progress) {
    const dt = lastTimeMs ? Math.min(0.05, (timeMs - lastTimeMs) / 1000) : 1 / 60;
    const roadTop = height * lerp(0.752, 0.712, progress);
    const roadHeight = height - roadTop;

    // Grounded dark urban corridor
    const groundGrad = ctx.createLinearGradient(0, roadTop, 0, height);
    groundGrad.addColorStop(0, '#0a1222');
    groundGrad.addColorStop(0.32, '#060b16');
    groundGrad.addColorStop(1, '#03050a');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, roadTop, width, roadHeight);

    // Drifting valley mist & twilight haze bands
    for (const band of hazeBands) {
      const by = height * lerp(band.yRatio, band.yRatio - 0.03, progress);
      const driftX = Math.sin(timeMs * band.speed + band.phase) * width * 0.09;
      const bGrad = ctx.createLinearGradient(0, by, 0, by + height * band.heightRatio);
      bGrad.addColorStop(0, 'rgba(186, 204, 240, 0)');
      bGrad.addColorStop(0.5, `rgba(186, 204, 240, ${band.alpha})`);
      bGrad.addColorStop(1, 'rgba(186, 204, 240, 0)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(driftX - width * 0.12, by, width * 1.24, height * band.heightRatio);
    }

    // Highway light streaks with depth scaling and scroll acceleration
    const scrollBoost = lerp(1, 1.95, progress);
    for (const s of streaks) {
      s.xNorm += s.speed * dt * scrollBoost;
      if (s.xNorm > 1.18) s.xNorm = -0.18;
      if (s.xNorm < -0.18) s.xNorm = 1.18;

      const sy = roadTop + s.yLane * Math.max(26, roadHeight * 0.82);
      const sx = s.xNorm * width;
      const len = s.length * width * lerp(0.85, 1.25, progress);
      const lineW = lerp(1.0, 2.3, s.depth);

      if (s.depth > 0.65 && s.warm) {
        drawBloomSprite(
          sx,
          sy,
          lineW * 4.5,
          'rgba(255, 198, 112, 0.25)',
          s.alpha * 0.35
        );
      }

      const trailGrad = ctx.createLinearGradient(sx, sy, sx - s.dir * len, sy);
      if (s.warm) {
        trailGrad.addColorStop(0, `rgba(255, 210, 128, ${s.alpha})`);
        trailGrad.addColorStop(1, 'rgba(255, 145, 68, 0)');
      } else {
        trailGrad.addColorStop(0, `rgba(176, 226, 255, ${s.alpha * 0.88})`);
        trailGrad.addColorStop(1, 'rgba(116, 184, 255, 0)');
      }

      ctx.strokeStyle = trailGrad;
      ctx.lineWidth = lineW;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - s.dir * len, sy);
      ctx.stroke();
    }

    // Subtle floating atmospheric light motes
    for (const m of motes) {
      m.x = (((m.x + m.driftX * dt) % 1) + 1) % 1;
      m.y += m.driftY * dt;
      if (m.y < 0.2) m.y = 0.92;
      const pulse = 0.6 + 0.4 * Math.sin(timeMs * 0.0015 + m.phase);
      ctx.fillStyle = `rgba(255, 224, 178, ${m.alpha * pulse})`;
      ctx.beginPath();
      ctx.arc(m.x * width, m.y * height, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function render(timeMs, progress) {
    if (!width || !height) resize();
    drawSkyAndAtmosphere(timeMs, progress);
    drawFarSkyline(progress);
    drawMidgroundSkyline(timeMs, progress);
    drawHeroTowers(timeMs, progress);
    drawReunionTower(timeMs, progress);
    drawCorridorAndTraffic(timeMs, progress);
    lastTimeMs = timeMs;
  }

  return { resize, render };
}
