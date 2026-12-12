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

// Custom GLSL Realistic New Year Firework Shader (expanding shell -> gravity droop -> sparkle twinkle -> ember fade)
const FIREWORK_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  uniform float uProgress;

  attribute float aScale;
  attribute float aTimeMultiplier;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vAlpha;

  float remap(float value, float originMin, float originMax, float destinationMin, float destinationMax) {
    return destinationMin + (value - originMin) * (destinationMax - destinationMin) / (originMax - originMin);
  }

  void main() {
    float progress = uProgress * aTimeMultiplier;
    vec3 newPosition = position;

    // 1. Fast initial blast expansion
    float explodingProgress = remap(progress, 0.0, 0.12, 0.0, 1.0);
    explodingProgress = clamp(explodingProgress, 0.0, 1.0);
    explodingProgress = 1.0 - pow(1.0 - explodingProgress, 3.2);
    newPosition *= explodingProgress;

    // 2. Heavy New Year willow gravity fall
    float fallingProgress = remap(progress, 0.1, 1.0, 0.0, 1.0);
    fallingProgress = clamp(fallingProgress, 0.0, 1.0);
    fallingProgress = 1.0 - pow(1.0 - fallingProgress, 2.4);
    newPosition.y -= fallingProgress * 18.5;

    // 3. Size envelope (burst flash -> sustained ember -> fade out)
    float sizeOpeningProgress = remap(progress, 0.0, 0.125, 0.0, 1.0);
    float sizeClosingProgress = remap(progress, 0.18, 1.0, 1.0, 0.0);
    float sizeProgress = min(sizeOpeningProgress, sizeClosingProgress);
    sizeProgress = clamp(sizeProgress, 0.0, 1.0);

    // 4. High-frequency strobe twinkling at tail end
    float twinklingProgress = remap(progress, 0.22, 0.85, 0.0, 1.0);
    twinklingProgress = clamp(twinklingProgress, 0.0, 1.0);
    float sizeTwinkling = sin(progress * 38.0 + aTimeMultiplier * 14.0) * 0.5 + 0.5;
    sizeTwinkling = 1.0 - sizeTwinkling * twinklingProgress;

    vec4 modelPosition = modelMatrix * vec4(newPosition, 1.0);
    vec4 viewPosition = viewMatrix * modelPosition;
    gl_Position = projectionMatrix * viewPosition;

    gl_PointSize = uSize * uPixelRatio * aScale * sizeProgress * sizeTwinkling;
    gl_PointSize *= (1.0 / max(12.0, -viewPosition.z));

    vColor = aColor;
    vAlpha = clamp(1.0 - remap(progress, 0.55, 1.0, 0.0, 1.0), 0.0, 1.0);
  }
