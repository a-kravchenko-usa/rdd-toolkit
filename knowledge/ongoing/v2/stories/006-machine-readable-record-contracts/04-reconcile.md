# 006-machine-readable-record-contracts — Reconciliation

Reconciled 2026-12-15, on the Product Owner's acceptance of the completed implementation and verification results and under approved Plan revision 4 and Tasks revision 3. No test was rerun for this reconciliation: every result cited is the one recorded in [03-implementation-log.md](./03-implementation-log.md) and `tests/status/TEST-STATUS.md`. Nothing was committed, pushed or published.

## 1. Entry gate

| Gate | Evidence |
|---|---|
| Specification approved | revision 1 (2026-12-10), with Amendment A-1 (FR-030, AC-034, accepted by the Product Owner 2026-12-10); hub `Specify` is `Completed` |
| Plan approved | revision 4 (2026-12-14, R4-1 to R4-6) |
| Sandbox | `Skipped` by the Product Owner (2026-12-10, no interactive UI) |
| Tasks approved | revision 3 (2026-12-14) |
| Implement `Completed`, no iteration open | 5 of 5 parent slices checked (`03-tasks.md`); the Product Owner accepted the completed implementation and verification results |
| Independent Show-Runner review | none applies: no user-facing surface and no Show-Runner profile exists (`03-tasks.md`, every slice) |
| Product Methodology obligations | none: `PRODUCT_METHODOLOGY.md` holds only its heading |

## 2. Requirement audit

**Scenarios.** The Story has no `SC-*` (0 E2E scenarios by the approved Test Pyramid decision, plan §7.1); behavior is verified by the checks VC-01 to VC-15. Nothing in this section claims a scenario was executed.

**Evidence base.** Slices 1 to 4 were verified by their own gates (logged 2026-12-10); their whole-gate results were then **not clean for two reasons that no longer exist**: the two failures of the `Q-017` guard (since resolved by a Direct Fix, 2026-12-11, and passing in every later run) and, for slice 1 only, the `tools/distribution` suite not starting (passed in full from slice 2 on). Slice 5's final full gate, **4,712 executed, 4,712 passed, 0 failed** (2026-12-15, source tree, `RDD_DEVELOPMENT_COPY_ROOT` naming the repository so that the development-copy checks ran), re-ran every check of the earlier slices in the same state as the code that is now reconciled. It is therefore the single verification record of the final state; the earlier gates are history.

All outcomes below use the audit vocabulary. **Implemented** = delivered as approved and verified by the named checks in that final run.

### Functional requirements (30)

| FR | Subject | Slice | Checks | Outcome |
|---|---|---|---|---|
| FR-001 to FR-006, FR-030 | The canonical section (defined once, in the development copy and the `2.2.0` resource); the Skill references; the registry table defined once; the Release Blocker statuses; no Story `Status:` line written by `rdd-reconcile`; the writer rules; the agent self-validation rule (A-1) | 4 (resource form in 5) | VC-11 (development copy, then the distributed `2.2.0` copy), VC-15 | Implemented |
| FR-007 to FR-010 | The anchors; the state-cell grammar; the term sets; registry identifiers | 1 | VC-01, VC-02, VC-13 | Implemented |
| FR-011 | Every contracted value reads as a value or as exactly one of the four non-value kinds, never a throw | 1, 2 | VC-03, VC-04 | Implemented |
| FR-012 to FR-015, FR-017 | The Story hub stages; the version hub fields; the registry counts; the task-list progress; the version Stories table | 1 (FR-017 also 3) | VC-03, VC-04, VC-07 | Implemented |
| FR-016 | The Story 000 closure, read by its own existing template | 1, 2 | VC-03, VC-05 | Implemented |
| FR-018 | Exact version selection of the contract set; no nearest or highest | 1, 2 (final check 5) | VC-05, VC-12 | Implemented |
| FR-019 | A pure, deterministic reader | 1, 2 | VC-04, VC-05, VC-13 | Implemented |
| FR-020 | A bounded reading of the contracted documents only, inside the project, never through a link | 2 | VC-05, VC-06 | Implemented |
| FR-021 to FR-025 | `rdd validate`: warnings only, never an error or an exit-code change; no finding for a version without a contract set or for an absent document; wording without cell text; fault containment | 3 | VC-07 to VC-10, the help golden | Implemented |
| FR-026 | `2.2.0` frozen under the existing versioning rules (resource set, manifest, ledger entry, rule set) | 5 | VC-11 distributed, VC-14, the pins | Implemented |
| FR-027 | The resources, identities, ledger entries and rule sets of `2.0.0` and `2.1.0` unchanged; the Migration Story's files not edited | 4, 5 | VC-14, VC-15 | Implemented |
| FR-028 | `2.2.0` reaches a project only through `rdd update`, by its existing report and confirmation | 5 | VC-12 (SC-006) | Implemented |
| FR-029 | No change to an existing record, Story hub, registry or other Knowledge document by this Story's code; no new command, dependency or infrastructure | 2, 3, 4, 5 | VC-05, VC-08, VC-14, the guards; `package.json` dependency diff empty | Implemented |

