# 006-machine-readable-record-contracts — Implementation Log

Execution record for [03-tasks.md](./03-tasks.md). Evidence only; the approved artifacts are not changed here. Working arrangement (PD-1, revision 3): the existing working directory on the current branch, no worktree or branch, commits only on the Product Owner's authorization, nothing pushed.

## Baseline record (read-only, written before slice 1, 2026-12-10)

| Fact | Observed |
|---|---|
| Current commit | `f987f03b9103a0375e9797ab323fcbafbf0f658c` on `main` |
| Modified tracked files already present | `RDD-TOOLKIT-ROADMAP.md`, `README.md`, `apps/sandbox/**` (5 source files and 1 test), `knowledge/ongoing/v2/ISSUES.md`, the Migration Story hub, `knowledge/ongoing/v2/v2.md`. **No tracked file under `packages/`, `apps/cli`, `apps/studio`, `tools/` or `tests/` was modified.** |
| Untracked files already present | `apps/sandbox/` (README, `src/experiments/`, `src/shell/`, `src/styles.css`, four test files) and this Story's folder |
| Stored Migration candidate | `~/rdd-rehearsal/candidates/rehearsal-3/rdd-toolkit-0.0.0.tgz`, 159869 bytes, SHA-256 `65880247ef8b8473afc37912e82cbf2fde4eafeb241449c2d9725c9a985ec0a6` (recomputed; equals the digest recorded by the Migration Story). Nothing copied, moved or rebuilt. |
| Methodology `2.1.0` identity | `6b9aa108941feb3f51e38a75a76db63262362f8d53e2875e6a5e9077a99d3598` (`packages/methodology/version-ledger.json`) |

Every unrelated change listed above is preserved and is not touched by this Story.

## Slice 1 — Contract data and the pure record reader

Started 2026-12-10. Implement is `In Progress`.

### Code checkpoints (2026-12-10)

Sub-slices 1.1 to 1.4 are implemented and marked `[x]` in `03-tasks.md` as code checkpoints, not as a verification verdict.

| Sub-slice | Files |
|---|---|
| 1.1 | `packages/methodology/src/records/contracts.ts` (literal data keyed `2.2.0`), `records/format.ts` (types, `selectRecordContractSet`, exact equality), exports in `packages/methodology/src/index.ts` |
| 1.2 | `packages/core/src/records/markdown.ts` (line reader: fences, HTML-block masking, headings and sections, tables, preamble fields, task items), `records/values.ts` (`Value<T>`, the state-cell grammar, identifiers, calendar dates, `—`, Base Version, Story 000 closure) |
| 1.3 | `packages/core/src/records/documents.ts` (`readStoryHub`, `readMigrationHub`, `readVersionHub`, `readRegistry`, `readTasks` with derived facts and content-free issues) |
| 1.4 | guards: `packages/methodology/test/boundary.test.ts` (contract data is literal; one export) and `packages/core/test/boundary.test.ts` (record sources: no filesystem or other imports, no environment, clock, locale or random value, no mutating port operation, no layout or document name, no decision-making field) |

Tests written: `packages/core/test/records-markdown.test.ts` (VC-01), `records-values.test.ts` (VC-02), `records-documents.test.ts` (VC-03, VC-04), helper `records-helpers.ts`; `packages/methodology/test/records.test.ts` (selection, term sets, prefix-free, JSON round trip). No runtime dependency was added; `package.json` files are unchanged. Nothing is exported from Core's public entry. Two edits made while writing: the public closure field was named `decisionId` and two local identifiers renamed, so that the no-decision-field guard stays meaningful (an in-slice correction, no assertion weakened).

Scope notes recorded for later slices: the `Unreadable` and `Unsupported` results of AC-011 need a file or a project and are verified at slice 2 (VC-05, VC-06); the single-importer and Studio guards of VC-13 are slice 2.

## Slice 1 gate, first attempt (2026-12-10)

Each command run alone from the repository root; scratch output outside the repository.

| Gate | Command | Result |
|---|---|---|
| build | `npm run build` | exit 0 (11 tasks, 5 from the Turborepo cache) |
| typecheck | `npm run typecheck` | exit 0 (18 tasks, 9 from the cache; the changed workspaces ran) |
| lint | `npm run lint` | exit 0 (11 tasks, 6 from the cache; the changed workspaces ran) |
| tests | `npm test -- --workspace packages/methodology --workspace packages/core --workspace packages/schemas --workspace packages/agents --workspace apps/cli --workspace apps/studio --workspace tools/methodology --workspace tools/distribution` (17:43 to 17:50 UTC, about 7 minutes) | **exit 1**: 3151 executed, 3148 passed, 3 failed, and the `tools/distribution` suite did not start |

All new Story 006 tests passed in this run (70 record tests in Core, the methodology selection and data tests, and the two new guards). The failures, classified before any fix (`TEST_METHODOLOGY.md` §6):

