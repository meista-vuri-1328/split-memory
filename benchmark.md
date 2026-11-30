# A shared benchmark protocol for unified-memory layers


> **Snapshot as of 30 Nov 2026** · refreshed weekly · next refresh ~7 Dec 2026


Every number in this scene comes from a different machine, scene, resolution and build, so no two memory designs can be compared. This page proposes the smallest protocol that would make them comparable. It turns roadmap direction [D11](roadmap.md#D11) into a checklist and builds on what already exists: a community result format with a checker in `PastiiJay/klbf-lab`, and record/replay tooling in `vitutu1/victory-perf` and `Belobug/VIctory-Belobug-AMD`.

This is a proposal. Nothing on this page was run for this review.

## What to hold fixed

> **TL;DR:** One recorded replay, one machine profile, one set of render settings and one build per memory family. Anything that is not fixed must be reported.

- **Workload.** A recorded replay of a fixed stretch of play, captured with the project's own replay tooling. Every tester records their own replay at the same described checkpoint.
  - **Do not share replays.** A replay captures title memory, which contains game assets. Share only the metrics below.
- **Machines.** The two reference profiles from [the roadmap](roadmap.md#who-we-are-optimising-for):
  - **A:** 6-8 cores, 16 GB RAM, 8 GB card on PCIe 4.0 x8.
  - **B:** a shared-memory APU or handheld with 16 GB.
  - Results from bigger machines are welcome, but label them as such.
- **Render settings.** Fixed internal resolution, with frame generation off, upscaling off and no skipped passes. Many headline figures in the scene use 540p or 720p plus frame generation, which hides the coherence cost this protocol measures.
- **Builds.** One build per memory family, each at a stated commit:
  - VRAM twins (a leading VIctory fork)
  - sparse windows (`xcl-dev/xcl`)
  - zero-copy import (for example `ThatRecompDev/five-star-recomp` or `Dark3581/AnyBox`)
  - arena or placed address space (`luizwidmer/palmetto` or `Steinkoloss/port-of-the-americas` once they render)

## What to measure

> **TL;DR:** Split each frame into preparation, uploads, GPU time and copy-back. Count bytes and copies in both directions, and record memory pressure. Report the median and 95th percentile after warm-up.

The full list, with units and the ceiling each metric speaks to, is in [data/benchmark-protocol.json](data/benchmark-protocol.json).

| Group | Metrics | Why |
|---|---|---|
| Frame split | Frame time; CPU preparation; upload; GPU; copy-back (ms) | Shows where each design pays the bus (C2, C3) |
| Bus traffic | Bytes up and back per frame; copy count per frame | Separates bandwidth from per-copy overhead |
| Write discovery | Write-watch calls or faults per frame; time spent in them | Tests the per-page floor (C1) and DE3 |
| Readback | GPU-written bytes; bytes the CPU later read | Tests lazy readback (D15, P2) |
| Memory pressure | Commit; working set; page-in rate; VRAM use | RAM is the first wall on 16 GB hosts (C6) |

**How to report.**

- Discard the first replay pass as warm-up, then run at least three passes. Report the median and 95th percentile frame time, plus the per-pass spread.
- Report the GPU, driver, OS, CPU, RAM, the **PCIe generation and link width actually negotiated**, and the build commit.
- Publish the raw per-frame CSV alongside any summary.
- Mark every figure as self-measured until someone else reproduces it on similar hardware.

## The first comparison worth running

> **TL;DR:** One replay, four memory families, reference machine A, with the link forced down once. That single table would settle more roadmap questions than any new feature.

1. Run the four families on machine A with the settings above.
2. Repeat with the link forced to x4 or PCIe 3.0, if firmware allows. This tests whether link width explains the 10x copy-back spread between desktop and laptop cards.
3. Run the zero-copy build on machine B. This answers the APU read-cost question ([P10](context.md#open-questions), [D24](roadmap.md#D24)).
4. In one copy-based fork, switch on the ported lazy readback option and count first CPU touches on GPU-written pages ([D15](roadmap.md#D15)).

## Safety

> **TL;DR:** Benchmarking means running code from this scene. Treat every build as untrusted.

- Read [security.md](security.md) first. Run builds in a disposable VM or a separate machine, not on a daily-use system.
- Do not use prebuilt binaries, self-updaters or launchers that bypass execution policy. Build from a reviewed commit.
- This site does not explain how to obtain game files, and the protocol does not need them to be shared.
