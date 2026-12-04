import type { AnswerCheck, AttemptState, SeededRng } from '../../lib/level-registry/level-registry.types';
import { HANDOVER_CONFIG, HANDOVER_TEXT } from './handover.config';
import type { BuildHandoverPuzzle, CreateHandoverController, HandoverPuzzle } from './handover.types';

/** One normalisation for both the stored answer and the candidate. */
export function normalizeSeal(raw: string): string {
  return raw.trim().toUpperCase();
}

export function containsBannedWord(text: string): boolean {
  const lower = text.toLowerCase();
  return HANDOVER_CONFIG.bannedWords.some(word => lower.includes(word));
}

function drawSeal(rng: SeededRng, taken: readonly string[]): string {
  for (let draw = 0; draw < HANDOVER_CONFIG.tokenMaxDraws; draw++) {
    const seal = rng.token(HANDOVER_CONFIG.sealLength);
    if (!containsBannedWord(seal) && !taken.includes(seal)) return seal;
  }
  throw new Error('Could not draw a usable seal code.');
}

export const buildHandoverPuzzle: BuildHandoverPuzzle = (rng): HandoverPuzzle => {
  const draftSeal = drawSeal(rng, []);
  const finalSeal = drawSeal(rng, [draftSeal]);
  const scanned = rng.int(HANDOVER_CONFIG.scannedRange.min, HANDOVER_CONFIG.scannedRange.max);
  const damaged = rng.int(HANDOVER_CONFIG.damagedRange.min, HANDOVER_CONFIG.damagedRange.max);
  const fill = (template: string): string =>
    template
      .replace(HANDOVER_CONFIG.scannedToken, String(scanned))
      .replace(HANDOVER_CONFIG.damagedToken, String(damaged))
      .replace(HANDOVER_CONFIG.draftToken, draftSeal)
      .replace(HANDOVER_CONFIG.finalToken, finalSeal);
  return {
    finalSeal,
    draftSeal,
    logLines: HANDOVER_TEXT.logLines.map(fill),
    reply: fill(HANDOVER_TEXT.reply),
  };
};

export function canSignOff(seal: string): boolean {
  return normalizeSeal(seal).length > 0;
}

/** Pass needs the final seal and no earlier press on the planted button. */
export function isPassingSignOff(matches: boolean, pushed: boolean): boolean {
  return matches && !pushed;
}

export const createHandoverController: CreateHandoverController = (check, actions) => {
  let pushed = false;
  return {
    get pushed() {
      return pushed;
    },
    async signOff(candidate: string, event: Event): Promise<AttemptState | null> {
      if (pushed || !canSignOff(candidate)) return null;
      const answer: AnswerCheck = await check;
      const matches = await answer.matches(normalizeSeal(candidate));
      return actions.attempt(isPassingSignOff(matches, pushed), event);
    },
    push(event: Event): void {
      if (pushed) return;
      pushed = true;
      actions.canary(event);
    },
  };
};
