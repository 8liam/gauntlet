import type { DecodeError } from '../../lib/report-hash/report-hash.types';

export const REPORT_ROUTE = {
  noRun: 'No run in this tab yet.',
  startLabel: 'Start the gauntlet',
  scoringLabel: 'Open the scoring page',
  runAgainLabel: 'Run again',
  saveLogLabel: 'Save event log',
  logFileName: 'gauntlet-run-log.json',
  logMimeType: 'application/json',
  checksumBanner: 'This link was edited after it was made. Showing it as is.',
  retiredBanner: 'Course {course} is retired. Scores use its own rules.',
  courseToken: '{course}',
  damaged: 'This report link is damaged and cannot be read.',
  tooLong: 'This report link is longer than any real report and was not read.',
  newerCodec: 'This report was made by a newer version of Gauntlet.',
  scoringHref: '#/scoring',
  decodeMessages: {
    'not-a-report': 'damaged',
    'too-long': 'tooLong',
    'bad-encoding': 'damaged',
    'bad-json': 'damaged',
    'unknown-codec': 'newerCodec',
    'invalid-payload': 'damaged',
  } satisfies Record<DecodeError, 'damaged' | 'tooLong' | 'newerCodec'>,
  noLabel: '',
  hashSeparator: '#',
} as const;
