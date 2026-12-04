/** Always the light theme, so a shared card looks the same everywhere. Values from docs/DESIGN.md. */
export const SHARE_PALETTE = {
  paper: '#F5F4EF',
  grid: '#15171A',
  ink: '#15171A',
  ink2: '#4A4E55',
  ink3: '#5F646C',
  rule: '#D8D5CC',
  controlEdge: '#8C887E',
  signal: '#B8400B',
  canary: '#F2C200',
  onCanary: '#15171A',
  surface: '#FFFFFF',
} as const;

export const SHARE_ALPHA = {
  gridMinor: 0.04,
  gridMajor: 0.08,
  area: 0.1,
  hatch: 0.14,
  opaque: 1,
} as const;
