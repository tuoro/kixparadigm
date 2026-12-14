# kixparadigm

> **Minimal self-orchestration paradigm (resident cognition) × multi-agent orchestration × coding agent presets** — the full kix stack in one repo; install it from the DSH Desktop plugin marketplace by pasting this repo's GitHub URL.

[![CI](https://github.com/olicesx/kixparadigm/actions/workflows/ci.yml/badge.svg)](https://github.com/olicesx/kixparadigm/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

> **🌍 English:** this file · **中文:** [README.md](README.md)
>
> This document practices the repo's own paradigm: **resident minimum, progressive disclosure, no dual-sourced volatile numbers** — version history lives in [CHANGELOG.md](CHANGELOG.md), mechanism mapping in [dsh/preset-classic/DSH-ADAPTATION.md](dsh/preset-classic/DSH-ADAPTATION.md) (not deployed at the default preset root); details are not duplicated here.

## Why

The kix paradigm fits DeepSeek Harness (DSH) **by mechanism**: resident cognition = preset persona, guard hooks = `tools/pre-execute` plugins, team agents = subagent dispatch, slash commands = native DSH commands. Full mapping: [DSH-ADAPTATION.md](dsh/preset-classic/DSH-ADAPTATION.md) and [DSH-FUSION-MATRIX.md](dsh/preset-classic/DSH-FUSION-MATRIX.md).

## Install (plugin marketplace → GitHub repo)

1. Open DSH Desktop → Plugins → "Add plugin".
2. Paste this repo's plugin subdirectory URL:

```
https://github.com/tuoro/kixparadigm/tree/main/dsh-plugin
```

3. Click Install → Enable, then pick `kixParadigm` or `kixParadigm Classic` in a new session's mode selector. No restart needed.

> The marketplace accepts `https://github.com/<owner>/<repo>` and `https://github.com/<owner>/<repo>/tree/<branch>/<subdir>` (this plugin lives in `dsh-plugin/`).
>
> Updates: the marketplace compares the `version` in this repo's `dsh-plugin/package.json` (release = bump that version and push — no npm publish needed); installs/updates still pin to the commit resolved at that moment. Automatic update checks are off by default; use "Check for updates" on the plugin page — notify only, never auto-install.
> Supported versions: DSH `^0.2.2-rc.5 || ^0.3.0-rc.2` (the 0.2.x line from 0.2.2-rc.5, or the 0.3.x line from 0.3.0-rc.2), e2e-verified 18/18 on DSH Desktop `2.0.28-next` (bundled host `0.3.0-rc.2`); `engines` in `dsh-plugin/package.json` is the single source.
>
> CLI equivalent (optional): `dsh plugin --profile web add "github:tuoro/kixparadigm#path:/dsh-plugin"`.
>
> Two verified pitfalls (2026-12-06, DSH 0.2.2-rc.5 + pnpm 11): (1) pasting the `/tree/main/dsh-plugin` URL into the CLI resolves to the **repo-root package** `kixparadigm` (which has a postinstall) rather than the plugin — use the `#path:` form above; (2) GitHub sources hit `ERR_PNPM_IGNORED_BUILDS` under pnpm 11, so add the exact key the error prints to that profile's `pnpm-workspace.yaml` as an **object** (`allowBuilds: { "<pkg@tarball URL>": true }`) and retry. The marketplace handles both steps for you, which is why installing from there is recommended.
>
## Choosing a mode

Default `kixparadigm` is the incentive surface (compressed thinking anchors + utility criteria + on-demand skills; no ritual pipeline, no agents tree). `kixparadigm-classic` ships the full orchestration write-up (full anchors + kixpower manuals + agents/instructions). Use classic for complex collaboration / studying the paradigm; default no longer strips the core philosophy. The selector is task attributes, not "half-cost = no brain".

## What this is: two layers + plugin floor

The table is the paradigm's capability surface. **The default incentive preset injects compressed thinking anchors + utility criteria**; orchestration manuals and agent templates live in `kixparadigm-classic`. The skills shelf is on-demand in both.

| Layer | Component | One-liner |
|-------|-----------|-----------|
| **Cognition** (how to think) | default: compressed anchors + incentive; classic: full text | Three-channel cross-validation, phase duality, rules-are-debt, requirement triple-check (no user-pleasing), pre-code decision chain |
| **Execution** (how to execute) | kixpower (manuals with classic; member tiers activatable in both) | Orchestration model: lead model freely picks members (dev/qa/reviewer) + Sprint flow, DAG topology, 4-layer loop, four invariant floors |
| Mechanical guards | `kix-guards` · `kix-consistency` | Commit budget, feature branch, force push, dangerous SQL, control-plane protection (hard deny only for irreversible damage); preset consistency write-time guard (prevents zh/en drift) |
| Handoff discipline | `kix-orchestration` · `kix-discipline` | Subagent handoff evidence-chain checks; spec contract gate + verification gate |
| Focus | `kix-focus` | Tool surface 85→18 resident cut + on-demand catalog & proxied execution — progressive disclosure at runtime |
| Browser | `kix-browser` (resident on the default incentive face; not mounted on classic) | Native `browser{action}` with 17 actions (open/snapshot/click/type/press/select/hover/navigate/wait/screenshot/upload/tabs/dialog) — direct playwright-core, CDP attach takes over your real browser (login state preserved), session persists across calls; replaces the MCP five-hop chain. Death clause: comment the row back to on-demand if real sessions use it <2 times in a month |
| Cost & routing | `kix-cost` · `kix-route` | Subagent thinking-effort normalization; sentinel model names → runtime-available routes |
| Top-up | `kix-commands` · `kix-stalled` | `/kixpower-*` native commands; stalled-Sprint detection (enabled on the default incentive face, candidate keep; classic yml still commented = opt-in) |

The default incentive preset includes compressed thinking anchors + utility criteria + on-demand skills + probe/settle/experience. Classic additionally ships full orchestration manuals, agent templates, and instructions. Directories are authoritative. Per-plugin mechanics and evolution: [DSH-ADAPTATION.md](dsh/preset-classic/DSH-ADAPTATION.md), [CHANGELOG.md](CHANGELOG.md).

## Repo layout

```
kixparadigm/
├── dsh-plugin/        ← plugin package (marketplace entry; dist/ committed, zero build on install)
├── dsh-plugin-dev/    ← build & test tooling (not shipped)
├── dsh/preset/        ← default incentive face source: persona/plugins; adaptation docs live in classic
├── en/                ← English edition (plugin mirror + English preset)
├── agents/ prompts/ skills/ memories/ instructions/   ← preset resources (role bodies, /kixpower-* commands, skills shelf, methodology memories)
├── bin/ scripts/      ← CLI and install/verify/consistency-guard scripts (dev channel)
└── CHANGELOG.md
```

> **Source-of-truth convention**: `dsh/preset/` is the source of truth; `~/.dsh/.agent-presets/kixparadigm/` is only an installed copy (maintain = edit preset, then run `scripts/sync-dsh-preset.ps1 -Force`); root `skills/` etc. are preset resources (`dsh/preset/` holds pointer copies), deliberately different — do not overwrite either way.

## Development & verification

```bash
npm test                                    # consistency guard + full plugin regression (counts self-reported by test output, not maintained in this doc)
node scripts/check-dsh-consistency.cjs      # persona budget/distribution mirrors/bilingual consistency guard
node dsh-plugin-dev/test/e2e/run.mjs <runtime-dir>   # real host install + scenario regression (see dsh-plugin-dev/test/e2e/run.mjs)
```

## License

[MIT](LICENSE) © 2026 kixparadigm contributors
