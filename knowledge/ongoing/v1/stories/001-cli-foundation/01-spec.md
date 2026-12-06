# 001-cli-foundation — Specification

## 1. Overview

Establish the foundation of the `rdd` command-line interface: a runnable `rdd` executable with `--help` and `--version`, a registration mechanism through which later Stories add commands, one consistent error and exit-code contract, deterministic resolution of the directory a command operates on, and integration with the shared Core. The Story ships **no product commands**.

Source of scope: the Product Owner's `/specify` request for this Story (planning input: Story 001 in `RDD-TOOLKIT-ROADMAP.md`, which is not Fundamental knowledge).

## 2. Problem Statement

Today `apps/cli` and `packages/core` are one-line placeholders and no `rdd` executable exists. Every later CLI capability (initialization, adoption, validation, updates) would otherwise have to invent its own entry point, argument handling, error output, exit codes and directory handling, producing inconsistent behavior and duplicated logic that Studio cannot reuse.

## 3. Goals

- G1. `rdd` runs from a terminal after a local installation.
- G2. Users can discover usage and the Toolkit version without reading documentation.
- G3. A later Story adds a command by registering it, without changing dispatch, help, error or exit-code behavior.
- G4. Every failure is reported the same way and maps to a documented exit code, so scripts can rely on it.
- G5. The directory a command operates on is resolved once, explicitly and identically for every command, by shared Core code.
- G6. The foundation is proven by isolated automated tests and by a local installation check.

## 4. Scope & Out of Scope

**In scope**
- The `rdd` executable and its local installation verification.
- `--help` (global and per command) and `--version`.
- Command registration and the command execution contract.
- The error model, message format, output streams and exit codes.
- Working-directory resolution, provided by Core.
- Core integration boundary between CLI and Core.
- Isolated automated tests and a local installation verification procedure.

**Out of scope** (separate Stories; this Story must not implement them)
- Project initialization, project manifest (`.rdd/`), adoption, validation, methodology updates (Stories 003, 005, 006, 007).
- Methodology distribution or bundled resources (Story 002).
- AI agent detection, adapters or invocation (Story 004).
- Studio and `rdd studio` (Stories 009+).
- Distribution packaging: tarball contents, bundling, clean-install verification, public publication, the final npm package name (Story 008).
- Machine-readable output (for example JSON), colored output, interactive prompts, shell completion, configuration files, verbosity or debug options, update notifications, telemetry.
- Windows and Linux support claims (macOS is the primary platform).

## 5. User Stories

- US-1. As a developer, I run `rdd --help` to see what the tool offers and how to get help for a command.
- US-2. As a developer or script author, I run `rdd --version` to learn which Toolkit version is installed.
- US-3. As a script author, I rely on exit codes and on errors going to stderr to detect and handle failures.
- US-4. As a Toolkit developer, I add a new command by registering it and get help, argument errors and exit-code mapping for free.
- US-5. As a Toolkit developer, I rely on one shared way to resolve the project directory so CLI and Studio behave the same.

## 6. Functional Requirements

- **FR-001 Executable.** The Toolkit provides an executable named `rdd`. After local installation (FR-014), typing `rdd` in a terminal runs the CLI built from this repository, from any directory, including when the executable is reached through a symbolic link.
- **FR-002 Global help.** `rdd --help` and `rdd -h` print, to stdout, a usage synopsis, a one-line description, the global options, the registered commands with one-line summaries (sorted by name), how to obtain help for a command, and the exit-code contract (FR-009). When no commands are registered the output says so explicitly. Exit code 0.
- **FR-003 Command help.** `rdd <command> --help` prints that command's usage, description, and options/arguments to stdout and exits 0. For an unregistered command it is a usage error (FR-008).
- **FR-004 Version.** `rdd --version` prints exactly one line to stdout containing the Toolkit version, and exits 0. The value comes from the CLI package's declared version and is not duplicated elsewhere. Methodology and project versions are independent and are not reported by this Story.
- **FR-005 Precedence and bare invocation.** Informational options are resolved before anything else: if `--help` is present it is honored first (taking precedence over `--version`); otherwise `--version`. They succeed regardless of the validity of any other *option* and without resolving the working directory. The one exception is a named command: `rdd <command> --help` requires the command to be registered (FR-003). Invoking `rdd` with no arguments behaves as `rdd --help` (see OQ-1).
- **FR-006 Command registration.** Commands are added only through one registration mechanism. A command declares its name, one-line summary, description, accepted options and positional arguments, and its handler. Registering a command makes it dispatchable, listed in global help and equipped with `--help` without any change to dispatch, help, error-handling or exit-code logic. Command names are lowercase kebab-case and unique; an invalid or duplicate name is rejected at registration time with a deterministic failure and never silently replaces an existing command. Listing order does not depend on registration order. Nested command groups are not required (see OQ-5) but the mechanism must not make them impossible.
- **FR-007 Command execution contract.** When a command runs, it receives its parsed arguments, the resolved working directory (FR-011), and the output channels (stdout and stderr). It completes successfully or reports a failure of one of the categories in FR-009. Handlers may complete asynchronously. Any failure that is not categorized is treated as an unexpected internal error (FR-009).
- **FR-008 Usage errors.** An unknown command, unknown option, missing or invalid option value, repeated single-value option, or unexpected positional argument is a usage error: nothing is executed, stdout is empty, and stderr names the problem and suggests `rdd --help` (or `rdd <command> --help` when the command is known).
- **FR-009 Error model and exit codes.** Every outcome belongs to exactly one category with one stable exit code (proposed set, see OQ-3):

  | Category | Exit code |
  |---|---|
  | Success | 0 |
  | Operational failure (a valid request that could not be fulfilled, for example an unusable directory) | 1 |
  | Usage error | 2 |
  | Interrupted by SIGINT | 130 |

  Unexpected internal errors exit 1. Errors are written to stderr as `rdd: error: <message>` (unexpected internal errors as `rdd: error: unexpected internal error: <message>`). Stack traces and internal file paths do not appear in normal output. Messages are in English. The failure categories are defined in Core (FR-012); the CLI maps them to exit codes.
