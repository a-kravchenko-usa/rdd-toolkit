# 003-project-initialization — Reconciliation

Reconciled 2026-12-06 in default mode.

**Inputs:**
- [`01-spec.md`](./01-spec.md): approved (19 FR, 20 AC, NFR-1 to NFR-8, BR-1 to BR-10), including the decisions OQ-1 to OQ-6 and the clarifications C-1 to C-5 approved with the plan
- [`02-plan.md`](./02-plan.md): approved (revision 2)
- [`03-tasks.md`](./03-tasks.md): approved, all six parent slices and all sub-slices checked
- [`03-implementation-log.md`](./03-implementation-log.md)
- `tests/status/TEST-STATUS.md` and `tests/status/TEST-STATUS-by-hand.md`
- the working-tree source (`packages/schemas`, `packages/core`, `apps/cli`)

**Entry gate:**
- Specify, Plan and Tasks: Completed, with Product Owner approvals recorded in the hub.
- Sandbox: `Skipped` by Product Owner decision.
- Implement: Completed. All 6 parent slices are checked, each with recorded verification. The 2-strike circuit breaker stopped slice 4 once (test-helper defects only) and the Product Owner directed the fix; the history is in the implementation log.
- Show-Runner reviews: none are required (no profiles are configured).
- Product Methodology obligations: none (`PRODUCT_METHODOLOGY.md` holds only its heading).

The gate is satisfied.

## 1. Verification evidence

