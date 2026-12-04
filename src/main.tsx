import { render } from 'preact';
import { z } from 'zod';
import { AppShell } from './components/app-shell/app-shell.component';
import { APP_SHELL } from './components/app-shell/app-shell.config';

// jitless avoids zod probing new Function, which the CSP blocks and reports as a violation.
z.config({ jitless: true });

const mount = document.getElementById(APP_SHELL.mountId);
if (mount === null) {
  throw new Error(`mount element #${APP_SHELL.mountId} is missing`);
}
render(<AppShell />, mount);
