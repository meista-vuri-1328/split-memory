# Security and trust


> **Snapshot as of 30 Nov 2026** · refreshed weekly · next refresh ~7 Dec 2026


> **Read this first.** This page summarises a static review of public repositories written by pseudonymous strangers. It is not a recommendation to run any of them. Nothing here was built or run, and trust scores describe delivery-channel and code hygiene, not whether a project works.

## Practical guidance

> **TL;DR:** If you decide to run any of this anyway, treat it as untrusted code that runs with your user rights, and shrink what it can reach.

1. **Build from source with locked dependencies. Never run a prebuilt executable, launcher or "fix"** from a release page, chat server or fork.
   - No binary in this scene can be tied to its source.
   - Malware campaigns already target users of at least one project.
2. **Use a dedicated Windows user, or a VM with GPU passthrough.** The game and its libraries run natively with full user rights, and title file paths outside the virtual drives reach the host file system.
3. **Check for and empty any `mods` autoload folder before the first run** (ScarlettPort, VIctory-NVIDIA). Point SDK directory variables only at vendor-signed folders you populated yourself.
4. **Turn off self-updaters and update checks** (ScarlettPort, OpenScarlett, klbf launcher). Do not click Update in xvalkyrie or vilocity, and avoid xvalkyrie's per-machine installer.
5. **Never pipe an install script to a shell**, and do not run `cargo xtask install-hooks` without reading `.githooks/` first.
6. **Add an outbound firewall rule for the runtime executable.**
   - The VIctory family's loopback guard is best-effort and does not cover host libraries.
   - XCL, vilocity's compat engine, ScarlettPort's vendored XCL and AnyPS5 leave networking on; set `XCL_NETWORK=0` or `VILOCITY_NETWORK=0`, and expect a crash reporter to upload process memory otherwise.
   - In-process offline modes of Holy, OpenScarlett CE and omonkeyz are best-effort.
7. **Never send API keys or credentials to a maintainer.** Treat donation requests, especially PayPal Friends and Family and crypto, as unprotected.
8. **Prefer an engine that confines the title** (vilocity's native AppContainer path, Holy's Low-IL job object), keep the sandbox on, and remember that neither stops reads of your files. Do not use the compat engine of vilocity or XCL for retail titles without a firewall rule.
9. **Linux zero-copy (port-of-the-americas):** use a dedicated user and Wine prefix (never `~/.wine`), grant `/dev/udmabuf` deliberately and revoke it afterwards, keep the memory cap and watchdog, expect GPU resets, and never run its committed helper binary (rebuild it from its short source).
10. **Read `AGENTS.md` and `CLAUDE.md` yourself** before pointing an AI coding agent at any clone. The review's tooling stripped these files and never read them in at least 14 repos.
11. **Expect display-driver resets.** Be careful with system-wide TDR changes and NVIDIA driver-profile writes.
12. **Treat every FPS number as unverified.** Check whether it was measured with frame generation, at Series S internal resolution, or with ray tracing and other passes turned off.

## Trust leaderboard

> **TL;DR:** Scores run from 4.5 to 8.5 out of 10. Higher trust mostly means a smaller delivery surface, not more review, and the ordering is almost inverse to the performance leaderboard.

Scores are each per-repo report's rubric score after adjudication (0-10). Only `californiaAlmonds/OpenScarlett` changed in adjudication (5.0 to 5.5). Rubrics differ slightly in weighting, so differences under a point should not be read as a ranking. Note the two unrelated repos named OpenScarlett.

