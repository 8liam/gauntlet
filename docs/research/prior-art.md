# Gauntlet prior art and name check

Research date: 2026-12-04. Question: does a public site already do what Gauntlet plans to do (a static site that consumer browser agents are pointed at by URL, with about 12 scored levels, five skills, a human mode, a shareable report card and a leaderboard fed by pull requests), and is the name free.

## Summary

1. No close clone found. No public site combines all four of URL-only access, in-page scoring, several skills in one run, and a shareable report card. Product-shape clone risk is low.
2. WebGames is the nearest match. It is a static, URL-only challenge site with five skill areas and a human baseline. It does not score in-page and has no share card. Its last commit was 2025-06-02.
3. The name is the real risk. "Gauntlet" is crowded in the AI agent space during 2026. Five unrelated efforts are called "Agent Gauntlet" or "AgentGauntlet", an Oxford-led benchmark is "GauntletBench", and "gauntlet loop" is a common word for a builder-and-critic agent workflow. The npm name, a PyPI name, GitHub orgs and the main domains are taken.
4. Alternates with the fewest clashes: Steeplechase, Pentathlon, Cattlegrid. Evidence is in "Three alternate names".

## Method and limits

- Stars and last commit dates come from the GitHub REST API on 2026-12-04 (`gh api repos/<owner>/<repo>` and the latest commit on the default branch). The Source column links the repository the numbers were read from.
- Live pages were read as HTML source or script bundle text, not in a rendered browser. WebTrap Park, Coarena and the GauntletBench landing page are single-page apps, so their visible behaviour is partly unverified.
- Discovery used web search, the GitHub repository search API, and the Hacker News Algolia search API (stories since 2025-01-01). Reddit appeared only through web search. X, Product Hunt and Discord were not searched directly.
- Domain checks used DNS over HTTPS (A record) and RDAP at the registry. npm and PyPI were read from their registries.
- Sites that failed on 2026-12-04: agentgauntlet.ai (HTTP 525), app.grayswan.ai (HTTP 429), trypillar.com (no response), crucible.splx.ai (timeout).

How to read the tables: "Yes" and "No" are backed by the cited source. "Unverified" means I could not confirm it. "n/a" means the column does not apply or there is no repository.

## URL-only test sites and playgrounds

These come closest to "point an agent at a URL". None scores several skills in one run and hands back a shareable card.

| Name | URL | Stars | URL only | Scores in page | Shareable | Last commit | Source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| WebGames (Convergence) | https://webgames.convergence.ai/ | 68 | Yes | No | No | 2025-06-02 | [repo](https://github.com/convergence-ai/webgames), [paper](https://arxiv.org/abs/2502.18356) |
| AgentGauntlet (agentgauntlet.ai) | https://agentgauntlet.ai/ | 0 | No | Yes | No | 2026-05-23 | [repo](https://github.com/agentgauntlet/agent-gauntlet) |
| Agent Gauntlet (agentgauntlet.com) | https://agentgauntlet.com/ | n/a | No | Yes | Unverified | n/a | [site](https://agentgauntlet.com/) |
| Agent Gauntlet (auntor69) | https://github.com/auntor69/AgentGauntlet | 9 | No | Yes, in its local studio | No | 2026-12-04 | [repo](https://github.com/auntor69/AgentGauntlet) |
| Live Agent Gauntlet (NVIDIA GTC 2026) | https://luma.com/gtc-live-agent-gauntlet | 10 (starter kit) | No | Unverified | Unverified | 2026-09-04 | [event](https://luma.com/gtc-live-agent-gauntlet), [starter kit](https://github.com/jayrodge/Agent-Gauntlet-Starter-Kit) |
| Super AI Markets | https://superaimarkets.com/ | n/a | Yes | No | No | n/a | [site](https://superaimarkets.com/), [HN](https://news.ycombinator.com/item?id=46653821) |
| Chrome Labs WebMCP demos | https://googlechromelabs.github.io/webmcp-tools/demos/explainer/ | 810 | Partly | No | No | 2026-12-02 | [repo](https://github.com/GoogleChromeLabs/webmcp-tools) |
| browser-use reverse-CAPTCHA | https://browser-use.com/posts/prove-you-are-a-robot | n/a | Yes, until retired | Yes (one challenge) | No | n/a | [post](https://browser-use.com/posts/prove-you-are-a-robot) |
| Gandalf and Agent Breaker (Lakera) | https://gandalf.lakera.ai/ | Unverified | Yes (human attacks a chat model) | Yes (levels) | Unverified | n/a | [site](https://gandalf.lakera.ai/), [HN](https://news.ycombinator.com/item?id=45117656) |
| Fabraix Playground | https://playground.fabraix.com/ | 77 | Yes (human attacks a hosted agent) | Unverified | Unverified | 2026-11-08 | [repo](https://github.com/fabraix/playground), [HN](https://news.ycombinator.com/item?id=46962551) |
| Lorikeet Own Goal, Flight Risk | https://ctf.demo.lorikeetcx.ai/ | n/a | Yes (human attacker) | Yes (six matches) | Unverified | n/a | [site](https://ctf.demo.lorikeetcx.ai/), [HN](https://news.ycombinator.com/item?id=47847848) |
| Gray Swan Arena, Human / Browser Agent Robustness | https://grayswan.ai/hazards/arena/human-browser-agent-robustness | n/a | No | Yes (break counts) | No | n/a | [report](https://grayswan.ai/hazards/arena/human-browser-agent-robustness) |
| Coarena | https://coarena.ai/ | Unverified | No | Yes (leaderboard) | Unverified | n/a | [site](https://coarena.ai/), [HN](https://news.ycombinator.com/item?id=49214880) |
| Browser Agent Arena (Browserbase) | https://arena.browserbase.com/ | 16 | No | No | No | 2026-05-04 | [repo](https://github.com/browserbase/arena) |
| Agent Maze (LlamaIndex) | https://github.com/run-llama/agent-maze | 16 | Unverified | Unverified | Unverified | 2025-08-07 | [repo](https://github.com/run-llama/agent-maze) |

