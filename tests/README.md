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
| `tests/fixtures/historical/` | Byte-exact captures of projects that the unchanged Toolkit initialized with methodology `2.0.0` (see [Migration verification](#migration-verification-story-v1009-existing-project-migration)). Test data; not distributed. |
| `tools/migration-fixtures/` | Development tooling and synthetic fixtures for the real-agent verification of the migration (same section). Private; not distributed. |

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

## Distribution tooling (Story v1/008-cli-distribution)

The development workspace `tools/distribution` builds, verifies and records the Toolkit's local distribution tarball. It is not distributed and nothing depends on it. Its commands are `node tools/distribution/dist/cli.js <command>`:

| Command | What it does |
|---------|--------------|
| `pack --out <dir>` | Builds the candidate, verifies it in a staging area of its own, publishes it to the existing output directory with one atomic, non-replacing hard link, and re-reads the published path to say honestly whether it is still the verified file. It never overwrites, truncates, renames or deletes anything it did not create. `npm run distribution:pack -- --out <dir>` is a convenience (it runs the build first); **its combined exit status is never gate evidence**. |
| `verify <tarball> --sha256 <hex>` | Checks a tarball against the reviewed contract in `tools/distribution/contract/`: digest, strict archive reader, archive safety, the 96-entry inventory, exclusions and policies, the bounded pattern scan, package identity, the bundled methodology and the module-graph closure. Read-only. |
| `gate <name> --evidence <dir> -- <command…>` | Runs one gate command directly (no shell, no pipeline) and records the exit status read from that process, with the complete output. Refuses a command that stands for several. |
| `fingerprint-statement --evidence <dir>` | Records the SHA-256 of `contract/PLATFORMS.md` before the final pack. |
| `consistency --tarball <file> --sha256 <hex> --evidence <dir>` | Checks the statement inside the tarball against the evidence bound to the same SHA-256. |
| `save-bundle --raw <dir> --out <dir>` | Writes the sanitized, tracked evidence bundle `…/evidence/<sha256>/` (JSON and text only, three declared substitutions, 5 MiB limit, no tarball or binary). |

**Evidence.** Raw evidence (unsanitized records and output) lives outside the repository until Reconcile completes; the tracked, sanitized bundle for the final candidate lives in the Story folder under `evidence/<artifact SHA-256>/`. Evidence is bound to one SHA-256: any change to the tarball makes every earlier result inapplicable to the new file.

### Finalization procedure

Followed in order for the final candidate; any failure, or any byte that must change, means a new candidate and every gate again (no result is carried from one digest to another). Nothing is committed by any step.

1. A rehearsal candidate and all gates, to learn what the claims should say (no evidential status; never written to the repository).
2. Finalize `tools/distribution/contract/PLATFORMS.md` (canonical tagged claims, no digest).
3. `gate statement-fingerprint`, then `gate build`, then `gate pack` (the direct command, never the convenience script): the final candidate and its SHA-256.
4. `gate lint`, `typecheck`, `npm-test` (with `RDD_DISTRIBUTION_TARBALL` and `RDD_DISTRIBUTION_SHA256`), `multi-node`, `linux`, `safeguard`, all with the artifact's `--artifact-sha256`, each recording its own observed exit status.
5. `gate consistency`, then `save-bundle` into the Story's `evidence/<sha256>/`. The raw, unsanitized copy stays outside the repository until Reconcile completes.

Acquisition (`dist/acquire.js`) is run by hand, separately, and its items are removed afterwards; it is never part of `npm test`, packing or any verification.

**Limits you should know.** After SIGKILL, a power loss or a crash, `pack` cannot clean up: its staging area (`rdd-toolkit-pack-<date>-<pid>-<random>`) may remain, is never reused or removed by a later run, and is safe to delete by hand. A kill between the link and the report can leave a published file without a report, which must not be used as a candidate. `pack` detects a change to the published file only at its final check, so every later use must verify the SHA-256.

## Migration verification (Story v1/009-existing-project-migration)

**Historical projects.** `tests/fixtures/historical/<name>/` holds, in inert storage form, the project that `rdd init --agent claude-code` and `rdd init` produced with methodology `2.0.0` before this Story changed anything (see its `README.md`). Every use authenticates the project first (`apps/cli/test/historical-fixture.ts`): manifest, every recorded size and SHA-256, the resource-set identity against the version ledger, and the previous 11-byte pointer. They are the one source of "an earlier project" for update scenarios and the installed-package matrix.

**Fixture tooling.** The private workspace `tools/migration-fixtures` (not distributed, nothing depends on it) is run as `node tools/migration-fixtures/dist/cli.js <command>`. Each command writes only to its explicit output or project argument, never inside the repository, and reads no version-control data, environment or clock:

| Command | What it does |
|---|---|
| `materialize <fixture> --out <dir> [--variant <v>] [--historical <dir>]` | Writes a synthetic fixture (`service-a`, a TypeScript/Node service; `cli-b`, a Python command-line tool) or one variant into an empty directory outside the repository. Variants that overlay a stored historical project need `--historical tests/fixtures/historical`. |
| `install-development-copy <project> --from <root>` | Overlays the development copy's rules and Skills onto a project (rehearsal only; the result is never evidence for a criterion that depends on the manifest or a Toolkit command). Refuses a link on the way. |
| `snapshot <dir> --out <file>`, `compare <a> <b> [--allow <glob>…]` | Types, modes, sizes, digests and link targets; differences are added, removed or changed paths. |
| `scan-canaries <fixture> --project <dir> [--transcript <file>…]` | Finds canary values outside their original file and, by provenance class, in transcripts (class K nowhere; class T only in the tool result that read its source). Reports identities and locations, never values. A transcript in an unrecognized format is reported as not checked. |
| `check-records <project>` | Checks Story 000's records against the Skill's fixed templates (closed vocabularies, unique identities, inventory counts, promoted claims traced to verified or confirmed claims, closure conditions). |

**Real-agent verification** (class F) is dedicated real-world validation: it runs only on the Product Owner's explicit authorization, outside the automatic suites. Transcripts and raw snapshots stay outside the repository; only sanitized excerpts (canary and personal values replaced by their identifiers, home and user paths by placeholders) enter tracked evidence. Tests of the migration Skill and of the record format read the development copy only from an explicit root named in `RDD_DEVELOPMENT_COPY_ROOT`, and read the distributed copy through Core once methodology `2.1.0` distributes the Skill.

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
