# 008-fundamental-visualization — Tasks (Vertical Slices)

Revision 1 (2026-12-11), **approved by the Product Owner** with all sequencing refinements.

**Inputs:** [01-spec.md](./01-spec.md) (approved, revision 2: 28 FR, 32 AC, 10 BR, 8 NFR; decisions D-1 to D-6), [02-plan.md](./02-plan.md) (approved, revision 2 with clarifications C-1 to C-3: PD-1 to PD-12, departures DEP-1 and DEP-2, checks VC-01 to VC-13, scenarios SC-001 to SC-006, risks R-1 to R-10; cited as "plan §x"), Sandbox `Skipped` (Product Owner, 2026-12-11). Source changes are confined to `apps/studio/src/page/` and `apps/studio/test/` (plan §2.4 lists what stays untouched, `apps/sandbox` included).

## Conventions

- **Tests run only through `npm test`**, which records them in `tests/status/TEST-STATUS.md` (a direct `vitest` run is not evidence, `tests/README.md`). After a test is added or moved, `npm test` is run and its appearance in `TEST-STATUS.md` is confirmed (`TEST_METHODOLOGY.md` §1).
- **"Standard gate"** in a `Verify` line means these commands, each on its own with its own observed exit status: `npm run build`, `npm run typecheck`, `npm run lint`, then `npm test -- --workspace <the slice's workspaces and the dependents the repository's selection reports>`. An Onion expected to exceed ten minutes is put to the Product Owner first (plan §7.5). Circuit breaker: two failed attempts per failing test, then stop.
- **Verification runs after the whole parent slice.** Sub-slices are code checkpoints only (`TEST_METHODOLOGY.md` §4); no check or by-hand scenario runs between them, except the compile and typecheck needed to keep the repository building. Tests are written inside the sub-slices that create the behavior; they are *run* at the parent gate.
- **By-hand scenarios** SC-001 to SC-006 are executed **by the Product Owner in their browser** and recorded in `tests/status/TEST-STATUS-by-hand.md` with the browser and its limits. The agent prepares the fixture and the exact steps, never drives a browser, and does not claim a scenario passed that the Product Owner has not run. No browser driver and no DOM library are added (NFR-7).
- **Entry condition (plan §6.1).** Sub-slice 1.1 records the commit the Product Owner's working tree is at and a baseline run of Studio's page suites and the Sandbox suite through `npm test`; that run is the comparison point for "no assertion weakened". The agent **commits, pushes and publishes nothing**; the repository holds uncommitted work of other sessions, which is preserved. Nothing is written to `knowledge/fundamental/` before Reconcile.
- **Assertion change register (plan §6.4).** Each changed assertion is recorded in `03-implementation-log.md` with old value, new value and reason, never weakened, in the slice that causes it.
- **Product Methodology:** `PRODUCT_METHODOLOGY.md` holds only its heading, so no obligation applies (rechecked against the approved spec and plan; both agree). **Show-Runners:** `knowledge/fundamental/show-runners/` does not exist, so no profile applies to any slice and no review is impersonated (`AGENTS.md` §7). The Product Owner's by-hand scenarios are the user-facing acceptance. **Data classification:** the constitution defines none; every "Data" line states the affected data (plan §6.3).
- **Consistency rule.** Every artifact a slice writes (comments, test titles, the implementation log, the verification statement) states **only what was tested and in which browser**; `RB-002`, `Q-007` and `Q-013` stay open and are cited, not settled.
- **Stop points for the Product Owner** (nothing is applied before the answer): a visual departure not listed in the plan (DEP-1, DEP-2 and the caption are listed); a need for any new dependency or abstraction beyond plan §2; a test that cannot pass without weakening an assertion; a rejected departure at a by-hand gate (it is redrawn within its slice, R-9).
- **Issues:** no Issue or Release Blocker is registered by this breakdown; no `Known Behavior` decision applies. A defect found while implementing is registered under the registry rules when it occurs.

### Sequencing decisions (for approval)

