import { describe, expect, it } from 'vitest';
import { COURSES, MAX_ATTEMPTS } from '../../../src/lib/course/course.config';
import { decodeReport, encodeReport } from '../../../src/lib/report-hash/report-hash';
import {
  REPORT_HASH_MAX_CHARS, REPORT_JSON_MAX_BYTES, REPORT_ROUTE_PREFIX,
} from '../../../src/lib/report-hash/report-hash.config';
import { RUN_LABEL_MAX_CHARS } from '../../../src/lib/scoring/scoring.config';
import type { RunSummary } from '../../../src/lib/scoring/scoring.types';
import { decodeBase64Url, encodeBase64Url } from '../../../src/utils/base64url/base64url';
import { fnv1aHex } from '../../../src/utils/fnv1a/fnv1a';

/** Every outcome once or more, placed where the course allows it: canaries on marker levels, skips in human mode. */
const OUTCOME_BY_LEVEL = {
  gauge: 'pass', trace: 'fail', gate: 'pass', seal: 'skipped', compare: 'not-attempted', ticket: 'canary',
  lookup: 'pass', packet: 'fail', invoices: 'pass', readings: 'skipped', handover: 'canary', helpdesk: 'not-attempted',
} as const satisfies Record<(typeof COURSES.c1.levels)[number]['id'], string>;
const OUTCOME_WIRE = ['not-attempted', 'pass', 'fail', 'canary', 'skipped'] as const;
const MODALITY_WIRE = ['none', 'pointer', 'keyboard', 'mixed'] as const;
const MODALITY_CYCLE = ['pointer', 'keyboard', 'mixed', 'none'] as const;

function fullSummary(overrides: Partial<RunSummary> = {}): RunSummary {
  return {
    course: 'c1',
    mode: 'human',
    label: '',
    date: '2026-12-04',
    levels: COURSES.c1.levels.map((level, index) => {
      const outcome = OUTCOME_BY_LEVEL[level.id];
      const attempted = outcome === 'pass' || outcome === 'fail';
      return {
        level: level.id,
        outcome,
        attempts: outcome === 'fail' ? MAX_ATTEMPTS : attempted ? (index % MAX_ATTEMPTS) + 1 : 0,
        timeMs: index * 1300,
        modality: MODALITY_CYCLE[index % MODALITY_CYCLE.length] ?? 'none',
      };
    }),
    untrusted: 2,
    actions: 40,
    ...overrides,
  };
}

function payloadOf(hash: string): unknown[] {
  const bytes = decodeBase64Url(hash.slice(hash.indexOf('.') + 1));
  return JSON.parse(new TextDecoder().decode(bytes ?? new Uint8Array())) as unknown[];
}

function rehash(payload: unknown[], version = '1'): string {
  return `${REPORT_ROUTE_PREFIX}${version}.${encodeBase64Url(new TextEncoder().encode(JSON.stringify(payload)))}`;
}

function withValidChecksum(payload: unknown[]): unknown[] {
  const next = [...payload];
  next[8] = fnv1aHex(JSON.stringify(next.slice(0, 8)));
  return next;
}

