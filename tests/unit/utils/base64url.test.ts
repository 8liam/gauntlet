import { describe, expect, it } from 'vitest';
import { decodeBase64Url, encodeBase64Url } from '../../../src/utils/base64url/base64url';

const bytesOf = (text: string): Uint8Array => new TextEncoder().encode(text);

describe('base64url', () => {
  it.each([
    ['', ''],
    ['f', 'Zg'],
    ['fo', 'Zm8'],
    ['foo', 'Zm9v'],
    ['foob', 'Zm9vYg'],
    ['fooba', 'Zm9vYmE'],
    ['foobar', 'Zm9vYmFy'],
  ])('matches the RFC 4648 vector for %j', (plain, encoded) => {
    expect(encodeBase64Url(bytesOf(plain))).toBe(encoded);
    expect(decodeBase64Url(encoded)).toEqual(bytesOf(plain));
  });

  it('uses the url alphabet and no padding', () => {
    expect(encodeBase64Url(new Uint8Array([0xfb, 0xff]))).toBe('-_8');
    expect(decodeBase64Url('-_8')).toEqual(new Uint8Array([0xfb, 0xff]));
  });

  it('round trips every byte value', () => {
    const all = Uint8Array.from({ length: 256 }, (_, index) => index);
    expect(decodeBase64Url(encodeBase64Url(all))).toEqual(all);
  });

  it.each([
    ['standard alphabet plus', 'ab+/'],
    ['padding', 'Zg=='],
    ['whitespace', 'Zm 9v'],
    ['length 1 mod 4', 'Zm9vY'],
    ['non-canonical trailing bits', 'Zh'],
    ['non-ascii', 'Zm9é'],
  ])('returns null for %s', (_name, text) => {
    expect(decodeBase64Url(text)).toBeNull();
  });
});
