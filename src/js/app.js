import { createScene01Renderer } from './scene-01-dallas.js';
import { createTransition01To02Renderer } from './transition-01-02.js';
import { createScene02Renderer } from './scene-02-smu.js';
import { createTransition02To03Renderer } from './transition-02-03.js';
import { createScene03Renderer } from './scene-03-horizon.js';

const scene01Track = document.getElementById('scene-01');
const transition01Track = document.getElementById('transition-01-02');
const scene02Track = document.getElementById('scene-02');
const transition02Track = document.getElementById('transition-02-03');
const scene03Track = document.getElementById('scene-03');

const canvas01 = document.getElementById('scene-01-atelier');
const canvasT1 = document.getElementById('transition-01-02-canvas');
const canvas02 = document.getElementById('scene-02-atelier');
const canvasT2 = document.getElementById('transition-02-03-canvas');
const canvas03 = document.getElementById('scene-03-atelier');

const scrollCue = document.querySelector('.scroll-cue');
const replayBtn = document.getElementById('replay-intro-btn');
const hudPlateLabel = document.getElementById('hud-plate-label');
const hudPlateSub = document.getElementById('hud-plate-sub');

const renderer01 = canvas01 ? createScene01Renderer(canvas01) : null;
const rendererT1 = canvasT1 ? createTransition01To02Renderer(canvasT1) : null;
const renderer02 = canvas02 ? createScene02Renderer(canvas02) : null;
const rendererT2 = canvasT2 ? createTransition02To03Renderer(canvasT2) : null;
const renderer03 = canvas03 ? createScene03Renderer(canvas03) : null;

let p01 = 0;
let target01 = 0;
let pT1 = 0;
let targetT1 = 0;
let p02 = 0;
let target02 = 0;
let pT2 = 0;
let targetT2 = 0;
let p03 = 0;
let target03 = 0;

let intro01StartMs = null;
let intro02StartMs = null;
let intro03StartMs = null;
let activeSection = '01';
let rafId = null;

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function computeTrackProgress(el) {
  if (!el) return 0;
  const rect = el.getBoundingClientRect();
  const scrollableDistance = Math.max(1, el.offsetHeight - window.innerHeight);
  return clamp01(-rect.top / scrollableDistance);
}

function handleScroll() {
  target01 = computeTrackProgress(scene01Track);
  targetT1 = computeTrackProgress(transition01Track);
  target02 = computeTrackProgress(scene02Track);
  targetT2 = computeTrackProgress(transition02Track);
  target03 = computeTrackProgress(scene03Track);

  if (scrollCue) {
    const overallEnd = smoothstep(0.75, 0.98, target03);
    scrollCue.style.opacity = String(Math.max(0, 1 - overallEnd));
  }
}

if (replayBtn) {
  replayBtn.addEventListener('click', () => {
    if (activeSection === '03' && scene03Track) {
      scene03Track.scrollIntoView({ behavior: 'smooth' });
      intro03StartMs = performance.now();
    } else if (activeSection === '02' && scene02Track) {
      scene02Track.scrollIntoView({ behavior: 'smooth' });
      intro02StartMs = performance.now();
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      intro01StartMs = performance.now();
    }
  });
}

function updateHud(sec) {
  if (activeSection === sec) return;
  activeSection = sec;
  if (!hudPlateLabel || !hudPlateSub) return;

  if (sec === '01') {
    hudPlateLabel.textContent = 'PLATE 01';
    hudPlateSub.textContent = '2026';
  } else if (sec === 'T1') {
    hudPlateLabel.textContent = 'INTERLUDE I';
    hudPlateSub.textContent = 'NORTH TO HILLCREST';
  } else if (sec === '02') {
    hudPlateLabel.textContent = 'PLATE 02';
    hudPlateSub.textContent = 'SMU · MAY 2026';
  } else if (sec === 'T2') {
    hudPlateLabel.textContent = 'INTERLUDE II';
    hudPlateSub.textContent = 'KINTSUGI & COMPASS';
  } else {
    hudPlateLabel.textContent = 'PLATE 03';
    hudPlateSub.textContent = 'RECOVERY & HORIZONS';
  }
}

