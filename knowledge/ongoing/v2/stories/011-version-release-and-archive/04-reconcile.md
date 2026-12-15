# 011-version-release-and-archive — Reconciliation

**Date:** 2026-12-14. **Result:** closed. Every FR, AC and SC is **Implemented**, or **Changed** by a change the Product Owner directed or accepted; none is Partial, Deferred or Dropped. Story closure is not release approval: `RB-001` and `RB-002` of v2 stay open. Nothing of this Story is committed.

## 1. Entry gate

Specification revision 6, Plan revision 6 and Tasks revision 3 approved; Sandbox `Completed` (iteration 2 accepted and covered by the plan); Implement `Completed`, fourteen of fourteen parent slices checked, no iteration open. No Show-Runner profile exists and `PRODUCT_METHODOLOGY.md` holds only its heading, so no independent review and no product obligation applies. The project defines no data classifications.

**Verification:** full `npm test` on 2026-12-14, authorized by the Product Owner: exit 0, 4670 executed, 4670 passed, 0 failed, 7 skipped by the suite's own condition (`record-contracts.test.ts`). Evidence per slice: [03-implementation-log.md](./03-implementation-log.md); latest results: `tests/status/TEST-STATUS.md`; by-hand results: `tests/status/TEST-STATUS-by-hand.md`.

**After the shutdown fix made at Reconcile** (section 2): build, typecheck and lint clean; Studio 1561 of 1561, Sandbox 95, distribution 589, methodology 266 (7 skipped), CLI 720 of 721. The one failure was the terminal latency assertion of `Q-014` (119 ms against 50), in a scenario the fix does not touch; its file passed 15 of 15 run alone. The seven packages' own tests were not rerun: the fix is in `apps/studio` only.

## 2. Differences from the approved documents

| ID | Difference | Approval |
|---|---|---|
| D-1 | A closed terminal leaves a short puff of its cloud. Not in the specification. | Directed by the Product Owner after Implement and accepted ("All three work") |
| D-2 | The letter's cursor is placed after its prefilled text also when the sheet lands. The reported fault was not reproduced. | As D-1 |
| D-3 | The search sail opens where the kite flies, replacing the Sandbox decision that the kite flies to the middle. FR-024 is unchanged. | As D-1 |
| D-4 | The package gained entries (197 → 205): the Working Tree Review and search modules. Plan section 6.4 had expected no inventory change. | Recorded in the assertion change register; no separate approval was asked |
| D-5 | `rdd studio --help` and a sentence of `studio-documents` were corrected, since they claimed no other program and no other writes. | Required by NFR-7 |
| D-6 | The document windows are drawn by `page/DocumentLayer.tsx` beside the layout, not inside `WorldLayout.tsx`; a window of its own is named by its path, while the pinned window and the workspaces keep the name "Document" (plan 0.3 D said each region is labelled with its path). | Not asked; small |
| D-7 | The Sandbox's duplicate placing and target were removed in slice 10, not at closing (plan 0.5): left in, the case would have shifted twice. | Approved with the slices |
| D-8 | Confirming a release reads the version's status before each write; the measured cost (document open about 65 ms against 1, save about 140 to 170 ms against 12 to 29, on 200 Stories) was reported and no narrower reader was built. | Reported to the Product Owner |
| D-9 | EC-23 said no `actions` button is offered without terminals. It is offered, as the standing board always was, and each row says why its command cannot run. Found by this audit. | Approved by the Product Owner at Reconcile ("Keep it, fix spec"); `01-spec.md` corrected |

**Found by this audit and fixed before closing** (Product Owner: "Fix before closing"): a Git run of Working Tree Review was not registered with the instance's cleanup, so shutdown neither ended nor awaited it, against the guarantee that no child process remains. The working tree is now an owned resource: what runs is given 1 s, then ended (`SIGTERM`, then `SIGKILL` after 1 s), and nothing starts afterwards. Tests: `working-tree.test.ts`, "the instance's end". A discard cut short this way may have applied only part of the files it named.

## 3. Requirement audit

| FR | Outcome | Slices | Evidence |
|---|---|---|---|
| FR-001 to FR-003 | Implemented | 2 | redraw and recognition suites; SC-001 |
| FR-004 to FR-007 | Implemented | 3 | `page/commands/release.test.tsx`, availability suites; SC-002, SC-005 |
| FR-008 to FR-011 | Implemented | 5 | release sequence suites; SC-002, SC-003 |
| FR-012 to FR-017 | Implemented | 1, 4, 5 | `page/versions.test.ts`, shortcut suites; SC-001 |
| FR-018 to FR-020 | Implemented | 3, 6 | archive suites; SC-004 |
| FR-021, FR-026 | Implemented | Sandbox, 7 | Sandbox notes; `apps/sandbox/test/reviewAndSearch.test.ts` |
| FR-022, FR-023, FR-029 | Implemented | 8 | `working-tree.test.ts`, `working-tree-real.test.ts`, page and CLI scenarios; SC-007 |
| FR-024 | Changed (D-3) | 9 | search suites; SC-008 |
| FR-025 | Implemented | 9 | `search.test.ts`, CLI scenarios; SC-008 |
| FR-027, FR-028 | Implemented | 2 | world suites; SC-001, SC-006 |
| FR-030, FR-031 | Implemented | 10 | `page/world/ground.test.tsx`; SC-001 (added steps) |
| FR-032 | Implemented | 11 | `page/commands/slot.test.ts`, `board.test.tsx`; SC-010 |
| FR-033 | Implemented | 12, 13 | `page/documents-windows.test.ts`, `documents-layer.test.tsx`, `documents-inflight.test.ts`; SC-009 |

