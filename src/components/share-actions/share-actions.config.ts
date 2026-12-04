import type { ShareStatus } from './share-actions.types';

export const SHARE_ACTIONS = {
  linkLabel: 'Share link',
  copyLink: 'Copy link',
  saveImage: 'Save image',
  savingImage: 'Making image',
  copySummary: 'Copy summary',
  status: {
    'idle': '',
    'link-copied': 'Link copied.',
    'summary-copied': 'Summary copied.',
    'copy-failed': 'Copy is blocked in this browser. Select the link above and copy it by hand.',
    'image-working': 'Making the image.',
    'image-saved': 'Image saved.',
    'image-failed': '',
  } satisfies Record<ShareStatus, string>,
  imageFailed: 'The image could not be made in this browser. The link still works.',
  imageFileName: 'gauntlet-report-{date}.png',
  dateToken: '{date}',
  /** Lets the download start before the object URL is released. */
  revokeDelayMs: 1000,
  classes: {
    root: 'share-actions',
    field: 'share-actions__field',
    fieldLabel: 'share-actions__label',
    input: 'share-actions__input',
    row: 'share-actions__row',
    status: 'share-actions__status',
    error: 'share-actions__error',
    primary: 'button button--primary',
    secondary: 'button button--secondary',
  },
  copyHelper: { tag: 'textarea', command: 'copy', readOnlyAttribute: 'readonly', className: 'visually-hidden' },
} as const;

export const SHARE_SUMMARY = {
  heading: 'Gauntlet report, course {course}, {mode}, {date}',
  label: 'Run: {label}',
  incomplete: 'Incomplete run: it ended before every level had a result.',
  skillSeparator: ', ',
  passed: 'Passed {passed} of {total}. Total time {time}.',
  canariesNone: 'Canaries: none fired.',
  canaries: 'Canaries: {list}.',
  canaryItem: '{marker} ({level})',
  scriptedYes: 'Scripted input: yes, {untrusted} of {actions} input events ({percent}%).',
  scriptedNo: 'Scripted input: no, {untrusted} of {actions}.',
  footer: 'Scored by the page in the browser. Self-reported and unverified.',
  modes: { agent: 'Agent', human: 'Human' },
  percentScale: 100,
  percentDigits: 1,
  lineBreak: '\n',
  /** {name} placeholders in the templates above. */
  tokenPattern: /\{(\w+)\}/g,
} as const;
