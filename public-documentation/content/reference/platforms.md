This page states what RDD Toolkit supports, what it does not, and its known limitations. Other pages summarize a status in a sentence and link here.

It describes the current version of RDD Toolkit, which bundles methodology 3.1.1. The test results on this page come from builds and packages tested during its development.

## Availability terms {#availability}

The status of each capability is stated with one of five terms. They mean:

| Term | Meaning |
|---|---|
| **Available** | Implemented and available in the version of RDD Toolkit or the methodology being described |
| **Available with limitations** | Implemented, with explicitly stated limitations |
| **Experimental** | Included, but its acceptance is unfinished or a required verification has failed. This Documentation explains it and gives no runnable instructions for it |
| **In development** | Its implementation is not yet complete |
| **Not available** | Not part of RDD Toolkit or the methodology as documented |

Whether RDD Toolkit has been published, how it is delivered, which platforms it supports and how far a capability has been verified are separate matters. This page states them separately, and none of them changes a capability's term by itself.

A page or section about a capability that is not *Available* states its term at the start.

Operating systems and Node.js versions are not capabilities. They are described below by what was verified and by what the Toolkit declares as supported.

## Summary {#summary}

| Capability | Status | Details |
|---|---|---|
| Installing RDD Toolkit from a public package registry | **Available** | From npm, as `rdd-toolkit`. See [Installation](/docs/getting-started/installation/) |
| `rdd init`, `rdd validate` and `rdd update` | **Available** | See [CLI commands](/docs/reference/cli/) |
| Adopting a project that already follows RDD (`rdd adopt`) | **Available** | Only when at least one governing document is identical to the one in the methodology bundled with the Toolkit |
| `rdd agents` and `rdd agent` with Claude Code | **Available** | See [AI agents](#agents) |
| The Claude Code integration | **Available** | Whether Claude Code loads the project's instructions can depend on the environment: see [Known limitations](#limitations) |
| Record-format warnings in `rdd validate` | **Available** | For projects on methodology 2.2.0 or later. See [Record formats](/docs/reference/records/#warnings) |
| RDD Studio | **Available with limitations** | Verified on macOS; on Linux, supported as **Beta**; terminals verified on Apple silicon and on Linux in the environments listed below; no browser claimed as supported. See [RDD Studio](#studio) |
| Migrating an existing project's accumulated knowledge into RDD (Story 000) | **Available** | With the Claude Code integration. See [Migrate an existing project](/docs/getting-started/migration/) |
| Adding an agent integration to an initialized project | **Available** | With `rdd init --agent`. It completes what the project's manifest does not yet record, and repairs nothing. See [CLI commands](/docs/reference/cli/#init) |
| The agent command `/rdd-rename-version`, with Studio's Rename Version control | **Available with limitations** | Tested with Claude Code only. See [Renaming a version](#rename-version) |
| The OpenAI Codex integration | **Available with limitations** | Tested with one Codex version, on macOS only. See [AI agents](#agents) |
| Dropping an image on a terminal in Studio | **Available with limitations** | Tested on macOS only. See [RDD Studio](#studio) |
| Superstories: grouping Stories under one goal | **Available with limitations** | Tested with Claude Code only. See [Superstories](#superstories) |
| The Workbench, the second view of Studio | **Available** | In the development state after version 3.1.1. The published version 3.1.1 does not have it. See [Two views](/docs/studio/#views) |
| The theme switch in Studio (Light, Dark, Auto) | **Available** | See [Time of day and seasons](/docs/studio/visual-world/#appearance) |
| Agents other than Claude Code and OpenAI Codex | **Not available** | See [Not available](#not-available) |

## Operating systems {#os}

macOS on Apple silicon is the primary platform.

**Linux is supported as Beta**: the command line and RDD Studio run on Linux as they do on macOS, apart from the differences listed under [RDD Studio](#studio), and were tested only in the environments listed below. The targets are Debian and Ubuntu on x64 and arm64 processors with the GNU C library (glibc).

| Operating system | Command line | RDD Studio |
|---|---|---|
| macOS on Apple silicon (arm64) | Verified on macOS 27.2.1 with Node.js 20.19.0, 22.12.0 and 24.22.2 | Runs. Verified with Node.js 24.22.2 only (on macOS) |
| macOS on Intel (x64) | Not verified | Not verified. Terminals are unavailable |
| Linux (**Beta**) | Verified on Debian 12 and Ubuntu 24.04, on arm64 and, for x64, under emulation, with the same three Node.js versions | Verified on Debian 12 and Ubuntu 24.04; see [RDD Studio](#studio) |
| Windows | Not supported and not verified | Refuses to start |

On Linux, the Toolkit was tested in containers on arm64, with x64 **only under emulation**, and RDD Studio also on one Ubuntu 24.04 desktop on arm64. No native x64 system and no other distribution, release or desktop has been tested.

## Node.js {#node}

The Toolkit declares the Node.js range `^20.19.0 || >=22.12.0`.

- The command line was verified with Node.js 20.19.0, 22.12.0 and 24.22.2.
- RDD Studio was verified with Node.js 24.22.2 only on macOS. On Linux (Beta) it was verified with 20.19.0, 22.12.0 and 24.22.2.
- Every other version inside the declared range is unverified.

The requirements are listed on [Installation](/docs/getting-started/installation/#requirements).

## AI agents {#agents}

The supported AI agents are Claude Code, whose integration is **Available**, and OpenAI Codex, whose integration is **Available with limitations**. What an integration installs, and what it needs, is on [Agent integrations](/docs/reference/agent-integrations/).

- Claude Code must be installed for `rdd agent` and for the commands Studio sends to it; both use your existing Claude Code login, which the Toolkit does not check. `rdd agents` runs without it and reports `not found`, and `rdd init --agent claude-code` does not need it.
- The Toolkit enforces no minimum Claude Code version. It was tested with a small number of Claude Code versions, and only some of the commands and options that Studio sends were tested with a real agent. See [Agent integrations](/docs/reference/agent-integrations/#limitations).
- Whether Claude Code loads the project's instructions can depend on the folder and the environment: see [Known limitations](#limitations).
- **OpenAI Codex** was tested with version 0.178.0 only, on macOS only, in small test projects. Most agent commands sent from Studio, and `/rdd-migrate`, were not tested with it. Studio cannot continue an ended Codex conversation, and sends no command to Codex from a project whose path contains a closing parenthesis, a backslash, a control character or invalid text. Codex does not load the project's `AGENTS.md` in a folder it has marked untrusted. A command that Codex had already launched can keep running after its terminal is closed.
- Agents other than Claude Code and OpenAI Codex are **Not available**.

## RDD Studio {#studio}

RDD Studio is **Available with limitations**.

- **Operating system:** verified on macOS. **Linux is supported as Beta**, and was tested in the environments described under [Operating systems](#os). On any other operating system `rdd studio` refuses to start.
- **What Studio needs on Linux:** `/usr/bin/flock` (package `util-linux`; without it Studio refuses to start and says so), `ps` (package `procps`; without it a terminal's programs cannot be confirmed ended), Git for Working Tree Review, and `xdg-open` with a graphical session to open the browser by itself (otherwise Studio prints the launch address). A browser started by `xdg-open` can show the launch address in its process list while it runs; Studio accepts the address only over a connection of the user who started it.
- **Launcher:** made on macOS on Apple silicon and on Linux on x64 or arm64 (Beta). An application menu entry made by Studio has not been tested on a Linux desktop. On Linux a launcher does not yet report a missing Node.js or Toolkit.
- **Terminals:** verified on Apple silicon and in the Linux environments above. On a processor or system without the Toolkit's native terminal component they report themselves unavailable.
- **Node.js:** see [Node.js](#node).
- **Browsers:** no browser is claimed as supported. Studio's page has been tested only in part in Safari, Chrome and Firefox, and no screen reader has been tested with Studio.
- **The Workbench,** the second of Studio's [two views](/docs/studio/#views), is part of the development state after version 3.1.1 and not of the published version. It was tested on macOS in the Chromium and WebKit browser engines, with a stand-in for the agent; Safari and Chrome themselves, Linux and a screen reader were not tried with it.
- **Hostile terminal output:** the display of deliberately malicious output from a program was checked in one browser only, Google Chrome on macOS.
- **Dropping an image on a terminal** is **Available with limitations**. It was tested on macOS with Claude Code and, in part, with OpenAI Codex, and has not been verified on Linux or with any other agent. See [Giving an agent an image](/docs/studio/terminals/#images).

What Studio does not do is listed on [RDD Studio](/docs/studio/#status).

## Renaming a version {#rename-version}

The agent command `/rdd-rename-version`, with Studio's Rename Version control, is **Available with limitations**. It renames a version that is in development, and it is implemented and complete: one of the 16 agent commands of methodology 3.1.1, and part of the methodology since 2.3.0. Studio's pencil beside the rocket's version name sends it.

- **Verification:** tested during development with Claude Code only, on macOS, in disposable test projects and with an earlier methodology version. It was not tested with a real Codex.
- **Existing projects** receive the command only through a confirmed `rdd update`.

See [Rename a version in development](/docs/guides/versions/#rename).

## Superstories {#superstories}

A Superstory groups related Stories under one goal. Superstories are **Available with limitations**: their rules, the record format of their hub, the agent commands `/rdd-superstory` and `/rdd-sync-superstory`, their reading by `rdd validate` and their [place in RDD Studio](/docs/studio/visual-world/#superstories) are implemented and complete.

- **Tested with Claude Code only,** in prepared sessions and on one small real project, mostly on drafts of methodology 3.1.0. Two short sessions ran on its final text. They were not tested with OpenAI Codex or on a large project.
- **Preparing parts in separate sessions** was tried once with Claude Code, up to the drafts of two specifications. Later stages, and archiving finished sessions, were not tried. See [Superstories](/docs/guides/parallel-work/#superstories).
- **Studio's part** was tested on synthetic projects with a stand-in for the agent.
- **Existing projects** receive them only through a confirmed `rdd update`.

## Experimental {#experimental}

No capability is **Experimental** at present.

Migrating an existing project's accumulated knowledge into RDD is **Available**: see [Migrate an existing project](/docs/getting-started/migration/). Its rule that keeps an agent away from files that can hold secrets is a written instruction. An agent can fail to follow it, and nothing technically prevents an agent from opening or searching a protected file.

Adopting a project that already follows RDD is a different task, and it is **Available**: see [`rdd adopt`](/docs/reference/cli/#adopt).

## In development {#in-development}

No capability is **In development** at present.

## Not available {#not-available}

| Capability | Status | What there is instead |
|---|---|---|
| Agents other than Claude Code and OpenAI Codex | **Not available** | Claude Code and OpenAI Codex; see [AI agents](#agents) |
| Moving a project to an earlier methodology version, or repairing files at the same version | **Not available** | `rdd update` only moves forward. See [`rdd update`](/docs/reference/cli/#update) |
| Adopting a project in which neither governing document is identical to the one in the bundled methodology | **Not available** | Preparing the project, initializing it and migrating its knowledge. See [Migrate an existing project](/docs/getting-started/migration/) |

## Known limitations {#limitations}

- **Instruction loading in Claude Code.** Whether Claude Code loads the project's instructions can depend on the folder and the environment: in one tested temporary folder it loaded neither `AGENTS.md` nor the project's `CLAUDE.md`. The cause is unknown, and loading has not been checked with the current `CLAUDE.md`, which imports the four governing documents. See [Agent integrations](/docs/reference/agent-integrations/#limitations).
- **Hard links.** The commands that write (`init`, `adopt`, `update`) need a file system that supports hard links. On FAT or exFAT the write fails with a reported reason, and nothing partial is left.
- **The first version of a new project.** `rdd init` registers `v1` only in a new, empty folder. In any other project, register the first version with [`/rdd-register-version`](/docs/reference/skills/#rdd-register-version).
- **Record formats.** `rdd validate` checks records only for projects on methodology 2.2.0, 2.3.0, 2.4.0, 3.0.0, 3.1.0 or 3.1.1. A project on 2.0.0 or 2.1.0 gets no record warnings, and Studio shows no recorded states for it, until `rdd update` brings it to the bundled methodology.
- **Verification scope.** Results apply to the versions listed on this page. The installed package was not verified on any other Node.js version, npm version, operating system or architecture.

## Methodology version {#methodology-version}

This Documentation describes **methodology 3.1.1**, the version bundled in the current version of the Toolkit.

- **Methodology 3.1.1 corrects rules of 3.1.0.** No recorded test with a real agent used these changes.
- **The final text of methodology 3.1.0 was tried with Claude Code only, in three short sessions** on small sample projects. The agent created a Superstory and offered to prepare its Stories in separate sessions; it refused to implement a Story before the one it depends on, and then implemented that one; and it finished an interrupted implementation after its context was shortened. Every other result with a real agent on this page comes from an earlier methodology version or a draft of 3.1.0. No recorded test with a real agent used the final text of 3.0.0, and none with OpenAI Codex used 3.1.0.
- A project whose `AGENTS.md` is customized keeps its own text through `rdd update`, so you change the sentences a new methodology version affects yourself. See [Update the methodology](/docs/guides/updating/).
- What changed is on [What methodology 3.1.0 changes](/docs/guides/updating/#methodology-3-1) and [What methodology 3.1.1 changes](/docs/guides/updating/#methodology-3-1-1).
- The methodology version and the Toolkit version are independent. `rdd --version` prints the Toolkit's.
- Each project records the methodology version it uses in its manifest. See [Project structure](/docs/reference/project-structure/#rdd).
- A project changes methodology version only through a confirmed `rdd update`. Installing or upgrading the Toolkit never changes a project.
