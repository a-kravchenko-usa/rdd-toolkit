# 004-make-methodology-great-again — Reconciliation

Reconciled 2026-12-21 on the Product Owner's request, in default mode, at `300df7e` with an uncommitted working tree. Full Tests was not repeated and no real agent was run.

**Result:** every requirement and acceptance criterion is **Implemented**. Nothing is Partial, Deferred or Dropped. The limits of the evidence are in section 4.

## 1. Entry gate

| Gate | Evidence |
|---|---|
| Specification (with amendment 1), Plan (with section 11), Tasks (with the iteration's revision) | Approved; quoted or dated in the [hub](./004-make-methodology-great-again.md) |
| Sandbox | `Skipped`, at planning and for the iteration ([notes](./02b-sandbox-notes.md)) |
| Implement | `Completed`; six of six parent slices checked; iteration 1 closed |
| Independent reviews | None required: no Show-Runner profile exists |
| Full Tests | 7,230 passed, 1 failed; the failure dispositioned by the Product Owner and its file passed on rerun ([log](./03-implementation-log.md#full-tests)) |

## 2. Audit

"TM" is `TEST_METHODOLOGY.md`, "Core" is `DEVELOPMENT_METHODOLOGY.md`, "log" is the [implementation log](./03-implementation-log.md).

### Requirements

| Requirements | Outcome | Slice | Evidence |
|---|---|---|---|
| FR-001, FR-002, FR-003 | Implemented | 1 | TM §5: the one table of points, *Parent Slice verification*; log, slice 1 read-through |
| FR-004, FR-005, FR-006, FR-007, FR-008, FR-009, FR-010 | Implemented | 1 | TM §5 *Full Tests*; Core §3 Stages 4 to 6; `rdd-implement`, `rdd-tasks`, `rdd-reconcile`. The old "not missing verification" sentence is gone from both Skill folders and the resources |
| FR-011, FR-012 | Implemented | 1 | TM §5 *Test classes* |
| FR-013 | Implemented | 2 | `tests/complex-tests.json` (32 files, approved as P-2 with its correction), `npm test -- --ordinary`; log, slice 2 |
| FR-014, FR-015, FR-016 | Implemented | 1, 2 | TM §5 *Release Tests*; `tests/README.md` |
| FR-017, FR-033, FR-034 | Implemented | 1, 5 | TM §5 *Commit Gate*, *Reuse of results*; log, slice 1 comparison with `300df7e` |
| FR-018, FR-019, FR-020, FR-021 | Implemented | 1 | Core §3 Stage 5 state table and items 2 to 5; `rdd-sandbox` |
| FR-022, FR-023, FR-024 | Implemented | 3 | [Verification record](./03-codex-verification.md): one run, obstruction reproduced, so no second run was due |
| FR-025 | Implemented | 3, 6 | `Q-028` stayed `Open` until the Product Owner settled it |
| FR-026 | Implemented | 1 | `PRODUCT_METHODOLOGY.md` PM-1; no availability term or restriction changed |
| FR-027 | Implemented | 1, 5, Reconcile | Log, slices 1 and 6 read-throughs; section 3 below |
| FR-028, FR-029 | Implemented | 4 | Methodology `3.0.0` frozen with the approved identities; ledger, rule sets and contract sets only gained lines |
| FR-030 | Implemented | 5, Reconcile | Sixteen public pages; validator 117 of 117; no digest refreshed |
| FR-031 | Implemented | 1, 2, 5, Full Tests | All three changed tests of `300df7e` and the Documentation validator passed in recorded runs |
| FR-032 | Implemented | All | This Story's one Full Tests run |
| FR-035, FR-036 | Implemented | 6 | TM §8.1 *Applicability* and *Before a mechanism exists*; `rdd-implement`, `rdd-fix`; log, slice 6 |
| FR-037, FR-038 | Implemented | 6 | TM *Stack independence* |

### Acceptance criteria

| Criteria | Outcome | Slice | Evidence |
|---|---|---|---|
| AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-008 | Implemented | 1 | TM §5, Core §3, Skills; log, slice 1 read-through of every case of specification section 11 |
| AC-009 | Implemented | 2 | 7,708 = 7,230 ordinary + 478 listed; no overlap, none missing. Checked when slice 2 closed; later tests are ordinary by default |
| AC-010, AC-011, AC-012, AC-013 | Implemented | 1 | As above; the push and commit texts differ only by the name and the reuse rule |
| AC-014, AC-015 | Implemented | 3 | Dated before the freeze; `Q-028` links the record and changed only on the settlement |
| AC-016 | Implemented | 1 | The availability guard passed in slice 5 and in Full Tests |
| AC-017 | Implemented | 1, 6, Reconcile | Read-throughs in the log; Fundamental and pages in section 3 |
| AC-018 | Implemented | 4 | Integrity checks and targeted runs; at Reconcile `verify --development-copy --include-templates` reports the two templates only, and the Skill folders are identical |
| AC-019 | Implemented | 4 | No historical fixture, earlier ledger entry or rule set changed |
| AC-020 | Implemented | 5, Reconcile | See the note below |
| AC-021, AC-022 | Implemented | All | Log: FR-031 report; slice times within their limits (slice 2 about 10 minutes, at the limit); one Full Tests run with its details |
| AC-023 | Implemented | 1, 5 | See the note below |
| AC-024 | Implemented | 4 | v2.4 keeps its name and `In Development`; no package version changed; no release step |
| AC-025, AC-026, AC-027, AC-028 | Implemented | 6 | Log, slice 6 read-through of each recorded stop |

**Note on AC-023.** The governing documents, Skills, resources and `tests/README.md` use "Onion" only as *Onion Testing*. The public pages `guides/testing` and `reference/glossary` still name "Onion verification" where they state what methodology `2.2.0`, which the Documentation describes, calls the commit check. PM-1 requires keeping the released state apart from the development state. The criterion's text names only historical records and the kept identifier as exceptions.

**Note on AC-020.** The impact check after the Fundamental update lists 40 pages with changed or missing sources. Twenty-five declare a Fundamental document changed here: nine were already edited in slice 5, and the other sixteen were searched for statements the changes made false; none was found, and none was edited. This is not the page-by-page re-verification that a digest refresh needs: the specification excludes a bulk one, and `Q-054` stays `Open`.

## 3. Fundamental Knowledge

| Document | What changed |
|---|---|
| `methodology/distributed-methodology.md` | `3.0.0`: provenance, rules, identities, acceptance, real-agent evidence and its limit, known gaps |
| `methodology/installed-methodology.md` | This repository carries the `3.0.0` text with a `2.4.0` manifest and 14 expected warnings. The former statement (a `2.3.0` manifest) was already out of date before this Story |
| `testing/test-infrastructure.md` | Test classes and the ordinary set; the latest Full Tests; the size baseline; quick-gate counts (133 files, 2,828 tests, listed at Reconcile); the commit check's new name |
| `product/agent-integrations.md` | `Q-028` settlement and its limit |
| `product/methodology-updates.md` | The update path to `3.0.0` |
| `product/distribution.md`, `project-initialization.md`, `project-validation.md` | The bundled version and its rule and contract sets |
| `technical/distribution.md`, `methodology-updates.md`, `project-initialization.md`, `project-validation.md`, `workspace-architecture.md` | The same, in the technical descriptions |
| `README.md` (index) | Reconciliation status and versions |

Outside Fundamental, `tests/README.md` had the same outdated quick-gate counts and was corrected.

**Product obligations.** PM-1: impact named at Specify, pages updated at Implement, impact check and validator repeated after the Fundamental update. PM-2 does not apply. **Constitution:** the `AGENTS.md` sentences are the text approved as P-1.

## 4. Limitations

- **No agent has run on the frozen `3.0.0`.** The one Codex run used the first candidate and reproduced `Q-028`; the correction was verified by reading the text.
- A Direct Fix in a project without a reporting mechanism loses its failed-attempt count if the session is interrupted before it reports.
- The Core's iteration text says Sandbox ends `Completed` and has no wording for a skipped one; this Story's own iteration closed on an explicit approval.
- Full Tests excluded the 32 complex infrastructure files. Those this Story affected ran at their slices; the whole `tools/distribution` suite was last run before the final form of its test configuration (log, slice 2).
- The Full Tests record stands as run, with one failure; only that failure's file was rerun.
- Verified on macOS only. No package candidate was built from the final tree, and no release readiness is claimed.
- The changes are uncommitted. A commit needs its own Commit Gate run.

## 5. Trackers

- **`Q-028`:** `Resolved` by the Product Owner's settlement, unchanged here.
- **`Q-033`:** stays `Open`; its evidence records that item 14 is delivered.
- **`Q-054`:** stays `Open`; its evidence records this Story's pages.
- **Unchanged and open:** `Q-016`, `Q-076` (they ship with `3.0.0`), `Q-010`, `Q-018`, `Q-031`, `Q-072`. **Known Behavior:** `Q-029`, `Q-071`.
- No new Issue was registered.
- **Release Blockers in v2.4:** none.
