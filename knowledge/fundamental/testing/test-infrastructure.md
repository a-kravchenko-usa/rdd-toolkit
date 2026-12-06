# Test Infrastructure

The authoritative entry point for commands, locations and procedures is [`tests/README.md`](../../../tests/README.md). This file records the verified current state; it does not duplicate that document.

## Runner and tests

- Runner: Vitest (`vitest run`) per workspace. Every workspace in the root `workspaces` list that defines a `test` script is discovered for reporting automatically.
- Existing tests: 655 tests in 34 files.
  - One smoke test in each of the six TypeScript workspaces (asserts the placeholder `packageName` and that declared workspace dependencies resolve), and one mock-data test in `apps/sandbox`.
  - `packages/core` (94 more): unit tests for failure categories and working-directory resolution, integration tests of the methodology access against temporary fixture distributions (`methodology.test.ts`, 65 tests: byte-exact reads, every damage and path case, failure categories and their order, no absolute paths in messages), and a source guard test.
  - `apps/cli` (127 more): unit and in-process integration tests through `run()` (`registry`, `help`, `run`, `version`); child-process integration tests of the built `bin/rdd.js` and of a test-only fixture CLI (`process`, `side-effects`); a source guard test (`boundary`); and a local installation test (`install`).
  - `packages/methodology` (189 more): format tests (`manifest.test.ts`, `paths.test.ts`) and a source guard test (`boundary.test.ts`).
  - `tools/methodology` (208): ledger, integrity, regeneration, comparison and command-line tests against temporary fixtures; guard tests; the permanent gate and anchor on the real distributed copy (`distributed-copy.test.ts`, `accepted-version.test.ts`); and the packaged-install test. What they verify is described in [distributed-methodology.md](../methodology/distributed-methodology.md).
  - `tests/reporter`: 30 tests using isolated temporary fixtures.
- Kinds of test and their conventions:
  - **Guard tests** (`boundary.test.ts` in `packages/core`, `packages/methodology`, `apps/cli` and `tools/methodology`) statically scan sources and `package.json` files. They enforce the boundaries listed in [cli.md](../product/cli.md) and [distributed-methodology.md](../methodology/distributed-methodology.md): no forbidden imports or output, no non-workspace runtime dependencies, no filesystem writes in Core, no methodology import or manifest mention in the CLI, no script or task invoking the methodology tools, and no development-copy file named in runtime sources. The `tools/methodology` guard also applies a documented heuristic: no test both computes a repository-root path and names a development-copy file.
  - **Child-process tests** run Node on built `dist` output, which `npm test` builds first. Behavior that needs a command uses `apps/cli/test/fixtures/test-cli.mjs`, which calls `runMain` with test-only commands; it is not shipped (`files` excludes `test`).
  - **The installation test** (`apps/cli/test/install.test.ts`, about 1.4 s as measured during Implement) runs `npm pack` on the five workspaces in the CLI dependency chain and installs the tarballs with `--offline` into a temporary prefix. HOME, the npm cache and npm configuration are isolated, and inherited `npm_*` variables are removed. It runs the installed `rdd`, and checks a working-directory failure through the installed package with a test-only probe script. Finally, it asserts the temporary directory is removed and the real global npm prefix's `lib/node_modules` and `bin` names are unchanged. It invokes `npm` but needs no network.
  - **The packaged-install test** (`tools/methodology/test/packaged-install.test.ts`, about 1.1 s as measured) uses the same technique for `packages/methodology`, `packages/schemas` and `packages/core`, into a prefix whose path contains a space and non-ASCII characters, and asserts the methodology tarball's contents and byte equality with the repository's distributed copy.
  - **Permissions**: tests of an unreadable manifest and an unreadable resource (`packages/core`) and of an unreadable stored file (`tools/methodology`) use `chmod` and are skipped when the process runs as root.
- No component, end-to-end or browser tests, mock agents or product fixtures exist.

## Commands

- `npm test` builds everything, executes every workspace's tests without cache, and records the actual results in `tests/status/TEST-STATUS.md`. It accepts `--workspace`, `--affected` and forwarded Vitest arguments (see `tests/README.md`).
- There is no unrecorded root test command and no Turborepo `test` task. Each workspace's own `test` script (`vitest run`) remains for discovery and local iteration only; running it directly is unrecorded, is not verification evidence and does not bypass any gate or the circuit breaker (restrictions are in `tests/README.md`).

## Result reporting (TEST_METHODOLOGY.md §8)

Implemented by the private workspace `tests/reporter` (`@rdd-toolkit/test-reporter`), which runs Vitest, reads its JSON output and rewrites `tests/status/TEST-STATUS.md`.

- Identity: `<workspace dir>::<file relative to workspace>::<suite titles> > <test title>`.
- Recorded per test: latest outcome (`passed`/`failed`), timestamp with UTC offset, full HEAD hash and working-tree state (`clean` or `dirty:<fingerprint>`, excluding `tests/status/`).
- Only executed tests are updated; skipped, todo and filtered-out tests and unloadable test files never overwrite or create passing results. Failed executions are also retained (10 most recent per test) in a "Failed attempts" table that later passes do not remove.
- The file is sorted, one row per line, with no generation timestamp. The reporter refuses to run when the existing file is unparsable (for example, contains conflict markers) and records nothing when the working tree changes during a run or test identities collide.
- Uses `git` for revision and tree state; this is development tooling only and is not part of any distributed package.
- Exit codes: 0 all executed tests passed, 1 failures, 2 reporter error.

`tests/status/TEST-STATUS.md` exists and was generated by actual executions. It is the latest known result per test, not proof that a whole revision passes.

## Manual verification record

`tests/status/TEST-STATUS-by-hand.md` records actual manual verification with its commands, outcomes and execution context (`TEST_METHODOLOGY.md` §8.1), separately from generated results. It currently holds the initial acceptance of methodology version `1.0.0` and the check that building, linting, typechecking, testing and packing leave the distributed resources, manifest and ledger unchanged.

## Not established

Not created because no corresponding evidence or decision exists: `tests/status/FLAKY.md`, `tests/status/net/`; an approved smoke set; CI configuration and an integration branch; an automatic Ring 2 sample selector (the Onion procedure is documented but manual); declared extra file-read dependencies; platform-specific test identities; pruning of rows for deleted or renamed tests.
