# 003-markdown-rendering-and-visual-experience — Implementation log

Execution evidence for [03-tasks.md](./03-tasks.md). Implementation was authorized by the Product Owner on 2026-12-16 by invoking `/rdd-implement` for all slices: "slice by slice, if you don't meet any place where you need a PO decision go straight till the end".

Failed verification attempts (two-strike rule): none caused by this Story's changes. Two gate runs hit flaky tests; see Slices 4 and 5.

## Slice 1. Readiness gate and baselines (2026-12-16)

**Result: compatible, with one integration adjustment (D-1). Slices 2 to 7 may proceed.**

### 1.1 Preconditions

- v3/002 `6. Reconcile` reads `Completed`. This Story's Specify, Plan, Sandbox and Tasks read `Completed`.
- `sandbox/approved/`: `settings.json` `69467649…6f06`, `preview.css` `c5f22216…a9c7`, `index.html` `92680d31…4954`, all equal to the recorded values.
- No Show-Runner profiles are configured and `PRODUCT_METHODOLOGY.md` defines no obligation.

### 1.2 Plan and Tasks against the updated Fundamental and code

- The Preview and Links sections of `product/studio.md` and the Rendering section of `technical/studio.md` are unchanged by v3/002; its Fundamental changes concern agents and commands.
- Since planning, v3/002 changed Studio page code only under `commands/`, `terminal/protocol.ts` and `WorldLayout.tsx`. `studio.css` is unchanged.
- **Finding R-1.** `apps/studio/test/page-build.test.ts` asserts that `src/page/studio.css` contains no `px` unit. Plan section 4.3, Slice 6 and T-10 name `studio.css` as the file to receive `preview.css` verbatim, and `preview.css` uses `px`. Both cannot hold. This predates v3/002 and was missed when planning.

### 1.3 Renderer assumptions

- `markdown.ts` `45a652ec…dd5f` and `Preview.tsx` `e7cb51ca…7b2d` are byte-identical to the files the Sandbox candidate was copied from (`origin.json`).
- CSP unchanged (`style-src 'self'; img-src 'self'`). Hostile-document guards unchanged. Existing `.preview` rules unchanged. Global keys of the world still ignore events from inside document windows. No page code selects a Preview link as a `button`.

### 1.4 Stylesheet compatibility

Today's built bundle (`dist/page/assets/studio.css`, `2b3a5b59…4880`) plus `preview.css`, with the candidate markup, against the approved rendering. Chrome 159, headless: **0 differences in 22,428 elements over 54 combinations**; no reference document scrolls sideways at 300 px; 0 of 4,636 text elements below the contrast minimum.

### 1.5 Baselines, on unmodified code at `9b495ad`

- `npm run typecheck`: passed. `npm run lint`: passed.
- `npm test -- --workspace apps/studio`: 128 files, **1,679 of 1,679 tests passed**, recorded at `9b495ade7fa9 / clean`.
- T-6 reference: the text of the unmodified Preview for a fixture covering all constructs, captured before any renderer change (fixture `4efa7c55…99fe`, text `ebce506f…8199`). Both are added to the tests in Slice 2.

### 1.6 Decisions taken

- **D-1 (resolves R-1).** The approved bytes ship as their own file, `apps/studio/src/page/documents/preview.css`, imported directly after `studio.css`. Vite bundles it into the same `assets/studio.css`, after the existing `.preview` rules. This is the pattern the page already uses for `world.css`, `paper.css` and `board.css`, each of which uses `px`.
  - Unchanged: the stylesheet bytes, the cascade order, the rendering, the set of distributed files, and the existing guard on `studio.css`, which is not modified.
  - Changed against the Plan's wording: the source file that holds the bytes. T-10 asserts byte equality of that file, the import order, and the order of the rules in the built stylesheet.
  - No visual value, requirement or product behavior is affected, so this is resolved as an implementation detail (`AGENTS.md` section 9) and reported to the Product Owner.

