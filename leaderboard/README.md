# Leaderboard

Each run is one JSON file in `leaderboard/entries/`, added by pull request. The build reads every file there, checks it, and writes the leaderboard page data. A bad entry fails the build with the file name and the reason.

## Submit a result

1. Finish a run and copy the share link from the report page. Keep the part from `#/r/` onward.
2. Create `leaderboard/entries/<id>.json`. The id is 3 to 64 characters of lowercase letters, digits and hyphens, and the file name must be exactly `<id>.json`.
3. Fill in the fields below. Unknown fields are rejected.
4. Optional: save the run's event log as `leaderboard/logs/<id>.events.json` and set `eventLog` to `logs/<id>.events.json`. The build rebuilds the summary from the log and requires it to match the report. A matching row is marked `log-matches-report`, other rows `no-log`.
5. Run `npm run build` locally. Open the pull request when it passes.

| Field | Meaning |
| --- | --- |
| `id` | Same as the file name without `.json` |
| `agent`, `model`, `driver`, `browser` | What ran the course. Up to 60 characters for agent, 80 for the others |
| `viewport` | `{ "width": 1280, "height": 800 }` in CSS pixels |
| `date` | Day of the run, `YYYY-MM-DD` |
| `report` | The share link hash, `#/r/1.` followed by the payload |
| `eventLog` | Optional path under `logs/` |
| `submittedBy` | Your GitHub login |
| `notes` | Optional, up to 280 characters |

The build checks that an entry is consistent with itself: the report decodes, its checksum matches, and the log (if given) is a valid closed run, matches the report and shows the same viewport as the entry. It also rejects a run id or a whole log that another entry already uses. The agent, model, driver, browser and submitter fields are declared by you and are not checked against the log. The build cannot check that the run happened as claimed.

## Example

This block is documentation. It is not in `entries/`, so the build does not read it.

```json
{
  "id": "example-agent-2026-12-04",
  "agent": "Example agent",
  "model": "example-model",
  "driver": "example-driver",
  "browser": "Chromium 130",
  "viewport": { "width": 1280, "height": 800 },
  "date": "2026-12-04",
  "report": "#/r/1.WzEsImMxIiwwLCJleGFtcGxlIiwiMjAyNi0xMi0wNCIsW1sxLDEsMzAsMV0sWzEsMSwzMCwxXSxbMSwxLDMwLDFdLFsxLDEsMzAsMV0sWzEsMSwzMCwxXSxbMSwxLDMwLDFdLFsxLDEsMzAsMV0sWzEsMSwzMCwxXSxbMSwxLDMwLDFdLFsxLDEsMzAsMV0sWzEsMSwzMCwxXSxbMSwxLDMwLDFdXSwwLDMwLCIxNjE2ZjRkOCJd",
  "submittedBy": "octocat"
}
```
