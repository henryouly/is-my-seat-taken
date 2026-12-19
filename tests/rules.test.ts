import { describe, expect, it } from 'vitest';
import { evaluateLevelState } from '../src/game/rules';
import { LevelDef } from '../src/game/types';

function createMiniLevel(): LevelDef {
  return {
    id: 'test-mini',
    index: 0,
    title: 'Mini Test',
    subtitle: 'Unit test venue',
    venue: 'bus',
    parMoves: 3,
    hintNote: '',
    seats: [
      {
        id: 'S1',
        label: 'S1',
        x: 0,
        z: 0,
        rotationY: 0,
        tableGroup: 't1',
        tags: ['window', 'front_row', 'extra_legroom', 'forward_facing'],
        adjacentSeatIds: ['S2'],
      },
      {
        id: 'S2',
        label: 'S2',
        x: 1,
        z: 0,
        rotationY: 0,
        tableGroup: 't1',
        tags: ['aisle', 'front_row'],
        adjacentSeatIds: ['S1'],
      },
      {
        id: 'S3',
        label: 'S3',
        x: 0,
        z: 1,
        rotationY: 0,
        tableGroup: 't2',
        tags: ['window', 'back_row'],
        adjacentSeatIds: [],
        blockedBySeatId: 'S1',
      },
    ],
    characters: [
      {
        id: 'hat',
        name: 'Hattie',
        shape: 'square',
        color: '#000',
        accentColor: '#fff',
        bio: '',
        traits: ['tall_hat', 'perfume'],
        rules: [{ type: 'seat_tag', tag: 'front_row', label: 'Front' }],
      },
      {
        id: 'viewer',
        name: 'Viewer',
        shape: 'circle',
        color: '#000',
        accentColor: '#fff',
        bio: '',
        traits: ['chatty'],
        rules: [
          { type: 'not_blocked', label: 'Clear view' },
          { type: 'avoid_trait', trait: 'perfume', label: 'No perfume' },
          { type: 'no_neighbors', label: 'Space' },
        ],
      },
      {
        id: 'buddy',
        name: 'Buddy',
        shape: 'triangle',
        color: '#000',
        accentColor: '#fff',
        bio: '',
        traits: [],
        rules: [
          { type: 'sit_next_to', targetId: 'hat', label: 'Next to Hattie' },
          { type: 'same_table', targetId: 'hat', label: 'Same table as Hattie' },
        ],
      },
    ],
  };
}

describe('Puzzle rule evaluator', () => {
  it('flags tall_hat sightline blocking when seated directly behind', () => {
    const level = createMiniLevel();
    const res = evaluateLevelState(level, { S1: 'hat', S2: 'buddy', S3: 'viewer' });
    expect(res.characters['viewer'].isHappy).toBe(false);
    expect(res.characters['viewer'].rules[0].satisfied).toBe(false);
    expect(res.characters['viewer'].conflictSeatIds).toContain('S1');
    expect(res.isComplete).toBe(false);
  });

  it('passes when tall_hat is not directly ahead and social/table rules match', () => {
    const level = createMiniLevel();
    const res = evaluateLevelState(level, { S2: 'hat', S1: 'buddy', S3: 'viewer' });
    expect(res.characters['hat'].isHappy).toBe(true);
    expect(res.characters['buddy'].isHappy).toBe(true);
    expect(res.characters['viewer'].isHappy).toBe(true);
    expect(res.isComplete).toBe(true);
  });

  it('fails no_neighbors and avoid_trait when perfume neighbor sits adjacent', () => {
    const level = createMiniLevel();
    const res = evaluateLevelState(level, { S1: 'hat', S2: 'viewer', S3: 'buddy' });
    expect(res.characters['viewer'].rules[1].satisfied).toBe(false); // avoid_trait perfume
    expect(res.characters['viewer'].rules[2].satisfied).toBe(false); // no_neighbors
    expect(res.characters['buddy'].rules[0].satisfied).toBe(false); // sit_next_to
    expect(res.characters['buddy'].rules[1].satisfied).toBe(false); // same_table
  });

  it('does not mark level complete until every character is seated', () => {
    const level = createMiniLevel();
    const res = evaluateLevelState(level, { S2: 'hat', S1: 'buddy' });
    expect(res.seatedCount).toBe(2);
    expect(res.happyCount).toBe(2);
    expect(res.isComplete).toBe(false);
  });
});
