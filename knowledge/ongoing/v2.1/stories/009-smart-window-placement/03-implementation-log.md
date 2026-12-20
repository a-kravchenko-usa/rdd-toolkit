# 009-smart-window-placement — Implementation log

Started 2026-12-19. Entry gate checked: specification, plan and tasks approved by the Product Owner (2026-12-19), Sandbox Completed (approved 2026-12-19), no refinement pending. Standing instructions: no commit and no reconcile without the Product Owner's approval; after automated verification passes, start Studio from the updated local code and give the URL; manual acceptance is recorded only after the Product Owner has performed and confirmed it.

## Slice 1 checkpoints

- **1.1 The pure choice: coded.** `packages/presentation/src/windows/placement.ts` (`placeExpanded` with the stack-first rule, `placeMinimized`, `wholeForSmall`, `readBounds` with the reliability rule, `GAP`), exported from `windows/index.ts` and listed in `packages/presentation/CONTRACTS.md` (the `./windows` table and its value and type lists; additive, so the contract-document test keeps passing). Unit tests: `packages/presentation/test/windows/placement.test.ts` (25 tests).
- **1.2 The frame's three props: coded.** `TerminalCloudFrame.tsx`: `startAt`, `placeWrapped`, `onWrappedChange`, the kept `before`/`placed` rectangles and the conditional restore. Component tests: `packages/presentation/test/windows/placement-frame.test.tsx` (3 tests). The existing frame, arrange and window suites (`test/windows`, 72 tests with the new ones) pass.
- **1.3 The Studio ledger and wiring: coded.** `apps/studio/src/page/terminal/placement.ts` (`PlacementLedger`, including `placeFresh`, the appearance rule) and the layout effect and props in `WorldLayout.tsx`. Tests: `apps/studio/test/page/placement-ledger.test.ts` (10 tests). Typecheck (`apps/studio/tsconfig.page.json`) and lint of the page pass.
- **1.4 Browser scenarios and Documentation: coded.** `tests/browser/test/smart-placement.test.ts` (SC-001 to SC-004, Chromium and WebKit, 18 tests; the page is built like Studio's and uses the real Studio ledger). PM-1: `public-documentation/content/studio/terminals.md` (where a new terminal goes, where a wrapped one goes, the restore, the fallback) and `studio/visual-world.md` (one sentence with a link), the recorded line numbers of four placeholders in `public-documentation/test/fixtures/asset-inventory.json` shifted by the two added lines (no id, alt text or other field changed); `studio/knowledge` and `reference/glossary` checked and unchanged. Page digests are not refreshed (`Q-036`).

## Verification attempts (through `npm test --workspace …`, recorded in `tests/status/TEST-STATUS.md`)

| # | Check | Result |
|---|---|---|
| 1 | `packages/presentation` `placement.test.ts` | 25 of 25 passed |
| 2 | `packages/presentation` `test/windows` (all four files) | 72 of 72 passed |
| 3 | `apps/studio` `placement-ledger.test.ts` | 10 of 10 passed |
| 4 | `tests/browser` `smart-placement.test.ts`, first run | 14 of 18 passed; 4 failed: SC-003 "stretched document and full stack" (webkit; the stretched document covers the placeholder, so the test's click on "Open terminal" was intercepted; test-authoring error), and SC-002 in both engines (and one more failure whose log was not kept) |
| 5 | same file, second run, after fixing only the SC-003 click (the test now opens by the page's own call) | 16 of 18 passed; **SC-002 failed again in both engines**: `getByRole('button', { name: 'Wrap t2' })` timed out because "`<div class="ct-body">` from `<aside aria-label="t3">` subtree intercepts pointer events" |

## Stopped at the 2-strike circuit breaker (SC-002), resumed by the Product Owner

**Failure (twice):** SC-002 clicks the wrap key of terminal t1 (and t2) while the later terminals' whole clouds stand over it. At 1440 by 900 the third terminal has no free place (the viewport holds two), so it takes today's placement, a step lower and to the right of the first position index, which overlaps the first terminal's header, where the wrap key is; the later cloud is drawn on top (document order), so the click lands on it.

**Root-cause hypothesis (high confidence, from the call log): a test-authoring error, not a product defect.** The product behavior asserted before the click (SC-001, and the ledger's answers) passed in both engines, and a real user raises the cloud they want first. The test minimizes in the order t1, t2, t3, but only the top cloud's key is clickable.

**Proposed fix (needs the Product Owner's direction because the failure count cannot be reset by a new session):** in SC-002, minimize in the order the clouds are stacked on top of each other (t3, then t2, then t1), or raise the cloud under test before pressing its key; the column then fills in that order and the expected rows in the test are adjusted to match. No production code change is proposed, and no test, guard or assertion would be weakened: every assertion stays as written, only the order of the presses and the names of the column rows change.

## Resumed (2026-12-19)

The Product Owner approved the correction and authorized resuming ("Minimize the terminals in their actual stacking order: t3, t2, then t1 … Do not bypass pointer interception using forced clicks … Preserve the previous failed attempts in the implementation log"). Attempts after the resume:

| # | Check | Result |
|---|---|---|
| 6 | `smart-placement.test.ts` with SC-002 minimizing in the order t3, t2, t1 | 16 of 18; SC-002 failed in both engines, a different failure: `expected { x: 698, y: 359 } to equal { x: 8, y: 46 }`. At 1440 by 900 the central stack beside the document begins at x = 58, so the first row of the left column (x 8 to 348) overlaps the first terminal's whole cloud, and the rule (FR-007: a place that intersects an occupied window is not suitable) correctly leaves the third terminal's small cloud where it was. Not a product defect: the algorithm is the approved one. |
| 7 | same file, SC-002 moved to a 1920 by 1400 viewport, where the viewport holds three stacked terminals and the stack stands clear of the column (SC-003 keeps the blocked case); order t3, t2, t1 and every assertion kept; no forced clicks | **18 of 18 passed** (both engines) |

**Product behavior this showed, for the Product Owner:** with a document at the right on a viewport around 1440 pixels wide, the stack's column begins over the minimized column's x range, so a lower terminal of the stack cannot be minimized into the column while the stack's upper terminals are expanded; it stays where it is (the fallback), and minimizing the top terminal first works. This is the approved rule (actual bounds, never forced); it is stated here so that it is not a surprise. No production behavior was changed to make a test pass.

## Parent-slice verification (through `npm test`, recorded)

| Check | Result |
|---|---|
| `npm run typecheck`, `npm run lint` (all workspaces) | pass (after removing an unused test constant) |
| `packages/presentation`, all tests (899) and `public-documentation` (116) | 1015 of 1015 passed |
| `apps/studio`, all tests | 1656 of 1658 on the first full run; the two failures were guards that the Story's added files must be known to: the page-file inventory in `test/boundary.test.ts` (`terminal/placement.ts` added to the list, nothing removed or relaxed) and the Sandbox's one bridge (my Sandbox case imported the foundation directly; it now imports through `apps/sandbox/src/world.ts`). `test/boundary.test.ts` then passed 64 of 64. The whole studio suite was not run a second time. |
| `tests/browser`: `windows-interface`, `arrange-interface`, `terminal-close-question`, `terminal-rename`, `smart-placement` | 50 of 50 passed in Chromium and WebKit |
| SC-001 to SC-004 | passed (browser file, plus the unit and ledger tests) |
| Show-Runners | None (no profile exists) |

`Q-036` and `Q-037` were left alone; the full `tests/browser` suite and the full `npm test` were not run.

## The real Studio (the page, from the updated local build, on a synthetic project; checked by the agent in the in-app browser, Chromium-based)

At 1440 by 900 with the README open as a document at the right (`.fw` frame at x 819): the page read the window bounds and **smart placement worked, it did not always fall back**: Terminal 4 opened at the left of the document under the placeholder (body x 183, y 206, the first row), Terminal 5 directly below it in the same column, shortened to about 333 px, Terminal 6 took today's placement (no 240 px left); a page reload placed the three again in list order with the same result (the reconnect rule). Minimizing: the first terminal's small cloud went to the left column at (8, 49), one below the stack's blocked rows went to (8, 559), and a fallback one stayed; unwrapping an unmoved one returned it to its earlier rectangle. At 1024 by 768 with the document open the band left of it holds no 660 px cloud, so every terminal took today's placement, as expected. One earlier observation of "all fallback" was a hash-only navigation that did not reload the page, after a viewport change (positions kept, clamped): not a defect. The page's real look, dragging and the dark theme were not examined by the agent.

## Next action

None for Implement. **Manual acceptance (2026-12-19):** the Product Owner tried the Studio started from the updated local code and wrote "I accept the implementation"; no per-step detail was given, so what exactly was performed is not recorded beyond that (`tests/status/TEST-STATUS-by-hand.md`, SW-1 and SW-2). The parent slice is complete: code, planned verification, no applicable Show-Runner, no open finding, PM-1 pages updated. Ready for `/rdd-reconcile`, which is run only when the Product Owner asks. No commit and no reconcile without the Product Owner's approval. Nothing has been committed.
