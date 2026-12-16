# 013-automatic-initial-version-registration — Reconciliation

Reconciled 2026-12-15, after the Product Owner accepted the completed Implementation and its verification results. Version `v2` is `In Development`. **This closes the Story. It does not establish release readiness, and no release candidate was built.**

## 1. Outcome

`rdd init` registers version `v1` as `In Development` in a new empty project, and in no other project. Delivered in two slices as approved, with the Product Owner's decision A-1 and one test-fixture correction approved during Implement. Methodology `2.2.0` and its resources are unchanged. Migration and Adopt behavior are unchanged.

## 2. Audit

Evidence files: **C** `packages/core/test/initial-version.test.ts` (123 tests), **L** `apps/cli/test/init-initial-version.test.ts` (13 tests), **S** `apps/studio/test/commands-initial-version.test.ts` (1 test). The latest recorded result of each of the 137 tests is `passed` in `tests/status/TEST-STATUS.md`. The executions behind them are listed in section 4.

### Functional requirements

| ID | Outcome | Slice | Evidence |
|---|---|---|---|
| FR-001 | Implemented | 1, 2 | C: new-empty cases and the differential table; L: SC-001. Eligibility includes the approved PD-5 reading of `knowledge/` |
| FR-002 | Implemented | 1, 2 | C and L: hidden-entries cases, with the pre-existing entries compared unchanged |
| FR-003 | Implemented | 1 | C: each knowledge area unlistable; unreadable `v1` |
| FR-004 | Implemented | 1, 2 | C and L: exact members of `v1/` and empty `stories/` |
| FR-005 | Implemented | 1, 2 | C: exact text for two days; L: hub form from the built command. The day is read once, when the command builds its request |
| FR-006 | Implemented | 1, 2 | C: `readProjectRecords` with no record issue; L: `rdd validate` with 0 errors and 0 warnings |
| FR-007 | Implemented | 1, 2 | C: manifest equal to a run without the option; L: validate after edit and deletion, update preview and confirmed update |
| FR-008 | Implemented | 1, 2 | C: completion from each state and a failure at every seed step, resumed on a later day; L: real signals |
| FR-009 | Implemented (as corrected by A-1) | 1, 2 | C: SC-005 table and the refusal of each incomplete state; L: SC-004 |
| FR-010 | Implemented | 1, 2 | C: rerun after editing `v1` and after deleting `knowledge/ongoing/`; L: rerun on the initialized project |
| FR-011 | Implemented | 1, 2 | C: refused runs change nothing; L: the interruption report lists the created `v1` entries. A failed run reports through the same shared code; no assertion reads the `v1` lines of a failure message specifically |
| FR-012 | Implemented | 2 | L: both output lines in unit and process tests |
| FR-013 | Implemented | 2 | Help golden in `apps/cli/test/init.test.ts`; `README.md`, "Starting a new project", read at Reconcile |
| FR-014 | Implemented (as corrected by A-1) | 1 | C: eleven kinds of project, real run and preview, equal to the same run without the option in result and tree |
| FR-015 | Implemented | 2 | Diff: no adopt, update or validation production source changed, and no change to the preparation procedure. C: the `rdd-preparation/` row |
| FR-016 | Implemented | 2 | Diff: no Skill changed. C: records reading of the result equals an initial registration |
| FR-017 | Implemented | 1, 2 | Diff: no file under `packages/methodology/` changed |

### Non-functional requirements

| ID | Outcome | Evidence |
|---|---|---|
| NFR-1 | Implemented | C: injected failures and the SC-006 interleavings; existing hard-link publication unchanged. Bounded by AC-009 |
| NFR-2 | Changed (approved at Plan) | The specification names one listing of each FR-001 directory and of an existing `v1`. The approved Plan §1.3 also lists `v1/stories/`, which is needed to know that it is empty. C: access-bound tests pin exactly that set |
| NFR-3 | Implemented | Existing Core guards pass (no clock, process, network or version-control access); C: no access to `.git` |

