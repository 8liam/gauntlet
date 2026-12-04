import { afterEach, describe, expect, it, vi } from 'vitest';
import { sha256Hex, sha256HexFallback } from '../../../src/utils/sha256/sha256';

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

describe('sha256Hex', () => {
  it('matches the FIPS 180 vectors', async () => {
    expect(await sha256Hex(encode(''))).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(await sha256Hex(encode('abc'))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(await sha256Hex(encode('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'))).toBe(
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    );
  });

  it('returns 64 lowercase hex characters, zero padded', async () => {
    for (const text of ['a', 'b', 'gauntlet', '\u0000']) {
      expect(await sha256Hex(encode(text))).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('hashes only the visible window of a subarray', async () => {
    const backing = encode('xxabcxx');
    expect(await sha256Hex(backing.subarray(2, 5))).toBe(await sha256Hex(encode('abc')));
  });

  it('does not mutate its input', async () => {
    const bytes = encode('abc');
    await sha256Hex(bytes);
    expect(Array.from(bytes)).toEqual(Array.from(encode('abc')));
  });
});

const FIPS_VECTORS: readonly (readonly [string, string])[] = [
  ['', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
  ['abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
  [
    'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq',
    '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
  ],
  [
    'abcdefghbcdefghicdefghijdefghijkefghijklfghijklmghijklmnhijklmnoijklmnopjklmnopqklmnopqrlmnopqrsmnopqrstnopqrstu',
    'cf5b16a778af8380036ce59e7b0492370b249b11e8f07a51afac45037afee9d1',
  ],
];

describe('sha256HexFallback', () => {
  it('matches the FIPS 180 vectors, including the two-block message', () => {
    for (const [text, digest] of FIPS_VECTORS) {
      expect(sha256HexFallback(encode(text))).toBe(digest);
    }
  });

  it('hashes one million a characters', () => {
    expect(sha256HexFallback(encode('a'.repeat(1_000_000)))).toBe(
      'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0',
    );
  });

  it('pads correctly around the 55, 56 and 64 byte boundaries', async () => {
    for (const length of [54, 55, 56, 57, 63, 64, 65, 119, 120]) {
      const bytes = encode('x'.repeat(length));
      expect(sha256HexFallback(bytes)).toBe(await sha256Hex(bytes));
    }
  });
});

describe('sha256Hex without crypto.subtle', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('falls back to pure JS on an insecure context', async () => {
    vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto), subtle: undefined });
    for (const [text, digest] of FIPS_VECTORS) {
      expect(await sha256Hex(encode(text))).toBe(digest);
    }
  });
});
