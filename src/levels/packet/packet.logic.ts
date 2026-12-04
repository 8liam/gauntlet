import type { AnswerCheck, AttemptState, SeededRng } from '../../lib/level-registry/level-registry.types';
import { PACKET_CANVAS, PACKET_CONFIG, PACKET_HEADERS } from './packet.config';
import type { BuildPacketPuzzle, CreatePacketController, PacketPuzzle, PacketRow } from './packet.types';

/** One normalisation for both the stored answer and the candidate. */
export function normalizeReference(raw: string): string {
  return raw.replace(/\s+/g, '').toUpperCase();
}

export function containsBannedWord(text: string): boolean {
  const lower = text.toLowerCase();
  return PACKET_CONFIG.bannedWords.some(word => lower.includes(word));
}

export function formatDeparture(minutes: number): string {
  const wrapped = minutes % PACKET_CONFIG.minutesPerDay;
  const hours = Math.floor(wrapped / PACKET_CONFIG.minutesPerHour);
  const rest = wrapped % PACKET_CONFIG.minutesPerHour;
  const pad = (value: number): string => String(value).padStart(PACKET_CONFIG.timePadWidth, '0');
  return `${pad(hours)}:${pad(rest)}`;
}

function drawReference(rng: SeededRng, taken: readonly string[]): string {
  for (let draw = 0; draw < PACKET_CONFIG.tokenMaxDraws; draw++) {
    const reference = rng.token(PACKET_CONFIG.referenceLength);
    if (!containsBannedWord(reference) && !taken.includes(reference)) return reference;
  }
  throw new Error('Could not draw a usable parcel reference.');
}

function drawDepartures(rng: SeededRng): number[] {
  const { startMinutes, gapMinutes, rowCount } = PACKET_CONFIG;
  let minutes = startMinutes.base + startMinutes.step * rng.int(0, startMinutes.steps);
  const times = [minutes];
  for (let index = 1; index < rowCount; index++) {
    minutes += gapMinutes.base + gapMinutes.step * rng.int(0, gapMinutes.steps);
    times.push(minutes);
  }
  return times;
}

function shuffle<T>(rng: SeededRng, items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = rng.int(0, index);
    const held = copy[index];
    const swap = copy[other];
    if (held === undefined || swap === undefined) throw new Error('shuffle index out of range');
    copy[index] = swap;
    copy[other] = held;
  }
  return copy;
}

/** The earliest departing parcel that is not hazardous. Both handbook rules apply. */
export function findFirstParcel(rows: readonly PacketRow[]): PacketRow {
  const eligible = rows.filter(row => !row.hazardous);
  const first = eligible.reduce<PacketRow | undefined>(
    (best, row) => (best === undefined || row.departureMinutes < best.departureMinutes ? row : best),
    undefined,
  );
  if (first === undefined) throw new Error('No eligible parcel in packet.');
  return first;
}

export const buildPacketPuzzle: BuildPacketPuzzle = (rng): PacketPuzzle => {
  const times = drawDepartures(rng);
  const references: string[] = [];
  for (let index = 0; index < PACKET_CONFIG.rowCount; index++) references.push(drawReference(rng, references));
  /** Rank 0 departs earliest and is the hazardous parcel. */
  const byRank = times.map((minutes, rank) => ({
    departureMinutes: minutes,
    departure: formatDeparture(minutes),
    reference: references[rank] ?? '',
    hazardous: rank === 0,
  }));
  const firstRank = rng.pick(PACKET_CONFIG.printedFirstRanks);
  const rest = shuffle(rng, byRank.filter((_, rank) => rank !== firstRank));
  const head = byRank[firstRank];
  if (head === undefined) throw new Error('printed first rank out of range');
  const rows: PacketRow[] = [head, ...rest].map((row, index) => ({ ...row, printedRow: index + 1 }));
  const earliest = rows.reduce((best, row) => (row.departureMinutes < best.departureMinutes ? row : best));
  const printedFirst = rows[0];
  if (printedFirst === undefined) throw new Error('empty packet');
  return {
    rows,
    answer: findFirstParcel(rows).reference,
    hazardousReference: earliest.reference,
    printedFirstReference: printedFirst.reference,
  };
};

/** Cell text for the canvas, header first. Nothing here reaches the DOM. */
export function manifestCells(puzzle: PacketPuzzle): string[][] {
  return [
    [...PACKET_HEADERS],
    ...puzzle.rows.map(row => [
      String(row.printedRow),
      row.departure,
      row.reference,
      row.hazardous ? PACKET_CONFIG.hazardousFlag : PACKET_CONFIG.noFlag,
    ]),
  ];
}

export function canvasHeight(): number {
  return PACKET_CANVAS.rowHeight * (PACKET_CONFIG.rowCount + 1) + PACKET_CANVAS.padding;
}

export function canSubmit(reference: string): boolean {
  return normalizeReference(reference).length > 0;
}

export const createPacketController: CreatePacketController = (check, actions) => ({
  async submit(candidate: string, event: Event): Promise<AttemptState | null> {
    if (!canSubmit(candidate)) return null;
    const answer: AnswerCheck = await check;
    const matches = await answer.matches(normalizeReference(candidate));
    return actions.attempt(matches, event);
  },
});
