import { SHARE_ACTIONS } from './share-actions.config';
import type { CopyText } from './share-actions.types';

const { copyHelper } = SHARE_ACTIONS;

/** Older path for pages that are not a secure context, such as a plain-http preview. */
function copyWithSelection(text: string): boolean {
  const helper = document.createElement(copyHelper.tag);
  helper.value = text;
  helper.setAttribute(copyHelper.readOnlyAttribute, '');
  helper.className = copyHelper.className;
  document.body.append(helper);
  helper.select();
  try {
    // execCommand is deprecated but is the only copy path outside a secure context. It returns false when blocked.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    return document.execCommand(copyHelper.command);
  } catch {
    return false;
  } finally {
    helper.remove();
  }
}

/** Clipboard API first, selection fallback second. Resolves false when both are blocked. */
export const copyText: CopyText = async text => {
  if (typeof navigator !== 'undefined' && window.isSecureContext && 'clipboard' in navigator) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return copyWithSelection(text);
    }
  }
  return copyWithSelection(text);
};
