# 009-smart-window-placement — Reconciliation (2026-12-19)

Audit of the implemented Story against `01-spec.md` (approved 2026-12-19 with OQ-1 to OQ-4 and the AC-002, BR-1 and FR-006 corrections), `02-plan.md` (approved 2026-12-19 with P-7 to P-10), `03-tasks.md` (approved; one parent slice, checked after the Product Owner's acceptance), `02b-sandbox-notes.md` (prototype approved 2026-12-19, aligned with the plan) and [03-implementation-log.md](./03-implementation-log.md). Entry gate: Specify, Plan, Sandbox, Tasks and Implement `Completed`; no iteration open; one parent slice, checked; no Show-Runner profile exists; no finding awaits a decision.

## Requirement audit

Evidence key: **T** the recorded automated runs of 2026-12-19 in `tests/status/TEST-STATUS.md` (presentation `placement.test.ts` 25, `placement-frame.test.tsx` 3, the other presentation window suites 72 in all; studio `placement-ledger.test.ts` 10 and `boundary.test.ts` 64; browser `smart-placement.test.ts` 18 in Chromium and WebKit; public-documentation 116); **A** the agent's look at the real Studio (in-app browser); **R** the Product Owner's acceptance (SW-1); **S** the approved Sandbox.

| ID | Outcome | Evidence and notes |
|---|---|---|
| FR-001 two operations only | Implemented | T SC-004 (placement runs at the appearance and at a minimize, never on drag, resize, close, window resize or unwrap) |
| FR-002 documents unchanged | Implemented | T SC-001 and SC-003 (the document's rectangle identical before and after every step); no document module was touched |
| FR-003 actual bounds | Implemented | T `readBounds` and ledger tests (frames, words only while shown, chips, placeholders, other terminals, never the terminal itself); A (the real page's `.fw`, chips and caption classes are read) |
| FR-004 central, stacked | Implemented | T unit tests at 1280 by 800, 1440 by 900, 1920 by 1080 and 1920 by 1400 (the count a viewport holds computed from its geometry), SC-001; A (first row beside the document, second below it) |
| FR-005 every way a terminal appears | Implemented | T SC-001 (placeholder and the command-form path use one rule), ledger test (list order, held terminal waits, found-at-connection); A (a page reload placed the three again in list order) |
| FR-006 size | Implemented | T heights between 240 and 420; **only the new terminal is ever shorter**, no other window is resized |
| FR-007 minimized column | Implemented, **with a limit**: a place intersecting any window is not suitable, so a lower terminal of a stack that stands over the column cannot go to it (Issue `Q-041`) | T unit tests, SC-002 (on a 1920 by 1400 viewport), SC-003 (blocked column); A |
| FR-008 unminimize | Implemented | T SC-002 (restored exactly; dragged: today's rule); A |
| FR-009 exact fallback | Implemented | T SC-003 compares with `clampRect(cloudPlace(...))` for a stretched document, a full stack, a narrow viewport, a viewport too small and unreliable bounds; the ledger test for the index-based redraw |
| FR-010 never disturb others | Implemented | T every scenario compares the other windows' rectangles before and after |
| FR-011 nothing reserved or enforced | Implemented | T SC-002 (a dragged small cloud); the existing drag, resize and arrange suites unchanged (browser `windows-interface`, `arrange-interface`) |
| FR-012 only when the operation happens | Implemented | T SC-004 (read counts equal appearances plus minimizes; static scan of the two new modules for listeners, observers, timers and storage) |
| FR-013 deterministic | Implemented | T determinism and input-order unit tests, SC-001 repeat |
| FR-014 existing behavior, narrow viewports | Implemented | T SC-003 (800 by 700), existing frame, arrange and window suites unchanged; **dark theme, keyboard and reduced motion not examined by hand** |
| FR-015 Sandbox approval | Implemented | S, recorded 2026-12-19 |
| BR-1 to BR-5 | Implemented | T as above; BR-4 (nothing stored): reload re-places from scratch (A) |
| AC-001 to AC-011 | Implemented, as the matching FR rows (AC-006: the exact fallback; AC-008: restore; AC-010: no machinery; AC-011: narrow viewport) | T |
| AC-012 | Implemented | S |
| AC-013 | Implemented, with the digest limit below | the Documentation updated (below) and the validator passes (116) |
| SC-001 to SC-004 | Implemented as planned, with two documented differences: SC-001's expected stack count is computed from the viewport and the three-terminal case is covered at the unit layer on a tall viewport (plan P-9); **SC-002 runs on a 1920 by 1400 viewport**, not 1440 by 900, because at 1440 by 900 the stack beside a document covers the minimized column (the approved rule; `Q-041`) | T |

**Deviations from the approved plan:** none of substance. The choice lives in `packages/presentation/src/windows/placement.ts` (P-1), `GAP` is exported with the other placement names, and the `./windows` list in `packages/presentation/CONTRACTS.md` was extended (additive; the contract-document test passes). The Sandbox case's import was moved onto its bridge to satisfy an existing guard. Nothing is dropped or deferred.

## Verification, review and obligations

- Typecheck and lint of all workspaces: passed. Recorded runs as in the implementation log, including the failed attempts: the SC-003 click (test authoring), SC-002 twice (test authoring), the Product Owner's resume, SC-002 once more (a real consequence of the approved rule), then 18 of 18; the two guard failures of the first full studio run were fixed by added names only. **The whole `apps/studio` suite was not run a second time after those two guard fixes, the full `tests/browser` suite was not run, and no complete `npm test` was run** (a complete passing run is not claimed).
- Real Studio: checked by the agent (placement does not always fall back; reload; wrap and unwrap) and accepted by the Product Owner on 2026-12-19, whose steps and browser were not stated (`tests/status/TEST-STATUS-by-hand.md`, SW-1 and SW-2). Real-browser verification of Studio stays incomplete as `Q-007` records.
- Show-Runners: none exist; no review applies.
- **Documentation (PM-1):** `studio/terminals` and `studio/visual-world` were updated at Implement and the Documentation validator passes; `studio/knowledge` and `reference/glossary` were checked and need no change. After Reconcile's Fundamental update the impact check was run again: it reports the same 24 pages, `studio/terminals` and `studio/visual-world` among them. **Their digests were not refreshed**, because each page also has changed sources from before this Story (`Q-036`), so `verify-page` would claim a check I cannot make for those sources.
- PM-2: not applicable (no presentation release is produced).
- **Record contracts:** `rdd validate` cannot run in this repository (it is not an initialized RDD project: no `.rdd/` manifest), so the agent self-validation step was not available; the stage cell, the Version Control Hub row and the registry row were checked by eye against the contracts.

## Fundamental updated

- `knowledge/fundamental/product/visual-world.md`: the terminal clouds' paragraph (where a cloud stands, the fallback, reliability, reconnect) and the wrapped cloud (the column, the restore, the covered column at about 1440 px).
- `knowledge/fundamental/technical/visual-world.md`: the placement module, the reading rule, the two algorithms, the frame's three props.
- `knowledge/fundamental/technical/studio.md`: the ledger, the appearance rule and the layout effect in `WorldLayout`.
- `knowledge/fundamental/testing/test-infrastructure.md`: the new suites and the two added-name assertion changes.
- `knowledge/fundamental/README.md`: the verification paragraph.
- No-change: `product/studio.md` (it states nothing of where a cloud starts), methodology, constitution and Show-Runner knowledge.

## Findings

- New Issue `Q-041` (the minimized column covered by the stack beside a document at about 1440 px), registered Open; only the Product Owner may assign Known Behavior.
- `Q-036` gains a pointer for the two pages this Story edited; `Q-007` cited, not duplicated; `Q-037` (an earlier Story's failing browser test) left alone.
- No Known Behavior decision applies. **Remaining release blockers of v3:** `RB-003`, `RB-004`, `RB-005` (unchanged, not associated with this Story).

## Local verification versus release

Everything above is local: the source tree, a development Studio on a synthetic project, and the Product Owner's own run. No release candidate was built, no installed package was exercised and the change is not committed.
