# 008-fundamental-visualization — Reconciliation

Reconciled 2026-12-11 by `/rdd-reconcile` (default mode). **Local verified implementation only: this is not a release or a release-readiness statement.** Evidence: [03-implementation-log.md](./03-implementation-log.md), `tests/status/TEST-STATUS.md` and `tests/status/TEST-STATUS-by-hand.md`.

**State: closed.** The audit found two planned automated checks that were never written (F-1 and F-2 below). The Product Owner decided (2026-12-11, option A) to accept both as recorded limits; Fundamental is synchronized, the tracker pointers are added, and Reconcile is `Completed`.

## 1. Entry gate

Specify Completed (revision 2), Plan Completed (revision 2, clarifications C-1 to C-3), Sandbox Skipped (Product Owner), Tasks Completed (revision 1), Implement Completed (3 of 3 parent slices); every parent-slice checkbox ticked; no implementation iteration open. Each gate was checked against the log, not the checkbox alone: slice 1 (build, typecheck, lint, Studio and Sandbox, CLI and distribution 1,294 of 1,294 after one reporter refusal, SC-001 and SC-002 accepted with DEP-1), slice 2 (the same gate, Studio 1,053, Sandbox 86, distribution 584, SC-003 and SC-004 accepted), slice 3 (the standard gate after three corrections of tests, the one authorized full `npm test`, SC-005 and SC-006 accepted with DEP-2). No Show-Runner profile exists (`knowledge/fundamental/show-runners/` is absent), so no independent review applies or was impersonated. No Product Methodology obligation applies (`PRODUCT_METHODOLOGY.md` holds only its heading). No `Known Behavior` decision applies.

## 2. Requirement audit

Outcomes: **Implemented** (delivered as specified and verified), **Implemented, with a limit** (verified as far as stated), **Changed** (with approval). No requirement is Partial, Deferred or Dropped. "By hand" is the Product Owner's run, **the browser not stated** (`tests/status/TEST-STATUS-by-hand.md`). Test names: *city* = `test/page/city.test.ts`, *additions* = `test/page/world/additions.test.tsx`, *layout* = the city groups of `test/page/world-layout.test.tsx`, *guard* = the "page city boundary" group of `test/boundary.test.ts`, *measure* = `test/page/city-measurement.test.tsx`.

### Findings (accepted by the Product Owner as recorded limits, 2026-12-11; see section 7)

- **F-1 (FR-006, AC-006).** Plan VC-05 and risk R-7 plan a model-fixture test that **a 300-character name is cut with an ellipsis on its object and is complete in the `<title>` and in the accessible name**. **That test was not written.** What exists: `displayName` is tested (control and direction characters; ids and paths untouched), the `<title>` is tested with short names (*additions*), the list labels are tested with short names (*city*, *layout*), the cut is the foundation's existing `fitLabel` (unchanged), and the Product Owner's SC-005 step 3 accepted the longest name the volume allows (255 bytes) and the hostile names in full in the chip and the accessible name. The property holds by construction (nothing in `city.ts` truncates a name) and was seen by hand at 255 bytes; it was not asserted at 300 characters.
- **F-2 (FR-008, AC-010).** Plan VC-02 plans a test that **a facade scales with the building's height** (the window rows and columns grow with length, no distortion). **That test was not written.** What exists: the facade's choice as a pure function of the path (*city*), the foundation's unchanged window layout (`lights.ts`, `windowSet`), and the Product Owner's visual acceptance of heights and facades at SC-002 (AC-010 names that acceptance as its other half). The scaling rule was not asserted by a test.

### Functional requirements

