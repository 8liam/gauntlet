# Launch checklist

## Before posting

- [ ] Deploy the static Vite build to Vercel Hobby with no environment variables. Use the repo's `vercel.json` headers. Check the start page, report and share link over HTTPS. [Deploy instructions](../README.md#deploy)
- [ ] Replace the URL placeholder in the README agent instruction with the stable HTTPS URL. Add the demo and repository links to the launch drafts.
- [ ] Rerun the CLI baseline on the deployed URL. Use the same prompt with the URL changed. Record the course revision, agent versions, models, driver, browser, viewport, and date. Save raw logs, timeouts and quota errors, then replay the captured reports. Update the baseline and launch copy with the deployed results. [Baseline method](baseline.md#method)
- [ ] Record a human baseline in a fresh browser profile. Use the visible page only and complete the course without skipping. Save the report, event log and first-attempt outcomes. Have another person independently interpret Release packet and record both readings. [Owner trials](../spike2/REPORT.md#owner-trials) · [Fairness requirements](LEVELS.md#open-before-ship)
- [ ] Run Claude in Chrome with browser control and ChatGPT in agent mode in separate fresh sessions. Confirm each browser can reach the deployment and give each only the agent instruction with the deployed URL. Keep the run tab open after the agent stops. Retrieve the JSON from its browser downloads. Use the deployed report's **Save event log** control for completed runs and retain any partial evidence. Record product, visible model and version, browser version, viewport, date, and any access or confirmation interruptions. [Spike owner trial procedure](../spike2/REPORT.md#owner-trials)
- [ ] Add and verify `og:title`, `og:description`, `og:url` and `og:image` in the deployed HTML. Check that the image loads from its absolute HTTPS URL and that the preview reflects the course.
- [ ] Check that the hero GIF and still image are legible. For a shorter walkthrough, use a real run and its actual report. [Hero recording](assets/HERO-NOTES.md) · [Demo script](demo-script.md)
- [ ] Take down temporary spike and preview servers after capturing evidence. Stop any managed tailnet preview with `scripts/serve-tailnet.sh stop`. Check that the temporary endpoints no longer respond. [Running guide](RUNNING.md)

## Launch sequence and channels

The audience brief recommends this order. The sequence, its effect on reach, and what drove past launches are unverified. [Audience and launch brief](research/audience.md)

- [ ] Make the stable demo and README available first.
- [ ] Share a short founder post on X or Bluesky with the GIF and repo link.
- [ ] Submit Show HN with a title that states the test and links to a working demo.
- [ ] Share in relevant agent and browser communities, including a relevant Reddit community if its rules allow it. Include the setup and invite independent reruns.
- [ ] Offer a technical write-up to engineering and design audiences. Cover the scoring, failed gate and owner override.
- [ ] Post a follow-up with fixes, limits, and any independent results that disagree.

## Numbers and where they come from

| Number or identifier used | Where it comes from |
| --- | --- |
| Five skills and 12 levels | The skill columns and level order in [the baseline](baseline.md#trials). |
| Course `c1` and December 4 to 5, 2026 | The course and trial dates in [the baseline](baseline.md). |
| Hero caption values `2.1.325`, `5.5`, `1×`, `12 of 12` and `2:09.2` | [Suggested README caption](assets/HERO-NOTES.md#suggested-readme-caption). |
| CLI versions `2.1.325`, `0.169.0`, `0.0.1793246451-g9e5ffe`, `2.3.0`, and requested model IDs | [Baseline method](baseline.md#method). |
| Complete and logged trial counts `3/3`, `0/3`, `0/0`. Pass counts `12`, `11 to 12`, `1 to 6`. Skill values and ranges `100`, `73 to 87`, `80 to 100`, `67 to 87`. | [Baseline comparison table](baseline.md#what-separated-agents-if-anything). |
| Raw log labels ending in `1`, `2` or `3` | Trial IDs in [the baseline trial table](baseline.md#trials). |
| Amp incomplete across three trials, both Sight levels passed on the first try in all complete runs, one missed pass on Seal, and zero canaries fired | [Baseline comparison](baseline.md#what-separated-agents-if-anything) and [canary counts](baseline.md#canaries). |
| Round 2, three separating levels, two Hands tasks failed by Amp, and zero scored agent canaries | [Round 2 threshold and trials](../spike2/REPORT.md#go-threshold). |
| Round 2b, fewer than three levels as a KILL condition, zero repeatably separating levels, zero Sight differences, and zero canaries | [Rerun outcome and pre-committed rule](../spike2/REPORT-r2b.md#outcome) and [rerun report](../spike2/REPORT-r2b.md). |
