# 005-shared-presentation-package-and-appearance-export — Tasks (Vertical Slices)

Approved by the Product Owner on 2026-12-17, with decision [TD-1](#resolved-decision-td-1) and the execution allocation below. Breakdown of [02-plan.md](./02-plan.md) Revision 3 against [01-spec.md](./01-spec.md) Revision 4, [plan-contracts.md](./plan-contracts.md) and Sandbox S1 as approved in [02b-sandbox-notes.md](./02b-sandbox-notes.md). Coverage of every `FR-*`, `AC-*`, `SC-*`, browser check, S1 decision and Product Methodology obligation is in [tasks-traceability.md](./tasks-traceability.md).

24 parent slices complete Implement. The ordered releases, Reconcile and the Landing handover are [checkpoints after Implement](#checkpoints-after-implement), not slices: nothing in the slice list produces, tags, approves or hands over a release.

## How to execute a slice in a fresh session

Read, in order: the Story hub, this section, the slice, the slice's **Inputs**, and `03-implementation-log.md` (created by Slice 1; it holds what earlier slices did, measured and left). Load Fundamental Knowledge by the hub's tags, only as far as the slice needs. No earlier conversation is required.

These rules apply to every slice and are not repeated in them:

- **R-1 Operational checkpoint.** At the end of a parent slice Studio builds, its suites pass and it behaves as before, apart from changes this Story approves. Temporary states are only those plan §5 lists or a slice names, each recorded in the log with the slice that removes it.
- **R-2 Moved, not copied.** A module has one owner at the end of every slice (plan §1.2). In a moved test only import specifiers and path constants change. A guard that lists files is split or re-pointed so that the union of what it asserts is unchanged, and each such edit is entered in the log's **assertion change register**. Any other assertion change needs an approved behavior change behind it, or Product Owner direction.
- **R-3 Evidence.** Verification runs through `npm test` (recorded). Direct Vitest runs are for diagnosis only. Each gate also runs `npm run typecheck`, `npm run lint` and the Documentation validator (`npm test -- --workspace public-documentation`), and records commands, outcomes and durations in the log.
- **R-4 PM-1 in the same slice.** A slice that moves a file declared in `public-documentation/sources.json` repairs the declared path in that slice and keeps the recorded digests. No digest is refreshed during Implement; `verify-page` belongs to Reconcile.
- **R-5 Circuit breaker.** At most two failed attempts for a failing test, counted in the log and not reset by a new session, a new agent or a new invocation. At the second failure: stop and report. No test is deleted, skipped or weakened.
- **R-6 Duration.** Estimates below are estimates. A run estimated over 10 minutes needs the Product Owner's explicit authorization, either for that run or named in a group authorization. No code edits during a long run.
- **R-7 One writer.** Slices run one at a time in this working tree, including logically independent ones: they share the lockfile, package manifests and `studio.css`, and the test reporter records nothing if the tree changes during a run.
- **R-8 Settled inputs.** Sandbox decisions, contracts and plan decisions are not redesigned. Sandbox observations are not acceptance evidence. A need to change a requirement, a contract's meaning, a tolerance or a plan decision is a stop with a report.
- **R-9 No external operations.** No commit, tag, push, branch, worktree, ordered release, approval entry, publication or deployment. Landing and ClutchBook are never written. Dependency installation only where a slice names it.
- **R-10 Show-Runners.** No Show-Runner profile is configured for this project (plan, Grounding), so `None` below means no profile applies. If one exists when a slice starts, the protocol applies to user-facing slices.

- **R-11 Model.** A slice starts on the model and effort of its **Execution** field. Escalating to Opus is available for demonstrated architectural complexity or an unresolved implementation blocker, with the reason recorded in the log. A change of model resets nothing: failed-attempt counts stand, and a slice stopped by R-5 still needs Product Owner direction.

## Execution allocation

Approved by the Product Owner on 2026-12-17.

| Model and effort | Slices |
|---|---|
| Opus High (3) | 2, 6, 9 |
| Sonnet High (18) | 3, 4, 5, 7, 8, 10, 11, 12, 13, 14, 15, 17, 19, 20, 21, 22, 23, 24 |
| Sonnet Medium (2) | 16, 18 |
| Sonnet Low (1) | 1 |

## Sequence and groups

```text
G1  1 ─► 2 ─► 3 ─► 4 ─► 5                 baselines, browser-safe entries, package, harness
                         │
G2                       6 ─► 7 ─► 8 ─► 9  foundation move, snapshot, release support
                                   │
G3                                 10 ─► 11 ─► 12        world, windows
                                                │
                                                ├── CP-S2: Sandbox S2 decision (optional)
G4                                              13 ─► 14 ─► 15       commands, Preview, Source
                                                            │
G5                                                          16 ─► 17 ─► 18 ─► 19 ─► 20   S1 changes, motion, audit
                                                                                │
G6                                                                              21 ─► 22 ─► 23
                                                                                            │
G7                                                                                          24   C1 + manual comparison
```

The arrows are the recommended execution order under R-7. Each slice's **Dependencies** field holds its actual prerequisites, which are often fewer (for example 3 does not need 2, and 8 does not need 7); that is what allows reordering if a slice is stopped.

| Group | Slices | One authorization covers | Ends with |
|---|---|---|---|
| G1 | 1–5 | Implementation and gates; the full baseline run in Slice 1 (about 13 min); `npm install` for the new workspaces and `playwright-core` 1.63.0 | Studio drawing from shared appearance rules; a working browser harness |
| G2 | 6–9 | Implementation and gates; the read-only scratch compatibility run against Landing | Architecture checkpoint A: foundation in the package, first verified local artifact (partial entries), first compatibility record |
| G3 | 10–12 | Implementation and gates | Architecture checkpoint B: world and windows in the package. The S2 decision point |
| G4 | 13–15 | Implementation and gates | Architecture checkpoint C: every contract entry exists |
| G5 | 16–20 | Implementation and gates; Documentation page text edits where Studio's visible behavior changed | Every approved Studio-visible change implemented and measured |
| G6 | 21–23 | Implementation and gates, including browser runs | Full browser suite, contracts document, size and distribution evidence |
| G7 | 24 | The full closing suite (about 15–18 min) and `produce-local` | The verified local presentation artifact, waiting for the Product Owner's manual comparison |

Groups may be authorized singly or chained (G1–G2, G3–G4, G5–G6 are natural pairs). Chaining never merges gates: every parent slice keeps its own.

## Slice List

- [x] **1. Baseline and source-state record** (M0)
  - **Scope:** No production change. Re-establish the start record, measure what later slices are compared against, and create `03-implementation-log.md` with the sections the rules above use (per-slice evidence, failed attempts, assertion change register, temporary states).
  - **Inputs:** plan §5 M0, §8.7, §8.8; [discovery-source-state-and-architecture.md](./discovery-source-state-and-architecture.md); `tests/README.md`.
  - **Dependencies:** None
  - **Requirements:** FR-057, FR-059 (baseline part); AC-054
  - **Data & Classifications:** None
  - **Cross-Cutting:** `tests/status/TEST-STATUS.md` updated by the reporter only. Everything else N/A.
  - **Execution:** Sonnet, low effort
  - [x] **1.1 Record source state: revision, uncommitted paths, differences from R-T2, Node version, cached Playwright browser revisions**
  - [x] **1.2 Record Studio's build: sizes and digests of `index.html`, `studio.js`, `studio.css`, page build time, how to reproduce this build for the manual comparison in Slice 24, and the starting product inventory (`tools/distribution/contract/inventory.json`) that TD-1's delta is measured against**
  - [x] **1.3 Record golden values from the unmodified code: season, daylight, twilight and theme at a spread of instants, and every color the base palette will own, for Slice 4's equality tests**
  - [x] **1.4 Run and record the full baseline suite**
  - **Verify (after full parent slice):**
    - Automated and regression: `npm test` (full).
    - New evidence: baseline section of the log. No new tests.
    - Browser: none. Manual: none. `SC-*`: none, nothing changes.
    - Duration: about 13 min, **over 10 min: needs execution authorization**.
  - **Done when:** the log holds 1.1–1.4 and any pre-existing failure is reported as pre-existing, before any code changes.
  - **Show-Runners (after tests pass):** None; no profile is configured and nothing is user-facing.

- [x] **2. Browser-safe record reading and snapshot derivation** (M1, first part)
  - **Scope:** `@rdd-toolkit/methodology` `./records`, the schemas imports it needs, `@rdd-toolkit/core` `./browser` (read port split, walker, `snapshot/message.ts` moved out of Studio's server, in-memory port, `deriveSnapshot`). Studio's server re-pointed. Distribution inventory lists the new shipped modules. `shared/targets.ts` and `shared/languages.ts` are **not** moved here (Slice 4), because Studio's page imports them and has no permitted route to them yet.
  - **Inputs:** plan §1.1, §3.1, R-6, R-14; plan-contracts §4, §7.1, §7.2; `+technical/project-observation.md`, `+technical/workspace-architecture.md`, `+technical/distribution.md`.
  - **Dependencies:** 1
  - **Requirements:** FR-010; AC-008 (derivation and entry purity; Studio-equality completed in 7)
  - **Data & Classifications:** Synthetic project trees only (FR-056, file-tree class).
  - **Cross-Cutting:** Invariants *Shared Core*, *Filesystem truth*, *Distribution integrity*. No change to record semantics or operational Core behavior (D-6). TD-1: only the inventory changes this extraction strictly requires, each with its line in `verification/inventory-delta.md`.
  - **Execution:** **Opus, high effort.** A cross-package split whose failure mode is a silent change in what records mean, under the distribution closure rules.
  - [x] **2.1 Methodology and schemas pure subpath, with a purity guard and a planted `node:` sample**
  - [x] **2.2 Core read port split and `./browser`, with `readProjectRecords` behavior unchanged**
  - [x] **2.3 Move the records message into Core; re-point Studio's server**
  - [x] **2.4 In-memory port and `deriveSnapshot`, with accepted and refused file-tree fixtures run over both the memory port and the same tree on disk**
  - [x] **2.5 Distribution inventory entries for the new shipped modules, each with its path and reason in the inventory delta**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/methodology --workspace packages/schemas --workspace packages/core --workspace apps/studio --workspace tools/distribution`.
    - Regression: all existing suites of those workspaces, unmodified in assertion.
    - New evidence: purity guards; memory-port versus disk equality; derivation fixtures (unreadable, ambiguous, invalid, contract-less, byte-order mark, invalid UTF-8).
    - Browser: none. Manual: none. `SC-*`: none (pure backend, Test Pyramid Gate).
    - Duration: about 7–9 min.
  - **Done when:** `./browser` has no `node:` import in its closure, Studio's server produces the same records messages, and the distribution suites pass with no new third-party entry.
  - **Show-Runners (after tests pass):** None; not user-facing.

- [x] **3. Browser-safe agent invocation and command composition** (M1, second part)
  - **Scope:** `@rdd-toolkit/agents` `./invocation`: invocation modules, descriptors, `compose`, `offeredAgent`; operational adapters spread them; `apps/studio/src/server/commands.ts` calls them in place of its private copies. `shared/command-contract.ts` moves to agents when the page's imports of it are type-only; otherwise it moves in Slice 4 with the other shared modules.
  - **Inputs:** plan §3.1; plan-contracts §5.3, §7.3; `+product/agent-integrations.md`, `+technical/studio.md`.
  - **Dependencies:** 1
  - **Requirements:** FR-039 (composition part); AC-036 (server and entry parts)
  - **Data & Classifications:** None
  - **Cross-Cutting:** Invariants *Agent independence*, *Shared Core*, *Distribution integrity*. No operational capability exported (D-4). TD-1: inventory entries for added or relocated modules, each with its line in the inventory delta.
  - **Execution:** Sonnet, high effort
  - [x] **3.1 Extract the pure invocation members of both adapters**
  - [x] **3.2 Extract `compose` and `offeredAgent` and switch the server to them**
  - [x] **3.3 Closure guard: no detection, launch, session, contribution or file access; inventory entries**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/agents --workspace apps/studio --workspace apps/cli --workspace tools/distribution`.
    - Regression: existing adapter, composition, command and dispatch tests unmodified; the CLI's agent scenarios.
    - New evidence: compose equivalence for accepted and refused inputs per agent; closure guard with a planted sample.
    - Browser: none. Manual: none. `SC-*`: none.
    - Duration: about 8–10 min; re-estimate before running and apply R-6.
  - **Done when:** the exact command text, choices, notices and refusals are identical for both agents and come from one implementation.
  - **Show-Runners (after tests pass):** None; not user-facing.

- [x] **4. Presentation package and the appearance export** (M2, first part)
  - **Scope:** New workspace `packages/presentation` (manifest, build with the internal compile and specifier map, `CONTRACTS.md` draft, style, isolation and Sandbox-name guards). `./appearance` with `environmentAt`, `referenceValues` and its generator, `basePalette`, `base-palette.css`. Studio's theme, season, daylight, twilight, palette, wash and status colors read from it. `shared/targets.ts` and `shared/languages.ts` move to Core and reach the page through the package (non-contract internal route, logged as a temporary state until Slices 13 and 15 give them their final entries).
  - **Inputs:** plan §1.1, §1.4, §5 M2; plan-contracts §1–§3, §6; `+technical/visual-world.md`, `+technical/build-and-tooling.md`; golden values from Slice 1.
  - **Dependencies:** 2, 3
  - **Requirements:** FR-001, FR-006, FR-022, FR-023, FR-025, FR-026, FR-027, FR-028, FR-024 (rules part); AC-001, AC-020, AC-021, AC-023, AC-024, AC-025; NFR-005
  - **Data & Classifications:** None. `referenceValues` is generated from the rules.
  - **Cross-Cutting:** Invariants *Distribution integrity* (development dependency only), *Sandbox isolation*, *Presentation deliverables*. `npm install` to link the workspace. Palette coverage record `verification/palette-coverage.md`. TD-1: the relocated `shared/` modules are recorded in the inventory delta with both paths.
  - **Execution:** Sonnet, high effort
  - [x] **4.1 Workspace skeleton, build, guards with planted samples, inventory and boundary guards extended**
  - [x] **4.2 `environmentAt` and `referenceValues`; Studio's clock, sky and season consume them; no second implementation remains**
  - [x] **4.3 `basePalette` and `base-palette.css`; Studio's color sources read the same constants; coverage table**
  - [x] **4.4 Move `targets` and `languages` (and `command-contract` if Slice 3 left it); re-point server and page**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/presentation --workspace packages/core --workspace packages/agents --workspace apps/studio --workspace apps/sandbox --workspace tools/distribution`.
    - Regression: Studio's clock, seasons, palette, theme, page-build and CSP tests unmodified in assertion.
    - New evidence: equality with Slice 1's golden values; self-containment through `new Function` in the test; `toString()` limit; palette equality; guards. `./appearance` size recorded.
    - Browser: none. Manual: none. `SC-*`: none yet.
    - Duration: about 8–10 min; apply R-6.
  - **Done when:** Studio's environment and colors equal the golden values exactly and come only from `./appearance`. **Stop instead** if `environmentAt.toString()` cannot fit 2,048 bytes.
  - **Show-Runners (after tests pass):** None; no visible change and no profile configured.

- [x] **5. Browser test harness and the Studio layout baseline** (M2, second part)
  - **Scope:** New private workspace `tests/browser`: `playwright-core` 1.63.0 exact, loopback static server with the strict policy header, Studio launcher on a synthetic project with the fixture agent, injected clock and fixed time zone, violation, console and request recording, and a fixture-page builder that later slices use for contained-mode checks before the Sandbox consumer case exists. Capture the BC-01 baseline from Studio **before the foundation moves**.
  - **Inputs:** plan §8.3, §8.5; `tests/README.md`; `apps/studio/test/` helpers and `test/fixtures/agent/`.
  - **Dependencies:** 4
  - **Requirements:** FR-061 (harness part), FR-003 (baseline part)
  - **Data & Classifications:** Synthetic project only.
  - **Cross-Cutting:** Development dependency only, absent from the product package (GT-X1). Uses the cached browser builds; a browser download is a stop for authorization. No read of the Landing repository. `tests/README.md` is updated at Reconcile, not here.
  - **Execution:** Sonnet, high effort
  - [x] **5.1 Workspace, dependency and Chromium plus WebKit smoke under `npm test` discovery**
  - [x] **5.2 Studio launcher and fixture-page builder, with cleanup of every process it starts**
  - [x] **5.3 BC-01 measurement and committed baseline at 1280×800 and 800×600**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace tests/browser --workspace tools/distribution`.
    - Regression: distribution exclusion and inventory suites.
    - New evidence: BC-01 baseline, reproduced twice with no difference in each engine.
    - Browser: Chromium and WebKit. Manual: none. `SC-*`: none yet.
    - Duration: about 6 min.
  - **Done when:** BC-01 is deterministic on unchanged Studio and no process is left behind. **Stop instead** if an engine cannot launch from the cached builds.
  - **Show-Runners (after tests pass):** None; development tooling.

- [x] **6. Foundation moves into the package** (M3)
  - **Scope:** `apps/studio/src/page/world/` moves to `packages/presentation/src/foundation/` behind the internal `./foundation` entry; its guards move with it; pre-rendering couplings fixed (canvas, `matchMedia`); keyboard target made a parameter; `Region` introduced in `viewport` mode for Studio. The Sandbox world bridge re-points to the entry, including the extra `resizeRect` line S1 added (notes §5), so the S1 case keeps building.
  - **Inputs:** plan §1.2, §1.3, §5 M3 and bulk-import rule, R-3, R-4; plan-contracts §2; notes §5; `+technical/visual-world.md`.
  - **Dependencies:** 4, 5
  - **Requirements:** FR-002 (foundation part), FR-031, FR-032 (foundation styles), FR-033 (viewport mode), FR-034 (key target), FR-055 (bridge part); AC-028 (foundation part)
  - **Data & Classifications:** None
  - **Cross-Cutting:** CSP byte-identical. PM-1 path repair for `Cloud.tsx` (R-4). `./foundation` documented as internal.
  - **Execution:** **Opus, high effort.** The largest move (80 files, about 30 test files) and the point where positioning and stacking can regress invisibly to unit tests.
  - [x] **6.1 Move the files and tests; split the guards; fill the assertion change register**
  - [x] **6.2 Import-safe foundation in Node with no DOM, with planted-access tests**
  - [x] **6.3 Keyboard target parameter and `Region` viewport mode**
  - [x] **6.4 Sandbox bridge re-point**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/presentation --workspace apps/studio --workspace apps/sandbox --workspace tests/browser`.
    - Regression: all Studio page suites with specifier-only changes; Sandbox suite; page build and CSP tests.
    - New evidence: import and static-render tests without a DOM.
    - Browser: BC-01 against the Slice 5 baseline, both engines. Manual: none. `SC-*`: none yet.
    - Duration: about 8–10 min; apply R-6.
  - **Done when:** no foundation file remains under `apps/studio`, BC-01 matches within 0.5 px and `defaults.ts` values are unchanged.
  - **Show-Runners (after tests pass):** None; no profile configured.

- [x] **7. Snapshot contract** (M4)
  - **Scope:** `./snapshot`: types, `validateSnapshot` with rules `S1`–`S3`, `snapshotOf`, `deriveSnapshot` re-export. Studio's page builds a snapshot from its observed view and records and draws from it; `reduceFacts` delegates to the shared parser. Synthetic snapshot fixtures, including pairs used later for transitions.
  - **Inputs:** spec §6.2, §10.1; plan-contracts §4; plan §5 M4; `+technical/project-observation.md`.
  - **Dependencies:** 2, 6
  - **Requirements:** FR-007, FR-008, FR-009 (contract part), FR-010 (equality part), FR-011, FR-056 (snapshot classes); AC-006, AC-008 (Studio equality), AC-009
  - **Data & Classifications:** Synthetic fixtures only.
  - **Cross-Cutting:** Invariant *Filesystem truth*: validation reports and never repairs or defaults.
  - **Execution:** Sonnet, high effort
  - [x] **7.1 Types, rules and one refusing fixture per rule, bounds included**
  - [x] **7.2 Shared facts parser; Studio's page produces and draws from a snapshot**
  - [x] **7.3 Derivation-equals-Studio guard and equal-markup test**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/presentation --workspace packages/core --workspace apps/studio`.
    - Regression: `facts`, `observation`, `records`, `city` and `ongoing` suites unmodified in assertion.
    - New evidence: AC-006 fixtures in Node with no DOM; AC-008 guard; AC-009 markup equality.
    - Browser: none. Manual: none. `SC-*`: none yet.
    - Duration: about 5–7 min.
  - **Done when:** Studio draws from the snapshot with unchanged markup, and every contract rule has an accepting and a refusing fixture.
  - **Show-Runners (after tests pass):** None; no visible change.

- [x] **8. Release tool: build, pack and safety of a presentation artifact** (M5, first part)
  - **Scope:** `tools/presentation`: per-kind builder interface with the Documentation builder unchanged in behavior; presentation builder (two compiles and binding, fresh checks, pack, independent SHA-512); safety rules for the kind; version rule and carry-forward; `produce-local --presentation new`. Entries not yet provided are stubs marked so in the contract document.
  - **Inputs:** plan §3.2, §8.4; plan-contracts §1, §6; `PRODUCT_METHODOLOGY.md` PM-2; `+technical/public-documentation.md`.
  - **Dependencies:** 4, 6
  - **Requirements:** FR-048, FR-049 (packaging rules), FR-050; AC-044, AC-045, AC-046 (fresh build and local parts)
  - **Data & Classifications:** Crafted tarballs and fixture repositories in temporary directories. Tarball privacy scan applies.
  - **Cross-Cutting:** PM-2: fixture and `local` production only. No ordered production, no ledger entry in the repository, no Git mutation outside fixture repositories.
  - **Execution:** Sonnet, high effort
  - [x] **8.1 Builder interface refactor with IT-R1 to IT-R9 and GT-R1 to GT-R3 unchanged**
  - [x] **8.2 Presentation builder, binding and pack (IT-R10)**
  - [x] **8.3 Safety rules with one crafted unsafe tarball per rule (GT-R4)**
  - [x] **8.4 Version rule, carry-forward and `produce-local` (IT-R14)**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace tools/presentation --workspace packages/presentation`.
    - Regression: every existing release-tool test unmodified; committed releases byte-unchanged.
    - New evidence: IT-R10, IT-R14, GT-R4.
    - Browser: none. Manual: none. `SC-*`: none.
    - Duration: about 4–6 min.
  - **Done when:** `produce-local` writes a presentation artifact that passes its own safety rules from an uncommitted working tree, and Documentation production is unaffected.
  - **Show-Runners (after tests pass):** None; development tooling.

- [x] **9. Provenance, manifest activation and the first compatibility record** (M5, second part)
  - **Scope:** `studioBuiltFrom` provenance step (input identity plus byte-identical Studio builds); manifest version 1 activation in `presentation-releases/MANIFEST.md` and the tool, behind the `--compatibility` refusal; approval gating for the presentation kind; packed-artifact offline install; the scratch compatibility run against Landing's actual parser, gates and `precheck`, recorded in `verification/`.
  - **Inputs:** plan §6.1–§6.4, §11 PD-1, R-2, R-7; spec FR-051–FR-053; [handover-landing-coordination.md](./handover-landing-coordination.md).
  - **Dependencies:** 7, 8
  - **Requirements:** FR-051, FR-052, FR-053; AC-046 (carried release), AC-047, AC-048, AC-049, AC-058 (first run)
  - **Data & Classifications:** Existing releases read-only; fixture releases in scratch directories only.
  - **Cross-Cutting:** PM-2: every checkpoint preserved, internal and public decisions separate. Constitution *Presentation deliverables*: existing releases immutable. Landing read-only, `git status --porcelain` recorded equal before and after.
  - **Execution:** **Opus, high effort.** Provenance and release-integrity work, with a cross-repository compatibility claim.
  - [x] **9.1 Provenance step with its refusals (IT-R12)**
  - [x] **9.2 Manifest and ledger activation with existing lines re-serializing byte-equal (IT-R13)**
  - [x] **9.3 Production gating: approvals, `--compatibility`, public-presentation references (IT-R15)**
  - [x] **9.4 Packed artifact installed offline and imported in Node (IT-R11, BC-12)**
  - [x] **9.5 Scratch compatibility run against Landing and its record**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace tools/presentation --workspace packages/presentation --workspace tests/browser`.
    - Regression: `check` on the committed releases root unchanged; `presentation-1` to `presentation-5` byte-identical.
    - New evidence: IT-R11, IT-R12, IT-R13, IT-R15; compatibility record.
    - Browser: BC-12, both engines. Manual: none. `SC-*`: none.
    - Duration: about 8–10 min plus the one-off compatibility run (about 5 min, outside `npm test`); apply R-6.
  - **Done when:** a local artifact carrying the entries that exist so far passes provenance (i) and (ii), and the compatibility record exists. **Stop for a Product Owner decision** if the two Studio builds are not byte-identical (plan §6.2) or if activation needs an incompatible manifest change (D-3). If Landing's checkout is unavailable, stop at 9.5 and report; never simulate the run.
  - **Show-Runners (after tests pass):** None; development tooling.

- [x] **10. Two-city composition moves to `./world`** (M6, first part)
  - **Scope:** The composition modules of plan §1.2 move to the package; `CityWorld.tsx` becomes `World` drawing from a snapshot with consumer handlers; Studio keeps a thin adapter wiring its controllers; `.world-*` rules move to package stylesheets. Behavior-preserving: the new public controls come in Slice 11.
  - **Inputs:** plan §1.2, §5 M6; plan-contracts §5.1; spec §6.3; `+product/visual-world.md`, `+technical/visual-world.md`.
  - **Dependencies:** 6, 7
  - **Requirements:** FR-002 (composition part), FR-004, FR-014, FR-015, FR-018, FR-043 (world marker); AC-004, AC-013, AC-014, AC-017, AC-007 (drawing part)
  - **Data & Classifications:** Synthetic snapshots.
  - **Cross-Cutting:** Invariants *Methodology authority*, *Filesystem truth*. PM-1 path repairs for any declared source that moves. Investigate the possibly unset `--chip-hover` on `.world-shortcut-list` (plan §7.2): record the finding, change no settled behavior, register an Issue only if a defect is verified.
  - **Execution:** Sonnet, high effort
  - [x] **10.1 Move the pure mapping, words and recognition modules with their guards**
  - [x] **10.2 `World` with handler props (absent handler means not offered) and the Studio adapter**
  - [x] **10.3 Move the styles; controller-import and one-implementation guards**
  - [x] **10.4 `--chip-hover` investigation record**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser`.
    - Regression: `city`, `ongoing`, `versions`, `shortcuts`, `live`, `release-sequence`, `world-layout`, `city-measurement` and `search` suites with specifier-only changes.
    - New evidence: AC-007, AC-013, AC-014, AC-017 tests; guards.
    - Browser: BC-01, both engines. Manual: none. `SC-*`: none yet.
    - Duration: about 8–10 min; apply R-6.
  - **Done when:** Studio's world is drawn only by the package's `./world`, and no composition module is duplicated.
  - **Show-Runners (after tests pass):** None; no profile configured.

- [x] **11. `./world` consumer interface and contained mode** (M6, second part)
  - **Scope:** Controlled and uncontrolled place, `WorldHandle`, `userNavigation`, observation and transition events, failure handler, injected time and environment, forced reduced motion, `layout="contained"` with region measurement and region-scoped keys for the world. Every addition is optional and leaving it out is Studio's behavior (BR-005).
  - **Inputs:** plan §1.3, §1.4; plan-contracts §5.1, §5.5; spec §6.3, §6.4, §10.2, §10.3.
  - **Dependencies:** 10
  - **Requirements:** FR-012, FR-013, FR-016, FR-017, FR-019, FR-020, FR-024, FR-033 (world), FR-034 (world); AC-010, AC-011, AC-012, AC-015, AC-016, AC-018, AC-022
  - **Data & Classifications:** Synthetic snapshot pairs.
  - **Cross-Cutting:** `CONTRACTS.md` draft updated for `components` as the surface lands. CSP unchanged.
  - **Execution:** Sonnet, high effort
  - [x] **11.1 Controlled navigation, handle and observation**
  - [x] **11.2 Transition events, cancellation on reset and failure containment**
  - [x] **11.3 Injected time and environment, forced reduced motion, visibility renewal**
  - [x] **11.4 Contained layout and region-scoped keyboard for the world**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser`.
    - Regression: Studio's navigation, gesture-guard, clock and motion tests unmodified in assertion.
    - New evidence: AC-010, AC-011, AC-012, AC-015, AC-016 per snapshot pair, AC-018, AC-022.
    - Browser: BC-05 for the world on the fixture page, both engines; BC-01. Manual: none. `SC-*`: none yet (journeys run in 21 and 22).
    - Duration: about 8 min.
  - **Done when:** each listed operation is observable through the public interface, and Studio passes with no new prop set.
  - **Show-Runners (after tests pass):** None; no profile configured.

- [x] **12. Frames and arrangement rules move to `./windows`** (M7)
  - **Scope:** Contract exports for the frames; `DocumentLayer`, `CloudPuff`, the terminal cloud frame with a consumer body and the `Region` shell move; arrangement rules exported; `rect` and `onRectChange` on every frame; contained layout for frames. Studio's `WorldLayout.tsx` keeps controller glue only. The move and resize pad is **not** added here (Slice 17).
  - **Inputs:** plan §1.2, §5 M7; plan-contracts §5.2; spec §6.5, §10.4; `+product/studio.md`.
  - **Dependencies:** 10, 11
  - **Requirements:** FR-029, FR-030 (controlled props), FR-033 (frames), FR-036, FR-043 (windows marker); AC-026, AC-027 (controlled), AC-030, AC-033
  - **Data & Classifications:** None
  - **Cross-Cutting:** PM-1 path repair if `WorldLayout.tsx` declarations are affected. No emulator or document body in `./windows`.
  - **Execution:** Sonnet, high effort
  - [x] **12.1 Arrangement rules and frame exports with consumer bodies**
  - [x] **12.2 Move the document layer, cloud frame and puff; Studio glue**
  - [x] **12.3 Controlled rectangles and contained clamping**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser`.
    - Regression: `documents-layer`, `documents-windows`, `porthole`, `slim-cloud`, `porthole-contrast`, `terminal-render`, `working-tree` suites.
    - New evidence: AC-026, AC-027 (controlled part), AC-030, AC-033 at viewports below and above 900 px.
    - Browser: BC-01, both engines. Manual: none. `SC-*`: none yet.
    - Duration: about 8 min.
  - **Done when:** Studio's windows and clouds are the exported frames, at unchanged positions.
  - **Show-Runners (after tests pass):** None; no profile configured.

- [x] **13. Board, letter and suggestions move to `./commands`** (M8)
  - **Scope:** Story Actions Board, Paper composer with flight, draft and suggestion functions and their styles move; composition re-exported from the agents entry; Studio's `CommandLayer.tsx` adapts its controller to callbacks; listeners attach only while open and focus returns to the opener.
  - **Inputs:** plan §1.2, §1.3, §5 M8, R-8; plan-contracts §5.3; spec FR-037–FR-039; `+product/studio.md`, `+methodology/distributed-methodology.md`.
  - **Dependencies:** 3, 6, 11
  - **Requirements:** FR-034 (dialogs), FR-037, FR-038, FR-039 (suggestions and page part), FR-043 (marker), FR-056 (board and letter fixtures); AC-031, AC-034, AC-035, AC-036 (page part)
  - **Data & Classifications:** Synthetic board and letter fixtures.
  - **Cross-Cutting:** Invariant *Methodology authority*: `guide` decisions unchanged on the existing fixtures. PM-1 path repairs for `PaperComposer.tsx`, `StoryBoard.tsx`, `composer.ts`, `guided.ts`.
  - **Execution:** Sonnet, high effort
  - [x] **13.1 Suggestion and draft functions, with decision-equality guard**
  - [x] **13.2 Board and letter components; Studio's adapter; listener scoping**
  - [x] **13.3 No-dispatch and no-protocol guards; declared source paths repaired**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser`.
    - Regression: `apps/studio/test/page/commands/*` with specifier-only changes; Studio's dispatch suites.
    - New evidence: AC-031, AC-034, AC-035, AC-036 guards.
    - Browser: BC-06 for board and letter; BC-05 extended to closed dialogs; both engines. Manual: none. `SC-*`: none yet.
    - Duration: about 7–9 min.
  - **Done when:** Studio's board and letter are the exported components and neither contains a dispatch or protocol identifier.
  - **Show-Runners (after tests pass):** None; no profile configured.

- [x] **14. Markdown Preview moves to `./preview`** (M9, first part)
  - **Scope:** `markdown.ts`, `slug.ts`, `Preview.tsx`, `highlight.ts`, `preview.css` with the specificity-preserving selector rewrite and the Preview rules of `studio.css`; Studio's Preview becomes the entry. PD-1 Markdown and highlighting dependencies declared exact.
  - **Inputs:** plan §1.3 *Styles*, §5 M9, R-5, §11 PD-1; plan-contracts §1, §5.4; spec FR-040.
  - **Dependencies:** 5, 6, 13
  - **Requirements:** FR-032 (Preview styles), FR-040, FR-056 (Preview fixtures); AC-037
  - **Data & Classifications:** Synthetic Markdown fixtures, hostile content included.
  - **Cross-Cutting:** Raw HTML stays text, images are never loaded. The byte-pin test is replaced only by the approved transformation test. `Q-032` unchanged.
  - **Execution:** Sonnet, high effort
  - [x] **14.1 Move the render model and component with link and anchor handlers**
  - [x] **14.2 Stylesheet transformation and its test**
  - [x] **14.3 Switch Studio's Preview to the entry; exact dependencies declared**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser`.
    - Regression: `markdown`, `slug`, `highlight`, `documents-render`, `documents-links`, `preview-styles` (per plan R-5), page build and CSP.
    - New evidence: AC-037 fixtures and guard.
    - Browser: BC-09 (computed styles, approved sheet versus transformed sheet) and BC-01, both engines. Manual: none. `SC-*`: none yet.
    - Duration: about 8 min.
  - **Done when:** the v3/003 fixtures have equal computed styles and Studio's Preview is the entry.
  - **Show-Runners (after tests pass):** None; no profile configured.

- [x] **15. Read-only Source view moves to `./source`, with one CodeMirror instance** (M9, second part)
  - **Scope:** `SourceView` and `sourceExtensions`; Studio's editable editor composes its editing extensions on the shared base; CodeMirror dependency set fixed from actual imports; closure and single-instance guards.
  - **Inputs:** plan §1.2, §11 PD-1, R-1; plan-contracts §1, §5.4; spec FR-041, FR-049; `+technical/distribution.md`.
  - **Dependencies:** 14
  - **Requirements:** FR-005 (entry independence), FR-041, FR-049 (dependency isolation), FR-044 (CodeMirror confinement); AC-038, AC-068 (closure, independence and single-instance parts)
  - **Data & Classifications:** None
  - **Cross-Cutting:** Invariant *Distribution integrity*: product third-party inventory unchanged. PM-1 path repair for `editor-config.ts` if declared paths change.
  - **Execution:** Sonnet, high effort
  - [x] **15.1 `sourceExtensions` and read-only `SourceView` with edit refusals**
  - [x] **15.2 Studio's editor on the shared base, mounted together with `SourceView` in a test**
  - [x] **15.3 Per-entry closure guard and one-instance guard on Studio's page build**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tools/distribution --workspace tests/browser`.
    - Regression: `editor-config` and the document session, save and render suites; page build and CSP.
    - New evidence: AC-038 refusals (keyboard, paste, drop, programmatic); closure and one-instance guards.
    - Browser: BC-01, both engines; a lightweight entry's load requests no Markdown, CodeMirror or Lezer module. Manual: none. `SC-*`: none yet.
    - Duration: about 9–10 min; apply R-6.
  - **Done when:** Studio edits and saves as before, `SourceView` refuses every edit, and exactly one instance of each CodeMirror core module is resolved.
  - **Show-Runners (after tests pass):** None; no profile configured.

- [x] **16. The way back's approved colors** (M10, `Q-020`)
  - **Scope:** Move `candidate/wayBack.ts` into the package and make `BackSign` read it, with the exact values of notes §2.1: faces, ink, rim, drop, "BACK" opacity 1, hover 0.05. Shape, place, poles, motion and the 3 px nudge unchanged. The case's review-only CSS is not carried over. Other users of the shared sage tone and `label.plate`, the road included, keep their colors.
  - **Inputs:** notes §2.1, §3, §5; spec FR-046; plan §4; `+product/visual-world.md` (Contrast).
  - **Dependencies:** 5, 10
  - **Requirements:** FR-046 (`Q-020` part); AC-042 (contrast part)
  - **Data & Classifications:** None
  - **Cross-Cutting:** Studio-visible, approved by D-7 and S1. PM-1: update a public page only if it states the sign's colors; otherwise record "none". `Q-020`'s status is **not** changed here; it is proposed at Reconcile.
  - **Execution:** Sonnet, medium effort
  - [x] **16.1 Tokens into the package and `BackSign` reading them**
  - [x] **16.2 Contrast test over every reference instant, both themes, every season and season blend, for the name, "BACK" and the hovered state, including twilight**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser`.
    - Regression: scene, palette and seasons suites.
    - New evidence: contrast test with the measured minimum recorded (must be at least 4.5:1).
    - Browser: BC-08 for the way back, computed in both engines, in Studio and on the fixture page. Manual: none; the look is approved. `SC-*`: none yet.
    - Duration: about 6 min.
  - **Done when:** the real sign renders the approved values in Studio and in a consumer page and measures at least 4.5:1 throughout.
  - **Show-Runners (after tests pass):** None; user-facing, but no profile is configured.

- [x] **17. Move and resize without dragging** (M10)
  - **Scope:** Move `candidate/arrange.ts`, `ArrangeControl.tsx` and `arrange.css` into `./windows`, unchanged but for import paths. Wire the four-arrow key into **every** `FloatingWindow` title bar (pinned and unpinned document windows and Working Tree Review) and into the Porthole cloud through a keys slot, open and wrapped. The wrapped move bounds become one rule shared by the drag and the pad. Behavior exactly as notes §2.2.
  - **Inputs:** notes §2.2, §5; spec FR-030; plan §4; `+product/studio.md`, `+product/visual-world.md`.
  - **Dependencies:** 5, 12, 13
  - **Requirements:** FR-030, FR-045 (frame controls); AC-027
  - **Data & Classifications:** None
  - **Cross-Cutting:** Studio-visible, approved by D-7 and S1. Dragging unchanged. PM-1: update public Documentation statements about moving or resizing windows and clouds where they exist, and run the validator; digests are refreshed only at Reconcile.
  - **Execution:** Sonnet, high effort
  - [x] **17.1 Pure step maths and pad in the package: 24 px step, far edge then near edge, limit messages, pad fixed where it opened**
  - [x] **17.2 Keys in the title bars and the cloud's keys slot, wrapped form move-only**
  - [x] **17.3 Keyboard and focus: Enter opens with focus inside, arrows move, Shift + arrows resize, Escape and Done return focus to the key; keys do not reach the world or the terminal**
  - [x] **17.4 SC-002 as a browser test; affected Documentation statements**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser`.
    - Regression: frame, document-layer, porthole, working-tree and terminal suites.
    - New evidence: unit tests for steps, clamping and limits; component tests for names, roles and focus.
    - Browser: BC-02 and **SC-002**, both engines. Manual: none; the interaction is approved. 
    - Duration: about 8–10 min; apply R-6.
  - **Done when:** each frame and both cloud forms can be arranged by clicks alone and by keyboard alone, within the same limits as dragging.
  - **Show-Runners (after tests pass):** None; user-facing, but no profile is configured.

- [ ] **18. Carousel option and the contained world's approved layout** (M10)
  - **Deferred (Product Owner, 2026-12-25):** not implemented and no longer in this Story's scope; its work is carried by Issue [`Q-092`](../../ISSUES.md).
  - **Scope:** Move `candidate/CarouselControls.tsx`, `carousel.css` and the `worldFit` and `wayBackHeight` parts of `candidate/region.tsx` into the package. `carouselControls` on `World`, default `false`, not set by Studio. In `layout="contained"` only: below 640 px of region width the picture is laid out at 640 px and scaled as one, with chrome, way back, chips, windows and pad unscaled. The way back's board stands 58 px above the region's bottom border when the region is narrower than 900 px **and** the chips are shown; otherwise 72 px.
  - **Inputs:** notes §2.3, §2.4, §5, §7; spec FR-064, FR-066; plan-contracts §5.1.
  - **Dependencies:** 5, 11, 12, 16
  - **Requirements:** FR-062 (container and carousel rows), FR-064, FR-066 (world part); AC-064
  - **Data & Classifications:** Synthetic snapshots.
  - **Cross-Cutting:** Studio must not change, including in a browser window narrower than 640 px. Studio's SC 2.5.7 carousel limitation stays recorded and is not counted as resolved.
  - **Execution:** Sonnet, medium effort
  - [ ] **18.1 Carousel chips behind the option, with journey words at a city's root and dimmed dead ends**
  - [ ] **18.2 `worldFit` in contained mode, with tests on both sides of 640 px and in viewport mode**
  - [ ] **18.3 Way-back offset, with all four combinations of narrow or wide and chips on or off asserted**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser`.
    - Regression: navigation and world-layout suites.
    - New evidence: AC-064 unit and component tests, option off rendering nothing; fit and offset tests.
    - Browser: BC-03 and BC-01, both engines; 58 px and 72 px measured on the fixture page. Manual: none; the look is approved. `SC-*`: none yet.
    - Duration: about 8 min.
  - **Done when:** a contained page shows the S1-approved layout from package code and Studio renders nothing new.
  - **Show-Runners (after tests pass):** None; no profile is configured.

- [ ] **19. Ambient pause, suspension while hidden and touch** (M10)
  - **Deferred (Product Owner, 2026-12-25):** not implemented and no longer in this Story's scope; its work is carried by Issue [`Q-092`](../../ISSUES.md).
  - **Scope:** `motion.ambient` pause for CSS, SMIL and scripted ambient movement; suspension while the document is hidden; pointer and touch handling for carousel, journey, entries and frames with the existing thresholds and clamping. No pause control in Studio.
  - **Inputs:** plan §1.4; spec FR-021, FR-063, FR-065, §10.3.
  - **Dependencies:** 11, 12, 17, 18
  - **Requirements:** FR-021, FR-062 (touch, hidden and pause rows), FR-063, FR-065; AC-019, AC-063, AC-065
  - **Data & Classifications:** None
  - **Cross-Cutting:** Nothing visible changes in Studio. Nothing scheduled at rest except the clock and unpaused ambient animations.
  - **Execution:** Sonnet, high effort
  - [ ] **19.1 Ambient pause and resume across CSS, SMIL and the animator**
  - [ ] **19.2 Hidden-document suspension and renewal, with a scheduler test**
  - [ ] **19.3 Touch paths for carousel, journey, entries, frames and the pad**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser`.
    - Regression: Studio's input, gesture-guard and motion tests unmodified in assertion.
    - New evidence: AC-019, AC-065 scheduler test.
    - Browser: BC-04, BC-10, BC-11 (Chromium with CDP touch, WebKit with synthesized touch pointers, plan R-12). Manual: a real touch device is optional and otherwise recorded as not performed. `SC-*`: none yet.
    - Duration: about 9–10 min; apply R-6.
  - **Done when:** paused and hidden states are observed in both engines and Studio's mouse, wheel and key paths are unchanged.
  - **Show-Runners (after tests pass):** None; no profile is configured.

- [ ] **20. Accessibility audit of the shared entries** (M10)
  - **Deferred (Product Owner, 2026-12-25):** not implemented and no longer in this Story's scope; its work is carried by Issue [`Q-092`](../../ISSUES.md).
  - **Scope:** Contrast over the appearance model, roles, names, states and focus order of every shared control, and the WCAG 2.2 AA audit record in `verification/accessibility.md`, with automated evidence and assistive-technology verification in separate sections.
  - **Inputs:** spec FR-045, FR-046, FR-061, FR-062; plan §4, §7.2, §8.6; [discovery-consumer-requirements.md](./discovery-consumer-requirements.md); `+product/visual-world.md`; the v3 `ISSUES.md`.
  - **Dependencies:** 13, 14, 15, 16, 17, 18, 19
  - **Requirements:** FR-045, FR-046 (audit part), FR-061 (accessibility evidence), FR-062; AC-041, AC-042 (audit part), AC-061, AC-062
  - **Data & Classifications:** None
  - **Cross-Cutting:** A remaining gap is fixed within approved scope or registered as an Issue under the registry rules, including Studio's carousel SC 2.5.7 gap if confirmed. A fix that would change settled design is a stop. Likely repeats are checked against existing Issues first.
  - **Execution:** Sonnet, high effort
  - [ ] **20.1 Contrast assertions at reference instants and extremes, both themes, every season**
  - [ ] **20.2 ARIA snapshots and focus behavior in both engines**
  - [ ] **20.3 Audit record, gap dispositions and the allocation review against the coordination handover**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser`.
    - Regression: chrome, porthole-contrast and world-layout contrast tests.
    - New evidence: AC-041 tests; audit record; allocation review.
    - Browser: BC-06, BC-07, BC-08, both engines. Manual: VoiceOver is listed for the Product Owner at Slice 24 and recorded as not performed until then. `SC-*`: none yet.
    - Duration: about 8 min.
  - **Done when:** every listed criterion has a result and every gap a disposition, with no automated result described as assistive-technology verification.
  - **Show-Runners (after tests pass):** None; no profile is configured.

- [x] **21. Sandbox consumer case and the consumer journeys** (M11, first part)
  - **Scope:** Replace the S1 review case in `apps/sandbox/src/experiments/v2.2/002-shared-presentation/` with a case that imports contract entries only, with synthetic snapshots and no server. Remove `candidate/`, the review-only CSS and the extra bridge line once nothing uses them. Translate SC-001 and SC-003 into browser tests against the case's build.
  - **Inputs:** plan §8.3 SC-001, SC-003, §9, §5 M11; spec FR-055; notes §5.
  - **Dependencies:** 9, 13, 14, 15, 18, 19
  - **Requirements:** FR-055, FR-056 (remaining use), FR-061 (journeys); AC-052, AC-053
  - **Data & Classifications:** Synthetic only.
  - **Cross-Cutting:** Invariant *Sandbox isolation*; NFR-008. The Sandbox `README.md` entry for the case is updated. S1's approval record in the notes is history and is not edited.
  - **Execution:** Sonnet, high effort
  - [x] **21.1 Consumer case on public entries, with an import guard**
  - [x] **21.2 Candidate and bridge cleanup**
  - [x] **21.3 SC-001 and SC-003 browser tests**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace apps/sandbox --workspace packages/presentation --workspace tests/browser`.
    - Regression: existing Sandbox tests; older cases still build through the bridge.
    - New evidence: import guard; fixture-class usage check (AC-053).
    - Browser: **SC-001, SC-003**, both engines. Manual: none.
    - Duration: about 6–8 min.
  - **Done when:** a page that knows only the public entries renders, navigates and plays transitions under the strict policy.
  - **Show-Runners (after tests pass):** None; no profile is configured.

- [x] **22. Remaining browser scenarios: environment, isolation and security** (M11, second part)
  - **Scope:** SC-004, SC-005 and SC-006 as deterministic browser tests against the consumer case, the source and built-output isolation guards completed for every entry, and the generated absent-identifier list.
  - **Inputs:** plan §8.2, §8.3; plan-contracts §5.5; spec FR-035, FR-042, FR-044, FR-066, NFR-001–NFR-003.
  - **Dependencies:** 20, 21
  - **Requirements:** FR-035, FR-042, FR-044, FR-061, FR-066; AC-029, AC-032, AC-039, AC-040, AC-057, AC-060, AC-066
  - **Data & Classifications:** Synthetic, hostile Markdown and names included.
  - **Cross-Cutting:** Invariants *Local-first*, *Project isolation*, *Presentation deliverables*. Studio's policy and headers byte-identical.
  - **Execution:** Sonnet, high effort
  - [x] **22.1 Isolation, style, CSP and identifier guards on sources and built entries, one planted sample per rule**
  - [x] **22.2 SC-004 (320 px, 200 % text, motion, visibility, night)**
  - [x] **22.3 SC-005 and SC-006**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser`.
    - Regression: the complete browser workspace, SC-001 to SC-003 and every BC.
    - New evidence: guards; wall time of the full browser suite against the 5-minute target.
    - Browser: **SC-004, SC-005, SC-006**, both engines. Manual: none.
    - Duration: about 8–10 min; apply R-6.
  - **Done when:** all six scenarios pass in both engines and every planted forbidden construct is reported.
  - **Show-Runners (after tests pass):** None; no profile is configured.

- [x] **23. Contracts document, size budgets and distribution integrity** (M11, third part)
  - **Scope:** Final `CONTRACTS.md` for the three contracts at major 1 with its exports-equal-document test, `THIRD-PARTY-NOTICES.md`, the size table with regression guards, installed versus executable payload, verification of the assembled and installed product package, and reconciliation of `verification/inventory-delta.md` with the actual difference from Slice 1's starting inventory. Remove every remaining temporary state from the log.
  - **Inputs:** plan §8.7, §11 PD-1; plan-contracts §2–§6; spec FR-047, FR-054, FR-059; `tests/README.md` distribution section.
  - **Dependencies:** 15, 22
  - **Requirements:** FR-002 (complete guard), FR-003 (suites), FR-005, FR-043, FR-047, FR-049 (notices), FR-054, FR-059; AC-002, AC-005, AC-043, AC-050, AC-051, AC-056, AC-068 (assembled and record parts); NFR-004, NFR-006, NFR-007, NFR-009
  - **Data & Classifications:** Tarball privacy scan.
  - **Cross-Cutting:** `./foundation` excluded from the `components` contract and marked "do not use". Size tolerances change only with the Product Owner's agreement. `verification/sizes.md`.
  - **Execution:** Sonnet, high effort
  - [x] **23.1 Contracts document and its equality test**
  - [x] **23.2 Size measurements against Slice 1's baseline, and the +10 % guards**
  - [x] **23.3 Product package: assembly, third-party list, inventory delta equal to the actual difference with a reason per first-party file, installed Studio checks that need no browser**
  - **Verify (after full parent slice):**
    - Automated: `npm test -- --workspace packages/presentation --workspace tools/presentation --workspace tools/distribution`.
    - Regression: GT-X1 and the distribution suites.
    - New evidence: AC-043 test; size record; installed checks.
    - Browser: none (covered by 22). Manual: none. `SC-*`: none.
    - Duration: about 8–10 min; apply R-6.
  - **Done when:** every entry, export and rule in the contract document matches the build, sizes are inside tolerance, and the distribution differs from its starting state only as TD-1 permits, with nothing unexplained by the inventory delta. **Stop instead** if a tolerance is exceeded or a distribution change falls outside TD-1.
  - **Show-Runners (after tests pass):** None; no profile is configured.

- [x] **24. Verified local presentation artifact and Studio comparison** (M12, checkpoint C1)
  - **Scope:** No new feature. Produce the complete artifact with `produce-local`, run provenance (i) and (ii) and the compatibility run on it, run the full suite, assemble the brief T-2 §7 evidence draft and the delivery-chain record for step 1, and prepare the Product Owner's before-and-after comparison of Studio on a synthetic project with exact steps.
  - **Inputs:** plan §6.2, §6.4, §6.5 C1, §8.5, §8.6; Slice 1's baseline; the whole implementation log.
  - **Dependencies:** 23
  - **Requirements:** FR-003 (manual part), FR-050, FR-051, FR-052 (final run), FR-058 (Implement's part), FR-060 (step 1), FR-061 (records), FR-067; AC-003, AC-053, AC-055 (Implement's part), AC-058 (final run), AC-059 (step 1), AC-061, AC-067, AC-068 (offline and Landing parts on the final artifact)
  - **Data & Classifications:** Synthetic project; a `local` artifact outside `presentation-releases/`. Bulky evidence stays outside tracked files.
  - **Cross-Cutting:** PM-1: validator passes and every moved declaration is valid (drift expected, invalid not). PM-2: `local` only; no ledger entry, approval or tag. Coordination handover updated with actual entry names; Landing's `git status` unchanged.
  - **Execution:** Sonnet, high effort, plus **manual Product Owner work** (24.3)
  - [x] **24.1 Full recorded suite**
  - [x] **24.2 `produce-local`, provenance and final compatibility run; evidence pack**
  - [x] **24.3 Product Owner: compare Studio before and after; VoiceOver if wanted. Outcomes recorded in `tests/status/TEST-STATUS-by-hand.md`, each as performed or not performed**
  - **Verify (after full parent slice):**
    - Automated and regression: `npm test` (full, all workspaces including the browser suite).
    - New evidence: artifact identity and integrity, provenance result, compatibility record, evidence pack.
    - Browser: the complete suite, as part of the full run. `SC-*`: SC-001 to SC-006 on final content.
    - Manual: **the Studio comparison is required (AC-003)**, about 15–20 min of the Product Owner's time. VoiceOver is reported either way (AC-061).
    - Duration: about 15–18 min for the suite, **over 10 min: needs execution authorization**; about 5 min for production and the compatibility run.
  - **Done when:** the local artifact is verified on final content and the Product Owner's comparison finds no unapproved difference. This completes **implementation only**: no release exists yet and Landing is not unblocked.
  - **Show-Runners (after tests pass):** None; no profile is configured.

## Scope adjustment of 2026-12-17

By the Product Owner's decision ([log](./03-implementation-log.md#product-owner-decision-2026-12-17-first-release-priority)), Slices 18, 19 and 20 are **not implemented** in this release and stay unchecked above, and Slice 17 keeps its implementation with 17.4 open. Slices 21 to 24 run **without** the unfinished accessibility functionality and the checks that depend on it. Nothing below changes a requirement, a contract's meaning or a plan decision: it states what these slices do not claim. The unfinished work is carried by the version transition, not by a new process.

- **21:** the consumer case uses contract entries only. SC-001 omits the carousel control's "next" button and the touch drag (slices 18 and 19): the journey is started by the existing pointer drag. SC-003 is complete. The S1 candidates for the carousel and the contained layout stay in the case folder as the source of Slices 18 and 19, so they are not removed; the unused bridge line and the review furniture of completed slices are.
- **22:** SC-004 keeps the night environment, the `ui` switch without a color transition and the way back's contrast; the 320 px and 200 % layout, ambient pause and hidden-page steps belong to Slices 18 and 19. SC-005, SC-006 and the isolation guards are complete.
- **23:** the contracts document states what the entries provide; `carouselControls`, `motion.ambient`, hidden-page suspension and the narrow-container scaling are listed as not provided. The `studio.js` overrun is recorded as a measurement with the Product Owner's exception, not as a stop.
- **24:** the full run, `produce-local`, provenance, the compatibility run and the evidence pack are done on the content that exists. The Studio comparison (24.3) stays the Product Owner's. Implement does not become `Completed`.

## Scope decision of 2026-12-25

By the Product Owner's decision at Reconcile, Slice 17 is complete ([evidence](./03-implementation-log.md#slice-17-completed-2026-12-25)) and Slices 18, 19 and 20 are deferred and leave this Story's scope. They stay unchecked because they were not done. Issue [`Q-092`](../../ISSUES.md) carries their work. The statements above and in the slices that the unfinished work is carried by the version transition are history.

## Product Owner checkpoints

| ID | When | What is asked | Blocks |
|---|---|---|---|
| CP-T | Done, 2026-12-17 | Breakdown approved and TD-1 decided (Option A). This is not an execution authorization | Nothing |
| CP-G1…G7 | Before each group, or once for a chain | Execution authorization, including any named run over 10 minutes (Slices 1 and 24 are known) | That group |
| CP-A / B / C | After Slices 9, 12 and 15 | Nothing by default: architecture and migration checkpoints, reported in the log. Implement continues if the next group is already authorized | Nothing |
| CP-S2 | After Slice 12 (M7) | Whether to hold Sandbox S2 on the real package. A separate decision; **not granted by approving these Tasks**. With no decision, Implement continues without S2 | Nothing, unless the Product Owner orders S2 |
| CP-M | Slice 24 | The manual Studio before-and-after comparison; VoiceOver if wanted | Implement `Completed` |
| CP-I … CP-H | After Implement | The release chain, Reconcile and the handover ([below](#checkpoints-after-implement)) | Story closure |
| Stops | Any time | Circuit breaker; non-identical provenance builds; an incompatible manifest change; a distribution change outside TD-1; a tolerance exceeded; a browser download needed; anything R-8 names | The affected slice |

## Checkpoints after Implement

Plan §6.5, C2 to C6, unchanged. They are listed so that completion is not mistaken for release or adoption. **None is authorized by approving these Tasks**, and each release operation needs its own explicit authorization (D-8, PM-2).

| ID | Step | Who | Obligations and evidence | State it establishes |
|---|---|---|---|---|
| CP-I | **C2** Internal release (expected `presentation-6`) | Product Owner authorizes approval entry, commit, tag, production and committing the result; an agent operates the tool | PM-2; FR-050, FR-051, FR-053, FR-060 step 2; AC-046, AC-047, AC-049, AC-059 step 2; brief T-2 §7 items 1–6 | An internal release exists and is verified |
| CP-R | **C3** Reconcile, first part, with the final currency assessment | `/rdd-reconcile`, with the Product Owner's commits before `verify-page` | PM-1; FR-058, AC-055: Fundamental updated, impact check, every affected page re-verified, validator. `Q-020` proposed for resolution with Slice 16's evidence. If content changes, a new internal release is produced and verified first | Knowledge and Documentation are current |
| CP-P | **C4** Public-presentation decision | Product Owner only | PM-2: currency assessment, pre-publication verification, editorial statement; AC-059 step 3 | Permission to produce the public-presentation release, nothing more |
| CP-F | **C5** Public-presentation release (expected `presentation-7`) | Product Owner authorizes each operation | PM-2; FR-060 step 4; AC-049, AC-059 step 4 | A public-presentation release exists |
| CP-H | **C6** Final release verification and Landing handover | Agent verifies read-only; Product Owner accepts the handover | FR-060 step 5, FR-067; AC-059 complete, AC-067; provenance recomputed from the release directory; local-only tags stated; A-2 and A-9 restated | The Story may close. **Landing's adoption is Landing's own work and is not part of it** |

## Resolved decision TD-1

**TD-1. The product inventory wording in FR-054 and AC-050. Resolved 2026-12-17: Option A.**

- **What it was.** Spec Revision 3 limited inventory changes to the bytes of the page's built files, while the approved plan adds and relocates shipped first-party modules that `tools/distribution/contract/inventory.json` lists file by file.
- **Decided.** The wording is corrected in spec Revision 4 (FR-054, AC-050, §12.5) and plan Revision 3 (§11). Permitted and prohibited changes are stated there and not repeated here.
- **What it asks of the slices.** Slice 1 records the starting inventory; Slices 2, 3 and 4 record each added, removed or relocated file with its reason in `verification/inventory-delta.md`, as does any later slice that changes the inventory; Slice 23 verifies that the delta equals the actual difference. No slice, dependency between slices or gate was added or removed.
