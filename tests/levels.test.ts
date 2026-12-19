import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/game/levels';
import { evaluateLevelState } from '../src/game/rules';
import { getSmartHint, solveLevel } from '../src/game/solver';

describe('Campaign levels integrity & solvability', () => {
  it('has 16 unique levels with valid graph structure', () => {
    expect(LEVELS.length).toBe(16);
    const levelIds = new Set<string>();

    for (const level of LEVELS) {
      expect(levelIds.has(level.id)).toBe(false);
      levelIds.add(level.id);

      const seatIds = new Set(level.seats.map((s) => s.id));
      expect(seatIds.size).toBe(level.seats.length);
      expect(level.seats.length).toBeGreaterThanOrEqual(level.characters.length);

      const charIds = new Set(level.characters.map((c) => c.id));
      expect(charIds.size).toBe(level.characters.length);

      // Verify adjacency symmetry and valid blockedBySeatId references
      const seatMap = new Map(level.seats.map((s) => [s.id, s]));
      for (const seat of level.seats) {
        for (const adjId of seat.adjacentSeatIds) {
          const neighbor = seatMap.get(adjId);
          expect(neighbor, `${level.id}: missing adjacent seat ${adjId}`).toBeDefined();
          expect(
            neighbor!.adjacentSeatIds.includes(seat.id),
            `${level.id}: asymmetric adjacency ${seat.id} -> ${adjId}`
          ).toBe(true);
        }
        if (seat.blockedBySeatId) {
          expect(
            seatMap.has(seat.blockedBySeatId),
            `${level.id}: missing blockedBySeatId ${seat.blockedBySeatId}`
          ).toBe(true);
        }
      }

      // Verify character targetIds exist in the same level
      for (const ch of level.characters) {
        for (const rule of ch.rules) {
          if (
            rule.type === 'sit_next_to' ||
            rule.type === 'same_table' ||
            rule.type === 'avoid_character'
          ) {
            expect(
              charIds.has(rule.targetId),
              `${level.id}: character ${ch.id} references unknown target ${rule.targetId}`
            ).toBe(true);
          }
        }
      }
    }
  });

  for (const level of LEVELS) {
    it(`Level ${level.index} (${level.title}) is mathematically solvable`, () => {
      const solution = solveLevel(level);
      expect(solution, `No valid solution found for ${level.title}!`).not.toBeNull();

      const evalResult = evaluateLevelState(level, solution!);
      expect(evalResult.seatedCount).toBe(level.characters.length);
      expect(evalResult.happyCount).toBe(level.characters.length);
      expect(evalResult.isComplete).toBe(true);

      // Verify smart hint produces a valid suggestion from empty board
      const hint = getSmartHint(level, {});
      expect(hint).not.toBeNull();
      expect(level.seats.some((s) => s.id === hint!.targetSeatId)).toBe(true);
      expect(level.characters.some((c) => c.id === hint!.characterId)).toBe(true);
    });
  }
});
