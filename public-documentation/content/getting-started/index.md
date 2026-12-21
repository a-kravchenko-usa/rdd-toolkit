This section takes you from nothing to a first completed Story. Read the box below first: one step of that path is not open yet.

> [!INFO]
> RDD Toolkit is not yet publicly installable. It has not been published, so you can read how it works today but you cannot install it from a package registry. See [Installation](/docs/getting-started/installation/).

## What you can do today {#today}

- **Learn the method.** Start with [What is RDD](/docs/introduction/), then read [the Story lifecycle overview](/docs/story-lifecycle/).
- **See what the tooling does.** [CLI commands](/docs/reference/cli/) describes each `rdd` command as examined for this Documentation.
- **Judge whether it fits your setup.** macOS on Apple silicon is the primary platform (Linux is supported as Beta in the Toolkit's development state), Claude Code is the supported AI agent (an OpenAI Codex integration is in development), and some parts are experimental or not available; [Platforms and limitations](/docs/reference/platforms/) states the status of each.

## The path to a first Story {#path}

Once you have the Toolkit, the path has four steps. Each has a page of its own.

1. [Install RDD Toolkit](/docs/getting-started/installation/) on your computer.
2. [Start a new project](/docs/getting-started/new-project/): initialize an empty folder for RDD and connect your agent.
3. [Complete your first Story](/docs/getting-started/first-story/): take one small feature from a specification to a reconciled result.
4. Keep going with the [guides](/docs/guides/), for example [Work with an AI agent](/docs/guides/ai-agents/).

## Which page for which situation {#which-page}

Where you start depends on the project you have:

| Your project | What applies | Status | Where to read |
|---|---|---|---|
| No project yet, or an empty folder | Initialize it with `rdd init` | **Available** | [Start a new project](/docs/getting-started/new-project/) |
| A project that already follows RDD but was not set up by the Toolkit | Attach the Toolkit to it with `rdd adopt`, when at least one of its governing documents is identical to the one the Toolkit bundles | **Available** | [Adopting a project that already follows RDD](/docs/getting-started/existing-project/#adopt) |
| A project whose existing knowledge you want to bring into RDD | Migration, as Story 000 | **Experimental** | [Migrating an existing project's knowledge](/docs/getting-started/existing-project/#migrate) |

Adoption and migration are different tasks: adoption only records which of the project's methodology files are identical to the Toolkit's, while migration brings a project's accumulated knowledge into RDD.

## What it asks of you {#expect}

RDD is deliberately not hands-off. You will read a specification and a plan before code is written, answer the questions that are really product decisions, approve each stage's result or ask for changes, and decide when something is good enough to ship. Those decisions are yours under the methodology; [Roles and decisions](/docs/concepts/roles/#reserved) lists them.
