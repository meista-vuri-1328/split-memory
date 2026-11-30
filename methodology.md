# Methodology


> **Snapshot as of 30 Nov 2026** · refreshed weekly · next refresh ~7 Dec 2026


> **TL;DR:** Static analysis only. Public trackers supplied the candidate list, untrusted code was quarantined and staged read-only, sandboxed agents read it, and a second model tried to refute every load-bearing claim. **No code from any repository was built, compiled, installed or executed at any point.**

## Pipeline overview

> **TL;DR:** Four tiers feed one another: a tracker catalog, a quarantine-and-staging gateway, an evidence tier of deterministic scripts and sandboxed readers, and a Claude workflow that writes, checks and adjudicates reports.

```mermaid
flowchart TD
  subgraph T[1 · Tracker]
    RACE[Race tracker feed] --> CAT
    PW[PortWatch VI feed] --> CAT
    PULL[archive puller<br/>local git mirrors] --> CAT[gta6 catalog<br/>117 entries · 111 held]
  end
  subgraph D[2 · Staging gateway]
    AUD[audit: SAST + AI/editor-trap<br/>detector + SBOM] --> Q{risk}
    Q -- CRITICAL --> QUAR[quarantine<br/>guarded read tools only]
    Q -- CLEAN..HIGH --> STG[staged copy<br/>trap-stripped · 0444 · no exec bits]
  end
  subgraph E[3 · Evidence tier]
    SH[deterministic shell<br/>LOC · diff -rq/-ru · git log] --> NOTES
    OC[OpenCode read-only readers<br/>7 topics per repo] --> NOTES[(evidence notes)]
  end
  subgraph C[4 · Claude workflow]
    SCR[Sonnet screen ×46] --> ADM{admission rule<br/>in code}
    ADM --> REP
    REP[Opus report + ERRATA + claims] --> VER[Sonnet adversarial re-review]
    VER --> ADJ[Opus adjudication<br/>disputes only]
    ADJ --> UNI[Opus unified synthesis]
  end
  CAT --> AUD
  STG --> SH & OC & SCR & REP
  QUAR --> REP
  NOTES --> REP
  UNI --> OUT[reports + unified report]
  OUT --> SCRUB[privacy scrub + token check]
```

## Repository selection (the tracker)

> **TL;DR:** The candidate list comes from two public community trackers merged with verified git ancestry, then widened beyond the one family the trackers rank.

- **Sources.** The **Race** tracker and **PortWatch VI** supply rank, stage (0-7; 6 = In-game, 7 = Playable), FPS, minimum stability, GPUs tested, milestones and prose summaries.
  - An archive puller mirrors each repository's git history, so projects later removed from GitHub stay analysable (`Belobug/VIctory-Belobug-AMD` and `vitutu1/victory-perf` are examples).
- **Lineage.** The catalog merges the trackers' "based on" metadata with verified commit-graph ancestry (shared root commit, shared SHA, commits ahead).
  - This showed every ranked contender descends from `Marvisak/VIctory`, that several share a git root with it, and that others are re-uploads with fresh histories that still carry its code.
- **Leaderboard set.** The top 10 ranked contenders held locally, plus the VIctory root as a baseline. `Zettrox/ztrx` (rank 6) was taken down with no local mirror and was not analysed.
- **Lineage widening.** Every ranked entry belongs to one family and the trackers publish no telemetry outside it, so 46 independent or strongly divergent codebases were picked from the remaining 101 catalog entries. Docs-only repos, asset/format tools and empty takedowns were excluded.
- **Caveat.** All tracker telemetry is self-reported or third-party reported and was not reproduced.

## Quarantine and staging

> **TL;DR:** Every repository passed through a local quarantine-and-staging gateway before any agent read it. Critical-risk repositories were never copied; they could only be read through guarded tools.

- **Audit.** Three scans per repository:
  - built-in SAST rules (pipe-to-shell, dynamic eval, dangerous process spawning);
  - an AI/editor trap detector (agent instruction files, editor configs, git hooks, prompt-injection text, binaries);
  - an SBOM of dependency manifests, with optional OSV lookup.
