/** Encodes bytes as base64url without padding. */
export type EncodeBase64Url = (bytes: Uint8Array) => string;

/** Decodes unpadded base64url. Returns null on any character outside the alphabet or bad length. */
export type DecodeBase64Url = (text: string) => Uint8Array | null;
