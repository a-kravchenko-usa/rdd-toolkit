# 004-linux-studio-support — Tasks (Vertical Slices)

Breakdown of [02-plan.md](./02-plan.md) (delivery order §9) for [01-spec.md](./01-spec.md). Section references `§` are to the plan. Sandbox was skipped, so there are no Sandbox decisions. Show-Runners: none are configured (`knowledge/fundamental/show-runners/` does not exist; plan §7), so no profile applies to any slice and no independent review gate exists. Verification commands are named by the layers of plan §8; exact command lines come from `tests/README.md` at implementation.

**Common to every slice.** Existing suites are reused, not weakened (FR-018); an outdated expectation is updated only as plan §7 lists. Tests added or moved are checked for discovery by their runner. Failures are classified under `TEST_METHODOLOGY.md` §6, and the 2-strike limit applies. Linux runs are recorded with their variant (from slice 2). macOS flag values stay behind macOS conditions (AC-004).

## Slice List
- [x] **1. Linux terminal binary and package contract**
  - **Scope:** node-pty `1.2.0-beta.19`, exact, in `apps/studio/package.json` and the lockfile (D-2; no stable successor, E-9). The two native policies, `inventory.json`, `descriptor.json`, `THIRD-PARTY-NOTICES.md` and the disclosures list exactly the two added files `prebuilds/linux-x64/pty.node` and `prebuilds/linux-arm64/pty.node`, checked in both directions. No `os` or `cpu` field, install script or dependency (plan §5, first bullet). The node-pty error texts are checked where a test or `classifySpawnFailure` reads them (plan §7). This is first because it is the one change that reaches macOS.
  - **Dependencies:** None
  - **Requirements:** FR-015, FR-019 (version part); AC-015 (contract part), AC-019 (terminal rerun part); NFR-5
  - **Data & Classifications:** None
  - **Cross-Cutting:** PM-1 applies to the platform facts this makes true, but no page changes here (slice 8). Constitution: distribution integrity, the package's one native-binary exception extended by approved D-2. N/A: project-defined classifications.
  - [x] **1.1 Update the dependency, lockfile and contract files**
  - [x] **1.2 Update the tests that read the node-pty error text, and extend the contract tests to the new file list**
  - **Verify (after full parent slice):** typecheck and lint; the distribution contract tests (inventory verified in both directions, nothing else platform-specific admitted, no `os`/`cpu`); the macOS terminal suites of Studio rerun and recorded (FR-019, AC-019). No `SC-*` (dependency change; the scenarios need Linux code of later slices). If the macOS terminal regression fails: stop and return to the Product Owner with D-2 (plan §10).
  - **Show-Runners (after tests pass):** None: no Show-Runner profile exists in this project (plan §7).

- [x] **2. Linux suite run, variants and exclusion list**
  - **Scope:** the one command that copies the working tree (tracked and untracked, not ignored) into containers, installs, builds and runs each workspace's suite, and writes a result bundle; the reporter's `--ingest <bundle> --variant <name>` with the variants `linux-arm64`, `linux-arm64-node20`, `linux-arm64-node24`, `linux-x64-emulated`, `linux-x64`, `linux-arm64-ci`, kept apart in the test identity; `tests/linux-exclusions.json` and its two-way check (plan §5 "Suites on Linux", "Exclusions"). Files under `tests/` (reporter, support) and `tools/distribution` as the existing layout holds them. Its first result on Debian 12 arm64 is the **baseline** that classifies later failures.
  - **Dependencies:** 1
  - **Requirements:** FR-018, FR-017 (the variants are what keeps tiers apart); AC-018 (tooling part), AC-017 (partial)
  - **Data & Classifications:** None. Adds Linux records to the generated `TEST-STATUS.md` through the reporter only (`TEST_METHODOLOGY.md` §8).
  - **Cross-Cutting:** Test infrastructure Fundamental is updated at Reconcile. `TEST-STATUS.md` is produced by the reporter only; the run is not started or restarted mid-way without Product Owner authorization. N/A: PM-1.
  - [x] **2.1 Reporter `--ingest` and variant-keyed identities, with tests**
  - [x] **2.2 Linux suite runner (copy, install, build, run, bundle)**
  - [x] **2.3 Exclusion list and its both-directions check**
  - [x] **2.4 Baseline run on Debian 12 arm64 (Node 22.12.0), failures classified and recorded in the Story's implementation log**
  - **Verify (after full parent slice):** typecheck and lint; reporter unit tests (ingest, variants kept apart, unexecuted results preserved); exclusion-list test (a skipped test missing from the list, and a listed test that ran, both fail the run); the baseline run completes and is ingested. The baseline's failures are expected and are a classified starting point, not a gate. No `SC-*` (tooling).
  - **Show-Runners (after tests pass):** None: no Show-Runner profile exists in this project (plan §7).

