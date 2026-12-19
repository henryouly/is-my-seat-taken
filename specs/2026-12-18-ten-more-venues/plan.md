# Implementation Plan — 10 New Cozy Venues Expansion

**Date:** 2026-12-18

## 1. Files to Update
- `src/game/types.ts`: Extend `VenueType` union with 10 new venue identifiers (`library`, `ferry`, `diner`, `jazz`, `chalet`, `greenhouse`, `opera`, `park`, `rooftop`, `observatory`).
- `src/game/levels.ts`: Append Levels 7–16 with varied seating topologies (study tables, ferry benches, diner booths & counter, cabaret tables, hearth chalet, 3-table conservatory, 3-tier opera balcony, sakura park mats & benches, rooftop deckchairs, and 14-seat crescent planetarium).
- `src/render/palette.ts`: Add 10 cohesive warm/stylized `VenueTheme` definitions.
- `src/render/venueBuilder.ts`: Add 10 custom 3D diorama builders with recognizable props and subtle animations (flickering fireplace hearth, glowing jukebox & jazz stage spotlight, gently swaying sakura blossoms, twinkling rooftop string lights, orbiting planetarium mobile).
- `src/render/dioramaScene.ts`: Tune orthographic camera frustum sizing for wider 12-to-14-seat dioramas so every seat stays well-framed inside the HUD safe zone.
- `tests/levels.test.ts`: Update campaign count assertion to 16 and verify all 16 levels are structurally valid, solvable, and support smart hints.
- `public/sw.js`: Bump offline cache version so PWA clients refresh with all 16 venues.
