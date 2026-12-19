# Test Plan — Venue Details & Delight Loop

**Date:** 2026-12-18

## Verification Per Iteration
1. `npm run typecheck` (`tsc --noEmit`) — 0 errors.
2. `npm test` (`vitest run`) — 100% pass across rules, storage, all 16 levels' solvability, undo history, and venue diorama builder/animation smoke tests.
3. `npm run build:all` — both PWA (`dist/`) and standalone offline single-file HTML (`dist-offline/index.html`) build cleanly with zero external network links.
4. Clean git commit after each verified iteration.
5. Final Cloudflare Workers deployment verified with `HTTP/2 200`.
