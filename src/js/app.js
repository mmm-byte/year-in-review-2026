import { createScene01Renderer, DALLAS_MEDIA_SOURCES } from './scene-01-dallas.js';

const sceneTrack = document.getElementById('scene-01');
const canvas = document.getElementById('scene-01-webgl');
const scrollCue = document.querySelector('.scroll-cue');
const openingVideo = document.getElementById('opening-fireworks-video');
const openingPhoto = document.getElementById('opening-fireworks-photo');

let scrollProgress = 0;
let targetProgress = 0;
let rafId = null;

function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Load real New Year fireworks opening photograph with sequential fallback
if (openingPhoto) {
  const sources = DALLAS_MEDIA_SOURCES.fireworksOpening;
  let idx = 0;
  const loadNext = () => {
    if (idx >= sources.length) return;
    openingPhoto.src = sources[idx++];
  };
  openingPhoto.addEventListener('load', () => {
    openingPhoto.classList.add('is-ready');
  });
  openingPhoto.addEventListener('error', loadNext);
  loadNext();
}

// Upgrade opening plate seamlessly if assets/new-year-fireworks.mp4 is present
if (openingVideo) {
  const markVideoReady = () => openingVideo.classList.add('is-ready');
  openingVideo.addEventListener('loadeddata', markVideoReady, { once: true });
  openingVideo.addEventListener('canplay', markVideoReady, { once: true });
  openingVideo.play().catch(() => {
    // Video optional; real New Year fireworks photo + live GLSL pyro stay active
  });
}

function computeSceneProgress() {
  if (!sceneTrack) return 0;
  const rect = sceneTrack.getBoundingClientRect();
  const scrollableDistance = Math.max(1, sceneTrack.offsetHeight - window.innerHeight);
  const raw = -rect.top / scrollableDistance;
  return Math.min(1, Math.max(0, raw));
}

function handleScroll() {
  targetProgress = computeSceneProgress();
  if (scrollCue) {
    scrollCue.style.opacity = String(Math.max(0, 1 - targetProgress * 2.4));
  }
}

const renderer = canvas ? createScene01Renderer(canvas) : null;

function tick(now) {
  scrollProgress += (targetProgress - scrollProgress) * 0.075;
  if (Math.abs(targetProgress - scrollProgress) < 0.0003) {
    scrollProgress = targetProgress;
  }

  // First 34% of scroll pushes through the real New Year fireworks opening into Downtown Dallas
  const introReveal = smoothstep(0.03, 0.34, scrollProgress);

  document.documentElement.style.setProperty('--scroll-p', scrollProgress.toFixed(4));
  document.documentElement.style.setProperty('--intro-reveal', introReveal.toFixed(4));

  if (renderer) {
    renderer.render(now || 0, scrollProgress);
  }

  rafId = window.requestAnimationFrame(tick);
}

window.addEventListener('scroll', handleScroll, { passive: true });
window.addEventListener('resize', () => {
  handleScroll();
  if (renderer) renderer.resize();
});

handleScroll();
if (renderer) {
  renderer.resize();
  renderer.render(0, 0);
}
rafId = window.requestAnimationFrame(tick);

window.addEventListener('beforeunload', () => {
  if (rafId) window.cancelAnimationFrame(rafId);
});
