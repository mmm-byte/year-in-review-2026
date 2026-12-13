// Procedural Web Audio API Ambient Score Engine for 2026 Interactive Editorial Film
// Strictly unlocked on explicit user gesture ("SOUND OFF" -> "SOUND ON")

export function createAudioScore() {
  let ctx = null;
  let masterGain = null;
  let enabled = false;
  let activeScene = '01';
  let stepTimer = null;
  let stepIndex = 0;

  const sceneHarmonies = {
    '01': { notes: [261.63, 329.63, 392.0, 493.88, 587.33], tempoMs: 1650, wave: 'sine' },
    T1: { notes: [220.0, 261.63, 329.63, 392.0], tempoMs: 1850, wave: 'triangle' },
    '02': { notes: [196.0, 246.94, 293.66, 369.99, 440.0], tempoMs: 1500, wave: 'triangle' },
    T2: { notes: [174.61, 220.0, 261.63, 329.63], tempoMs: 2100, wave: 'sine' },
    '03': { notes: [196.0, 246.94, 329.63, 392.0, 493.88], tempoMs: 1750, wave: 'sine' },
    T3: { notes: [220.0, 277.18, 329.63, 415.3], tempoMs: 1600, wave: 'triangle' },
    '04': { notes: [261.63, 329.63, 392.0, 493.88, 659.25], tempoMs: 1450, wave: 'sine' }
  };

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.08;
      masterGain.connect(ctx.destination);
    }
    return true;
  }

  function playNote(freq, wave = 'sine', duration = 2.4) {
    if (!enabled || !ctx || !masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  function restartLoop() {
    if (stepTimer) {
      clearInterval(stepTimer);
      stepTimer = null;
    }
    if (!enabled) return;

    const palette = sceneHarmonies[activeScene] || sceneHarmonies['01'];
    const tickNote = () => {
      if (!enabled) return;
      const freq = palette.notes[stepIndex % palette.notes.length];
      playNote(freq, palette.wave, (palette.tempoMs / 1000) * 1.65);
      stepIndex += 1;
    };

    tickNote();
    stepTimer = setInterval(tickNote, palette.tempoMs);
  }

  async function toggle() {
    if (!ensureContext()) return false;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    enabled = !enabled;
    if (enabled) {
      masterGain.gain.setTargetAtTime(0.08, ctx.currentTime, 0.12);
      restartLoop();
    } else {
      masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      if (stepTimer) {
        clearInterval(stepTimer);
        stepTimer = null;
      }
    }
    return enabled;
  }

  function setScene(sceneKey) {
    if (activeScene === sceneKey) return;
    activeScene = sceneKey;
    stepIndex = 0;
    if (enabled) {
      restartLoop();
    }
  }

  return {
    toggle,
    setScene,
    isEnabled: () => enabled
  };
}
