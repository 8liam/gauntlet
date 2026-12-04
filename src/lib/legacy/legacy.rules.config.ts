/** Spike logs carry no input device detail, so every adapted level reports this modality. */
export const LEGACY_MODALITY = 'none' as const;
/** Spike runs were driven by agents. */
export const LEGACY_MODE = 'agent' as const;
export const LEGACY_HASH_PREFIX = '#';
/** Navigation event that moves between levels. popstate repeats it, pageshow only opens the page. */
export const LEGACY_LEVEL_CHANGE_EVENT = 'hashchange';
export const LEGACY_FIRST_LEVEL_INDEX = 0;
export const MS_ZERO = 0;
