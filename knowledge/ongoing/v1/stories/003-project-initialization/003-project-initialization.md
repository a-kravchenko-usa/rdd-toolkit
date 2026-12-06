# 003-project-initialization

- **Name:** Project Initialization
- **Version:** v1
- **Status:** Reconciled / Closed

## Relevant tags

- `+product/cli.md`
- `+methodology/distributed-methodology.md`
- `+methodology/installed-methodology.md`
- `+technical/workspace-architecture.md`
- `+technical/build-and-tooling.md`
- `+testing/test-infrastructure.md`
- `+product/project-initialization.md`
- `+technical/project-initialization.md`

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped | |
| 4. Tasks | Completed | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (6 of 6 parent slices) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- 2026-12-06: the Product Owner approved the revised `01-spec.md` (19 FR, 20 AC); Specify marked `Completed`. Next stage: `/plan`, not started. The earlier notes below remain the record of how the specification evolved; where one says the specification is not yet approved, this entry supersedes it.
- 2026-12-06: `01-spec.md` drafted (initially 19 FR, 19 AC) from the roadmap's Story 003 prompt. Specify is `Awaiting Approval`; the specification is **not yet approved**.
- 2026-12-06 Product Owner decisions: the recommended option was approved for all six open questions (OQ-1 to OQ-6), the deferral of `.rdd/local.json` and `.gitignore` was approved, and narrowing Core's filesystem-write guard (one initialization module may write inside a given project root; the CLI stays read-only) was approved. Final approval of the specification is still pending.
- Decisions in effect:
  - `rdd init [--dry-run]` works on the resolved working directory (`--cwd`).
  - Only `governing` and `template` resources are installed, so skills are left to Story 004 (OQ-1).
  - There is no overwrite path: any conflict refuses the whole run, and `--dry-run` plus an explicit real run replace interactive confirmation (OQ-2).
  - No agent option is visible before Story 004, only the FR-018 extension contract and an empty manifest field (OQ-3).
  - Planned directories are `knowledge/`, `knowledge/fundamental/`, `knowledge/ongoing/` and `.rdd/` (OQ-4).
  - A valid manifest means the project is already initialized: exit 0, no change (OQ-5).
  - The manifest records the methodology version and the Toolkit version, with no timestamps or machine data (OQ-6).
- 2026-12-06 revision after Product Owner review (19 FR, 20 AC; Specify stays `Awaiting Approval`):
  1. Added the failure and concurrency model (spec §7). It separates ordinary interruption, concurrent initialization, destination collisions, and external modification of parent directories or installed resources, with what init guarantees and does not guarantee in each. FR-014, FR-015, BR-7 and NFR-8 were reworded to match, and AC-011 was narrowed and new AC-020 added. Init makes no claim against a hostile or racing writer, an OS crash, or later modification of installed files.
  2. NFR-3 now allows the single non-recursive name listing of the project root, `knowledge/` and `.rdd/` that FR-008.5 needs for case-only conflict detection, and still forbids recursion and inspection of unrelated content. FR-008, FR-019 and AC-016 are aligned.
  3. `knowledge/` is an explicit planned directory in FR-005, FR-008, FR-009, FR-010, OQ-4, AC-003, AC-005, AC-006 and AC-007.
  4. The canonical project root is the one absolute path init prints. It appears once in stdout, as resolved, and is never written to any file. It is the only exception to the privacy rule (FR-007, FR-016, NFR-4, AC-004, AC-014).
- Product Methodology and Show-Runners: none apply. Issue pointers: none registered; `Q-001` unrelated; no Known Behavior applies.
- 2026-12-06: `02-plan.md` drafted, awaiting Product Owner approval. Key decisions:
  - The project data contract (manifest format version 1, `PROJECT_MANIFEST_PATH`, `PROJECT_DIRECTORIES`) lives in `packages/schemas` as pure functions. This adds the dependency `schemas → methodology`. Integration resources are kept in a separate `integrations` array, so core `resources` entries never change meaning or position.
  - Core exposes one entry point, `initializeProject`, with structured results. Every call plans afresh. The Toolkit version is supplied by the CLI; Core reads no `package.json`.
  - All project filesystem access goes through a port bound to the project root. Its Node implementation is the single writing module, and the Core write guard is narrowed to that module with an allowlist (`mkdir` non-recursive, exclusive `open`, `link`, `unlink` of run temporaries only).
  - Files are published exclusively and atomically: a temporary file in `.rdd/`, then `link` to the final name, then removal of the temporary file.
  - Interruption is cooperative. `CommandContext.signal` and `handlesInterruption` are new, and only `init` uses them. Existing commands keep their SIGINT and SIGTERM behavior.
  - Command help gains an `Exit codes:` section (AC-001).
  - Test Pyramid classification: **User-Facing Feature**, with 5 scenarios (SC-001 to SC-005). This differs from Stories 001 and 002. Permanent tests derive resource names from Core, and two manual checks are recorded by hand (M-1 case-sensitive volume, M-2 the `1.0.0` file set).
- Product Owner confirmations requested in the plan:
  - No non-exclusive fallback when hard links are unsupported (for example FAT or exFAT): init fails with a reason.
  - `.rdd` as a symbolic link is reported as a planning conflict at `.rdd/`, not as an invalid manifest. Both exit 1 and change nothing.
