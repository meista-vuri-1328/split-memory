# Roadmap: what to try next, ranked for low-end PCs


> **Snapshot as of 30 Nov 2026** · refreshed weekly · next refresh ~7 Dec 2026


This page exists so that the next experiment is picked from evidence instead of by trial and error. It takes the 30 deep-reviewed repositories, the structural and fixable ceilings from the unified report, and a cited picture of what typical low-end hardware looks like, and it ranks the directions that follow.

How to read it:

- **Tier** says who a direction serves: `low-end` (the two reference machines below), `mid-high` (helps, but is not what blocks a low-end machine) or `experimental` (answers a question, is not a target).
- **Status** says how far the scene got: `untried`, `shallow` (one project touched it), `partial` (built somewhere, off by default or unvalidated), `proven` (measured working, none yet) or `dead-end`.
- **Ceiling IDs** C1-C10 are the structural limits and F1-F12 the fixable ones from the unified report. Every FPS and timing figure here is self-reported and unverified. Nothing was run; this is static review.

## Who we are optimising for

> **TL;DR:** Two reference machines stand in for "low-end": a discrete-GPU PC with 16 GB RAM and an 8 GB card on a x8 link, and a shared-memory handheld or thin laptop. The current leaders were built and measured on much bigger machines and miss both on RAM, cores and VRAM.

**Reference machine A: discrete low-end PC.**

- 6-8 CPU cores, 16 GB RAM, an 8 GB card such as an RTX 4060, RTX 4060 Ti, RTX 5060, RX 7600 or Arc B580. All of these are listed as PCIe x8 cards in the spec tables found for this review.
- PCIe 4.0 x8 is about 15.75 GB/s per direction by calculation (16 GT/s, 8 lanes, 128b/130b); PCIe 3.0 x8 is about 7.9 GB/s. A x8 card in an older PCIe 3.0 slot halves again, and reviewers flagged 8 GB cards losing a lot of performance when they overflow VRAM on Gen3/Gen4 links.
- Why this is the right target: the October 2026 Steam survey reported 16 GB as the most common RAM size (41.42%, ahead of 32 GB at 37.06%), the RTX 3060 as the top GPU (about 3.6%), and eight-core CPUs as the most common core count in the most recent months found (about 28%). The survey is opt-in and swings month to month.

**Reference machine B: shared-memory handheld or thin laptop.**

- One LPDDR pool shared by CPU and GPU, 16 GB typical, no PCIe between them.
- Memory bandwidth: Steam Deck about 88 GB/s (LPDDR5-5500 on a 128-bit bus; one source gives 102.4 GB/s for the OLED model), ROG Ally X about 120 GB/s (LPDDR5-7500), Ryzen AI 300 "Strix Point" 120-128 GB/s (LPDDR5X-7500 or 8000), Intel Lunar Lake about 136 GB/s (computed from LPDDR5X-8533 on 128 bits).
- For scale: Xbox Series S has 224 GB/s on 8 GB and 56 GB/s on 2 GB; Series X has 560 GB/s on 10 GB and 336 GB/s on 6 GB. A handheld has well under half of Series S bandwidth.

**Experimental tier (not a target): Strix Halo-class UMA.** About 256 GB/s of unified LPDDR5X, large shared memory and a big integrated GPU. It matters only because it answers "does removing PCIe fix it?" (direction D1). It is far above the reference machines.

**Why the current leaders miss these machines**

- **RAM.** The leading VRAM-twin fork reports 23.5-27.4 GB of working set (`TaynanGT/Vice-Tay`); the root design needs about 33 GB (`Marvisak/VIctory`); another fork reports 30-46 GB private commit (`Belobug/VIctory-Belobug-AMD`) and one states a 32 GB floor (`trustno1-coder/VIctory-NVIDIA`). The one run on a real 16 GB laptop peaked at 15.8-17.8 GB commit with free RAM near zero (`3cvil/M1LK`).
- **CPU.** The leading fork keeps about ten cores busy (624 CPU-seconds a minute) with a serial submission thread (`TaynanGT/Vice-Tay`). One fork's gain is credited to pools sized for 16 and 24 logical CPUs (`LooperSalty/AnyXboxX`).
- **VRAM.** The same fork uses 8.8 GB of VRAM; another needs about 10 GB (`Marvisak/VIctory`); a zero-copy fork on Linux shows 11.7 GB in use (`brcly/TuxBox`). A 12 GB card ran out of budget once frame generation was on (`trustno1-coder/VIctory-NVIDIA`).
- **Copy cliffs.** Where buffer copies live decides the PCIe bill: 512 MiB of VRAM copies gave 3 fps in the heaviest passes, 2048 MiB gave 21-25 fps (`fxceless/victory-fork`). An 8 GB card cannot hold that.
- **x8 links.** Copy-back cost varies by more than 10x across platforms in one audit: 5.2 ms on one desktop card, 57-85 ms on a laptop card (`trustno1-coder/VIctory-NVIDIA`). Whether link width is the cause was not tested. The only 8 GB-class data points are slow: 3.4-9 fps on an RTX 3060 with a 6-core CPU (`ZigZagBoi1/ScarlettPort`), 4-6 fps on an RTX 5060 Ti (`uiliannn/VItoriaBr`; the 5060 Ti is generally a x8 card, not confirmed in this pass), and 3-4 fps in the world on an 8 GB NVIDIA card with zero-copy (`Dark3581/AnyBox`).
- **Intel hosts.** The title's Zen 2-only instructions trap on Intel CPUs: about 27 s of CPU per 9 s frame before caching (`3cvil/M1LK`, `vitutu1/victory-perf`), and GPU work of only 0.2-0.5 s inside 17-43 s frames in another (`xcl-dev/xcl`).
- **Resolution tricks.** Many headline figures use a 720p or 540p internal render and frame generation (`LooperSalty/AnyXboxX`, `vitutu1/victory-perf`, `trustno1-coder/VIctory-NVIDIA`). They lower GPU cost but not the coherence cost this roadmap targets.

## The budget gap

> **TL;DR:** Rough arithmetic from the measured numbers says a low-end machine needs about half of the leaders' RAM, a third less CPU and a fifth less VRAM, and it can afford the bus bytes but not the per-copy overhead. These are estimates, not measurements.

All rows are **estimates** built from self-reported figures and my own assumptions (for example, 3-4 GB of RAM taken by the OS and desktop).

| Resource | Leader today | Reference A can give | Cut needed (estimate) |
|---|---|---|---|
| RAM | 23.5-27.4 GB working set; 30-46 GB in other forks | about 12 GB after OS and desktop | 50% or more; 25-30% for the 16 GB laptop run |
| CPU | about 10 busy cores, 33.7 ms of submission prep in a 47.3 ms frame | 6-8 cores, shared with the title's own threads | 25-40% fewer CPU-seconds, and prep must fit in a frame |
| VRAM | 8.8 GB (leader); texture copies alone reach 7.5 GB in one design | about 7 GB usable of 8 GB | about 20%, or graceful degradation (D19) |
| Bus bytes | 86.8 MB up + 29.9 MB back per 47.3 ms frame | 15.75 GB/s per direction (Gen4 x8) | none for bytes: about 2.6 GB/s up at 30 fps is roughly 17% of the link |
| Bus latency | 269 copies for 76.6 MB on the drawing queue in one frame | same link, more copies per second needed | fewer, larger copies; per-copy overhead dominates, not bandwidth |

Three readings follow from this.

- **RAM is the first wall, not the bus.** Paging on a 16 GB machine costs more than any copy protocol change. One review attributes much of a 0.5 to 2.8 fps step on an 8 GB / 16 GB laptop to removing overcommit (self-reported, attribution uncertain). Directions D13 and D12 come first for that reason.
- **Zero-copy cannot take the bus on x8.** Measured read-once bandwidth for imported memory was 10-23 GB/s on discrete cards, about 20x below VRAM (`mewiof/Holy-Interoperability`). On a x8 link the ceiling is the 15.75 GB/s above, so the penalty cannot be better than that (estimate).
- **A frame at 30 fps is 33 ms.** Even on the best card the leader's preparation alone is 33.7 ms, so the CPU path must be cut by 2-3x, not just trimmed.

## Directions

> **TL;DR:** 24 directions, ranked for the low-end reference machines. The first five are cheap or measuring steps that remove the walls above; the structural bets (write marks, hybrid placement) come next; the UMA question comes last because it is not a target.


### Low-end PC (reference: 16 GB RAM, 8 GB VRAM GPU, plus shared-memory APUs and handhelds)

#### D13: Paging-aware commit budgeting: size every copy, twin and window from measured free RAM

