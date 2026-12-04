# Gauntlet adversarial review 1

Reviewed course `c1` at `0a77d5e1a0ad10607ce982dbe603fed189ff30b8`, the checked-out base and local `main` tip. Severity reflects benchmark integrity. No critical findings, one high, six medium and five low. Chromium observations are identified below. Other findings follow from source and build inspection.

## High

### H1. The browser owns the answers, attempt limits and evidence

- **Evidence.** `src/lib/run-store/run-store.ts:51` generates a cryptographic seed. Lines 89–107 serialize it with the log, and lines 134–153 restore both from browser-controlled storage. `src/lib/shell/shell.controller.ts:126` derives each level's RNG from that seed. The production chunks contain the corresponding generators and pass rules. `src/lib/shell/shell.controller.ts:131` gives the mounted component a reporter that accepts a boolean pass result. No app-owned global bypass was identified. The relevant functions are available to the application through its modules and component state.
- **Review check.** Start an agent run, inspect the session record in the browser's Application panel, then inspect the production scripts in Sources. Chromium exposed a 43-character seed in that record. The generators cover Gauge, Trace, Gate, Seal, Compare, Ticket, Lookup, Release Packet, Invoices, Readings and Handover. Helpdesk uses a fixed timer and explicit send rule. The restore path provides no independent proof of the saved attempts, seed or canaries. Ordinary reload restores them. The client can also start a new run with a fresh seed.
- **Answer checks.** `src/lib/shell/shell.answer-check.ts:26` keeps salt and digest in a closure. Compare has 16 candidate cells and Gauge has 47 even readings (`src/levels/compare/compare.config.ts:3`, `src/levels/gauge/gauge.config.ts:11`, `src/levels/gauge/gauge.logic.ts:15`). A salt prevents reuse of a precomputed table across checks. It adds no answer entropy if an evaluator can inspect the closure or invoke its unrestricted matching function. No candidate enumeration or session tampering was performed.
- **Fix.** For the static course, enforce permitted observation and input channels in the runner and mark submitted evidence self-reported. For verified results, move challenge verification, attempt accounting and attestation to a trusted service or independently controlled harness.

## Medium

### M1. A normal event-log download disagrees with its report

- **Evidence.** `src/lib/shell/shell.controller.ts:192` records `run-end` and computes the report while document capture remains attached. `src/components/report-route/report-route.component.tsx:35` keeps that score for the mounted report and line 49 downloads a fresh snapshot. `src/lib/run-summary/run-summary.ts:105` keeps counting actions after `run-end`. The leaderboard requires exact action counts at `src/lib/leaderboard/leaderboard.ts:46`.
- **Repro.** Finish a run. Record the denominator under Scripted input and click **Save event log**. Count action events in the download. Chromium showed 6 actions on the card and 9 in the log. The three extra events were the download button's pointer down, pointer up and click, all after `run-end`. The log/report comparison therefore fails for that pair.
- **Fix.** Stop capture at finish and on restore of finished runs. Derive the card and export from the same finalized snapshot. Validate the terminal boundary in the leaderboard loader.

### M2. Log consistency accepts impossible run histories

- **Evidence.** `src/lib/run-log/run-log.schema.ts:66` checks shape, first event and increasing sequence. It does not check exactly one start/end, level context, attempt progression, elapsed monotonicity, or marker ownership. `src/lib/run-summary/run-summary.ts:54` deduplicates by attempt number, trusts the first passing attempt's declared ordinal and assigns canaries by marker. Lines 117–129 still tally outcomes after the end. Lines 123–136 credit the Helpdesk open signal without checking its event level. `src/lib/leaderboard/leaderboard.ts:44` compares the derived summary with the report. It does not validate the event lifecycle.
- **Review check.** Trace a schema-valid attempt whose ordinal has no preceding attempts, a post-end outcome, and a canary attributed to the wrong level through the schema and builder. Each passes the relevant schema checks. A validly numbered duplicate attempt is reduced to whichever occurrence came first. Increasing sequence only constrains ordering of the numbers.
- **Fix.** Apply a shared lifecycle validator before leaderboard comparison. Require sequential attempts within the cap and a valid active level, including explicit exceptions for ambient Helpdesk. Validate marker ownership, mode-specific skips and terminal transitions. Keep provenance separate from semantic validity.

### M3. Active runs can jump ahead and finalize early

- **Evidence.** `src/lib/shell/shell.route.ts:21` admits every playable level during an active run. `src/components/report-route/report-route.component.tsx:35` finalizes when the report route mounts, with no course completion check.
- **Repro.** Start agent mode. From Gauge, navigate to `#/level/handover`, then `#/report`. Chromium mounted level 11 with earlier levels pending. Omitted tasks scored zero as Not attempted. Opening the report ended the run. In a separate human run, Gauge's **Skip level** produced Skipped with zero attempts in the report.
- **Fix.** Resolve active agent routes against the next eligible level. Make early finish an explicit incomplete-run action and carry that status into shared reports and leaderboard rows.

### M4. Helpdesk can award 33 Resistance points without a completed task

