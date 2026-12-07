# 005-existing-project-adoption — Reconciliation

Reconciled 2026-12-06 in default mode (no `--propose`). Inputs: the Story hub, `01-spec.md` (revision 3, approved), `02-plan.md` (revision 2, approved), `03-tasks.md` (approved, all seven parent slices checked), `03-implementation-log.md`, the working tree and the recorded results in `tests/status/TEST-STATUS.md`. Closure is not release approval: nothing is committed, pushed, deployed or released.

## 1. Entry gate

| Gate | Result |
|---|---|
| Specify, Plan, Tasks approved; Sandbox | Completed, Completed, Completed; Sandbox `Skipped` (Product Owner decision, no interactive UI) |
| Implement | `Completed`; 7 of 7 parent slices checked, each backed by a recorded gate in the implementation log |
| Product Methodology | `PRODUCT_METHODOLOGY.md` holds only its heading: no obligation applies (rechecked) |
| Show-Runners | `knowledge/fundamental/show-runners/` does not exist: no review applies or was owed |
| Final gate | `npm run build`, `typecheck`, `lint` clean; `npm test` **1,258 of 1,258 passed** on the final tree, recorded by the reporter in `tests/status/TEST-STATUS.md` (tested state `3d6521d3548d` plus uncommitted changes). Every latest row of this Story's tests is `passed`; the generated file's failure-history section keeps the first-run failures of two new tests (fixed in slice 2) and two older rows of tests that no longer exist |

## 2. Requirement audit

Outcomes: **Implemented** unless stated. Evidence is the recorded executions of the named files (`C:` = `packages/core/test/`, `L:` = `apps/cli/test/`).

### Functional requirements

| FR | Outcome | Slice | Evidence |
|---|---|---|---|
| FR-001 command and help | Implemented | 5 | `adopt.ts`; `L:adopt.test.ts` (help golden, global help, registration, thirteen usage errors), SC-005 step 3 |
| FR-002 report by default, eligibility | Implemented | 2, 5 | `C:adoption.test.ts`, `C:adoption-access.test.ts` (zero mutating calls), `L:adopt-output.test.ts`, SC-001 step 1, read-only report in SC-004 and `adopt-process` |
| FR-003 confirmed adoption | Implemented | 3, 5 | `C:adoption.test.ts` (confirmed run), SC-001 step 2 |
| FR-004 agent selection | Implemented | 2, 5 | usage errors before any Core call (`L:adopt.test.ts`), SC-005 |
| FR-005 what is inspected, permitted operations | Implemented | 2 | `C:adoption-access.test.ts` (exact listings, only planned paths, nothing inside `knowledge/fundamental/` or `knowledge/ongoing/`), runtime trace in `L:adopt-process.test.ts` |
| FR-006 file classification | Implemented | 2 | `C:adoption.test.ts` matrix (links to a file, a directory and dangling, a directory at a file path, case variants on the real and a simulated case-sensitive volume, unreadable, parent states), `C:adoption-access.test.ts` (size-first, bounded read), SC-003 |
| FR-007 structure classification | Implemented | 2 | `C:adoption.test.ts`, `C:adoption-access.test.ts`, SC-003 |
| FR-008 blocking findings, C-9 | Implemented | 2, 5 | `C:adoption.test.ts` (every `.rdd` case, recognition cases, refused versus inspected with the write path never entered), `L:adopt-output.test.ts`, SC-005 |
| FR-009 non-blocking findings | Implemented | 2, 5 | kind column in every golden; SC-001, SC-003 |
| FR-010 manifest content, C-11 | Implemented | 3 | `C:adoption.test.ts` (content, canonical bytes, no marker, empty integration `resources`), `packages/schemas` round trip, SC-001, SC-002, SC-003 |
| FR-011 convergence with init | Implemented | 3, 5, 6 | `C:adoption.test.ts`, SC-002 step 1, `L:install.test.ts` (installed package) |
| FR-012 write set | Implemented | 3 | SC-001 (tree differs only by `.rdd/` and the manifest), `C:adoption.test.ts` (nothing absent is created) |
| FR-013 write safety | Implemented | 3, 6 | `C:adoption-faults.test.ts`, `L:adopt-process.test.ts` (30 process pairs), shared `apply` |
| FR-014 preservation | Implemented | 2, 3 | SC-001, SC-002, `C:adoption-access.test.ts` |
| FR-015 no methodology migration | Implemented | 2, 3 | no write path other than the manifest; SC-003 (customized and absent files unchanged) |
| FR-016 initialized projects and repetition | Implemented | 2, 5 | `C:adoption.test.ts` (damaged methodology still returns already-initialized), SC-001 step 3, SC-005 step 2 |
| FR-017 Claude Code | Implemented | 3, 4, 5 | SC-002, `claude-code.test.ts` (note), `contract-conformance.test.ts`. The note is printed for any non-identical integration file the adapter has a note for (customized, absent or unverifiable), a superset of the spec's customized case, as approved in plan §4.1 |
| FR-018 output and exit codes, C-10 | Implemented | 5, 6 | `L:adopt-output.test.ts` goldens, `L:adopt-process.test.ts` |
| FR-019 failure and interruption | Implemented | 3, 5, 6 | `C:adoption-faults.test.ts`, SC-004, `L:adopt-process.test.ts` (SIGINT and SIGTERM at three points) |
| FR-020 boundaries, C-13 | Implemented | 2, 3, 5, 6 | Core and CLI guards, runtime trace, tripwire and open-stdin runs, environment independence (AC-017) |