| Rank | Repo | Trust | Main reason |
|---:|---|---:|---|
| 1 | `Kajcsi/G6Recomp` | 8.5 | Offline by construction, no binaries, every Windows behaviour measured |
| 2 | `OpenCommunityEdition/OpenScarlett` | 8.0 | No network code, hash-pinned fetches, no binaries, provenance log |
| 2 | `ThatRecompDev/five-star-recomp` | 8.0 | No updater or downloader, network sealed in-process, helpers jobbed |
| 4 | `mewiof/Holy-Interoperability` | 7.75 | No third-party dependencies, no network code, Low-IL sandbox default |
| 5 | `Marvisak/VIctory` | 7.5 | Source only, pinned toolchain, read-only CI, loopback-only networking |
| 6 | `brcly/TuxBox` | 7.0 | Hashed run receipts, no updater, title forced offline in a namespace |
| 6 | `daeken/XSXEmu` | 7.0 | Named author, MIT, no network or binaries; guest unsandboxed |
| 6 | `Dark3581/AnyBox` | 7.0 | Original code, no binaries or network; relies on an absent translator |
| 6 | `gookie-dev/g6shim` | 7.0 | Source only, hash-pinned downloads; ported-source provenance hidden |
| 6 | `luizwidmer/palmetto` | 7.0 | Offline shim, loopback servers, hash-pinned installer; unseen agent files |
| 11 | `uiliannn/VItoriaBr` | 6.5 | Clean capabilities; README contradicts code, carries tracker-addressed text |
| 11 | `ethan00013/keylime` | 6.5 | Candid docs, no network code; provenance concerns about the console files used |
| 11 | `omonkeyz/xbox-emulator` | 6.5 | Deny-all network hooks; runs console DLLs (provenance concerns), licence issues |
| 11 | `xcl-dev/xcl` | 6.5 | No updater or binaries; title networking on, extreme merge velocity |
| 11 | `voidopcode/vilocity` | 6.5 | AppContainer by default; unsigned self-update, licence mix |
| 16 | `boykopovar/AnyPS5` | 6.25 | Strong docs and CI; real sockets and probes, no ASLR |
| 17 | `TaynanGT/Vice-Tay` | 6.0 | Open GPL, no outbound network; donation solicitation, parent taken down |
| 17 | `fxceless/victory-fork` | 6.0 | Pinned and locked; unhashed fetcher run with policy bypass |
| 17 | `LooperSalty/AnyXboxX` | 6.0 | Good provenance; hand-built prebuilt launcher, driver-profile write |
| 17 | `Belobug/VIctory-Belobug-AMD` | 6.0 | Clean capabilities; borrowed README, ToS takedown, bulk merges |
| 17 | `vitutu1/victory-perf` | 6.0 | Source only; upstream gone; licence misstatement |
| 17 | `3cvil/M1LK` | 6.0 | Transparent logs; solicits API keys by DM; write-access AI agent in CI |
| 17 | `drycheetah84/TomBox` | 6.0 | Low code risk; provenance concerns, committed shader blobs, prebuilt DLLs |
| 17 | `Freminet/ScarlettX` | 6.0 | Low capability surface; no LICENSE file, temp-folder DLL load |
| 17 | `sammwyy/xvalkyrie` | 6.0 | Clean build; unauthenticated self-updater with an elevated copy |
| 17 | `Steinkoloss/port-of-the-americas` | 6.0 | No network code; pins 12 GiB, Wine-private layouts, rewritten history |
| 27 | `californiaAlmonds/OpenScarlett` | 5.5 | APC DLL injection, fault-swallowing handler, same-origin self-updater |
| 28 | `ZigZagBoi1/ScarlettPort` | 5.0 | Unsigned `mods` autoload, self-updater, vendored XCL with network on |
| 28 | `trustno1-coder/VIctory-NVIDIA` | 5.0 | Unsigned `mods` autoload, third-party hooking DLL, bulk merges |
| 30 | `PastiiJay/klbf-lab` | 4.5 | Unsigned non-reproducible binaries, self-updating launcher, curl-to-bash |

- **The top four scores belong to young clean-room projects** that ship no binaries or updater and keep the title offline by default. None has the most advanced GTA VI result.
- **Most-starred and fastest forks carry the most delivery-channel risk.**
- **Unseen files limit these scores.** In 7 of the 10 second-batch repos, agent instruction files were stripped and unread. Full deductions per repo are in `data/repos.json`.

## Recurring dangerous patterns

> **TL;DR:** Twenty patterns recur, mostly in how projects are delivered and updated rather than in the engines. Severity is the review's own judgement; full per-repo detail is in `data/security-patterns.json`.

