# Is My Seat Taken? (2.5D Indie Puzzle)

A cozy 2.5D isometric seating logic puzzle game built with **TypeScript** and **Three.js**, designed to run **100% offline** with zero external network dependencies.

**Play Live:** https://is-my-seat-taken-25d.henryouly.workers.dev

## Features
- **16 Handcrafted 2.5D Isometric Dioramas**:
  1. *Route 42 Morning Bus* — Window, aisle, strong perfume, and buddy seating
  2. *Starlight Cinema* — Tiered rows, tall-hat sightlines, chatty & noisy guests
  3. *Café Soleil* — Round tables, street window views, and garlic aroma
  4. *Coastal Express* — Forward-facing motion sickness rules and train booths
  5. *Cloud Nine Airliner* — Bulkhead extra legroom, rivals, and personal space
  6. *Grand Garden Banquet* — Fairy-lit wedding reception with head table & round tables
  7. *Quiet Corner Library* — Oak bookshelves, banker's lamps, study tables & solo window chairs
  8. *Harbor Ferry Deck* — Animated bay water, lifebuoys, forward ocean rails & cabin booth
  9. *Sunny Side Diner* — 1950s checkered floor, vinyl window booths, chrome stools & jukebox
  10. *Starlight Jazz Club* — Brass spotlight stage & candlelit cabaret tables
  11. *Alpine Gondola Lodge* — Flickering stone fireplace hearth, snowy window & fondue tables
  12. *Botanical Tea Glasshouse* — Victorian conservatory & 3 wicker tea tables
  13. *Grand Opera Balcony* — 3-tier crimson-and-gold balcony with dual tall-hat sightlines
  14. *Sakura Picnic Pavilion* — Swaying cherry blossoms, swimming koi pond & picnic mats
  15. *Twilight Rooftop Cinema* — Brick parapet, city skyline views & string-lit deckchairs
  16. *Cosmic Observatory* — Domed planetarium with orbiting planet mobile & 14 crescent seats
- **Expressive 2.5D Characters**: Procedural geometric silhouettes with dynamic Canvas2D expressions (`neutral`, `picked`, `happy`, `unhappy`), squash-and-stretch animations, and visual trait props (tall hats, headphones, scent puffs, sleepy caps, scarves).
- **Tactile Controls**: Drag-and-drop from the bottom tray onto 3D seats, drag seated guests to swap, or click-to-select and click-a-seat. Includes a backtracking-powered **Smart Hint** system and local progress saving.
- **Procedural Cozy Audio**: 100% offline Web Audio API foley synthesizer with mute toggle.

## Playing Offline

### Option 1: Standalone Single-File HTML (No Server Required)
```bash
npm run build:offline
```
Open `dist-offline/index.html` directly in any modern browser (double-click, no internet or local server needed).

### Option 2: Installable PWA (Offline Service Worker)
```bash
npm run build
npm run preview
```
Visit the URL once; the Service Worker caches all assets so it continues working completely offline.

## Development, Tests & Deploy
```bash
npm install
npm run dev        # Start local dev server
npm test           # Run Vitest rule, storage & 16-level solvability proofs
npm run typecheck  # Strict TypeScript check
npm run build:all  # Build both PWA (dist/) and single-file HTML (dist-offline/)
npm run deploy     # Build and deploy to Cloudflare Workers
```
