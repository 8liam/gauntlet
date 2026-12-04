import type { FontLoader } from './share-image.internal.types';
import { SHARE_FONT_PROBES, SHARE_LAYOUT } from './share-image.layout.config';

/**
 * Waits for both families so canvas text uses them. Fonts are same-origin files, so this adds no third-party
 * request. Resolves anyway after the timeout, or at once when the Font Loading API is missing.
 */
export async function waitForFonts(
  load: FontLoader | null, timeoutMs: number = SHARE_LAYOUT.fontTimeoutMs,
): Promise<void> {
  if (load === null) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<void>(resolve => { timer = setTimeout(resolve, timeoutMs); });
  const loads = Promise.all(SHARE_FONT_PROBES.map(probe => load(probe))).then(() => undefined, () => undefined);
  try {
    await Promise.race([loads, deadline]);
  } finally {
    clearTimeout(timer);
  }
}

/** The page's font loader, or null outside a browser with the Font Loading API. */
export function documentFontLoader(): FontLoader | null {
  if (typeof document === 'undefined' || !('fonts' in document)) return null;
  const fonts = document.fonts;
  return font => fonts.load(font);
}
