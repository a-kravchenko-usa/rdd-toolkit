# Flaky tests

Registry of confirmed flaky tests (`TEST_METHODOLOGY.md` §6): a test that failed and then passed in isolation, at normal priority, with no intervening code change. Confirmed flakiness is handled as separate work; nothing here is a fix.

| Test | First observed | Failure context | Rerun evidence | Suspected cause |
|---|---|---|---|---|
| `packages/agents/test/detection.test.ts` > detecting one agent (FR-004 to FR-006, AC-002) > ends a query that does not answer: asked at the limit, forced after the grace period, none left running | 2026-12-06, during Story `v1/005-existing-project-adoption`, slice 4 gate | `expected 302 to be greater than or equal to 550` (line 218): the query ended at the 300 ms time limit instead of after the 300 ms grace period. It had passed in the four earlier full runs of the same session and in the Story 004 runs. | The same file rerun once through the recording runner with no code change: 23 of 23 passed. | A startup race in the test's shell script (`trap '' TERM; sleep 30`): when the shell takes longer than the 300 ms limit to start under load, SIGTERM arrives before the trap is set and the process ends at the limit. Not related to the slice's change (the optional adapter member). |
