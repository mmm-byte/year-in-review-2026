export class AudioScoreEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.enabled = false;
    this.activeSceneIndex = 0;
    this.pulseTimer = null;
  }

  unlock(withSound) {
    if (!withSound) {
      this.enabled = false;
      this.stopPulse();
      return;
    }
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.14;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.enabled = true;
    this.startSceneBed(this.activeSceneIndex);
  }

  toggle() {
    if (!this.enabled) {
      this.unlock(true);
    } else {
      this.enabled = false;
      this.stopPulse();
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      }
    }
    return this.enabled;
  }

  startSceneBed(index) {
    this.activeSceneIndex = index;
    this.stopPulse();
    if (!this.enabled || !this.ctx || !this.masterGain) return;

    this.masterGain.gain.setTargetAtTime(0.14, this.ctx.currentTime, 0.12);
    const scales = [
      [155.56, 196.0, 233.08, 311.13], // Eb Maj (NYE)
      [146.83, 174.61, 220.0, 293.66], // D Min (SMU)
      [196.0, 233.08, 293.66, 392.0],  // G Min (Finals)
      [130.81, 164.81, 196.0, 261.63], // C Maj (Graduation)
      [110.0, 130.81, 164.81, 220.0],  // A Min (Stillness)
      [196.0, 246.94, 293.66, 392.0],  // G Maj (Climb)
      [146.83, 220.0, 293.66, 369.99]  // D Maj (Shared World)
    ];
    const notes = scales[index] || scales[0];
    let step = 0;

    this.pulseTimer = window.setInterval(() => {
      if (!this.enabled || !this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = index === 4 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(notes[step % notes.length], now);
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.22, now + 0.06);
      env.gain.exponentialRampToValueAtTime(0.0008, now + 1.2);
      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.25);
      step += 1;
    }, index === 4 ? 1400 : 680);
  }

  playSparkCue() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.22);
    env.gain.setValueAtTime(0.18, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  stopPulse() {
    if (this.pulseTimer) {
      clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
  }
}
