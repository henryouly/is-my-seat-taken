import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/game/levels';
import {
  getHighestUnlockedLevelIndex,
  isLevelUnlocked,
} from '../src/game/progression';
import {
  createDefaultSaveData,
  recordLevelCompletion,
} from '../src/game/storage';

describe('Sequential level unlock progression', () => {
  it('starts with only Level 1 unlocked and Levels 2-16 locked', () => {
    const save = createDefaultSaveData();
    expect(isLevelUnlocked(LEVELS, 0, save)).toBe(true);
    for (let i = 1; i < LEVELS.length; i++) {
      expect(isLevelUnlocked(LEVELS, i, save)).toBe(false);
    }
    expect(getHighestUnlockedLevelIndex(LEVELS, save)).toBe(0);
  });

  it('unlocks each next level strictly after solving the previous level', () => {
    let save = createDefaultSaveData();

    save = recordLevelCompletion(save, LEVELS[0].id, 5, LEVELS[0].parMoves);
    expect(isLevelUnlocked(LEVELS, 0, save)).toBe(true);
    expect(isLevelUnlocked(LEVELS, 1, save)).toBe(true);
    expect(isLevelUnlocked(LEVELS, 2, save)).toBe(false);
    expect(getHighestUnlockedLevelIndex(LEVELS, save)).toBe(1);

    // Solving sequentially through Level 15 unlocks Level 16
    for (let i = 1; i < LEVELS.length - 1; i++) {
      save = recordLevelCompletion(save, LEVELS[i].id, LEVELS[i].parMoves, LEVELS[i].parMoves);
      expect(isLevelUnlocked(LEVELS, i + 1, save)).toBe(true);
      if (i + 2 < LEVELS.length) {
        expect(isLevelUnlocked(LEVELS, i + 2, save)).toBe(false);
      }
    }
    expect(getHighestUnlockedLevelIndex(LEVELS, save)).toBe(LEVELS.length - 1);
  });

  it('rejects out-of-range level indices safely', () => {
    const save = createDefaultSaveData();
    expect(isLevelUnlocked(LEVELS, -1, save)).toBe(false);
    expect(isLevelUnlocked(LEVELS, LEVELS.length, save)).toBe(false);
  });
});
