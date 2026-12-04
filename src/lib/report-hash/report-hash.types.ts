import type { z } from 'zod';
import type { DecodeErrorSchema, ReportPayloadV1Schema } from './report-hash.schema';
import type { RunSummary } from '../scoring/scoring.types';

export type ReportPayloadV1 = z.infer<typeof ReportPayloadV1Schema>;
export type DecodeError = z.infer<typeof DecodeErrorSchema>;

export type DecodeResult =
  | { readonly ok: true; readonly summary: RunSummary; readonly checksumValid: boolean }
  | { readonly ok: false; readonly error: DecodeError };

export type EncodeReport = (summary: RunSummary) => string;
export type DecodeReport = (hash: string) => DecodeResult;
