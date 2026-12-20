# 008-project-readme-scroll — Implementation log

## Slice 1: The Project README scroll, from the drawing to the open README

**State (2026-12-19): complete. All four sub-slices are coded, the parent-slice verification passed, and the Product Owner accepted the result visually in the real Studio on 2026-12-19 (recorded in `tests/status/TEST-STATUS-by-hand.md`, RS-1 to RS-3).** No Show-Runner review applies (no `show-runners/` folder). Nothing is committed.

### What was built (sub-slices 1.1 to 1.4)

- **1.1** `packages/presentation/src/foundation/objects/readmeScroll.tsx` (document-family drawing ported from the Sandbox, exported with `README_NAME`); `README_PLACE` and `groundPlacesOf` in `world/ongoing.ts`; `ongoingCity(facts, readme)` and `worldOfArea(..., readme)` in `world/city.ts` (the place is in the level only while the part is supplied; `OPENING_PLACE` is still 2).
- **1.2** `WorldReadme` and the optional `readme` handler (`world/World.tsx`, `world/index.ts`); `CityWorld.tsx` draws the scroll on its place, lays a native `Project README` button over it (name, title), lights it on pointer or focus, and keeps scenery clear.
- **1.3** `apps/studio/src/page/documents/controller.ts` (`README_PATH`, `readmeCheck`: the one message, through the existing `doc-links`), `windows.ts` (availability, `checkReadme`, `openReadme`, cleared with the capability, one request at a time), `App.tsx` (the check when the channel opens and on focus and visibility), `WorldLayout.tsx` (the part).
- **1.4** tests (below); Public Documentation: `studio/visual-world`, `studio/knowledge` (new section `#readme`) and, for the terminal change, `studio/terminals`; `test/fixtures/asset-inventory.json` lines of two recorded placeholders moved by the six lines the new section adds (a recorded position, not an assertion weakened); `packages/presentation/CONTRACTS.md` lists the new exports and the `readme` handler.
- No server, protocol or Core file changed (plan section 3).

### Outside the Story's requirements, authorized by the Product Owner in the invocation of 2026-12-18 ("now implement in the studio ... the terminal animations enhancement")

Not part of `03-tasks.md`, not a defect fix, so recorded here as a separately authorized change; **Fundamental still describes the old behavior and is for `/rdd-reconcile` or the Product Owner to settle** (`visual-world.md` and `studio.md` on the puff of a closed terminal and on the 800 ms opening):
- **Opening twice as fast:** `TERMINAL_OPEN_MS = 400` in `WorldLayout.tsx` (the approved 800 ms in the shared defaults is untouched).
- **Close as ink in water:** the closed terminal's own cloud stays mounted for 550 ms and blurs and fades in place along one ease-in-out curve (`windows/InkClosing.tsx`, `windows.css`, `WorldLayout.tsx`); the puff of circles is no longer used by Studio (`CloudPuff` stays exported for other consumers); the body of a closing cloud is rendered from the model it was last seen in (`bodyOf`'s `frozen` option in `App.tsx`); under reduced motion it goes at once.

### Verification (recorded in `tests/status/TEST-STATUS.md`)

- `npm run typecheck` (25 tasks) and `npm run lint` (15 tasks): passed.
- **Attempt 1** (`npm test` for `packages/presentation`, `apps/studio`, `apps/sandbox`, `public-documentation`): 2723 executed, **6 failed**. Classified: (a) the Studio boundary guard, because the holder of the windows made a message of its own (my code; fixed by making the message in the controller and only passing it on); (b) five presentation guards that count or list the package's exports and built foundation files (`contract-document` for `./windows` and `./world`, `entries`, `guards`): expected consequences of the new exports. Their assertions were **updated, not weakened**: `CONTRACTS.md` lists `INK_MS`, `InkClosing`, `WorldReadme` and the `readme` handler; the foundation's exported names 224 to 226, its built files 85 to 86, and `boundary.test.ts` lists `readmeScroll.tsx` (assertion change registered in its comment). Also fixed after the first run: the Studio build failed on a duplicate import (not a test failure).
- **Attempt 2** (same scope): 2723 executed, **0 failed**. `apps/cli` (a dependent that ships Studio): 809 executed, 0 failed.
- New tests: `apps/studio/test/page/readme-scroll.test.tsx` (SC-001 to SC-003 at the page and world layers; the ink close's wrapper and stylesheet), `packages/presentation/test/foundation/readmeScroll.test.tsx` (drawing, places) and two cases in `test/world/ongoing.test.ts` (the level with and without the place; a README that comes and goes keeps the user where they were).
- **Real Studio, by hand (my own check, not the Product Owner's acceptance):** on a throwaway project in the scratchpad with a `README.md`, the scroll stands before the tree; pressing it opened the README as "Linked project file (read-only)" with Preview and Source; a real shell terminal opened, and on close its cloud received `ink-closing` with the `ink-away` animation (0.55 s), opacity 1 to 0.85 to 0.15 and blur 0 to 2 to 12 px at 53, 237 and 420 ms. In that empty project the scroll sits partly under the identity chip at the top left, because the root level has no versions; the Product Owner should look at it in a project with versions. Not recorded in `TEST-STATUS-by-hand.md`, which is for the Product Owner's performed checks. The Studio process I started was stopped.
- **PM-1:** the Documentation validator ran inside `public-documentation`'s tests: 116 passed. `tools/presentation impact` reports 24 pages with changed sources, mostly drift that was there before (Issue `Q-036`); page digests were **not** refreshed (they are refreshed only by `verify-page` after checking each page), so the three edited pages still need that check at `/rdd-reconcile`.

### Correction of an earlier statement

Earlier in this Story I wrote that `rdd validate` exited 0. That was wrong: I had run `apps/cli/dist/index.js`, which is a library entry that prints nothing, not the command. The real `rdd validate` (`apps/cli/bin/rdd.js`) refuses to run in this repository ("the working directory is not an initialized RDD project"), so the Story's records were **not** machine-validated; they were only checked by eye against the record contracts (state cell begins with the term, parent slices `- [ ] **N. Title**`). No earlier claim about `rdd validate` should be relied on.

### Remaining

- For Reconcile: Fundamental updates (plan section 5, plus the terminal statements above), re-verify the three Documentation pages with `verify-page`, rerun the impact check.
