// Must stay first: it configures zod before any schema module runs. See lib/zod-config/zod-config.ts.
import './lib/zod-config/zod-config';
import { render } from 'preact';
import { AppShell } from './components/app-shell/app-shell.component';
import { APP_SHELL } from './components/app-shell/app-shell.config';

const mount = document.getElementById(APP_SHELL.mountId);
if (mount === null) {
  throw new Error(`mount element #${APP_SHELL.mountId} is missing`);
}
render(<AppShell />, mount);
