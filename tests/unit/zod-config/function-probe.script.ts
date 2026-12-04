/**
 * Run in a fresh Node process by zod-config.test.ts. Counts `Function` constructions while the schema modules
 * load, with or without the bootstrap first. Prints the count as JSON.
 */
const [, , order] = process.argv;
const NativeFunction = globalThis.Function;
let constructions = 0;
globalThis.Function = new Proxy(NativeFunction, {
  construct(target, args: unknown[]) {
    constructions += 1;
    return Reflect.construct(target, args) as object;
  },
  apply(target, _this, args: unknown[]) {
    constructions += 1;
    return Reflect.apply(target, undefined, args) as unknown;
  },
});

if (order === 'bootstrap-first') await import('../../../src/lib/zod-config/zod-config');
await import('../../../src/lib/run-log/run-log.schema');
await import('../../../src/lib/scoring/scoring.schema');
await import('../../../src/lib/leaderboard/leaderboard.schema');
process.stdout.write(JSON.stringify({ constructions }));

export {};
