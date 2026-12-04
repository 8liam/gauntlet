import { z } from 'zod';

/**
 * Side-effect module: import it before any module that builds a schema. Zod reads this setting when it creates an
 * object schema. If a schema module runs first, zod probes `new Function`, which the CSP blocks and reports as a
 * TrustedScript violation on every load. Static imports run before the entry module's own body, so setting this
 * in main.tsx is too late.
 */
z.config({ jitless: true });
