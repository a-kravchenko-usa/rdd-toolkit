An agent integration is the set of files that lets one AI agent use the RDD methodology in a project, together with how the Toolkit finds and starts that agent. This page lists what each integration installs, what it needs and what it cannot do. How to work with an agent day to day is explained on [Work with an AI agent](/docs/guides/ai-agents/).

## Supported agents {#supported}

| Agent | Integration id | Program the Toolkit looks for | Status |
|---|---|---|---|
| Claude Code | `claude-code` | `claude` | **Available** |
| OpenAI Codex | `codex` | `codex` | **Available with limitations** |
| Any other agent | None | None | **Not available** |

Their status and limitations are on [Platforms and limitations](/docs/reference/platforms/#agents).

The `codex` integration installs the same 16 agent commands, byte for byte, as `.agents/skills/<name>/SKILL.md`, where Codex finds a project's skills, and no other file. Codex reads the project's `AGENTS.md` itself, except in a folder it has marked untrusted. In a Codex session an agent command is written with `$`, for example `$rdd-specify`. No real Codex has run with the rules of methodology 3.1.0 or 3.1.1. The rest of this page describes the Claude Code integration unless it names Codex.

The Toolkit uses the agent you installed, with your own login. It manages no credentials, implements no AI service of its own and does not interpret what the agent prints.

## The `claude-code` integration {#claude-code}

The integration adds two things to the project, on top of what `rdd init` always creates.

| Path | What it is | Kind recorded in the manifest |
|---|---|---|
| `.claude/skills/<name>/SKILL.md` | One file for each of the 16 [agent commands](/docs/reference/skills/), such as `.claude/skills/rdd-specify/SKILL.md`. Each is copied byte for byte from the methodology bundled with the Toolkit | `skill` |
| `CLAUDE.md` | A file at the project root that imports the four methodology documents so that Claude Code can load them (see [Known limitations](#limitations)) | `template` |

`CLAUDE.md` contains exactly four imports, one per line:

```text
@AGENTS.md
@DEVELOPMENT_METHODOLOGY.md
@PRODUCT_METHODOLOGY.md
@TEST_METHODOLOGY.md
```

Claude Code reads a project's `CLAUDE.md`, and an `@` import in it is the documented way to have Claude Code load another file.

- **The agent commands** are found by Claude Code as project skills and invoked by their names, for example `/rdd-specify`. They belong to the methodology: `rdd validate` warns when one of them was modified, and `rdd update` treats a modified one as a conflict when the new methodology also changes it.
- **`CLAUDE.md`** is a template: you may add to it. `rdd update` never overwrites a customized `CLAUDE.md`.
- **Existing files.** An existing `.claude/` or `.claude/skills/` folder is kept, and nothing else in it is read or changed. An existing `CLAUDE.md` with any other content, even an empty one, refuses the whole `rdd init` run: move it and run again. The Toolkit never merges into your file.

The manifest records the integration under `integrations`, with each of these files. See [Project structure](/docs/reference/project-structure/#rdd).

## Choosing integrations {#choosing}

An integration is chosen explicitly, with `--agent claude-code`, `--agent codex` or both ids separated by a comma:

- **`rdd init --agent claude-code`** installs the files above while it initializes the project. It does not need Claude Code to be installed and never runs it.
- **`rdd adopt --agent claude-code`** installs nothing. It examines the integration's files that already exist and records those identical to the bundled ones. If none is identical, the integration is still recorded, with no files, and the report says so. When your `CLAUDE.md` is not the Toolkit's, the report adds that it was preserved, names the four imports it must include, and that making Claude Code load them is your responsibility.

- **`rdd init --agent <ids>` in an initialized project** adds an integration, or completes one that the manifest records only in part: it creates the files that are missing and not recorded, and records those already present and identical. It never repairs a recorded file. `rdd adopt --agent` refuses an initialized project. This is also how a project that was initialized without the agent commands gets them. The agent names this command when it needs one that is missing; see [What methodology 3.1.0 changes](/docs/guides/updating/#methodology-3-1).

`rdd update` updates only the integrations the manifest records. The options are on [CLI commands](/docs/reference/cli/#init).

## Detection {#detection}

`rdd agents` shows whether each supported agent can be used on this computer. For Claude Code it:

1. looks for a program named `claude` on your search path, the first match in path order;
2. runs `claude --version`, with a limit of 5 seconds;
3. reports one state.

| State | Meaning |
|---|---|
| `available` | The version query ended successfully and printed a version, which is shown. It says nothing about whether you are logged in or whether the agent will accept a prompt |
| `not found` | No program named `claude` was found on the search path |
| `not usable` | The version query failed, did not answer in time, printed no version, or could not be started. The reason is shown |

For example, when both agents are installed:

```output
claude-code  Claude Code   available    2.1.337 (Claude Code)
codex        OpenAI Codex  available    codex-cli 0.178.0
```

No minimum version is enforced, and the version shown is never stored. Nothing is cached: every run asks again. `rdd init` and `rdd adopt` never detect an agent; detection never selects an integration.

## Starting an agent {#starting}

`rdd agent claude-code` starts Claude Code in the project's root folder, optionally with a first prompt. It needs a project whose manifest records the `claude-code` integration, and Claude Code must be available at that moment. The command, its options and its exit codes are on [CLI commands](/docs/reference/cli/#agent).

- `rdd agent` passes Claude Code no flag that changes permissions or approvals, selects a model, sets a sandbox mode or supplies credentials, and sets no environment variable. Claude Code asks its own permission and trust questions, and the Toolkit never answers them for you.
- A prompt is passed to Claude Code as one argument, unchanged.
- You can also start Claude Code yourself in the project folder. The installed files are the same either way.

RDD Studio can also start the recorded agent when you send it a command; that is described on [Terminals, commands and review](/docs/studio/terminals/#commands). Studio may add the model and the effort you choose, and a conversation identity (`--model`, `--effort`, `--session-id`, `--resume`), but never a permission, approval, sandbox or credential argument. Studio sets no environment variable for the agent beyond the terminal's own `TERM`, `COLORTERM` and, when needed, `LC_CTYPE`.

- **State.** Claude Code reports to its terminal whether it works, waits for you or has finished, and Studio shows it with a color and a word; it uses this for nothing else. This was checked with version 2.1.358 on macOS, with a stand-in for the model. No support for it was found in OpenAI Codex. Studio has no rule for a particular agent here: see [Colors and states](/docs/studio/terminals/#activity).
- **Images.** Studio can paste, at an agent's prompt, the location of an image you drop on its terminal. It never presses Enter and passes no argument for it. This is **Available with limitations**; see [Giving an agent an image](/docs/studio/terminals/#images).

## Known limitations {#limitations}

- **Instruction loading depends on the environment.** Whether Claude Code loads the project's instructions can depend on the folder and the environment: with identical project files, they were loaded in a project under the home directory, but in one temporary folder neither `AGENTS.md` nor the project's `CLAUDE.md` reached the model. The cause is unknown. With the current `CLAUDE.md`, which imports the four governing documents, loading has not been checked. The Toolkit makes no claim that Claude Code loads the installed files in every folder, version or computer.
- **Checked versions.** The Toolkit was tested with a small number of Claude Code versions, on macOS and, in part, on Linux. Only some of the commands and options that Studio sends were tested with a real agent: the efforts `medium` and `max`, and resuming after a forced end, were not.
- **Personal skills take precedence.** A personal skill with the same name, in `~/.claude/skills/`, overrides the agent command installed in the project.
- **Earlier names stay.** Skills you installed by hand under other names stay beside the agent commands and are never removed or migrated.
- **A user-level `CLAUDE.md`.** A `~/.claude/CLAUDE.md` in your home folder is loaded by Claude Code in every project, in addition to the project's own.
- **No repair.** The Toolkit changes installed files only through a confirmed `rdd update`. `rdd init --agent` adds missing files but repairs no recorded one, as described in [Choosing integrations](#choosing).
