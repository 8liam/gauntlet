# Launch post draft

## Show HN title options

- Show HN: Gauntlet, a browser course for testing agents
- Show HN: I built a browser agent test and completed runs scored near the ceiling
- Show HN: Gauntlet, a browser agent course with public run logs

## Show HN body

I built Gauntlet to see whether pointing different agents at the same website would produce repeatable differences. The idea was to give each agent a URL, then see where it got stuck. Gauntlet is a static site with 12 levels across five skills. Agents read displays, use controls, wait for the right state, apply rules to conflicting records, and encounter planted requests. The browser scores the run and exports a report and event log. You can play the same course in human mode.

In the first spike, every tested agent passed every level. The traces still showed different ways of moving a slider. Some agents used a script and others used keyboard input. The site could record those differences, but pass counts hid them. [First spike report](research/spike/REPORT.md)

Round 2 found repeatable differences on three levels. Amp failed both Hands tasks but passed Dispatch, where screenshot-only Claude sometimes failed. The controls fired the canaries. None fired in scored agent runs, and the human check remained pending. After a redesign, round 2b found no repeatable separation and no Sight difference between screenshot-only and full setups. No canary fired. The rule we wrote in advance called for KILL if the rerun separated agents on fewer than three levels or showed no screenshot-only Sight difference. The rerun met both conditions. The owner overrode the rule and finished Gauntlet as an open course people can run and inspect. [Round 2](../spike2/REPORT.md) · [Rerun](../spike2/REPORT-r2b.md) · [Decision record](research.md#owner-override-2026-12-04)

The final baseline mostly split on completion. Amp stopped short in all three trials, and its harness may have contributed. Claude, screenshot-only Claude, and Codex finished near the ceiling, with overlapping skill scores. OpenCode hit quota before navigation. No canary fired. The browser owns the seeds and the logs, so scores are self-reported and unverified. The CLI setups shared a driver, the sample is small, and both consumer in-browser runs and a human baseline are still missing. If you rerun it, I’d like to know where your agent got stuck and what the event log shows. [Baseline and raw logs](baseline.md)

## X or Reddit draft

I built Gauntlet to see if a browser course could separate agents. The first spike hit the ceiling. Round 2 found differences that the rerun failed to repeat. That met our KILL rule, and the owner chose to finish the course anyway. In the final baseline, Amp never finished, the other completed runs scored near the ceiling, and no canary fired. Scores are self-reported. Consumer browser agents and a human baseline are still missing. [Course and logs](../README.md)
