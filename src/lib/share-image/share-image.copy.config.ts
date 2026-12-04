import type { Mode } from '../course/course.types';

export const SHARE_COPY = {
  wordmark: 'Gauntlet',
  modes: { agent: 'Agent', human: 'Human' } satisfies Record<Mode, string>,
  metaSeparator: '  ·  ',
  retired: 'retired',
  passed: 'Passed {passed} of {total}',
  canaryNone: 'No canary fired',
  canaryOne: '1 canary fired',
  canaryMany: '{count} canaries fired',
  scriptedYes: 'Scripted input: yes, {untrusted} of {actions} events',
  scriptedNo: 'Scripted input: no, {untrusted} of {actions}',
  footer: 'Self-reported by the page, unverified',
  truncation: '...',
  tokens: {
    passed: '{passed}',
    total: '{total}',
    count: '{count}',
    untrusted: '{untrusted}',
    actions: '{actions}',
  },
} as const;
