import { describe, expect, it } from 'vitest';
import { formatDuration } from '../../../src/utils/format-duration/format-duration';

describe('formatDuration', () => {
  it.each([
    [83_400, '1:23.4'],
    [0, '0:00.0'],
    [100, '0:00.1'],
    [5_200, '0:05.2'],
    [59_900, '0:59.9'],
    [60_000, '1:00.0'],
    [600_000, '10:00.0'],
    [3_599_900, '59:59.9'],
    [3_600_000, '1:00:00.0'],
    [3_723_400, '1:02:03.4'],
  ])('formats %d ms as %s', (ms, expected) => {
    expect(formatDuration(ms)).toBe(expected);
  });

  it('rounds to the nearest tenth of a second', () => {
    expect(formatDuration(149)).toBe('0:00.1');
    expect(formatDuration(150)).toBe('0:00.2');
    expect(formatDuration(59_960)).toBe('1:00.0');
  });

  it('shows negative and non-finite input as zero', () => {
    for (const ms of [-1, -83_400, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(formatDuration(ms)).toBe('0:00.0');
    }
  });
});
