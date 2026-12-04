import { describe, expect, it } from 'vitest';
import { MODALITIES, MODES, OUTCOMES } from '../../../src/lib/course/course.config';
import {
  MODALITY_CODES, MODE_CODES, OUTCOME_CODES, REPORT_HASH_MAX_CHARS, REPORT_JSON_MAX_BYTES,
} from '../../../src/lib/report-hash/report-hash.config';

describe('report hash config', () => {
  it('freezes the wire code tables, append only', () => {
    expect(OUTCOME_CODES).toEqual(['not-attempted', 'pass', 'fail', 'canary', 'skipped']);
    expect(MODE_CODES).toEqual(['agent', 'human']);
    expect(MODALITY_CODES).toEqual(['none', 'pointer', 'keyboard', 'mixed']);
  });

  it('keeps wire codes in step with the course enums', () => {
    expect([...OUTCOME_CODES]).toEqual([...OUTCOMES]);
    expect([...MODE_CODES]).toEqual([...MODES]);
    expect([...MODALITY_CODES]).toEqual([...MODALITIES]);
  });

  it('keeps the JSON limit under the hash limit', () => {
    expect(REPORT_JSON_MAX_BYTES).toBeLessThan(REPORT_HASH_MAX_CHARS);
  });
});
