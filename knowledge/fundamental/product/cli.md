# RDD CLI

Verified current behavior of the `rdd` command-line interface and the shared Core primitives it uses. Source: `apps/cli/src/`, `packages/core/src/`. Established by Story `v1/001-cli-foundation`; the `init` command, command-help exit codes and interruption handling by Story `v1/003-project-initialization`; the `agents` and `agent` commands, `init --agent` and signal relay by Story `v1/004-agent-integrations`; the `adopt` command by Story `v1/005-existing-project-adoption`; the `validate` command by Story `v1/006-project-validation`; the `update` command by Story `v1/007-methodology-updates`; the `studio` command and the foreground-service lifecycle by Story `v2/002-studio-foundation`; the terminal disclosure in `rdd studio --help` and the widened process-execution boundary by Story `v2/004-terminal-integration`; the amended write statement in `rdd studio --help` by Story `v2/005-document-viewer-and-editor` and, for the user's Git and Discard Changes, by Story `v2/011-version-release-and-archive`.

The CLI ships **seven product commands**: `init` (see [project-initialization.md](project-initialization.md) for its full contract), `adopt` (see [project-adoption.md](project-adoption.md)), `validate` (see [project-validation.md](project-validation.md)), `update` (see [methodology-updates.md](methodology-updates.md)), `agents` and `agent` (see [agent-integrations.md](agent-integrations.md)), and `studio` (see [studio.md](studio.md)). Besides them, the CLI provides the executable, `--help`, `--version`, command registration, the error and exit-code contract, working-directory resolution, interruption handling and signal relay.

## Executable

- The executable is `rdd`, declared by `@rdd-toolkit/cli` and implemented by `apps/cli/bin/rdd.js`. That shim imports the built `dist/main.js` and runs `runMain()`. Invocation through a symbolic link works.
- The version printed is the `version` field of the CLI package's own `package.json`, read only when `--version` is requested or when `init` needs to record it (`readToolkitVersion`). It is currently `2.2.0`. If it cannot be read or is not a non-empty string, `--version` is an operational failure (exit 1) with the fixed message `the Toolkit version cannot be determined`, the same message `rdd init` uses; the underlying error, which may name an internal path, is never shown.
- Output is plain English text. There are no ANSI escape sequences, no prompts, and no behavior that depends on whether output is a terminal (verified for `init` with a pseudo-terminal). Standard input is never read.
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
4. `Commands:` lists commands sorted by name with their summaries (currently `adopt`, `agent`, `agents`, `init`, `studio`, `update` and `validate`), or `No commands are available.` when none are registered.
5. A line pointing to `rdd <command> --help`.
6. `Exit codes:` lists the exit-code table.

Command help has these sections:

1. The usage line `Usage: rdd <name> [options] <arg> [<optional-arg>]`.
2. The description.
3. `Arguments:` and `Options:`, when present.
4. `Global options:`.
5. `Exit codes:` (the same table as global help).

Columns are padded to the longest entry. There is no wrapping and no terminal-width dependence.

## Errors and exit codes

The exit codes form a stable contract: changing them requires Product Owner approval. They are defined once in `EXIT_CODES` (`apps/cli/src/outcome.ts`), which is also used to render help. No exit code was added for `init`.

| Outcome | Exit code | stderr |
|---|---|---|
| Success | 0 | — |
| Operational failure (`RddFailure` category `operational`) | 1 | `rdd: error: <message>` (the message may span several lines) |
| Unexpected internal error (anything else thrown or rejected) | 1 | `rdd: error: unexpected internal error: <first line of message>` |
| Usage error (`RddFailure` category `usage`, including every argument error) | 2 | `rdd: error: <message>` then `Run "rdd --help" for usage.`, or `Run "rdd <command> --help" for usage.` once the command is known |
| Interrupted: SIGINT ending a command that does not handle interruption, or `CommandInterrupted` thrown by one that handles interruption or relays signals | 130 | for `CommandInterrupted`: `rdd: error: <message>`; otherwise none |

- Stack traces are never printed.
- User-supplied values in messages are rendered with `JSON.stringify`.
- If the reader of stdout closes early (EPIPE), the process ends silently, keeping the outcome's exit code, or 0 when no outcome exists yet.
- Exit codes are set without forcing an exit, so piped output drains.
- A warning line has the form `rdd: warning: <text>`; only `init`, `adopt` and `update` use it (for a temporary file that could not be removed after a successful initialization or adoption, and, for `update`, also for coordination state that could not be released after a successful update).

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

