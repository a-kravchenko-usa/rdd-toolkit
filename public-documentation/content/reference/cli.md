The `rdd` command-line interface has seven commands. This page describes what each one does, its options, what it prints and its exit codes. Which platforms it runs on, and whether you can install it yet, is stated on [Platforms and limitations](/docs/reference/platforms/).

## All commands {#commands}

| Command | What it does | Changes files? |
|---|---|---|
| [`rdd init`](#init) | Initializes a folder as an RDD project | Yes, creates files. Never overwrites |
| [`rdd adopt`](#adopt) | Attaches the Toolkit to a project that already follows RDD | Only with `--confirm`, and only the project manifest |
| [`rdd validate`](#validate) | Checks the structure of an initialized project | No |
| [`rdd update`](#update) | Moves a project to the methodology version bundled with the Toolkit | Only with `--confirm <plan-id>` |
| [`rdd agents`](#agents) | Shows which supported AI agents are available | No |
| [`rdd agent`](#agent) | Starts an AI agent in an initialized project | Not itself. The agent works with your permissions |
| [`rdd studio`](#studio) | Serves RDD Studio for the project and opens it in your browser | Its own lock file, and what you save or confirm in Studio. Also private copies of images you drop on a terminal, in the system's temporary folder outside the project, removed when that terminal's program ends. A launcher and its record, outside the project, only when you make one in the page. In development, your choice of theme, in your per-user data folder, only when you make one |

## Usage summaries {#usage}

Each form below lists every option the command accepts, as its help describes it. Square brackets mark what is optional; a value in angle brackets is one you supply.

| Command | Usage | Summary printed by `rdd --help` |
|---|---|---|
| `rdd init` | `rdd init [--dry-run] [--agent <ids>]` | Initialize an RDD project in the working directory |
| `rdd adopt` | `rdd adopt [--confirm] [--agent <ids>]` | Adopt an existing RDD project in the working directory |
| `rdd validate` | `rdd validate` | Validate the structure of the RDD project in the working directory |
| `rdd update` | `rdd update [--confirm <plan-id>]` | Update the project's methodology files to the bundled methodology |
| `rdd agents` | `rdd agents` | Show which supported AI agents are available |
| `rdd agent` | `rdd agent <id> [--prompt <text>]` | Start an AI agent in this RDD project |
| `rdd studio` | `rdd studio [--port <number>] [--no-open]` | Start Studio, the local browser environment for this project |

Every command also accepts the [options for every command](#global-options). `rdd --help` shows the overall form, `rdd [options] <command> [command options]`, and `rdd <command> --help` shows one command's help.

## Options for every command {#global-options}

| Option | Meaning |
|---|---|
| `-h`, `--help` | Show help. With a command name, show that command's help |
| `--version` | Print the version of the Toolkit |
| `--cwd <path>` | Run in this folder instead of the current one. The folder must exist. Parent folders are never searched |

Each option can be given once. A value that begins with a dash is written with an equals sign, for example `--cwd=-drafts`.

## Exit codes {#exit-codes}

The codes are the same for every command.

| Code | Meaning | What you see |
|---|---|---|
| `0` | Success | The command's result |
| `1` | The operation failed or was refused, or an unexpected internal error occurred | `rdd: error:` followed by the reason |
| `2` | Usage error, such as an unknown option or a missing argument | `rdd: error:` followed by the problem and a pointer to `--help` |
| `130` | The command was interrupted with Ctrl+C | A message from commands that report where they stopped, otherwise nothing |

A command ended by `SIGTERM` terminates by that signal. `rdd studio` exits with `0` when it is stopped and shuts down cleanly. Output is plain text without colors, and no command asks a question or reads its standard input. The meaning of each error message is on [Troubleshooting](/docs/reference/troubleshooting/).

## `rdd init` {#init}

Turns the current folder into an RDD project. It creates the four methodology documents, the `knowledge/` folders and the project manifest `.rdd/manifest.json`. In a new, empty project it also registers the first version, `v1` (see [Known limitations](/docs/reference/platforms/#limitations)). Each file is described on [Project structure](/docs/reference/project-structure/), and the whole procedure on [Start a new project](/docs/getting-started/new-project/).

In the project folder, run:

```terminal
rdd init --agent claude-code
```

| Option | Meaning |
|---|---|
| `--dry-run` | Show what would be created, and any conflicts, without writing anything |
| `--agent <ids>` | Also install the files for these agent integrations, separated by commas. The ids are `claude-code` and `codex`; the OpenAI Codex integration is [Available with limitations](/docs/reference/platforms/#agents) |

With `--agent claude-code` it also creates `CLAUDE.md` and the 14 agent commands under `.claude/skills/`, as described on [Agent integrations](/docs/reference/agent-integrations/#claude-code). With `--agent codex` it creates the same agent commands under `.agents/skills/`. Installing them does not need the agent: `rdd init` never runs one.

A new, empty project is a folder whose visible entries are only ones `rdd init` creates itself. Hidden entries such as `.git` are ignored, so an empty folder, or one right after `git init`, gets `v1`. A folder that already holds a `README.md` or code does not; there, register the first version with [`/rdd-register-version`](/docs/reference/skills/#rdd-register-version).

It never overwrites, merges or deletes existing content, and has no force mode. If any file it needs already exists with different content, the whole run is refused and nothing is changed.

To see the plan first, in the project folder run:

```terminal
rdd init --dry-run --agent claude-code
```

Typical output in an empty folder, shortened:

```output
Project root: /Users/you/projects/example
Plan:
  create     .claude/ (claude-code)
  create     .claude/skills/ (claude-code)
  …
  create     knowledge/ongoing/v1/v1.md
Version v1 will be registered as In Development.
Dry run with integration claude-code: no changes were made (47 to create, 0 unchanged, 0 conflicts).
```

The preview writes nothing. It exits with `0` when the real run would be accepted, and with `1`, listing each conflict, when it would be refused. It describes the folder at that moment: the real run plans again.

Running it again in an initialized project is safe. Without `--agent`, run in the project folder, it reports and exits:

```terminal
rdd init
```

```output
Project root: /Users/you/projects/example
Already initialized with methodology 3.0.0. Nothing was changed: rdd init does not update or verify an initialized project.
```

With `--agent`, it adds the listed integrations to the initialized project, or completes one that the manifest records only in part. It creates files that are missing and not recorded, records those already present and identical, and never repairs a recorded file.

## `rdd adopt` {#adopt}

For a project that already contains the RDD methodology documents but was not set up by the Toolkit. Without options it inspects the project and reports, writing nothing. With `--confirm` it inspects again and writes `.rdd/manifest.json`, and its folder when absent.

In the project folder, run:

```terminal
rdd adopt
```

| Option | Meaning |
|---|---|
| `--confirm` | Write the project manifest, if nothing blocks adoption |
| `--agent <ids>` | Also examine the files of these agent integrations and record the identical ones. Same ids as for `rdd init` |

The report lists each methodology file with one of four states:

| State | Meaning |
|---|---|
| `identical` | The file's bytes equal the one bundled with the Toolkit |
| `customized` | The file exists and differs, including an empty file |
| `absent` | Nothing exists at that path |
| `unverifiable` | A symbolic link, a folder or other non-file, a name that differs only by letter case, or an entry that cannot be examined or read |

Only identical files are recorded in the manifest and managed by the Toolkit. The others are reported and left exactly as they are: adoption does not create, repair or migrate anything, and it installs no agent commands and no `CLAUDE.md`.

Adoption is refused only in two cases: when the location of the manifest cannot be used safely, or when neither governing document (`DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`) is identical to the one bundled with the Toolkit. The report exits with `0` when nothing blocks adoption and with `1` otherwise. A report that exits with `0` does not guarantee that the confirmed run succeeds, for example if the folder is read-only.

In a project that is already initialized, `rdd adopt` changes nothing and exits with `0`. With `--agent` it is refused instead.

This command is not for migrating an existing project's accumulated knowledge into RDD, which is a separate task. Both situations are explained on [Bring an existing project](/docs/getting-started/existing-project/#situations).

## `rdd validate` {#validate}

Checks that an initialized project has the files and folders it should have, and that the methodology files recorded in its manifest still match. It takes no options of its own and never changes anything.

In the project folder, run:

```terminal
rdd validate
```

It reports every problem it finds, in three groups: errors, warnings, and checks that could not be performed (listed as "Not verified"). It exits with `0` when it finds no errors, even if it prints warnings, and with `1` otherwise, adding `rdd: error: validation found <n> error(s)`. A result without errors does not certify that the project is complete, consistent or ready for development.

Typical output for a project with no problems, initialized with the Claude Code integration:

```output
Project root: /Users/you/projects/example
Summary:
  Errors: 0
  Warnings: 0
  Not verified: 0
  Recorded resources intact: 19
  Recorded templates edited: 0
  Present but not managed: 0
No errors found.
Structural validation and record-contract conformance only: the contracted records were checked for their form, not their meaning; other document content, and whether Story status and workflow progress are right, were not examined. Validation does not certify that the project is complete, consistent, current or ready for development.
```

Each problem has a stable code:

| Code | Severity | Meaning |
|---|---|---|
| `manifest-unusable` | Error | The manifest or the `.rdd` folder cannot be used |
| `manifest-discrepancy` | Error | A manifest record does not match the bundled methodology or the integration it names |
| `resource-missing` | Error | A recorded or expected methodology file is absent |
| `resource-unusable` | Error | A recorded or expected file is a link, a folder, or cannot be read |
| `layout-missing` | Error | A folder or file the knowledge layout requires is absent |
| `layout-unusable` | Error | A layout entry has the wrong type, is a link, or cannot be examined |
| `case-variant` | Error | A name differs from a required name only by letter case |
| `resource-modified` | Warning | A governing document or agent command differs from what was recorded. An edited template is not reported |
| `temporary-file-present` | Warning | `.rdd/` holds a temporary file of `rdd init`, `rdd adopt` or `rdd update`, either left over or in use by a running command |
| `record-missing`, `record-unreadable`, `record-invalid`, `record-ambiguous` | Warning | A machine-readable record does not follow its format. Checked only for projects on methodology 2.2.0 or later. See [Record formats](/docs/reference/records/#warnings) |

The knowledge layout is checked by the existence and type of entries only: every folder in `knowledge/ongoing/` is a version folder with its hub, `ISSUES.md`, `RELEASE-BLOCKERS.md` and `stories/`, and every Story folder has its hub. Checks are listed as not verified when they could not be made, for example when the project records a methodology version other than the bundled one.

In a folder that is not an RDD project it says so:

```output
rdd: error: the working directory is not an initialized RDD project. Run "rdd init" to start a new project, or "rdd adopt" to attach an existing one.
```

## `rdd update` {#update}

Moves the methodology files of an initialized project to the methodology version bundled with your Toolkit. It works in two steps. The procedure, with what to check before and after, is on [Update the methodology](/docs/guides/updating/).

First, ask for the plan. In the project folder, run the following. It writes nothing; it lists what would happen to each file and prints a plan identifier:

```terminal
rdd update
```

Each managed file gets one action:

| Action | Meaning |
|---|---|
| `replace` | The file is unmodified since it was recorded, and the new version differs: it is replaced |
| `create` | Nothing exists at the path: the file is created |
| `current` | The file already equals the new version: nothing is written |
| `keep` | The methodology did not change this file, but your copy differs or cannot be verified: it is left as is |
| `leave` | A template you customized, or a file the Toolkit does not manage: it stays as it is and is not managed afterwards |
| `retire` | A recorded file that the new version no longer contains: it is not touched or deleted, and management ends |
| `conflict` | The update cannot be applied safely at this path, for example to a governing document or agent command that you changed and the new version also changes |

A plan with any conflict is refused as a whole, exits with `1` and prints no plan identifier. Templates (`AGENTS.md`, `PRODUCT_METHODOLOGY.md` and `CLAUDE.md`) are yours: a customized template is never a conflict and is never overwritten.

Then, after reading the plan, apply exactly that plan. Replace `<plan-id>` with the plan identifier that `rdd update` printed on its `Plan identifier:` line, 64 lowercase hexadecimal characters. The report also prints the complete command to run:

```template
rdd update --confirm <plan-id>
```

> [!WARNING]
> A confirmed update replaces methodology files that you have not modified with their new versions. Read the plan before you confirm it.

The confirmed run plans again and applies the plan only if it is identical to the one you reviewed. If a relevant file changed in between, it changes nothing and asks you to run `rdd update` again. When you ran the report with `--cwd`, the printed command includes the same folder.

An update only moves forward: a project on a later methodology version than the Toolkit's is refused, and a project already on the bundled version is reported as up to date. Your Stories and the rest of `knowledge/` are not migrated or changed.

- **No backups.** An update keeps no copy of the files it replaces.
- **Replaced files.** A replaced file keeps its permission bits, but its owner becomes the user running the update, and its ACLs, extended attributes and other hard links are not carried over.
- **One at a time.** A confirmed update uses `.rdd/update.lock` while it runs. If that file exists, a confirmed update is refused at once and nothing is changed.

## `rdd agents` {#agents}

Lists the AI agents the Toolkit supports and whether each can be used on this computer. For each agent it looks for the agent's program on your search path and runs that program's own version query, with a limit of 5 seconds. It takes no arguments, changes nothing, and exits with `0` whenever it ran.

In any folder, run:

```terminal
rdd agents
```

It prints one line for each agent. When both agents are installed and answer their version queries, it prints, for example:

```output
claude-code  Claude Code   available    2.1.337 (Claude Code)
codex        OpenAI Codex  available    codex-cli 0.178.0
```

"available" says only that the version query answered. It says nothing about whether you are logged in. If Claude Code is not on your search path, the line is:

```output
claude-code  Claude Code   not found
```

If the version query fails, does not answer in time or prints no version, the state is `not usable`, followed by the reason, for example `the version query failed`. How the integration is detected is described on [Agent integrations](/docs/reference/agent-integrations/#detection).

## `rdd agent` {#agent}

Starts an agent in an initialized project, optionally with a first prompt. The project must have been initialized or adopted with that agent's integration, and the agent must be installed and available. The Toolkit uses your own installation and login, and passes no flags that change the agent's permissions: the agent asks its own permission questions. Working with the agent is explained on [Work with an AI agent](/docs/guides/ai-agents/).

In the project folder, run:

```terminal
rdd agent claude-code --prompt "/rdd-specify Add a login page"
```

| Argument or option | Meaning |
|---|---|
| `<id>` | The agent to start. Required. `claude-code` or `codex` |
| `--prompt <text>` | A first prompt for the agent, passed as one argument. A prompt that begins with a dash is written `--prompt=<text>`. A prompt that is a single lowercase word is refused, so that it cannot be mistaken for one of the agent's own subcommands |

The agent starts in the project's root folder with your terminal attached. The Toolkit waits for it and never ends it by force:

- An interrupt you type at the terminal reaches the agent directly.
- `SIGTERM` sent to the Toolkit is passed on to the agent once.

It exits with `0` when the agent exits with `0`, and with `1` when the agent ends any other way or cannot be started. When the agent ended after an interruption, it exits with `130`, or terminates by `SIGTERM` when that was the signal.

## `rdd studio` {#studio}

RDD Studio is **Available with limitations**: it is verified on macOS, and on Linux it is supported as **Beta**; its full support status is on [Platforms and limitations](/docs/reference/platforms/#studio).

Serves [RDD Studio](/docs/studio/) for the current initialized project on `127.0.0.1` and opens it in your default browser. It runs in the foreground until you stop it, with Ctrl+C or with [Stop Studio](/docs/studio/#stop-button) in the page, and only one instance can run per project.

In the project folder, run:

```terminal
rdd studio
```

| Option | Meaning |
|---|---|
| `--port <number>` | Use exactly this port, from 1 to 65535. Without it, the operating system picks a free port |
| `--no-open` | Start the server without opening a browser, and print the launch address instead. The launch address works once, in one browser |

On Linux, `--port` also refuses a port that another program holds on all network interfaces; on macOS such a conflict is not detected. Without `--no-open`, Studio asks `xdg-open` to open the address; if there is no graphical session, `xdg-open` is missing or the connection owner cannot be determined, it prints the launch address instead.

A [launcher](/docs/studio/#launcher) that you make in Studio is not a command of `rdd`: it starts Studio through an internal path of the installed Toolkit, and enters a Studio that `rdd studio` started.

A second `rdd studio` for the same project fails and names the address and process of the one that is running. The reasons Studio can refuse to start are on [Troubleshooting](/docs/reference/troubleshooting/#studio-start).

| Exit code | When |
|---|---|
| `0` | Studio was stopped with Ctrl+C, `SIGTERM`, by closing the terminal or with [Stop Studio](/docs/studio/#stop-button) in the page, and shut down |
| `1` | Studio could not start, or stopped because of a server failure |
| `2` | Usage error, such as a port outside 1 to 65535 |
| `130` | The run was interrupted before Studio was serving. With `SIGTERM`, it terminates by that signal instead |