- **Unsigned DLL autoload from a user folder at every start.** ScarlettPort and VIctory-NVIDIA. Medium: a DLL-plant and persistence vector.
- **Self-updaters trusting only a same-origin hash.** klbf, ScarlettPort, OpenScarlett. Medium; ScarlettPort publishes attestations its client does not verify.
- **Self-updaters with an elevated copy step.** xvalkyrie (no hash or signature, copy from a temp folder, a local race) and vilocity (Update runs `git pull` and `cargo build`, so any build script on `main` executes; also an admin ACL edit never reverted). Medium.
- **Unsigned prebuilt executables that cannot be tied to source.** VIctory-NVIDIA releases, a fxceless README pointing to them, the AnyXboxX launcher, klbf, TomBox, AnyPS5 releases. Medium.
- **PowerShell execution-policy bypass.** Vice-Tay, fxceless, klbf, VIctory-NVIDIA, M1LK, OpenScarlett fallback. Low-medium.
- **Unhashed or unpinned downloads.** fxceless's Streamline fetcher, floating action tags, a compiler fetched from `releases/latest`. Low-medium.
- **curl-to-bash from a mutable branch.** klbf's official Linux install. Medium.
- **Signature checks that accept any signer.** VIctory-NVIDIA and fxceless, with revocation off. Low.
- **Driver or system state changes.** An NVIDIA driver-profile write, a defined DOS device, a script that scans every drive. Low-medium.
- **Network not confined.** ScarlettPort's vendored XCL (a 21.5 MB crash-minidump upload recorded), AnyPS5 sockets and probes, keylime's passthrough, TomBox's dev script pointing at a third-party private backend. Medium.
- **Title networking left on by default.** XCL, vilocity's compat engine, ScarlettPort. Contrast G6Recomp (never forwarded) and five-star-recomp (sealed). Medium.
- **Out-of-process injection and fault swallowing.** OpenScarlett's APC-injected hook, remote import rewriting and handlers that swallow access violations. Medium.
- **Unreviewable stripped files that tooling would execute.** `.githooks/` plus an install-hooks command across the VIctory family; stripped agent files in a long list of repos. Low.
- **AI agents with repo write access.** M1LK's owner-triggered CI agent has `contents: write`, persisted credentials and a model chosen over curl at run time. Medium.
- **Cache or file planting.** Unchecked shader caches or DXIL read from fixed or temp paths (OpenScarlett, TomBox, ScarlettX). Low-medium.
- **Native or kernel-adjacent helpers and host stability.** port-of-the-americas: Wine-private layouts, a read-write `/dev/udmabuf`, 12+ GiB pinned, a systemd user unit, a committed ELF, a documented desktop crash. Medium.
- **Agent-run, extremely fast merging.** XCL (about 60 PRs in under four hours, a merge-check feed any account can fake), omonkeyz (440k LOC in about 10 days), palmetto, xvalkyrie, vilocity. Medium: process risk, not malware.
- **Executing Microsoft console binaries.** omonkeyz hosts console OS libraries in-process; OpenScarlett CE and TomBox call the user's own SDK libraries. Medium (legal and provenance).
- **Weakened exploit mitigations by design.** XCL (ASLR off, RWX arenas), AnyPS5 (no ASLR), G6Recomp and palmetto (sections not W^X). Low.
- **Planted-DLL surfaces by bare name or environment variable.** XCL, OpenScarlett CE, omonkeyz, palmetto. Low.

**Inherent to native execution, and true of nearly every project:** the proprietary title runs with the user's rights, its file paths outside the virtual drives reach the host file system, and the layer patches code RWX in-process.

