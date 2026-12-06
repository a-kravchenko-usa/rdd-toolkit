# Test Status

<!-- GENERATED FILE. Produced by the repository test reporter (`npm run test`); do not edit by hand. See tests/README.md. -->

Latest recorded execution of each test, tied to the commit and working-tree state it ran against. It is not proof that the whole current revision passes: tests that were not executed keep their last recorded result. Skipped and interrupted tests are never recorded as passed.

## Latest results

| Test | Outcome | Executed | Revision | Working tree |
|------|---------|----------|----------|--------------|
| apps/cli::test/smoke.test.ts::@rdd-toolkit/cli > builds and resolves workspace dependencies | passed | 2026-12-05T21:13:32-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| apps/sandbox::test/mockData.test.ts::sandbox mock data > provides non-empty mock folders | passed | 2026-12-05T21:13:32-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| apps/studio::test/smoke.test.ts::@rdd-toolkit/studio > builds and resolves workspace dependencies | passed | 2026-12-05T21:13:32-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| packages/agents::test/smoke.test.ts::@rdd-toolkit/agents > builds and resolves workspace dependencies | passed | 2026-12-05T21:13:32-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| packages/core::test/smoke.test.ts::@rdd-toolkit/core > builds and resolves workspace dependencies | passed | 2026-12-05T21:13:32-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| packages/methodology::test/smoke.test.ts::@rdd-toolkit/methodology > builds and resolves workspace dependencies | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| packages/schemas::test/smoke.test.ts::@rdd-toolkit/schemas > builds and resolves workspace dependencies | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/git.test.ts::describeTestedState > distinguishes uncommitted changes from the commit and from each other | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/git.test.ts::describeTestedState > follows the committed revision | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/git.test.ts::describeTestedState > ignores the generated status directory so recording cannot change the tested state | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/git.test.ts::describeTestedState > reports an exact commit as clean | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/git.test.ts::describeTestedState > treats untracked files as uncommitted work | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/report.test.ts::applying a run > bounds retained failed attempts per test, keeping the most recent | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/report.test.ts::applying a run > keeps the later actual execution when an older one arrives | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/report.test.ts::applying a run > retains a failed attempt after a rerun passes, and does not duplicate it | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/report.test.ts::applying a run > updates executed tests and preserves the recorded result of every other test | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/report.test.ts::failure sanitising > keeps one short line and removes local paths | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/report.test.ts::identity and encoding > builds stable repository-wide identities with POSIX paths | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/report.test.ts::identity and encoding > round-trips table-breaking characters exactly | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/report.test.ts::report rendering and parsing > is deterministic: independent of insertion order, LF only, no generation time | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/report.test.ts::report rendering and parsing > refuses to parse anything it cannot preserve faithfully | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/report.test.ts::report rendering and parsing > round-trips results and failed attempts, including special characters | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/report.test.ts::timestamps > compares instants across offsets, not strings | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/report.test.ts::timestamps > formats explicit UTC offsets | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/runner.test.ts::recording real executions > does not turn an unloadable test file into passes | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/runner.test.ts::recording real executions > is repeatable: re-running adds no duplicate rows | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/runner.test.ts::recording real executions > marks uncommitted work as a distinct working-tree state | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/runner.test.ts::recording real executions > never records skipped tests, and keeps the previous result | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/runner.test.ts::recording real executions > preserves untouched results byte-for-byte on a partial run | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/runner.test.ts::recording real executions > records a rerun after a fix and still retains the failed attempt | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/runner.test.ts::recording real executions > records failures as failures, keeps passing tests, and exits non-zero | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/runner.test.ts::recording real executions > records successful executions with identity, timezone-aware timestamp and exact revision | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/runner.test.ts::reporter safety > records nothing when the working tree changes during the run | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/runner.test.ts::reporter safety > refuses to run when the existing report cannot be parsed, and leaves it untouched | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/runner.test.ts::reporter safety > rejects duplicate identities within one run | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/runner.test.ts::workspace discovery > finds workspaces with a test script and resolves selectors | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |
| tests/reporter::test/runner.test.ts::workspace discovery > parses turbo ls output | passed | 2026-12-05T21:13:33-06:00 | e71dc3417c3dab7f99386d71c1065d8c788698c4 | dirty:b7edce5d91a1 |

## Failed attempts

Every failed execution is retained (most recent 10 per test), even after a later rerun passes.

| Test | Executed | Revision | Working tree | Failure |
|------|----------|----------|--------------|---------|
