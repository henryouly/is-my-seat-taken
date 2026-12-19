import { LevelDef, SaveData } from './types';

/**
 * Level 0 (Level 1) is always unlocked.
 * Each subsequent level is unlocked only after the immediately preceding level
 * has been solved (or if the level itself was already recorded as completed).
 */
export function isLevelUnlocked(
  levels: LevelDef[],
  levelIndex: number,
  saveData: SaveData
): boolean {
  if (levelIndex < 0 || levelIndex >= levels.length) return false;
  if (levelIndex === 0) return true;

  const current = levels[levelIndex];
  if (saveData.levels[current.id]?.completed) return true;

  const prev = levels[levelIndex - 1];
  return Boolean(saveData.levels[prev.id]?.completed);
}

/**
 * Returns the highest level index currently unlocked for the player.
 */
export function getHighestUnlockedLevelIndex(
  levels: LevelDef[],
  saveData: SaveData
): number {
  let highest = 0;
  for (let i = 0; i < levels.length; i++) {
    if (isLevelUnlocked(levels, i, saveData)) {
      highest = i;
    }
  }
  return highest;
}
