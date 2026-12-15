# 011-version-release-and-archive — Implementation Log

## Progress and manual acceptance

A slice is checked in [03-tasks.md](./03-tasks.md) only when its code, automated verification and manual acceptance are all done.

| Slice | Code | Automated verification | Manual acceptance |
|---|---|---|---|
| 1 | done | passed (2026-12-14) | none required |
| 2 | done | passed (2026-12-14) | Checkpoint 1: passed (2026-12-14) |
| 3 | done | passed (2026-12-14) | Checkpoint 3: accepted on the Product Owner's statement (2026-12-14) |
| 4 | done | passed (2026-12-14) | Checkpoint 2: passed (2026-12-14) |
| 5 | done | passed (2026-12-14) | Checkpoint 3: accepted on the Product Owner's statement (2026-12-14) |
| 6 | done | passed (2026-12-14) | Checkpoint 3: accepted on the Product Owner's statement (2026-12-14) |
| 8 | done | passed (2026-12-14) | Checkpoint 3: accepted on the Product Owner's statement (2026-12-14) |
| 9 | done | passed (2026-12-14) | Checkpoint 4: SC-008 accepted (2026-12-14) |
| 7 | done | passed (2026-12-14), full `npm test` included | Checkpoint 4: accepted (2026-12-14) |
| 10 | done | passed (2026-12-14) | Checkpoint 5: passed (2026-12-14) |
| 11 | done | passed (2026-12-14) | Checkpoint 6: passed (2026-12-14) |
| 12 | done | passed (2026-12-14) | none required |
| 13 | done | passed (2026-12-14) | Checkpoint 7: accepted on the Product Owner's statement (2026-12-14) |
| 14 | done (no code) | passed (2026-12-14), full `npm test` included | none of its own |

## Entry (2026-12-14)

- **Commit:** `2424863` (`242486389b0a…`), with uncommitted work preserved: the `AGENTS.md` §6 amendment, the approved Sandbox cases, this Story's records and `v2.md`'s Stories row.
- **Baseline:** `npm test -- --workspace apps/studio --workspace apps/cli --workspace apps/sandbox --workspace tools/distribution`, exit 0: **2737 executed, 2737 passed, 0 failed**. No failure to classify.
- **Processes:** idle `test-cli.mjs` fixture processes left by runs of 2026-12-13 are still listed by `ps`. This Story did not start them; they are left alone.

## Assertion change register

