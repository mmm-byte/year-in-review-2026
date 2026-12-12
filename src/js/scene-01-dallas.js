import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export const DALLAS_MEDIA_SOURCES = {
  fireworksOpening: [
    'assets/opening-fireworks.jpg',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Fireworks%20on%20New%20Year%27s%20Eve%20in%20a%20small%20Swabian%20village%20(1),%20brightened.jpg?width=2560',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Fireworks%20in%20Helsinki,%20Finland;%202022%E2%80%932023%20New%20Year%27s%20Eve%20(1).jpg?width=2560'
  ],
  skylineBackdrop: [
    'assets/dallas-skyline-night.jpg',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Dallas%20skyline%20at%20night%20over%20the%20Trinity%20River%20in%202015.png?width=2560',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Reunion%20Tower%20-%20Dallas%20Skyline%20(48850331256).jpg?width=2560'
  ]
};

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

function loadTextureWithFallback(urls, onLoaded) {
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');

  const tryIndex = (idx) => {
    if (idx >= urls.length) return;
    loader.load(
      urls[idx],
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        tex.needsUpdate = true;
        onLoaded(tex);
      },
      undefined,
      () => tryIndex(idx + 1)
    );
  };

  tryIndex(0);
}

// High-detail photographic skyscraper curtain-wall texture with realistic glass reflections & lit office floors
function createPhotorealFacadeTexture(seed, tintHex = '#ffd596', glassHex = '#0a162b') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(seed);

  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0, glassHex);
  baseGrad.addColorStop(0.55, '#071020');
  baseGrad.addColorStop(1, '#030711');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle vertical sky-reflection streaks across glass curtain wall
  for (let i = 0; i < 14; i++) {
    const sx = rand() * 256;
    const sw = 4 + rand() * 14;
    ctx.fillStyle = `rgba(135, 185, 245, ${0.03 + rand() * 0.05})`;
    ctx.fillRect(sx, 0, sw, 512);
  }

  // Mullion grid
  ctx.strokeStyle = 'rgba(120, 168, 224, 0.16)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 256; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Realistic occupied office floors & warm interior bays
  for (let y = 4; y < 504; y += 12) {
    if (y % 84 === 0) continue; // Mechanical floor band
    const floorOccupancy = rand();
    if (floorOccupancy < 0.25) continue;

    for (let x = 3; x < 248; x += 16) {
      if (rand() < floorOccupancy * 0.68) {
        const isWarm = rand() > 0.28;
        ctx.fillStyle = isWarm ? tintHex : 'rgba(186, 228, 255, 0.85)';
        ctx.fillRect(x, y, 10, 5);
        // Subtle interior ceiling glow
        ctx.fillStyle = isWarm ? 'rgba(255, 210, 140, 0.22)' : 'rgba(175, 220, 255, 0.18)';
        ctx.fillRect(x - 1, y - 1, 12, 7);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Radial soft shadow texture cast onto the Trinity River surface beneath the floating Downtown island
function createIslandShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(256, 256, 24, 256, 256, 245);
  grad.addColorStop(0, 'rgba(0, 2, 8, 0.92)');
  grad.addColorStop(0.45, 'rgba(1, 4, 14, 0.72)');
  grad.addColorStop(0.78, 'rgba(2, 6, 20, 0.28)');
  grad.addColorStop(1, 'rgba(2, 6, 20, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Crisp LED / Illuminated Tow Banner Texture: "★ HAPPY NEW YEAR 2026 ★"
function createNewYearBannerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 1536, 256);

  // Dark translucent midnight silk banner body with gold border trim
  const bodyGrad = ctx.createLinearGradient(0, 24, 0, 232);
  bodyGrad.addColorStop(0, 'rgba(8, 14, 30, 0.92)');
  bodyGrad.addColorStop(0.5, 'rgba(16, 24, 48, 0.95)');
  bodyGrad.addColorStop(1, 'rgba(6, 11, 24, 0.92)');

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(24, 26, 1488, 204, 24);
  ctx.fill();

  ctx.lineWidth = 5;
  ctx.strokeStyle = '#ffcb74';
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 242, 208, 0.45)';
  ctx.beginPath();
  ctx.roundRect(36, 38, 1464, 180, 18);
  ctx.stroke();

  // Glowing golden headline
  ctx.save();
  ctx.font = '800 84px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255, 184, 76, 0.95)';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#fff9ea';
  ctx.fillText('★  HAPPY NEW YEAR 2026  ★', 768, 132);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Custom GLSL Trinity River Water Shader (ripples + city reflection shimmer + firework flash reflection)
const RIVER_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const RIVER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uFireworkFlash;
  uniform vec3 uFlashColor;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vec2 p = vWorldPos.xz * 0.045;

    // Multi-layered animated water ripples
    float w1 = sin(p.x * 3.4 + uTime * 1.45 + cos(p.y * 2.2 - uTime * 0.9));
    float w2 = cos(p.y * 5.8 - uTime * 1.85 + sin(p.x * 4.1 + uTime * 1.1));
    float w3 = sin((p.x + p.y) * 8.5 + uTime * 2.4);
    float ripple = (w1 * 0.45 + w2 * 0.35 + w3 * 0.2);

    // Deep Trinity River midnight palette
    vec3 deepWater = vec3(0.012, 0.026, 0.058);
    vec3 crestColor = vec3(0.055, 0.115, 0.215);
    vec3 col = mix(deepWater, crestColor, smoothstep(-0.6, 0.85, ripple));

    // Vertical reflection columns from the floating Downtown Dallas skyline above
    float centerBand = exp(-pow(vWorldPos.x * 0.011, 2.0)) * exp(-pow((vWorldPos.z + 8.0) * 0.014, 2.0));
    float citySparkle = smoothstep(0.42, 0.92, sin(vWorldPos.x * 1.9 + ripple * 4.2) * cos(vWorldPos.z * 0.75 - uTime * 1.6));
    vec3 cityReflect = mix(vec3(1.0, 0.74, 0.36), vec3(0.35, 0.96, 0.78), 0.5 + 0.5 * sin(vWorldPos.x * 0.09));
    col += cityReflect * centerBand * citySparkle * 0.52;

    // Dynamic firework burst reflection shimmering on the river
    float pyroGlint = smoothstep(0.25, 0.95, ripple) * centerBand;
    col += uFlashColor * uFireworkFlash * pyroGlint * 0.55;

    // Distance horizon fade into midnight sky
    float distFade = 1.0 - smoothstep(140.0, 390.0, length(vWorldPos.xz));
    gl_FragColor = vec4(col * distFade, 1.0);
  }
`;

// Realistic New Year Firework Particle Shader
const FIREWORK_VERTEX_SHADER = /* glsl */ `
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

    float explodingProgress = clamp(remap(progress, 0.0, 0.12, 0.0, 1.0), 0.0, 1.0);
    explodingProgress = 1.0 - pow(1.0 - explodingProgress, 3.2);
    newPosition *= explodingProgress;

    float fallingProgress = clamp(remap(progress, 0.1, 1.0, 0.0, 1.0), 0.0, 1.0);
    fallingProgress = 1.0 - pow(1.0 - fallingProgress, 2.4);
    newPosition.y -= fallingProgress * 15.5;

    float sizeOpeningProgress = remap(progress, 0.0, 0.125, 0.0, 1.0);
    float sizeClosingProgress = remap(progress, 0.2, 1.0, 1.0, 0.0);
    float sizeProgress = clamp(min(sizeOpeningProgress, sizeClosingProgress), 0.0, 1.0);

    float twinklingProgress = clamp(remap(progress, 0.24, 0.88, 0.0, 1.0), 0.0, 1.0);
    float sizeTwinkling = sin(progress * 42.0 + aTimeMultiplier * 16.0) * 0.5 + 0.5;
    sizeTwinkling = 1.0 - sizeTwinkling * twinklingProgress;

    vec4 modelPosition = modelMatrix * vec4(newPosition, 1.0);
    vec4 viewPosition = viewMatrix * modelPosition;
    gl_Position = projectionMatrix * viewPosition;

    gl_PointSize = uSize * uPixelRatio * aScale * sizeProgress * sizeTwinkling;
    gl_PointSize *= (1.0 / max(12.0, -viewPosition.z));

    vColor = aColor;
    vAlpha = clamp(1.0 - remap(progress, 0.58, 1.0, 0.0, 1.0), 0.0, 1.0);
  }
