import { describe, expect, it } from 'vitest';
import { sha256Hex } from '../../../src/utils/sha256/sha256';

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