| AC | Outcome | Evidence |
|---|---|---|
| AC-001 to AC-003, AC-031, AC-032 | Implemented | slice 2 suites; SC-001, SC-006 |
| AC-004 to AC-007 | Implemented | slice 3 suites; SC-002, SC-005 |
| AC-008 to AC-010, AC-030 | Implemented | slice 5 suites; SC-002, SC-003 |
| AC-011 to AC-016 | Implemented | slices 4, 8, 9 suites; SC-001 |
| AC-017, AC-018, AC-029 | Implemented | slice 6 suites; SC-004 |
| AC-019, AC-020, AC-025 to AC-028 | Implemented | guards, Sandbox tests, disclosure and help tests (D-4, D-5) |
| AC-021, AC-022, AC-033 to AC-035 | Implemented | slice 8 suites, including real Git with hostile configuration; SC-007 |
| AC-023, AC-024 | Implemented (D-3 for the sail's place) | slice 9 suites; SC-008 |
| AC-036, AC-037 | Implemented | VC-25, VC-26; SC-001 |
| AC-038, AC-039 | Implemented | VC-27, VC-28, VC-32; SC-010 |
| AC-040 to AC-043 | Implemented | VC-29 to VC-32; SC-009, SC-004 |

| SC | Outcome | How it was established |
|---|---|---|
| SC-001 | Passed | Reported by the Product Owner, in parts at Checkpoints 1, 2, 4 and 5 |
| SC-002, SC-003, SC-005, SC-006 | Passed | Checkpoints 1 and 2 reported; the rest accepted on the Product Owner's statement at Checkpoint 3 |
| SC-004, SC-007 | Passed | Accepted on the Product Owner's statement (Checkpoints 3 and 7) |
| SC-008 | Passed | Reported by the Product Owner |
| SC-009 | Passed | Accepted on the Product Owner's statement |
| SC-010 | Passed | Reported by the Product Owner |

## 4. Limits of the verification

- **By-hand results rest on the Product Owner's reports**; the browser was not recorded. At Checkpoints 3 and 7 the projects' files showed none of the steps that change them: the results stand on the statement alone. The release of open documents is verified automatically (VC-11, VC-12, VC-31).
- No automated test drives a browser. Movements, focus and presses (the puff's start, the caret's second placement, the kite's flight, the actions button, the pin) are not covered by tests.
- The agent looked at parts in the system WebKit on test copies; not a flip in motion at the ground's edge, sunrise or sunset, or a narrow window.
- Working Tree Review was tested with Git 2.54.0 only.
- Local verification only: no release candidate was built or verified in a release environment.

## 5. Trackers

- **Registered here:** [`Q-021`](../../ISSUES.md) (the actions pill under the path chips), [`Q-022`](../../ISSUES.md) (the kite over objects in small windows).
- **Still open, touched by this Story:** `Q-020` (the way back's lettering contrast); `Q-014` (terminal latency assertion, failed once more under load); `Q-018` (CLI tests leave Studio processes, seen again). Other timing failures seen once are in `tests/status/FLAKY.md`.
- **No Known Behavior** decision was needed or changed.
- **Release Blockers:** `RB-001` and `RB-002` unchanged. This Story adds browser behavior that `RB-002`'s outstanding browser verification will have to cover.

## 6. Fundamental knowledge

Updated to verified current behavior:

| File | What changed |
|---|---|
| `README.md` | verification line, index rows, the version-control invariant's exception |
| `product/visual-world.md`, `technical/visual-world.md` | a Story v2/011 section each (redrawn objects, release, shortcuts, the planet and the way back, tree and kite, the `actions` button, the ground); superseded statements about the standing board, the monument, the planet's geometry and the single document window removed |
| `product/studio.md`, `technical/studio.md` | the ninth command, the read-only archive, Working Tree Review, Knowledge Search, pinned and detached windows with the request gate, shutdown of a running Git |
| `product/cli.md` | the help of `rdd studio`, process and write boundaries |
| `product/distribution.md`, `technical/distribution.md` | 205 entries and the disclosures; no candidate was built |
| `testing/test-infrastructure.md` | the new suites and helpers, the latest full run |
| `technical/workspace-architecture.md` | the new Studio modules |

The visual-world and Studio edits were drafted by two agents from the Story records and the code; browser appearance in them comes from the records and the code, not from a new look.

`AGENTS.md` was amended during the Story with the Product Owner's approval (section 6, version control) and is not changed at Reconcile.