- Shipped commands are listed in `builtInCommands` (`apps/cli/src/commands/index.ts`), which is the single registration point. It currently holds `createAdoptCommand()`, `createAgentCommand()`, `createAgentsCommand()`, `createInitCommand()`, `createStudioCommand()`, `createUpdateCommand()` and `createValidateCommand()`.
- A command definition declares:
  - `name`
  - a one-line `summary`
  - `description`
  - `options`: each `{ name, type: "string" | "boolean", description, valueName? }`
  - `arguments`: each `{ name, description, required? }`
  - `handlesInterruption?` and `relaysSignals?` (see Interruption below; a command cannot declare both)
  - `foregroundService?` (see Interruption below; only `studio` declares it, and it requires `handlesInterruption`)
  - `handler(context)`, which may be async
- The handler receives:
  - the parsed `options`
  - the named `arguments`
  - the resolved `cwd`
  - `cwdGiven`: whether `--cwd` was given on the command line (used by `update` to word its confirmation command)
  - `stdout` and `stderr` channels, each with `write(text)`
  - `signal`: an `AbortSignal`, aborted only when the host aborts it (see Interruption)
  - `onSignal(listener)`: registers a listener for every SIGINT and SIGTERM the process receives; it fires only for a command with `relaysSignals`, and never for any other
  - `onForcedEnding(listener)`: registers a listener that runs synchronously when a second signal is about to end the process, and returns the function that removes it; it has an effect only for a command with `foregroundService`
- `CommandRegistry.register()` throws `CommandRegistrationError` and leaves the registry unchanged for:
  - a command or option name that is not lowercase kebab-case
  - the reserved command names `help` and `version`
  - a duplicate command, option or argument name
  - an option named `help`, `version` or `cwd`
  - an empty or multi-line summary
  - a missing handler
  - a required argument after an optional one
  - a command that declares both `relaysSignals` and `handlesInterruption`
  - a command that declares `foregroundService` without `handlesInterruption`
- Command names are a single segment. Nested command groups do not exist.
- `run(argv, dependencies)` accepts optional `signal` (becomes the context's `signal`; default a signal never aborted) and `onInterruptible` (called, with `{ foregroundService }`, just before the handler of a command with `handlesInterruption`, never for help, version or usage errors), `onRelaying` (called once just before the handler of a command with `relaysSignals`, with a function that delivers each signal to the command's listeners), `onInterruptedBy` (called when a command ends with a `CommandInterrupted` that names its signal; never for SIGHUP) and `onForcedEnding` (called when a command with `foregroundService` registers a second-signal listener; it returns the function that removes it).
- Tests and probes can call `run(argv, dependencies)` in-process, or `runMain({ commands })` as a process, with their own commands. `createInitCommand({ initialize?, getToolkitVersion?, adapters? })` lets them supply a different initialization operation (for example one reading a fixture methodology) or a test-only adapter; `createAdoptCommand({ adopt?, getToolkitVersion?, adapters? })` does the same for adoption; `createAgentsCommand({ detect?, adapters? })` and `createAgentCommand({ start?, adapters? })` do the same for detection and the agent start, `createValidateCommand({ validate?, adapters? })` for validation and `createUpdateCommand({ update?, getToolkitVersion?, adapters? })` for the update and `createStudioCommand({ run?, opener?, seams? })` for Studio. The shipped commands use the registered adapters only.

## Interruption

- A command without `handlesInterruption` behaves as before: SIGINT ends the process at once with exit code 130, and SIGTERM keeps Node's default (termination by the signal).
- A command with `handlesInterruption` (`init`, `adopt`, `update`, `validate`, `agents` and `studio`) is run with SIGINT and SIGTERM routed to its `signal` instead. It decides what happened:
  - If it stopped because of the interruption it throws `CommandInterrupted(message)`. The CLI prints `rdd: error: <message>` and exits 130; for SIGTERM the process ends terminated by SIGTERM, after stderr has drained.
  - If it completed or failed for another reason, its own exit code stands (0 or 1), even though a signal arrived.
