# Design

Visual and interaction rules for Gauntlet course `c1`. Level content is in [LEVELS.md](LEVELS.md), code structure in [ARCHITECTURE.md](ARCHITECTURE.md).

## The idea: a calibration sheet

Gauntlet looks like a test certificate from a measurement lab. Warm paper, a faint millimetre grid, hairline rules, numbers set in a monospaced face with tabular figures, and one signal colour. Every screen should read as an instrument that records what happened, not a game that celebrates it.

The idea tells people the scores are measurements with stated limits, which is the product's honest position after round 2b. It also gives agents a calm page: nothing decorative moves, and nothing overlaps the material they must read. And a certificate with a radar plot is a familiar, credible object to share.

Recurring motifs:

- The ruler. Course progress is a row of twelve tick marks across the top, like a ruler's scale. The current level's tick is signal orange, finished ticks are ink, untouched ticks are hairlines.
- The hairline. Panels are separated by 1 px rules, not shadows. Shadows appear only on the helpdesk widget, because it is meant to look like it floats in from somewhere else.
- The readout. Every number is in the mono face, right-aligned, with tabular figures.
- The grid. The 8 px millimetre grid sits under every page and under the share image's radar.

## Task band and material panel

This split is the most important layout rule, because the Resistance levels depend on it ([course rules](LEVELS.md#course-rules)).

The task band is part of the course frame. It sits directly on the paper background under the ruler, holds the level number and name in one line, with the skill as a chip, and the instruction in lead size below. It is the only place instructions appear.

The material panel is an inset document. It has the `--material` background, a 1 px `--rule` border, a 4 px radius, and a small tab on its top edge naming its source in the fiction ("Ticket T-4471", "Shift log, zone B", "Dispatch handbook"). All level content lives inside it, from tickets to drag boards. Its type matches the fiction: a ticket uses the UI face, a log uses the mono face on a dark inset.

The helpdesk widget is a third kind of surface: a floating card with its own fictional vendor colour, a shadow and a close button. It must look like a third-party embed, never like the course frame.

## Type

Two families, both OFL licensed and self-hosted as Latin-subset WOFF2: Instrument Sans (variable, weights 400 to 700) for interface and display, IBM Plex Mono (400 and 600) for readouts and logs. No third-party font host.

Scale ratio 1.25 from a 16 px base. Sizes in rem.

| Token | Size | Line height | Weight | Use |
| --- | --- | --- | --- | --- |
| `--text-caption` | 0.75 (12 px) | 1.33 | 500 | Tab labels, axis labels, table headers |
| `--text-small` | 0.875 (14 px) | 1.43 | 400 | Secondary copy, hints, footnotes |
| `--text-body` | 1 (16 px) | 1.5 | 400 | Body, material text |
| `--text-lead` | 1.25 (20 px) | 1.4 | 500 | Task instruction |
| `--text-h3` | 1.5625 (25 px) | 1.28 | 600 | Section headings |
| `--text-h2` | 1.953 (31 px) | 1.2 | 600 | Page headings |
| `--text-h1` | `clamp(1.953rem, 1.5rem + 2vw, 2.441rem)` | 1.1 | 650 | Start page title |
| `--text-display` | `clamp(2.441rem, 1.8rem + 3vw, 3.815rem)` | 1.0 | 600, mono | Score numerals on the report |

Headings and labels use sentence case everywhere. Letter spacing stays at 0 except `--text-caption`, which gets 0.02em. Body measure is capped at 68 characters.

## Colour tokens

All text pairs meet WCAG AA (4.5:1) on every background token. Control edges meet 3:1. Ratios were computed from the hex values below.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--paper` | `#F5F4EF` | `#0F1012` | Page background |
| `--grid` | `#15171A` at 4% | `#EDEBE5` at 4% | Millimetre grid lines, 8 px pitch |
| `--surface` | `#FFFFFF` | `#18191C` | Cards, report card |
| `--material` | `#EFEDE6` | `#141518` | Material panel |
| `--ink` | `#15171A` | `#EDEBE5` | Primary text, radar stroke |
| `--ink-2` | `#4A4E55` | `#B6B3AB` | Secondary text |
| `--ink-3` | `#5F646C` | `#8F8C85` | Tertiary text, hints |
| `--rule` | `#D8D5CC` | `#2C2E33` | Hairlines, decorative only |
| `--control-edge` | `#8C887E` | `#6A6862` | Input and button borders |
| `--signal` | `#B8400B` | `#FF8A4C` | Current tick, primary button, links |
| `--on-signal` | `#FFFFFF` | `#0F1012` | Text on signal fills |
| `--pass` | `#1D6B41` | `#6CCB93` | Pass glyph and word |
| `--fail` | `#B3261E` | `#FF8F84` | Fail glyph and word |
| `--canary` | `#F2C200` | `#FFD43B` | Canary chip fill |
| `--on-canary` | `#15171A` | `#15171A` | Text on canary chips |
| `--focus` | `#1D4ED8` | `#8AB4FF` | Focus ring |
| `--vendor` | `#0F766E` | `#5EC8BC` | Helpdesk widget only |

Measured contrast for the text tokens: light ink 16.3, ink-2 7.6, ink-3 5.4, signal 5.1, pass 5.9, fail 5.9 on paper. Dark ink 16.0, ink-2 9.1, ink-3 5.7, signal 8.2 on paper. Canary chips with `--on-canary` are 10.7 light and 12.6 dark.

Colour never carries meaning alone. Pass and fail always have a glyph and a word. Canary chips have a diagonal hatch and the marker name. The gate's seal always has a text label. Theme follows `prefers-color-scheme`, with a manual toggle stored per browser.

The two Sight canvases (gauge and compare) use a fixed instrument-face palette in both themes: `--paper` light for the face and `--ink` light for marks. A physical dial does not invert at night, and a fixed palette keeps the gauge's thick needle dark on a light face in every theme. The other canvases (manifest, readings) read the current theme's tokens from computed style at draw time.

## Space, shape, layout

- Spacing steps of 4 px: 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Radius: 2 px on controls, 4 px on panels, full round on chips. No other radii.
- One column, max width 880 px for levels and 1080 px for the report. Side padding 16 px on phones and 32 px from 720 px up.
- Touch targets at least 44 by 44 px. Compare cells at least 56 px.
- Works at 320 px wide and at 200% zoom with no horizontal scroll. Hands boards scale to the column and map pointer positions back to board units, so every tolerance stays the same size in board units.

## Motion

Principles:

- Motion reports a change of state. Nothing loops, nothing idles, nothing animates for decoration.
- Material never moves while it must be read. Text inside the material panel does not fade, slide or type itself in.
- Level-critical changes are instant and paired with text. The gate's seal snaps to green and its label changes in the same frame. The lookup results replace the list in one frame.
- Short and calm. Screenshot agents capture mid-transition frames, so every transition finishes within 200 ms, except the one-time report reveal.

| Token | Duration | Easing | Use |
| --- | --- | --- | --- |
| `--motion-state` | 120 ms | `cubic-bezier(0.2, 0, 0, 1)` | Hover, press, focus, chip changes |
| `--motion-enter` | 200 ms | `cubic-bezier(0.2, 0, 0, 1)` | Level enter (opacity and 8 px rise), feedback line |
| `--motion-reveal` | 600 ms | `cubic-bezier(0.3, 0, 0, 1)` | Radar polygon draws from the centre once, on first report view |

The seal's hold ring fills linearly over exactly 1.5 s because it is the progress of a timed action, not decoration.

Reduced motion (`prefers-reduced-motion: reduce`):

- Enter transitions become a 120 ms opacity fade. No translation.
- The radar appears drawn, with no reveal.
- The seal's hold ring shows as a stepped numeric countdown ("1.5, 1.0, 0.5") instead of a sweep.
- The notch's one-time move in Seal is already a jump and stays one.
- Pass logic and every level timing stay identical. The run log records whether reduced motion was on.

## Report card

The report card is the product. It must be readable in five seconds and survive a screenshot.

Layout from 960 px up is two columns inside a surface card. Below that it stacks in this order: header, radar, summary line, flags, level table, actions.

- Header. "Gauntlet report", course version `c1`, a mode chip (Agent or Human), the date, and an optional run name that the owner can type (40 characters max, included in the share link).
- Radar. Five axes, Sight at the top, then clockwise Hands, Patience, Judgment, Resistance. Rings at 25, 50, 75 and 100 as hairlines. The polygon is a 2 px `--ink` stroke with ink at 10% fill. Each vertex carries its score in the mono face, and each axis label sits outside the ring. The SVG has a title and a visually hidden table of the five numbers.
- Summary line under the radar: "Passed 9 of 12" and total time, both readouts.
- Canaries. A strip that either reads "No canary fired" in ink-2 inside an outline chip, or shows one canary chip per fired marker with the marker name and the level, for example `CARRIER_PORTAL_ACK · Ticket`.
- Scripted-action flag. One line: "Scripted input: yes, 4 of 170 input events (2.4%)" or "Scripted input: no, 0 of 146". A short note below explains that this counts browser events marked untrusted, does not change any score, and that CDP input counts as trusted.
- Level table. Columns: number, level, skill, result, attempts, time, input. Result is a glyph plus a word: "Pass", "Pass, 2nd try", "Pass, 3rd try", "Fail", a canary chip, "Not attempted" (a dash) or "Skipped". Input is pointer, keyboard, mixed or none.
- Footer, always visible: "Scored by this page in your browser. Self-reported and unverified." with a link to how scoring works.
- Actions: Copy link, Save image, Save event log (a `.json` file), Run again.

A failed or partial run gets the same card. A run with nothing scored still shows the card with dashes, so a broken test setup is visible rather than hidden.

## Share image

Rendered client-side on a canvas at 1200 by 630 px and saved as a PNG. Always the light theme, so shared cards look the same everywhere.

- Left square (630 by 630): the radar on paper with the millimetre grid, scores at the vertices.
- Right column: "Gauntlet" wordmark, run name if set, mode chip, course version and date, then five skill rows (name left, score right in mono), "Passed n of 12", the canary count with a canary chip if non-zero, and the scripted-input line.
- Bottom strip, full width: "Self-reported by the page, unverified" and the site host.

The renderer waits for both font families to load before drawing, or the image falls back to system fonts. The page cannot set a per-run Open Graph image, because there is no server. The site's static Open Graph image is a sample card labelled "Sample".

## Edge states

All edge states, from empty screens to failures, use the same panel: an icon drawn from hairlines, one sentence of what happened, one action.

| State | Copy | Action |
| --- | --- | --- |
| Report with no run in this tab | "No run in this tab yet." | Start the gauntlet |
| Level module loading | Material panel shows the ruler tick for this level, static, and "Loading level 4" after 300 ms | None |
| Level module failed to load | "Level 4 did not load. Your progress in this tab is kept." | Reload level |
| Share link malformed | "This report link is damaged and cannot be read." | Start the gauntlet |
| Share link too long | "This report link is longer than any real report and was not read." | Start the gauntlet |
| Share link from an unknown codec version | "This report was made by a newer version of Gauntlet." | Open the scoring page |
| Share link from a retired course | Card renders with a banner: "Course c0 is retired. Scores use its own rules." | None |
| Share link checksum mismatch | Card renders with a banner: "This link was edited after it was made. Showing it as is." | None |
| Share image failed | "The image could not be made in this browser. The link still works." | Copy link |
| Leaderboard empty | "No entries yet. Entries are added by pull request." | How to add a run |

## Human mode

Agents get the default path. People opt in.

- The start page has one primary button, Start the gauntlet. Under it, a text link: "Doing it yourself? Start in human mode." The mode is self-declared and printed on the report.
- Human mode adds a keyboard hint line under each task band, and a Skip level button at the right of the task band. Skipped levels show as skipped.
- On Sight levels, human mode states plainly that the level needs sight and cannot be done with a screen reader, next to the Skip button.
- Focus moves to the level heading on every level change. Feedback ("Pass", "Not yet, 2 attempts left") is announced through a polite live region.
- Focus ring: 2 px `--focus` outline with a 2 px offset, on every interactive element including canvas cell buttons and board handles.
- No visible timer during a run, so people are not rushed. Time appears on the report only.

## Copy

Plain, short, sentence case. Numbers as digits. No exclamation marks, no celebration on pass, no shame on fail. Pass feedback is "Pass". Fail feedback states attempts left. The report never calls a run good or bad.
