# 003-markdown-rendering-and-visual-experience — Tasks (Vertical Slices)

Breakdown of [02-plan.md](./02-plan.md) Revision 2 against [01-spec.md](./01-spec.md) Revision 3 and the completed Sandbox ([02b-sandbox-notes.md](./02b-sandbox-notes.md)). Approved without changes by the Product Owner on 2026-12-16. Implementation has not started and is not authorized: it requires v3/002 to be completed and reconciled and, after that, the Product Owner's explicit authorization, including for Slice 1.

## What can run when

```text
Codex Integration (v3/002) completed and reconciled
                     |
              1. Readiness gate
                     |
        +------------+-------------+
        |            |             |
   2. Tight and  4. Scrollable  5. Inline
   loose lists      tables      internal links
        |            |             |
   3. Task items     |             |
        |            |             |
        +------------+-------------+
                     |
          6. Approved stylesheet
                     |
       7. Regression and acceptance
```

| Slice | Depends on | External condition | What can be shown when it is done |
|---|---|---|---|
| 1. Readiness gate and baselines | None | **v3/002 Reconcile is `Completed`** | A readiness report: compatible, or a list of incompatibilities for the Product Owner |
| 2. Tight and loose lists | 1 | None | Ordinary lists lose their false paragraph gaps in Studio |
| 3. Task items | 2 | None | Task lists have their final structure: checkbox and content as one item |
| 4. Scrollable tables | 1 | None | Every table is its own focusable region, ready to scroll |
| 5. Inline internal links | 1 | None | A long link to another document wraps with its sentence |
| 6. Approved stylesheet | 2, 3, 4, 5 | None | Studio's Preview looks as approved |
| 7. Regression and acceptance | 6 | Product Owner available for the Safari check | The Story accepted by the Product Owner |

Slices 2, 4 and 5 have no logical dependency on each other. All three edit `Preview.tsx`, so they are executed one after another, in numeric order.

## Rules for executing this breakdown

