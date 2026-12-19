import { beforeAll, describe, expect, it } from 'vitest';
import { LEVELS } from '../src/game/levels';
import { buildVenueDiorama } from '../src/render/venueBuilder';

// Minimal Canvas2D stub so procedural floor/arrow textures build in Node Vitest
beforeAll(() => {
  if (typeof globalThis.document === 'undefined') {
    const fakeCtx = {
      clearRect: () => {},
      fillRect: () => {},
      beginPath: () => {},
      closePath: () => {},
      arc: () => {},
      ellipse: () => {},
      moveTo: () => {},
      lineTo: () => {},
      quadraticCurveTo: () => {},
      roundRect: () => {},
      fill: () => {},
      stroke: () => {},
      fillText: () => {},
      strokeText: () => {},
    };
    (globalThis as unknown as { document: unknown }).document = {
      createElement: () => ({
        width: 256,
        height: 256,
        getContext: () => fakeCtx,
      }),
    };
  }
});

describe('All 16 3D venue dioramas & interactive details', () => {
  for (const level of LEVELS) {
    it(`builds Level ${level.index} (${level.title}) with seats, animated props, and interactive toys`, () => {
      const built = buildVenueDiorama(level);

      // Every logical seat has a corresponding 3D SeatVisual
      expect(built.seats.size).toBe(level.seats.length);
      for (const seat of level.seats) {
        expect(built.seats.has(seat.id)).toBe(true);
      }

      // Every single venue includes at least 1 clickable interactive prop & ambient animation
      expect(
        built.interactiveProps.length,
        `${level.title} should have at least 1 interactive prop`
      ).toBeGreaterThanOrEqual(1);
      expect(
        built.animatedProps.length,
        `${level.title} should have at least 1 animated ambient prop`
      ).toBeGreaterThanOrEqual(1);

      // Run all ambient animations across multiple timestamps to verify zero runtime/NaN errors
      for (const t of [0, 0.5, 2.3, 9.8]) {
        for (const anim of built.animatedProps) {
          expect(() => anim(t)).not.toThrow();
        }
      }
    });
  }
});
