<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/a-kravchenko-usa/rdd-toolkit/main/docs/assets/rdd-toolkit-logo-dark.svg">
  <img src="https://raw.githubusercontent.com/a-kravchenko-usa/rdd-toolkit/main/docs/assets/rdd-toolkit-logo.svg" alt="RDD Toolkit logo" width="120" height="120">
</picture>

# RDD Toolkit

Structured development with AI agents.

[Website](https://rddtoolkit.com/) · [Documentation](https://rddtoolkit.com/docs/) · [Live demo](https://rddtoolkit.com/demo/) · [Contributing](https://github.com/a-kravchenko-usa/rdd-toolkit/blob/main/CONTRIBUTING.md)

</div>

RDD Toolkit sets up and runs **Reconciliation-Driven Development (RDD)** in a software project. RDD is a methodology for building software with AI agents: project knowledge is kept as Markdown in the repository, and each feature moves through defined stages, with your approval before implementation starts.

## What's included

| Component | What it does |
|---|---|
| **RDD CLI** | The `rdd` command. Initializes, adopts, validates and updates RDD projects, and starts your AI agent. |
| **RDD Studio** | A local browser app for one project. Shows its knowledge and progress, and lets you edit documents, use terminals and send agent commands. |
| **RDD methodology** | Four governing documents and 14 agent commands, installed into your project as Markdown files. The bundled version is 3.0.0. |
| **Agent integrations** | The files that let a supported AI agent, installed on your computer, use the methodology. |

The Toolkit runs on your computer and needs no account, database or cloud service. It makes no outgoing network connections of its own and never handles your AI agent's credentials. The agent uses its own login and connection.

## Requirements

- **Node.js** `^20.19.0 || >=22.12.0`, and npm
- **An AI agent**, installed and logged in: [Claude Code](https://code.claude.com/docs/en/overview) or [OpenAI Codex](https://github.com/openai/codex)
- **Git**, optional: only Studio's Working Tree Review uses it

| Platform | Status |
|---|---|
| macOS on Apple silicon | Primary platform |
| macOS on Intel | Not verified. Studio's terminals are unavailable |
| Linux: Debian and Ubuntu, x64 and arm64 (glibc) | Beta |
| Windows | Not supported |

| AI agent | ID | Status |
|---|---|---|
| Claude Code | `claude-code` | Available |
| OpenAI Codex | `codex` | Available with limitations. Tested with one Codex version, on macOS only. Read [Using RDD with OpenAI Codex](https://github.com/a-kravchenko-usa/rdd-toolkit/blob/main/docs/openai-codex.md) first |

A project can use either agent or both.

[Platforms and limitations](https://rddtoolkit.com/docs/reference/platforms/) lists the exact versions that were verified and the known limitations.

## Installation

```bash
npm install --global rdd-toolkit
```

Check the installation:

```bash
rdd --version
rdd agents
```

`rdd agents` shows whether your AI agent was found. The package has no dependencies and runs no install scripts. Installing or upgrading it never changes your projects.

To build the Toolkit from source, see [CONTRIBUTING.md](https://github.com/a-kravchenko-usa/rdd-toolkit/blob/main/CONTRIBUTING.md#build-and-try-the-package).

## Quick start

1. Initialize an empty folder. For Codex, use `codex` instead of `claude-code` here and in step 3:

   ```bash
   mkdir my-project && cd my-project
   rdd init --agent claude-code
   ```

   This installs the methodology and registers a first version, `v1`. To preview the changes without writing anything, add `--dry-run`. In a folder that already contains files, no version is registered: create one in the agent with `/rdd-register-version`. Hidden entries such as `.git` do not count.

2. Describe your project in `AGENTS.md`: its purpose, users and scope in section 2, and the rules that must always hold in section 6. Until section 2 is written, agents are told not to assume requirements or choose technologies.

3. Start the agent:

   ```bash
   rdd agent claude-code
   ```

4. In the agent, request your first feature:

   ```text
   /rdd-specify Add an events page that lists upcoming events
   ```

   In Codex, agent commands start with `$` instead of `/`: `$rdd-specify`.

The agent writes a specification and waits for your approval. [Your first Story](https://rddtoolkit.com/docs/getting-started/first-story/) follows one feature from request to completion.

## Project files and configuration

`rdd init --agent claude-code` creates:

```text
my-project/
├── AGENTS.md                    Project description and rules for agents
├── DEVELOPMENT_METHODOLOGY.md   The development process
├── TEST_METHODOLOGY.md          Testing rules
├── PRODUCT_METHODOLOGY.md       Your own process rules, empty at first
├── CLAUDE.md                    Imports the four documents for Claude Code
├── .claude/skills/              The 14 agent commands
├── .rdd/manifest.json           Records what the Toolkit installed
└── knowledge/
    ├── fundamental/             What is true about the project now
    └── ongoing/
        └── v1/                  Work in progress and its history
```

With `--agent codex`, the agent commands are in `.agents/skills/` and there is no `CLAUDE.md`. To add an agent to an initialized project later, run `rdd init --agent <id>`.

- **Yours to edit:** `AGENTS.md`, `PRODUCT_METHODOLOGY.md` and `CLAUDE.md`. Updates never overwrite your changes to them.
- **Managed by the Toolkit:** `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md` and the agent commands. If you edit them, a later update can be refused because of a conflict.

`rdd init` never overwrites existing files. If a file it needs already exists with different content, it changes nothing and reports the conflict.

[Project structure](https://rddtoolkit.com/docs/reference/project-structure/) describes every file.

## Usage

### Build a feature

In RDD, a feature or change is a **Story**. It moves through six stages, each with its own agent command:

![The Story lifecycle: Specify, Plan, Sandbox (optional), Tasks, Implement and Reconcile. Sandbox can be skipped or can lead back to Plan, and you can return from Implement to Sandbox.](https://raw.githubusercontent.com/a-kravchenko-usa/rdd-toolkit/main/docs/assets/story-lifecycle.png)

| Stage | Command | Result |
|---|---|---|
| Specify | `/rdd-specify` | What to build and why |
| Plan | `/rdd-plan` | How to build and verify it |
| Sandbox (optional) | `/rdd-sandbox` | A prototype to try |
| Tasks | `/rdd-tasks` | The work, split into small slices |
| Implement | `/rdd-implement` | Code and tests |
| Reconcile | `/rdd-reconcile` | A check of the result against the plan, and updated project knowledge |

You approve the specification, the plan, any prototype and the task list before implementation starts.

To correct a defect, use `/rdd-fix` instead of a Story. Other commands manage versions and the project's own process rules. See [all agent commands](https://rddtoolkit.com/docs/reference/skills/).

### CLI commands

| Command | Purpose |
|---|---|
| `rdd init` | Initialize a project |
| `rdd adopt` | Attach the Toolkit to a project that already follows RDD |
| `rdd validate` | Check the project's structure. Changes nothing |
| `rdd update` | Show a plan for updating the methodology, then apply it once you confirm |
| `rdd agents` | Show which AI agents are available |
| `rdd agent <id>` | Start an AI agent in the project: `claude-code` or `codex` |
| `rdd studio` | Start Studio |

Run `rdd <command> --help` for a command's options, or see the [CLI reference](https://rddtoolkit.com/docs/reference/cli/).

### Update a project

Upgrading the Toolkit does not update your projects. To move a project to the methodology version bundled with your Toolkit, first ask for the plan:

```bash
rdd update
```

Review it, then run the `rdd update --confirm <plan-id>` command that it prints. Updates keep no backup of the files they replace, so commit your work first.

### Use RDD in an existing project

- **The project already follows RDD:** use `rdd adopt`. At least one of its two Toolkit-managed governing documents must be identical to the bundled version. Adoption only records the files that match. It installs nothing, including the agent commands.
- **The project has its own documentation and history:** migrating them into RDD is **experimental**. If existing files conflict with `rdd init`, the project is first prepared with the procedure in [Preparing an existing project](https://github.com/a-kravchenko-usa/rdd-toolkit/blob/main/docs/preparing-an-existing-project.md).

See [Bring an existing project](https://rddtoolkit.com/docs/getting-started/existing-project/) before you start.

## RDD Studio

<p align="center">
  <img src="https://raw.githubusercontent.com/a-kravchenko-usa/rdd-toolkit/main/docs/assets/studio-ongoing.png" alt="Studio's view of a version's Stories: one finished building and four under construction on a small planet at night, with an outline for adding a new Story" width="640">
</p>
<div align="center">

*Stories in Studio's visual world: one finished, four in progress. Illustration from the RDD Toolkit website, using a fictional sample project.*

</div>

In an initialized project, run:

```bash
rdd studio
```

Studio opens in your default browser and serves only that project, on `127.0.0.1`. You can:

- explore the project's knowledge and the progress of its Stories
- read, edit and search the Markdown documents in `knowledge/`
- open terminals and send commands to your AI agent
- review uncommitted changes with your local Git

Studio is optional: the CLI and your agent work without it. Use `--no-open` to start it without opening a browser, or `--port <number>` to choose the port. Press Ctrl+C to stop it.

Studio is available with limitations: no browser is formally supported yet, and support differs by platform. See the [Studio documentation](https://rddtoolkit.com/docs/studio/).

## Documentation

- [Getting started](https://rddtoolkit.com/docs/getting-started/)
- [Core concepts](https://rddtoolkit.com/docs/concepts/)
- [Story lifecycle](https://rddtoolkit.com/docs/story-lifecycle/)
- [Guides](https://rddtoolkit.com/docs/guides/)
- [Reference](https://rddtoolkit.com/docs/reference/)
- [Troubleshooting](https://rddtoolkit.com/docs/reference/troubleshooting/)

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](https://github.com/a-kravchenko-usa/rdd-toolkit/blob/main/CONTRIBUTING.md) covers the repository layout, setup, tests and the pull request process. Everyone taking part follows the [Code of Conduct](https://github.com/a-kravchenko-usa/rdd-toolkit/blob/main/CODE_OF_CONDUCT.md).

To report a security vulnerability, do not open a public issue. Follow [SECURITY.md](https://github.com/a-kravchenko-usa/rdd-toolkit/blob/main/SECURITY.md).

## License

[MIT](https://github.com/a-kravchenko-usa/rdd-toolkit/blob/main/LICENSE), © 2026 Artem Kravchenko. Bundled third-party components are listed in [THIRD-PARTY-NOTICES.md](https://github.com/a-kravchenko-usa/rdd-toolkit/blob/main/THIRD-PARTY-NOTICES.md).

Created by [Artem Kravchenko](https://www.linkedin.com/in/artem-kravchenko-aa2686288).

RDD Toolkit is an independent project and is not affiliated with Anthropic or OpenAI.