- A second signal while the command is finishing ends the process at once (130, or termination by SIGTERM). A process ended this way, or killed, reports nothing.
- A command with `foregroundService` (only `studio`: it runs for as long as the process does) is also interrupted by SIGHUP (the terminal closing), with the signal name as the abort reason, and an interrupted run that completed its shutdown exits 0 (see [studio.md](studio.md)). For it the second signal first runs, synchronously, the listeners the command registered through `onForcedEnding` (a throwing listener never blocks the ending) and then ends the process at once (130 for SIGINT and SIGHUP, termination by SIGTERM for SIGTERM); and a failing standard output or standard error stops being written to instead of ending the process. The host behavior for every other command is unchanged, and SIGHUP keeps Node's default for them.
- A command with `relaysSignals` (only `agent`) is different: every SIGINT and SIGTERM is handed to its `onSignal` listeners and the process never ends on one by itself, not even on a second signal. The command decides what to relay and how it ends; when it throws `CommandInterrupted(message, signal)` the CLI prints `rdd: error: <message>` and exits 130, or, when the signal is SIGTERM, ends terminated by SIGTERM after stderr has drained. A command that finishes by itself keeps its own exit code. The behavior of `rdd agent` is in [agent-integrations.md](agent-integrations.md).

## `rdd init`

`rdd init [--dry-run] [--agent <ids>]` initializes the working directory as an RDD project, or previews doing so; in a new empty project it also registers the first version, `v1`, and its help says so. With `rdd adopt` it is one of the two commands that write, and with it the only place the CLI exposes the `Project root:` line and the `rdd: warning:` form. Its behavior, output, failure model and manifest are in [project-initialization.md](project-initialization.md). In a project that is already initialized, `--agent` adds or completes integrations. The CLI part (`apps/cli/src/commands/init.ts`, `agent-selection.ts`, `init-output.ts`, `completion-output.ts`) only parses, calls Core's `initializeProject` and formats the structured result; it contains no `.rdd` or manifest-file literal, and it never runs a process, with or without `--agent`.

## `rdd adopt`

`rdd adopt [--confirm] [--agent <ids>]` attaches the Toolkit to an existing RDD project: by default it reports what it found and writes nothing, and with `--confirm` it writes only the project manifest, recording the resources it verified byte for byte. Its behavior, output, failure model and manifest are in [project-adoption.md](project-adoption.md). The CLI part (`apps/cli/src/commands/adopt.ts`, `adopt-output.ts`; selection through `agent-selection.ts`) only parses, calls Core's `adoptProject` and formats the structured result; it contains no `.rdd` or manifest-file literal, reads no environment variable, and never runs a process, with or without `--agent`.

## `rdd update`

`rdd update [--confirm <plan-id>]` moves the methodology files of an initialized project to the methodology bundled with the Toolkit, only on the user's confirmation: by default it reports a plan and a plan identifier and writes nothing, and with `--confirm <plan-id>` it applies exactly that plan, writing only the managed methodology files the plan replaces or creates, the folders they need and the manifest, last. It is the third command that writes (with `init` and `adopt`) and the only one that replaces an existing file, atomically; confirmed updates of one project are serialized through `.rdd/update.lock`. Its behavior, output, failure model and manifest are in [methodology-updates.md](methodology-updates.md). The CLI part (`apps/cli/src/commands/update.ts`, `update-output.ts`) only parses, calls Core's `updateProject` and formats the structured result; it contains no `.rdd` or manifest-file literal, reads no environment variable, and never runs a process.

## `rdd validate`