- Sandbox recommendation: Skip, because there is no interactive UI.
- Issue pointers: Q-001 is unchanged. Init avoids the same defect locally with a fixed message when the Toolkit version cannot be read.
- 2026-12-06 Product Owner review of `02-plan.md`:
  - Approved:
    - no unsafe fallback when hard links are unsupported
    - a symbolic link at `.rdd/` reported as a conflict
    - the User-Facing Feature classification with SC-001 to SC-005
    - **Sandbox `Skipped`**
    - removal of the untracked `01-spec.md-E`. It was verified to differ from `01-spec.md` only in five OQ headings ("Recommended" instead of "Approved") and has been deleted.
  - Five items to resolve before final plan approval. Plan revision 2 addresses them:
    1. **Commit point:** publishing `.rdd/manifest.json` (the successful `link`) is the commit point. `failed` and `interrupted` occur only before it and say "this run wrote no manifest". After it, the result is always `initialized` with exit 0, including when a signal arrives or the manifest's temporary file cannot be removed (reported as an `rdd: warning:`). The CLI's exit outcome follows what the command reports, through the new `CommandInterrupted`.
    2. **Parent checks and ownership:** `checkParents` runs before every directory creation and every temporary-file creation, publication and cleanup. The port keeps a per-invocation registry of ownership records (path, device, inode) and removes only those, after an identity check. Files that merely match the naming pattern are never removed. Anything unconfirmable is reported as a leftover.
    3. **Manifest case variant:** `.rdd/Manifest.json` is a `case-variant` conflict. It is never read and never treated as already initialized. The rule "manifest entry is always `create`" is replaced, and an explicit test is added.
    4. **Modification times:** directories that receive new entries are *preserved* (same directory, same mode, pre-existing entries unchanged, only planned entries added). Their own modification times are not compared. Other directories and all files remain fully *unchanged*.
    5. **Dry run:** a successful preview confirms planning and conflict classification only, not that writes will succeed. A read-only-root test demonstrates this.
  - New test file `initialization-commit.test.ts`. The verification matrix, scenario SC-003, the process tests and the traceability table were updated.
- **Specification clarifications C-1 to C-5** are applied in `01-spec.md` (marked in the text and listed in spec §12). They are **pending Product Owner approval together with plan revision 2**. Requirement identifiers are unchanged.
- Plan remains `Awaiting Approval`.
- 2026-12-06: the Product Owner approved `02-plan.md` (revision 2) and specification clarifications C-1 to C-5; Plan is marked `Completed`. Sandbox stays `Skipped`, as the Product Owner decided earlier. Next stage: `/tasks`, which has not started.
- 2026-12-06: `03-tasks.md` drafted (6 parent slices); Tasks is `Awaiting Approval`, and nothing in it is approved yet. Implement has not started. Key decisions:
  - Order: 1 project manifest contract, 2 preview (`rdd init --dry-run`), 3 initialize a folder, 4 truthful failure and interruption, 5 agent-selection extension point, 6 Story-level verification. Slices 4 and 5 both depend on 3 and do not depend on each other.
  - The slices follow capabilities. Plan §7's four boundaries are input, not the structure.
  - **Sequencing decision for approval:** from slice 2, `init` is registered and the preview works. A real run behaves as final for refusals and existing manifests, but stops with a temporary fixed failure when the plan is acceptable, until slice 3 removes it.
  - Scenarios: SC-001, SC-003 and SC-005 are unlocked by slice 3, SC-004 by slice 4 and SC-002 by slice 6. No slice has a Show-Runner review, because none is configured. Product Methodology obligations: none.
  - Plan test files are assigned to slices. Manual checks M-1 and M-2 and the two-process concurrency run are in slice 6.
- 2026-12-06: the Product Owner approved `03-tasks.md` (6 parent slices), including the temporary real-run stop between slices 2 and 3; Tasks marked `Completed`. This means the breakdown is approved, not that any slice is implemented. Next stage: `/implement`, not started.
- 2026-12-06: Implement `Completed` (6 of 6 parent slices). Evidence in [03-implementation-log.md](./03-implementation-log.md): full run 887 tests passed, 0 failed; SC-001 to SC-005 passed; manual checks M-1 and M-2 recorded in `tests/status/TEST-STATUS-by-hand.md`. Slice 4 stopped once at the 2-strike circuit breaker (test-helper defects only) and resumed on Product Owner direction. Small deviations from the plan are listed in the log. No Show-Runner review applied. Next stage: `/reconcile`, not started; nothing is committed.
- 2026-12-06: reconciled and closed in default mode ([04-reconcile.md](./04-reconcile.md)). Every FR, AC, NFR and SC is Implemented; the plan-level deviations and one refinement are recorded there. Fundamental was updated: two new files (`product/project-initialization.md`, `technical/project-initialization.md`) and edits to `product/cli.md`, `technical/workspace-architecture.md`, `technical/build-and-tooling.md`, `methodology/distributed-methodology.md`, `testing/test-infrastructure.md` and the index. Issue pointers: `Q-002` registered, then **Resolved the same day by Product Owner decision (amend the wording)**: spec clarification C-6 now allows one further listing of a directory when the filesystem contradicts a listing already made (FR-008, NFR-3, AC-016); `Q-001` unchanged and unrelated. No Release Blocker. Nothing is committed.