1. **The plan's three parent slices (§6.5) are kept**, each one demoable: slice 1 draws the city and opens documents; slice 2 makes it live and truthful; slice 3 makes it operable without the pointer and closes the Story.
2. **One refinement of plan §6.5, because the plan's own scenarios require it.** Plan §6.5 lists the caption in slice 2, but SC-002 (slice 1) expects the caption to say "`show-runners`: contents not readable" (C-3). So **slice 1 delivers the caption and the words about the content of the level** (the tower's unknown contents, hidden names, the observation's `incomplete` note, an empty Fundamental), and **slice 2 adds the words and decisions about the project's and the connection's state** (before any state, scanning, unavailable, possibly out of date, no city, a vanished place). Slice 1's city draws the newest delivered state directly; slice 2 replaces that with the adoption at rest and the continuity rule (PD-5). The plan's §6.5 is marked there as "input, not the decomposition".
3. **F-2 is delivered in two parts:** `atRest` and `reset` in slice 2 (they serve PD-5 and FR-022); `center` in slice 3 (it serves the level list, PD-7).
4. **The page-inventory guard's file list** gains `city.ts` and `City.tsx` in slice 1, because the existing guard would otherwise fail on the new files (plan §6.4).
5. **Scenarios are unlocked where their last behavior lands**, as the plan maps them (§7.4): SC-001, SC-002 by slice 1; SC-003, SC-004 by slice 2; SC-005, SC-006 by slice 3.

## Slice List