| FR | Outcome | Evidence |
|---|---|---|
| FR-001 the city | Implemented | *city* (what stands in the city), *layout* (sign, objects, breadcrumbs, no second sign), SC-001 |
| FR-002 folders and documents | Implemented | *city* (kinds, exact names, ids are paths, `notes.md` the folder), *layout*, SC-001, SC-002 |
| FR-003 other entries | Implemented | *city* (markers, inert), *layout*, SC-002, SC-006 |
| FR-004 no phantoms | Implemented | *city* (objects equal the observed entries one for one after a sequence of changes; no object without a city), *layout* (no object before any state, absent Fundamental), SC-003, SC-004 |
| FR-005 display names only | Implemented | *city*, *layout* (no excerpt, count or date), *guard* (no read, one outward call), SC-001 |
| FR-006 long and unusual names | Implemented, with a limit | *city* (`displayName`), *additions* (`<title>`), *layout* (list labels, replacement character), SC-005; **F-1** |
| FR-007 height reflects volume | Implemented | *city* (volumes at any depth, heights through `place()`: proportion, quarter of the width, minimum, monotonic, rescaling), SC-002, SC-003 |
| FR-008 varied, stable facades | Implemented, with a limit | *city* (identity from the path; variety across eight names); SC-002 (theme and seasons keep each facade); **F-2** for the scaling |
| FR-009 selection and lighting | Implemented | *city* (`lightable`), *additions* (unknown folder never lights), SC-001, SC-002 |
| FR-010 horizontal navigation | Implemented | the foundation's carousel (Story `v2/007`), the list's keys (*city*), SC-001, SC-005 |
| FR-011 entering | Implemented | *city* (`activate`, depth to the bound, unknown not enterable), SC-001 |
| FR-012 leaving and orientation | Implemented | *layout* (breadcrumbs), the foundation's per-level memory, SC-001 |
| FR-013 one city | Implemented | *additions* (`only`), SC-001 (the push at the ends) |
| FR-014 every way to operate | Implemented, with a limit | *city* (`listOf`, `nextIndex`), *layout* (the list's structure, outside the hidden scene), SC-005; the screen reader named in the scenario was the Product Owner's choice and is not recorded; VoiceOver is unverified (`Q-013`, `RB-002`) |
| FR-015 a billboard opens its document | Implemented | *city* (`activate` open by the real path), *layout*, SC-001 |
| FR-016 the document window decides | Implemented | *city* (the world adds no sentence), SC-006 (the refusals of `.env.md`, a file above 2 MiB, a non-text `.md`) |
| FR-017 the world is read-only | Implemented | *guard* (no sending, one outward call), SC-006 (no new request in the network log) |
| FR-018 the city follows the disk | Implemented | *city* (one for one, volumes), SC-003 |
| FR-019 continuity | Implemented | *city* (`follow`, `shouldAdopt`), SC-003 (the hook's behavior by hand only) |
| FR-020 the place disappears | Implemented | *city* (`follow` move and its sentences), SC-003 |
| FR-021 status honesty | Implemented | *city* (`statusLines`), *layout*, SC-004 |
| FR-022 no city to draw | Implemented | *city*, *layout*, SC-004 |
| FR-023 empty folders | Implemented | *city*, *additions*, SC-002 |
| FR-024 never call the unknown empty | Implemented | *city* (unreadable, not read, hidden names, the depth bound on a model fixture), *additions* (DEP-1 in both themes and four seasons), *layout*, SC-002 |
| FR-025 an empty city | Implemented | *city*, *layout*, SC-004 |
| FR-026 nothing else changes | Implemented | *layout* (every capability region a sibling), *additions* (the boundary's fallback and reset), the existing suites unchanged, the full run (4,145 of 4,147), SC-006 |
| FR-027 the default arrangement | Implemented | *layout* (collapsed, uncovered at 1280 by 800), *guard* (nothing stored), SC-001 |
| FR-028 the observation tower | Implemented | *city* (tower only for the root's exact folder; empty and unknown), SC-002 |

### Acceptance criteria

| AC | Outcome | Evidence |
|---|---|---|
| AC-001 to AC-003 | Implemented | *city*, *layout*, SC-001, SC-002 (AC-003 also SC-006) |
| AC-004 | Implemented | *city* (one for one after any sequence), *layout* (no object when no city) |
| AC-005 | Implemented | *guard* (no sending, one outward call, no storage), *city* (`open` only for a billboard), SC-006 (the network log); "asserted by recording ports" is met by the guard and by construction |
| AC-006 | Implemented, with a limit | **F-1** |
| AC-007, AC-008 | Implemented | *city* (heights; a document added below) |
| AC-009 | Implemented | *city* (identity from the path, variety), SC-002 (theme and seasons) |
| AC-010 | Implemented, with a limit | SC-002 (visual); **F-2** (the test half) |
| AC-011, AC-012 | Implemented | *city*, *additions*, the foundation's carousel, SC-001 |
| AC-013, AC-014 | Implemented | *city* (depth, the bound), SC-001 (a ten-level chain) |
| AC-015 | Implemented | *additions* (`only`), SC-001 |
| AC-016 | Implemented, with a limit | *layout*, *city*, SC-005; see FR-014 |
| AC-017, AC-018 | Implemented | *city*, SC-001, SC-006 |
| AC-019, AC-020 | Implemented | *city* (`follow`, `shouldAdopt`), SC-003 |
| AC-021 to AC-023 | Implemented | *city*, *layout*, SC-003, SC-004 |
| AC-024 to AC-026 | Implemented | *city*, *additions*, *layout*, SC-002, SC-004 |
| AC-027 | Implemented | *additions* (the boundary), *layout*, the full run; a thrown drawing error in a browser was not run |
| AC-028 | Implemented | *layout*, *guard*, SC-001 |
| AC-029 | Implemented, with a limit | *measure* (DOM-free, one machine, 1,000 entries, ten levels, 20,000 entries), SC-006 (scrolling the 1,000-entry level by eye); no browser layout, paint or scroll was measured |
| AC-030 | Implemented | *guard*, the Sandbox suite unchanged (86 of 86), the recorded diff |
| AC-031 | Implemented | SC-001 and SC-002 together, accepted by the Product Owner |
| AC-032 | Implemented | *city*, SC-002 |

### Scenarios

SC-001 to SC-006 were each **executed by the Product Owner against the approved oracle and accepted** (browser not stated, per-step detail not given): SC-001 and SC-002 with DEP-1 (slice 1), SC-003 and SC-004 (slice 2), SC-005 and SC-006 with DEP-2 (slice 3). Automated checks VC-01 to VC-13: implemented and passing in their gates, **except** the two planned halves of VC-05 and VC-02 named in F-1 and F-2; VC-10 is a measurement and VC-13 a recorded inspection.

### Business rules and non-functional requirements

BR-1 to BR-10 hold (BR-3 by the guard; BR-9 by the departures below; BR-10: the world handles names and structure only). NFR-1 (guard, no new route or message), NFR-2 (measurement, proportionate), NFR-4 (the boundary), NFR-5 (determinism), NFR-6 (nothing scheduled at rest, asserted with an injected scheduler for `atRest`), NFR-7 (no dependency, workspace or server code; `package-lock.json` unchanged) and NFR-8 hold; **NFR-3** holds within the limit of FR-014 (no screen reader or other assistive technology was recorded).

## 3. Approved departures and changes

All approved by the Product Owner: **D-1 to D-6** (one city; markers; volume; the Knowledge window collapsed; no new animation; the observation tower), **DEP-1** (the unknown folder, accepted at SC-002), the **caption** (PD-6), **DEP-2** (the focused-entry chip, accepted at SC-005), and the implementation deviations accepted on 2026-12-11: the component is `CityWorld.tsx` (`City.tsx` is the same file as `city.ts` on a case-insensitive volume); `shiftBy` was added to F-2 as the means by which the continuity rule keeps the anchor in place; the baseline's open country is the shared component `OpenCountry`; the Knowledge window's default place is 84 px from the top. Plan decisions PD-1 to PD-12 and clarifications C-1 to C-3 as approved (C-1: no maximum latency is claimed while the user keeps interacting).

## 4. Verification statement

**Ran:** build, typecheck and lint (exit 0) at each slice; the automated suites of every slice; the one authorized full `npm test` (4,147 executed, 4,145 passed, 2 failed; Studio 976, the Sandbox 86, `tools/distribution` 584, `apps/cli` 710 in the earlier slice run, the rest passing); a DOM-free measurement; the Product Owner's by-hand scenarios SC-001 to SC-006 (browser not stated). **The two failures are known and unrelated:** Issue [`Q-017`](../../ISSUES.md) (the `tools/methodology` guard names the Sandbox's `cities.ts`; this Story changed nothing under `apps/sandbox`). **No complete passing run of the repository is claimed.**

**Not verified:** any browser other than the Product Owner's (unnamed) one; VoiceOver or any other assistive technology and input methods; hostile terminal output (`Q-013`); the hooks' behavior (the adoption of a change at rest, the focus, pointer and wheel input) by any automated test (the repository has no DOM library or browser driver); a thrown drawing error in a real browser; timing and frame rate of any animation; a 300-character name and the scaling of a facade by test (F-1, F-2); and, on disk, the shapes the volume cannot hold (names that are not valid UTF-8, case-only pairs, the observation's 20,000-entry and 32-level bounds as a deep tree), which were checked on model fixtures. The circuit breaker was not exhausted: three corrections of my own tests, each rerun once, are in the log.

## 5. Fundamental knowledge

Updated: `product/visual-world.md` (a new section, *The Fundamental city*, and the revised verification state, what Studio shows, accessibility, departures and limits), `technical/visual-world.md` (the city's data flow, `city.ts` and `CityWorld.tsx`, the foundation's optional additions, Studio's presentation changes, the guards and suites), `product/studio.md` (the page presents the city; the observation view is the Knowledge window's content, collapsed at first), `technical/studio.md` (the page section), `testing/test-infrastructure.md` (the city suites, the fixture script, the full-run figures), `technical/build-and-tooling.md` (the page's size, no new dependency), `README.md` (the index and the verified date). **No change** to `technical/project-observation.md` (the observation is read as it is), `technical/workspace-architecture.md` (the Sandbox is unchanged and nothing depends on it), `AGENTS.md`, the methodology files or the knowledge architecture. Nothing speculative, abandoned or unimplemented was promoted: the statements about verification name their limits, and F-1 and F-2 are stated in `product/visual-world.md` and `technical/visual-world.md` as held by unchanged code and accepted by hand but not asserted by a test.

## 6. Trackers

No Issue or Release Blocker was registered, resolved, withdrawn or re-designated. **Pointers added** (status and evidence otherwise unchanged): `Q-017` (it recurred in this Story's full run; the decision stays the Product Owner's), `Q-007` (the city, the list, the keyboard operation and the adoption at rest are unverified in any browser but the Product Owner's, and in any assistive technology), and `RB-002` (this Story makes no browser claim and settles none of its parts; a run with two known failures is not a complete passing run). **Open in v2 and unchanged:** every other Issue and Release Blockers `RB-001` and `RB-002`; the full state is in [ISSUES.md](../../ISSUES.md) and [RELEASE-BLOCKERS.md](../../RELEASE-BLOCKERS.md). **Carried to roadmap Story 016 (not Issues):** Ongoing, versions and Stories and every symbolic object for them; the version craft that has no neutral drawing; the index-based remembered scroll position of a level that changed meanwhile (plan R-3, accepted).

## 7. Closure

Every requirement is Implemented, Implemented with a stated limit, or Changed with approval; no unapproved deviation, no verification missing beyond the stated limits, and no conflicting authoritative record remains. **F-1 and F-2 were put to the Product Owner, who decided on 2026-12-11 (option A) to accept both as recorded limits and close**: the properties are held by code this Story did not change and were accepted by hand (the 255-byte name at SC-005, the facades at SC-002); no test was added or run. The limits are in section 2 and in Fundamental. The Story is closed. Closure is not release approval: `RB-001` and `RB-002` remain open, the repository has no complete passing test run (4,145 of 4,147, the two failures being `Q-017`), and the Studio candidates are development candidates.
