# 011-version-release-and-archive — Tasks (Vertical Slices)

**Revision 3 (2026-12-14), approved by the Product Owner on 2026-12-14** ("Approve slices"): slices 10 to 14 added for plan revision 6; slices 1 to 9, their evidence and their checkpoints are unchanged. Everything that names slices 10 to 14 is revision 3; the rest is revision 2.

Revision 2 (2026-12-14), **approved by the Product Owner on 2026-12-14**: the nine parent slices, their execution order, dependencies and verification coverage, with the manual scenarios grouped into **four checkpoints**. No scenario or acceptance criterion changed.

**Inputs:**
- [01-spec.md](./01-spec.md), approved revision 5: FR-001 to FR-029, AC-001 to AC-035.
- [02-plan.md](./02-plan.md), approved revision 5: cited as "plan §x"; checks VC-01 to VC-24; scenarios SC-001 to SC-008.
- Revision 3: specification revision 6 (FR-030 to FR-033, AC-036 to AC-043, EC-20 to EC-23) and plan revision 6 (plan §0: §0.3 design, VC-25 to VC-32, SC-009, SC-010), both approved by the Product Owner on 2026-12-14.
- [02b-sandbox-notes.md](./02b-sandbox-notes.md), Sandbox `Completed`. **Two cities is the visual and behavioral reference** where it differs from the Story case.

## Conventions

- **Tests run only through `npm test`**, which records them in `tests/status/TEST-STATUS.md`. A new or moved test is confirmed to appear there.
- **"Gate (workspaces)"** means these commands, each run on its own with its own observed exit status: `npm run build`, `npm run typecheck`, `npm run lint`, then `npm test -- --workspace <each listed workspace>`, plus any workspace `npm test -- --affected` reports beyond them. A run expected to exceed ten minutes is put to the Product Owner first. The **full `npm test` runs only on the Product Owner's explicit authorization**, asked for in slice 7.
- **Circuit breaker:** two failed attempts per failing test, then stop and report (`TEST_METHODOLOGY.md` §4).
- **Verification runs after the whole parent slice.** Sub-slices are code checkpoints; tests are written in the sub-slice that creates the behavior.
- **Entry condition.** Sub-slice 1.1 records the current commit and a baseline run of the Studio, CLI, Sandbox and distribution suites in `03-implementation-log.md`. Failures already present are classified there, not fixed by this Story. Uncommitted work (the Sandbox cases, the `AGENTS.md` §6 amendment, the Story records) is preserved; nothing is committed or pushed unless the Product Owner asks.
- **Assertion change register.** Every changed assertion is recorded in `03-implementation-log.md` with its old value, new value and the approved change behind it (slice 2 rewrites the drawing assertions, plan R-14). No assertion is weakened.
- **By-hand scenarios** are run by the Product Owner in their browser on a synthetic project, with the fixture agent and no model call, at the four checkpoints below, and recorded in `tests/status/TEST-STATUS-by-hand.md`. The agent prepares the fixture and the steps, drives no browser and claims no scenario it has not been told passed.
- **Automated verification runs after every parent slice**, checkpoint or not.
- **Sandbox isolation:** drawings and logic are copied from the approved cases; production never imports or names the Sandbox. The cases change only as compiling requires (plan §2.9).
- **Guards and disclosures travel with their behavior.** A slice that adds a module extends VC-15's guards to it; a slice that changes what Studio discloses changes the disclosure and its statement test (VC-16). Slice 7 completes and re-reads both.
- **Stop points for the Product Owner** (nothing is applied before the answer): a collision with Studio's chrome or a crowded level that offsets cannot solve (R-11, R-12); an unacceptable archive cost in VC-14 (R-3); Git behaving differently from plan §0.2 (R-21); a need for a Core change, a new dependency, message type or abstraction beyond the plan; a test that can only pass by weakening it.
- **Obligations that do not apply to any slice:** `PRODUCT_METHODOLOGY.md` holds only its heading; `knowledge/fundamental/show-runners/` does not exist; the project defines no data classifications (each "Data" line states the data touched).
- **Issues:** none registered by this breakdown; no `Known Behavior` decision applies. `RB-001`, `RB-002` and every open Issue stay as they are.