- [x] **1. The city is drawn, navigable and opens documents (plan PD-1 to PD-4, PD-8 to PD-10; §2.2, §2.3 F-1, F-3, F-4, F-6, F-7; §5.1, §5.2)**
  - **Scope:** the observed Fundamental becomes a city in Studio's world, at its first stable form.
    - `apps/studio/src/page/city.ts` (pure): the one place naming `knowledge/fundamental` and `show-runners`; levels in the baseline's order (PD-3), ids as project-relative paths (PD-4), volumes, `empty` and `unknown`, `objectOf` and `roleOf` (sign, tower, marker, generic), `activate`, `displayName`, and the drawing decision of `cityOf` with the content-state words of plan §5.3 named in sequencing decision 2.
    - The foundation's optional additions, each data-agnostic with today's behavior as the default: **F-1** `only` (single city, no journey), **F-3** `Breadcrumbs inline`, **F-4** `FloatingWindow collapsed`, **F-6** `unknown` building (DEP-1), **F-7** `<title>` on interactive items.
    - `apps/studio/src/page/City.tsx`: `useNavigation`, `Scene`, `BackSigns`, inline `Breadcrumbs` on a second row, the caption chip (PD-6), nothing empty or unknown lights (PD-9), `open(path)` for a billboard; `WorldLayout.tsx` puts `City` in place of the open-country layer inside the existing `WorldBoundary`; `App.tsx` hands over the observation, the connection state, the workspace path and `open`.
    - D-4 as built (PD-10): the Knowledge window starts collapsed, with the "Collapse Knowledge" and "Expand Knowledge" control in the title bar's `controls` slot.
    - Test-only `apps/studio/test/fixtures/city-fixture.mjs`, which builds the synthetic project of plan §7.1 for the by-hand scenarios (every shape valid on the volume, C-2).
    - **Demo:** Studio opens on a project and shows the Fundamental sign and its skyscrapers and billboards; the user scrolls, enters folders to the bottom, returns, and opens a document in the existing window, with the Knowledge window collapsed and restorable.
  - **Dependencies:** None (entry condition: sub-slice 1.1).
  - **Requirements:** FR-001, FR-002, FR-003, FR-004, FR-005, FR-006 (the drawn name and the full name in `<title>`), FR-007, FR-008, FR-009, FR-010 (pointer, wheel and drag), FR-011, FR-012, FR-013, FR-015, FR-016, FR-017, FR-023, FR-024 (the drawing, not entering, and the content-state words), FR-025, FR-026 (the part this slice changes), FR-027, FR-028; AC-001, AC-002, AC-003, AC-004 (the mapping part), AC-005 (the call and no-content part), AC-006 (the drawn and `<title>` part), AC-007, AC-008 (the mapping part), AC-009, AC-010, AC-011, AC-012, AC-013, AC-014, AC-015, AC-017, AC-018 (from the world), AC-024, AC-025 (the drawing and words), AC-026, AC-028, AC-031, AC-032; BR-1 to BR-7, BR-9 (DEP-1 and the caption), BR-10; NFR-5.
  - **Data & Classifications:** the names and structure of `knowledge/fundamental` already held by the page from the observation; classification none (BR-10, plan §6.3). No document content is handled by the world; no new storage, request or message.
  - **Cross-Cutting:** Filesystem truth (only observed entries, the unknown never empty); Methodology authority (the two reserved names appear once, in `city.ts`, never in `page/world/`); Knowledge integrity (the world's only outward call is `open(path)`); Sandbox isolation (the foundation's additions are optional, the Sandbox is unchanged and its suite passes); Local-first and version-control independence (no network, storage or Git in the new modules); Distribution integrity (no new dependency); the departures DEP-1, the caption and D-4's collapse control logged for the reconcile record (BR-9). Product obligations: N/A.
  - [x] **1.1 Entry condition and baseline record:** record the commit and the baseline run of Studio's page suites (`apps/studio/test/page/**`, `boundary.test.ts`) and the Sandbox suite through `npm test` in the implementation log.
  - [x] **1.2 `city.ts` and its unit tests:** the pure mapping of plan §2.2 (levels, volumes, ids, states, objects, roles, activation, `displayName`, the drawing decision and the content-state words), with the unit tests of VC-01, VC-02 and VC-05 on model fixtures.
  - [x] **1.3 Foundation additions F-1, F-3, F-4, F-6, F-7:** each optional; the existing callers and the Sandbox behave exactly as before; tests of VC-07 for these five in the foundation's existing suites.
  - [x] **1.4 `City.tsx`, `WorldLayout.tsx`, `App.tsx` and the collapsed Knowledge window:** the composition of plan §2.1, §5.1 and §5.2, with PD-9 and the collapse control (PD-10).
  - [x] **1.5 The fixture script:** `apps/studio/test/fixtures/city-fixture.mjs` as plan §7.1 specifies.
  - [x] **1.6 Tests, guards and the assertion register:** static-render composition tests (VC-06, the non-status parts), the page-inventory guard's new file names, and the plan §6.4 changes that belong here (the `world-layout.test.tsx` "draws nothing for the project" statement superseded, the Knowledge window's expectations extended, the world's `aria-hidden` narrowed to the scene's drawing), each recorded.
  - **Verify (after full parent slice):** Standard gate on `apps/studio` and `apps/sandbox` and the dependents the selection reports (`apps/cli`, `tools/distribution`), with Ring 1 filters on `page/` and `boundary`. Checks (plan §7.3): **VC-01** the mapping, **VC-02** facades and the tower, **VC-05** names, **VC-06** composition (the world's objects, the breadcrumbs, the collapsed window and its arrangement at 1280 by 800, the caption's content-state sentences), **VC-07** for F-1, F-3, F-4, F-6 and F-7 (the Sandbox's suite passes unchanged), **VC-11** Studio's existing suites pass with only the plan §6.4 assertions changed. Unlocked scenarios: **SC-001, SC-002** (Product Owner; together they are the visual acceptance, AC-031, and confirm DEP-1).
  - **Show-Runners (after tests pass):** None. `knowledge/fundamental/show-runners/` does not exist, so no profile applies; SC-001 and SC-002 are the user-facing acceptance by the Product Owner.

- [x] **2. The city is live and truthful (plan PD-5, PD-6; §2.3 F-2 in part and F-5; §5.2, §5.3)**
  - **Scope:** the city follows the disk without losing the user and never says more than it knows.
    - **F-2 (part):** `useNavigation` gains `atRest` (state, true when no turn, settling, spring-back or drag is in progress; it flips once at the end of a movement, so nothing is scheduled at rest) and `reset()` (root level without a turn, memory and selection cleared).
    - **F-5:** `WorldBoundary` gains `fallback` and `resetKey`; `City`'s drawing and controls sit inside it, its fallback is today's open-country scene, it resets when the next state is adopted, navigation state lives outside the boundary.
    - `follow(drawn, next, place)` in `city.ts` and the adoption in `City.tsx`: the newest delivered state is held while the world moves and adopted once at the next rest; the anchor keeps its slot; the selection is kept by path; the vanished place takes the user by the approved turn to the nearest existing ancestor; a vanished city returns the root level without a turn (PD-5, C-1).
    - The remaining words and decisions of plan §5.3: before any state and while scanning (nothing drawn, none empty), unavailable, possibly out of date (the last state kept and labelled), no city (`knowledge/` or `knowledge/fundamental` absent, a link, not a folder, unreadable, not read) and the vanished-place sentence.
    - **Demo:** while the user is deep in the city, files change on disk and the city follows without moving the user; the user's folder is renamed and the user is turned to its ancestor with words; Studio is stopped or the project is not current and the city says so in words.
  - **Dependencies:** 1.
  - **Requirements:** FR-004 (live part), FR-007 (live part), FR-018, FR-019, FR-020, FR-021, FR-022, FR-024 (the incomplete and status words), FR-025 (the empty-Fundamental words), FR-026 (the failure boundary); AC-004, AC-008, AC-019, AC-020, AC-021, AC-022, AC-023, AC-025, AC-026, AC-027 (the failure part), AC-032 (the tower's states); BR-1, BR-2, BR-5, BR-6; NFR-4, NFR-6.
  - **Data & Classifications:** as slice 1 (the observed names and structure; classification none). The states delivered to the world are held in page memory only; nothing is stored (FR-027).
  - **Cross-Cutting:** Filesystem truth (no remembered or fabricated entry; absence never drawn as an empty city; the status never claimed current when it is not); Shared failure boundary (every capability region stays a sibling of the boundary); Sandbox isolation (F-2 and F-5 are optional, the Sandbox's suite passes unchanged); no new request, message or storage; Distribution integrity. Product obligations: N/A.
  - [x] **2.1 Foundation additions F-2 (`atRest`, `reset`) and F-5:** optional, defaults unchanged; tests of VC-07 for them with the fake scheduler and by direct call.
  - [x] **2.2 `follow` and the adoption at rest:** the continuity rule and the held-state adoption in `city.ts` and `City.tsx` (PD-5, C-1), including the vanished-place and vanished-city paths.
  - [x] **2.3 The state words and decisions:** `cityOf` extended to every row of plan §5.3 not delivered in slice 1; the caption shows them (`role="status"`, in words, never by colour alone).
  - [x] **2.4 Tests and the assertion register:** VC-03 and VC-04 as unit tests; the status parts of VC-06; the structure test that every capability region is a sibling of the boundary; the plan §6.4 changes that belong here, each recorded.
  - **Verify (after full parent slice):** Standard gate on `apps/studio` and `apps/sandbox` and the dependents the selection reports, with Ring 1 filters on `page/`. Checks (plan §7.3): **VC-03** status and no city, **VC-04** continuity, **VC-06** (the status parts), **VC-07** for F-2 (`atRest`, `reset`) and F-5, **VC-11** Studio's existing suites unchanged. Unlocked scenarios: **SC-003, SC-004** (Product Owner; timings are observed with the world at rest, C-1).
  - **Show-Runners (after tests pass):** None. No profile exists (`knowledge/fundamental/show-runners/` does not exist); SC-003 and SC-004 are the user-facing acceptance by the Product Owner.

- [x] **3. Every way to operate, and the closing checks (plan PD-7, PD-12; §2.3 F-2 `center`; §6, §7)**
  - **Scope:** the city works without the pointer and the Story is verified and recorded.
    - **The level list (PD-7) and its visible focus (DEP-2):** an ordered list of native buttons, one per object of the current level, with the accessible names of plan PD-7, one tab stop with a roving focus, Arrow Up and Down, Page Up and Down, Home and End, Enter or Space to activate, a focused-entry chip in the breadcrumb chip style that carries the complete name; the scene itself hidden from assistive technology, the back sign and the breadcrumbs exposed.
    - **F-2 (rest):** `center(index, animate)`, which the list uses to centre and select the focused object; Studio's key selector passed through the existing `ignoreKeysIn` (F-8, no hook change).
    - **Closing checks:** the guards of VC-08 and VC-09 extended, the contrast unit (VC-12), the DOM-free measurement (VC-10), the recorded diff of the untouched scope and the page size (VC-13), the distribution tests, the single full `npm test` with the Product Owner's agreement, the departure list and the verification statement for Reconcile.
    - **Demo:** with the keyboard alone, the user reaches the city, moves through a level, enters a folder, returns and opens a document; a screen-reader user hears each entry's name, kind and state; reduced motion ends every movement in one step; the Story's verification record is complete.
  - **Dependencies:** 1, 2.
  - **Requirements:** FR-006 (the complete name in the accessible name and the focused chip), FR-010 (keys), FR-014, FR-017 (guard), FR-026 (final), FR-016 (refusals, by hand); AC-005 (guard part), AC-006 (accessible part), AC-016, AC-018 (by hand), AC-027, AC-029, AC-030; BR-3, BR-8, BR-9 (DEP-2); NFR-1, NFR-2, NFR-3, NFR-7, NFR-8.
  - **Data & Classifications:** as slice 1. The measurement fixtures are synthetic; evidence stays outside tracked files unless approved (`AGENTS.md` §8).
  - **Cross-Cutting:** Accessibility (names and states in words, visible focus that is never trapped, relative sizes, contrast at least 4.5 to 1, reduced motion); Methodology authority and isolation (the reserved names in exactly one page source and none in the foundation, no storage, network or `location` in the new modules, no Sandbox import); Distribution integrity (no new dependency, lockfile unchanged, the distribution tests pass, the page size recorded); the verification statement says what was tested and in which browser and carries `RB-002`, `Q-007` and `Q-013` unchanged. Product obligations: N/A.
  - [x] **3.1 The level list, the focused-entry chip, `center` and the key selector:** PD-7, DEP-2 and the rest of F-2; the plan §6.4 assertion changes that belong here, each recorded.
  - [x] **3.2 Guards, contrast and measurement:** VC-08 and VC-09 (extended, with planted samples), VC-12, VC-10.
  - [x] **3.3 Closing records:** the recorded diff (VC-13), the page size before and after, the full `npm test` once (the Product Owner agrees first, because of the known failures of the full run, plan §6.3), the departure list and the verification statement for Reconcile.
  - **Verify (after full parent slice):** Standard gate on `apps/studio`, `apps/sandbox` and their dependents; then the full `npm test` once (Product Owner agreement). Checks (plan §7.3): **VC-06** (the level list and focus structure), **VC-07** (`center`), **VC-08** guards, **VC-09** nothing stored, **VC-10** measurement, **VC-11** Studio unchanged, **VC-12** contrast, **VC-13** untouched scope and package. Unlocked scenarios: **SC-005, SC-006** (Product Owner; SC-005 confirms DEP-2).
  - **Show-Runners (after tests pass):** None. No profile exists; the Product Owner's SC-005 and SC-006 are the user-facing acceptance, and VoiceOver is used only if the Product Owner chooses, otherwise the accessibility inspector (plan SC-005).

## Coverage

**Functional requirements** (slice that delivers; slice that also verifies it):
- FR-001, FR-002, FR-003, FR-005, FR-008, FR-009, FR-011, FR-012, FR-013, FR-015, FR-023, FR-027, FR-028: 1.
- FR-004, FR-007, FR-024, FR-025: 1 and 2.
- FR-006, FR-010, FR-016, FR-017: 1 and 3.
- FR-014: 3.
- FR-018, FR-019, FR-020, FR-021, FR-022: 2.
- FR-026: 1, 2 and 3.

**Acceptance criteria:**
- AC-001, AC-002, AC-003, AC-007, AC-009, AC-010, AC-011, AC-012, AC-013, AC-014, AC-015, AC-017, AC-024, AC-028, AC-031: 1.
- AC-004, AC-008, AC-025, AC-026, AC-032: 1 and 2.
- AC-005, AC-006, AC-018: 1 and 3.
- AC-019, AC-020, AC-021, AC-022, AC-023: 2.
- AC-016, AC-029, AC-030: 3.
- AC-027: 2 and 3.

All 28 FR and 32 AC are covered.

**Business rules and non-functional requirements:** BR-1 to BR-7 and BR-10: 1 (BR-1, BR-2, BR-5, BR-6 again in 2; BR-3 again in 3); BR-8: 1 and 3; BR-9: 1 (DEP-1, the caption, D-4) and 3 (DEP-2); NFR-1, NFR-2, NFR-3, NFR-7: 3; NFR-4, NFR-6: 2; NFR-5: 1; NFR-8: all slices.

**Plan checks:** VC-01, VC-02, VC-05: 1. VC-03, VC-04: 2. VC-06 and VC-07: 1, 2 and 3 as each Verify line names them. VC-08, VC-09, VC-10, VC-12, VC-13: 3. VC-11: every slice.

**Plan scenarios** (the plan's own 6, within the 3 to 6 budget; each by the Product Owner): SC-001, SC-002 in slice 1; SC-003, SC-004 in slice 2; SC-005, SC-006 in slice 3.

**Plan decisions and departures:** PD-1 to PD-4, PD-8, PD-9, PD-10 and DEP-1: slice 1; PD-5 and PD-6 (the words): slices 1 and 2; PD-7 and DEP-2: slice 3; PD-11 (Sandbox `Skipped`) and PD-12 (proportionate verification): all.
