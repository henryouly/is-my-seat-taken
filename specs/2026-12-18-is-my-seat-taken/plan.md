# Implementation Plan — Is My Seat Taken?

**Date:** 2026-12-18

## 1. Architecture Overview
The project separates pure game logic from 3D rendering and UI so the puzzle rules and level solvability can be thoroughly tested independently of WebGL.

```text
3d_is_my_seat_taken/
├── index.html                  # App shell + accessible semantic HUD containers
├── package.json                # Scripts: dev, build, build:offline, test, typecheck
├── tsconfig.json               # Strict TypeScript config
├── vite.config.ts              # Standard PWA build config
├── vite.config.offline.ts      # Single-file standalone offline HTML build config
├── public/
│   ├── manifest.webmanifest    # PWA manifest
│   ├── icon.svg                # Cozy ticket/seat vector app icon
│   └── sw.js                   # Offline-first precaching Service Worker
├── src/
│   ├── main.ts                 # App bootstrap, state loop, SW registration
│   ├── style.css               # Warm storybook tactile UI styling (zero external fonts)
│   ├── game/
│   │   ├── types.ts            # Seats, Characters, Rules, Levels, Evaluation types
│   │   ├── rules.ts            # Pure rule evaluator & seat adjacency/sightline helpers
│   │   ├── levels.ts           # 6 handcrafted diorama levels with rich character casts
│   │   ├── solver.ts           # Backtracking constraint solver (verification + hints)
│   │   └── storage.ts          # Safe localStorage progress & preferences manager
│   ├── audio/
│   │   └── soundEngine.ts      # Procedural Web Audio API cozy sound effects
│   ├── render/
│   │   ├── palette.ts          # Cohesive warm pastel diorama color palette
│   │   ├── faceTextures.ts     # Procedural Canvas2D expressive character faceplates
│   │   ├── characterMesh.ts    # Stylized 2.5D character builder + trait accessories + animation
│   │   ├── venueBuilder.ts     # 3D isometric diorama builders for all 6 venues
│   │   └── dioramaScene.ts     # Three.js orthographic scene, raycasting, drag/hover, camera, particles
│   └── ui/
│       ├── hud.ts              # Level bar, character waiting tray, preference card, modals
│       └── icons.ts            # Crisp inline SVG icons (zero external icon CDNs)
└── tests/
    ├── rules.test.ts           # Unit tests for every seating preference & spatial rule
    ├── levels.test.ts          # Automated solver proof that all 6 levels are solvable & valid
    └── storage.test.ts         # Persistence & fallback behavior tests
```

## 2. Step-by-Step Build Plan

### Phase 1: Project Scaffolding
- Initialize `package.json` with `three`, `@types/three`, `typescript`, `vite`, `vite-plugin-singlefile`, and `vitest`.
- Configure strict `tsconfig.json`, `vite.config.ts` (standard + PWA), and `vite.config.offline.ts` (single-file bundle).

### Phase 2: Pure Puzzle Engine & Verified Levels
- Define rich data models in `src/game/types.ts`:
  - `SeatDef` with grid `(row, col)`, world `(x, z)`, facing rotation, `tableGroup`, `blockedBySeatId` (for cinema/bus/plane sightlines), tags (`window`, `aisle`, `front_row`, `back_row`, `extra_legroom`, `forward_facing`), and explicit `adjacentSeatIds` (so tables, booths, and aisles behave accurately!).
  - `CharacterDef` with `id`, `name`, `shape`, `color`, `accentColor`, `bio`, `traits[]`, and `rules[]`.
- Implement `evaluateLevelState(level, assignments)` in `src/game/rules.ts` returning per-character rule pass/fail results, conflicting neighbor seat IDs, and overall completion metrics.
- Author 6 progressive levels in `src/game/levels.ts`.
- Implement `solveLevel(level, partialAssignments?)` in `src/game/solver.ts` using constraint-propagation + MRV backtracking so it solves 12-seat puzzles in milliseconds.

### Phase 3: 2.5D Isometric Three.js Diorama Renderer
- `faceTextures.ts`: High-DPI Canvas2D textures for `neutral`, `happy`, `unhappy`, and `picked` facial expressions, plus subtle paper grain/checkerboard floor textures.
- `characterMesh.ts`:
  - Distinct 3D shapes (`circle`, `square`, `triangle`, `capsule`, `diamond`, `star`) with rounded feel, feet, face plate tilted toward the orthographic camera, and trait accessories (`tall_hat`, `noisy` headphones, `perfume`/`smelly` rising particles, `chatty` speech badge, `sleepy` cap).
  - Smooth spring physics for pickup lift, drag tilt/sway, landing squash-and-stretch, happy bounce, unhappy wobble, and floating status badge.
- `venueBuilder.ts`:
  - Custom architectural miniature stages for each of the 6 venues (bus frame + windows + driver seat, cinema tiered floor + glowing screen, café wood tables + espresso bar + checkered tiles, train carriage + facing booths + coastal windows, airplane fuselage + oval windows + bulkhead, garden banquet terrace + fairy lights + floral tables).
  - Interactive seat meshes with warm cushion geometry, highlight rings (hover, valid suggestion, conflict pulse), and subtle floating seat tag pips (window sun, legroom, etc.).
- `dioramaScene.ts`:
  - Orthographic camera framed automatically to each diorama's bounding box, responsive resize handling, gentle wheel/pinch zoom + optional subtle camera angle nudge.
  - Pointer drag-and-drop AND click-to-place raycasting onto seats + floor drag plane, with smooth swap arcs and celebration confetti particles on level win!

### Phase 4: Tactile UI, Controls, Audio & Offline Builds
- `soundEngine.ts`: Zero-asset procedural WebAudio foley (pickup pop, drop clack, swap whoosh, happy chime, unhappy blip, victory melody).
- `hud.ts` + `style.css`:
  - Storybook warm paper theme (`#F6EFE2` canvas, `#FFFDF8` tactile cards, `#2B241E` ink, crisp 2px borders + soft offset shadows).
  - Top bar: Title/Level picker button, current venue name & happiness meter (`3 / 6 Happy`), Hint, Undo/Reset, Audio mute, Camera reset.
  - Floating contextual Character Preference Card (on hover or selection) with live ✓/✗ rules and trait badges.
  - Bottom Waiting Tray with charming character portrait pills — drag directly from the tray onto the 3D scene OR click to select and click a seat!
  - Level Select Drawer/Overlay & Level Complete Celebration Modal with Next Level / Replay buttons.
- Offline packaging:
  - `public/manifest.webmanifest`, `public/icon.svg`, `public/sw.js`.
  - Dual build verification: `npm run build` (PWA) and `npm run build:offline` (single-file HTML).

## 3. Risks & Mitigations
- **Unsolvable or overly ambiguous levels**: Mitigated by running the backtracking solver in Vitest across all 6 levels and validating exact rule satisfaction.
- **Drag-and-drop friction between HTML tray and Three.js canvas**: Mitigated by unifying pointer events (`pointerdown` on tray card initiates a 3D drag state immediately on the canvas, tracking `window` `pointermove`/`pointerup`), plus supporting effortless click-to-select + click-seat as a first-class fallback.
- **`file://` compatibility for single-file offline HTML**: Mitigated by guarding Service Worker registration (`location.protocol.startsWith('http')`), guarding `localStorage` in try/catch, and bundling zero external assets or fonts.
