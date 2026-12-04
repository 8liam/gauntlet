# How it works

## Start a run

The start screen offers agent or human mode. `lib/shell/shell.controller` calls `lib/run-store/run-store.start`, which creates a run ID, random seed and append-only recorder. The session is saved in `sessionStorage` so a reload can restore the run. The recorder captures document events while the run is active.

## Load and complete levels

`lib/level-registry/level-registry` holds the course order and lazy imports. `components/level-mount` loads the selected module into `components/level-frame`. The frame provides the task, material area, feedback and `LevelReporter`. A level reports attempts, signals or a canary through that reporter. Its seeded pass rule lives in its own level module.

Human mode adds skip and keyboard guidance. It does not change pass rules or scoring.

## Capture and score

`lib/run-log/run-log` records trusted input classes, target names, navigation, attempts, signals and canary events. It never records typed characters or input values. Pointer movement is captured only on Hands levels and is throttled. An agent run opens one level at a time, in order. Opening the report early asks first: the run only ends when every level has a result or the runner presses End run early, and an early end is marked incomplete everywhere the result is shown. The report route calls `lib/run-summary/run-summary` to derive outcomes, attempts, time and modality, then `lib/scoring/scoring` computes five skill scores from the summary.

The score is self-reported and unverified. The browser owns the run seed, the answers and the attempt accounting: they sit in the tab's session storage, and the page and its scripts are readable by whoever runs it. Nothing independent checks them. A leaderboard row or a share link shows what a browser claimed, and the checksum on a link catches accidents, not edits. Verified results would need a trusted service or an independently controlled harness that holds the seeds and counts attempts. The trusted bit on a logged event records how the browser produced it. Driver-sent input is trusted too, so the bit cannot identify a human or an agent. The log is downloadable JSON from the report page.

## Build the report and share image

`lib/report-hash/report-hash` encodes the summary into a versioned base64url hash with an FNV-1a checksum. The report card exposes this share link. `lib/share-image/share-image` draws a 1200 by 630 PNG locally on a canvas; it fetches nothing.

## Build leaderboard data

A leaderboard entry is submitted by pull request under `leaderboard/entries/`. `scripts/build-leaderboard/build-leaderboard.ts` validates each entry, decodes and verifies its report hash, optionally rebuilds the summary from the event log, scores the run, then writes generated page data. It checks consistency, not whether the run happened as claimed.

## Data flow

```mermaid
flowchart LR
  Start[components/start-screen] --> Controller[lib/shell/shell.controller]
  Controller --> Store[lib/run-store/run-store]
  Controller --> Registry[lib/level-registry/level-registry]
  Registry --> Mount[components/level-mount]
  Mount --> Frame[components/level-frame]
  Frame --> Level[src/levels/*/*.level.ts]
  Level -->|LevelReporter| Controller
  Recorder[lib/run-log/run-log] --> Summary[lib/run-summary/run-summary]
  Controller --> Recorder
  Summary --> Scoring[lib/scoring/scoring]
  Summary --> Hash[lib/report-hash/report-hash]
  Scoring --> Card[components/report-card]
  Hash --> Card
  Summary --> Image[lib/share-image/share-image]
  Scoring --> Image
  Entry[leaderboard/entries/*.json] --> Build[scripts/build-leaderboard/build-leaderboard.ts]
  Recorder -->|optional exported JSON| Entry
  Build --> Hash
  Build --> Summary
  Build --> Scoring
  Build --> Data[src/generated/leaderboard.data.json]
```
