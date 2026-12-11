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

export function createScene01Renderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const rand = seededRandom(202601);

  let width = 0;
  let height = 0;
  let dpr = 1;

  // Pre-generate atmospheric stars and drifting haze wisps
  const stars = Array.from({ length: 72 }, () => ({
    x: rand(),
    y: rand() * 0.46,
    r: 0.55 + rand() * 1.15,
    baseAlpha: 0.14 + rand() * 0.45,
    phase: rand() * Math.PI * 2,
    speed: 0.0008 + rand() * 0.0015
  }));

  const hazeBands = Array.from({ length: 6 }, (_, i) => ({
    yRatio: 0.54 + i * 0.055,
    speed: (i % 2 === 0 ? 1 : -1) * (0.000018 + rand() * 0.000025),
    phase: rand() * 1000,
    alpha: 0.035 + (i % 3) * 0.015,
    heightRatio: 0.06 + (i % 2) * 0.03
  }));

  // Building definitions for mid-ground and foreground Downtown Dallas skyline
  const midTowers = [
    { xR: 0.06, wR: 0.048, hR: 0.22, crown: 'flat' },
    { xR: 0.115, wR: 0.042, hR: 0.29, crown: 'stepped' },
    { xR: 0.165, wR: 0.055, hR: 0.25, crown: 'flat' },
    { xR: 0.228, wR: 0.046, hR: 0.34, crown: 'spire' },
    { xR: 0.282, wR: 0.052, hR: 0.27, crown: 'flat' },
    { xR: 0.68, wR: 0.05, hR: 0.31, crown: 'stepped' },
    { xR: 0.738, wR: 0.056, hR: 0.38, crown: 'spire' },
    { xR: 0.802, wR: 0.045, hR: 0.26, crown: 'flat' },
    { xR: 0.855, wR: 0.052, hR: 0.33, crown: 'stepped' },
    { xR: 0.915, wR: 0.058, hR: 0.24, crown: 'flat' }
  ];

  // Signature hero cluster inspired by Fountain Place / Bank of America Plaza / Comerica Bank silhouettes
  const heroTowers = [
    { xR: 0.338, wR: 0.058, hR: 0.42, style: 'fountain' },
    { xR: 0.405, wR: 0.064, hR: 0.48, style: 'bofa' },
    { xR: 0.568, wR: 0.062, hR: 0.45, style: 'comerica' },
    { xR: 0.636, wR: 0.05, hR: 0.36, style: 'glass' }
  ];

  // Traffic streaks across lower foreground highway/viaduct corridor
  const streaks = Array.from({ length: 34 }, () => {
    const dir = rand() > 0.45 ? 1 : -1;
    return {
      dir,
      yLane: rand(),
      xNorm: rand(),
      length: 0.04 + rand() * 0.11,
      speed: (0.045 + rand() * 0.085) * dir,
      warm: dir === 1 || rand() > 0.35,
      alpha: 0.35 + rand() * 0.55
    };
  });

  // Pre-seed lit window matrix per hero tower
  const towerWindows = heroTowers.map((t, idx) => {
    const tRand = seededRandom(400 + idx * 37);
    const cols = 10;
    const rows = 26;
    const cells = [];
    for (let r = 1; r < rows; r++) {
      for (let c = 1; c < cols; c++) {
        if (tRand() < 0.28) {
          cells.push({
            cRatio: c / cols,
            rRatio: r / rows,
            warmth: tRand(),
            twinklePhase: tRand() * Math.PI * 2
          });
        }
      }
    }
    return cells;
  });

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawSky(timeMs, progress) {
    // Blue-hour twilight shifting subtly into deeper night as user scrolls down
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.78);
    skyGrad.addColorStop(0, progress > 0.5 ? '#040814' : '#081226');
    skyGrad.addColorStop(0.36, progress > 0.5 ? '#0d1c38' : '#162c52');
    skyGrad.addColorStop(0.68, '#2b3858');
    skyGrad.addColorStop(1, '#583d46');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle sunset/dusk horizon glow behind the skyline
    const horizonGlow = ctx.createRadialGradient(
      width * lerp(0.54, 0.46, progress),
      height * 0.64,
      10,
      width * 0.5,
      height * 0.64,
      width * 0.52
    );
    horizonGlow.addColorStop(0, `rgba(255, 168, 96, ${lerp(0.24, 0.11, progress)})`);
    horizonGlow.addColorStop(0.45, `rgba(126, 92, 138, ${lerp(0.14, 0.07, progress)})`);
    horizonGlow.addColorStop(1, 'rgba(10, 18, 36, 0)');
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, 0, width, height);

    // Twinkling upper twilight stars
    for (const st of stars) {
      const tw = 0.72 + 0.28 * Math.sin(timeMs * st.speed + st.phase);
      const fadeByScroll = Math.max(0.15, 1 - progress * 0.65);
      ctx.fillStyle = `rgba(232, 240, 255, ${st.baseAlpha * tw * fadeByScroll})`;
      ctx.beginPath();
      ctx.arc(st.x * width, st.y * height, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMidgroundSkyline(progress) {
    const horizonY = height * lerp(0.7, 0.66, progress);
    const parallaxX = (progress - 0.5) * width * 0.03;

    ctx.save();
    ctx.translate(parallaxX, 0);

    for (const b of midTowers) {
      const bx = b.xR * width;
      const bw = b.wR * width;
      const bh = b.hR * height;
      const by = horizonY - bh;

      ctx.fillStyle = '#0c1528';
      ctx.fillRect(bx, by, bw, bh + height * 0.25);

      // Subtle rim light on left edge
      ctx.fillStyle = 'rgba(148, 188, 235, 0.14)';
      ctx.fillRect(bx, by, 1.5, bh);

      if (b.crown === 'stepped') {
        ctx.fillRect(bx + bw * 0.2, by - bh * 0.08, bw * 0.6, bh * 0.08);
      } else if (b.crown === 'spire') {
        ctx.strokeStyle = 'rgba(175, 208, 245, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(bx + bw * 0.5, by);
        ctx.lineTo(bx + bw * 0.5, by - height * 0.055);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawHeroTowers(timeMs, progress) {
    const groundY = height * lerp(0.74, 0.7, progress);
    const parallaxX = (progress - 0.5) * width * -0.065;

    ctx.save();
    ctx.translate(parallaxX, 0);

    heroTowers.forEach((t, idx) => {
      const tx = t.xR * width;
      const tw = Math.max(34, t.wR * width);
      const th = t.hR * height;
      const ty = groundY - th;

      const bodyGrad = ctx.createLinearGradient(tx, ty, tx + tw, groundY);
      bodyGrad.addColorStop(0, '#132038');
      bodyGrad.addColorStop(0.65, '#0b1324');
      bodyGrad.addColorStop(1, '#070c18');

      ctx.fillStyle = bodyGrad;

      if (t.style === 'fountain') {
        // Slanted geometric profile inspired by Fountain Place
        ctx.beginPath();
        ctx.moveTo(tx, groundY);
        ctx.lineTo(tx + tw * 0.18, ty);
        ctx.lineTo(tx + tw, ty + th * 0.12);
        ctx.lineTo(tx + tw * 0.85, groundY);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(tx, ty, tw, th + height * 0.25);
      }

      // Architectural edge highlight
      ctx.fillStyle = 'rgba(168, 206, 248, 0.18)';
      ctx.fillRect(tx, ty, 1.5, th);

      // Bank of America style green-cyan crown accent
      if (t.style === 'bofa') {
        ctx.save();
        ctx.shadowColor = 'rgba(72, 232, 185, 0.65)';
        ctx.shadowBlur = 14;
        ctx.strokeStyle = 'rgba(110, 245, 205, 0.82)';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 3, ty + 3, tw - 6, Math.min(22, th * 0.08));
        ctx.restore();
      }

      // Lit office windows
      const winList = towerWindows[idx] || [];
      for (const w of winList) {
        const pulse = 0.65 + 0.35 * Math.sin(timeMs * 0.0012 + w.twinklePhase);
        const wx = tx + w.cRatio * (tw - 6) + 2;
        const wy = ty + w.rRatio * (th - 12) + 6;
        ctx.fillStyle =
          w.warmth > 0.32
            ? `rgba(255, 204, 128, ${0.42 * pulse})`
            : `rgba(155, 212, 255, ${0.28 * pulse})`;
        ctx.fillRect(wx, wy, 2.2, 3.2);
      }
    });

    ctx.restore();
  }

  function drawReunionTower(timeMs, progress) {
    // Positioned slightly left-of-center to balance the skyline composition
    const parallaxX = (progress - 0.5) * width * -0.08;
    const scale = lerp(1, 1.18, progress);
    const baseX = width * 0.486 + parallaxX;
    const baseY = height * lerp(0.75, 0.72, progress);
    const shaftTopY = baseY - height * 0.29 * scale;
    const domeRadius = Math.min(width, height) * 0.052 * scale;
    const domeCenterY = shaftTopY - domeRadius * 0.55;

    ctx.save();

    // Support legs & central shaft
    ctx.strokeStyle = '#9db4cc';
    ctx.lineWidth = Math.max(1.5, 2.2 * scale);

    ctx.beginPath();
    ctx.moveTo(baseX - 11 * scale, baseY);
    ctx.lineTo(baseX - 3 * scale, shaftTopY);
    ctx.moveTo(baseX + 11 * scale, baseY);
    ctx.lineTo(baseX + 3 * scale, shaftTopY);
    ctx.moveTo(baseX, baseY);
    ctx.lineTo(baseX, shaftTopY);
    ctx.stroke();

    // Geodesic illuminated sphere halo
    const haloGrad = ctx.createRadialGradient(
      baseX,
      domeCenterY,
      domeRadius * 0.2,
      baseX,
      domeCenterY,
      domeRadius * 2.5
    );
    haloGrad.addColorStop(0, 'rgba(255, 198, 112, 0.36)');
    haloGrad.addColorStop(0.55, 'rgba(255, 145, 72, 0.12)');
    haloGrad.addColorStop(1, 'rgba(255, 145, 72, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(baseX, domeCenterY, domeRadius * 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Sphere core
    const sphereGrad = ctx.createRadialGradient(
      baseX - domeRadius * 0.25,
      domeCenterY - domeRadius * 0.25,
      2,
      baseX,
      domeCenterY,
      domeRadius
    );
    sphereGrad.addColorStop(0, '#fff2d6');
    sphereGrad.addColorStop(0.55, '#ffb35c');
    sphereGrad.addColorStop(1, '#c95b28');

    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(baseX, domeCenterY, domeRadius, 0, Math.PI * 2);
    ctx.fill();

    // Animated geodesic light rings
    ctx.strokeStyle = 'rgba(255, 246, 224, 0.55)';
    ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i++) {
      const ry = domeRadius * (0.22 * i);
      const halfSpan = Math.sqrt(Math.max(0, domeRadius * domeRadius - ry * ry));
      ctx.beginPath();
      ctx.moveTo(baseX - halfSpan, domeCenterY + ry);
      ctx.quadraticCurveTo(
        baseX,
        domeCenterY + ry + Math.sin(timeMs * 0.002 + i) * 3,
        baseX + halfSpan,
        domeCenterY + ry
      );
      ctx.stroke();
    }

    // Rotating outer light ring accent
    const ringAngle = timeMs * 0.0007 + progress * Math.PI * 1.4;
    ctx.save();
    ctx.translate(baseX, domeCenterY);
    ctx.rotate(ringAngle);
    ctx.strokeStyle = 'rgba(255, 214, 138, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, domeRadius * 1.16, -0.45, 0.75);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawAtmosphereAndTraffic(timeMs, progress) {
    const roadTop = height * lerp(0.75, 0.71, progress);
    const roadHeight = height - roadTop;

    // Grounded dark urban base
    const groundGrad = ctx.createLinearGradient(0, roadTop, 0, height);
    groundGrad.addColorStop(0, '#09101f');
    groundGrad.addColorStop(0.35, '#060a14');
    groundGrad.addColorStop(1, '#03050a');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, roadTop, width, roadHeight);

    // Drifting twilight haze bands across mid/lower frame
    for (const band of hazeBands) {
      const by = height * lerp(band.yRatio, band.yRatio - 0.03, progress);
      const driftX = Math.sin(timeMs * band.speed + band.phase) * width * 0.08;
      const bGrad = ctx.createLinearGradient(0, by, 0, by + height * band.heightRatio);
      bGrad.addColorStop(0, 'rgba(180, 198, 235, 0)');
      bGrad.addColorStop(0.5, `rgba(180, 198, 235, ${band.alpha})`);
      bGrad.addColorStop(1, 'rgba(180, 198, 235, 0)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(driftX - width * 0.1, by, width * 1.2, height * band.heightRatio);
    }

    // Distant highway light trails moving with time + scroll scrub
    const dtSeconds = 1 / 60;
    for (const s of streaks) {
      s.xNorm += s.speed * dtSeconds * lerp(1, 1.85, progress);
      if (s.xNorm > 1.15) s.xNorm = -0.15;
      if (s.xNorm < -0.15) s.xNorm = 1.15;

      const sy = roadTop + s.yLane * Math.max(24, roadHeight * 0.78);
      const sx = s.xNorm * width;
      const len = s.length * width * lerp(0.85, 1.3, progress);

      const trailGrad = ctx.createLinearGradient(sx, sy, sx - s.dir * len, sy);
      if (s.warm) {
        trailGrad.addColorStop(0, `rgba(255, 206, 122, ${s.alpha})`);
        trailGrad.addColorStop(1, 'rgba(255, 150, 72, 0)');
      } else {
        trailGrad.addColorStop(0, `rgba(175, 224, 255, ${s.alpha * 0.85})`);
        trailGrad.addColorStop(1, 'rgba(120, 185, 255, 0)');
      }

      ctx.strokeStyle = trailGrad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - s.dir * len, sy);
      ctx.stroke();
    }
  }

  function render(timeMs, progress) {
    if (!width || !height) resize();
    drawSky(timeMs, progress);
    drawMidgroundSkyline(progress);
    drawHeroTowers(timeMs, progress);
    drawReunionTower(timeMs, progress);
    drawAtmosphereAndTraffic(timeMs, progress);
  }

  return { resize, render };
}