### Acceptance criteria

| ID | Outcome | Evidence |
|---|---|---|
| AC-001, AC-002 | Implemented | L: SC-001, without and with `--agent claude-code`; C |
| AC-003 (as clarified) | Implemented | L and C: hidden-entries cases |
| AC-004 (as corrected by A-1) | Implemented | C: SC-002 differential table |
| AC-005 | Implemented | C: the `knowledge/fundamental/` row |
| AC-006 (as corrected by A-1) | Implemented | C: SC-005 table and incomplete-state refusals; L: SC-004 |
| AC-007 | Implemented | C: unlistable areas, unreadable `v1` |
| AC-008 | Implemented | C: SC-003 steps 1 to 3; L: SC-003 step 4 |
| AC-009 (with its stated boundaries) | Implemented | C: SC-003 and SC-006. The four exclusions (a) to (d) are not guaranteed and are recorded in Fundamental |
| AC-010 | Implemented | C and L: reruns change no byte |
| AC-011 | Implemented | C: refused run; L: interrupted run lists its `v1` entries. For a failed run, see the note at FR-011 |
| AC-012 | Implemented | L: dry run leaves the directory empty; success report |
| AC-013 | Implemented | L: manifest, validate and update checks |
| AC-014 | Implemented | S, against a real Studio instance with the fixture agent. Server behavior: the page was not exercised in a browser |
| AC-015 | Implemented | C: a project holding `rdd-preparation/` gets the same result as before. The preparation procedure itself was not executed end to end |
| AC-016 | Implemented | Full run and the corrective C-10 rerun. One Validate test needed the approved fixture change; no assertion changed |
| AC-017 | Implemented | Diff check recorded in the implementation log and repeated at Reconcile |
| AC-018 | Implemented | Help golden; README read at Reconcile |

### Scenarios

| ID | Outcome | Evidence |
|---|---|---|
| SC-001 | Implemented | L |
| SC-002 | Implemented | C |
| SC-003 | Implemented | C (steps 1 to 3), L (step 4) |
| SC-004 | Implemented | L; C |
| SC-005 | Implemented | C |
| SC-006 | Implemented | C. A foreign `v1.md` that appears between examination and classification is refused by classification before any write; a foreign `v1/` without one fails at its `mkdir` |

No item is Partial, Deferred or Dropped.

## 3. Approved decisions and deviations

- **OQ-1** conservative eligibility; always `v1`; no new flag (Specify approval).
- **A-1, option (a)**: a half-written `v1` in a project that is no longer empty refuses the run. FR-009, FR-014 and an Edge Cases row corrected, with consequential wording in FR-007, AC-004 and AC-006; AC-009 states its safety boundaries (Tasks invocation).
- **PD-1 to PD-5** and test and fixture groups A to D (Tasks invocation).
- **Approved during Implement:** the fixture correction in the C-10 test of `validate-process.test.ts`, a group E file the Plan's inventory had missed. One removal of the seeded `v1` in that test's setup; no assertion changed.
- **Accepted by the Product Owner:** the type-only narrowing in `entry-examination.ts`, a file the Plan's change table did not list, and the two counts derived from the approved 205-to-206 change (Core component 45 to 46, runtime closure 145 to 146).

## 4. Verification

macOS, Node.js 24.22.2, commit `3500241` with uncommitted work. Detail and failed attempts: [implementation log](./03-implementation-log.md). **No test was run at Reconcile**, at the Product Owner's direction.

