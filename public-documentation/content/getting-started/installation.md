RDD Toolkit is one npm package, `rdd-toolkit`. It installs the `rdd` command, RDD Studio and the methodology. The status of every part is stated on [Platforms and limitations](/docs/reference/platforms/#summary).

## Install {#install}

Check the [requirements](#requirements) first. Then, in a terminal, in any folder, run:

```terminal
npm install --global rdd-toolkit
```

To install a later version, run the same command again. It changes no project: see [Update the methodology](/docs/guides/updating/) for moving a project to the methodology version that comes with the new Toolkit.

## Requirements {#requirements}

| Requirement | Needed for | Details |
|---|---|---|
| Node.js `^20.19.0 \|\| >=22.12.0` | Every `rdd` command | The command line was verified with Node.js 20.19.0, 22.12.0 and 24.22.2, and RDD Studio with 24.22.2 on macOS and, on Linux (Beta), with all three. See [Node.js](/docs/reference/platforms/#node) |
| npm | Installing the package | npm is the only installing tool that was verified |
| An operating system the Toolkit was verified on | Every `rdd` command | macOS on Apple silicon is the primary platform. Linux is supported as **Beta**: the command line and RDD Studio were verified on Debian 12 and Ubuntu 24.04, with stated limitations. Windows is not supported. RDD Studio's terminals are verified on Apple silicon and in those Linux environments. See [Operating systems](/docs/reference/platforms/#os) |
| A file system that supports hard links | `rdd init`, `rdd adopt` and `rdd update`, which write files | On FAT or exFAT the write fails with a reported reason, and nothing partial is left |
| Claude Code, installed | `rdd agent claude-code`, and the commands RDD Studio sends to Claude Code | Both also use your existing Claude Code login, which the Toolkit does not check. `rdd agents` runs without Claude Code and then reports it as `not found`. Not needed by `rdd init --agent claude-code`, which installs the integration's files without running Claude Code. See [Agent integrations](/docs/reference/agent-integrations/) |
| OpenAI Codex, installed | `rdd agent codex`, and the commands RDD Studio sends to Codex | The same conditions as for Claude Code. The integration is **Available with limitations**; see [AI agents](/docs/reference/platforms/#agents) |
| Git | Only for reviewing working-tree changes in RDD Studio | Studio runs the Git installed on your computer. On macOS it was tested with Git 2.54.0 only. Every other command works without Git |

## What an installation provides {#what-you-get}

As examined for this Documentation, the Toolkit's package contains:

- **The `rdd` command**, with its seven commands. They are described on [CLI commands](/docs/reference/cli/).
- **The methodology, version 3.0.0**: the four methodology documents that `rdd init` installs into a project, and the 14 agent commands that it also installs with an agent integration. See [Project structure](/docs/reference/project-structure/#root), and [Methodology version](/docs/reference/platforms/#methodology-version) for how far this version has been verified.
- **RDD Studio**, which `rdd studio` starts. It is **Available with limitations**; see [RDD Studio](/docs/reference/platforms/#studio).

Studio can also make a [launcher](/docs/studio/#launcher) for a project, which opens its Studio without a terminal. It starts your installed Toolkit and Node.js, and contains neither.

Installing the package changes no project: installing, replacing or removing it leaves every project untouched. A project changes methodology version only through a confirmed `rdd update`.

The package runs no script when it is installed, declares no dependencies, and needs no build step. The Toolkit itself makes no network connection, apart from RDD Studio accepting connections from your own computer.

## Checking an installation {#check}

Two commands show that the Toolkit works:

- `rdd --version` prints the Toolkit's version.
- `rdd agents` shows whether Claude Code and OpenAI Codex can be used on this computer: `available`, `not found` or `not usable`. `available` says only that the agent answered its version query, not that you are logged in. See [`rdd agents`](/docs/reference/cli/#agents).

`rdd --help` lists every command.

## Publication {#release-dependent}

RDD Toolkit is published on the npm registry as `rdd-toolkit`, under the MIT license. No other package name or registry belongs to it. Next, [start a new project](/docs/getting-started/new-project/).
