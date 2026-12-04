import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface Rule {
  readonly source: string;
  readonly headers: readonly { readonly key: string; readonly value: string }[];
}

const config = JSON.parse(readFileSync('vercel.json', 'utf8')) as { readonly headers: readonly Rule[] };
const headerValue = (source: string, key: string): string | undefined =>
  config.headers.find(rule => rule.source === source)?.headers.find(header => header.key === key)?.value;

describe('vercel.json', () => {
  it('forbids every network connection in the CSP', () => {
    const csp = headerValue('/(.*)', 'Content-Security-Policy') ?? '';
    for (const directive of ["default-src 'none'", "connect-src 'none'", "form-action 'none'", "frame-ancestors 'none'"]) {
      expect(csp).toContain(directive);
    }
    expect(csp).not.toContain('unsafe-inline');
  });

  it('serves hashed assets and fonts as immutable', () => {
    for (const source of ['/assets/(.*)', '/fonts/(.*)']) {
      expect(headerValue(source, 'Cache-Control')).toContain('immutable');
    }
  });

  it('sets the baseline security headers', () => {
    for (const key of ['X-Content-Type-Options', 'Referrer-Policy', 'X-Frame-Options', 'Strict-Transport-Security']) {
      expect(headerValue('/(.*)', key)).toBeDefined();
    }
  });
});
