# Orbital Sanctuary (Stage 1) — Borderless Shell & Spatial Homepage Design Spec

> Date: 2026-12-28  
> Branch: `feat/orbital-sanctuary-v1` (Backup: `backup/v0.8-legacy` + `D:\self\ClawRere.github.io-v0.8-backup.zip`)  
> Scope: Stage 1 — Global Borderless Shell + Single-Screen Orbital Sanctuary Homepage (`/`) + `⌘K` Teleport Palette + Ambient Sound Tuner + Progressive Easter Eggs

## 1. Strategic Positioning (Dual-Site Separation)
- **`/resume/`**: Serious, verifiable, bilingual editorial credentials for peers, hiring managers, and partners (preserved intact).
- **Main Site (`/`, etc.)**: Personal creative showpiece & digital gallery prioritizing **beauty (stop-and-admire immersion)**, **minimalism (60%+ negative space, low cognitive load)**, **playfulness (kinetic craft, easter eggs, Remotion-style motion)**, and **originality (anti-portal, non-blog-template)**.

## 2. Stage 1 Architecture & Components

### 2.1 Global Borderless Shell (`src/layouts/Layout.astro` + `src/components/ui/CommandCompass.tsx`)
- **Homepage (`immersiveHome={true}`)**:
  - Locks to `100vw × 100dvh` on desktop (no scrollbars, no traditional 7-link portal navbar, no footer, no oversized watermark, no `HangingSideBoard`, no intrusive floating `NetEaseMusicPlayer`).
  - Renders a whisper-quiet corner HUD:
    - Top-left: Minimalist circular `Y` mark + `磊大大 · Orbital Sanctuary`.
    - Top-right: Compact glass **Compass Pill** housing:
      1. `♪ 氛围音` micro-tuner (Web Audio gentle rain / warm lo-fi ambient pad toggle, zero external blocking media).
      2. `☀️/🌙` Day/Night breathing toggle (auto-detects local time: 06:00–19:00 Warm Paper Gallery `#F6F3EC`, 19:00–06:00 Spotlight Darkroom `#0E1014`, overridable).
      3. `⌘K 漫游` button opening the global fuzzy-search Teleport Palette (`Fuse.js` across projects, posts, effects, gallery, planet, resume).
- **Sub-pages (`/portfolio`, `/posts`, `/entertain/*`, `/effects`, `/planet`, `/tools`, `/links`, `/about`)**:
  - Preserves existing sub-pages cleanly while fixing the mobile navigation menu (adding `/portfolio`, `/posts`, `/resume/`, `/entertain/gallery`, `/planet`, `/effects`) and supporting `⌘K` teleport globally.
  - Respects `prefers-reduced-motion: reduce` globally in `src/styles/global.css`.

### 2.2 Single-Screen Orbital Sanctuary (`src/components/home/OrbitalSanctuary.tsx` + `src/pages/index.astro`)
- **3D-Depth Interactive Orbital Track**:
  - 5 artifacts arranged along a tilted 3D-perspective ellipse; the active artifact rotates smoothly to the **Front-Center Spotlight (`1.18×` scale, crisp focus, grounded spotlight glow)** while the remaining 4 recede in depth (`0.64×–0.88×` scale, opacity fade, soft depth-of-field blur).
  - Supports **mouse wheel**, **horizontal pointer drag/touch swipe**, **direct click on any artifact**, and **keyboard `←` / `→` / `Enter`**.
  - Reactive ambient backdrop: subtly shifts warm/cool atmospheric bloom according to the centered artifact (and optionally blends a subtle 10% tint of the user's chosen gallery wallpaper from `localStorage('blogbg')`).
- **5 Tactile Multi-Layer Composite Artifacts** (kinetic layer separation on center-focus & hover):
  1. **`01 · 造物展台` (`/portfolio`)**: 3-layer floating glass prism + live 60fps programmatic Canvas/SVG kinetic motion stage (Remotion-inspired geometry & typography loop) + floating `60 FPS` glass pill.
  2. **`02 · 沉浸壁纸馆` (`/entertain/gallery`)**: Anodized dark gallery frame + museum passe-partout mat + 35mm translucent film slide that glides out from the side on focus & hover (replaces vinyl record for higher visual taste).
  3. **`03 · 精修微缩星球` (`/planet`)**: Multi-layer atmospheric halo + tilted translucent planetary ring + north-pole warm-lit miniature cabin + orbiting golden satellite.
  4. **`04 · 独立季刊` (`/posts`)**: Deep charcoal linen hardcover folio + sliding cotton inner pages + terracotta silk ribbon bookmark that fans out on hover.
  5. **`05 · 烫金名片` (`/resume/`)**: Deep ink letterpress envelope with wax-seal clasp + thick cotton gold-foil namecard that glides smoothly upward on focus & hover.
- **Progressive Easter Eggs**:
  - **Bottom-right sleeping cat `派派`**: Click/pet 3 times to trigger a radial gravity-collapse warp directly into `/planet`.
  - **Keyboard secret words**: Typing `rain` toggles delicate ambient rain filaments + gentle Web Audio rain; typing `fire` triggers a restrained warm-gold firework burst (`canvas-confetti`).
  - **Nighttime fireflies**: In darkroom mode, soft golden firefly motes gently orbit the spotlight.

## 3. Future Stages (Out of Scope for Stage 1)
- **Stage 2 (`/planet`)**: Lightweight `THREE.InstancedMesh` environment reuse (trees, grass, rocks, clouds, water tiles) + high-detail hero character (`派派` & avatar) and 4 crafted landmark buildings.
- **Stage 3 (Sub-pages)**: Horizontal film-reel `/portfolio`, shuffle-deck `/effects`, curated editorial zine `/posts`, typographic credits `/links`.

## 4. Verification Criteria
- `npm run build` passes with zero errors.
- Verified at `360px` (mobile), `768px` (tablet), and `1280px` (desktop): zero horizontal overflow, zero console errors, `≥ 44px` touch targets, wheel/click/keyboard orbit rotation works smoothly, `⌘K` search finds and navigates cleanly, day/night breathing toggle works seamlessly.
