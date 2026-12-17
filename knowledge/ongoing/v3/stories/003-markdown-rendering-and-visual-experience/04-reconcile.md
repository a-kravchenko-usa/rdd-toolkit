# 003-markdown-rendering-and-visual-experience — Reconciliation

2026-12-16. Authorized by the Product Owner after accepting the implementation: "the light look is checked, you can close it". Audited against [01-spec.md](./01-spec.md) Revision 3, [02-plan.md](./02-plan.md) Revision 2, [03-tasks.md](./03-tasks.md), [02b-sandbox-notes.md](./02b-sandbox-notes.md) and [03-implementation-log.md](./03-implementation-log.md).

**Outcome: all requirements and acceptance criteria are implemented. One deviation from the Plan's wording, none from the Specification. One new non-blocking Issue, `Q-032`.**

## 1. Entry gate

- Specify, Plan, Sandbox, Tasks and Implement read `Completed`; no implementation iteration is open. All 7 parent slices and their sub-slices are checked.
- No Show-Runner profiles are configured, so no independent review applies. `PRODUCT_METHODOLOGY.md` defines no obligation.
- No code or test file under `apps/studio`, `packages/` or `apps/cli/src` has changed since the complete recorded test run of Slice 7.
- `apps/studio/src/page/documents/preview.css` is byte-identical to `sandbox/approved/preview.css` (SHA-256 `c5f22216…a9c7`), and the three frozen artifacts have their recorded hashes.

## 2. Requirement audit

