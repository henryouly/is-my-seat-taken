# Implementation Plan — Venue Storytelling Details & Delight Loop

**Date:** 2026-12-18

## Iterative Loop
1. **Iteration 1 (Global Character & UX Delight)**:
   - Enhance `src/render/characterMesh.ts`: add parabolic hop arcs (`hopProgress`), trait ambient particles (`noisy` notes, `sleepy` zzz, `chatty` dots), happy celebration spin/poke (`triggerPoke()`), and subtle blink animation.
   - Enhance `src/render/dioramaScene.ts`: emit `onHoverSeat(seatId)` for live seat-tag tooltip pill, spawn mini happy star-burst particles when a character becomes happy, and trigger hop arcs on seat swaps.
   - Enhance `src/ui/hud.ts`, `index.html`, `src/style.css`, `src/main.ts`, `src/audio/soundEngine.ts`: add Undo button (`Z`), floating seat-tag hover badge, and poke squeak sound.
2. **Iteration 2 (Core Venues 1–6 Details)**:
   - Create `src/render/venueDecor.ts` helper primitives (steaming cups, drifting window clouds/trees, fireflies, petals, lanterns, bottles, cushions, projector beams) and enrich `bus`, `cinema`, `cafe`, `train`, `plane`, `banquet` in `src/render/venueBuilder.ts`.
3. **Iteration 3 (Venues 7–11 Details)**:
   - Enrich `library`, `ferry`, `diner`, `jazz`, `chalet` in `src/render/extraVenues.ts` with rich storytelling props & smooth animations.
4. **Iteration 4 (Venues 12–16 Details)**:
   - Enrich `greenhouse`, `opera`, `park`, `rooftop`, `observatory` in `src/render/extraVenues.ts` with butterflies, chandelier, drifting sakura petals, crescent moon, and orbiting comet/starfield.
5. **Iteration 5 (Interactive Easter Eggs, Quips & Automated Tests)**:
   - Register clickable interactive venue props (`interactiveProps` in `VenueBuildResult`) raycasted on click in `DioramaScene`, showing playful flavor toasts & sounds.
   - Add personality quips in `src/ui/hud.ts` based on happy/unhappy state.
   - Add `tests/venues.test.ts` verifying all 16 venue builders & animation loops execute cleanly with zero errors across multiple timestamps, plus `tests/undo.test.ts` for move history.
6. **Iteration 6 (Final Audit, GitHub Push & Cloudflare Workers Deploy)**:
   - Final full test/typecheck/build audit, push commits to `origin/main`, deploy to `https://is-my-seat-taken.henryouly.workers.dev`, and verify live `HTTP/2 200`.
