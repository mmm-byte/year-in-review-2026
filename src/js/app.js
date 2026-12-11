import { createScene01Renderer } from './scene-01-dallas.js';

const sceneTrack = document.getElementById('scene-01');
const canvas = document.getElementById('scene-01-webgl');
const scrollCue = document.querySelector('.scroll-cue');

let scrollProgress = 0;
let targetProgress = 0;
let rafId = null;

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
  scrollProgress += (targetProgress - scrollProgress) * 0.08;
  if (Math.abs(targetProgress - scrollProgress) < 0.0003) {
    scrollProgress = targetProgress;
  }

  document.documentElement.style.setProperty('--scroll-p', scrollProgress.toFixed(4));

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
