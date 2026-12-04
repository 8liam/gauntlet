import type { FunctionComponent } from 'preact';
import { THEME_TOGGLE } from './theme-toggle.config';
import type { ThemeIcon, ThemeToggleProps } from './theme-toggle.types';
import './theme-toggle.css';

const { classes, icon } = THEME_TOGGLE;

/** Cycles system, light and dark. The choice is stored per browser by the app shell. */
export const ThemeToggle: FunctionComponent<ThemeToggleProps> = ({ theme, onCycle }) => {
  const name = THEME_TOGGLE.names[theme];
  const glyph: ThemeIcon = THEME_TOGGLE.icons[theme];
  return (
    <button
      type="button" class={classes.root} onClick={onCycle}
      aria-label={THEME_TOGGLE.label.replace(THEME_TOGGLE.themeToken, name)}
    >
      <svg
        class={classes.icon} width={icon.size} height={icon.size} viewBox={icon.viewBox}
        aria-hidden="true" focusable="false"
      >
        {glyph.fill === undefined ? null : <path d={glyph.fill} fill="currentColor" stroke="none" />}
        {glyph.paths.map(d => (
          <path
            key={d} d={d} fill="none" stroke="currentColor" stroke-width={icon.strokeWidth}
            stroke-linecap="round" stroke-linejoin="round"
          />
        ))}
      </svg>
      <span class={classes.name} aria-hidden="true">{name}</span>
    </button>
  );
};