- [x] **3. Core on Linux: containment, live updates, file identity**
  - **Scope:** `packages/core/src/initialization/linux-file-system.ts` (`linuxOpen`, `linuxSupported`, the folder watch); `project-file-system.ts` and `documents/access.ts` going through the platform's open; `isObservationSupported` through `linuxSupported()` (§2.1); `watchRoot` receiving the observed areas and bounds (§2.2); held descriptors where identity is decided later, the changed removal order of a save temporary, and the Linux conditional-save rule of §2.3 and §2.4. `O_NOFOLLOW_ANY` only behind a macOS condition. The inode-only check list of §2.3 is the written evidence for AC-008.
  - **Dependencies:** 2
  - **Requirements:** FR-004 (Core part), FR-005, FR-006, FR-007, FR-008; AC-004 (Core part and the flag guard), AC-005, AC-006 (Core part), AC-007, AC-008; NFR-3 (observation of 20,000 entries, measured and recorded with the macOS figure)
  - **Data & Classifications:** None (no stored format changes, plan §7). Live-update and identity behavior only.
  - **Cross-Cutting:** Guards extended to exactly the new file or literal: Core's filesystem imports and watch rule; the new guard keeping macOS flag values behind macOS conditions (plan §7). Updates of the outdated expectations (`observation-port`, `file-read-exact` and like tests) listed in plan §7. Residual differences L-3 and L-6 are accepted (plan §6). N/A: Studio and agents code, PM-1 pages.
  - [x] **3.1 `linuxOpen` and `linuxSupported`, and the shared document and observation opens through them**
  - [x] **3.2 Observation on Linux through the held descriptor**
  - [x] **3.3 Folder watch and the `watchRoot` signature**
  - [x] **3.4 Held identity for init/adopt/update and update coordination; removal order of a save temporary**
  - [x] **3.5 Conditional replace with the Linux change-time rule**
  - **Verify (after full parent slice):** typecheck and lint; Core's full suite on Debian 12 arm64 / Node 22.12.0 and the platform-dependent suites on Node 20.19.0 and 24.22.2 (V1) and on x64 emulated, Node 22.12.0 (V2); Core's macOS suite on this Mac (macOS guards unchanged). The new tests of plan §8.2 for `linuxOpen`, the folder watch (including injected `ENOSPC` and `EMFILE`, and the 60,000-folder fixture whose readiness and watch count are recorded), held identity (overlay and tmpfs) and coarse change times (injected). The flag guard. The two Core tests the research found failing on Linux pass without a changed assertion. No `SC-*`: `SC-004` and `SC-005` need Studio's server and are unlocked by slice 4.
  - **Show-Runners (after tests pass):** None: no Show-Runner profile exists in this project (plan §7).

- [x] **4. Studio starts, serves and stays exclusive on Linux**
  - **Scope:** `apps/studio/src/server/flock.ts`; `claim.ts` (program checked before any project file operation, open, lock, existing validation; `held` removes nothing; `failed` refuses) and `attachments/ownership.ts` (one byte written after the lock; empty file is `unknown`) (§3 "Lock"); `opener.ts` with `/usr/bin/xdg-open` and no opener without `DISPLAY` and `WAYLAND_DISPLAY`; `peer.ts` and its call in `server.ts` for the connection-owner check, with the fallback to no opener and a printed address (L-4, §3); Linux x64 and arm64 admitted for Studio's start while a platform that is neither macOS nor Linux is still refused before any file operation; the page's "terminals need macOS on Apple silicon" wording and the `rdd studio` help naming the supported platforms; the per-platform wording of the occupied-port check and the test that a port held on all interfaces is refused on Linux ("Words").
  - **Dependencies:** 3
  - **Requirements:** FR-001 (start, serve, shutdown), FR-002, FR-003, FR-004 (Studio part), FR-011 (ownership proof), FR-020 (the help text only); AC-001 (process part), AC-002, AC-003 (stand-in opener; real browser at slice 8), AC-004 (Studio part), AC-011 (ownership and sweep tests), AC-020 (help text part); NFR-1, NFR-2, NFR-3 (time to a server that accepts connections, recorded with the macOS figure)
  - **Data & Classifications:** None. `.rdd/studio.lock` keeps its content and stays the only project file Studio writes; the attachment owner file holds one byte on Linux (plan §7).
  - **Cross-Cutting:** Guards extended to exactly the new files and literals: Studio's process and environment rules (`DISPLAY`, `WAYLAND_DISPLAY` in `opener.ts`), file-reading rule (`peer.ts` and the two kernel tables) and ownership rules. Residuals L-1, L-2, L-4 (mitigated), L-5 accepted (plan §6). Constitution: project isolation and the private-temporary-resources exception used as written. PM-1: the help text is a declared source of `reference/cli`; the page is re-verified at slice 8, not here. Tests with outdated expectations (`terminal-unavailable` and like) updated as plan §7 lists.
  - [x] **4.1 `flock.ts`, `claim.ts` and Studio platform admission**
  - [x] **4.2 Attachment ownership on Linux**
  - [x] **4.3 Opener, `peer.ts` and the launch-connection check**
  - [x] **4.4 Page wording, `rdd studio` help and the all-interfaces port test**
  - **Verify (after full parent slice):** typecheck and lint; Studio's suites for claim, ownership, opener, peer, server and port on Debian 12 arm64 / Node 22.12.0 (V1) with the new tests of plan §8.2 (lock, ownership, launch over a connection of the user, opener); platform-dependent suites on Node 20.19.0 and 24.22.2 and on x64 emulated; Studio's affected suites on this Mac. Unlocks and runs `SC-004` (live updates interrupted and recover) and `SC-005` (links and replaced files refused) as deterministic test files on Linux.
  - **Show-Runners (after tests pass):** None: no Show-Runner profile exists in this project (plan §7).

