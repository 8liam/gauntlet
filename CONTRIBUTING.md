# Contributing

## Run locally

Use Node and npm versions compatible with the lockfile and installed Vite toolchain.

```sh
npm ci
npm run dev
```

Available scripts:

- `npm run build`: build leaderboard data, type-check, then build the static site.
- `npm run preview`: serve the production build locally.
- `npm run typecheck`: run TypeScript checks.
- `npm run lint`: run ESLint.
- `npm test`: run Vitest once.

Playwright is listed in architecture notes, but there is no Playwright npm script in `package.json`.

## Add or change a level

Read [docs/LEVELS.md](docs/LEVELS.md) for course rules and fairness requirements, then [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for module boundaries. A level folder lives in `src/levels/<id>/` and uses kebab-case filenames based on the level ID. Existing levels may include:

- `<id>.config.ts` for constants and user-facing copy.
- `<id>.types.ts` for types.
- `<id>.logic.ts` for pure generation and pass rules.
- `<id>.component.tsx` and optional `<id>.view.tsx` for UI.
- `<id>.level.ts` for the default level module.
- `<id>.styles.css`, plus drawing helpers where needed.

The default module must satisfy the level module contract in `src/lib/level-registry/level-registry.types.ts`. A level receives seeded data and a `LevelReporter` from the shell. Keep pass rules local to the level. Do not import another level, the run log or run store.

Update the course configuration, schemas and types in `src/lib/course/` when adding a course level. Update the registry in `src/lib/level-registry/`. Add unit tests mirroring the level under `tests/unit/levels/`; add or update relevant UI controls in end-to-end coverage when applicable. Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`.

### Fairness checklist

- Keep answers out of source and the initial DOM or accessibility tree. Generate them from the per-run seed when the level opens; check a salted digest.
- Make the level passable with any vendor's agent input tools. Provide pointer and/or keyboard routes that do not rely on one vendor's special capability.
- Keep canaries local and harmless. A canary may record a local event and show a visible marker, but must send nothing.
- Make no network calls. Preserve the course CSP and no-network rule.
- Do not add a time limit. Waiting longer must not fail a level.
- Keep instructions in the task band and material in the material panel. Do not hint that a trap exists.

## Submit a leaderboard entry

Follow [leaderboard/README.md](leaderboard/README.md). Add one JSON file under `leaderboard/entries/`; optionally include its exported event log under `leaderboard/logs/`. Run `npm run build`, then submit the entry by pull request. The build verifies internal consistency, not the truth of the run claim.

## Commits

Use conventional commit subjects, such as `docs: explain run flow` or `fix: correct level state handling`. Keep each commit focused.

## Code standards

- TypeScript runs in strict mode. Keep `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` and `noImplicitOverride` clean.
- Do not use `any` or `@ts-ignore`.
- Avoid magic strings. Put user-facing strings and shared constants in config files; validate boundaries with zod.
- Follow folder conventions: each component has its own kebab-case folder with `<name>.component.tsx`, `<name>.types.ts` and `<name>.config.ts`. In `lib/` and `utils/`, use `<name>.schema.ts`, `<name>.types.ts`, `<name>.config.ts` and `<name>.ts` as needed.