Show-Runner review: none; no profiles are configured.

## Slice 2. Tight and loose lists (2026-12-16)

- `markdown.ts`: `tight` on the list block, by CommonMark's rule, per list.
- `Preview.tsx`: `ItemBlocks` (no `<p>` in tight items, `<p>` in loose ones, `item-text` on an item's first paragraph, later tight paragraphs as `div`), `data-loose` on loose lists, `data-digits` on ordered lists.
- Tests: T-1 in `markdown.test.ts`; T-2 (lists, numbering, block content), T-5 and T-6 in `documents-render.test.tsx`, with the Slice 1 baseline as `test/page/fixtures/preview-constructs.{md,txt}`.
- Gate: `npm run typecheck`, `npm run lint` passed; `npm test -- --workspace apps/studio --workspace apps/cli`: **2,528 of 2,528 passed** (Studio 1,719, CLI 809), recorded at `9b495ade7fa9 / dirty:4822b664a97d`.

## Slice 3. Task items (2026-12-16)

- `Preview.tsx`: `li.task` with `data-checked`, `.task-row` > `.task-mark` + `.task-body`; `data-tasks` and `role="list"` on every list containing a task item. The native `<input>` is unchanged: disabled, labelled `done` or `not done`, no handler.
- Tests: the task part of T-2 (ordered, unordered, nested, mixed, loose, in a blockquote, with a code block, inert checkboxes) and T-7 (other label words; an unrelated file name, through `DocumentWorkspace`).
- Edge case as found: in this dialect a marker with no text (`- [ ]`) is not a task item and stays the literal text it was before. Asserted; the dialect is unchanged (BR-006).
- Gate: `npm run typecheck`, `npm run lint` passed; `npm test -- --workspace apps/studio`: **1,733 of 1,733 passed**, recorded at `9b495ade7fa9 / dirty:645cd7e6e692`.

## Slice 4. Scrollable tables (2026-12-16)

- `Preview.tsx`: every table inside `div.table-scroll` with `role="region"`, `aria-label="Table"`, `tabindex="0"`. Code blocks unchanged.
- Tests: T-3 (markup, alignment, tables in a list item and in a blockquote, no region without a table) and the code-block contract at top level and inside a list item.
- Gate, first run: typecheck and lint passed; `npm test -- --workspace apps/studio` recorded **1,735 passed, 3 failed** at `dirty:148ed47894e0`, all three in server-side terminal and observation tests untouched by this Story, on a loaded machine (load average 12). One `ignore-hup.mjs` fixture process left by that run was stopped by hand.
- Classification: **flaky**. The three files passed in isolation on the same tree with no code change (43 of 43, recorded). Registered in `tests/status/FLAKY.md`.
- Gate, repeated on the same tree: **1,738 of 1,738 passed**, recorded at `9b495ade7fa9 / dirty:148ed47894e0`.

## Slice 5. Inline internal links (2026-12-16)

- `Preview.tsx`: an operable internal link is `span.link` with `role="link"` and `tabindex="0"`; click and Enter call the existing `activate`. The handlers are the exported pure `internalLinkProps`, so activation is tested without a DOM and without a new dependency. External and unresolved links are unchanged.
- Tests: T-4 (all six internal outcomes, operable and not; reason label; external; unresolved; heading, table cell, task; an outcome arriving later; click, Enter and eight other keys). Existing link, anchor, history, window and controller suites and the CLI document scenarios ran unmodified.
- Gate, first run: typecheck and lint passed; **2,572 passed, 1 failed** (`terminal-stream.test.ts`, `timed out waiting for the counter`), recorded at `dirty:5d568969f676`. Classified **flaky**: passed in isolation on the same tree with no code change (6 of 6), registered in `tests/status/FLAKY.md`.
- Gate, repeated on the same tree: **2,573 of 2,573 passed** (Studio 1,764, CLI 809), recorded at `9b495ade7fa9 / dirty:5d568969f676`.

## Slice 6. Approved stylesheet (2026-12-16)

- Added `apps/studio/src/page/documents/preview.css`, byte-identical to `sandbox/approved/preview.css` (`c5f22216…a9c7`), and its import in `main.tsx` directly after `studio.css` (D-1). `studio.css` is unmodified (`5a6e2ac4…10d5` before and after).
- Tests: `test/page/preview-styles.test.ts`, 32 tests: T-10 (byte equality with `test/page/fixtures/approved-preview.css`, import order, order in the built stylesheet) and T-8 (scoping, forbidden constructs, contrast in light and dark on the production tokens).
- Gate: `npm run typecheck`, `npm run lint` passed; `npm test -- --workspace apps/studio`: **1,796 of 1,796 passed** at first run, recorded at `9b495ade7fa9 / dirty:0c136939f058`.

### Comparison with the approved rendering (6.4 to 6.7, AC-023)

Method of plan section 6.3, with a throwaway script. Each of the nine reference documents was rendered by the **implemented** `markdown.ts` and `Preview.tsx` (client-side React, as in Studio) under the **built** `dist/page/assets/studio.css` alone, and compared with the frozen `sandbox/approved/index.html` in the same browser: position, size, 37 computed style properties, list markers, checkbox drawings and nesting guides, element by element, light and dark, at 300, 560 and 1400 px. Link outcomes were assigned by the laboratory's own rule on both sides.

| Check | Safari 27.2 | Chrome 159, headless |
|---|---|---|
| Differences, over 22,428 elements in 54 combinations | **0** | **0** |
| Task items drawn with a check mark if and only if done (shape, not color; 450 checked) | 0 wrong | 0 wrong |
| Reference documents that scroll sideways at 300 px | 0 | 0 |
| Text elements below the contrast minimum, of 4,636, light and dark at 560 px | 0 | 0 |

A preliminary Chrome run that rendered to static HTML first showed one link 1 px narrower in one document, because static markup merges adjacent text nodes; with client-side rendering, which is what Studio does, there is no difference.

This establishes that the implementation matches the approved rendering. It is not the Product Owner's visual acceptance, which is Slice 7.

## Slice 7. Regression and Product Owner acceptance (2026-12-16)

- **7.1** `npm run typecheck`, `npm run lint` and the complete `npm test`: **5,463 executed, 5,463 passed, 0 failed, 7 skipped** by the suite's own condition, at the first run, 11 min 56 s, recorded at `9b495ade7fa9 / dirty:309f7be0790b`. Includes editing and saving, navigation, hostile-document and boundary tests, the 135 KB performance limits (T-9) and the distribution tests that build the page. No process was left behind. The estimate was about 12 minutes; the run is part of the approved slice and was made under the Product Owner's instruction to continue to the end.
- **7.2** Scope audit of the diff. Production changes are exactly `documents/markdown.ts`, `documents/Preview.tsx`, the new `documents/preview.css` and one import line in `main.tsx`. No `package.json` or lockfile change. No control, setting or Sandbox code in production.
- **7.3** By-hand check prepared: a synthetic project outside the repository, with `knowledge/fundamental/preview-check.md` (a six-column table, a long link to `second-document.md`, then the Sandbox's Tasks copy; SHA-256 `89355847…094d`) and Studio run from this checkout's build.
- **7.4** **Accepted by the Product Owner on 2026-12-16.** Asked, after being given the steps of SC-001 for Safari, "do you accept the new Preview?", the Product Owner answered "Accepted". The browser was not restated and no per-step detail was given. The steps were given in the evening, when Studio is dark; asked nothing further, the Product Owner then stated on 2026-12-16: "the light look is checked". Recorded in [`TEST-STATUS-by-hand.md`](../../../../../tests/status/TEST-STATUS-by-hand.md). Checked by the agent afterwards: `preview-check.md` still has its original SHA-256 `89355847…094d`.
- **7.5** No defect was reported and no change to the approved look was requested.
