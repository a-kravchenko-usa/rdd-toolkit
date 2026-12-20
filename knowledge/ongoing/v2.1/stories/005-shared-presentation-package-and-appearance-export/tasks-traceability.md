# Tasks record: traceability

Supporting record of [03-tasks.md](./03-tasks.md) (Story `v3/005`). Numbers are parent slices. `CP-*` are the [checkpoints after Implement](./03-tasks.md#checkpoints-after-implement). Where several slices appear, the last one holds the closing verification.

## 1. Functional requirements (67)

| Requirement | Delivered by | Verified by |
|---|---|---|
| FR-001 | 4 | 4 |
| FR-002 | 6, 10, 12, 13, 14, 15 | 23 |
| FR-003 | 5 (baseline), all moves | 23 (suites), 24 (manual) |
| FR-004 | 10, 12, 13 | 10 |
| FR-005 | 4, 8, 15 | 15, 23 |
| FR-006 | 4 | 4 |
| FR-007 | 7 | 7 |
| FR-008 | 7 | 7 |
| FR-009 | 7, 10 | 10, 22 |
| FR-010 | 2, 7 | 2, 7 |
| FR-011 | 7 | 7 |
| FR-012 | 11 | 11, 21 |
| FR-013 | 11 | 11, 21 |
| FR-014 | 10 | 10, 21 |
| FR-015 | 10 | 10, 20 |
| FR-016 | 11 | 11, 22 |
| FR-017 | 11 | 11, 21 |
| FR-018 | 10 | 10 |
| FR-019 | 11 | 11, 22 |
| FR-020 | 11 | 11, 19 |
| FR-021 | 19 | 19, 22 |
| FR-022 | 4 | 4 |
| FR-023 | 4 | 4 |
| FR-024 | 4, 11 | 11, 22 |
| FR-025 | 4 | 4 |
| FR-026 | 4 | 4 |
| FR-027 | 4 | 4 |
| FR-028 | 4 | 4, 23 |
| FR-029 | 12 | 12, 21 |
| FR-030 | 12, 17 | 17 |
| FR-031 | 6, 9 | 6, 9 |
| FR-032 | 6, 10, 12, 13, 14 | 22 |
| FR-033 | 6, 11, 12, 18 | 12, 22 |
| FR-034 | 6, 11, 13 | 11, 13 |
| FR-035 | all package slices | 22 |
| FR-036 | 12 | 12 |
| FR-037 | 13 | 13 |
| FR-038 | 13 | 13 |
| FR-039 | 3, 13 | 3, 13 |
| FR-040 | 14 | 14, 22 |
| FR-041 | 15 | 15, 22 |
| FR-042 | 4 to 15 | 22 |
| FR-043 | 10, 12, 13, 14, 15 | 22, 23 |
| FR-044 | 15, 22 | 22 |
| FR-045 | 17, 20 | 20 |
| FR-046 | 16, 20 | 16, 20; resolution proposed at CP-R |
| FR-047 | 11, 23 | 23 |
| FR-048 | 8 | 8 |
| FR-049 | 8, 14, 15, 23 | 9, 15, 23, 24 |
| FR-050 | 8, 9 | 9, 24; ordered use at CP-I, CP-F |
| FR-051 | 9 | 9, 24, CP-I, CP-F, CP-H |
| FR-052 | 9 | 9, 24 |
| FR-053 | 9 | 9; operated at CP-I, CP-P, CP-F |
| FR-054 | 1 (starting inventory), 2, 3, 4, 15, 23 | 23 (inventory delta, TD-1) |
| FR-055 | 6, 21 | 21 |
| FR-056 | 2, 7, 13, 14 | 21, 24 |
| FR-057 | 1 | 1 |
| FR-058 | path repairs in 6, 10, 12, 13, 15; page text in 16, 17 | every gate (validator), 24; completed at CP-R |
| FR-059 | 1, 4, 23 | 23 |
| FR-060 | 24 (step 1) | CP-I, CP-P, CP-F, CP-H (steps 2 to 5) |
| FR-061 | 5, 9 to 22 | 22, 24 |
| FR-062 | 18, 19, 20 | 20, CP-H |
| FR-063 | 19 | 19 |
| FR-064 | 18 | 18, 21 |
| FR-065 | 19 | 19, 22 |
| FR-066 | 11, 12, 18 | 22 |
| FR-067 | 9, 20, 24 | 24, CP-H |

## 2. Acceptance criteria (68)

| Criterion | Slice or checkpoint | Evidence |
|---|---|---|
| AC-001 | 4 | Workspace and dependency guards |
| AC-002 | 23 | One-implementation and public-entry guards, begun in 6 |
| AC-003 | 23, 24 | Existing suites; the Product Owner's comparison (manual, 24) |
| AC-004 | 10 | Controller-import guard |
| AC-005 | 23 | Built-output closure per entry |
| AC-006 | 7 | Rule fixtures, Node without DOM |
| AC-007 | 10 | Reason-class and invalid-snapshot drawing tests |
| AC-008 | 2, 7 | Derivation fixtures; derivation-equals-Studio guard |
| AC-009 | 7 | Equal static markup |
| AC-010 | 11 | Public-interface tests |
| AC-011 | 11 | Navigation-disallowed test |
| AC-012 | 11 | Observation tests |
| AC-013 | 10 | Handler present and absent tests |
| AC-014 | 10 | Entries-list tests |
| AC-015 | 11 | Planted-failure test |
| AC-016 | 11 | One test per snapshot pair |
| AC-017 | 10 | Ongoing objects from a snapshot alone |
| AC-018 | 11 | Injected clock and environment tests |
| AC-019 | 19 | Pause, resume and at-rest tests; BC-10 |
| AC-020 | 4 | Self-containment and single-implementation guard |
| AC-021 | 4 | `referenceValues` coverage and equality |
| AC-022 | 11 | Visibility renewal and no-transition guard |
| AC-023 | 4 | Palette equality tests |
| AC-024 | 4 | `verification/palette-coverage.md` and equality tests |
| AC-025 | 4 | Size record and `toString()` limit |
| AC-026 | 12 | Frames with consumer bodies |
| AC-027 | 12, 17 | Controlled props (12); keyboard and single pointer, BC-02, SC-002 (17) |
| AC-028 | 6, 9 | Node import and static render; BC-12 |
| AC-029 | 22 | Stylesheet selector guard over all entries, begun in 4 |
| AC-030 | 12 | Contained-positioning tests |
| AC-031 | 13 | Listener and focus-return tests; BC-05, BC-06 |
| AC-032 | 22 | Source and built-output guards; existing CSP test |
| AC-033 | 12 | Arrangement-rule fixtures and guard |
| AC-034 | 13 | Board fixtures and guard |
| AC-035 | 13 | Letter fixtures and guard |
| AC-036 | 3, 13 | Compose equivalence and closure guard (3); page guard (13) |
| AC-037 | 14 | Preview fixtures, BC-09; SC-006 in 22 |
| AC-038 | 15 | Edit refusals and guard; SC-006 in 22 |
| AC-039 | 22 | Isolation guard with planted samples; SC-005 |
| AC-040 | 22 | Marker and identifier scans on built entries |
| AC-041 | 20 | Names, roles, states and computed contrast |
| AC-042 | 16, 20 | Way-back contrast (16); audit record (20); Sandbox approval in notes §7 |
| AC-043 | 23 | Contract-equals-exports test |
| AC-044 | 8 | IT-R14 |
| AC-045 | 8 | GT-R4 and packed fixture |
| AC-046 | 8, 9 | IT-R10, IT-R12 and the carried-release case; ordered use at CP-I |
| AC-047 | 9 | IT-R12, IT-R13; rechecked at 24, CP-I, CP-H |
| AC-048 | 9 | IT-R13 |
| AC-049 | 9 | IT-R15; operated at CP-I, CP-F |
| AC-050 | 1, 2, 3, 4, 23 | Starting inventory (1); delta lines with reasons (2, 3, 4); assembly verification and delta equal to the actual difference (23) |
| AC-051 | 23 | Installed Studio checks without a browser |
| AC-052 | 21 | Sandbox case import guard and tests |
| AC-053 | 21, 24 | Fixture-class usage check |
| AC-054 | 1 | Implementation log |
| AC-055 | path repairs and validator in Implement (24); completed at CP-R | Impact check, `verify-page` records, validator |
| AC-056 | 23 | `verification/sizes.md` |
| AC-057 | 22 | Node and browser equality, hostile text, privacy scan |
| AC-058 | 9, 24 | Compatibility records, first and final |
| AC-059 | 24 (step 1); CP-I, CP-P, CP-F, CP-H | Delivery-chain record |
| AC-060 | 22 | Full browser suite, both engines; rerun in 24 |
| AC-061 | 20, 24 | `verification/accessibility.md`; by-hand record |
| AC-062 | 20 | Allocation review; rechecked at CP-H |
| AC-063 | 19 | BC-04 and Studio's unchanged input tests |
| AC-064 | 18 | Component tests and BC-03 |
| AC-065 | 19 | Scheduler test and BC-11 |
| AC-066 | 22 | SC-004 |
| AC-067 | 24, CP-H | Handover records; Landing `git status` |
| AC-068 | 9, 15, 23, 24 | Offline install (9, 24), closure and one instance (15), product inventory and payload record (23) |

## 3. Non-functional requirements

| Requirement | Slices |
|---|---|
| NFR-001 Determinism | 2, 3, 4, 7, 12, 13; closed in 22 (AC-057) |
| NFR-002 Security and isolation | 14, 15, 22 |
| NFR-003 Privacy | 8, 22 |
| NFR-004 Performance | 1 (baseline), 15, 23 |
| NFR-005 Appearance size | 4, 23 |
| NFR-006 Accessibility | 16, 20, 23 |
| NFR-007 Compatibility | 6, 9, 22, 23 |
| NFR-008 Maintainability | 6, 21 |
| NFR-009 Licensing | 8, 23 |

## 4. Planned scenarios and browser checks

| ID | Slice that first runs it | Rerun |
|---|---|---|
| SC-001 Contained consumer journey | 21 | 22, 24 |
| SC-002 Studio journey | 17 | 22, 24 |
| SC-003 Snapshot transitions and release sequence | 21 | 22, 24 |
| SC-004 Time, motion, visibility, small containers | 22 | 24 |
| SC-005 Runtime isolation and failure containment | 22 | 24 |
| SC-006 Preview and Source security boundary | 22 | 24 |
| BC-01 Layout equivalence | 5 (baseline), 6 | 10, 11, 12, 14, 15, 18 |
| BC-02 Window controls | 17 | 22, 24 |
| BC-03 Carousel controls | 18 | 22, 24 |
| BC-04 Touch | 19 | 22, 24 |
| BC-05 Keyboard scoping | 11 | 13, 22, 24 |
| BC-06 Focus | 13 | 20, 22, 24 |
| BC-07 ARIA snapshots | 20 | 22, 24 |
| BC-08 Computed contrast | 16 | 20, 22, 24 |
| BC-09 Preview computed styles | 14 | 22, 24 |
| BC-10 Reduced motion | 19 | 22, 24 |
| BC-11 Hidden page | 19 | 22, 24 |
| BC-12 Pre-render then mount | 9 | 22, 24 |

## 5. Sandbox S1 decisions

The values are those of [02b-sandbox-notes.md §2](./02b-sandbox-notes.md#2-approved-design); they are not restated.

| Approved decision | Notes | Slice | Implementation evidence required |
|---|---|---|---|
| Way-back faces, ink, rim and drop, both themes | §2.1 | 16 | Rendered values in Studio and a consumer page |
| "BACK" at opacity 1; hover at 0.05; 3 px nudge unchanged | §2.1 | 16 | Contrast test including the hovered state |
| At least 4.5:1 at every hour and season, twilight included | §2.1, §3 | 16 | Contrast test and BC-08 |
| Four-arrow key on floating windows | §2.2 | 17 | Present on pinned, unpinned and Working Tree Review windows |
| Four-arrow key on the cloud, open and wrapped; wrapped is move-only | §2.2 | 17 | Component tests and BC-02 |
| Pad contents, 24 px step, pad stays where it opened, limit messages | §2.2 | 17 | Unit and component tests |
| Far edge first, then near edge, when growing | §2.2 | 17 | Unit test with a window against the right edge |
| Arrows move, Shift + arrows resize, Escape or Done restores focus to the key | §2.2 | 17 | Component tests, BC-02, SC-002 |
| Results within the existing clamping; dragging unchanged | §2.2 | 17 | Unit tests; existing drag tests unmodified |
| Carousel chips, place, one entry per press, journey words, dimmed dead ends | §2.3 | 18 | Component tests and BC-03 |
| Carousel off by default; Studio renders nothing of it | §2.3 | 18 | Option-off test and a Studio markup assertion |
| Studio's SC 2.5.7 limitation preserved as recorded | §2.3 | 18, 20 | Audit record |
| Layout against the measured region, clipped by it | §2.4 | 11, 12 | Contained-layout tests; SC-001, SC-004 |
| Picture scaled below 640 px only; chrome unscaled; Studio unaffected | §2.4 | 18 | Tests on both sides of 640 px and in viewport mode |
| Way back 58 px up when narrower than 900 px with chips; otherwise 72 px | §2.4, §7 | 18 | All four combinations asserted; measured in both engines |
| Reuse of the package-ready candidate modules | §5 | 16, 17, 18; removed from the case in 21 | One-implementation guard |

## 6. Obligations

| Obligation | Where it is carried out | Where it is confirmed |
|---|---|---|
| PM-1 declared source paths stay valid | Same slice as each move (rule R-4) | Every gate's validator run; 24 |
| PM-1 user-visible statements (window movement, way back) | 16, 17 | 24; CP-R |
| PM-1 impact check and page re-verification after Fundamental | Not in Implement | CP-R |
| PM-2 tool support and gating | 8, 9 | 9, 24 |
| PM-2 ordered releases, separate internal and public decisions | Not in Implement | CP-I, CP-P, CP-F |
| Architecture: one implementation, package boundaries | 2, 3, 4, 6, 7, 10, 12 to 15 | 23 |
| Isolation: no machine capability in browser entries | 4 onward | 22 |
| Compatibility: manifest version 1 and Landing's actual gates | 9 | 9, 24, CP-H |
| Provenance: `studioBuiltFrom` | 9 | 24, CP-I, CP-F, CP-H |
| Accessibility | 16 to 20 | 20, 22, 24 |
| Distribution integrity, including TD-1's inventory delta | 1, 2, 3, 4, 15 | 23 |
| Constitution: version-control independence, local-first, Sandbox isolation | All slices | 22, 23 |
| Registries: `Q-020`; audit gaps; `--chip-hover` observation | 10, 16, 20 | CP-R |
| Cross-repository records, A-1 to A-13 | 9, 20, 24 | CP-H |
