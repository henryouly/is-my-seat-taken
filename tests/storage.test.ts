import { describe, expect, it } from 'vitest';
import {
  createDefaultSaveData,
  loadSaveData,
  persistSaveData,
  recordLevelCompletion,
} from '../src/game/storage';

describe('Offline save storage', () => {
  it('records best moves and stars accurately', () => {
    let data = createDefaultSaveData();
    data = recordLevelCompletion(data, 'bus-route-42', 9, 5);
    expect(data.levels['bus-route-42']).toEqual({
      completed: true,
      bestMoves: 9,
      stars: 1,
    });

    // Better run upgrades stars & bestMoves
    data = recordLevelCompletion(data, 'bus-route-42', 5, 5);
    expect(data.levels['bus-route-42']).toEqual({
      completed: true,
      bestMoves: 5,
      stars: 3,
    });

    // Worse later run preserves bests
    data = recordLevelCompletion(data, 'bus-route-42', 12, 5);
    expect(data.levels['bus-route-42']).toEqual({
      completed: true,
      bestMoves: 5,
      stars: 3,
    });
  });

  it('persists and loads via Storage interface and handles errors safely', () => {
    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };

    const initial = recordLevelCompletion(createDefaultSaveData(), 'cafe-soleil', 8, 9);
    initial.muted = true;
    expect(persistSaveData(initial, mockStorage)).toBe(true);

    const loaded = loadSaveData(mockStorage);
    expect(loaded.muted).toBe(true);
    expect(loaded.levels['cafe-soleil']?.stars).toBe(3);

    // Throwing storage falls back cleanly (e.g. strict file:// browser sandbox)
    const brokenStorage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(loadSaveData(brokenStorage)).toEqual(createDefaultSaveData());
    expect(persistSaveData(initial, brokenStorage)).toBe(false);
  });
});
