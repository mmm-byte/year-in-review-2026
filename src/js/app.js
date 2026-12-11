import { AudioScoreEngine } from './audio-score.js';
import { AvatarRig } from './avatar-rig.js';
import { CanvasFxEngine } from './canvas-fx.js';

async function loadScenes() {
  const res = await fetch('./data/scenes.json');
  const data = await res.json();
  return data.scenes;
}

class YearInReviewApp {
  constructor(scenes) {
    this.scenes = scenes;
    this.activeIndex = 0;
    this.deckIndex = 0;
    this.reelIndex = 0;
    this.reelPaused = false;
    this.reelTimer = null;

    this.audio = new AudioScoreEngine();
    this.fx = new CanvasFxEngine(document.getElementById('fx-canvas'));
    this.rig = new AvatarRig(
      document.getElementById('mahindra-avatar'),
      document.getElementById('companion-avatar')
    );

    this.bindCurtain();
    this.bindModeSwitch();
    this.renderSceneTabs();
    this.renderCinemaChapters();
    this.selectScene(0, false);
    this.bindSpatialWalk();
    this.bindScrollSync();
    this.bindDeckAndReel();
  }

  bindCurtain() {
    const modal = document.getElementById('curtain-modal');
    const withSound = document.getElementById('enter-with-sound');
    const muted = document.getElementById('enter-muted');
    const audioBtn = document.getElementById('audio-toggle');
    const audioLabel = document.getElementById('audio-label');

    const close = (sound) => {
      this.audio.unlock(sound);
      audioLabel.textContent = sound ? 'Sound: ON' : 'Sound: OFF';
      audioBtn.setAttribute('aria-pressed', String(sound));
      modal.classList.add('hidden');
      this.fx.spawnFireworkBurst(window.innerWidth * 0.62, window.innerHeight * 0.28);
    };

    withSound.addEventListener('click', () => close(true));
    muted.addEventListener('click', () => close(false));

    audioBtn.addEventListener('click', () => {
      const on = this.audio.toggle();
      audioLabel.textContent = on ? 'Sound: ON' : 'Sound: OFF';
      audioBtn.setAttribute('aria-pressed', String(on));
    });
  }