- **FR-010 Streams and output form.** Help, version and command results go to stdout; errors and diagnostics go to stderr. Output is plain text with no ANSI escape sequences, no interactive prompts, and is identical whether or not stdout is a terminal. If the reader of stdout closes early (for example `rdd --help | head -1`), the process ends without a stack trace or error message.
- **FR-011 Working-directory resolution.** For every command execution, the CLI obtains the directory to operate on from Core:
  - By default it is the process's current working directory.
  - A global working-directory option (proposed `--cwd <path>`, see OQ-4) selects another directory; a relative path is resolved against the process's current working directory.
  - The result is an absolute, normalized path (no `.` or `..` segments) of an existing, accessible directory. Otherwise resolution fails with an operational failure that names the offending path.
  - Resolution never searches ancestor directories, never inspects or requires project metadata, and never involves any version control system.
  - Resolution happens before the command's handler runs and is not performed for `--help` or `--version`.
  - Behavior for symbolic links is deterministic, documented in the plan and tested (see OQ-4).
- **FR-012 Shared Core integration.** Working-directory resolution and the failure categories of FR-009 live in `@rdd-toolkit/core` and are consumed by the CLI. Core contains no terminal output, process termination, argument parsing or dependency on the CLI package, so Studio can reuse it unchanged. The CLI contains presentation only: argument parsing, help rendering, output, exit codes. The CLI never reaches into Core internals, only its public interface.
- **FR-013 Side-effect freedom.** The behaviors in this Story create or modify no files, perform no network access, read no user-level or global configuration, perform no version control operations, collect no telemetry, and execute no external programs.
- **FR-014 Local installation.** The CLI can be installed locally, without publishing and without altering the developer's real global npm environment or user directories, such that `rdd` resolves on `PATH` and runs together with its Core dependency. The mechanism is chosen in `/plan`. A repeatable verification installs into an isolated temporary location, invokes `rdd` through the installed executable (help, version and a usage error), verifies a working-directory failure through the installed package's public interface using a test-only command, then removes the installation. It works without network access.
- **FR-015 Automated tests.** Each behavior above is covered by isolated, deterministic automated tests for both accepted and rejected conditions, using only temporary directories and no real project data, no Clutchbook data and no network. Extensibility is proven with test-only commands registered by the tests; they are not part of the shipped CLI. The tests are discoverable by the repository runner, run through `npm test` and are recorded in `tests/status/TEST-STATUS.md`.
- **FR-016 Boundary of the shipped CLI.** After this Story the shipped CLI exposes no commands other than the built-in `--help` and `--version`, creates no `.rdd/` content, and adds no behavior for initialization, methodology distribution, agent integrations or Studio.

## 7. Business Rules

- BR-1. The CLI is local-first: no cloud service, account, database or remote infrastructure (constitution §6 Local-first).
- BR-2. The CLI neither detects nor uses Git or any other version control system (constitution §6 Version control independence). This applies to the shipped CLI and Core, not to the repository's development tooling.
- BR-3. The CLI does not encode RDD workflow rules; it only hosts commands (constitution §6 Methodology authority).
- BR-4. Directory resolution reports reality: a missing or unusable directory is an error, never created, repaired or substituted (constitution §6 Filesystem truth).
- BR-5. CLI and Studio share Core functionality; business logic is not duplicated in the CLI (constitution §6 Shared Core).
- BR-6. Neither the CLI nor Core depends on `apps/sandbox` (constitution §6 Sandbox isolation).
- BR-7. User-visible text is English (constitution §2).
- BR-8. Exit codes and the error format are a stable contract; changing them later requires Product Owner approval.

