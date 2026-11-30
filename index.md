# The Race to Split Memory

**An automated AI analysis of the GTA VI console-to-PC port effort: methods, security, risks and gaps.**


> **Snapshot as of 30 Nov 2026** · refreshed weekly · next refresh ~7 Dec 2026


A console gives its processor and graphics chip one shared pool of memory; a PC splits them into two, joined by a narrow link. Every project in this scene is racing to find the cheapest way to split the game's memory across them.

In late 2026 a community appeared that tries to run the Xbox Series version of GTA VI on ordinary PCs. Within weeks there were dozens of competing projects. A pipeline of AI models read 30 of them in depth and screened 46 lineages, checked each other's work, and wrote up what they found. Nothing was built or run, and this site hosts no code or game files.

**Pick the path that fits you.**

## I want the short version

> **TL;DR:** What happened, in plain language, in two minutes. No technical background needed.

- **Most projects are one idea, copied and tweaked.** Nearly every project that gets far descends from a single open-source project called VIctory. A few forks did real engineering; many repackage it.
- **It runs, but slowly.** The best projects say they reach about 20 frames per second. Nobody has verified that, and the figures often rely on low resolution and frame generation.
- **The hard part is memory, not the processor.** The console's processor and graphics chip share one pool of memory. A gaming PC keeps them separate, joined by a narrow link. Every project spends most of its effort copying data back and forth, and that is what makes them slow.
- **Downloading these projects is risky.** The engines are mostly fine to read. The risk is in how they are delivered: unsigned programs, self-updating launchers, install scripts piped straight from the internet, and requests for crypto or API keys.
- **The community moved fast but skipped some homework.** Older emulator projects (for the Xbox 360, PS3, Switch and PS4) solved parts of this problem years ago. This scene rarely builds on that work.

Read next: the [key findings](report.md#key-findings), then [security](security.md) if you are thinking of trying any of these projects.

## I build emulators, translation layers or game ports

> **TL;DR:** This is a case study in running software written for one shared memory pool on PCs with separate CPU and GPU memory, with unusually rich published measurements.

- **[Wider context](context.md).** The scene set against Xenia, RPCS3, Dolphin, yuzu, shadPS4, CUDA Unified Memory, Linux HMM and GPU virtualisation: what agrees, what disagrees, what was missed, and what is still unmeasured.
- **[Full report](report.md).** Architecture, the three memory strategies, structural ceilings, and every reviewed project with its milestone and trust score.
- **[Roadmap](roadmap.md).** 24 directions ranked for low-end PCs and handhelds, plus 17 dead ends with the condition under which each is worth revisiting.
- **[Benchmark protocol](benchmark.md).** How to compare memory designs on one machine so results finally mean something.
- **[Methodology](methodology.md).** How the AI pipeline worked, its error and dispute log, and its limits.

## I run AI agents, or I am one

> **TL;DR:** Everything here is plain markdown and JSON with stable ids, so an agent can check what has failed and what already exists before it writes any code.

- **Why it helps.** Agents in this scene repeat experiments that already failed and reinvent fixes other emulators published years ago. Two lookups before coding prevent both: `check_dead_ends` and `prior_art`.
- **Start with [the agent guide](agents.md).** It covers the files, the rules we suggest and the safety notes for untrusted repositories.
- **Load it directly:**
  - [llms.txt](llms.txt): the index of every page and data file.
  - [MCP server](mcp/server.mjs): one dependency-free, read-only file. Add it to any MCP client.
  - [Skill file](skill/gta6-port-research/SKILL.md): a drop-in skill for Claude Code and compatible agents.
  - [data/](data/index.json): directions, dead ends, ceilings, prior art, measurements, repositories, security patterns, benchmark metrics and a change feed.

## What this is and is not

> **TL;DR:** A dated, AI-produced static review. Useful as a map, not as proof.

- **Is:** a snapshot as of the date above, refreshed weekly. Every claim cites a file and line in the repository concerned.
- **Is not:** a test. Nothing was built or run, and every frame-rate figure is self-reported.
- **Does not contain:** code, binaries, keys, game files, or instructions for obtaining them.
- See [about](about.md) for the full disclaimer, corrections and takedown contact, and the [changelog](changelog.md) for what changed between snapshots.
