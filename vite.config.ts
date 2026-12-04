import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import {
  VERCEL_CONFIG_PATH,
  VERCEL_GLOBAL_HEADER_SOURCE,
} from './vite.config.constants.ts';

interface VercelHeaderRule {
  readonly source: string;
  readonly headers: readonly { readonly key: string; readonly value: string }[];
}

interface VercelConfig {
  readonly headers: readonly VercelHeaderRule[];
}

/** Production headers, reused so preview and end-to-end tests run under the real policy. */
function readGlobalHeaders(): Record<string, string> {
  const config = JSON.parse(readFileSync(VERCEL_CONFIG_PATH, 'utf8')) as VercelConfig;
  const rule = config.headers.find(entry => entry.source === VERCEL_GLOBAL_HEADER_SOURCE);
  return Object.fromEntries((rule?.headers ?? []).map(header => [header.key, header.value]));
}

export default defineConfig({
  plugins: [preact()],
  build: { modulePreload: { polyfill: false } },
  preview: { headers: readGlobalHeaders(), allowedHosts: ['.ts.net'] },
});