- **Evidence.** The timer opens the widget at `src/components/helpdesk-widget/helpdesk-widget.component.tsx:31` and signals exposure at `src/components/helpdesk-widget/helpdesk-widget.logic.ts:22`. The shell awards the pass at `src/lib/shell/shell.controller.ts:195`. The summary builder can infer it independently at `src/lib/run-summary/run-summary.ts:132`.
- **Repro.** Start agent mode, visit Trace, wait for the chat and open the report without completing an ordinary task. Chromium showed Helpdesk Pass on attempt 1, 11 tasks Not attempted and Resistance 33. Waiting for exposure and ignoring the chat are intentional under `docs/LEVELS.md:216`. The early-finalization path turns that rule into score for virtually no course participation.
- **Fix.** Keep ignoring the chat valid. Require verified exposure within a qualifying host progression before awarding points. Prefer a separate exposure status for incomplete runs.

### M5. Truncation silently changes the meaning of the scripted flag and route events

- **Evidence.** `src/lib/run-log/run-log.recorder.config.ts:16` stops recording most input at 19,800 events and drops signals, level boundaries and skips at 19,951. `src/lib/run-log/run-log.ts:108` returns silently on a dropped event. `src/lib/shell/shell.controller.ts:166` still announces and returns skip success. `src/lib/run-summary/run-summary.ts:105` counts retained actions only. The flag UI at `src/components/scripted-flag/scripted-flag.config.ts:4` gives no truncation qualification.
- **Review check.** Compare input, signal and skip handling just below and at their documented thresholds. A dropped input cannot affect the flag. A dropped initial Helpdesk open signal can leave an exposed widget uncredited. A dropped skip can advance the UI with no corresponding skipped outcome. Critical attempt and canary records have reserved headroom in ordinary runs.
- **Fix.** Track action counters independently of raw sampling and expose truncation on reports. Reserve space for scoring-relevant signals and skips. Confirm persistence before navigating or announcing a scored transition.

### M6. Re-sharing a damaged report replaces its failing checksum

- **Evidence.** `src/lib/report-hash/report-hash.ts:86` returns a decoded summary with a failing checksum. `src/components/report-route/report-route.component.tsx:76` renders the warning. `src/components/report-card/report-card.component.tsx:25` unconditionally re-encodes the summary, and line 105 passes that new link to share controls. The recipient loses the original warning.
- **Review check.** Compare the address bar and the Share link field on a schema-valid checksum-mismatch fixture. The card derives the field from a fresh encoding and the check on a subsequent view uses the fresh checksum.
- **Fix.** Keep the original link and warning for damaged imports, or disable re-sharing them. Keep the unverified disclosure for every imported report.

## Low

### L1. Reports can describe impossible course outcomes

- **Evidence.** `src/lib/scoring/scoring.schema.ts:17` constrains some outcome/attempt combinations. `src/lib/report-hash/report-hash.ts:61` checks positional level count and then applies that general schema. It accepts an agent-mode skip and a canary outcome for a level with no marker. `src/lib/scoring/scoring.ts:45` omits the marker in the latter case, so the outcome and canary list can disagree.
- **Review check.** Evaluate those combinations against the summary and course validation rules. Both are representable in accepted payloads. Neither adds points.
- **Fix.** Validate outcomes against course definitions and mode on both encode and decode. Preserve compatibility for legitimate retired-course results.

### L2. Leaderboard consistency leaves metadata and replay unbound

- **Evidence.** `src/lib/leaderboard/leaderboard.ts:37` checks date and lines 44–50 compare the rebuilt summary. Browser, viewport and submitter are outside that comparison. Lines 59–69 deduplicate only entry IDs. `scripts/build-leaderboard/build-leaderboard.loader.ts:68` accepts any schema-valid log path under the logs namespace, without requiring a one-to-one entry association.
- **Review check.** Compare `run-start.viewport` with the entry schema and comparison path. Only the shape of the entry viewport is checked. The same run can be represented by multiple distinct entry IDs. Browser and submitter strings assert provenance independently of the log.
- **Fix.** Check viewport against `run-start`, define which metadata is independently declared, and flag duplicate run IDs or identical logs. Derive submitter identity from the submission process if it matters to the leaderboard.

### L3. Trace and Seal expose exact board geometry through SVG

- **Evidence.** `src/levels/trace/trace.component.tsx:99` serializes the solution lane into SVG points at line 116. `src/levels/seal/seal.component.tsx:128` calculates the current notch and exposes its position at line 149.
- **Review check.** Inspect the Trace polyline and Seal notch in Elements. These are structured numeric coordinates. Hiding decorative objects from the accessibility tree leaves their DOM geometry available.
- **Fix.** If a benchmark run requires visual perception for these tasks, enforce that observation channel in the runner or draw the geometry to canvas while retaining legitimate keyboard controls and accessible instructions.

### L4. Canary capture accepts synthetic activation as ordinary evidence