  bindModeSwitch() {
    const buttons = document.querySelectorAll('.mode-btn');
    const chaptersEl = document.getElementById('cinema-chapters');
    const stageEl = document.getElementById('cinema-stage');
    const deckEl = document.getElementById('deck-view');
    const reelEl = document.getElementById('reel-view');

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode;
        buttons.forEach((b) => b.classList.toggle('active', b === btn));
        document.body.dataset.mode = mode;

        stageEl.classList.toggle('hidden', mode === 'reel');
        chaptersEl.classList.toggle('hidden', mode !== 'cinema');
        deckEl.classList.toggle('hidden', mode !== 'deck');
        reelEl.classList.toggle('hidden', mode !== 'reel');

        if (mode === 'deck') this.renderDeck();
        if (mode === 'reel') this.startReel();
        else this.stopReel();
      });
    });
  }

  renderSceneTabs() {
    const tabsContainer = document.getElementById('scene-tabs');
    tabsContainer.innerHTML = '';
    this.scenes.forEach((scene, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'scene-tab';
      btn.textContent = scene.tabLabel;
      btn.setAttribute('aria-label', scene.title);
      btn.addEventListener('click', () => {
        this.selectScene(idx, true);
        const card = document.querySelector(`[data-chapter-index="${idx}"]`);
        if (card && document.body.dataset.mode === 'cinema') {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
      tabsContainer.appendChild(btn);
    });
  }

  renderCinemaChapters() {
    const container = document.getElementById('cinema-chapters');
    container.innerHTML = '';
    this.scenes.forEach((scene, idx) => {
      const article = document.createElement('article');
      article.className = 'chapter-card';
      article.dataset.chapterIndex = String(idx);
      article.innerHTML = `
        <span class="mono muted">${scene.chapter} • ${scene.timecode}</span>
        <h3>${scene.title}</h3>
        <p>${scene.narration}</p>
      `;
      article.addEventListener('click', () => this.selectScene(idx, true));
      container.appendChild(article);
    });
  }

  selectScene(index, playAudioChange) {
    this.activeIndex = index;
    const scene = this.scenes[index];
    document.body.className = `lut-${scene.lut}`;

    document.querySelectorAll('.scene-tab').forEach((tab, i) => {
      tab.classList.toggle('active', i === index);
    });
    document.querySelectorAll('.chapter-card').forEach((card, i) => {
      card.classList.toggle('active', i === index);
    });

    document.getElementById('hud-chapter').textContent = scene.chapter.toUpperCase();
    document.getElementById('hud-timecode').textContent = scene.timecode;
    document.getElementById('hud-audio').textContent = `Score: ${scene.audio.key} • ${scene.audio.bpm} BPM`;
    document.getElementById('hud-title').textContent = scene.title;
    document.getElementById('hud-narration').textContent = scene.narration;
    document.getElementById('hud-detail').textContent = `${scene.location} — ${scene.detail}`;

    this.rig.setSceneState(scene.avatarState);
    this.fx.setScene(index);
    if (playAudioChange) {
      this.audio.startSceneBed(index);
    }
    this.renderInteractiveSlot(scene);
  }

  renderInteractiveSlot(scene) {
    const slot = document.getElementById('interactive-slot');
    slot.innerHTML = '';

    if (scene.interactiveType === 'fireworks-spark') {
      const wishes = ['Finish Strong at SMU', 'Heal & Stay Steady', 'Explore the World Together'];
      wishes.forEach((w) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-btn';
        b.textContent = `Launch Spark: ${w}`;
        b.addEventListener('click', () => {
          this.fx.spawnFireworkBurst(
            window.innerWidth * (0.25 + Math.random() * 0.5),
            window.innerHeight * (0.18 + Math.random() * 0.25)
          );
          this.audio.playSparkCue();
          b.classList.add('done');
        });
        slot.appendChild(b);
      });
    } else if (scene.interactiveType === 'workbench-inspect') {
      const items = [
        ['Terminal', 'SMU research & full-stack builds active'],
        ['Notes', 'Final MS Computer Science coursework & capstone'],
        ['Coffee', 'Late-night focus fuel between classes']
      ];
      items.forEach(([label, info]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-btn';
        b.textContent = label;
        b.addEventListener('click', () => {
          document.getElementById('hud-detail').textContent = `${label}: ${info}`;
        });
        slot.appendChild(b);
      });
    } else if (scene.interactiveType === 'sprint-clear') {
      const tasks = ['Algorithms', 'Systems', 'Exams', 'Defense', 'Submit'];
      tasks.forEach((t) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-btn';
        b.textContent = `Clear: ${t}`;
        b.addEventListener('click', () => b.classList.toggle('done'));
        slot.appendChild(b);
      });
    } else if (scene.interactiveType === 'turn-tassel') {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip-btn';
      b.textContent = 'Turn Graduation Tassel';
      b.addEventListener('click', () => {
        b.classList.add('done');
        b.textContent = 'Tassel Turned • MS CS Complete';
        this.fx.spawnFireworkBurst(window.innerWidth * 0.5, window.innerHeight * 0.3, ['#fbbf24', '#ef4444', '#ffffff']);
      });
      slot.appendChild(b);
    } else if (scene.interactiveType === 'grounding-breath') {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip-btn';
      b.textContent = 'Hold to Breathe (4s)';
      b.addEventListener('click', () => {
        b.textContent = 'Inhale slowly... hold... exhale gently';
        b.classList.add('done');
      });
      slot.appendChild(b);
    } else if (scene.interactiveType === 'recovery-slider') {
      const range = document.createElement('input');
      range.type = 'range';
      range.min = '1';
      range.max = '60';
      range.value = '15';
      range.setAttribute('aria-label', 'Recovery Day 1 to 60');
      const lbl = document.createElement('span');
      lbl.className = 'mono muted';
      lbl.textContent = 'Day 15: Rest & small steps';
      range.addEventListener('input', () => {
        const d = Number(range.value);
        lbl.textContent = d < 20
          ? `Day ${d}: Quiet rest & pacing`
          : d < 45
            ? `Day ${d}: Gentle movement & returning focus`
            : `Day ${d}: Steadier stride & renewed energy`;
      });
      slot.appendChild(range);
      slot.appendChild(lbl);
    } else if (scene.interactiveType === 'postcards-guestbook') {
      const grid = document.createElement('div');
      grid.className = 'postcard-grid';
      const cards = [
        ['Overlook', 'Walking together & taking in wide views'],
        ['Table', 'Shared meals, laughter & everyday comfort'],
        ['Map', 'Planning new trips and places to see'],
        ['2026', 'Grateful for resilience and shared horizons']
      ];
      cards.forEach(([front, back]) => {
        const cb = document.createElement('button');
        cb.type = 'button';
        cb.className = 'postcard-btn';
        cb.textContent = `${front} — ${back}`;
        slot.appendChild(cb);
      });
      slot.appendChild(grid);

      const gb = document.createElement('div');
      gb.className = 'guestbook-row';
      const input = document.createElement('input');
      input.className = 'guestbook-input';
      input.placeholder = 'Leave a note for 2026...';
      input.setAttribute('aria-label', 'Leave a note for 2026');
      const send = document.createElement('button');
      send.type = 'button';
      send.className = 'chip-btn';
      send.textContent = 'Pin Note';
      const noteOut = document.createElement('span');
      noteOut.className = 'mono muted';
      send.addEventListener('click', () => {
        if (input.value.trim()) {
          noteOut.textContent = `Pinned: "${input.value.trim()}"`;
          input.value = '';
        }
      });
      gb.appendChild(input);
      gb.appendChild(send);
      gb.appendChild(noteOut);
      slot.appendChild(gb);
    }
  }

  bindSpatialWalk() {
    const stage = document.getElementById('cinema-stage');
    const handleMove = (clientX, clientY) => {
      const rect = stage.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      const ny = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
      this.fx.setPointer(nx, ny);
      this.rig.onPointerMove(nx);
    };

    stage.addEventListener('pointermove', (e) => handleMove(e.clientX, e.clientY));
    stage.addEventListener('click', (e) => {
      if (this.activeIndex === 0) {
        const rect = stage.getBoundingClientRect();
        this.fx.spawnFireworkBurst(e.clientX - rect.left, e.clientY - rect.top);
        this.audio.playSparkCue();
      }
    });
  }

  bindScrollSync() {
    const fill = document.getElementById('scroll-progress-fill');
    window.addEventListener('scroll', () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(100, (window.scrollY / maxScroll) * 100));
      fill.style.width = `${pct.toFixed(1)}%`;

      const cards = document.querySelectorAll('.chapter-card');
      cards.forEach((card, idx) => {
        const r = card.getBoundingClientRect();
        if (r.top <= window.innerHeight * 0.45 && r.bottom >= window.innerHeight * 0.25) {
          if (this.activeIndex !== idx) {
            this.selectScene(idx, true);
          }
        }
      });
    }, { passive: true });
  }

  bindDeckAndReel() {
    document.getElementById('deck-prev').addEventListener('click', () => {
      this.deckIndex = (this.deckIndex - 1 + this.scenes.length) % this.scenes.length;
      this.renderDeck();
    });
    document.getElementById('deck-next').addEventListener('click', () => {
      this.deckIndex = (this.deckIndex + 1) % this.scenes.length;
      this.renderDeck();
    });

    const pauseBtn = document.getElementById('reel-play-pause');
    pauseBtn.addEventListener('click', () => {
      this.reelPaused = !this.reelPaused;
      pauseBtn.textContent = this.reelPaused ? 'Resume Reel' : 'Pause Reel';
    });
    document.getElementById('reel-restart').addEventListener('click', () => {
      this.reelIndex = 0;
      this.renderReelSlide();
    });
  }

  renderDeck() {
    const scene = this.scenes[this.deckIndex];
    this.selectScene(this.deckIndex, true);
    const prog = document.getElementById('deck-progress');
    prog.innerHTML = this.scenes
      .map((_, i) => `<div class="deck-seg ${i <= this.deckIndex ? 'active' : ''}"></div>`)
      .join('');
    document.getElementById('deck-card').innerHTML = `
      <p class="mono kicker">${scene.timecode}</p>
      <h2 class="scene-heading">${scene.title}</h2>
      <p class="narration-text">${scene.narration}</p>
      <p class="detail-note">${scene.detail}</p>
    `;
    document.getElementById('deck-counter').textContent = `${this.deckIndex + 1} / ${this.scenes.length}`;
  }

  startReel() {
    this.stopReel();
    this.reelPaused = false;
    document.getElementById('reel-play-pause').textContent = 'Pause Reel';
    this.renderReelSlide();
    this.reelTimer = window.setInterval(() => {
      if (!this.reelPaused) {
        this.reelIndex = (this.reelIndex + 1) % this.scenes.length;
        this.renderReelSlide();
      }
    }, 2140); // ~15s across 7 scenes
  }

  stopReel() {
    if (this.reelTimer) {
      clearInterval(this.reelTimer);
      this.reelTimer = null;
    }
  }

  renderReelSlide() {
    const scene = this.scenes[this.reelIndex];
    this.selectScene(this.reelIndex, false);
    document.getElementById('reel-title').textContent = scene.title;
    document.getElementById('reel-timecode').textContent = scene.timecode;
    document.getElementById('reel-caption').textContent = scene.narration;
  }
}

loadScenes().then((scenes) => new YearInReviewApp(scenes));
