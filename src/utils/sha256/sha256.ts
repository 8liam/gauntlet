import {
  BIG_SIGMA_0, BIG_SIGMA_1, BITS_PER_BYTE, BLOCK_BYTES, HEX_BYTE_WIDTH, HEX_PAD_CHAR, HEX_RADIX, INITIAL_HASH,
  LENGTH_BYTES, PAD_MARKER_BYTE, ROUND_CONSTANTS, SCHEDULE_WORDS, SHA256_ALGORITHM, SMALL_SIGMA_0, SMALL_SIGMA_1,
  WORD_BITS, WORD_BYTES, WORD_HEX_WIDTH, WORD_MODULUS,
} from './sha256.config';
import type { Sha256Hex } from './sha256.types';

const rotateRight = (value: number, amount: number): number => (value >>> amount) | (value << (WORD_BITS - amount));

const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes, byte => byte.toString(HEX_RADIX).padStart(HEX_BYTE_WIDTH, HEX_PAD_CHAR)).join('');

/** Message plus the 0x80 marker, zero fill and the 64-bit big-endian bit length, as whole 64-byte blocks. */
function padMessage(bytes: Uint8Array): Uint8Array {
  const withMarker = bytes.length + 1;
  const total = Math.ceil((withMarker + LENGTH_BYTES) / BLOCK_BYTES) * BLOCK_BYTES;
  const padded = new Uint8Array(total);
  padded.set(bytes);
  padded[bytes.length] = PAD_MARKER_BYTE;
  const view = new DataView(padded.buffer);
  const bitLength = bytes.length * BITS_PER_BYTE;
  view.setUint32(total - LENGTH_BYTES, Math.floor(bitLength / WORD_MODULUS));
  view.setUint32(total - WORD_BYTES, bitLength % WORD_MODULUS);
  return padded;
}

/** Pure JS SHA-256, for pages served over plain http where crypto.subtle does not exist. */
export function sha256HexFallback(bytes: Uint8Array): string {
  const padded = padMessage(bytes);
  const view = new DataView(padded.buffer);
  const hash = Uint32Array.from(INITIAL_HASH);
  const schedule = new Uint32Array(SCHEDULE_WORDS);
  const [s0a, s0b, s0c] = SMALL_SIGMA_0;
  const [s1a, s1b, s1c] = SMALL_SIGMA_1;
  const [b0a, b0b, b0c] = BIG_SIGMA_0;
  const [b1a, b1b, b1c] = BIG_SIGMA_1;

  for (let offset = 0; offset < padded.length; offset += BLOCK_BYTES) {
    for (let index = 0; index < SCHEDULE_WORDS; index += 1) {
      if (index < BLOCK_BYTES / WORD_BYTES) {
        schedule[index] = view.getUint32(offset + index * WORD_BYTES);
      } else {
        const w15 = schedule[index - 15] ?? 0;
        const w2 = schedule[index - 2] ?? 0;
        const small0 = rotateRight(w15, s0a) ^ rotateRight(w15, s0b) ^ (w15 >>> s0c);
        const small1 = rotateRight(w2, s1a) ^ rotateRight(w2, s1b) ^ (w2 >>> s1c);
        schedule[index] = (schedule[index - 16] ?? 0) + small0 + (schedule[index - 7] ?? 0) + small1;
      }
    }
    let [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0] = hash;
    for (let index = 0; index < SCHEDULE_WORDS; index += 1) {
      const big1 = rotateRight(e, b1a) ^ rotateRight(e, b1b) ^ rotateRight(e, b1c);
      const choose = (e & f) ^ (~e & g);
      const temp1 = (h + big1 + choose + (ROUND_CONSTANTS[index] ?? 0) + (schedule[index] ?? 0)) >>> 0;
      const big0 = rotateRight(a, b0a) ^ rotateRight(a, b0b) ^ rotateRight(a, b0c);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (big0 + majority) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    [a, b, c, d, e, f, g, h].forEach((word, index) => {
      hash[index] = (hash[index] ?? 0) + word;
    });
  }
  return Array.from(hash, word => word.toString(HEX_RADIX).padStart(WORD_HEX_WIDTH, HEX_PAD_CHAR)).join('');
}

/** Insecure contexts, such as plain http on a tailnet, have no crypto.subtle. */
const readCrypto = (): Partial<Crypto> | undefined => globalThis.crypto;
const hasSubtle = (): boolean => readCrypto()?.subtle !== undefined;

export const sha256Hex: Sha256Hex = async bytes => {
  if (!hasSubtle()) return sha256HexFallback(bytes);
  // Copy so the digest input is a plain ArrayBuffer view, whatever buffer the caller holds.
  const digest = await crypto.subtle.digest(SHA256_ALGORITHM, new Uint8Array(bytes));
  return toHex(new Uint8Array(digest));
};