- [x] **5. Terminals, processes, Git, reports and agents on Linux**
  - **Scope:** `facility.ts` admitting Linux x64 and arm64 (`pty.ts` unchanged); `processes.ts` accepting `pts/<n>` and keeping only the terminal's session on Linux; `locateGit` with the stub rule on macOS only; the Linux delivery in `reporting/socket.ts` through `process.execPath` with `NODE_OPTIONS` cleared and the key left in its file (D-5: the mechanism as it stands when this slice starts; Story 003's feature itself is not expanded); `packages/agents/src/process.ts` checking `#!` or ELF for this processor before a start on Linux (§3, §4).
  - **Dependencies:** 4
  - **Requirements:** FR-009, FR-010, FR-011 (full: images with sessions and sweep), FR-012, FR-013, FR-014; AC-009 (suites), AC-010, AC-011, AC-012, AC-013 (Debian part), AC-014; NFR-3 (terminal throughput, recorded with the macOS figure)
  - **Data & Classifications:** None. Report key stays in its file and never in a process argument.
  - **Cross-Cutting:** Guards: any process-rule entry needed for the new report command and the `ps` argument list. Constitution: no version-control change beyond the existing Working Tree Review exception. Residual limits: a program that detaches itself from its terminal survives, as on macOS; `binfmt_misc` formats are not accepted (§4). Tests with outdated expectations updated as plan §7 lists; the two failing agents tests pass without a changed assertion. PM-1: no page changes here (slice 8). N/A: Story 003 changes.
  - [x] **5.1 Terminal facility and processes of a session**
  - [x] **5.2 Git locator**
  - [x] **5.3 Report delivery without `nc`**
  - [x] **5.4 Agents: a file that is not a program**
  - **Verify (after full parent slice):** typecheck and lint; full suites of `studio` and `agents` on Debian 12 arm64 / Node 22.12.0 and the platform-dependent suites on 20.19.0, 24.22.2 and x64 emulated, with the new tests of plan §8.2 (processes, Git, reports, agents); the macOS suites of `studio` and `agents` on this Mac. Unlocks and runs `SC-003` (a killed Studio leaves nothing to clean up) as a deterministic test file.
  - **Show-Runners (after tests pass):** None: no Show-Runner profile exists in this project (plan §7).