## 8. Non-Functional Requirements

- **Reliability and determinism.** Identical arguments in an identical environment produce byte-identical output and the same exit code. Help text contains no timestamps or machine-specific data.
- **Security and privacy.** Arguments and paths are treated as data, never interpreted as commands. Error output does not disclose environment variables or secrets, and no stack traces by default. No telemetry.
- **Accessibility.** Output does not depend on color or terminal capabilities and works in pipes and non-interactive shells.
- **Platform.** Verified on macOS. The CLI runs on the Node.js versions the repository declares (`^20.19.0 || >=22.12.0`); behavior on older versions is not specified.
- **Maintainability.** Adding a command requires touching only that command's own definition and its registration point.

## 9. Acceptance Criteria

- **AC-001 (FR-001, FR-014).** After the local installation verification, `rdd` resolves on `PATH` of the isolated environment and `rdd --version` exits 0, including when invoked through a symbolic link to the executable.
- **AC-002 (FR-002).** `rdd --help` and `rdd -h` produce identical stdout, empty stderr and exit code 0. The output contains a usage synopsis, the global options (`--help`, `--version`, the working-directory option), a commands section (stating that none are available when none are registered) and the exit-code contract.
- **AC-003 (FR-003).** With a test command registered, `rdd <command> --help` prints its description and options and exits 0 without running its handler. For an unregistered name it exits 2 with a stderr message naming the command.
- **AC-004 (FR-004).** `rdd --version` prints one line equal to the CLI package's declared version, exits 0 with empty stderr. Changing only the declared version changes the output.
- **AC-005 (FR-005).** `rdd` with no arguments behaves per OQ-1. `rdd --version --help` prints help. `rdd --version --cwd <nonexistent>` and `rdd --help --bogus-option` still succeed with exit 0, while `rdd <unregistered> --help` exits 2 (AC-003).
- **AC-006 (FR-006).** A test command registered through the public registration interface only appears in global help (sorted by name), is dispatched and has working `--help`, with no change to other CLI source files. A duplicate name and an invalid name (uppercase, spaces, empty) are rejected deterministically and the original command is unchanged. Registering in a different order yields identical help output.
- **AC-007 (FR-007).** A test handler receives its parsed arguments, an absolute resolved directory and both output channels. Handlers completing successfully (synchronously and asynchronously) yield exit 0. A handler raising each failure category yields that category's exit code. A handler throwing an uncategorized error yields exit 1, an "unexpected internal error" message and no stack trace.
- **AC-008 (FR-008).** Unknown command, unknown option, an option missing its value, a repeated single-value option and an unexpected positional each yield exit 2, empty stdout, an `rdd: error:` message on stderr with a help hint, and the handler is not invoked.
- **AC-009 (FR-009).** For each category, the observed exit code equals the table in FR-009; stderr messages match the specified format; no output contains stack-trace lines or absolute internal source paths. A SIGINT delivered to a running test command ends the process with exit 130.
- **AC-010 (FR-010).** For every outcome in AC-002 to AC-009, results appear only on stdout and errors only on stderr; output contains no ANSI escape sequences; output is identical when stdout is a pipe; closing the reader early does not produce a stack trace or stderr text.
- **AC-011 (FR-011).** In temporary directories: with no option the handler sees the process working directory; a relative option path resolves against it; paths with `.`/`..` segments, spaces and non-ASCII characters are normalized; a nonexistent path, a path to a file, and an inaccessible directory each yield exit 1 and a message naming the path; a nested directory beneath a directory that contains marker files (for example `.git` or `.rdd`) resolves to itself, not an ancestor; a symlinked directory behaves per the rule documented in the plan; a repeated option is a usage error; a process working directory that no longer exists yields exit 1 for commands but not for `--help`/`--version`.
- **AC-012 (FR-012).** Resolution and categories are exported by Core's public interface and the CLI uses them (a failure raised by Core surfaces as the correct exit code). A guard check proves Core has no dependency on the CLI package, no terminal output and no process termination, and that the CLI imports Core only through its public interface.
- **AC-013 (FR-013).** Running AC-002 to AC-011 scenarios in an empty temporary directory with a temporary home directory leaves both unchanged. A guard check proves the CLI and Core sources import no network, process-spawning or version control facilities and declare no runtime dependencies for them.
- **AC-014 (FR-014).** The installation verification (temporary prefix, offline) runs `rdd --help` (exit 0), `rdd --version` (exit 0) and an unknown command (exit 2) through the installed executable; runs a test-only command, registered through the installed package's public interface, with a nonexistent `--cwd` (exit 1, stderr `rdd: error: working directory does not exist: "<path>"`); removes everything it created; and leaves the developer's real global npm prefix and user directories untouched.
- **AC-015 (FR-015).** All new tests pass under `npm test`, appear in `tests/status/TEST-STATUS.md`, use only temporary directories, and `npm run build`, `lint` and `typecheck` pass.
- **AC-016 (FR-016).** `rdd --help` lists no commands. After the Story, no code exists for initialization, methodology distribution, agent integrations or Studio, and executing the CLI creates no `.rdd/` directory.

