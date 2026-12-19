import { describe, expect, it } from 'vitest';
import { MoveHistory } from '../src/game/history';

describe('MoveHistory undo stack', () => {
  it('pushes immutable snapshots and restores previous states cleanly', () => {
    const history = new MoveHistory(3);
    expect(history.canUndo()).toBe(false);
    expect(history.undo()).toBeNull();

    const s1 = { '1A': 'pip' };
    history.push(s1);
    s1['1A'] = 'mutated'; // Ensure internal snapshot is decoupled

    history.push({ '1A': 'pip', '1B': 'milo' });
    expect(history.length).toBe(2);
    expect(history.canUndo()).toBe(true);

    expect(history.undo()).toEqual({ '1A': 'pip', '1B': 'milo' });
    expect(history.undo()).toEqual({ '1A': 'pip' });
    expect(history.canUndo()).toBe(false);
  });

  it('caps stack size and clears completely', () => {
    const history = new MoveHistory(2);
    history.push({ '1A': 'a' });
    history.push({ '1A': 'b' });
    history.push({ '1A': 'c' });

    expect(history.length).toBe(2);
    expect(history.undo()).toEqual({ '1A': 'c' });
    expect(history.undo()).toEqual({ '1A': 'b' });
    expect(history.undo()).toBeNull();

    history.push({ '1A': 'x' });
    history.clear();
    expect(history.canUndo()).toBe(false);
  });
});
