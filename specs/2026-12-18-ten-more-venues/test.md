# Test Plan — 10 New Cozy Venues Expansion

**Date:** 2026-12-18

## 1. Automated Verification
- `npm test` (`tests/levels.test.ts`):
  - Assert `LEVELS.length === 16`.
  - Validate unique level IDs, seat IDs, character IDs, symmetric adjacency graphs, valid `blockedBySeatId` references, and valid social `targetId` references across all 16 levels.
  - Run `solveLevel(level)` on all 16 levels and verify `evaluateLevelState(level, solution).isComplete === true`.
  - Verify `getSmartHint(level, {})` produces valid hints on all 16 levels.
- `npm run typecheck` (`tsc --noEmit`): Ensure exhaustive `Record<VenueType, VenueTheme>` coverage and zero TypeScript errors.

## 2. Build & Deployment Verification
- `npm run build:all` builds both PWA (`dist/`) and standalone offline single-file HTML (`dist-offline/index.html`) cleanly with zero external network links.
- Redeploy `dist/` via `wrangler deploy` to Cloudflare Workers and verify live deployment.
