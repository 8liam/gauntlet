/** SHA-256 of the bytes, as 64 lowercase hex characters. */
export type Sha256Hex = (bytes: Uint8Array) => Promise<string>;
