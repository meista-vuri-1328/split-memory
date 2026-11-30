# Full report: the GTA VI console-to-PC port scene


> **Snapshot as of 30 Nov 2026** · refreshed weekly · next refresh ~7 Dec 2026


> **About this snapshot**
> Repositories were mirrored on 30 Nov 2026 and the report was generated on 1 Dec 2026; it is refreshed weekly.
> Coverage: 30 repositories deep-reviewed and 46 lineages screened (20 of them also deep-reviewed).
> Method: static analysis only. Nothing was built, run, installed or fetched.
> Every FPS figure is self-reported or tracker-reported and unverified. See [About](about.md) for the full disclaimer.

## Key findings

> **TL;DR:** One architecture dominates the scene, one problem (unified memory) limits it, and the safest-looking projects are not the most advanced. Each point below links to its detail.

1. **The scene is one idea, implemented about 60 times.**
   - The Xbox Series build is x86-64 for a Zen 2 CPU, so the title's own code runs natively on the PC CPU. Only the console OS layer, the D3D12.X driver surface and the RDNA2 GPU ISA are replaced or translated.
   - The one serious CPU recompiler (`Kajcsi/G6Recomp`: 438,049 functions discovered, 3,403 jump tables resolved) was frozen by its author in favour of native execution. `ThatRecompDev/five-star-recomp` recompiles shaders only.
   - PS5-side work (`boykopovar/AnyPS5` and a scaffold on it) has not run GTA VI at all.
   - → see [What the scene is](#what-the-scene-is)

2. **Every ranked leaderboard contender descends from `Marvisak/VIctory`.**
   - At least 12 of the 46 "independent" candidates also carry its code once read, including the C++ port `gookie-dev/g6shim`.
   - A few forks did real memory-system engineering; many others repackage, rebrand or retune it.
   - Of the 10 second-batch independents: 2 are derivatives, 4 are independent designs that port small attributed VIctory pieces, and 4 contain no VIctory code.
   - → see [What the scene is](#what-the-scene-is)

3. **The bottleneck is the unified-memory problem, not the CPU or the shader translator.**
   - The console has one coherent GDDR6 pool (560 GB/s on Series X); a discrete-GPU PC has two pools joined by PCIe (about 25-32 GB/s per direction on PCIe 4.0 x16).
   - Projects either copy title memory into GPU-reachable buffers and reconcile per submission, or import title RAM in place so the GPU reads it over PCIe. Both pay the bus.
   - → see [Why it is hard](#why-it-is-hard-the-unified-memory-problem)

4. **The root's ~1 fps was mostly fixable serialisation, and the forks fixed much of it.**
   - The best forks reach about 20 fps (self-reported): `TaynanGT/Vice-Tay` ~20, `trustno1-coder/VIctory-NVIDIA` 20 tracker-reported, `LooperSalty/AnyXboxX` ~24 on vendored Vice-Tay code.
   - Gains came from overlapped submission, kernel write-watch instead of guard faults, VRAM-resident copies with a GPU-side hash compare, threaded merge landing and deferred command-list recording, plus lower internal resolution, frame generation and skipped passes.
   - Those forks are now CPU-bound on coherence bookkeeping (Vice-Tay: 33.7 ms of a 47.3 ms frame preparing submissions).
   - → see [Fixable engineering](#fixable-engineering-largely-done-in-the-leading-forks)

5. **The structural ceilings are real and quantified by the projects themselves.**
   - Write discovery costs per page touched; copy-back moves about 6x more bytes than needed at 64 KiB granularity (98 MB fetched to land 16 MB per frame).
   - Zero-copy over PCIe is slower than copying for read-heavy data (AnyPS5 on NVIDIA: 164 ms vs 45 ms of draws).
   - No software layer can remove these on a discrete GPU.
   - → see [Structural ceilings](#structural-ceilings-on-a-discrete-gpu-pc)

6. **The highest-payoff untried direction is a real unified-memory host.**
   - On a Strix Halo-class APU (256 GB/s unified LPDDR5X) the PCIe ceiling disappears and the in-place heap code many forks already carry becomes the right default.
   - Caveat: two projects measured imported host memory as uncached by the GPU (20x and 25-280x slower than VRAM) and nobody has measured it on an APU, so the payoff is unproven.
   - Next in line: translator-side write marks, then guest-allocator classification.
   - → see [What to try next](#what-to-try-next)

7. **Trust is middling in the VIctory family and higher among young independents; the risk sits in delivery channels, not engines.**
   - Scores run from 4.5 (`PastiiJay/klbf-lab`) to 8.5 (`Kajcsi/G6Recomp`); the VIctory root is 7.5. Trust is roughly inverse to visible progress.
   - Dangerous patterns: unsigned prebuilt executables, same-origin-hash self-updaters, execution-policy-bypass launchers, an unsigned DLL autoloader, curl-to-bash installers, title networking on by default, AI-agent CI with write access, and solicitations for crypto and API keys.
   - Two engines sandbox the title by default (`voidopcode/vilocity` native path and `mewiof/Holy-Interoperability`); both are partial.
   - → see [Safety](#safety) and [security.md](security.md)

8. **Verification mattered.**
   - The tiered pipeline recorded 104 errors in reader notes, screens, tooling and drafts, and 85 disputes on report claims. The re-reviewer was right 45 times, the original stood 37 times, 3 were split.
   - 27 of 30 reports were patched after re-review; one trust score changed.
   - → see [How this was made](#how-this-was-made) and [methodology.md](methodology.md)

9. **The independents converge on two memory strategies, and both hit measured hardware walls.**
   - Zero-copy import removes the copy protocol and permits async submission, then pays in uncached PCIe reads (about 20x, 25-280x and 8-22x slower than VRAM in three projects).
   - Layer-owned address-space designs (`xcl-dev/xcl`, `luizwidmer/palmetto`) keep hot data in VRAM and pay for write discovery and copying instead.
   - Nobody has benchmarked the designs against each other on one title and one machine.
   - → see [Design comparison](#design-comparison)

10. **Best progress outside the VIctory family is about 5 fps, against about 20 fps for the leading forks (all unverified).**
    - `ThatRecompDev/five-star-recomp` claims 4-6 fps in the world on an RTX 4090; `xcl-dev/xcl` about 5 fps on an unnamed title that is very probably GTA VI.
    - `voidopcode/vilocity` (a VIctory integration) claims 25-33 fps in its README and 13.1 fps in its own status block.
    - `Steinkoloss/port-of-the-americas` and `luizwidmer/palmetto` reach a black world or frame; Holy and `OpenCommunityEdition/OpenScarlett` reach menus or intro on unnamed titles; G6Recomp stops past entry.
    - → see [Where things stand](#where-things-stand)

11. **An unpublished RDNA2-to-SPIR-V translator ("Leonida") is probably the former identity of palmetto's tooling.**
    - `Steinkoloss/port-of-the-americas` and `Kajcsi/G6Recomp` credit it; palmetto carries a 19.5k-line translator and shows signs of a renamed tree, and its docs call a repo named `ubiquitarianism/leonida` a fork of itself.
    - Names, file layouts and credits fit together, but direction of descent and identity were not verified from git, and the translator is not in the catalog.
    - Treat this as an inference. Its own script says the translator has been under a DMCA notice since 2026-11-24.
    - → see [What the scene is](#what-the-scene-is)

**Not covered:** `Zettrox/ztrx` (leaderboard rank 6) was taken down and has no local mirror, so it could not be analysed. Its only trace in the corpus is a mention in a takedown list.

## What the scene is

> **TL;DR:** Almost everything descends from one Rust project, `Marvisak/VIctory`. A handful of forks innovate on memory handling, many repackage, and a small set of independent designs take different routes that are all behind the leaders today.

### Lineage forest

Solid arrows are code ancestry (git ancestry, vendoring or a declared fork). Dashed arrows are ported pieces or knowledge reuse. Grey nodes were taken down or are not public. Repos with a `*` were deep-reviewed.

```mermaid
flowchart TD
  classDef gone fill:#ddd,stroke:#999,color:#555,stroke-dasharray: 4 3
  classDef root fill:#fde7c8,stroke:#c77d1a
  classDef indep fill:#dff0e0,stroke:#3c8a46
  classDef ps5 fill:#e3e7fa,stroke:#4a5bb0

  XCL["xcl-dev/xcl *<br/>(quarantined, guarded reads)"]:::indep
  V["Marvisak/VIctory *<br/>root, Rust, ~124k LOC"]:::root

  XCL -. "console_insn.rs Zen 2 decoder/VEH<br/>(GPL-2.0-only per most headers)" .-> FX
  V -. "BCPack decoder ported into XCL hle/bcpack" .-> XCL

  V --> FX["fxceless/victory-fork *"]
  V --> AV["avatarmanz/VIctory-7900XTX<br/>(removed by GitHub, ToS)"]:::gone
  V --> FOX["readmet3xt-lab/foxhound"]
  V --> DEX["DexNom fork"]
  V --> XTP["MiamiGame/XTP"]
  V -. "C++ port, source unnamed by policy" .-> G6["gookie-dev/g6shim *"]
  V -. "credited RE knowledge, ported pieces" .-> KL["ethan00013/keylime *"]
  V -. "Go architecture clone" .-> AST["Archivist-Atlas/gta-vi-astral"]
  V -. "ABI/TLS reference" .-> SCAR["p-portela/SCARAB"]

  FOX --> NV["trustno1-coder/VIctory-NVIDIA *"]
  FX --> NV
  AV --> NV
  FOX --> K6["kitty-core/Kitty6"]
  NV --> FX2["fxceless HEAD 368967f<br/>(reset onto VIctory-NVIDIA 959dcaf)"]
  FX --> FX2

  AV --> VT["TaynanGT/Vice-Tay *"]
  VT --> AXX["LooperSalty/AnyXboxX *<br/>(vendors Vice-Tay a252348)"]
  FX --> BE["Belobug/VIctory-Belobug-AMD *<br/>(removed by GitHub, ToS)"]:::gone
  AV --> BE
  FX --> KLBF["PastiiJay/klbf-lab *<br/>(quarantined)"]
  KLBF --> RUFF["LoverCatys/ruff-lab"]
  KLBF --> SIX["ihaterockstargames/sixth-star"]
  FX --> VP["vitutu1/victory-perf *<br/>(upstream gone, mirror held)"]
  VP --> DZ["Veria70/DanziLoader-Cpp (C++ port)"]
  V --> VB["uiliannn/VItoriaBr *"]
  FX --> VB
  FX --> SP["ZigZagBoi1/ScarlettPort *"]
  XCL --> SP
  DEX --> M1["3cvil/M1LK *"]
  V --> M1
  FX --> PEP["Peppacodes/playablegames-peppa"]
  FX --> FLA["realblastex/flamingo"]
  FX --> KEL["stellarr-studio/kelvaroq (patch series)"]
  FX --> PS["rpatty-dev/PercyScarlett (vendored)"]
  SP --> PS
  XCL --> XEN["mkr2tl/xenstride-public"]
  FX --> XEN
  XCL --> VIL["voidopcode/vilocity *<br/>(native = cool_fox VIctory fork,<br/>compat = XCL; fresh history)"]
  FOX --> VIL

  TOM["drycheetah84/TomBox *"]:::indep --> OMK["omonkeyz/xbox-emulator *"]:::indep
  TOM -. "legacy-hlsl shader emitter" .-> TUX["brcly/TuxBox *"]:::indep
  TUX -. "patches" .-> OMK
  X2W["R0Y00/Xbox2Windows"]:::indep --> EDU["edupode/anyxboxseries"]
  X2W -. "credited" .-> OS["californiaAlmonds/OpenScarlett *"]:::indep
  APS["boykopovar/AnyPS5 *"]:::ps5 --> JC["JamesCicada/GTAVI-Recomp (scaffold)"]:::ps5
  APS -. "modelled on" .-> ABX["Dark3581/AnyBox *"]:::indep
  APS -. "studied" .-> TOM
  V -. "optional shader-translator interop" .-> POA["Steinkoloss/port-of-the-americas"]:::indep
  XSX["daeken/XSXEmu *<br/>(macOS/Rosetta/Metal)"]:::indep
  SX["Freminet/ScarlettX *"]:::indep
  SX -. "wrapped as engine" .-> SXE["anrq0/SeriesX-Emulator"]
  XCL -. "wrapped as engine" .-> SXE
  LEO["Leonida (RDNA2 to SPIR-V translator)<br/>DMCA-noticed 2026-11-24, not in catalog"]:::gone
  PAL["luizwidmer/palmetto *<br/>(renamed tree)"]:::indep
  PAL -. "palmetto docs: leonida is a fork of this project (unverified)" .- LEO
  LEO -. "translator, BCPack, BVH4 layout" .-> POA
  G6R["Kajcsi/G6Recomp *"]:::indep
  LEO -. "memory_tracker port" .-> G6R
  TOM -. "RDNA2 decoder (MIT)" .-> G6R
  XVK["sammwyy/xvalkyrie *"]:::indep
  V -. "texture layout + BCPack ports" .-> XVK
  XCL -. "aliasing idea credited" .-> XVK
  FSR["ThatRecompDev/five-star-recomp *"]:::indep
  V -. "about 16 files credited, ~2% of src" .-> FSR
  HOLY["mewiof/Holy-Interoperability *"]:::indep
  OSCE["OpenCommunityEdition/OpenScarlett *"]:::indep
```

**Independents with no ancestry edges to the family:**
- `mewiof/Holy-Interoperability` and `OpenCommunityEdition/OpenScarlett` contain no VIctory code. The latter is not a fork of `californiaAlmonds/OpenScarlett` despite the shared name, and credits only "the Leonida project".
- `jadeowaowa/scarlett-layer`, `ljm-233/Xbgtasix`, `SSTGxf/ScarlettCompat`, `Hylanderry/DedSec` and `ProhorovIlja/NativeX-Runtime`.
- Asset and format tools: `SixNG`, `OpenVI`, `PercyStar`, `forge9`, `6stars`.

**The unpublished "Leonida" translator** is cited by `port-of-the-americas`, `G6Recomp`, `OpenCommunityEdition/OpenScarlett`, `omonkeyz/xbox-emulator` (rules only) and vilocity's native tree. It is not in the catalog. Palmetto's docs call it a fork of palmetto, which would make palmetto the oldest known origin; this is unverified.

### XCL: an independent layer and an upstream of the family's decoder

- **Started** on 2026-11-20 with its own design document; quarantined, so reviewed only through guarded read tools.
- **Upstream of one piece.** The VIctory forks replaced the root's Zen 2-only instruction emulation with `console_insn.rs`, whose header says it was adapted from XCL's `insn.rs` and `eh.rs` (Vice-Tay `crates/victory-loader/src/console_insn.rs:5-7`).
- **Stale copy.** The forks carry an older copy that lacks two later XCL guards, so they can misclassify a `clzero; add; cmp; jb` sequence.
- **Traffic both ways.** XCL ports VIctory's BCPack decoder (`hle/bcpack/victory.rs:1-4`).
- **A separate architecture.** Custom PE loader, real D3D12 driver objects adopted by vtable swap, RDNA2 to HLSL to DXC with a direct-DXIL backend added 2026-11-24, and a 4 GiB-windowed UMA aperture. ScarlettPort vendors it as a second runtime, vilocity renames it its `compat/` engine, and xenstride builds on it.
- **Licence churn.** LGPL-3.0, then GPL-2.0-only (2026-11-20), then GPL-3.0-or-later; the consequences are in [security.md](security.md#licence-problems).

### Who innovates, who integrates, who rebrands

- **Originated the design: `Marvisak/VIctory`.**
  - An in-process loader that runs the title's own x86-64 code natively (preparation details are deliberately omitted from this site).
  - A zero put-limit trick that turns every D3D12.X packet into a vtable call.
  - An in-house GFX10 to DXIL bitcode emitter, addrlib/BCPack ports and an ahead-of-time pipeline prebuild.
- **Real memory-system innovation:** foxhound / `trustno1-coder/VIctory-NVIDIA`, `TaynanGT/Vice-Tay`, `ZigZagBoi1/ScarlettPort`, the 7900 XTX line (via `Belobug/VIctory-Belobug-AMD`), `vitutu1/victory-perf`, and a little in `3cvil/M1LK`.
  - Relay/flight submission; a `GetWriteWatch(RESET)` journal with 4 KiB parts in 64 KiB pages; a GPU hash-compare pass; VRAM "card" twins sized to the DXGI budget.
  - Three-way merge landing on worker threads; `NtWriteVirtualMemory` copy-back (Vice-Tay: "1.2-1.9 s a frame" saved); thin list recording.
  - Opt-in in-place heaps, and victory-perf's 128 MiB inline readback ring.
- **Integrators and tuners:** `fxceless/victory-fork`, `LooperSalty/AnyXboxX`, `uiliannn/VItoriaBr`, `PastiiJay/klbf-lab`, M1LK, Belobug, `voidopcode/vilocity`.
  - They cherry-pick from 8-15 sibling forks and add per-GPU presets, thread-pool sizing, launchers, DLSS/FSR/FG, HUDs and profilers.
  - fxceless and klbf are hubs that many others fork. vilocity is the most complete integrator: cool_fox (a VIctory fork, about 49% of shared-file lines unchanged from the root) plus XCL as a second engine, an AppContainer sandbox and a PowerShell launcher.
- **Rebrands and thin wrappers** (screen verdicts): ruff-lab, flamingo, playablegames-peppa, XTP, kelvaroq, PercyScarlett, DanziLoader-Cpp (a language port), sixth-star, Kitty6.
  - Same crate set renamed or vendored; additions are launchers, overlays and presets. kelvaroq's headline "unified-memory layer" is explicitly unpublished.
- **Independent designs that run GTA VI code** (or an unnamed title that is very probably GTA VI): TuxBox, AnyBox, keylime, five-star-recomp, port-of-the-americas, palmetto, xcl, Holy-Interoperability, both OpenScarlett repos, G6Recomp (past entry, no frame) and g6shim.
  - Routes include Wine/Proton, on-disk relinking, an own D3D12-on-Vulkan device, zero-copy host import, layer-owned address windows and several shader translators.
  - All are behind the leading VIctory forks today; the nearest are five-star-recomp (4-6 fps claim) and xcl (about 5 fps claim).
- **Independent designs that do not run GTA VI:** AnyPS5 (PS5, generic), TomBox (Fortnite lobby), `omonkeyz/xbox-emulator` (a TomBox continuation covering 5 titles), ScarlettX (cannot load retail packages), XSXEmu (past CRT init, no GPU path), xvalkyrie (Xbox One first) and scarlett-layer.
  - Useful mainly as design alternatives; omonkeyz and xvalkyrie are the broadest multi-title layers.

## Where things stand

> **TL;DR:** All 30 deep-reviewed repos are listed below with their furthest milestone, claimed FPS and trust score. The leaders are VIctory-family forks near 20 fps (self-reported); independents are at about 5 fps or less.


| Repo | Family | Furthest milestone | Claimed FPS (unverified) | Trust |
|---|---|---|---|---|
| `Marvisak/VIctory` | victory | Prologue/in-world at about 1 fps (RX 6700 XT) | ~1 in world | 7.5 |
| `TaynanGT/Vice-Tay` | victory | In-world, leaderboard rank 1 | 21.1 median (30 min, Series S); 16-27 with FG at 4K | 6 |
| `fxceless/victory-fork` | victory | In-world, rank 2 | 12.6 (ranked tree, since replaced); ~15 at HEAD | 6 |
| `LooperSalty/AnyXboxX` | victory | In-world, rank 3 | ~24 median (14 min, 1080p output, 720p internal) | 6 |
| `PastiiJay/klbf-lab` | victory | In-world, rank 4 | 14.0 (beta-2 branch, not in repo); main ~5-7 | 4.5 |
| `Belobug/VIctory-Belobug-AMD` | victory | In-world, rank 5 | ~22 (needs off-by-default VICTORY_PORT_* settings) | 6 |
| `uiliannn/VItoriaBr` | victory | In-world, rank 7 | 4-6 on stream; README "22" from an unpublished build | 6.5 |
| `vitutu1/victory-perf` | victory | In-world, rank 8 | 9-14 at 0.5 render scale | 6 |
| `ZigZagBoi1/ScarlettPort` | victory | In-world, rank 9 | 7-8 (README says unmeasured on its card; maintainer's own 3.4) | 5 |
| `trustno1-coder/VIctory-NVIDIA` | victory | In-world | 20 (PortWatch "verified", no FG); 26-30 README | 5 |
| `3cvil/M1LK` | victory | In-world (claim) | ~4.5 (Series S, RTX 4060 Laptop, a third of draws skipped) | 6 |
| `gookie-dev/g6shim` | victory | Account picker | ~12 to the account picker | 7 |
| `ethan00013/keylime` | independent | In-world, black/incorrect | 0.5-2 (handoff: world black/incorrect) | 6.5 |
| `Dark3581/AnyBox` | independent | In-world | 3-4 (title unnamed) | 7 |
| `brcly/TuxBox` | independent | In-world | 10-17 s per frame | 7 |
| `californiaAlmonds/OpenScarlett` | independent | Past entry | menus/video only | 5.5 |
| `daeken/XSXEmu` | independent | Past entry | none (past CRT init) | 7 |
| `drycheetah84/TomBox` | independent | Menu (another title) | Fortnite lobby; GTA VI not run | 6 |
| `Freminet/ScarlettX` | independent | Playable (other titles) | small titles only | 6 |
| `boykopovar/AnyPS5` | ps5 | In-world (other titles) | none for GTA VI | 6.25 |
| `sammwyy/xvalkyrie` | independent | Playable (Xbox One indies) | none for GTA VI; 15 of 52 titles playable (2 of 8 Series), self-reported | 6 |
| `Steinkoloss/port-of-the-americas` | independent | Loading screens, black world | loading screens; world loads but draws black; GPU fault ~44 s | 6 |
| `omonkeyz/xbox-emulator` | independent | Playable (other titles) | GTA VI not run; Trackmania ~60 fps in training, Terraria 60 | 6.5 |
| `xcl-dev/xcl` | independent | In-world (unnamed title) | ~5 fps world, unnamed title; "60% of the way to playable" | 6.5 |
| `mewiof/Holy-Interoperability` | independent | Menus/intro on an unnamed title | unnamed reference title: 30 fps in menus/intro, loading ends after minutes | 7.75 |
| `luizwidmer/palmetto` | independent | Frame loop, black presented frame | draws and presents execute; presented frame uniformly black; no menu | 7 |
| `OpenCommunityEdition/OpenScarlett` | independent | Pre-menu on an unnamed title | unnamed newer game: start screen and 4K intro, pre-menu; Minecraft Preview ~60 | 8 |
| `Kajcsi/G6Recomp` | independent | Past entry, no frame | past entry, no frame | 8.5 |
| `ThatRecompDev/five-star-recomp` | independent | In-world (claim) | 4-6 fps in the world on an RTX 4090 (170-260 ms frames); "does not run yet" | 8 |
| `voidopcode/vilocity` | victory | In-world (claim) | README 25-33 fps (RTX 5080), own status block 13.1 fps | 6.5 |
| `Archivist-Atlas/gta-vi-astral` | victory | menu |  | n/a |
| `edupode/anyxboxseries` | independent | none |  | n/a |
| `holdmysocks/SixNG` | independent | none |  | n/a |
| `ihaterockstargames/sixth-star` | victory | playable (claim) |  | n/a |
| `Hylanderry/DedSec` | independent | none |  | n/a |
| `jadeowaowa/scarlett-layer` | independent | in-world (Terraria) |  | n/a |
| `kitty-core/Kitty6` | victory | playable (claim) |  | n/a |
| `LoverCatys/ruff-lab` | victory | playable (claim) |  | n/a |
| `ljm-233/Xbgtasix` | independent | past entry |  | n/a |
| `MiamiGame/XTP` | victory | in-world |  | n/a |
| `Peppacodes/playablegames-peppa` | victory | playable (claim) |  | n/a |
| `ProhorovIlja/NativeX-Runtime` | independent | none |  | n/a |
| `realblastex/flamingo` | victory | playable (claim) |  | n/a |
| `R0Y00/Xbox2Windows` | independent | past entry |  | n/a |
| `rpatty-dev/PercyScarlett` | victory | in-world |  | n/a |
| `rpatty-dev/PercyStar` | independent | none |  | n/a |
| `SSTGxf/ScarlettCompat` | independent | past entry |  | n/a |
| `TheoBIET/OpenVI` | independent | none |  | n/a |
| `anrq0/SeriesX-Emulator` | independent | none |  | n/a |
| `mkr2tl/xenstride-public` | independent | menu |  | n/a |
| `JamesCicada/GTAVI-Recomp` | ps5 | none |  | n/a |
| `Veria70/DanziLoader-Cpp` | victory | playable (claim) |  | n/a |
| `meetox80/6stars` | independent | in-world (own renderer) |  | n/a |
| `nineforge0/forge9` | independent | none |  | n/a |
| `p-portela/SCARAB` | independent | past entry |  | n/a |
| `stellarr-studio/kelvaroq` | victory | in-world |  | n/a |
| `Zettrox/ztrx` | victory |  |  | n/a |


FPS is the figure the repo or tracker claims, always unverified. The first 10 repos are the VIctory family, the next 10 the first batch of independents, the last 10 the second batch. Wider per-repo detail (technique, memory model, GPU path, shader path, real delta and trust reasons) is on the cards below and in `data/repos.json`.


### VIctory family

#### `Marvisak/VIctory`

- **Technique:** Native in-process, in-process loader, HLE
- **Memory model:** L0 sysmem buffer copies; CPU-detiled VRAM textures; 64 KiB guards + VEH; sync wait per submission; diff copy-back
- **GPU path:** D3D12.X on host D3D12, one direct queue
- **Shader path:** GFX10 to DXIL (own bitcode writer)
- **Furthest milestone:** Prologue/in-world at about 1 fps (RX 6700 XT)
- **Claimed FPS:** ~1 in world (self-reported, unverified)
- **Real delta:** Baseline
- **Trust:** 7.5 (Source only, pinned toolchain, locked deps, read-only CI, honest status, loopback-only title networking; deductions for no history, unreviewed hook, unlicensed BCPack blob)
- **Status:** active
- **Reviewed commit:** 63bcca43c6a0
- **Notes:** Root of the family; reference architecture. Rust, ~124k LOC.

#### `TaynanGT/Vice-Tay`

- **Technique:** Same, plus heavy build-specific load-time patches
- **Memory model:** GetWriteWatch primary; VRAM carded copies with GPU before-twin compare; relay flights on by default; NtWriteVirtualMemory copy-back; WRITE_SKIP
- **GPU path:** Same, plus thin recording on workers; wave64 paired lanes; BVH memory; DLSS/FSR/FG
- **Shader path:** Same, extended
- **Furthest milestone:** In-world, leaderboard rank 1
- **Claimed FPS:** 21.1 median (30 min, Series S); 16-27 with FG at 4K (self-reported, unverified)
- **Real delta:** Substantive: victory-gpu 35k to 121k LOC; mechanisms explain a large multiple over root
- **Trust:** 6 (Open GPL, no outbound network; donation solicitation, parent taken down, high AI churn)
- **Status:** active
- **Reviewed commit:** fe7c6e52198f
- **Notes:** Leaderboard rank 1.

#### `fxceless/victory-fork`

- **Technique:** Same
- **Memory model:** Inherited from VIctory-NVIDIA; BVH builder on; opt-in in-place and BAR paths off
- **GPU path:** Same
- **Shader path:** Same plus water-tile byte patch
- **Furthest milestone:** In-world, rank 2
- **Claimed FPS:** 12.6 (ranked tree, since replaced); ~15 at HEAD (self-reported, unverified)
- **Real delta:** Tuning: HEAD is a reset onto VIctory-NVIDIA 959dcaf plus two defaults and a 164-line patch
- **Trust:** 6 (Pinned and locked; Streamline fetcher without hash run with ExecutionPolicy Bypass; README points at another repo's unsigned exe)
- **Status:** active
- **Reviewed commit:** 368967f8fea2
- **Notes:** Hub that many others fork. Whole-tree reset replaced the ranked tree.

#### `LooperSalty/AnyXboxX`

- **Technique:** Wrapper CLI/egui launcher over vendored Vice-Tay
- **Memory model:** Unchanged from Vice-Tay; opt-in lazy readback and GPU detile (ported)
- **GPU path:** Vice-Tay engine
- **Shader path:** Vice-Tay
- **Furthest milestone:** In-world, rank 3
- **Claimed FPS:** ~24 median (14 min, 1080p output, 720p internal) (self-reported, unverified)
- **Real delta:** Tuning: Vice-Tay base + 4070 preset + thread pools + resolution; ~28.9k diff lines of glue
- **Trust:** 6 (Excellent per-commit provenance; hand-built prebuilt launcher, committed demo PE, NVIDIA driver-profile write)
- **Status:** active
- **Reviewed commit:** 66b92fbe48c8

#### `PastiiJay/klbf-lab`

- **Technique:** Same; diagnostics-only upscaler patches
- **Memory model:** Write-watch journal + guards; VRAM twins for >=16 MiB; opt-in in-place; sync waits
- **GPU path:** Same
- **Shader path:** Same
- **Furthest milestone:** In-world, rank 4
- **Claimed FPS:** 14.0 (beta-2 branch, not in repo); main ~5-7 (self-reported, unverified)
- **Real delta:** Substantive vs root but mostly integrated; shipped binaries come from branches not in the catalog
- **Trust:** 4.5 (Users run unsigned, non-reproducible binaries and a self-updating PowerShell launcher built from branches not in the repo; curl|bash install; fake-fix malware campaigns target its users)
- **Status:** quarantined
- **Notes:** Read only through guarded tools with a 64 KB per-file cut-off.

#### `Belobug/VIctory-Belobug-AMD`

- **Technique:** Same; byte-checked patches
- **Memory model:** Guards/write-watch; dword landing beside guards; opt-in port 1 in-place heap over the 185 MB graphics reservation
- **GPU path:** Thin lists on 8 threads; async ordered lane
- **Shader path:** Same; raw-byte CBVs
- **Furthest milestone:** In-world, rank 5
- **Claimed FPS:** ~22 (needs off-by-default VICTORY_PORT_* settings) (self-reported, unverified)
- **Real delta:** Substantive vs root, but nearly all from fxceless and the 7900 XTX fork; own work: 3 commits + 21 bulk PR merges
- **Trust:** 6 (Clean capabilities; borrowed README, ToS takedown, bulk merges)
- **Status:** taken-down
- **Reviewed commit:** 4eb6cfdf9e61
- **Notes:** Removed by GitHub for ToS violations on 27 Nov (confirmed by PortWatch); analysed from the local mirror.

#### `uiliannn/VItoriaBr`

- **Technique:** Same
- **Memory model:** Inherited relay/cards/in-place/copy-queue enabled by a 17-variable env preset
- **GPU path:** Same
- **Shader path:** NVIDIA-targeted translator fixes
- **Furthest milestone:** In-world, rank 7
- **Claimed FPS:** 4-6 on stream; README "22" from an unpublished build (self-reported, unverified)
- **Real delta:** Tuning: root + old fxceless + cherry-picks; several README technical claims contradict the code
- **Trust:** 6.5 (Clean capability surface; README contradicts code and carries tracker-addressed text)
- **Status:** active
- **Reviewed commit:** 15779f8197fe

#### `vitutu1/victory-perf`

- **Technique:** Same; build-specific patches (watchdog, render scale, heaps)
- **Memory model:** VRAM twins >=256 KiB; CARD_COMPARE into a 128 MiB L0 inline readback ring; opt-in ReBAR (off in profile)
- **GPU path:** Same; indirect merge; barrier merging
- **Shader path:** Same; lighting stand-ins
- **Furthest milestone:** In-world, rank 8
- **Claimed FPS:** 9-14 at 0.5 render scale (self-reported, unverified)
- **Real delta:** Substantive: readback ring is original; much ported from ScarlettPort, DexNom, Belobug
- **Trust:** 6 (Source only; upstream gone; licence misstatement about XCL code)
- **Status:** upstream-gone
- **Reviewed commit:** 3bc793725bbe
- **Notes:** Archive holds a mirror.

#### `ZigZagBoi1/ScarlettPort`

- **Technique:** Same, renamed to scarlett-*; plus vendored XCL runtime
- **Memory model:** Shadow copies; three-way merge on landing threads; WC_NO_BACK; opt-in in-place
- **GPU path:** THIN recording; card steps; relay
- **Shader path:** Same; XCL path is RDNA2 to HLSL to DXC
- **Furthest milestone:** In-world, rank 9
- **Claimed FPS:** 7-8 (README says unmeasured on its card; maintainer's own 3.4) (self-reported, unverified)
- **Real delta:** Substantive: ~156k diff lines, 99 new engine files; same architecture
- **Trust:** 5 (Unsigned mods DLL autoload, same-origin self-updater, vendored XCL with network on by default, licence conflicts)
- **Status:** active
- **Reviewed commit:** dde2cf1a08c6

#### `trustno1-coder/VIctory-NVIDIA`

- **Technique:** Same; ~6k LOC of build-specific title patching
- **Memory model:** GetWriteWatch(RESET) journal; CARD_COMPARE; budget-sized VRAM twins; relay; three-way merge
- **GPU path:** Same; NVIDIA descriptor pool rework; DLSS-G 2x-6x
- **Shader path:** Same
- **Furthest milestone:** In-world
- **Claimed FPS:** 20 (PortWatch "verified", no FG); 26-30 README (self-reported, unverified)
- **Real delta:** Substantive: memory bridge redesigned (35k to 180k LOC in victory-gpu); some fps from skipped passes
- **Trust:** 5 (Unsigned mods autoload, third-party DirectX-hooking DLL, unpinned Authenticode check, unsigned exe, bulk PR merges)
- **Status:** active
- **Reviewed commit:** 41adb55167fa

#### `3cvil/M1LK`

- **Technique:** Same; build-specific patches
- **Memory model:** Big buffers in VRAM by default + staging + GPU compare; GetWriteWatch journal; opt-in ReBAR windows; opt-in in-place heaps over a second section view; sync waits
- **GPU path:** Same
- **Shader path:** Same; DXIL optimiser
- **Furthest milestone:** In-world (claim)
- **Claimed FPS:** ~4.5 (Series S, RTX 4060 Laptop, a third of draws skipped) (self-reported, unverified)
- **Real delta:** Substantive vs root (placement); own work is tuning; in-place heaps gave no measured gain
- **Trust:** 6 (Transparent logs; solicits Claude API keys by DM; AI agent with write access in CI)
- **Status:** active
- **Reviewed commit:** 3a3d905c63e2
- **Notes:** Screen lineage: VIctory (DexNom).

#### `gookie-dev/g6shim`

- **Technique:** C++ port of VIctory; title runs as a real EXE under the Windows loader with same-named DLLs and a relinked import table
- **Memory model:** Same as root (L0 copies, 64 KiB write-watch/guards, sync wait) minus the page table and bindless refresh
- **GPU path:** host D3D12
- **Shader path:** GFX10 to DXIL (C++ port)
- **Furthest milestone:** Account picker
- **Claimed FPS:** ~12 to the account picker (self-reported, unverified)
- **Real delta:** Port, not a fork; behind root's milestone
- **Trust:** 7 (Source only, hash-pinned build downloads; provenance hidden by policy (ported source must not be named))
- **Status:** active
- **Reviewed commit:** 489fd5c08453
- **Notes:** Reclassified from independent to VIctory port after code reading.

#### `voidopcode/vilocity`

- **Technique:** Aggregate: native engine = cool_fox (VIctory fork); compat engine = XCL; AppContainer sandbox on the native path
- **Memory model:** Native: VIctory relay + VRAM cards + GPU compare + threaded landing (in-place heaps off); compat: XCL aperture
- **GPU path:** Host D3D12 (native one direct queue)
- **Shader path:** GFX10 to DXIL (native); HLSL/DXIL (compat)
- **Furthest milestone:** In-world (claim)
- **Claimed FPS:** README 25-33 fps (RTX 5080), own status block 13.1 fps (self-reported, unverified)
- **Real delta:** Not independent; best integrator and best default sandbox; GPL-2.0-only + GPL-3 mix, non-redistributable
- **Trust:** 6.5 (AppContainer + job object by default on the native path, hash-pinned and Authenticode-checked downloads; deductions: unsigned self-update (git pull + cargo build), admin ACL edit never reverted, unsandboxed compat engine with network on, non-redistributable licence mix, contradictory fps claims)
- **Status:** active
- **Reviewed commit:** 03db4acd3ffa
- **Notes:** Filed as independent by the screen; code reading showed a VIctory (cool_fox) + XCL aggregate under fresh history.

#### `Archivist-Atlas/gta-vi-astral`

- **Technique:** VIctory clone in Go
- **Furthest milestone:** menu
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** 60c54c45b225
- **Notes:** Screen only. Target: Series. Promise 2/5; evidence: weak.

#### `ihaterockstargames/sixth-star`

- **Technique:** VIctory (fxceless, KLBF)
- **Furthest milestone:** playable (claim)
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** c4da65373df5
- **Notes:** Screen only. Target: Series. Promise 2/5; evidence: weak.

#### `kitty-core/Kitty6`

- **Technique:** VIctory (foxhound)
- **Furthest milestone:** playable (claim)
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** a3d1818ac063
- **Notes:** Screen only. Target: unclear. Promise 3/5; evidence: weak.

#### `LoverCatys/ruff-lab`

- **Technique:** VIctory (klbf)
- **Furthest milestone:** playable (claim)
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** 92c5eb20aff1
- **Notes:** Screen only. Target: Series. Promise 1/5; evidence: weak.

#### `MiamiGame/XTP`

- **Technique:** VIctory
- **Furthest milestone:** in-world
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** e2298b006822
- **Notes:** Screen only. Target: Series. Promise 2/5; evidence: strong.

#### `Peppacodes/playablegames-peppa`

- **Technique:** VIctory (fxceless, 7900 XTX)
- **Furthest milestone:** playable (claim)
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** 14d8e9dafddb
- **Notes:** Screen only. Target: Series. Promise 3/5; evidence: weak.

#### `realblastex/flamingo`

- **Technique:** VIctory (fxceless)
- **Furthest milestone:** playable (claim)
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** a2e0de8f2964
- **Notes:** Screen only. Target: Series. Promise 2/5; evidence: weak.

#### `rpatty-dev/PercyScarlett`

- **Technique:** Vendored VIctory (fxceless, ScarlettPort)
- **Furthest milestone:** in-world
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** 0c7868b90e22
- **Notes:** Screen only. Target: Series. Promise 2/5; evidence: weak.

#### `Veria70/DanziLoader-Cpp`

- **Technique:** VIctory (victory-perf) C++ port
- **Furthest milestone:** playable (claim)
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** 993fd7b3814a
- **Notes:** Screen only. Target: Series. Promise 2/5; evidence: weak.

#### `stellarr-studio/kelvaroq`

- **Technique:** Patch series over fxceless
- **Furthest milestone:** in-world
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** 6fdf85a5f99d
- **Notes:** Screen only. Target: Series. Promise 2/5; evidence: weak.

#### `Zettrox/ztrx`

- **Trust:** n/a
- **Status:** taken-down
- **Notes:** Leaderboard rank 6. Taken down with no local mirror; not analysed. Its only trace in the corpus is a mention in another report's takedown list.

### Independent lineages

#### `ethan00013/keylime`

- **Technique:** Independent C++20 native HLE (VIctory knowledge)
- **Memory model:** Zero-copy host import of all title RAM via VK_EXT_external_memory_host; sparse 512 GiB flat view (or 2-level page table); textures copied, never written back
- **GPU path:** D3D12.X on Vulkan 1.3; async timeline semaphores
- **Shader path:** GFX10 to SPIR-V direct
- **Furthest milestone:** In-world, black/incorrect
- **Claimed FPS:** 0.5-2 (handoff: world black/incorrect) (self-reported, unverified)
- **Real delta:** Independent: removes buffer copy protocol; ALU-bound by translator bloat
- **Trust:** 6.5 (Candid docs, no runtime network code; provenance concerns about the console files used; game gets real network DLLs)
- **Status:** active
- **Reviewed commit:** 40215ae6f49c

#### `Dark3581/AnyBox`

- **Technique:** Static on-disk relink of the GDK exe to ab_*.dll shims; C++
- **Memory model:** Zero-copy host import + 2-level GPU MMU injected into SPIR-V; optional ReBAR VRAM promotion of GPU-written pages (off)
- **GPU path:** D3D12.X on Vulkan 1.3, one queue
- **Shader path:** External translator (absent) + SPIR-V patching
- **Furthest milestone:** In-world
- **Claimed FPS:** 3-4 (title unnamed) (self-reported, unverified)
- **Real delta:** Independent; closer to the structural floor; PCIe-bound
- **Trust:** 7 (Original code, no binaries or network; reproducibility depends on an absent external translator)
- **Status:** active
- **Reviewed commit:** f8b7f301cf29

#### `brcly/TuxBox`

- **Technique:** Wine/Proton-style: Wine PE loader + Rust replacement DLLs
- **Memory model:** Zero-copy host-pointer D3D12 heap import (pooled import); mirror fallback when imports do not alias; textures CPU-coherent per batch
- **GPU path:** D3D12 on vkd3d-proton
- **Shader path:** RDNA2 to HLSL to DXC
- **Furthest milestone:** In-world
- **Claimed FPS:** 10-17 s per frame (self-reported, unverified)
- **Real delta:** Independent; most rigorous run receipts; ~10x slower than root
- **Trust:** 7 (Apache-2.0, hashed run receipts, no downloader/updater, Nix-pinned Proton, title forced offline in a network namespace; deductions for in-process patching and unread env/agent files)
- **Status:** active
- **Reviewed commit:** e5d2e9131b0e
- **Notes:** Screen lineage: independent (TomBox emitter).

#### `californiaAlmonds/OpenScarlett`

- **Technique:** Out-of-process: CREATE_SUSPENDED + remote IAT rewrite + APC-injected hook DLL; ~33 shim DLLs
- **Memory model:** Write-watch or FNV hashing of every unified resource per submit; whole-region readback
- **GPU path:** D3D12 or Vulkan via vtable proxies (half the slots no-ops)
- **Shader path:** RDNA2 to IR to HLSL to DXC (and SPIR-V)
- **Furthest milestone:** Past entry
- **Claimed FPS:** menus/video only (self-reported, unverified)
- **Real delta:** Independent; depends on build-specific patches and a fault-swallowing handler
- **Trust:** 5.5 (APC DLL injection, build-specific patching, fault-swallowing VEH, same-origin self-updater, hard-coded drive paths and a shader-cache poisoning path)
- **Status:** active
- **Reviewed commit:** 48a98fcd31a9
- **Notes:** Unrelated to OpenCommunityEdition/OpenScarlett despite the shared name. Trust adjusted 5.0 to 5.5 in adjudication.

#### `daeken/XSXEmu`

- **Technique:** In-process Rust PE loader in a Rosetta-translated x86-64 Mach-O; GS/TEB swap
- **Memory model:** Anonymous Mach memory; planned Mach-alias to Metal no-copy buffers (probe only)
- **GPU path:** none in runtime
- **Shader path:** GFX10 to MSL (offline tool)
- **Furthest milestone:** Past entry
- **Claimed FPS:** none (past CRT init) (self-reported, unverified)
- **Real delta:** Independent; macOS-only
- **Trust:** 7 (Named author, MIT, no network or binaries; guest unsandboxed and C:\ maps to host / in the standard lane)
- **Status:** active
- **Reviewed commit:** 681b72e4c1e8

#### `drycheetah84/TomBox`

- **Technique:** OS loader runs the EXE; same-named compat DLLs; vtable remap over real PC D3D12 objects
- **Memory model:** Not emulated: buffers are native PC resources; placed 2D textures hash-polled and CPU-detiled; no copy-back
- **GPU path:** real PC D3D12
- **Shader path:** RDNA2 to HLSL to DXC (sync in PSO creation)
- **Furthest milestone:** Menu (another title)
- **Claimed FPS:** Fortnite lobby; GTA VI not run (self-reported, unverified)
- **Real delta:** Independent; works only for PC-shaped engines
- **Trust:** 6 (Low code risk; provenance concerns about the console files used, committed third-party shader blobs, unsigned prebuilt DLLs, third-party private backend default)
- **Status:** active
- **Reviewed commit:** 4f66ea98423e

#### `Freminet/ScarlettX`

- **Technique:** In-process mapper + DLL substitution, C++
- **Memory model:** Not emulated: host committed resources; per-frame write-watch texture uploads
- **GPU path:** real PC D3D12
- **Shader path:** Passthrough (no ISA translation)
- **Furthest milestone:** Playable (other titles)
- **Claimed FPS:** small titles only (self-reported, unverified)
- **Real delta:** Independent; cannot load retail packages
- **Trust:** 6 (Low capability surface; no LICENSE file, temp-folder DLL load)
- **Status:** active
- **Reviewed commit:** 01c642cf62a6

#### `sammwyy/xvalkyrie`

- **Technique:** In-process own PE mapper + HLE, C++20 ~77k LOC; Xbox One (D3D11.X) first, Series second
- **Memory model:** 16 GiB section; copies buffers into a 256 MiB upload ring per submit; write-guarded whole-texture re-upload; descriptor shadow below 4 GiB; conditional zero-copy aliasing (credited to xcl/XSXEmu)
- **GPU path:** Host D3D11/D3D12 (console-vtable proxies), optional DXVK/vkd3d-proton
- **Shader path:** RDNA to HLSL (one lane per invocation) then DXC; direct SPIR-V for compute only
- **Furthest milestone:** Playable (Xbox One indies)
- **Claimed FPS:** none for GTA VI; 15 of 52 titles playable (2 of 8 Series), self-reported (self-reported, unverified)
- **Real delta:** Independent in descent; ports VIctory BCPack and texture code; GPU-to-CPU copy-back not found
- **Trust:** 6 (Clean, hash-pinned build fetches, allowlisted host imports, honest README; deductions: unauthenticated self-updater with an elevated copy from a temp folder, launch-time GitHub requests, open-import mode, unreviewed githooks, AI-tempo volume)
- **Status:** active
- **Reviewed commit:** 1e5930549255

#### `Steinkoloss/port-of-the-americas`

- **Technique:** Wine/Proton DLL replacement (C++) plus a native Linux unixlib; Linux only
- **Memory model:** Zero-copy: memfd to udmabuf slabs mmap'd at title VAs and sparse-bound into one 256 GiB VkBuffer; textures copied (CPU detile, 64 B per 64 KiB hash); 12.2 GiB pinned; no submit waits
- **GPU path:** Patched vkd3d-proton on RADV
- **Shader path:** Offline Leonida RDNA2 to SPIR-V (not in repo) swapped by hash; optional VIctory DXIL for compute
- **Furthest milestone:** Loading screens, black world
- **Claimed FPS:** loading screens; world loads but draws black; GPU fault ~44 s (self-reported, unverified)
- **Real delta:** Independent; flat heap_base + VA addressing; cannot be reproduced without Leonida output
- **Trust:** 6 (No network code or updater; deductions: unixlib using Wine-private layouts, 12.2 GiB pinned memory and a documented desktop crash, scripts defaulting to ~/.wine and installing a systemd user slice, a committed ELF, a rewritten and anonymised public history, a DMCA-noticed shader dependency not in the repo)
- **Status:** active
- **Reviewed commit:** 0f3be36aaefe
- **Notes:** The screen says the repo was later taken down; the staged copy cannot confirm that.

#### `omonkeyz/xbox-emulator`

- **Technique:** Real Windows loader + ~100 Rust cdylib stand-ins; also hosts real console OS DLLs in-process
- **Memory model:** L0 shadow heap: GetWriteWatch merge-down, full memcmp merge-up, GPU queue waits on copy-back fence; opt-in zero-copy; VRAM migration default on; hash-scanned textures (96 MiB + 8 MiB, 4 ms)
- **GPU path:** Host D3D12
- **Shader path:** RDNA2/gfx7 to HLSL to DXC
- **Furthest milestone:** Playable (other titles)
- **Claimed FPS:** GTA VI not run; Trackmania ~60 fps in training, Terraria 60 (self-reported, unverified)
- **Real delta:** Not independent (TomBox continuation); broadest multi-title layer; 440k LOC in ~10 days
- **Trust:** 6.5 (Deny-all network hooks, SHA-pinned CI, no binaries; deductions: executes Microsoft console DLLs (provenance concerns), relicensed an unlicensed base, filtered mirror of a private tree, 440k AI-assisted LOC, a network-allow environment switch and a plantable config)
- **Status:** active
- **Reviewed commit:** a618736df799

#### `xcl-dev/xcl`

- **Technique:** Custom PE loader, HLE; adopts real D3D12 driver objects (vtable swap + guard thunks)
- **Memory model:** 4 GiB-windowed UMA aperture: sparse VRAM windows (write-watch, 64-byte chunk hash-diff uploads, async) plus a small zero-copy coherent window; NVIDIA re-homing
- **GPU path:** Host D3D12
- **Shader path:** RDNA2 to HLSL to DXC; direct DXIL since 2026-11-24
- **Furthest milestone:** In-world (unnamed title)
- **Claimed FPS:** ~5 fps world, unnamed title; "60% of the way to playable" (self-reported, unverified)
- **Real delta:** Independent upstream of the family's console_insn decoder; generic multi-title; title networking on by default
- **Trust:** 6.5 (No networking or updater in the layer, no binaries, all scanner hits false positives; deductions: title networking on by default (21.5 MB minidump upload recorded), roughly one PR merged a minute on a 10-day-old agent-written codebase, a merge-check feed any account can post to, licence churn, weakened ASLR and RWX arenas)
- **Status:** quarantined
- **Notes:** Read only through guarded tools; largest source files read in part.

#### `mewiof/Holy-Interoperability`

- **Technique:** Out-of-process: suspended child, Low-IL + job object, in-memory import-directory takeover; C++20 ~38k LOC, no third-party code, MIT
- **Memory model:** Zero-copy buffers (OpenExistingHeapFromAddress[1], 2 MiB blocks) + software 2-level page table; textures VRAM copies (write-watch + guard); async submit; opt-in VRAM page cache
- **GPU path:** Host D3D12
- **Shader path:** RDNA2 to DXBC SM 5.1 directly, one lane per thread (about 73x bytecode bloat)
- **Furthest milestone:** Menus/intro on an unnamed title
- **Claimed FPS:** unnamed reference title: 30 fps in menus/intro, loading ends after minutes (self-reported, unverified)
- **Real delta:** Independent, no VIctory code; measured uncached PCIe about 20x slower
- **Trust:** 7.75 (Zero third-party dependencies, no network code, Low-IL token + job object by default, hygiene gate; deductions: offline mode bypassable, Low IL does not stop reads, a cross-process write into its own suspended child, two unseen agent files)
- **Status:** active
- **Reviewed commit:** 9eca5bc5af03

#### `luizwidmer/palmetto`

- **Technique:** Own PE mapper; own D3D12-on-Vulkan device behind an Xbox-ABI proxy (C++ ~130k + Python ~182k)
- **Memory model:** One <= 4 GiB BDA arena VkBuffer, 32-bit VAs; per-draw page pulls (copy per use); 38 MiB descriptor mirror compare (3.4-4.4 ms); no write signal on by default; ticketed async submit
- **GPU path:** Own Vulkan backend
- **Shader path:** Offline RDNA2 to SPIR-V (Python, one invocation per lane)
- **Furthest milestone:** Frame loop, black presented frame
- **Claimed FPS:** draws and presents execute; presented frame uniformly black; no menu (self-reported, unverified)
- **Real delta:** Independent of VIctory (reads it only); shares ancestry with the Leonida tree; 32-bit arena is a hard cap
- **Trust:** 7 (Offline WinHTTP shim, loopback-only servers with DNS-rebinding defence, hash-pinned consent-gated installer; deductions: no host-import allowlist, a git submodule and a scene-repo dependency fetched at build, a persistent user env var, unseen agent file, AI-team volume)
- **Status:** active
- **Reviewed commit:** 026035cd9272

#### `OpenCommunityEdition/OpenScarlett`

- **Technique:** OS loader runs the exe; same-named replacement DLLs; IAT patch from DllMain; C++20 ~34k LOC, AGPL
- **Memory model:** Zero-copy import of GPU-visible allocations; GPU-upload (ReBAR) or sysmem for DEFAULT buffers (<= 1 MiB on Win10 dGPU); textures hash-rechecked (8 MB/submit), 16 MB upload budget; async
- **GPU path:** Host D3D12 / patched vkd3d-proton
- **Shader path:** GFX10 to HLSL (switch(pc) dispatcher) to DXC
- **Furthest milestone:** Pre-menu on an unnamed title
- **Claimed FPS:** unnamed newer game: start screen and 4K intro, pre-menu; Minecraft Preview ~60 (self-reported, unverified)
- **Real delta:** Independent (not a fork of californiaAlmonds/OpenScarlett); generic by policy
- **Trust:** 8 (No network code, hash-pinned fetches, no binaries, SPDX and provenance log; deductions: IAT-only offline block, world-writable public-folder saves, unseen agent file, bare-name DLL loads, vkd3d-proton cloned by tag)
- **Status:** active
- **Reviewed commit:** e043ba44c9b8

#### `Kajcsi/G6Recomp`

- **Technique:** Custom PE loader (TLS donor DLLs, cpuid/xgetbv masking); native + HLE; x64 recompiler frozen as fallback
- **Memory model:** CPU side only: MemoryTracker (placeholders, sections, 64 KiB views, graphics page bits); no GPU link yet
- **GPU path:** Device/queue/list proxies stop at slot 133; no frame
- **Shader path:** Decoder + census + pipeline-cache analysis; no backend
- **Furthest milestone:** Past entry, no frame
- **Claimed FPS:** past entry, no frame (self-reported, unverified)
- **Real delta:** Independent; best engineering hygiene (every Windows behaviour measured); all GPU work still ahead
- **Trust:** 8.5 (Offline by construction (networking DLLs never forwarded), process spawning stubbed, no prebuilt binaries, every relied-on Windows behaviour measured on original fixtures, pre-commit clean-room check; deductions: agent file and submodule list stripped and unseen, a mutable CI action tag, private run logs)
- **Status:** active
- **Reviewed commit:** 82ccaa5d4b3f
- **Notes:** x64recomp: 438,049 functions discovered, 3,403 jump tables resolved, 184 indirect jumps unresolved; frozen in 2026-11.

#### `ThatRecompDev/five-star-recomp`

- **Technique:** Custom C# loader (~230k LOC) at the preferred base; native + HLE; CPU not recompiled (the name refers to shaders)
- **Memory model:** Zero-copy: section views opened as heaps (1 GiB windows), placed buffers, 2-level address map over a 47-bit space; textures write-guarded copies; async, 2 presents of lag
- **GPU path:** Host D3D12, several queues
- **Shader path:** RDNA to HLSL + own DXIL backend ("5 to 20 times faster than dxc")
- **Furthest milestone:** In-world (claim)
- **Claimed FPS:** 4-6 fps in the world on an RTX 4090 (170-260 ms frames); "does not run yet" (self-reported, unverified)
- **Real delta:** Independent (~2% ported VIctory-family code); measured 25-280x uncached-read tax; non-local budget ceiling
- **Trust:** 8 (No updater or downloader, network sealed in-process, helper processes in job objects, W^X code heap, log redaction; deductions: unsandboxed by design, SAST saw 60% of files, 47 unseen test blobs, NuGet native binaries, developer-mode advice)
- **Status:** active
- **Reviewed commit:** c005f5115454

#### `edupode/anyxboxseries`

- **Technique:** Vendors VIctory + Xbox2Windows
- **Furthest milestone:** none
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** 9ca2d05329fe
- **Notes:** Screen only. Target: unclear. Promise 1/5; evidence: strong.

#### `holdmysocks/SixNG`

- **Technique:** Independent asset tool
- **Furthest milestone:** none
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** f27f3e48d151
- **Notes:** Screen only. Target: Series. Promise 1/5; evidence: strong.

#### `Hylanderry/DedSec`

- **Technique:** Independent
- **Furthest milestone:** none
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** c44b38ca0207
- **Notes:** Screen only. Target: Series. Promise 2/5; evidence: weak.

#### `jadeowaowa/scarlett-layer`

- **Technique:** Independent
- **Furthest milestone:** in-world (Terraria)
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** 0e436b3e1c65
- **Notes:** Screen only. Target: Series. Promise 2/5; evidence: weak.

#### `ljm-233/Xbgtasix`

- **Technique:** Independent
- **Furthest milestone:** past entry
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** 456ad621a16d
- **Notes:** Screen only. Target: Series. Promise 3/5; evidence: weak.

#### `ProhorovIlja/NativeX-Runtime`

- **Technique:** Independent scaffold
- **Furthest milestone:** none
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** b3087ce0ab19
- **Notes:** Screen only. Target: Series. Promise 1/5; evidence: weak.

#### `R0Y00/Xbox2Windows`

- **Technique:** Independent static recompiler
- **Furthest milestone:** past entry
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** 44a3ad5aa9c6
- **Notes:** Screen only. Target: Series. Promise 3/5; evidence: weak.

#### `rpatty-dev/PercyStar`

- **Technique:** Independent asset tool
- **Furthest milestone:** none
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** 39b6085fdc65
- **Notes:** Screen only. Target: Series. Promise 1/5; evidence: strong.

#### `SSTGxf/ScarlettCompat`

- **Technique:** Independent
- **Furthest milestone:** past entry
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** b3524e6882e5
- **Notes:** Screen only. Target: Series. Promise 3/5; evidence: strong.

#### `TheoBIET/OpenVI`

- **Technique:** Independent asset tool
- **Furthest milestone:** none
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** c31a85494d50
- **Notes:** Screen only. Target: unclear. Promise 0/5; evidence: strong.

#### `anrq0/SeriesX-Emulator`

- **Technique:** Independent interpreter
- **Furthest milestone:** none
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** b39a8ea05397
- **Notes:** Screen only. Target: Series. Promise 1/5; evidence: weak.

#### `mkr2tl/xenstride-public`

- **Technique:** Vendors XCL; v0.4 forks fxceless (not in repo)
- **Furthest milestone:** menu
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** 5f45ae2a73b2
- **Notes:** Screen only. Target: Series. Promise 2/5; evidence: weak.

#### `meetox80/6stars`

- **Technique:** Independent re-implementation renderer
- **Furthest milestone:** in-world (own renderer)
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** 480d9a4d00ed
- **Notes:** Screen only. Target: unclear. Promise 3/5; evidence: weak.

#### `nineforge0/forge9`

- **Technique:** Independent asset/shader tool
- **Furthest milestone:** none
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** 4381033b41de
- **Notes:** Screen only. Target: Series. Promise 2/5; evidence: strong.

#### `p-portela/SCARAB`

- **Technique:** Independent (VIctory reference)
- **Furthest milestone:** past entry
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** 00bf9cea9189
- **Notes:** Screen only. Target: Series. Promise 3/5; evidence: weak.

### PS5-based

#### `boykopovar/AnyPS5`

- **Technique:** PS5: offline relink of ELF/PRX into native ELF/PE/Mach-O; ~400 HLE libs
- **Memory model:** Zero-copy guest import via VK_EXT_external_memory_host or Linux udmabuf; userfaultfd WP_ASYNC + PAGEMAP_SCAN write tracking; GPU detile
- **GPU path:** AGC/PM4 to pipelined Vulkan
- **Shader path:** RDNA2 to SPIR-V
- **Furthest milestone:** In-world (other titles)
- **Claimed FPS:** none for GTA VI (self-reported, unverified)
- **Real delta:** Independent, different console; no GTA content
- **Trust:** 6.25 (Strong docs and CI; real internet sockets and STUN probes, no ASLR, 53k-commit crowd/agent provenance)
- **Status:** active
- **Reviewed commit:** 5ab43377943f

#### `JamesCicada/GTAVI-Recomp`

- **Technique:** AnyPS5 scaffold
- **Furthest milestone:** none
- **Trust:** n/a
- **Status:** active
- **Reviewed commit:** 647789e92b04
- **Notes:** Screen only. Target: unclear. Promise 1/5; evidence: strong.


### All 46 screened lineages

Of the 46 screened lineages, 20 were deep-reviewed and 26 remain screen-only; their data is also in `data/repos.json`. Three observations:

- **The first-come cap left out strong candidates.** It excluded the two highest-promise independents (`five-star-recomp`, `port-of-the-americas`) while admitting some that cannot run GTA VI (ScarlettX, TomBox, AnyPS5). A second batch corrected that; the 26 still screen-only are mostly VIctory rebrands, asset tools and scaffolds.
- **Deep reviews overturned screens more than once.**
  - G6Recomp and five-star-recomp were hinted as "static recompilation" but are native-execution layers.
  - vilocity was filed as independent but is an aggregate of cool_fox and XCL.
  - palmetto's "in-world" is a black presented frame; OpenScarlett CE is pre-menu.
- **Title identification is inferential.** Several projects never name their target title; where one does, that is a repo statement, not independent evidence. Build and title identifiers are deliberately omitted from this site.

### Reference architecture (the root, VIctory)

Root HEAD `63bcca43c6a0`. Self-reported status: prologue at about 1 fps in the world on an RX 6700 XT, about 33 GB commit and 10 GB VRAM, all but under 300 of 24,387 shader programs translated.

```mermaid
flowchart TD
  PE[[Title x86-64 code]] --> LDR[In-process loader<br/>details omitted]
  LDR --> IAT[import binding]
  IAT --> HLE["~30 Rust HLE modules<br/>xmem, kernel, files, net (loopback), xgameruntime,<br/>dstorage+BCPack, audio, gameinput"]
  IAT --> SYS[(System32 allowlist pass-through)]
  IAT --> D3DX[d3d12_xs HLE: D3D12.X objects<br/>put limit = 0, every packet a call]
  D3DX --> HOST[host D3D12, one direct queue]
  D3DX --> SH[GFX10 ISA to SSA to DXIL SM 6.6<br/>at first draw, 500 ms budget]
  D3DX --> MEM[shadow copies: buffers in L0 sysmem,<br/>textures detiled on CPU into VRAM]
  MEM --> WATCH[64 KiB guard pages + VEH,<br/>whole copy of untracked memory]
  HOST --> WAIT[WaitForSingleObject INFINITE per submission]
  WAIT --> BACK[snapshot diff / marked-page copy-back]
  VEH[fallbacks for console-only CPU instructions] -.-> PE
```

Five stages every fork keeps:
1. **Loader.** The title's own x86-64 code is loaded into the layer's process and runs natively. How the executable is prepared is deliberately omitted from this site; it is not needed to follow the memory analysis.
2. **Import binding, not hooking.** HLE first, System32 allowlist second, title DLLs third, then stubs. No syscall interception.
3. **D3D12.X.** The command-list put pointer and limit stay at zero, so the title's inlined packet writers always fall back to the API. No guest command buffer is parsed.
4. **Shaders.** The precompiled GFX10 machine code is decoded, lifted to SSA, structurised (EXEC masks to per-lane booleans) and emitted as hand-written LLVM bitcode in a DXIL container. Pointer-chasing addresses go through a per-heap two-level page table.
5. **Memory.** Guest GPU VA equals host CPU VA in plain process memory. The host GPU sees only copies, reconciled per submission. Every submission is waited for: "shortcut: every submission is waited for, so CPU and GPU never overlap" (`host.rs:4-5`).

### Approaches tried

- **Native execution with an in-process loader.**
  - Used by the VIctory family, keylime, five-star-recomp, xcl, palmetto, xvalkyrie, G6Recomp, vilocity, XSXEmu, SCARAB, ScarlettCompat and astral.
  - Works: the title is already x86-64 code, so only a few thread-local storage and console-only CPU instruction differences need handling. All cost moves to the GPU/memory layer, and title code runs unsandboxed except in vilocity-native and Holy.
- **The OS loader runs the unmodified EXE with same-named replacement DLLs.**
  - Used by TomBox, omonkeyz, g6shim, OpenScarlett CE, Xbgtasix, Holy, californiaAlmonds/OpenScarlett, scarlett-layer and port-of-the-americas (under Wine).
  - Works for loading with fewer hacks than a custom mapper. The out-of-process variants (injection, remote import rewriting) add attack surface and may trip anti-cheat or EDR heuristics.
- **Static on-disk relink** (AnyBox, AnyPS5). Avoids a runtime loader; on PS5 it is the only route to native execution. AnyPS5 runs without ASLR, and runtime-generated code cannot be lowered ahead of time.
- **Wine/Proton** (TuxBox, port-of-the-americas, palmetto, and Linux paths of OpenScarlett CE and XCL).
  - Gives a Linux route; port-of-the-americas is first to use Linux-only primitives (memfd + `udmabuf` sparse-bound into one 256 GiB buffer).
  - Costs: host-pointer imports may not alias section memory, a patched vkd3d-proton is needed, and udmabuf pins 12.2 GiB (one run took the desktop down).
- **CPU interpretation** (`anrq0/SeriesX-Emulator`). Pointless here, since the CPU is already x86-64; it runs only self-built tests.
- **Static recompilation of the CPU** (Xbox2Windows, G6Recomp's frozen `x64recomp`, palmetto's arm64 groundwork).
  - Technically sound but nothing playable. The G6Recomp author measured the trade-off and chose native execution.
  - Correction to a common reading: `five-star-recomp` does not recompile the CPU; "Recomp" there means shader recompilation.
- **Low-level emulation (hypervisor, kernel, real OS).** Nobody attempts the kernel or hypervisor. Library-level variants exist: omonkeyz runs real console OS libraries in-process, and OpenScarlett CE copies the user's own SDK libraries into the run directory. Hosting such libraries raises provenance and legal risk.
- **Re-implementation from game data** (6stars, SixNG, OpenVI, PercyStar, forge9). Useful as format documentation, never runs game logic.
- **PS5 side** (AnyPS5, a scaffold on it). Architecturally strong (relinker, zero-copy import, pipelined Vulkan), but no GTA run evidence, and PS5 memory is also a single unified pool.
- **Adopting real driver D3D12 objects by vtable swap** (xcl, vilocity compat, ScarlettPort's vendored XCL). Far less of D3D12 needs re-implementing, but it is fragile against driver vtable changes.
- **An own D3D12-on-Vulkan device** (palmetto). Full control of memory and addresses, at huge implementation cost; every console VA must fit 32 bits in its arena design.
- **Sandboxing the title** (vilocity native path, Holy). First engines to confine the title at all, both partially: Low IL still lets the title read user files and does not restrict the network, and vilocity's compat engine is unsandboxed.

#### Shader translation paths

- **Direct GFX10 to DXIL bitcode** (VIctory family, g6shim, five-star-recomp, XCL's newer path). Fastest to load, no DXC dependency.
- **GFX10 to HLSL text, then DXC** (TuxBox, both OpenScarlett repos, TomBox/omonkeyz, XCL's main path, xvalkyrie, five-star-recomp). Simpler but with long cold-compile chains: up to 158 s for one PSO in TuxBox, over 10 minutes for a 49K-line program in OpenScarlett CE, up to 771 s over 253 shaders in XCL.
- **Direct DXBC SM 5.1, one lane per thread** (Holy). About 73x bytecode bloat and a blocking compile on the recording thread.
- **Direct or offline SPIR-V** (keylime, AnyPS5, palmetto, port-of-the-americas). keylime emits 1-4 MB of SPIR-V per shader and is ALU-bound; the Leonida output is 6-17x larger than VIctory-style output and needs 17 s for one shader and over 13 minutes for the largest.
- **Other.** External offline translators that cannot be reproduced (AnyBox), GFX10 to MSL (XSXEmu, offline only), passthrough of guest bytecode (ScarlettX, only for titles that ship DXIL), and a decoder plus census with no backend yet (G6Recomp, whose pipeline-cache analysis keys 21,509 of 21,522 driver shaders back to records).
- **Wave64 on 32-lane NVIDIA hardware** needs paired-lane emulation everywhere. AMD hosts can run wave64 natively, which the NVIDIA-tuned forks do not exploit.

#### Shader address mechanisms

- A two-level software page table per access (VIctory, Holy, five-star-recomp over a 47-bit space, AnyBox in SPIR-V).
- A sorted-table binary search (OpenScarlett CE, capped at 16,384 slots).
- Window arithmetic (XCL, hard-capped by window count).
- A flat `heap_base + VA` over one sparse or arena buffer (port-of-the-americas 256 GiB, keylime 512 GiB, palmetto up to 4 GiB with 32-bit VAs).
- Unmapped addresses read zero in all of them.

#### Command path and submission

- **Put limit = 0.** Everyone who runs D3D12.X titles uses the trick so packets arrive as method calls. Nobody parses Xbox PM4 for this title; AnyPS5 must decode AGC/PM4 on PS5.
- **Submission policy splits the scene.**
  - VIctory and the sync-wait forks wait per submission.
  - Relay forks, OpenScarlett CE, Holy, five-star (2 presents of lag), xcl, palmetto and port-of-the-americas overlap CPU and GPU.
  - omonkeyz overlaps the CPU but stalls the GPU queue behind a copy-back fence.

## Why it is hard: the unified-memory problem

> **TL;DR:** The console has one coherent memory pool; a discrete-GPU PC has two pools behind a PCIe link. Every project must copy or import title memory across that link, and every way of doing so has a measured cost that no generic layer removes.

### The physics

| Memory path | Bandwidth | Notes |
|---|---|---|
| Xbox Series X GDDR6 (one pool) | 560 GB/s on 10 GB; 336 GB/s on 6 GB | GPU VA = CPU VA, coherent, plain stores |
| Xbox Series S GDDR6 | 224 GB/s on 8 GB; 56 GB/s on 2 GB | The "Series S profile" most forks use |
| PS5 GDDR6 | 448 GB/s, 16 GB | Also unified |
| Desktop GPU VRAM (examples) | ~384 (RX 6700 XT), ~504 (RTX 4070), ~960 GB/s (RX 7900 XTX) | Local to the GPU only |
| PCIe 4.0 x16 | ~25-28 GB/s practical per direction | ~31.5 theoretical |
| PCIe 5.0 x16 | ~50-55 GB/s practical per direction | Still an order of magnitude below GDDR6 |
| CPU reads of VRAM via ReBAR | uncached, far below PCIe write bandwidth | CPU writes are fine; CPU reads are pathological |

Bandwidth figures are public specifications and general knowledge, not measurements from this review.

- **Per-frame budget.** At 30 fps a frame has 33.3 ms, so a PCIe 4.0 x16 link moves roughly 0.8-0.9 GB per direction per frame at best.
- **Latency is the larger problem.** A GPU load from host memory is a non-posted PCIe read of roughly a microsecond, against a few hundred nanoseconds for VRAM. A CPU read of GPU output needs the submission to finish first.
- **Per-copy overhead dominates raw bandwidth.** Vice-Tay moves 86.8 MB up in 13.3 ms, where pure transfer at 25 GB/s would take about 3.5 ms.

### The three solution families

- **A. Copy-based (VIctory and every fork).** Title memory stays in ordinary process memory and each GPU-used range gets a host copy. Per submission the layer must:
  1. discover CPU writes (guard pages plus a fault per first write per 64 KiB block, or `GetWriteWatch`);
  2. copy dirty ranges in, to L0 system memory (root) or to VRAM twins via staging (forks);
  3. run the GPU, waiting synchronously (root) or as overlapping flights (relay forks);
  4. discover GPU writes (byte-diff of declared ranges, shader-marked pages, or a GPU hash pass per 64 KiB piece);
  5. copy GPU writes back and merge them without clobbering CPU stores made meanwhile (three-way merge).
- **B. Zero-copy import.**
  - Used by AnyBox, keylime, TuxBox, AnyPS5, Holy, OpenScarlett CE, five-star-recomp, port-of-the-americas, XCL's coherent window and xvalkyrie's section aliasing, and opt-in in M1LK, Belobug, klbf, VItoriaBr, ScarlettPort, fxceless, Vice-Tay and omonkeyz.
  - Title RAM is exposed to the GPU in place (`OpenExistingHeapFromAddress[1]` on D3D12; `VK_EXT_external_memory_host` or udmabuf on Vulkan). For buffers there is no coherence protocol at all, but textures still need a detiled device-local copy.
  - Import rules are restrictive: committed, 64 KiB-aligned memory of one protection (Holy), at most 4 GiB per D3D12 heap and 1 GiB per section window (five-star), `SEC_COMMIT` sections only, and pinned pages while bound.
- **C. Layer-owned address space with sparse or arena backing** (XCL, palmetto, port-of-the-americas on Linux).
  - The layer chooses every GPU VA instead of reusing the title's. XCL reserves 4 GiB windows (three sparse VRAM windows with 64-byte chunk uploads, one small coherent window); palmetto uses one arena of at most 4 GiB; port-of-the-americas sparse-binds udmabuf slabs into one 256 GiB buffer.
  - Advantage: a single-load shader address. Cost: a hard cap on addressable memory and, for the copying variants, write discovery.

### Headline numbers

All self-reported and unverified, from single machines. The full set of 32 measurements, with source file and line, is in [data/measurements.json](data/measurements.json).

- **Write discovery is expensive.** `GetWriteWatch(RESET)` costs 30-70 µs per call regardless of range; guard protection changes cost about 5 µs each; the root measured about 2.3 million page faults per world frame for fresh snapshots.
- **Copy-back amplifies.** About 98 MB is fetched to land about 16 MB per frame (~6x), and landing took 58-60 ms of a 104 ms frame before rework.
- **Snapshot volume was enormous before skipping.** 3.97 GB per frame before WRITE_SKIP in Vice-Tay and klbf; M1LK's stale-range walk scanned about 7.6 GB to copy about 67 MB.
- **A leading fork's full frame** (Vice-Tay): 47.3 ms, of which 33.7 ms preparing submissions, 13.3 ms and 86.8 MB up, 12.6 ms and 29.9 MB back, 23.5-24.1 GB of RAM and about 10 CPU cores busy.
- **A single API choice mattered.** Switching to `NtWriteVirtualMemory` for copy-back saved "1.2-1.9 s a frame" (Vice-Tay).
- **Zero-copy loses on read-heavy data.** AnyPS5 on NVIDIA: 164 ms of draws in place against 45 ms with copies. AnyBox: 457 ms of GPU time per frame, with one binning shader going from 33.7 ms to under 6 ms when its atomics moved to VRAM.
- **The uncached-read tax was measured three times.** Holy: about 20x slower than VRAM for read-once data; five-star-recomp: 25-280x for first reads, stores and atomics; XCL: 8-22x on NVIDIA against a driver heap.
- **Zero-copy designs run slowly today.** AnyBox 3-4 fps, keylime 0.5-2 fps (ALU-bound by translator bloat), TuxBox 10-17 s per frame.
- **Pinning is a host-stability risk.** port-of-the-americas pinned 12.2 GiB of unswappable memory, one run took the desktop session down, and a watchdog now guards it.
- **Shader bloat and compile time are real costs.** About 73x bytecode (Holy); 6-17x SPIR-V with one shader taking 17 s (port-of-the-americas); a first translation of about 70 minutes and a 3,850-pipeline warm-up of about 35 minutes (five-star-recomp).
- **Memory duplication.** About 33 GB commit for the root; 30-46 GB private commit for Belobug.

### Design comparison

Each design pays the bus in a different place. "Best case" is where the design fits.

- **Root VIctory: L0 sysmem copies, sync wait.** Cheap refresh and diff, but every shader buffer access crosses PCIe. Heap writes by UAV never return and untracked memory is copied whole. Best case: correctness first.
- **Forks: VRAM twins, staging, GPU compare, relay.** Shader reads run at VRAM speed; refresh pays a staging copy and copy-back pays a PCIe fetch of hashed pieces. Risks are flight ordering and conservative declared ranges. This is why the leaders are at about 20 fps on discrete GPUs.
- **M1LK/Belobug in-place heaps (opt-in).** No copies, but every access crosses PCIe, pages are pinned and the title's `VirtualFree`/`VirtualProtect` fail. A loss on discrete GPUs; the likely fit is UMA hosts.
- **ReBAR windows (opt-in; M1LK, victory-perf, fxceless).** CPU writes go straight to VRAM write-combined; CPU reads are pathological. Best for data the CPU writes and never reads.
- **AnyBox: host import + GPU MMU + optional VRAM promotion.** Free until a promoted page is touched; a CPU touch then drains the whole queue (up to 30 s) and copies the page back. Fits buffers the GPU owns for long stretches.
- **keylime: host import of everything + sparse flat view.** Free on the CPU side but PCIe for every buffer; textures are never written back. Shows the floor of zero-copy on a discrete GPU.
- **TuxBox: D3D12 host-pointer heaps + per-batch texture coherence.** Buffers are free; textures pay digest, detile, upload, readback, retile and publish. The Linux/Proton route.
- **AnyPS5: in-place import windows under an LRU budget.** Uses cheaper OS dirty tracking (userfaultfd WP_ASYNC + PAGEMAP_SCAN); reads over PCIe, written elements staged to VRAM.
- **Holy: heaps over title memory + software page table, async.** Uncached PCIe reads (about 20x slower); opt-in VRAM page cache. GPU-written texture memory never reaches title memory.
- **OpenScarlett CE: zero-copy + ReBAR/sysmem buffers + hashed textures.** Budgeted texture rechecks make correctness probabilistic in time; fits generic titles with modest buffer traffic.
- **five-star-recomp: section views as heaps, two-level map, async.** Texture pages are write-guarded; uncached reads (25-280x slower); a non-local budget ceiling; its BAR experiment hangs the device and is parked. Shows what write marks would unlock.
- **port-of-the-americas: udmabuf slabs sparse-bound into one 256 GiB buffer.** Cleanest address contract (one load), but 12.2 GiB pinned, Linux and RADV only, and Wine-private layouts.
- **xcl: 4 GiB-windowed aperture.** Sparse VRAM windows plus a small coherent window; the nearest thing to a real alternative to VRAM twins, but unbenchmarked head to head. Window count caps addressable memory.
- **palmetto: one BDA arena, per-draw pulls, descriptor mirror.** Copies every draw's bytes without knowing whether they changed; at most 4 GiB with 32-bit VAs. A clean-room reference for an owned Vulkan stack; frame still black.
- **xvalkyrie and omonkeyz: ring or L0-shadow copies with conditional aliasing.** Suit PC-shaped engines (Unreal, Unity), not this one. omonkeyz's merge-up scales with total shadowed bytes and stalls the next submission.

### Structural ceilings on a discrete-GPU PC

These come from running unmodified code written for one coherent pool on two pools. No engineering inside a generic layer removes them. Detail with evidence is in [data/ceilings.json](data/ceilings.json).

1. **Write discovery has a per-page floor.** Traps or kernel scans cost microseconds per page or call, and 64 KiB granularity multiplies bytes moved by write sparsity.
2. **Every shared byte crosses the bus.** Placement only chooses who pays: shaders (in-place) or refresh and copy-back (VRAM copies).
3. **GPU-to-CPU visibility costs a submission round trip.** Titles that read GPU results in the same frame (ocean height maps, BVH sizes, indirect counts) put it on the critical path.
4. **Pointer-chasing shaders need software address translation.** A page-table walk or a sparse flat view; pages not mapped when touched are lost accesses. This is why the title's own ray-tracing path is off or emulated in every fork.
5. **Descriptors and tiled textures live in title memory.** Raw descriptors must be mirrored into opaque host heaps (Vice-Tay: about 470k slots, 13 ms per frame); tiled textures must be converted on every change.
6. **Memory duplication.** Title memory plus host copy plus VRAM twin: 24-46 GB of RAM in the leading forks.
7. **Wave64 on 32-lane hardware** (NVIDIA, Intel) is a permanent ALU and occupancy tax.
8. **The uncached-read tax of in-place import.** Three independent measurements (about 20x, 25-280x, 8-22x on NVIDIA). It bites exactly where zero-copy should win.
9. **Import rules of the host stack.** Committed, aligned, single-protection memory; at most 4 GiB or 1 GiB at a time; pinned pages; a non-local budget of about half of RAM. A 16 GB host cannot cover a 6 GB stream pool plus a 2 GB graphics heap in place.
10. **Address-space caps in layer-owned designs.** palmetto's 32-bit VAs, XCL's at most 16 windows, port-of-the-americas' 256 GiB window. Memory outside the window reads zero.

### Fixable engineering (largely done in the leading forks)

- **Synchronous waits and the global submission lock.** Done by relay/flight forks and by construction in the newer independents; still synchronous in klbf main, M1LK and g6shim.
- **Guard faults on write-watchable memory.** Done (`GetWriteWatch`).
- **Whole copy of untracked memory; never-freed 4 MiB windows.** Partly done (g6shim evicts the windows).
- **CPU snapshot-and-compare for copy-back.** Done as a GPU hash compare; exact shader-side masks are not done.
- **Whole-texture CPU re-detile.** GPU detile exists in several forks but is off or buggy.
- **One host queue for all title queues; CPU-mediated memory waits.** Not done in most projects.
- **First-use pipeline stalls.** Partly done (ahead-of-time prebuild, precompile, warm caches).
- **Single-threaded list translation.** Done (thin recording).
- **64 KiB copy-back amplification.** Sub-piece fetch proposed, not done; XCL's 64-byte uploads show the CPU-to-GPU direction at fine grain.
- **Translator-side write marks.** Named as the missing piece by five-star-recomp and by family lists of "shader-written dirty masks"; not done by anyone.
- **CPU texture detile budgets.** GPU compute detile is named as remaining work by five projects; not done.
- **Descriptor-heap reconcile by full scan instead of write-watch.** Readied but off in palmetto; scanned per submit elsewhere.

**Where the leaders are now.** Vice-Tay and VIctory-NVIDIA removed most of the root's serialisation and are bounded by CPU-side coherence work on one submitting thread. Their own profiles suggest perhaps 1.5-3x more from engineering on a discrete GPU, not the 10x needed for a stable 30 fps at Series X settings without frame generation. The independent zero-copy projects reach the same floor from the other side, and none has a published number above about 6 fps in a GTA VI world.

## What to try next

> **TL;DR:** The ranked list of untried or shallow directions lives on its own page, ordered for low-end PC hardware.

The roadmap covers directions that attack the ceilings above, what the scene has already tried, why each might fail, and the next experiment and success criterion for each. The headline directions are a real unified-memory host, translator-side write marks, and guest-allocator classification. Beyond those, a same-title, same-hardware benchmark of the memory designs would show which bet is right, and it must be run by someone who accepts the legal and security risk of running these builds.

→ [Read the roadmap](roadmap.md)

## Safety

> **TL;DR:** The riskiest things in this scene are the delivery channels around the engines, not the engines. Read [security.md](security.md) before running anything.

- **Never run a prebuilt executable, launcher or "fix"** from a release page, chat server or fork; none can be tied to its source, and malware campaigns already target users.
- **Trust is inversely related to progress.** Scores run from 4.5 to 8.5, and the highest scores belong to young clean-room projects that ship no binaries or updaters and run the game least far.
- **Recurring patterns:** unsigned DLL autoloaders, same-origin-hash self-updaters, execution-policy-bypass launchers, curl-to-bash installers, title networking left on, and AI agents with repository write access.
- **Legal exposure is real:** two takedowns by GitHub for ToS violations, a DMCA notice against the Leonida translator, unlicensed lookup tables, licence conflicts, and provenance concerns about some console files used.
- **Practical rule:** use a dedicated user or VM, add an outbound firewall rule, turn off updaters, and never send API keys or credentials to a maintainer.

→ [Full security guidance and trust leaderboard](security.md)

## How this was made

> **TL;DR:** Static analysis only, with untrusted code quarantined, read by sandboxed agents, and every load-bearing claim re-checked by a second model.

- **Repositories were selected from public trackers** (Race and PortWatch VI) plus git-ancestry analysis, then widened to 46 independent or divergent lineages.
- **Nothing was built, run, installed or fetched.** Repositories were staged read-only through a local quarantine-and-staging gateway, and agents were told that text addressed to them in a repository is an attack.
- **Work was routed to the cheapest reliable model tier,** with Claude Opus for reports and synthesis, Claude Sonnet for screens and adversarial re-review, and sandboxed open models for evidence notes. The tally is 104 errors caught and 85 disputed claims adjudicated.

→ [Full methodology, model tiers and verification tally](methodology.md) · [About and disclaimer](about.md)
