# Test Plan — Sequential Level Unlocking

**Date:** 2026-12-18

## Verification
1. `tests/progression.test.ts`:
   - Fresh `SaveData`: Level 0 unlocked, Levels 1..15 locked.
   - Completing Level 0 unlocks Level 1, while Level 2 remains locked.
   - Completing Levels 0..14 unlocks Level 15.
   - `getHighestUnlockedLevelIndex` tracks the exact frontier.
2. `npm run typecheck`, `npm test`, `npm run build:all` pass with 0 errors.
3. Commit, push to GitHub, and deploy to Cloudflare Workers.