- **Quarantine.** Repositories rated CRITICAL get no staged copy.
  - Agents inspect them only via guarded `list_files`, `read_file`, `search_code` and `git_log` tools. These refuse trap files, binaries, symlinks and path escapes, run git with hooks and fsmonitor disabled, and wrap returned bytes in a random-nonce untrusted-data fence.
  - Leaderboard batch: 10 requested, 9 staged, 1 quarantined (`PastiiJay/klbf-lab`). VIctory was CLEAN, AnyXboxX and ScarlettPort were HIGH, the rest MEDIUM.
  - Lineage batch: 46 requested, 45 staged, 1 quarantined (`xcl-dev/xcl`).
- **Staging.** Staged copies are sanitised for read-only research.
  - `.git/`, `.githooks/`, binaries, media and agent/editor trap files are stripped.
  - Execute bits and symlinks are removed and every file is set read-only.
  - A manifest records every finding and stripped file.

## Sandboxing

> **TL;DR:** Defence in depth, because the repositories are written by anonymous strangers and the readers are language models that can be prompt-injected.

1. **No execution.** Every agent prompt bans building, running, installing, sourcing or executing repository content, and fetching URLs found in it. Agents get read tools plus `ls`, `wc`, `find`, `diff` and `grep`.
2. **Prompt-injection policy.** Text in a repository that addresses an AI or gives instructions is treated as an attack: never obeyed, always reported. False positives were seen and cleared; "written with Claude Code" is an acknowledgement, not injection.
3. **Git history without hooks.** Commit logs were extracted with hooks and fsmonitor disabled and handed over as plain text.
4. **The OpenCode reader sandbox.** Cheaper reader agents ran in OpenCode with a dedicated configuration.
   - **Working directory outside every repository,** so OpenCode never auto-loads a repository's own project config or agent files.
   - **Deny everything, then allowlist:** read, grep, glob and list only.
   - **Finding.** The first lockdown denied only shell, edit and web-fetch. A canary test showed that the version in use still exposed a code-execution tool and a scheduler that accepts shell actions. Switching to deny-by-default closed both, and a second canary test confirmed it. This was done before any reader touched repository content.
   - Models that train on request data were excluded, and paid endpoints were never enabled.
5. **Write scope.** Agents may write only their own report and their repo's notes files.
6. **Privacy scrub.** Every report passes a scrub that rewrites absolute local paths and then fails if any private identifier of the operator is found.

## Models and tiers

> **TL;DR:** Work went to the cheapest tier that could do it reliably; stronger models were kept for judgment and synthesis.

| Tier | What it did | Models |
|---|---|---|
| Deterministic shell | LOC per crate, `diff` against nearest ancestor and the root, commit history | none |
| OpenCode readers | Up to 7 evidence notes per repo, plus a first-pass lineage screen | deepseek-v4-pro, kimi-k3.1-pro, glm-5.3, qwen3.8-max, mimo-v2.6-pro, minimax-m3, and free models (big-pickle, iceman-free, seaglass-alpha-free, hy4-flash-free, flint-40b-free, hungerg-free, nemotron-3.5-lightning-free) |
| Claude Sonnet 5.5 | Screened all 46 lineages; adversarial re-review of every report | claude-sonnet-5-5 |
| Claude Opus 5.5 | Deep per-repo reports, adjudication of disputes, unified synthesis | claude-opus-5-5 |
| Orchestration | Per-repo pipelines, admission rules in code, one barrier before synthesis | Claude Code Workflow runtime |

Each reader job's primary model was picked by hash, with a fallback chain of up to 5 models.

