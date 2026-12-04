export const SCRIPTED_FLAG = {
  className: 'scripted-flag',
  noteClassName: 'scripted-flag__note',
  flagged: 'Scripted input: yes, {untrusted} of {actions} input events ({percent}%)',
  clear: 'Scripted input: no, {untrusted} of {actions}',
  note:
    'This counts browser events marked untrusted. It does not change any score. Input sent through the browser debugging protocol counts as trusted.',
  tokens: { untrusted: '{untrusted}', actions: '{actions}', percent: '{percent}' },
  percentDigits: 1,
  percentScale: 100,
} as const;