### Acceptance criteria (34)

| AC | Slice | Checks | Outcome |
|---|---|---|---|
| AC-001, AC-002 | 4, 5 | VC-11 in both forms; the `2.2.0` resource is a byte copy of the development copy | Implemented (read as **PI-1**, approved: the lifecycle definitions of the terms stay; only contract definitions and writing instructions are centralized) |
| AC-003 to AC-006, AC-034 | 4 | VC-11, VC-15 | Implemented |
| AC-007 to AC-016 | 1 (AC-011 to AC-016 also 2 where files are read) | VC-01 to VC-04 | Implemented |
| AC-017 | 1, 3 | VC-03, VC-07 | Implemented |
| AC-018, AC-019 | 1, 2 | VC-04, VC-05, VC-13 | Implemented |
| AC-020, AC-031 | 2 | VC-05, VC-06 | Implemented |
| AC-021, AC-022, AC-024, AC-025, AC-030 | 3 | VC-07 to VC-10 | Implemented |
| AC-023 | 3 | VC-08 | Implemented (read as **PI-2**, approved: the same project on the same Toolkit with the layer enabled and disabled, because bundling `2.2.0` itself adds `version-not-bundled` notices for `2.1.0` projects) |
| AC-026, AC-028 | 5 | VC-11 distributed, VC-12 (SC-006), VC-14 | Implemented |
| AC-027 | 4, 5 | VC-14, VC-15 | Implemented: the `2.0.0` and `2.1.0` resources, ledger entries, rule sets, location records and fixtures are byte-unchanged (no removed line in the ledger, the rule sets or the accepted pins); the files of `v2/001` that differ in the working tree are the ones its own log records for correction package 3, none edited by this Story |
| AC-029 | 2, 3, 4, 5 | VC-13, VC-14 | Implemented |
| AC-032, AC-033 | 1, 2, 3, 4, 5 | VC-13 (no new dependency, sidecar or infrastructure), VC-14, VC-15 (the direction record still shows D8 revised and D11 verbatim) | Implemented |

### Business rules, non-functional requirements and edge cases

BR-001 to BR-012 and NFR-001 to NFR-008 are covered by the slices and checks of the plan's coverage table and hold in the final run (informational layer only; no exposure beyond the existing port; 1 MiB bound; deterministic, pure, dependency-free reader; proportionate verification). EC-001 to EC-011, EC-013 and EC-015 are exercised by VC-01 to VC-06. **EC-012 (a document edited during a read: no lock, no retry) and EC-014 (Studio: nothing changes) are stated limits with no code**, as the plan decided; EC-014 is held by the Studio boundary guard (nothing under `apps/studio/src` references the reader through this Story).

## 3. Changes from the approved text, each approved