- [x] **6. Installed package, evidence statement and the Linux matrix**
  - **Scope:** `verify-linux` with distribution (Debian 12, Ubuntu 24.04) and architecture, the stock `ubuntu:24.04` image with the official Node.js and Git, and the installed-Studio checks run inside the container with no network in place of `sandbox-exec` (`studio-run.ts` and siblings; their checks unchanged); the statement tooling: a `linux` claim needs distribution, architecture, Node.js version and tier and names emulation, `studio-linux` is a new claim of the same form, the old form is rejected (plan §5 "Installed run", "Statement"). Runs the twelve short environments: Debian 12 and Ubuntu 24.04 × arm64 and x64 × the three Node versions.
  - **Dependencies:** 5
  - **Requirements:** FR-001 (installed), FR-009 (installed), FR-013 (Ubuntu part), FR-015, FR-016, FR-017; AC-001, AC-009, AC-013 (Ubuntu part), AC-015, AC-016, AC-017 (partial)
  - **Data & Classifications:** None. The statement's claim form changes; the old form is rejected, with no conversion of recorded statements (`DEVELOPMENT_METHODOLOGY.md` contracts rule: no earlier format is rewritten).
  - **Cross-Cutting:** Distribution integrity: tarball install with the network off, no script, no compiler. Evidence is recorded with its tier; an emulated run is never described as native. PM-1: the statements this evidence supports are written at slice 8. Coverage note for the Product Owner: plan §8.1 does not repeat full suites on Ubuntu, while §8.4 lists the report suites on Debian 12 **and** Ubuntu 24.04 for AC-013; this slice runs that one suite in the Ubuntu environments, which is the smallest way to cover AC-013 and does not repeat full suites. Please confirm or correct it at approval.
  - [x] **6.1 Installed-run tooling: distribution and architecture, container block for the installed-Studio checks**
  - [x] **6.2 Statement claims (`linux` and `studio-linux`) and their consistency check**
  - [x] **6.3 Run the twelve environments and record them**
  - **Verify (after full parent slice):** typecheck and lint; statement tests (an incomplete Linux claim and the old form are rejected; variants kept apart); distribution contract tests; the installed runs in the twelve environments, each recording the architecture it ran on; the report suite on both distributions. Unlocks and runs `SC-001` (Studio from the installed package) in each V1 and V2 environment and `SC-006` (a missing capability is reported, never replaced) as deterministic test files.
  - **Show-Runners (after tests pass):** None: no Show-Runner profile exists in this project (plan §7).