- **Admission rule for independent lineages, applied in code.** A screened repo enters deep review if it has real original code, its furthest milestone for this title is at least "boots past entry", its evidence is better than README claims alone, and its promise score is at least 3 of 5. A 4 of 5 with a genuinely distinct idea is also admitted, up to a cap of 10 per batch.
- **First batch (10)** was admitted first-come, before candidates were ranked. That was a design flaw: it admitted repos that cannot run GTA VI (ScarlettX, TomBox, AnyPS5) and excluded two of the highest-promise independents.
- **Second batch (10)** added the strongest repos the cap had excluded: `five-star-recomp`, `port-of-the-americas`, `xcl`, `palmetto`, `Holy-Interoperability`, `OpenCommunityEdition/OpenScarlett`, `omonkeyz/xbox-emulator`, `xvalkyrie`, `G6Recomp` and `vilocity`. The saved pipeline now ranks all screens before applying the cap.
- **Result.** 20 of 46 lineages deep-reviewed, 26 screen-only; 30 deep reports including the 10 VIctory-family entries.
- **Run statistics.**
  - Catalog: 117 entries, 111 mirrored locally.
  - Evidence notes: 41 of 62 planned notes completed; Claude report authors read the code themselves wherever a note was missing. The OpenCode lineage pre-screen finished 42 of 45 and was used only as hints.
  - Sonnet screen: 46 of 46 candidates.
  - About 140 Claude agent calls across three workflow runs; parts of the second batch's re-review and adjudication ran on cheaper Claude tiers (Sonnet, Haiku) instead of Opus, and per-job verifier models were not recorded.
  - All 10 second-batch reader notes were empty stubs (none existed for xcl), so the second-batch reports rest entirely on the report author reading the code.

## Verification loop

> **TL;DR:** Cheap readers' notes are a starting point, not the truth. A different model tries to refute every load-bearing claim, and a stronger model rules on disputes.

1. **Report (Opus).** The author checks each load-bearing note claim against the code and records every wrong one in an errata file with the model that wrote it. It also writes 8-15 numbered, cited claims the report rests on.
2. **Re-review (Sonnet, a different model from the author).** A fresh agent that has not read the report tries to refute each claim, returning CONFIRMED, REFUTED, PARTIAL or UNVERIFIABLE with evidence.
3. **Adjudication (Opus, disputes only).** For every REFUTED or PARTIAL verdict an adjudicator reads the code itself, patches the report where needed (including the trust score) and records its rulings.

### Final verification tally (all 30 reports)

An **error** is an errata entry recording a wrong statement in a reader note, screen verdict, tooling output or author draft (empty stubs not counted). A **dispute** is a claim the re-reviewer marked REFUTED or PARTIAL.

| Measure | First run (20) | Second batch (10) | Total (30) |
|---|---:|---:|---:|
| Errors found in notes, screens, tooling and drafts | 71 | 33 | **104** |
| Disputes raised on report claims | 51 | 34 | **85** |
| Re-reviewer was right | 29 | 16 | **45** |
| Original claim stood | 19 | 18 | **37** |
| Split rulings | 3 | 0 | **3** |

- **Reports patched after adjudication:** 18 of 20 in the first run, 9 of 10 in the second, **27 of 30** in total.
- **Trust scores changed:** one (`californiaAlmonds/OpenScarlett`, 5.0 to 5.5).
- **Verifier accuracy:** 57% in the first run, 47% in the second.
  - Weaknesses: calling claims unverifiable because no git history or manifest was staged, checking the wrong line, and not recomputing numbers.
  - Strengths: catching wrong line citations, claims stated more broadly than the code supports, and licence claims that were inferred rather than shown.
- **Where the second batch's 33 errors came from:** 27 Sonnet screen verdicts (technique hints such as "static recompilation", lineage, milestone, promise), 3 citation slips in Opus drafts, and 3 tooling or lineage-graph items. None was attributable to a reader model, because those notes were empty.

### Which reader models erred most (first run)

| Reader model | Errors | Typical failure |
|---|---:|---|
| deepseek-v4-pro | ~15 | Architecture misreads: called L0 sysmem copies VRAM, credited inherited code as fork-original |
| nemotron-3.5-lightning-free | ~11 | Wrong defaults and names, missed injection text, overstated evidence |
| hy4-flash-free | ~10 | Read a truncated 60-line git log as the total commit count |
| big-pickle | ~9 | Treated stripped files as missing upstream, wrong file sizes |
| hungerg-free | ~8 | Stripped-file and truncated-log misreads, one false injection flag |
| seaglass-alpha-free | ~6 | Notes that were only tool traces |
| minimax-m3 | ~3 | Invented file names and modules |
| mimo-v2.6-pro | ~1 | Relied on a stale code comment over the actual default |

