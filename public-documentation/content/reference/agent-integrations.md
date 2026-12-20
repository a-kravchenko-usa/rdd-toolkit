An agent integration is the set of files that lets one AI agent use the RDD methodology in a project, together with how the Toolkit finds and starts that agent. This page lists what each integration installs, what it needs and what it cannot do. How to work with an agent day to day is explained on [Work with an AI agent](/docs/guides/ai-agents/).

## Supported agents {#supported}

| Agent | Integration id | Program the Toolkit looks for | Status |
|---|---|---|---|
| Claude Code | `claude-code` | `claude` | **Available** |
| OpenAI Codex | — | — | **In development** |
| Any other agent | None | None | **Not available** |

Claude Code is the supported agent of the verified package; the OpenAI Codex integration is **In development**. Their status, and the versions Claude Code was checked with, are on [Platforms and limitations](/docs/reference/platforms/#agents).

The Toolkit uses the agent you installed, with your own login. It manages no credentials, implements no AI service of its own and does not interpret what the agent prints.

## The `claude-code` integration {#claude-code}

The integration adds two things to the project, on top of what `rdd init` always creates.

| Path | What it is | Kind recorded in the manifest |
|---|---|---|
| `.claude/skills/<name>/SKILL.md` | One file for each of the 13 [agent commands](/docs/reference/skills/), such as `.claude/skills/rdd-specify/SKILL.md`. Each is copied byte for byte from the methodology bundled with the Toolkit | `skill` |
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

An integration is chosen explicitly, with `--agent claude-code`, and only at one of two moments:

- **`rdd init --agent claude-code`** installs the files above while it initializes the project. It does not need Claude Code to be installed and never runs it.
- **`rdd adopt --agent claude-code`** installs nothing. It examines the integration's files that already exist and records those identical to the bundled ones. If none is identical, the integration is still recorded, with no files, and the report says so. When your `CLAUDE.md` is not the Toolkit's, the report adds that it was preserved, names the four imports it must include, and that making Claude Code load them is your responsibility.

After that, in the verified package, the choice is fixed: `rdd init --agent` and `rdd adopt --agent` refuse an initialized project, and `rdd update` updates only the integrations the manifest already records. Adding an integration to an initialized project is [In development](/docs/reference/platforms/#in-development). The options are on [CLI commands](/docs/reference/cli/#init).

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

For example, when Claude Code is installed:

```output
claude-code  Claude Code  available    2.1.337 (Claude Code)
```

No minimum version is enforced, and the version shown is never stored. Nothing is cached: every run asks again. `rdd init` and `rdd adopt` never detect an agent; detection never selects an integration.

## Starting an agent {#starting}

`rdd agent claude-code` starts Claude Code in the project's root folder, optionally with a first prompt. It needs a project whose manifest records the `claude-code` integration, and Claude Code must be available at that moment. The command, its options and its exit codes are on [CLI commands](/docs/reference/cli/#agent).

- `rdd agent` passes Claude Code no flag that changes permissions or approvals, selects a model, sets a sandbox mode or supplies credentials, and sets no environment variable. Claude Code asks its own permission and trust questions, and the Toolkit never answers them for you.
- A prompt is passed to Claude Code as one argument, unchanged.
- You can also start Claude Code yourself in the project folder. The installed files are the same either way.

RDD Studio can also start the recorded agent when you send it a command; that is described on [Terminals, commands and review](/docs/studio/terminals/#commands). Studio may add the model and the effort you choose, and a conversation identity (`--model`, `--effort`, `--session-id`, `--resume`), but never a permission, approval, sandbox or credential argument. In the development state only, Studio may also pass `--settings` with a session-only value that reports the session's context use. This belongs to an unfinished Story (v3/006, suspended): context reporting is not a completed or released feature, no indicator is shown yet, and it is attached only when you have no status line of your own. It sets no environment variable for the agent beyond the terminal's own `TERM`, `COLORTERM` and, when needed, `LC_CTYPE`. In the development state only, Studio can also paste, at the prompt of an agent it started, the location of an image you drop on its terminal; it never presses Enter and passes no argument for it. This belongs to Story v2.1/011, which is not released; see [Giving an agent an image](/docs/studio/terminals/#images).

## Known limitations {#limitations}

- **Instruction loading depends on the environment.** These observations were made while `CLAUDE.md` imported `AGENTS.md` alone, in a single line. On one computer, with the same Claude Code version (2.1.337), the same settings and byte-identical project files, `AGENTS.md` was loaded in a project under the home directory, but in a temporary folder neither `AGENTS.md` nor the project's `CLAUDE.md` reached the model, whether Claude Code was started by the Toolkit or directly. The cause is not established: the folder's location and its trust history were not told apart. With the current `CLAUDE.md`, which imports the four governing documents, loading has not been checked. The Toolkit tracks this as its Issue `Q-003`. The Toolkit makes no claim that Claude Code loads the installed files in every folder, version or computer.
- **Checked versions.** The Toolkit's own agent commands (`rdd agents`, `rdd init --agent`, `rdd agent`) were checked by hand with real Claude Code 2.1.97 and 2.1.337, on one macOS computer. The arguments Studio passes when it starts an agent were checked by hand for a Skill's command (a test Skill, not one of the methodology's agent commands) given as the first prompt in a new and in a resumed conversation, `--session-id` then `--resume`, `--model haiku` and `sonnet`, and `--effort high` on a model that supports it: fully with 2.1.346, and with 2.1.96 only up to the new conversation's first model call. The efforts `low` (on Haiku), `medium` and `max`, and resuming after a forced end, were not exercised, and no command has been sent from Studio to a real agent.
- **Personal skills take precedence.** A personal skill with the same name, in `~/.claude/skills/`, overrides the agent command installed in the project.
- **Earlier names stay.** Skills you installed by hand under other names stay beside the agent commands and are never removed or migrated.
- **A user-level `CLAUDE.md`.** A `~/.claude/CLAUDE.md` in your home folder is loaded by Claude Code in every project, in addition to the project's own.
- **No later installation.** The Toolkit changes installed files only through a confirmed `rdd update`, and, in the verified package, an integration cannot be added afterwards, as described in [Choosing integrations](#choosing).
