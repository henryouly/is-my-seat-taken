# Requirements — Sequential Level Unlocking

**Date:** 2026-12-18

## 1. Overview
Require players to solve each venue before unlocking the next venue in the 16-level campaign.

## 2. Functional Requirements
1. **Unlock Rule**:
   - Level 1 (*Route 42 Morning Bus*) is always unlocked.
   - Level `N` (`N >= 2`) is unlocked only after Level `N - 1` has been completed (persisted in `SaveData.levels`), or if Level `N` itself was already marked completed in saved progress.
2. **Level Select Modal**:
   - Locked venues are visually distinguished with a lock icon, muted card styling, and clear hint text (`Solve Level N-1 to unlock`).
   - Clicking a locked venue cannot load it and instead notifies the player which previous venue must be solved first.
3. **Navigation & Persistence Guards**:
   - Restoring `lastLevelId` on startup verifies the level is unlocked; otherwise it loads the highest unlocked level.
   - Solving a level immediately persists completion and unlocks the next venue so the Win Modal's "Next Venue" button advances smoothly.
