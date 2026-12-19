# Requirements — Is My Seat Taken? (2.5D Indie Game)

**Date:** 2026-12-18  
**Stack:** TypeScript, Three.js, Vite, Web Audio API  
**Mode:** 100% Offline-capable (PWA + Standalone Single-File HTML)

## 1. Overview
*Is My Seat Taken?* is a cozy 2.5D isometric logic puzzle game inspired by handcrafted miniature dioramas. In each handcrafted venue (city bus, cinema, bistro café, coastal train, airliner, and garden wedding banquet), players seat a cast of quirky geometric characters so that every passenger's personal preferences and social quirks are satisfied.

## 2. Core Gameplay Requirements
1. **Seat Assignment & Swapping**
   - Players can drag-and-drop characters from the waiting tray onto open 3D seats, drag seated characters to new seats, swap two seated characters by dropping one onto another, or drag a character off the venue back to the waiting tray.
   - Click-to-select + click-seat placement must also work seamlessly for accessibility and trackpad/touch comfort.
2. **Character Preferences & Social Quirks**
   - Each character displays a name, distinct geometric silhouette, expressive face, visual trait props (e.g., tall hat, headphones, scent puffs, buddy ribbon), and 1–3 clear preference rules.
   - Supported rule types:
     - Seat properties: `window`, `aisle`, `front_row`, `back_row`, `extra_legroom`, `forward_facing`
     - Spatial / sightline: `not_blocked` (must not sit directly behind a character wearing a `tall_hat`)
     - Social adjacency: `sit_next_to` (specific buddy), `same_table` (same table group), `avoid_character` (specific rival), `avoid_trait` (e.g., avoid `perfume`, `noisy`, `smelly`), `want_trait_neighbor` (e.g., wants `chatty` neighbor), `no_neighbors` (personal space — no directly side-adjacent neighbors)
3. **Real-Time Feedback & Win Condition**
   - Every seated character continuously evaluates all of their preferences.
   - Characters show happy animations, smiling faces, and subtle sparkles when all their rules are satisfied, or furrowed brows and thought bubbles indicating unmet rules when dissatisfied.
   - Hovering or selecting a character shows a clear preference checklist with live ✓/✗ indicators and highlights relevant seats/conflicting neighbors in the 3D scene.
   - A level is complete when **all characters in the level are seated** and **100% of their preferences are satisfied**.
4. **Campaign & Progression**
   - 6 handcrafted, progressively challenging levels across distinct 3D dioramas:
     1. *Route 42 Morning Bus* (Tutorial — window, aisle, strong perfume, buddy)
     2. *Starlight Cinema* (Sightlines — tall hat, front/back rows, noisy popcorn/chatty, buddies)
     3. *Café Soleil* (Tables — same table, window view, garlic aroma, chatty vs quiet)
     4. *Coastal Express Train* (Facing direction — motion-sick forward-facing, quiet vs loud music, booths)
     5. *Cloud Nine Airliner* (Tight quarters — window/aisle, legroom, personal space, rivals, buddies)
     6. *Grand Garden Banquet* (Master puzzle — combining all mechanics across festive banquet tables)
   - Every level must be **mathematically verified solvable** by an automated backtracking solver.
   - Built-in **Hint** button (using the solver to suggest a valid placement without soft-locking) and **Reset Level** button.
   - Level Select screen showing completion status, move count, and star badge, persisted locally.

## 3. 2.5D Visual & Audio Aesthetic Requirements
- **Cozy Isometric Toy Diorama**:
  - Orthographic 2.5D camera with warm sunlit directional shadows, soft hemisphere lighting, and rounded miniature architectural props (windows, movie screen, café tables, train booths, airplane cabin, fairy-lit banquet tables).
  - Subtle camera zoom/pan reset and gentle ambient diorama motion (floating scent wisps, flickering cinema screen, gentle idle breathing).
  - Expressive 2.5D characters: 3D stylized silhouettes with dynamically rendered high-DPI 2D facial expression plates, squash-and-stretch pickup/drop animations, and floating emote indicators.
- **Warm Editorial Storybook UI**:
  - Linen paper & warm espresso ink palette with tactile rounded cards, high contrast readability, and zero generic dark-neon AI aesthetics.
- **Procedural Cozy Audio**:
  - Web Audio API synthesizer producing warm tactile clicks, woodblock pops, happy marimba chimes, gentle negative blips, and level-clear fanfares with a mute toggle.

## 4. Offline Mode Requirements
- **Zero external network dependencies**: No CDN scripts, no remote Google Fonts, no external image/audio URLs.
- **PWA Offline Support**: Standard Vite build includes `manifest.webmanifest`, local SVG icon, and a Service Worker (`sw.js`) that precaches the application shell for offline reloads when served over HTTP/HTTPS.
- **Standalone Single-File HTML Build**: Dedicated offline build outputs a single self-contained HTML file (`dist-offline/index.html`) via `vite-plugin-singlefile` that opens directly via `file://` in any modern browser without a server or internet connection.
- **Local Persistence**: Game progress and settings stored in `localStorage` with graceful fallback when storage is unavailable.
