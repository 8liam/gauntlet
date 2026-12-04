export const RULER_PROGRESS = {
  label: 'Course progress',
  className: 'ruler',
  tickClassName: 'ruler__tick',
  markClassName: 'ruler__mark',
  numeralClassName: 'ruler__numeral',
  statusLabels: { pending: 'not done', done: 'done' },
  currentLabel: 'current',
  levelLabel: 'Level {number}, {name}, {status}',
  tokens: { number: '{number}', name: '{name}', status: '{status}' },
  numberOffset: 1,
  /** Numerals are zero padded to two digits so the scale reads like a printed rule. */
  numeralDigits: 2,
  numeralPad: '0',
} as const;