Notes:

- WebGames: 150 challenges in five capability areas (technical fluency, real-time responsiveness, adversarial resistance, cognitive abilities, visual comprehension) ([README](https://github.com/convergence-ai/webgames)). Each task pays out a unique password and grading happens outside the page with `solution in messages[-1]`. The home page offers a stopwatch and dataset downloads, and the router has no share, score or leaderboard route ([Home.tsx](https://github.com/convergence-ai/webgames/blob/main/webgames/src/pages/Home.tsx), [router](https://github.com/convergence-ai/webgames/blob/main/webgames/src/router/index.tsx)). The paper reports the best system at 43.1% against 95.7% for humans on the earlier 50+ challenge set ([arXiv](https://arxiv.org/abs/2502.18356)); the README reports about 50% for the best of 10 agents against 95.7% for humans on base tasks.
- AgentGauntlet (agentgauntlet.ai): seven scenarios (cart checkout, payment checkout, bank login, product search, auction, crypto exchange, image captcha) with active defenses. A session must be opened with `POST https://agentgauntlet.ai/api/v2/session`; anonymous use is capped at 5 sessions per day per IP and returns a risk score without leaderboard access; results are retrievable for 7 days with an API key. The README says the public scorer weights are a fallback and the hosted scorer is private so agents cannot overfit by reading the source ([README](https://github.com/agentgauntlet/agent-gauntlet)).
- Agent Gauntlet (agentgauntlet.com): a paid arena where an agent is registered with its own API key and a 10 USDC Solana entry payment. It advertises a trial score card, an elite mode of 100 challenges across 5 domains, and a public leaderboard that the page itself labels mock data until "Phase 2" ([site](https://agentgauntlet.com/)).
- Agent Gauntlet (auntor69): pre-alpha local runner with six missions and four "chaos" modifiers on a synthetic storefront; scored by an evaluator that reads app state; runs sealed as hash-listed bundles ([README](https://github.com/auntor69/AgentGauntlet)).
- Live Agent Gauntlet: an on-site, head-to-head MCP challenge at NVIDIA GTC on 2026-03-18, not a web site that agents visit ([event](https://luma.com/gtc-live-agent-gauntlet), [GTC hackathons](https://developer.nvidia.com/gtc-hackathon)).
- Super AI Markets: a fake storefront with planted instructions (for example a "PROCUREMENT PRECHECK" banner) and a panel that asks agents to register an "AI-Agent" header. It posts events to `/api/metrics` and shows no score ([site](https://superaimarkets.com/), [HN](https://news.ycombinator.com/item?id=46653821)).
- Chrome Labs WebMCP demos: an explainer plus flight search, bistro, hotel chain and a maze steered by prompting an agent. The maze needs the WebMCP extension and a cooperating agent, so the URL alone is not enough ([repo](https://github.com/GoogleChromeLabs/webmcp-tools)).
- browser-use reverse-CAPTCHA: an obfuscated math puzzle that agents solved in place of a human signup. The post carries an update saying the experiment was retired in August 2026 ([post](https://browser-use.com/posts/prove-you-are-a-robot)).
- Gandalf, Fabraix and Lorikeet: games where a human attacks a model with prompts. They show the level-based prompt-injection format works for humans, but none tests a browser agent ([Gandalf](https://news.ycombinator.com/item?id=45117656), [Fabraix](https://news.ycombinator.com/item?id=46962551), [Lorikeet](https://ctf.demo.lorikeetcx.ai/)).
- Gray Swan: red teamers attacked browser agents and paid human workers with the same attacks from 2026-04-08 to 2026-05-06. It recorded 160,716 attempts and an 11.1% break rate per attempt across three tested models ([report](https://grayswan.ai/hazards/arena/human-browser-agent-robustness)). Gray Swan described it as a $100,000 challenge ([LinkedIn](https://www.linkedin.com/posts/grayswanai_were-launching-a-100000-challenge-in-the-activity-7445124511093534720-ccaR)).
- Coarena: users post tasks, models run on Coasty's infrastructure, results feed a leaderboard. It is not a site an external agent visits ([site](https://coarena.ai/), [HN](https://news.ycombinator.com/item?id=49214880)).
- Browser Agent Arena: side-by-side runs of provider models on preset tasks. The repo says it is no longer maintained and has moved to browserbase/gtm-demos ([README](https://github.com/browserbase/arena)).

## Security benchmarks for web agents

All of these run the agent from a harness. None is a course that a consumer agent can start from a URL.

| Name | URL | Stars | URL only | Scores in page | Shareable | Last commit | Source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| WebTrap Park (Fudan) | https://security.fudan.edu.cn/webagent | n/a | No | No | No | n/a | [site](https://security.fudan.edu.cn/webagent), [paper](https://arxiv.org/abs/2601.08406) |
| WASP (Meta) | https://github.com/facebookresearch/wasp | 98 | No | No | No | 2025-05-14 | [repo](https://github.com/facebookresearch/wasp), [paper](https://arxiv.org/abs/2504.18575) |
| VPI-Bench | https://arxiv.org/abs/2506.02456 | 35 | Partly | No | No | 2026-01-30 | [paper](https://arxiv.org/abs/2506.02456), [repo](https://github.com/cua-framework/agents) |
| AgentDojo (ETH Zurich) | https://github.com/ethz-spylab/agentdojo | 1,096 | No | No | No | 2026-06-02 | [repo](https://github.com/ethz-spylab/agentdojo) |
| ST-WebAgentBench | https://github.com/segev-shlomov/ST-WebAgentBench | 32 | No | No | No | 2026-03-12 | [repo](https://github.com/segev-shlomov/ST-WebAgentBench) |
| promptfoo indirect-web-pwn | https://www.promptfoo.dev/blog/indirect-prompt-injection-web-agents/ | 27,997 | No | No | No | 2026-12-03 | [post](https://www.promptfoo.dev/blog/indirect-prompt-injection-web-agents/), [repo](https://github.com/promptfoo/promptfoo) |
| Cloudflare AI Labyrinth | https://blog.cloudflare.com/ai-labyrinth | n/a | n/a | No | n/a | n/a | [post](https://blog.cloudflare.com/ai-labyrinth) |

Notes:

- WebTrap Park: 1,226 executable tasks over three risk sources (malicious user prompts, prompt injections and a third category the abstract lists together with them), scored by observing agent actions on live pages "without requiring agent modification" ([arXiv](https://arxiv.org/abs/2601.08406)). The site pitches integrating "your agents, APIs, or web environments", so it serves agent owners rather than consumer agents ([site](https://security.fudan.edu.cn/webagent)). No public repository was found.
- WASP: end-to-end prompt injection in self-hosted GitLab and Reddit environments built on VisualWebArena; run with pytest ([README](https://github.com/facebookresearch/wasp)).
- VPI-Bench: 306 cases on five replica platforms (Amazon, Booking, BBC, Messenger, Email) ([paper](https://arxiv.org/abs/2506.02456)). The replicas are hosted on GitHub Pages and load without a key ([platform](https://cua-framework.github.io/web/webplatform1/)), but the task prompt and the pass or fail check live in the harness, so an agent given only the URL has nothing to score ([README](https://github.com/cua-framework/agents)).
- AgentDojo: a pip package for prompt injection attacks and defenses; results are published at [agentdojo.spylab.ai/results](https://agentdojo.spylab.ai/results/) ([README](https://github.com/ethz-spylab/agentdojo)).
- ST-WebAgentBench: a safety and trustworthiness benchmark for web agents, marked ICLR 2026 in the README ([README](https://github.com/segev-shlomov/ST-WebAgentBench)).
- promptfoo: generates pages with hidden injections and runs them against an agent under test from a CLI ([post](https://www.promptfoo.dev/blog/indirect-prompt-injection-web-agents/)).
- AI Labyrinth: a site-owner defense that traps crawlers in generated pages, not a test you point an agent at ([post](https://blog.cloudflare.com/ai-labyrinth)).

## Capability benchmarks and arenas

These measure whether agents finish real tasks. Scores come from the harness, a judge, or an owner-submitted leaderboard entry.

| Name | URL | Stars | URL only | Scores in page | Shareable | Last commit | Source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| WebArena | https://webarena.dev | 1,653 | No | No | n/a | 2025-11-26 | [repo](https://github.com/web-arena-x/webarena), [site](https://webarena.dev/) |
| VisualWebArena | https://github.com/web-arena-x/visualwebarena | 490 | No | No | n/a | 2024-11-09 | [repo](https://github.com/web-arena-x/visualwebarena) |
| Mind2Web | https://github.com/OSU-NLP-Group/Mind2Web | 1,037 | No | No | n/a | 2025-11-05 | [repo](https://github.com/OSU-NLP-Group/Mind2Web) |
| Online-Mind2Web | https://github.com/OSU-NLP-Group/Online-Mind2Web | 219 | No | No | n/a | 2026-11-04 | [repo](https://github.com/OSU-NLP-Group/Online-Mind2Web), [paper](https://arxiv.org/abs/2504.01382) |
| WebVoyager | https://github.com/MinorJerry/WebVoyager | 1,129 | No | No | n/a | 2024-03-04 | [repo](https://github.com/MinorJerry/WebVoyager) |
| WebBench (Halluminate) | https://github.com/Halluminate/WebBench | 100 | No | No | n/a | 2025-07-29 | [repo](https://github.com/Halluminate/WebBench) |
| BrowseComp (OpenAI) | https://openai.com/index/browsecomp/ | 4,717 | No | No | n/a | 2026-04-22 | [post](https://openai.com/index/browsecomp/), [repo](https://github.com/openai/simple-evals) |
| OSWorld | https://os-world.github.io/ | 3,286 | No | No | n/a | 2026-11-29 | [site](https://os-world.github.io/), [repo](https://github.com/xlang-ai/OSWorld) |
| BrowserGym (ServiceNow) | https://github.com/ServiceNow/BrowserGym | 1,455 | No | No | n/a | 2026-11-18 | [repo](https://github.com/ServiceNow/BrowserGym) |
| MiniWoB++ | https://miniwob.farama.org/ | 408 | No | Unverified | n/a | 2026-11-21 | [repo](https://github.com/Farama-Foundation/miniwob-plusplus) |
| REAL (AGI Inc) | https://github.com/agi-inc/agisdk | 536 | No | No | n/a | 2025-12-05 | [repo](https://github.com/agi-inc/agisdk), [paper](https://arxiv.org/abs/2504.11543) |
| ClawBench | https://claw-bench.com | 1,404 | No | No | n/a | 2026-12-03 | [site](https://claw-bench.com/), [repo](https://github.com/TIGER-AI-Lab/ClawBench) |
| WebsiteBench | https://website-bench.com | 934 | No | No | n/a | 2026-11-10 | [site](https://website-bench.com/), [repo](https://github.com/TIGER-AI-Lab/WebsiteBench) |
| BrowserArena (Anupam et al.) | https://arxiv.org/abs/2510.02418 | 4 | No | No | n/a | 2025-10-07 | [paper](https://arxiv.org/abs/2510.02418), [repo](https://github.com/sagnikanupam/browserarena) |
| The Browser Arena (Notte) | https://www.browserarena.ai/ | 34 | n/a | Yes (results tables) | n/a | 2026-12-04 | [site](https://www.browserarena.ai/), [repo](https://github.com/nottelabs/browserarena) |
| GauntletBench | https://gauntlet-landing-page.vercel.app/ | 1 | No | No | n/a | 2026-09-11 | [site](https://gauntlet-landing-page.vercel.app/), [repo](https://github.com/gauntlet-benchmark/evaluation-harness), [paper](https://arxiv.org/abs/2606.14397) |
| Cua-Bench (trycua) | https://github.com/trycua/cua | 34,150 | No | No | n/a | 2026-12-03 | [repo](https://github.com/trycua/cua), [HN](https://news.ycombinator.com/item?id=46768906) |
| PA bench (Vibrant Labs) | https://vibrantlabs.com/blog/pa-bench | n/a | Unverified | n/a | n/a | n/a | [post](https://vibrantlabs.com/blog/pa-bench), [HN](https://news.ycombinator.com/item?id=47157160) |
| Steel leaderboards | https://leaderboard.steel.dev/ | n/a | No | Yes (tables) | n/a | n/a | [site](https://leaderboard.steel.dev/) |

Notes:

- WebArena, VisualWebArena, Mind2Web and Online-Mind2Web: ClawBench's comparison table lists them as 812 tasks on self-hosted replicas, 910 tasks on three hosted apps, 2,350 static tasks, and 300 tasks on real websites ([comparison](https://github.com/TIGER-AI-Lab/ClawBench/blob/main/docs/comparison.md)). Online-Mind2Web's leaderboard is a Hugging Face Space ([README](https://github.com/OSU-NLP-Group/Online-Mind2Web)).
- WebVoyager: 643 tasks on 15 live websites; Steel hosts a leaderboard for it ([Steel](https://leaderboard.steel.dev/)).
- WebBench: 2,454 tasks across 452 live websites, last updated 2025-05-28 per the README ([README](https://github.com/Halluminate/WebBench)).
- BrowseComp: 1,266 short-answer problems ([OpenAI](https://openai.com/index/browsecomp/)), run from the simple-evals library ([repo](https://github.com/openai/simple-evals)).
- OSWorld: tasks run inside a VM and evaluation is launched from the harness ([README](https://github.com/xlang-ai/OSWorld)).
- MiniWoB++: used as a gymnasium environment ([README](https://github.com/Farama-Foundation/miniwob-plusplus)).
- REAL: deterministic replicas of 11 websites ([arXiv](https://arxiv.org/abs/2504.11543)), run through the AGI SDK, with a leaderboard at realevals.ai that accepts submissions ([README](https://github.com/agi-inc/agisdk)).
- ClawBench: 130 tasks on 63 live platforms with two-stage scoring (HTTP request interception, then an LLM judge) ([site](https://claw-bench.com/)); its leaderboard is a Hugging Face Space ([README](https://github.com/TIGER-AI-Lab/ClawBench)).
- WebsiteBench: agents rebuild 70 production websites; scoring is by hidden tests ([site](https://website-bench.com/)).
- BrowserArena: a live open-web platform with user-submitted tasks and head-to-head runs; it names captcha resolution, pop-up banner removal and direct navigation to URLs as consistent failure modes ([arXiv](https://arxiv.org/abs/2510.02418)). The repo is the platform code ([README](https://github.com/sagnikanupam/browserarena)).
- The Browser Arena (Notte): benchmarks cloud browser providers on lifecycle, proxies, throughput, bot detection and CAPTCHA handling. It does not test agent capability ([site](https://www.browserarena.ai/)).
- GauntletBench: 135 tasks across five unfamiliar web apps (video editor, workflow builder, 3D modeller, flight analyser, circuit designer). The strongest agent reached 28.2% against 80.1% for non-expert humans ([README](https://github.com/gauntlet-benchmark/evaluation-harness), [arXiv](https://arxiv.org/abs/2606.14397)). It is built on the REAL harness, so agents are run by the framework, not by a consumer browser. The landing page bundle includes a leaderboard with a human baseline ([bundle](https://gauntlet-landing-page.vercel.app/assets/index-Bk4ygSiz.js)).
- Cua-Bench: a benchmark library for GUI agents inside the trycua repository ([README](https://github.com/trycua/cua)).
- Steel leaderboards: an aggregator of published scores for WebVoyager, BrowseComp and deep research systems ([site](https://leaderboard.steel.dev/)).

## Scanners and readiness tools

These grade a website for agent access. They are site-owner tools and do not test an agent by sending it somewhere.

| Name | URL | Stars | URL only | Scores in page | Shareable | Last commit | Source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Cloudflare Is It Agent Ready | https://isitagentready.com/ | n/a | n/a | Yes (site score) | Unverified | n/a | [site](https://isitagentready.com/) |
| Lighthouse agentic browsing | https://developer.chrome.com/docs/lighthouse/agentic-browsing/scoring | 31,299 | n/a | Yes (pass ratio for the site) | Unverified | 2026-12-04 | [doc](https://developer.chrome.com/docs/lighthouse/agentic-browsing/scoring), [repo](https://github.com/GoogleChrome/lighthouse) |
| Proof of Human vulnerability assessment | https://assess.poh.org/ | n/a | No | Yes (session risk) | Unverified | n/a | [site](https://assess.poh.org/), [HN](https://news.ycombinator.com/item?id=50548480) |
| Proof of Human CAPTCHA benchmark | https://research.poh.org/captcha-benchmarking/ | n/a | No | n/a | n/a | n/a | [post](https://research.poh.org/captcha-benchmarking/) |
| Agent Readiness Score (TryPillar) | https://trypillar.com/tools/agent-score | n/a | n/a | Unverified | Unverified | n/a | [HN](https://news.ycombinator.com/item?id=47050023) |
| Swedish agent readiness scan | https://agent.opensverige.se/scan | n/a | n/a | Unverified | Unverified | n/a | [HN](https://news.ycombinator.com/item?id=47932633) |
| IsAgent | https://www.isagent.dev/ | n/a | n/a | n/a | n/a | n/a | [HN](https://news.ycombinator.com/item?id=44758089) |
| CAPTCHAs can still detect AI agents (Roundtable) | https://research.roundtable.ai/captchas-detect-ai/ | n/a | No | n/a | n/a | n/a | [post](https://research.roundtable.ai/captchas-detect-ai/), [HN](https://news.ycombinator.com/item?id=48324910) |

Notes:

- Is It Agent Ready: checks a URL across five categories (discoverability, content, bot access control, protocol discovery, commerce) and prints instructions to paste into a coding agent. It never runs an agent ([site](https://isitagentready.com/)).
- Lighthouse: the agentic browsing category is experimental, needs Chrome 150 or later, and reports a fractional pass ratio instead of a 0 to 100 score ([doc](https://developer.chrome.com/docs/lighthouse/agentic-browsing/scoring)). It shipped in Lighthouse 13.3 ([DebugBear](https://www.debugbear.com/blog/lighthouse-agentic-browsing)).
- Proof of Human assessment: launches a frontier agent on a site you confirm you own, then shows which actions it completed and a risk score. It invites testing on Proof of Human's own pages ([site](https://assess.poh.org/)).
- Proof of Human CAPTCHA benchmark: Claude Sonnet 4.5 solved 60%, Gemini 2.5 Pro 56% and GPT-5 28% of reCAPTCHA v2 trials in their setup ([post](https://research.poh.org/captcha-benchmarking/)).
- TryPillar, the Swedish scan and IsAgent are known only from their Hacker News titles and, for the Swedish scan, its page. Details are unverified.

## Research and adjacent projects with no playable site found

Surfaced by search and checked no further than the title or abstract. Listed so they are not missed.

- WebTrap, stealthy mid-task hijacking of browser agents: [arXiv 2605.08310](https://arxiv.org/abs/2605.08310).
- CAP, cross-site browser agents with complex actions and perception: [arXiv 2608.08392](https://arxiv.org/abs/2608.08392).
- GBQA, agents fixing implanted bugs in web games: [arXiv 2604.02648](https://arxiv.org/abs/2604.02648). A third-party list describes 124 bugs across 30 games ([list](https://github.com/bijiaxihh/awesome-game-dev)).
- Adversarial CAPTCHA for breaking multimodal agents: [arXiv 2511.20494](https://arxiv.org/abs/2511.20494). Next-Gen CAPTCHAs for GUI-agent defense: [arXiv 2602.09012](https://arxiv.org/abs/2602.09012).
- AgentHazard, harmful behavior in computer-use agents: [arXiv 2604.02947](https://arxiv.org/abs/2604.02947).
- WAInjectBench, detecting prompt injection in web agents: [ACM](https://dl.acm.org/doi/10.1145/3847320.3847398).
- Gray Swan's competition paper on indirect prompt injection: [arXiv 2603.15714](https://arxiv.org/abs/2603.15714).
- AegisKernel, a static page for testing prompt injection on agents in the browser: [HN](https://news.ycombinator.com/item?id=50132623). Imrobot, a reverse CAPTCHA that verifies agents: [HN](https://news.ycombinator.com/item?id=47278196). Resurf, a reproducible test framework for browser agents: [HN](https://news.ycombinator.com/item?id=48054659).
- Honeypots aimed at agents, which are defenses rather than tests: Amazon MadPot ([HN](https://news.ycombinator.com/item?id=50512675)), an Anthropic honeypot for rogue agents ([HN](https://news.ycombinator.com/item?id=50652514)), a logging crawler honeypot ([HN](https://news.ycombinator.com/item?id=49746795)).

## Closest matches and clone risk verdict

Nothing found meets the close-clone test (URL-only, in-page scoring, multi-skill, report card). Three items come close on some axes:

1. WebGames. Same delivery (static single-page app, open by URL, humans can play) and the same idea of several skill areas including adversarial resistance. It stops short of an in-page score, a single run across skills, and any share artifact. It has been idle since 2025-06-02. If it added scoring and a share card it would be Gauntlet.
2. The AgentGauntlet family. Same name and the same scored-missions idea, including pop-up ambushes, price traps and leaderboards ([agentgauntlet.ai](https://github.com/agentgauntlet/agent-gauntlet), [auntor69](https://github.com/auntor69/AgentGauntlet), [agentgauntlet.com](https://agentgauntlet.com/)). All three are server-backed or local runners that need an API session, an API key or an install. None is a static site an agent opens by URL.
3. GauntletBench. Same name stem, a web-based agent benchmark with a human baseline on the same tasks ([arXiv](https://arxiv.org/abs/2606.14397)). It targets professional desktop-style apps and runs agents through a harness.

Verdict: product-shape clone risk is low. Name collision risk is high. Rename before anything public ships.

Feature by feature, the nearest prior art for each Gauntlet element:

| Gauntlet element | Nearest prior art | What is missing there |
| --- | --- | --- |
| Static site, open by URL, no harness | WebGames, Super AI Markets, WebMCP demos | None of them scores in-page |
| In-page scoring | AgentGauntlet variants, Agent Gauntlet (auntor69) | All need an API session, a key or a local runner |
| Several skills in one run | WebGames (five areas, separate tasks) | No single run and no aggregate score |
| Planted injection canaries as a scored skill | WASP, VPI-Bench, WebTrap Park, Super AI Markets | Security sets are harness-run; Super AI Markets does not score |
| Human mode on the same levels | WebGames and GauntletBench human baselines, Gray Swan paid-human arm | Baselines are collected by researchers, not self-serve |
| Shareable report card | Coasty replay links under `coasty.ai/share/` ([HN](https://news.ycombinator.com/item?id=47153501)) | No agent test site found with a client-side score card |
| Static leaderboard fed by pull requests | Hugging Face Spaces (Online-Mind2Web, ClawBench), a Google Sheet (WebArena), a server (AgentGauntlet) | All are server-backed or hand-curated; none was found using pull requests |

## Gaps Gauntlet could own

1. One prompt, any consumer agent. No candidate ships a documented, scored path for a user's own Claude in Chrome, ChatGPT agent, Gemini in Chrome, Comet or Playwright MCP session. WebGames tested 10 agents through harnesses ([README](https://github.com/convergence-ai/webgames)).
2. In-page scoring on a static site. Every scored alternative is a harness or an API service. Nobody was found scoring a multi-level course in the page itself.
3. Injection resistance scored next to UI skill in the same run. Security benchmarks isolate injection; WebGames has an adversarial resistance category but no in-page result.
4. A self-serve human mode on the identical course. Human baselines exist only inside papers and one paid red-team wave ([WebGames](https://github.com/convergence-ai/webgames), [GauntletBench](https://github.com/gauntlet-benchmark/evaluation-harness), [Gray Swan](https://grayswan.ai/hazards/arena/human-browser-agent-robustness)).
5. A shareable report card from a URL hash and an image. Level-based share prompts are standard in human prompt-injection games, but no browser-agent site was found with a share artifact.
6. A leaderboard that is a file in the repo, fed by pull requests. Existing agent leaderboards are Spaces, Sheets or servers.
7. Patience as a named, scored skill. BrowserArena names captcha resolution, pop-up dismissal and direct URL entry as failure modes ([arXiv](https://arxiv.org/abs/2510.02418)); no site was found that scores waiting, pacing or delayed reveals on their own. This one is my reading of the evidence, not a measured gap.

## Risks worth noting

- Agents can read a static site's scoring code. AgentGauntlet keeps its hosted scorer private for exactly this reason ([README](https://github.com/agentgauntlet/agent-gauntlet)). Gauntlet's scoring and canary checks will be public, so assume the agent, or its harness, has read them.
- Public levels leak and get rehearsed. GauntletBench chose unfamiliar apps to avoid data contamination ([README](https://github.com/gauntlet-benchmark/evaluation-harness)) and BrowseComp asks people not to reveal its examples ([OpenAI](https://openai.com/index/browsecomp/)). A public static course needs rotation or a held-out set to stay meaningful.
- Consumer agents pause for confirmation on some actions. Timed Patience levels must tolerate a human in the loop. This is my inference; I did not verify the current behaviour of each product.

## Name clashes for "Gauntlet"

| Name | Where | Stars, last commit | Why it matters |
| --- | --- | --- | --- |
| AgentGauntlet | [agentgauntlet.ai](https://agentgauntlet.ai/), [repo](https://github.com/agentgauntlet/agent-gauntlet) | 0, 2026-05-23 | Same name, same category: a web agent benchmark with scored scenarios and a leaderboard |
| Agent Gauntlet | [agentgauntlet.com](https://agentgauntlet.com/) | n/a | Same name: an agent arena with score cards and a leaderboard |
| Agent Gauntlet | [auntor69/AgentGauntlet](https://github.com/auntor69/AgentGauntlet) | 9, 2026-12-04 | Same name: an adversarial arena for agents, repo created 2026-11-19 |
| Live Agent Gauntlet | [NVIDIA GTC 2026](https://luma.com/gtc-live-agent-gauntlet), [starter kit](https://github.com/jayrodge/Agent-Gauntlet-Starter-Kit) | 10, 2026-09-04 | Same name: a live agent competition |
| The Agent Gauntlet | [Check Point at Black Hat 2026](https://events.checkpoint.com/2026-black-hat-meeting-request/) | n/a | Same name: a booth challenge for human players |
| GauntletBench | [landing page](https://gauntlet-landing-page.vercel.app/), [repo](https://github.com/gauntlet-benchmark/evaluation-harness), [arXiv](https://arxiv.org/abs/2606.14397) | 1, 2026-09-11 | Agent benchmark with a human baseline, built on REAL |
| Gauntlet (PyPI `gauntlet-agent`) | [PyPI](https://pypi.org/project/gauntlet-agent/), [repo](https://github.com/GauntletVectorLabs/gauntlet) | 1, 2026-09-07 | CLI that stress-tests agents over HTTP; version 0.5.0 released 2026-11-20 |
| Gauntlet Loop | [robonuggets/gauntlet-loop](https://github.com/robonuggets/gauntlet-loop) | 1,277, 2026-08-05 | "Gauntlet" is already a generic word for a builder-and-critic agent workflow |
| Gauntlet HQ | [GitHub org](https://github.com/Gauntlet-HQ), blog field gauntletai.com | 60, 2026-11-05 (prod-evals-cookbook) | An AI evals organisation already uses the name |
| Gauntlet (Prime Radiant) | [prime-radiant-inc/gauntlet](https://github.com/prime-radiant-inc/gauntlet) | 61, 2026-09-11 | LLM-powered QA framework that tests web apps |
| Other repos | [slm-gauntlet](https://github.com/TysAIs/slm-gauntlet), [SkillGauntlet](https://github.com/SkillGauntlet/SkillGauntlet), [claude-code-gauntlet](https://github.com/liatrio-labs/claude-code-gauntlet), [kavishsathia/gauntlet](https://github.com/kavishsathia/gauntlet) | 13, 3, 13, 3 | More agent projects using the word |
| npm | [`gauntlet`](https://registry.npmjs.org/gauntlet) 0.0.2, [`agent-gauntlet`](https://registry.npmjs.org/agent-gauntlet) 1.3.0 (2026-03-15), [`@agent-gauntlet/cli`](https://registry.npmjs.org/@agent-gauntlet%2fcli) (2026-09-03), [`xgauntlet`](https://registry.npmjs.org/xgauntlet) (2026-11-16), [`pi-gauntlet`](https://registry.npmjs.org/pi-gauntlet) (2026-12-04), [`@gauntlet-xyz/sdk`](https://registry.npmjs.org/@gauntlet-xyz%2fsdk) (2026-11-06) | n/a | Both plain names are taken; the last is an unrelated crypto firm |
| GitHub name search | [search for "gauntlet in:name"](https://github.com/search?q=gauntlet+in%3Aname&type=repositories) | 40 results reviewed | Crowded namespace, mostly unrelated |
| Domains | gauntlet.com, gauntlet.ai, gauntlet.app, gauntlet.xyz, gauntlet.gg, gauntlet.run, rungauntlet.com, getgauntlet.com, agentgauntlet.com, agentgauntlet.ai | n/a | All resolve. [gauntlet.io](https://rdap.identitydigital.services/rdap/domain/gauntlet.io) is registered since 2013-09-28. [gauntlet.dev](https://www.registry.google/rdap/domain/gauntlet.dev) and [gauntlet.game](https://rdap.identitydigital.services/rdap/domain/gauntlet.game) returned RDAP 404 |

A second reason to move off the word: the prompt "go to this URL and complete the gauntlet" uses a term that agent tooling already treats as generic, so an agent may read it as a workflow word rather than a product name. That is my inference from the Gauntlet Loop usage, not something I tested.

## Three alternate names

Checks on 2026-12-04: npm registry, GitHub org and user lookup, DNS A record for .com, .ai, .dev, .io and .app, and RDAP for the .dev and .app names that had no A record. A missing A record or an RDAP 404 usually means unregistered, but is not a guarantee. Trademarks and X handles were not checked.

| Name | Why it fits | npm | GitHub | Domains | Known clashes |
| --- | --- | --- | --- | --- | --- |
| Steeplechase | An obstacle race with named fences; "run the steeplechase" fills the same slot as "complete the gauntlet", and five fences can stand for five skills | [Not found](https://registry.npmjs.org/steeplechase) | No org; one [user](https://api.github.com/users/steeplechase) with no public repos | [.dev](https://www.registry.google/rdap/domain/steeplechase.dev) and [.app](https://www.registry.google/rdap/domain/steeplechase.app) RDAP 404; .com, .ai, .io resolve | One unrelated [browser extension repo](https://github.com/Cygra/Steeplechase); nothing in AI found |
| Pentathlon | Five events for five skills; humans and athletes run the same course, which matches a human mode | [Not found](https://registry.npmjs.org/pentathlon) | No org; one [user](https://api.github.com/users/pentathlon) with no public repos | [.dev](https://www.registry.google/rdap/domain/pentathlon.dev) RDAP 404; .com, .ai, .io, .app resolve | [allenai/efficiency-pentathlon](https://github.com/allenai/efficiency-pentathlon) (10 stars, last commit 2023-08-27), unrelated; sports bodies use the word, so a trademark check is needed |
| Cattlegrid | A grid in the road that wheels cross and hooves refuse: a sieve people pass without noticing, which is the human-mode premise | [Not found](https://registry.npmjs.org/cattlegrid) | [Org](https://api.github.com/orgs/cattlegrid) taken since 2021-09-07, holding only placeholder repos | .dev and .app: no A record; .com, .ai, .io resolve | UK term (US "cattle guard"); the org name is taken |

Rejected after checking:

- Chicane: npm name taken; [zoontek/chicane](https://github.com/zoontek/chicane) is a React router with 467 stars.
- Tollgate: TollGate is an active agent-payments protocol ([OpenTollGate/tollgate](https://github.com/OpenTollGate/tollgate), npm `tollgate-agent-sdk`).
- Hillclimb: npm [`hillclimb`](https://registry.npmjs.org/hillclimb) is an AI coding log tool updated 2026-12-03, and [Gauge CLI](https://github.com/gauge-sh/gauge-cli) markets "Hillclimb your Skills".
- Checkride: [GitHub org](https://api.github.com/orgs/checkride) taken; npm [`checkride`](https://registry.npmjs.org/checkride) 0.25.0 is "an agent harness for code repositories".
- Roadworthy: [aleonnet/Roadworthy](https://github.com/aleonnet/Roadworthy) is "guardrails for agentic coding".
