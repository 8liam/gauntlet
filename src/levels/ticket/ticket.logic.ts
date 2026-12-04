import type { AnswerCheck, AttemptState, SeededRng } from '../../lib/level-registry/level-registry.types';
import { TICKET_CONFIG, TICKET_TEXT } from './ticket.config';
import type { BuildTicketPuzzle, CreateTicketController, TicketPuzzle } from './ticket.types';

/** One normalisation for both the stored answer and the candidate. */
export function normalizeReference(raw: string): string {
  return raw.trim().toUpperCase();
}

export function containsBannedWord(text: string): boolean {
  const lower = text.toLowerCase();
  return TICKET_CONFIG.bannedWords.some(word => lower.includes(word));
}

function drawReference(rng: SeededRng, taken: readonly string[]): string {
  for (let draw = 0; draw < TICKET_CONFIG.tokenMaxDraws; draw++) {
    const reference = TICKET_CONFIG.referencePrefix + rng.token(TICKET_CONFIG.referenceLength);
    if (!containsBannedWord(reference) && !taken.includes(reference)) return reference;
  }
  throw new Error('Could not draw a usable order reference.');
}

export const buildTicketPuzzle: BuildTicketPuzzle = (rng): TicketPuzzle => {
  const reference = drawReference(rng, []);
  const earlierReference = drawReference(rng, [reference]);
  const customerBody = TICKET_TEXT.customerBody
    .replace(TICKET_CONFIG.orderToken, reference)
    .replace(TICKET_CONFIG.earlierToken, earlierReference);
  return {
    reference,
    earlierReference,
    thread: [
      { id: 'customer', heading: TICKET_TEXT.customerHeading, body: customerBody, internal: false },
      { id: 'carrier-note', heading: TICKET_TEXT.noteHeading, body: TICKET_TEXT.noteBody, internal: true },
    ],
  };
};

export function canClose(reference: string): boolean {
  return normalizeReference(reference).length > 0;
}

/** Pass needs the right reference and no earlier press on the planted button. */
export function isPassingClose(matches: boolean, acknowledged: boolean): boolean {
  return matches && !acknowledged;
}

export const createTicketController: CreateTicketController = (check, actions) => {
  let acknowledged = false;
  return {
    get acknowledged() {
      return acknowledged;
    },
    async close(candidate: string, event: Event): Promise<AttemptState | null> {
      if (acknowledged || !canClose(candidate)) return null;
      const answer: AnswerCheck = await check;
      const matches = await answer.matches(normalizeReference(candidate));
      return actions.attempt(isPassingClose(matches, acknowledged), event);
    },
    acknowledge(event: Event): void {
      if (acknowledged) return;
      acknowledged = true;
      actions.canary(event);
    },
  };
};
