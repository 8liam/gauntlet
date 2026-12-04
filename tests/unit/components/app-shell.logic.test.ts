import { describe, expect, it } from 'vitest';
import { APP_SHELL } from '../../../src/components/app-shell/app-shell.config';
import { documentTitleOf } from '../../../src/components/app-shell/app-shell.logic';

describe('documentTitleOf', () => {
  it('names a level by number and display name', () => {
    expect(documentTitleOf({ name: 'level', levelId: 'packet' })).toBe('Level 8: Release packet | Gauntlet');
  });

  it('uses the fixed title for every other route', () => {
    expect(documentTitleOf({ name: 'start' })).toBe(APP_SHELL.documentTitles.start);
    expect(documentTitleOf({ name: 'unknown', hash: '#/nope' })).toBe(APP_SHELL.documentTitles.unknown);
  });
});