| Slice | Test | Old | New | Approved change |
|---|---|---|---|---|
| 1 | `records.test.ts`, `records-delivery.test.ts`: the expected version facts | no `released` | `released: null` added | FR-013, plan §2.1: the release date on the wire |
| 1 | `page/facts.test.ts`, `page/ongoing.test.ts`, `page/commands/{actions,board,guided}.test.ts*`: version facts built by the tests | no `released` | `released: null` added; each refused message keeps its own single defect | the field is required (plan §2.1) |
| 2 | `page/ongoing.test.ts`: the hub with an unreadable status | no object (a generic billboard) | `version-craft` with no state | PD-11, FR-002 |
| 2 | `page/ongoing.test.ts`: the Story hub's object; the open beacon; the version folder's row | no `story`; no `open`; "v2, version folder" | `story`; `open` when exact, "at least" otherwise; the status in words | FR-001, FR-027, PD-12 |
| 2 | `page/world/additions.test.tsx`: the checklist station | boxes of 8; an empty board equals the neutral one | boxes of 10; the neutral board says NOT RECORDED | the approved flat station (notes, S-3) |
| 2 | `page/world/corner.test.tsx`: the way back | a sign carried on the corner planet | the edge sign (VC-18) | FR-028 |
| 2 | `page/world/{objects,corner,live,additions,defaults}.test.ts*`, `page/commands/composer-render.test.tsx`, Sandbox `architecture` and `symbols` tests | `rocketUnit` passed; default 0.85 | removed | plan §2.3: its last user is gone |
| 2 | Sandbox `symbols.test.ts`: the hub | a rocket or a satellite | the permit's stamp | S-2, FR-001 |
| 2 | Sandbox `symbols.test.ts`: the Story hub's text | the file name on a plaque | the Story's number and name on the card | S-3, FR-027 |
| 2 | `boundary.test.ts`: the list of page sources | with `satellite.tsx` | without it, with the six new files | plan §2.10 |
| 3 | `commands-availability.test.ts`, `page/commands/support.ts`: the command set | eight | nine, with `rdd-release-version` | FR-004, plan §2.4 |
| 3 | `boundary.test.ts`: the list of page sources | without `releaseTab.tsx` | with it | plan §2.4 |
| 4 | `page/ongoing.test.ts`: Ongoing's root entries, the shape comparison with Fundamental, the two cities | the sign first; no `facts` | the three ground places first; `facts` on the world | FR-012, plan §2.6 |
| 4 | `boundary.test.ts`: the page sources and the city's import rule | without the shortcuts' modules | with them; the same import rule added for the new modules themselves | plan §2.6 |
| 5 | `boundary.test.ts`: the list of page sources | without the sequence's two modules | with them | plan §2.5 |
| 6 | `page/documents-render.test.tsx`, `page/world-layout.test.tsx`: the workspace model and actions built by the tests | without `asking`, `released`, `held`, `reopen`, the three actions | with them | plan §2.7 B |
| 8 | `boundary.test.ts` (server): no process outside the opener and terminals; no environment read outside two modules; no module names `git`; no write outside `claim.ts` | held for every server module | `workingTree/git.ts` alone is excepted from the first three and held to its own, narrower guards (VC-24); the working tree's string literals are set aside by the write guard, as the documents' are | `AGENTS.md` §6 (amended 2026-12-14), plan §2.12 |
| 8 | `boundary.test.ts` (page): the page sources; the city's import rule | without the review's files | with them; `words.ts` held to its own rule (the shared shape's types only) | plan §2.12 |
| 8 | `assembly.test.ts`, `inventory.test.ts`, `publication.test.ts`: the package's entries | 197 (runtime 137, Studio 53) | 203 (143, 59): five server modules and one shared | plan §2.12; section 6.4 had expected no inventory entry |
| 9 | `boundary.test.ts` (page terminal): no text field or input outside the command composer | one module excepted | `search/SearchForm.tsx` also, held to exactly its two inputs, with no submit and no terminal | spec FR-025 |
| 9 | `boundary.test.ts`: the page sources; the city's import rule | without the search's files | with them; `search/target.ts` held to its own rule | plan §2.13 |
| 9 | the three package tests: the entries | 203 (runtime 143, Studio 59) | 205 (145, 61): `server/search.js` and `shared/search.js` | plan §2.13 |
| 7 | `studio.test.ts` (CLI): the help of `rdd studio` | "starts no program except your system's browser opener" and writes only the lock, saved documents and settings | names the user's Git and the files confirmed for discard | plan §6.4: the statement had become untrue with slice 8 |
| 1 | `boundary.test.ts`: the list of page sources | without `versions.ts` | with it | plan §2.2: the new module |
| 10 | `page/world/corner.test.tsx`: the planet's centre | 1,140 px outside the corner | 1,088 px | FR-030, plan §0.3 A |
| 10 | `page/world/{corner,additions,clock}.test.tsx`: the radius the terrain and the cover draw | the planet's own radius | that radius plus the 52 px ground margin; bases, trees and placing still asserted on the planet's own radius | FR-030, plan §0.3 A |
| 11 | `page/commands/board.test.tsx`: the board's drawing | a compact board on posts with its words, lifting on hover | nothing while folded; no posts, footing or words; it comes out of a given box | FR-032, plan §0.3 C |
| 11 | `page/commands/slot.test.ts`: the board in a level | one slot among the level's entries, between the console and the specification | no entry of any level; offered on the hub, else the specification or first document; its row after that document | FR-032, PD-24 |
| 12 | `boundary.test.ts`: the page sources | without `gate.ts`, `windows.ts` | with them | plan §0.3 D |
| 12 | `boundary.test.ts`: who may call `send` | the controllers, the connection and `App.tsx`; in documents the controller alone | also `documents/gate.ts` and `windows.ts`, held to making no message of their own | FR-033, plan §0.3 D: one gate for every window |
| 13 | `page/world-layout.test.tsx`, `page/commands/layout.test.tsx`: the document window's props | one document, its path and a close control | a list of windows with close and unpin | FR-033, plan §0.3 D |
| 13 | `boundary.test.ts`: `name` attributes in the document workspace | the fixed `doc-mode` | a group name per window ending in React's own identifier, still never from a document | FR-033: several workspaces at once |
| 13 | `boundary.test.ts`: the page sources | without `DocumentLayer.tsx` | with it | plan §0.3 D |

## Slice evidence

### Slice 1: records and lifecycle logic (2026-12-14, complete)

- **Code:** `server/records.ts` (`released` on each version fact), `page/facts.ts` (strict validation), `page/versions.ts` (new: `lifecycleOf`, `activeVersions`, `latestRelease`, `releaseFacts`), `shared/targets.ts` (`versionOfPath`), the `studio-records` disclosure and its mirror in `PLATFORMS.md`, and the fixture's `--release=world|one|several|unknown` shapes.
- **Verification** (VC-01, VC-02, VC-03, VC-16): `npm run build` 0, `npm run typecheck` 0 (after one fix in a new test's type cast), `npm run lint` 0, `npm test -- --workspace apps/studio --workspace apps/cli --workspace tools/distribution` 0: 2656 executed, 2656 passed.
- **Interim, as planned:** `studio-records` already says how many open Release Blockers are shown; the number is drawn from slice 2.

### Slice 2: the world's redrawn objects (2026-12-14, code and automated verification done; awaiting Checkpoint 1)

- **Code:**
  - The thirteen approved drawings, copied from the gallery into `page/world/objects/` with their geometry unchanged: `headquarters`, `hubPermit`, `storyCard`, `blueprint`, `easel`, `records` (checklist, journal, certificate, Issues board, beacon), `workshop` (shop, patched house), `tower` (lookout), on the shared `paper`.
  - Earlier drawings deleted: the version hub's rocket and satellite (`satellite.tsx` removed), the control console, drafting station, glass laboratory and the previous bodies of the rest.
  - `labels.ts`: a label may lie between two heights and say less than the folder's name. `rocketUnit` removed.
  - `look/planetTexture.tsx` and `motion/useOrientation.ts`; `scene/BackRoad.tsx`: the edge-mounted way back.
  - `ongoing.ts`: the permit for an unreadable status, the version folder's words, the Story's name, the exact blocker count.
  - Fixture: the redrawn-object shapes added to `--release=world`; the project it writes validates with 0 errors.
- **Departures from the approved look, to meet VC-07 (4.5:1), for the Product Owner to see at Checkpoint 1:** stamp words darkened on light paper (`#926119` for `#b7791f`, `#377854` for `#3f8a60`, `#716874` for `#8a7f8e`) and lightened on night paper (`#8bcaa3`, `#bfb9d0`); the beacon's words likewise (`#bb4532` / `#f7a99b`); the lit plan's title block `#5273b9` for `#5a7ecb`. Shapes and outlines are unchanged.
- **Additions the Sandbox drawings lacked:** a transparent hit area under each raised sheet and the easel (a document opens from anywhere on it, as before); an empty folder's new building never lights (a defect of the first port, caught by the existing test).
- **Kept:** the foundation's `Rocket` shape, which an earlier Sandbox experiment (`03-world-layout`) still composes with; no catalogue object draws it.
- **Sandbox, compile-only:** `rocketUnit` removed from the call sites; the Story v2/011 case passes the new way-back properties, so its sign now hangs from the screen's edge too.
- **Verification** (VC-05, VC-07, VC-18, VC-15):
  - `npm run build` 0, `npm run typecheck` 0, `npm run lint` 0, `npm test -- --workspace apps/studio --workspace apps/cli --workspace apps/sandbox` 0: **2178 executed, 2178 passed**.
  - VC-15: the existing foundation guards read every file under `page/world/`, the new ones included.
  - On the way, each recorded in `TEST-STATUS.md`: a first run with 16 expected assertion failures from the replaced drawings (register above) and one real defect (the empty folder), corrected and passed on the second run; one new test of mine counted marks twice and passed once narrowed; `lint` failed once on two unused imports.
  - **Flaky:** `commands-continue.test.ts` (a continuation whose page left) failed once and passed alone with no code change (8 of 8); registered in `FLAKY.md`.
- **Issue registered:** `Q-020`, the way back's lettering contrast (unchanged colours, below 4.5:1).
- **Not verified:** nothing was looked at in a browser. Appearance, overlaps with Studio's chrome and crowded levels (R-11, R-12) are Checkpoint 1's.

**Checkpoint 1 passed** (2026-12-14, reported by the Product Owner: "Checkpoint 1 passed"; recorded in `tests/status/TEST-STATUS-by-hand.md`). Slice 2 is complete. The darkened lettering colours were in the build looked at.

### Slice 3: the Release action and its letter (2026-12-14, code and automated verification done; manual acceptance at Checkpoint 2)

- **Code:** the ninth command and the `version` target (`command-contract.ts`, `targets.ts`, the protocol, `commands.ts` with the status re-read at dispatch); `world/objects/releaseTab.tsx` and the button `CityWorld` lays over it; `ongoing.ts` (`releaseOf`, the caption) and `city.ts` (the list row after the hub); the letter's prefill, notice and words; the terminal's "Version v2".
- **Verification** (VC-05 release row, VC-06, VC-07 pill, VC-10 letter and list row): build, typecheck and lint 0. `npm test -- --workspace apps/studio --workspace apps/cli`:
  - first run: 4 failed. Three were mine (a `px` radius in the new style; the new file missing from the guard's list), corrected. One was the server test whose pattern matched the port `61015`: passed alone, registered flaky;
  - second run, after the corrections: **2096 of 2098 passed**; the four earlier failures pass. Two terminal tests failed, passed alone with no code change (36 of 36) and are recorded in `FLAKY.md`.
- **Not covered by an automated test:** the pill's button over the permit is laid by `CityWorld` only inside a version's level, which a static render cannot reach. Its presence follows `releaseAt` (tested); the button itself is SC-002's.

### Slice 4: version shortcuts and the one-flip arrival (2026-12-14, code and automated verification done; manual acceptance at Checkpoint 2)

- **Code:** the three ground places (`ongoing.ts`, `city.ts`, the scene's `place` role); `world/objects/{ground,padRocket,skySatellite}` and the rocket's declarative life in `world.css`; `page/shortcuts.ts` (words), `page/quickJump.ts` (the one flip, latest request wins), `page/ShortcutButton.tsx`; Ongoing's root opens on the empty place.
- **Verification** (VC-05 ground places, VC-07 pad and satellite, VC-09, VC-10, VC-15):
  - build, typecheck and lint 0;
  - `npm test -- --workspace apps/studio --workspace apps/cli`: 2108 of 2110 passed; the two failures were mistakes in this slice's own new tests (a default argument, a floating-point comparison), corrected and rerun (11 of 11), then a static render of the city's root added (13 of 13);
  - on the way: `lint` found an unused hover state (the pad now lights), and one terminal lifecycle test failed once, passed alone (17 of 17) and is in `FLAKY.md`.
- **Not covered by an automated test:** where the pad's button stands on a moving planet, the list's keyboard behavior in a browser and the opening position (SC-001).

### Slice 5: the confirmed release (2026-12-14, code and automated verification done; manual acceptance at Checkpoint 2)

- **Code:** `page/versions.ts` (`ConfirmationTracker`, `sequenceEnd`, `releaseCaption`, `shortcutState`); `world/objects/releaseSequence.tsx` (the three stages) and `world/motion/useReleaseSequence.ts` (one at a time, waiting batches merged); the layer, the pad's and satellite's states and the caption in `CityWorld`; `WorldBoundary` gains `onError`, so a failed drawing ends the sequence.
- **Named differently from the plan:** the plan's `launchAt` is `sequenceAt`: a guard of the terminal area forbids the word "chat" in page sources and matched `launchAt`. The guard is unchanged.
- **Verification** (VC-04, VC-07 frames, VC-08, VC-10, VC-15): build, typecheck and lint 0; `npm test -- --workspace apps/studio --workspace apps/cli --workspace apps/sandbox` **2229 executed, 2229 passed**. A run before the rename failed that one guard test.
- **Not covered by an automated test:** the hook's adoption timing in a browser, the layer's stacking, the boundary catching a thrown drawing (a static render cannot run an error boundary), and the look and timing of the sequence (SC-002, SC-003, SC-006).

**Checkpoint 2** (2026-12-14): reported passed by the Product Owner. The test projects show that no step needing a change on disk was performed (details in `TEST-STATUS-by-hand.md`). Slice 4 is complete; slices 3 and 5 stay unchecked, and the Product Owner was asked how to finish them.

Later the same day `v2` was released on disk in the single-version project and the Product Owner reported "It played" (SC-002 steps 1 to 3). Still open: SC-002 steps 4 and 5, SC-003, SC-005 steps 3 and 4, SC-006 step 3.

**Product Owner direction, 2026-12-14 ("Start slice 6"):** the remaining Checkpoint 2 steps move to Checkpoint 3.

### Slice 6: the read-only archive (2026-12-14, code and automated verification done; manual acceptance at Checkpoint 3)

- **Code:** server: an injected `released` check at open, save and recreate, the `released-version` reasons, two hold points; the question itself is `releasedDocument` in `server/run.ts`. Page: the held state (`documents/session.ts`), the questions before held text is dropped (`controller.ts`), its words and buttons (`DocumentWorkspace.tsx`), and `App.tsx` following the open version's lifecycle. `studio-documents` and its mirror say the archive and the unbounded instant.
- **Found by the slice's own tests and corrected:** a document already read-only under a release would have been read again and again; a save refused after an earlier unanswered one was called "not saved", it is now "not known".
- **VC-14 measurement** (this machine, 200 Stories; not a bound): reading the version's status median 63 ms; opening a released-capable document 63 ms against 0.7 ms without the check; open and save 139 ms against 12 ms (small), 171 ms against 29 ms (2 MiB); from the check to the write's end median 11 to 14 ms. No narrower reader was built (plan R-3 leaves it to the Product Owner).
- **Verification** (VC-11, VC-12, VC-13, VC-14, VC-15, VC-16): build, typecheck and lint 0; `npm test -- --workspace apps/studio --workspace apps/cli --workspace tools/distribution` **2749 executed, 2749 passed**. Earlier runs of the gate failed on: a new guard of this slice whose import parser read a quoted word as a module (narrowed to module file names); a new server module the inventory does not declare (the check moved into `run.ts`, so the inventory is unchanged, as the plan expected); two load-dependent tests that passed alone (`FLAKY.md`).
- **Processes:** 60 orphaned `test-cli.mjs` processes started by this day's runs were stopped by their process identifiers; 54 from before this session remain.

### Slice 8: Working Tree Review (2026-12-14, code and automated verification done; manual acceptance at Checkpoint 3)

- **Code:** `server/workingTree/` (the Git runner and its refusals, status reading, eligibility, the service with snapshot, difference and discard, one page's messages); `shared/workingTree.ts`; the `tree-*` messages beside the documents' on the authenticated connection; `page/workingTree/` (controller, review window, words); the fruit tree in the foundation and its button on Ongoing's root; `studio-working-tree`, the `studio-documents` sentence and their mirror.
- **Differences from the plan's wording, same behaviour:** hooks are switched off with `core.hooksPath=/dev/null` instead of an empty folder of Studio's own, so Studio creates and removes nothing; the package gains six inventory entries (section 6.4 expected none); no check in the distribution lists executed programs, so none changed.
- **Verification** (VC-19, VC-20, VC-21, VC-24, VC-15, VC-16): build, typecheck and lint 0. Studio 116 files, **1515 of 1515**; CLI 45 files, **719 of 719**; distribution 33 files, **588 of 588**. VC-20 and the channel scenarios ran against the real `git` 2.54.0 (Apple Git-157); no other Git version was tested (R-21).
- **Failures on the way, all corrected:** two guards lacked the new files; an unused import; a test helper's default argument hid what a test meant to send; a fake Git's log separator collided with `--`; the first distribution run lacked the claim tag and the category counts. None was flaky.
- **Not verified:** the tree and the window were not looked at in a browser (static markup only); how the page reacts to a terminal program ending and to coming back into view is wired in `App.tsx` and covered only at the controller, not end to end.
- **Processes:** 25 orphaned `test-cli.mjs` fixture processes from this day's test runs were stopped by their identifiers.

### Slice 9: Knowledge Search (2026-12-14, code and automated verification done; manual acceptance at Checkpoint 4)

- **Code:** `server/search.ts` (names from the observation, contents through Core's reader, bounds, the newest query only) with a read-only `observed()` on the observation; `shared/search.ts`; `page/search/` (controller, `targetOf`, the form, the kite and sail); the kite, square sail and result icons in the foundation; `page/focusWrap.ts`, shared with the review window; `studio-search` and its mirror; the fixture's `--search` shape.
- **Choices inside the plan:** a document whose name and content both match gives a name row and a text row; a document over 1 MiB is found by name only and does not make the answer "partial" (it is a per-document rule, not a stopped search).
- **Verification** (VC-22, VC-23, VC-15, VC-16): see slice 7's gate. VC-22 runs over synthetic projects with Core's real reader, and two scenarios run against the built `rdd studio`.
- **Not verified:** the flight, the folding, the focus returning to the kite and the planet moving to a chosen result are effects that no test here runs (static markup and pure functions only); SC-008 covers them by hand.

### Slice 7: closing (2026-12-14, code and automated verification done; Checkpoint 4 pending)

- **Statements re-read:** `studio-observation` and `studio-terminal` stay true. Two were **not** true and are corrected: the help of `rdd studio` (it said no program but the browser opener and the agent is started, and listed no discard among its writes) and one sentence of `studio-documents` ("It writes only:" now names the document workspace).
- **VC-17:** `apps/sandbox/test/reviewAndSearch.test.ts`. **AC-020, AC-025:** the Sandbox notes record the case evaluated as a whole and a decision for each concept.
- **Gate:** build, typecheck and lint 0. Studio 118 files **1535 of 1535**, CLI 46 files **721 of 721**, distribution 33 files **589 of 589**, Sandbox 9 files **95 of 95**. Core, the methodology package and Agents were not changed and not run; the full `npm test` waits for authorization.
- **Failures on the way:** the input guard and the relative-units guard caught the search's field and pixel units (both fixed); `commands-dispatch.test.ts` failed once with a late agent start and passed alone, registered in `FLAKY.md`.
- **Processes:** orphaned `test-cli.mjs` fixture processes from these runs were stopped by their identifiers.

### Full test suite (2026-12-14, authorized by the Product Owner: "Run full tests")

- **First run:** `npm test`, 4646 executed, **4644 passed, 2 failed**, both in `tools/methodology/test/boundary.test.ts` (AC-005: no runtime source names a development-copy file). Cause: a comment in `server/workingTree/git.ts` named the constitution by its file name, present since slice 8 and not caught because slice gates did not include `tools/methodology`. The comment was reworded; the guard is unchanged. The suite alone then passed (13 files, 266 tests).
- **Second run:** `npm test`, **4646 executed, 4646 passed, 0 failed**. 7 tests of `tools/methodology/test/record-contracts.test.ts` are skipped by their own condition (an explicit root that this run does not give); this Story does not change them.
- **Processes:** the orphaned `test-cli.mjs` fixture processes of these runs were stopped by their identifiers; older ones from 2026-12-12 and 2026-12-13 remain.

## Polish after Implement (2026-12-14)

The Product Owner asked for three changes before the Story is closed; Reconcile is held back for more polish.

1. **A puff when a terminal is closed** (new behavior, not in the specification): the cloud's place shows one cloud in its own colours that comes apart and thins away (420 ms; at once under reduced motion). `terminal/CloudPuff.tsx`; `TerminalCloud` reports where it was last seen.
2. **The cursor in a prefilled letter.** Reported: it stands at the start after running a command from Story Actions. **Not reproduced**: in the Chromium pane and in the system WebKit, with a real click on Run, it was after the text, as the composer already places it. Added: the caret is placed again, and drawn again, when the sheet lands, unless something was typed or the focus has moved. The Product Owner then reported all three changes working (2026-12-14).
3. **The search sail opens where the kite flies**, replacing the Sandbox decision that the kite flies to the middle of the sky. FR-024 and AC-023 are unchanged.

Verification: build, typecheck and lint clean; `npm test -- --workspace` for `apps/studio` 1537, `apps/sandbox` 95, `tools/distribution` 589, `tools/methodology` 266 (7 skipped), `apps/cli` 721, all passed. The full `npm test` was **not** run again. In the system WebKit, against a copy of a checkpoint project: the caret at 35 of 35 during and after the sheet's movement; the sail over the kite; the puff pictured at two moments and gone afterwards. No automated test covers the second caret placement or the puff being started by a closed terminal (the page tests render without a browser).

Assertion changes: `apps/studio/test/boundary.test.ts` lists `CloudPuff.tsx` among the page's sources; `search.test.tsx` and `slim-cloud.test.tsx` gained assertions for the sail's place and the puff's shape. None was weakened.

### Slice 10: the ground and the specification's target (2026-12-14, complete)

- **Entry for revision 3:** commit `2424863` with this Story's uncommitted changes; the last recorded runs of every workspace passed.
- **10.1:** `corner.ts` (centre 1,088 px, `GROUND_MARGIN` 52), `terrain.tsx` (the terrain, and the cover: whole it is the drawn planet, sunk it is as deep under the standing circle as before), `Scene.tsx` (surface texture), `sky.ts` (the sun's and moon's edge).
- **10.2:** `documents.tsx`: the flat round target; the catalogue raises it as it raises the framed documents; the unused `docDims` is removed.
- **10.3:** `04-two-cities/layout.ts` and `05-architecture-gallery/targetBoard.tsx` are deleted; Two cities draws production's placing and target and adds the margin to its own surface texture.
- **Verification:** VC-25 and VC-26 in `page/world/ground.test.tsx`. Gate: build, typecheck, lint clean; Studio 1542, Sandbox 95, CLI 721, distribution 589, methodology 266 (7 skipped), all passed. The first Studio run failed 7 assertions on the old drawn radius (register above); one correction, then 1542 of 1542.
- **Looked at** (system WebKit, a copy of a checkpoint project): Ongoing's root and a Story's level. Not looked at: a flip in motion, sunrise or sunset, a narrow window.

### Slice 11: the actions button on a Story's hub (2026-12-14, complete)

- **11.1:** `ongoing.ts` (`storyBoardOf` names the board only), `city.ts` (`addBoards` picks the carrying document; no slot in any level; no row without terminals), `listOf`.
- **11.2:** `releaseTab.tsx` takes a word and a paper width; `storyCard.tsx` exports its width; `storyBoard.tsx` draws the board out of a box; `commands/StoryBoard.tsx` and `board.css` lose the compact board; `CityWorld.tsx` draws the pill and its button and returns the focus to whatever opened the board; `WorldLayout.tsx` passes the box.
- **Verification:** VC-27 and VC-28 in `page/commands/slot.test.ts` and `board.test.tsx`. Gate: build, typecheck, lint clean; Studio 1544, Sandbox 95, distribution 589, methodology 266 (7 skipped) passed. CLI 720 of 721: the registered latency assertion (`Q-014`), 15 of 15 alone (`FLAKY.md`). An earlier Studio run had one other timing failure, 8 of 8 alone (`FLAKY.md`).
- **Not covered by a test:** the button's click, the unfolding in a browser and the focus return (the page tests render without a browser); they are Checkpoint 6.

**At Checkpoint 6 (seen on a test copy, not decided):** a Story level with many documents opens with its hub card at the top edge, so the `actions` pill sits partly under the folder path chips. It still takes the click. Options: open such a level with the hub a little lower, or move the pill below the card.

### Slice 12: several documents underneath (2026-12-14, complete)

- **12.1:** `documents/gate.ts` (at most 4 in flight, saves first, reset with the channel); the controller takes the request identifiers from its owner and passes each with what it sends.
- **12.2:** `documents/windows.ts` (the pinned and detached controllers); `controller.ts` can be detached (no history; links followed elsewhere) and can show a section; `App.tsx` drives the holder and still draws one window.
- **Verification:** VC-29, VC-30, VC-31 in `page/documents-windows.test.ts` and `documents-inflight.test.ts` (the server closes a connection that exceeds its bound). Every existing document test passed unchanged. Gate: build, typecheck, lint clean; Sandbox 95, CLI 721, distribution 589, methodology 266 (7 skipped) passed. Studio 1554 of 1555: the registered Ctrl-Z test, 19 of 19 alone (`FLAKY.md`).

### Slice 13: the pin and the detached windows (2026-12-14, complete)

- **13.1:** `page/DocumentLayer.tsx` (new; beside the layout, not in `documents/`, whose guard keeps drawings out): a window per document, the pressed pin, the glide to the middle and its cascade, narrow windows, focus to the close control. `WorldLayout.tsx` takes the list; each workspace has its own view-mode group.
- **13.2:** `App.tsx` passes every window, the pinned one's path to the world, and unpin.
- **Disclosure:** `studio-documents` reread; none of its sentences became untrue, so it is unchanged.
- **Verification:** VC-32 in `page/documents-layer.test.tsx`. Gate: build, typecheck, lint clean; Studio 1559, Sandbox 95, CLI 721, distribution 589, methodology 266 (7 skipped), all passed.
- **Looked at** (system WebKit, a copy of a checkpoint project): pin pressed and enabled on an open document; unpinning moved the window from x 819 to 418 px, removed its pin and put the focus on its close control; choosing its document again brought it forward; closing it left the pinned one. In runs where the harness's window was hidden the movement did not play.
- **Not covered by a test:** the press, the movement and the focus in a browser; they are Checkpoint 7.

### Slice 14: closing of revision 3 (2026-12-14, complete)

- **Reread against slices 10 to 13:** `rdd studio --help` and every `studio-*` disclosure. None says anything about how many documents are open, the standing actions board, the specification's drawing or the planet's edge, and none became untrue; nothing changed.
- **Guards:** the page source list names `CloudPuff.tsx`, `DocumentLayer.tsx`, `gate.ts`, `windows.ts`; the two send exceptions are held to making no message of their own.
- **Acceptance:** AC-036 and AC-037: VC-25, VC-26, Checkpoint 5. AC-038 and AC-039: VC-27, VC-28, VC-32, Checkpoint 6. AC-040 and AC-041: VC-29, VC-32, Checkpoint 7. AC-042: VC-31, Checkpoint 7. AC-043: VC-30 with the server test. Checkpoint 7 rests on the Product Owner's statement.
- **Gate:** the run at the end of slice 13 (no code changed since).
- **Full `npm test`** (2026-12-14, authorized by the Product Owner: "Run full tests"): exit 0, **4670 executed, 4670 passed, 0 failed**, 7 skipped by the suite's own condition (`record-contracts.test.ts`).

## For reconciliation

- Revision 3 open points: the `actions` pill sits partly under the folder path chips when a Story level with many documents opens (slice 11); the search kite can overlap objects in small windows.

- `Q-020` (the way back's lettering contrast) is registered and open.
- The rows added to `tests/status/FLAKY.md` during this Story.
- The archive check's measured cost (slice 6) was reported to the Product Owner; no narrower reader was built.
- Working Tree Review was tested with Git 2.54.0 only.
- The by-hand results rest on the Product Owner's statements; at Checkpoint 3 the projects' files showed none of its changing steps (`tests/status/TEST-STATUS-by-hand.md`).

