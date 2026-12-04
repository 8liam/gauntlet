import {
  HASH_FINAL_MULTIPLIER, HASH_FINAL_MULTIPLIER_2, HASH_INIT, HASH_MULTIPLIERS, HASH_SHIFT_A, HASH_SHIFT_B,
  HASH_SHIFT_C, SEED_LEVEL_SEPARATOR, SFC_COUNTER_STEP, SFC_ROTATE, SFC_SHIFT_LEFT, SFC_SHIFT_RIGHT,
  SFC_WARMUP_ROUNDS, TOKEN_ALPHABET, UINT32_BITS, UINT32_RANGE,
} from './seeded-rng.config';
import type { CreateSeededRng } from './seeded-rng.types';

type State = readonly [number, number, number, number];

/** cyrb128: four 32-bit words from a string. */
function hashToState(text: string): State {
  const [i0, i1, i2, i3] = HASH_INIT;
  const [m0, m1, m2, m3] = HASH_MULTIPLIERS;
  let h0: number = i0;
  let h1: number = i1;
  let h2: number = i2;
  let h3: number = i3;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    h0 = h1 ^ Math.imul(h0 ^ code, m0);
    h1 = h2 ^ Math.imul(h1 ^ code, m1);
    h2 = h3 ^ Math.imul(h2 ^ code, m2);
    h3 = h0 ^ Math.imul(h3 ^ code, m3);
  }
  h0 = Math.imul(h2 ^ (h0 >>> HASH_SHIFT_A), HASH_FINAL_MULTIPLIER);
  h1 = Math.imul(h3 ^ (h1 >>> HASH_SHIFT_B), HASH_FINAL_MULTIPLIER_2);
  h2 = Math.imul(h0 ^ (h2 >>> HASH_SHIFT_C), HASH_FINAL_MULTIPLIER);
  h3 = Math.imul(h1 ^ (h3 >>> HASH_SHIFT_A), HASH_FINAL_MULTIPLIER_2);
  return [(h0 ^ h1 ^ h2 ^ h3) >>> 0, (h1 ^ h0) >>> 0, (h2 ^ h0) >>> 0, (h3 ^ h0) >>> 0];
}

function assertInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value)) throw new RangeError(`${name} must be a safe integer, got ${value}`);
}

/** sfc32 seeded from a hash of the run seed and the level id. */
export const createSeededRng: CreateSeededRng = (seed, levelId) => {
  let [a, b, c, d] = hashToState(`${seed}${SEED_LEVEL_SEPARATOR}${levelId}`);

  const nextUint32 = (): number => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + SFC_COUNTER_STEP) | 0;
    a = b ^ (b >>> SFC_SHIFT_RIGHT);
    b = (c + (c << SFC_SHIFT_LEFT)) | 0;
    c = (((c << SFC_ROTATE) | (c >>> (UINT32_BITS - SFC_ROTATE))) + t) | 0;
    return t >>> 0;
  };

  for (let round = 0; round < SFC_WARMUP_ROUNDS; round += 1) nextUint32();

  const next = (): number => nextUint32() / UINT32_RANGE;

  const int = (minInclusive: number, maxInclusive: number): number => {
    assertInteger(minInclusive, 'minInclusive');
    assertInteger(maxInclusive, 'maxInclusive');
    if (minInclusive > maxInclusive) throw new RangeError(`min ${minInclusive} is above max ${maxInclusive}`);
    return minInclusive + Math.floor(next() * (maxInclusive - minInclusive + 1));
  };

  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) throw new RangeError('pick needs at least one item');
    // The index is in range, so the element exists. The cast only removes noUncheckedIndexedAccess's undefined.
    return items[int(0, items.length - 1)] as T;
  };

  const token = (length: number): string => {
    assertInteger(length, 'length');
    if (length < 0) throw new RangeError(`length must not be negative, got ${length}`);
    let out = '';
    for (let index = 0; index < length; index += 1) out += TOKEN_ALPHABET.charAt(int(0, TOKEN_ALPHABET.length - 1));
    return out;
  };

  return { next, int, pick, token };
};
