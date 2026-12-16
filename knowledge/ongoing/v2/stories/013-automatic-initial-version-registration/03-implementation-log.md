# 013-automatic-initial-version-registration — Implementation log

Executed 2026-12-15 under the Product Owner's authorization of both slices in one run. macOS, Node.js 24.22.2, on commit `3500241` with uncommitted work. Recorded test results are in `tests/status/TEST-STATUS.md`.

## Slice 1. Core registers v1 safely when asked to — complete

**Code**
- New `packages/core/src/initialization/initial-version.ts`: the seed text and the read-only decision.
- `engine.ts`: calls the decision only when the request carries `initialVersion`; an entry that was absent when examined stays a `create`.
- `apply.ts`: the two seed directories are not accepted when they appear after planning (PD-4).
- `types.ts`: request option, result field, conflict reason `incomplete-initial-version`. `entry-examination.ts`: that reason is excluded from `ExaminationProblem` (type only), so Adopt and Validate need no change.
- `apps/cli/src/commands/init-output.ts`: wording of the new conflict.
- Distribution inventory: the new shipped module. Count assertions in the three group A files: entries 205 to 206, and with them the same fact as the Core component count (45 to 46) and the runtime closure size (145 to 146).

**Tests:** new `packages/core/test/initial-version.test.ts`: SC-002, SC-003 steps 1 to 3, SC-005, SC-006, and the unit, guard, records and access-bound checks.

**Gate**

| Check | Result |
|---|---|
| `npm run typecheck`, attempt 1 | Failed: the new conflict reason reached the exhaustive switches of `adoption-inspection.ts` and `validation/reason.ts`. Fixed by the type narrowing above; neither file was changed |
| `npm run typecheck`, rerun | Passed |
| `npm test -- --workspace packages/core`, attempt 1 | 1099 of 1101. Two failures, both defects in the new test file: a default parameter gave the "without the option" control runs the option; and one race case planted a `v1.md` that classification already refuses |
| `npm test -- --workspace packages/core`, rerun after fixing the test file (the second race case kept as its own assertion) | Passed, 1102 of 1102 |
| `npm test -- --workspace tools/distribution -- inventory assembly publication` | Passed, 89 of 89 |

Show-Runners: none configured.

## Slice 2. `rdd init` leaves a new empty project ready for its first Story — complete

**Code**
- `apps/cli/src/commands/init.ts`, `init-output.ts`: the local day is handed to Core, the two output lines, the two help lines.
- README: "Starting a new project".

**Tests and fixtures**
- New `apps/cli/test/init-initial-version.test.ts`: SC-001, SC-003 step 4 (SIGINT and SIGTERM), SC-004, validate and update checks, output and date checks.
- New `apps/studio/test/commands-initial-version.test.ts`: AC-014, against a real Studio instance with the fixture agent.
- Group A: help golden, counts 9 to 14, SC-001 tree and `Created:` block.
- Group B: manifest pause point moved past the three seed files, with the assertion that `v1.md` is already published.
- Group C: `maskCreatedDay` in `init-helpers.ts`, applied to the interruption comparisons of `init-scenarios`, `init-process` and `agent-scenarios`. The two overlapping-pair tests are unmodified.
- Group D: `studio-helpers.ts`, `ongoing-fixture.mjs`, `city-fixture.mjs`, `records-run.ts`, `studio-run.ts`. `installed-studio.test.ts` needed no change. The two `.mjs` fixtures are for by-hand scenarios and no automated test runs them.

**Gate**

| Check | Result |
|---|---|
| `npm run lint`, `npm run typecheck` | Passed, before the full run and again after the one later test edit |
| Full `npm test` (714 s, tree `dirty:ab5d264a0bdc`), the Onion | 4911 of 4913. Two failures, below |
| `npm test -- --workspace apps/studio -- commands-initial-version`, rerun | Passed, 1 of 1 |
| AC-017 diff check | Passed: no methodology resource, Skill, ledger file, governing document, Fundamental file, historical fixture or preparation document changed. Adopt, update, validation, records and Studio production sources unchanged |

**Failures of the full run**
1. `apps/studio` `commands-initial-version.test.ts`, "timed out waiting for the records". Defect of the new test: the Studio test harness switches records delivery off unless a test asks for it. Fixed in the test; passed on its one rerun. No other file changed.
2. `apps/cli` `validate-process.test.ts`, "a manifest that records Knowledge, version-control and other paths leaves them out of the trace (C-10)". **Open. One failed attempt, no rerun, file unmodified.** Classification (`TEST_METHODOLOGY.md` §6): out-of-date fixture through the approved behavior change, not a product defect. The test obtains "an initialized project with no Knowledge tree" from `project(h, { tree: false })`, which runs the real `rdd init` on an empty directory, and asserts that validation accesses no path under `v1`. That directory now holds a valid `v1`, whose contracted records validation reads by design. The Plan's inventory missed this case and listed the validate suites in group E.

## Stopped for the Product Owner

Mandatory stop condition of `03-tasks.md`: failure 2 needs a change to a group E test.

Proposed change, not applied: in that one test, remove `knowledge/ongoing/v1` directly after `project(h, { tree: false })` (the treatment approved for group D), plus the `node:fs` import if needed. No assertion changes. Then rerun that one test; if it passes, slice 2's gate is complete.

## Resolution of the stop (2026-12-15)

The Product Owner approved the proposed fixture correction, and accepted the type-only narrowing in `entry-examination.ts` and the derived inventory count adjustments.

**Change:** in the C-10 test of `validate-process.test.ts` only, `knowledge/ongoing/v1` is removed directly after `project(h, { tree: false })`. One statement and its comment. No assertion changed; the existing `rmSync` import is used.

| Check | Result |
|---|---|
| `npm test -- --workspace apps/cli -- validate-process -t "a manifest that records Knowledge, version-control and other paths leaves them out of the trace"`, run once (tree `dirty:687f8b67da24`) | Passed, 1 of 1 (the file's 13 other tests filtered out and not executed) |
| `npm run lint`, `npm run typecheck` | Passed |

## Verification summary

These are separate executions against different working-tree states. **There was no single clean run of the full suite on the final tree**, and none is claimed; the Product Owner directed that the full suite not be repeated.

1. Full `npm test`, the Onion, on tree `dirty:ab5d264a0bdc`: **4911 of 4913 passed, 2 failed.** This remains the result of that run.
2. Corrective rerun of the new Studio test, after a change to that test file only, on tree `dirty:10a646e62aa5`: 1 of 1 passed.
3. Corrective rerun of the C-10 Validate test, after the approved fixture change to that test only, on tree `dirty:687f8b67da24`: 1 of 1 passed.

No production code changed after run 1.

## Recorded limitation

The integration overlapping-pair test of `init-process.test.ts` (group E, unmodified) compares whole trees of separate runs, which now include the hub's `Created` day. It passed in the full run, but could fail if a run of it spans local midnight. Not observed. Recorded at the Product Owner's direction (2026-12-15), with the test deliberately left unmodified; for Reconcile's attention.
