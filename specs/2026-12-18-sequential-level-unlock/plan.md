# Implementation Plan — Sequential Level Unlocking

**Date:** 2026-12-18

## 1. Files to Add & Update
- `src/game/progression.ts`: Pure helpers `isLevelUnlocked(levels, index, saveData)` and `getHighestUnlockedLevelIndex(levels, saveData)`.
- `src/ui/icons.ts`: Add inline SVG `lock` icon.
- `src/ui/hud.ts`: Render locked state in `renderLevelSelector` (lock badge, muted card, `"Solve Level N to unlock"`), and keep locked cards non-navigable with clear feedback.
- `src/style.css`: Add `.level-select-card.locked` and `.lock-badge` styles matching the warm storybook aesthetic.
- `src/main.ts`: Enforce `isLevelUnlocked` on startup `lastLevelId` restore and in `onSelectLevel`.
- `public/sw.js`: Bump offline cache version to `v5`.
- `tests/progression.test.ts`: Unit tests covering initial lock state, sequential unlocking, highest unlocked frontier, and already-completed level preservation.
