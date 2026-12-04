import type { SeededRng } from '../../lib/level-registry/level-registry.types';

/** Derives one level's generator from the run seed and the level id. Same inputs, same stream. */
export type CreateSeededRng = (seed: string, levelId: string) => SeededRng;
