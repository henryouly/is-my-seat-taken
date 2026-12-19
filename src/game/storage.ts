import { SaveData } from './types';

const STORAGE_KEY = 'is-my-seat-taken-save-v1';

export function createDefaultSaveData(): SaveData {
  return {
    levels: {},
    muted: false,
    lastLevelId: null,
  };
}

export function loadSaveData(storage: Pick<Storage, 'getItem'> | null = getSafeStorage()): SaveData {
  if (!storage) return createDefaultSaveData();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSaveData();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
      muted: Boolean(parsed.muted),
      lastLevelId: typeof parsed.lastLevelId === 'string' ? parsed.lastLevelId : null,
    };
  } catch {
    return createDefaultSaveData();
  }
}

export function persistSaveData(
  data: SaveData,
  storage: Pick<Storage, 'setItem'> | null = getSafeStorage()
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function recordLevelCompletion(
  data: SaveData,
  levelId: string,
  moves: number,
  parMoves: number
): SaveData {
  const prev = data.levels[levelId];
  const stars = moves <= parMoves ? 3 : moves <= parMoves + 3 ? 2 : 1;
  const bestMoves =
    prev?.bestMoves != null ? Math.min(prev.bestMoves, moves) : moves;
  const bestStars = Math.max(prev?.stars ?? 0, stars);

  return {
    ...data,
    lastLevelId: levelId,
    levels: {
      ...data.levels,
      [levelId]: {
        completed: true,
        bestMoves,
        stars: bestStars,
      },
    },
  };
}

function getSafeStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}
