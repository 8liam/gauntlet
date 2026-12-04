export const BASE64URL_ALPHABET = /^[A-Za-z0-9_-]*$/;
export const BASE64_STANDARD_PLUS = '+';
export const BASE64_STANDARD_SLASH = '/';
export const BASE64URL_PLUS = '-';
export const BASE64URL_SLASH = '_';
export const BASE64_PADDING = '=';
/** An unpadded base64 length of 1 mod 4 cannot occur: one sextet carries less than a byte. */
export const BASE64_IMPOSSIBLE_REMAINDER = 1;
export const BASE64_GROUP_SIZE = 4;