| Item | Decision |
|---|---|
| Amendment A-1: agent self-validation (FR-030, AC-034, one sentence in each of the Skills that write records) | Product Owner, 2026-12-10 |
| Slice 1: verified under two stated limitations (`Q-017` and `tools/distribution` not starting) | Product Owner D-3, 2026-12-10; both limitations are now closed (see §2 evidence base) |
| Inventory change for slice 1 (option A) and D-4, D-5 of slice 2 | Product Owner, 2026-12-10 |
| Final closing-statement wording and the one-sentence correction of `rdd validate --help` | Product Owner, gate 3.2, 2026-12-10 |
| The canonical text and its two refinements | Product Owner, gate 4.1, 2026-12-10 |
| PD-1 revised twice (in place and without a worktree; slice 5 trigger = correction package 3) | Product Owner, 2026-12-10 and 2026-12-14 |
| Identities `b0219975…307e` (ledger) and `6260c50b…1eb1` (rule set), the resource-by-resource list | Product Owner, gate 5.3 |
| DC-7 substitution (the original listing digest `29b43a40…e62e` could not be recomputed because its method was never recorded) | Product Owner, with conditions that held (historical fingerprints unchanged, integrity checks pass). **The original digest is not described as independently reproduced.** |
| The registered assertion changes of slice 5 (register items 1 to 10, and the corrections of the failed attempts, all in the log), and a corrective cycle after each stop of the circuit breaker | Product Owner authorized each corrective cycle; the register (items 1 to 10) and the circuit-breaker history are in the implementation log |

No assertion was deleted, skipped or weakened: each change was forced by the approved decision to bundle `2.2.0` (a literal naming the bundled version, a premise that the bundled methodology has no record contract set, or a check that must now also run over the distributed copy) and is justified in the log.

## 4. Verification and limitations

**Verified (deterministic, on the source tree, macOS, Node 24.22.2):** the final full `npm test` (4,712 of 4,712) after `npm run build`, typecheck and lint, all exit 0; PD3-1 passed (the byte-identity test, its body unchanged: red at 5.1, green at 5.2, green in the full gate); the distributed DC-6 and VC-11; VC-12 (SC-006); a rehearsal tarball that passed `verify` and held an identical record-format block (9,436 characters) in its packaged methodology and procedure.

**Failure history, classified (`TEST_METHODOLOGY.md` §6):** the first full run after the freeze failed 27 of 4,712: 26 out-of-date premises (corrected in test code) and 1 load-dependent echo-latency miss (`Q-014`, 66.97 ms against 50 ms). A first correction put the switch at the shared helpers, which cannot reach direct calls; the 2-strike circuit breaker stopped the slice twice, and the Product Owner authorized a corrective cycle each time. The final run passed, including the `Q-014` test; that single pass is not a decision on `Q-014`.

**Not verified, and not claimed:**
- Real agents: no real agent has written a record under the `2.2.0` instructions or run the self-validation rule; the migration Skill and procedure that `2.2.0` ships have **unfinished real-agent acceptance**; the deterministic checks of correction package 3 verify text only.
- No installed candidate bundling `2.2.0` was built or run; the rehearsal tarball has no evidential status.
- Local verification only: nothing here is release-environment verification, and no public release readiness is claimed.

## 5. The six Reconcile obligations (Tasks revision 3, plan §6.1.3 and §9)

1. **What is bundled, truthfully.** [distributed-methodology.md](../../../../fundamental/methodology/distributed-methodology.md) and [product/distribution.md](../../../../fundamental/product/distribution.md) state that the bundled methodology is `2.2.0` (17 resources), its provenance and identity, and that the `2.0.0` and `2.1.0` entries, rule sets and location records are unchanged. The unchanged state was checked at the end of slice 5 (no removed line in the ledger, the rule sets or the two accepted pins; the accepted update-location identity `b01c5dbe…f496` unchanged) and again at this Reconcile by reading the tracked files.
2. **What is not accepted.** The same files record the unfinished real-agent acceptance of the migration Skill and procedure, F-6 open (`Q-024`, `RB-005`, public distribution), N-3 unresolved and shipped as it stands, that package 3's deterministic checks verify text and are not security acceptance, and that no `2.1.0`-bound result is evidence for `2.2.0`. No migration acceptance is stated as met.
3. **The Migration Story's requirements preserved.** The `2.1.0`-named requirements of Story `v2/001` (for example its AC-003 and AC-044) are stated as preserved by that Story, neither met nor waived; no file of `v2/001` was edited here.
4. **The invariant recorded.** Fundamental states the shipped-procedure invariant (the block in the shipped §7.10 equals the one in the shipped procedure) as holding for `2.2.0`, with the test that asserts it and its observation in the packed tarball.
5. **The registries.** Evidence pointers added to `Q-023`, `RB-003`, `Q-024` and `RB-005`; **no status changed**. The stale summary of `Q-023` (which said slice 5 "waits for" package 3) was brought up to date and now says the freeze is implemented but not verified as changed. `RB-003` and `RB-005` settle only when the Product Owner considers the work verified.
6. **The other planned statements** (plan §9) were reconciled: see §6.