| Execution | Tree | Result |
|---|---|---|
| Slice 1 gate: Core workspace (after one failed attempt at 1099 of 1101, both failures defects of the new test file) | `dirty:862c59d1d28a` | 1102 of 1102 |
| Slice 1 gate: inventory, assembly, publication | `dirty:862c59d1d28a` | 89 of 89 |
| **Full `npm test`, the Onion** | `dirty:ab5d264a0bdc` | **4911 of 4913, 2 failed** |
| Corrective rerun: the new Studio test, after a change to that test file only | `dirty:10a646e62aa5` | 1 of 1 |
| Corrective rerun: the C-10 Validate test, after the approved fixture change only | `dirty:687f8b67da24` | 1 of 1 |
| Lint and typecheck, after the last change | | Passed |

These are separate executions against different working-tree states. **There was no clean run of the full suite on the final tree, and none is claimed.** No production code changed after the full run.

**Independent review:** none applicable; no Show-Runner profiles are configured. **Product Methodology obligations:** none active.

## 5. Limitations

- **The four safety boundaries of AC-009** (Plan §2.5): overlapping runs while a user adds files; `rdd adopt --confirm` against an interrupted `rdd init`; a `v1` entry changed by someone between its creation and the manifest link; hostile writers, power loss and operating-system crashes.
- **Midnight-sensitive comparisons** ([`Q-026`](../../ISSUES.md)). The implementation log recorded the integration overlapping-pair test, left unmodified at the Product Owner's direction. Inspection at Reconcile found the same property in the installed-versus-repository comparisons of `tools/distribution` (`compareResults` compares project file digests of two separate runs). Reasoned from the code; not observed.
- **Not verified:** the behavior from an installed package; anything in a browser; the preparation procedure end to end; a real agent. The two by-hand Studio fixture scripts were edited and have not been run.
- **Verified on one platform:** macOS with Node.js 24.22.2.

## 6. Fundamental knowledge updated

| File | Change |
|---|---|
| `product/project-initialization.md` | New section on the first version; creation list, refusal, output, commit and concurrency guarantees and their boundaries, limitations. Replaces the superseded statement that init creates no version or registry |
| `technical/project-initialization.md` | New module, the request option, strict seed directories, types, test seams |
| `product/cli.md` | One clause in the `rdd init` summary |
| `product/agent-integrations.md` | Qualified the "same bytes on every machine" statement for the hub's day |
| `product/studio.md` | New Story is available in a freshly initialized empty project |
| `product/distribution.md`, `technical/distribution.md` | 206 inventory entries, closure of 146; the Story 012 candidate does not contain the behavior |
| `methodology/distributed-methodology.md` | The Toolkit-owned text is pinned to `2.2.0`; a bump requires review |
| `testing/test-infrastructure.md` | The new suites, the verification state and the known limitation |
| `README.md` (Fundamental index) | Index rows and the last-verified record |

Unchanged on purpose: `product/project-adoption.md` and `product/methodology-updates.md` (no behavior changed), `product/project-validation.md` (an empty `ongoing/` stays valid), `product/visual-world.md` (nothing drawn differently).

Observed and not changed, outside this Story's scope: `product/distribution.md` still names methodology `2.1.0` in its opening description of the package contents, while its own later entry records the `2.2.0` bundle.

**Consistency check at closure:** every link and anchor this Story wrote resolves. Eight broken anchors exist in `product/studio.md` (seven) and `ISSUES.md` (one); all are present unchanged at commit `3500241`, none is affected by this Story and none was repaired here. `rdd validate` was not available on this machine, so the record self-validation was a read of the contracted cells and rows.

## 7. Version registries

- **Registered:** `Q-026` (Open), the midnight-sensitive comparisons.
- **Resolved:** none. **Known Behavior:** none applicable.
- **Remaining Release Blockers for version `v2`:** `RB-003`, `RB-004`, `RB-005`, all `Open` and unchanged by this Story. Story 013 has none of its own.
- Every other Issue is unchanged. Story closure settles no Issue and no Release Blocker.

## 8. Not done

`v2` was not released, `v3` was not registered, no candidate was built or qualified, and nothing was committed, pushed or published. The internal `v2` release candidate is built separately after this Story; no evidence bound to `9f44ccfd…8b26` applies to it.
