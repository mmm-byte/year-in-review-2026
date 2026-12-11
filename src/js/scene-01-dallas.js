import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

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

function createWindowTexture(seed, accentHex = '#ffd28a') {
  const texCanvas = document.createElement('canvas');
  texCanvas.width = 128;
  texCanvas.height = 256;
  const tctx = texCanvas.getContext('2d');
  const rand = seededRandom(seed);

  tctx.fillStyle = '#070d1b';
  tctx.fillRect(0, 0, 128, 256);

  // Subtle curtain-wall grid
  tctx.strokeStyle = 'rgba(130, 175, 224, 0.14)';
  tctx.lineWidth = 1;
  for (let x = 0; x <= 128; x += 16) {
    tctx.beginPath();
    tctx.moveTo(x, 0);
    tctx.lineTo(x, 256);
    tctx.stroke();
  }
  for (let y = 0; y <= 256; y += 12) {
    tctx.beginPath();
    tctx.moveTo(0, y);
    tctx.lineTo(128, y);
    tctx.stroke();
  }

  for (let y = 6; y < 248; y += 12) {
    if (y === 90 || y === 174) continue; // Mechanical bands
    for (let x = 4; x < 120; x += 16) {
      if (rand() < 0.34) {
        tctx.fillStyle = rand() > 0.32 ? accentHex : 'rgba(170, 222, 255, 0.72)';
        tctx.fillRect(x, y, 8, 5);
      }
    }
  }

  const texture = new THREE.CanvasTexture(texCanvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createScene01Renderer(canvas) {
  const rand = seededRandom(20260704);
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 1280;
  let height = 720;
  let dpr = 1;
  let lastTimeMs = null;
  let webglReady = false;

  let renderer = null;
  let scene = null;
  let camera = null;
  let composer = null;
  let bloomPass = null;
  let fallback2dCtx = null;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060d1e, 0.0042);

    camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 900);
    camera.position.set(0, 145, 195);
    camera.lookAt(0, 8, -10);

    composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.58, 0.52, 0.78);
    composer.addPass(bloomPass);

    webglReady = true;
  } catch {
    fallback2dCtx = canvas.getContext('2d', { alpha: true });
    webglReady = false;
  }

  // 3D Lighting rig
  const towerGroup = new THREE.Group();
  const reunionGroup = new THREE.Group();
  const trafficGroup = new THREE.Group();
  const cityGroundGroup = new THREE.Group();

  let reunionSphere = null;
  let reunionRing = null;
  let pointLightBurst = null;

  const trafficStreaks = [];
  const fireworksBursts = [];
  let nextBurstMs = 250;

  if (webglReady && scene) {
    const hemiLight = new THREE.HemisphereLight(0x8cb8ff, 0x2a1c28, 0.95);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xffb46b, 1.35);
    rimLight.position.set(-90, 65, -110);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x69a7ff, 0.75);
    fillLight.position.set(110, 80, 95);
    scene.add(fillLight);

    pointLightBurst = new THREE.PointLight(0xffb55c, 0, 260, 1.4);
    pointLightBurst.position.set(0, 52, -15);
    scene.add(pointLightBurst);

    // Ground plane & street grid for aerial-to-side perspective
    const groundGeo = new THREE.PlaneGeometry(520, 520, 48, 48);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x060b17,
      roughness: 0.85,
      metalness: 0.15
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    cityGroundGroup.add(groundMesh);

    const gridHelper = new THREE.GridHelper(440, 44, 0x23426e, 0x11203a);
    gridHelper.position.y = 0.25;
    cityGroundGroup.add(gridHelper);
    scene.add(cityGroundGroup);

    // Starfield dome in 3D space
    const starCount = 480;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const radius = 260 + rand() * 140;
      const theta = rand() * Math.PI * 2;
      const phi = rand() * Math.PI * 0.42;
      starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = radius * Math.cos(phi) + 25;
      starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta) - 80;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe4eeff,
      size: 1.4,
      transparent: true,
      opacity: 0.75
    });
    scene.add(new THREE.Points(starGeo, starMat));

    // 3D Downtown Dallas Skyline Towers
    const towerSpecs = [
      { x: -105, z: -38, w: 16, d: 16, h: 48, accent: '#ffd28a', crown: 'none' },
      { x: -82, z: -24, w: 18, d: 18, h: 66, accent: '#9ed2ff', crown: 'stepped' },
      { x: -56, z: -14, w: 22, d: 20, h: 86, accent: '#ffd28a', crown: 'fountain' },
      { x: -28, z: -18, w: 24, d: 22, h: 108, accent: '#76f7cb', crown: 'bofa' },
      { x: 34, z: -16, w: 23, d: 21, h: 98, accent: '#ffd28a', crown: 'comerica' },
      { x: 62, z: -26, w: 19, d: 19, h: 76, accent: '#9ed2ff', crown: 'stepped' },
      { x: 88, z: -34, w: 17, d: 17, h: 58, accent: '#ffd28a', crown: 'spire' },
      { x: 112, z: -46, w: 16, d: 16, h: 44, accent: '#9ed2ff', crown: 'none' },
      { x: -96, z: 22, w: 14, d: 14, h: 32, accent: '#ffd28a', crown: 'none' },
      { x: -68, z: 28, w: 15, d: 15, h: 38, accent: '#9ed2ff', crown: 'none' },
      { x: 66, z: 26, w: 15, d: 15, h: 36, accent: '#ffd28a', crown: 'none' },
      { x: 94, z: 20, w: 14, d: 14, h: 29, accent: '#9ed2ff', crown: 'none' }
    ];

    towerSpecs.forEach((spec, idx) => {
      const winTex = createWindowTexture(1000 + idx * 71, spec.accent);
      const geo = new THREE.BoxGeometry(spec.w, spec.h, spec.d);
      const mat = new THREE.MeshStandardMaterial({
        map: winTex,
        emissiveMap: winTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.72,
        roughness: 0.35,
        metalness: 0.55
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(spec.x, spec.h * 0.5, spec.z);
      towerGroup.add(mesh);

      if (spec.crown === 'bofa') {
        const crownGeo = new THREE.BoxGeometry(spec.w * 1.03, 5.5, spec.d * 1.03);
        const crownMat = new THREE.MeshBasicMaterial({ color: 0x56f5c2 });
        const crownMesh = new THREE.Mesh(crownGeo, crownMat);
        crownMesh.position.set(spec.x, spec.h - 2.5, spec.z);
        towerGroup.add(crownMesh);
      } else if (spec.crown === 'comerica') {
        const step1 = new THREE.Mesh(
          new THREE.BoxGeometry(spec.w * 0.72, 6, spec.d * 0.72),
          mat
        );
        step1.position.set(spec.x, spec.h + 3, spec.z);
        towerGroup.add(step1);
      } else if (spec.crown === 'fountain') {
        const capGeo = new THREE.CylinderGeometry(spec.w * 0.65, spec.w * 0.75, 5, 4);
        capGeo.rotateY(Math.PI / 4);
        const capMesh = new THREE.Mesh(capGeo, mat);
        capMesh.position.set(spec.x, spec.h + 2.5, spec.z);
        capMesh.rotation.z = -0.14;
        towerGroup.add(capMesh);
      } else if (spec.crown === 'spire') {
        const spireMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.35, 1.1, 16, 8),
          new THREE.MeshBasicMaterial({ color: 0xbfd9f8 })
        );
        spireMesh.position.set(spec.x, spec.h + 8, spec.z);
        towerGroup.add(spireMesh);
      }
    });
    scene.add(towerGroup);

    // Reunion Tower Landmark in 3D space
    reunionGroup.position.set(4, 0, -8);

    const legMat = new THREE.MeshStandardMaterial({
      color: 0xa8bdd6,
      roughness: 0.4,
      metalness: 0.75
    });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.8, 56, 12), legMat);
    shaft.position.y = 28;
    reunionGroup.add(shaft);

    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 55, 8), legMat);
      leg.position.set(Math.cos(angle) * 3.8, 27.5, Math.sin(angle) * 3.8);
      leg.rotation.z = -Math.cos(angle) * 0.08;
      leg.rotation.x = Math.sin(angle) * 0.08;
      reunionGroup.add(leg);
    }

    const sphereGeo = new THREE.SphereGeometry(9.2, 28, 20);
    const sphereMat = new THREE.MeshStandardMaterial({
      color: 0xffb45c,
      emissive: 0xff8c36,
      emissiveIntensity: 1.45,
      roughness: 0.25,
      metalness: 0.1
    });
    reunionSphere = new THREE.Mesh(sphereGeo, sphereMat);
    reunionSphere.position.y = 60;
    reunionGroup.add(reunionSphere);

    const ringGeo = new THREE.TorusGeometry(11.4, 0.45, 12, 48);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe29e });
    reunionRing = new THREE.Mesh(ringGeo, ringMat);
    reunionRing.position.y = 60;
    reunionGroup.add(reunionRing);

    scene.add(reunionGroup);

    // Highway / Trinity corridor 3D light ribbons
    for (let i = 0; i < 54; i++) {
      const dir = rand() > 0.48 ? 1 : -1;
      const laneZ = 22 + rand() * 88;
      const len = 8 + rand() * 14;
      const geo = new THREE.BoxGeometry(len, 0.45, 0.85);
      const mat = new THREE.MeshBasicMaterial({
        color: dir === 1 || rand() > 0.25 ? 0xffbe6b : 0x8ad4ff,
        transparent: true,
        opacity: 0.45 + rand() * 0.45
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((rand() - 0.5) * 280, 0.55, laneZ);
      trafficGroup.add(mesh);
      trafficStreaks.push({
        mesh,
        dir,
        speed: (22 + rand() * 38) * dir,
        xLimit: 165
      });
    }
    scene.add(trafficGroup);
  }

  const burstPalettes = [
    [0xffd480, 0xff9448, 0xfff3d6],
    [0xffa484, 0xe85c80, 0xffe0c4],
    [0x92deff, 0xffd48a, 0xdaf5ff],
    [0x82f6ce, 0xffd07a, 0xe6fff5]
  ];

  function spawn3DFirework(progress) {
    if (!webglReady || !scene || prefersReducedMotion) return;

    const sideMix = smoothstep(0.15, 0.88, progress);
    const originX = (rand() - 0.5) * 140 + lerp(0, 12, sideMix);
    const originY = lerp(68, 86, sideMix) + (rand() - 0.5) * 26;
    const originZ = lerp(-24, -46, sideMix) + (rand() - 0.5) * 28;
    const palette = burstPalettes[Math.floor(rand() * burstPalettes.length)];
    const count = 110;

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const velocities = [];

    for (let i = 0; i < count; i++) {
      positions[i * 3] = originX;
      positions[i * 3 + 1] = originY;
      positions[i * 3 + 2] = originZ;

      const c = new THREE.Color(palette[i % palette.length]);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      const u = rand();
      const v = rand();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const speed = 16 + rand() * 24;

      velocities.push({
        vx: speed * Math.sin(phi) * Math.cos(theta),
        vy: speed * Math.cos(phi) + 6,
        vz: speed * Math.sin(phi) * Math.sin(theta)
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 2.35,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const points = new THREE.Points(geo, mat);
    scene.add(points);

    fireworksBursts.push({
      points,
      geo,
      mat,
      velocities,
      life: 0,
      maxLife: 2.1 + rand() * 0.8
    });

    if (pointLightBurst) {
      pointLightBurst.position.set(originX, originY, originZ + 12);
      pointLightBurst.color.setHex(palette[0]);
      pointLightBurst.intensity = 4.2;
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth || 1280;
    height = canvas.clientHeight || window.innerHeight || 720;

    if (webglReady && renderer && camera) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (composer) {
        composer.setPixelRatio(dpr);
        composer.setSize(width, height);
      }
      if (bloomPass) {
        bloomPass.resolution.set(width, height);
      }
    } else if (fallback2dCtx) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      fallback2dCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function render(timeMs, progress) {
    if (!webglReady && !fallback2dCtx) return;

    const dt = lastTimeMs ? Math.min(0.05, Math.max(0.001, (timeMs - lastTimeMs) / 1000)) : 1 / 60;

    if (!webglReady && fallback2dCtx) {
      fallback2dCtx.clearRect(0, 0, width, height);
      lastTimeMs = timeMs;
      return;
    }

    // Top-to-side 3D camera sweep across Downtown Dallas
    const sideMix = smoothstep(0.08, 0.92, progress);
    const camX = lerp(-24, 158, sideMix) + Math.sin(timeMs * 0.00025) * 6;
    const camY = lerp(152, 34, sideMix);
    const camZ = lerp(175, 118, sideMix);

    camera.position.set(camX, camY, camZ);
    camera.lookAt(lerp(0, -10, sideMix), lerp(10, 44, sideMix), lerp(-12, -16, sideMix));

    if (reunionSphere && reunionRing) {
      if (!prefersReducedMotion) {
        reunionRing.rotation.x = Math.PI * 0.36 + Math.sin(timeMs * 0.001) * 0.25;
        reunionRing.rotation.z = timeMs * 0.0007 + progress * Math.PI * 1.4;
      }
      const pulse = 1.35 + 0.25 * Math.sin(timeMs * 0.0024);
      reunionSphere.material.emissiveIntensity = pulse;
    }

    if (pointLightBurst && pointLightBurst.intensity > 0.01) {
      pointLightBurst.intensity = Math.max(0, pointLightBurst.intensity - dt * 5.2);
    }

    if (!prefersReducedMotion) {
      for (const tr of trafficStreaks) {
        tr.mesh.position.x += tr.speed * dt * lerp(1, 1.7, progress);
        if (tr.mesh.position.x > tr.xLimit) tr.mesh.position.x = -tr.xLimit;
        if (tr.mesh.position.x < -tr.xLimit) tr.mesh.position.x = tr.xLimit;
      }

      if (timeMs >= nextBurstMs && fireworksBursts.length < 4) {
        spawn3DFirework(progress);
        nextBurstMs = timeMs + lerp(1400, 760, progress) + rand() * 450;
      }

      for (let i = fireworksBursts.length - 1; i >= 0; i--) {
        const b = fireworksBursts[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          scene.remove(b.points);
          b.geo.dispose();
          b.mat.dispose();
          fireworksBursts.splice(i, 1);
          continue;
        }

        const posAttr = b.geo.getAttribute('position');
        const arr = posAttr.array;
        for (let p = 0; p < b.velocities.length; p++) {
          const v = b.velocities[p];
          v.vx *= Math.pow(0.965, dt * 60);
          v.vy = v.vy * Math.pow(0.965, dt * 60) - 9.8 * dt;
          v.vz *= Math.pow(0.965, dt * 60);

          arr[p * 3] += v.vx * dt;
          arr[p * 3 + 1] += v.vy * dt;
          arr[p * 3 + 2] += v.vz * dt;
        }
        posAttr.needsUpdate = true;

        const lifeRatio = b.life / b.maxLife;
        b.mat.opacity = Math.pow(1 - lifeRatio, 1.35);
      }
    }

    if (composer) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }

    lastTimeMs = timeMs;
  }

  return { resize, render };
}
