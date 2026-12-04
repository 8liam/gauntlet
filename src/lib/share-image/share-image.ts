import { SHARE_IMAGE_HEIGHT, SHARE_IMAGE_MIME, SHARE_IMAGE_WIDTH } from './share-image.config';
import { drawShareImage } from './share-image.draw';
import { documentFontLoader, waitForFonts } from './share-image.fonts';
import { SHARE_IMAGE_ERRORS } from './share-image.errors.config';
import type { RenderShareImage } from './share-image.types';

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob === null) reject(new Error(SHARE_IMAGE_ERRORS.encode));
      else resolve(blob);
    }, SHARE_IMAGE_MIME);
  });
}

/** Draws the card on an offscreen canvas at exactly 1200 by 630 and encodes it as PNG. Fetches nothing. */
export const renderShareImage: RenderShareImage = async (summary, score) => {
  await waitForFonts(documentFontLoader());
  const canvas = document.createElement('canvas');
  canvas.width = SHARE_IMAGE_WIDTH;
  canvas.height = SHARE_IMAGE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error(SHARE_IMAGE_ERRORS.context);
  drawShareImage(ctx, summary, score, { host: window.location.host });
  return canvasToBlob(canvas);
};
