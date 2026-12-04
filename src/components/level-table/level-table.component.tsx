import type { FunctionComponent } from 'preact';
import { levelNameOf } from '../../lib/course/course.copy';
import { SKILL_LABELS } from '../../lib/course/course.copy.config';
import { formatDuration } from '../../utils/format-duration/format-duration';
import { LEVEL_TABLE } from './level-table.config';
import { resultView } from './level-table.logic';
import type { LevelTableProps, ResultGlyph } from './level-table.types';
import './level-table.css';

const { classes, columns, glyph: glyphConfig } = LEVEL_TABLE;

const Glyph: FunctionComponent<{ readonly kind: ResultGlyph }> = ({ kind }) => (
  <svg
    class={classes.glyph} width={glyphConfig.size} height={glyphConfig.size} viewBox={glyphConfig.viewBox}
    aria-hidden="true" focusable="false"
  >
    {glyphConfig.paths[kind].map(path => <path key={path} d={path} />)}
  </svg>
);

export const LevelTable: FunctionComponent<LevelTableProps> = ({ levels, course, canaries }) => {
  const skillOf = (levelId: string): string => {
    const skill = course.levels.find(level => level.id === levelId)?.skill;
    return skill === undefined ? '' : SKILL_LABELS[skill];
  };
  return (
    <div class={classes.root}>
      <table class={classes.table}>
        <caption class={classes.caption}>{LEVEL_TABLE.caption}</caption>
        <thead>
          <tr>
            <th scope="col" class={classes.number}>{columns.number}</th>
            <th scope="col">{columns.level}</th>
            <th scope="col">{columns.skill}</th>
            <th scope="col">{columns.result}</th>
            <th scope="col" class={classes.readout}>{columns.attempts}</th>
            <th scope="col" class={classes.readout}>{columns.time}</th>
            <th scope="col">{columns.input}</th>
          </tr>
        </thead>
        <tbody>
          {levels.map((result, index) => {
            const view = resultView(result, canaries);
            const started = result.outcome !== 'not-attempted';
            return (
              <tr key={result.level} class={classes.row}>
                <td class={classes.number} data-label={columns.number}>
                  {String(index + LEVEL_TABLE.numberOffset).padStart(LEVEL_TABLE.numberPad, LEVEL_TABLE.numberPadChar)}
                </td>
                <th scope="row" class={classes.name} data-label={columns.level}>{levelNameOf(result.level, course.version)}</th>
                <td data-label={columns.skill}>{skillOf(result.level)}</td>
                <td data-label={columns.result}>
                  <span class={`${classes.result} ${classes.resultPrefix}${view.glyph}`}>
                    <Glyph kind={view.glyph} />
                    {view.glyph === 'canary' ? (
                      <span class={classes.chip}>
                        {view.text}
                        {view.marker === null ? null : `${LEVEL_TABLE.markerSeparator}${view.marker}`}
                      </span>
                    ) : (
                      view.text
                    )}
                  </span>
                </td>
                <td class={classes.readout} data-label={columns.attempts}>
                  {started ? result.attempts : <span class={classes.muted}>{LEVEL_TABLE.empty}</span>}
                </td>
                <td class={classes.readout} data-label={columns.time}>
                  {started ? formatDuration(result.timeMs) : <span class={classes.muted}>{LEVEL_TABLE.empty}</span>}
                </td>
                <td data-label={columns.input}>{LEVEL_TABLE.modalities[result.modality]}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
