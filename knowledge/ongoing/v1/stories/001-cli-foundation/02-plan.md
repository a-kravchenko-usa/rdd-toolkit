# 001-cli-foundation — Technical Plan

Input: approved [`01-spec.md`](./01-spec.md) (Product Owner, 2026-12-05; OQ-1 to OQ-6 resolved as recommended), including the FR-014/AC-014 correction approved by the Product Owner during planning (see the spec's §12).

Context checked during planning:
- No Show-Runners are configured (`knowledge/fundamental/show-runners/` does not exist), so there is no brief and no review obligation.
- `PRODUCT_METHODOLOGY.md` is empty, so no product obligations apply.
- The `v1` Issue and Release Blocker registries are empty, so no Known Behavior applies.
- Today `apps/cli` and `packages/core` export only `packageName`, and no `bin` exists.
- `TEST-STATUS.md` records 37 passing tests, none covering CLI or Core behavior.
- Planning environment: Node 24.22.2 and npm 11.19.1; declared engines `^20.19.0 || >=22.12.0`.

## 1. Architecture & Domain Changes

### 1.1 Core (`@rdd-toolkit/core`): presentation-free primitives (FR-011, FR-012)

| File | Content |
|---|---|
| `src/failure.ts` | `type FailureCategory = "operational" \| "usage"`; `class RddFailure extends Error { readonly category: FailureCategory }`; `isRddFailure(value): value is RddFailure` |
| `src/working-directory.ts` | `resolveWorkingDirectory(options: { requested?: string; base?: string }): Promise<string>` |
| `src/index.ts` | Keeps `packageName` (the existing smoke test stays unchanged) and exports only the items above |

Core contains no terminal output, no `process.exit`, no argument parsing, no dependency on the CLI package, and no network, child-process or version-control facilities.

**Working-directory resolution rule** (FR-011, OQ-4):

1. `requested === ""` fails with `RddFailure("usage", "working directory must not be empty")`.
2. `base` is the given `base`, otherwise `process.cwd()`. If `process.cwd()` throws, resolution fails with an operational failure: `current working directory is not accessible`.
3. `target = path.resolve(base, requested ?? ".")`. `.` and `..` segments are resolved lexically first, as a shell's `cd` does (not `cd -P`).
4. `fs.realpath(target)` produces the canonical path, with symbolic links resolved (the approved OQ-4 rule).
   - ENOENT, including a dangling link, fails with `working directory does not exist: <path>`.
   - Any other error (for example EACCES, ELOOP or ENAMETOOLONG) fails with `working directory is not accessible: <path>`.
5. If `stat` shows it is not a directory, including a link to a file, it fails with `working directory is not a directory: <path>`.
6. If `access(R_OK | X_OK)` fails, it fails with `working directory is not accessible: <path>`.
7. Return the canonical absolute path.

Resolution never searches ancestors, never reads marker files and never involves version control (BR-2, BR-4).

A deleted process working directory resolves deterministically to exit 1. Node caches `process.cwd()`, so a stale path fails at step 4; if the call throws instead, step 2 fails.

### 1.2 CLI (`@rdd-toolkit/cli`): presentation only (FR-001 to FR-010, FR-016)

Argument parsing uses Node's built-in `node:util` `parseArgs`. **No new runtime dependencies.**

| File | Responsibility |
|---|---|
| `src/command.ts` | Command definition types and `CommandRegistry` (§1.3) |
| `src/parse.ts` | Argv analysis (§1.4) |
| `src/help.ts` | `renderGlobalHelp(registry)` and `renderCommandHelp(definition)`. Fixed layout with columns padded to the longest entry; no wrapping and no terminal-width dependence. |
| `src/outcome.ts` | The single `EXIT_CODES` table, used by both outcome mapping and help rendering. Error formatting (§1.5). |
| `src/run.ts` | `run(argv, { commands, stdout, stderr, getVersion, base? }): Promise<number>`. In-process, never terminates the process, fully injectable. |
| `src/version.ts` | `readPackageVersion(url)` reads `version` from the CLI's own `package.json`, so the version is not duplicated (FR-004). |
| `src/main.ts` | `runMain({ commands })`: process wiring (§1.6) |
| `src/commands/index.ts` | `builtInCommands: readonly CommandDefinition[] = []`. This is the single registration point for shipped commands, and it is empty in this Story (FR-016). |
| `src/index.ts` | Keeps `packageName`; exports `run`, `runMain`, `CommandRegistry`, `CommandRegistrationError`, the public types and `EXIT_CODES` |
| `bin/rdd.js` | Tracked shim, file mode 755: `#!/usr/bin/env node` followed by `import { runMain } from "../dist/main.js"; runMain();` |

`package.json` changes:
- add `"bin": { "rdd": "./bin/rdd.js" }`
- set `"files"` to `["dist", "bin"]`

Because the shim is a tracked file, npm can link it before any build. Running `npm install` records the `bin` in `package-lock.json` and links `node_modules/.bin/rdd` inside the repository.

The declared dependency on `@rdd-toolkit/agents` is left unchanged and unused.

### 1.3 Command registration (FR-006, FR-007)

A `CommandDefinition` has these fields:
- `name`
- `summary`: one line
- `description`
- `options?`: a list of `{ name, type: "string" | "boolean", description, valueName? }`
- `arguments?`: a list of `{ name, description, required? }`, where `required` defaults to true
- `handler(context): void | Promise<void>`

The handler receives a `CommandContext` with:
- `options`: the parsed option values
- `arguments`: positional values by name
- `cwd`: the resolved absolute directory
- `stdout` and `stderr`: each an `OutputChannel`, which is `{ write(text: string): void }`

`CommandRegistry.register(definition)` throws `CommandRegistrationError` and leaves the registry unchanged when:
- the name does not match `^[a-z][a-z0-9]*(-[a-z0-9]+)*$` (this rejects empty names, uppercase and spaces)
- the name duplicates a registered one
- the name is reserved: `help` or `version`
- the summary is empty or spans more than one line
- an option name is duplicated or collides with a global option (`help`, `version`, `cwd`)
- a required argument follows an optional one

`list()` sorts by code-unit order, so listing depends on neither registration order nor locale. `get(name)` returns a definition or `undefined`.

A name is a single segment. A future Story can add a `subcommands` field without changing this contract (OQ-5).

### 1.4 Argument analysis (FR-005, FR-008)

1. Split argv at the first `--`. Everything after it is positional.
2. **Informational scan.** Among the tokens before `--`, the exact tokens `--help` or `-h` request help, and `--version` requests the version. Help takes precedence over version.
3. **Command candidate.** The candidate is the first token before `--` that does not start with `-`, skipping the separate value that follows `--cwd`. A token that starts with `-` is never taken as an option value; a dash-leading path needs the `--cwd=-x` form.
4. **Dispatch order:**
   - Help with a candidate gives command help. An unregistered candidate is a usage error (exit 2).
   - Help without a candidate gives global help.
   - Otherwise, version.
   - Otherwise, empty argv gives global help (OQ-1).

   Informational options do not validate other options and do not resolve the working directory.
5. **Strict parse** for everything else:
   - Tokens before the command name are parsed against global options only.
   - Tokens after it are parsed against global options plus the command's options.
   - Any repeated option is a usage error.
   - Positionals are checked against the command's argument definitions: a missing required argument and an extra argument are both usage errors.
6. All messages come from the CLI's own catalog (§1.5), never from Node's `parseArgs` error text, so output stays stable across Node versions.

After a successful parse, the CLI calls `resolveWorkingDirectory({ requested: values.cwd })` from Core and then invokes the handler.

### 1.5 Error model, exit codes and messages (FR-007, FR-009, BR-8)

| Outcome | Exit code | stderr |
|---|---|---|
| Success | 0 | — |
| `RddFailure` with category `usage` (including every parse error) | 2 | `rdd: error: <message>` and then `Run "rdd --help" for usage.`, or `Run "rdd <command> --help" for usage.` when the command is known |
| `RddFailure` with category `operational` | 1 | `rdd: error: <message>` |
| Anything else thrown or rejected, including non-`Error` values | 1 | `rdd: error: unexpected internal error: <first line of the Error message, or String(value)>` |
| SIGINT | 130 | — |

- Stack traces never appear.
- User-supplied values inside messages are rendered with `JSON.stringify`, which keeps them on one line and escapes control characters.

**Message catalog** (a stable contract):
- `unknown command "<x>"` (`rdd ""` gives `unknown command ""`)
- `unknown option "<x>"`
- `option "--<name>" requires a value`
- `option "--<name>" does not take a value`
- `option "--<name>" was specified more than once`
- `unexpected argument "<x>"`
- `missing required argument <name>`
- `no command specified`
- the working-directory messages from §1.1

### 1.6 Process wiring (`runMain`)

`runMain` does the following:
1. Passes `process.argv.slice(2)`, `process.stdout` and `process.stderr` to `run`.
2. Supplies `getVersion` through `readPackageVersion`. The version is read only when `--version` is requested.
3. Sets `process.exitCode` without forcing an exit, so piped output drains completely.

Signal and stream handling:
- **SIGINT:** `process.exit(130)`.
- **stdout EPIPE, when the reader closed early:** exit silently, keeping the exit code of the outcome, or 0 if no outcome exists yet. No message and no stack trace.
- **Any other stdout error:** reported as an unexpected internal error, exit 1.

## 2. Database & Persistence Changes

None. The only file read at runtime is the CLI's own `package.json`.

## 3. API & Backend Changes

No network APIs. The public in-process interfaces are the Core exports in §1.1 and the CLI exports in §1.2.

## 4. User Interface Changes (terminal)

Global help (`rdd`, `rdd --help`, `rdd -h`) goes to stdout and exits 0:

```text
Usage: rdd [options] <command> [command options]

Reconciliation-Driven Development toolkit.

Options:
  -h, --help    Show help and exit
  --version     Show the Toolkit version and exit
  --cwd <path>  Directory to operate on (default: current directory)

Commands:
  No commands are available.

Run "rdd <command> --help" for help with a command.

Exit codes:
  0    Success
  1    Operational failure or unexpected internal error
  2    Usage error
  130  Interrupted (SIGINT)
```

When commands are registered, the `Commands:` section lists `<name>  <summary>`, sorted and aligned.

Command help uses the same style:
- `Usage: rdd <name> [options] <arg> [<optional-arg>]`
- the description
- `Arguments:`, `Options:` and `Global options:` sections

`rdd --version` prints the bare version followed by a newline, for example `0.0.0` (OQ-2).

All output is plain text: no ANSI escape sequences, no `isTTY`-dependent behavior and no interactive prompts (FR-010).

## 5. Cross-Cutting Requirements

| Obligation (constitution §6, spec BR) | How it is satisfied in this Story |
|---|---|
| Local-first (BR-1), side-effect freedom (FR-013) | No writes, no network and no external programs in CLI or Core. Proven by guard and side-effect tests. |
| Version control independence (BR-2) | No VCS imports or behavior in CLI or Core. Guard tests. |
| Methodology authority (BR-3) | The CLI only hosts commands; it contains no workflow logic. |
| Filesystem truth (BR-4) | Resolution reports failures and never creates, repairs or substitutes a directory. |
| Shared Core (BR-5) | Resolution and failure categories exist only in Core; the CLI imports them through Core's public entry. Guard tests. |
| Sandbox isolation (BR-6) | Neither package depends on `apps/sandbox`. |
| English (BR-7) | All help and messages are English. |
| Distribution integrity | Not affected; packaging belongs to Story 008. |

- **Affected data:** none persisted. Data classification: none.
- **Registries:** none affected.
- **Product Methodology obligations:** none (the methodology is empty).
- **Show-Runners:** none configured.
- **Fundamental knowledge to reconcile at `/reconcile`** (not changed during planning):
  - `technical/workspace-architecture.md`: CLI `bin` and Core exports
  - `technical/build-and-tooling.md`: a `bin` mapping now exists
  - `testing/test-infrastructure.md`: new integration, child-process and guard tests
  - possibly a new Fundamental file for the CLI contract (exit codes and messages), decided at reconciliation

## 6. Test Scenarios & Verification

### 6.1 Test Pyramid classification

**Pure Engine / Domain / Backend Utility** (interfaces without UI changes). The Story has no screens and no multi-step user journey, so it gets **0 E2E/simulator scenarios and no `SC-*` identifiers**.

Required layers:
- typecheck and lint
- unit tests
- integration tests, both in-process through `run()` and as child processes against the built executable
- guard tests

All tests:
- use only OS temporary directories, with no real project data and no network (apart from the local installation check below, which also runs offline)
- are discovered by Vitest's default rule and executed through `npm test`

Child-process tests rely on `dist`, which `npm test` builds first. On macOS, temporary paths resolve through `/private/var`, so expected paths are compared after `realpath`.

### 6.2 Verification matrix

| Test file | Covers | AC |
|---|---|---|
| `packages/core/test/failure.test.ts` | Failure categories and `isRddFailure` | AC-009, AC-012 |
| `packages/core/test/working-directory.test.ts` | Every rule in §1.1: default base; relative path; `.`/`..`; spaces and non-ASCII; empty value; missing path; file; `chmod 000` directory; link to a directory; link to a file; dangling link; nested directory beneath `.git`/`.rdd` markers resolves to itself; very long path | AC-011 |
| `packages/core/test/boundary.test.ts` | Guard: no CLI dependency; no `console`, `process.exit`, `process.stdout`/`stderr` or `parseArgs`; no network, child-process or VCS imports; runtime dependencies limited to `@rdd-toolkit/*` | AC-012, AC-013 |
| `apps/cli/test/registry.test.ts` | Valid registration; invalid, duplicate, reserved and colliding definitions rejected with the original command unchanged; identical listing regardless of registration order | AC-006 |
| `apps/cli/test/help.test.ts` | Golden global help with no commands and with test commands; command help; `-h` identical to `--help`; sorted, deterministic output | AC-002, AC-003, AC-006, AC-016 |
| `apps/cli/test/run.test.ts` | Precedence and bare invocation; each usage error (unknown command, unknown option, missing value, repeated option, unexpected positional) giving exit 2 with empty stdout and the handler not invoked; handler context (absolute cwd, parsed arguments, both channels); sync and async success; each category's exit code; uncategorized and non-`Error` throws; no stack-trace lines; a Core failure surfacing as the correct exit code | AC-003, AC-005, AC-007, AC-008, AC-009, AC-012 |
| `apps/cli/test/version.test.ts` | `readPackageVersion` against temporary `package.json` files with different versions; a missing or invalid version gives an internal error | AC-004 |
| `apps/cli/test/process.test.ts` | Child processes of `bin/rdd.js` (built-in behavior only: help, version, usage errors) and of the test fixture (anything that needs a command, because the shipped CLI registers none): stdout/stderr separation at file-descriptor level; exit codes; SIGINT gives 130; early reader close (after help and after 1 MB of output) produces no stderr text and no hang; piped output identical to file-redirected output; deleted working directory gives exit 1 for a command and 0 for `--help`/`--version`; invocation through a symlink located in a directory whose name contains spaces; `--version` equals the CLI `package.json` version | AC-001, AC-004, AC-009, AC-010, AC-011 |
| `apps/cli/test/side-effects.test.ts` | Runs the AC-002 to AC-011 invocations (built-in ones through `bin/rdd.js`, command ones through the test fixture) with an empty temporary cwd and a temporary `HOME`: recursive listing and modification times unchanged, no `.rdd` created | AC-013, AC-016 |
| `apps/cli/test/boundary.test.ts` | Guard: Core imported only as `@rdd-toolkit/core` (no deep or relative paths); no network, child-process, VCS, `readline`, `isTTY` or ANSI usage; runtime dependencies limited to `@rdd-toolkit/*`; `builtInCommands` empty | AC-012, AC-013, AC-016 |
| `apps/cli/test/install.test.ts` | Local installation verification (§6.3): built-in behavior through the installed `rdd` executable, and a working-directory failure through the installed package's public interface with a test-only probe command | AC-001, AC-014 |
| `apps/cli/test/fixtures/test-cli.mjs` | Test-only entry that calls `runMain` with test commands (wait-forever, large output, fail by category) and a deleted-cwd mode. Not part of the shipped CLI. | — |

AC-015 is met when every row passes under `npm test`, is recorded in `tests/status/TEST-STATUS.md`, and `npm run build`, `lint` and `typecheck` pass. FR-015 is covered by the matrix as a whole.

### 6.3 Local installation mechanism and verification (FR-014)

1. `npm pack` the five workspaces in the dependency chain (cli, agents, core, schemas, methodology) into a temporary directory.
2. Run `npm install --prefix <tmp>/prefix --offline --no-audit --no-fund <tarballs>` with `HOME`, `npm_config_cache` and `npm_config_userconfig` pointed inside the temporary directory.
3. With `<tmp>/prefix/node_modules/.bin` on `PATH`, run through the installed `rdd` executable:
   - `rdd --help`: exit 0
   - `rdd --version`: exit 0, equal to the `package.json` version
   - `rdd nope`: exit 2

   The shipped CLI registers no commands, so the installed executable cannot reach a working-directory failure: resolution happens only after a registered command parses successfully (§1.4).
4. Verify a working-directory failure through the installed package's public interface:
   - The test writes a probe script to `<tmp>/prefix/probe.mjs`. The temporary directory lies outside the repository, so `@rdd-toolkit/cli` can resolve only to the installed copy.
   - The probe imports `runMain` from the installed `@rdd-toolkit/cli` and calls it with one test-only command, `probe`, whose handler must not run.
   - Run `node <tmp>/prefix/probe.mjs --cwd <missing> probe`.
   - Expect exit 1, empty stdout, and stderr exactly `rdd: error: working directory does not exist: "<missing absolute path>"`.
   - The exact message proves that the installed CLI maps the installed Core's failure category correctly. If the two packages did not recognize each other's failures (for example, because of a duplicate Core copy), the exit code would still be 1, but the message would read `unexpected internal error`.
   - The probe is test-only. It is not part of the shipped CLI and adds no shipped command.
5. Remove the temporary directory.
6. Assert that the names in the real global npm prefix's `lib/node_modules` and `bin` are identical before and after the test.

This verification asserts no tarball contents or packaging policy; those belong to Story 008. It uses a long test timeout (about 120 s).

Developer convenience, not a requirement: after `npm install && npm run build`, `npx rdd` works from the repository root.

### 6.4 Gates during `/implement`

- Affected-workspace checks for each parent slice.
- Onion verification before each commit.
- `npm run build`, `lint` and `typecheck` must pass.
- `tests/status/TEST-STATUS.md` must be updated through `npm test`.

## 7. Delivery Boundaries (input for `/tasks`)

1. **Core primitives:** failure categories and working-directory resolution, with their tests and guard.
2. **CLI engine:** registry, argument analysis, help, outcome mapping and `run`, with in-process tests.
3. **Process wiring:** `runMain`, version reading, the bin shim, the lock-file update, plus child-process, side-effect and CLI guard tests.
4. **Local installation verification.**

Each boundary depends on the previous one.

## 8. Potential Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Offline installation of tarballs whose dependencies use the `"*"` workspace range is unproven | Exercise it first within boundary 4. If npm requires the registry, stop and revise this plan with the Product Owner instead of improvising. |
| The installation test adds an estimated 10–30 s to every `npm test` run | Accepted; measure it during `/implement` and report it. |
| The `chmod 000` test is meaningless when running as root | The test asserts its own precondition and fails visibly rather than skipping. |
| macOS temporary paths resolve through `/private/var` | Compare expected paths after `realpath`. |
| `parseArgs` behavior can differ between Node 20.19 and 24 | The CLI owns all messages. Tests run only on the local Node version, which is a stated verification limitation. |
| FR-010 does not specify an exit status after a broken pipe | This plan fixes "keep the outcome code, otherwise 0". Tests assert only silence and termination. |

**Sandbox recommendation: Skip.** The Story has no interactive UI to prototype, and its technical uncertainty (offline installation) is resolved within boundary 4.
