import type { RefObject } from 'preact';
import { useRef, useState } from 'preact/hooks';
import type { CopyState } from './start-screen.types';

/** Selects the element's text so a person can copy it when the clipboard API is unavailable. */
function selectContents(element: HTMLElement): void {
  const selection = window.getSelection();
  if (selection === null) return;
  const range = document.createRange();
  range.selectNodeContents(element);
  selection.removeAllRanges();
  selection.addRange(range);
}

export interface CopyControl {
  readonly state: CopyState;
  readonly targetRef: RefObject<HTMLParagraphElement>;
  readonly copy: (text: string) => void;
}

/** Copies text to the clipboard, falling back to selecting the visible text. */
export function useCopyText(): CopyControl {
  const [state, setState] = useState<CopyState>('idle');
  const targetRef = useRef<HTMLParagraphElement>(null);
  const fallback = (): void => {
    if (targetRef.current !== null) selectContents(targetRef.current);
    setState('manual');
  };
  const copy = (text: string): void => {
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
    if (clipboard === undefined) {
      fallback();
      return;
    }
    clipboard.writeText(text).then(() => { setState('copied'); }, fallback);
  };
  return { state, targetRef, copy };
}
