> [!WARNING]
> Installation is not yet publicly available. RDD Toolkit has not been published, so there is nothing to install from a package registry today. This page lists what the Toolkit requires and what its package contains, and shows no installation command.

Installing RDD Toolkit from a public package registry is **Not available**. The status of every part of the Toolkit is stated on [Platforms and limitations](/docs/reference/platforms/#summary).

## Requirements {#requirements}

| Requirement | Needed for | Details |
|---|---|---|
| Node.js `^20.19.0 \|\| >=22.12.0` | Every `rdd` command | The command line was verified with Node.js 20.19.0, 22.12.0 and 24.22.2, and RDD Studio with 24.22.2 on macOS and, on Linux (Beta, development state), with all three in containers. See [Node.js](/docs/reference/platforms/#node) |
| npm | Installing the package | npm is the only installing tool that was verified |
| An operating system the Toolkit was verified on | Every `rdd` command | macOS on Apple silicon is the primary platform. Linux is supported as **Beta** in the Toolkit's development state, not in the verified package: the command line and RDD Studio were verified in Debian 12 and Ubuntu 24.04 containers and by hand on one Ubuntu 24.04 desktop, with stated limitations. Windows is not supported. RDD Studio's terminals are verified on Apple silicon and in those Linux environments. See [Operating systems](/docs/reference/platforms/#os) |
| A file system that supports hard links | `rdd init`, `rdd adopt` and `rdd update`, which write files | On FAT or exFAT the write fails with a reported reason, and nothing partial is left |
| Claude Code, installed | `rdd agents`, `rdd agent`, and the commands RDD Studio sends to an agent | `rdd agent` and the commands RDD Studio sends to an agent also use your existing Claude Code login, which the Toolkit does not check; `rdd agents` needs no login. Not needed by `rdd init --agent claude-code`, which installs the integration's files without running Claude Code. See [Agent integrations](/docs/reference/agent-integrations/) |
| Git | Only for reviewing working-tree changes in RDD Studio | Studio runs the Git installed on your computer. It was tested with Git 2.54.0 only. Every other command works without Git |

## What an installation provides {#what-you-get}

As examined for this Documentation, the Toolkit's package contains:

- **The `rdd` command**, with its seven commands. They are described on [CLI commands](/docs/reference/cli/).
- **The methodology, version 2.2.0**: the four methodology documents that `rdd init` installs into a project, and the 13 agent commands that it also installs with the Claude Code integration. See [Project structure](/docs/reference/project-structure/#root).
- **RDD Studio**, which `rdd studio` starts. It is **Available with limitations**; see [RDD Studio](/docs/reference/platforms/#studio).

In the Toolkit's development state, Studio can also make a [launcher](/docs/studio/#launcher) for a project, which opens its Studio without a terminal. It starts your installed Toolkit and Node.js, and contains neither.

Installing the package changes no project: installing, replacing or removing it leaves every project untouched. A project changes methodology version only through a confirmed `rdd update`.

The package runs no script when it is installed, declares no dependencies, and needs no build step. The Toolkit itself makes no network connection, apart from RDD Studio accepting connections from your own computer.

## Checking an installation {#check}

Once the Toolkit is installed, two commands show that it works:

- `rdd --version` prints the Toolkit's version. The Toolkit has not been published, and its version is `0.0.0`.
- `rdd agents` shows whether Claude Code can be used on this computer: `available`, `not found` or `not usable`. `available` says only that Claude Code answered its version query, not that you are logged in. See [`rdd agents`](/docs/reference/cli/#agents).

`rdd --help` lists every command.

## Publication {#release-dependent}

This page shows no installation command and no package destination while RDD Toolkit is unpublished. The commands on [CLI commands](/docs/reference/cli/) and [Start a new project](/docs/getting-started/new-project/) describe how the Toolkit behaves once it is installed.