### Order

Slices keep plan §8's numbers, because the plan refers to them. They are listed in execution order, so **slice 7, which closes the Story's implementation, is last**. Slices 8 and 9 do not depend on each other. Slices 10 to 14 (revision 3) follow in number order; slice 12 does not depend on 10 or 11.

## Manual verification checkpoints

At each checkpoint implementation **stops** and waits. The next slice does not start until the Product Owner reports the checkpoint passed.

| Checkpoint | When | What is looked at | Scenarios | Slices it lets be checked |
|---|---|---|---|---|
| **1** | after slice 2, before slice 3 | the redesigned visual world | SC-001 steps 1 and 2 (only what exists: no pill, rocket, satellite, tree or kite); SC-006 step 4 | 2 |
| **2** | after slice 5, before slice 6 | the release action, version shortcuts and release animation | SC-001 steps 1 to 7 (step 1 without the tree and kite); SC-002; SC-003; SC-005 steps 1, 3 and 4; SC-006 steps 1 to 3 | 3, 4, 5 |
| **3** | after slice 8, before slice 9 | the read-only archive and Working Tree Review, with Discard Changes | SC-004; SC-005 step 2; SC-007 (step 7 without its search check) | 6, 8 |
| **4** | closing, in slice 7 | Knowledge Search and the complete integration | SC-008; SC-001 step 1 complete (tree and kite); SC-007 step 7's search check | 9, 7 |
| **5** | after slice 10, before slice 11 | the ground under every object, and the specification's target | SC-001 (its added steps) | 10 |
| **6** | after slice 11, before slice 12 | the actions button and its board | SC-010 | 11 |
| **7** | after slice 13, before slice 14 | the pin and the detached windows, with real saving | SC-009; SC-004 (its added detached window) | 12, 13 |

## Progress and acceptance

Implementation progress and manual acceptance are recorded separately.

- **A parent slice is checked `[x]` only when fully verified:** its code, its automated verification and its manual acceptance. A checked sub-slice means only that its code is written.
- **`03-implementation-log.md` holds one table**, updated as each thing happens: slice, code, automated verification, manual acceptance (its checkpoint, and `pending` or `passed`). A slice can be implemented and passing automatically while still unaccepted, and is reported that way, never as verified.
- **The hub's Implement cell** says both, for example `In Progress (1 of 9 parent slices complete; 2 implemented, manual acceptance pending at Checkpoint 2; next action: …)`.
- **Dependencies between checkpoints.** A later slice may start once its prerequisites are implemented and their automated verification has passed, even while their manual acceptance waits for a later checkpoint. The Product Owner approved this with the four checkpoints (2026-12-14); it applies to a run of all slices and to a run of one named slice. It does not let a slice start past a checkpoint that has been reached and not passed.
- **A failed checkpoint step** leaves the slice that owns it unchecked. It is corrected within that slice under the circuit breaker, the automated verification of that slice and of every later slice the correction touches is run again, and the Product Owner repeats the failed scenario.

**Change of 2026-12-14 (Product Owner):** the parts of Checkpoint 2 not yet performed (SC-002 steps 4 and 5, SC-003, SC-005 steps 3 and 4, SC-006 step 3) are run at Checkpoint 3; slice 6 started before them. Slices 3 and 5 stay unchecked until then.

## Slice List

- [x] **1. Records and lifecycle logic (plan §2.1, §2.2)**
  - **Scope:**
    - `server/records.ts`: each version's release date on the `records` message; `page/facts.ts`: its strict validation.
    - `page/versions.ts` (new, pure): `lifecycleOf`, `activeVersions`, `latestRelease`, `releaseFacts`; `shared/targets.ts`: `versionOfPath`.
    - `studio-records` disclosure (plan §6.4). Its sentence on the number of open Release Blockers becomes visible with slice 2.
    - `ongoing-fixture.mjs`: the release shape (two or three versions, a tie, an undated release, a later release with a lower number).
  - **Dependencies:** None.
  - **Requirements:** FR-012, FR-013, FR-016, BR-3, BR-6; NFR-7, AC-028 (`studio-records`); the logic behind AC-002, AC-007, AC-012.
  - **Data & Classifications:** version status and release date, newly sent to the page (plan §6.2).
  - **Cross-Cutting:** nothing stored (NFR-4); the one-place-names guard kept; the record layer stays informational (BR-1).
  - [x] **1.1 Baseline and the date on the wire**
  - [x] **1.2 The pure lifecycle module and disclosure**
  - **Verify (after full parent slice):** VC-01, VC-02, VC-03, VC-16 (`studio-records`). Gate (`apps/studio`, `apps/cli`, `tools/distribution`).
  - **Manual acceptance:** none required: nothing new is visible yet.
  - **Show-Runners (after tests pass):** None: no profile is configured.

