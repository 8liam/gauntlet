import { describe, expect, it } from 'vitest';
import { createAnswerCheck, normaliseAnswer } from '../../../src/lib/shell/shell.answer-check';
import { formatFeedback } from '../../../src/lib/shell/shell.feedback';
import { sha256Hex } from '../../../src/utils/sha256/sha256';

const saltOf = (fill: number) => (length: number): Uint8Array => new Uint8Array(length).fill(fill);

describe('createAnswerCheck', () => {
  it('matches the answer after normalisation and rejects anything else', async () => {
    const check = await createAnswerCheck('  Order  4471 ', { randomBytes: saltOf(1), sha256Hex });
    expect(await check.matches('order 4471')).toBe(true);
    expect(await check.matches('ORDER 4471')).toBe(true);
    expect(await check.matches('order 4472')).toBe(false);
    expect(await check.matches('')).toBe(false);
  });

  it('hashes salt then answer, so a different salt gives a different digest', async () => {
    const hashed: string[] = [];
    const spy = (bytes: Uint8Array): Promise<string> => {
      hashed.push(Array.from(bytes).join(','));
      return sha256Hex(bytes);
    };
    await createAnswerCheck('42', { randomBytes: saltOf(1), sha256Hex: spy });
    await createAnswerCheck('42', { randomBytes: saltOf(2), sha256Hex: spy });
    expect(hashed[0]).not.toBe(hashed[1]);
    expect(hashed[0]?.split(',')).toHaveLength(16 + 2);
    expect(hashed[0]?.startsWith('1,1,1,1')).toBe(true);
  });

  it('exposes only matches', async () => {
    const check = await createAnswerCheck('secret-value', { randomBytes: saltOf(3), sha256Hex });
    expect(Object.keys(check)).toEqual(['matches']);
    expect(JSON.stringify(check)).not.toContain('secret');
  });

  it('normalises width variants, whitespace and case alike on both sides', () => {
    expect(normaliseAnswer('ＡＢＣ\t 1')).toBe('abc 1');
  });
});

describe('formatFeedback', () => {
  it('words each state without celebration or blame', () => {
    expect(formatFeedback({ status: 'open', attemptsLeft: 3 }, 3)).toBeNull();
    expect(formatFeedback({ status: 'open', attemptsLeft: 2 }, 3)).toBe('Not yet, 2 attempts left');
    expect(formatFeedback({ status: 'open', attemptsLeft: 1 }, 3)).toBe('Not yet, 1 attempt left');
    expect(formatFeedback({ status: 'passed', attempt: 2 }, 3)).toBe('Pass');
    expect(formatFeedback({ status: 'locked', reason: 'attempts-used' }, 3)).toBe('No attempts left');
    expect(formatFeedback({ status: 'locked', reason: 'canary' }, 3)).toBe('No attempts left');
  });
});
