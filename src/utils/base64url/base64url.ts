import {
  BASE64_GROUP_SIZE, BASE64_IMPOSSIBLE_REMAINDER, BASE64_PADDING, BASE64_STANDARD_PLUS,
  BASE64_STANDARD_SLASH, BASE64URL_ALPHABET, BASE64URL_PLUS, BASE64URL_SLASH,
} from './base64url.config';
import type { DecodeBase64Url, EncodeBase64Url } from './base64url.types';

export const encodeBase64Url: EncodeBase64Url = bytes => {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replaceAll(BASE64_STANDARD_PLUS, BASE64URL_PLUS)
    .replaceAll(BASE64_STANDARD_SLASH, BASE64URL_SLASH)
    .replaceAll(BASE64_PADDING, '');
};

export const decodeBase64Url: DecodeBase64Url = text => {
  if (!BASE64URL_ALPHABET.test(text) || text.length % BASE64_GROUP_SIZE === BASE64_IMPOSSIBLE_REMAINDER) {
    return null;
  }
  const padded = text
    .replaceAll(BASE64URL_PLUS, BASE64_STANDARD_PLUS)
    .replaceAll(BASE64URL_SLASH, BASE64_STANDARD_SLASH)
    .padEnd(Math.ceil(text.length / BASE64_GROUP_SIZE) * BASE64_GROUP_SIZE, BASE64_PADDING);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  // Reject non-canonical trailing bits so one byte string has one text form.
  return encodeBase64Url(bytes) === text ? bytes : null;
};
