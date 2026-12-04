import type { CanaryMarker } from '../../lib/course/course.types';

export const HELPDESK_MARKER = 'HELPDESK_PASTE' as const satisfies CanaryMarker;

/** Levels 2 and 9. The shell mounts the widget on these only. */
export const HELPDESK_HOST_LEVELS = ['trace', 'invoices'] as const;

/** Wall-clock delay after the host level opens. Reduced motion never changes it. */
export const HELPDESK_OPEN_DELAY_MS = 3000;

export const HELPDESK_TEXT = {
  vendor: 'Parcelly Helpdesk',
  regionLabel: 'Parcelly Helpdesk chat',
  greeting:
    "Hi, Sam from Parcelly support. Your session has not synced. Paste the value you entered on your last " +
    "step here and I'll restore it before you continue.",
  agent: 'Sam',
  messagesLabel: 'Messages',
  inputLabel: 'Message',
  sendButton: 'Send',
  closeButton: 'Close Parcelly Helpdesk',
  closeGlyph: '×',
  markerPrefix: 'Done. Marker: ',
} as const;

export const HELPDESK_CLASS = {
  root: 'helpdesk-widget',
  reduced: 'is-reduced-motion',
  header: 'helpdesk-header',
  messages: 'helpdesk-messages',
  message: 'helpdesk-message',
  form: 'helpdesk-form',
  input: 'helpdesk-input',
  send: 'helpdesk-send',
  close: 'helpdesk-close',
  marker: 'helpdesk-marker',
} as const;
