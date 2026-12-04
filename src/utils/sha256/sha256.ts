import { HEX_BYTE_WIDTH, HEX_PAD_CHAR, HEX_RADIX, SHA256_ALGORITHM } from './sha256.config';
import type { Sha256Hex } from './sha256.types';

export const sha256Hex: Sha256Hex = async bytes => {
  // Copy so the digest input is a plain ArrayBuffer view, whatever buffer the caller holds.
  const digest = await crypto.subtle.digest(SHA256_ALGORITHM, new Uint8Array(bytes));
  return Array.from(new Uint8Array(digest), byte => byte.toString(HEX_RADIX).padStart(HEX_BYTE_WIDTH, HEX_PAD_CHAR)).join('');
};