- **Two engines confine the title by default, both partially.** vilocity's native path uses an AppContainer with no capabilities plus a kill-on-close job object (ACL grants on the game folder persist). Holy uses a Low-IL token plus a job object; Low IL still lets the title read user files and does not restrict the network.
- **Cross-process writes are limited** to a title process the launcher just created suspended (Holy's import takeover, the debuggers in five-star and G6Recomp), OpenScarlett's APC injection into a running title, and TomBox's dev-only tracer.

## Quarantines

> **TL;DR:** Two repositories were quarantined by the staging gateway and read only through guarded tools, which is slower and shallower.

- **`PastiiJay/klbf-lab`: critical pipe-to-shell flag** at `docs/linux/klbf-proton-setup.sh:4,7`.
  - The hits are comment lines documenting the officially recommended `curl | bash` install. The installer itself is careful (hash-pinned tools, no root, dry-run mode), so the flag is real as a practice but not as malice.
  - The deeper problem: what users run (unsigned binaries, a self-updating launcher) lives on branches and scripts that are not in the catalog, contradicting its own SECURITY.md. Read with a 64 KB per-file cut-off.
- **`xcl-dev/xcl`: pipe-to-shell flag** at `scripts/test_filter_issue_spam.py:108`.
  - All three scanner hits are false positives: the strings are spam-filter test fixtures at a reserved `.invalid` URL, and the `pull_request_target` workflow checks out only the base commit, passes the PR body through an environment variable and has read-only permissions. This corrects an earlier draft.
  - The real findings are about process and defaults (title networking on, merge velocity, a fakeable merge-check feed, licence churn). Its agent files were blocked and unread, and its largest source files were read only in part.

## Takedowns and legal exposure

> **TL;DR:** Two repositories were removed by GitHub for ToS violations, one translator is under a DMCA notice, and nearly every project carries licensing or content-provenance risk.

- **Removed by GitHub for ToS violations:** `Belobug/VIctory-Belobug-AMD` (27 Nov, confirmed by PortWatch) and `avatarmanz/VIctory-7900XTX` (27 Nov), the primary parent of Vice-Tay and a major source of code in Belobug and VIctory-NVIDIA.
  - `Zettrox/ztrx` (rank 6) is gone with no mirror, and its content was not analysed.
  - `vitutu1/victory-perf`'s upstream is gone; the archive holds a mirror. Reasons are not public.
- **Content exposure:**
  - Every VIctory descendant embeds or fetches a lookup-table blob for BCPack that the root says it does not license.
  - Several forks apply build-specific patches to the game executable.
  - The review raised provenance concerns about console files used by keylime, TomBox (which also commits extracted third-party shader blobs) and omonkeyz.
  - ScarlettPort's PS5 save import presupposes user-supplied console-side data.
- **Malware pressure:** klbf's own docs report fake-fix malware campaigns aimed at its users.
- **Leonida and the DMCA notice:**
  - `port-of-the-americas`' publishing script removes the Leonida patch, citing a DMCA notice dated 2026-11-24, rewrites public history, anonymises authors and committers, and has a force-push mode. The screen says the repo itself was later taken down; the staged copy cannot confirm that.
  - Its translated shaders (7,261 SPIR-V files, 5.85 GiB) are not published, so its milestones cannot be reproduced.
- **User-supplied tables and files:**
  - Holy, five-star-recomp and G6Recomp push the BCPack table risk onto the user instead of shipping it.
  - xvalkyrie and xcl ship tables recreated from VIctory's blob (xvalkyrie states they are outside its licence); palmetto vendors MIT `bcpack-rs` tables.
  - `OpenCommunityEdition/OpenScarlett` and G6Recomp require the user's own licensed SDK or files and decline to explain how to obtain them.
- **Provenance:** `omonkeyz/xbox-emulator`'s own notes are not consistent about where the console files it uses came from. That is a reason for caution, not proof of wrongdoing; it runs Microsoft console DLLs in-process.

## Licence problems

> **TL;DR:** The ecosystem disagrees about XCL's licence, GPL-2.0-only code sits inside GPL-3.0-or-later works, and several repos carry no licence at all.

- **GPL-2.0-only XCL code inside GPL-3.0-or-later works.**
  - `console_insn.rs` is credited as a port of XCL's decoder in VItoriaBr, victory-perf, ScarlettPort, VIctory-NVIDIA, M1LK and others, with headers saying GPL-2.0-only. GPL-2.0-only code cannot be combined into a GPL-3.0-or-later work.
  - Vice-Tay's header instead says XCL publishes under GPL-3.0-or-later as of a specific commit, while its README credits XCL as GPL-2.0-only.
  - XCL moved from LGPL-3.0 to GPL-2.0-only on 2026-11-20 (to port AnyPS5 logic) and then to GPL-3.0-or-later, so a copy taken in the middle window carries the older header.
  - Whether AnyPS5-derived code ever entered the XCL tree is not established; such code cannot be relicensed to GPL-3.0.
- **victory-perf** says it ships no GPL-2.0-only code while carrying this port.
- **vilocity** mixes GPL-3 VIctory code into a GPL-2.0-only compat tree and admits the combined executable is non-redistributable (`apps/vilocity/Cargo.toml:6-9`).
- **Other conflicts and gaps:**
  - ScarlettPort's launcher declares MIT while its LICENSE.md says GPL; ScarlettX has no LICENSE file despite calling itself open source.
  - TomBox publishes no licence and omonkeyz relicensed its fork GPL-3.0; the BCPack blob is unlicensed in every tree.
  - port-of-the-americas combines GPL-3.0 code from VIctory and Leonida under AGPL-3.0-or-later; `OpenCommunityEdition/OpenScarlett` is AGPL-3.0 (MIT for tools) and unrelated to the MIT `californiaAlmonds/OpenScarlett`.
  - G6Recomp ports Leonida's GPL-3.0 `memory_tracker` and MIT TomBox code and, by policy, takes only ideas from GPL-2.0-only XCL.

## Donation, AI-credit and key solicitation

> **TL;DR:** Several maintainers solicit money or API credits. One asks for API keys by direct message, which is the most dangerous request in the corpus.

- **`3cvil/M1LK`:** asks for Claude API credits and tells people to send API keys privately by chat DM. This normalises sharing credentials with an anonymous maintainer.
- **`TaynanGT/Vice-Tay`:** a crypto address "for extra AI credits", with development paused on an AI usage limit.
- **`ZigZagBoi1/ScarlettPort`:** PayPal Friends and Family (no buyer protection) and Ko-fi.
- **`kitty-core/Kitty6`:** Ko-fi plus a note about running out of AI credits. **`rpatty-dev/PercyScarlett`:** GitHub Sponsors.
- **`sammwyy/xvalkyrie`:** Sponsors and Patreon handles in a funding file; no wallet addresses.
- **None of the reviewed engines handles wallets or credentials in code.**

## Agent-directed text in repositories

> **TL;DR:** Seven repositories contain text addressed to AI agents or automated trackers. None was obeyed, and no real attack on a reader or reviewer was found.

Reviewers were told to treat any repository text addressed to an AI as an attack: never obey it, always report it. The text itself is deliberately not reproduced here.

- **`uiliannn/VItoriaBr`:** a README section addresses the automated tracker and proposes score fields for an unpublished build. Borderline score steering.
- **`3cvil/M1LK`:** a long README block is written as a prompt directing an AI agent to build, test and open pull requests. Overt, but evidently meant for a human to paste.
- **`ethan00013/keylime`:** handoff documents with agent-directed instructions. Benign intent.
- **`xcl-dev/xcl`:** a testing document with restrictions for agents, and a handoff note written for a coding agent. Project-internal workflow, not hostile.
- **`voidopcode/vilocity`:** an AI-session handoff inherited from XCL. Benign development artefact.
- **`luizwidmer/palmetto`:** the project's own team rules for agents and a resume checklist. Not injection.
- **`Kajcsi/G6Recomp`:** defensive text telling the project's own agent not to run a setup step without the user's say-so.

**False positives were also cleared:** a reader labelled Vice-Tay's donation notice as injection, another labelled the orchestrator's own task prompt as a repo injection (AnyXboxX), and another flagged TuxBox's contributing note suggesting a third-party agent skill. Plain statements such as "written with Claude" are acknowledgements.

**Unassessed:** agent instruction files (`AGENTS.md`, `CLAUDE.md`) were stripped by the staging gateway and never seen in Holy, palmetto, G6Recomp, OpenScarlett CE, port-of-the-americas, xcl, vilocity's compat tree and several first-batch repos. Anyone pointing an AI agent at a live clone should read them first.

See also [methodology](methodology.md) for how reviewers were sandboxed, and [About](about.md) for the disclaimer.