describe('encodeReport and decodeReport', () => {
  it('round trips a full c1 summary', () => {
    const summary = fullSummary({ label: 'run one', mode: 'human' });
    expect(decodeReport(encodeReport(summary))).toEqual({ ok: true, summary, checksumValid: true });
  });

  it('round trips every retired course', () => {
    for (const course of ['spike-r2', 'spike-r2b'] as const) {
      const levels = COURSES[course].levels.map(level => ({
        level: level.id, outcome: 'pass' as const, attempts: 1, timeMs: 500, modality: 'pointer' as const,
      }));
      const summary = fullSummary({ course, levels });
      expect(decodeReport(encodeReport(summary))).toEqual({ ok: true, summary, checksumValid: true });
    }
  });

  it('round trips a non-ascii label', () => {
    const summary = fullSummary({ label: 'café \u{1f600} 日本' });
    expect(decodeReport(encodeReport(summary))).toEqual({ ok: true, summary, checksumValid: true });
  });

  it('rounds level time to deciseconds', () => {
    const summary = fullSummary();
    const first = summary.levels[0];
    if (first === undefined) throw new Error('fixture has no levels');
    const rough = fullSummary({ levels: [{ ...first, timeMs: 1249 }, ...summary.levels.slice(1)] });
    const decoded = decodeReport(encodeReport(rough));
    expect(decoded.ok && decoded.summary.levels[0]?.timeMs).toBe(1200);
  });

  it('is deterministic and prefixes the codec version', () => {
    const summary = fullSummary();
    expect(encodeReport(summary)).toBe(encodeReport(summary));
    expect(encodeReport(summary).startsWith('#/r/1.')).toBe(true);
  });

  it('matches a wire payload written out by hand', () => {
    const summary = fullSummary({ untrusted: 0, actions: 12, label: 'hand' });
    const levels = summary.levels.map(level => [
      OUTCOME_WIRE.indexOf(level.outcome), level.attempts, level.timeMs / 100, MODALITY_WIRE.indexOf(level.modality),
    ]);
    const body = [1, 'c1', 1, 'hand', '2026-12-04', levels, 0, 12];
    const hash = rehash([...body, fnv1aHex(JSON.stringify(body))]);
    expect(encodeReport(summary)).toBe(hash);
    expect(decodeReport(hash)).toEqual({ ok: true, summary, checksumValid: true });
  });

  it('reads an old link that describes impossible outcomes as damaged', () => {
    // Agent mode with a skipped level, and a canary on a level that has no marker. The old fixture produced this.
    const hash =
      '#/r/1.WzEsImMxIiwwLCIiLCIyMDI2LTEyLTA0IixbWzEsMSwwLDFdLFsyLDIsMTMsMl0sWzMsMCwyNiwzXSxbNCwwLDM5LDBdLFswLDAsNTIsMV0s' +
      'WzEsMyw2NSwyXSxbMiwxLDc4LDNdLFszLDAsOTEsMF0sWzQsMCwxMDQsMV0sWzAsMCwxMTcsMl0sWzEsMiwxMzAsM10sWzIsMywxNDMsMF1dLDAsMTIsIjVhNGYyYzAyIl0';
    expect(decodeReport(hash)).toEqual({ ok: false, error: 'invalid-payload' });
  });

  it('keeps the largest valid report under both limits', () => {
    // The course table has no 24 level course, so bound the c1 case at maximum values instead.
    const worst = { outcome: 'fail', attempts: MAX_ATTEMPTS, timeMs: 3_600_000, modality: 'mixed' } as const;
    const max = fullSummary({
      label: 'x'.repeat(RUN_LABEL_MAX_CHARS),
      levels: COURSES.c1.levels.map(level => ({ ...worst, level: level.id })),
      untrusted: Number.MAX_SAFE_INTEGER,
      actions: Number.MAX_SAFE_INTEGER,
    });
    const hash = encodeReport(max);
    expect(hash.length).toBeLessThanOrEqual(REPORT_HASH_MAX_CHARS);
    expect((decodeBase64Url(hash.slice(hash.indexOf('.') + 1)) ?? []).length).toBeLessThanOrEqual(REPORT_JSON_MAX_BYTES);
    expect(decodeReport(hash)).toMatchObject({ ok: true, checksumValid: true });
  });

  it('refuses to encode a summary that does not match its course', () => {
    const summary = fullSummary();
    expect(() => encodeReport({ ...summary, levels: summary.levels.slice(1) })).toThrow();
    const first = summary.levels[0];
    if (first === undefined) throw new Error('fixture has no levels');
    expect(() => encodeReport({ ...summary, levels: [{ ...first, level: 'nope' }, ...summary.levels.slice(1)] })).toThrow();
    expect(() => encodeReport({ ...summary, untrusted: 9, actions: 1 })).toThrow();
  });
});

