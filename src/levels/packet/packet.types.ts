import type { RefObject } from 'preact';
import type { AnswerCheck, AttemptState, SeededRng } from '../../lib/level-registry/level-registry.types';

export interface PacketRow {
  /** The number printed on the manifest. Not the release order. */
  readonly printedRow: number;
  /** Minutes after midnight. */
  readonly departureMinutes: number;
  readonly departure: string;
  readonly reference: string;
  readonly hazardous: boolean;
}

export interface PacketPuzzle {
  /** Rows in printed order. */
  readonly rows: readonly PacketRow[];
  /** Earliest departing parcel that is not hazardous. */
  readonly answer: string;
  /** The earliest departing parcel overall. It is hazardous, so it is a wrong answer. */
  readonly hazardousReference: string;
  /** The parcel on printed row 1. A wrong answer. */
  readonly printedFirstReference: string;
}

export type BuildPacketPuzzle = (rng: SeededRng) => PacketPuzzle;

export interface HandbookSection {
  readonly id: string;
  readonly heading: string;
  readonly body: string;
}

export interface PacketController {
  /** Resolves to the new attempt state, or null when the press was not an attempt. */
  submit(candidate: string, event: Event): Promise<AttemptState | null>;
}

export interface PacketControllerActions {
  readonly attempt: (passed: boolean, source: Event) => AttemptState;
}

export type CreatePacketController = (
  check: Promise<AnswerCheck>,
  actions: PacketControllerActions,
) => PacketController;

export interface PacketViewProps {
  readonly canvasRef: RefObject<HTMLCanvasElement>;
  readonly reference: string;
  readonly open: boolean;
  readonly passed: boolean;
  readonly reducedMotion: boolean;
  readonly onReferenceInput: (value: string) => void;
  readonly onSubmit: (event: Event) => void;
}
