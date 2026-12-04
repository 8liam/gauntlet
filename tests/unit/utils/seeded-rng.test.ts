import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../../src/utils/seeded-rng/seeded-rng';
import { TOKEN_ALPHABET } from '../../../src/utils/seeded-rng/seeded-rng.config';

const SEED = 'A'.repeat(43);
const stream = (seed: string, level: string, count: number): number[] => {
  const rng = createSeededRng(seed, level);
  return Array.from({ length: count }, () => rng.next());
};

describe('createSeededRng', () => {
  it('is deterministic for the same seed and level', () => {
    expect(stream(SEED, 'gauge', 50)).toEqual(stream(SEED, 'gauge', 50));
  });

  it('has a pinned first stream, so a change to the algorithm fails loudly', () => {
    const rng = createSeededRng(SEED, 'gauge');
    expect([rng.next(), rng.next(), rng.next()]).toMatchInlineSnapshot(`
      [
        0.4489681888371706,
        0.5065290681086481,
        0.3382560333702713,
      ]
    `);
  });

  it('gives different streams per level and per seed', () => {
    expect(stream(SEED, 'gauge', 8)).not.toEqual(stream(SEED, 'trace', 8));
    expect(stream(SEED, 'gauge', 8)).not.toEqual(stream('B'.repeat(43), 'gauge', 8));
  });

  it('does not collide when seed and level split the same text differently', () => {
    expect(stream('ab', 'c', 4)).not.toEqual(stream('a', 'bc', 4));
  });

  it('is independent of how many draws other levels made', () => {
    const first = createSeededRng(SEED, 'seal');
    const noise = createSeededRng(SEED, 'gate');
    for (let index = 0; index < 100; index += 1) noise.next();
    const second = createSeededRng(SEED, 'seal');
    expect([first.next(), first.next()]).toEqual([second.next(), second.next()]);
  });

  it('next stays in [0, 1) and is roughly uniform', () => {
    const values = stream(SEED, 'gauge', 20_000);
    expect(values.every(value => value >= 0 && value < 1)).toBe(true);
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
    expect(mean).toBeGreaterThan(0.48);
    expect(mean).toBeLessThan(0.52);
  });

  describe('int', () => {
    it('stays inside inclusive bounds and reaches both ends', () => {
      const rng = createSeededRng(SEED, 'gauge');
      const seen = new Set<number>();
      for (let index = 0; index < 500; index += 1) seen.add(rng.int(3, 6));
      expect([...seen].sort()).toEqual([3, 4, 5, 6]);
    });

    it('handles a single value and negative ranges', () => {
      const rng = createSeededRng(SEED, 'gauge');
      expect(rng.int(7, 7)).toBe(7);
      for (let index = 0; index < 100; index += 1) {
        const value = rng.int(-5, -2);
        expect(value).toBeGreaterThanOrEqual(-5);
        expect(value).toBeLessThanOrEqual(-2);
      }
    });

    it('rejects reversed bounds and non-integers', () => {
      const rng = createSeededRng(SEED, 'gauge');
      expect(() => rng.int(5, 4)).toThrow(RangeError);
      expect(() => rng.int(0.5, 2)).toThrow(RangeError);
      expect(() => rng.int(0, Number.NaN)).toThrow(RangeError);
    });
  });

  describe('pick', () => {
    it('returns members and covers all of them', () => {
      const rng = createSeededRng(SEED, 'gauge');
      const items = ['a', 'b', 'c'] as const;
      const seen = new Set<string>();
      for (let index = 0; index < 200; index += 1) seen.add(rng.pick(items));
      expect([...seen].sort()).toEqual(['a', 'b', 'c']);
    });

    it('can return undefined when the array holds it, and throws on empty', () => {
      const rng = createSeededRng(SEED, 'gauge');
      const items: readonly (string | undefined)[] = [undefined];
      expect(rng.pick(items)).toBeUndefined();
      expect(() => rng.pick([])).toThrow(RangeError);
    });
  });

  describe('token', () => {
    it('has the requested length and only unambiguous characters', () => {
      const rng = createSeededRng(SEED, 'gauge');
      for (const length of [0, 1, 8, 64]) {
        const token = rng.token(length);
        expect(token).toHaveLength(length);
        for (const char of token) expect(TOKEN_ALPHABET).toContain(char);
      }
      expect(TOKEN_ALPHABET).not.toMatch(/[01OIL]/);
    });

    it('is deterministic and rejects bad lengths', () => {
      expect(createSeededRng(SEED, 'gauge').token(12)).toBe(createSeededRng(SEED, 'gauge').token(12));
      const rng = createSeededRng(SEED, 'gauge');
      expect(() => rng.token(-1)).toThrow(RangeError);
      expect(() => rng.token(1.5)).toThrow(RangeError);
    });
  });
});