- [x] **2. The world's redrawn objects (plan §2.3, §2.10, §2.11)**
  - **Scope:**
    - The thirteen chosen drawings replace the earlier ones in `page/world/objects/`; the earlier drawings are deleted. Kind identifiers stay (PD-10).
    - New states (the permit's not recorded, the card's Story name, the beacon's exact count), label spots and words in `ongoing.ts` (PD-11, PD-12).
    - `rocketUnit` removed, with the compile-only Sandbox adjustments.
    - The planet's texture and the way back on the screen's edge (both cities).
    - The fixture's redrawn-object shapes: `fixes` with one workspace, a 60-character Story name, fourteen task slices, two open Release Blockers.
    - Sandbox reference: notes "Variants chosen" and "Concept decisions", rows for the redrawn objects, the way back and the texture.
  - **Dependencies:** 1.
  - **Requirements:** FR-001, FR-002, FR-003, FR-027, FR-028; AC-001, AC-002, AC-003, AC-031, AC-032.
  - **Data & Classifications:** the Story's name and the open blockers count, already on the page, now drawn.
  - **Cross-Cutting:** NFR-1, NFR-2, NFR-3 (AC-026 for these drawings); recorded states only, unknown never drawn as known (BR-2, BR-6); foundation imports only React and itself (VC-15).
  - [x] **2.1 Framed paper, version headquarters and hub permit**
  - [x] **2.2 The Story's documents: hub card, plan, sandbox notes, tasks, log, reconcile**
  - [x] **2.3 Registries and folders, with their labels**
  - [x] **2.4 Planet texture, edge back sign and removals**
  - **Verify (after full parent slice):** VC-05 (version, hub, beacon, Story hub and unchanged rows), VC-07 (the redrawn objects), VC-18, VC-15 (foundation files). Gate (`apps/studio`, `apps/cli`, `apps/sandbox`).
  - **Manual acceptance: Checkpoint 1, immediately after this slice:** **SC-006 step 4**; **SC-001 steps 1 and 2**, limited to what exists now (headquarters, rows' words, redrawn objects, way back; no pill, rocket, satellite, tree or kite), which is the first look for R-12.
  - **Show-Runners (after tests pass):** None: no profile is configured.

- [x] **3. The Release action and its letter (plan §2.4)**
  - **Scope:**
    - `shared/command-contract.ts`: the ninth command and the `version` target; availability; the server's status re-read at dispatch (PD-2).
    - The "release" pill on the permit with its native button, the entries' list row, the absent-action caption.
    - The letter: version name pre-filled, the notice at its head with the two lines (PD-1).
  - **Dependencies:** 1, 2.
  - **Requirements:** FR-004, FR-005, FR-006, FR-007, FR-020, BR-1, BR-5; AC-004, AC-005, AC-006, AC-007.
  - **Data & Classifications:** the letter's text, memory and the agent's process arguments only.
  - **Cross-Cutting:** recorded facts inform and never disable Send (OQ-1); the existing command path, capability and terminal behavior are reused; Studio releases nothing.
  - **Verify (after full parent slice):** VC-05 (release row), VC-06, VC-07 (pill), VC-10 (release button, list row, letter). Gate (`apps/studio`, `apps/cli`).
  - **Manual acceptance: pending until Checkpoint 2:** **SC-005 steps 3 and 4**.
  - **Show-Runners (after tests pass):** None: no profile is configured.

- [x] **4. Version shortcuts and the one-flip arrival (plan §2.6)**
  - **Scope:**
    - The three ground places at Ongoing's root (`@ground/tree`, `@ground/rocket`, `@ground/space`); the tree's stays empty until slice 8.
    - The rocket on its pad with its life (PD-13), the sky satellite, their buttons and lists (PD-8).
    - `useQuickJump` in `CityWorld`, built on the existing `go` and `reset`; its fallback words.
    - Sandbox reference: notes, rows for the rocket, satellite and one flip.
  - **Dependencies:** 1; 2 and 3 for the scenarios' permit and pill.
  - **Requirements:** FR-012, FR-013, FR-014, FR-015, FR-016, FR-017; AC-011, AC-012, AC-013, AC-014 (outside a release sequence), AC-015, AC-016 (satellite, rocket, release action, way back), AC-026 (shortcuts).
  - **Data & Classifications:** None new: derived from adopted facts and the observed tree.
  - **Cross-Cutting:** NFR-1, NFR-2, NFR-4; EC-1, EC-7, EC-8, EC-10; chrome collisions checked and adjusted by offsets only (R-11).
  - [x] **4.1 Ground places and the quick jump**
  - [x] **4.2 Pad rocket, satellite, buttons and lists**
  - **Verify (after full parent slice):** VC-05 (ground places), VC-07 (pad and satellite), VC-09, VC-10 (pad and satellite buttons), VC-15. Gate (`apps/studio`, `apps/cli`).
  - **Manual acceptance: pending until Checkpoint 2:** **SC-001**, all seven steps, except that the tree and the kite of step 1 are not yet there (Checkpoint 4); **SC-005 step 1**.
  - **Show-Runners (after tests pass):** None: no profile is configured.

- [x] **5. The confirmed release (plan §2.5)**
  - **Scope:**
    - `ConfirmationTracker`, `sequenceEnd` and `shortcutState` in `page/versions.ts`.
    - `world/objects/releaseSequence.tsx` and `useReleaseSequence`: the three stages, 5.7 s, in a persistent layer behind its own boundary.
    - The shortcuts' consistency rule (PD-17) and the caption.
    - Sandbox reference: notes, row for the release sequence; the case's record panel covers late, undated, tied and simultaneous releases.
  - **Dependencies:** 2, 4.
  - **Requirements:** FR-008, FR-009, FR-010, FR-011, FR-015; AC-008, AC-009, AC-010, AC-014, AC-026 (sequence), AC-027 (drawing failure), AC-030.
  - **Data & Classifications:** None new: the tracker is page memory only.
  - **Cross-Cutting:** only adopted records confirm a release; NFR-1, NFR-5; EC-2 to EC-5, EC-9.
  - [x] **5.1 Confirmation and ending rules**
  - [x] **5.2 The sequence, its layer and the shortcuts' consistency**
  - **Verify (after full parent slice):** VC-04, VC-07 (sequence frames), VC-08, VC-10 (buttons during a sequence), VC-15. Gate (`apps/studio`, `apps/cli`).
  - **Manual acceptance: Checkpoint 2, immediately after this slice:** **SC-002**, **SC-003**, **SC-006 steps 1 to 3** (at 800 px and full width).
  - **Show-Runners (after tests pass):** None: no profile is configured.

- [x] **6. The read-only archive (plan §2.7, §2.8)**
  - **Scope:**
    - Server: the injected `releasedVersion` check at open, save and recreate, the `released-version` reasons, the two hold points (PD-6).
    - Page: the transition of an open document, the held state, **Discard my text**, the close and navigation question (PD-7).
    - The archive measurement, and `studio-documents` for the archive and the residual race, without a bound.
  - **Dependencies:** 1; 2 for the permit seen in SC-004.
  - **Requirements:** FR-018, FR-019, FR-020; AC-017, AC-018, AC-019 (release, archive), AC-028, AC-029; NFR-7; EC-1, EC-4, EC-6.
  - **Data & Classifications:** held document text, page memory only.
  - **Cross-Cutting:** knowledge integrity (nothing is written beneath a `Released` version; text is never lost silently); unknown stays editable (BR-6); terminals and editors unrestricted; `documents/` imports no records module.
  - [x] **6.1 The server guard and hold points**
  - [x] **6.2 The page's transition and held state**
  - [x] **6.3 Wire tests, measurement and disclosure**
  - **Verify (after full parent slice):** VC-11, VC-12, VC-13, VC-14 (reported as a measurement, never a bound), VC-15, VC-16. Gate (`apps/studio`, `apps/cli`, `tools/distribution`).
  - **Manual acceptance: pending until Checkpoint 3:** **SC-004**, **SC-005 step 2**.
  - **Show-Runners (after tests pass):** None: no profile is configured.

- [x] **8. Working Tree Review (plan §2.12)**
  - **Scope:**
    - `server/workingTree/`: the Git runner with its neutralizing options and refusals, status reading, eligibility and snapshot, differences, discard.
    - The `tree-*` messages; `page/workingTree/` controller and review window; the fruit tree drawing and button on its ground place.
    - `studio-working-tree` (new), the `studio-documents` sentence on version control and its mirror in `tools/distribution/contract/PLATFORMS.md`, and the distribution check for executed programs, if it lists them.
    - Sandbox reference: notes, variants 8 and 9 and the rows for the fruit tree and review window.
  - **Dependencies:** 4. The `AGENTS.md` §6 amendment and PD-16 option A are approved and in place.
  - **Requirements:** FR-022, FR-023, FR-029, BR-2, BR-4, BR-6; AC-016 (tree), AC-019 (review), AC-021, AC-022, AC-026 (tree, window), AC-027 (failed reading), AC-028, NFR-7, AC-033, AC-034, AC-035; EC-11, EC-13 to EC-16, EC-18, EC-19.
  - **Data & Classifications:** project file names and differences, sent to the session's page in memory only; protected names excluded (plan §6.2).
  - **Cross-Cutting:** only the seven fixed Git commands, on request; no program other than Git; the user's Git configuration never modified; fail closed; the two accepted limits said in the confirmation, the result and the disclosure; project containment; NFR-1 to NFR-5.
  - [x] **8.1 The Git runner and its guard** (built and guarded first: nothing else calls Git)
  - [x] **8.2 Status, eligibility and snapshot**
  - [x] **8.3 Differences and Discard Changes**
  - [x] **8.4 Protocol, controller, tree and review window**
  - [x] **8.5 Disclosures**
  - **Verify (after full parent slice):** VC-19, VC-20 (real Git, temporary repositories), VC-21, VC-24, VC-15, VC-16. Gate (`apps/studio`, `apps/cli`, `tools/distribution`).
  - **Manual acceptance: Checkpoint 3, immediately after this slice:** **SC-007**; step 7's check that search works waits for Checkpoint 4.
  - **Show-Runners (after tests pass):** None: no profile is configured.

- [x] **9. Knowledge Search (plan §2.13)**
  - **Scope:**
    - `server/search.ts`, read-only, with its bounds and cancellation (PD-18); the `search` messages.
    - `page/search/` controller and `targetOf`; the kite, the square sail and its motion, the result icons.
    - `studio-search` (new); the fixture's search shape (plan §7.2).
    - Sandbox reference: notes, variant 10 and the rows for the kite and search window.
  - **Dependencies:** 4.
  - **Requirements:** FR-024, FR-025; AC-016 (kite), AC-019 (search), AC-023, AC-024, AC-026 (kite, sail), AC-027 (failed search), AC-028, NFR-7; EC-8, EC-10, EC-12, EC-17.
  - **Data & Classifications:** queries, names and lines of Knowledge Markdown documents, memory and channel only; no index or cache.
  - **Cross-Cutting:** `knowledge/` only, through Core's contained reader; never a protected name or a link; capability required; NFR-1 to NFR-5.
  - [x] **9.1 Server search**
  - [x] **9.2 Controller and destinations**
  - [x] **9.3 Kite, sail and disclosure**
  - **Verify (after full parent slice):** VC-22, VC-23, VC-15, VC-16. Gate (`apps/studio`, `apps/cli`, `tools/distribution`).
  - **Manual acceptance: pending until Checkpoint 4:** **SC-008**.
  - **Show-Runners (after tests pass):** None: no profile is configured.

- [x] **7. Closing verification, guards and disclosures (plan §6.4, §7)**
  - **Scope:**
    - VC-15 completed with its planted sample, VC-16 for all four disclosures; `studio-observation`, `studio-terminal` and `rdd studio --help` re-read.
    - VC-17: the Sandbox unit tests of the mock fruit bound, mock search and mock Discard confirmation.
    - Checkpoint 4: Knowledge Search, and the observations that needed every feature (SC-001 step 1, SC-007 step 7).
    - No new behavior.
  - **Dependencies:** 1 to 6, 8, 9.
  - **Requirements:** FR-021, FR-026, NFR-6, NFR-7; AC-019, AC-020, AC-025, AC-026, AC-028.
  - **Data & Classifications:** None.
  - **Cross-Cutting:** Sandbox isolation and distribution integrity (nothing of the Sandbox in the package).
  - **Verify (after full parent slice):** VC-15, VC-16, VC-17; then the **full `npm test`**, only on the Product Owner's explicit authorization. AC-020 and AC-025 are confirmed against the Sandbox notes.
  - **Manual acceptance: Checkpoint 4:** **SC-008** (with slice 9), **SC-001 step 1** (tree and kite included) and **SC-007 step 7** (search included).
  - **Show-Runners (after tests pass):** None: no profile is configured.

- [x] **10. The world on the ground, and the specification's target (plan §0.3 A, B)**
  - **Scope:**
    - `world/layout/corner.ts`: `CORNER_DISTANCE` 1088, `GROUND_MARGIN` 52.
    - The planet drawn at `radius + GROUND_MARGIN` wherever its edge shows: `look/pastel/terrain.tsx` (terrain and `cover`), the surface texture, the sun's and moon's horizon in `look/sky.ts`.
    - `world/objects/documents.tsx`: the flat round target on the documents' two sticks, its name beyond it.
    - Sandbox: the wrapper `04-two-cities/layout.ts`, its ground margin and the `targetBoard` override are removed, so that the case draws production's (otherwise the shift applies twice; plan §0.5 had this at closing).
  - **Dependencies:** None.
  - **Requirements:** FR-030, FR-031; AC-036, AC-037; NFR-1 to NFR-3.
  - **Data & Classifications:** None.
  - **Cross-Cutting:** drawing only; no new dependency or stored state; Sandbox isolation kept.
  - [x] **10.1 Geometry and ground**
  - [x] **10.2 The target**
  - [x] **10.3 The Sandbox draws production's**
  - **Verify (after full parent slice):** VC-25, VC-26; the changed assertion of `corner.test.tsx` (1140 → 1088); Gate (studio, sandbox, cli, distribution, methodology).
  - **Manual acceptance: Checkpoint 5:** SC-001's added steps, with a look at a flip and at sunrise or sunset (by the fixture's clock if it offers one, else reported as not looked at).
  - **Show-Runners (after tests pass):** None: no profile is configured.
- [x] **11. The actions button on a Story's hub (plan §0.3 C)**
  - **Scope:**
    - `ongoing.ts`, `city.ts`: the board's slot leaves the Story's level; the button's specification (hub document, else first) takes its place.
    - `world/objects`: the pill generalized to a word and a document width; `storyCard` exports its width; `storyBoard.tsx` draws the board out of a box, without posts.
    - `commands/StoryBoard.tsx`, `CityWorld.tsx`: the button, unfolding and folding, the letter from the button, focus back; the entries' list row.
  - **Dependencies:** 10 (the same level drawing).
  - **Requirements:** FR-032; AC-038, AC-039; EC-23; BR-1, NFR-1, NFR-2.
  - **Data & Classifications:** None.
  - **Cross-Cutting:** commands stay usable in a terminal (BR-1); nothing is sent without Send.
  - [x] **11.1 Levels and names**
  - [x] **11.2 The button and the board**
  - **Verify (after full parent slice):** VC-27, VC-28; the changed assertions of `board.test.tsx` (the standing drawing) and of the city tests that expect the slot; Gate (studio, sandbox, cli, distribution, methodology).
  - **Manual acceptance: Checkpoint 6:** **SC-010**.
  - **Show-Runners (after tests pass):** None: no profile is configured.
- [x] **12. Several documents underneath, still one window (plan §0.3 D)**
  - **Scope:**
    - `page/documents/windows.ts` (new): the pinned and detached controllers, keys, routing, `unpin` and `close`.
    - `documents/controller.ts`: shared request identifiers, a navigation that can be made inert, where a followed link opens.
    - The request gate: at most 4 document requests in flight from the page, saves first, reset with the channel.
    - `App.tsx`: drives the holder. **No new control and no visible change.**
  - **Dependencies:** None.
  - **Requirements:** FR-033 (its underpinning), FR-019; AC-041, AC-043; the logic behind AC-040 and AC-042.
  - **Data & Classifications:** document text in page memory, as today, now possibly for several documents (plan §0.3 E).
  - **Cross-Cutting:** local only; the server, the protocol, the conditional save and protected names unchanged.
  - [x] **12.1 The gate and shared identifiers**
  - [x] **12.2 The holder, the controller's three injections and `App.tsx`**
  - **Verify (after full parent slice):** VC-29, VC-30 (with a server test showing the refusal the gate prevents), VC-31; every existing document test passes with no weakened assertion; the page source list gains `windows.ts`; Gate (studio, sandbox, cli, distribution, methodology).
  - **Manual acceptance:** none of its own: nothing visible changes. Checkpoint 7 covers it in use.
  - **Show-Runners (after tests pass):** None: no profile applies (no user-facing change), and none is configured.
- [x] **13. The pin and the detached windows (plan §0.3 D)**
  - **Scope:**
    - `WorldLayout.tsx`: a floating window per document, stacked; the pressed pin on the pinned one; the glide to the middle, cascade, narrow window, focus.
    - `documents/DocumentWorkspace.tsx`: a radio group name of its own per window, regions labelled by path.
    - `App.tsx`: history and address for the pinned window only; release, observation re-checks, leaving the tab for every window.
    - `studio-documents` disclosure reread and changed if a sentence of it is no longer true.
  - **Dependencies:** 12.
  - **Requirements:** FR-033, FR-019; AC-040, AC-042, AC-039 (keyboard of the pin); EC-20, EC-21, EC-22.
  - **Data & Classifications:** as slice 12.
  - **Cross-Cutting:** unsaved text is never lost without an explicit choice; no stored state; disclosure with behavior.
  - [x] **13.1 Windows on screen**
  - [x] **13.2 Unpin, links, history, release and leaving**
  - **Verify (after full parent slice):** VC-29, VC-31 (on the page), VC-32; the changed assertions of `world-layout.test.tsx` (documents as a list); Gate (studio, sandbox, cli, distribution, methodology).
  - **Manual acceptance: Checkpoint 7:** **SC-009**, and **SC-004** with a detached window holding unsaved text.
  - **Show-Runners (after tests pass):** None: no profile is configured.
- [x] **14. Closing of revision 3 (plan §0.4)**
  - **Scope:**
    - `rdd studio --help`, the disclosures and the guards reread against slices 10 to 13.
    - Specification AC-036 to AC-043 confirmed against the evidence recorded.
    - No new behavior.
  - **Dependencies:** 10, 11, 12, 13.
  - **Requirements:** AC-036 to AC-043; NFR-6, NFR-7.
  - **Data & Classifications:** None.
  - **Cross-Cutting:** distribution integrity and Sandbox isolation.
  - **Verify (after full parent slice):** Gate (studio, sandbox, cli, distribution, methodology); then the **full `npm test`**, only on the Product Owner's explicit authorization.
  - **Manual acceptance:** none of its own; a scenario whose behavior a later correction touched is run again.
  - **Show-Runners (after tests pass):** None: no profile is configured.

## Coverage

### Requirements

Every FR has at least one slice: FR-001 to FR-003 (2); FR-004 to FR-007 (3); FR-008 to FR-011 (5); FR-012, FR-013 (1, 4); FR-014, FR-017 (4); FR-015 (4, 5); FR-016 (1, 4); FR-018, FR-019 (6); FR-020 (3, 6); FR-021, FR-026 (Sandbox, confirmed in 7); FR-022, FR-023, FR-029 (8); FR-024, FR-025 (9); FR-027, FR-028 (2).

BR-1 (1, 3), BR-2 (2, 8), BR-3 (1), BR-4 (8), BR-5 (3), BR-6 (1, 2, 8), BR-7 (done in the specification). NFR-1 to NFR-3 (the slices that draw: 2, 4, 5, 8, 9), NFR-4 (1, 4, 9), NFR-5 (5, 8, 9), NFR-6 (7), NFR-7 (1, 6, 8, 9, 7).

### Acceptance criteria

| AC | Slice | AC | Slice | AC | Slice |
|---|---|---|---|---|---|
| 001, 002, 003 | 2 | 014 | 4, 5 | 025 | 7 |
| 004, 005, 006, 007 | 3 | 015 | 4 | 026 | 2, 4, 5, 8, 9, 7 |
| 008, 009, 010 | 5 | 016 | 4, 8, 9 | 027 | 5, 8, 9 |
| 011, 012, 013 | 4 | 017, 018 | 6 | 028 | 1, 6, 8, 9, 7 |
| | | 019 | 6, 8, 9, 7 | 029 | 6 |
| | | 020 | 7 | 030 | 5 |
| | | 021, 022 | 8 | 031, 032 | 2 |
| | | 023, 024 | 9 | 033, 034, 035 | 8 |

### Automated contracts

VC-01 to VC-03 (1); VC-04 (5); VC-05 (2, 3, 4); VC-06 (3); VC-07 (2, 3, 4, 5); VC-08 (5); VC-09 (4); VC-10 (3, 4, 5); VC-11 to VC-14 (6); VC-15 (2, 4, 5, 6, 8, 9, 7); VC-16 (1, 6, 8, 9, 7); VC-17 (7); VC-18 (2); VC-19 to VC-21 (8); VC-22, VC-23 (9); VC-24 (8).

### Scenarios

All eight scenarios are kept whole; only when each step is run is grouped.

| SC | Delivered by slices | Checkpoint |
|---|---|---|
| SC-001 | 2, 4 | 1 (steps 1, 2 in part), 2 (steps 1 to 7), 4 (step 1 complete) |
| SC-002, SC-003 | 5 | 2 |
| SC-004 | 6 | 3 |
| SC-005 | 3 (steps 3, 4), 4 (step 1), 6 (step 2) | 2 (steps 1, 3, 4), 3 (step 2); plan §8 named no slice for step 1 |
| SC-006 | 2 (step 4), 5 (steps 1 to 3) | 1 (step 4), 2 (steps 1 to 3) |
| SC-007 | 8 | 3, 4 (step 7's search) |
| SC-008 | 9 | 4 |

### Sandbox decisions and obligations

Every "Adopt" row of the Sandbox notes has its slice: headquarters, permit, the eleven other redrawn objects, the way back and the texture (2); the release pill and letter (3); the rocket, satellite and one flip (4); the release sequence (5); the archive words and held state (6); the fruit tree and review window (8); the kite and search window (9). "Do not build" (design bureau, museum) has none. No product obligation applies (empty Product Methodology).

### Revision 3 coverage

| Requirement | Slice | Acceptance criterion | Slice | Contract | Slice | Scenario | Slice and checkpoint |
|---|---|---|---|---|---|---|---|
| FR-030 | 10 | AC-036, AC-037 | 10, 14 | VC-25, VC-26 | 10 | SC-001 (added) | 10, checkpoint 5 |
| FR-031 | 10 | AC-038 | 11, 14 | VC-27, VC-28 | 11 | SC-010 | 11, checkpoint 6 |
| FR-032 | 11 | AC-039 | 11, 13, 14 | VC-29 | 12, 13 | SC-009 | 13, checkpoint 7 |
| FR-033 | 12, 13 | AC-040 to AC-043 | 12, 13, 14 | VC-30 | 12 | SC-004 (added) | 13, checkpoint 7 |
| | | | | VC-31 | 12, 13 | | |
| | | | | VC-32 | 13 | | |

Accepted Sandbox iteration 2: the ground and centre, and the target (10); the actions button (11); the pinned and detached windows (12, 13). No product obligation applies; no issue is registered.

