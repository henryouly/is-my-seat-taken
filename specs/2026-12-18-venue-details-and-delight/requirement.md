# Requirements — Venue Storytelling Details & Playful Micro-Interactions

**Date:** 2026-12-18

## 1. Goal
Elevate every single one of the 16 venues in *Is My Seat Taken?* with charming handcrafted 2.5D miniature storytelling details, ambient animations, playful character micro-behaviors, and quality-of-life interactions so the game feels vibrant, tactile, and delightful—while remaining 100% offline with zero external assets.

## 2. Requirements by Layer
1. **Playful Character & Gameplay Micro-Details**:
   - Characters show trait-specific ambient 3D particles (`noisy` floating music notes, `sleepy` drifting Zzz puffs, `chatty` bobbing speech pips, `perfume`/`smelly` drifting scent wisps).
   - Parabolic vertical hop arc when characters move or swap seats, plus happy sparkle bursts on turning satisfied.
   - Live 3D seat-tag tooltip pill when hovering any seat during drag or selection so seat properties (`Window`, `Aisle`, `Front`, `Back`, `Legroom`, `Forward`) are crystal clear.
   - Single-step Undo button (`Z` shortcut) to step back through seating moves effortlessly.
   - Click-to-poke seated happy characters for a joyful little spin/hop and cozy chime.
2. **Handcrafted Storytelling Details for All 16 Venues**:
   - Venues 1–6 (`bus`, `cinema`, `cafe`, `train`, `plane`, `banquet`): passing trees/clouds outside windows, swaying bus hand-straps, cinema projector beam & popcorn buckets, steaming café cups & croissants, gliding sailboat & luggage on train, drifting clouds & drink cart on plane, wedding cake & fireflies at banquet.
   - Venues 7–11 (`library`, `ferry`, `diner`, `jazz`, `chalet`): floating sunlit dust motes & book ladder, bobbing seagull & waving pennant on ferry, ketchup/mustard & glowing jukebox bars in diner, upright bass/sax & floating stage notes in jazz club, falling snow & skis in alpine chalet.
   - Venues 12–16 (`greenhouse`, `opera`, `park`, `rooftop`, `observatory`): fluttering butterflies & tea pastry towers in glasshouse, golden chandelier & opera glasses in opera balcony, drifting sakura petals & dual koi/lily pads in park, twinkling stars & crescent moon on rooftop, starfield dome & orbiting comet in observatory.
3. **Interactive Venue Easter Eggs & Personality Quips**:
   - Clickable highlighted miniature props in venues (e.g., bus steering wheel, diner jukebox, chalet hearth, sakura pond, observatory planets) respond with a playful bounce, cozy chime, and charming flavor toast.
   - Contextual character reaction quips in the preference card based on happy/unhappy state.
4. **Iterative Verification**:
   - After every iteration: run `npm run typecheck`, `npm test`, and `npm run build:all`, then commit cleanly to git.
   - Final iteration pushes to GitHub and redeploys to Cloudflare Workers (`https://is-my-seat-taken.henryouly.workers.dev`).