- [x] **7. Manually dispatched native Linux workflow (D-3)**
  - **Scope:** `.github/workflows/linux.yml`: manual dispatch only, read-only permissions, actions pinned by commit, one job each on `ubuntu-24.04` and `ubuntu-24.04-arm`, each running the same two commands as the local runs (suites on 22.12.0 and the installed package) and uploading the bundles, ingested as `linux-x64` and `linux-arm64-ci` (plan §5 "CI"). No separate CI logic, nothing attached to ordinary pushes. **Checkpoint:** the Product Owner pushes and dispatches it (plan §9); pushing needs the Product Owner's separate authorization. Without the V3 run, x64 is claimed only as "verified under emulation" (plan §10).
  - **Dependencies:** 2, 6
  - **Requirements:** FR-017 (V3), FR-015 and FR-007 (V3 evidence); AC-001, AC-007, AC-015 (V3 parts if D-3)
  - **Data & Classifications:** None
  - **Cross-Cutting:** Constitution and `AGENTS.md` §8: no push by the agent, no spending or external account operation without authorization. The runners' minutes against the Product Owner's plan are the Product Owner's to approve (plan §10). N/A: PM-1, PM-2.
  - [x] **7.1 Workflow file, with its restrictions reviewed against plan §5**
  - [x] **7.2 Checkpoint: Product Owner dispatches it; the bundles are ingested and recorded** *(closed by the Product Owner's decision of 2026-12-20 to skip V3: not performed)*
  - **Verify (after full parent slice):** the workflow file is checked in the repository against plan §5 (trigger, permissions, pinned actions, two jobs, commands identical to the local ones); the V3 run on both runners, on Ubuntu's own kernel, ingested under its variants with the V1 suites on 22.12.0 and the installed package passing. If the Product Owner decides against or cannot run V3, the slice is closed only by that recorded decision and the claim limit above. No `SC-*` of its own: `SC-001` and the guards run as in the earlier slices.
  - **Show-Runners (after tests pass):** None: no Show-Runner profile exists in this project (plan §7).

- [x] **8. Documentation, final package and the desktop check**
  - **Scope:** the PM-1 page updates, made page by page and checked against the current sources with `tools/presentation verify-page`: `getting-started`, `getting-started/installation`, `studio`, `studio/terminals`, `reference/cli`, `reference/platforms`, `reference/troubleshooting`, `reference/agent-integrations`, and any other page the impact check names for a source changed here; the Documentation validator. Statements carry their evidence tier and name only tiers that ran; availability terms and publication restrictions change only on the Product Owner's decision at Reconcile (PM-1; FR-020). The concise desktop instructions for `SC-002` (D-4). The final package. The closing list of tiers run and not run. Reconcile later updates Fundamental and repeats the impact check; this slice does not edit Fundamental.
  - **Dependencies:** 1, 2, 3, 4, 5, 6, 7
  - **Requirements:** FR-017, FR-019, FR-020; AC-017, AC-019 (full macOS `npm test` and performance figures), AC-020, AC-021 (review of the final diff: no Windows branch, no abstraction layer, no new runtime dependency other than D-2's); AC-003 (real opening, by hand)
  - **Data & Classifications:** None. The public Documentation is not Knowledge and is not a tag source; Fundamental and implementation evidence remain authoritative (`AGENTS.md` §3).
  - **Cross-Cutting:** Product Methodology **PM-1** applies in full (impact check run, page-by-page verification, validator at this parent-slice gate; PM-2 does not apply). The 20 pages already changed before this Story stay unaddressed unless this slice's pages overlap. Q-007 receives pointer evidence only if the Product Owner's V4 run supports it; no Issue is changed by the agent.
  - [x] **8.1 Impact check, page updates and page-by-page verification**
  - [x] **8.2 Desktop instructions for SC-002**
  - [x] **8.3 Final diff review (AC-021), tier list and final package**
  - [x] **8.4 Checkpoint: Product Owner runs SC-002 on the Ubuntu desktop VM; the result is recorded in `tests/status/TEST-STATUS-by-hand.md`**
  - **Verify (after full parent slice):** the Documentation validator; the complete `npm test` on this Mac (no new failure, no new exclusion), with the readiness, observation and terminal figures recorded beside the Linux ones; the final installed-package run; the diff review. Unlocks `SC-002` (first use on a real Linux desktop), run by hand under D-4: without a recorded run no page may claim a desktop or browser verification, and the slice does not close.
  - **Show-Runners (after tests pass):** None: no Show-Runner profile exists in this project (plan §7).

## Coverage

| Requirement | Delivered in | Verified in |
|---|---|---|
| FR-001 | 4 | 4, 6 (installed), 7 |
| FR-002 | 4 | 4 |
| FR-003 | 4 | 4, 8 (real opening) |
| FR-004 | 3, 4, 5 | 3, 4, 6 (SC-006) |
| FR-005 | 3 | 3, 4 (SC-005) |
| FR-006 | 3 | 3, 4 (SC-004) |
| FR-007 | 3 | 3, 4 (SC-005), 7 |
| FR-008 | 3 | 3 |
| FR-009 | 5 | 5, 6 |
| FR-010 | 5 | 5 |
| FR-011 | 4, 5 | 4, 5 (SC-003) |
| FR-012 | 5 | 5, 6 (SC-001, SC-006) |
| FR-013 | 5 | 5, 6 (Ubuntu) |
| FR-014 | 5 | 5 |
| FR-015 | 1, 6 | 1, 6, 7 |
| FR-016 | 6 | 6 |
| FR-017 | 2, 6, 7, 8 | 8 (closing list) |
| FR-018 | 2 | 2 and every Linux run after it |
| FR-019 | 1 | 1, 8 |
| FR-020 | 4 (help), 8 | 8 |

| Acceptance | Slices | | Acceptance | Slices |
|---|---|---|---|---|
| AC-001 | 4, 6, 7 | | AC-012 | 5 |
| AC-002 | 4 | | AC-013 | 5, 6 |
| AC-003 | 4, 8 | | AC-014 | 5 |
| AC-004 | 3, 4, 5 | | AC-015 | 1, 6, 7 |
| AC-005 | 3, 4 | | AC-016 | 6 |
| AC-006 | 3, 4 | | AC-017 | 2, 6, 7, 8 |
| AC-007 | 3, 4, 7 | | AC-018 | 2 (tooling), 3 to 6 (runs) |
| AC-008 | 3 | | AC-019 | 1, 8 |
| AC-009 | 5, 6 | | AC-020 | 4 (help), 8 |
| AC-010 | 5 | | AC-021 | 8 |
| AC-011 | 4, 5 | | | |

| Scenario | Slice that unlocks and runs it |
|---|---|
| SC-001 | 6 (and 7 on native runners) |
| SC-002 | 8 (by hand, V4) |
| SC-003 | 5 |
| SC-004 | 4 |
| SC-005 | 4 |
| SC-006 | 6 |

NFR-1 and NFR-2 are verified within slices 4 and 5, NFR-3 is measured in slices 3 to 5 and reported at slice 8, NFR-4 by the Node-version runs of slices 3 to 6, and NFR-5 in slices 1 and 6. BR-1 to BR-5 and AC-021 are checked at the slice 8 diff review. Dependency order: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 (7 needs only 2 and 6; 8 needs all).