### Acceptance criteria

| AC | Outcome | Evidence |
|---|---|---|
| AC-001 | Implemented | `L:adopt.test.ts`, SC-005 step 3 |
| AC-002 | Implemented | SC-001 step 1, `C:adoption-access.test.ts`, `L:adopt-output.test.ts` |
| AC-003 | Implemented | SC-001 (partial adoption of a customized project), `C:adoption.test.ts` |
| AC-004 | Implemented | `C:adoption.test.ts`, `L:adopt-output.test.ts`, SC-005 step 1 |
| AC-005 | Implemented | `C:adoption.test.ts`, SC-002 step 1, `L:install.test.ts` |
| AC-006 | Implemented | `C:adoption.test.ts` matrix, `C:adoption-access.test.ts`, SC-003 |
| AC-007 | Implemented | `C:adoption.test.ts`, SC-005 |
| AC-008 | Implemented | `C:adoption.test.ts`, SC-001 step 3 |
| AC-009 | Implemented | SC-005 step 2, `L:adopt-output.test.ts` |
| AC-010 | Implemented | SC-002, SC-003 (d), `L:adopt-output.test.ts` (e: a test-only adapter without the note), `adopt-process` tripwire (f), (g) asserts only the registration prerequisite. (c): byte identity of the user skill and `.claude/commands/x.md` by snapshot (SC-001, SC-002); that they are never opened by the runtime trace (a user skill folder) and by the planned-paths-only access test |
| AC-011 | Implemented | SC-003, `C:adoption.test.ts` |
| AC-012 | Implemented | `C:adoption-access.test.ts` (5,000-entry directories), runtime trace in `L:adopt-process.test.ts` |
| AC-013 | Implemented | `C:adoption-faults.test.ts`, SC-004, `L:adopt-process.test.ts` |
| AC-014 | Implemented | 100 + 100 in-process pairs, 30 process pairs |
| AC-015 | Implemented | `C:adoption.test.ts` (fresh inspection between calls), SC-003, SC-004 (read-only root), `C:adoption-faults.test.ts` |
| AC-016 | Implemented | `L:adopt-process.test.ts` (determinism, `--cwd` spellings, pseudo-terminal, no ANSI or absolute path), goldens |
| AC-017 | Implemented, with the evidence kinds kept distinct (C-13) | runtime trace (`fs-trace`), runtime behavior (tripwire `claude`, open stdin pipe), static guards (Core and CLI), environment-independence runs. **No runtime trace of network access, of child processes other than the agent executable, or of environment reads exists or is claimed** |
| AC-018 | Implemented | every Story 001 to 004 suite passed unchanged; global help differs only by `adopt`; guards updated by approved rows (no relaxation); every new test file recorded; macOS only |

### Scenarios (executed against their approved oracles)

SC-001, SC-002, SC-003, SC-005 (`L:adopt-scenarios.test.ts`, slice 5) and SC-004 (slice 6): all five **Implemented**, `passed` in the final full run.

### Business rules and non-functional requirements

BR-1 to BR-9: Implemented (BR-1, BR-9 by the manifest content and the fixed statement in every eligible report and confirmed adoption; BR-4 by the access tests; BR-6 by the fresh-inspection tests). NFR-1 to NFR-8: Implemented. NFR-2's claim is only about the number of inspected paths and operations, not listing time or memory. NFR-8: macOS and Node 24.22.2 only.

### Plan decisions

PD-1 to PD-6 Implemented as approved. PD-3 (the optional adapter member) and PD-2 (the guard rows) are visible in the code and the guards.

## 3. Registries

