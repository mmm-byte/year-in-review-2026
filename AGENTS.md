# AGENTS.md — Multi-Agent Execution Contract

This repository (`mmm-byte/year-in-review-2026`) is the single source of truth for **Mahindra Guptha Kotha's 2026 Year in Review** ("2026: The Rebuild & The View"), built for **Vercel** deployment and the **Handshake AI Skills Studio Year in Review Challenge** (deadline: December 18, 2026 at 11:59 PM PT).

## Rules for All AI Agents & Contributors
1. **Single Source of Truth (`data/scenes.json`):** Never hardcode or rewrite scene titles, timestamps, voiceover narration lines, or interactive milestones in HTML/CSS/JS. Read all scene data from `data/scenes.json`.
2. **Zero Heavy Media Files:** Do not commit large `.mp4`/`.mov` files. Render cinema motion (Downtown Dallas New Year fireworks, Trinity River reflections, SMU campus leaves/code streams, 2:47 AM rain on glass, commencement confetti, recovery pulse/sunbeams, and shared golden-hour trail horizons) via 60 FPS HTML5 Canvas (`src/js/canvas-fx.js`).
3. **Cursor Spatial Walking & Depth Parallax:** Moving the pointer across desktop viewports (or dragging/tilting on touch devices) updates the 4-layer depth stage and drives the animated protagonist SVG avatar's walking cycle, posture/expression state, and surface footsteps.
4. **Web Audio Autoplay Safety:** Initialize and unlock `AudioContext` strictly upon user interaction on the opening curtain ("Enter the Film — With Sound" or "Enter Muted"). Never auto-play audio before a user gesture.
5. **Responsive & Overflow Discipline:** Keep `overflow-x: hidden` on `html` and `body`, verify clean layout from `375px` mobile up to `1920px` desktop, and maintain accessible `aria-label` attributes on tabs, mode switchers, and interactive controls.
6. **Commit & State Hygiene:** Keep commits focused and update `STATE.md` whenever features, fixes, or Vercel deployment checks are completed.
