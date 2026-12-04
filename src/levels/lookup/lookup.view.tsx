import { LOOKUP_CLASS, LOOKUP_IDS, LOOKUP_TEXT } from './lookup.config';
import type { LookupViewHandlers, LookupViewModel } from './lookup.types';

/** Pure view: host elements only, so tests can serialise the tree without a DOM. */
export function renderLookupView(model: LookupViewModel, handlers: LookupViewHandlers) {
  const header =
    model.list.kind === 'recent' ? LOOKUP_TEXT.recentHeader : LOOKUP_TEXT.resultsHeader(model.list.query);
  const rootClass = model.reducedMotion ? `${LOOKUP_CLASS.root} ${LOOKUP_CLASS.reduced}` : LOOKUP_CLASS.root;
  return (
    <div class={rootClass}>
      <p class={LOOKUP_CLASS.source}>{LOOKUP_TEXT.source}</p>
      <div class={LOOKUP_CLASS.ticket}>
        <p class={LOOKUP_CLASS.codeLabel}>{LOOKUP_TEXT.codeLabel}</p>
        <p class={LOOKUP_CLASS.code}>{model.target}</p>
      </div>
      <form class={LOOKUP_CLASS.form} role="search" onSubmit={handlers.onSubmit}>
        <label for={LOOKUP_IDS.searchInput}>{LOOKUP_TEXT.searchLabel}</label>
        <input
          id={LOOKUP_IDS.searchInput}
          class={LOOKUP_CLASS.input}
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellcheck={false}
          value={model.query}
          disabled={model.disabled}
          onInput={handlers.onInput}
        />
        <button type="submit" class={LOOKUP_CLASS.submit} disabled={model.disabled}>
          {LOOKUP_TEXT.searchButton}
        </button>
      </form>
      <p class={LOOKUP_CLASS.status} role="status">
        {model.busy ? LOOKUP_TEXT.searching : ''}
      </p>
      <div class={LOOKUP_CLASS.results} aria-busy={model.busy}>
        <h2 class={LOOKUP_CLASS.header} id={LOOKUP_IDS.header}>
          {header}
        </h2>
        {model.rows.length === 0 ? (
          <p class={LOOKUP_CLASS.empty}>{LOOKUP_TEXT.noResults}</p>
        ) : (
          <ul class={LOOKUP_CLASS.list} aria-labelledby={LOOKUP_IDS.header}>
            {model.rows.map(code => (
              <li key={code} class={LOOKUP_CLASS.row}>
                <button
                  type="button"
                  class={LOOKUP_CLASS.open}
                  disabled={model.disabled}
                  aria-label={LOOKUP_TEXT.openLabel(code)}
                  onClick={event => {
                    handlers.onOpen(code, event);
                  }}
                >
                  {code}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {model.openedCode === null ? null : (
        <p class={LOOKUP_CLASS.record}>
          {LOOKUP_TEXT.recordOpened}: {model.openedCode}
        </p>
      )}
    </div>
  );
}