`rdd validate` validates the structure of the working directory as an initialized RDD project and writes nothing: it reports every structural problem it finds (the manifest, the recorded and expected methodology and integration files, the Knowledge layout the project's methodology prescribes, temporary-file names in `.rdd/`), with stable codes and project-relative paths, and exits 0 when there is no error finding (warnings and not-verified notices allowed) and 1 otherwise. It takes no argument and no command option, reads no document and judges nothing about Story status or workflow. Its behavior, output and failure cases are in [project-validation.md](project-validation.md). The CLI part (`apps/cli/src/commands/validate.ts`, `validate-output.ts`) only builds the request (one integration source for every registered adapter), calls Core's `validateProject` and formats the structured result; it contains no `.rdd` or manifest-file literal, no layout name, reads no environment variable, and never runs a process.

## `rdd studio`

`rdd studio [--port <number>] [--no-open]` serves the current initialized project on `127.0.0.1` from a foreground local server, opens the default browser on a page that shows the project, and stops cleanly; it takes no argument. Its behavior, protection, lifecycle, guarantees and limits are in [studio.md](studio.md). The CLI part (`apps/cli/src/commands/studio.ts`, `studio-output.ts`) parses and validates the arguments (a usage error is exit 2 before any filesystem access or network activity), calls `runStudio` of `@rdd-toolkit/studio` and formats the structured result; it names no `.rdd` literal, reads no environment variable and imports no network or process module. It is the only command with `foregroundService`. Since Story `v2/004` the description printed by `rdd studio --help` also carries the **terminal disclosure**: a paragraph saying that terminal tabs run the user's own login shell in the project folder only on request, then the one notice that the page shows, word for word (`TERMINAL_NOTICE`, exported from `@rdd-toolkit/studio`: terminals run with the user's normal permissions, Studio does not sandbox, restrict, monitor or approve what runs in them, and stopping Studio ends them and their programs; programs that detach or that a command starts outside the terminal can keep running), and paragraphs about commands (what a sent command starts and discloses). Its last paragraph reads: "Apart from the terminals you open and the agent you send a command to, Studio starts no program except your system's browser opener, the system's tools for a launcher you make and, when you review the working tree, the Git installed on your computer. It makes no connection to any address other than loopback, and itself changes nothing in the project except that file, the Knowledge documents you save in it, the files you confirm to discard in Working Tree Review and, when you choose a theme, `.rdd/local.json`" ("that file" is `.rdd/studio.lock`, named earlier in the same text; the path comes from Core's `LOCAL_SETTINGS_PATH`, so `studio.ts` still names no `.rdd` literal). No option, exit code or environment variable was added or changed for it. Since Story `v2.2/005` the description also says that Stop Studio in the page ends the command like a signal, that the command has no background mode while a launcher made in the page starts Studio with no terminal, and that a launcher and its record are the only things recorded outside the project; the command's options, output and exit statuses are unchanged, and the help does not list the launcher's programs (Issue `Q-068`). Since Story `v2.2/004` the help's paragraph about ports ends with "On Linux a port held on all network interfaces is refused as well.", and `rdd studio` runs on macOS and Linux ([studio.md](studio.md#linux-beta-story-v22004)).

## `rdd agents` and `rdd agent`

`rdd agents` shows which supported AI agents are available (a read-only detection), and `rdd agent <id> [--prompt <text>]` starts an agent in an initialized project. They are the only commands that execute an external process (the agent's own `--version` query and the agent itself), through the one designated module of `@rdd-toolkit/agents`. Their contracts, messages and exit behavior are in [agent-integrations.md](agent-integrations.md). The CLI part (`commands/agents.ts`, `commands/agent.ts`) parses arguments, calls the Agents functions and formats their structured results.

## Boundaries

These boundaries are enforced by guard tests (see [test-infrastructure.md](../testing/test-infrastructure.md)):

- **Core:**
  - no terminal output, process termination or argument parsing
  - no dependency on the CLI
  - no network, child-process or version-control imports
  - runtime dependencies limited to `@rdd-toolkit/*`
  - filesystem writes only in one module, `src/initialization/project-file-system.ts`, under the narrowed rule in [technical/project-initialization.md](../technical/project-initialization.md)
  - no environment, standard-input or clock access in the initialization sources
- **CLI:**
  - imports Core only through `@rdd-toolkit/core`
  - no network, child-process, version-control or `readline` imports
  - no `isTTY` checks, no ANSI sequences and no reading of standard input
  - writes nothing itself, and names no `.rdd` or manifest-file literal
  - ships exactly the `adopt`, `agent`, `agents`, `init`, `studio`, `update` and `validate` commands
  - reads no environment variable in the `adopt`, `update` and `validate` command files, and names no layout entry in the latter two, nor a `.rdd` or manifest path in `update`
  - imports Agents only through `@rdd-toolkit/agents`, and never a test-only adapter
  - imports Studio only through `@rdd-toolkit/studio`; `studio.ts` names no `.rdd` literal and reads no environment variable, and `foregroundService` is declared only by `studio`
  - runtime dependencies limited to `@rdd-toolkit/*`
- **Process execution:** only `rdd agents` and `rdd agent` execute an agent process, and `rdd studio` executes one `/usr/bin/open` (Studio's opener, never with `--no-open`) and, only when the user opens a terminal in its page, that terminal's login shell (through the pseudo-terminal component) and `/bin/ps` to list and end that shell's processes, when the user sends a command from the page the project's recorded agent, and, only when its page asks for the working tree, the user's installed Git (see [studio.md](studio.md)); `--help`, `--version`, usage errors, `rdd init` in every form (preview, refusal, real run, with or without `--agent`), `rdd adopt` in every form (report, refusal, confirmed run, with or without `--agent`), `rdd update` in every form (report, refusal, confirmed run) and `rdd validate` in every form never do, and never consult the executable search path. A guard in `@rdd-toolkit/agents` confines execution to one module and two operations, and guards in `@rdd-toolkit/studio` confine Studio's execution to its opener module (one `spawn`, no shell) and, for terminals, to `terminal/pty.ts` (the one place the pseudo-terminal component spawns a session's shell, always a login shell with fixed arguments in the instance's root) `terminal/processes.ts` (the one `/bin/ps`, the one `process.kill`) and `workingTree/git.ts` (the one Git runner). The CLI itself still imports no child-process module.
- **Both:** the CLI creates no `.rdd/` and writes no file except through a real (non-preview) `rdd init` that is accepted, a confirmed `rdd adopt` that is accepted, a confirmed `rdd update` whose plan is accepted (which writes only inside an already initialized project) or a running `rdd studio` (which writes inside an initialized project only its own state file `.rdd/studio.lock`, removed when it ends, and, through its page, the replacement of Knowledge Markdown documents the user edits and saves, the explicit recreation of the document being edited the settings file `.rdd/local.json` when the user chooses a theme, and the files restored or deleted by a confirmed Discard Changes; see [studio.md](studio.md)). `--help`, `--version`, usage errors, unknown commands, `rdd init --dry-run`, a refused `rdd init`, an `rdd init` on an already initialized or invalid-manifest project, an `rdd adopt` without `--confirm`, a refused `rdd adopt` and an `rdd adopt` on an already initialized or invalid-manifest project change nothing; neither do `rdd update` without `--confirm`, a refused `rdd update` (conflicts, a differing plan, an existing coordination state, an up-to-date, later-version or unregistered-integration outcome), `rdd validate` in any form, `rdd agents` and the refusals of `rdd agent`. The CLI reads no user or global configuration and makes no outbound network connection; `rdd studio` only accepts connections on `127.0.0.1`.

## Local installation

The CLI is distributed as one self-contained tarball, `rdd-toolkit-2.2.0.tgz`, that installs offline in a global-style prefix or a project-local directory (see [distribution.md](distribution.md)). After the install, `rdd` resolves on that prefix's `PATH`, and every command (`init`, also with `--agent claude-code` on a search path with no `claude`, `adopt`, `validate`, `update`, `agents`, `agent`; for `studio`, its help and a usage error) produces through the installed executable exactly the stdout, stderr, exit code and files that the repository build produces; the installed package maps a Core working-directory failure through its public entry and relays a SIGINT to an agent (exit 130). Installing, replacing and removing the package leave projects untouched and the real global npm prefix, the real home directory and the repository unchanged.

## Known limitations

- The installed `rdd studio` was started from the installed package, in an unrelated directory, only on macOS with Node.js 24.22.2 (see [studio.md](studio.md) and [distribution.md](distribution.md)); the installed command matrix of the Studio candidate was likewise run under that one Node version, so the statements below about Node 20.19.0, 22.12.0 and Linux describe the last candidate verified before Studio. Since Story `v2.2/004` a development package (no gated candidate) was also installed and run, command line and Studio, in Debian 12 and Ubuntu 24.04 containers on arm64 and, under emulation, x64, with Node.js 20.19.0, 22.12.0 and 24.22.2, and by hand on one Ubuntu desktop VM; Linux is supported as **Beta** ([studio.md](studio.md#linux-beta-story-v22004)).
- The repository build was verified on macOS with Node 24.22.2. The **installed package** was verified on macOS arm64 under Node 20.19.0, 22.12.0 and 24.22.2 and in Linux (Debian 12 aarch64) containers under the same three versions (see [distribution.md](distribution.md)); every other Node version inside the declared engines `^20.19.0 || >=22.12.0` is unverified, and Windows is not supported.
- If the CLI's own `package.json` is not valid JSON, Node's module loader refuses the package before any CLI code runs, printing its own error with a stack trace and the file's absolute path. The CLI cannot intercept this.
