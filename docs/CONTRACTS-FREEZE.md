# Contracts freeze

Phase 3 step 1 is done. The files below are frozen. Do not change any of them without orchestrator approval. If a module needs a contract change, stop and report it. Do not work around it locally.

A stub is a typed export whose body calls `notImplemented(name)` from `src/utils/not-implemented/not-implemented.ts`. The owner deletes that call and writes the body. The exported name, the type it is declared with and the file path stay as they are.

## Frozen files

| Area | Frozen files |
| --- | --- |
| Course | `src/lib/course/course.config.ts`, `course.schema.ts`, `course.types.ts` |
| Run log | `src/lib/run-log/run-log.config.ts`, `run-log.schema.ts`, `run-log.types.ts` |
| Session | `src/lib/run-store/run-store.config.ts`, `run-store.schema.ts`, `run-store.types.ts` |
| Legacy spike logs | `src/lib/legacy/legacy.config.ts`, `legacy.schema.ts`, `legacy.types.ts` |
| Run summary and score | `src/lib/scoring/scoring.config.ts`, `scoring.schema.ts`, `scoring.types.ts`, `src/lib/run-summary/run-summary.config.ts`, `run-summary.types.ts` |
| Share link | `src/lib/report-hash/report-hash.config.ts`, `report-hash.schema.ts`, `report-hash.types.ts` |
| Leaderboard | `src/lib/leaderboard/leaderboard.config.ts`, `leaderboard.schema.ts`, `leaderboard.types.ts` |
| Level module | `src/lib/level-registry/level-registry.types.ts`, `level-registry.config.ts` |
| Router | `src/lib/router/router.config.ts`, `router.types.ts` |
| Share image | `src/lib/share-image/share-image.config.ts`, `share-image.types.ts` |
| Utils | every `*.types.ts` under `src/utils/` |
| Deploy | `vercel.json`, `tsconfig.json`, `eslint.config.js` |

Adding a new file next to a frozen one is fine. Editing a frozen file is not.

## Who fills which stub

Each owner edits only their own files.

| Owner | Fills | Also owns |
| --- | --- | --- |
| Event capture | `createRunLogRecorder` in `src/lib/run-log/run-log.ts` | `tests/unit/run-log/` |
| Session | `createRunStore` in `src/lib/run-store/run-store.ts`, `parseRoute` and `formatRoute` in `src/lib/router/router.ts` | `tests/unit/run-store/`, `tests/unit/router/` |
| Summary builder | `buildRunSummary` in `src/lib/run-summary/run-summary.ts` | `tests/unit/run-summary/` |
| Scoring | `scoreRun` in `src/lib/scoring/scoring.ts` | `tests/unit/scoring/` |
| Legacy adapter | `adaptLegacyLog` in `src/lib/legacy/legacy.ts` | `tests/unit/legacy/` (adapter and fixture score tests) |
| Codec | `encodeReport` and `decodeReport` in `src/lib/report-hash/report-hash.ts`, and the utils `base64url`, `fnv1a` | `tests/unit/report-hash/` |
| Utils | `sha256Hex`, `createSeededRng`, `formatDuration` in `src/utils/*` | `tests/unit/utils/` |
| Leaderboard | `buildLeaderboard` in `src/lib/leaderboard/leaderboard.ts`, the entry loop in `scripts/build-leaderboard/` | `tests/unit/leaderboard/` |
| Level registry | already implemented (`getLevelEntry`, `loadLevel`, `nextLevelId`); prefetch is open | `tests/unit/level-registry/` |
| Share image | `renderShareImage` in `src/lib/share-image/share-image.ts` | |
| One level each | every file in `src/levels/<id>/` (stub: `<id>.level.ts`, `<id>.component.tsx`) | `tests/unit/levels/<id>/` |
| Components | every folder in `src/components/` except `app-shell` (holds a `.gitkeep` until filled) | |

A level owner adds `<id>.types.ts`, `<id>.config.ts` and `<id>.logic.ts` beside the stub. Lint blocks imports of other levels, `lib/run-log`, `lib/run-store` and `lib/scoring` from `src/levels/`.

## Files nobody should touch in parallel

`package.json`, `package-lock.json` and `vite.config.ts` go through the orchestrator. If a module needs a new dependency, ask first. Versions are pinned exact.

## Decisions made while freezing

- Zod 4 deprecates the `message` option on `.refine`. The contracts use `error` instead. Behaviour is the same.
- `ScoreReport.canaries` is derived by the scoring engine. A level with outcome `canary` yields `{ level, marker }`, where `marker` is the first entry of that level's `canaryMarkers` in the course definition. `RunSummary` carries no marker, and each canary level has exactly one.
- `BuildRunSummaryOptions.label` and `AdaptLegacyOptions.label` and `.date` are caller supplied. The run log has no label, and spike logs have no local date.
- `RunEventInput` is a run event without `sequence`, `elapsedMs` and `timestamp`. The recorder stamps those. Callers still pass `level`, because a level-bound event type requires it.
- `AdaptLegacyOptions.course` is a retired course only, so a legacy log can never score as `c1`.
- `eslint.config.js` lists level ids by hand, because ESLint config cannot import TypeScript. `tests/unit/level-registry/level-registry.test.ts` fails if the list drifts from `C1_LEVEL_IDS`.
- `scripts/build-leaderboard/build-leaderboard.ts` writes an empty valid data module when `leaderboard/entries/` has no entries, so `npm run build` works now. With entries it throws until the leaderboard owner fills it.

## Amendments after the adversarial review

Edits to frozen files that a fix strictly required. Each is backward compatible.

- `src/lib/run-log/run-log.schema.ts` and `run-log.types.ts` (finding M5): `log-truncated` gains `droppedActions` and `droppedUntrusted`, both defaulted to 0 so stored sessions and older logs still parse. `RunLogRecorder.record` returns a boolean, true when the event was stored, so the shell never announces a scored step the log refused. Callers that ignore the result are unaffected.
- `src/lib/run-store/run-store.types.ts` (finding M5): `RunStore.persist` returns a boolean, true when the session reached storage, so the shell does not announce a scored step as saved when it was not.