**Re-verified during reconciliation on the exact working tree that is being closed (before the Fundamental edits, which touch no code):**
- `npm run build`, `npm run lint` and `npm run typecheck` passed.
- A full, unfiltered `npm test` executed 887 tests: 887 passed, 0 failed, recorded at `6e56705764a6` / `dirty:6fa6f3fbd0b1`, in about 170 s. By workspace: `apps/cli` 212, `apps/sandbox` 1, `apps/studio` 1, `packages/agents` 1, `packages/core` 218, `packages/methodology` 190, `packages/schemas` 26, `tests/reporter` 30, `tools/methodology` 208.
- `git status` shows no change to `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `PRODUCT_METHODOLOGY.md`, `.claude/`, `packages/methodology` or `tools/`: the development copy and the distributed methodology are unmodified.
- `tests/status/TEST-STATUS.md` holds the latest row of every test, all `passed`, and keeps the failed attempts of this Story (new-test defects and goldens made stale by approved contract changes, in slices 2, 3 and 4).
- Manual checks M-1 and M-2 are recorded in `tests/status/TEST-STATUS-by-hand.md`.

**Scenarios (all executed against their approved oracles, all passed):** SC-001 (`init-scenarios.test.ts`), SC-002 (`install.test.ts`, packed tarballs installed offline), SC-003, SC-004 (SIGINT and SIGTERM variants) and SC-005 (`init-scenarios.test.ts`).

## 2. Requirement audit

Outcome for every item is **Implemented** unless marked. Evidence is the test files named (all in the final run) and the slice that delivered it.

| Requirement | Outcome | Evidence |
|---|---|---|
| FR-001, FR-002 | Implemented | `init.test.ts`, `init-process.test.ts`, `side-effects.test.ts` (slices 2, 3) |
| FR-003, FR-004, FR-005 | Implemented | `initialization.test.ts`, SC-001; M-2 observed the `1.0.0` set (slices 2, 3) |
| FR-006, FR-007 | Implemented | `project.test.ts`, `initialization.test.ts`, SC-001 (slices 1, 3) |
| FR-008 | Implemented (wording amended by C-6, `Q-002` resolved) | `initialization-conflicts.test.ts`, `initialization-access.test.ts`, SC-005, M-1 (slice 2; refinement slice 4) |
| FR-009 | Implemented | `initialization-conflicts.test.ts`, SC-005 |
| FR-010 | Implemented | `initialization.test.ts` (existing directory, preserved directories), SC-003 |
| FR-011 | Implemented | `initialization.test.ts` (preview equals real run, read-only root), `init.test.ts`, SC-001, SC-005 |
| FR-012 (.1, .2, .3) | Implemented | `initialization.test.ts`, `initialization-conflicts.test.ts` (including `.rdd/Manifest.json` and a link at `.rdd`) |
| FR-013 | Implemented | `initialization.test.ts`, `init.test.ts` (damaged fixture distributions) |
| FR-014 (.1 to .4), FR-015 | Implemented | `initialization-faults.test.ts`, `initialization-commit.test.ts`, `project-file-system.test.ts`, `init-process.test.ts` (four pause points by SIGINT and SIGTERM), SC-004 |
| FR-016, FR-017 | Implemented | `init-output.test.ts`, `init.test.ts`, `init-process.test.ts` (scan of every outcome, terminal and standard-input checks) |
| FR-018 | Implemented | `initialization.test.ts` (integration tests), `init.test.ts` (no agent option) |
| FR-019 | Implemented | `initialization-access.test.ts`, `init-process.test.ts`, the guards in `packages/core`, `packages/schemas` and `apps/cli` |
| AC-001 to AC-015, AC-017 to AC-020 | Implemented | as mapped in `03-tasks.md` §Coverage and the implementation log's coverage audit |
| AC-016 | Implemented (wording amended by C-6) | `initialization-access.test.ts` |
| AC-017 | Implemented | host volume tests, the simulated case-sensitive port, and M-1 on a real case-sensitive volume |
| NFR-1 to NFR-8 | Implemented | through the criteria above. NFR-3 carries the same amended wording (C-6). NFR-6 limits: macOS with Node 24.22.2 only. NFR-8 holds under ordinary interruption only, as the model states |
| BR-1 to BR-10 | Implemented | BR-7 (the manifest records what init established) by `initialization-commit.test.ts` and the concurrency tests |
| OQ-1 to OQ-6 (approved decisions) | Implemented as approved | skills not installed; no overwrite and no prompt; no visible agent option; `knowledge/` with its two roots and `.rdd/`; already initialized exits 0; manifest with methodology and Toolkit versions and no timestamp |
| SC-001 to SC-005 | Implemented | see §1 |

**Deviations from the approved plan** (the plan, not the specification; none changes a requirement, all are recorded in the implementation log):
- The conflict reason `symbolic-link` of plan §1.3 is spelled `symbolic` in code, because the unchanged Core guard forbids the word `link` in any non-port source, string literals included. The user-visible text ("a symbolic link exists") is unchanged.
- `created` and `unchanged` in the `initialized` result are path-ordered strings with a trailing `/` for a directory (the plan had plain paths).
- The port re-checks file identity inside `publish` and `removeTemporary` as a second line behind the engine's checks.
- The invalid-manifest reason for a link is `it is not a regular file` (a link is not a regular file); both exit 1 and change nothing, as FR-012.3 requires.
- The interrupted report uses the heading `Created before the interruption:` (the plan said "the same created-list form").
- The plan estimated 20 to 40 s for the new suites. A full `npm test` now takes about 170 s, dominated by the process-level tests of `rdd init`. This is far below the ten-minute Onion limit, but the figure is recorded in Fundamental (`technical/build-and-tooling.md`).
- **Refinement found by implementation (`Q-002`), resolved by a Product Owner amendment of the wording on 2026-12-06 (spec clarification C-6):** FR-008 and NFR-3 described one listing of names in each of the root, `knowledge/` and `.rdd/`. In the rare case that the filesystem contradicts a listing (a directory appeared after it was made, which the 200-pair in-process concurrency test hit at its 83rd iteration and a scratch script reproduced), the directory is listed once more and the entry classified by what it is. Without it, a concurrent run was refused with a false "differing only by letter case" conflict. The listing stays non-recursive and names-only, covers only the same three directories, and nothing unrelated is read; all access tests pass. The wording "single listing" was therefore exceeded in that race; the Product Owner chose to amend the wording rather than accept the behavior as Known Behavior, so `01-spec.md` now allows the one further listing and the behavior is as specified. Plan §1.4.1 ("each listed once") is superseded on this point by C-6; the approved plan text is left as it was.

## 3. Registries

| ID | Status | Action |
|---|---|---|
| `Q-001` | Open, unchanged | `rdd --version` with a broken CLI `package.json` still prints a message with a file path. `rdd init` does not share the defect: it reports the fixed message `the Toolkit version cannot be determined`. No acceptance applies. |
| `Q-002` | Resolved 2026-12-06 | The second listing in the contradiction race (above). The Product Owner decided to amend the FR-008, NFR-3 and AC-016 wording (clarification C-6) instead of assigning Known Behavior. Evidence: the amended `01-spec.md`, the regression test `a stale listing` in `initialization-conflicts.test.ts` and the 200-pair concurrency test, both in the final run. |

- `RELEASE-BLOCKERS.md`: empty. No Release Blocker exists for `v1`, and none is proposed.
- No Known Behavior decision applies to this Story.

## 4. Fundamental knowledge

Updated to verified reality (nothing planned or unimplemented was promoted):
- `product/project-initialization.md` (new): the behavior contract of `rdd init`, the manifest format, the failure and concurrency model, the integration extension point and the limitations.
- `technical/project-initialization.md` (new): the modules, the port and its guard rules, and the test seams.
- `product/cli.md`: the `init` command, `Exit codes:` in command help, `CommandContext.signal`, `handlesInterruption`, `CommandInterrupted`, signal behavior, the `rdd: warning:` form, and the boundary and side-effect statements ("except `rdd init`").
- `technical/workspace-architecture.md`: the contents of `cli`, `core` and `schemas`, the new `schemas → methodology` dependency and the public interfaces.
- `technical/build-and-tooling.md`: `types: ["node"]` in `packages/schemas`, and the verified run (887 tests, about 170 s).
- `methodology/distributed-methodology.md`: `rdd init` as a user of the three read functions, the guard statement, and the limitations (skills are not installed by any command).
- `testing/test-infrastructure.md`: the test inventory, fault injection, the fixture CLI additions, the terminal check, unique titles, and the manual checks M-1 and M-2.
- `README.md` (the index): the two new files, the revised "Not yet established" list and the verification note.

No change: `methodology/installed-methodology.md` (it inventories the development copy, which this Story did not touch).

## 5. Story closure

- `Relevant tags` now name the new canonical files (`+product/project-initialization.md`, `+technical/project-initialization.md`).
- `6. Reconcile` is `Completed` and the Story is `Reconciled / Closed`; the Version Control Hub marks the Story `Completed`.
- Remaining release blockers for `v1`: none. `Q-002`, the one Issue that relates to this Story, is Resolved; `Q-001` is unrelated and Open.
- This is local verification only. Nothing is committed, pushed, packaged or published; the release verification environment is not established.

## 6. Limitations

- Verified on macOS with Node 24.22.2 only; the declared engines are wider, and Linux and Windows are not verified.
- Behavior after an operating-system crash or an uncatchable kill, and protection against a parent swap after the final re-check, are outside the guarantee by design and are not tested.
- Hard links are required; filesystems without them fail with a reported reason.
- `PRODUCT_METHODOLOGY.md` and Show-Runner profiles are empty or absent, so no product obligation or independent review was exercised.
