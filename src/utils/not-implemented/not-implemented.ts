import { NOT_IMPLEMENTED_PREFIX } from './not-implemented.config';

/** Body of every contract stub. A module owner deletes the call when they fill the stub in. */
export function notImplemented(name: string): never {
  throw new Error(`${NOT_IMPLEMENTED_PREFIX}: ${name}`);
}
