import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// Verified Wikimedia Commons high-resolution Downtown Dallas & New Year Fireworks photography
// Special:FilePath redirects reliably to CORS-enabled Wikimedia CDN originals/thumbnails
export const DALLAS_MEDIA_SOURCES = {
  fireworksOpening: [
    'assets/opening-fireworks.jpg',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Fireworks%20on%20New%20Year%27s%20Eve%20in%20a%20small%20Swabian%20village%20(1),%20brightened.jpg?width=2560',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Fireworks%20in%20Helsinki,%20Finland;%202022%E2%80%932023%20New%20Year%27s%20Eve%20(1).jpg?width=2560'
  ],
  aerialDowntown: [
    'assets/dallas-aerial.jpg',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Dallas%20-%20The%20West%20End%20and%20Uptown%20neighborhoods%20May%202024.jpg?width=2560'
  ],
  skylineWide: [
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

// Photorealistic Night-Grade & Depth-Parallax Shader for Real Downtown Dallas Photography
const PHOTO_STAGE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PHOTO_STAGE_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uHasTexture;
  uniform float uOpacity;
  uniform float uNightGrade;
  uniform float uWarmPulse;
  uniform vec2 uParallaxOffset;
  uniform float uZoom;
  uniform float uTime;

  varying vec2 vUv;

  void main() {
    if (uHasTexture < 0.5 || uOpacity <= 0.001) {
      discard;
    }

    // Subtle 2.5D perspective warp & camera pan across real photograph
    vec2 centered = (vUv - 0.5) / max(0.65, uZoom) + 0.5 + uParallaxOffset;
    vec2 uv = clamp(centered, 0.002, 0.998);

    vec4 texel = texture2D(uTexture, uv);
    vec3 col = texel.rgb;

    // Convert daylight aerial shots into deep twilight/midnight Dallas grade while keeping lit windows glowing
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 midnightTint = vec3(0.11, 0.18, 0.34) * (0.45 + luma * 1.15);
    vec3 warmHighlights = pow(max(col - 0.42, 0.0), vec3(1.35)) * vec3(1.55, 1.18, 0.78);
    vec3 nightGraded = midnightTint + warmHighlights;

    col = mix(col, nightGraded, uNightGrade);

    // Subtle shimmer on city lights + firework flash reflection across skyscrapers
    float shimmer = 0.96 + 0.04 * sin(uTime * 2.2 + uv.x * 48.0 + uv.y * 32.0);
    col *= shimmer;
    col += vec3(1.0, 0.72, 0.38) * uWarmPulse * smoothstep(0.18, 0.85, luma) * 0.45;

    // Soft top/bottom atmospheric vignette fade into midnight sky
    float edgeFade = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
    gl_FragColor = vec4(col, uOpacity * edgeFade);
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
    newPosition.y -= fallingProgress * 16.0;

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
    renderer.toneMappingExposure = 1.12;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x02050c);

    camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 1000);
    camera.position.set(0, 0, 165);
    camera.lookAt(0, 0, 0);

    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));

    bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.78, 0.52, 0.74);
    composer.addPass(bloomPass);

    webglReady = true;
  } catch {
    webglReady = false;
  }

  let aerialPlaneMat = null;
  let skylinePlaneMat = null;
  let aerialPlaneMesh = null;
  let skylinePlaneMesh = null;
  let warmFlashEnvelope = 0;

  const activeShaderFireworks = [];
  const risingShells = [];
  let nextShellMs = 200;

  if (webglReady && scene) {
    // Deep midnight sky gradient backdrop
    const skyGeo = new THREE.PlaneGeometry(520, 320);
    const skyMat = new THREE.ShaderMaterial({
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x010308) },
        uHorizon: { value: new THREE.Color(0x16223d) }
      },
      vertexShader: PHOTO_STAGE_VERTEX_SHADER,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        varying vec2 vUv;
        void main() {
          vec3 col = mix(uHorizon, uTop, smoothstep(0.15, 0.92, vUv.y));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const skyBackdrop = new THREE.Mesh(skyGeo, skyMat);
    skyBackdrop.position.set(0, 0, -90);
    scene.add(skyBackdrop);

    // Layer 1: High-Resolution Elevated / Aerial Downtown Dallas Photograph
    aerialPlaneMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTexture: { value: null },
        uHasTexture: { value: 0 },
        uOpacity: { value: 1 },
        uNightGrade: { value: 0.84 },
        uWarmPulse: { value: 0 },
        uParallaxOffset: { value: new THREE.Vector2(0, 0) },
        uZoom: { value: 1.08 },
        uTime: { value: 0 }
      },
      vertexShader: PHOTO_STAGE_VERTEX_SHADER,
      fragmentShader: PHOTO_STAGE_FRAGMENT_SHADER
    });

    aerialPlaneMesh = new THREE.Mesh(new THREE.PlaneGeometry(250, 140), aerialPlaneMat);
    aerialPlaneMesh.position.set(0, -4, -36);
    scene.add(aerialPlaneMesh);

    // Layer 2: Wide Side-Profile Downtown Dallas Night Skyline Panorama (Reunion Tower + Core)
    skylinePlaneMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTexture: { value: null },
        uHasTexture: { value: 0 },
        uOpacity: { value: 0 },
        uNightGrade: { value: 0.25 },
        uWarmPulse: { value: 0 },
        uParallaxOffset: { value: new THREE.Vector2(0, 0) },
        uZoom: { value: 1.05 },
        uTime: { value: 0 }
      },
      vertexShader: PHOTO_STAGE_VERTEX_SHADER,
      fragmentShader: PHOTO_STAGE_FRAGMENT_SHADER
    });

    skylinePlaneMesh = new THREE.Mesh(new THREE.PlaneGeometry(240, 134), skylinePlaneMat);
    skylinePlaneMesh.position.set(0, -2, -24);
    scene.add(skylinePlaneMesh);

    // Load real Downtown Dallas photography asynchronously
    loadTextureWithFallback(DALLAS_MEDIA_SOURCES.aerialDowntown, (tex) => {
      aerialPlaneMat.uniforms.uTexture.value = tex;
      aerialPlaneMat.uniforms.uHasTexture.value = 1.0;
    });

    loadTextureWithFallback(DALLAS_MEDIA_SOURCES.skylineWide, (tex) => {
      skylinePlaneMat.uniforms.uTexture.value = tex;
      skylinePlaneMat.uniforms.uHasTexture.value = 1.0;
    });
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

    warmFlashEnvelope = 1.0;
  }

  function launchRisingShell(progress) {
    if (!webglReady || !scene || prefersReducedMotion) return;

    const startX = (rand() - 0.5) * 118;
    const startY = -26;
    const startZ = -12 + (rand() - 0.5) * 10;

    const targetX = startX + (rand() - 0.5) * 24;
    const targetY = lerp(16, 26, progress) + (rand() - 0.5) * 18;
    const targetZ = startZ;

    const palette = fireworkColorSets[Math.floor(rand() * fireworkColorSets.length)];

    const headMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.7, 8, 8),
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
      radius: 20 + rand() * 11,
      count: 380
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

      // Fit photo planes cleanly to viewport aspect ratio with overscan for 2.5D camera motion
      const distToSkyline = camera.position.z - -24;
      const visibleH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * distToSkyline;
      const visibleW = visibleH * camera.aspect;

      if (skylinePlaneMesh) {
        skylinePlaneMesh.scale.set((visibleW * 1.16) / 240, (visibleH * 1.16) / 134, 1);
      }
      if (aerialPlaneMesh) {
        aerialPlaneMesh.scale.set((visibleW * 1.24) / 250, (visibleH * 1.24) / 140, 1);
      }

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

    // Smooth transition from elevated aerial Dallas view -> wide Reunion Tower night skyline
    const aerialToSide = smoothstep(0.28, 0.78, progress);
    const driftX = prefersReducedMotion ? 0 : Math.sin(timeSec * 0.22) * 0.012;

    warmFlashEnvelope = Math.max(0, warmFlashEnvelope - dt * 1.8);

    if (aerialPlaneMat && aerialPlaneMesh) {
      aerialPlaneMat.uniforms.uOpacity.value = 1.0 - aerialToSide;
      aerialPlaneMat.uniforms.uZoom.value = lerp(1.06, 1.32, smoothstep(0.18, 0.78, progress));
      aerialPlaneMat.uniforms.uParallaxOffset.value.set(
        lerp(-0.025, 0.03, progress) + driftX,
        lerp(0.035, -0.04, progress)
      );
      aerialPlaneMat.uniforms.uWarmPulse.value = warmFlashEnvelope;
      aerialPlaneMat.uniforms.uTime.value = timeSec;
      aerialPlaneMesh.rotation.y = lerp(-0.04, 0.04, progress);
      aerialPlaneMesh.rotation.x = lerp(0.06, -0.02, progress);
    }

    if (skylinePlaneMat && skylinePlaneMesh) {
      skylinePlaneMat.uniforms.uOpacity.value = aerialToSide;
      skylinePlaneMat.uniforms.uZoom.value = lerp(1.16, 1.03, smoothstep(0.45, 1.0, progress));
      skylinePlaneMat.uniforms.uParallaxOffset.value.set(
        lerp(0.028, -0.024, smoothstep(0.35, 1.0, progress)) - driftX,
        lerp(-0.015, 0.008, smoothstep(0.35, 1.0, progress))
      );
      skylinePlaneMat.uniforms.uWarmPulse.value = warmFlashEnvelope;
      skylinePlaneMat.uniforms.uTime.value = timeSec;
      skylinePlaneMesh.rotation.y = lerp(0.035, -0.025, aerialToSide);
    }

    // Subtle 3D camera push & bank across the real photographic plates
    camera.position.x = lerp(-4, 5, progress);
    camera.position.y = lerp(3, -1.5, progress);
    camera.position.z = lerp(168, 152, smoothstep(0.15, 0.95, progress));
    camera.lookAt(0, 0, -24);

    if (!prefersReducedMotion) {
      if (timeMs >= nextShellMs && risingShells.length + activeShaderFireworks.length < 5) {
        launchRisingShell(progress);
        nextShellMs = timeMs + lerp(760, 1050, aerialToSide) + rand() * 480;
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