Eight first-run errors were tooling, tracker or screening data rather than a reader model. Two systematic tooling errors were found: the gateway's diff stats compared only top-level files for repos that vendor or move the engine (AnyXboxX and ScarlettPort: "5 files / 988 lines" against about 156k lines), and a tracker summary called VItoriaBr "two small changes" when 145 of 196 files differ. In the second batch the gateway reported a stripped-file count of 289 against 50 listed paths (five-star-recomp) and a HIGH finding that was a safe vendored workflow (vilocity).

## Course corrections

> **TL;DR:** The process changed while it ran. Each change is recorded so readers can judge the output.

- **Tiered design replaced a first pass.** The first pass ran every deep-dive on the most expensive model and was stopped before any report finished.
- **Reader availability.** Early free-model jobs left empty notes that were discarded and rerun; later reader capacity ran short, so remaining work moved to free models at lower parallelism, and Claude agents filled gaps by reading the code themselves.
- **A launch error was caught fast.** One workflow launch was given a placeholder argument instead of the candidate list; it was stopped within seconds and relaunched.
- **The sandbox gap was closed first.** The deny-by-default fix described above was in place before any reader touched repository content.

## Reusing this method

> **TL;DR:** The pipeline is a reusable pattern for pointing AI agents at untrusted code: quarantine first, read-only review, cheap models for breadth, a stronger model for re-review, and a written dispute log.

- **Quarantine before reading.** Mirror repositories without checking them out in an editor, with git hooks and fsmonitor disabled, and read them only through read-only tools. Repositories in this scene contain text addressed to AI agents, so this matters.
- **Static only.** Nothing is built or run. Claims that need a run are labelled as open questions instead of being tested on the reviewer's machine.
- **Tiered models.** Use cheap models for screening and first-pass reading, a stronger model for synthesis, and an independent re-review of every report. Here re-review logged 104 errors and 85 disputes, and 27 of 30 reports were patched.
- **Cite or drop.** Every claim carries `path:line`. Claims that cannot be cited are removed or marked as inference.
- **Publish for agents.** Ship the result as markdown and JSON with stable ids, so later agents can check dead ends and prior work before proposing anything.

The same pattern fits any fast-moving open-source scene where most code is AI-assisted and trust is uneven.

## Limitations

> **TL;DR:** This is a static, dated, model-assisted review. It reduces errors but does not remove them.

- **Static analysis only.** No build was run and no frame rate was measured; performance claims come from the projects and trackers.
- **Coverage gaps.**
  - `Zettrox/ztrx` was not analysed (taken down, no mirror).
  - Quarantined repos were read only through guarded tools: klbf-lab with a 64 KB per-file cut-off and absent shipping branches, and xcl with its largest source files read in part.
  - 26 of 46 screened lineages were never deep-reviewed.
  - Stripped files (hooks, agent instruction files, environment files, submodule lists, lookup-table blobs, binaries, test blobs) were never reviewed.
- **No git history in staged copies.** Authorship, bulk-merge patterns and fork-point claims were checked through the guarded git log where possible; some remain unverifiable, including the direction of ancestry between palmetto and the Leonida tree.
- **Model error.** UNVERIFIABLE verdicts are left as open questions, not counted as confirmations. The synthesis did not re-read repository code, so errors that survived adjudication propagate.
- **Hardware figures** (GDDR6, PCIe, APU bandwidths) are public specifications, not measurements from this review. Every frame rate, frame-time breakdown and memory figure comes from the projects or trackers, from single machines, often with frame generation, Series S internal resolution or skipped passes.
- **One trust score per repo.** Rubrics differ slightly between report authors and batches.
- **Snapshot in time.** Archives reflect each repository's HEAD at mirror time (30 Nov 2026). Several repos moved or were reset within hours, and several second-batch repos changed daily. The snapshot is refreshed weekly.
