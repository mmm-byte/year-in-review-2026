import { createScene01Renderer } from './scene-01-dallas.js';

const sceneTrack = document.getElementById('scene-01');
const canvas = document.getElementById('scene-01-atelier');
const scrollCue = document.querySelector('.scroll-cue');
const replayBtn = document.getElementById('replay-intro-btn');

let scrollProgress = 0;
let targetProgress = 0;
let introStartMs = null;
let rafId = null;

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function computeSceneProgress() {
  if (!sceneTrack) return 0;
  const rect = sceneTrack.getBoundingClientRect();
  const scrollableDistance = Math.max(1, sceneTrack.offsetHeight - window.innerHeight);
  const raw = -rect.top / scrollableDistance;
  return clamp01(raw);
}

function handleScroll() {
  targetProgress = computeSceneProgress();
  if (scrollCue) {
    scrollCue.style.opacity = String(Math.max(0, 1 - targetProgress * 2.4));
  }
}

const renderer = canvas ? createScene01Renderer(canvas) : null;

if (replayBtn) {
  replayBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    introStartMs = performance.now();
  });
}

function tick(now) {
  const currentMs = now || performance.now();
  if (introStartMs === null) {
    introStartMs = currentMs;
  }
  const introSec = (currentMs - introStartMs) / 1000;

  scrollProgress += (targetProgress - scrollProgress) * 0.08;
  if (Math.abs(targetProgress - scrollProgress) < 0.0003) {
    scrollProgress = targetProgress;
  }

  if (renderer) {
    renderer.render(currentMs, scrollProgress, introSec);
  }

  // Editorial typography blooms in once the hand-inked skyline & gold-leaf fireworks finish drawing
  const titleIn = smoothstep(2.35, 3.35, introSec);
  const titleOut = 1.0 - smoothstep(0.32, 0.72, scrollProgress);
  const titleAlpha = titleIn * titleOut;
  const titleY = lerp(18, 0, titleIn) - scrollProgress * 28;

  document.documentElement.style.setProperty('--scroll-p', scrollProgress.toFixed(4));
  document.documentElement.style.setProperty('--title-alpha', titleAlpha.toFixed(4));
  document.documentElement.style.setProperty('--title-y', `${titleY.toFixed(2)}px`);

  rafId = window.requestAnimationFrame(tick);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

window.addEventListener('scroll', handleScroll, { passive: true });
window.addEventListener('resize', () => {
  handleScroll();
  if (renderer) renderer.resize();
});

handleScroll();
if (renderer) {
  renderer.resize();
  renderer.render(0, 0, 0);
}
rafId = window.requestAnimationFrame(tick);

window.addEventListener('beforeunload', () => {
  if (rafId) window.cancelAnimationFrame(rafId);
});
