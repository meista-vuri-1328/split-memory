# Changelog

> **TL;DR:** One entry per weekly refresh, newest first. Each entry says what moved, what did not, and what could not be checked.

How to read this: a *material* change alters a finding (technique, milestone, trust, security pattern, a roadmap direction or dead end). A *cosmetic* change only moves the reviewed commit.

## 2026-11-30: initial snapshot

- **First public edition.** Static review of the repositories mirrored on 30 Nov 2026; report generated 1 Dec 2026.
  - Pages: overview, roadmap, security, methodology, agents, about.
  - 1 Dec 2026: editorial pass removing implementation details not needed for the memory analysis (build and title identifiers, executable loading specifics); a rights-and-requests section on the about page.
  - 1 Dec 2026: site renamed **The Race to Split Memory**; new landing page; the former overview is now the **full report** (`report.md`).
  - Added 1 Dec 2026: **wider context** page comparing the scene with other emulators, GPU unified-memory research, Linux HMM and GPU virtualisation, with a prior-art index (`data/prior-art.json`).
  - Added 1 Dec 2026: **benchmark protocol** page (`data/benchmark-protocol.json`), a change feed (`data/changes.json`) and a read-only MCP server (`mcp/server.mjs`).
  - Data: machine-readable JSON under `data/`, listed in `data/index.json`.
- **Not verified.** All FPS figures are self-reported by the projects. Nothing was built or run.

<!-- Template for each weekly entry (copy above the previous entry; do not edit older entries)

## YYYY-MM-DD: weekly refresh

- **Checked:** N repositories. **Changed:** N (material N, cosmetic N, taken down N). **Unchanged:** N.
- **Material changes**
  - **`owner/repo`: one-line claim of what changed.**
    - Claims affected: milestone / technique / trust (old to new) / security pattern.
    - Roadmap impact: direction D# status old to new, or dead end X# revisit condition now holds.
- **Cosmetic:** `owner/repo`, `owner/repo` (reviewed commit bumped only).
- **Taken down or gone upstream:** `owner/repo` (last reviewed findings kept).
- **Deferred / not verified:** repos beyond the per-run cap, oversized diffs, anything unchecked.
-->