1. **`packages/core` `observation-watch.test.ts` "watchRoot > reports the creation and the renaming of the area"**: a file-watch timing test (no matching notification within 4 s). It is **the already-registered Issue [`Q-012`](../../ISSUES.md)** (same test, same message), unrelated to this slice (no watcher code touched). Rerun once alone: **passed** (1 of 1). Cited, no new Issue, no approval requested.
2. **`tools/methodology` `boundary.test.ts`, two tests** ("names no development-copy file in any runtime source", "allows the D-3 exception only for the Claude Code adapter"): caused by the **untracked Sandbox file `apps/sandbox/src/experiments/04-two-cities/cities.ts`** (another session's work, listed in the baseline record), which names `DEVELOPMENT_METHODOLOGY`. **Not caused by Story 006**; no Story 006 file is involved; the Sandbox file is preserved untouched. No applicable Issue or Known Behavior existed: registered as **[`Q-017`](../../ISSUES.md)** (`Open`, non-blocking, no Release Blocker designated). The decision on how it is resolved is the Product Owner's.
3. **`tools/distribution` global setup**: `AssemblyFailure: the module graph does not satisfy the contract`, finding `undeclared-module` for the new first-party modules `lib/core/dist/records/*.js` and `lib/methodology/dist/records/*.js`. **Caused by this slice**, and the exact consequence the plan predicts (plan §4.1: "the `tools/distribution` suite stays red until they are declared"). Declaring them is the inventory change that `03-tasks.md` places in sub-slice **3.3**, behind a Product Owner approval gate; I did not change `tools/distribution/contract/inventory.json`. Because the suite fails in global setup, none of its tests ran, so this gate is **not** a pass for `tools/distribution`.

**Circuit breaker:** this is the first failed gate attempt for slice 1 (the single rerun of item 1 passed). Failed-attempt count for the slice's gate: 1.

**Status: slice 1 is not checked.** Its code and its own tests are complete and green; its standard gate needs Product Owner direction on two points (below). The Implement stage is `Awaiting Approval`.

### Decisions requested

- **D-1, timing of the distribution inventory declaration.** The `Standard gate` of slices 1 and 2 includes the dependents, and `tools/distribution` cannot start until the new modules are declared, but the inventory change is planned for slice 3 (3.3) with a Product Owner gate. Options: **(A, recommended)** approve declaring the modules as each slice creates them (slice 1 now: 5 files; slice 2 adds `records/project.js`; slice 3 the rest), each presented with its count before and after, so every slice gate can pass on its own; **(B)** keep the declaration at 3.3 and treat `tools/distribution` as not runnable, so not passed, for slices 1 and 2, recorded as such, and verified at slice 3; **(C)** another arrangement. No Story scope, requirement or verification check changes in either option; only the slice in which the existing inventory gate is applied.
- **D-2, the unrelated Sandbox-caused failure (`Q-017`).** Accept it as a known unrelated red for the gate (slice 1 is then judged on every other result), or direct a resolution (outside this Story's scope, and the Sandbox files belong to another session).

## Product Owner decisions after the first attempt (2026-12-10)

- **D-1: option A approved.** First-party modules are declared in `tools/distribution/contract/inventory.json` incrementally as each slice introduces them, with the counts recorded before and after.
- **D-2: `Q-017` accepted** as a known, unrelated, non-blocking Issue; resolution deferred. The Sandbox, existing guards and test assertions are not to be changed to accommodate it. `Q-012` stays tracked under its Issue.
- Authorization: after the remaining approved verification attempt, if the only remaining failures are the documented, unrelated `Q-017` failures, slice 1 may be completed with that explicit verification limitation, the actual failed results preserved here, and the whole gate never reported as passed.

### Inventory change for slice 1 (option A)

| | Before | After |
|---|---|---|
| `core` component entries | 41 | 44 (`lib/core/dist/records/documents.js`, `markdown.js`, `values.js`) |
| `methodology` component entries | 27 | 29 (`lib/methodology/dist/records/contracts.js`, `format.js`) |
| All component entries | 185 | 190 |

No third-party component, policy or notice changed. `inventory.json` had no earlier modification in the working tree.

## Slice 1 gate, second attempt (2026-12-10)

Each command run alone from the repository root.

| Gate | Command | Result |
|---|---|---|
| build | `npm run build` | exit 0 |
| typecheck | `npm run typecheck` | exit 0 |
| lint | `npm run lint` | exit 0 |
| tests | the same `npm test -- --workspace …` selection as the first attempt (17:56 to 18:03 UTC, about 7 minutes) | **exit 1**: 3151 executed, **3149 passed, 2 failed**, and the `tools/distribution` suite **still did not start** |

Per workspace (from the run output): `packages/schemas` 27 of 27, `packages/agents` 104 of 104, `packages/methodology` 244 of 244, `packages/core` 942 of 942 (the `Q-012` test passed this time), `apps/cli` 702 of 702, `apps/studio` 866 of 866, `tools/methodology` 264 of 266.

Failures, actual results preserved:

1. **`tools/methodology` `boundary.test.ts`, two tests** ("names no development-copy file in any runtime source", "allows the D-3 exception only for the Claude Code adapter"): the documented, unrelated **`Q-017`** (the untracked Sandbox file `apps/sandbox/src/experiments/04-two-cities/cities.ts`). Unchanged from the first attempt.
2. **`tools/distribution` global setup:** `AssemblyFailure: the module graph does not satisfy the contract`, now with three findings `unnecessary-module` ("no declared root reaches this module") for `lib/core/dist/records/documents.js`, `markdown.js` and `values.js`. The two methodology modules are accepted (reached through the methodology package entry). **This is not `Q-017` and is not covered by the Product Owner's completion authorization.**

**Root cause (hypothesis, confirmed by the finding text and the first attempt):** the distribution check requires every shipped module to be both declared and reachable from a declared root. The three Core record modules are reachable from nothing: slice 1 deliberately exports nothing from Core's public entry (`03-tasks.md` slice 1 scope), and the first importer, `src/records/project.ts` with the `readProjectRecords` export, is slice 2. Before declaration the finding is `undeclared-module` (attempt 1); after it, `unnecessary-module` (attempt 2). So **with the approved plan, `tools/distribution` cannot pass at the slice 1 gate in any arrangement**; it can pass only once the first Core importer exists. Declaring "as each slice introduces them" therefore works for the methodology modules but cannot work for Core modules that no slice 1 code reaches.

**Circuit breaker:** two failed gate attempts for slice 1 (attempt 1: three failures; attempt 2: the `Q-017` failures and the distribution setup). **Stopped.** No third attempt, no further edit to the inventory, the Sandbox or any test.

**State left:** slice 1 code and its own tests complete and green (every Story 006 test passed in both runs); the inventory declares the five slice 1 modules (190 entries); slice 1 is **not checked**; Implement is `Awaiting Approval`; slice 2 is not started; nothing committed.

### Decision requested (D-3)

How to close slice 1 given that `tools/distribution` cannot run before slice 2. Options (no change to scope, requirements or verification checks in either):

- **(i, recommended)** Complete slice 1 with **two explicit verification limitations**, recorded: `Q-017` (the two `tools/methodology` guard failures) and **`tools/distribution` not run (its setup fails until the first Core importer exists in slice 2)**. The suite is run at the slice 2 gate, where `readProjectRecords` makes the Core modules reachable and `project.js` is declared with them (inventory counts recorded again). The three Core declarations stay in `inventory.json` and become valid at slice 2.
- **(ii)** Export the pure text readers from Core's public entry in slice 1 so the modules are reachable now. This enlarges the public surface beyond plan §1.6 (which exports only `readProjectRecords` and the result types) and is a scope change that this Story's single-caller intent argues against; not recommended.

## Slice 1 completed with two explicit verification limitations (2026-12-10)

The Product Owner approved D-3 (option i): slice 1 is completed with the two limitations below, with no public API expansion, no weakened distribution guard and no third verification attempt.

**The standard gate for slice 1 did NOT pass.** It is not reported as passed. What was verified and what was not:

| Check | Result |
|---|---|
| Build, typecheck, lint | passed (second attempt, each run alone) |
| VC-01 to VC-04 (`records-markdown`, `records-values`, `records-documents` tests), the methodology selection and data tests, the literal-data guard and the Core record-source guards | **passed** (every Story 006 test passed in both attempts; `packages/core` 942 of 942, `packages/methodology` 244 of 244 in the second) |
| Dependents `packages/schemas`, `packages/agents`, `apps/cli`, `apps/studio` | passed (27, 104, 702 and 866 tests) |
| `Q-012` watcher test | failed once in attempt 1, passed on the single rerun and in attempt 2 (tracked under `Q-012`) |
| **Limitation 1: `tools/methodology` `boundary.test.ts`, 2 of 266 tests failed** | the documented, unrelated, deferred **`Q-017`** (untracked Sandbox file); failed in both attempts; the Sandbox, the guard and the assertions were not changed |
| **Limitation 2: `tools/distribution` not run** | its global setup fails (`undeclared-module` in attempt 1, `unnecessary-module` in attempt 2) because the three Core record modules are reachable from nothing until slice 2 exports `readProjectRecords`; no test of the suite executed. **Distribution verification remains mandatory at the slice 2 gate.** |

Failed-attempt history for slice 1's gate: 2 (both preserved above); the circuit breaker stopped a third. The slice is checked under the Product Owner's explicit authorization, not because every check passed.

Inventory after slice 1: 190 entries (`core` 44, `methodology` 29). Slice 2 declares `lib/core/dist/records/project.js` (and keeps the three Core modules reachable through it), recording the counts again.

## Slice 2 — The file-level reader `readProjectRecords`

### Code checkpoints (2026-12-10)

Sub-slices 2.1 to 2.3 are implemented and marked `[x]` in `03-tasks.md` as code checkpoints, not as a verification verdict.

| Sub-slice | Files |
|---|---|
| 2.1 | `packages/core/src/records/project.ts` (manifest version, exact selection, `unsupported`, traversal in code-unit order, exact-name documents from a listing, `inspect` then `readPrefix(path, BOUND + 1)` with `BOUND` = 1 MiB, `unreadable` mapping, `readRecords(fileSystem, listings, set)`, `readProjectRecordsWith`); `documents.ts` gains `noStoryHub`, `noMigrationHub`, `noVersionHub`, `noRegistry`, `noTasks` (the readings of a document that yielded no text: absent reads `missing` with no issue, a registry count is never zero) |
| 2.2 | `packages/core/src/index.ts`: `readProjectRecords` and the record result types (types only otherwise) |
| 2.3 | guards: `packages/core/test/boundary.test.ts` (project.ts is the only record module that reaches the port and the manifest reading; nothing in `src/records` imports project.ts; only `src/validation/engine.ts` and `src/index.ts` may; the reader uses no mutating port operation) and `apps/studio/test/boundary.test.ts` (no Studio source references `readProjectRecords`) |

Tests written: `packages/core/test/records-project.test.ts` (VC-05, VC-06). No runtime dependency was added; no new filesystem code (the existing port's `inspect`, `listNames` and `readPrefix` only).

Inventory (option A): `lib/core/dist/records/project.js` declared, `core` 44 to 45, total **190 to 191**.

### Assertion change register (slice 2)

| Test | Old | New | Reason |
|---|---|---|---|
| `packages/core/test/boundary.test.ts`, exports matching `/^(adopt\|initializ\|readProject)/` | `["adoptProject", "initializeProject", "readProjectManifest"]` | adds `"readProjectRecords"` | the approved plan (§1.6) exports exactly that name; the list stays an exact allowlist |
| `tools/distribution/test/inventory.test.ts` (title and pins) | 185 entries; `core` 41, `methodology` 27 | 191 entries; `core` 45, `methodology` 29 | the Product Owner-approved inventory declarations of slices 1 and 2 (six first-party modules); title extended to say so (the test's identity changes, as in earlier Stories) |
| `tools/distribution/test/assembly.test.ts` (title, `files.size`, `entryCount`) | 185 | 191 | same |
| `tools/distribution/test/assembly.test.ts` runtime closure length | 125 | 131 | the six new modules are all runtime modules; revealed by the first rerun, **edited and not yet rerun** (see the circuit breaker below) |
| `tools/distribution/test/publication.test.ts` printed `files` | 185 | 191 | same |

None weakens an assertion: each pins the exact new number the approved change produces.

## Slice 2 gate, first attempt (2026-12-10)

| Gate | Command | Result |
|---|---|---|
| build, typecheck, lint | each run alone | exit 0, 0, 0 |
| tests | `npm test -- --workspace …` (the same eight workspaces as slice 1; 18:09 to 18:17 UTC, about 8 minutes) | **exit 1**: 3752 executed, 3746 passed, **6 failed**. **`tools/distribution` now starts** (its setup assembles the candidate), as the Product Owner required. |

Per workspace: `packages/schemas` 27 of 27, `packages/agents` 104 of 104, `packages/methodology` 244 of 244, `packages/core` **959 of 959** (the new reader, access and guard tests pass), `apps/cli` 702 of 702, `apps/studio` 867 of 867 (with the new boundary assertion), `tools/methodology` 264 of 266, `tools/distribution` 579 of 583.

Failures, actual results preserved:

1. **`tools/methodology` `boundary.test.ts`, 2 tests: `Q-017`**, unchanged, documented, deferred.
2. **`tools/distribution` `inventory.test.ts`, `assembly.test.ts` and `publication.test.ts`:** pinned entry counts (185). Stale because of the approved inventory change; assertions updated as registered above.
3. **`tools/distribution` `migration-boundary.test.ts` "packages/methodology/src names none of the procedure, the preparation area or Story 000's files":** **a conflict between two approved decisions, not a stale number.** The guard (Story v2/009, plan K-3 and PD-2: "no Toolkit source … names … Story 000's files") matches `000-migration`. The approved Story 006 specification (FR-016, AC-016, EC-009) and plan (§1.3: the contract data holds "the Story 000 folder (`000-migration`)") require the reader to select the Story 000 reading by that folder name. The only occurrence is the literal `migrationStory: "000-migration"` in `packages/methodology/src/records/contracts.ts`; no Core source names it (it comes from the data). The same guard also covers the other four roots, which are unaffected. **I did not change the guard**, and I did not rename or split the literal to evade it.

**Rerun (once, the three count-pin files only):** `inventory.test.ts` and `publication.test.ts` pass. `assembly.test.ts` failed again at its next pinned number (the runtime closure length: expected 125, received 131, the six new runtime modules), which the first failure had hidden. The assembly's own `verify` step passed (`report.ok`, entry count 191). That is the second failure of that test: **circuit breaker, stopped.** I edited the 125 to 131 and did **not** run it.

**Circuit breaker for slice 2's gate:** failed attempts: 2 (the full run, then the three-file rerun). No further run until the Product Owner directs.

**State left:** slice 2 code and its own tests green; slice 2 **not checked**; Implement `Awaiting Approval`; slice 3 not started; nothing committed.

### Decisions requested (D-4, D-5)

- **D-4, the Story 000 name in the contract data (the guard conflict).** Options: **(A, recommended)** approve one narrow exception in `tools/distribution/test/migration-boundary.test.ts`: the file `packages/methodology/src/records/contracts.ts` alone may contain the `000-migration` literal, citing Story 006 FR-016 and the approved plan; every other pattern and root, and every other file, stays forbidden. **(B)** drop Story 000 (contract C8, FR-016, AC-016, EC-009) from Story 006: a scope reduction of an approved specification. **(C)** another arrangement you direct. The guard is the Migration Story's decision (it keeps the Toolkit ignorant of the migration protocol); allowing a record layer to name the Story 000 folder deliberately relaxes it, which is why it needs your decision.
- **D-5, one more run.** Authorization of a further, single run of the affected `tools/distribution` tests (and then the full gate) after D-4, since the circuit breaker stopped the slice at two failures of `assembly.test.ts`.

*Correction (2026-12-10):* the per-workspace counts of the two runs above had `apps/cli` and `apps/studio` swapped when first written (checked against the run output: the 702-test workspace is `apps/cli`, the 866 or 867-test one is `apps/studio`). The corrected labels are in place; no result changed.

### Decisions D-4 and D-5 (Product Owner, 2026-12-10)

- **D-4, option A approved:** only the exact `000-migration` literal in `packages/methodology/src/records/contracts.ts`, as FR-016 requires; every other migration boundary restriction preserved.
- **D-5 approved:** one targeted verification of the affected distribution tests and the modified guard, then the parent-slice gate once.

**Assertion change (guard), registered:** `tools/distribution/test/migration-boundary.test.ts`. Old: every file of the five roots must not match `NAMES` (which includes `000-migration`). New: the same for every file, except that `packages/methodology/src/records/contracts.ts` must hold the exact text `migrationStory: "000-migration"` **exactly once** and is then checked against every pattern with that one assignment removed. A second test asserts that no other file of any of the five roots contains `000-migration`. Justification: the Product Owner's approved decision D-4, required by FR-016 and plan §1.3, which a guard written before Story 006 could not anticipate. No other pattern, root, file or literal is excepted; the exception is stricter than "allow the file" because the literal is pinned to its one assignment.

## Slice 2 gate, completed run (2026-12-10)

**Targeted verification (once, as authorized):** `npm test -- --workspace tools/distribution -- test/migration-boundary.test.ts test/assembly.test.ts test/inventory.test.ts test/publication.test.ts`: **97 of 97 passed** (the modified guard, the 191-entry inventory and assembly including the runtime closure of 131, and the publication check).

**Parent-slice gate (once):**

| Gate | Command | Result |
|---|---|---|
| build, typecheck, lint | each run alone | exit 0, 0, 0 |
| tests | `npm test -- --workspace …` (the eight workspaces; 18:22 to 18:29 UTC, about 8 minutes) | **exit 1**: 3753 executed, 3750 passed, **3 failed** |

Per workspace: `packages/schemas` 27 of 27, `packages/agents` 104 of 104, `packages/methodology` 244 of 244, `packages/core` 959 of 959, `apps/cli` 702 of 702, `apps/studio` 866 of 867, `tools/methodology` 264 of 266, **`tools/distribution` 584 of 584** (the suite runs and passes in full, with the Core record modules now reachable, which was the mandatory condition).

Failures, actual results preserved:

1. **`tools/methodology` `boundary.test.ts`, 2 tests: `Q-017`**, unchanged, accepted, deferred.
2. **`apps/studio` `test/open-step.test.ts` "ends the opener's process with the instance, and at once on a forced ending":** a fixed 2-second poll (`forced: expected true to be false`); the suite ran in parallel. No Studio, CLI or opener code was changed by this Story and no registered Issue applies. **Rerun alone, once: 5 of 5 passed.** Under `TEST_METHODOLOGY.md` §6 this is a confirmed flaky test: recorded in `tests/status/FLAKY.md`; handled as separate work; no speculative change.

**Not reported as a pass of the whole gate:** the two `Q-017` failures remain. Every other check passed, including the mandatory distribution suite. Slice 2 is completed under the Product Owner's direction that, if the remaining applicable checks pass, the slice is completed with `Q-017` as the accepted limitation.

Failed-attempt history for slice 2's gate: the first run (6 failures, classified above), the three-file rerun (one failure, a stale pin), the authorized targeted run (passed) and the authorized parent gate (only `Q-017` and one flaky test that passed in isolation).

## Slice 3 — `rdd validate`: informational record-contract warnings

### Code checkpoints (2026-12-10)

Sub-slices 3.1 and 3.2 are implemented and marked `[x]` as code checkpoints, not as a verification verdict. Sub-slice 3.3 needs no change (below).

| Sub-slice | Files |
|---|---|
| 3.1 | `packages/core/src/validation/engine.ts` (`examineRecords`: the contract set is selected by exact version equality from the shipped catalog or the seam's; `readRecords` over the run's own listing cache; each issue becomes one `warning` finding, identical ones once; an `Interrupted` error still ends the run, any other error discards the step's findings and leaves `recordsExamined` false), `types.ts` (codes `record-missing`, `record-unreadable`, `record-invalid`, `record-ambiguous`; `ValidationFinding.contract` and `label`; `ValidationRequest.recordContracts`; `ValidationResult.recordsExamined`), `report.ts` |
| 3.2 | `apps/cli/src/commands/validate-output.ts` (the wording of the four codes with the contract name and the constant label, the informational hint, `display` for every project value; the second closing statement, printed only when `recordsExamined`) |
| 3.3 | **No change.** Slice 3 adds no new first-party module (the work is in existing files), so there is nothing to declare: inventory entries **191 before, 191 after** (`core` 45, `methodology` 29). The Product Owner's gate for an inventory change was not triggered. |

Tests: `packages/core/test/validation-records.test.ts` (VC-07, VC-08: 17 tests), additions to `apps/cli/test/validate-output.test.ts` (VC-09: 5 tests) and `validate-process.test.ts` (VC-10: 3 tests through the shipped command). Fixtures in two existing CLI tests gained the new required field `recordsExamined: false` (`validate-output.test.ts` helper, `validate.test.ts` `clean` result); no assertion changed. No runtime dependency added. The existing exact-output tests of `rdd validate` are unchanged and pass.

## Slice 3 gate, first attempt (2026-12-10)

| Gate | Command | Result |
|---|---|---|
| build, typecheck, lint | each run alone | exit 0, 0, 0 |
| tests | the eight-workspace `npm test -- --workspace …` (18:34 to 18:42 UTC, about 8 minutes) | **exit 1**: 3778 executed, 3776 passed, **2 failed** |

Per workspace: `packages/schemas` 27 of 27, `packages/agents` 104 of 104, `packages/methodology` 244 of 244, `packages/core` 976 of 976, `apps/cli` 710 of 710, `apps/studio` 867 of 867, `tools/methodology` 264 of 266, `tools/distribution` 584 of 584.

The only failures are the two `tools/methodology` `boundary.test.ts` tests of the accepted, deferred, unrelated **`Q-017`**. No flaky test failed in this run. The whole gate is **not** reported as passed because of those two; every other check passed, including `tools/distribution` and every existing `rdd validate` suite.

### Final wording of the closing statement (gate: for the Product Owner's approval)

Printed only when the project's methodology version has a contract set and the record step completed (`recordsExamined`); otherwise the existing statement is unchanged, byte for byte:

> Structural validation and record-contract conformance only: the contracted records were checked for their form, not their meaning; other document content, and whether Story status and workflow progress are right, were not examined. Validation does not certify that the project is complete, consistent, current or ready for development.

Example warning (illustrative paths):

```
Warnings:
  knowledge/ongoing/v2/stories/007-x/007-x.md  record-invalid  Story stages (C1), "2. Plan": the value does not follow the record contract
      informational only; see the methodology's record contracts; nothing was changed
```

The other three messages: `record-missing` "…: the anchor, row or field was not found in the document"; `record-unreadable` "…: the document could not be read as a record"; `record-ambiguous` "…: more than one candidate was found, so no value was taken". Contract names: Story stages (C1), version status (C2), Issue registry (C3), Release Blocker registry (C4), task progress (C5), version metadata (C6), Story name (C7), Story 000 (C8), version Stories summary (C9).

**Observation outside the plan (not changed):** the `rdd validate` help text (`createValidateCommand` description) still says the command "does not read documents". For a project on a methodology version with a contract set that is no longer literally true. The plan and tasks do not include help text, `help.test.ts` pins it, and the Fundamental statements are reconciled at Reconcile, so I left it unchanged. Proposed one-sentence addition, only if you want it as part of this Story: "For a project whose methodology version defines record contracts, it also reads the contracted records for their form and reports informational warnings; it never judges their meaning."

**State:** slice 3 verification complete with `Q-017` as the only failure; **slice 3 is not checked** until the wording is approved (an Implement gate of `03-tasks.md`). Slice 4 not started. Nothing committed.

## Slice 3 completed (2026-12-10)

**Product Owner decisions:** the final closing-statement wording is **approved** (gate 3.2 satisfied). The minimal correction of `rdd validate --help` is **approved**, with its pinned assertion updated and the reason recorded, and with targeted verification only (no repeat of the whole gate for a documentation-only change). `Q-017` remains an accepted non-blocking limitation.

**Help text correction.** Old sentence (`apps/cli/src/commands/validate.ts`): "It does not read documents or judge Story status or workflow progress, and a result …". New: "It reads no document, except that for a project whose methodology version defines record contracts it also reads the contracted records, for their form only: a nonconformance is an informational warning, never an error. It does not judge Story status or workflow progress, and a result …". Reason: the old sentence is no longer true for a project with a contract set (FR-024, truthful output); nothing else in the help changed (usage, options, exit-code table).

**Assertion change (registered):** `apps/cli/test/validate.test.ts`, the golden `VALIDATE_HELP`: the same replacement of that one sentence by the three-line statement above, justified by the approved decision. No assertion was weakened: the golden stays an exact full-text comparison.

**Targeted verification (once, as authorized):** `npm test -- --workspace apps/cli -- test/validate.test.ts test/help.test.ts test/validate-output.test.ts`: **63 of 63 passed**; and `test/validate-process.test.ts test/validate-scenarios.test.ts test/process.test.ts test/smoke.test.ts`: **55 of 55 passed**.

**Slice 3 status:** checked. Verification: the first-attempt gate (only `Q-017` failing; `tools/distribution` 584 of 584) plus the targeted help runs above. The whole gate is not reported as passed because of `Q-017`. Show-Runners: none apply (no profile exists). Failed-attempt count for slice 3: 0 failed attempts beyond the accepted `Q-017`.

## Slice 4 — The methodology text

### 4.1 Canonical section drafted (2026-12-10), awaiting the Product Owner's review

Written into the **development copy** `DEVELOPMENT_METHODOLOGY.md` only (no resource under `packages/methodology/resources/` changed, no Skill edited yet):

- a new subsection `### Machine-Readable Record Contracts` at the end of §1 (anchor `#machine-readable-record-contracts`), after "Release Blocker withdrawal": status of the layer; the reading rules; state cells and the separator; the contract table C1 to C9; the registry table template `| ID | Summary | Status | Evidence |` and the Release Blocker statuses; the five results and the derived facts; the rules for writers (55 inserted lines in all);
- one pointer sentence under "Version-Level Registries" ("The registry table form, the identifier forms and the status vocabularies of both registries are defined in Machine-Readable Record Contracts"). No rule of designation, withdrawal, settlement, acceptance or Product Owner authority changed.

The text states exactly what the implemented reader does (slices 1 and 2): the same anchors, the preamble-only fields, the masked blocks, the 1 MiB bound, the separator grammar, the term sets and the derived facts. §7 is untouched.

**Gate 4.1: the exact text is presented for the Product Owner's review. Nothing else in slice 4 (the twelve Skill references, the five Skill edits, the VC-11 check) is built until it is approved.** Slice 3 is complete; slice 4 is `In Progress`, paused at this gate.

### 4.1 approved with two refinements (Product Owner, 2026-12-10)

The canonical text is approved, subject to two documentation clarifications, both applied and nothing else changed (no parser, implementation, lifecycle or verification change):

1. **Story closure kinds distinguished** in the derived facts: an ordinary Story is closed only if `6. Reconcile` reads `Completed`; Story 000 "has no `6. Reconcile` row and is closed only as its existing `Closure` field records, under its dedicated rules in §7".
2. **A new paragraph "Outside the contracts"**: Markdown content outside the contracted elements is not restricted by these contracts, may be written freely within the existing methodology rules, and is ignored by readers.

### 4.2 Skill references and edits (2026-12-10)

All in `.claude/skills/*/SKILL.md` (the development copy); no resource under `packages/methodology/resources/` changed.

- **References (twelve Skills):** one `Record contracts` bullet, linking `#machine-readable-record-contracts`, in `rdd-register-story`, `rdd-specify`, `rdd-plan`, `rdd-sandbox`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile`, `rdd-register-version`, `rdd-release-version`, `rdd-fix`, `rdd-reconcile-fix` and `rdd-migrate`. `rdd-reconcile-methodology` edits only `PRODUCT_METHODOLOGY.md` and has none. Search behind the list: each Skill was checked for the records it writes (Story hub stage cells, Version Control Hub fields and Stories row, `03-tasks.md` checkboxes, registry rows, the Story 000 hub); the other thirteenth Skill writes none.
- **Specific edits:** `rdd-reconcile` no longer says "set Story status to `Reconciled / Closed`" (the stage cell alone records closure); `rdd-implement` writes the state term first, then the separator, then the count and next action; `rdd-plan` replaces its stage-state list by the reference (PI-1); `rdd-register-version` replaces "RDD Core conventions" and "the base version's conventions" by the registry table defined in the canonical section (FR-003); `rdd-migrate` gets one reference sentence, its template and rules unchanged (FR-016).
- Removed lines in the Skills: exactly the five edited passages; none in `DEVELOPMENT_METHODOLOGY.md` (57 added lines, 0 removed): the rules for designation, withdrawal, settlement, acceptance and Product Owner authority are unchanged.

### 4.3 VC-11, development-copy form

`tools/methodology/test/record-contracts.test.ts` (6 tests): the subsection exists once inside §1; it states the status, the results, the derived facts (including the two closure kinds) and the writer rules; the terms and anchors of each of C1 to C9 equal the contract data of `@rdd-toolkit/methodology`; the Release Blocker and Issue statuses and the registry header appear once, the separator rule once, and in no Skill; each of the twelve Skills refers to the section and `rdd-reconcile-methodology` does not; the five specific edits are present. Read only from the explicit root `RDD_DEVELOPMENT_COPY_ROOT` (the repository's rule), skipped without it; the distributed form is added in slice 5.

## Slice 4 gate (2026-12-10)

| Gate | Command | Result |
|---|---|---|
| build, typecheck, lint | each run alone | exit 0, 0, 0 |
| tests | `RDD_DEVELOPMENT_COPY_ROOT=<repository> npm test -- --workspace tools/methodology --workspace tools/distribution` (18:53 to 18:54 UTC) | **exit 1**: 859 executed, 857 passed, **2 failed** |

`tools/methodology` 273 of 275: the failures are the two `Q-017` tests (accepted, deferred, unrelated). With the development-copy root named, the suites that read it **executed and passed**: `record-contracts` (6), the Migration Story's `migration-skill` (18) and `record-format` (14), and `distributed-copy` (6), alongside `accepted-version`, `accepted-structure-rules` and `integrity` against the unchanged `2.0.0` and `2.1.0` resources. `tools/distribution` 584 of 584. The whole gate is not reported as passed because of `Q-017`. No other workspace's sources changed in this slice, so the wider dependents were not rerun (the slice changed only governing text, Skill text and one new test).

**VC-15 inspection (text items and repository diff):** the methodology diff is additive only (0 lines removed), so the Release Blocker rules are unchanged; `rdd-reconcile` has no `Status:` instruction; `rdd-implement` is state-first. Under `knowledge/ongoing/` the only modifications are this Story's folder, its `v2.md` row, the Issue rows `Q-016` (Product Owner, registered before this slice) and `Q-017` (this Story's finding), and the Migration Story hub's modification that was already in the working tree at the baseline record and that this Story did not touch. No `**Status:**` line changed anywhere; nothing under `apps/studio/src`; no file of `v2/001` was edited by this Story; `architectural-direction.md` still shows D8 revised and D11; the reader's result types carry no approving, closing, resolving, withdrawing, releasing, hiding or blocking field (guarded). To be inspected again, as the final record, at the end of slice 5.

**Slice 4 completed.** Failed attempts for its gate: 0 beyond `Q-017`. Show-Runners: none apply. **Stopped before slice 5**, as directed. Slice 5 still has its single trigger: the Migration Story's parent slice 13 checked, its Implement `Completed` and the Product Owner's confirmation; the Migration Story's slice 13 is currently unchecked, and the Product Owner will address that dependency separately.

## Amendment A-1 to slice 4: agent self-validation (Product Owner, 2026-12-10)

**Authorization.** The Product Owner explicitly authorized, as a small amendment to slice 4: a concise centralized rule that agents run `rdd validate` once at the end of an applicable stage when record-contract validation is available, read the record warnings of documents they created or modified, correct unambiguous formatting violations autonomously (preserving meaning, states, evidence, decisions, approvals and authority), validate once more only if something was corrected, never validate after every edit, never repair unrelated or historical documents, never invent state or make semantic changes, continue without blocking when validation is unavailable or a violation cannot be corrected safely, and escalate only for a genuine Product Owner decision. Reuse the existing validator and canonical section; no new command, script, dependency or automated repair mechanism; no separate Story; only targeted documentation verification; stop before slice 5.

**Done.**

- `DEVELOPMENT_METHODOLOGY.md`: one paragraph, **"Agent self-validation"**, at the end of the canonical subsection (after "Rules for writers"), carrying every element above. The development copy diff is now 59 added lines, 0 removed.
- The twelve Skills: the existing `Record contracts` bullet gains one sentence, "At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once." `rdd-reconcile-methodology` has none. No Skill restates the procedure (guarded).
- Traceability: `01-spec.md` gains Amendment A-1 with FR-030 and AC-034 (and its coverage row); `02-plan.md` §1.7 gains an Amendment A-1 bullet; `03-tasks.md` slice 4 gains the amendment bullet, FR-030 and AC-034 in its requirements, and the coverage tables now count 30 FR and 34 AC (two now-stale "none is delivered or verified yet" statements in the coverage section corrected to say that a requirement counts only when its parent slice is checked); the hub records the decision.
- VC-11 (`tools/methodology/test/record-contracts.test.ts`) gains one test: the rule's elements appear once in the canonical section, each of the twelve Skills applies it by reference and none restates it, and `rdd-reconcile-methodology` has none.

**Targeted verification only, as authorized** (`RDD_DEVELOPMENT_COPY_ROOT=<repository> npm test -- --workspace tools/methodology -- test/record-contracts.test.ts test/migration-skill.test.ts test/record-format.test.ts`): **39 of 39 passed** (7 record-contracts, 18 migration-skill, 14 record-format). The full regression gate was not repeated for this documentation-only amendment.

**Note for later.** The rule says to run `rdd validate` "when it is available and its report says that record-contract conformance was examined". Until methodology `2.2.0` is frozen (slice 5) no real project is on a version with a contract set, so in practice the rule is inert until then; the wording needs no change at the freeze.

**Stopped before slice 5.**

## Product Owner decision: Story 006 is paused before slice 5 (2026-12-10)

**Amendment A-1 accepted.** The Product Owner accepted the agent self-validation amendment.

**Decision.** Story 006 is **paused before slice 5**. Studio development continues using the implemented record-contract layer and the evolving development methodology, before methodology `2.2.0` is frozen.

**State preserved (nothing changed by this decision):**

- **Completed:** parent slices 1, 2, 3 and 4 (4 of 5), with Amendment A-1 applied in slice 4. Implement is `In Progress`, not `Completed`.
- **Not done, by this decision:** slice 5 (the `2.2.0` freeze, the update path and the closing checks) is not started. Its single trigger is unchanged: the Migration Story's parent slice 13 checked, its Implement `Completed` and the Product Owner's confirmation. Reconcile is not started.
- **Not done, explicitly:** methodology `2.2.0` is not frozen; the project methodology manifest and every `2.0.0` and `2.1.0` resource, ledger entry, rule set and fixture are unchanged; no file of the Migration Story was modified by this Story; Story 006 is **not** marked completed (hub stage 5 `In Progress`, stage 6 `Not Started`, the Version Control Hub row stays `Not Completed`); nothing is committed.
- **Outstanding verification limitations, preserved as recorded above:**
  - `Q-017` (two `tools/methodology` guard failures caused by the untracked Sandbox file, accepted and deferred, not caused by this Story) remains in every gate result;
  - slice 1 was completed without a `tools/distribution` run (its setup could not start until the first Core importer existed); that suite ran and passed in full (584 of 584) from slice 2 on;
  - the `2.2.0`-dependent checks remain for slice 5: VC-11 in its distributed form, VC-12 (the `rdd update` path), VC-14 in full, the closing repository inspection (VC-15, final) and the `2.2.0` digests; the Amendment A-1 rule is inert for real projects until `2.2.0` exists;
  - the confirmed flaky test `apps/studio` `open-step.test.ts` is recorded in `tests/status/FLAKY.md`, and `Q-012` stays tracked.
- **What the paused state means in practice:** the reader, the `rdd validate` warnings and the canonical contract text exist in the working tree and run for any project whose manifest declares `2.2.0` or against a development copy; a real project on the bundled `2.1.0` sees no record-contract behavior (SD-1) until the freeze.
- **Evidence kept:** the first-attempt gate records, every failure with its classification, the assertion change register, the inventory counts (190 after slice 1, 191 after slice 2, unchanged in slice 3) and the approval decisions D-1 to D-5 are all in this log; the working tree is uncommitted.

No further implementation or verification was performed for this decision.

## Slice 5, entry gate 5.1 (2026-12-14, Tasks revision 3 approved the same day; Implement directed by the Product Owner)

**The trigger of plan §6.1 (revision 4), re-read.** The three conditions are recorded in Story v2/001's `03-implementation-log.md` ("Correction package 3 applied to the development copy and the preparation procedure (2026-12-14)" and "Product Owner acceptance of correction package 3; Story v2/006 trigger conditions confirmed; Story suspended (2026-12-14)"): applied; verified deterministically; confirmed in the Product Owner's words. N-3 and real-agent acceptance are not conditions (R4-2, R4-4).

**What they describe, recomputed.** Current commit `662bce961dbb8beddb4135d8902c6c0650a70759`, uncommitted tree.

| File | SHA-256 (recomputed now) | Recorded by v2/001 |
|---|---|---|
| `docs/preparing-an-existing-project.md` | `52d8fbe94fb8e9d2e25b3a03791cde4cc7009e28ec6c8d7ce2a677bc34f4d0c4` | `52d8fbe9…d0c4`: equal |
| `DEVELOPMENT_METHODOLOGY.md` | `a28a9c12a94a3fbf6a70738290d0497daec344ca933ea7ac49e064de1a91d39f` | `a28a9c12…d39f`: equal |
| `.claude/skills/rdd-migrate/SKILL.md` | `30b98a76e4cbf4c7281498793093c7c854980a10c07d98d7f3b1df2119274b94` | `30b98a76…4b94`: equal |

**The `2.1.0` resources and manifests.** `git status` shows nothing changed under `packages/methodology` or `tests/fixtures` at entry; the `verify` check and the ledger identity `6b9aa108…3598` agree. The DC-7 listing digest `29b43a40…e62e` of Story v2/001 could not be recomputed byte-for-byte because that entry does not record how the listing was formed; the two checks above (an unmodified tree under `packages/methodology` and the ledger identity) stand in for it, and my own listing of the 20 files (sha256 of the listing `38c833be…5765`, kept in the scratch directory) is the baseline for this slice. **Stated, not hidden: this is a substitution for one recorded check; the Product Owner may require the original form.**

**Working-tree baseline, classified (plan §6.1.2).**
- **Story 006:** the hub, `02-plan.md` (revision 4) and `03-tasks.md` (revision 3) of this Story; the files of slices 1 to 4 are committed and so are not in the diff.
- **Story v2/001's package 3 (recorded in its log):** `DEVELOPMENT_METHODOLOGY.md`, `.claude/skills/rdd-migrate/SKILL.md`, `docs/preparing-an-existing-project.md`, `tools/methodology/test/{record-format.test.ts,migration-skill.test.ts,migration-skill-checks.ts}`, and in its folder the hub, `02-plan.md`, `03-implementation-log.md`, `03-tasks.md` and the new `03-package-3-proposal.md`.
- **Other recorded work:** Story v2/012 (its folder, `v2.md`), the registry rows of `Q-023`, `Q-024`, `RB-003`, `RB-004` and `RB-005` in `ISSUES.md` and `RELEASE-BLOCKERS.md`, and `tests/status/TEST-STATUS.md` (generated).
- **Observed, not mine:** one `rdd studio --no-open` process of the `apps/cli` suite from earlier runs (Issue `Q-018`) and three `test-cli.mjs` processes about two days old were running at entry. Studio processes were not started by this session; none was stopped.

**Checks of slices 3 and 4 and the methodology suites, on the then-current state** (`RDD_DEVELOPMENT_COPY_ROOT=<repository> npm run test -- --workspace tools/methodology --workspace packages/methodology --workspace packages/core --workspace apps/cli`, one run, no edit during it): **2231 executed, 2230 passed, 1 failed**, recorded at `662bce961dbb / dirty:5fe32e70303f`. By workspace: `tools/methodology` 286 of 287, `packages/methodology` 244 of 244, `packages/core` 979 of 979, `apps/cli` 721 of 721.

**The one failure is the expected one, and it is the only one:** `tools/methodology` `record-format.test.ts` › "the preparation-record format is one text in two places (unconditional for the distributed copy)" › "the block in the distributed methodology is byte-identical to the block in the bootstrap procedure" (decision PD3-1, accepted by the Product Owner on 2026-12-14). Both `Q-017` guard tests passed. The gate passes with the expected failure named. `npm run build` had passed (cached) immediately before.

## Slice 5, sub-slice 5.2: the `2.1.0` capture, the resources, `regenerate`, the `2.2.0` rule set (2026-12-14)

**1. The `2.1.0` project captured first, with the unchanged Toolkit** (the build of this tree, whose bundled methodology was still `2.1.0`): `node apps/cli/bin/rdd.js init --agent claude-code` in an empty temporary directory ("Initialized with methodology 2.1.0 and integration claude-code: 38 created"). Stored as an inert, byte-exact fixture `tests/fixtures/historical/methodology-2.1.0-claude-code-project/` (19 files, 19 directories, `fixture.json`, each file as `<path>.resource`). **Its resource-set identity equals the ledger's `2.1.0` identity `6b9aa108941feb3f51e38a75a76db63262362f8d53e2875e6a5e9077a99d3598`.** `apps/cli/test/historical-fixture.ts` gained a `methodologyVersion` option (default `2.0.0`, so every earlier use is unchanged), the pinned `IDENTITY_2_1_0` and `WITH_INTEGRATION_2_1_0`; `historical-fixture.test.ts` gained four tests for the new capture (authenticates; records `2.1.0` with 4 + 14 resources and 13 Skills; the canonical 84-byte four-import pointer; refused as a `2.0.0` project and refused when a byte changes). Run through `npm test`: **17 of 17 passed** (`apps/cli`, recorded at `662bce961dbb / dirty:fc81d357b615`). No existing assertion changed.

**2. The resources copied** from the development copy, byte for byte: `DEVELOPMENT_METHODOLOGY.md` and 12 Skills (all but `rdd-reconcile-methodology`, identical already). `AGENTS.md` (template), `PRODUCT_METHODOLOGY.md` (template) and `TEST_METHODOLOGY.md` are unchanged (the development `AGENTS.md` last changed in the commit of `2.0.0`; the template differs from it only in §2 and §6 by design). **17 resources: 13 changed, 4 identical.**

**3. `regenerate --version 2.2.0`:** manifest written (17 resources), ledger entry added. `git diff` of `version-ledger.json` is one added entry (`2.2.0`, identity `b0219975e47cdebdee2c6ca562a2f825a29c8ee95cc63a0f82092f8aca6b307e`); the `1.0.0`, `2.0.0` and `2.1.0` entries are untouched (`6b9aa108…` still equals the pin).

**4. The `2.2.0` structural rule set** added to `packages/methodology/src/structure/rule-sets.ts`: the `2.1.0` layout with `methodologyVersion` `2.2.0` (30 added lines, no existing line changed). Identity **`6260c50bf3b5079b5420f132491b55987a13f9788251ecd06bfcd838e9311eb1`**; the `2.0.0` and `2.1.0` identities recomputed and unchanged (`ac41292a…`, `b75e0199…`).

**5. `locations`:** identity `b01c5dbe14bb2130804a362f2001c2b9ae0ed27623a2a1837e8502bc2099f496`, **`Accepted: yes`**, unchanged. `verify --development-copy --include-templates`: **one difference, `AGENTS.md` (the template, by design)**; before `regenerate` it listed the stale manifest sizes only.

**6. PD3-1 observed.** Immediately after the copy and `regenerate`, before any other edit: `RDD_DEVELOPMENT_COPY_ROOT=<repository> npm run test -- --workspace tools/methodology -- record-format`: **22 of 22 passed**, recorded at `662bce961dbb / dirty:de9c8bb3a3ec`; the previously red test is green. **Its body is unchanged:** `git diff HEAD` of `record-format.test.ts` is 85 added lines and 0 deleted or changed (package 3's added tests, as v2/001 recorded); the invariant holds because the `2.2.0` §7.10 block is the development copy's block, which equals the procedure's.

**Now stopped at gate 5.3.** The `2.2.0` digests and the resource-by-resource list are presented to the Product Owner. Not pinned: `accepted-structure-rules.test.ts` ("holds no rule set that has not been accepted here") and `accepted-version.test.ts` carry no `2.2.0` pin until approval, and the bundled-version literals of the tests are not yet changed, so a full test run is expected to fail on exactly those until then. No candidate was built.

## Slice 5, gate 5.3: the identities approved and pinned; the bundled-version literals reconciled; the distributed DC-6 added (2026-12-14)

**Approval (the Product Owner, gate 5.3).** The `2.2.0` ledger identity `b0219975e47cdebdee2c6ca562a2f825a29c8ee95cc63a0f82092f8aca6b307e` and the structural rule-set identity `6260c50bf3b5079b5420f132491b55987a13f9788251ecd06bfcd838e9311eb1` are approved. **The DC-7 substitution is accepted on a condition:** the historical accepted fingerprints must stay unchanged and the corresponding deterministic integrity checks must pass; and **the original listing digest `29b43a40…e62e` is not described as independently reproduced.** It was not: it could not be recomputed byte for byte (the method is not recorded). What stands in for it is that `packages/methodology` was unmodified at entry, that the ledger identity `6b9aa108…3598` and the `1.0.0`, `2.0.0` and `2.1.0` ledger entries and rule-set identities are unchanged, and that the `accepted-version`, `accepted-structure-rules`, `accepted-update-locations` and `distributed-copy` checks pass (run below).

**Pinned.** `tools/methodology/test/accepted-structure-rules.test.ts`: the `2.2.0` entry added. `tools/methodology/test/accepted-version.test.ts`: the `ACCEPTED_2_2_0` anchor and its test added. Nothing existing in either file changed.

**Added: the distributed form of DC-6 (PD3-2; Tasks revision 3, approved).** `migration-skill.test.ts`, three tests in a `describe` of the distributed copy read through Core: the distributed Skill and §7.6 item 2 pass `searchRuleProblems`; a distributed Skill with one statement removed makes the check name exactly that statement (two cases); the existing prohibition is kept in the distributed copy. **Deterministic text checks, not real-agent security acceptance; they do not re-verify F-6 (`Q-024`, `RB-005`).**

**Added: VC-11 in its distributed form (FR-018).** `record-contracts.test.ts` now runs its unchanged checks twice, once against the development copy (explicit root, as before) and once against the distributed copy read through Core (no root, never skipped); one added test says that the ledger records the contract set's version, that the manifest declares it and that it is `2.2.0`.

**Added: VC-12 as SC-006** in `apps/cli/test/update-scenarios.test.ts` (the captured `2.1.0` project, authenticated, with four Knowledge documents added; previewed with nothing written; updated by the existing confirmation; every bundled resource byte-equal in the project; the `knowledge/` snapshot of type, size, mode, mtime and digest identical; `.rdd` holds only the manifest; then up to date and valid; the help lists the seven existing commands only and `update` has the one option `--confirm`).

**Assertion change register** (each existing assertion or title that changed: never weakened; each was made stale by the approved decision to bundle `2.2.0`, and each follows the `2.0.0` to `2.1.0` precedent of Story v2/001). Expected values come from the bundled `2.2.0` and, for the preview counts, from a read-only preview of the authenticated `2.0.0` and captured `2.1.0` projects in a scratch directory.

| # | File | Old | New | Reason |
|---|---|---|---|---|
| 1 | `apps/cli/test/update-scenarios.test.ts` | the bundled version `2.1.0` at 10 places (the header line `Methodology: project 1.0.0, bundled 2.1.0`, the manifest version, "Already up to date with methodology 2.1.0" at four places, the "later" refusal text, two `writeEarlierProject(..., { version: "2.1.0" })` calls that make a project **equal** to the bundle, and the regexp `to 2\.1\.0`) | `2.2.0` | the bundled version |
| 2 | `apps/cli/test/update-process.test.ts` | `2.1.0` at 3 places and the regexp `1\.0\.0 to 2\.1\.0` | `2.2.0` | the bundled version |
| 3 | `apps/cli/test/migration-update-scenarios.test.ts` | `2.1.0` at 10 places (header comment, SC-001 and SC-002 titles, "Initialized with methodology", `getMethodologyVersion`, manifest version, preview header, "Already up to date") and the regexp `2\.0\.0 to 2\.1\.0` | `2.2.0` | the bundled version |
| 4 | the same, SC-002 | `rdd-fix` Skill row expected ` current `; counts `3 replace, 1 create, 13 current, 1 keep`; title "the release Skill" | ` replace `, with a new check that `rdd-reconcile-methodology` is ` current `; `13 replace, 1 create, 3 current, 1 keep`; "eleven Skills (the release Skill among them)" | `2.2.0` changes 11 Skills and `DEVELOPMENT_METHODOLOGY.md` relative to `2.0.0`; only `rdd-reconcile-methodology`, `PRODUCT_METHODOLOGY.md` and `TEST_METHODOLOGY.md` are still equal (total unchanged: 18) |
| 5 | `tools/distribution/test/matrix.test.ts` | `parsed.version` `2.1.0`; `bundled 2.1.0`; "Already up to date with methodology 2.1.0"; counts `3 replace, 1 create, 14 current`; `Updated: ... 2.0.0 to 2.1.0: 3 replaced, 1 created, 14 current` | `2.2.0`; `13 replace, 1 create, 4 current`; `... to 2.2.0: 13 replaced, 1 created, 4 current` | the bundled version and content (the unmodified `2.0.0` project: `AGENTS.md` is also current) |
| 6 | `tools/distribution/test/methodology-content.test.ts` | title and manifest version `2.1.0`; `IDENTITY_2_1_0` = `6b9aa108…3598`; the mutation `"methodologyVersion": "2.1.0"` to `2.1.1`; the ledger mutation of `"version": "2.1.0"` to `7.7.7` | `2.2.0`; `IDENTITY_2_2_0` = `b0219975…307e`; `2.2.0` to `2.2.1`; `"version": "2.2.0"` to `7.7.7` | the bundled version and identity; the two mutations still remove the version the bundled manifest declares |
| 7 | `tools/distribution/test/migration-contract.test.ts` | check (d): "while the resources are those of 2.1.0"; manifest text containing and replacing `"methodologyVersion": "2.1.0"` | `2.2.0`, replaced by `2.0.0` as before | the bundled version |
| 8 | `packages/core/test/validation-records.test.ts` | `RULES_FOR_2_2_0` = the `2.1.0` rule set re-labelled `2.2.0` (a stand-in that would now give two `2.2.0` sets) | `RULES_FOR_2_2_0` = `STRUCTURE_RULE_SETS` (the shipped catalog); header comment updated | the `2.2.0` rule set exists |
| 9 | `tools/methodology/test/record-contracts.test.ts` | one suite, development copy only | the same assertions, unchanged, as `defineChecks`, run for the development copy and the distributed copy | VC-11 final form |

**Reviewed and deliberately not changed.** They use `2.1.0` as synthetic data or an injected value, not as the bundled version: `apps/cli/test/validate-output.test.ts` (an injected context `projectVersion 2.2.0, bundledVersion 2.1.0`); `packages/core/test/update-plan.test.ts` and `update-concurrency.test.ts` (an injected scenario version); `packages/core/test/records-project.test.ts` and `packages/methodology/test/records.test.ts` and `structure.test.ts` (lists of versions without a contract set or rule set: `2.2.0` is in none); `apps/studio/test/records*.test.ts` (the `bundledVersion` test hook); `tools/methodology/test/accepted-update-locations.test.ts` (a comment; the accepted set is unchanged).

**Checks run after these edits:** `npm run typecheck` exit 0; `npm run lint` exit 0; `RDD_DEVELOPMENT_COPY_ROOT=<repository> npm run test -- --workspace tools/methodology --workspace packages/methodology`: **543 of 543 passed** (299 and 244), recorded at `662bce961dbb / dirty:976d07b2c0a5`: this includes `accepted-version`, `accepted-structure-rules`, `accepted-update-locations`, `distributed-copy`, `record-format` (PD3-1 green), the distributed DC-6 and VC-11. Not yet run: `packages/core`, `apps/cli`, `apps/studio`, `tools/distribution` after the literal changes; the full gate below runs all of them.

## Slice 5, full gate, attempt 1 (2026-12-14 / 2026-12-15): failed, 27 of 4,712 (classified; strike 1 for each failing check)

`RDD_DEVELOPMENT_COPY_ROOT=<repository> npm test` (preceded by `npm run build` exit 0, `npm run typecheck` exit 0, `npm run lint` exit 0, each on its own and after the last edit). **4,712 executed, 4,685 passed, 27 failed**, recorded at `662bce961dbb / dirty:1b23cb92c5ea`, 7 min 49 s. By workspace: `apps/cli` 717 of 726 (9 failed), `apps/studio` 1,559 of 1,561 (2), `packages/core` 964 of 979 (15), `tools/distribution` 588 of 589 (1); every other workspace passed, `tools/methodology` 299 of 299 and `packages/methodology` 244 of 244 included. **PD3-1 is green in this run** (`record-format.test.ts` passed in `tools/methodology`).

**Classification (TEST_METHODOLOGY §6), before any change.**

| Class | Count | Failures | Cause |
|---|---|---|---|
| **Flaky** (already registered) | 1 | `apps/cli` `studio-terminal-scenarios.test.ts` SC-002 "faithful input, output and resize under load": the echo latency p95 **66.97 ms against the 50 ms bound** | Issue `Q-014`, a load-dependent timing assertion of Story v2/004, listed in `tests/status/FLAKY.md`. Nothing in this slice touches Studio or the terminal. **Not investigated, not changed (Product Owner direction: Q-014 is not in scope).** |
| **Out-of-date test** (an approved behavior change makes the premise stale) | 26 | below | The bundled methodology is now `2.2.0`, which has a record contract set. Every test whose project is initialized by the bundled Toolkit now has a live record layer (`rdd validate` reads the contracted documents and prints informational record warnings and the second statement; Studio reads records; the `2.2.0` rule set now applies to a `2.2.0` manifest). These tests were written when that was not so (SD-1) |
| **Real bug** | 0 | none found: each failure was traced to the premise above | |

The 26, with the reason each failed and the corrected premise:
- **`packages/core` (15), validation-layout (13 tests), validation-access (2), validation (1):** the helpers `validated` and `validateTraced` run the engine on a project at the bundled version, so the record layer now also ran (record warnings in `findings`, contracted documents opened). **They test the structural validator, as they always did.**
- **`packages/core` validation-records (1):** the "unreadable" document of the test was a directory; with the `2.2.0` rule set present, a directory in place of a required file is also a layout error, so `errors` was 1, not 0.
- **`apps/cli` validate-scenarios (2), SC-001 and SC-002:** the "valid project" holds arbitrary text as its version hubs, registries and Story hubs; they now draw record warnings, and the closing statement is the record variant.
- **`apps/cli` validate-process (4):** the test that the command opens no Knowledge file (the command now reads the contracted record documents); two tests whose `2.2.0` project had no `RELEASE-BLOCKERS.md` or `stories/` (a layout error, now that `2.2.0` has a rule set, where before there was none); and the test that a project "on the bundled methodology" has no record line (the bundled methodology now has a contract set).
- **`apps/cli` migration-update-scenarios SC-001 (1):** its Story 000 fixture holds non-conforming documents, which now draw record warnings that name `000-migration`.
- **`apps/cli` update-scenarios SC-006 (1, my own new test):** its Knowledge fixture lacked `RELEASE-BLOCKERS.md`, a layout error on a `2.2.0` project.
- **`apps/studio` (2):** `documents-archive` "no archive in a project whose methodology has no record contract" and `records-delivery` "reads `unsupported` for the project as initialized (the bundled version)" both took a project initialized by the real Toolkit to be one without a contract.
- **`tools/distribution` matrix (1):** the hard-coded resource-set identity `6b9aa108…3598` (a literal I did not find by search, because it is not the text `2.1.0`).

**Corrections made (attempt 1 to attempt 2), each registered below; no assertion deleted, skipped or weakened:**
1. `packages/core/test/validation-helpers.ts`: `validated` and `validateTraced` default to `recordContracts: []` (the seam the A/B check of `validation-records.test.ts` already uses), so the structural suites test the structural validator as before; a test that wants the layer passes `recordContracts`. 
2. `validation-records.test.ts`: the unreadable document is a file that is not valid UTF-8 (rule 5), still `record-unreadable`.
3. `apps/cli/test/records-fixtures.ts` (new): the smallest conforming version hub, registry, Story hub and Story 000 hub. `validate-scenarios.test.ts` `buildProject`, `migration-update-scenarios.test.ts` SC-001 step 4 and `update-scenarios.test.ts` SC-006 use them: the "valid project" is now valid in its records too. SC-001's expected closing statement is the record variant (its literal text is copied from the command's output, not imported).
4. `validate-process.test.ts`: the opened-file test now allows exactly the contracted record documents under `knowledge/` and no other file (**stricter than "none"**: each Knowledge file opened must be one of seven named documents); the `2.2.0` project gains `RELEASE-BLOCKERS.md` and `stories/`; the "no record line" test uses a `2.1.0` project (a methodology with no contract set), which is what its title always meant.
5. `apps/studio/test/documents-archive.test.ts`: `null` ("a methodology with no record contract") declares `2.1.0`. `records-delivery.test.ts`: the bundled-version project is read (`status: read`, `development: false`).
6. `tools/distribution/test/matrix.test.ts`: the identity literal is the `2.2.0` one.

## Slice 5, attempt 2 of the `packages/core` validation checks: failed; the 2-strike circuit breaker stops the slice (2026-12-15)

**What was run (attempt 2 of the failing core checks, once):** `RDD_DEVELOPMENT_COPY_ROOT=<repository> npm run test -- --workspace packages/core -- validation` (the five `validation*` files): **100 executed, 96 passed, 4 failed**, recorded at `662bce961dbb / dirty:a0c60bfb9b1c`. The attempt followed the correction of attempt 1 (helpers `validated` and `validateTraced` default to `recordContracts: []`; the unreadable document of `validation-records.test.ts` became invalid UTF-8). The 11 other tests that failed in attempt 1 in these files, and the unreadable-document test, now pass.

| Test | Attempt 1 | Attempt 2 | Cause (read from the trace; nothing rerun) |
|---|---|---|---|
| `validation-layout.test.ts` › "an entry that appears after the listing is found by the one extra listing, not reported as a variant (Q-002)" | failed | **failed again (strike 2: STOP)** | the test calls `runValidation` directly with its own file system, so the helper default did not reach it: the record layer still ran and added 7 `record-*` warnings (`findings` expected `[]`) |
| `validation-access.test.ts` › "ends as interrupted at every n-th filesystem operation, changes nothing, and completes when the signal never fires" | not failed in attempt 1 | **failed (strike 1)** | four direct `runValidation` calls (lines 74, 87, 93, 147) do not pass the seam; the layer adds operations after the structural traversal, so the test's operation count (`total`, taken from the helper run, where the layer is now off) is smaller than the direct run's: "abort at operation 75: expected `interrupted` to be `validated`" |
| `validation-records.test.ts` › "validates through the public entry with the shipped catalog and the shipped bundle" | not failed in attempt 1 | **failed (strike 1)** | **caused by my correction**: it calls `validated(root)` and expects `recordsExamined` true, so it relies on the helper being the public entry with the layer on; the new default turned the layer off |
| `validation.test.ts` › "the same project validated through the public entry point gives the same result" | not failed in attempt 1 | **failed (strike 1)** | **caused by my correction**: it compares `validated(root)` (now layer off) with a direct `validateProject` (layer on): `recordsExamined` false against true |

**Root cause of the failed attempt 2.** The correction was applied in the wrong place. Changing the default of the shared helpers reaches only the tests that call the helpers, and it silently changes what two tests that use the helpers as "the public entry with the shipped catalog" prove. The structural suites call the engine in three ways (the helper, the traced helper and `runValidation` or `validateProject` directly), so a helper default cannot be the single point of correction.

**Not done, by the circuit breaker (TEST_METHODOLOGY §4):** no further attempt of these tests; no edit after the failure; the three checks of the other workspaces corrected in attempt 1 (`apps/cli`, `apps/studio`, `tools/distribution`) were **not rerun** and stay at strike 1 each; the full gate was not rerun. The corrected files stay in the working tree as they are.

**Proposed correction for the Product Owner's direction (not applied).**
1. Restore `validated` and `validateTraced` to their earlier meaning (the public entry as the engine sees it, layer on).
2. Pass `recordContracts: []` explicitly at the structural call sites only: the `validation-layout.test.ts` calls (the file tests layout; one local wrapper), the four direct `runValidation` calls of `validation-access.test.ts` and its `validateTraced` calls, and the `validateTraced` call of `validation.test.ts` line 478, each with a one-line reason; the tests that mean the layer on (`validation-records.test.ts` 192 and `validation.test.ts` 62) stay as they were.
3. Register the changes. Then one rerun of the five core files and of the files of the other workspaces, then the full gate once.

**The failure that is not mine, stated again.** `studio-terminal-scenarios.test.ts` SC-002 (Issue `Q-014`) failed in attempt 1 (66.97 ms against 50 ms) and has not been rerun; it is outside this slice's scope. If it fails again in the full gate, that gate cannot pass without a Product Owner decision on `Q-014`.


## Slice 5, the corrective verification cycle authorized by the Product Owner (2026-12-15)

**Authorization (quoted in substance).** The Product Owner approved the proposed correction (restore the shared helpers; disable the record layer explicitly only at structural call sites where record-layer behavior is outside the test's purpose; preserve and verify every test that exercises the shipped `2.2.0` record layer), asked that every assertion change be registered and justified, and authorized **one** additional cycle: run the affected files once; if they pass, run the full suite once; **do not modify Q-014, raise its threshold, skip its assertion or accept its failure automatically**; stop and report exact results if anything unexpected remains or Q-014 fails again; do not touch the approved `2.2.0` identities; no Reconcile; no commit, push or publish.

**Correction applied (before any run).**
1. `packages/core/test/validation-helpers.ts` is **restored to its committed content** (`git checkout`; the file has no diff). `validated` and `validateTraced` mean again what they always meant: the public engine entry as the engine sees the project, with the record layer live whenever the bundled methodology has a contract set.
2. The record layer is switched off with the seam that already exists (`recordContracts: []`, the one the A/B check of `validation-records.test.ts` uses), explicitly, at the call sites of three structural files only. In none of them is the layer the subject of the test.

| # | File | Change | Why it is not a weakening |
|---|---|---|---|
| 1 | `validation-layout.test.ts` | one local constant `STRUCTURE_ONLY` and two local wrappers `validated` / `validateTraced` that add `recordContracts: []` to every helper call; the one direct `runValidation` call of the Q-002 test and the two of the case-sensitivity test (`notVerified` codes) add `...STRUCTURE_ONLY`; the imports are renamed (`validated as validatedWithRecords`, …). **No expectation changed.** | The file tests the layout rules (existence, type, variant names, one extra listing). Its expectations (`findings` equal `[]`, exact `layout-*` keys, exact `notVerified` codes) are the structural validator's and are unchanged; they held before the freeze because the bundled methodology had no contract set, which is the state this restores for these calls. The layer's own behaviour is asserted in `validation-records.test.ts` |
| 2 | `validation-access.test.ts` | the same two wrappers and constant, and `...STRUCTURE_ONLY` on every direct `runValidation` call (the abort-before-start test, the every-n-th-operation test with its three runs, and the traversal-interruption test) so that the operation count taken from the traced helper and the direct runs agree | The file asserts what the structural validator touches (no Knowledge file opened, bounded probes, linear work per Story folder) and how a run is interrupted at every operation. With the layer on, contracted documents are opened and operations are added, which is exactly what these assertions forbid for the structural run. The interruption property **of the record layer** is covered by `validation-records.test.ts` (an interruption inside the layer ends the run); no assertion here changed |
| 3 | `validation.test.ts` | the one `validateTraced(root)` call of "with equal versions a record outside the examinable set is a discrepancy and is never examined, opened or listed" gains `{ recordContracts: [] }` (a three-line comment says why). **No expectation changed.** | The test proves that the manifest never widens the set of files read. With the layer on it would legitimately open the contracted Knowledge documents, which is not what it examines |

**Kept as they were (these exercise the shipped `2.2.0` layer, and still run it):** `validation-records.test.ts` (including "validates through the public entry with the shipped catalog and the shipped bundle", which asserts `recordsExamined` true) and `validation.test.ts` "the same project validated through the public entry point gives the same result" (helper with the layer on against a direct `validateProject`). Every other `validated` / `validateTraced` call in `validation.test.ts` is unchanged and runs with the layer on. Earlier corrections of attempt 1 that are not in the shared helpers (`validation-records.test.ts` unreadable document, `apps/cli` fixtures, `apps/studio`, `tools/distribution` literal) are unchanged by this cycle.

**Checks after the edits and before the run:** `npm run typecheck` exit 0; `npm run lint` exit 0.

## Slice 5, the corrective cycle: result, and a second stop by the circuit breaker (2026-12-15)

**Run (the authorized one run of the affected files; each file once; `RDD_DEVELOPMENT_COPY_ROOT=<repository>`; every run recorded in `TEST-STATUS.md` at `662bce961dbb / dirty:3065c5692c06`):**

| Workspace | Files | Executed | Passed | Failed |
|---|---|---|---|---|
| `packages/core` | the four files matched by the `validation` filter (`validation`, `validation-access`, `validation-layout`, `validation-records`) | 100 | **100** | 0 |
| `apps/cli` | `migration-update-scenarios` | 7 | 7 | 0 |
| `apps/cli` | `update-scenarios` (includes SC-006, VC-12) | 16 | 16 | 0 |
| `apps/cli` | `validate-process` | 14 | 13 | **1** |
| `apps/cli` | `validate-scenarios` | 5 | 5 | 0 |
| `apps/studio` | `documents-archive` | 22 | 22 | 0 |
| `apps/studio` | `records-delivery` | 8 | 8 | 0 |
| `tools/distribution` | `matrix` | 62 | 62 | 0 |

The three failures of the previous attempt that the helper default had caused (`validation-records` shipped catalog and bundle, `validation.test` public entry, the interruption test) and the Q-002 test **pass**, with the layer still live in the two tests that mean it (`recordsExamined` true in "validates through the public entry with the shipped catalog and the shipped bundle"). The 26 premises of attempt 1 are corrected in every file except the one below.

**The one failure.** `apps/cli/test/validate-process.test.ts` › "what is opened and listed (AC-010)" › "lists exactly the directories of the project contract and the Knowledge traversal, opens only the manifest, recorded files and the contracted record documents, and never opens another Knowledge file": `AssertionError: opened knowledge/ongoing/v1/v1.md: expected false to be true`. It failed in attempt 1 with the same message (strike 1) and fails again after the correction (**strike 2: STOP**).

**Root cause (read from the test source; nothing rerun).** In attempt 1 I changed only the *later* assertion of the test (the one about `knowledge/` files, now an allowlist of seven named contracted documents). The *earlier* loop at `validate-process.test.ts:156`, `for (const file of opened) expect(permitted.has(file), ...)`, still requires **every** opened file, Knowledge documents included, to be the manifest, a recorded resource or `CLAUDE.md`; the first contracted document opened (`knowledge/ongoing/v1/v1.md`) fails it, and the later assertion is never reached. The message is the same in both attempts for that reason. The cause is an incomplete correction of mine, not a product defect: the shipped command opens exactly the seven contracted documents and nothing else under `knowledge/`.

**Not done, as the authorization requires:** no further attempt of this test; **the full repository suite was not run** (the condition "if they pass" was not met); no edit after the failure other than this record and the hub cell; `Q-014` was not touched, not rerun and not evaluated (it can only be seen in the full suite).

**Proposed correction for the Product Owner's direction (not applied).** Change line 156 to apply to the files outside `knowledge/` only (`for (const file of opened.filter((f) => !f.startsWith("knowledge")))`), leaving the allowlist assertion below it, which is the stricter check on Knowledge files, as the only rule for them. No expectation is removed: the set of files that may be opened is unchanged and every Knowledge file is still checked against the seven named documents. Then one rerun of this file and, if it passes, the full suite once, then 5.4.

## Slice 5, the last authorized corrective cycle: the assertion change (2026-12-15)

**Authorization (in substance).** The Product Owner approved the proposed correction of `validate-process.test.ts` on four conditions (restrictions on files outside `knowledge/` intact; the exact seven-document allowlist still enforced; unexpected Knowledge access still fails; no production code or security guarantee changed), and authorized one run of that file and, only if it passes, one run of the full suite. **If any test fails, `Q-014` included, stop and report; no further corrective cycle or rerun.** The `2.2.0` identities stay as approved; no Reconcile; no commit, push or publish.

**Assertion change registered.**

| # | File | Before | After | Justification |
|---|---|---|---|---|
| 10 | `apps/cli/test/validate-process.test.ts` (test "lists exactly the directories … opens only the manifest, recorded files and the contracted record documents, and never opens another Knowledge file", line 156) | `for (const file of opened) expect(permitted.has(file)).toBe(true)`: every opened file, Knowledge documents included, had to be the manifest, a recorded resource or `CLAUDE.md` | the same assertion over `opened.filter((f) => !f.startsWith("knowledge"))`, with a one-line comment | The loop contradicted the assertion right below it (the seven-document allowlist for Knowledge files), which attempt 1 introduced and which the loop prevented from ever being reached. Files outside `knowledge/` keep exactly the old rule. Every Knowledge file opened is still checked against the seven named contracted documents, so any other Knowledge file fails the test (stricter than the original "none opened" only in what is permitted, never looser in what is rejected). No production code, no security guarantee, no other assertion changed |

## Slice 5, the last corrective cycle: results, 5.4 and the close of Implement (2026-12-15)

**The corrected file, once.** `RDD_DEVELOPMENT_COPY_ROOT=<repository> npm run test -- --workspace apps/cli -- validate-process`: **14 of 14 passed** (recorded at `662bce961dbb / dirty:65e574a1d334`). `npm run typecheck` and `npm run lint` exit 0 before it.

**The full suite, once.** `npm run build` exit 0, then `RDD_DEVELOPMENT_COPY_ROOT=<repository> npm test` (no edit during the run): **4,712 executed, 4,712 passed, 0 failed**, recorded at `662bce961dbb / dirty:65e574a1d334`. Per workspace: `apps/cli` 726, `apps/sandbox` 95, `apps/studio` 1,561, `packages/agents` 110, `packages/core` 979, `packages/methodology` 244, `packages/schemas` 27, `tests/reporter` 30, `tools/distribution` 589, `tools/methodology` 299, `tools/migration-fixtures` 52, each all passed. **PD3-1 passed** (`record-format.test.ts`, the distributed block against the procedure's, and the development-copy check). The test of `Q-014` (`studio-terminal-scenarios` SC-002) **passed in this run**; it was not touched, its threshold not changed, and this single pass does not change its registration, which stays as the Product Owner recorded it (it failed once in attempt 1, 66.97 ms against 50 ms).

**Rehearsal tarball (5.4), outside the repository, no evidential status, not a candidate.** `node tools/distribution/dist/cli.js pack --out <scratch>/rehearsal-006` (the repository build already made; `git status` identical before and after): `rdd-toolkit-0.0.0.tgz`, 925,008 bytes, 205 files, SHA-256 `572149e9…263a`, "published and verified". `verify <tarball> --sha256 <that digest>`: digest, strict archive reader, archive safety, inventory contract, exclusions and policies, bounded pattern scan, package identity, bundled methodology and module-graph closure all **passed**; "verified: every check passed". The methodology resource count is **17**, as in the manifest. Read-only extraction into scratch: the §7.10 block between the markers in the packaged `lib/methodology/resources/DEVELOPMENT_METHODOLOGY.md.resource` and in the packaged `docs/preparing-an-existing-project.md` are **byte-identical** (9,436 characters each); the packaged resources equal the repository's `packages/methodology/resources` (`diff -r` empty).

**Final inspection (VC-15), by attribution of the working tree (57 entries):**
- *Story v2/006 slice 5:* the 13 methodology resources, `manifest.json`, `version-ledger.json` (one added entry: `2.2.0`, `b0219975…307e`), `rule-sets.ts` (one added `2.2.0` rule set, `6260c50b…1eb1`), the `2.1.0` historical fixture, the registered test and literal changes (`apps/cli`, `apps/studio`, `packages/core`, `tools/distribution`, `tools/methodology` test files, `apps/cli/test/records-fixtures.ts`), this Story's documents and `tests/status/TEST-STATUS.md` (reporter output).
- *Story v2/001 correction package 3 (recorded elsewhere):* `DEVELOPMENT_METHODOLOGY.md`, `.claude/skills/rdd-migrate/SKILL.md`, `docs/preparing-an-existing-project.md`, the Migration Story's documents and `03-package-3-proposal.md`, and its additions to `record-format.test.ts` and `migration-skill-checks.ts`.
- *Other recorded work:* Story v2/012 and its rows in `v2.md`, `ISSUES.md` and `RELEASE-BLOCKERS.md`.
- No production source other than the `2.2.0` rule set changed (nothing under `packages/core/src`, `apps/*/src`, `packages/agents`, `packages/schemas`); no `package.json` or lock file differs (dependency diff empty); the `2.0.0` and `2.1.0` ledger entries, rule-set identities and accepted-set identity `b01c5dbe…f496` are unchanged (no removed line in the ledger, rule sets or the two accepted-* tests); `knowledge/fundamental/` is untouched.

**Stage state.** Parent slice 5 and sub-slice 5.4 are checked; Implement is `Completed`. Reconcile was not started. `Q-014`, `Q-017`, `Q-023`, `Q-024`, `RB-003` and `RB-005` (and `RB-004`) stay open; the outstanding migration acceptance obligations are untouched. **Not verified:** the freeze ships text that no real agent has accepted (Reconcile obligations); `rdd validate` cannot be run on this repository (it is not an initialized RDD project), so the record-contract self-validation was a manual check of the stage cell and the checkbox lines against the contracts. Nothing was committed, pushed or published.
