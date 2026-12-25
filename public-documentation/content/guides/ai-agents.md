This guide covers the day-to-day work with an AI agent in an RDD project: starting a session, giving requests, keeping the agent on the right Story and the right knowledge, resuming after a break, and what stays with you. What this page says the agent does is what the methodology instructs it to do.

This guide uses Claude Code. OpenAI Codex is also supported, and its integration is **Available with limitations**. See [Agent integrations](/docs/reference/agent-integrations/#supported).

## Before you begin {#before}

- **A project with the Claude Code integration.** The project was initialized with `rdd init --agent claude-code`, or adopted with `rdd adopt --agent claude-code`. See [Start a new project](/docs/getting-started/new-project/).
- **The agent commands are present** under `.claude/skills/`. `rdd init --agent claude-code` installs them. `rdd adopt --agent claude-code` records the integration but installs no file, and `rdd agent` does not check that the files exist. In a project without them, ordinary work is possible, but the steps of a command are missing; `rdd init --agent claude-code` adds the files. What an agent is to do without them is in [What methodology 3.1.0 changes](/docs/guides/updating/#methodology-3-1).
- **Claude Code is installed and logged in.** In the project folder, `rdd agents` shows `available` for Claude Code when it can be run. It does not check whether you are logged in.
- **The project is described.** Section 2 of `AGENTS.md`, Project Identity, describes the project. Until it does, the constitution tells agents not to infer product requirements or technology choices. See [Describe your project](/docs/getting-started/new-project/#describe).

## Starting a session {#start}

1. In a terminal, go to the project folder.
2. In the project folder, run:

   ```terminal
   rdd agent claude-code
   ```

   Claude Code starts in the project's root folder, with your terminal attached.

3. Answer Claude Code's own trust and permission questions, if it asks any.
4. In the agent, enter an agent command. For example:

   ```agent
   /rdd-specify Add the customer's address to the CSV export
   ```

   Claude Code runs the agent command as one of the project's skills.

You can also start Claude Code yourself in the project folder: the installed files are the same either way. To start it with a first prompt, use the `--prompt` option of [`rdd agent`](/docs/reference/cli/#agent).

RDD Studio, which is **Available with limitations**, can also start the agent when you send it a command; see [Terminals, commands and review](/docs/studio/terminals/#commands) and [Platforms and limitations](/docs/reference/platforms/#studio).

## Seeing what the agent is doing {#state}

In a terminal of RDD Studio, Claude Code says itself what it is doing, and the terminal shows it: "Working" while a turn runs, also while a background command or a subagent of it still does, "Your turn" when it asks you something, and "Done" at the end. No support for this was found in OpenAI Codex, whose terminal shows no state while it runs. The colors and the rules are in [Colors and states](/docs/studio/terminals/#activity).

## One session, one Story {#session-context}

Under the methodology, the Story an agent works on belongs to the working session, not to the computer, the developer or the repository. There is no project-wide "current Story".

- **Name the Story when it is not obvious.** An agent command works on the Story you name in your message; otherwise on the one the session is already working on, when that is unambiguous. If it is unclear, the agent is instructed to ask, and not to pick the newest Story.
- **Switching does not pause.** Starting or switching to another Story does not pause or change the first one. Pausing a Story is your decision, never a side effect. Pulling or merging changes from Git does not change a session's Story or any Story's status either.
- **Fixes are the same.** A fix in progress belongs to the session in the same way, identified by its Issue or Release Blocker identifier.

For example, in a new session, name the Story by its folder:

```agent
/rdd-plan Story knowledge/ongoing/v1/stories/004-export-to-csv/
```

Working on several Stories at the same time is described in [Run work in parallel](/docs/guides/parallel-work/#stories).

## Giving good requests {#requests}

An agent command takes its arguments in words, after the command's name. The following suggestions are written for this site; they follow from what each stage is for.

- **For a specification, say what and why, not how.** Specify defines what is built and why; technical choices belong to [Plan](/docs/story-lifecycle/plan/). Describe the users, the behavior you want and what is out of scope.
- **Add tags for the knowledge the work concerns,** such as `+product/export`, so that the agent reads that part of Fundamental knowledge first.
- **Name the Story or version** when more than one is in progress.
- **One change per request.** A Story is one feature or change; two unrelated changes are two Stories.
- **Answer questions as decisions.** When the agent asks about a product question, your answer is a decision it records. Under the methodology, routine implementation details within the approved scope are the agent's to resolve; questions that change product behavior come back to you.

If a requirement is missing or ambiguous, the methodology tells the agent to ask you targeted questions before it finishes the specification, instead of guessing.

## Giving the agent an image {#images}

Giving the agent an image is **Available with limitations** and works in Studio only. To show the agent a screenshot or a picture, drag the floating screenshot thumbnail or an image file from the Finder onto the agent's terminal in Studio: a terminal you opened yourself and started the agent in, or one that a Studio command started with Claude Code or Codex. The agent shows its own placeholder for the image, such as `[Image #1]`; write your request and send it yourself, and the agent sees the image with it. Studio does not submit the request for you.

The image is copied to a private temporary folder outside the project and stays available to the agent for the later turns of the same terminal, until its program ends. If the agent is showing a dialog rather than its prompt, drop the image again afterwards. When you attach several images at once, the agent may number them in another order than you dropped them; if the order matters, drop them one at a time. The details, the limits and what to do when an image is not attached are in [Giving an agent an image](/docs/studio/terminals/#images) and [An image was not attached](/docs/reference/troubleshooting/#studio-images).

## Context and tags {#context}

The agent builds its context progressively: it identifies the task, resolves your tags, reads the relevant indexes and files and follows their dependencies, and checks facts against code, registries and tests. How this works, and how tags are written, is explained in [Fundamental and Ongoing knowledge](/docs/concepts/knowledge/#context).

With the Claude Code integration, `CLAUDE.md` imports the four governing documents so that Claude Code can load them as standing instructions. Loading was observed only with an earlier `CLAUDE.md` that imported `AGENTS.md` alone, and it depended on the environment; with the current four imports, loading has not been checked. See [When instructions do not load](#instructions).

## Resuming after a break {#resume}

The state of the work is in the project's files, not in a conversation. Under the methodology, an agent reads the persistent state from the records, such as the Story hub, the stage documents, the implementation log or a fix workspace, and never treats a previous chat as the authoritative state of the project.

1. Open the Story's hub and read its Stages table to see where the Story stands.
2. Start a session, as in [Starting a session](#start).
3. In the agent, enter the command of the stage to continue, naming the Story. For example:

   ```agent
   /rdd-tasks Story knowledge/ongoing/v1/stories/004-export-to-csv/
   ```

The agent continues from the recorded state. If you are not sure which command comes next, ask the agent to read the hub and tell you. During Implement, it continues from the first unfinished checkpoint; see [Resuming](/docs/story-lifecycle/implement/#resume). A stop after two failed attempts at the same check is not reset by a new session, a new invocation or another agent.

The agent is also to read the command again when a session was resumed or its context was shortened, for example after Claude Code's `/compact`. If it does not, enter the command of the stage again.

## Permissions {#permissions}

Started with `rdd agent`, Claude Code runs as a program you started, in your user account, in the project's root folder, with your environment unchanged. The Toolkit does not narrow or widen what it may do:

- `rdd agent` passes no flag that changes permissions or approvals, selects a model, sets a sandbox mode or supplies credentials, and sets no environment variable.
- A Studio that a [launcher](/docs/studio/#launcher) started finds the agents by the executable search path recorded when the launcher was made, with the same logins as in your terminal; variables you export only in interactive shell startup files are not passed on.
- A command sent from RDD Studio may add the model and the effort you choose, and a conversation identity (`--model`, `--effort`, `--session-id`, `--resume`). It never adds a permission, approval, sandbox or credential argument, and sets no environment variable for the agent beyond the terminal's own `TERM`, `COLORTERM` and, when needed, `LC_CTYPE`. See [What Studio passes](/docs/studio/terminals/#commands).
- Claude Code asks its own permission and trust questions. The Toolkit never answers or pre-answers them, never edits the agent's configuration files and never marks a folder as trusted.

The methodology adds rules for the agent on top of that. The constitution tells it never to infer authorization that was not given: not to spend money, disclose secrets, transfer personal data, or perform operations on external accounts, legal matters or infrastructure without authorization. No agent command commits, pushes or deploys on its own: that needs your explicit authorization, and some commands never do it. These are instructions to the agent; the Toolkit does not enforce them.

## What stays with you {#human}

The decisions reserved to the Product Owner are listed on [Roles and decisions](/docs/concepts/roles/#reserved). The most frequent are approving a stage's result at its gate, described in [Review and approve work](/docs/guides/review-and-approve/), and giving direction when the agent stops and asks.

The agent stops and asks, with the evidence and a recommendation, when it meets an ambiguity, a conflict, a change of product behavior or a decision that is yours; see [When an agent must stop and ask](/docs/concepts/roles/#escalation). At such a point, the methodology tells it to wait for your answer.

## When instructions do not load {#instructions}

`CLAUDE.md` holds four imports, one for each governing document; see [The `claude-code` integration](/docs/reference/agent-integrations/#claude-code). The Toolkit's checks with real Claude Code were made while `CLAUDE.md` imported `AGENTS.md` alone, in a single line. They found that loading depends on the environment: with the same Claude Code version and byte-identical project files, `AGENTS.md` was loaded in a project under the home folder but not in a temporary folder. The cause is not established. With the current four imports, loading has not been checked, and the Toolkit makes no claim that Claude Code loads the installed files in every folder, version or computer. It is accepted as a known limitation of the Toolkit: nothing was corrected.

If the agent does not seem to follow the methodology:

1. Open `CLAUDE.md` in the project folder and check that it still holds the four imports. `rdd validate` raises no finding when `CLAUDE.md` is edited, because it is a template: it only counts edited templates.
2. Check whether Claude Code has loaded the documents. Where loading works, Claude Code's `/memory` command lists `AGENTS.md` as imported.
3. If they are not loaded, see [Troubleshooting](/docs/reference/troubleshooting/#instructions).

Two further settings of Claude Code affect what it loads: a `CLAUDE.md` in your home folder's `.claude/` is loaded in every project, and a personal skill with the same name as an agent command takes precedence over the project's. See [Known limitations](/docs/reference/agent-integrations/#limitations).

## Next steps {#next}

- [Review and approve work](/docs/guides/review-and-approve/): what to check at each gate and how to decide.
- [Your first Story](/docs/getting-started/first-story/): one small feature from a request to a closed Story.
- [Run work in parallel](/docs/guides/parallel-work/): several Stories, agents or people at once.
- [Fix a bug](/docs/guides/fix-a-bug/): the shorter path for a defect.
- [Agent commands](/docs/reference/skills/): every `/rdd-*` command and its arguments.
