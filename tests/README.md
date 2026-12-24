# Testing Infrastructure

Entry point for how this repository implements [`TEST_METHODOLOGY.md`](../TEST_METHODOLOGY.md). Policy lives there; this file records the concrete tooling, commands and locations. Everything below describes what exists today. Items that are not implemented are listed under [Not yet established](#not-yet-established).

## Runner and discovery

- Runner: [Vitest](https://vitest.dev) 5, run per workspace.
- Discovery: Vitest's default rule (`**/*.{test,spec}.?(c|m)[jt]s?(x)`, excluding `node_modules` and `dist`). Every workspace is discovered for reporting when it is listed in the root `package.json` `workspaces` and defines a `test` script, so a new workspace needs no registration, only the worker limit ([Computer load](#computer-load)).
- A new ordinary automated test must be discoverable by this rule, and its workspace must define a `test` script. After adding or moving tests, run the file through its filter (`npm test -- --workspace <ws> -- <file>`) and confirm the test appears in [`status/TEST-STATUS.md`](status/TEST-STATUS.md).

## Computer load

How this repository meets *Computer load* in `TEST_METHODOLOGY.md`. The rules are in [`support/test-load.mjs`](support/test-load.mjs), which every workspace's `vitest.config.ts` uses, so they hold for every command below and for a direct `vitest run`.

- **Worker limit:** the number of processor cores less two, or less one on a computer with four or fewer. A lower limit of a workspace stays: Studio runs at most four files at a time and `tests/browser` one. The build before a run uses at most 75% of the cores (`concurrency` in `turbo.json`).
- **One run at a time:** the reporter runs one workspace after the other. A second `npm test` beside a running one, also in another working copy, is refused with exit code 2 before anything is executed. `test:fast` and direct runs are not checked: do not start them beside a recorded run.
- **Tests that measure time** are listed in `TIMING_TESTS` there. In their workspace they run last, one file at a time. A file belongs in the list when one of its tests compares a measured time with a limit of three seconds or less, or prints a measured figure.
- **Less, when other work is active:** `npm test -- [--workspace <ws>] -- --maxWorkers=<n>`. Do not pass a higher number than the limit; the timing tests stay alone in any case.
- A new workspace needs a `vitest.config.ts` with `testLoad("<its folder>")`; `tests/reporter/test/load.test.ts` fails without it.

## Test locations

| Location | Contents |
|----------|----------|
| `apps/<name>/test/`, `packages/<name>/test/` | Tests for that workspace |
| `tests/reporter/` | The reporter workspace (`@rdd-toolkit/test-reporter`) and its tests. Private development infrastructure; it is not distributed and nothing depends on it. |
| `tests/status/` | Generated execution records (see [Reporting](#automated-result-reporting)) |
| `tests/fixtures/historical/` | Byte-exact captures of projects that the unchanged Toolkit initialized with methodology `2.0.0` and `2.1.0` (see [Migration verification](#migration-verification-story-v1009-existing-project-migration)). Test data; not distributed. |
| `tools/migration-fixtures/` | Development tooling and synthetic fixtures for the real-agent verification of the migration (same section). Private; not distributed. |

Reporter tests use isolated temporary fixtures (throwaway git repositories and workspaces under the OS temp directory). Tests must never use real project data.

## Commands

| Command | What it does |
|---------|--------------|
| `npm test` | Builds everything, runs the tests of **every** workspace, and **records the results** in `tests/status/TEST-STATUS.md`. Always executes (no cache). Exit code: 0 all executed tests passed and every `vitest` run exited with 0, 1 test or load failures **or a non-zero `vitest` exit even though no test failed** (for example a failing global teardown, such as the leftover-process check of `apps/cli` and `apps/studio`), 2 reporter error. |
| `npm run test -- --workspace <dir\|name>` | Same, for one workspace (repeatable). The other workspaces' recorded results are preserved. |
| `npm test -- --ordinary` | **Full Tests:** every workspace without the listed [complex infrastructure tests](#complex-infrastructure-tests), recorded. It stands alone: it is refused with `--workspace`, `--affected` or Vitest arguments. |
| `npm run test -- --affected` | Same, for the workspaces Turborepo reports as changed plus their dependents (`turbo ls --affected`). |
| `npm run test -- -- <vitest args>` | Forwards arguments to `vitest run` in each selected workspace, e.g. `-- -t "pattern"` or a file filter. Only the tests that actually executed are recorded. |
| `npm run test:linux -- --variant <name> [--workspace <dir\|name>]... [-- <vitest args>]` | Runs the suites in a Linux container (Story v2.2/004) and **records the results under the variant** in `tests/status/TEST-STATUS.md`. It copies the working tree (tracked and untracked, not ignored) into a container of the variant's Debian 12 Node.js image, runs `npm ci --ignore-scripts` and the build there, runs each workspace's suite as the non-root `node` user, and hands a result bundle to the reporter (`node tests/reporter/dist/cli.js --ingest <bundle> --variant <name>`, which alone writes the report). Needs Docker. With no `--workspace` it runs the four workspaces whose code touches the operating system (`apps/cli`, `apps/studio`, `packages/agents`, `packages/core`); the other suites do not depend on the platform and `tests/browser` needs real desktop browsers. Variants: `linux-arm64` (Node.js 22.12.0), `linux-arm64-node20`, `linux-arm64-node24`, `linux-ubuntu-arm64` (Ubuntu 24.04 in the image that `verify-linux` builds, for the report-channel suites), `linux-x64-emulated` (an x64 userland under emulation on the arm64 kernel of the Docker VM), and, on CI runners only, `linux-x64` and `linux-arm64-ci`. The recorded identity is the macOS identity with the variant in front: `[linux-arm64] packages/core::test/x.test.ts::suite > title`. Without vitest arguments the run is *complete*: the tests it skipped must equal `tests/linux-exclusions.json` (each with its reason) in both directions, otherwise the run exits non-zero after recording. |
| `npm run build`, `lint`, `typecheck` | Turborepo tasks across all workspaces. These are not test executions. |
| `npm run test:fast` | The fast unit-test subset of the quick pre-push gate (below). Unrecorded. |
| `npm run prepush` | The quick pre-push gate: `typecheck`, `lint`, then `test:fast`. Unrecorded. |
| `npm run hooks:install` | Writes the clone's `pre-push` stub (also run by `npm install`). |

`npm test` (with its options) is the **only** supported way to execute tests for verification. The root commands `test:fast` and `prepush` run tests unrecorded; they are a quick local check and never evidence. Turborepo defines no `test` task, so no test result is cached.

### Per-workspace `test` scripts: permitted use and restrictions

Each workspace's `test` script (`vitest run`) exists so the reporter can discover the workspace and so a developer can iterate quickly. Running it directly (`npm run test -w <workspace>`, or `vitest` inside a workspace) executes tests **without recording**. Therefore:

- It is permitted only for local iteration and diagnosis while developing.
- Its output is not verification evidence. It never satisfies the Parent-Slice Gate, Full Tests, Commit Gate, pre-push or release gates, and must not be cited as a test result in a Story, report or hand-off.
- Before claiming a result, run the same scope through `npm test` so the execution is recorded (use `--workspace` and forwarded filters to keep it small).
- It does not reset or bypass the 2-strike circuit breaker: a failed unrecorded execution of a test during `/rdd-implement` still counts as a failed attempt, so rerun failures through `npm test` and do not use direct runs to retry silently.
- Do not add further commands that execute tests outside the reporter without recording.

## Workspace dependency and affected-scope selection

- Workspace dependencies are the declared `dependencies` between `@rdd-toolkit/*` packages (see `knowledge/fundamental/technical/workspace-architecture.md`). Workspaces resolve each other through built `dist` output, so tests always run after a build of their dependencies (`npm test` runs `turbo run build` first).
- `--affected` delegates to Turborepo, which includes dependents of changed workspaces. Turborepo compares against its default base reference, so choose scope deliberately (for example run `--workspace` explicitly when comparing against another base).
- **Declared extra reads** (Story v3/004). A workspace whose tests read files outside it declares them in its `package.json`: `"rddTest": { "extraReads": ["<path>", ...] }`. Each entry is a repository-relative POSIX path; an entry ending in `/` is a directory prefix, and any other entry covers that file and anything under it. With `--affected`, every workspace with a declaration covering a changed path is added to Turborepo's result. The changed paths are the committed changes since the merge base with `TURBO_SCM_BASE` (default `main`, the base Turborepo uses) plus uncommitted tracked and untracked, non-ignored changes (`git diff --name-only`, `git status --porcelain`); both sides of a rename count. A malformed declaration aborts the affected run with a message naming the file. `--workspace` and full runs are unchanged. Declaring workspaces today:

  | Workspace | Declared extra reads |
  |---|---|
  | `public-documentation` | `presentation-releases/`, `tests/reporter/src/` (its affected-selection test imports the reporter), and every source path declared in `sources.json`, as exact paths or directory prefixes. GT-D8 fails when a declared source is not covered |
  | `tools/presentation` | `presentation-releases/`, `CHANGELOG.md`, `packages/presentation/`, `apps/studio/`, `tsconfig.base.json`, the sources and manifests of `packages/{agents,core,methodology,schemas}`, and `tools/distribution`'s sources and manifest |
  | `tests/reporter` | `tests/complex-tests.json`, `tests/support/`, `turbo.json`, `vitest.fast.config.mjs` and the `vitest.config.ts` of every other workspace |

## Onion Testing (Parent Slice)

Per `TEST_METHODOLOGY.md` §5, which states what runs and when to ask. A full `npm test` is not quick: the latest measured full run took 1,361 s (2026-12-20).

1. `npm run typecheck` and `npm run lint`.
2. `npm test -- --workspace <ws> -- <file or -t pattern>` for the tests of the changed behavior, listed complex tests included when the change affects them.

The reporter runs Vitest with `--passWithNoTests`, so a filter that matches nothing passes. Check the recorded test count.

## Full Tests (after the last slice)

```sh
npm test -- --ordinary
```

It runs the complete ordinary set and records it. It needs no approval (`TEST_METHODOLOGY.md` §5). The run prints how many listed files it left out.

## Complex infrastructure tests

A test is listed here when it needs one of these, however fast it is:

1. one of this repository's own packages or releases, built, packed or installed for the test;
2. a temporary Git repository.

The list is [`complex-tests.json`](complex-tests.json): test files, each with its reason. The Product Owner approves every addition; a test is never listed to make a failing or slow run pass. Every unlisted test is ordinary. The reporter checks the list before an ordinary run and refuses a malformed list, an empty reason, a duplicate, or a path that is no test file of a known workspace. The Linux container runs (`npm run test:linux`) belong to this class too and are not part of `npm test`.

Keep the tests that need such an environment in files of their own, so that listing one does not drop ordinary tests from Full Tests. A new test that creates a temporary Git repository goes into a listed file, or its file is proposed for the list.

`tools/distribution` runs the listed files that use the shared package as a Vitest project of their own (`vitest.config.ts`), so the package is built and installed only when one of them is selected. A new file that uses the shared package belongs in that list of the configuration.

## Commit Gate

1. **Ring 0, baseline of affected workspaces and dependents:** `npm run typecheck`, `npm run lint`, then `npm test -- --affected` (or the explicit `--workspace` list, including dependents).
2. **Ring 1, functionality directly affected:** the tests covering the changed behavior, selected with Vitest filters, e.g. `npm test -- --workspace <ws> -- <file or -t pattern>`.
3. **Ring 2, bounded rotating regression sample:** choose a bounded sample of tests outside Rings 0 and 1, rotating to the least recently executed ones. Read their `Executed` timestamps in `tests/status/TEST-STATUS.md` to pick them, then run them by filter. There is no automatic selector.

Ask the Product Owner before a Commit Gate run estimated to exceed ten minutes. After a real bug fix, rerun the failed tests and widen as the methodology describes.

## Push backbone

`npm run typecheck`, `npm run lint`, then all repository unit tests:

```sh
npm test -- --workspace apps/cli --workspace apps/sandbox --workspace apps/studio --workspace packages/agents --workspace packages/core --workspace packages/methodology --workspace packages/presentation --workspace packages/schemas --workspace public-documentation --workspace tests/reporter --workspace tools/methodology --workspace tools/migration-fixtures
```

Add `--workspace` for these only when affected: `tests/browser` (browser), `tools/distribution` and `tools/presentation` (packaging).

## Release Tests

Only for an actual product release, and only with the Product Owner's explicit approval of a stated scope and estimate (`TEST_METHODOLOGY.md` §5). This repository has:

- **Automated:** `npm test` (both classes), `npm run test:linux`, and the gates of `tools/distribution` for the candidate ([Finalization procedure](#finalization-procedure)).
- **To be listed and agreed one by one:** the by-hand browser and launcher checks, and real-agent runs.

## Quick pre-push gate

A fast, local sanity check that stops obviously broken code from being pushed. **It is internal development infrastructure of this repository**: it is not part of the distributed methodology or of any consumer project, it is not recorded in `status/TEST-STATUS.md`, it is not verification evidence, and it **does not replace** the pre-push verification that `TEST_METHODOLOGY.md` §5 requires.

- **What runs** (`npm run prepush`, about 20 s uncached and about 7 s with a warm Turborepo cache): `turbo run typecheck lint` across all workspaces, then `npm run test:fast`.
- **Which tests** (`vitest.fast.config.mjs`, one Vitest process with a project per workspace, 133 files and 2,828 tests): all tests of `packages/schemas`, `packages/methodology`, `packages/presentation` and `public-documentation`; `packages/core` without the files that inject faults, race processes or the clock, or use real file permissions (`*-faults`, `*-concurrency`, `*-access`, `*-permissions`, `observation-*`); `packages/agents` without `session.test.ts` and `detection.test.ts` (they start processes). Nothing from `apps/*`, `tools/*`, `tests/browser` or `tests/reporter`: no CLI or Studio process, browser, real-agent, distribution, release-qualification or multi-Node/Linux/Docker test. Changing the selection means editing that one file; new test files of the included workspaces join it automatically unless they match an exclusion.
- **Hook:** the tracked `.githooks/pre-push` runs the gate; `.githooks/install.mjs` writes a stub into the clone's own hooks folder (`git rev-parse --git-path hooks`) that runs it. The installer changes no Git configuration, never overwrites a `pre-push` hook that is not its own stub (it reports it and stops), and works in a linked worktree. The hook adds the usual Node locations (Homebrew, `/usr/local`, Volta, nvm) to `PATH`, so it also works when a GUI Git client such as SourceTree starts it with a minimal environment. A push that only deletes refs is not checked.
- **Failure:** the gate exits non-zero and blocks the push, printing the failing task or test and how to rerun it. A push can skip it knowingly with `git push --no-verify` or `RDD_SKIP_PREPUSH=1`.

## Distribution tooling (Story v1/008-cli-distribution)

The development workspace `tools/distribution` builds, verifies and records the Toolkit's local distribution tarball. It is not distributed and nothing depends on it. Its commands are `node tools/distribution/dist/cli.js <command>`:

| Command | What it does |
|---------|--------------|
| `pack [--publication] --out <dir>` | Without `--publication` it makes a **test build**: `package.json` has `"private": true`, so npm refuses to publish it, `CHANGELOG.md` is not looked at, and the file installs as before. With it, a **publication build**, made only on an explicit request: before anything is built, `CHANGELOG.md` must have a finished section for the Toolkit version (every problem is reported together), the package has no mark, and after a verified publication that section is the last output (Story v3.1/006). Both print the file's kind. It builds the candidate, verifies it in a staging area of its own, publishes it to the existing output directory with one atomic, non-replacing hard link, and re-reads the published path to say honestly whether it is still the verified file. It never overwrites, truncates, renames or deletes anything it did not create. `npm run distribution:pack -- [--publication] --out <dir>` is a convenience (it runs the build first); **its combined exit status is never gate evidence**. |
| `verify <tarball> --sha256 <hex>` | Checks a tarball against the reviewed contract in `tools/distribution/contract/`: digest, strict archive reader, archive safety, the inventory, exclusions and policies, the bounded pattern scan, package identity, the bundled methodology and the module-graph closure. It names the file's kind (test or publication build). Read-only. |
| `gate <name> --evidence <dir> -- <command…>` | Runs one gate command directly (no shell, no pipeline) and records the exit status read from that process, with the complete output. Refuses a command that stands for several. |
| `fingerprint-statement --evidence <dir>` | Records the SHA-256 of `contract/PLATFORMS.md` before the final pack. |
| `consistency --tarball <file> --sha256 <hex> --evidence <dir>` | Checks the statement inside the tarball against the evidence bound to the same SHA-256. It refuses a test build (`test-build`) before it looks at any evidence. |
| `verify-studio --tarball <file> --sha256 <hex> --evidence <dir>` | Installs the tarball offline, initializes a project with the installed `rdd`, and runs Studio from the installation in an unrelated working directory inside a network block that permits loopback only (shown effective by its own positive control): start and report, the session, the page and its identity, the channel, a refused second launch, the stop on SIGTERM and what it leaves, and that `ws` loaded no native add-on; then Studio's observation of `knowledge/`, the document workspace and the terminals (below), and the passes of Story v2/012: 108 checks in eleven passes. Writes `runs/studio.json`, bound to the digest. Drives no browser and starts no agent. |
| `verify-linux --tarball <file> --sha256 <hex> --evidence <dir> --reference <file> (--environment <distribution>:<arch>:<node>… \| --all-environments)` | Story v2.2/004. Installs the tarball offline, as a normal user, with no network and no compiler, in a container of each environment (Debian 12 or Ubuntu 24.04, arm64 or x64, Node.js 20.19.0, 22.12.0 or 24.22.2; the image is the stock distribution with Git, `ps` and the Node.js of the official image), and records the command-line cases, the installed Studio's checks (its ready report, loopback-only listener, single-use launch address, channel, observation, a document save, a terminal with its size and a background job, Working Tree Review, and SIGTERM, SIGINT and SIGHUP with nothing left behind) and the capability checks (no `flock`, no terminal component, no Git, no graphical session; a stand-in `xdg-open` as the positive control). Each record names its distribution release, processor, Node.js version and **evidence tier**: V1 a container on an arm64 kernel, V2 an x64 userland under emulation (not native x64), V3 native on a Linux machine of the same processor. |
| `verify-node --tarball <file> --sha256 <hex> --evidence <dir> --node <version>=<path>…` | Runs the installed-package matrix under each named Node.js, inside a `sandbox-exec` network block when its control holds. |
| `reference --out <file>` | Runs every case with the repository build and saves the reference bundle that `verify-linux` compares with. |
| `safeguard-probe --tarball <file> --sha256 <hex> [--evidence <dir>]` | Only for a test build, which declares `private: true` (the check reports `FAILED` for a publication build). Checks the publication safeguard: the static check, npm's refusal and, only inside an effective network block, the refusal probe. It never runs a publish command. |
| `record-not-run --sha256 <hex> --evidence <dir> --kind <node\|linux> [--node <version>] --reason <text>` | Records that a run was not made for this candidate, with its reason, so that the statement can say so (`not-rerun` claim). |
| `record-browser --sha256 <hex> --evidence <dir> --browser <name> --version <v> --os-version <v> --arch <a> --result <passed\|failed> --items <file>` | Records one by-hand check of Studio's page in one browser (never an automated one). `--items` is required: a JSON file naming every by-hand item `BH-01` to `BH-11` of the Story's checklist (`knowledge/ongoing/v2/stories/012-studio-integration-and-verification/by-hand-checklist.md`) as `"passed"`, `"failed"` or `"not-checked"`; an unknown item or outcome and a missing item are refused, an overall `passed` is refused unless every item passed, and the record carries each item's outcome, bound to the digest. The `studio-browsers` claim is accepted only with a record whose items all passed. |
| `save-bundle --raw <dir> --out <dir>` | Writes the sanitized, tracked evidence bundle `…/evidence/<sha256>/` (JSON and text only, three declared substitutions, 5 MiB limit, no tarball or binary). |

**Evidence.** Raw evidence (unsanitized records and output) lives outside the repository until Reconcile completes; the tracked, sanitized bundle for the final candidate lives in the Story folder under `evidence/<artifact SHA-256>/`. Evidence is bound to one SHA-256: any change to the tarball makes every earlier result inapplicable to the new file.

### Studio's distribution checks (Story v2/002)

The package carries Studio (`lib/studio`), the vendored `ws` (`lib/ws`) and `THIRD-PARTY-NOTICES.md`. `verify` also checks that the third-party code is exactly what the policy `vendored-third-party-code` allows (each `name@version` equals the lockfile and the installation, each MIT; `lib/ws/**` equals the locked files; the notices name every component and contain its license text), and that the built page names no origin (only the XML namespace identifiers and React's error-message link are allowed as addresses; a bare `http://`/`https://` prefix with no host and the bare word `@import` as a grammar token are not origins; every address with a host, a protocol-relative URL, an import statement, `url(https:` and a call of `importScripts` is refused). Studio's page is built into memory by Vite's own configuration, never into the shared `dist/`, with `NODE_ENV` set to `production` for the build and restored (a test run sets it to `test`, which would bundle React's development runtime with source paths); the staged page equals the shared build byte for byte.

The network block of Studio runs (`LOOPBACK_SANDBOX_PROFILE`) allows outbound connections only to loopback and binding and accepting only on loopback. It is used only after its positive control holds. The profile `(allow network* (remote ip "localhost:*"))(allow network* (local ip "localhost:*"))` looks equivalent and does not block: an unbound outbound socket's local address matches `localhost:*`.

The finalization of a Studio candidate differs from the one below as follows (PD-8, decision D-11): `multi-node` runs for the toolchain Node version only (`verify-node --node 24.22.2=<path>`) and `linux` is not run; each run that was not made is recorded with `record-not-run` and stated by a `not-rerun` claim in the statement; `verify-studio` runs as its own gate; the by-hand Safari and Chrome check is recorded with `record-browser` only after the Product Owner's explicit authorization. A candidate with the full matrix evidence passes the consistency gate unchanged.

### Studio's observation checks (Story v2/003)

`verify-studio` also starts the installed Studio in two further copies of an initialized project and drives it with the bytes a page-less client would send, inside the same loopback-only block (nothing in it uses a browser or an agent). A fixture is built beneath `knowledge/` first: nested folders, an empty folder, names that are not ASCII, a link to an unrelated folder, a FIFO and a file nobody may open. The first run (change notifications working) checks that the channel opens with `hello`, `state` and `activity`; that the status becomes `current`; that a client that connects after the scan receives a first `state` naming `knowledge` only and equal to an independent scan of the disk (no product code); that the link is a link with nothing behind it, the FIFO and the unreadable file are listed and never opened; that a selection of external changes (a new file, an edit, a renamed folder, a deleted subtree) reaches the page as `changes` that, applied in order, equal the disk and equal the complete `state` of a new connection; that the environment variables of the test commands (a held first scan, silent notifications, long intervals, a 1 ms heartbeat) change nothing and no installed file names them; and that nothing is printed and the stop on SIGTERM is the normal one.

The second run loses its change notifications for real. Its profile (`FSEVENTS_DENYING_PROFILE`) is the block above plus `(deny mach-lookup (global-name "com.apple.FSEvents"))`: the recursive watch starts and then fails asynchronously with `EMFILE`, with no test seam. The profile is used only after its own control holds (the loopback steps of the block under this profile, a recursive watch that delivers an event outside any profile and under the plain block, and an error under this profile). The run checks that the status becomes `not-current` with a reason class and no error text or path, that an external change still reaches the page by re-examination while the status does not read `current`, and that nothing is printed and the stop is normal. Run with the plain block instead, the check fails: it never claims a failure it did not see. This installed run verifies observation on macOS with local volumes and Node.js 24.22.2 only; `verify-linux` has one observation check of its own (a file created outside Studio reaches a connected page).

### Studio's terminal checks (Story v2/004)

The package also carries node-pty (`lib/node-pty`, with the prebuilt native modules for darwin-arm64, linux-arm64 and linux-x64, and the darwin spawn helper at mode 0755), the server-side xterm.js emulator packages (`lib/xterm-headless`, `lib/xterm-addon-serialize`, `lib/xterm-addon-unicode11`) and, bundled into Studio's page, xterm.js with its fit, Unicode 11 and web-links addons. The contract grows by the inventory entries (with `executable` modes), the descriptor's vendored and bundled components, the `vendored-third-party-code` tokens, the notices (each package's license text with its own copyright line; the two server packages that publish none are governed by the project's license file named by the descriptor's `licenseSource`), the required disclosure `studio-terminal` and its sentence in `PLATFORMS.md`. The page-origin guard refuses a **call** of `importScripts` (xterm.js only reads the name to detect a worker).

`verify-studio` runs a **second pass**, `checkInstalledTerminals`, **outside the network block**: a terminal lists its processes with `/bin/ps`, a setuid program that macOS refuses to run inside any `sandbox-exec` profile. The pass has its own home and project copy, claims the terminal capability with the launch's single-use ticket, opens a login shell and checks the terminal device, the canonical project root and the page's size, input and Ctrl-C of a running command, a resize seen by the program, closing an idle shell and a running command (only after the confirmation) with nothing left on their terminals, that the native helper is executable and no test seam is named anywhere in the installed package, and that the instance stops ending every terminal and leaving nothing. Its checks are recorded in `runs/studio.json` bound to the artifact digest, but **make no isolation claim**: the blocked checks (Studio, observation) and the unblocked terminal checks are distinguished in the statement and in the record (the first check of the second pass says it ran outside the block). Verified on macOS arm64 with Node.js 24.22.2 only; no browser.

The development checkout sets the executable bit of node-pty's published `spawn-helper` (the registry package carries none and the repository's install runs no script): `apps/studio/test/terminal-harness.ts` and the setup of `apps/cli/test/studio-terminal-scenarios.test.ts` do it, in test code only (gate PA-1, F-6); the shipped package's mode comes from the inventory and is proven from an installation.

The process-level terminal scenarios (`apps/cli/test/studio-terminal-scenarios.test.ts`) run without the network block for the same reason. SC-002 (the flood) sets the lagging threshold high so that it verifies a lossless stream with flow control under a slow reader; the lagging path is verified by `terminal-pages.test.ts` and SC-004, and no second flood test with lagging enabled exists (Product Owner decision at gate PA-1).

### Studio's document checks (Story v2/005)

The package also carries Studio's document workspace: Core's `documents/access.js`, Studio's `server/documents/**` and `shared/{documents,languages,theme}.js` and, bundled into the page, CodeMirror 6, the Lezer parsers and the micromark and mdast packages (all MIT). The contract grows by those entries, the descriptor's bundled components (`escape-string-regexp` 5.0.0, which npm installs nested, is declared through the optional field `installedAt`), their `vendored-third-party-code` tokens, the notices, the required disclosure `studio-documents` and its sentence in `PLATFORMS.md`, with `studio-terminal` (the hostile-output clause is no longer under "Guaranteed and tested"), `studio-observation`, `third-party-code` and the Studio claim (which now names the documents) corrected or extended. The page-origin guard accepts a bare `http://` or `https://` prefix with no host and the word `@import` as a grammar token, and still refuses every address with a host, a protocol-relative URL, an import statement, `url(https:` and a call of `importScripts`.

`verify-studio` runs a **third pass** between the observation and the terminals, `checkInstalledDocuments` (`tools/distribution/src/document-run.ts`), **inside** the loopback-only block (documents need no `/bin/ps`), in a project copy and a home of its own, driven by a raw WebSocket client that claims the capability with the launch's single-use ticket and sends the bytes a page would send (no browser, no agent). Its 14 records, the first saying that the block was effective: the exact bytes and SHA-256 version of an opened document; a save with the loaded version that keeps the permission bits and leaves no temporary file; a save from an old version after another program wrote the file, answered as a conflict with the other program's text kept on disk; a protected name (`.env`) refused with its content in nothing the server sent; a symbolic link to an outside file refused with that file unchanged; the link check; the theme remembered in `.rdd/local.json` as two-space JSON; a session cookie alone receiving no document content; the project differing only by the settings file and the document; nothing printed; a clean stop on SIGTERM; and the previous instance's capability refused at the next instance. With no effective block the first record fails and nothing is claimed. Together with the earlier passes and the terminals that makes 48 checks (13 foundation, 11 observation, 14 documents, 10 terminals), recorded in `runs/studio.json` bound to the artifact digest; the terminal checks still ran outside the block and make no isolation claim. Verified on macOS arm64 with Node.js 24.22.2 only; no browser.

**Running and reading the document tests** (always through `npm test`, as above; each file is deterministic and uses temporary projects):

| Scope | Command |
|---|---|
| Core's document access | `npm run test -- --workspace packages/core -- file-read-exact anchored-section file-temporary-names file-replace-conditional file-create-if-absent` |
| Studio server and page | `npm run test -- --workspace apps/studio -- documents theme` (every `documents-*` and `page/documents-*` file, and the theme tests; the bounds are in `documents-bounds.test.ts`) |
| Process-level scenarios SC-001 to SC-006, integrity | `npm run test -- --workspace apps/cli -- studio-document-scenarios documents-integrity studio-settings-commands` |
| Responsiveness measurement | `npm run test -- --workspace apps/cli -- documents-performance` and `npm run test -- --workspace apps/studio -- page/documents-performance` |
| Distribution contract and statement | `npm run test -- --workspace tools/distribution -- documents-statement terminal-statement third-party inventory policy assembly installed-studio` |

The scenarios run the shipped command as a child process and drive it with the **test page client** (`apps/cli/test/document-wire.ts`, built from the page's own pure modules over the raw WebSocket wire, on a fast clock), the fixture CLI's `RDD_FIXTURE_DOCUMENTS` seams (`hold`, `fail`, `tuning`; never set by the shipped command) and, for integrity, a tripwire `git`. The two measurement files print one `DOCUMENT-MEASUREMENT {json}` line per figure (read `ms` against `limitMs`; `source` says whether the repository's largest document or a synthetic one of the same size was used) and fail only when a value of the plan does not hold; Core's `file-replace-conditional.test.ts` prints the check-to-replace window as a `[measurement]` line. The figures exclude the browser's layout, paint and input (Preview and the mode switch are measured as the render model and the static render in Node and as the editor's state, without a DOM; typing is one state transaction), so they are one-machine measurements, not benchmarks.

A cross-workspace reminder: the `tools/methodology` guard scans the tests and sources of every workspace (no test may both compute a repository-root path and name a development-copy file such as `AGENTS.md`), and a run limited to the workspaces of a change does not exercise it; a `tools/distribution` suite is red until a new first-party module is declared in the contract's inventory. A candidate whose `npm-test` gate failed is recorded as failed, with the Product Owner's decision, and never as passed; a passing consistency check does not make it verified.

### Studio's installed checks of Story v2/012

`verify-studio` runs seven more passes (60 checks) on the synthetic project that `records-run.ts` builds with the **installed** `rdd init --agent claude-code` (two versions, three Stories, task lists and both registries; the expected values are written by the check, never read from product code). **Inside** the loopback-only block: security and launch (another origin, no or a forged or a stopped instance's session, a reused launch address, an upgrade without the cookie, documents outside the project, two projects at once) with the **readiness figure** (five launches, each timed from the process spawn to the first accepted connection and to the start report; recorded with median and maximum in `runs/studio.json`, **never asserted**); records (the delivered records, an external edit without a restart, an unknown term, an unreadable hub and a registry of 1 MiB + 1 byte delivered as unknown); and Knowledge Search and Working Tree Review on a copy that is a fixture repository built by the check and on a copy with no Git. **Outside** the block (a command starts a terminal, which needs `/bin/ps`; no isolation claim): commands, reaching a **stand-in** `claude` (no real agent), the read-only archive of a released version, and one continuous session that ends on SIGTERM and then on SIGKILL, recording what the kill left before stopping, by identity, only the processes the check owns. Each pass has negative tests in `tools/distribution/test/installed-studio.test.ts` that remove a refusal in a copy of the installed package (or alter the check's own expected value) and must fail the named check; the new modules are admitted by name in `tools/distribution/test/boundary.test.ts`. A process listing prints non-ASCII bytes in `M-` notation, so the continuous session recognizes the project by an ASCII fragment as well as its path (`test/session-matcher.test.ts`). The Story's by-hand checklist (`BH-01` to `BH-11`) is `knowledge/ongoing/v2/stories/012-studio-integration-and-verification/by-hand-checklist.md`.

### Finalization procedure

Followed in order for the final candidate; any failure, or any byte that must change, means a new candidate and every gate again (no result is carried from one digest to another). Nothing is committed by any step. The file that is published is the publication build that passed these checks, never a second build.

1. A rehearsal candidate and all gates, to learn what the claims should say (no evidential status; never written to the repository).
2. Finalize `tools/distribution/contract/PLATFORMS.md` (canonical tagged claims, no digest), and finish `CHANGELOG.md`: the text under "Unreleased" gets the version and the publication date as its heading, a new, empty "Unreleased" stays above it, and the Product Owner approves the whole text.
3. `gate statement-fingerprint`, then `gate build`, then `gate pack` with `pack --publication` (the direct command, never the convenience script): the final candidate and its SHA-256. Note that SHA-256: every check below runs on this file, and this same file is published.
4. `gate lint`, `typecheck`, `npm-test` (with `RDD_DISTRIBUTION_TARBALL` and `RDD_DISTRIBUTION_SHA256`), `multi-node`, `linux`, all with the artifact's `--artifact-sha256`, each recording its own observed exit status.
5. `gate consistency`, then `save-bundle` into the Story's `evidence/<sha256>/`. The raw, unsanitized copy stays outside the repository until Reconcile completes.

Acquisition (`dist/acquire.js`) is run by hand, separately, and its items are removed afterwards; it is never part of `npm test`, packing or any verification.

**Limits you should know.** After SIGKILL, a power loss or a crash, `pack` cannot clean up: its staging area (`rdd-toolkit-pack-<date>-<pid>-<random>`) may remain, is never reused or removed by a later run, and is safe to delete by hand. A kill between the link and the report can leave a published file without a report, which must not be used as a candidate. `pack` detects a change to the published file only at its final check, so every later use must verify the SHA-256.

## Migration verification (Story v1/009-existing-project-migration)

**Historical projects.** `tests/fixtures/historical/<name>/` holds, in inert storage form, the project that `rdd init --agent claude-code` and `rdd init` produced with methodology `2.0.0` before this Story changed anything (see its `README.md`), and one project of methodology `2.1.0` captured before `2.2.0` was frozen. Every use authenticates the project first (`apps/cli/test/historical-fixture.ts`): manifest, every recorded size and SHA-256, the resource-set identity against the version ledger, and the previous 11-byte pointer. They are the one source of "an earlier project" for update scenarios and the installed-package matrix.

**Fixture tooling.** The private workspace `tools/migration-fixtures` (not distributed, nothing depends on it) is run as `node tools/migration-fixtures/dist/cli.js <command>`. Each command writes only to its explicit output or project argument, never inside the repository, and reads no version-control data, environment or clock:

| Command | What it does |
|---|---|
| `materialize <fixture> --out <dir> [--variant <v>] [--historical <dir>]` | Writes a synthetic fixture (`service-a`, a TypeScript/Node service; `cli-b`, a Python command-line tool) or one variant into an empty directory outside the repository. Variants that overlay a stored historical project need `--historical tests/fixtures/historical`. |
| `install-development-copy <project> --from <root>` | Overlays the development copy's rules and Skills onto a project (rehearsal only; the result is never evidence for a criterion that depends on the manifest or a Toolkit command). Refuses a link on the way. |
| `snapshot <dir> --out <file>`, `compare <a> <b> [--allow <glob>…]` | Types, modes, sizes, digests and link targets; differences are added, removed or changed paths. |
| `scan-canaries <fixture> --project <dir> [--transcript <file>…]` | Finds canary values outside their original file and, by provenance class, in transcripts (class K nowhere; class T only in the tool result that read its source). Reports identities and locations, never values. A transcript in an unrecognized format is reported as not checked. |
| `check-records <project>` | Checks Story 000's records against the Skill's fixed templates (closed vocabularies, unique identities, inventory counts, promoted claims traced to verified or confirmed claims, closure conditions). |

**Real-agent verification** (class F) is dedicated real-world validation: it runs only on the Product Owner's explicit authorization, outside the automatic suites. Transcripts and raw snapshots stay outside the repository; only sanitized excerpts (canary and personal values replaced by their identifiers, home and user paths by placeholders) enter tracked evidence. Tests of the migration Skill and of the record format read the development copy only from an explicit root named in `RDD_DEVELOPMENT_COPY_ROOT`, and read the distributed copy through Core.

## Automated result reporting

Implemented in `tests/reporter` per `TEST_METHODOLOGY.md` §8. It runs Vitest in each workspace, reads Vitest's JSON output, and updates [`status/TEST-STATUS.md`](status/TEST-STATUS.md). Only this mechanism writes that file; do not edit it by hand (resolving merge conflicts faithfully under §8.3 is the exception).

- **Test identity:** `<workspace dir>::<test file relative to workspace>::<suite titles> > <test title>`, for example `apps/cli::test/smoke.test.ts::@rdd-toolkit/cli > builds and resolves workspace dependencies`. Renaming a workspace directory, file, suite or test creates a new identity. Duplicate identities in one run abort recording.
- **Recorded per test:** latest outcome (`passed` or `failed`), execution timestamp as ISO 8601 with UTC offset (the start of the test file's execution, whole seconds), the full HEAD commit hash, and the working-tree state.
- **Working-tree state:** `clean` means the exact commit. `dirty:<fingerprint>` means uncommitted changes existed; the fingerprint is a hash of the tracked diff and untracked, non-ignored files, excluding `tests/status/` so that recording cannot change the state it reports. If the tree changes while tests run, nothing is recorded.
- **Preservation:** only tests that actually executed are updated. Every other recorded result keeps its outcome, timestamp and revision. Skipped, `todo` and filtered-out tests are never recorded (they do not overwrite a previous result) and are counted in the command output. A test file that fails to load produces no results and a non-zero exit, so its previous results remain.
- **Exit status of `vitest`:** the report decides which tests passed and failed, but the run is successful only if every workspace's `vitest` also exited with 0 (Story `v2/012`, Issue `Q-025`). A workspace whose `vitest` exits non-zero or by a signal although none of its executed tests failed and no test file failed to load is listed as an abnormal exit, its executed tests are still recorded as they ran, and `npm test` exits 1. A workspace with failed tests or an unloadable test file is reported as before and not listed twice.
- **Failures and reruns:** a failed execution updates the test's latest result and is also retained in the **Failed attempts** table (timestamp, revision, working-tree state, one-line truncated failure summary with local paths removed). Later passing reruns update the latest result but do not remove the failed attempts. The most recent 10 failed attempts per test are kept.
- **Determinism and merging:** the file is a pure function of its data: sorted, one row per line, LF only, no generation timestamp. If the existing file cannot be parsed (for example it contains conflict markers) the run aborts before executing tests and leaves it untouched. When two branches both change a row, keep the row with the later actual execution, with its original timestamp and revision (§8.3).
- **No recursion:** no hook or automatic workflow runs the reporter (the `pre-push` hook runs only the unrecorded `test:fast`, and the Linux workflow is dispatched by hand), so publishing the report cannot trigger a test and report cycle.
- **Git:** the reporter shells out to `git` for the revision and tree state. This is development infrastructure only; the distributed Toolkit has no Git dependency.

The reporter's own tests exercise success, failure, partial runs, repeated runs, reruns, skips, unloadable files, conflict-marker reports, duplicate identities and tree changes against isolated fixtures.

## Not yet established

These are referenced by the governance but deliberately not created, because no corresponding evidence or decision exists yet:

- `tests/status/net/`: created when the first Nightly Net run exists. (`tests/status/FLAKY.md` exists since the first confirmed flaky test, 2026-12-06.) `tests/status/TEST-STATUS-by-hand.md` exists (actual manual verification, recorded separately from generated results).
- An approved **smoke set**: requires Product Owner selection; none exists.
- **Automatic CI** and a designated integration branch. The one workflow, `.github/workflows/linux.yml`, is dispatched by hand only and has never run.
- Persona and load tests. What the existing suites cover, the browser scenarios of `tests/browser` included, is in `knowledge/fundamental/testing/test-infrastructure.md`.
- Pruning of results for deleted or renamed tests: their last recorded rows remain until removed by a deliberate edit.