- **Nothing starts before Slice 1 is checked.** No renderer, stylesheet or test change of Slices 2 to 7 is made while the readiness gate is open.
- **The visual direction is closed.** [sandbox/approved/](./sandbox/approved/) is the authoritative visual reference. `preview.css` is shipped byte for byte. Nothing in `sandbox/approved/` is edited, by any slice.
- **An incompatibility is reported, never absorbed.** If the approved appearance cannot be reproduced by the planned means, in Slice 1 or later, work stops and the Product Owner receives the difference and the options. Changing a value, a rule or the look to make a check pass is not an available option.
- **Markup follows the contract** in [plan section 4.3](./02-plan.md#markup-contract). The Sandbox's candidate files are the reference for exact markup.
- **Preview looks unfinished between Slice 2 and Slice 6**, because the structure lands before the styles (plan section 7). Visual judgments are made only after Slice 6.
- **Tests are run through `npm test`** with workspace selection, so results are recorded. Failures follow the two-strike rule of `TEST_METHODOLOGY.md`. No assertion is skipped or weakened.
- **Evidence** for every gate is recorded in `03-implementation-log.md`. By-hand results go to `tests/status/TEST-STATUS-by-hand.md`.

## Slice List

- [ ] **1. Readiness gate and baselines**
  - **Scope:** Establish that this Story can be implemented as approved on the codebase that exists after Codex Integration, and record what "before" looks like. No production source, stylesheet, dependency or configuration change. Spec [section 11](./01-spec.md#11-dependencies), plan [section 7](./02-plan.md#7-delivery-boundaries-and-dependencies).
  - **Dependencies:** None. External: Story [v3/002](../002-openai-codex-integration/002-openai-codex-integration.md) is completed and reconciled.
  - **Requirements:** BR-001, BR-007; AC-017 (confirmation), AC-018 (baseline)
  - **Data & Classifications:** None.
  - **Cross-Cutting:** Readiness gate. Product obligations: none defined. Fundamental is read, not changed.
  - [ ] **1.1 Confirm the preconditions.** v3/002's `6. Reconcile` reads `Completed`; this Story's Specify, Plan, Sandbox and Tasks read `Completed`; the three files in `sandbox/approved/` match the SHA-256 values recorded in the [Sandbox notes](./02b-sandbox-notes.md#frozen-artifacts).
  - [ ] **1.2 Review the Plan and these Tasks** against the updated Fundamental (`+product/studio.md`, `+product/visual-world.md`, `+technical/studio.md`, `+technical/visual-world.md`) and the updated production code. Record every assumption that no longer holds.
  - [ ] **1.3 Review the renderer assumptions.** Compare production `markdown.ts` and `Preview.tsx` with the versions the candidate was copied from ([origin.json](./sandbox/src/candidate/origin.json)); confirm the CSP, the Preview guards, the existing `.preview` rules, the document tokens and the world's key handling inside document windows.
  - [ ] **1.4 Review stylesheet compatibility.** Render the nine reference documents with the then-current built stylesheet bundle plus `preview.css` and the candidate markup, and compare with the approved rendering using the method of [plan section 6.3](./02-plan.md#63-comparison-with-the-approved-rendering).
  - [ ] **1.5 Record baselines before any change.** The Preview text of a fixture covering all constructs (the reference for T-6), and a recorded run of the Studio workspace's tests.
  - [ ] **1.6 Report.** Record the findings in `03-implementation-log.md`. If there is any incompatibility, **stop and report it to the Product Owner before Slice 2**, routing Plan or Tasks changes through their gates. Check this slice only when the result is "compatible" or the Product Owner has decided each finding.
  - **Verify (after full parent slice):** `npm run typecheck`, `npm run lint`, `npm test -- --workspace apps/studio` on the unmodified code; the 1.4 comparison result recorded. `SC-*`: none, because no behavior changes.
  - **Show-Runners (after tests pass):** None. No profiles are configured in this project.

- [ ] **2. Tight and loose lists**
  - **Scope:** `tight` on the list block in `markdown.ts`, and list-item rendering in `Preview.tsx`: no `<p>` in tight items, `<p>` in loose ones, `item-text`, `data-loose`, and `data-digits` on ordered lists ([plan section 4.1, 4.2](./02-plan.md#41-render-model-tight-lists)). Task items keep their current markup until Slice 3.
  - **Dependencies:** 1
  - **Requirements:** FR-003, FR-006, FR-007, BR-002, BR-006; AC-003, AC-006, AC-007, AC-018
  - **Data & Classifications:** None. Rendering only; no file is written.
  - **Cross-Cutting:** Markdown semantics unchanged; no new parser extension. Document security guards unchanged. Product obligations: none defined.
  - [ ] **2.1 Render model: tight and loose.** CommonMark's rule, each nested list decided independently. Unit tests for no blank lines, blank lines between items, a blank line inside one item, loose in tight, tight in loose, ordered and task lists (T-1).
  - [ ] **2.2 Tight and loose item markup.** First-line `item-text`, later paragraphs of a tight item, `data-loose` on loose lists. Accepting and refusing assertions for each (T-2).
  - [ ] **2.3 Ordered numbering.** Source start number preserved; `data-digits` from the largest number, capped at 4; cases starting at 0, 8 and 120 (T-2).
  - [ ] **2.4 Nested and block content in items.** Code blocks, blockquotes, headings, tables and nested lists stay inside their item, in tight and loose lists, including mixed ordered and unordered nesting (T-2).
  - **Verify (after full parent slice):** `npm run typecheck`, `npm run lint`, `npm test -- --workspace apps/studio --workspace apps/cli` (the CLI's document scenarios import the page's `markdown.ts`), covering T-1, the list part of T-2, T-5 and T-6 against the Slice 1 baseline. `SC-*`: none unlocked; SC-001 needs the styles and runs in Slice 7.
  - **Show-Runners (after tests pass):** None. No profiles are configured in this project.

- [ ] **3. Task items**
  - **Scope:** Task-item markup in `Preview.tsx`: `li.task` with `data-checked`, `.task-row` holding `.task-mark` and `.task-body`, and `data-tasks` with `role="list"` on any list that contains a task item ([plan section 4.3, markup contract](./02-plan.md#markup-contract)).
  - **Dependencies:** 2
  - **Requirements:** FR-001, FR-002, FR-004, FR-005, FR-007, BR-004, BR-005, NFR-003; AC-001, AC-002, AC-004, AC-005, AC-019, AC-020
  - **Data & Classifications:** None.
  - **Cross-Cutting:** Accessibility: list semantics kept in Safari, state kept in words for assistive technology. Methodology authority: nothing keys on words or file names. Product obligations: none defined.
  - [ ] **3.1 Unordered and ordered task items.** Checked and unchecked. An unordered task item carries what the stylesheet needs to drop its bullet; an ordered task item stays in its `<ol>` with its number. A task with no text, and one whose first content is a code block or a nested list.
  - [ ] **3.2 Nested and mixed task lists.** Parent tasks with sub-tasks and ordinary bullets as children, tasks under numbered items, numbered items under tasks, tasks and ordinary bullets in one list, task items in a loose list and inside a blockquote.
  - [ ] **3.3 Structure for alignment and completed state.** The wrapper the checkbox is drawn and aligned in, and the `item-text` boundary that lets a completed task's own line be styled without its children.
  - [ ] **3.4 Checkbox semantics.** The native `<input>` stays, disabled, with `aria-label` `done` or `not done`; `role="list"` on affected lists. Refusal assertions: no enabled checkbox, no handler.
  - [ ] **3.5 Structure decides.** The same fixture with its `Scope:` and `Verify:` labels replaced and under another file name yields identical markup apart from the text (T-7).
  - **Verify (after full parent slice):** `npm run typecheck`, `npm run lint`, `npm test -- --workspace apps/studio`, covering the task part of T-2, T-5, T-6 and T-7. `SC-*`: none unlocked.
  - **Show-Runners (after tests pass):** None. No profiles are configured in this project.

- [ ] **4. Scrollable tables**
  - **Scope:** Every rendered table wrapped in `.table-scroll` with `role="region"`, `aria-label="Table"` and `tabindex="0"`. Code blocks are already focusable `<pre>` elements and get no markup change.
  - **Dependencies:** 1
  - **Requirements:** FR-009, FR-010, NFR-003; AC-009, AC-010
  - **Data & Classifications:** None.
  - **Cross-Cutting:** Keyboard operability; hostile-document guards unchanged. Product obligations: none defined.
  - [ ] **4.1 Table region.** Wrapper on every table, including tables inside list items; header cells, rows and source column alignment unchanged (T-3).
  - [ ] **4.2 Code block contract.** Assert that a code block stays one focusable `<pre class="code-block">` with its highlighting classes, at top level and inside a list item, since the approved horizontal scrolling depends on it.
  - **Verify (after full parent slice):** `npm run typecheck`, `npm run lint`, `npm test -- --workspace apps/studio`, covering T-3, T-5 and T-6. `SC-*`: none unlocked.
  - **Show-Runners (after tests pass):** None. No profiles are configured in this project.

- [ ] **5. Inline internal links**
  - **Scope:** An operable internal link changes from `<button>` to `<span class="link …" role="link" tabindex="0">`, with click and Enter activation through the existing `activate` callback. Outcome words and icons unchanged. External links unchanged.
  - **Dependencies:** 1
  - **Requirements:** FR-012, BR-003, NFR-001, NFR-003, NFR-004; AC-012, AC-018, AC-020, AC-021
  - **Data & Classifications:** None. Link classification, addresses and history are untouched.
  - **Cross-Cutting:** Security: no `href` is introduced for internal links, and non-`http(s)` schemes stay inert. Product obligations: none defined.
  - [ ] **5.1 The inline element.** Role, tab stop, class and unchanged content for every operable internal link, including inside a heading, a table cell and a task item.
  - [ ] **5.2 Activation.** Click and Enter activate once; other keys do nothing. Testable without a DOM and without adding a test dependency.
  - [ ] **5.3 Every outcome state.** Opens, broken, blocked, not checked, unsupported, not followed and external: words and icon present, non-operable states not focusable, including an outcome that arrives after the document is drawn (T-4).
  - [ ] **5.4 Navigation regression.** The existing link, anchor, history, window and controller suites pass unmodified.
  - **Verify (after full parent slice):** `npm run typecheck`, `npm run lint`, `npm test -- --workspace apps/studio --workspace apps/cli`, covering T-4, T-5, T-6 and the existing document navigation suites and scenarios. `SC-*`: none unlocked.
  - **Show-Runners (after tests pass):** None. No profiles are configured in this project.

- [ ] **6. Approved stylesheet**
  - **Scope:** [sandbox/approved/preview.css](./sandbox/approved/preview.css) added verbatim to `studio.css`, directly after the existing `.preview` rules, which stay as they are. Delivers VR-01 to VR-19 ([plan section 4.6](./02-plan.md#46-approved-visual-requirements)), verified against the approved rendering.
  - **Dependencies:** 2, 3, 4, 5
  - **Requirements:** FR-001, FR-002, FR-004, FR-005, FR-006, FR-007, FR-008, FR-009, FR-010, FR-011, FR-012, FR-013, FR-014, FR-015, FR-016, BR-003, BR-004, BR-005, BR-007, NFR-002, NFR-003; AC-002, AC-004, AC-005, AC-006, AC-007, AC-008, AC-009, AC-010, AC-011, AC-012, AC-013, AC-014, AC-015, AC-016, AC-023
  - **Data & Classifications:** None.
  - **Cross-Cutting:** Local-first and CSP: no `url()`, `@import`, `@font-face`, SVG or `data:` URL. No setting, theme selector or Sandbox functionality is added. No new page module, so the distribution inventory does not change. Product obligations: none defined.
  - [ ] **6.1 Guard first.** Copy `preview.css` to the Studio test fixtures and add the test that `studio.css` contains it byte for byte after the existing `.preview` rules (T-10), with the scoping and forbidden-construct assertions (T-8).
  - [ ] **6.2 Add the stylesheet.** Insert the file unmodified. No other rule in `studio.css` changes.
  - [ ] **6.3 Contrast guard.** Automated contrast assertions for the approved text, muted text, outline and check-mark colors against the light and the dark document tokens (T-8).
  - [ ] **6.4 Compare: lists, tasks and nesting.** Against the approved rendering, on the Tasks copy and the list, task and blocks-inside-blocks documents: tight and loose rhythm, ordered gutters, bullets per level, checkbox alignment with the first line, wrapped-text alignment, completed-task muting and strike-through without affecting children, semibold parents, and Hairline guides at every depth.
  - [ ] **6.5 Compare: tables, code, links and text.** Against the approved rendering, on the Specification and Plan copies and the width, typography and links documents: table grid and scrolling, code blocks and inline code, headings, the 720 px centered column, blockquotes, raw-HTML and image markers, and wrapped links with their quiet outcome labels.
  - [ ] **6.6 Compare: the full matrix.** All nine documents, light and dark, at 300, 560 and 1400 px, in Safari and in Chrome, with the implemented renderer and the built stylesheet bundle: element-by-element position, size and computed style (AC-023). Any difference is corrected in the integration or reported; `preview.css` is not edited.
  - [ ] **6.7 Accessibility and responsive results.** On the same renders: every text element against the contrast minimums in both appearances, task states distinguishable in grayscale, and no reference document scrolling sideways at 300 px.
  - **Verify (after full parent slice):** `npm run typecheck`, `npm run lint`, `npm test -- --workspace apps/studio`, covering T-8, T-9 and T-10 and the earlier T-* checks; the scripted comparison of 6.4 to 6.7 with its result recorded for Safari and for Chrome. These establish that the implementation matches the approved rendering. They do **not** constitute the Product Owner's visual acceptance, which is Slice 7. `SC-*`: none unlocked.
  - **Show-Runners (after tests pass):** None. No profiles are configured in this project.

- [ ] **7. Regression and Product Owner acceptance**
  - **Scope:** Full automated regression of the finished change, then the by-hand scenario and visual acceptance by the Product Owner. Code changes only to correct a defect found here, within the scope of Slices 2 to 6.
  - **Dependencies:** 6
  - **Requirements:** FR-014, FR-015, FR-016, BR-002, BR-007, NFR-001, NFR-002, NFR-004, NFR-005, NFR-006; AC-014, AC-015, AC-016, AC-018, AC-020, AC-021, AC-022
  - **Data & Classifications:** None. The by-hand check uses a synthetic fixture project.
  - **Cross-Cutting:** Regression of editing, saving, conflicts, read-only rules, navigation and document security. No dependency added or replaced. [Q-007](../../ISSUES.md) is not resolved by this slice. Product obligations: none defined.
  - [ ] **7.1 Automated regression.** The complete recorded suite, including document editing and saving, navigation, hostile-document and boundary tests, the performance limits on the 135 KB document (T-9) and the distribution tests that build the page. Ask the Product Owner first if the run is estimated to exceed ten minutes.
  - [ ] **7.2 Scope audit.** Confirm from the actual diff that only the planned production files changed, `package.json` files and the lockfile are untouched, and no control, setting or Sandbox code entered production.
  - [ ] **7.3 Prepare the by-hand check.** Build the change, create the fixture project SC-001 requires, and give the Product Owner short plain-language steps: what to run, what to open, what to look at, with [sandbox/approved/index.html](./sandbox/approved/index.html) beside it.
  - [ ] **7.4 Product Owner acceptance.** The Product Owner performs [SC-001](./02-plan.md#64-scenario) in Safari, including the default, narrowest and a wide document window and both appearances, and states whether the Preview is visually accepted. The agent records the outcome as given and never records it in the Product Owner's place.
  - [ ] **7.5 Close the findings.** Defects are corrected and reverified. A requested change to the approved look is not made here: it is recorded and routed to the Product Owner as a new decision.
  - **Verify (after full parent slice):** Automated: `npm run typecheck`, `npm run lint`, `npm test`. By hand, recorded separately: **SC-001** and the Product Owner's visual acceptance in `tests/status/TEST-STATUS-by-hand.md`. The slice is checked only when both kinds are recorded.
  - **Show-Runners (after tests pass):** None. No profiles are configured in this project.

## Verification strategy

Three kinds of verification, never substituted for one another:

| Kind | Who | Answers | Recorded in |
|---|---|---|---|
| **A. Automated tests** (T-1 to T-10) | Repository test suites, through `npm test` | Is the structure right, is the stylesheet the approved one, did anything regress? | `tests/status/TEST-STATUS.md` |
| **B. Scripted comparison** (AC-023) | Agent, once, in Safari and Chrome | Does the implementation render the same as what was approved? | `03-implementation-log.md` |
| **C. Product Owner acceptance** (SC-001 and visual review) | Product Owner, by hand, in Safari | Is this what I approved, and is it good to use? | `tests/status/TEST-STATUS-by-hand.md` |

A passing A or B is never reported as visual acceptance.

### Required verification areas

| Area | Slices | A. Automated | B. Comparison | C. Product Owner |
|---|---|---|---|---|
| Tight and loose list semantics | 2, 6 | T-1, T-2 | 6.4 | |
| Ordered, unordered, nested and mixed task lists | 3, 6 | T-2, T-7 | 6.4 | SC-001 |
| Checkbox alignment and completed tasks | 3, 6 | T-2 (structure) | 6.4 | SC-001 |
| Nested content and Hairline guides | 2, 3, 6 | T-2, T-10 | 6.4 | Visual review |
| Responsive tables and code blocks | 4, 6 | T-3 | 6.5, 6.7 | SC-001 |
| Inline internal links and outcome labels | 5, 6 | T-4 | 6.5 | SC-001 |
| Light and dark | 6, 7 | T-8 | 6.6 | SC-001 |
| Narrow, default and wide windows | 6, 7 | | 6.6 at 300, 560 and 1400 px | SC-001, at the real default width |
| Comparison with the approved artifacts | 1, 6 | T-10 | 1.4, 6.6 | Visual review |
| Accessibility and contrast | 3, 4, 5, 6 | T-2, T-3, T-4, T-8 | 6.7 | SC-001 (focus, keyboard) |
| Regression: rendering, editing, navigation, security | 1 to 7 | T-5, T-6, T-9, existing suites, 7.1 | | SC-001 |

## Requirements coverage

### Functional requirements

| Requirement | Delivered in | Verified in |
|---|---|---|
| FR-001 Task item markers | 3, 6 | 3 (T-2), 6.4 |
| FR-002 Checkbox attached to its text | 3, 6 | 3 (T-2), 6.4, 7.4 |
| FR-003 Spacing follows the source | 2, 6 | 2 (T-1, T-2), 6.4 |
| FR-004 Legible hierarchy | 3, 6 | 6.4 |
| FR-005 Distinguishable kinds | 3, 6 | 3 (T-2), 6.4, 6.7 |
| FR-006 Ordered numbering | 2, 6 | 2 (T-2), 6.4 |
| FR-007 Block content stays in its item | 2, 3, 6 | 2 and 3 (T-2), 6.4 |
| FR-008 Typography | 6 | 6 (T-10), 6.5 |
| FR-009 Code | 4, 6 | 4.2, 6.5 |
| FR-010 Tables | 4, 6 | 4 (T-3), 6.5, 7.4 |
| FR-011 Blockquotes | 6 | 6.5 |
| FR-012 Links in running text | 5, 6 | 5 (T-4), 6.5, 7.4 |
| FR-013 Non-rendered content | 6 | T-5, 6.5 |
| FR-014 Narrow and wide windows | 6 | 6.6, 6.7, 7.4 |
| FR-015 Light and dark | 6 | 6 (T-8), 6.6, 7.4 |
| FR-016 One style everywhere | 6 | 7.2, 7.4 |

### Business rules and non-functional requirements

| Requirement | Delivered in | Verified in |
|---|---|---|
| BR-001 Design chosen before it is built | Sandbox (done) | 1.1 |
| BR-002 Presentation only | 2 to 6 | T-6 in every renderer slice, 7.1 |
| BR-003 Link outcomes stay stated | 5, 6 | 5 (T-4), 6.5 |
| BR-004 Structure decides the styling | 3, 6 | 3 (T-7) |
| BR-005 Checkboxes remain inert | 3, 6 | 3 (T-2), 7.4 |
| BR-006 Dialect unchanged | 2 | Existing `markdown.test.ts` dialect tests, 7.1 |
| BR-007 Ships as approved | 6 | 1.4, 6 (T-10), 6.6, 7.4 |
| NFR-001 Security unchanged | 2 to 6 | T-5 in every renderer slice, 7.1 |
| NFR-002 Local only | 6 | 6 (T-8), 7.1 |
| NFR-003 Accessibility | 3, 4, 5, 6 | T-2, T-3, T-4, T-8, 6.7, 7.4 |
| NFR-004 Behavior unchanged | 5, 7 | 5.4, 7.1, 7.4 |
| NFR-005 Performance | 7 | 7.1 (T-9) |
| NFR-006 Existing stack | 7 | 7.2 |

### Acceptance criteria

| Criterion | Slices | Criterion | Slices |
|---|---|---|---|
| AC-001 | 3 | AC-013 | 6 |
| AC-002 | 3, 6 | AC-014 | 6, 7 |
| AC-003 | 2 | AC-015 | 6, 7 |
| AC-004 | 3, 6 | AC-016 | 6, 7 |
| AC-005 | 3, 6 | AC-017 | 1 |
| AC-006 | 2, 6 | AC-018 | 1, 2, 5, 7 |
| AC-007 | 2, 6 | AC-019 | 3 |
| AC-008 | 6 | AC-020 | 3, 5, 7 |
| AC-009 | 4, 6 | AC-021 | 5, 7 |
| AC-010 | 4, 6 | AC-022 | 7 |
| AC-011 | 6 | AC-023 | 6 |
| AC-012 | 5, 6 | | |

Planned scenarios: **SC-001**, unlocked in Slice 7.

### Approved visual requirements

All nineteen are delivered by one change, the verbatim stylesheet of 6.2, on the markup of Slices 2 to 5. Each is verified against the approved rendering.

| Requirement | Markup from | Compared in |
|---|---|---|
| VR-01 Body text | | 6.5 |
| VR-02 Text column, 720 px centered | | 6.5, 6.6 at 1400 px |
| VR-03 Headings | | 6.5 |
| VR-04 Block spacing | | 6.5 |
| VR-05 List rhythm, including 0.9 em above a nested list | 2 | 6.4 |
| VR-06 Indentation and ordered gutters | 2 (`data-digits`) | 6.4 |
| VR-07 Bullets per level | | 6.4 |
| VR-08 Hairline nesting guide | 3 (inside task items) | 6.4 |
| VR-09 Item with children | 2, 3 (`item-text`) | 6.4 |
| VR-10 Checkbox | 3 (`task-row`, `task-mark`) | 6.4 |
| VR-11 Completed task | 3 (`data-checked`, `item-text`) | 6.4 |
| VR-12 Links and outcome words | 5 | 6.5 |
| VR-13 Inline code | | 6.5 |
| VR-14 Code blocks | 4.2 (unchanged contract) | 6.5 |
| VR-15 Tables | 4 (`table-scroll`) | 6.5 |
| VR-16 Blockquotes | | 6.5 |
| VR-17 Thematic break | | 6.5 |
| VR-18 Raw HTML and image markers | | 6.5 |
| VR-19 Narrow windows | 4 | 6.6, 6.7 at 300 px |

### Frozen configuration and markup contract

| Item | Owner |
|---|---|
| `sandbox/approved/settings.json`: the 34 approved values | Reached only through `preview.css`; checked unmodified in 1.1 |
| `sandbox/approved/preview.css`: the stylesheet to ship | 6.1, 6.2; guarded by T-10 |
| `sandbox/approved/index.html`: the approved rendering | Reference for 1.4, 6.4 to 6.6 and 7.4 |
| `data-loose`; `data-digits`; `item-text` | 2.2, 2.3 |
| `data-tasks` with `role="list"`; `li.task` with `data-checked`; `.task-row`, `.task-mark`, `.task-body` | 3.1 to 3.4 |
| `.table-scroll` with `role`, `aria-label`, `tabindex` | 4.1 |
| `span.link` with `role="link"`, `tabindex` | 5.1, 5.2 |

The edge cases of [spec section 10](./01-spec.md#10-edge-cases) are covered by the fixtures and assertions of 2.3, 2.4, 3.1, 3.2, 4.1, 5.1 and 5.3, and by the nine reference documents in 6.4 to 6.7.

## Risks and open decisions

**Open decisions:** none. No product or design decision is needed to approve this breakdown.

| Risk | Where it is handled |
|---|---|
| Codex Integration changes code or Fundamental that this Story assumes | Slice 1 blocks all implementation until reviewed |
| The stylesheet was approved in the Sandbox against `studio.css` alone, while Studio ships it bundled with its other stylesheets | Checked while writing these Tasks: with today's full built bundle plus `preview.css`, **no differences in 22,428 elements over the 54 combinations, in Chrome 159**. Repeated on the post-Codex code in 1.4 and on the implementation, also in Safari, in 6.6 |
| Preview looks unfinished between Slices 2 and 6 | Accepted by the ordering; visual review happens only after Slice 6 |
| The approved stylesheet uses `:has()`, `color-mix()` and the `lh` unit | Verified in Safari 27.2 and Chrome 159. Older browsers (for example Safari before 16.4) are not verified and would not render it fully. No fallback is planned, because a fallback would be a new visual decision |
| How VoiceOver announces the string bullets and the inline links is not verified by any automated check | Stated as unverified. Focus and keyboard operation are in SC-001; wider screen-reader verification belongs to [Q-007](../../ISSUES.md) |