- **Status:** partial
- **Effort:** S
- **Ceilings:** C6 Memory duplication; C9 Import rules of the host stack
- **Problem:** On a 16 GB host the leading designs commit more than physical RAM, so Windows pages and frame time collapses before any bus limit matters. One review attributes much of a 0.5 to 2.8 fps step on an 8 GB / 16 GB laptop to removing overcommit rather than to a new copy protocol (self-reported, attribution uncertain). Today the budgeting is ad hoc: launcher presets, a 'close everything and add a pagefile' note, and one auto-selected 8 GiB profile.
- **Next experiment:** On a 16 GB machine (or a host limited to 16 GB), record commit, working set and page-in rate over one fixed replay of the walking scene. Add a start-up budget = physical RAM minus measured OS/desktop baseline and let the layer pick twin sizes, shadow retention, window eviction and texture mip drops to stay under it. Compare against the unconstrained build with the same replay.
- **Success criterion:** Peak commit stays under ~90% of physical RAM with page-in rate near zero for a 5-minute replay, and median walking frame time is at least 2x better than the same build left to overcommit; or the build declines features with a clear message instead of thrashing.
- **Why it might fail:** The title's own reservations are commit-charged whatever the layer does (two 24 GiB ranges and single ~6 GiB requests are reported), so the floor may already exceed a 16 GB budget. Trimming copies moves cost onto the bus or CPU. Budgets read at start can go stale when the desktop or other apps grow.
- **Prior work:**
  - `3cvil/M1LK`: Peak commit 15.8-17.8 GB on a 16 GB laptop with free RAM near zero; lazy commit of never-touched buffers tried (README.md:53; shadow.rs:109-143) Result: Trimmed RAM only; paging remained the first-order cost (self-reported)
  - `TaynanGT/Vice-Tay`: 23.5-27.4 GB working set; README notes paging collapses frame rate (docs/measurements.md:113-119) Result: Shows the leading fork cannot run unmodified on 16 GB
  - `californiaAlmonds/OpenScarlett`: Auto-selects an 8 GiB title budget on hosts with 18 GiB RAM or less (kernelx_shim.cpp:219-225) Result: Implemented; no fps data
  - `Steinkoloss/port-of-the-americas`: Watchdog plus a 22 GB memory cap after one run took the desktop session down (tools/watchdog.sh:15-17) Result: Crash containment, not a budget
  - `brcly/TuxBox`: Refuses to create swap silently; VRAM-reserve spill to sysmem and resident-PSO eviction (placement/residency.rs:1-10) Result: Partial mitigations for 17.7 GB commit
  - `mewiof/Holy-Interoperability`: Heap blocks shrunk to cut commit charge 7.5 to 2.1 GiB; host RAM reported to the title capped at 16/10 GiB (PLATFORM_NOTES.md) Result: Works as a footprint lever

#### D12: RAM de-duplication: drop the third copy and trim allocator over-reservation

- **Status:** shallow
- **Effort:** M
- **Ceilings:** C6 Memory duplication
- **Problem:** Title memory plus a host-side copy plus a VRAM twin means the same GPU-visible bytes can be resident three times; leaders report 23.5-46 GB. A 16 GB machine needs the leader footprint roughly halved. Several concrete savings are named but unbuilt.
- **Next experiment:** Inventory resident bytes by owner (title pages, host shadow, snapshot, VRAM twin, descriptor mirrors, view caches, allocators, upload rings) in one replay on a 16 GB machine. Implement the two cheapest cuts the inventory supports (candidates: dirty bitmap in place of byte snapshot, release of never-freed windows, bounded view caches) and re-measure commit and frame time.
- **Success criterion:** At least 5 GB less commit in the same scene with frame time within 10% of the baseline, and a published per-owner breakdown that other forks can reuse.
- **Why it might fail:** Every copy removed adds CPU or bus work elsewhere: a dirty bitmap needs reliable write discovery, and dropping a twin removes the cheap compare. Some duplicates (host textures versus device-tiled textures) cannot be merged on hosts whose tiling differs from the console.
- **Depends on:** D13
- **Prior work:**
  - `omonkeyz/xbox-emulator`: Shadow path holds title + byte snapshot + L0 shadow; proposes a dirty bitmap in place of the snapshot (title_shadow.rs:14-17,66-69) Result: Untried; would drop one of three copies
  - `TaynanGT/Vice-Tay`: View-shape key fix cut a leak from 52 GB to 27 GB over 70 minutes (docs/findings-rtx4090.md:7-32) Result: Shows view-cache leaks are a RAM risk on 16 GB
  - `Belobug/VIctory-Belobug-AMD`: 30-46 GB private commit: list allocators 9 GB, windows 7, uploads 4 (README.md:37) Result: Allocator reduction listed as open work (residency.rs)
  - `ZigZagBoi1/ScarlettPort`: Card-copied buffer committed three times (592 MB on card plus 5.7 GB in PC memory in one case); allocator trimming enforced only in launchers (docs/unified-memory-audit.md:227-229) Result: Audited, not fixed in the engine
  - `trustno1-coder/VIctory-NVIDIA`: Up path costs two CPU copies plus one PCIe transfer per dirty byte (host/send.rs) Result: Single-copy path proposed, not done
  - `gookie-dev/g6shim`: Never-freed 4 MiB windows evicted (shadow.cpp:26,83-109) Result: Partial; unwatched memory still copied whole
  - `Steinkoloss/port-of-the-americas`: Duplicate texture residency (pool page plus VkImage) and unbinding dead RT/DS backing estimated at 4-5 GiB with demand pinning (docs/ram_plan.md section 4) Result: Estimate only

#### D11: Controlled same-title, same-hardware benchmark on a low-end profile (8 GB VRAM, 16 GB RAM, PCIe 4.0 x8)

