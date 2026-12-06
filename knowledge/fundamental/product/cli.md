# RDD CLI

Verified current behavior of the `rdd` command-line interface and the shared Core primitives it uses. Source: `apps/cli/src/`, `packages/core/src/`. Established by Story `v1/001-cli-foundation`.

The CLI currently ships **no product commands**. It provides the executable, `--help`, `--version`, command registration, the error and exit-code contract, and working-directory resolution. Initialization, adoption, validation, methodology updates, agent integrations and Studio do not exist yet.

## Executable

- The executable is `rdd`, declared by `@rdd-toolkit/cli` and implemented by `apps/cli/bin/rdd.js`. That shim imports the built `dist/main.js` and runs `runMain()`. Invocation through a symbolic link works.
- The version printed is the `version` field of the CLI package's own `package.json`, read only when `--version` is requested. It is currently `0.0.0`.
- Output is plain English text. There are no ANSI escape sequences, no prompts, and no behavior that depends on whether output is a terminal.
- Help, version and command results go to stdout; errors go to stderr.

## Global options and precedence

| Option | Meaning |
|---|---|
| `-h`, `--help` | Global help, or command help when a command name is present |
| `--version` | Print the bare version followed by a newline |
| `--cwd <path>` | Directory a command operates on (default: the process working directory) |

The CLI examines the tokens before the first `--` in this order:

1. If `--help` or `-h` is present (exact token), it prints help:
   - With a command name present, it prints that command's help; an unregistered name is a usage error.
   - Without a command name, it prints global help.
2. Otherwise, if `--version` is present, it prints the version.
3. Otherwise, with no arguments at all, it prints global help.

These informational cases validate no other option and never resolve the working directory.

Other rules:
- **Command name:** the first token before `--` that does not start with `-`, skipping the separate value that follows `--cwd`.
- **Dash-leading tokens:** a token starting with `-` is never taken as an option value. A dash-leading path needs `--cwd=-x`. A lone `-` is reported as an unknown option.
- **Option placement:** options before the command name may only be global options. After the name, global options and the command's own options are accepted. Everything after `--` is positional.
- **Repeats:** repeating any option is a usage error.

## Help output

Global help (`rdd`, `rdd --help`, `rdd -h`) has these sections:

1. The usage line `Usage: rdd [options] <command> [command options]`.
2. The description `Reconciliation-Driven Development toolkit.`
3. `Options:` lists the global options.
4. `Commands:` lists commands sorted by name with their summaries, or `No commands are available.` when none are registered.
5. A line pointing to `rdd <command> --help`.
6. `Exit codes:` lists the exit-code table.

Command help has these sections:

1. The usage line `Usage: rdd <name> [options] <arg> [<optional-arg>]`.
2. The description.
3. `Arguments:` and `Options:`, when present.
4. `Global options:`.

Columns are padded to the longest entry. There is no wrapping and no terminal-width dependence.

## Errors and exit codes

The exit codes form a stable contract: changing them requires Product Owner approval. They are defined once in `EXIT_CODES` (`apps/cli/src/outcome.ts`), which is also used to render help.

| Outcome | Exit code | stderr |
|---|---|---|
| Success | 0 | — |
| Operational failure (`RddFailure` category `operational`) | 1 | `rdd: error: <message>` |
| Unexpected internal error (anything else thrown or rejected) | 1 | `rdd: error: unexpected internal error: <first line of message>` |
| Usage error (`RddFailure` category `usage`, including every argument error) | 2 | `rdd: error: <message>` then `Run "rdd --help" for usage.`, or `Run "rdd <command> --help" for usage.` once the command is known |
| Interrupted by SIGINT | 130 | — |

- Stack traces are never printed.
- User-supplied values in messages are rendered with `JSON.stringify`.
- If the reader of stdout closes early (EPIPE), the process ends silently, keeping the outcome's exit code, or 0 when no outcome exists yet.
- Exit codes are set without forcing an exit, so piped output drains.

Argument-error messages:

