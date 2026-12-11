# 008-fundamental-visualization — Implementation log

Execution record of `/rdd-implement`: checkpoints, evidence, deviations and the assertion change register (plan §6.4). Nothing is committed, pushed or published (Product Owner's direction, 2026-12-11).

## Product Owner's directions for this run

- Preserve the approved scope and maximize reuse of the existing visual foundation; avoid redundant regression runs between slices.
- Run the full `npm test` only after the Product Owner's explicit authorization, at slice 3.
- **Stop after slice 1's automated gate** for the Product Owner's SC-001 and SC-002 before slice 2 starts.

## Slice 1: the city is drawn, navigable and opens documents

### 1.1 Entry condition and baseline record (done)

- **Commit:** `ae03e18` (`docs: methodology, roadmap and skills updates that accompany the record contracts`), on `main`. At the start of Implement the working tree held only this Story's own records (`knowledge/ongoing/v2/v2.md` and the untracked Story folder); no application file was modified.
- **Baseline run, Studio** (`npm run test -- --workspace apps/studio -- page boundary`, before any code change): 38 files, **464 tests, 464 passed, 0 failed**, recorded at `ae03e18e3ab9 / dirty:a2a3227ef0eb`.
- **Baseline run, Sandbox** (`npm run test -- --workspace apps/sandbox`): 6 files, **86 tests, 86 passed, 0 failed**, same record.
- These two runs are the comparison point for "no assertion weakened".

### Code checkpoints

- **1.2 `city.ts` and its unit tests (code done).** `apps/studio/src/page/city.ts` (pure): the constants naming `knowledge/fundamental` and `show-runners` (the one place), `displayName`, `buildCity`/`cityOf` (the drawing decision and, per entry, the folder or file entry the foundation draws), `levelOf`, `objectOf`, `roleOf`, `activate`, `lightable`, `crumbsOf`, `captionOf` (the content-state sentences). `apps/studio/test/page/city.test.ts` holds the unit tests of VC-01, VC-02 and VC-05.
- **1.3 Foundation additions F-1, F-3, F-4, F-6, F-7 (code done).** All optional; with them left out every existing caller behaves as before.
  - F-1 `useNavigation({ only })` (`scene/useNavigation.ts`): starts in that city; `startTravel` returns at once; both edges report no neighbour; a key at an edge only stretches.
  - F-3 `Breadcrumbs inline`; F-4 `FloatingWindow collapsed` (title bar only, no handles, no fixed height, `data-collapsed`).
  - F-6 `WorldFolder.unknown` and `Placed.unknown` (`layout/geometry.ts`, `empty` stays false for it), `doorOf` (no door), the building's DEP-1 drawing (`look/pastel/building.tsx`: softened colours, dashed outline, windows dark) and the label's start (`look/pastel/label.tsx`).
  - F-7 `<title>` with the item's name on every interactive item (`scene/Scene.tsx`).
  - Tests: `apps/studio/test/page/world/additions.test.tsx` (VC-07 for these five).
- **1.4 `CityWorld.tsx`, `WorldLayout.tsx`, `App.tsx`, the collapsed Knowledge window (code done).** `CityWorld.tsx` composes `useNavigation` (one city), `Scene`, `BackSigns`, the inline breadcrumbs and the caption. `WorldLayout` takes an optional `city` part and renders `CityWorld` in place of the open-country layer when given; the Knowledge window starts collapsed, with the control "Expand Knowledge" and "Collapse Knowledge" in its title bar (`aria-expanded`), its body present and `hidden`. Its default place moved down to 84 px, below the identity chips and the breadcrumbs row. `App.tsx` computes the observed view once and hands it to the Knowledge window and the city; the open call is the one the Knowledge window already makes. CSS: `.world-layer-live`, `.world-trail`, `.world-caption`, `.world-window-body[hidden]` in `studio.css`.
- **1.5 The fixture script (code done).** `apps/studio/test/fixtures/city-fixture.mjs`: initializes a directory with the built CLI and writes the shapes of plan §7.1. It was run once into a scratch directory to check that it works (1,000-entry level, ten-level chain, the mode-000 folder, a FIFO, a dangling link, the longest valid name) and the scratch directory was removed.
- **1.6 Tests, guards and the assertion register (code done).** Composition tests added to `world-layout.test.tsx` (VC-06); the page-inventory guard in `boundary.test.ts` gained `city.ts` and `CityWorld.tsx`.

### Deviation from the plan (name only)

- **`City.tsx` is `CityWorld.tsx`.** The plan names the component `City.tsx` beside `city.ts`; on this repository's case-insensitive volume (the default macOS volume, which plan C-2 itself relies on) the two names are one file. The component is `CityWorld`; nothing else changes. The plan's later references to `City.tsx` read as `CityWorld.tsx`.

### Development-time check (not gate evidence)

- A first run of the new `city.test.ts` alone (`npm run test -- --workspace apps/studio -- city`) failed one assertion of my own test: two heights that are equal in value differed in the last binary digit (43.99999999999999 against 44). The test compared with `toBe`; it now compares with `toBeCloseTo`. No product code was involved and nothing was weakened (the claim is still equal heights). This run is recorded by the reporter but is not the slice's gate.

### Assertion change register (plan §6.4)

| Test | Old | New | Reason |
|---|---|---|---|
| `world-layout.test.tsx`: "draws nothing for the project in the world, and has no tuning control…" | the world draws nothing for the project | the same assertions, titled "…when the page gives it no city (Story v2/008 keeps this statement for that case)…" | FR-001 and FR-004 supersede the statement for a page that gives a city; it holds unchanged for the case without one, and the no-tuning-control, no-slider, no-index-link and no-mock-text assertions stay. Nothing weakened; a new group of tests states what the city draws. |
| `boundary.test.ts`: the page's inventory list of file names | the list without the new files | the list plus `city.ts` and `CityWorld.tsx` | An added list of names (plan §6.4); nothing removed or relaxed. |
| `world-layout.test.tsx`: the Knowledge window's expectations | the window is open | unchanged assertions; a new test states that it starts collapsed with its content present and hidden | D-4. |
| The world layer's `aria-hidden` | the whole layer | with a city, only the scene's drawing (a `<g aria-hidden>`); the layer without a city keeps the attribute | FR-014, FR-026 (plan §6.4); asserted in the new composition test. |

### Gate (automated part, 2026-12-11)

Each command on its own, each with its observed exit status; results recorded by the reporter in `tests/status/TEST-STATUS.md`.

| # | Command | Result |
|---|---|---|
| 1 | `npm run build` | exit 0 (11 tasks) |
| 2 | `npm run typecheck` | exit 0 (18 tasks) |
| 3 | `npm run lint` | exit 0 (11 tasks) |
| 4 | `npm run test -- --workspace apps/studio --workspace apps/sandbox` (attempt 1) | **2 failed**, 1,115 passed: both failures were mistakes in tests I wrote in this slice (see below); the Sandbox suite passed unchanged (86 of 86) |
| 5 | `npm run test -- --workspace apps/studio -- boundary world-layout` (attempt 2, after correcting those tests) | exit 0; 78 of 78 passed |
| 6 | `npm run test -- --workspace apps/cli --workspace tools/distribution` (first run) | all 710 and 584 tests passed, but the reporter **recorded nothing** (exit 2: "the working tree changed while tests were running"): I edited this Story's records during the run |
| 7 | the same command, rerun with the tree untouched | exit 0; **1,294 of 1,294 passed**, recorded |

**The two failures of run 4 (attempt 1; test-authoring mistakes, no product code involved).**
- `boundary.test.ts` page inventory: I had listed `CityWorld.tsx` after `Cloud.tsx`, but the list is sorted and `CityWorld.tsx` sorts first. Corrected the order.
- `world-layout.test.tsx`, "leaves the planet…": my regular expression read `left:` as an integer and the document window's left is `726.4px`. It now accepts decimals.

Neither test was weakened; the assertions are the same. Attempt 2 is the one rerun the circuit breaker allows; it passed. The other 1,115 tests of run 4 did not depend on the corrected files and the product code did not change between runs 4 and 5.

**Checks of the slice (plan §7.3), as run:**
- **VC-01** the mapping, **VC-02** facades and the tower, **VC-05** names: `test/page/city.test.ts` (20 tests), all pass.
- **VC-06** composition: the new group of `world-layout.test.tsx` and the existing Story v2/007 composition checks, all pass.
- **VC-07** F-1, F-3, F-4, F-6, F-7: `test/page/world/additions.test.tsx`; the Sandbox suite passes unchanged (86 of 86).
- **VC-11** Studio's existing suites: every Studio, CLI and distribution test passes; the only assertions changed are those of the register above.

**What the gate does not show.** Static markup and pure logic only: no browser rendered the city. The look, the carousel, the turn, the collapse control and a real document opening are the Product Owner's SC-001 and SC-002. The hook's behavior (F-1's refusal of a journey at an edge) is checked only by its initial state in a probe and by the Product Owner's pushes in SC-001.

### Status

**Slice 1 is complete (2026-12-11).** The automated gate passed (above) and the Product Owner accepted SC-001 and SC-002, with DEP-1 (the dashed look of an unknown folder), the visual acceptance of AC-031. The acceptance is recorded in `tests/status/TEST-STATUS-by-hand.md`; the report named no browser. No Show-Runner profile exists, so no review applies.

## Slice 2: the city is live and truthful

### Code checkpoints

- **2.1 Foundation F-2 (`atRest`, `reset`, `shiftBy`) and F-5 (code done).**
  - `useNavigation` (`scene/useNavigation.ts`) returns `atRest`, `reset()` and `shiftBy(slots)`. `atRest` is a state: any movement (a scroll step, a turn, a drag, a stretch) sets it false and schedules one check through the animator; the check reports rest only when nothing is pending, no drag is on and neither a turn nor a journey runs, and otherwise checks again. At rest nothing is scheduled (asserted with an injected scheduler). `reset()` returns to the root level without a turn and forgets every remembered position and the selection. **`shiftBy(slots)`** moves the scroll position by whole slots without animation, inside the level: it is the means by which `follow` keeps the anchor where it was. It is a small addition to F-2 that the plan's table does not list by name (the table lists `center`, `reset` and `atRest`; `center` stays in slice 3); it adds no decision, since PD-5 already requires the anchor to keep its slot.
  - `WorldBoundary` takes an optional `fallback` (drawn in the failed state) and `resetKey` (a change clears a failed state); without them it is exactly as before.
- **2.2 `follow` and the adoption at rest (code done).** `follow`, `shouldAdopt` and `Place` in `city.ts`; `CityWorld.tsx` keeps the state it draws and adopts the newest one only at rest (phase 1: `follow`, then draw the new state; phase 2: apply the result: shift, reset, or the approved turn to the nearest existing ancestor). A state delivered while moving is held: the newest is derived from the page's view on every render and only the latest is adopted, once. The city is rebuilt only when the tree or whether a tree is shown changes (`cityOfArea`), not on every status or activity message.
- **2.3 The state words and decisions (code done).** `statusLines` (before any state and while scanning: the page's sentence and no object; unavailable: its reason; possibly out of date: the last state kept and labelled; no city: why, in the observed view's vocabulary, never "empty"), the vanished-place sentence from `follow` (shown until the next navigation), all in the caption, with the content-state words of slice 1. `tree.tsx` exports `PRESENCE_WORDS` so that the words are the observed view's own.
- **2.4 Tests and the assertion register (code done).** `city.test.ts` (VC-03 and VC-04: the status words, the adoption decision, the continuity rule), `world/additions.test.tsx` (VC-07: `atRest`, F-5), `world-layout.test.tsx` (VC-06 status parts).
- **Also changed (reuse, no new behavior):** the baseline's open country, which `WorldLayout` drew inline, is now the component `OpenCountry` in `CityWorld.tsx`, used by `WorldLayout` when no city is given and as the boundary's fallback; its output is unchanged and the existing tests that rendered it pass unchanged.

### Development-time check (not gate evidence)

- A first run of the new slice 2 tests alone (`npm run test -- --workspace apps/studio -- city additions world-layout`) failed two tests of mine: the static markup escapes an apostrophe (`&#x27;`), and my helper's default parameter replaced the `undefined` I passed to mean "no Fundamental". Corrected in the tests; no product code was involved and nothing was weakened. I also corrected one expectation of my own: with two entries gone, the nearest surviving entry's slot moves by two, not one.

### Assertion change register (plan §6.4)

No existing assertion was changed in slice 2. The tests added state new rules; the existing `WorldBoundary` tests (nothing drawn in the failed state, children otherwise) pass unchanged because the options are optional.

### Gate (automated part, 2026-12-11)

| # | Command | Result |
|---|---|---|
| 1 | `npm run build` | exit 0 |
| 2 | `npm run typecheck` | exit 0 |
| 3 | `npm run lint` | exit 0 |
| 4 | `npm run test -- --workspace apps/studio --workspace apps/sandbox` | exit 0; **Studio 1,053 of 1,053, Sandbox 86 of 86**, recorded |
| 5 | `npm run test -- --workspace tools/distribution` | exit 0; **584 of 584**, recorded |

Scoping, in line with the Product Owner's direction to avoid redundant regression runs between slices: of the dependents named in the slice's `Verify` line I ran `tools/distribution`, which packs and inspects the built page, and **not** `apps/cli`, whose process-level scenarios exercise Studio's server and not the page's drawing; `apps/cli` passed in full at slice 1 (710 of 710) and runs again in the single full `npm test` of slice 3. No code under `apps/cli` or the server changed.

**Checks of the slice (plan §7.3), as run:**
- **VC-03** status and no city, **VC-04** continuity: `test/page/city.test.ts`, all pass.
- **VC-06** the status parts: `test/page/world-layout.test.tsx`, all pass (the words for before any state, scanning, unavailable, possibly out of date, no city, an empty Fundamental).
- **VC-07** F-2 (`atRest`, `reset`, `shiftBy` exist and nothing is scheduled at rest) and F-5 (the fallback and the reset key, by direct call): `test/page/world/additions.test.tsx`, all pass; the Sandbox suite passes unchanged.
- **VC-11** Studio's existing suites pass unchanged.

**What the gate does not show.** The hook's behavior in a browser (that `atRest` really flips after a movement, the adoption of a change, the turn to an ancestor, the shift of the anchor) cannot be exercised without a DOM, as the plan says (R-1, R-2): it is the Product Owner's SC-003 and SC-004. A thrown drawing error is tested at the boundary class's logic, not by a real throw in a browser.

### Status

**Slice 2 is complete (2026-12-11).** The automated gate passed (above) and the Product Owner accepted SC-003 and SC-004 ("everything works as expected"), recorded in `tests/status/TEST-STATUS-by-hand.md`; the report named no browser. No Show-Runner profile exists, so no review applies.

## Slice 3: every way to operate, and the closing checks

### Code checkpoints

- **3.1 The level list, the focused-entry chip, `center` and the key selector (code done).**
  - `city.ts`: `listOf` (one item per object the user can reach, the sign left out; the label is the full display name, then the kind and state in words: "folder", "folder, empty", "folder, contents not readable", "folder, not read: limit reached", "folder, N entries cannot be shown", "folder, some contents unknown", "document", "document, open", "file", "link", "other") and `nextIndex` (an arrow or a page moves one step, Home and End the ends, no wrap). Folder state "some contents unknown" needed one more fact per folder (`partial`: something beneath it is unknown), computed in the same pass as the volumes.
  - `useNavigation` returns `center(index, animate)`: the approved settling to an entry (at once under reduced motion), refused while the world moves. This completes F-2 (`atRest`, `reset`, `shiftBy` came in slice 2).
  - `CityWorld.tsx`: an ordered list of native buttons (`ul.world-levels`) outside the scene's hidden drawing: one tab stop with a roving focus; focusing an entry centres and selects it; Enter or Space activates it (enter a folder, open a document, nothing for the rest); the focus starts at the first entry of a level entered or left and is kept where it can be when a level changes under it. The list is excluded from the world's own key handling (`.world-levels` in the key selector, F-8: an existing option, no change to the hook).
  - `studio.css`: every entry is visually hidden but the focused one, which shows as a chip in the caption's style (the chip tokens) with a visible outline and the complete name and state (DEP-2). The caption and the chip share one container at the bottom of the page.
- **3.2 Guards, contrast and measurement (code done).** `boundary.test.ts`: a group for the city (the Fundamental directory and the reserved folder named in exactly one page source and in no foundation file; the city's imports; no storage, network, location or sending; the one outward call). `world-layout.test.tsx`: the list's structure and the CSS rules (the chip tokens, the hidden entries, the visible outline). `city-measurement.test.tsx`: the DOM-free measurement. `city.test.ts`: `listOf` and `nextIndex`.

### Development-time and gate failures (test-authoring mistakes only)

The first run of the standard gate for this slice had two failures, both mistakes in tests I wrote in this slice, none in product code:
1. `world-layout.test.tsx` failed to load: a new group drew its markup when the file was collected, before the file's stand-in for the canvas is installed. The group now draws on first use.
2. A guard matched the type annotation `node: Entry` in `city.ts` with its pattern for the `node:` import scheme. It now matches only an import specifier.

The second run (the three files) had one failure: my new test computed the contrast of the chip tokens from `rgba()` strings the way a plain hex value is computed (2.08), where the existing chrome test converts them first and asserts 4.5 to 1 for the same tokens in both themes. I removed my duplicate and kept what is mine: that the caption and the chip use exactly those tokens. Nothing in the product was changed and no assertion of the existing test was touched. A third run of that file passed. Source files of the three tests also held literal bidirectional-formatting characters (my tool turned escapes into characters); they are escape sequences again, so that no source file of the repository carries a hidden direction-changing character.

### Assertion change register

No existing assertion changed in slice 3. The plan's §6.4 item "a world layer that is `aria-hidden` as a whole is narrowed to the scene's drawing" was made in slice 1 and holds; slice 3 adds the list and asserts it is outside the hidden group.

### Gate so far (2026-12-11)

| # | Command | Result |
|---|---|---|
| 1 | `npm run build` | exit 0 |
| 2 | `npm run typecheck` | exit 0 |
| 3 | `npm run lint` | exit 0 |
| 4 | `npm run test -- --workspace apps/studio --workspace apps/sandbox` (attempt 1) | 1 failed and one file not loaded (above); 1,034 other Studio tests and **the Sandbox's 86 of 86** passed |
| 5 | `npm run test -- --workspace apps/studio -- boundary world-layout city` (attempt 2) | 1 failed (above); 130 passed |
| 6 | `npm run test -- --workspace apps/studio -- world-layout` (attempt 3, after the correction) | exit 0; 33 of 33 |

Product code did not change between runs 4 and 6. Every test file that failed was corrected and passed on its last run; boundary and city passed in run 5.

**The measurement (VC-10), one machine, DOM-free, a measurement and not a guarantee** (`CITY-MEASUREMENT` line of run 4): mapping a level of 1,000 entries 0.7 ms, a tree nested ten deep 0 ms, the largest tree the observation can deliver (20,000 entries) 8.1 ms; the static drawing of the city for the same shapes 18.5, 1.6 and 17.7 ms; laying out the 1,000-entry level 0.4 ms. The scene of the 1,000-entry level draws 4 objects (the cost of the drawing follows what is near the view), and the list holds all 1,000 buttons. No browser rendered anything; layout, paint, scrolling and the keyboard in a browser were not measured. The test fails only for a freeze-level value (one second); none came near.

**The recorded diff (VC-13).** Changed source files, all under `apps/studio/src/page/`: `App.tsx`, `WorldLayout.tsx`, `studio.css`, `tree.tsx` (one export), the foundation's `Breadcrumbs.tsx`, `FloatingWindow.tsx`, `geometry.ts`, `lights.ts`, `building.tsx`, `label.tsx`, `Scene.tsx`, `WorldBoundary.tsx`, `useNavigation.ts`; added `city.ts` and `CityWorld.tsx`. Tests: `boundary.test.ts`, `world-layout.test.tsx` changed; `city.test.ts`, `city-measurement.test.tsx`, `world/additions.test.tsx` and the fixture script `city-fixture.mjs` added. **No change under `packages/*`, `apps/cli`, `apps/studio/src/server`, `apps/studio/src/shared` or `apps/sandbox`, and `package.json` and `package-lock.json` are unchanged** (`git diff` over those paths is empty): no dependency was added.

**The page's size.** `studio.js` 1,425,249 bytes and `studio.css` 18,346 bytes in the build of this slice, against 1,399,842 and 16,795 at the close of Story `v2/007` (+25,407 and +1,551), and 1,423,119 and 17,560 after slice 2. No performance guarantee is made.

### Departures for the reconcile record (BR-9, all approved)

- **D-4:** the Knowledge window starts collapsed, with a collapse and restore control in its title bar; its default place moved down to 84 px (below the identity chips and the breadcrumbs row).
- **DEP-1:** an unknown folder is the same building with softened colours, a dashed outline, no door and dark windows (approved at SC-002).
- **PD-6, the caption:** the baseline's notice chip, as one persistent chip at the bottom of the page, shown only while there is something to say.
- **DEP-2:** the focused entry of the level list shows as a chip with its complete name and state (to be confirmed at SC-005).
- **Names, not departures:** the component is `CityWorld.tsx` (the plan's `City.tsx` is the same file as `city.ts` on a case-insensitive volume), and the baseline's open country is the component `OpenCountry`, shared by the page and the boundary's fallback.

### Verification statement for Reconcile (draft; says only what was tested)

- **Tested automatically (macOS, Node.js 24.22.2, no browser):** the mapping from the observed tree to the city (volumes, heights, ids, order, facade identity as a function of the path, empty and unknown folders, the tower, markers, names, status words, the continuity rule, the adoption decision, the level list and its labels, the keys) on model fixtures; the foundation's additions F-1, F-3, F-4, F-5, F-6, F-7 and the F-2 members as far as static rendering allows; the page's composition by static markup; the guards of the city's boundaries; the cost of mapping and drawing for the plan's shapes.
- **Verified by the Product Owner by hand (browser not stated in the reports):** SC-001, SC-002 (slice 1), SC-003, SC-004 (slice 2), SC-005 and SC-006 (slice 3), with DEP-1 and DEP-2.
- **Checked on the filesystem and on models:** the fixture holds every shape the volume can hold (the longest valid name of 255 bytes, a mode-000 folder, a FIFO, a dangling link, a 1,000-entry level, ten levels); shapes the volume cannot hold (a 300-character name, names that are not valid UTF-8, case-only pairs, the observation's 20,000-entry and 32-level bounds as a deep tree) are covered on model fixtures only (plan C-2, R-7).
- **Not verified:** any browser other than the Product Owner's, VoiceOver and other assistive technology, input methods, the hook's behavior under real input by any automated test, and a thrown drawing error in a real browser; `RB-002`, `Q-007` and `Q-013` stay open and are carried unchanged.

### The full `npm test` (authorized by the Product Owner, 2026-12-11)

Run once, on the final tree, with nothing edited while it ran: `npm test` (every workspace). Result recorded by the reporter: **4,147 executed, 4,145 passed, 2 failed**, exit 1, at `ae03e18e3ab9`.

- **The two failures are Issue `Q-017`, already registered and unrelated to this Story:** `tools/methodology` `test/boundary.test.ts`, "names no development-copy file in any runtime source" and "allows the D-3 exception only for the Claude Code adapter". Both name the same file, `apps/sandbox/src/experiments/04-two-cities/cities.ts`, whose comment and string name `DEVELOPMENT_METHODOLOGY`; this Story changed nothing under `apps/sandbox` (the diff is empty there) and the files it added name no development-copy file. No new Issue is registered; `Q-017` is cited.
- Every other workspace passed in full: Studio 976 (the three new test files among them: `city.test.ts` 37, `city-measurement.test.tsx` 2, `world/additions.test.tsx`), the Sandbox suite, Core, the CLI, the distribution tools and the rest (the per-workspace counts are in the reporter's record). **No complete passing run of the repository is claimed**: the run is 4,145 of 4,147 with the two known failures.
- This run is also the evidence for the dependents (`apps/cli`, `tools/distribution`) on the final tree.

### Status

**Slice 3 is complete (2026-12-11).** Its code, the standard gate and the authorized full `npm test` (4,145 of 4,147; the two failures are the known `Q-017`) are done, and the Product Owner accepted SC-005 and SC-006, DEP-2 and the recorded implementation deviations, and accepted the existing full test result with the two `Q-017` failures documented as above. No additional test was run after the acceptance. No Show-Runner profile exists, so no review applies.

## Close of Implement

All three parent slices are complete and verified as recorded: slice 1 (SC-001, SC-002), slice 2 (SC-003, SC-004), slice 3 (SC-005, SC-006), each with its automated gate; the single full `npm test` is 4,145 of 4,147 with the two registered `Q-017` failures. Implement is `Completed`; **Reconcile has not run** and is the Product Owner's to invoke. Open for Reconcile, stated and not settled here: the browser coverage (`RB-002`, `Q-007`, `Q-013`), the unrepeatable-on-disk shapes verified on models only (plan C-2, R-7), and the plan's §6.5 "Reconcile impact" list (`product/visual-world.md`, `technical/visual-world.md`, `product/studio.md`, `technical/studio.md`, `testing/test-infrastructure.md`, `technical/build-and-tooling.md` for the page size, `technical/project-observation.md` expected unchanged).