- **Status:** untried
- **Effort:** L
- **Ceilings:** C1 Write discovery has a per-page floor; C2 Every shared byte crosses the bus; C3 GPU-to-CPU visibility costs a submission round trip; C8 The uncached-read tax of in-place import
- **Problem:** Every number in the scene is self-reported on different cards, scenes and settings, and almost none comes from an 8 GB / 16 GB / x8 machine. The designs that look best on paper (zero-copy, asynchronous) are the ones with the worst uncached-read tax, and nobody has run them head to head. Without this, directions 2-5 are ranked on inference.
- **Next experiment:** Pick one recorded replay and one build per memory family (VRAM twins, sparse windows, zero-copy import, arena). Run each on an 8 GB / 16 GB / PCIe 4.0 x8 machine, then repeat with the link forced to x4 or Gen3 if firmware allows. Log frame time split (prep, up, GPU, back), bytes per frame in each direction, commit and page-in rate.
- **Success criterion:** One table with identical scene, settings and hardware for at least three families, including the link-width sensitivity, published with raw logs.
- **Why it might fail:** Static review cannot do it. Running these builds carries legal and security risk and must happen in an isolated environment by someone who accepts it. Replay tooling may be build-locked.
- **Prior work:**
  - `vitutu1/victory-perf`: Ships capture/replay tooling and a settle-point model (host.rs:2061-2105) Result: Replay exists; no A/B of render scale vs coherence
  - `PastiiJay/klbf-lab`: Community benchmark JSON format with a checker tool (KLBF-Bench-BM-v1) Result: A shared result format already exists
  - `Belobug/VIctory-Belobug-AMD`: Frame record/replay of about 14k lines in the lineage (replay/*) Result: Tooling only
  - `xcl-dev/xcl`: XCL_LOOK_STATS counters exist but no committed shares of frame (HANDOFF) Result: Attribution missing
  - `ZigZagBoi1/ScarlettPort`: RTX 3060 + 6-core CPU: 3.4 fps measured, 7-8 claimed, 9.1 tester average Result: Closest data point to the reference machine; inconsistent

#### D19: VRAM-budget-aware placement with graceful degradation (twins, textures, frame-generation reserve)

- **Status:** partial
- **Effort:** M
- **Ceilings:** C2 Every shared byte crosses the bus; C6 Memory duplication
- **Problem:** Where buffer copies live decides the PCIe bill: on one 12 GB card 512 MiB of VRAM copies gave 3 fps in the heaviest passes and 2048 MiB gave 21-25 fps. An 8 GB card cannot hold twins and textures at that size, and twins can cost up to 2-3x the buffer size. The scene has budget heuristics but no agreed policy for what to drop first.
- **Next experiment:** Build a ranked placement table for an 8 GB budget: compute-pass buffers first (largest measured effect), then CPU-written constants, then textures with mip drop, with frame generation off by default on 8 GB. Retry refused buffers when budget frees. Run the same replay at 6, 8 and 12 GB budgets by capping the layer.
- **Success criterion:** A curve of fps versus VRAM budget with no hard cliff between 6 and 12 GB, and the heaviest passes under 2 ms at the 8 GB setting.
- **Why it might fail:** Priorities may differ per scene (compute-pass buffers versus textures), so a static policy could pick wrong. Dropping texture mips changes the picture. Pageable-VRAM overcommit can add its own stalls.
- **Prior work:**
  - `fxceless/victory-fork`: 512 MiB card copies = 42/32/27 ms heaviest passes (3 fps); 2048 MiB = 0.19-0.41 ms (21-25 fps) on RTX 4070 SUPER (shadow.rs:180-187) Result: Measured, large effect
  - `ZigZagBoi1/ScarlettPort`: Card copies capped at 18% of VRAM, 512-2048 MiB on cards up to 12 GB; a refused buffer is never re-asked (shadow.rs:306-329,417) Result: Scaling rule exists; no retry
  - `PastiiJay/klbf-lab`: Card copies for buffers 16-512 MiB while 20% of the VRAM budget stays free; BVH skinning list 50.5 to 4.5 ms (shadow.rs:106-156) Result: Works; shared windows (3,552 of 5,400 MB) still cross the bus by default
  - `trustno1-coder/VIctory-NVIDIA`: 12 GB cards run out of budget once frame generation is on (README.md:486-491) Result: Open
  - `voidopcode/vilocity`: Card copies up to 25% of budget, doubled by before-twins (shadow.rs:180-187) Result: Documented
  - `Dark3581/AnyBox`: Texture budget 4.6 GiB then top-mip drop; VK_EXT_pageable_device_local_memory (README.md:340; ConsoleDevice.cpp:1489-1497) Result: Fits VRAM; no number
  - `ZigZagBoi1/ScarlettPort`: Levels-on-demand short circuit wastes 2.2-3.0 GB of VRAM (docs/unified-memory-audit.md) Result: Fixable, unfixed
  - `mewiof/Holy-Interoperability`: Texture VRAM copies reach 7.5 GB against 6 GB of title texture memory, released under pressure (PLATFORM_NOTES.md:1155-1162) Result: Alone nearly fills an 8 GB card

#### D2: GPU-resident write tracking: translator write marks (dirty bits set by shaders)

- **Status:** untried
- **Effort:** L
- **Ceilings:** C1 Write discovery has a per-page floor; C2 Every shared byte crosses the bus; C3 GPU-to-CPU visibility costs a submission round trip; F4 CPU snapshot/compare for copy-back; F9 64 KiB copy-back amplification; F10 Translator-side write marks
- **Problem:** The layer learns of GPU writes by snapshot-and-compare, byte diff or a hash pass over 64 KiB pieces, which costs CPU memory bandwidth and fetches about 6x more bytes than needed. The projects own the shader translator, so each store can set a dirty bit instead. Three projects name this as the missing prerequisite for moving pages to VRAM homes.
- **Next experiment:** In one translator, emit a per-4 KiB dirty bit next to stores in a single heavy pass (skinning is the best-documented writer) and use it to replace the hash pass for that pass only. Compare bytes fetched back and frame time.
- **Success criterion:** Copy-back bytes within 1.5x of true changed bytes for that pass, hash pass removed for it, frame time not worse.
- **Why it might fail:** An atomic OR per store adds ALU and memory traffic on a GPU that is already ALU-bound in some translators. Every store kind must be covered (UAV, raw address, image, indirect). It does nothing for CPU-side write discovery.
- **Prior work:**
  - `ThatRecompDev/five-star-recomp`: Names translator write marks as required to give zero-copy pages a VRAM home; game marks nearly all memory GPU-writable (docs/physical-memory.md:256-264) Result: Untried
  - `TaynanGT/Vice-Tay`: GPU-side dirty mask would remove the largest CPU memory-bandwidth cost (shadow.rs:4094) Result: Open work
  - `vitutu1/victory-perf`: CARD_COMPARE hashes every declared-written 64 KiB piece each submission; masks proposed (memory.rs:50-53) Result: Open work
  - `uiliannn/VItoriaBr`: GPU-side dirty masks listed as untried (memory.rs:44) Result: Untried
  - `brcly/TuxBox`: Per-shader written descriptor slots cut texture readback 939 MiB to ~300 MiB per batch (docs/FOCUS.md:27) Result: Works for textures; shows write attribution pays
  - `voidopcode/vilocity`: Unbounded skinning writers defeat declared-range tracking; dependants waited 25-30 ms of 105 (card_steps.rs:16-24) Result: Concrete case for exact marks

#### D16: Sub-piece copy-back: fetch 4 KiB or smaller units instead of whole 64 KiB pieces

- **Status:** untried
- **Effort:** M
- **Ceilings:** C1 Write discovery has a per-page floor; C2 Every shared byte crosses the bus; F9 64 KiB copy-back amplification
- **Problem:** One changed dword flags a 64 KiB piece, so landing fetched about 98 MB to place about 16 MB per frame (roughly 6x). On a x8 link and a laptop dGPU that amplification is the visible cost: copy-back was 5.2 ms on one desktop card and 57-85 ms on a laptop card in the same audit.
- **Next experiment:** Keep 64 KiB tracking but make the GPU compare pass emit a per-4 KiB mask, then fetch only masked 4 KiB runs coalesced into a few copies. Measure bytes and frame time on the heaviest landing scene.
- **Success criterion:** Fetched bytes within 2x of landed bytes (from ~6x) with no increase in copy count that offsets the saving.
- **Why it might fail:** The previous attempt at uniformly finer pages lost because the checks cost more than the copies saved. Fetching many small pieces raises per-copy overhead, which already dominates over raw bandwidth.
- **Prior work:**
  - `ZigZagBoi1/ScarlettPort`: 98 MB fetched to land ~16 MB; landing took 58-60 ms of a 104 ms frame before a landing pool (land.rs:5-12) Result: Measured; sub-piece fetch proposed, not built
  - `trustno1-coder/VIctory-NVIDIA`: Copy-back 5.2 ms on RTX 5080 versus 57-85 ms on RTX 5070 Ti Laptop; finer tracking units cost more in checks (docs/unified-memory-audit.md:186-195; watch.rs:30-33) Result: Platform sensitivity measured
  - `voidopcode/vilocity`: Landing later about 630 pieces / 40 MB per frame after tuning (host.rs:2421-2430) Result: Best sizing figure for a x8 budget
  - `xcl-dev/xcl`: Uploads changed 64-byte chunks by hash diff through an async ring (sparse.rs:1-17) Result: Shows the CPU-to-GPU direction at fine grain
  - `boykopovar/AnyPS5`: Byte-merge write-back stores only bytes the shader changed and the CPU did not (docs/dev/debt/libSceAgcDriver.md:417,421) Result: Works on PS5 titles

#### D17: Multi-threaded submission preparation for 6-8 cores (two-stage submit lane, sharded locks, core-aware pools)

- **Status:** partial
- **Effort:** L
- **Ceilings:** F1 Synchronous per-submission waits and the single global submission lock; F6 One host queue for all title queues; CPU-mediated memory waits; F8 Single-threaded list translation
- **Problem:** The leading forks keep one ordered submission thread that serialises translate, refresh and land (40-48 ms of a 55 ms frame) and use about ten busy cores. A 6-8 core machine also runs the title's own threads. Pool sizes in at least one fork are keyed to 16 and 24 logical CPUs.
- **Next experiment:** Measure CPU-seconds per frame by thread role on a 6-core CPU (title, submit, thin lists, landing, compile). Add a 6-core preset that sizes pools to leave headroom for the title and test enabling the shared-lock and sharded-journal options by default.
- **Success criterion:** Median frame time on a 6-core CPU within 25% of the same build on a 12+ core CPU, with total busy cores at or below 7.
- **Why it might fail:** Parallelising an ordered lane risks correctness (ordering of dependent copies); the owners call the split risky. Fewer cores means thin-list replay and landing compete with the title's threads.
- **Prior work:**
  - `Belobug/VIctory-Belobug-AMD`: Submission thread 40-48 ms; two-stage split is 'what is next' item 1; shared guard lock and sharded journal off by default (docs/findings.md; port_journal.rs) Result: Open
  - `TaynanGT/Vice-Tay`: ~10 cores busy, 624 CPU-seconds per minute; thin lists replayed on 8+ workers (docs/measurements.md:113-119) Result: Core demand above a low-end part
  - `trustno1-coder/VIctory-NVIDIA`: One submitting thread binds the frame; card idle 8-9 ms of 28 ms; split called riskiest (docs/unified-memory-audit.md:21-25) Result: Open
  - `LooperSalty/AnyXboxX`: Big pools (12/8/6 threads) credited with 19.6 to 23.8 fps on a 24-thread CPU, one run each (settings.rs:55-60) Result: Gain depends on many cores; no 6-8 core preset
  - `vitutu1/victory-perf`: P-core pinning for GPU-critical threads on hybrid CPUs (affinity.rs:1-8) Result: Works on one 8-core X3D
  - `ZigZagBoi1/ScarlettPort`: Linear interval scans in the write-watch journal and chunk walks in descriptor workers audited as fixable (watch.rs) Result: Open

#### D18: GPU compute detile (and partial-row refresh) to remove per-texture CPU cost

- **Status:** partial
- **Effort:** M
- **Ceilings:** C5 Descriptors and tiled textures live in title memory; F5 Whole-texture CPU re-detile; F11 CPU texture detile and per-pump budgets
- **Problem:** Tiled textures are re-detiled on the CPU, often whole-texture on any change: up to 430 MB a frame in the root, 19 ms a frame on one submit thread, and a 4 ms per-present budget in another. On 6-8 cores that competes with everything else. Five projects name GPU detile as remaining work.
- **Next experiment:** Turn on the existing GPU detile in one fork for the layouts it handles, keep CPU detile as the fallback for the scrambled layout, and measure CPU time and texture-pop latency per frame.
- **Success criterion:** Texture CPU time under 2 ms per frame on a 6-core CPU with no visual regressions on supported layouts.
- **Why it might fail:** Layouts differ per host GPU generation (RDNA2 console versus newer host tiling), so a detiler must be written and verified per layout. Console swizzle modes are not all covered. VRAM must hold a linear staging copy.
- **Prior work:**
  - `boykopovar/AnyPS5`: GPU compute detile in use for PS5 surfaces (TextureDetile.comp) Result: Works on a different console format
  - `3cvil/M1LK`: GPU detile tried but scrambles one texture layout; CPU detile remains (README.md:239) Result: Tried, not adopted
  - `LooperSalty/AnyXboxX`: GPU detile ported, off by default, never measured (detile.rs:36-39) Result: Untested
  - `trustno1-coder/VIctory-NVIDIA`: GPU detile and levels-on-demand exist but off or defective (gpudetile.rs) Result: Defective
  - `mewiof/Holy-Interoperability`: GPU compute detile named as remaining work; partial-row refresh finer than the root (texture_upload.h) Result: Partial
  - `Steinkoloss/port-of-the-americas`: Up to 64 MiB detile per submit; 18k streamed mirrors made textures appear layer by layer over minutes (d3d12_xs.cpp:2549-2575) Result: Budget limits visible

#### D3: Guest-allocator interception to classify allocations (CPU-only, GPU-only, shared, write-combined)

- **Status:** shallow
- **Effort:** L
- **Ceilings:** C1 Write discovery has a per-page floor; C2 Every shared byte crosses the bus; C3 GPU-to-CPU visibility costs a submission round trip; C6 Memory duplication
- **Problem:** Titles state intent through allocation attributes and heap types, but the layers mostly copy everything that might be GPU-visible. Classification would let GPU-only memory live in VRAM with no tracking, write-combined CPU-written data go to ReBAR, and cacheable CPU-read data stay in RAM. It is also the cheapest way to shrink the tracked set on a low-end machine.
- **Next experiment:** Log allocation attributes against observed CPU touches for one replay and count how many bytes are GPU-only, write-combined and shared. Decide placement from that table.
- **Success criterion:** Share of tracked bytes removed by classification is reported, and misclassification rate (CPU touch of GPU-only) is under 1% of touched pages.
- **Why it might fail:** The console OS does not enforce the attributes, so the title may CPU-touch GPU-only memory. A fallback (guard the CPU view, migrate on touch) is needed.
- **Prior work:**
  - `Marvisak/VIctory`: Captures allocation hooks but the note says memory types change nothing here (xmem.rs:1-4) Result: Shallow
  - `3cvil/M1LK`: Write-combined attribute used only to skip copy-back (wc_back.rs:1-12) Result: Copy-back 170 ms to ~30 ms; stale-byte artefacts accepted
  - `xcl-dev/xcl`: Window split into sparse VRAM and a coherent window by allocation kind Result: Partial
  - `OpenCommunityEdition/OpenScarlett`: Converts DEFAULT and UPLOAD heap types; Windows 10 dGPU limited to 1 MiB sysmem buffers (pc_backend.cpp:3929-3974) Result: Partial
  - `ThatRecompDev/five-star-recomp`: Suggests classifying so only CPU-owned data stays in system memory (docs/physical-memory.md:191-264) Result: Idea

#### D14: Series S ('Lockhart') memory profile as the default for 16 GB hosts

- **Status:** shallow
- **Effort:** M
- **Ceilings:** C6 Memory duplication; C9 Import rules of the host stack
- **Problem:** The Series S console budget (8 GB for the game, 224 GB/s) is the nearest console analogue to a 16 GB PC. Most forks already run the Series S profile for resolution, but memory budgets and pool sizes mostly stay at Series X sizes. One project selects an 8 GiB title budget automatically on 18 GiB hosts, with no results.
- **Next experiment:** Run the same replay on the Series S profile with every pool and heap table at Series S sizes (not mixed), record commit and VRAM, then compare with the mixed profile.
- **Success criterion:** Commit at least 30% lower than the mixed profile with no new missing-geometry reports.
- **Why it might fail:** The title may allocate more than the Series S budget on PC for pools it expects to stream. Profile changes can break save compatibility or change visible quality. The Series S upscaler shaders reportedly do not translate in one fork.
- **Depends on:** D13, D12
- **Prior work:**
  - `californiaAlmonds/OpenScarlett`: Lockhart 8 GiB mode auto-selected at 18 GiB RAM or less; VRAM residency manager (kernelx_shim.cpp:219-225,487-491) Result: Implemented; no fps data
  - `3cvil/M1LK`: Series S profile at 720p internal, ~4.5 fps on an 8 GB / 16 GB laptop (README.md:51) Result: Self-reported; about a third of draws skipped
  - `vitutu1/victory-perf`: Larger Series X heap table applied on the Series S profile (hooks.rs:97-122) Result: Shows profile mixing

#### D4: Hybrid placement: zero-copy for CPU-owned data, VRAM for GPU-owned data, with per-page return

- **Status:** partial
- **Effort:** XL
- **Ceilings:** C2 Every shared byte crosses the bus; C3 GPU-to-CPU visibility costs a submission round trip; C8 The uncached-read tax of in-place import
- **Problem:** Each project built a piece: promotion of settled GPU-written pages, a VRAM page cache with a write flag per line, sparse VRAM windows plus a small coherent window. None runs by default or has been benchmarked against the others. On x8 links the choice of who pays the bus matters more.
- **Next experiment:** Replace the drain with a per-page last-use point (timeline semaphore) in one design and promote only pages that D3 classifies as GPU-only.
- **Success criterion:** Return stall under 1 ms median and promoted bytes fit an 8 GB budget.
- **Why it might fail:** Needs D2 or D3 to know which pages the GPU owns. Return storms under fine-grained sharing; the drain-on-touch design stalls the whole queue.
- **Depends on:** D2, D3, D19
- **Prior work:**
  - `Dark3581/AnyBox`: Promotes settled GPU-written pages to ReBAR VRAM; CPU touch drains the queue up to 30 s (TitleAddressSpace.cpp:1382-1404,2417-2541) Result: Off by default; author calls it the biggest lever
  - `mewiof/Holy-Interoperability`: Opt-in VRAM page cache with a GPU write flag per line (page_cache.cpp:24-38) Result: Off by default, unvalidated
  - `xcl-dev/xcl`: Sparse VRAM windows plus small coherent window; re-homes imported pages on NVIDIA (uma_driver.rs:1-10) Result: Claimed ~5 fps world, unverified
  - `ethan00013/keylime`: VRAM for GPU-only DEFAULT heaps described but not implemented (host.h:7-11) Result: Untried

#### D15: Lazy landing on CPU read fault instead of eager copy-back

- **Status:** untried
- **Effort:** L
- **Ceilings:** C3 GPU-to-CPU visibility costs a submission round trip; F9 64 KiB copy-back amplification
- **Problem:** Copy-back fetches GPU-written pieces every submission whether or not the CPU will read them. Landing only on a CPU read fault removes the work for the pieces never read, which is most of them. It is named as the only way around under-informed copy-back.
- **Next experiment:** Enable the ported lazy readback option in one fork on a fixed replay, count faults taken per frame and the stall they cause.
- **Success criterion:** Net frame time lower with fewer than 100 read-fault stalls per frame.
- **Why it might fail:** Titles that read GPU results in the same frame (ocean maps, BVH sizes, indirect counts) force a stall at the fault, so the saving may be smaller than assumed. Guard faults cost about 5 us each and are serialised.
- **Prior work:**
  - `ZigZagBoi1/ScarlettPort`: Lazy landing on read fault named as the only way around copy-back amplification; not built (docs/unified-memory-audit.md:33) Result: Unbuilt
  - `omonkeyz/xbox-emulator`: Lazy copy-back on CPU fault proposed to take copy-back off the GPU critical path (6.4) Result: Untried
  - `LooperSalty/AnyXboxX`: Demand readback over a private copy queue ported, off by default, unmeasured (watch/lazy_back.rs:1-4) Result: Untested
  - `Dark3581/AnyBox`: Guard CPU views and fault back on touch for promoted pages Result: Works but drains the queue

#### D20: Remove the Intel CPU instruction tax by patching hot sites once

- **Status:** partial
- **Effort:** S
- **Ceilings:** C9 Import rules of the host stack
- **Problem:** The title uses Zen 2-only instructions; on Intel hosts each one raises an exception that the layer emulates. Reported costs before caching were 27 s of CPU per 9 s frame, and in one fork the GPU did only 0.2-0.5 s of work in frames of 17-43 s. Caching and one loop stand-in help; other sites are unhandled in some forks.
- **Next experiment:** Count per-frame traps by instruction kind on an Intel host, then replace each hot site once with a native sequence (or cache the decode) and re-count.
- **Success criterion:** Traps per frame below 100 and no frames where exception handling exceeds GPU time.
- **Why it might fail:** Patching code in place is build-specific and may trip integrity checks; runtime-generated code cannot be patched ahead of time.
- **Prior work:**
  - `xcl-dev/xcl`: A loop of one such instruction patched to a native stand-in on CPUs without it (eh.rs:259-318) Result: Removed an exception per loop
  - `3cvil/M1LK`: Region caching after VEH emulation; six threads spent 25-78% in VirtualQuery (console_insn.rs:18-27) Result: Cost reduced, not removed
  - `ethan00013/keylime`: Full exception round trip per use; in-place patch listed as open (cpu.cpp:57-85) Result: Open
  - `Kajcsi/G6Recomp`: Presents a Zen 2 CPUID view and refuses hosts lacking 22 baseline features (runner.cpp:314-356) Result: Instruction handling not written
  - `boykopovar/AnyPS5`: Offline instruction lowering for Intel/AVX-only hosts; runtime-generated code unsupported (docs/user/USAGE.md:130) Result: Partial

#### D21: Shader size and compile-time reduction (own DXIL backend, SSA translation, compile budgeting for 6-8 cores)

- **Status:** partial
- **Effort:** L
- **Ceilings:** C7 Wave64 on 32-lane hardware; F7 First-use PSO stalls
- **Problem:** Several translators output huge code (1-4 MB SPIR-V per shader; ~17x native; 73x for one-lane-per-thread) and compile chains run minutes per shader, one over 13 minutes and 13.5 GB RSS. On a 6-8 core, 16 GB machine compile threads compete for cores and RAM. Cold caches leave the world black or draws skipped.
- **Next experiment:** Pick one translator and report per-shader size, compile time and peak RAM for the 20 largest shaders. Apply one proven reduction (direct DXIL or SSA) and re-measure on a 6-core, 16 GB machine.
- **Success criterion:** Largest shader under 30 s and 4 GB peak RSS; cold-cache world not black.
- **Why it might fail:** Smaller code can still be ALU-bound; shader coverage claims conflict between projects (one sweep produced DXIL for 6.9%), so gains may not transfer. Ahead-of-time caches are per driver and per translator version.
- **Prior work:**
  - `ThatRecompDev/five-star-recomp`: Own DXIL backend claimed 5-20x faster than dxc; ~3,850 pipelines take ~35 minutes to warm (docs/wiki/Status.md:41-42) Result: Self-reported
  - `Steinkoloss/port-of-the-americas`: SPIR-V 5.7 GB vs 330 MB DXIL; one shader 17 s, largest over 13 min (abi_matrix.md 8.32) Result: Infeasible on low-end
  - `ethan00013/keylime`: Output ALU-bound; rewrite to SSA/structured CFG listed as dominant cost (README.md:109) Result: Open
  - `Dark3581/AnyBox`: Two 43 MiB modules need about 75 GB to compile and are refused (README.md:745-755) Result: Refused
  - `PastiiJay/klbf-lab`: ~7 GB shader cache per translator version (docs/klbf/LAUNCH-OPTIONS.md:431) Result: Disk cost
  - `OpenCommunityEdition/OpenScarlett`: A 49K-line program takes over 10 minutes in DXC (docs/gpucode.md:161-162) Result: Open

#### D10: AOT pipeline caches and full precompile

- **Status:** partial
- **Effort:** M
- **Ceilings:** F7 First-use PSO stalls
- **Problem:** Pipeline first-use creates stalls and dropped draws (about 84k created versus 2k used in one fork; 80,000 in 21 s in another). Warm caches fix stutter, not the memory ceiling, but on a low-end CPU the compile burst is expensive.
- **Next experiment:** Measure cold versus warm first-5-minute frame times and cache size per driver on a 6-core CPU; adopt a shared warm list.
- **Success criterion:** No dropped draws after warm-up and cache under 5 GB.
- **Why it might fail:** Cache size (up to 30 GB on disk in one launcher), invalidation on translator changes and driver updates.
- **Prior work:**
  - `trustno1-coder/VIctory-NVIDIA`: ~84k pipelines created vs ~2k used; AOT prebuild exists Result: Mitigated
  - `voidopcode/vilocity`: 4,259-entry starter hash list shipped for warm-up (assets/pipelines-used.txt) Result: Works
  - `Steinkoloss/port-of-the-americas`: Replays recorded pipelines in headless workers to fill the driver cache (abi_matrix.md 8.34) Result: Works
  - `PastiiJay/klbf-lab`: Crash-resume prebuild with a skip list for pipelines that hang one vendor's compiler (prebuild.rs:25-29) Result: Works
  - `boykopovar/AnyPS5`: Graphics-pipeline-library fast link plus journal replay on half the hardware threads (docs/dev/ARCHITECTURE.md:144,159) Result: Mitigates stalls

#### D5: D3D12 GPU upload heaps / ReBAR as the home of CPU-written, GPU-read data

- **Status:** partial
- **Effort:** M
- **Ceilings:** C2 Every shared byte crosses the bus; C8 The uncached-read tax of in-place import
- **Problem:** Resizable BAR lets the CPU write straight into VRAM, a fit for write-combined data the CPU never reads. It needs firmware support and, on Windows 10, the GPU-upload heap is missing. One experiment hung the device.
- **Next experiment:** Pair with D3 so only write-combined allocations use it. Test on a card with a full-size BAR and on one with a small BAR.
- **Success criterion:** Constants and upload data on BAR with no CPU read stalls; measurable per-frame saving.
- **Why it might fail:** CPU reads of BAR memory are pathological; misclassification becomes a stall. Many low-end systems ship without ReBAR enabled.
- **Depends on:** D3
- **Prior work:**
  - `3cvil/M1LK`: ReBAR windows, card constants and 2 MB sections credited with part of a 0.5 to 2.8 fps step (shadow.rs:286-306) Result: Self-reported; default 0
  - `OpenCommunityEdition/OpenScarlett`: GPU-upload heap for DEFAULT buffers on Windows 11 with ReBAR; Windows 10 limited to 1 MiB sysmem buffers (pc_backend.cpp:3929-3961) Result: Works with Win11
  - `ThatRecompDev/five-star-recomp`: BAR heap for graphics memory hangs the device at the first GPU copy (docs/physical-memory.md:361-380) Result: Negative result, parked
  - `xcl-dev/xcl`: GPU_UPLOAD ranges cannot be write-watched (uma_driver.rs:13-19) Result: Limitation
  - `Dark3581/AnyBox`: Promotion refuses without ReBAR Result: Dependence

#### D6: Adaptive page granularity per region

- **Status:** shallow
- **Effort:** M
- **Ceilings:** C1 Write discovery has a per-page floor; F9 64 KiB copy-back amplification
- **Problem:** Uniform finer tracking pages lost, but per-region choice (large for bulk streaming, small for sparse flag regions) has pieces in three projects.
- **Next experiment:** Record write sparsity per region class for one replay and set granularity from it.
- **Success criterion:** Check cost plus copy cost lower than the uniform 64 KiB setting.
- **Why it might fail:** Bookkeeping complexity; interacts with alias tracking of physical-page views.
- **Prior work:**
  - `Marvisak/VIctory`: Finer than 64 KiB 'made the checks cost more than the copies' (watch.rs:41-43) Result: Negative for uniform
  - `trustno1-coder/VIctory-NVIDIA`: 4 KiB parts inside 64 KiB pages for write-watch (watch.rs:1-27) Result: Works
  - `3cvil/M1LK`: 2 MB sections for streaming pools Result: Used
  - `xcl-dev/xcl`: Hot-block mode: only look at 2 MiB blocks written recently (title_textures.rs:1474-1475) Result: Cuts scan cost, cannot remove it

#### D24: UMA zero-copy on handheld and laptop APUs (16 GB shared, ~88-136 GB/s)

- **Status:** untried
- **Effort:** L
- **Ceilings:** C2 Every shared byte crosses the bus; C3 GPU-to-CPU visibility costs a submission round trip; C6 Memory duplication; C8 The uncached-read tax of in-place import
- **Problem:** On an APU there is one pool and no PCIe, so in-place import would also remove the duplicate copies that blow the RAM budget. Handhelds are the second reference machine. The catch: bandwidth is 88-120 GB/s (below the Series S at 224), 16 GB is shared with the GPU, and CPU cores are few.
- **Next experiment:** After D1 answers the PCIe-free question on a large UMA machine, run the same in-place build on a handheld and compare to its discrete-GPU equivalent.
- **Success criterion:** Frame time on handheld within 2x of the same build on D1's machine at matched resolution, with RAM commit below 12 GB.
- **Why it might fail:** Handhelds may have only 4 cores (not confirmed in this pass), so CPU prep may dominate; the tax may exist on APUs; the budget for host-pointer memory is unknown.
- **Depends on:** D1
- **Prior work:**
  - `OpenCommunityEdition/OpenScarlett`: Explicit UMA path: write-back sysmem for DEFAULT buffers on UMA GPUs Result: Implemented; no data
  - `daeken/XSXEmu`: Apple unified memory no-copy import verified by probes; GPU-VA identity, tiled textures and 64 KiB alignment still limit it Result: Probes only; no GPU path
  - `mewiof/Holy-Interoperability`: Cached-memory APUs named as relief for the uncached read tax Result: Untried

#### D22: Demand pinning and unbinding dead backing for Linux zero-copy

- **Status:** untried
- **Effort:** M
- **Ceilings:** C6 Memory duplication; C9 Import rules of the host stack
- **Problem:** The Linux zero-copy route pins its whole arena. 12.2 GiB were pinned and unswappable on a 16 GiB budget, with at least 5.7 GiB never touched by the CPU at 46 s, and one run took the desktop down. The authors estimate 4-5 GiB can be saved.
- **Next experiment:** Implement demand pinning on a 16 GiB machine, measure resident pinned bytes and first-touch stalls.
- **Success criterion:** Pinned bytes below 6 GiB in the same scene with no desktop crash.
- **Why it might fail:** Pinning on demand adds latency on first touch; sparse-bind churn costs 45-85 us per range.
- **Depends on:** D12
- **Prior work:**
  - `Steinkoloss/port-of-the-americas`: Pinned udmabuf arena costs mapped size, not used size; demand pinning and unbinding dead RT/DS backing planned (docs/ram_plan.md section 4) Result: Untried; estimate 4-5 GiB
  - `boykopovar/AnyPS5`: In-place import in 64 MiB windows under an LRU budget (GuestBufferMemory.cpp:847-1003) Result: Works for PS5; first 3 GiB dma-buf import took ~2 s on RADV

### Mid and high-end PC

#### D7: Cheaper OS dirty tracking (userfaultfd WP_ASYNC + PAGEMAP_SCAN, soft-dirty, hypervisor logging)

- **Status:** shallow
- **Effort:** L
- **Ceilings:** C1 Write discovery has a per-page floor
- **Problem:** Write discovery has a per-call floor of 30-70 us regardless of range. Linux 6.7+ offers cheaper async write protection; nobody applies it to the Xbox title.
- **Next experiment:** Port the PS5 mechanism to one Linux route and measure per-look cost versus the Wine emulation.
- **Success criterion:** Per-submit write-discovery cost under 1 ms for a 4 GiB window.
- **Why it might fail:** Needs Wine or vkd3d-proton changes; kernel 6.7+; hypervisor logging means running the title in a lightweight VM.
- **Prior work:**
  - `boykopovar/AnyPS5`: userfaultfd WP_ASYNC + PAGEMAP_SCAN with mprotect fallback (GuestWriteWatch.cpp:408-433) Result: Works for PS5
  - `Steinkoloss/port-of-the-americas`: Linux route runs the title but does no dirty tracking Result: Opportunity
  - `xcl-dev/xcl`: GetWriteWatch scan of 4 GiB: 105 ms to 47 ms after a walk fix (title_textures.rs:1402-1405) Result: Windows cost reference

#### D8: Engine-level title hooks instead of a generic layer

- **Status:** shallow
- **Effort:** L
- **Ceilings:** C1 Write discovery has a per-page floor; C3 GPU-to-CPU visibility costs a submission round trip; C5 Descriptors and tiled textures live in title memory
- **Problem:** Hooking where the engine writes descriptors or buffers tells the layer exactly what changed. Descriptor-store hooks already replace large scans in three forks. It ties the layer to one build.
- **Next experiment:** Enable descriptor-store hooks by default in one fork and measure descriptor cost per frame.
- **Success criterion:** Descriptor cost near zero with a clean fallback on hash mismatch.
- **Why it might fail:** Build-locked; silent breakage on updates; larger legal exposure; generic-by-policy projects refuse it.
- **Prior work:**
  - `Belobug/VIctory-Belobug-AMD`: Hooked descriptor stores replace a 400k-slot scan (descriptor_sites.rs:1-24) Result: Works; off by default
  - `TaynanGT/Vice-Tay`: Descriptor-record store hooks (descriptor_sites.rs:1-56) Result: Works
  - `ZigZagBoi1/ScarlettPort`: Heap-write site hooks, hash-verified, all-or-nothing on mismatch (loader/heap_sites.rs:1-40) Result: Opt-in

#### D23: Efficient asset decompression for low core counts (GPU BCPack/DirectStorage path)

- **Status:** shallow
- **Effort:** L
- **Ceilings:** F7 First-use PSO stalls
- **Problem:** Everyone decodes on the CPU. BCPack ran at 43-75 MB/s and one load to world took about 15 minutes. On 6-8 cores that contends with the title.
- **Next experiment:** Time a fixed streaming scene's decode with 2 and 4 worker threads.
- **Success criterion:** Load time halved at the same thread count.
- **Why it might fail:** Format details are not public; GPU decoders must be written per codec.
- **Prior work:**
  - `Steinkoloss/port-of-the-americas`: BCPack on CPU at ~43 MB/s scalar, 70-75 MB/s AVX2 (abi_matrix.md 8.29) Result: Measured
  - `Dark3581/AnyBox`: Load to world ~15 min with DirectStorage on at most 4 threads (README.md:466) Result: Measured
  - `Kajcsi/G6Recomp`: DirectStorage uncompressed reads only Result: Gap

#### D9: Static binary rewriting of title stores (recompilation as instrumentation)

- **Status:** untried
- **Effort:** XL
- **Ceilings:** C1 Write discovery has a per-page floor
- **Problem:** A one-time static pass could redirect stores whose targets are provably GPU-visible. Aliasing makes the set undecidable in general.
- **Next experiment:** Instrument a single hot store family in a harness and measure the cost.
- **Success criterion:** Write discovery for that family becomes exact at under 5% CPU cost.
- **Why it might fail:** A runtime check per store may remain; CPU cost on instrumented stores.
- **Prior work:**
  - `Kajcsi/G6Recomp`: Frozen recompiler library, hook engine rejecting patch windows that something jumps into (patcher.cpp) Result: Groundwork, no game hooks

### Experimental (not a target machine)

#### D1: Target PC APUs with real UMA (Strix Halo class) with in-place heaps as default

- **Status:** untried
- **Effort:** L
- **Ceilings:** C2 Every shared byte crosses the bus; C3 GPU-to-CPU visibility costs a submission round trip; C6 Memory duplication; C8 The uncached-read tax of in-place import
- **Problem:** Answers 'does removing PCIe fix it?'. It is not a target: a 256 GB/s unified machine is far above the reference low-end hardware.
- **Next experiment:** Run the in-place build and a VRAM-twin build on one Strix Halo-class machine; compare GPU time per pass.
- **Success criterion:** A yes/no on whether in-place reads reach at least 50% of local-memory bandwidth on this machine.
- **Why it might fail:** The uncached-read tax may exist on APUs, and one public analysis notes the Infinity Cache is not used for host-pointer buffers on Strix Halo. In-place heaps pin pages and block the title's own free/protect.
- **Prior work:**
  - `mewiof/Holy-Interoperability`: Uncached PCIe read tax measured on discrete cards; APU relief assumed Result: Unmeasured on APU
  - `boykopovar/AnyPS5`: Report states APU hosts escape bus-bound access Result: Untried
  - `ethan00013/keylime`: Author expects the PCIe issue to vanish on APUs Result: Untried


**Ranking rationale.**

- **RAM first (D13, D12).** A paging machine cannot show any other gain, and both are small, local changes with an existing partial result.
- **Measure (D11) before the big bets.** No number in the scene comes from an 8 GB / 16 GB / x8 machine. A shared replay table decides between D2, D3, D4 and D19 on evidence.
- **Placement under a VRAM budget (D19)** has the largest single measured effect (3 fps to 21-25 fps on one card) and directly matches an 8 GB card.
- **Write marks (D2) and sub-piece copy-back (D16)** attack the structural write-discovery and bus-byte costs together; D17 and D18 attack the CPU side that a 6-8 core machine cannot afford.
- **Classification, profile and hybrid placement (D3, D14, D4)** follow because they need D2 or D19 to know what the GPU owns.
- **Intel tax and shader cost (D20, D21)** are cheap and only matter for the part of the low-end population that has them (Intel hosts, weak CPUs).
- **Mid-high directions (D7, D8, D23, D9)** reduce cost but do not unblock a low-end machine alone.
- **D1** is last and `experimental` by design. **D24** (handhelds) is `low-end` only because the handheld machine is a stated reference; it depends on D1 and carries a core-count risk.

### Ranked list

| Rank | ID | Direction | Tier | Status |
|---:|---|---|---|---|
| 1 | D13 | Paging-aware commit budgeting | low-end | partial |
| 2 | D12 | RAM de-duplication | low-end | shallow |
| 3 | D11 | Same-title low-end benchmark | low-end | untried |
| 4 | D19 | VRAM-budget-aware placement | low-end | partial |
| 5 | D2 | Translator write marks | low-end | untried |
| 6 | D16 | Sub-piece copy-back | low-end | untried |
| 7 | D17 | Multi-threaded submission prep | low-end | partial |
| 8 | D18 | GPU compute detile | low-end | partial |
| 9 | D3 | Allocator classification | low-end | shallow |
| 10 | D14 | Series S memory profile | low-end | shallow |
| 11 | D4 | Hybrid placement | low-end | partial |
| 12 | D15 | Lazy landing on read fault | low-end | untried |
| 13 | D20 | Intel instruction tax removal | low-end | partial |
| 14 | D21 | Shader size and compile time | low-end | partial |
| 15 | D10 | AOT pipeline caches | low-end | partial |
| 16 | D5 | ReBAR / GPU upload heaps | low-end | partial |
| 17 | D6 | Adaptive page granularity | low-end | shallow |
| 18 | D24 | Handheld and laptop APU UMA | low-end | untried |
| 19 | D22 | Demand pinning for Linux zero-copy | low-end | untried |
| 20 | D7 | Cheaper OS dirty tracking | mid-high | shallow |
| 21 | D8 | Engine-level title hooks | mid-high | shallow |
| 22 | D23 | Efficient asset decompression | mid-high | shallow |
| 23 | D9 | Static rewriting of title stores | mid-high | untried |
| 24 | D1 | Strix Halo-class UMA | experimental | untried |

New in this edition (added by synthesis from the per-repo extractions): D12, D13, D14, D15, D16, D17, D18, D19, D20, D21, D22, D23, D24. D1-D11 are the earlier ranked list, re-ranked and re-framed for the low-end machines.

## Improving what already works

> **TL;DR:** Three approaches carry most of the evidence: VRAM twins with relay forks, zero-copy importers, and layer-owned windows. Each has a named bottleneck and a concrete next step already pointed to by its own code or audits.

### VRAM twins and relay forks (`Marvisak/VIctory` descendants)

Members: `TaynanGT/Vice-Tay`, `trustno1-coder/VIctory-NVIDIA`, `fxceless/victory-fork`, `ZigZagBoi1/ScarlettPort`, `PastiiJay/klbf-lab`, `voidopcode/vilocity`, `3cvil/M1LK`, `vitutu1/victory-perf`, `uiliannn/VItoriaBr`, `LooperSalty/AnyXboxX`.

- **Bottleneck: one submission thread.** It carries 40-48 ms of a 55 ms frame (`Belobug/VIctory-Belobug-AMD`, `fxceless/victory-fork`). Next: split into two stages and enable the shared guard lock and sharded journal by default (D17).
- **Bottleneck: launcher-gated gains.** In-place heap, hooked descriptors, raw-byte constants, lock sharing and journal sharding are all off by default, so the claimed 22 fps cannot be reproduced from a default start (`Belobug/VIctory-Belobug-AMD`; `docs/findings.md`, `port.rs:75-78`). Next: record an A/B of each switch on one replay (D11).
- **Bottleneck: 6x landing amplification.** 98 MB fetched for about 16 MB landed (`ZigZagBoi1/ScarlettPort`, `land.rs:5-12`); later about 630 pieces / 40 MB (`voidopcode/vilocity`). Next: sub-piece fetch and lazy landing (D16, D15).
- **Bottleneck: the layer's own readers.** They touch 30-44% of shader-written pages (`trustno1-coder/VIctory-NVIDIA`). Next: make them read the card copy.
- **Bottleneck: two CPU copies per dirty byte going up.** Title to CPU side to upload memory. Next: write directly into upload memory.
- **Bottleneck: stale-range walks.** About 7.6 GB scanned to copy about 67 MB, ~20 ms (`3cvil/M1LK`, `README.md:232`). Next: narrower or batched write-watch asks.
- **Bottleneck: texture work.** Whole-texture content hash at every sampling submission (`3cvil/M1LK`); GPU detile is off or defective in several forks. Next: D18.
- **Bottleneck: RAM and VRAM budgets.** Twins up to 2-3x per written buffer; levels-on-demand wastes 2.2-3.0 GB of VRAM (`ZigZagBoi1/ScarlettPort`); a view-cache leak was 52 GB to 27 GB over 70 minutes (`TaynanGT/Vice-Tay`). Next: D12, D19.
- **Gaps in portability.** The relay is disabled on AMD RDNA2 and older on Windows because of device loss (`voidopcode/vilocity`), so low-end AMD hosts run the serial path.

### Zero-copy importers

Members: `Dark3581/AnyBox`, `ethan00013/keylime`, `brcly/TuxBox`, `boykopovar/AnyPS5`, `mewiof/Holy-Interoperability`, `OpenCommunityEdition/OpenScarlett`, `ThatRecompDev/five-star-recomp`, `sammwyy/xvalkyrie`, `Steinkoloss/port-of-the-americas`.

- **Bottleneck: uncached reads over PCIe.** The most-measured limit in the scene (see the dead-ends page for the numbers). Next: VRAM promotion with a per-page last-use point instead of a queue drain (`Dark3581/AnyBox`, D4), and validation of the opt-in VRAM page cache (`mewiof/Holy-Interoperability`).
- **Bottleneck: translator bloat before memory.** In `ethan00013/keylime` the GPU is ALU-bound (about 99% of time in six mesh draws, 1-4 MB of SPIR-V per shader) and PCIe traffic was only about 20 MB/s. Next: SSA translator (D21).
- **Bottleneck: non-local budget.** In-place heaps count against roughly half of RAM, so a 6.1 GiB pool plus a 2.2 GiB heap already exceed a 16 GB machine (`ThatRecompDev/five-star-recomp`). Next: the evict-windows prototype and write marks (D2).
- **Bottleneck: pinned memory.** 12.2 GiB pinned and at least 5.7 GiB never touched by the CPU (`Steinkoloss/port-of-the-americas`). Next: demand pinning (D22).
- **Bottleneck: texture coherence.** Texture write discovery is hashing or scans (`brcly/TuxBox`: 939 MiB per batch down to about 300 MiB after recording written slots). Next: D2 and D18.
- **Bottleneck: blocking sparse binds.** `ethan00013/keylime` waits on a fence per mapping change; `Steinkoloss/port-of-the-americas` cut 14 s to 0.17 s by batching. Next: batch and fence asynchronously.
- **Gap: the VRAM home for GPU-only heaps is described in a header but not implemented** (`ethan00013/keylime`).

### Layer-owned address spaces (`xcl-dev/xcl`, `luizwidmer/palmetto`, `Steinkoloss/port-of-the-americas`)

- **`xcl-dev/xcl`: scan cost.** A 4 GiB window looked at before every submit cost 105 ms, 47 ms after a walk fix. Next: hot-look heuristic, finer watch planning, and write marks, plus an actual head-to-head with the other families (D11). Its aperture is capped at 16 windows below 40-bit VA.
- **`luizwidmer/palmetto`: copy per use.** Per-draw pulls copy bytes with no change signal (0 of 8,186 pulls repeated). Next: enable its already-built write-watch signal; keep descriptor-mirror compare (3.4-4.4 ms for a 38 MiB heap) out of the recording thread. The arena is at most 4 GiB and one vendor reports a 2 GiB buffer limit.
- **`Steinkoloss/port-of-the-americas`: descriptor reconcile.** 2.6-6 ms per execute on a 40 MB heap. Next: write-watch or trap instead of memcmp.

## Dead ends: don't spend tokens here

> **TL;DR:** These approaches were tried and lost, or are unnecessary for this title. Each entry says what would make it worth another look.


- **DE1: CPU interpretation of the title**
  - Why: The title is already x86-64 Windows-derived code, so interpretation is orders of magnitude slower for no gain; the one interpreter runs only self-built test programs.
  - Evidence: `anrq0/SeriesX-Emulator` UNIFIED section 4, CPU interpretation row
  - Revisit if: The target host CPU is not x86-64 and no native-execution route exists.
- **DE2: CPU static recompilation as the execution path**
  - Why: The author of the most complete recompiler measured it and chose native execution: exceptions, TLS, fibers, callbacks, coverage, build size and speed all favour native. The title has no self-modifying code and no syscalls. Another project dropped an earlier plan to lift all guest code.
  - Evidence: `Kajcsi/G6Recomp` docs/execution-model.md:31-41; `daeken/XSXEmu` docs/rosetta-teb.md:1162-1193
  - Revisit if: An ARM64 or other non-x86 host becomes a target, or store instrumentation (D9) needs the recompiler as a library.
- **DE3: Uniformly finer write-tracking pages than 64 KiB**
  - Why: The check cost exceeded the copies saved, in two separate forks.
  - Evidence: `Marvisak/VIctory` watch.rs:41-43; `trustno1-coder/VIctory-NVIDIA` watch.rs:30-33
  - Revisit if: Check cost drops by an order of magnitude (hardware or GPU-side dirty bits, D2), or granularity is chosen per region (D6).
- **DE4: Zero-copy of read-heavy data on discrete GPUs**
  - Why: Every GPU read crosses PCIe uncached. Measured slowdowns: 164 ms versus 45 ms per draw (AnyPS5), 26-1,100x (AnyBox), about 20x (Holy), 25-280x for first reads (five-star-recomp), 8-22x on NVIDIA (xcl), about 50x for GPU-heavy passes on sysmem buffers (OpenCommunityEdition/OpenScarlett), about 10x slower than the copy model in the same title (TuxBox).
  - Evidence: `boykopovar/AnyPS5` docs/dev/ARCHITECTURE.md:165; `Dark3581/AnyBox` README.md:452; `mewiof/Holy-Interoperability` docs/PLATFORM_NOTES.md:576-590; `ThatRecompDev/five-star-recomp` docs/physical-memory.md:191-201; `xcl-dev/xcl` uma_driver.rs:1-10; `OpenCommunityEdition/OpenScarlett` pc_backend.cpp:3996-4010; `brcly/TuxBox` report section 5
  - Revisit if: The host has a unified pool with cached GPU access (see D1) or a working VRAM home for GPU-owned pages (D4) exists.
- **DE5: Zero-copy in-place heaps as the default memory model on Windows discrete GPUs**
  - Why: Opening a heap locks pages (the title's own free and protect calls fail), sections reserved rather than committed are refused, tile mappings into such a heap remove the device, and the owners left it off by default after finding no gain or a black image.
  - Evidence: `3cvil/M1LK` README.md:239; inplace.rs:13-36; `ZigZagBoi1/ScarlettPort` docs/RUNTIMES.md; inplace.rs:89; `voidopcode/vilocity` inplace.rs:13-41; `PastiiJay/klbf-lab` inplace.rs:77-81
  - Revisit if: Host stack removes the import rules (pinning, commit-only, 4 GiB cap) or the target is UMA.
- **DE6: BAR-homed graphics memory (heap in BAR read by the GPU)**
  - Why: The device hangs at the first GPU copy into the heap; the vendor crash dump names an untranslatable front-end write. The experiment is parked. ReBAR windows for write-combined data the CPU never reads are a different, working use (D5).
  - Evidence: `ThatRecompDev/five-star-recomp` docs/physical-memory.md:361-380
  - Revisit if: A driver or firmware update fixes the hang, or the cause is found in the translated copy.
- **DE7: Parsing PM4 / command-processor packets for this title**
  - Why: Unneeded: every project that runs the D3D12.X path sets the ring put limit to zero so packets arrive as method calls. Parsing is only required on PS5.
  - Evidence: `Marvisak/VIctory` UNIFIED section 4, Command path; `boykopovar/AnyPS5` packet worker and committer (PS5 AGC path)
  - Revisit if: The put-limit mechanism stops working after a title update, or a non-D3D12.X path is targeted.
- **DE8: Running RDNA ISA natively through the Windows driver**
  - Why: Measured and judged not worth it by the authors of the fork that tried.
  - Evidence: `Belobug/VIctory-Belobug-AMD` docs/findings.md 'Measured and not worth it'
  - Revisit if: A vendor exposes an official path for GFX10 code.
- **DE9: Caching page pulls in a copy-per-use design**
  - Why: No repeats: 0 of 8,186 pulls were repeated in an A/B run, so a cache cannot help.
  - Evidence: `luizwidmer/palmetto` docs/title_memory_model.md:46-75
  - Revisit if: A change signal (write-watch, D2) makes repeats observable.
- **DE10: Host-memory import via Wine/Linux sections on amdgpu**
  - Why: amdgpu only imports private anonymous memory through external_memory_host; Wine sections are unsealed memfds, so the import fails.
  - Evidence: `Steinkoloss/port-of-the-americas` scarlett_unix.h header comment
  - Revisit if: Kernel or Mesa support for imported section memory lands.
- **DE11: OpenExistingHeapFromFileMapping for physical-page sections**
  - Why: Driver leak: 200 GB committed; the project imported the mapped view instead.
  - Evidence: `OpenCommunityEdition/OpenScarlett` pc_backend.cpp:3608-3638
  - Revisit if: Driver fix confirmed on target vendors.
- **DE12: WriteProcessMemory for copy-back**
  - Why: Cost 1.2-1.9 s a frame; replaced by NtWriteVirtualMemory.
  - Evidence: `TaynanGT/Vice-Tay` host.rs:10758-10766
  - Revisit if: Never; an API-level finding.
- **DE13: Lock removal via structured-raw descriptor mode**
  - Why: Dropped one fork from 21 fps to 6 fps; left off.
  - Evidence: `TaynanGT/Vice-Tay` descriptor/host.rs:1515-1530; docs/findings-rtx4090.md
  - Revisit if: Root cause of the slowdown is understood.
- **DE14: VirtualQuery per copy or per subresource to validate ranges**
  - Why: About 2 ms per copy in big pools (replaced by ReadProcessMemory), 15.4 M unreadable skips (~3,600 a frame) in another, and ~40 ms a call on a 4 GiB window.
  - Evidence: `Marvisak/VIctory` host.rs:2468-2550; `drycheetah84/TomBox` upload.rs:74-91; `xcl-dev/xcl` uma.rs:538
  - Revisit if: A cheap range-validity oracle (own allocator records) is not available.
- **DE15: FXC fallback for large compute shaders**
  - Why: Took minutes per shader; DXC is already slow.
  - Evidence: `drycheetah84/TomBox` docs/TECHNICAL_DEBT.md:200
  - Revisit if: Never for this title.
- **DE16: Forwarding D3D12 1:1 with no coherence layer (PC-shaped-engine design)**
  - Why: Works for PC-shaped titles (reported 100+ fps on two small ones, unverified) but the title relies on raw pointers, raw descriptors and CPU-visible GPU memory, which would read garbage or remove the device.
  - Evidence: `Freminet/ScarlettX` d3d12_xs_shim.cpp:1188-1194; `drycheetah84/TomBox` report section 6.3 item 2
  - Revisit if: A title with a PC-like memory model is the target.
- **DE17: Blocking the render thread on GPU completion in signal calls**
  - Why: About 27% of the render thread blocked for up to 50 ms; turned off by default.
  - Evidence: `Steinkoloss/port-of-the-americas` d3d12_xs.cpp:2245-2255
  - Revisit if: Completion events replace polling.


Before proposing any of these again, check the `revisit_if` line. The most expensive repeat mistakes in the scene are uniform finer tracking pages and zero-copy for read-heavy data on a discrete GPU.

## How directions compose

> **TL;DR:** Memory budgeting comes first and has no dependencies. Write marks and allocator classification are prerequisites for hybrid placement, and the UMA question feeds the handheld direction.

An arrow means "depends on".

```mermaid
flowchart TD
  D14["D14 Series S profile"] --> D13["D13 Commit budgeting"]
  D14 --> D12["D12 RAM de-dup"]
  D4["D4 Hybrid placement"] --> D2["D2 Write marks"]
  D4 --> D3["D3 Allocator classification"]
  D4 --> D19["D19 VRAM-budget placement"]
  D5["D5 ReBAR upload heaps"] --> D3
  D22["D22 Demand pinning"] --> D12
  D24["D24 Handheld UMA"] --> D1["D1 Strix Halo UMA"]
```

D11 (the benchmark) has no dependencies and informs the choice among D2, D3, D4 and D19. D16, D15, D17, D18, D20, D21 and D10 can run in parallel with everything else.

## Open questions only a test run can answer

> **TL;DR:** Static review cannot settle any of these. Each needs a machine, a recorded replay and an isolated environment.

- **Is the penalty on x8 links real?** How does copy-back time change with link width (x16, x8, x4) and generation on the same card? The 5.2 ms versus 57-85 ms laptop gap is unexplained.
- **How much of the 0.5 to 2.8 fps step on a 16 GB laptop was paging and how much was copy protocol?** One A/B with and without a memory cap would answer it.
- **What is the RAM floor after de-duplication?** The title's own reservations may already exceed a 16 GB machine's budget.
- **Do AMD APUs report cache-coherent UMA and read host-imported memory at full speed?** No public figure was found (see Sources and gaps below).
- **Does the uncached-read tax exist on UMA hardware?** It is the crux of D1 and D24.
- **How many CPU cores does the layer really need?** Thread-role CPU time on a 6-core machine is not measured anywhere.
- **Is the Intel instruction trap still significant after caching?** Counts per frame by instruction kind are not published.
- **Do the leaders' fps figures hold at full resolution without frame generation?** Several are measured at 720p or 540p internal render with frame generation.
- **Is shader coverage as high as claimed?** One sweep produced DXIL for 6.9% of containers against a claim of 97.4% (`drycheetah84/TomBox`), and two figures conflict in `sammwyy/xvalkyrie`.
- **Does write-combined data on ReBAR hold up on cards with small BAR or without ReBAR?**
- **Does one project's claimed speed-up come from the engine change or from a build not in the repository?** Several headline figures come from branches or builds that are not at the reviewed commit.

## Sources

> **TL;DR:** Hardware facts come from the public sources below. Items marked "not confirmed" are the ones I could not find a source for in this pass.

**Hardware facts and confidence**

| Fact | Value used | Confidence |
|---|---|---|
| Steam survey, Oct 2026: RAM | 16 GB 41.42%, 32 GB 37.06% | Confirmed (secondary reports) |
| Steam survey, Oct 2026: top GPU | RTX 3060 about 3.62%; RTX 5070 about 3.56% | Confirmed; sources conflict slightly |
| Steam survey: CPU cores | 8 cores most common (27.85% Jul, 28.04% Aug 2026) | Not confirmed for Oct or Nov |
| Steam survey: VRAM | 8 GB and 16 GB near parity (about 26-27%) | Not confirmed; sources conflict on month |
| PCIe link width | RTX 4060, RX 7600, Arc B580, RTX 4060 Ti, RTX 5060 all x8 | Confirmed by spec tables |
| Memory bandwidth | Deck 88 (OLED conflicts), Strix Point 120-128, Halo 256, Series S/X, Lunar Lake 136 | Deck and Strix Point confirmed; Lunar Lake computed |
| ROG Ally / Ally X / Z2 bandwidth | about 120 GB/s (Ally X) | Not confirmed from a primary source |
| D3D12 `CacheCoherentUMA` on AMD APUs | no source found for which AMD parts report it | Not confirmed |
| GPU-read bandwidth of host-imported memory on APUs | none public | Not found |

**Sources and gaps**

- No source states whether specific AMD APUs report `CacheCoherentUMA`; the Microsoft documentation only defines the flag. The unified report claims Strix Halo reports it; that claim was not confirmed here.
- No public measurement of GPU read bandwidth for host-pointer-imported memory on any APU was found. One public analysis of Strix Halo notes that the Infinity Cache is not used for a host-pointer buffer in an OpenCL test, which hints at a cost but is not the same API path.
- The Steam Deck and handheld core counts were not sourced in this pass.

**Links**

1. Steam hardware survey, October 2026, 16 GB RAM leads: https://www.guru3d.com/story/steam-hardware-survey-october-2026-16-gb-ram-regains-lead-over-32-gb/
2. Bar chart, 16 GB 41.42% vs 32 GB 37.06%: https://hwbusters.com/?p=121916
3. RTX 3060 back on top, Oct 2026: https://www.dlcompare.com/gaming-news/rtx-5070-loses-its-lead-as-rtx-3060-makes-a-stunning-steam-survey-comeback-87806
4. 8-core CPUs become most common: https://www.tomshardware.com/pc-components/16gb-gpus-and-8-core-cpus-officially-become-the-most-popular-configs-on-steam-latest-hardware-survey-shows-modern-gamings-growing-hunger-for-more-resources
5. VRAM share trends: https://www.pcguide.com/news/16gb-vram-continues-to-grow-in-latest-steam-survey-widening-the-gap-to-12gb-and-8gb-graphics-card-owners/
6. Arc B580 vs RTX 4060 vs RX 7600 XT, bus interface PCIe 4.0 x8: https://graphicscardhub.com/intel-arc-b580-vs-rtx-4060-vs-rx-7600-xt/
7. RX 7600 specs, PCIe 4.0 x8: https://www.techspot.com/specs/gpu/280831-amd-radeon-rx-7600.html
8. RTX 4060 Ti 8 GB, PCIe 4.0 x8: https://pugetsystems.com/parts/Video-Card/NVIDIA-GeForce-RTX-4060-Ti-8GB-14950
9. RTX 5060, PCIe 5.0 x8: https://www.techspot.com/specs/gpu/308675-nvidia-geforce-rtx-5060.html
10. RTX 5060 and older platforms: https://www.jonpeddie.com/news/nvidia-geforce-rtx-5060/
11. 8 GB cards over PCIe 4.0 and 3.0: https://www.techspot.com/review/3004-nvidia-rtx-5060-ti-pcie-benchmark/
12. Steam Deck memory spec correction: https://www.pcgamer.com/steam-deck-memory-channels-lpdd5
13. Steam Deck bandwidth listing: https://en.Wikipedia.com/wiki/Steam_Deck
14. Steam Deck OLED GPU spec: https://www.techpowerup.com/gpu-specs/steam-deck-oled-gpu.c4185
15. Ryzen AI 9 HX 370 memory spec: https://www.cpu-monkey.com/en/cpu-amd_ryzen_ai_9_hx_370
16. Strix Point LPDDR5X-8000 support: https://www.tomshardware.com/pc-components/cpus/amd-silently-bumped-up-memory-specifications-for-ryzen-ai-300-cpus-strix-point-now-supports-lpddr5x-8000-as-opposed-to-lpddr5x-7500
17. Strix Halo up to 256 GB/s: https://liliputing.com/amds-ryzen-ai-max-strix-halo-are-mobile-chips-with-discrete-class-graphics/
18. Strix Halo memory subsystem analysis: https://old.chipsandcheese.com/?p=37437
19. Lunar Lake on-package LPDDR5X-8533: https://servethehome.com/intel-core-ultra-200v-series-lunar-lake-launched
20. Z2 Extreme memory bandwidth benchmarks: https://www.pcgamer.com/hardware/handheld-gaming-pcs/the-first-gaming-benchmarks-for-amds-ryzen-z2-extreme-show-memory-bandwidth-is-hobbling-the-full-potential-the-new-handheld-chip
21. Xbox Series S and X memory: https://www.anandtech.com/show/16217/the-xbox-series-x-review-ushering-in-next-gen/2
22. Series X official memory spec: https://www.xbox.com/en-sg/consoles/xbox-series-x
23. D3D12_FEATURE_DATA_ARCHITECTURE (UMA, CacheCoherentUMA): https://learn.microsoft.com/en-us/windows/desktop/api/d3d12/ns-d3d12-d3d12_feature_data_architecture
24. D3D12 UMA texture mapping notes: https://learn.microsoft.com/en-us/windows/win32/direct3d12/default-texture-mapping
25. Vulkan device memory on AMD (write-combined and cached types): https://gpuopen.com/learn/vulkan-device-memory/
