import type { FunctionComponent } from 'preact';
import { useId } from 'preact/hooks';
import { SKILL_IDS } from '../../lib/course/course.config';
import { SKILL_LABELS } from '../../lib/course/course.copy.config';
import { pointsAttribute, radarAxes, ringPoints } from '../../utils/radar-geometry/radar-geometry';
import { RADAR_CHART, RADAR_FRAME, RADAR_LABELS } from './radar-chart.config';
import type { RadarChartProps } from './radar-chart.types';
import './radar-chart.css';

const { classes } = RADAR_CHART;

export const RadarChart: FunctionComponent<RadarChartProps> = ({ scores, reveal }) => {
  const id = useId();
  const titleId = `${id}-title`;
  const descId = `${id}-desc`;
  const axes = radarAxes(RADAR_FRAME, SKILL_IDS.map(skill => scores[skill]), RADAR_LABELS);
  const description = SKILL_IDS.map(skill => `${SKILL_LABELS[skill]} ${scores[skill]}`).join(RADAR_CHART.descSeparator);
  const lastRing = RADAR_CHART.rings.length - 1;
  return (
    <figure class={classes.root}>
      <svg
        class={classes.svg} viewBox={RADAR_CHART.viewBox} role="img" aria-labelledby={`${titleId} ${descId}`}
        focusable="false"
      >
        <title id={titleId}>{RADAR_CHART.title}</title>
        <desc id={descId}>{description}</desc>
        {RADAR_CHART.rings.map((fraction, index) => (
          <polygon
            key={fraction} class={index === lastRing ? classes.ringOuter : classes.ring}
            points={pointsAttribute(ringPoints(RADAR_FRAME, SKILL_IDS.length, fraction))}
          />
        ))}
        {axes.map((axis, index) => (
          <line
            key={SKILL_IDS[index]} class={classes.spoke}
            x1={RADAR_FRAME.cx} y1={RADAR_FRAME.cy} x2={axis.end.x} y2={axis.end.y}
          />
        ))}
        <g class={reveal ? `${classes.shape} ${classes.reveal}` : classes.shape}>
          <polygon class={classes.area} points={pointsAttribute(axes.map(axis => axis.vertex))} />
          {axes.map((axis, index) => (
            <circle
              key={SKILL_IDS[index]} class={classes.vertex} cx={axis.vertex.x} cy={axis.vertex.y}
              r={RADAR_CHART.vertexRadius}
            />
          ))}
        </g>
        <g aria-hidden="true">
          {axes.map((axis, index) => {
            const skill = SKILL_IDS[index];
            if (skill === undefined) return null;
            return (
              <g key={skill}>
                <text class={classes.name} x={axis.label.x} y={axis.label.nameY} text-anchor={axis.label.anchor}>
                  {SKILL_LABELS[skill]}
                </text>
                <text class={classes.score} x={axis.label.x} y={axis.label.scoreY} text-anchor={axis.label.anchor}>
                  {scores[skill]}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
      <table class={classes.table}>
        <caption>{RADAR_CHART.tableCaption}</caption>
        <thead>
          <tr>{RADAR_CHART.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr>
        </thead>
        <tbody>
          {SKILL_IDS.map(skill => (
            <tr key={skill}>
              <th scope="row">{SKILL_LABELS[skill]}</th>
              <td>{scores[skill]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
};
