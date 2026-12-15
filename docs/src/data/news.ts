// SPDX-License-Identifier: Apache-2.0
// The .ify news feed: a small, hand-curated set of tools, libraries, and reading worth knowing.
// Every entry links to a real source. `date` is the publication date (month precision unless a
// release gives an exact day); it orders the feed and sets the RSS pubDate. `meta` is the human
// byline. Add new items at the top. Keep it honest: only real things, named plainly.

export interface NewsEntry {
  slug: string
  tag: string
  tagWarm?: boolean
  hot?: boolean
  /** Keep this entry first on the News page, ahead of newer ones. RSS keeps date order. */
  pinned?: boolean
  title: string
  blurb: string
  meta: string
  /** Publication date (ISO; 'YYYY-MM' is fine). Orders the feed and sets the RSS pubDate. */
  date: string
  source?: string
  /** Short article body shown on the entry's page. */
  body?: string
}

export const categories = ['.ify', 'AI tools', 'Libraries', 'Reading']

export const entries: NewsEntry[] = [
  {
    slug: 'ai-dev-nyc-2026',
    tag: '.ify',
    tagWarm: true,
    pinned: true,
    title: 'AI Dev 26 x NYC — checking, context and judgment',
    blurb: 'A report on nine talks from the first day of DeepLearning.AI\'s developer conference, held at Pier 60 in New York on 30 November. Most of them came back to three questions: how agent output gets checked, what context an agent is given, and who decides what good work looks like.',
    meta: 'via ifylab — ifylab.dev · Dec 2026',
    date: '2026-12-15',
    source: '/notes/ai-dev-nyc-2026',
    body: 'The talks: Andrew Ng of DeepLearning.AI on where the bottleneck moves as coding speeds up; Tariq Shaukat of Sonar on checking code that agents write; Stephen Chin of Neo4j on knowledge graphs for the links vector search misses; Dennis Pilarinos of Unblocked on team knowledge in chat threads, tickets and incidents; Idan Raman of Anchor Browser on browser agents that learn a path once and replay it as code; Simran Arora of Together AI on a compiler that keeps re-tuning GPU code as the workload shifts; Paul Ford on software craft; Mihail Eric of Monaco on a sales platform built around an agent; and Hilary Mason of Hidden Door on evaluating creative work.',
  },
{
  slug: 'skillmeld-0-5-0',
  tag: '.ify',
  tagWarm: true,
  hot: true,
  title: 'skillmeld 0.5.0 — one skill set, every coding agent',
  blurb: 'What skillmeld composes now installs into Claude Code, Codex, Cursor, Gemini CLI, Copilot and the other agents that read the shared skills folder, in one command; it also ships as an Agent Plugins package, and every skill carries a verdict on how it behaves outside Claude Code. The skill that drives it runs from any of those agents too.',
  meta: 'via ifylab — github.com/ifylab/skillmeld · Oct 2026',
  date: '2026-10-02',
  source: 'https://github.com/ifylab/skillmeld',
  body: 'skillmeld 0.5.0 is on PyPI. Claude Code reads AGENTS.md since version 2.1.277, and Codex, Cursor, Gemini CLI, Copilot and most other coding agents read the same SKILL.md from the same .agents/skills folder, so a composed skill set no longer belongs to one agent. The default emit now writes the plain Agent Skills tree and, with --install-for, copies it into each agent’s own directory: one shared copy for the agents that read .agents/skills, the Claude Code folder with its own fields kept, native folders for Factory and Kiro. A portability lint reports, per skill, whether it loads unchanged elsewhere, degrades because a Claude-only field is ignored, or relies on Claude Code substitution; it never rewrites a body, since every line still traces to its source. A new plugin surface writes an Agent Plugins 1.0.0 package that Codex marketplaces install; an optional sidecar gives Codex its UI metadata; an optional block in AGENTS.md points every reader at the installed skills. The /skillmeld skill itself now runs from any agent that loads Agent Skills, and skillmeld skill-install writes it from the installed package with no clone and no Node. The catalog gains Google’s and Microsoft’s skill repositories. Verified in Claude Code and Codex, with discovery verified in Gemini CLI.',
},
  {
    slug: 'typesafe-jev',
    tag: 'AI tools',
    title: 'Jev, a model that answers with probabilities instead of text',
    blurb: 'TypeSafe AI\'s Jev takes a block of state and typed questions (yes/no, a choice among up to 255 options, a score on a rubric) and returns calibrated probabilities in about 100 ms, at $0.042 per million input tokens with output free. Two weeks after launch, independent runs put it a few points behind Opus on classification at a twentieth of the latency.',
    meta: 'via TypeSafe AI — docs.typesafe.ai · Sep 2026',
    date: '2026-09-30',
    source: 'https://docs.typesafe.ai/concepts/system-one',
    body: 'Jev launched on 15 September as the first "System One" model from TypeSafe AI, a company that came out of stealth the same day with a reported $40 million seed round. It does not write text: a request carries a state (a document, a record, a JSON object) and a set of typed questions evaluated together, and each answer is a probability per option, a yes/no probability, or a probability-weighted score, trained for calibration with what TypeSafe calls reinforcement learning for calibrated decisions. The vendor quotes about 100 ms per query, $0.042 per million input tokens and free output, up to 255 options per choice; it is hosted only, with Python and JavaScript SDKs, and is not trained on customer requests. Vercel, Cloudflare, OpenRouter and Databricks added access within ten days, and signups were paused on 22 September for demand. The independent evidence is now arriving: OpenRouter\'s Banking77 run (3,080 utterances, 77 intents) scored Jev 1.13 at 81.0% against Claude Opus 5 at 84.4%, at a median of 175 ms against 2,266 ms and $0.11 against $2.42 per thousand requests, while finding its confidence score ranks well but is not a calibrated probability; a 24 September arXiv study of 2,170 public Jev projects found attribute judgment and scoring the dominant uses; a 30 September study of recommendation reranking found it effective with gentler latency growth than LLM rerankers, but slower than purpose-built recommenders. The fit is narrow and real: a fixed option set, one decision per request, and a probability the surrounding code can threshold.',
  },
  {
    slug: 'claude-sonnet-5-5',
    tag: 'AI tools',
    title: 'Anthropic ships Claude Sonnet 5.5 at Sonnet 5 prices',
    blurb: 'The second model in the 5.5 family: more than 30% faster output, up to 30% less per task, the same $2 / $10 per million tokens, and 70.6% on Terminal-Bench 4.0 against Sonnet 5\'s 10.3%. Two points below Opus 5.5 on GDPval-AA.',
    meta: 'via Anthropic — anthropic.com · Sep 2026',
    date: '2026-09-28',
    source: 'https://www.anthropic.com/claude-sonnet-5-5',
    body: 'Claude Sonnet 5.5 (model id claude-sonnet-5-5) arrived on 28 September, six days after Opus 5.5, at the same price as Sonnet 5: $2 per million input tokens and $10 per million output, with cache reads at 20 cents. Anthropic puts output speed over 30% faster than Sonnet 5 and the cost of a typical task up to 30% lower because it uses fewer tokens; on Terminal-Bench 4.0 it scores 70.6% where Sonnet 5 scored 10.3%, and on GDPval-AA it lands two points below Opus 5.5 and 395 above Sonnet 5. Anthropic pitches it for well-scoped everyday work, bug fixing, and documents, slides and spreadsheets, with Opus 5.5 kept for open-ended work that needs sustained judgment. It is the first Sonnet with the cybersecurity safeguards of the Opus tier, carries preserved thinking and the classifiers against reasoning extraction, and hands higher-risk security requests back to Sonnet 5. Available on the Claude Platform, AWS, Google Cloud and Microsoft Azure; the default effort is medium in Claude Code and high on the Platform. Haiku 5.5 is announced for the coming weeks.',
  },
  {
    slug: 'skillmeld-0-4-0',
    tag: '.ify',
    tagWarm: true,
    title: 'skillmeld 0.4.0 — on PyPI, and the plugin installs without a clone',
    blurb: 'One-line install from PyPI, the Claude Code plugin added straight from GitHub, a second scout over curated awesome-lists, and a sharper gate: the scripts a skill ships are named, repeated hosts collapse to one finding, SkillSpector findings carry their explanations, and folded descriptions and hyphenated names are discoverable again.',
    meta: 'via ifylab — github.com/ifylab/skillmeld · Sep 2026',
    date: '2026-09-26',
    source: 'https://github.com/ifylab/skillmeld',
    body: 'skillmeld 0.4.0 is on PyPI: uv tool install skillmeld puts the command on your PATH, and releases publish from the version tag through PyPI trusted publishing. The Claude Code plugin no longer needs a clone: /plugin marketplace add ifylab/skillmeld fetches the repository into the plugin cache and the skill runs the engine from there. The curated catalog gains a second build-time scout, awesome-scout, which reads a curated awesome-list and ranks every repository not already in the catalog by stars; like the SkillsMP scout, which now reports its remaining daily quota, it prints candidates only. Two discovery defects found while composing a private review skill are fixed: a description written as a folded or literal YAML block was read as its marker alone, and a hyphenated skill name never matched a query written as separate words. The security gate names the executable scripts a bundle ships, since skills that bundle scripts carried a vulnerability about twice as often in a 2026 study of 31,000 community skills, collapses a host referenced from every file into one finding with a count, and reads SkillSpector findings in full, verified against version 2.12. Trigger scoring lists queries that spell out their target skill, which route trivially, and reports a held-out rate without them.',
  },
  {
    slug: 'wireify-0-3-0',
    tag: '.ify',
    tagWarm: true,
    title: 'Wireify 0.3.0 — the companion web app',
    blurb: 'Every Grasshopper definition can now carry a browser page the plugin serves on your own machine, in step with the canvas both ways: sliders and panels push into Grasshopper, every solve pushes back into a 3D view, drawings and figures, and one button bakes a frozen HTML report. Using it needs no Claude session.',
    meta: 'via ifylab — github.com/ifylab/wireify · Sep 2026',
    date: '2026-09-17',
    source: 'https://github.com/ifylab/wireify',
    body: 'Wireify 0.3.0 is on the Rhino Package Manager and Food4Rhino. The headline is the companion web app: ask the session for a page and it scaffolds one into the definition’s home, built on a small kit with sliders, readouts, drawings and a 3D viewport; the plugin serves it on 127.0.0.1 behind a per-run link, and it stays in step with the canvas both ways, a drag on the page being one clean undo step in Grasshopper. Once the page exists, opening it needs no Claude session at all. One is public as an example: HALO, a tensegrity hollow-rope study, at halo.ifylab.dev. Around it: 22 canvas tools including a whole-definition wiring graph, rename and layout tools, a socket plate with Build and Open app, and arguments checked against each tool’s schema before anything runs. Version 0.2.0 no longer connects to current Claude Code, since the MCP protocol moved under it; the Package Manager updates existing installs. Rhino 8 SR18 or newer on Windows, with Claude Code on a paid plan; Mac support is planned.'
  },
  {
    slug: 'robotic-constructability',
    tag: '.ify',
    tagWarm: true,
    title: 'Robotic constructability — a PhD design explorer, rebuilt for the browser',
    blurb: 'The third .ify tool: 999 simulated designs of a robotically assembled CLT house, scored on carbon, robot time, and how comfortably a robotic arm places the panels. Live Pareto fronts, priority re-ranking, parallel axes, and every render, no install.',
    meta: 'via ifylab — constructability.ifylab.dev · Aug 2026',
    date: '2026-08-18',
    source: 'https://constructability.ifylab.dev',
    body: 'Robotic constructability is live at constructability.ifylab.dev and embedded on this site. It is the open-source companion to Zargar, Duarte and Brown, Design exploration of robotically assembled cross-laminated timber houses with sequential path planning (Automation in Construction 181, 2026), and to the PhD dissertation behind it. Each of the 999 designs is a small CLT house scored on embodied carbon, mobile-robot travel time, and how comfortably a robotic arm places the wall and roof panels, plus CLT sheet demand and the assembly steps that need temporary support. Five views put the whole design space in the browser: question-phrased priority sliders that re-rank all 999 live, a scatter over any score pair with the live Pareto front, brushable parallel axes, a gallery of every render, and the methodology with live-computed correlations. State travels in the URL, so a shared link reproduces a ranking or opens a design. Apache-2.0, on GitHub.',
  },
  {
    slug: 'skillmeld-0-3-0',
    tag: '.ify',
    tagWarm: true,
    title: 'skillmeld 0.3.0 — a wider security gate and a scout for SkillsMP',
    blurb: 'Four new core rules close gaps a taxonomy coverage benchmark surfaced, NVIDIA SkillSpector joins the optional scanners, the weekly catalog build detects licenses with scancode, and a new scout searches the SkillsMP registry for candidates.',
    meta: 'via ifylab — github.com/ifylab/skillmeld · Aug 2026',
    date: '2026-08-19',
    source: 'https://github.com/ifylab/skillmeld',
    body: 'skillmeld 0.3.0 widens the security gate. Four core rules cover cron and login persistence, ClickFix-style paste-to-fix lures, and directed false reassurance, and a coverage benchmark now maps every publicly named category of the agentskill.sh threat model to at least one live rule. NVIDIA SkillSpector joins semgrep and gitleaks as a PATH-optional, escalate-only scanner that always runs without an LLM, so scanned content stays on the machine. The weekly catalog build consults scancode-toolkit for license texts the lightweight fingerprints cannot identify, keeping gold-standard SPDX detection in the signed catalog while the client stays light. A new skillsmp-scout command runs budget-capped discovery over the SkillsMP registry and prints candidate repositories; catalog membership stays a hand-curated decision. Also in this release: a scan without an optional scanner now says so plainly, the quality gate warns instead of failing on inherited html-like tags, marketplace emit carries a version so plugin updates see a re-composition, and cryptography moved to 50.0.',
  },
  {
    slug: 'skillmeld-0-2-0',
    tag: '.ify',
    tagWarm: true,
    title: 'skillmeld 0.2.0 — discovery now works out of the box',
    blurb: 'The hosted catalog is live: a signed, hash-pinned index of community skills rebuilt weekly, so discover and fetch work with zero setup. Plus hardened Skills-API emit and a security bump.',
    meta: 'via ifylab — github.com/ifylab/skillmeld · Jul 2026',
    date: '2026-07-26',
    source: 'https://github.com/ifylab/skillmeld',
    body: 'skillmeld 0.2.0 ships the hosted data layer. Catalog sync now pulls a signed manifest — Ed25519-signed, hash-pinned content, anti-rollback — from data.ifylab.dev, rebuilt weekly from community skill repositories, with a verdict index scanned at build time. Hosted verdicts are advisory only: the local security scan always runs, and a hosted PASS never overrides it. Emitting to the Claude Skills API now pins the current beta headers and states the workspace-wide sharing scope in the provenance record. Also in this release: per-skill license detection for repositories that license each skill in its own folder, and a dependency security bump.',
  },
  {
    slug: 'wireify-0-2-0',
    tag: '.ify',
    tagWarm: true,
    title: 'Wireify 0.2.0 — your own Claude Code, live in Grasshopper',
    blurb: 'The second .ify tool is on the Rhino Package Manager: stage inputs on a Wireify socket, say what the component should do, and Claude converts it in place into a stock Python 3 component. Saved files carry no plugin dependency.',
    meta: 'via ifylab — github.com/ifylab/wireify · Jul 2026',
    date: '2026-07-24',
    source: 'https://github.com/ifylab/wireify',
    body: 'Wireify 0.2.0 is out — the second .ify tool, on the Rhino Package Manager and Food4Rhino. It connects the Claude Code you already have to the live Grasshopper canvas: stage inputs on a Wireify socket, describe what the component should do, and Claude reads the data actually flowing through your wires, writes a typed Python 3 script, runs it, and fixes it against Grasshopper’s runtime errors. The socket then converts in place into a stock Python 3 component, so saved definitions carry no plugin dependency. It also reads legacy IronPython 2 components and ports them to CPython 3. Rhino 8 SR18 or newer on Windows, with Claude Code on a paid plan; search "wireify" in _PackageManager.',
  },
  {
    slug: 'claude-sonnet-5',
    tag: 'AI tools',
    title: 'Anthropic ships Claude Sonnet 5, a same-price upgrade to Sonnet 4.6',
    blurb: 'A drop-in replacement for Sonnet 4.6 at the same price, with its biggest gains in coding and agentic work, adaptive thinking on by default, and a 1M-token context window.',
    meta: 'via Anthropic — claude.com · Jun 2026',
    date: '2026-06',
    source: 'https://platform.claude.com/docs/en/about-claude/models/whats-new-sonnet-5',
    body: 'Claude Sonnet 5 replaces Sonnet 4.6 at the same price, with its largest gains in coding and agentic work. The defaults shift: adaptive thinking is on unless you turn it off, manual extended thinking and non-default sampling parameters now return errors, and a new tokenizer produces about 30% more tokens for the same text — so token budgets are worth rechecking before migrating. It is also the first Sonnet-tier model with real-time cybersecurity safeguards, and it ships through the Claude API, AWS, Google Cloud, and Microsoft Foundry.',
  },
  {
    slug: 'hermes-agent-nous',
    tag: 'AI tools',
    title: 'Hermes Agent — an open agent that learns from its own runs',
    blurb: 'An MIT-licensed agent from Nous Research that creates and refines its own skills from experience, runs across Telegram, Discord, Slack, and the CLI, and works with any LLM provider.',
    meta: 'via GitHub — github.com/nousresearch · Jun 2026',
    date: '2026-06-19',
    source: 'https://github.com/nousresearch/hermes-agent',
    body: 'Hermes Agent is an open-source agent from Nous Research built around a learning loop: it creates and refines skills from experience, searches its past conversations, and builds a profile of the user across sessions. It runs on anything from a personal VPS to serverless cloud, spawns parallel subagents, works with any LLM provider, and reaches you over Telegram, Discord, Slack, and the CLI. Its procedural memory follows the agentskills.io standard; it is MIT-licensed and at v0.17.0 as of June 2026.',
  },
  {
    slug: 'openai-gpt-5-6-sol',
    tag: 'AI tools',
    hot: true,
    title: 'OpenAI previews GPT-5.6 Sol, Terra, and Luna',
    blurb: 'A new model family — Sol (most capable), Terra (a cheaper balanced option), and Luna (fastest and lowest-cost) — out first as a limited preview to vetted partners through the API and Codex.',
    meta: 'via OpenAI — openai.com · Jun 2026',
    date: '2026-06-26',
    source: 'https://openai.com/index/previewing-gpt-5-6-sol/',
    body: 'GPT-5.6 arrives as three models: Sol, the flagship; Terra, a lower-cost balanced option that OpenAI says matches GPT-5.5 at roughly half the price; and Luna, the fastest and cheapest. The family targets software engineering, computer use, knowledge work, scientific research, and cybersecurity — where Sol is OpenAI\'s most capable model yet, including long-horizon vulnerability research. That capability is why the rollout is unusual: at the U.S. government\'s request it begins as a limited preview for trusted partners via the API and Codex, with general availability said to follow in the coming weeks.',
  },
  {
    slug: 'build123d-0-11',
    tag: 'Libraries',
    hot: true,
    title: 'build123d 0.11.0 — parametric CAD in plain Python',
    blurb:
      'A code-first CAD framework on the OpenCASCADE kernel, with a clean Pythonic API for precise, manufacturable models.',
    meta: 'via PyPI — pypi.org/project/build123d · Jun 2026',
    date: '2026-06-17',
    source: 'https://github.com/gumyr/build123d',
    body: 'build123d describes solid geometry as ordinary Python — context managers and operators rather than a chained fluent API — so parametric models are easy to read, diff, and script. It builds on the OpenCASCADE B-rep kernel and grew out of CadQuery. Version 0.11.0 is the current release.',
  },
  {
    slug: 'claude-tag-slack',
    tag: 'AI tools',
    title: 'Anthropic puts Claude in Slack with Claude Tag',
    blurb:
      'Invite Claude into a channel and @-tag it to hand off work — it runs asynchronously, keeps channel context, and follows up on its own.',
    meta: 'via Anthropic — anthropic.com · Jun 2026',
    date: '2026-06',
    source: 'https://www.anthropic.com/news/introducing-claude-tag',
    body: 'Claude Tag turns the assistant into a persistent teammate inside Slack: it breaks a request into steps, uses whatever tools it has been granted, and reports back in-thread. An ambient mode lets it flag things it thinks you need and schedule its own follow-ups. In beta for Team and Enterprise workspaces.',
  },
  {
    slug: 'bonsai-openbim-blender',
    tag: 'Libraries',
    title: 'Bonsai brings native OpenBIM authoring to Blender',
    blurb:
      'The IfcOpenShell-based add-on (formerly BlenderBIM) edits real IFC data directly inside Blender — no lossy round-trips.',
    meta: 'via bonsaibim.org — bonsaibim.org · 2026',
    date: '2026-06',
    source: 'https://bonsaibim.org/',
    body: 'Bonsai is a free, native IFC authoring tool built on the IfcOpenShell library, working on the IFC model itself rather than exporting to it. It is the open-source path to detailed, data-rich OpenBIM, maintained by a community of volunteers. Renamed from the BlenderBIM Add-on.',
  },
  {
    slug: 'aec-claude-skill-package',
    tag: 'AI tools',
    title: '73 deterministic Claude skills for the Blender AEC stack',
    blurb:
      'A community skill package spanning Blender, Bonsai, IfcOpenShell, and Sverchok — aimed at reliable, repeatable AEC Python code.',
    meta: 'via GitHub — github.com/Impertio-Studio · 2026',
    date: '2026-06',
    source:
      'https://github.com/Impertio-Studio/Blender-Bonsai-ifcOpenshell-Sverchok-Claude-Skill-Package',
    body: 'The package collects 73 task-specific skills across the open AEC toolchain — Blender, the IfcOpenShell and Bonsai BIM stack, and the Sverchok node editor — so an assistant produces code that runs the same way each time. It is MIT-licensed and maintained by Impertio Studio. A concrete look at skills applied to architecture and BIM work.',
  },
  {
    slug: 'mcp-2026-standard',
    tag: 'AI tools',
    title: 'The Model Context Protocol settles in as the integration standard',
    blurb:
      'A year on, MCP is the common way agents reach tools and data — adopted across the major vendors, with thousands of servers in production.',
    meta: 'via The New Stack — thenewstack.io · 2026',
    date: '2026-03',
    source: 'https://thenewstack.io/model-context-protocol-roadmap-2026/',
    body: 'MCP gives a model one consistent way to connect to external tools, data, and codebases instead of bespoke glue per integration. Through 2026 it has been adopted across the major model providers and moved toward neutral, community governance, with a roadmap focused on production scale. For anyone wiring agents into real systems, it is becoming the default plug.',
  },
  {
    slug: 'agent-skills-real-world',
    tag: 'Reading',
    title: 'Anthropic: "Equipping agents for the real world with Agent Skills"',
    blurb:
      'Why packaging procedural know-how as loadable skills beats stuffing it all into the prompt — and how progressive disclosure keeps context cheap.',
    meta: 'via Anthropic Engineering — anthropic.com · 2025',
    date: '2025-10',
    source:
      'https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills',
    body: 'Skills bundle instructions, scripts, and references that a model loads only when a task needs them, so an agent can carry deep capability without paying for it on every turn. The piece lays out progressive disclosure and where skills sit next to prompts and tools. Good grounding for building real agent capability.',
  },
  {
    slug: 'building-effective-agents',
    tag: 'Reading',
    title: 'Anthropic: "Building Effective Agents"',
    blurb:
      'The essay behind a lot of current practice — simple, composable patterns over heavy frameworks, with orchestrator-workers as the workhorse.',
    meta: 'via Anthropic Engineering — anthropic.com · 2024',
    date: '2024-12',
    source: 'https://www.anthropic.com/engineering/building-effective-agents',
    body: 'A clear, opinionated walk through when to reach for an agent at all, and which patterns actually earn their complexity — from prompt chaining to the orchestrator-workers split. Worth reading before adding a framework. Still a reference a year on.',
  },
]