## 6. Fundamental knowledge updated

| File | Change |
|---|---|
| `methodology/distributed-methodology.md` | version `2.2.0`, 17 resources, 13 Skills; provenance of `2.1.0` and `2.2.0`; ledger, three rule sets and their pins; accepted location sets; the record contract data and canonical text; the invariant; acceptance of `2.2.0`; the truthful limitations (obligations 1 to 4) |
| `methodology/installed-methodology.md` | the Skill inventory gains `rdd-migrate`; the distributed/development equality now concerns `2.2.0` and thirteen Skills |
| `product/project-validation.md` | structure plus the informational record layer: the four codes, when it runs, what it reads, bounds, fault containment, the second statement, limits; rule sets for three versions |
| `technical/project-validation.md` | the record modules, the engine step, the request seam, the guards, the bundled-version consequence for tests |
| `product/methodology-updates.md` | the path from `2.1.0` and `2.0.0` to `2.2.0` as verified |
| `product/distribution.md`, `technical/distribution.md` | the bundled version and what is not claimed; the rehearsal pack; the reconciled tests |
| `technical/workspace-architecture.md`, `technical/project-initialization.md`, `product/project-initialization.md` | the record reader's place; the port reused without a new operation; the manifest example shows `2.2.0` |
| `product/studio.md`, `product/visual-world.md`, `technical/visual-world.md` | "unfrozen `2.2.0`" statements corrected: frozen and bundled, not yet verified on an installed candidate |
| `testing/test-infrastructure.md` | the latest full run, the record-contract suites, the historical `2.1.0` fixture |
| `README.md` | index rows and the verification note |

Not promoted: the abandoned alternatives (the micromark/mdast stack, a worktree), the circuit-breaker history and the failed attempts (they stay in Ongoing), and anything about a candidate or a release.

## 7. Registries

| ID | Status after this Reconcile | Note |
|---|---|---|
| `Q-023` | Open (unchanged) | summary updated; evidence pointer added. Not resolved: no installed candidate with `2.2.0` exists |
| `RB-003` | Open (unchanged) | evidence pointer added |
| `Q-024` | Open (unchanged) | evidence pointer added; F-6 stays a mandatory security verification failure |
| `RB-005` | Open (unchanged) | evidence pointer added; scope public distribution |
| `Q-014` | Open (deferred, unchanged) | recurrence recorded in the evidence cell (66.97 ms against 50 ms in the first full run after the freeze; passed in the second); the test and its bound were not touched; the Product Owner's deferral stands |
| `Q-016` | Open (unchanged) | the Core gap this Story identified; not investigated here |
| `Q-017` | Resolved (unchanged) | was this Story's accepted limitation; closed on 2026-12-11 |
| `Q-012`, `Q-018` | Open (unchanged) | cited only |
| `RB-004` | Open (unchanged) | belongs to Story `v2/012` |

No Issue or Release Blocker was registered, resolved, withdrawn or re-designated here. The outstanding migration acceptance obligations are untouched. **Remaining release blockers of version v2:** `RB-003`, `RB-004` and `RB-005`, all `Open` (`RB-001` is Resolved and `RB-002` Withdrawn, by the Product Owner on 2026-12-14); this Story's closure releases nothing and settles none of them.

## 8. Closure

Reconcile: `Completed` on this record. Story v2/012 was not started.
