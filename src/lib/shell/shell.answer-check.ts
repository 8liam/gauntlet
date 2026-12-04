import { ANSWER_NORMAL_FORM, ANSWER_SALT_BYTES, ANSWER_WHITESPACE, ANSWER_WHITESPACE_REPLACEMENT } from './shell.config';
import type { AnswerCheck } from '../level-registry/level-registry.types';
import type { AnswerCheckDeps } from './shell.types';

const encoder = new TextEncoder();

/** trim, NFKC, collapse runs of whitespace, lower case. Applied to the answer and to every candidate. */
export function normaliseAnswer(text: string): string {
  return text
    .normalize(ANSWER_NORMAL_FORM)
    .replace(ANSWER_WHITESPACE, ANSWER_WHITESPACE_REPLACEMENT)
    .trim()
    .toLowerCase();
}

/** The salted digest of a normalised text. */
async function digestOf(salt: Uint8Array, text: string, sha256Hex: AnswerCheckDeps['sha256Hex']): Promise<string> {
  const body = encoder.encode(normaliseAnswer(text));
  const bytes = new Uint8Array(salt.length + body.length);
  bytes.set(salt);
  bytes.set(body, salt.length);
  return sha256Hex(bytes);
}

/** Keeps only a random salt and the digest. The plain answer is not reachable from the returned object. */
export async function createAnswerCheck(answer: string, deps: AnswerCheckDeps): Promise<AnswerCheck> {
  const salt = deps.randomBytes(ANSWER_SALT_BYTES);
  const expected = await digestOf(salt, answer, deps.sha256Hex);
  return {
    matches: async candidate => (await digestOf(salt, candidate, deps.sha256Hex)) === expected,
  };
}
