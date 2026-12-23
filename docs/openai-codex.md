# Using RDD with OpenAI Codex

RDD Toolkit works with two agents: Claude Code and OpenAI Codex. A project can have either or both. This page covers Codex: how to use it, what has been verified, and what to watch out for.

> **Read this first.** A full Story has been run on a real Codex, from Specify to Reconcile, with methodology 2.2.0 and in a project prepared for it: see [Before your first Story](#before-your-first-story). No real agent has run with the methodology the published Toolkit bundles, 3.0.0. Methodology 3.1.0, in development in this repository, adds Superstories; they were verified with Claude Code only, never with Codex. [What has been verified](#what-has-been-verified) says what was checked and how.

## Setting up

You need the [Codex CLI](https://github.com/openai/codex), installed and signed in. The Toolkit does not install it and never handles its credentials.

A new project:

```bash
rdd init --agent codex
```

An existing RDD project, including one that already uses Claude Code:

```bash
rdd init --agent codex
```

Both agents in a new project:

```bash
rdd init --agent claude-code,codex
```

This installs the RDD Skills into `.agents/skills/`, where Codex looks for a project's Skills. They are the same files Claude Code gets, byte for byte. Nothing is written into `.codex/`, and your Codex configuration is not read or changed. `rdd agents` shows whether Codex is found.

**Trust the folder in Codex.** Until Codex trusts a folder it may run read-only and ask before it changes anything. That is Codex's own setting, and you decide it in Codex.

## Before your first Story

`rdd init` installs the methodology. It does not set up your project's development tools or describe your project. Prepare these before you start:

- **Git, with a commit.** Test results are recorded against the commit they ran on, and a new Story number is checked against your shared branch.
- **Your project described in `AGENTS.md`, section 2**: what it is, what it is written in, and whether you work alone. Until that is filled in, the agent is told not to choose a technology.

**You do not have to build testing tools first.** With methodology 3.0.0, a project without a typecheck command, or without a command that records test results in `tests/status/TEST-STATUS.md`, can go ahead: the agent runs the tests you have and records each run in the Story. When you want automatic recording, `TEST_METHODOLOGY.md` says what it has to record.

This differs from methodology 2.2.0, where a real Codex stopped before writing code in projects straight from `rdd init`. The corrected rules have not been tried with a real agent. If Codex still stops to ask about test reporting, answer it as you see fit: the rules no longer require a mechanism you do not have.

Codex will also ask before it lists the processes running on your computer. `AGENTS.md` tells agents to look at them before they start work, and that is outside Codex's sandbox. It is Codex's own prompt, and it is yours to answer.

## Running a command

**From Studio.** Run `rdd studio`, pick a command, choose **OpenAI Codex** as who runs it, and press **Send**. The letter shows the exact text that will be sent before you send it.

**From a terminal.** Run `rdd agent codex` to start Codex in the project, and invoke a Skill the way Codex does, with `$`:

```text
$rdd-plan
```

The methodology's documents write commands the Claude Code way, as `/rdd-plan`. In Codex that is `$rdd-plan`.

**In a Codex session that is already running.** The letter also lists the Codex terminals that Studio started and that are still running. Choose one, and Studio types the command into that session and sends it. The model and reasoning effort stay as they are there. This has been tested with a stand-in program only, not with a real Codex.

## How Studio names a Skill

Studio does not send `$rdd-plan`. It names the Skill by the path of its file:

```text
[$rdd-plan](/Users/you/my-app/.agents/skills/rdd-plan/SKILL.md) focus on the export button
```

The reason is names that clash. If you also have a personal Skill called `rdd-plan`, Codex loads **neither** for a plain `$rdd-plan`, and the model picks a file to open by itself, without telling you. With the path, Codex loads the project's Skill. There is no fallback to the plain name.

**This syntax is not in OpenAI's documentation.** It is in Codex's source and was verified on Codex 0.178.0. It could change in a later version, so it has to be checked again before a newer Codex is called supported.

When you type `$rdd-plan` yourself in Codex, nothing of this applies: a personal Skill with the same name can get in the way.

## Project paths Studio cannot send from

The path syntax cannot express every folder name. Studio does not send commands to Codex from a project whose full path contains:

- a closing parenthesis, `)`, as in `My App (copy)` or `project (1)`
- a backslash
- a line break or another control character
- characters that are not valid text

Studio says so in the letter and sends nothing. Everything else keeps working in that project, including Claude Code, documents and terminals. If you want to send to Codex from there, renaming the folder is one way. The Toolkit never renames anything for you.

## Other Skills mentioned in your text

Codex scans the whole prompt for `$name`. If you write

```text
Fix the export button, and leave $rdd-implement for later
```

Codex loads `rdd-implement` as well, even though you asked it to wait. Studio warns you when your text contains a mention like this. It does not change or escape your text, and it does not stop you from sending.

## Untrusted folders and `AGENTS.md`

Codex loads your project's `AGENTS.md`, the file that carries the project's rules, **except in a folder that Codex has marked untrusted**. In such a folder Codex offers to **Open restricted**. If you accept, the RDD Skills still load and `AGENTS.md` does not: a command would run without your project's rules. Codex's own dialog says that Skills still load and does not mention `AGENTS.md`.

A folder that nobody has made a trust decision about is not the same thing: `AGENTS.md` loads there.

If you see **Open restricted** for a project you trust, go back and change the folder's trust in Codex before running RDD commands. Studio cannot detect this state, so it shows the same reminder every time Codex is selected.

## Model and reasoning effort

In Studio's letter, for a new session:

- **Model**: leave it empty for your Codex default, or type a model name. The Toolkit keeps no list of models. Whether a name exists, and whether it supports the effort you chose, is for Codex to say, and there is no fallback to another model.
- **Reasoning effort**: your Codex default, or low, medium, high, extra high or max.

Both apply to that session only and change nothing in your Codex configuration.

## Changing them while Codex is running

Studio has no control for this. Type `/model` at Codex's prompt and press Enter to open Codex's menu. **In that menu the two keys do different things:**

| Key | What it does |
|---|---|
| `s` | Uses the model and level for this session only |
| `Enter` | Uses them **and saves them as your Codex default**, for every project |

## Continuing a conversation

Studio can continue a Claude Code conversation. **It cannot continue a Codex one**: no reliable, supported way to tie a Studio terminal to the right Codex session has been established. To pick a conversation up again, run this in a terminal:

```bash
codex resume
```

## Stopping Codex

By default Codex runs its work in a background server, and the window only connects to it. In that mode **closing the window does not stop Codex**: it carries on and finishes the task.

So every Codex that RDD starts, from Studio or with `rdd agent codex`, is started with `--no-daemon`, which keeps the work inside that one process. A Codex you start yourself, without RDD, is not affected by this.

Three different things can be stopped, and closing a terminal does not stop all three:

| | Stopped by closing the terminal in Studio? |
|---|---|
| **The terminal** and the program attached to it | Yes |
| **The Codex agent**: thinking, and deciding what to do next | Yes, for a Codex that RDD started. It takes no further step |
| **A command Codex had already launched**: a test run, a build, a code generator | **No.** It can keep running and keep changing files until it finishes |

**Closing a terminal is not a guarantee that changes to your project have stopped.** If it matters, check what is still running, and check your files.

## Two places where the methodology still says Claude

The methodology is the same for both agents, and two places in it follow Claude Code:

- Commands are written as `/rdd-plan`. In Codex, type `$rdd-plan`. The full Story runs on Codex were made this way, and the wording did not get in the way.
- `DEVELOPMENT_METHODOLOGY.md` names the file of the `rdd-migrate` Skill by its path under `.claude/`. In a project set up for Codex only, that file is under `.agents/skills/`. Migrating a project with Codex has not been verified.

## What has been verified

**Checked against a real Codex 0.178.0 on macOS**, during development, using small test Skills in throwaway projects:

- A Skill named in the initial prompt loads and runs
- Naming the Skill by path loads the project's Skill when a personal Skill has the same name
- `AGENTS.md` is loaded, and is not loaded in a folder marked untrusted
- A `$name` in the user's text loads that Skill too
- A reasoning effort and a model given for one session take effect, and Codex's configuration file is unchanged afterwards
- In `/model`, `s` saves nothing and `Enter` saves a default
- Without `--no-daemon`, a task finished after Studio had closed its terminal. With it, the task took no further step
- A command already running when the terminal was closed ran on to its end

**Tested with stand-in programs only.** These tests show what the Toolkit does. They say nothing about what Codex does:

- Installing, adding and updating the integration, and validation
- The exact arguments for every command, model and effort
- Studio's letter, warnings, refusals and controls
- All of the above from the packed npm package

**Run end to end on a real Codex 0.178.0 on macOS**, with the methodology's own Skills, on one very small Story, once each. The methodology was version 2.2.0, and the projects had Git with a commit, a test command that records its results, a typecheck command and a filled-in `AGENTS.md`:

- The full lifecycle on Codex: Specify, Plan, Tasks, Implement and Reconcile
- Codex stopped at each approval gate and waited
- Fundamental knowledge stayed unchanged until Reconcile
- A handoff: Claude Code wrote the spec, plan and tasks, a new Codex session implemented them, and a new Claude Code session reconciled the Story, with nothing passed between them but the files
- `/rdd-plan` sent from Studio, with a model and a reasoning effort chosen in the letter

**Not verified:** a Story with methodology 3.0.0, Superstories (methodology 3.1.0, in development), sending the other methodology commands from Studio to a real Codex, and migrating a project with Codex.

**Not checked at all:** any Codex version other than 0.178.0, and Codex on anything other than macOS.
