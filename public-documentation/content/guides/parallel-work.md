RDD allows several Stories and several versions to be in progress at the same time, worked on by several agents or several people. This guide describes how work stays separate: which session works on what, when separate Git worktrees are required, how identifiers are allocated when people work from separate copies of the repository, and how Stories that depend on each other are handled. What it says the agent does is what the methodology instructs it to do.

## Before you begin {#before}

- **A project under Git**, if more than one agent or person will change it. The Toolkit creates no branches, worktrees or commits; you make them with your own Git tools.
- **For work shared by several people:** an agreed shared Git branch, and one person designated as the [Orchestrator](/docs/concepts/roles/#orchestrator).

## Several Stories at once {#stories}

Any number of Stories can be in progress at the same time. Each agent session works on one Story at a time: the one you name, or the one the session is already working on.

1. Start a separate agent session for each Story you want to work on at the same time, as described in [Work with an AI agent](/docs/guides/ai-agents/#start).
2. In each session, name its Story in your first request, for example by its folder `knowledge/ongoing/v1/stories/004-export-to-csv/`.
3. If two sessions change code in the same local repository at the same time, give each its own worktree and development branch first. Sessions that only prepare documents can share a folder; see [Several agents in one repository](#worktrees).

Under the methodology:

- **Starting or switching Stories changes nothing else.** Starting another Story does not pause or change an existing one. Pausing a Story is your decision, not a side effect.
- **Fundamental knowledge is shared.** No session owns or freezes it. A Story can meet changes that another Story's reconciliation made to Fundamental knowledge in the meantime.
- **Other people's changes are kept.** The methodology tells an agent to preserve changes that are not its own, including those of other agents or sessions.

## Several versions at once {#versions}

More than one version can be `In Development` at the same time, for example a hotfix version beside the development of the next one; see [Several versions at once](/docs/concepts/versions/#concurrent).

1. Name the version in your request when you start new work, for example "in v1.1".
2. Answer the agent's question when it asks which version you mean.

A version is never chosen by its number. Without a name, new work goes into the only version `In Development`; if several are, the agent asks. Registering a hotfix version is described in [Register and release versions](/docs/guides/versions/#hotfix). Renaming a version that is in development, with `/rdd-rename-version` ([**Available with limitations**](/docs/reference/platforms/#rename-version)), changes the paths of its Stories, so people working in other copies, branches or agent sessions have to catch up; see [Rename a version in development](/docs/guides/versions/#rename). With several versions in development, name the one to rename.

## Several agents in one repository {#worktrees}

The methodology's rules for separating the working folders of builders, the agents or people that change code:

| Situation | What is required |
|---|---|
| One agent at a time | The existing working folder and branch. Git worktrees are not required |
| Several agents one after another | The same working folder and branch can be reused |
| Several builders at the same time, on separate computers or in separate clones of the repository | A separate development branch for each. Additional worktrees are not required |
| Several builders at the same time, changing the same local repository | A separate Git worktree and a separate development branch for each |
| Sessions that only prepare documents of different Stories, also beside the one session that is changing code | One shared working folder, under the conditions below |
| An agent that only reads | No separate worktree, as long as what it reads does not change during its work |

**Sharing a folder for documents.** Since methodology 3.1.0, sessions that only prepare documents, such as specifications and plans, may work in one folder:

- Each writes only in its own Story's folder.
- Shared files, new numbers and commits go through one coordinating session, which registers the Stories first.
- The one session that is changing code also writes the files its commands require, such as test results or Fundamental knowledge.
- A Sandbox prototype is code and is not covered.

If the required separation cannot be set up, the work proceeds one builder after another.

```visual
id: VA-09
kind: diagram
purpose: Show when separate worktrees are required
shows: Three cases side by side: one agent in the working folder; agents one after another in the same folder and branch; agents at the same time in one local repository, each in its own worktree on its own branch
caption: When separate worktrees are required.
alt: Three cases with their required isolation.
```

To run two agents at the same time in one local repository:

1. In the original working folder, switch to a development branch of its own for the first agent, with your Git tools. That folder serves as the first agent's worktree.
2. Create a second Git worktree, on a new development branch, with your Git tools.
3. Start an agent session in that worktree's folder, beside the one in the original folder.
4. Work on a different Story in each worktree.
5. Integrate the branches when the work is ready, under your project's usual rules for integration.

Each agent changes its own worktree on its own development branch, as the methodology requires, and the work of the two comes together when you integrate the branches.

## Several people {#distributed}

When several people work on the project from separate computers or clones, one of them is the Orchestrator. The Orchestrator serializes allocation against the agreed shared branch, so that two people never take the same number:

- **Stories.** Only the Orchestrator allocates new Story numbers, with `/rdd-register-story` or `/rdd-specify`. Each reservation is published to the shared branch before it is handed to someone else.
- **Versions.** Registering a version is serialized by the Orchestrator, and recording a release is coordinated with the Orchestrator, against the shared branch. Renaming a version in development is coordinated in the same way.
- **Issues and Release Blockers.** New identifiers come from the Orchestrator, not from a participant's own copy of the registries.

To hand a Story to another person:

1. As the Orchestrator, bring your copy up to date with the shared branch.
2. In the agent, reserve the Story. Replace `<title>` with a short title for it:

   ```agent
   /rdd-register-story <title>
   ```

3. Commit the reservation.
4. Push the commit to the shared branch.
5. Tell the other person the Story's folder.
6. The other person pulls the shared branch.
7. In their agent, the other person specifies the reserved Story with `/rdd-specify --story`, followed by the Story and the requirements. See [Agent commands](/docs/reference/skills/#rdd-specify).

The agent does not pull, merge, commit or push for the reservation; steps 1, 3 and 4 are yours. If it cannot establish that your copy is current or that you may allocate, it stops and asks. On a solo project you are both roles, and no separate Orchestrator is needed.

## Dependencies between Stories {#dependencies}

Among the parts of a [Superstory](#superstories), a part waits for the parts it depends on. For other Stories the methodology has no mechanism that orders or blocks one behind another. Such a dependency is recorded and handled through the existing documents:

- **In the specification.** Section 11 of `01-spec.md`, Dependencies, lists known dependencies on existing functionality, Stories in progress or Fundamental knowledge.
- **In the plan.** The plan's risks name dependencies and unresolved decisions.
- **Through Fundamental knowledge.** What one Story establishes reaches others when it is reconciled into Fundamental knowledge. A Story that is planned before another is reconciled works from the Fundamental knowledge of that moment.

When one Story needs another's result, the order is yours to set: for example, finish and reconcile the first Story before you approve the second one's plan. Within one Story, the order of slices is declared in `03-tasks.md`; see [Tasks](/docs/story-lifecycle/tasks/#structure).

## Superstories {#superstories}

Superstories are **Available with limitations**: they were tested with Claude Code only. See [Platforms and limitations](/docs/reference/platforms/#superstories). They need a project on methodology 3.1.0 or later; an existing project gets them with [`rdd update`](/docs/guides/updating/). How RDD Studio shows them is on [Superstories in the Ongoing city](/docs/studio/visual-world/#superstories).

A Superstory groups related Stories under one goal. It is a folder in a version's `stories/`, numbered like a Story, whose only own file is its hub. The hub holds the goal, the shared decisions, the list of parts with their order, dependencies and status, and a short current state. Its parts are ordinary, complete Stories one level deeper, at `stories/<NNN>-<superstory>/<NNN>-<story-name>/`; a Superstory is never a part, and nesting is one level only.

- **One implementation at a time.** Among the parts of an unclosed Superstory and the fixes its hub lists, only one is implemented at a time. Their documents can be prepared in parallel. A part waits for the parts and fixes it depends on.
- **You decide.** Each part needs your approval; an agent's suggestion stays `Proposed`. Only you pause, remove or restore a part. A paused part has the status `Paused`, with the date, the reason and what it waits for, until it is resumed, completed or removed.
- **Separate sessions.** After you approve the parts, an agent that can start separate sessions asks once whether it may start one for each part and only coordinate, and says what it recommends. The sessions work in the same working folder, without separate worktrees or branches, and only one of them changes code at a time. If the agent's environment forces separate copies, the same question covers switching that off for these sessions only. Every approval stays with you. The permission also covers archiving, since methodology 3.1.1: when a part is finished, its session has ended its turn, nothing in it waits for you and all its work is in the folder, the coordinating agent archives the session it started for it. It never archives a session that it did not start, and never deletes one; if it cannot archive, it names the finished sessions to you. Your answer is recorded under `Shared Decisions` and not asked again; without this possibility or your permission, the parts are worked on one after another.
- **Closure.** A Superstory is closed while every part is `Completed` or `Removed` and at least one is `Completed`. The version's Stories table has one row for it and none for its parts.
- **Commands.** `/rdd-superstory` creates and changes a Superstory and, asked to continue one, states where it stands; `/rdd-sync-superstory` refreshes its hub from its parts. Every stage command works on a part as on a Story, and stops when given the Superstory itself.

Superstories were verified with Claude Code only, in prepared sessions and on one small real project. They were not verified with OpenAI Codex, and have not been tried on a large project. Separate sessions were tried once, with Claude Code: the agent asked for permission as described, recorded the answer and started two sessions, which worked at the same time in the same folder. Each drafted the specification of its own part, changed no code and stopped with open questions, which the agent brought back. Later stages were not tried this way, and archiving has not been tried. Claude Code starts such sessions only in a folder that you have marked as trusted; until then the agent says that they could not start.

## Git remains yours {#git}

- **Integration is human.** Git operations and the integration of product changes stay under human control. No agent command commits, pushes or merges on its own; recording a release does not either.
- **Merges change no Story.** Pulling or merging does not change any session's Story or any Story's status. Concurrent work never authorizes overwriting another participant's changes.
- **Test results merge by rule.** Conflicts in `tests/status/TEST-STATUS.md` are resolved by keeping the later actual run of each test; see [Recording results](/docs/guides/testing/#status).

## Next steps {#next}

- [Roles and decisions](/docs/concepts/roles/#orchestrator): the Orchestrator's role.
- [Versions and releases](/docs/concepts/versions/): how versions relate.
- [Register and release versions](/docs/guides/versions/): registering a hotfix version.
- [Work with an AI agent](/docs/guides/ai-agents/): sessions and resuming.
- [Agent commands](/docs/reference/skills/#rdd-register-story): reserving a Story.
