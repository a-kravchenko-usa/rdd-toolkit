Methodology 3.0.0 includes 14 agent commands, all beginning with `/rdd-`; two more, for [Superstories](#superstory-commands), are **In development** and in no released version yet. This page lists, for each one, what it is for, how to invoke it, what it needs and what it leaves behind. What each stage means is explained on its own page in [The Story lifecycle](/docs/story-lifecycle/).

## How agent commands work {#how}

An agent command is a Skill: a methodology file that tells the AI agent how to carry out one step. The [Claude Code integration](/docs/reference/agent-integrations/#claude-code) installs all 14 in the project, at `.claude/skills/<name>/SKILL.md`; the OpenAI Codex integration installs the same files at `.agents/skills/<name>/SKILL.md`, where they are invoked with `$` instead of `/`.

- **Where you enter them:** at the AI agent's prompt, for example in a Claude Code session started with `rdd agent claude-code`, not in a terminal shell. RDD Studio can also send them to the agent.
- **Arguments:** after the command name, in words. A few commands also take a flag, such as `--story` or `--propose`, and most accept tags such as `+product/import` (see [Common behaviors](#common)).
- **Values to replace** are shown in angle brackets, such as `<requirements>`. Replace the whole value, brackets included. The sentence before each command says what to put there.
- **Where the rules are.** In methodology 3.1.0, which is **In development** and in no released version yet, the detailed steps of a command are only in the command, no longer also in the RDD Core, and the agent is to read the command even when your request does not name it; see [What methodology 3.1.0 changes](/docs/guides/updating/#methodology-3-1).
- **Responses vary.** What the agent writes back differs between runs; the files and states each command leaves are what this page describes.

## Overview {#overview}

| Command | Lifecycle | What it does | Ends with |
|---|---|---|---|
| [`/rdd-register-story`](#rdd-register-story) | Story, optional registration | Reserves a Story number and folder before specification | A Story with all stages `Not Started` |
| [`/rdd-specify`](#rdd-specify) | Story, stage 1 | Writes the specification | Specify `Awaiting Approval` |
| [`/rdd-plan`](#rdd-plan) | Story, stage 2 | Writes the technical plan and test scenarios | Plan `Awaiting Approval` |
| [`/rdd-sandbox`](#rdd-sandbox) | Story, stage 3, optional | Builds a prototype in the project's Sandbox | Sandbox `Awaiting Approval`, or `Skipped` |
| [`/rdd-tasks`](#rdd-tasks) | Story, stage 4 | Splits the plan into vertical slices | Tasks `Awaiting Approval` |
| [`/rdd-implement`](#rdd-implement) | Story, stage 5 | Implements and verifies slices | Implement `Completed`, or `In Progress` with the next action |
| [`/rdd-reconcile`](#rdd-reconcile) | Story, stage 6 | Audits the result, updates Fundamental knowledge, closes the Story | Reconcile `Completed` |
| [`/rdd-fix`](#rdd-fix) | Bug Fix | Investigates, corrects and verifies a defect | A Direct Fix report, or a Documented Fix ready to reconcile |
| [`/rdd-reconcile-fix`](#rdd-reconcile-fix) | Bug Fix | Reconciles a Documented Fix and removes its workspace | The workspace removed |
| [`/rdd-register-version`](#rdd-register-version) | Versions | Registers a new version | A version `In Development` |
| [`/rdd-release-version`](#rdd-release-version) | Versions | Records a release that has already happened | The version `Released` |
| [`/rdd-rename-version`](#rdd-rename-version) | Versions, **Available with limitations** | Renames a version that is in development | The version under its new name |
| [`/rdd-reconcile-methodology`](#rdd-reconcile-methodology) | Product Methodology | Maintains the project's own rules | An updated `PRODUCT_METHODOLOGY.md` |
| [`/rdd-migrate`](#rdd-migrate) | Migration | Brings an existing project's accumulated knowledge into RDD | Story 000 closed on your approval |
| [`/rdd-superstory`](#superstory-commands) | Superstories, **In development** | Creates or changes a Superstory; asked to continue one, states where it stands | Not in a released version |
| [`/rdd-sync-superstory`](#superstory-commands) | Superstories, **In development** | Refreshes a Superstory's hub from its parts | Not in a released version |

## `/rdd-register-story` {#rdd-register-story}

Reserves a Story's number and folder before anyone writes its specification. It is optional: `/rdd-specify` registers a new Story by itself. It is useful when several people work in one repository and Stories are handed out ahead of time.

In the agent, enter the command followed by the Story's title. Replace `<title>` with a short title in words:

```agent
/rdd-register-story <title>
```

To register the Story in a particular version, add `for` and the version's name after the title, for example `for v2`.

| Item | Detail |
|---|---|
| Lifecycle | Story lifecycle, before Specify |
| Arguments | A title in words; optionally `for` and the name of a version that is `In Development` |
| Requires | A version `In Development`: the one you name, or the only one. If several are in development, the agent asks which; if none is, it asks you to register one |
| Result | A folder `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/` with its hub, all six stages `Not Started`, and an empty `01-spec.md`, plus a row in the version's Stories table. `<NNN>` is the highest existing number plus one, starting at `001` |
| Next | `/rdd-specify --story` with the identity it reports |

It does no research and writes no requirements. In distributed development only the Orchestrator, who coordinates the shared branch, registers Stories; see [Run work in parallel](/docs/guides/parallel-work/#distributed).

## `/rdd-specify` {#rdd-specify}

Turns a request into a specification: what is being built and why, with requirements, acceptance criteria and edge cases. It asks you about material ambiguities instead of guessing. See [Specify](/docs/story-lifecycle/specify/).

In the agent, enter the command followed by what you want, in words. Replace `<requirements>` with a description of the feature or change:

```agent
/rdd-specify <requirements>
```

For example:

```agent
/rdd-specify Add a "last updated" line to the project page
```

To specify a Story you registered earlier, replace `<story-identity>` with the identity that `/rdd-register-story` reported, and `<requirements>` as above:

```agent
/rdd-specify --story <story-identity> <requirements>
```

| Item | Detail |
|---|---|
| Lifecycle | Story lifecycle, stage 1 |
| Arguments | The request in words; optionally `--story` with a registered Story's identity; optionally tags |
| Requires | A version `In Development`. With `--story`, a Story whose Specify stage is `Not Started` or `In Progress`; in methodology 3.1.0, **In development**, also `Awaiting Approval` |
| Result | Without `--story`, a new Story is registered first, as `/rdd-register-story` does. Then `01-spec.md` and the hub's Specify stage `Awaiting Approval`. After your explicit approval, Specify is `Completed` |
| Next | `/rdd-plan`, once you have approved the specification |

## `/rdd-plan` {#rdd-plan}

Designs how the approved specification will be built and verified, including the deterministic test scenarios (`SC-*`). See [Plan](/docs/story-lifecycle/plan/).

In the agent, enter:

```agent
/rdd-plan
```

| Item | Detail |
|---|---|
| Lifecycle | Story lifecycle, stage 2 |
| Arguments | None; optionally tags |
| Requires | A specification you approved explicitly. A specification file that exists is not an approval |
| Result | `02-plan.md` and Plan `Awaiting Approval`; `Completed` after your explicit approval. Run again, it revises an unapproved plan, or refines an approved one after Sandbox |
| Next | `/rdd-sandbox`, or `/rdd-tasks` once Sandbox is recorded as `Completed` or `Skipped` |

## `/rdd-sandbox` {#rdd-sandbox}

Builds an interactive prototype so you can try a new screen or interaction before production code is written. It is optional. See [Sandbox](/docs/story-lifecycle/sandbox/).

In the agent, enter:

```agent
/rdd-sandbox
```

| Item | Detail |
|---|---|
| Lifecycle | Story lifecycle, stage 3, optional |
| Arguments | None; optionally tags |
| Requires | An approved specification and plan, and the project's isolated Sandbox folder. If the project has not defined one, the agent asks you to approve one first |
| Result | A prototype under the Sandbox folder, in `<version>/<NNN>-<story-name>/`, with two or three variants when an interaction is new (in methodology 3.1.0, **In development**, one unless you ask for more or the choice is really open); `02b-sandbox-notes.md`; Sandbox `Awaiting Approval`, then `Completed` after your approval. If your decisions change the plan, Sandbox stays open and the Story returns to `/rdd-plan` |
| Skipping | When you tell the agent that Sandbox is skipped, it records `Skipped` |
| Next | `/rdd-tasks` |

After implementation has begun, the Story returns to Sandbox only when you explicitly authorize it.

## `/rdd-tasks` {#rdd-tasks}

Splits the approved plan into thin vertical slices, each with its own verification. See [Tasks](/docs/story-lifecycle/tasks/).

In the agent, enter:

```agent
/rdd-tasks
```

| Item | Detail |
|---|---|
| Lifecycle | Story lifecycle, stage 4 |
| Arguments | None; optionally tags |
| Requires | An approved specification and plan, and Sandbox `Completed` or `Skipped` |
| Result | `03-tasks.md` with numbered parent slices and their sub-slices, each naming the narrowest checks that prove it and one time estimate, after a check that every requirement, acceptance criterion and test scenario is covered. The estimate for Full Tests is stated once, apart from the slices. Tasks is `Awaiting Approval`, then `Completed` after your approval. The slice format is on [Record formats](/docs/reference/records/#tasks) |
| Next | `/rdd-implement` |

## `/rdd-implement` {#rdd-implement}

Implements the approved slices one parent slice at a time, runs the verification planned for each, and records progress. See [Implement](/docs/story-lifecycle/implement/).

In the agent, enter the following to implement every remaining slice in order:

```agent
/rdd-implement
```

To implement one parent slice and stop, replace `<slice-id-or-name>` with its number or name as written in `03-tasks.md`, for example `2`:

```agent
/rdd-implement <slice-id-or-name>
```

| Item | Detail |
|---|---|
| Lifecycle | Story lifecycle, stage 5 |
| Arguments | None, or one parent slice; optionally tags |
| Requires | An approved specification, plan and tasks; Sandbox `Completed` or `Skipped`; every slice the selected one depends on already complete |
| Result | For each parent slice: the code, its planned verification, an independent Show-Runner review where profiles apply, and its checkbox checked. The hub shows progress, for example `In Progress (2 of 5 parent slices complete; next action: slice 3)`. After the last slice, Full Tests runs once, without asking: every ordinary regression test of the repository. Implement is `Completed` when Full Tests has passed, was skipped because the Story changes documentation only, or you have decided about what remains. See [Test and verify](/docs/guides/testing/) |
| Stops | When a check fails a second time, and when a change of scope, requirements or architecture would be needed. It also asks before a full regression run between slices, and before one slice's verification takes more than ten minutes. It reports and waits for you |
| Next | `/rdd-reconcile`, which it never starts by itself |

## `/rdd-reconcile` {#rdd-reconcile}

Compares what was built with what was approved, updates Fundamental knowledge to match verified reality, updates the version's records, and closes the Story. See [Reconcile](/docs/story-lifecycle/reconcile/).

In the agent, enter:

```agent
/rdd-reconcile
```

To review the proposed changes before anything is written, enter instead:

```agent
/rdd-reconcile --propose
```

An unambiguous request in your own words has the same effect.

| Item | Detail |
|---|---|
| Lifecycle | Story lifecycle, stage 6 |
| Arguments | None, or `--propose` or the same request in words; optionally tags |
| Requires | Implement `Completed`, its recorded verification with the Full Tests result, and no implementation iteration open |
| Result | `04-reconcile.md`, which classifies each requirement, criterion and scenario as Implemented, Changed, Partial, Deferred or Dropped; updated Fundamental knowledge and registries; `6. Reconcile` `Completed`, which is what closes the Story; the Story's row in the Version Control Hub `Completed` |
| Proposing first | Reads only, and presents every proposed change. It writes them only after your explicit approval |

## `/rdd-fix` {#rdd-fix}

Corrects a defect: behavior that no longer matches what was already established. It investigates, corrects and verifies. See [Fix a bug](/docs/guides/fix-a-bug/).

In the agent, enter the command followed by the defect. Replace `<defect>` with an Issue or Release Blocker identifier such as `Q-012`, a reference to existing documentation, or a description in words. You can attach screenshots or other evidence to the same message:

```agent
/rdd-fix <defect>
```

For example:

```agent
/rdd-fix The export button stays disabled after a file is selected
```

| Item | Detail |
|---|---|
| Lifecycle | Bug Fix |
| Arguments | A problem identifier, a reference or a description; optionally tags. A registered Issue is not required |
| Requires | Expected behavior that can be established from Fundamental knowledge, approved Story documents, recorded decisions, existing tests or your direction. If it cannot, or if the correction needs new behavior, the agent stops and asks you |
| Result | A **Direct Fix**: the correction and its verification, with no working documents. Or a **Documented Fix**, when the work is substantial: a workspace `knowledge/ongoing/<version>/fixes/<problem-id>-<short-name>/`, registering an `Open` Issue first if the defect has none, and a report that it is ready for `/rdd-reconcile-fix` |
| Stops | After two failed correction or verification attempts, and before correcting behavior recorded as Known Behavior without your approval |

## `/rdd-reconcile-fix` {#rdd-reconcile-fix}

Closes a Documented Fix: it keeps what has lasting value and removes the temporary workspace. You decide when it runs. A Direct Fix needs no reconciliation.

In the agent, enter the command followed by the problem's identifier. Replace `<problem-id>` with the Issue or Release Blocker identifier of the Documented Fix, as `/rdd-fix` reported it, for example `Q-012`:

```agent
/rdd-reconcile-fix <problem-id>
```

| Item | Detail |
|---|---|
| Lifecycle | Bug Fix |
| Arguments | One problem identifier |
| Requires | The fix's workspace, and the fix's own verification complete. Without a workspace it reports that there is nothing to reconcile |
| Result | Lasting knowledge moved into Fundamental knowledge, if there is any; problem records updated within the agent's authority; references to the workspace repaired; the workspace removed, and `fixes/` too when it becomes empty |
| Does not | Settle or withdraw a Release Blocker, accept Known Behavior, defer a problem or deploy anything |

## `/rdd-register-version` {#rdd-register-version}

Registers a version: a folder in `knowledge/ongoing/` with its hub, its two registries and an empty `stories/`. In a new, empty project, `rdd init` has already registered `v1`. See [Register and release versions](/docs/guides/versions/#further).

For the first version of a project that has none, replace `<new-version>` with the name you choose, such as `v1`:

```agent
/rdd-register-version Create <new-version>
```

For any further version, also replace `<base-version>` with the name of the existing version it builds on:

```agent
/rdd-register-version Create <new-version> based on <base-version>
```

| Item | Detail |
|---|---|
| Lifecycle | Versions |
| Arguments | The new version's name and, when any version exists, the base version |
| Requires | A name that does not exist yet. When versions exist, an explicit base version |
| Result | `knowledge/ongoing/<new-version>/` with its hub `In Development`, `ISSUES.md`, `RELEASE-BLOCKERS.md` and an empty `stories/`. From a base version, unresolved problems and applicable Known Behavior are carried over |
| Does not | Copy or move Stories or fix workspaces, or change any other version |

## `/rdd-release-version` {#rdd-release-version}

Records in the project's knowledge that a version was released, after you have released the product. It does not release, deploy or test anything. See [Register and release versions](/docs/guides/versions/#release).

In the agent, enter:

```agent
/rdd-release-version
```

You can name the released version, the destination version or a new version's name in the same message, in words. For example:

```agent
/rdd-release-version Record the release of v1
```

| Item | Detail |
|---|---|
| Lifecycle | Versions |
| Arguments | Optionally, in words: the released version, the destination, a new version's name |
| Requires | The version being released must be `In Development`: the one you name, or the only one. The destination is the only other version in development; if there is none, a new one is created, named with the next major number (`v1` becomes `v2`) unless you name it; if there are several, the agent asks |
| Your decisions | For each Story whose implementation has started but which is not closed: copy it to the destination or leave it |
| Result | Stories not yet implemented are moved to the destination, closed Stories stay; fix workspaces are moved; registries are carried over; the released version is `Released`, with its release date |

## `/rdd-rename-version` {#rdd-rename-version}

It is **Available with limitations**: part of the methodology since version 2.3.0, and tested with Claude Code only. See [Platforms and limitations](/docs/reference/platforms/#rename-version).

Renames a version that is `In Development`: its folder, its hub and its Sandbox case folder, and every link and path that points into it. The Stories, fix workspaces, Issues, Release Blockers, statuses, approvals and test evidence are kept as they were. Only the RDD version's name changes: no product version, package manifest, Git tag or release artifact is read or changed. See [Rename a version](/docs/guides/versions/#rename).

In the agent, enter the new name. If exactly one version is in development, that is all the command needs. Replace `<new-version>` with the name you choose:

```agent
/rdd-rename-version <new-version>
```

When several versions are in development, name the one to rename. Replace `<version>` with its current name:

```agent
/rdd-rename-version <version> to <new-version>
```

| Item | Detail |
|---|---|
| Lifecycle | Versions |
| Arguments | The new name and, when several versions are in development, the version to rename, written `<version> to <new-version>` |
| Requires | A version recorded `In Development`, and a new name that is not used yet by any entry of `knowledge/ongoing/` (letter case ignored) and is a safe folder name: no spaces, slashes, brackets, parentheses, `<`, `>`, `#`, `?` or `%`, not starting with a dot, and not a name RDD uses itself, such as `stories` |
| Refuses, and changes nothing | A missing new name; several versions in development and none named; no version in development; a version that does not exist or is `Released`; a name that is taken or not safe; a request it cannot read unambiguously; a Sandbox folder already in the way; a document it would have to repair but cannot read; a migration in progress |
| Result | The version folder and hub under the new name; links, link text that repeats the path, and paths written as code that point into the version repaired in the project's Markdown knowledge, including released versions and Fundamental knowledge; a `Formerly` line in the hub naming the old name and the date; the `Version` field of each of the version's Story hubs set to the new name |
| Does not | Change statuses, identifiers, approvals or evidence; rewrite names that appear only as words ("Story v3/002"), quoted output or look-alike text; touch product versions, manifests, tags, source files, tests or `tests/status/`; run Git |
| Afterwards | Its report lists what it repaired and what it deliberately left. Other working copies and branches, and agent sessions that use the old Story paths, have to catch up |

## `/rdd-reconcile-methodology` {#rdd-reconcile-methodology}

Maintains the project's own rules in `PRODUCT_METHODOLOGY.md`: it removes duplicates, checks them against the governing documents, and adds or revises rules you ask for. See [Add your own rules](/docs/guides/product-methodology/#reconcile-methodology).

In the agent, enter the following to review the document:

```agent
/rdd-reconcile-methodology
```

To add or change a rule, replace `<instructions>` with what the rule should require, in words:

```agent
/rdd-reconcile-methodology <instructions>
```

| Item | Detail |
|---|---|
| Lifecycle | Product Methodology, independent of Stories and versions |
| Arguments | None, or instructions in words |
| Requires | Your explicit approval before it adds a rule, removes one, changes a rule's meaning or activates one. An explicit instruction in the same message counts as that approval |
| Result | An updated `PRODUCT_METHODOLOGY.md`, and a report of changes and of decisions that are still yours |
| Does not | Change any other file |

## `/rdd-migrate` {#rdd-migrate}

Brings the accumulated knowledge of an existing project into RDD, as a special Story numbered 000. Legacy documentation is treated as evidence to verify, not as truth, and only verified knowledge and intent you confirm reach Fundamental knowledge. The steps, from preparing the project to closing the migration, are on [Migrate an existing project](/docs/getting-started/migration/).

In the agent, enter the following to start a migration or to continue one:

```agent
/rdd-migrate
```

| Item | Detail |
|---|---|
| Lifecycle | Migration, outside the Story lifecycle |
| Arguments | Optionally, in words: guidance and a version name |
| Requires | The four governing documents, the `knowledge/` folder and a version that is `In Development` |
| Your decisions | The Charter, the structure of Fundamental knowledge, each area before it is written, what happens to each old source, and closure |
| Refuses, and changes nothing | A missing prerequisite; a migration that is closed, or held by another session |
| Records | `knowledge/ongoing/<version>/stories/000-migration/`, one per project |
| Does not | Change application code, tests, configuration or build files; commit or push |

## Superstory commands {#superstory-commands}

**In development.** `/rdd-superstory` and `/rdd-sync-superstory` exist only in the development state of methodology 3.1.0 and are in no released version yet; the published Toolkit does not install them. In the same development state, RDD Studio can send both; see [Superstory actions](/docs/studio/terminals/#superstories). See [Platforms and limitations](/docs/reference/platforms/#in-development).

| Command | What it does |
|---|---|
| `/rdd-superstory` | Creates a Superstory on your approval, changes one (goal, shared decisions, order, dependencies, adding, approving, declining, removing, restoring or pausing a part, always on your approval) and, asked to continue one, states its goal, shared decisions, parts, what runs or is paused, what waits for you and the next action. It performs no stage of any Story |
| `/rdd-sync-superstory` | Refreshes the hub from its parts: each part's status, the closure and the version's row. It creates, approves, removes, pauses or resumes nothing, and a second run changes nothing |

What a Superstory is, and how its parts are worked on, is on [Superstories](/docs/guides/parallel-work/#superstories).

## Common behaviors {#common}

- **The Story.** The stage commands `/rdd-plan` to `/rdd-reconcile` work on an existing Story: the one you name in your message, or the one this session is already working on. It never picks the newest Story, and asks when the Story is unclear. A Story in a released version is not changed without your direction.
- **The version.** A version is the one you name, or the only one `In Development`. Versions are never chosen by their number; when several are in development, the agent asks.
- **Tags.** A tag such as `+product/import` names a file or folder under `knowledge/fundamental/` that the agent reads first. A tag that does not exist stops the command with `unknown tag: <tag>`, where `<tag>` is the tag you gave. When a tag and its parent are both given, the more specific one applies; conflicting tags make the agent ask. See [Fundamental and Ongoing knowledge](/docs/concepts/knowledge/#tags).
- **Approvals.** A stage that needs approval waits in `Awaiting Approval` until you approve it explicitly, usually in words in the conversation with the agent. A file that exists is never an approval. See [Review and approve work](/docs/guides/review-and-approve/#approve).
- **Records.** Every command except `/rdd-reconcile-methodology` writes machine-readable records, such as stage states. The methodology instructs it, at the end of a stage, to run `rdd validate` once when it is available, correct the formatting problems it reports in the records that stage wrote, and run it once more if it corrected anything. See [Record formats](/docs/reference/records/).
- **Git and delivery.** No agent command commits, pushes or deploys on its own: that needs your explicit authorization, and some commands never do it.
- **Stopping to ask.** An agent command stops and asks when a requirement is ambiguous, when sources conflict, and before any decision reserved to you. See [Roles and decisions](/docs/concepts/roles/#escalation).
