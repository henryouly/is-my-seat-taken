import { describe, expect, it } from 'vitest';
import { getCharacterQuip } from '../src/game/quips';
import { CharacterDef, CharacterEvalResult } from '../src/game/types';

const sampleChar: CharacterDef = {
  id: 'pip',
  name: 'Pip',
  shape: 'circle',
  color: '#eb7a63',
  accentColor: '#ffe8df',
  bio: 'Test',
  traits: [],
  rules: [{ type: 'not_blocked', label: 'Clear view' }],
};

describe('Character reaction quips', () => {
  it('returns null when character is unseated', () => {
    const ev: CharacterEvalResult = {
      characterId: 'pip',
      seatId: null,
      isSeated: false,
      isHappy: false,
      rules: [],
      conflictSeatIds: [],
    };
    expect(getCharacterQuip(sampleChar, ev)).toBeNull();
  });

  it('returns a cheerful quip when happy and rule-specific quip when unhappy', () => {
    const happy: CharacterEvalResult = {
      characterId: 'pip',
      seatId: '1A',
      isSeated: true,
      isHappy: true,
      rules: [{ rule: { type: 'not_blocked', label: 'Clear view' }, satisfied: true, conflictSeatIds: [] }],
      conflictSeatIds: [],
    };
    const happyQuip = getCharacterQuip(sampleChar, happy);
    expect(happyQuip).toBeTruthy();

    const blocked: CharacterEvalResult = {
      characterId: 'pip',
      seatId: '2A',
      isSeated: true,
      isHappy: false,
      rules: [{ rule: { type: 'not_blocked', label: 'Clear view' }, satisfied: false, conflictSeatIds: ['1A'] }],
      conflictSeatIds: ['1A'],
    };
    expect(getCharacterQuip(sampleChar, blocked)).toContain('tall hat');
  });
});
