# About this report


> **Snapshot as of 30 Nov 2026** · refreshed weekly · next refresh ~7 Dec 2026


## What this is

> **TL;DR:** A dated, static-analysis snapshot of a community scene that is trying to run the Xbox Series version of GTA VI on PC. It compares architectures, memory strategies and trust risks across about 30 repositories.

- **Question it answers.** How do these projects work, where are they stuck, which directions are untried, and which are risky to touch?
- **What it is not.** It is not a guide to running any project or game, and nobody here ran any project.
- **Pages.** [Report](report.md), [roadmap](roadmap.md), [security](security.md), [methodology](methodology.md), [agent guide](agents.md) and [changelog](changelog.md). Machine-readable data is in the `data/` folder.

## Disclaimer

> **TL;DR:** Static analysis only. No code, binaries, keys or game files are hosted, nothing explains how to obtain them, and all FPS figures are unverified.

- This review is **static analysis only**. Nothing in any repository was built, run, installed or fetched.
- **No code, binaries, keys, dumps or game assets are hosted** here, and the site does not explain how to obtain them.
- **All FPS figures are self-reported or tracker-reported and unverified.**
- Repository maintainers are pseudonymous handles. Findings are about code and release practice, not about people.
- Findings may be wrong or out of date; see the limitations in [methodology](methodology.md).
- Takedown or correction requests: `MeistaVuri@proton.me`.

## Rights, purpose and requests

> **TL;DR:** Independent commentary and research, not affiliated with Rockstar Games, Take-Two Interactive or Microsoft. Rights-holders can ask for specific material to be removed and will get a quick answer.

- **Purpose.** This site is commentary, criticism and research about software engineering: how compatibility layers handle split CPU and GPU memory, and the security risks of the projects involved. It is written for developers, security readers and researchers.
- **No affiliation or endorsement.** Grand Theft Auto, GTA VI, Rockstar Games, Take-Two Interactive, Xbox and other names are trademarks of their owners and are used only to identify the subject. Nothing here endorses running unauthorised copies of any game.
- **What is deliberately left out.** No game code, assets, text or images; no build or title identifiers; no details of how a game executable is prepared, patched or loaded; no keys; nothing about obtaining game files; no links to the projects reviewed. An automated check enforces this on every build.
- **Removal requests.** If you hold rights in something mentioned here and believe a specific passage should not be published, write to `MeistaVuri@proton.me` naming the page and passage. Requests are reviewed promptly and, where reasonable, the passage is removed in the next build without a formal process.

## Snapshot and refresh policy

> **TL;DR:** Each version is a snapshot of repositories as of a stated date, refreshed weekly. It is never a final version.

- **Current snapshot:** repositories mirrored at HEAD on 30 Nov 2026; report generated 1 Dec 2026.
- **Cadence:** weekly. Each refresh re-mirrors the repositories, compares commit heads against the previous snapshot and re-reviews what changed.
- **Changes** between snapshots are listed in the [changelog](changelog.md).
- **Between refreshes** the scene moves daily, so a repo may have changed, been reset or been removed since the snapshot date.

## Reporting corrections

> **TL;DR:** Send corrections, takedown requests or new repositories to `MeistaVuri@proton.me`.

- **Corrections:** name the page, the claim and a source (a file path and line in the repository is ideal).
- **Takedown or legal requests:** say which statement or repository mention is at issue and why.
- **New repositories:** send the `owner/repo` slug for the next refresh.
- **Maintainers** who want their entry updated, for example after a fix, are welcome to ask.
