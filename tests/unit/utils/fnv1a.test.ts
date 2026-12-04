import { describe, expect, it } from 'vitest';
import { fnv1aHex } from '../../../src/utils/fnv1a/fnv1a';

describe('fnv1aHex', () => {
  it.each([
    ['', '811c9dc5'],
    ['a', 'e40c292c'],
    ['foobar', 'bf9cf968'],
  ])('matches the published FNV-1a 32-bit vector for %j', (text, expected) => {
    expect(fnv1aHex(text)).toBe(expected);
  });

  it('hashes UTF-8 bytes, not UTF-16 units', () => {
    // Vector computed from the bytes c3 a9 with an independent implementation.
    expect(fnv1aHex('\u00e9')).toBe('1e9de8c1');
  });

  it('always returns 8 lowercase hex characters', () => {
    for (const text of ['x', 'hello', '0', '\u{1f600}']) {
      expect(fnv1aHex(text)).toMatch(/^[0-9a-f]{8}$/);
    }
  });
});