## 10. Edge Cases

- `rdd` with no arguments; `rdd ""` (empty argument); only whitespace arguments.
- `--help` and `--version` together; either combined with an invalid option (informational options still succeed) or with an unknown command name (`rdd <unknown> --help` is a usage error).
- Unknown option placed before the command name; known option with missing value; option repeated.
- Working-directory path: empty string, relative with `..`, containing spaces or non-ASCII characters, very long, a file, a nonexistent path, unreadable, a symbolic link (to a directory, to a file, dangling), the process working directory deleted after start.
- Parent directories containing `.git` or `.rdd` markers (must be ignored).
- Executable reached through a symbolic link; executable invoked from a directory containing spaces.
- stdout closed early (broken pipe); stdout or stderr redirected to a file; non-interactive environment.
- SIGINT during a long-running handler.
- A command whose handler throws a non-`Error` value; a handler that rejects asynchronously.
- Registering a command named like a global option or reserved word (`help`, `version`).
- Node.js version below the declared minimum: unsupported, not specified.

## 11. Dependencies

- **Fundamental:** `technical/workspace-architecture.md` (CLI depends on Core and agents; no `bin` today), `technical/build-and-tooling.md`, `testing/test-infrastructure.md` (new tests must be discoverable and recorded by `npm test`).
- **Constitution:** §2 identity, §6 invariants listed in Business Rules, §7 quality.
- **Product Methodology:** empty; no product obligations apply.
- **Test governance:** surface classification, verification layers and the scenario budget are decided in `/plan` under `TEST_METHODOLOGY.md`.
- **Technical decisions deferred to `/plan`:** argument-parsing approach, registration interface shape, how Core errors map to exit codes, installation mechanism for FR-014, symbolic-link rule. None is mandated by Fundamental.
- **Downstream Stories:** 002–008 consume the registration mechanism, error model and directory resolution; Story 008 owns distribution packaging.
- **Registries:** the `v1` Issue and Release Blocker registries are empty; no Known Behavior applies.

## 12. Open Questions

Each has a recommendation; the spec above is written with the recommended answer.

**Resolution (2026-12-05):** the Product Owner approved this specification as written, including the recommended answer to OQ-1 through OQ-6. No open question remains.

**Correction (2026-12-05, approved by the Product Owner during `/plan`):** FR-014 and AC-014 revised. With no shipped command, the installed executable cannot reach a working-directory failure under the approved precedence (FR-005, FR-008, FR-011). The working-directory failure is therefore verified through the installed package's public interface with a test-only command. No shipped command is added and argument-validation precedence is unchanged.

- **OQ-1. Bare `rdd`:** print help and exit 0 (recommended), or treat as a usage error (exit 2)? Recommendation: help and exit 0, because a bare invocation is a discovery request, not a mistake.
- **OQ-2. `--version` format:** bare version (`0.0.0`, recommended) or labelled (`rdd 0.0.0`)? A bare value is trivial for scripts; later Stories can add methodology version through a separate mechanism without breaking it. The shown version is the CLI package's current declared `0.0.0` until you set a release versioning scheme.
- **OQ-3. Exit codes:** 0 success, 1 operational failure (and unexpected internal errors), 2 usage error, 130 SIGINT (recommended). The alternative is finer-grained codes (for example separate internal-error code). Finer codes can be added later; changing existing ones cannot (BR-8).
- **OQ-4. Directory option and symlinks:** name the option `--cwd <path>` (recommended); resolve symbolic links to the canonical path so later containment checks (Studio) compare consistent paths (recommended; the plan documents the final rule). Alternative names are `--directory` / `-C`.
- **OQ-5. Nested commands:** not required now (recommended); a later Story can introduce command groups, and the registration mechanism must not preclude them.
- **OQ-6. Package identity:** the final npm package name is deferred (Story 008). Local installation uses the existing private workspace package. Confirm that deferring is acceptable.
