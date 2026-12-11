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
