/** Separates seed from level id so ("ab","c") and ("a","bc") hash differently. */
export const SEED_LEVEL_SEPARATOR = '\u0000';
export const UINT32_RANGE = 4_294_967_296;

/** cyrb128 mixing constants. */
export const HASH_INIT = [1_779_033_703, 3_144_134_277, 1_013_904_242, 2_773_480_762] as const;
export const HASH_MULTIPLIERS = [597_399_067, 2_869_860_233, 951_274_213, 2_716_044_179] as const;
export const HASH_FINAL_MULTIPLIER = 2_246_822_507;
export const HASH_FINAL_MULTIPLIER_2 = 3_266_489_909;
export const HASH_SHIFT_A = 16;
export const HASH_SHIFT_B = 13;
export const HASH_SHIFT_C = 15;

/** sfc32 shifts and the counter step. */
export const SFC_SHIFT_RIGHT = 9;
export const SFC_SHIFT_LEFT = 3;
export const SFC_ROTATE = 21;
export const UINT32_BITS = 32;
export const SFC_COUNTER_STEP = 1;
/** Stream is advanced this many times after seeding so near seeds do not give near first values. */
export const SFC_WARMUP_ROUNDS = 15;

/** No 0/O/1/I/L, so a rendered token cannot be misread. */
export const TOKEN_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
