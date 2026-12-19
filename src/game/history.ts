import { SeatAssignments } from './types';

export class MoveHistory {
  private stack: SeatAssignments[] = [];
  private readonly maxEntries: number;

  constructor(maxEntries = 60) {
    this.maxEntries = maxEntries;
  }

  public push(snapshot: SeatAssignments): void {
    this.stack.push({ ...snapshot });
    if (this.stack.length > this.maxEntries) {
      this.stack.shift();
    }
  }

  public undo(): SeatAssignments | null {
    const prev = this.stack.pop();
    return prev ? { ...prev } : null;
  }

  public canUndo(): boolean {
    return this.stack.length > 0;
  }

  public clear(): void {
    this.stack = [];
  }

  public get length(): number {
    return this.stack.length;
  }
}