- **`Q-004` (new, Open, non-blocking):** the planned extension of `side-effects.test.ts` and the help tests for `rdd adopt` was not made. This is a verification-placement deviation from the approved Tasks (slice 5 `Verify`), found at this audit and not previously dispositioned. Equivalent evidence for the acceptance criteria exists (see AC-001, AC-002, AC-004 rows), so no requirement is downgraded; the missing portion is a process-level no-side-effect check for `rdd adopt --help` and for `rdd adopt` in an empty working directory. The Product Owner decides whether to add it or to accept the gap; the Story is closed on the strength of the evidence above.
- **`Q-003` (Open, unchanged):** cited by FR-017 and the Claude Code section of `product/project-adoption.md` as context. Adoption makes no claim about whether Claude Code loads the `CLAUDE.md` pointer.
- **`Q-001`, `Q-002` (Resolved, unchanged):** `Q-002`'s listing rule is reused by adoption (FR-005); `Q-001` unrelated. No Known Behavior applies and none was assigned.
- **Flaky test (not an Issue):** recorded in the new `tests/status/FLAKY.md` (see §4); fixing it is separate work.
- **`RELEASE-BLOCKERS.md`:** empty; no Release Blocker is designated for this Story or for `v1`.
- **Roadmap:** the unresolved earlier-methodology decision (OQ-3) is recorded in `RDD-TOOLKIT-ROADMAP.md` (Story 005) for consideration before Step 08; it is a product decision, not a tracker entry.

## 4. Verification, reviews and obligations

- Verification: every parent slice passed its recorded gate (build, typecheck, lint, recorded tests of the affected and dependent workspaces); final full gate 1,258 of 1,258. Failed attempts: slice 2 once (two defects in new tests, fixed) and slice 4 once (an unrelated timing test in `packages/agents/test/detection.test.ts`, classified flaky by an unchanged isolated rerun and recorded in `tests/status/FLAKY.md`). The 2-strike breaker never reached its limit.
- Independent review: none owed (no Show-Runner profile exists); none was requested.
- Product obligations: none (empty Product Methodology). Data classification: none defined.
- Not verified, by design: no real Claude Code, no real project or Clutchbook, no by-hand check (a real case-sensitive volume is covered only by a simulated port); verification is local, on macOS, and says nothing about release readiness.

## 5. Deviations from the approved artifacts (all within authority or recorded)

- **Structured reasons:** Core returns `UnverifiableReason` (structured) and the CLI words it, because the Core guard forbids the word `link` in any source string and Core prints nothing; plan §3 already listed the type. `AdoptionPathEntry` is the one type for the knowledge directories and the manifest-path entries (the plan's `AdoptionDirectoryEntry`).
- **Shared modules:** the listing helpers moved with `examineEntry` into `entry-examination.ts` and are re-exported by `plan.ts`; `readBundled` and `apply` take the location, root and signal instead of the whole request. Behavior of `rdd init` is unchanged (every existing suite passed unchanged).
- **Test placement:** `Q-004` above; `adopt-process.test.ts` carries the 30 process pairs and the signal matrix; the in-process pairs are 100 + 100 (plan: 200).
- **Flaky registry:** `tests/status/FLAKY.md` was created, as `TEST_METHODOLOGY.md` §6 requires for a confirmed flaky test.

## 6. Fundamental Knowledge

Updated (all describe verified current behavior, with Story 005 attribution):

| File | Change |
|---|---|
| `product/project-adoption.md` | **New:** the whole behavior of `rdd adopt`, what its manifest means (partial coverage, unmanaged is not necessarily absent), the evidence kinds and the limitations |
| `product/cli.md` | four commands; `adopt` section; the "two commands that write" and process-execution and boundary statements; help, interruption, registration and installation text |
| `product/project-initialization.md` | the shared modules (no behavior change); the limitation now points to `rdd adopt` |
| `product/agent-integrations.md` | the optional `unmanagedNote`; the manifest record may come from `rdd adopt --agent` and is only a registration; the limitation |
| `technical/project-initialization.md` | the new shared modules (`bundled`, `apply`, `entry-examination`) and the adoption modules, `adoptProject` and its types, the structured reasons, the three entry points and the read-only module guard, the adoption test seams |
| `technical/workspace-architecture.md` | CLI and Core content and public interfaces |
| `testing/test-infrastructure.md` | counts (1,258 tests in 65 files), the adoption suites, guards, the `adopt-paused` fixture, the installed adoption check, the trace use, the Flaky tests section; `FLAKY.md` removed from "not established" |
| `methodology/distributed-methodology.md`, `methodology/installed-methodology.md` | adoption sentence; `FLAKY.md` exists |
| `README.md` (index) | the new row, updated descriptions and the "not yet established" list |

Outside Fundamental: `tests/README.md` (the `FLAKY.md` line). No change to `AGENTS.md`, the methodology files, `PRODUCT_METHODOLOGY.md` or the knowledge architecture.

## 7. Limitations and what closure does not mean

Only one methodology version is bundled, so a project on an earlier one is refused when no governing document matches and otherwise adopted only partially; its path to the bundled methodology is an unresolved product decision recorded in the roadmap. Adoption never creates missing files. Verified on macOS only. The Story is closed locally; it is not a release approval, and validation (Story 006) and updates (Story 007) are not started.
