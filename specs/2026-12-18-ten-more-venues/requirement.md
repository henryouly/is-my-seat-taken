# Requirements — 10 New Cozy Venues Expansion (Levels 7–16)

**Date:** 2026-12-18

## 1. Overview
Expand *Is My Seat Taken?* from 6 venues to a full 16-venue campaign by adding 10 new handcrafted 2.5D miniature dioramas with distinct visual themes, architectural props, seat layouts, and mathematically verified seating logic puzzles.

## 2. The 10 New Venues
7. **Quiet Corner Library** (`library`) — Oak bookshelves, reading lamps, study tables & sunlit window armchairs (10 seats, 8 guests)
8. **Harbor Ferry Deck** (`ferry`) — Coastal wooden ferry boat, lifebuoys, helm, ocean benches & cabin booth (10 seats, 8 guests)
9. **Sunny Side Diner** (`diner`) — 1950s retro pastel diner, checkered floor, vinyl window booths, soda counter & jukebox (10 seats, 9 guests)
10. **Starlight Jazz Club** (`jazz`) — Intimate amber-lit cabaret tables facing a glowing brass jazz stage (10 seats, 9 guests)
11. **Alpine Gondola Lodge** (`chalet`) — Timber ski chalet with crackling hearth fireplace, snowy window & lodge tables (12 seats, 10 guests)
12. **Botanical Tea Glasshouse** (`greenhouse`) — Sunlit Victorian conservatory with potted plants & wicker tea tables (12 seats, 10 guests)
13. **Grand Opera Balcony** (`opera`) — Opulent 3-tier velvet balcony with gilded balustrades & sightline puzzles (12 seats, 11 guests)
14. **Sakura Picnic Pavilion** (`park`) — Blooming cherry-blossom park with koi pond, pergola benches & picnic mats (12 seats, 11 guests)
15. **Twilight Rooftop Cinema** (`rooftop`) — Brick parapet rooftop lounge with string lights, skyline view & tiered deckchairs (12 seats, 11 guests)
16. **Cosmic Observatory** (`observatory`) — Brass-and-indigo domed planetarium with orbiting planet mobile & 14 tiered seats (14 seats, 12 guests)

## 3. Quality & Offline Requirements
- Every new level must have unique IDs, symmetric adjacency links, valid sightline/target references, and a solver-verified 100%-happy solution.
- Every new venue must have a dedicated color theme (`VENUE_THEMES`) and custom procedural 3D architectural stage (`buildVenueDiorama`) with zero external textures or network assets.
- All 16 venues must remain playable 100% offline (PWA + standalone single-file HTML) and deploy cleanly to Cloudflare Workers.