`;

const FIREWORK_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    float core = smoothstep(0.15, 0.0, dist);
    float halo = pow(max(0.0, 1.0 - dist * 2.0), 2.3);

    vec3 col = mix(vColor, vec3(1.0, 0.98, 0.92), core * 0.88);
    float alpha = (halo * 0.92 + core * 0.65) * vAlpha;

    gl_FragColor = vec4(col * 1.5, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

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
    scene.fog = new THREE.FogExp2(0x030814, 0.0022);

    camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 1100);
    camera.position.set(0, 62, 185);
    camera.lookAt(0, 28, -10);

    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));

    bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.85, 0.55, 0.74);
    composer.addPass(bloomPass);

    webglReady = true;
  } catch {
    webglReady = false;
  }

  let riverMat = null;
  let shadowDiscMesh = null;
  let underglowLight = null;
  let burstLight = null;
  let reunionSphere = null;
  let reunionRing = null;
  let backdropMesh = null;

  const floatingDallasIsland = new THREE.Group();
  const planeRig = new THREE.Group();
  let propMesh = null;
  let bannerMesh = null;
  let bannerPositionsOrig = null;
  let beaconLightMesh = null;

  const activeShaderFireworks = [];
  const risingShells = [];
  let nextShellMs = 240;
  let flashIntensity = 0;
  const flashColor = new THREE.Color(0xffbe6b);

  if (webglReady && scene) {
    // 1. Deep Midnight Sky Dome
    const skyGeo = new THREE.SphereGeometry(640, 32, 24);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x010308) },
        uMid: { value: new THREE.Color(0x071229) },
        uHorizon: { value: new THREE.Color(0x1b243f) }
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
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
          col = mix(col, uTop, smoothstep(0.28, 0.82, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Subtle distant photographic Dallas horizon haze plane far behind the 3D floating island
    const backdropMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    backdropMesh = new THREE.Mesh(new THREE.PlaneGeometry(460, 180), backdropMat);
    backdropMesh.position.set(0, 62, -210);
    scene.add(backdropMesh);

    loadTextureWithFallback(DALLAS_MEDIA_SOURCES.skylineBackdrop, (tex) => {
      backdropMat.map = tex;
      backdropMat.opacity = 0.16;
      backdropMat.needsUpdate = true;
    });

    // Starfield
    const starCount = 580;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 340 + rand() * 190;
      const theta = rand() * Math.PI * 2;
      const phi = rand() * Math.PI * 0.42;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 25;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 80;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    scene.add(
      new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0xe6f0ff, size: 1.45, transparent: true, opacity: 0.78 })
      )
    );

    // Lighting
    scene.add(new THREE.HemisphereLight(0x9ac0ff, 0x1b243b, 1.05));

    const keyLight = new THREE.DirectionalLight(0xffd094, 1.45);
    keyLight.position.set(-110, 120, 95);
    scene.add(keyLight);

    underglowLight = new THREE.PointLight(0x52c8ff, 3.2, 160, 1.4);
    underglowLight.position.set(0, 4, -8);
    scene.add(underglowLight);

    burstLight = new THREE.PointLight(0xffbe6b, 0, 320, 1.3);
    burstLight.position.set(0, 95, -10);
    scene.add(burstLight);

    // 2. Animated Trinity River Water Plane (y = 0) + Floating Island Shadow Cast Below
    riverMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uFireworkFlash: { value: 0 },
        uFlashColor: { value: flashColor }
      },
      vertexShader: RIVER_VERTEX_SHADER,
      fragmentShader: RIVER_FRAGMENT_SHADER
    });
    const riverMesh = new THREE.Mesh(new THREE.PlaneGeometry(820, 820, 1, 1), riverMat);
    riverMesh.rotation.x = -Math.PI / 2;
    riverMesh.position.y = 0;
    scene.add(riverMesh);

    // Soft dark shadow directly beneath the levitating Downtown Dallas island on the river surface
    const shadowTex = createIslandShadowTexture();
    shadowDiscMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(210, 130),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.88,
        depthWrite: false
      })
    );
    shadowDiscMesh.rotation.x = -Math.PI / 2;
    shadowDiscMesh.position.set(0, 0.18, -10);
    scene.add(shadowDiscMesh);

    // 3. 3D Floating Downtown Dallas Architectural Island (levitating between river shadow and fireworks)
    floatingDallasIsland.position.set(0, 15, -10);

    // Sculpted layered urban plinth / floating rock-and-steel base slab
    const plinthUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(86, 76, 4.5, 8),
      new THREE.MeshStandardMaterial({
        color: 0x0d172a,
        roughness: 0.45,
        metalness: 0.72
      })
    );
    plinthUpper.scale.set(1.18, 1, 0.74);
    plinthUpper.rotation.y = Math.PI / 8;
    plinthUpper.position.y = -2.2;
    floatingDallasIsland.add(plinthUpper);

    const plinthUnderside = new THREE.Mesh(
      new THREE.ConeGeometry(74, 10, 8),
      new THREE.MeshStandardMaterial({
        color: 0x060c18,
        emissive: 0x163a68,
        emissiveIntensity: 0.42,
        roughness: 0.65,
        metalness: 0.5
      })
    );
    plinthUnderside.scale.set(1.16, 1, 0.72);
    plinthUnderside.rotation.x = Math.PI;
    plinthUnderside.rotation.y = Math.PI / 8;
    plinthUnderside.position.y = -9.4;
    floatingDallasIsland.add(plinthUnderside);

    // Glowing cyan/amber anti-gravity perimeter trim ring around the floating island
    const rimRing = new THREE.Mesh(
      new THREE.RingGeometry(83, 85.2, 8),
      new THREE.MeshBasicMaterial({
        color: 0x6ce0ff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65
      })
    );
    rimRing.rotation.x = -Math.PI / 2;
    rimRing.rotation.z = Math.PI / 8;
    rimRing.scale.set(1.18, 0.74, 1);
    rimRing.position.y = 0.1;
    floatingDallasIsland.add(rimRing);

    // Hero Dallas Skyscrapers on the Floating Island
    const landmarks = [
      { x: -64, z: -14, w: 12, d: 12, h: 34, tint: '#ffd696', style: 'flat' },
      { x: -48, z: -6, w: 14, d: 13, h: 48, tint: '#a4d6ff', style: 'fountain' },
      { x: -26, z: -8, w: 15, d: 14, h: 66, tint: '#6ef7c8', style: 'bofa' },
      { x: 24, z: -7, w: 15, d: 14, h: 58, tint: '#ffd696', style: 'comerica' },
      { x: 44, z: -12, w: 13, d: 12, h: 44, tint: '#a4d6ff', style: 'stepped' },
      { x: 62, z: -16, w: 11, d: 11, h: 35, tint: '#ffd696', style: 'spire' }
    ];

    landmarks.forEach((b, idx) => {
      const tex = createPhotorealFacadeTexture(3100 + idx * 97, b.tint);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.92,
        roughness: 0.25,
        metalness: 0.68
      });

      const tower = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
      tower.position.set(b.x, b.h * 0.5, b.z);
      floatingDallasIsland.add(tower);

      if (b.style === 'bofa') {
        // Bank of America Plaza iconic green argon outline
        const crown = new THREE.Mesh(
          new THREE.BoxGeometry(b.w * 1.05, 3.6, b.d * 1.05),
          new THREE.MeshBasicMaterial({ color: 0x52ffbe })
        );
        crown.position.set(b.x, b.h - 1.5, b.z);
        floatingDallasIsland.add(crown);

        const verticalStrip = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, b.h, b.d * 1.03),
          new THREE.MeshBasicMaterial({ color: 0x52ffbe })
        );
        verticalStrip.position.set(b.x, b.h * 0.5, b.z);
        floatingDallasIsland.add(verticalStrip);
      } else if (b.style === 'fountain') {
        const prismGeo = new THREE.CylinderGeometry(b.w * 0.62, b.w * 0.74, 4.5, 4);
        prismGeo.rotateY(Math.PI / 4);
        const prism = new THREE.Mesh(prismGeo, mat);
        prism.position.set(b.x, b.h + 2.2, b.z);
        prism.rotation.z = -0.16;
        floatingDallasIsland.add(prism);
      } else if (b.style === 'comerica') {
        const crownTier = new THREE.Mesh(
          new THREE.BoxGeometry(b.w * 0.68, 5.5, b.d * 0.68),
          mat
        );
        crownTier.position.set(b.x, b.h + 2.7, b.z);
        floatingDallasIsland.add(crownTier);
      } else if (b.style === 'spire') {
        const spire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 0.75, 13, 8),
          new THREE.MeshBasicMaterial({ color: 0xd8ecff })
        );
        spire.position.set(b.x, b.h + 6.5, b.z);
        floatingDallasIsland.add(spire);
      }
    });

    // Surrounding downtown mid-rise blocks on the floating island
    const blockTex = createPhotorealFacadeTexture(7721, '#ffd088');
    const blockMat = new THREE.MeshStandardMaterial({
      map: blockTex,
      emissiveMap: blockTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.65,
      roughness: 0.38,
      metalness: 0.52
    });

    for (let i = 0; i < 34; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 14 + rand() * 56;
      const bx = Math.cos(angle) * dist * 1.15;
      const bz = Math.sin(angle) * dist * 0.65;
      if (Math.abs(bx) < 12 && Math.abs(bz - 8) < 12) continue; // Keep Reunion Tower foreground open

      const bw = 5.5 + rand() * 6.5;
      const bd = 5.5 + rand() * 6.5;
      const bh = 7 + rand() * 19;
      const block = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), blockMat);
      block.position.set(bx, bh * 0.5, bz);
      floatingDallasIsland.add(block);
    }

    // Reunion Tower ("The Ball") on the front-center of the floating Dallas island
    const reunionGroup = new THREE.Group();
    reunionGroup.position.set(0, 0, 8);

    const strutMat = new THREE.MeshStandardMaterial({
      color: 0xc2d4ea,
      roughness: 0.3,
      metalness: 0.85
    });
    const centralCore = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 38, 12), strutMat);
    centralCore.position.y = 19;
    reunionGroup.add(centralCore);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 37.5, 8), strutMat);
      strut.position.set(Math.cos(a) * 2.5, 18.7, Math.sin(a) * 2.5);
      strut.rotation.z = -Math.cos(a) * 0.07;
      strut.rotation.x = Math.sin(a) * 0.07;
      reunionGroup.add(strut);
    }

    reunionSphere = new THREE.Mesh(
      new THREE.SphereGeometry(6.4, 32, 24),
      new THREE.MeshStandardMaterial({
        color: 0xffc066,
        emissive: 0xff9436,
        emissiveIntensity: 1.65,
        roughness: 0.2,
        metalness: 0.1
      })
    );
    reunionSphere.position.y = 40;
    reunionGroup.add(reunionSphere);

    reunionRing = new THREE.Mesh(
      new THREE.TorusGeometry(8.1, 0.34, 12, 56),
      new THREE.MeshBasicMaterial({ color: 0xffe8b0 })
    );
    reunionRing.position.y = 40;
    reunionGroup.add(reunionRing);

    floatingDallasIsland.add(reunionGroup);
    scene.add(floatingDallasIsland);

    // 4. 3D Airplane Towing Illuminated "HAPPY NEW YEAR 2026" Banner Above the Skyline
    const fuselageMat = new THREE.MeshStandardMaterial({
      color: 0xf4f7ff,
      emissive: 0x243454,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.75
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xffb85c,
      emissive: 0xff8c28,
      emissiveIntensity: 0.7,
      roughness: 0.3,
      metalness: 0.6
    });

    const airplaneGroup = new THREE.Group();
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 7.6, 14), fuselageMat);
    fuselage.rotation.z = -Math.PI / 2;
    airplaneGroup.add(fuselage);

    const noseCone = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.8, 14), trimMat);
    noseCone.rotation.z = -Math.PI / 2;
    noseCone.position.x = 4.6;
    airplaneGroup.add(noseCone);

    const mainWing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 11.4), fuselageMat);
    mainWing.position.set(1.1, 0.1, 0);
    airplaneGroup.add(mainWing);

    const tailWing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 3.8), trimMat);
    tailWing.position.set(-3.2, 0.25, 0);
    airplaneGroup.add(tailWing);

    const verticalFin = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 0.12), trimMat);
    verticalFin.position.set(-3.2, 1.0, 0);
    airplaneGroup.add(verticalFin);

    propMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 3.1, 0.26),
      new THREE.MeshBasicMaterial({ color: 0xffe4b8 })
    );
    propMesh.position.set(5.55, 0, 0);
    airplaneGroup.add(propMesh);

    beaconLightMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xff4d6d })
    );
    beaconLightMesh.position.set(-3.2, 2.05, 0);
    airplaneGroup.add(beaconLightMesh);

    planeRig.add(airplaneGroup);

    // Tow cable connecting tail of airplane to the banner bridle
    const cableGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-3.8, 0.1, 0),
      new THREE.Vector3(-8.5, 0.8, 0),
      new THREE.Vector3(-8.5, -0.8, 0),
      new THREE.Vector3(-3.8, 0.1, 0)
    ]);
    const cableLine = new THREE.Line(
      cableGeo,
      new THREE.LineBasicMaterial({ color: 0xffd894, transparent: true, opacity: 0.78 })
    );
    planeRig.add(cableLine);

    // Waving 3D Banner Mesh ("★ HAPPY NEW YEAR 2026 ★")
    const bannerTex = createNewYearBannerTexture();
    const bannerGeo = new THREE.PlaneGeometry(34, 5.6, 36, 4);
    bannerPositionsOrig = Float32Array.from(bannerGeo.attributes.position.array);

    const bannerMat = new THREE.MeshBasicMaterial({
      map: bannerTex,
      transparent: true,
      side: THREE.DoubleSide
    });
    bannerMesh = new THREE.Mesh(bannerGeo, bannerMat);
    bannerMesh.position.set(-25.5, 0, 0);
    planeRig.add(bannerMesh);

    planeRig.position.set(-140, 86, 18);
    scene.add(planeRig);
  }

  const fireworkColorSets = [
    [0xffd685, 0xff9848, 0xfff6dc],
    [0xff9e7d, 0xee5484, 0xffe0c8],
    [0x8ee2ff, 0xffd284, 0xe0f7ff],
    [0x7cf5cb, 0xffcf78, 0xe8fff6]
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
        uSize: { value: 520 },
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
      duration: 2.7 + rand() * 0.8
    });

    flashIntensity = 1.0;
    flashColor.setHex(palette[0]);
    if (burstLight) {
      burstLight.position.set(origin.x, origin.y, origin.z + 18);
      burstLight.color.setHex(palette[0]);
      burstLight.intensity = 5.2;
    }
  }

  function launchRisingShell() {
    if (!webglReady || !scene || prefersReducedMotion) return;

    const startX = (rand() - 0.5) * 145;
    const startY = 38;
    const startZ = -18 + (rand() - 0.5) * 24;

    const targetX = startX + (rand() - 0.5) * 28;
    const targetY = 98 + rand() * 26;
    const targetZ = startZ - 8;

    const palette = fireworkColorSets[Math.floor(rand() * fireworkColorSets.length)];

    const headMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff5dc })
    );
    headMesh.position.set(startX, startY, startZ);
    scene.add(headMesh);

    risingShells.push({
      mesh: headMesh,
      start: new THREE.Vector3(startX, startY, startZ),
      target: new THREE.Vector3(targetX, targetY, targetZ),
      t: 0,
      speed: 1.45 + rand() * 0.45,
      palette,
      radius: 22 + rand() * 12,
      count: 400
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
    const timeSec = timeMs * 0.001;

    // Gentle levitation bob of the 3D Downtown Dallas island above its river shadow
    const hoverBob = prefersReducedMotion ? 0 : Math.sin(timeSec * 1.15) * 1.65;
    floatingDallasIsland.position.y = 15.5 + hoverBob;
    floatingDallasIsland.rotation.y = lerp(-0.18, 0.24, smoothstep(0.22, 1.0, progress)) +
      (prefersReducedMotion ? 0 : Math.sin(timeSec * 0.35) * 0.04);

    if (shadowDiscMesh) {
      const shadowScale = 1.0 - hoverBob * 0.025;
      shadowDiscMesh.scale.set(shadowScale, shadowScale, 1);
      shadowDiscMesh.material.opacity = 0.84 - hoverBob * 0.03;
    }

    if (underglowLight) {
      underglowLight.intensity = 3.1 + Math.sin(timeSec * 2.1) * 0.45;
    }

    if (reunionSphere && reunionRing) {
      if (!prefersReducedMotion) {
        reunionRing.rotation.x = Math.PI * 0.36 + Math.sin(timeSec * 1.1) * 0.25;
        reunionRing.rotation.z = timeSec * 0.85 + progress * Math.PI * 1.4;
      }
      reunionSphere.material.emissiveIntensity = 1.55 + 0.25 * Math.sin(timeSec * 2.5);
    }

    // Airplane towing "HAPPY NEW YEAR 2026" banner across the sky above Downtown Dallas
    const flightCycle = prefersReducedMotion ? 0.52 : ((timeSec * 0.055) % 1);
    const flightMix = lerp(flightCycle, clamp01(lerp(0.28, 0.72, smoothstep(0.25, 0.95, progress))), 0.35);
    const planeX = lerp(-125, 138, flightMix);
    const planeY = 86 + Math.sin(timeSec * 1.4) * 1.6;
    const planeZ = 22 + Math.cos(flightMix * Math.PI) * 14;

    planeRig.position.set(planeX, planeY, planeZ);
    planeRig.rotation.y = -0.14;
    planeRig.rotation.z = Math.sin(timeSec * 1.5) * 0.035;

    if (propMesh && !prefersReducedMotion) {
      propMesh.rotation.x += dt * 38.0;
    }
    if (beaconLightMesh) {
      const blink = Math.sin(timeSec * 7.5) > 0.35;
      beaconLightMesh.visible = blink;
    }

    // Cloth wave ripple along the towed "HAPPY NEW YEAR 2026" banner
    if (bannerMesh && bannerPositionsOrig && !prefersReducedMotion) {
      const posAttr = bannerMesh.geometry.attributes.position;
      const arr = posAttr.array;
      for (let i = 0; i < arr.length; i += 3) {
        const ox = bannerPositionsOrig[i];
        const distFromTow = Math.max(0, 17 - ox); // 0 at leading edge (x=+17), 34 at trailing edge (x=-17)
        const wave = Math.sin(distFromTow * 0.34 - timeSec * 6.2) * (0.14 + distFromTow * 0.022);
        arr[i + 2] = wave;
      }
      posAttr.needsUpdate = true;
    }

    // Camera choreography: sweeps from elevated perspective down to frame River + Floating Dallas + Banner + Fireworks
    const heroGlide = smoothstep(0.18, 0.96, progress);
    camera.position.set(
      lerp(-28, 34, heroGlide),
      lerp(82, 46, heroGlide),
      lerp(195, 168, heroGlide)
    );
    camera.lookAt(0, lerp(34, 42, heroGlide), -6);

    flashIntensity = Math.max(0, flashIntensity - dt * 1.9);
    if (burstLight && burstLight.intensity > 0.02) {
      burstLight.intensity = Math.max(0, burstLight.intensity - dt * 6.5);
    }

    if (riverMat) {
      riverMat.uniforms.uTime.value = timeSec;
      riverMat.uniforms.uFireworkFlash.value = flashIntensity;
    }

    if (!prefersReducedMotion) {
      if (timeMs >= nextShellMs && risingShells.length + activeShaderFireworks.length < 6) {
        launchRisingShell();
        nextShellMs = timeMs + 680 + rand() * 440;
      }

      for (let i = risingShells.length - 1; i >= 0; i--) {
        const sh = risingShells[i];
        sh.t += dt * sh.speed;
        const easeT = 1 - Math.pow(1 - Math.min(1, sh.t), 2);
        sh.mesh.position.lerpVectors(sh.start, sh.target, easeT);
        sh.mesh.position.x += Math.sin(sh.t * 14) * 0.35;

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

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}
