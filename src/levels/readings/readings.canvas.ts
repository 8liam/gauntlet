import { READINGS_CANVAS } from './readings.config';

function readToken(canvas: HTMLCanvasElement, token: string): string {
  return getComputedStyle(canvas).getPropertyValue(token).trim();
}

/** Resolves once both families are loaded, or straight away where the Font Loading API is missing. */
export async function loadReadingFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  await Promise.all([
    document.fonts.load(READINGS_CANVAS.valueFont),
    document.fonts.load(READINGS_CANVAS.uiFont),
  ]).catch(() => undefined);
}

/** Draws one value. Colours come from the current theme's tokens at draw time. */
export function drawReadingValue(canvas: HTMLCanvasElement, text: string): void {
  const context = canvas.getContext('2d');
  if (context === null) return;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = readToken(canvas, READINGS_CANVAS.background);
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = readToken(canvas, READINGS_CANVAS.ink);
  context.font = READINGS_CANVAS.valueFont;
  context.textBaseline = 'middle';
  context.fillText(text, READINGS_CANVAS.padding, canvas.height / 2);
}

/** Calls back when the theme changes, by system setting or by the manual toggle. Returns the cleanup. */
export function watchTheme(onChange: () => void): () => void {
  const query = window.matchMedia(READINGS_CANVAS.colorSchemeQuery);
  const observer = new MutationObserver(onChange);
  query.addEventListener('change', onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [READINGS_CANVAS.themeAttribute] });
  return () => {
    query.removeEventListener('change', onChange);
    observer.disconnect();
  };
}