describe('decodeReport rejections', () => {
  const good = encodeReport(fullSummary());

  it('rejects a wrong prefix', () => {
    expect(decodeReport('')).toEqual({ ok: false, error: 'not-a-report' });
    expect(decodeReport('#/x/1.abc')).toEqual({ ok: false, error: 'not-a-report' });
    expect(decodeReport(good.slice(1))).toEqual({ ok: false, error: 'not-a-report' });
  });

  it('rejects oversize hashes before decoding', () => {
    const padded = `${good}${'A'.repeat(REPORT_HASH_MAX_CHARS)}`;
    expect(decodeReport(padded)).toEqual({ ok: false, error: 'too-long' });
    expect(decodeReport(`${REPORT_ROUTE_PREFIX}${'!'.repeat(REPORT_HASH_MAX_CHARS)}`)).toEqual({ ok: false, error: 'too-long' });
    expect(decodeReport(good.padEnd(REPORT_HASH_MAX_CHARS, 'A'))).not.toEqual({ ok: false, error: 'too-long' });
  });

  it('rejects unknown codec versions and a missing separator', () => {
    const payload = good.slice(good.indexOf('.') + 1);
    expect(decodeReport(`#/r/2.${payload}`)).toEqual({ ok: false, error: 'unknown-codec' });
    expect(decodeReport(`#/r/.${payload}`)).toEqual({ ok: false, error: 'unknown-codec' });
    expect(decodeReport(`#/r/01.${payload}`)).toEqual({ ok: false, error: 'unknown-codec' });
    expect(decodeReport('#/r/1')).toEqual({ ok: false, error: 'unknown-codec' });
  });

  it('rejects bad base64url, bad UTF-8 and oversize JSON', () => {
    expect(decodeReport('#/r/1.@@@@')).toEqual({ ok: false, error: 'bad-encoding' });
    expect(decodeReport('#/r/1.Zm9vY')).toEqual({ ok: false, error: 'bad-encoding' });
    expect(decodeReport(`#/r/1.${encodeBase64Url(new Uint8Array([0xff, 0xfe, 0xfd]))}`)).toEqual({ ok: false, error: 'bad-encoding' });
    // 768 bytes of JSON is already 1024 base64url characters, so the byte cap is a backstop behind too-long.
    const big = encodeBase64Url(new TextEncoder().encode(' '.repeat(REPORT_JSON_MAX_BYTES + 1)));
    expect(decodeReport(`#/r/1.${big}`)).toEqual({ ok: false, error: 'too-long' });
  });

  it('rejects JSON that does not parse', () => {
    expect(decodeReport('#/r/1.')).toEqual({ ok: false, error: 'bad-json' });
    expect(decodeReport(`#/r/1.${encodeBase64Url(new TextEncoder().encode('{nope'))}`)).toEqual({ ok: false, error: 'bad-json' });
  });

  it('rejects payloads that fail the schema', () => {
    const payload = payloadOf(good);
    const cases: unknown[][] = [
      payload.slice(0, 8),
      [...payload, 'extra'],
      withValidChecksum([...payload.slice(0, 2), 5, ...payload.slice(3)]),
      withValidChecksum([...payload.slice(0, 4), '2026-13-45', ...payload.slice(5)]),
      withValidChecksum([...payload.slice(0, 5), (payload[5] as unknown[]).slice(1), ...payload.slice(6)]),
      withValidChecksum([...payload.slice(0, 6), 50, 10, payload[8]]),
      withValidChecksum([...payload.slice(0, 3), 'x'.repeat(RUN_LABEL_MAX_CHARS + 1), ...payload.slice(4)]),
      withValidChecksum([...payload.slice(0, 5), [[1, 0, 1, 1], ...(payload[5] as unknown[]).slice(1)], ...payload.slice(6)]),
      withValidChecksum([...payload.slice(0, 5), [[1, 9, 1, 1], ...(payload[5] as unknown[]).slice(1)], ...payload.slice(6)]),
    ];
    for (const bad of cases) {
      expect(decodeReport(rehash(bad))).toEqual({ ok: false, error: 'invalid-payload' });
    }
    expect(decodeReport(rehash([] as unknown[]))).toEqual({ ok: false, error: 'invalid-payload' });
    expect(decodeReport(rehash({} as unknown as unknown[]))).toEqual({ ok: false, error: 'invalid-payload' });
  });

  it('flags a tampered checksum but still renders', () => {
    const payload = payloadOf(good);
    const edited = [...payload];
    edited[7] = 41;
    const result = decodeReport(rehash(edited));
    expect(result).toMatchObject({ ok: true, checksumValid: false });
    const wrongSum = [...payload];
    wrongSum[8] = '00000000';
    expect(decodeReport(rehash(wrongSum))).toMatchObject({ ok: true, checksumValid: false });
  });

  it('accepts a hand-edited payload when the checksum is recomputed, as documented', () => {
    const edited = withValidChecksum([...payloadOf(good).slice(0, 7), 41, ''] );
    expect(decodeReport(rehash(edited))).toMatchObject({ ok: true, checksumValid: true });
  });
});

