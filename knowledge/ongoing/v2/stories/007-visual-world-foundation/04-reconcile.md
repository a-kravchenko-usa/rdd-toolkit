# 007-visual-world-foundation — Reconciliation

Reconciled 2026-12-11 by `/rdd-reconcile` (default mode). **Local verified implementation only: this is not a release or a release-readiness statement.** Evidence: [03-implementation-log.md](./03-implementation-log.md), `tests/status/TEST-STATUS.md` and `tests/status/TEST-STATUS-by-hand.md`.

## 1. Entry gate

Specify Completed (revision 2), Plan Completed (revision 2), Sandbox Skipped (Product Owner), Tasks Completed (revision 2), Implement Completed (3 of 3 parent slices); every parent-slice checkbox ticked; no implementation iteration open. Each gate was checked against the log, not the checkbox alone: slice 1 (build, typecheck, lint, the Sandbox 86 of 86, the Studio set 509 of 509 on the one authorized extra attempt, `tools/distribution` 584, the CLI's Studio tests 115, SC-003 passed); slice 2 (the Studio set 530 of 530, contrast review option A applied, SC-001, SC-002, SC-004 and SC-005 passed); slice 3 (the package inspected, the records, one authorized full `npm test`, SC-006 passed with its follow-up correction, the departure list approved). No Show-Runner profile exists (`knowledge/fundamental/show-runners/` is absent), so no independent review applies or was impersonated. No Product Methodology obligation applies (`PRODUCT_METHODOLOGY.md` holds only its heading), no data classification is defined by the constitution, and no `Known Behavior` decision applies.

## 2. Requirement audit

Outcomes: **Implemented** (delivered as specified and verified), **Implemented, with a limit** (verified as far as stated; the limit is the Story's recorded verification scope), **Changed** (with approval). No requirement is Partial, Deferred or Dropped. "By hand" means the Product Owner's run in **a browser that was not recorded** (`tests/status/TEST-STATUS-by-hand.md`).

### Functional requirements

| FR | Outcome | Evidence |
|---|---|---|
| FR-001 One implementation | Implemented | Inventory and duplicate check (log, slice 3; [technical/visual-world.md](../../../../fundamental/technical/visual-world.md)); the one duplicate found (`levelKey`) removed; boundary guards |
| FR-002 What the foundation contains | Implemented | `apps/studio/src/page/world/` (57 files); `objects.test` draws every object in every state |
| FR-003 Data-agnostic | Implemented | Foundation guard: imports only React and its own files (resolved paths), no storage, network, location or reserved RDD name; planted samples |
| FR-004 Dependency direction | Implemented | Guard: no production source, manifest or configuration names the Sandbox; the Sandbox reaches the foundation only through `src/world.ts` |
| FR-005 No new technology | Implemented | No `package.json` or lockfile change since the baseline (VC-03); SVG, CSS and React only |
| FR-006 Appearance | Implemented | SC-003 passed (Sandbox against the committed baseline); SC-001 to SC-005 on Studio; `objects.test` |
| FR-007 Approved values | Implemented | `defaults.ts` pinned by `defaults.test`; no tuning control in Studio (`world-layout.test`); departures DEP-1 to DEP-5 approved |
| FR-008 Navigation and interactions | Implemented | Carried tests (`gesture-guard`, track, geometry) and SC-003 |
| FR-009 Animations | Implemented | Approved durations in `defaults.ts`; SC-003 and SC-005 |
| FR-010 Reduced motion | Implemented | `motion.test` (end state in one step, still ambient animations), `objects.test`, SC-005 |
| FR-011 Lighting | Implemented | `objects.test` (selection, empty folders dark), carried tests, SC-003 |
| FR-012 Studio's visual environment | Implemented | `WorldLayout.tsx` in the existing Studio; SC-001 |
| FR-013 Documents in a floating window | **Changed** (additive, approved) | The window, its guarded close (`documents-controller.test`) and SC-001, SC-006; **plus movement by its title bar, added at the Product Owner's request (Dev-h)** |
| FR-014 Terminals in the cloud | Implemented | `world-layout.test` (the caption word for word), `chrome.test`, SC-002 (two tabs, confirmation, collapse and focus) |
| FR-015 Nothing is lost | Implemented | Composition checklist test and the built-page inspection (log, slice 3); SC-001, SC-002, SC-004 |
| FR-016 Theme | Implemented | Existing theme tests unchanged and passing; SC-001 |
| FR-017 Season | Implemented | `world-layout.test` (nothing stored); SC-001 |
| FR-018 Truthful, unpopulated world | Implemented | `world-layout.test` (no object, label or sample in the world layer); SC-001 |
| FR-019 World is presentation only | Implemented, with a limit | Boundary logic and sibling structure (`world-layout.test`), the Sandbox's simulated failure (SC-005); **a real scene failure in Studio was not run in a browser** (plan PI-2) |
| FR-020 Sandbox refactor | Implemented | SC-003; the Sandbox suite passes (86) |
| FR-021 The Sandbox stays the Sandbox | Implemented | Mock data only, excluded from the package, builds, type-checks, lints and tests; historical experiments preserved (D-4) |
| FR-022 Studio's protections unchanged | Implemented | Header, gate and build suites pass unchanged (Studio 992 in the full run); no server, shared or Core change; SC-006: no content-security-policy violation in the console |
| FR-023 Guards cover the foundation | Implemented | The page guards scan `page/world`; the new guard group; planted samples |
| FR-024 Accessibility | Implemented, with a limit | `chrome.test` and `world-layout.test` (names, roles, native buttons, contrast); SC-002 and SC-005 (keyboard, focus); **no screen reader was used** |
| FR-025 Performance | Implemented | `motion.test` (nothing scheduled at rest); memoized world layer; sizes recorded; server untouched. No timing measurement was required or made |
| FR-026 Distribution | Implemented, with a limit | Pack inspected (the same three page files, nothing of the Sandbox); distribution tests pass; **the package statement of the last candidate was not regenerated** (no claim about the world was added to it) |

### Acceptance criteria

| AC | Outcome | Evidence |
|---|---|---|
| AC-001 Inventory, single locations | Implemented | Log slice 3 and the technical page |
| AC-002 Foundation guard | Implemented | Boundary guard group |
| AC-003 Production never depends on the Sandbox | Implemented | Boundary guard (with the distribution's exclusion rule as the one legitimate name, Dev-d, approved) |
| AC-004 No dependency change | Implemented | VC-03 recorded |
| AC-005 Parity, values, no tuning control | Implemented | SC-003, SC-001 to SC-005, `defaults.test`; the browser was not recorded |
| AC-006 Objects in every state | Implemented | `objects.test`; the Sandbox's `symbols` and `architecture` tests unchanged |
| AC-007 Navigation | Implemented | Carried tests; SC-003 |
| AC-008 Animations | Implemented | `defaults.test`; SC-003, SC-005 |
| AC-009 Reduced motion | Implemented | `motion.test`, `objects.test`, SC-005 |
| AC-010 Lighting | Implemented | `objects.test`, carried tests, SC-003 |
| AC-011 Studio shows the world | Implemented | `world-layout.test`; SC-001 |
| AC-012 Document window | Implemented | `documents-controller.test` (the guarded close, four tests), the unchanged document suites, SC-001, SC-006 |
| AC-013 Terminal cloud | Implemented | `world-layout.test`, the unchanged terminal suites, SC-002 |
| AC-014 Checklist | Implemented | Composition test and the built page's words (log, slice 3) |
| AC-015 Theme | Implemented | Existing theme tests unchanged; SC-001 |
| AC-016 Season | Implemented | `world-layout.test`; SC-001 |
| AC-017 No fabricated content | Implemented | `world-layout.test`; SC-001 |
| AC-018 A failing world | Implemented, with a limit | As FR-019 |
| AC-019 The Sandbox consumes the foundation | Implemented | Guard, inventory, SC-003 |
| AC-020 Sandbox gates | Implemented | Build, typecheck, lint, 86 tests; distribution tests |
| AC-021 Policy unchanged | Implemented | Studio's header, page-build and page-bundle suites in the full run; SC-006; the browser was not recorded |
| AC-022 No server, Core or CLI change | Implemented | Recorded diff (log, slice 3) |
| AC-023 Guards cover the foundation | Implemented | Guard group and planted samples |
| AC-024 Keyboard, names, contrast | Implemented, with a limit | As FR-024 |
| AC-025 Animations, idle, size, server untouched | Implemented | SC-003 and SC-005, `motion.test`, sizes, diff |
| AC-026 Package | Implemented, with a limit | As FR-026 |
| AC-027 Departures listed and accepted | Implemented | The Product Owner approved DEP-1 to DEP-5 and Dev-a to Dev-h (2026-12-10) |
| AC-028 Nothing stored | Implemented | `world-layout.test`, the guards, SC-004 and SC-006 (storage held only the terminal capability) |
| AC-029 Verification statement | Implemented | Section 4 below and the log |

### Scenarios

SC-001, SC-002, SC-003, SC-004, SC-005 and SC-006 were each **executed by the Product Owner against the approved oracle and passed** (SC-006 after one correction, below). Automated checks VC-01 to VC-17: all implemented and passing in their gates; VC-03 and VC-16 are recorded inspections.

### Business rules and non-functional requirements

BR-1 to BR-9 hold (BR-1 and BR-4 by the guards and the unpopulated world; BR-3 and BR-6 by the approved departure list; BR-8 by the "nothing stored" test and SC-004 and SC-006). NFR-1 to NFR-7 hold within the limits of section 4.

## 3. Approved departures and changes

DEP-1 (styles in a stylesheet), DEP-2 (reduced motion), DEP-3 (`rem` text sizes), DEP-4 (the notice caption), DEP-5 (five contrast groups, option A) and Dev-a to Dev-h (placement differences, the breadcrumb capitalization rule moved to the consumer, the Sandbox's adapter, the guard's reading of the distribution exclusion rule, the Knowledge window's hint, the path shown twice, the duplicate `levelKey` removed, **title-bar movement of windows**) were all **approved by the Product Owner** (2026-12-10). Each is described in [product/visual-world.md](../../../../fundamental/product/visual-world.md) and the log. **Plan decisions as approved:** PD-1 to PD-6, PI-1 to PI-3, clarifications C-1 to C-5 (recognition failure is not state failure; no browser claim from a static render; the ambient animations preserved; the layout provisional; proportionate verification).

## 4. Verification statement

**Ran:** build, typecheck and lint (exit 0); the automated suites of every slice; the one full `npm test` (4,071 executed, 4,068 passed, 3 failed, 7 not executed; Studio 992, the Sandbox 86, `tools/distribution` 584, `apps/cli` 710, the rest all passing); a pack inspection (830,088 bytes, 191 entries, the same three page files, nothing of the Sandbox; the six entries beyond the previous candidate are Story 006's records modules); the Product Owner's by-hand scenarios (browser not recorded). **The three failures are known and unrelated:** two `tools/methodology` guard tests, Issue [Q-017](../../ISSUES.md), which names this Story's baseline Sandbox file `cities.ts` (it names `DEVELOPMENT_METHODOLOGY` in a comment and a string; the file is part of the committed baseline, and the Product Owner's decision on the guard, the file or acceptance is still open); and one Core test registered in `tests/status/FLAKY.md` (`initialization-faults`, a timeout under load, which passed in isolation). **No complete passing run of the repository is claimed.** Issues `Q-011`, `Q-012` and `Q-014` did not occur.

**Not verified:** any browser but the Product Owner's unrecorded one (Chrome, Release Blocker [RB-002](../../RELEASE-BLOCKERS.md) and Issue [Q-007](../../ISSUES.md), neither settled nor widened by this Story, whose world, windows and cloud join what they leave unverified); VoiceOver or any screen reader; input methods; hostile terminal output (Issue `Q-013`); a real scene failure in Studio; timing or frame-rate of the animations. The circuit breaker was used once: the VC-01 guard test failed twice (a defect in the guard's own matching rule) and the Product Owner authorized one further attempt, which passed.

## 5. Fundamental knowledge

Created: `product/visual-world.md` (what Studio shows, the visual language, the approved values, motion, light and accessibility, the departures, the limits) and `technical/visual-world.md` (where the foundation lives and who depends on it, the modules, `WorldObject` and the state vocabulary, navigation and the scheduler, the chrome, the stylesheet under the unchanged policy, Studio's layout, the Sandbox side, the guards and suites). Updated: `product/studio.md` (pointers; the "provisional layout" statements superseded; the page size; the browser-verification scope), `technical/studio.md` (the page section and its size), `technical/workspace-architecture.md` (the Sandbox's row and dependency statement, the page rule), `technical/build-and-tooling.md` (the Sandbox's program, the stylesheet and the page size), `testing/test-infrastructure.md` (the visual world suites and the full-run figures), `README.md` (the index, the verified date, what is not yet established). Outside Fundamental, `apps/sandbox/README.md` was corrected (the bridge rule, and the journey and push values that the code, not the old text, defines). No change to `AGENTS.md`, the methodology files or the knowledge architecture.

## 6. Trackers

No Issue or Release Blocker was registered, resolved, withdrawn or re-designated. `Q-017`'s evidence cell gained a pointer to this Story (the failure recurred, and its text calling the file uncommitted is outdated: the decision stays the Product Owner's). **Open in v2 and unchanged:** every other Issue as registered and Release Blockers `RB-001` and `RB-002`. The full state of version v2 is in [ISSUES.md](../../ISSUES.md) and [RELEASE-BLOCKERS.md](../../RELEASE-BLOCKERS.md). **Carried to roadmap Story 016 (not an Issue):** the version craft is the one baseline object with no neutral drawing; how a version whose state cannot be read should look is for that Story and the Product Owner.

## 7. Closure

Every requirement is Implemented, Implemented with a stated limit, or Changed with approval; no unapproved deviation, no missing verification beyond the stated scope, and no conflicting authoritative record remains. The Story is closed. Closure is not release approval: `RB-001` and `RB-002` remain open, the repository has no complete passing test run, and the Studio candidates are development candidates.
