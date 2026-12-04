import type { ThemeChoice } from '../app-shell/app-shell.types';
import type { ThemeIcon } from './theme-toggle.types';

export const THEME_TOGGLE = {
  label: 'Theme: {theme}. Change theme',
  themeToken: '{theme}',
  names: { system: 'System', light: 'Light', dark: 'Dark' } satisfies Record<ThemeChoice, string>,
  icon: { size: 20, viewBox: '0 0 20 20', strokeWidth: 1.5 },
  icons: {
    system: { paths: ['M10 3.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13Z'], fill: 'M10 3.5a6.5 6.5 0 0 1 0 13Z' },
    light: {
      paths: [
        'M10 6.75a3.25 3.25 0 1 0 0 6.5a3.25 3.25 0 1 0 0-6.5Z',
        'M10 2v2', 'M10 16v2', 'M2 10h2', 'M16 10h2',
        'M4.34 4.34l1.42 1.42', 'M14.24 14.24l1.42 1.42', 'M4.34 15.66l1.42-1.42', 'M14.24 5.76l1.42-1.42',
      ],
    },
    dark: { paths: ['M15.5 12.4A6.5 6.5 0 0 1 7.6 4.5a6.5 6.5 0 1 0 7.9 7.9Z'] },
  } satisfies Record<ThemeChoice, ThemeIcon>,
  classes: {
    root: 'button button--secondary theme-toggle',
    icon: 'theme-toggle__icon',
    name: 'theme-toggle__name',
  },
} as const;