Evidence keys: **T** automated tests in the complete run (5,463 of 5,463 passed, 7 skipped; [log, Slice 7](./03-implementation-log.md#slice-7-regression-and-product-owner-acceptance-2026-12-16)); **C** comparison of the implemented Preview with the approved rendering, 0 differences in Safari 27.2 and Chrome 159 ([log, Slice 6](./03-implementation-log.md#comparison-with-the-approved-rendering-64-to-67-ac-023)); **PO** the Product Owner's acceptance of SC-001 by hand, including the light look ([by-hand record](../../../../../tests/status/TEST-STATUS-by-hand.md#story-v3003-markdown-rendering--visual-experience-sc-001-and-visual-acceptance)).

### Functional requirements and their acceptance criteria

| Requirement | Criterion | Slices | Evidence | Outcome |
|---|---|---|---|---|
| FR-001 Task item markers | AC-001 | 3, 6 | T (`documents-render`, task items); C | Implemented |
| FR-002 Checkbox attached to its text | AC-002 | 3, 6 | T (structure); C at 300 and 560 px; PO | Implemented |
| FR-003 Spacing follows the source | AC-003 | 2, 6 | T (`markdown`, tight and loose; `documents-render`); C | Implemented |
| FR-004 Legible hierarchy | AC-004 | 3, 6 | C on the list, task and nesting documents; PO | Implemented |
| FR-005 Distinguishable kinds | AC-005 | 3, 6 | T; C: a check mark is drawn if and only if the task is done, on 450 task items | Implemented |
| FR-006 Ordered numbering | AC-006 | 2, 6 | T (starts 0, 1, 8, 120, 999); C | Implemented |
| FR-007 Block content in items | AC-007 | 2, 3, 6 | T; C on the blocks-inside-blocks document | Implemented |
| FR-008 Typography | AC-008 | 6 | T (`preview-styles`); C on the typography document, including 1400 px | Implemented |
| FR-009 Code | AC-009 | 4, 6 | T (code-block contract); C on the width and typography documents | Implemented |
| FR-010 Tables | AC-010 | 4, 6 | T (table region, alignment); C at 300 px; PO (keyboard scroll is a step of SC-001) | Implemented |
| FR-011 Blockquotes | AC-011 | 6 | C | Implemented |
| FR-012 Links in running text | AC-012 | 5, 6 | T (all outcomes, role, click and Enter); C; PO | Implemented |
| FR-013 Non-rendered content | AC-013 | 6 | T (hostile fixture, unmodified); C | Implemented |
| FR-014 Narrow and wide windows | AC-014 | 6, 7 | C at 300, 560 and 1400 px, no sideways scrolling at 300 px; PO (resizing is a step of SC-001) | Implemented |
| FR-015 Light and dark | AC-015 | 6, 7 | T (contrast in both themes); C in both; PO, both looks | Implemented |
| FR-016 One style everywhere | AC-016 | 6, 7 | One `Preview` component with one call site in `DocumentWorkspace` and one stylesheet; no control added (scope audit, slice 7.2); PO (unpinning is a step of SC-001) | Implemented |

### Business rules and non-functional requirements

| Requirement | Criterion | Evidence | Outcome |
|---|---|---|---|
| BR-001 Design chosen first | AC-017 | [Sandbox approval](./02b-sandbox-notes.md#approval), before Tasks and Implement | Implemented |
| BR-002 Presentation only; BR-006 Dialect unchanged | AC-018 | T: the text of a fixture with every construct equals the text recorded from the renderer before the change; dialect tests unmodified; the previewed document kept its SHA-256 | Implemented |
| BR-003 Link outcomes stay stated | AC-020 | T (words and icon for every outcome); C | Implemented |
| BR-004 Structure decides | AC-019 | T: other label words and another file name give the same markup | Implemented |
| BR-005 Checkboxes remain inert | AC-020 | T: every checkbox disabled, no handler, no tab stop; PO | Implemented |
| BR-007 Ships as approved | AC-023 | T (byte equality); C: 0 differences over 22,428 elements in 54 combinations in each browser | Implemented |
| NFR-001 Security unchanged; NFR-002 Local only | AC-021 | T: hostile-document, boundary, CSP and page-origin tests unweakened; the stylesheet has no `url()`, `@import` or `@font-face`. That no request is issued holds by these checks; network traffic of the production page was not recorded separately | Implemented |
| NFR-003 Accessibility | AC-005, AC-015, AC-020 | T (contrast, roles, labels, focusability); C (0 of 4,636 text elements below the minimum); PO (focus and keyboard steps). Screen-reader announcement was not tested; see `Q-007` | Implemented |
| NFR-004 Behavior unchanged | AC-018 | T: existing link, anchor, history, window, editing, saving and conflict suites pass unmodified; PO | Implemented |
| NFR-005 Performance; NFR-006 Existing stack | AC-022 | T (T-9 limits); no `package.json` or lockfile change | Implemented |

### Scenario

| Scenario | Executed by | Outcome |
|---|---|---|
| [SC-001](./02-plan.md#64-scenario) | The Product Owner, by hand, 2026-12-16 | Implemented. Stated as accepted, with the light look checked separately. The browser was not restated and no per-step detail was given |

## 3. Deviation from the Plan

**D-1.** Plan section 4.3 and T-10 placed the approved stylesheet inside `studio.css`. An existing guard keeps that file free of `px`, so the same bytes ship as `documents/preview.css`, imported directly after it ([log, 1.6](./03-implementation-log.md#16-decisions-taken)). No requirement, visual value, cascade order or existing test changed. Reported to the Product Owner during and after implementation, before acceptance.

## 4. Fundamental Knowledge

| File | Change | Why |
|---|---|---|
| [product/studio.md](../../../../fundamental/product/studio.md#documents-preview-appearance) | New: how Preview looks, what was verified and what was not. Revised: the two statements that no browser had checked the rendering, including a stale reference to the withdrawn `RB-002` | Durable product behavior that was not recorded, and statements this Story made untrue |
| [technical/studio.md](../../../../fundamental/technical/studio.md) | New: the markup contract and how the approved stylesheet is shipped and guarded. Revised: the list of document test suites | The contract between renderer and stylesheet is what a later change must not break by accident |

No change to `visual-world.md` (product or technical): the world and the document window's chrome are untouched. No change to `build-and-tooling.md`: no dependency, transform or build step was added.

## 5. Trackers

- **Registered:** [`Q-032`](../../ISSUES.md), Open, non-blocking: Preview text no longer follows the browser's default font-size setting. Found while auditing the two stylesheets at Reconcile.
- **Pointer added:** [`Q-007`](../../ISSUES.md), status unchanged (Open).
- **Resolved:** none. **Known Behavior:** none applies.
- **Release Blockers of v3, all unchanged and unrelated to this Story:** `RB-003`, `RB-004`, `RB-005` ([registry](../../RELEASE-BLOCKERS.md)).
- **Flaky tests:** four failures during slice gates, each passing in isolation with no code change, are recorded in [`FLAKY.md`](../../../../../tests/status/FLAKY.md). They touch terminal and observation code, not this Story.

## 6. Limitations

- Verified on macOS in Safari 27.2 and Chrome 159. Other browsers and older versions are not verified, and the stylesheet has no fallback for browsers without `:has()`, `color-mix()` or the `lh` unit.
- The comparison with the approved rendering was made once, by a throwaway script. What is permanently guarded is the stylesheet's bytes and the markup it is written for; the repository has no browser test runner.
- This is local verification on the development checkout. No installed package was built or checked, and closing the Story says nothing about release readiness.
