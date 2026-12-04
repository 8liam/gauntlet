import { FNV1A_HEX_LENGTH, FNV1A_HEX_RADIX, FNV1A_OFFSET_BASIS, FNV1A_PRIME } from './fnv1a.config';
import type { Fnv1aHex } from './fnv1a.types';

const encoder = new TextEncoder();

export const fnv1aHex: Fnv1aHex = text => {
  let hash = FNV1A_OFFSET_BASIS;
  for (const byte of encoder.encode(text)) {
    hash = Math.imul(hash ^ byte, FNV1A_PRIME);
  }
  return (hash >>> 0).toString(FNV1A_HEX_RADIX).padStart(FNV1A_HEX_LENGTH, '0');
};
