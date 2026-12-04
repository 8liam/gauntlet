import type { FunctionComponent } from 'preact';
import { useState } from 'preact/hooks';
import { renderShareImage } from '../../lib/share-image/share-image';
import { EdgeState } from '../edge-state/edge-state.component';
import { copyText } from './share-actions.clipboard';
import { SHARE_ACTIONS } from './share-actions.config';
import { buildShareSummary } from './share-actions.summary';
import type { ShareActionsProps, ShareStatus } from './share-actions.types';
import './share-actions.css';

const { classes } = SHARE_ACTIONS;

function download(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  setTimeout(() => { URL.revokeObjectURL(url); }, SHARE_ACTIONS.revokeDelayMs);
}

export const ShareActions: FunctionComponent<ShareActionsProps> = ({
  summary, score, shareLink, notes = [], renderImage = renderShareImage,
}) => {
  const [status, setStatus] = useState<ShareStatus>('idle');

  const copy = async (text: string, done: ShareStatus): Promise<void> => {
    setStatus((await copyText(text)) ? done : 'copy-failed');
  };
  const copyLink = (): void => { void copy(shareLink, 'link-copied'); };
  const copySummary = (): void => { void copy(buildShareSummary(summary, score, shareLink, notes), 'summary-copied'); };
  const saveImage = async (): Promise<void> => {
    setStatus('image-working');
    try {
      const blob = await renderImage(summary, score);
      download(blob, SHARE_ACTIONS.imageFileName.replace(SHARE_ACTIONS.dateToken, summary.date));
      setStatus('image-saved');
    } catch {
      setStatus('image-failed');
    }
  };

  return (
    <div class={classes.root}>
      <label class={classes.field}>
        <span class={classes.fieldLabel}>{SHARE_ACTIONS.linkLabel}</span>
        <input
          class={classes.input} type="text" readOnly value={shareLink}
          onFocus={event => { event.currentTarget.select(); }}
        />
      </label>
      <div class={classes.row}>
        <button type="button" class={classes.primary} onClick={copyLink}>{SHARE_ACTIONS.copyLink}</button>
        <button
          type="button" class={classes.secondary} disabled={status === 'image-working'}
          onClick={() => { void saveImage(); }}
        >
          {status === 'image-working' ? SHARE_ACTIONS.savingImage : SHARE_ACTIONS.saveImage}
        </button>
        <button type="button" class={classes.secondary} onClick={copySummary}>{SHARE_ACTIONS.copySummary}</button>
      </div>
      <p class={classes.status} role="status" aria-live="polite">{SHARE_ACTIONS.status[status]}</p>
      {status === 'image-failed' ? (
        <div class={classes.error}>
          <EdgeState tone="error" message={SHARE_ACTIONS.imageFailed} action={{ label: SHARE_ACTIONS.copyLink, onClick: copyLink }} />
        </div>
      ) : null}
    </div>
  );
};