function tick(now) {
  const currentMs = now || performance.now();
  if (intro01StartMs === null) {
    intro01StartMs = currentMs;
  }

  p01 += (target01 - p01) * 0.085;
  pT1 += (targetT1 - pT1) * 0.095;
  p02 += (target02 - p02) * 0.085;
  pT2 += (targetT2 - pT2) * 0.095;
  p03 += (target03 - p03) * 0.085;

  // Determine active chapter for HUD & auto-sketch triggers
  if (target03 > 0.02 || targetT2 > 0.88) {
    updateHud('03');
    if (intro03StartMs === null) {
      intro03StartMs = currentMs;
    }
  } else if (targetT2 > 0.02 || target02 > 0.94) {
    updateHud('T2');
  } else if (target02 > 0.02 || targetT1 > 0.88) {
    updateHud('02');
    if (intro02StartMs === null) {
      intro02StartMs = currentMs;
    }
  } else if (targetT1 > 0.02 || target01 > 0.94) {
    updateHud('T1');
  } else {
    updateHud('01');
  }

  const intro01Sec = (currentMs - intro01StartMs) / 1000;
  const intro02Sec = intro02StartMs !== null ? (currentMs - intro02StartMs) / 1000 : 0;
  const intro03Sec = intro03StartMs !== null ? (currentMs - intro03StartMs) / 1000 : 0;

  if (renderer01) renderer01.render(currentMs, p01, intro01Sec);
  if (rendererT1) rendererT1.render(currentMs, pT1);
  if (renderer02) renderer02.render(currentMs, p02, intro02Sec);
  if (rendererT2) rendererT2.render(currentMs, pT2);
  if (renderer03) renderer03.render(currentMs, p03, intro03Sec);

  // Plate 01 title choreography
  const title01In = smoothstep(2.35, 3.35, intro01Sec);
  const title01Out = 1.0 - smoothstep(0.32, 0.72, p01);
  const title01Alpha = title01In * title01Out;
  const title01Y = lerp(18, 0, title01In) - p01 * 28;

  // Interlude I & II caption choreography
  const t1Alpha = smoothstep(0.16, 0.36, pT1) * (1.0 - smoothstep(0.72, 0.94, pT1));
  const t2Alpha = smoothstep(0.16, 0.36, pT2) * (1.0 - smoothstep(0.72, 0.94, pT2));

  // Plate 02 title choreography
  const title02In = Math.max(smoothstep(1.35, 2.25, intro02Sec), smoothstep(0.08, 0.32, p02));
  const title02Out = 1.0 - smoothstep(0.78, 0.98, p02);
  const title02Alpha = title02In * title02Out * (targetT1 > 0.65 || target02 > 0 ? 1 : 0);
  const title02Y = lerp(18, 0, title02In) - p02 * 18;

  // Plate 03 title choreography
  const title03In = Math.max(smoothstep(1.35, 2.25, intro03Sec), smoothstep(0.08, 0.32, p03));
  const title03Alpha = title03In * (targetT2 > 0.65 || target03 > 0 ? 1 : 0);
  const title03Y = lerp(18, 0, title03In) - p03 * 16;

  // HUD contrast adaptation (light text only during deep midnight in Plate 01)
  const hudDark = p01 * (1.0 - smoothstep(0.0, 0.35, pT1));

  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--scroll-p', p01.toFixed(4));
  rootStyle.setProperty('--title-alpha', title01Alpha.toFixed(4));
  rootStyle.setProperty('--title-y', `${title01Y.toFixed(2)}px`);

  rootStyle.setProperty('--t1-p', pT1.toFixed(4));
  rootStyle.setProperty('--t1-alpha', t1Alpha.toFixed(4));

  rootStyle.setProperty('--s2-p', p02.toFixed(4));
  rootStyle.setProperty('--s2-alpha', title02Alpha.toFixed(4));
  rootStyle.setProperty('--s2-y', `${title02Y.toFixed(2)}px`);

  rootStyle.setProperty('--t2-p', pT2.toFixed(4));
  rootStyle.setProperty('--t2-alpha', t2Alpha.toFixed(4));

  rootStyle.setProperty('--s3-p', p03.toFixed(4));
  rootStyle.setProperty('--s3-alpha', title03Alpha.toFixed(4));
  rootStyle.setProperty('--s3-y', `${title03Y.toFixed(2)}px`);

  rootStyle.setProperty('--hud-dark', hudDark.toFixed(4));

  rafId = window.requestAnimationFrame(tick);
}

function resizeAll() {
  handleScroll();
  if (renderer01) renderer01.resize();
  if (rendererT1) rendererT1.resize();
  if (renderer02) renderer02.resize();
  if (rendererT2) rendererT2.resize();
  if (renderer03) renderer03.resize();
}

window.addEventListener('scroll', handleScroll, { passive: true });
window.addEventListener('resize', resizeAll);

resizeAll();
rafId = window.requestAnimationFrame(tick);

window.addEventListener('beforeunload', () => {
  if (rafId) window.cancelAnimationFrame(rafId);
});