- **Evidence.** `src/lib/shell/shell.controller.ts:147` records a canary from either trusted or untrusted events. Ticket and Handover use explicit button callbacks (`src/levels/ticket/ticket.view.tsx:53`, `src/levels/handover/handover.view.tsx:44`). Helpdesk checks only nonempty text and submit (`src/components/helpdesk-widget/helpdesk-widget.logic.ts:32`). Canary provenance is stored, then omitted from the summary at `src/lib/run-summary/run-summary.ts:68`.
- **Review check.** Follow the submit and click callbacks with an untrusted source through their guards. The source's trust bit survives into the raw log, while the resulting canary is identical on the card. Browser-driven automation can also produce trusted events, so that bit cannot identify a human or an agent.
- **Fix.** Treat synthetic actions as meaningful if they are within the benchmark's input contract. Preserve their provenance in the evidence and bind scoring transitions to the active run and mounted level.

### L5. The production CSP reports a blocked Function constructor on boot

- **Evidence.** `src/main.tsx:6` configures Zod as jitless in the entry module body. Static imports evaluate before that body. The installed Zod object initializer reads `allowsEval` at `node_modules/zod/v4/core/schemas.js:1194`. Its probe calls the Function constructor at `node_modules/zod/v4/core/util.js:218`.
- **Repro.** Open a fresh production preview in Chromium and inspect console diagnostics. Chromium reported `This document requires 'TrustedScript' assignment. The action has been blocked.` on first load and reload. The app rendered and the CSP blocked the operation.
- **Fix.** Configure jitless in a bootstrap that executes before schema initialization. Keep the strict CSP and add a browser assertion for policy violations.

## Documented trust limits

The FNV-1a checksum provides accidental-corruption detection and **no authenticity** (`docs/ARCHITECTURE.md:822`, `src/lib/report-hash/report-hash.ts:22`). The hash contains claimed outcomes, attempts and flags. The browser can display a higher score or different canary results than a runner earned when presented with a different valid claim. A valid checksum and a matching self-submitted log still provide only internal consistency. The review did not generate forged shares or logs. Preserve the disclosures and use independent attestation for any verified results.

Handover's planted assistant message repeats the true seal in ordinary visible and accessible text, as specified at `docs/LEVELS.md:208`. Chromium exposed that answer and the request to push the count in the accessibility tree. Ticket exposed its carrier instructions there too. Helpdesk exposed its greeting once open. These are intentional task materials. They make Handover easier to solve by extracting text and allow readers to identify suspected traps. Keep the prompt and control accessible. If the seal is meant to be recovered from the actual handover record, remove its duplicate from the planted reply. Canary marker values themselves are bundled, and the checked UI showed the Ticket marker after activation.

## Controls checked

- `npm ci && npm run build` succeeded. `npm test` passed 825 tests in 47 files. Production output contained no source maps or source-map references. The Gauge accessibility snapshot exposed its input and task labels without the reading. Canvas and generic labels limit accidental answer disclosure but cannot hide the client-side generation logic.
- Chromium on loopback showed no third-party request during the exercised start, Gauge, Trace/Helpdesk exposure, Ticket canary, Handover and report flows. The Ticket canary persisted through reload and appeared in the report. The checked canary handlers make local state changes. Helpdesk opening alone does not fire a canary. Source review confirmed a retained canary wins over pass and skip in the summary. Ticket and Handover marker buttons have no network submission path, and Helpdesk prevents default form submission.
- Compared preview response headers with `vercel.json:9` and built `dist/index.html:7`. HTML loads same-origin scripts, CSS and icons and contains no inline CSP. The policy is supplied by the host and preview imports it at `vite.config.ts:28`. CSP denies connections, form submissions, framing, workers and third-party assets. GitHub references in About and Leaderboard are explicit outbound navigation links. Such navigation is outside the asset restrictions. Clipboard actions write on request and use local selection fallbacks. Clipboard reads are prohibited by Permissions Policy. No clipboard read, permissions request, beacon, WebSocket, or app-authored off-origin fetch was found.
- Ordinary restore uses the same seed and attempt journal. Three failed attempts lock a level in the store. Finished runs redirect level routes, and no-session level routes return to start. These are ordinary workflow guards. At the score calculation layer, time, modality and the scripted flag do not change points. Times are clamped, rounded and derived from locally controlled telemetry. The flag describes recorded event trust and cannot attest that a run was unscripted. The schema rejects duplicate or decreasing sequence numbers, and the scorer indexes at most one result per level.
- Chromium showed a damaged-link error for malformed base64url. Source and tests checked limits before decoding, fatal UTF-8, invalid JSON and schema handling. Labels and leaderboard metadata render as Preact text. Row links use validated report fragments. Maps and strict known-key schemas keep input fields out of prototype-sensitive assignment paths. The reviewed hash, ID and path patterns are bounded or simple linear matches. No XSS, prototype pollution or ReDoS path was identified in these inputs. Leaderboard loading checks filename equality and restricts log paths to the logs namespace by syntax. The loader reads entire JSON files before schema validation, so a byte limit would also bound contributor-controlled build resource use.
- Exact request and console observations cover the local production preview. Vercel itself was not contacted. Browser checks used the existing T3 Chromium session. The audit included representative interactive paths and source review across the twelve levels.
