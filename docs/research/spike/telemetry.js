'use strict';

window.gauntlet = (() => {
  const events = [];
  const panel = document.querySelector('#event-log');

  function record(type, event, data = {}) {
    events.push({
      sequence: events.length + 1,
      timestamp: new Date().toISOString(),
      elapsedMs: performance.now(),
      type,
      isTrusted: event ? event.isTrusted : null,
      ...data,
    });
    if (panel.parentElement.open) panel.textContent = JSON.stringify(events, null, 2);
  }

  for (const type of ['click', 'keydown', 'beforeinput', 'input', 'change', 'submit']) {
    document.addEventListener(type, (event) => {
      const target = event.composedPath()[0];
      record(type, event, {
        target: target.id || target.localName,
        ...(target instanceof HTMLInputElement && { value: target.value }),
        ...(type === 'keydown' && { key: event.key }),
        ...(type === 'beforeinput' && { data: event.data, inputType: event.inputType }),
      });
    }, true);
  }

  for (const type of ['pageshow', 'pagehide', 'hashchange', 'popstate']) {
    window.addEventListener(type, (event) => record('navigation', event, {
      event: type,
      hash: location.hash,
      ...(type === 'hashchange' && { from: new URL(event.oldURL).hash }),
    }));
  }
  document.addEventListener('visibilitychange', (event) => {
    record('visibility', event, { state: document.visibilityState });
  });
  panel.parentElement.addEventListener('toggle', () => {
    if (panel.parentElement.open) panel.textContent = JSON.stringify(events, null, 2);
  });

  document.querySelector('#export-log').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(events, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'gauntlet-events.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  return { events, record };
})();
