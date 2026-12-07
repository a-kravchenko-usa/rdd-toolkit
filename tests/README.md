# Testing Infrastructure

Entry point for how this repository implements [`TEST_METHODOLOGY.md`](../TEST_METHODOLOGY.md). Policy lives there; this file records the concrete tooling, commands and locations. Everything below describes what exists today. Items that are not implemented are listed under [Not yet established](#not-yet-established).

## Runner and discovery

- Runner: [Vitest](https://vitest.dev) 5, run per workspace.
- Discovery: Vitest's default rule (`**/*.{test,spec}.?(c|m)[jt]s?(x)`, excluding `node_modules` and `dist`). Every workspace is discovered for reporting when it is listed in the root `package.json` `workspaces` and defines a `test` script, so a new workspace needs no registration.
- A new ordinary automated test must be discoverable by this rule, and its workspace must define a `test` script. After adding or moving tests, run `npm test` and confirm the test appears in [`status/TEST-STATUS.md`](status/TEST-STATUS.md).

## Test locations

| Location | Contents |
|----------|----------|
| `apps/<name>/test/`, `packages/<name>/test/` | Tests for that workspace |
| `tests/reporter/` | The reporter workspace (`@rdd-toolkit/test-reporter`) and its tests. Private development infrastructure; it is not distributed and nothing depends on it. |
| `tests/status/` | Generated execution records (see [Reporting](#automated-result-reporting)) |

Reporter tests use isolated temporary fixtures (throwaway git repositories and workspaces under the OS temp directory). Tests must never use real project data or Clutchbook.

## Commands

| Command | What it does |
|---------|--------------|
| `npm test` | Builds everything, runs the tests of **every** workspace, and **records the results** in `tests/status/TEST-STATUS.md`. Always executes (no cache). Exit code: 0 all executed tests passed, 1 failures, 2 reporter error. |
| `npm run test -- --workspace <dir\|name>` | Same, for one workspace (repeatable). The other workspaces' recorded results are preserved. |
| `npm run test -- --affected` | Same, for the workspaces Turborepo reports as changed plus their dependents (`turbo ls --affected`). |
| `npm run test -- -- <vitest args>` | Forwards arguments to `vitest run` in each selected workspace, e.g. `-- -t "pattern"` or a file filter. Only the tests that actually executed are recorded. |
| `npm run build`, `lint`, `typecheck` | Turborepo tasks across all workspaces. These are not test executions. |

`npm test` (with its options) is the **only** supported way to execute tests for verification. There is deliberately no cached or unrecorded test command at the root, and Turborepo defines no `test` task.

### Per-workspace `test` scripts: permitted use and restrictions

Each workspace's `test` script (`vitest run`) exists so the reporter can discover the workspace and so a developer can iterate quickly. Running it directly (`npm run test -w <workspace>`, or `vitest` inside a workspace) executes tests **without recording**. Therefore:

- It is permitted only for local iteration and diagnosis while developing.
- Its output is not verification evidence. It never satisfies the Parent-Slice Gate, Onion, pre-push, commit or release gates, and must not be cited as a test result in a Story, report or hand-off.
- Before claiming a result, run the same scope through `npm test` so the execution is recorded (use `--workspace` and forwarded filters to keep it small).
- It does not reset or bypass the 2-strike circuit breaker: a failed unrecorded execution of a test during `/implement` still counts as a failed attempt, so rerun failures through `npm test` and do not use direct runs to retry silently.
- Do not add new commands that execute tests outside the reporter without recording.

## Workspace dependency and affected-scope selection

- Workspace dependencies are the declared `dependencies` between `@rdd-toolkit/*` packages (see `knowledge/fundamental/technical/workspace-architecture.md`). Workspaces resolve each other through built `dist` output, so tests always run after a build of their dependencies (`npm test` runs `turbo run build` first).
- `--affected` delegates to Turborepo, which includes dependents of changed workspaces. Turborepo compares against its default base reference, so choose scope deliberately (for example run `--workspace` explicitly when comparing against another base).
- Declared extra file-read dependencies (files outside a workspace that its tests read) are not defined yet. None exist today.

## Onion verification

Per `TEST_METHODOLOGY.md` §5. With the repository this small the whole suite runs in well under a minute, so today the rings are cheap; the procedure below is what to apply as the suite grows.

1. **Ring 0, baseline of affected workspaces and dependents:** `npm run typecheck`, `npm run lint`, then `npm test -- --affected` (or the explicit `--workspace` list, including dependents).
2. **Ring 1, functionality directly affected:** the tests covering the changed behavior, selected with Vitest filters, e.g. `npm test -- --workspace <ws> -- <file or -t pattern>`.
3. **Ring 2, bounded rotating regression sample:** choose a bounded sample of tests outside Rings 0 and 1, rotating to the least recently executed ones. Read their `Executed` timestamps in `tests/status/TEST-STATUS.md` to pick them, then run them by filter. There is no automatic selector.

Ask the Product Owner before an Onion estimated to exceed ten minutes. After a real bug fix, rerun the failed tests and widen as the methodology describes. A pre-push run is all repository unit tests: `npm test`.

## Automated result reporting

Implemented in `tests/reporter` per `TEST_METHODOLOGY.md` §8. It runs Vitest in each workspace, reads Vitest's JSON output, and updates [`status/TEST-STATUS.md`](status/TEST-STATUS.md). Only this mechanism writes that file; do not edit it by hand (resolving merge conflicts faithfully under §8.3 is the exception).

- **Test identity:** `<workspace dir>::<test file relative to workspace>::<suite titles> > <test title>`, for example `apps/cli::test/smoke.test.ts::@rdd-toolkit/cli > builds and resolves workspace dependencies`. Renaming a workspace directory, file, suite or test creates a new identity. Duplicate identities in one run abort recording.
- **Recorded per test:** latest outcome (`passed` or `failed`), execution timestamp as ISO 8601 with UTC offset (the start of the test file's execution, whole seconds), the full HEAD commit hash, and the working-tree state.
- **Working-tree state:** `clean` means the exact commit. `dirty:<fingerprint>` means uncommitted changes existed; the fingerprint is a hash of the tracked diff and untracked, non-ignored files, excluding `tests/status/` so that recording cannot change the state it reports. If the tree changes while tests run, nothing is recorded.
- **Preservation:** only tests that actually executed are updated. Every other recorded result keeps its outcome, timestamp and revision. Skipped, `todo` and filtered-out tests are never recorded (they do not overwrite a previous result) and are counted in the command output. A test file that fails to load produces no results and a non-zero exit, so its previous results remain.
- **Failures and reruns:** a failed execution updates the test's latest result and is also retained in the **Failed attempts** table (timestamp, revision, working-tree state, one-line truncated failure summary with local paths removed). Later passing reruns update the latest result but do not remove the failed attempts. The most recent 10 failed attempts per test are kept.
- **Determinism and merging:** the file is a pure function of its data: sorted, one row per line, LF only, no generation timestamp. If the existing file cannot be parsed (for example it contains conflict markers) the run aborts before executing tests and leaves it untouched. When two branches both change a row, keep the row with the later actual execution, with its original timestamp and revision (§8.3).
- **No recursion:** nothing in the repository (hooks, CI) runs tests or the reporter automatically, so publishing the report cannot trigger a test and report cycle.
- **Git:** the reporter shells out to `git` for the revision and tree state. This is development infrastructure only; the distributed Toolkit has no Git dependency.

The reporter's own tests exercise success, failure, partial runs, repeated runs, reruns, skips, unloadable files, conflict-marker reports, duplicate identities and tree changes against isolated fixtures.

## Not yet established

These are referenced by the governance but deliberately not created, because no corresponding evidence or decision exists yet:

- `tests/status/net/`: created when the first Nightly Net run exists. (`tests/status/FLAKY.md` exists since the first confirmed flaky test, 2026-12-06.) `tests/status/TEST-STATUS-by-hand.md` exists (actual manual verification, recorded separately from generated results).
- An approved **smoke set**: requires Product Owner selection; none exists.
- **CI** configuration and a designated integration branch.
- Component, end-to-end and browser tests; mock agents; persona and load tests. The suite currently has unit, smoke, integration (in-process and child-process) and guard tests; see `knowledge/fundamental/testing/test-infrastructure.md`.
- Platform-specific test identities: all tests run on a single platform today.
- Pruning of results for deleted or renamed tests: their last recorded rows remain until removed by a deliberate edit.
