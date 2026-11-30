# Unified memory on split hardware: what 30 compatibility layers measured


> **Snapshot as of 30 Nov 2026** · refreshed weekly · next refresh ~7 Dec 2026


This page sets the scene's findings against what other communities have published. It covers console emulators, GPU compute runtimes, the Linux kernel, Wine/Proton and GPU virtualisation. The subject is a general problem: running software written for **one shared memory pool** on PCs with **separate CPU and GPU memory**. GTA VI ports are the case study because this scene has published unusually rich measurements of that problem in a few weeks.

Who it is for: emulator, Proton and translation-layer developers, and anyone who wants to know which of the scene's results are new and which repeat known lessons.

How to read it:

- Scene figures come from [the full report](report.md) and [data/measurements.json](data/measurements.json). They are self-reported, unverified and from single machines.
- Outside figures are cited inline and listed under [Sources](#sources). Where a source was read only as an abstract or excerpt, the source list says so.
- Statements marked *(general knowledge)* are widely documented hardware facts that were not re-checked for this page.

## Key points

> **TL;DR:** The scene measured the same costs other communities measured, mostly with similar results. What is different is the method: native execution, one title, and weeks rather than years. Several lessons from earlier emulators are known in the scene but under-used.

1. **The problem is old; this instance of it is unusual.**
   - Most major consoles since the original Xbox put CPU and GPU on one memory pool (the PS3 is the main exception), and emulators for all of them had to solve CPU/GPU coherence on PCs.
   - This scene differs because the title's CPU code runs natively. The layer cannot see the title's loads and stores, so coherence becomes the whole problem instead of a side issue inside a CPU emulator.
2. **The measured costs broadly agree with the wider literature.**
   - Write discovery costs tens of microseconds per call or fault, in the scene and in GPU unified-memory research.
   - GPU-to-CPU readback is the costliest accuracy feature in every emulator that offers it.
   - Uncached reads of host memory by a discrete GPU are slow.
3. **One measurement disagrees, and it is the most interesting one.** Earlier emulators track writes at 4 KiB pages. Two of the scene's forks measured uniformly finer-than-64 KiB tracking and found the checks cost more than the copies saved ([dead end DE3](roadmap.md#DE3)). Native execution makes each check dearer, which changes the trade-off.
4. **The scene departs from historical practice in its defaults.** It starts correctness-first for the whole memory pool, copies GPU writes back eagerly, has no accuracy settings, and has never compared designs on one machine.
5. **The clearest under-used lesson is lazy readback.** Xenia, shadPS4 and RPCS3 keep GPU-written memory on the GPU until the CPU touches it. Four repos in the scene propose it or ship it switched off, but none makes it the default or measures it ([D15](roadmap.md#D15)).
6. **The biggest unknown is APU read cost.** Data-centre APU studies say unified physical memory can match explicitly managed memory. Nobody has measured how imported host memory behaves on a consumer APU through D3D12 or Vulkan.

## The general problem

> **TL;DR:** Consoles have put CPU and GPU on one memory pool for 25 years, and every emulator for them had to fake that on a PC. What changes between communities is who controls the memory accesses: the emulator's JIT, or nobody.

| Console | Memory | CPU on a PC | Main emulator(s) | How coherence is handled |
|---|---|---|---|---|
| Xbox (2001) | 64 MB unified | x86, runs natively | Cxbx-Reloaded (HLE), xemu (LLE) | HLE of the graphics API, later partly LLE of the GPU |
| GameCube / Wii | Unified main RAM plus on-chip framebuffer | PowerPC, JIT | Dolphin | JIT-owned memory access ("fastmem"); framebuffer copies to RAM optional |
| Xbox 360 | 512 MB unified GDDR3 | PowerPC, JIT | Xenia | One 512 MB GPU-side mirror; page-protection watches; GPU writes kept on the GPU |
| PS3 | Split: 256 MB + 256 MB, each side can access the other | Cell, JIT | RPCS3 | Memory mirroring and protection locks; optional colour/depth buffer write-back |
| Switch | 4 GB unified LPDDR4 | ARM64, JIT | yuzu, Ryujinx | Page-granular buffer and texture caches; GPU accuracy levels |
| PS4 | 8 GB unified GDDR5 | x86-64, runs natively | shadPS4 | Page-granular buffer cache; optional readbacks; GPU fault buffer |
| Xbox Series | 10+6 GB unified GDDR6 | x86-64, runs natively | This scene | Copy-based, zero-copy import, or layer-owned address space |

Memory sizes and CPU types are *(general knowledge)*. Emulator mechanisms are cited in the sections below.

**Why native execution changes the problem.**

- An emulator with a CPU JIT owns every guest load and store. Dolphin maps guest memory into host address space and, when an access faults, rewrites ("backpatches") that piece of JIT code to take the slow path ([Dolphin Progress Report 2603](https://dolphin-emu.org/blog/2026/03/12/dolphin-progress-report-release-2603/)). Coherence hooks can live in the JIT.
- When the title runs natively, as in Cxbx-Reloaded, shadPS4 and this scene, the layer sees nothing between API calls. It must use OS page protection, kernel write-watch, or GPU-side tricks instead.
- The two closest precedents are therefore **Cxbx-Reloaded** (x86 code on a unified-memory console) and **shadPS4** (x86-64 code and an AMD GPU on a unified-memory console). Both are rarely cited in the scene (see [What the scene cites](#what-the-scene-cites)).

## The three solution families, mapped onto prior art

> **TL;DR:** None of the scene's three memory strategies is new. Each has a well-documented ancestor, and those ancestors already found most of the same walls.

**A. Copy-based mirrors (VIctory and its forks).**

- **Ancestors:** Xenia's single 512 MB host buffer that mirrors guest physical memory, uploaded from guest memory on demand. It is backed by tiled (reserved) resources in 4 MB heaps where the driver supports them (`xenia/gpu/d3d12/d3d12_shared_memory.cc`). Also yuzu's buffer cache, RPCS3's texture cache, and shadPS4's buffer cache.
- **Shared design:** guest memory stays the authority, the GPU sees copies, CPU writes are found by page protection, and dirty pages are re-uploaded.
- **Difference:** the earlier projects track at **4 KiB pages** with bitmaps. yuzu aligns buffers to 4096 bytes and keeps one bit per page, so a 512 KiB buffer with one changed byte uploads one page ([yuzu Buffer Cache Rewrite](https://yuzu-mirror.github.io/entry/yuzu-bcr)). Xenia invalidates at system-page granularity (`xenia/gpu/shared_memory.h`). The scene's leading forks track in 64 KiB pieces, some with 4 KiB parts inside, and measure about 6x copy-back amplification as a result. Uniformly finer tracking was tried and lost (see [the disagreement below](#where-the-scene-disagrees)).

**B. Zero-copy import of host memory (AnyBox, keylime, Holy, five-star-recomp and others).**

- **Ancestors:** CUDA "zero-copy" pinned host memory, Linux HMM, and NVIDIA's HMM support, which lets GPU threads access ordinary `malloc` memory on PCIe systems ([NVIDIA, 2023](https://developer.nvidia.com/blog/simplifying-gpu-application-development-with-heterogeneous-memory-management)). Wine's WoW64 path used `VK_EXT_external_memory_host` the same way before a proper extension existed ([Wine MR 1502](https://gitlab.winehq.org/wine/wine/-/merge_requests/1502)).
- **Shared result:** discrete GPUs read host memory across PCIe, uncached. The compute world treats zero-copy as right for data read once and wrong for data read many times *(general knowledge)*. The scene's three measurements of the uncached-read tax (about 20x, 25-280x, and 8-22x slower than VRAM) fit that rule.
- **Difference:** CUDA Unified Memory and HMM **migrate** pages to the GPU on a GPU page fault. Graphics APIs do not expose GPU page faults, so the scene cannot migrate and either reads across PCIe forever or copies explicitly.

**C. Layer-owned address space (XCL, palmetto, port-of-the-americas).**

- **Ancestors:** Xenia's fixed 512 MB GPU-side buffer (the whole guest physical space fits in one resource), shadPS4's buffer-device-address page tables, and the Khronos extension `VK_EXT_map_memory_placed`, which lets an application choose the exact virtual address of a mapping. Wine needed it to map Vulkan memory into a 32-bit address space ([Vulkan proposal](https://docs.vulkan.org/features/latest/features/proposals/VK_EXT_map_memory_placed.html)).
- **Shared result:** a single-load shader address works when the guest space is small. Xenia's 512 MB fits in one buffer; a 16 GB console does not fit as easily, which is why the scene's designs hit window and arena caps.

## Where the scene agrees with the literature

> **TL;DR:** On write discovery, readback, zero-copy reads, pinning and shader stutter, the scene's numbers line up with what other communities and researchers have reported. That makes them useful as independent confirmation, not just as GTA trivia.

| Topic | Scene measurement | Wider evidence | Verdict |
|---|---|---|---|
| Write discovery | `GetWriteWatch` 30-70 µs per call; ~5 µs per protection change; ~2.3 M faults per frame in the root | CUDA Unified Memory far-faults reported at 30-45 µs each, handled in batches (Allen and Ge, IPDPS 2021 and SC21) | **Agrees** on order of magnitude: per-event costs in tens of µs |
| Byte amplification | 64 KiB pieces move ~6x the bytes needed | yuzu uploads only changed 4 KiB pages and reported up to 84% faster on one GPU after the rewrite | **Agrees** that coarse units amplify traffic; see below for the fix |
| GPU-to-CPU readback | Copy-back 12.6 ms and 29.9 MB per frame in the leading fork; same-frame readback on the critical path | Dolphin's EFB-to-RAM and RPCS3's colour-buffer write-back are known as the costly accuracy options; shadPS4 calls readbacks its way to emulate shared memory and they cost frames | **Agrees**: readback is the expensive part everywhere |
| Zero-copy reads | 8-280x slower than VRAM, depending on access | CUDA guidance treats pinned host reads as PCIe-bound *(general knowledge)* | **Agrees** |
| Pinning | 12.2 GiB pinned via udmabuf took a desktop session down | Pinned memory reduces what the OS can page *(general knowledge)*; QEMU's host-visible window for virtio-gpu is sized at 256 MB-8 GB for the same reason | **Agrees** |
| Shader compile time | ~70-minute first translation; single shaders taking 17 s | Dolphin's stutter problem led to "ubershaders" that run while specialised shaders compile ([Dolphin, 2017](https://dolphin-emu.org/blog/2017/07/30/ubershaders/)) | **Agrees** on the problem; the scene has no ubershader-style fallback |

**One apparent disagreement, probably a units problem.** The scene's cost per `GetWriteWatch` call is flat over range size, while the CUDA studies cost faults per batch. The two figures look similar but measure different things. A like-for-like comparison would need both on the same machine.

## Where the scene disagrees

> **TL;DR:** Earlier emulators made 4 KiB tracking the norm. The scene tried uniformly finer tracking and lost. The likely reason is that native execution makes each check dearer, which is a real result, not a mistake.

- **The scene's result.** The VIctory root found that finer than 64 KiB "made the checks cost more than the copies" (`Marvisak/VIctory` `watch.rs:41-43`). `trustno1-coder/VIctory-NVIDIA` reports finer units costing more in checks (`watch.rs:30-33`). The roadmap records this as dead end [DE3](roadmap.md#DE3).
- **The emulator norm.** yuzu, Xenia and shadPS4 all track at host page size, with one bit per page.
- **Why they can differ.** Those trackers are fed by protection faults the emulator already handles, or by a JIT that sees every store. The scene learns about writes through `GetWriteWatch` calls of 30-70 µs each and a GPU hash pass per piece, so every extra unit costs a fixed amount.
- **What reconciles them.** Keep coarse discovery and make the *copy* fine: let the GPU compare pass emit a per-4 KiB mask ([D16](roadmap.md#D16)), have the shader translator set dirty bits ([D2](roadmap.md#D2)), or choose granularity per region ([D6](roadmap.md#D6)). This is roughly how CUDA Unified Memory behaves, which tracks faults per page but migrates in larger groups. *(general knowledge)*

## Where the scene departs from historical practice

> **TL;DR:** The scene moved faster than any earlier emulator community, on a much narrower target, and without some habits those communities built: lazy readback by default, accuracy settings, controlled comparisons, citing prior work, and engaging with driver and API vendors.

**1. Speed and the shape of the community.**

- Earlier emulators matured over years with one or two main codebases (Dolphin, RPCS3, Xenia, yuzu/Ryujinx, shadPS4). This scene produced about 60 implementations of one design in weeks, ranked on public leaderboards.
- Forks cherry-pick from 8-15 siblings, and several repos show AI-agent-driven development, including agent CI and task-tracked analysis documents. That explains the speed, and it also explains why design knowledge stays inside READMEs rather than progress reports.

**2. One title, not a library.**

- Historical projects aim at compatibility lists, and per-game fixes are a last resort. Microsoft's Xbox 360 emulator on Xbox One was described as running "exactly the same for all the games", unlike the per-game shims of earlier Xbox backward compatibility, which "didn't scale very well" ([CinemaBlend, 2015](https://cinemablend.com/games/Here-How-Xbox-One-Backwards-Compatibility-Works-72606.html)).
- The scene applies build-specific patches and per-GPU presets to one executable. For one title that is a legitimate shortcut. It also means the scene's designs are untested against titles with other memory habits.

**3. API-level HLE, not hardware-level emulation.**

- Every runnable layer turns D3D12.X calls into host calls (the "put limit = 0" trick) and parses no command buffers. That is high-level emulation in the Cxbx-Reloaded tradition.
- The original-Xbox history is a warning about that path. Cxbx-Reloaded (HLE of the graphics API) eventually adopted xqemu's low-level NV2A GPU emulation for parts of its GPU work, and xemu (low-level emulation) became the usual recommendation for most titles ([Emulation General Wiki](https://emulation.gametechwiki.com/index.php/Xbox)). HLE is faster to start; LLE scaled better in compatibility.
- For a single title, HLE may be enough. It is still an untested assumption.

**4. Correctness-first, for the whole pool.**

- The VIctory root copies all GPU-used memory, waits for every submission and diffs everything, then the forks claw speed back. Historical emulators usually go the other way. They default to fast and approximate and expose accuracy settings for the games that need them.
- Examples: yuzu's GPU accuracy levels, RPCS3's "Write Color Buffers" and related options, Dolphin's "Store EFB Copies to Texture Only" and "Defer EFB Copies to RAM", Xenia's resolve readback option, and shadPS4's readbacks setting. User reports and bug trackers show these switches being tuned per game ([RPCS3 forums](https://forums.rpcs3.net/showthread.php?pid=313739), [Dolphin issue 11937](https://bugs.dolphin-emu.org/issues/11937)).
- The scene has per-GPU presets, but no accuracy settings for which memory gets reconciled.

**5. Eager copy-back instead of lazy readback.**

- Xenia marks GPU-written ranges such as resolves as GPU-written and protects them, rather than copying them back to guest memory (`RangeWrittenByGpu`, `xenia/gpu/shared_memory.h`). Readback is a separate, optional path.
- shadPS4's precise mode protects pages the GPU just wrote, so the CPU's first read faults and only then pulls the data back. One write-up reports a fix that cut stalling readbacks from about 350 a second to about 6 ([shadPS4 v0.10.0 notes](https://github.com/shadps4-emu/shadPS4/releases); [issue 4316](https://github.com/shadps4-emu/shadPS4/issues/4316)).
- RPCS3 uses the same idea through its texture cache: a protection fault on access tells it to flush host data back ([RPCS3 Progress Report, September 2018](https://rpcs3.net/blog/?p=1495)).
- The scene's leading forks hash and copy GPU-written pieces back **every submission** and merge them.
- The idea is known inside the scene. `ZigZagBoi1/ScarlettPort` names lazy landing as the only way around copy-back amplification, `omonkeyz/xbox-emulator` proposes it, `LooperSalty/AnyXboxX` carries a demand-readback port that is off by default and unmeasured, and AnyBox faults back on touch but drains the whole queue. None of them cites Xenia, shadPS4 or RPCS3 for it, and none has measured it ([D15](roadmap.md#D15)).

**6. Kernel tools for exactly this job went unused.**

- Linux 6.7 added `PAGEMAP_SCAN` with asynchronous userfaultfd write-protect. Its cover letter says the real motivation was to emulate Windows `GetWriteWatch()` for games ([LKML, 2023](https://lore.kernel.org/lkml/20230309135718.1490461-1-usama.anjum@collabora.com/); [kernel docs](https://docs.kernel.org/6.7/admin-guide/mm/pagemap.html)).
- Only `boykopovar/AnyPS5` (a PS5 layer) uses it. The Windows-first scene pays 30-70 µs per `GetWriteWatch` call, and nobody has measured the Linux path under Proton ([D7](roadmap.md#D7)).

**7. Workarounds instead of ecosystem fixes.**

- When Wine needed GPU memory at a chosen address, its developers wrote a Vulkan extension (`VK_EXT_map_memory_placed`) and drivers implemented it ([Mesa MR 28928](https://gitlab.freedesktop.org/mesa/mesa/-/merge_requests/28928)). Venus, the virtio-gpu Vulkan driver, documents that it relies on assumptions about host-visible memory that "are illegal" in Vulkan but hold on current drivers ([Mesa docs](https://docs.mesa3d.org/drivers/venus.html)).
- The scene meets the same class of limit (D3D12 import rules: committed, 64 KiB-aligned, at most 4 GiB per heap) and works around it in each repo. No repo proposes an API change or reports a driver issue.

**8. No controlled comparison.**

- Dolphin, RPCS3 and Xenia publish compatibility lists and regular progress reports with measured before-and-after results. yuzu's buffer-cache post, for example, gave per-GPU gains.
- The scene has pieces: a community benchmark result format with a checker in `PastiiJay/klbf-lab`, and record/replay tooling in `vitutu1/victory-perf` and `Belobug/VIctory-Belobug-AMD`. But no two memory designs have been run on the same replay and machine ([D11](roadmap.md#D11)). [The benchmark page](benchmark.md) proposes a protocol.

### What the scene cites

A text search of the mirrored repositories (code and docs, static) for other emulators' names found:

- **shadPS4:** named in 15 repositories. Most mentions are in the PS5 layer, which ports shadPS4 code under its licence. The others concern shader translation, the buffer-device-address page table and licence notes. One screened repo has a written study of shadPS4's shader recompiler, and one deep-reviewed design document cites it "only as a model".
- **Xenia:** named in 9, mostly in state-of-the-art tables, plus one note proposing Xenia-style fault-driven texture residency.
- **RPCS3, yuzu, Dolphin:** one or two repositories each, almost all in the PS5 layer. **Ryujinx and Cxbx-Reloaded:** none.
- Names in headers and licence files were not separated from design discussion, so these are upper bounds. The pattern still holds: borrowing is about shaders and addresses, almost never about the coherence policy.

## Open questions

> **TL;DR:** These are the places where the scene's measurements and the wider literature either do not meet or have not been tested. Each would make a small, citable measurement.

1. **What does imported host memory cost to read on a consumer APU?**
   - On AMD's MI300A data-centre APU, one study found unified physical memory performs on par with explicitly managed memory and can cut memory use by up to 44% ([Wahlgren et al., 2025](https://arxiv.org/abs/2508.12743)). NVIDIA's Grace Hopper keeps two pools behind a coherent 900 GB/s link ([NVIDIA](https://developer.nvidia.com/blog/nvidia-grace-hopper-superchip-architecture-in-depth/)).
   - Neither tells us whether D3D12 `OpenExistingHeapFromAddress` or Vulkan host import on a Steam Deck, Ryzen AI laptop or Strix Halo machine gives cached, fast GPU reads or the same uncached path the scene measured on discrete cards. This decides whether the in-place heap code is the right default on shared-memory hardware.
2. **How much of the copied-back memory does the CPU ever read?**
   - Lazy readback (Xenia, shadPS4, RPCS3) bets that most GPU-written memory is never read by the CPU. The scene measures what it copies back (about 16 MB landed per frame), not what the title later reads.
   - A count of first CPU touches on GPU-written pages per frame would settle whether lazy readback helps this title. The off-by-default port in `LooperSalty/AnyXboxX` is the cheapest place to measure it.
3. **Can fine copies be had without fine discovery?**
   - Uniform 4 KiB discovery lost ([DE3](roadmap.md#DE3)), but nobody has measured a 4 KiB *copy* mask produced by the GPU compare pass or by translator write marks ([D16](roadmap.md#D16), [D2](roadmap.md#D2)). If it works, it is the scene's own answer to the emulator norm.
4. **Is `GetWriteWatch` cheaper or dearer than `PAGEMAP_SCAN` under Proton?**
   - The Linux interface was written to emulate the Windows one for games. Nobody has compared them on one machine with one workload.
5. **Are the write-discovery costs comparable across fields?**
   - The scene's 30-70 µs is per call over any range. CUDA's 30-45 µs is per far-fault inside a batch. A per-page cost from both sides would make them comparable.
6. **Will API-level HLE plateau as it did for the original Xbox?**
   - Cxbx-Reloaded's history suggests HLE of a graphics API stops scaling when titles rely on hardware behaviour the API hides. Whether GTA VI on D3D12.X has such behaviour (same-frame GPU readback is a candidate) is unknown.
7. **What would a shared benchmark show?**
   - Copy-based, zero-copy and layer-owned designs have never been run on the same title, scene and machine. Until they are, cross-design comparisons on this site, including this page's, rest on numbers from different machines. [The benchmark page](benchmark.md) sets out a protocol.

Each open question and technique is also in machine-readable form in [data/prior-art.json](data/prior-art.json), linked to roadmap directions and ceilings.

## Prior-art index

> **TL;DR:** Thirteen techniques, each mapped to earlier work outside the scene, how far the scene got with it, and the roadmap entries it touches. The same data is in [data/prior-art.json](data/prior-art.json) for agents.

Relation says how the scene's evidence compares with the earlier work: *agrees*, *disagrees*, *untested* (no scene measurement yet) or *not-applicable* (the mechanism is unavailable to graphics APIs). Each source is marked with how it was checked.


#### P1: Page-granular CPU write tracking

- **Relation to earlier work:** disagrees
- **Scene status:** default
- **Problem:** Find which guest pages the CPU changed since the GPU last saw them, at the smallest unit that keeps bookkeeping cheap.
- **Earlier work:**
  - yuzu: Buffers aligned to 4096 bytes; one bit per page in bit arrays; only changed pages uploaded. Reported up to 84% faster on one GPU after the rewrite. (https://yuzu-mirror.github.io/entry/yuzu-bcr) [post-read]
  - Xenia: Invalidation at system-page granularity; per-page valid bitmasks in 64-page blocks; watches bucketed in 4 MB. (https://github.com/xenia-project/xenia/blob/master/src/xenia/gpu/shared_memory.h) [source-read]
  - shadPS4: Buffer cache tracks at host page size with a bit-based tracker. (https://github.com/shadps4-emu/shadPS4) [excerpt]
- **In the scene:** Tracks 64 KiB pieces (4 KiB parts inside in some forks) via GetWriteWatch at 30-70 us per call. Uniformly finer tracking was measured as costing more in checks than it saved. `Marvisak/VIctory`, `trustno1-coder/VIctory-NVIDIA`, `TaynanGT/Vice-Tay`
- **Ceilings:** C1, F9; **roadmap:** D2, D6, D16, DE3
- **Open question:** Can a fine copy mask (from the GPU compare pass or translator write marks) recover the emulator norm without fine discovery?

#### P2: Lazy readback: keep GPU-written memory on the GPU until the CPU touches it

- **Relation to earlier work:** untested
- **Scene status:** proposed
- **Problem:** Avoid copying GPU results back to guest memory when the CPU never reads them.
- **Earlier work:**
  - Xenia: RangeWrittenByGpu marks ranges such as resolves as GPU-written and protects them instead of copying back; readback is a separate optional path. (https://github.com/xenia-project/xenia/blob/master/src/xenia/gpu/shared_memory.h) [source-read]
  - shadPS4: Precise readbacks protect GPU-written pages so the first CPU read faults and pulls data back; one write-up reports stalling readbacks cut from about 350/s to about 6/s after a fix. (https://github.com/shadps4-emu/shadPS4/issues/4316) [excerpt]
  - RPCS3: Texture cache keeps host copies; a protection fault on access triggers a flush back to guest memory. (https://rpcs3.net/blog/?p=1495) [excerpt]
- **In the scene:** Named or proposed in two repos, ported off by default and unmeasured in one, and implemented with a whole-queue drain in AnyBox. Leading forks copy back every submission. No repo cites the precedents. `ZigZagBoi1/ScarlettPort`, `omonkeyz/xbox-emulator`, `LooperSalty/AnyXboxX`, `Dark3581/AnyBox`
- **Ceilings:** C3, F4, F9; **roadmap:** D15
- **Open question:** How many GPU-written pages does the title's CPU actually read per frame?

#### P3: User-facing accuracy settings for GPU-to-CPU visibility

- **Relation to earlier work:** untested
- **Scene status:** absent
- **Problem:** Default to fast and approximate, and let titles that need exact GPU-to-CPU data turn it on.
- **Earlier work:**
  - Dolphin: Store EFB Copies to Texture Only; Defer EFB Copies to RAM. (https://bugs.dolphin-emu.org/issues/11937) [excerpt]
  - RPCS3: Write/Read Color Buffers and Depth Buffers options, tuned per game by users. (https://forums.rpcs3.net/showthread.php?pid=313739) [excerpt]
  - Xenia: Optional resolve readback (d3d12_readback_resolve). (https://docs.libretro.com/library/xenia_edge/) [excerpt]
  - shadPS4: Readbacks setting introduced in v0.10.0 to emulate shared memory. (https://github.com/shadps4-emu/shadPS4/releases) [excerpt]
  - yuzu: GPU accuracy levels. (https://yuzu-mirror.github.io/) [general]
- **In the scene:** Forks expose per-GPU presets, resolution and frame-generation switches, but not which memory gets reconciled.
- **Ceilings:** C3; **roadmap:** none
- **Open question:** Which GPU-to-CPU paths does this title need exactly, and which can be approximate?

#### P4: Asynchronous kernel dirty tracking (userfaultfd WP_ASYNC + PAGEMAP_SCAN)

- **Relation to earlier work:** untested
- **Scene status:** partial
- **Problem:** Cheaper write discovery than per-call write-watch or per-fault guard pages.
- **Earlier work:**
  - Linux 6.7: PAGEMAP_SCAN ioctl with async write-protect; the patch series names emulating Windows GetWriteWatch for games as its motivation. (https://lore.kernel.org/lkml/20230309135718.1490461-1-usama.anjum@collabora.com/) [excerpt]
  - Linux kernel docs: PAGE_IS_WRITTEN with uffd write-protect ranges implements userspace dirty tracking. (https://docs.kernel.org/6.7/admin-guide/mm/pagemap.html) [excerpt]
- **In the scene:** Used only by the PS5 layer. No Xbox-title route measures it, including the Linux routes. `boykopovar/AnyPS5`
- **Ceilings:** C1, F2; **roadmap:** D7
- **Open question:** Is PAGEMAP_SCAN under Proton cheaper per look than GetWriteWatch on Windows for the same workload?

#### P5: Fault-driven page migration between CPU and GPU memory

- **Relation to earlier work:** not-applicable
- **Scene status:** absent
- **Problem:** Move pages to whichever processor uses them, on demand, instead of copying everything or reading across the bus forever.
- **Earlier work:**
  - CUDA Unified Memory: GPU page faults handled in batches by the driver; far-fault cost reported at about 30-45 us. (https://tallendev.github.io/assets/papers/sc21.pdf) [excerpt]
  - Linux HMM / NVIDIA HMM: Device mirrors the process page table; malloc memory accessible from GPU threads on PCIe systems, placed by page faults. (https://developer.nvidia.com/blog/simplifying-gpu-application-development-with-heterogeneous-memory-management) [excerpt]
- **In the scene:** D3D12 and Vulkan graphics do not expose GPU page faults. AnyBox's VRAM promotion with fault-back on CPU touch is the closest analogue. `Dark3581/AnyBox`
- **Ceilings:** C2, C8; **roadmap:** D4
- **Open question:** Could a compute-API side channel (CUDA/HIP interop with HMM) migrate title memory for a graphics workload at acceptable cost?

#### P6: GPU-side fault or miss buffer

- **Relation to earlier work:** untested
- **Scene status:** partial
- **Problem:** Let shaders report accesses to unmapped or unresident guest addresses so the host can map them later.
- **Earlier work:**
  - shadPS4: Fault buffer processed by a compute shader (fault_buffer_process.comp); device-address page table. (https://github.com/shadps4-emu/shadPS4) [excerpt]
- **In the scene:** Ported under licence in the PS5 layer; studied in a screened repo. Xbox-title layers read unmapped addresses as zero. `boykopovar/AnyPS5`
- **Ceilings:** C4, C10; **roadmap:** none
- **Open question:** How many lost accesses does the title make to unmapped pages per frame, and would a miss buffer recover them?

#### P7: Zero-copy import of host memory into the GPU

- **Relation to earlier work:** agrees
- **Scene status:** default
- **Problem:** Remove the copy protocol by letting the GPU read title memory in place.
- **Earlier work:**
  - CUDA pinned / zero-copy memory: Right for read-once data, wrong for data read many times over PCIe. [general]
  - Wine (WoW64): Used VK_EXT_external_memory_host for 32-bit mapping before a dedicated extension. (https://gitlab.winehq.org/wine/wine/-/merge_requests/1502) [excerpt]
- **In the scene:** Measured uncached-read tax of about 20x, 25-280x and 8-22x against VRAM in three projects. `Dark3581/AnyBox`, `ethan00013/keylime`, `mewiof/Holy-Interoperability`, `ThatRecompDev/five-star-recomp`, `brcly/TuxBox`
- **Ceilings:** C8, C9; **roadmap:** D4, D24, DE4, DE5
- **Open question:** Is imported memory cached for GPU reads on consumer APUs?

#### P8: Layer-owned or placed address space

- **Relation to earlier work:** agrees
- **Scene status:** partial
- **Problem:** Give shaders a single-load address for guest memory.
- **Earlier work:**
  - Xenia: One 512 MB GPU buffer covering all guest physical memory; tiled resources with 4 MB heaps where supported. (https://github.com/xenia-project/xenia/blob/master/src/xenia/gpu/d3d12/d3d12_shared_memory.cc) [source-read]
  - Vulkan / Wine / Mesa: VK_EXT_map_memory_placed lets the application choose the virtual address of a mapping. (https://docs.vulkan.org/features/latest/features/proposals/VK_EXT_map_memory_placed.html) [excerpt]
- **In the scene:** Works but hits caps: 32-bit VAs, at most 16 windows, a 256 GiB window. A 16 GB guest does not fit as easily as Xenia's 512 MB. `xcl-dev/xcl`, `luizwidmer/palmetto`, `Steinkoloss/port-of-the-americas`
- **Ceilings:** C4, C10; **roadmap:** none
- **Open question:** Can placed mappings put host-visible GPU memory at the title's own addresses on Windows hosts?

#### P9: Fallback shaders while specialised shaders compile

- **Relation to earlier work:** agrees
- **Scene status:** absent
- **Problem:** Hide long first-use shader and pipeline compiles.
- **Earlier work:**
  - Dolphin: Ubershaders interpret any pipeline configuration while the specialised shader compiles in the background (hybrid mode). (https://dolphin-emu.org/blog/2017/07/30/ubershaders/) [excerpt]
- **In the scene:** The scene relies on ahead-of-time prebuilds and caches; first translations of about 70 minutes and single shaders of 17 s are reported.
- **Ceilings:** F7; **roadmap:** D10, D21
- **Open question:** Is a generic GFX10 interpreter shader feasible for this title's shader mix, or is AOT the only route?

#### P10: Hosts with unified or coherent physical memory

- **Relation to earlier work:** untested
- **Scene status:** absent
- **Problem:** Remove the PCIe split rather than work around it.
- **Earlier work:**
  - AMD MI300A: Unified physical memory performs on par with explicitly managed memory and cut memory use by up to 44% across six applications. (https://arxiv.org/abs/2508.12743) [excerpt]
  - NVIDIA Grace Hopper: Two pools joined by a coherent 900 GB/s NVLink-C2C link. (https://developer.nvidia.com/blog/nvidia-grace-hopper-superchip-architecture-in-depth/) [excerpt]
- **In the scene:** In-place heap code exists in several forks but has never been measured on an APU.
- **Ceilings:** C2, C8; **roadmap:** D1, D24
- **Open question:** What do imported-memory GPU reads cost on Steam Deck, Ryzen AI and Strix Halo-class hosts through D3D12 or Vulkan?

#### P11: High-level emulation of the graphics API

- **Relation to earlier work:** untested
- **Scene status:** default
- **Problem:** Translate API calls instead of emulating the GPU's command processor.
- **Earlier work:**
  - Cxbx-Reloaded / xemu: Cxbx-Reloaded HLE'd the Xbox graphics API, later took xqemu's low-level GPU code for parts; xemu (LLE) became the usual recommendation. (https://emulation.gametechwiki.com/index.php/Xbox) [excerpt]
  - Xbox 360 on Xbox One: One emulator for all titles, replacing per-game shims that did not scale. (https://cinemablend.com/games/Here-How-Xbox-One-Backwards-Compatibility-Works-72606.html) [excerpt]
- **In the scene:** Every runnable layer uses the put-limit = 0 trick so packets arrive as calls. Parsing PM4 for this title is recorded as a dead end. `Marvisak/VIctory`
- **Ceilings:** C3; **roadmap:** D8, DE7
- **Open question:** Does this title rely on GPU behaviour the API hides, as Xbox titles did for Cxbx-Reloaded?

#### P12: Fixing the host API instead of working around it

- **Relation to earlier work:** not-applicable
- **Scene status:** absent
- **Problem:** Host API rules (import alignment, heap caps, placement) block the design.
- **Earlier work:**
  - Wine / Khronos / Mesa: VK_EXT_map_memory_placed written for Wine WoW64 and implemented in drivers. (https://gitlab.freedesktop.org/mesa/mesa/-/merge_requests/28928) [excerpt]
  - Venus (virtio-gpu): Documents reliance on host-visible memory assumptions that are not guaranteed by Vulkan but hold on current drivers. (https://docs.mesa3d.org/drivers/venus.html) [excerpt]
- **In the scene:** Import rules (committed, 64 KiB-aligned, at most 4 GiB per heap) are worked around per repo; no API proposal or driver report found.
- **Ceilings:** C9; **roadmap:** DE11
- **Open question:** Which single D3D12 or Vulkan change would remove the most per-repo workarounds?

#### P13: Shared benchmarks and progress reports

- **Relation to earlier work:** untested
- **Scene status:** partial
- **Problem:** Make results comparable across designs and over time.
- **Earlier work:**
  - Dolphin, RPCS3, Xenia, yuzu: Compatibility lists and regular progress reports with before-and-after measurements. (https://yuzu-mirror.github.io/entry/yuzu-bcr) [general]
- **In the scene:** A community result format with a checker and record/replay tooling exist; no controlled same-machine comparison of memory designs. `PastiiJay/klbf-lab`, `vitutu1/victory-perf`, `Belobug/VIctory-Belobug-AMD`
- **Ceilings:** none; **roadmap:** D11
- **Open question:** What does one replay show when run through each memory family on one low-end machine?


## Why this framing

> **TL;DR:** Treating the scene as an instance of a general problem makes its measurements reusable and easier to check against published work.

- **For emulator and translation-layer developers**, the scene is a large, fast, natural experiment in native-execution coherence on discrete GPUs, with costs written down.
- **For readers of this site**, the comparison separates what is genuinely new (native execution of a modern unified-memory title, at this speed) from what repeats known lessons (coarse tracking, eager readback, unbenchmarked designs).
- **Limits:** the scene's figures are self-reported and unverified; several outside sources were read only as abstracts or excerpts (marked below); no outside result was reproduced.

## Sources

> **TL;DR:** Emulator developer posts and source, GPU memory research, kernel and API documentation. Entries marked *(excerpt)* were read only as an abstract, search excerpt or third-party summary.

**Emulator projects**

- Dolphin: [Ubershaders: A Ridiculous Solution to an Impossible Problem](https://dolphin-emu.org/blog/2017/07/30/ubershaders/) (2017) *(excerpt)*; [Progress Report: Release 2603](https://dolphin-emu.org/blog/2026/03/12/dolphin-progress-report-release-2603/) (fastmem and backpatching) *(excerpt)*; [issue 11937](https://bugs.dolphin-emu.org/issues/11937) (Defer EFB Copies to RAM).
- RPCS3: [Progress Report: September 2018](https://rpcs3.net/blog/?p=1495) (memory mirroring, protection locks, texture cache) *(excerpt)*; [PR 9107](https://github.com/RPCS3/rpcs3/pull/9107) (texture cache invalidation) *(excerpt)*.
- Xenia: source files `src/xenia/gpu/shared_memory.h` and `src/xenia/gpu/d3d12/d3d12_shared_memory.cc` in [xenia-project/xenia](https://github.com/xenia-project/xenia) (512 MB mirror, 4 MB sparse heaps, page-granular invalidation, GPU-written ranges); [Leaving No Pixel Behind](https://xenia.jp/updates/2021/04/27/leaving-no-pixel-behind-new-render-target-cache-3x3-resolution-scaling.html) (2021).
- yuzu: [New Feature Release: Buffer Cache Rewrite](https://yuzu-mirror.github.io/entry/yuzu-bcr) (2021, archived mirror).
- Ryujinx: memory manager modes (software page table, host mapped, host unchecked) from third-party documentation *(excerpt)*.
- shadPS4: [releases](https://github.com/shadps4-emu/shadPS4/releases) (v0.10.0 readbacks) *(excerpt)*; [issue 4316](https://github.com/shadps4-emu/shadPS4/issues/4316) (readback cost measurements) *(excerpt)*.
- Original Xbox: [Emulation General Wiki, Xbox](https://emulation.gametechwiki.com/index.php/Xbox) and [High/Low level emulation](https://emulation.gametechwiki.com/index.php/High/Low_level_emulation) *(excerpt)*.
- Xbox 360 on Xbox One: [Windows Central](https://www.windowscentral.com/xbox-one-uses-full-xbox-360-emulator-backward-compatibility), [CinemaBlend](https://cinemablend.com/games/Here-How-Xbox-One-Backwards-Compatibility-Works-72606.html) (2015) *(excerpt)*.

**GPU unified memory research**

- T. Allen and R. Ge, [In-Depth Analyses of Unified Virtual Memory System for GPU Accelerated Computing](https://tallendev.github.io/assets/papers/sc21.pdf), SC21; far-fault cost from the same authors' [IPDPS 2021 paper](https://tallendev.github.io/assets/papers/ipdps21.pdf) *(excerpt)*.
- J. Wahlgren et al., [Dissecting CPU-GPU Unified Physical Memory on AMD MI300A APUs](https://arxiv.org/abs/2508.12743), 2025 *(excerpt)*.
- [Understanding Data Movement in Tightly Coupled Heterogeneous Systems: A Case Study with the Grace Hopper Superchip](https://arxiv.org/abs/2408.11556), 2024 *(excerpt)*; NVIDIA, [Grace Hopper Superchip Architecture In-Depth](https://developer.nvidia.com/blog/nvidia-grace-hopper-superchip-architecture-in-depth/).
- NVIDIA, [Simplifying GPU Application Development with Heterogeneous Memory Management](https://developer.nvidia.com/blog/simplifying-gpu-application-development-with-heterogeneous-memory-management), 2023.

**Kernel, API and virtualisation**

- Linux: [Heterogeneous Memory Management (HMM)](https://www.kernel.org/doc/html/latest/mm/hmm.html); [Examining Process Page Tables (PAGEMAP_SCAN)](https://docs.kernel.org/6.7/admin-guide/mm/pagemap.html); [PAGEMAP_SCAN patch series](https://lore.kernel.org/lkml/20230309135718.1490461-1-usama.anjum@collabora.com/) (2023).
- Vulkan: [VK_EXT_map_memory_placed proposal](https://docs.vulkan.org/features/latest/features/proposals/VK_EXT_map_memory_placed.html); Wine [MR 1502](https://gitlab.winehq.org/wine/wine/-/merge_requests/1502) (WoW64 mapping via external host memory); Mesa [MR 28928](https://gitlab.freedesktop.org/mesa/mesa/-/merge_requests/28928).
- GPU virtualisation: Mesa [Virtio-GPU Venus](https://docs.mesa3d.org/drivers/venus.html); QEMU [virtio-gpu documentation](https://www.qemu.org/docs/master/system/devices/virtio/virtio-gpu.html) (blob resources, host-visible window, native contexts).
- Microsoft: [Readback data using heaps (D3D12)](https://learn.microsoft.com/en-us/windows/win32/direct3d12/readback-data-using-heaps).
