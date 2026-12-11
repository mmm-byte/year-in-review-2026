# PROCESS.md — End-to-End Build, Verification & Submission Runbook

## 1. Repository & Scene Data
- Edit or refine scene narration, timecodes, or interactive items inside `data/scenes.json`.
- Keep scene tabs (`01` through `07`) synchronized across the top chapter bar, scroll-driven cinema sections, swipeable deck mode, and 15-second reel mode.

## 2. Core Capabilities Implemented
- **Opening Curtain + Downtown Dallas Fireworks:** Opens with a dramatic midnight reveal over Downtown Dallas & Reunion Tower with physics fireworks, Trinity River reflections, and an animated character avatar representing Mahindra.
- **Cursor-Driven Spatial Walking:** Moving the pointer across the stage moves parallax layers at distinct depths and animates the character's stride/posture state.
- **Multi-Format Viewing Modes:** Switch between **Cinema Scroll**, **Swipeable Deck**, and **15s Auto Reel** from a single codebase.
- **Procedural Web Audio Score & Foley:** Generates scene-matched harmonic chords, ambient beds, and interactive sound effects via Web Audio API with mute/unmute controls.
- **Scene-Specific Interactive Elements:**
  - Scene 01: *Launch a 2026 Spark* (click sky to launch bursts & intention chips)
  - Scene 02: *Inspect the SMU Workbench* (toggle terminal, research notes, and espresso telemetry)
  - Scene 03: *Stress-Test & Clear the Sprint* (clear 5 finals/defense checks as dawn approaches)
  - Scene 04: *Turn the Tassel* (flip the SMU commencement tassel & trigger confetti)
  - Scene 05: *4-Second Grounding Breath* (hold-to-breathe calm waveform)
  - Scene 06: *Day 1–60 Recovery Scrubber* (drag across recovery milestones)
  - Scene 07: *Shared Postcards & Closing Credits Guestbook* (flip shared postcards & pin a note)

## 3. Deploy to Vercel & Test Like a First-Time Viewer
1. Import `mmm-byte/year-in-review-2026` into **Vercel** (zero build step required; serves static files from root).
2. Open the live Vercel URL in an incognito/private browser window.
3. Test on both mobile (`375px` width or phone) and desktop (`1280px+` width):
   - Confirm zero horizontal scrolling.
   - Verify all 7 scene tabs jump cleanly and subtitles read clearly.
   - Test audio unlock ("With Sound") and mute toggle.
   - Verify each scene's interactive control works and persists/updates cleanly.

## 4. Submit to Handshake AI Skills Studio Challenge
Submit before **December 18, 2026 at 11:59 PM PT** with:
- **Project Title**
- **Project Cover Image** (`assets/cover.svg` exported to PNG/JPG if needed by upload field)
- **Project Description**
- **Live Vercel Project Link/URL**