| Message | Cause |
|---|---|
| `unknown command "<x>"` | The command name is not registered |
| `unknown option "<x>"` | The option is not recognized |
| `option "--<name>" requires a value` | A value-taking option has no value |
| `option "--<name>" does not take a value` | A flag option was given a value |
| `option "--<name>" was specified more than once` | Any option was repeated |
| `unexpected argument "<x>"` | More positional arguments than the command declares |
| `missing required argument <name>` | A required positional argument is missing |
| `no command specified` | Options were given without a command name |

## Working-directory resolution (Core)

`resolveWorkingDirectory({ requested?, base? })` in `@rdd-toolkit/core` runs once per command execution, before the handler:

1. An empty `requested` value is a usage failure: `working directory must not be empty`.
2. `base` defaults to `process.cwd()`. If that throws, the result is an operational failure: `current working directory is not accessible`.
3. The path `base` + `requested` (default `.`) is resolved lexically, as a shell's `cd` does, and then canonicalized with `realpath`, so symbolic links are resolved. The handler always receives a canonical absolute path.
4. Each of the following is an operational failure naming the path:
   - a missing path, including a dangling link: `working directory does not exist: "<path>"`
   - a non-directory, including a link to a file: `working directory is not a directory: "<path>"`
   - a directory without read and search permission, a link loop, or a path that is too long: `working directory is not accessible: "<path>"`

Resolution never searches ancestor directories, never reads project markers such as `.git` or `.rdd`, never creates or repairs anything, and never involves version control.

## Command registration (for Toolkit developers)

- Shipped commands are listed in `builtInCommands` (`apps/cli/src/commands/index.ts`), which is the single registration point. It is currently empty.
- A command definition declares:
  - `name`
  - a one-line `summary`
  - `description`
  - `options`: each `{ name, type: "string" | "boolean", description, valueName? }`
  - `arguments`: each `{ name, description, required? }`
  - `handler(context)`, which may be async
- The handler receives:
  - the parsed `options`
  - the named `arguments`
  - the resolved `cwd`
  - `stdout` and `stderr` channels, each with `write(text)`
- `CommandRegistry.register()` throws `CommandRegistrationError` and leaves the registry unchanged for:
  - a command or option name that is not lowercase kebab-case
  - the reserved command names `help` and `version`
  - a duplicate command, option or argument name
  - an option named `help`, `version` or `cwd`
  - an empty or multi-line summary
  - a missing handler
  - a required argument after an optional one
- Command names are a single segment. Nested command groups do not exist.
- Tests and probes can call `run(argv, dependencies)` in-process, or `runMain({ commands })` as a process, with their own commands.

## Boundaries

These boundaries are enforced by guard tests (see [test-infrastructure.md](../testing/test-infrastructure.md)):

- **Core:**
  - no terminal output, process termination or argument parsing
  - no dependency on the CLI
  - no network, child-process or version-control imports
  - runtime dependencies limited to `@rdd-toolkit/*`
- **CLI:**
  - imports Core only through `@rdd-toolkit/core`
  - no network, child-process, version-control or `readline` imports
  - no `isTTY` checks and no ANSI sequences
  - runtime dependencies limited to `@rdd-toolkit/*`
- **Both:** running the CLI writes no files, creates no `.rdd/`, reads no user or global configuration, and accesses no network.

## Local installation

The CLI and its workspace dependency chain (`cli`, `agents`, `core`, `schemas`, `methodology`) can be packed and installed offline into an isolated prefix. After that install, `rdd` resolves on that prefix's `PATH`. This is verified automatically (see test-infrastructure.md). The final npm package name and distribution packaging are not established.

## Known limitations

- Verified only on macOS with Node 24.22.2, although the declared engines are `^20.19.0 || >=22.12.0`.
- If the CLI's own `package.json` cannot be read, `rdd --version` reports `unexpected internal error` with Node's message, which includes that file's absolute path. This is tracked in the `v1` Issues registry as Q-001.
