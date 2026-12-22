# 005-markdown-preview-images — Reconciliation

Reconciled 2026-12-21 on the Product Owner's request, in default mode, at `cbdd26c` with an uncommitted working tree. No product test was repeated.

**Result:** every requirement, acceptance criterion and scenario is **Implemented**. Nothing is Changed, Partial, Deferred or Dropped. PC-1 and PC-2 are corrections to the specification, approved before implementation. The limits of the evidence are in section 4.

## 1. Entry gate

| Gate | Evidence |
|---|---|
| Specification, Plan, Tasks | Approved by the Product Owner on 2026-12-21 ([hub](./005-markdown-preview-images.md)) |
| Sandbox | `Skipped` by the Product Owner |
| Implement | `Completed`; four of four parent slices checked; no iteration open |
| Independent reviews | None required: no Show-Runner profile exists |
| Full Tests | **Not passed: waived by the Product Owner** ("explicitly waives the automatic Full Tests run for this Story"). The run that had started was stopped in its first workspace and gives no evidence ([log](./03-implementation-log.md#release-priority-and-pause-2026-12-21)) |
| Release decision | On 2026-12-21, in the request for this reconciliation, the Product Owner "accepts the reported backward compatibility evidence and approves including Story 005 in the first public release" |

## 2. Audit

Test identifiers are those of the [plan, section 7](./02-plan.md#7-verification); results are in the [log](./03-implementation-log.md).

### Requirements

| Requirements | Outcome | Slice | Evidence |
|---|---|---|---|
| FR-001, FR-003, FR-004, FR-005 | Implemented | 1 | UT-3, UT-4, UT-5, IT-1, SC-003 |
| FR-002, FR-006, FR-007, FR-008, FR-009 | Implemented | 2 | UT-1, UT-3, UT-5, SC-001, SC-002 |
| FR-010, FR-011, FR-012 | Implemented | 1, 3 | UT-3, UT-5, IT-1, SC-003, SC-004, SC-005 |
| FR-013 | Implemented | 1, 2 | UT-2 against output recorded before the change; the model without the option identical for all 613 Markdown files of the repository |
| FR-014 | Implemented | 2 | The caption in the root `README.md`, applied by the launch preparation in the agreed form; SC-001 |
| BR-001 to BR-007 | Implemented | 1, 2 | UT-1, UT-5, IT-1, SC-003, guards |
| BR-008 | Implemented | 1 | The browser plays the file; no separate test, as specified |
| NFR-001, NFR-002, NFR-003 | Implemented | 1, 3 | IT-2, GT-1, SC-004; one directive changed, `img-src 'self' blob:` |
| NFR-004, NFR-005 | Implemented | 1, 3 | UT-5, UT-6, IT-3, SC-005 |
| NFR-006 | Implemented | All | No setting, cloud service or version control added; project boundary by IT-1 |

### Acceptance criteria

| Criteria | Outcome | Slice | Evidence |
|---|---|---|---|
| AC-001 | Implemented | 2 | SC-001. The README no longer has an opening comment, so hiding a comment is verified by UT-1 |
| AC-002 | Implemented | 1, 2 | UT-4, SC-002 to SC-004 |
| AC-003 | Implemented | 1, 2 | SC-001, SC-003, UT-5 |
| AC-004 | Implemented | 1 | UT-5, IT-1 |
| AC-005, AC-006 | Implemented | 1 | UT-3 |
| AC-007, AC-008 | Implemented | 2 | UT-3, UT-5, SC-001, SC-002 |
| AC-009, AC-014 | Implemented | 2, 3 | UT-1, SC-004 |
| AC-010, AC-017 | Implemented | 1, 3 | UT-3, IT-1, SC-004, SC-005 |
| AC-011, AC-012 | Implemented | 1 | IT-1, IT-2 |
| AC-013 | Implemented | 3 | SC-004 |
| AC-015 | Implemented | 1 | GT-1 |
| AC-016 | Implemented | 1, 3 | UT-4 to UT-6, IT-1, IT-3, SC-005 |
| AC-018, AC-020, AC-021 | Implemented | 1 | UT-5, SC-003 |
| AC-019 | Implemented | 1, 2 | UT-2 |
| AC-022 | Implemented | 4, Reconcile | DOC-1; section 3 |
| AC-023 | Implemented | 2 | SC-001 |

### Scenarios

SC-001 to SC-004 passed in both engines. SC-005 failed twice on an assertion that read a count too early; the Product Owner authorized a third attempt, the test was made to wait for exactly the same count, and it passed in both engines. The product code was not changed for it.

### Backward compatibility (accepted by the Product Owner)

Of 613 Markdown files, 607 are drawn identically with images on; the other 6 differ only by hidden comments and tags and by image markers. `packages/presentation` 1,034 passed; `apps/studio` 2,131 passed and 32 skipped; the existing Preview browser suites 11 of 11 ([log](./03-implementation-log.md#release-compatibility-check-after-the-pause-2026-12-21)).

## 3. What reconciliation changed

| Where | Why |
|---|---|
| `product/studio.md` | New *Images in Preview*; "nothing is loaded", "images are never loaded" and the policy statements corrected |
| `technical/studio.md` | Modules, message and frame kind 5, bounds, request lane, rendering, guards, suites, the policy change |
| `technical/visual-world.md` | The policy sentence; the compatible addition to the `components` contract |
| `product/distribution.md`, `technical/distribution.md` | 278 entries, 109 of Studio, a runtime closure of 206 modules |
| `testing/test-infrastructure.md` | The new suites; the compatibility fixture that is not to be regenerated |
| `tools/distribution/contract/PLATFORMS.md`, `required-disclosures.json` and `documents-statement.test.ts` | **Found at Reconcile:** the statement shipped in the package still said "raw HTML appears as text, images are not loaded". One clause was corrected in both files and in the test that pins it. No disclosure was added or removed |
| Registries | No change: no Issue or Release Blocker refers to this Story, and no new finding is open |

**PM-1.** `studio/knowledge` and `studio` were corrected in slice 4. At Reconcile the 20 pages that declare a changed source were checked ([record](./04a-documentation-check.md)); none needed a further correction and this Story changed no availability term. Their source digests were refreshed page by page with `verify-page`: 12 pages at `9456365` and the 8 that declare `product/distribution.md` at `3175526`. The impact check then reported no drift. PM-2 requires nothing: no presentation release was produced.

**Methodology `3.0.0`** is unchanged: no governing document, Skill, resource, manifest or ledger differs from `cbdd26c`.

**Checks run at Reconcile:** typecheck and lint of all workspaces; the package statement's six test files (83 passed); the public Documentation suite with its validator (122 passed).

## 4. Limits of the evidence

- **Commit verification not performed.** The launch preparation (`3175526`, separate maintenance) had to be committed before the last 8 digests could be refreshed. Its outstanding verification, the `tools/presentation` suite and the remaining `tools/distribution` tests, was stopped and not performed; the Product Owner explicitly authorized skipping it on 2026-12-21. The interrupted run gives no evidence. No test was run after the closing changes to the digests and records.
- Full Tests did not run. Not run after this Story: the suites of the workspaces whose source it did not change, and the rest of the browser suite.
- Verified in Playwright's Chromium and WebKit on macOS only: not in Safari or Chrome themselves, not on Linux, and with no screen reader.
- Damaged picture data that passes the structural checks is shown as the browser draws it (PC-2, accepted).
- The browser's memory use was not measured. The echo and loading times of SC-005 are one run per engine.
- WebKit reports a harmless `style-src-elem inline` violation for every SVG image (plan risk R-4).
- No package containing this Story was built as a release candidate or installed. This is local verification, not release readiness.

## 5. Trackers

Open Issues of this Story: none. Applicable Known Behavior: none. Open Release Blockers of v2.4: none.
