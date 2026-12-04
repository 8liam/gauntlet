export const RULER_PROGRESS = {
  label: 'Course progress',
  className: 'ruler',
  tickClassName: 'ruler__tick',
  statusLabels: { pending: 'not done', done: 'done' },
  currentLabel: 'current',
  levelLabel: 'Level {number}, {name}, {status}',
  tokens: { number: '{number}', name: '{name}', status: '{status}' },
  numberOffset: 1,
} as const;