`;

const FIREWORK_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    // Hot incandescent white-gold core + colored corona + soft halo
    float core = smoothstep(0.16, 0.0, dist);
    float halo = pow(max(0.0, 1.0 - dist * 2.0), 2.4);

    vec3 col = mix(vColor, vec3(1.0, 0.98, 0.92), core * 0.85);
    float alpha = (halo * 0.9 + core * 0.6) * vAlpha;

    gl_FragColor = vec4(col * 1.45, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createSkylineFacadeTexture(seed, accentHex = '#ffd28a') {
  const texCanvas = document.createElement('canvas');
  texCanvas.width = 256;
  texCanvas.height = 512;
  const tctx = texCanvas.getContext('2d');
  const rand = seededRandom(seed);

  tctx.fillStyle = '#060c18';
  tctx.fillRect(0, 0, 256, 512);

  // Architectural mullions & spandrel bands
  tctx.strokeStyle = 'rgba(130, 175, 224, 0.14)';
  tctx.lineWidth = 1;
  for (let x = 0; x <= 256; x += 16) {
    tctx.beginPath();
    tctx.moveTo(x, 0);
    tctx.lineTo(x, 512);
    tctx.stroke();
  }
  for (let y = 0; y <= 512; y += 14) {
    tctx.beginPath();
    tctx.moveTo(0, y);
    tctx.lineTo(256, y);
    tctx.stroke();
  }

  for (let y = 6; y < 502; y += 14) {
    if (y % 98 === 0) continue; // Mechanical floor setback band
    const rowLit = rand() < 0.55;
    for (let x = 3; x < 248; x += 16) {
      if ((rowLit && rand() < 0.45) || rand() < 0.18) {
        tctx.fillStyle = rand() > 0.34 ? accentHex : 'rgba(176, 224, 255, 0.78)';
        tctx.fillRect(x, y, 10, 6);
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

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x02050d);
    scene.fog = new THREE.FogExp2(0x040916, 0.0028);

    camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 1100);
    camera.position.set(0, 175, 225);
    camera.lookAt(0, 18, -12);

    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));

    bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.85, 0.55, 0.72);
    composer.addPass(bloomPass);

    webglReady = true;
  } catch {
    webglReady = false;
  }

  const towerGroup = new THREE.Group();
  const reunionGroup = new THREE.Group();
  const trafficGroup = new THREE.Group();
  const activeShaderFireworks = [];
  const trafficStreaks = [];
  const risingShells = [];

  let reunionSphere = null;
  let reunionRing = null;
  let burstLight = null;
  let nextShellMs = 150;

  if (webglReady && scene) {
    // Rich dusk-to-midnight sky dome shader
    const skyGeo = new THREE.SphereGeometry(620, 32, 24);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(0x010309) },
        uMidColor: { value: new THREE.Color(0x08152e) },
        uHorizonColor: { value: new THREE.Color(0x281f38) }
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
          col = mix(col, uTopColor, smoothstep(0.28, 0.82, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    const hemiLight = new THREE.HemisphereLight(0x8cb8ff, 0x241826, 0.95);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xffb46b, 1.4);
    rimLight.position.set(-120, 85, -130);
    scene.add(rimLight);

    burstLight = new THREE.PointLight(0xffbe6b, 0, 340, 1.35);
    burstLight.position.set(0, 75, -18);
    scene.add(burstLight);

    // Trinity River & Downtown Ground Plane
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x050914,
      roughness: 0.78,
      metalness: 0.25
    });
    const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(760, 760), groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    scene.add(groundMesh);

    const gridHelper = new THREE.GridHelper(560, 56, 0x1d3b66, 0x0d1a30);
    gridHelper.position.y = 0.2;
    scene.add(gridHelper);

    // Starfield
    const starCount = 650;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 340 + rand() * 180;
      const theta = rand() * Math.PI * 2;
      const phi = rand() * Math.PI * 0.44;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 30;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 80;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    scene.add(
      new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0xe6f0ff, size: 1.5, transparent: true, opacity: 0.78 })
      )
    );

    // Dense Downtown Dallas Skyline Cluster (Hero Landmark Towers + Surrounding Urban Blocks)
    const heroTowers = [
      { x: -135, z: -48, w: 20, d: 20, h: 58, accent: '#ffd28a', crown: 'none' },
      { x: -108, z: -32, w: 22, d: 22, h: 78, accent: '#9ed2ff', crown: 'stepped' },
      { x: -78, z: -18, w: 26, d: 24, h: 108, accent: '#ffd28a', crown: 'fountain' },
      { x: -42, z: -22, w: 28, d: 26, h: 138, accent: '#6ef7c8', crown: 'bofa' },
      { x: 38, z: -20, w: 27, d: 25, h: 124, accent: '#ffd28a', crown: 'comerica' },
      { x: 72, z: -30, w: 23, d: 22, h: 94, accent: '#9ed2ff', crown: 'stepped' },
      { x: 104, z: -40, w: 20, d: 20, h: 74, accent: '#ffd28a', crown: 'spire' },
      { x: 134, z: -52, w: 19, d: 19, h: 56, accent: '#9ed2ff', crown: 'none' }
    ];

    heroTowers.forEach((spec, idx) => {
      const tex = createSkylineFacadeTexture(2000 + idx * 83, spec.accent);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.85,
        roughness: 0.3,
        metalness: 0.6
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(spec.w, spec.h, spec.d), mat);
      mesh.position.set(spec.x, spec.h * 0.5, spec.z);
      towerGroup.add(mesh);

      if (spec.crown === 'bofa') {
        const crown = new THREE.Mesh(
          new THREE.BoxGeometry(spec.w * 1.04, 6.5, spec.d * 1.04),
          new THREE.MeshBasicMaterial({ color: 0x56f5c2 })
        );
        crown.position.set(spec.x, spec.h - 3, spec.z);
        towerGroup.add(crown);
      } else if (spec.crown === 'comerica') {
        const topTier = new THREE.Mesh(
          new THREE.BoxGeometry(spec.w * 0.7, 8, spec.d * 0.7),
          mat
        );
        topTier.position.set(spec.x, spec.h + 4, spec.z);
        towerGroup.add(topTier);
      } else if (spec.crown === 'fountain') {
        const prismGeo = new THREE.CylinderGeometry(spec.w * 0.65, spec.w * 0.76, 6, 4);
        prismGeo.rotateY(Math.PI / 4);
        const prism = new THREE.Mesh(prismGeo, mat);
        prism.position.set(spec.x, spec.h + 3, spec.z);
        prism.rotation.z = -0.14;
        towerGroup.add(prism);
      } else if (spec.crown === 'spire') {
        const spire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.4, 1.3, 22, 8),
          new THREE.MeshBasicMaterial({ color: 0xc8e0ff })
        );
        spire.position.set(spec.x, spec.h + 11, spec.z);
        towerGroup.add(spire);
      }
    });

    // Mid-rise downtown grid blocks for real aerial depth
    const blockTex = createSkylineFacadeTexture(9091, '#ffcf86');
    const blockMat = new THREE.MeshStandardMaterial({
      map: blockTex,
      emissiveMap: blockTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.55,
      roughness: 0.45,
      metalness: 0.45
    });

    for (let i = 0; i < 42; i++) {
      const bx = (rand() - 0.5) * 320;
      const bz = -110 + rand() * 165;
      if (Math.abs(bx) < 26 && Math.abs(bz + 12) < 24) continue; // Keep Reunion plaza clear
      const bw = 11 + rand() * 14;
      const bd = 11 + rand() * 14;
      const bh = 14 + rand() * 34;
      const bMesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), blockMat);
      bMesh.position.set(bx, bh * 0.5, bz);
      towerGroup.add(bMesh);
    }
    scene.add(towerGroup);

    // Reunion Tower Landmark
    reunionGroup.position.set(0, 0, -10);
    const legMat = new THREE.MeshStandardMaterial({
      color: 0xb2c6de,
      roughness: 0.35,
      metalness: 0.8
    });
    const coreShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 72, 14), legMat);
    coreShaft.position.y = 36;
    reunionGroup.add(coreShaft);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.0, 71, 8), legMat);
      strut.position.set(Math.cos(a) * 4.6, 35.5, Math.sin(a) * 4.6);
      strut.rotation.z = -Math.cos(a) * 0.08;
      strut.rotation.x = Math.sin(a) * 0.08;
      reunionGroup.add(strut);
    }

    reunionSphere = new THREE.Mesh(
      new THREE.SphereGeometry(11.5, 32, 24),
      new THREE.MeshStandardMaterial({
        color: 0xffb85e,
        emissive: 0xff9238,
        emissiveIntensity: 1.55,
        roughness: 0.22,
        metalness: 0.1
      })
    );
    reunionSphere.position.y = 76;
    reunionGroup.add(reunionSphere);

    reunionRing = new THREE.Mesh(
      new THREE.TorusGeometry(14.2, 0.55, 12, 56),
      new THREE.MeshBasicMaterial({ color: 0xffe6a8 })
    );
    reunionRing.position.y = 76;
    reunionGroup.add(reunionRing);
    scene.add(reunionGroup);

    // Highway Light Streams (I-35E / Woodall Rodgers)
    for (let i = 0; i < 68; i++) {
      const dir = rand() > 0.48 ? 1 : -1;
      const laneZ = 28 + rand() * 110;
      const len = 10 + rand() * 18;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(len, 0.5, 0.9),
        new THREE.MeshBasicMaterial({
          color: dir === 1 || rand() > 0.28 ? 0xffc270 : 0x8ed6ff,
          transparent: true,
          opacity: 0.45 + rand() * 0.45
        })
      );
      mesh.position.set((rand() - 0.5) * 340, 0.6, laneZ);
      trafficGroup.add(mesh);
      trafficStreaks.push({ mesh, speed: (26 + rand() * 44) * dir, xLimit: 195 });
    }
    scene.add(trafficGroup);
  }

  const fireworkColorSets = [
    [0xffd685, 0xff9848, 0xfff6dc], // Warm New Year Champagne Gold
    [0xff9e7d, 0xee5484, 0xffe0c8], // Rose Crimson & Gold
    [0x8ee2ff, 0xffd284, 0xe0f7ff], // Ice Cyan & Amber
    [0x7cf5cb, 0xffcf78, 0xe8fff6]  // Emerald & Gold
  ];

  function detonateShaderFirework(origin, radius, count, palette) {
    if (!webglReady || !scene) return;

    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const timeMultipliers = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const spherical = new THREE.Spherical(
        radius * (0.72 + rand() * 0.34),
        Math.acos(2.0 * rand() - 1.0),
        rand() * Math.PI * 2
      );
      const pos = new THREE.Vector3().setFromSpherical(spherical);
      positions[i * 3] = pos.x;
      positions[i * 3 + 1] = pos.y;
      positions[i * 3 + 2] = pos.z;

      scales[i] = 0.65 + rand() * 0.85;
      timeMultipliers[i] = 0.85 + rand() * 0.45;

      const c = new THREE.Color(palette[i % palette.length]);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geometry.setAttribute('aTimeMultiplier', new THREE.BufferAttribute(timeMultipliers, 1));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.ShaderMaterial({
      vertexShader: FIREWORK_VERTEX_SHADER,
      fragmentShader: FIREWORK_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: 540 },
        uPixelRatio: { value: dpr },
        uProgress: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const points = new THREE.Points(geometry, material);
    points.position.copy(origin);
    scene.add(points);

    activeShaderFireworks.push({
      points,
      geometry,
      material,
      life: 0,
      duration: 2.8 + rand() * 0.8
    });

    if (burstLight) {
      burstLight.position.set(origin.x, origin.y, origin.z + 16);
      burstLight.color.setHex(palette[0]);
      burstLight.intensity = 5.5;
    }
  }

  function launchRisingShell(progress) {
    if (!webglReady || !scene || prefersReducedMotion) return;

    const sideMix = smoothstep(0.25, 0.95, progress);
    const startX = (rand() - 0.5) * 150;
    const startY = 12;
    const startZ = -18 + (rand() - 0.5) * 34;

    const targetX = startX + (rand() - 0.5) * 34;
    const targetY = lerp(115, 118, sideMix) + (rand() - 0.5) * 32;
    const targetZ = startZ - 14;

    const palette = fireworkColorSets[Math.floor(rand() * fireworkColorSets.length)];

    const headMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff3d4 })
    );
    headMesh.position.set(startX, startY, startZ);
    scene.add(headMesh);

    risingShells.push({
      mesh: headMesh,
      start: new THREE.Vector3(startX, startY, startZ),
      target: new THREE.Vector3(targetX, targetY, targetZ),
      t: 0,
      speed: 1.35 + rand() * 0.45,
      palette,
      radius: 26 + rand() * 14,
      count: 420
    });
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
      for (const fw of activeShaderFireworks) {
        fw.material.uniforms.uPixelRatio.value = dpr;
      }
    }
  }

  function render(timeMs, progress) {
    if (!webglReady) return;

    const dt = lastTimeMs ? Math.min(0.05, Math.max(0.001, (timeMs - lastTimeMs) / 1000)) : 1 / 60;

    // Two-stage cinematic camera choreography:
    // Stage 1 (0.0 -> 0.32): Push forward through the midnight fireworks curtain
    // Stage 2 (0.28 -> 1.0): Bank & dive from high overhead into wide Downtown Dallas side skyline
    const pushPhase = smoothstep(0.0, 0.34, progress);
    const cityDive = smoothstep(0.24, 0.96, progress);

    const camX = lerp(0, 182, cityDive) + Math.sin(timeMs * 0.00025) * 6;
    const camY = lerp(188, 165, pushPhase) - lerp(0, 124, cityDive);
    const camZ = lerp(245, 195, pushPhase) - lerp(0, 62, cityDive);

    camera.position.set(camX, camY, camZ);
    camera.lookAt(
      lerp(0, -12, cityDive),
      lerp(42, 54, cityDive),
      lerp(-16, -20, cityDive)
    );

    if (reunionSphere && reunionRing) {
      if (!prefersReducedMotion) {
        reunionRing.rotation.x = Math.PI * 0.36 + Math.sin(timeMs * 0.001) * 0.25;
        reunionRing.rotation.z = timeMs * 0.00075 + progress * Math.PI * 1.5;
      }
      reunionSphere.material.emissiveIntensity = 1.45 + 0.25 * Math.sin(timeMs * 0.0024);
    }

    if (burstLight && burstLight.intensity > 0.02) {
      burstLight.intensity = Math.max(0, burstLight.intensity - dt * 6.5);
    }

    if (!prefersReducedMotion) {
      for (const tr of trafficStreaks) {
        tr.mesh.position.x += tr.speed * dt * lerp(1, 1.75, cityDive);
        if (tr.mesh.position.x > tr.xLimit) tr.mesh.position.x = -tr.xLimit;
        if (tr.mesh.position.x < -tr.xLimit) tr.mesh.position.x = tr.xLimit;
      }

      if (timeMs >= nextShellMs && risingShells.length + activeShaderFireworks.length < 6) {
        launchRisingShell(progress);
        nextShellMs = timeMs + lerp(680, 920, cityDive) + rand() * 420;
      }

      for (let i = risingShells.length - 1; i >= 0; i--) {
        const sh = risingShells[i];
        sh.t += dt * sh.speed;
        const easeT = 1 - Math.pow(1 - Math.min(1, sh.t), 2);
        sh.mesh.position.lerpVectors(sh.start, sh.target, easeT);
        sh.mesh.position.x += Math.sin(sh.t * 14) * 0.45;

        if (sh.t >= 1) {
          detonateShaderFirework(sh.target, sh.radius, sh.count, sh.palette);
          scene.remove(sh.mesh);
          sh.mesh.geometry.dispose();
          sh.mesh.material.dispose();
          risingShells.splice(i, 1);
        }
      }

      for (let i = activeShaderFireworks.length - 1; i >= 0; i--) {
        const fw = activeShaderFireworks[i];
        fw.life += dt;
        const norm = fw.life / fw.duration;
        if (norm >= 1) {
          scene.remove(fw.points);
          fw.geometry.dispose();
          fw.material.dispose();
          activeShaderFireworks.splice(i, 1);
          continue;
        }
        fw.material.uniforms.uTime.value = timeMs * 0.001;
        fw.material.uniforms.uProgress.value = norm;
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
