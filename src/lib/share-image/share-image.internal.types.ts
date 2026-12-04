/** The slice of CanvasRenderingContext2D the share image uses. Tests pass a recording fake. */
export type ShareCanvasContext = Pick<
  CanvasRenderingContext2D,
  | 'fillStyle' | 'strokeStyle' | 'lineWidth' | 'lineJoin' | 'lineCap' | 'font' | 'textAlign' | 'textBaseline'
  | 'globalAlpha' | 'fillRect' | 'beginPath' | 'moveTo' | 'lineTo' | 'closePath' | 'arc' | 'fill' | 'stroke'
  | 'fillText' | 'measureText' | 'save' | 'restore' | 'clip'
>;

export interface ShareImageEnvironment {
  /** Host printed in the footer strip. Empty when unknown. */
  readonly host: string;
}

export type FontLoader = (font: string) => Promise<unknown>;

export interface TextStyle {
  readonly family: 'ui' | 'mono';
  readonly weight: number;
  readonly size: number;
}