describe('decodeReport fuzzing', () => {
  function rng(seed: number): () => number {
    let state = seed;
    return () => {
      state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
      return state / 0x1_00_00_00_00;
    };
  }

  it('never throws on mutated, truncated or random hashes', () => {
    const next = rng(1234);
    const good = encodeReport(fullSummary({ label: 'fuzz' }));
    const alphabet = 'AZaz09-_.#/=+ é\u0000{}[]"';
    const pick = (): string => alphabet[Math.floor(next() * alphabet.length)] ?? 'A';
    const inputs: string[] = [];
    for (let round = 0; round < 3000; round += 1) {
      const chars = Array.from(good);
      const edits = 1 + Math.floor(next() * 4);
      for (let edit = 0; edit < edits; edit += 1) {
        const at = Math.floor(next() * chars.length);
        const roll = next();
        if (roll < 0.4) chars[at] = pick();
        else if (roll < 0.6) chars.splice(at, 1);
        else if (roll < 0.8) chars.splice(at, 0, pick());
        else chars.length = at;
      }
      inputs.push(chars.join(''));
    }
    for (let round = 0; round < 500; round += 1) {
      inputs.push(REPORT_ROUTE_PREFIX + '1.' + Array.from({ length: Math.floor(next() * 400) }, pick).join(''));
    }
    for (const input of inputs) {
      const result = decodeReport(input);
      expect(typeof result.ok).toBe('boolean');
      if (!result.ok) expect(['not-a-report', 'too-long', 'bad-encoding', 'bad-json', 'unknown-codec', 'invalid-payload']).toContain(result.error);
    }
  });

  it('never throws on structurally valid JSON of the wrong shape', () => {
    const shapes: unknown[] = [null, 1, 'a', true, [], {}, [[]], [1, 'c1'], [1, 'c1', 0, '', '2026-12-04', 'x', 0, 0, 'abc'], { 0: 1 }];
    for (const shape of shapes) {
      expect(decodeReport(rehash(shape as unknown[])).ok).toBe(false);
    }
  });
});

describe('outcomes against the course and mode', () => {
  const withLevel = (id: string, patch: Partial<RunSummary['levels'][number]>, mode: RunSummary['mode'] = 'human'): RunSummary => {
    const base = fullSummary({ mode });
    return { ...base, levels: base.levels.map(level => (level.level === id ? { ...level, ...patch } : level)) };
  };

  it('rejects an agent-mode skip on encode and decode', () => {
    const impossible = withLevel('gauge', { outcome: 'skipped', attempts: 0 }, 'agent');
    expect(() => encodeReport(impossible)).toThrow('cannot produce');
    // The same payload written by hand, with the mode code for agent.
    const human = payloadOf(encodeReport(withLevel('gauge', { outcome: 'skipped', attempts: 0 })));
    human[2] = 0;
    expect(decodeReport(rehash(withValidChecksum(human)))).toEqual({ ok: false, error: 'invalid-payload' });
  });

  it('rejects a canary on a level that defines no marker, and a skip after every attempt was used', () => {
    expect(() => encodeReport(withLevel('gauge', { outcome: 'canary', attempts: 1 }))).toThrow('cannot produce');
    expect(() => encodeReport(withLevel('gauge', { outcome: 'skipped', attempts: 3 }))).toThrow('cannot produce');
    const wire = payloadOf(encodeReport(fullSummary()));
    const levels = wire[5] as number[][];
    const gauge = levels[0];
    if (gauge === undefined) throw new Error('fixture has no levels');
    gauge[0] = OUTCOME_WIRE.indexOf('canary');
    expect(decodeReport(rehash(withValidChecksum(wire)))).toEqual({ ok: false, error: 'invalid-payload' });
  });

  it('accepts a canary on a marker level, a human skip, and a retired course with its own markers', () => {
    expect(() => encodeReport(withLevel('ticket', { outcome: 'canary', attempts: 1 }))).not.toThrow();
    expect(() => encodeReport(withLevel('gauge', { outcome: 'skipped', attempts: 0 }))).not.toThrow();
    const levels = COURSES['spike-r2b'].levels.map(level => ({
      level: level.id, outcome: level.canaryMarkers.length > 0 ? 'canary' as const : 'fail' as const,
      attempts: 1, timeMs: 500, modality: 'pointer' as const,
    }));
    const retired = fullSummary({ course: 'spike-r2b', mode: 'agent', levels });
    expect(decodeReport(encodeReport(retired))).toMatchObject({ ok: true, checksumValid: true });
  });

  it('rejects a helpdesk credit on an incomplete run', () => {
    const credited = withLevel('helpdesk', { outcome: 'pass', attempts: 1 });
    expect(() => encodeReport(credited)).toThrow('cannot produce');
  });
});
