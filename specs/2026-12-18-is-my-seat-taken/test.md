# Test & Verification Plan — Is My Seat Taken?

**Date:** 2026-12-18

## 1. Automated Unit & Solver Tests (`vitest`)
1. **Rule Evaluation Suite (`tests/rules.test.ts`)**
   - Verify seat tag rules: `window`, `aisle`, `front_row`, `back_row`, `extra_legroom`, `forward_facing`.
   - Verify sightline blocking rule: `not_blocked` fails when a `tall_hat` character sits in `seat.blockedBySeatId` and passes otherwise.
   - Verify adjacency & social rules:
     - `sit_next_to` passes only when `targetId` is seated in an adjacent seat (`adjacentSeatIds`).
     - `same_table` passes when `targetId` shares the same `tableGroup`.
     - `avoid_character` fails when `targetId` is in an adjacent seat.
     - `avoid_trait` fails when any adjacent character carries the specified trait (`perfume`, `noisy`, `smelly`, `chatty`).
     - `want_trait_neighbor` passes when at least one adjacent character carries the specified trait.
     - `no_neighbors` passes when no adjacent seat is occupied and fails when any neighbor sits adjacent.
   - Verify level completion only triggers when **all** characters are seated AND every character has `isHappy === true`.
2. **Campaign Solvability & Integrity Suite (`tests/levels.test.ts`)**
   - Validate all 6 levels have unique seat IDs, unique character IDs, symmetric adjacency links, valid `blockedBySeatId` references, and `seats.length >= characters.length`.
   - Run `solveLevel(level)` on all 6 levels and assert each returns a valid assignment that passes `evaluateLevelState(level, solution).isComplete === true`.
   - Verify hint generation (`getSmartHint`) returns a valid seat move from empty and partially completed states.
3. **Offline Storage Suite (`tests/storage.test.ts`)**
   - Verify saving/loading completed levels, best moves, and mute preference.
   - Verify graceful fallback when `localStorage` throws (e.g., restricted `file://` privacy mode).

## 2. Build & Offline Packaging Verification
1. `npm run typecheck` (`tsc --noEmit`) passes with zero errors.
2. `npm run test` (`vitest run`) passes 100%.
3. `npm run build` succeeds and outputs `dist/` containing `index.html`, `sw.js`, `manifest.webmanifest`, and `icon.svg`.
4. `npm run build:offline` succeeds and outputs a single self-contained `dist-offline/index.html` with **zero** external `http://` or `https://` asset/CDN references in the built HTML/JS/CSS.

## 3. Manual / Visual Verification Checklist
- Open the running app and verify:
  - Isometric 3D diorama renders cleanly with soft shadows, distinct venue props, and expressive 2.5D character faces.
  - Drag-and-drop from bottom tray to 3D seat, seat-to-seat swap, and click-to-place all work smoothly.
  - Preference card accurately updates live checkmarks and highlights matching/conflicting seats in 3D.
  - Hint button places/suggests a valid seat, Reset clears the board, and completing a level plays celebration particles + modal.
  - Offline single-file HTML opens cleanly without network requests.
