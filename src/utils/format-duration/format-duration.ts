import {
  DECIMAL_SEPARATOR, MS_PER_TENTH, PAD_CHAR, PAD_WIDTH, TENTHS_PER_HOUR, TENTHS_PER_MINUTE,
  TENTHS_PER_SECOND, UNIT_SEPARATOR,
} from './format-duration.config';
import type { FormatDuration } from './format-duration.types';

const pad = (value: number): string => String(value).padStart(PAD_WIDTH, PAD_CHAR);

/** Negative and non-finite input is shown as zero. Output is m:ss.t, or h:mm:ss.t from one hour. */
export const formatDuration: FormatDuration = ms => {
  const totalTenths = Number.isFinite(ms) && ms > 0 ? Math.round(ms / MS_PER_TENTH) : 0;
  const hours = Math.floor(totalTenths / TENTHS_PER_HOUR);
  const minutes = Math.floor((totalTenths % TENTHS_PER_HOUR) / TENTHS_PER_MINUTE);
  const seconds = Math.floor((totalTenths % TENTHS_PER_MINUTE) / TENTHS_PER_SECOND);
  const tenths = totalTenths % TENTHS_PER_SECOND;
  const secondsPart = `${pad(seconds)}${DECIMAL_SEPARATOR}${tenths}`;
  return hours > 0
    ? `${hours}${UNIT_SEPARATOR}${pad(minutes)}${UNIT_SEPARATOR}${secondsPart}`
    : `${minutes}${UNIT_SEPARATOR}${secondsPart}`;
};
