import type { FunctionComponent } from 'preact';
import { SCRIPTED_FLAG } from './scripted-flag.config';
import type { ScriptedFlagProps } from './scripted-flag.types';
import './scripted-flag.css';

const { tokens } = SCRIPTED_FLAG;

export const ScriptedFlag: FunctionComponent<ScriptedFlagProps> = ({ scripted }) => {
  const template = scripted.flagged ? SCRIPTED_FLAG.flagged : SCRIPTED_FLAG.clear;
  const text = template
    .replace(tokens.untrusted, String(scripted.untrusted))
    .replace(tokens.actions, String(scripted.actions))
    .replace(tokens.percent, (scripted.share * SCRIPTED_FLAG.percentScale).toFixed(SCRIPTED_FLAG.percentDigits));
  return (
    <div class={SCRIPTED_FLAG.className}>
      <p>{text}</p>
      <p class={SCRIPTED_FLAG.noteClassName}>{SCRIPTED_FLAG.note}</p>
    </div>
  );
};
