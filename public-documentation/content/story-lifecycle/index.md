A Story is the unit in which RDD builds things: one feature or change, carried from an idea to verified code, with a folder of its own that records how it got there.

## When work is a Story {#when}

Ask what the work does to the product's expected behavior:

- If it **changes or extends** what the product should do, it is a Story.
- If it **restores** what the product was already meant to do, it is a bug fix, which has a [shorter path of its own](/docs/guides/fix-a-bug/).

A fix that turns out to need new behavior or a new architectural decision stops and comes back to you.

## The six stages {#stages}

![Six stages in order: Specify, Plan, Sandbox, Tasks, Implement, Reconcile. Sandbox is optional.](/media/docs/story-lifecycle.svg "A Story moves through six stages. Sandbox can be skipped.")

Each stage has its own agent command and its own result.

| Stage | Command | Question it answers | What it produces |
|---|---|---|---|
| [Specify](/docs/story-lifecycle/specify/) | `/rdd-specify` | What are we building, and why? | `01-spec.md` |
| [Plan](/docs/story-lifecycle/plan/) | `/rdd-plan` | How will it be built and verified? | `02-plan.md` |
| [Sandbox](/docs/story-lifecycle/sandbox/) *(optional)* | `/rdd-sandbox` | Does the idea hold up when you try it? | A prototype and `02b-sandbox-notes.md` |
| [Tasks](/docs/story-lifecycle/tasks/) | `/rdd-tasks` | In what order, in which slices? | `03-tasks.md` |
| [Implement](/docs/story-lifecycle/implement/) | `/rdd-implement` | Does each slice work? | Code and tests |
| [Reconcile](/docs/story-lifecycle/reconcile/) | `/rdd-reconcile` | What did we actually end up with? | `04-reconcile.md` and updated Fundamental knowledge |

## Stage states {#states}

The Story's hub records the state of each stage in a table. There are five states:

| State | What it records |
|---|---|
| `Not Started` | The stage has not begun |
| `In Progress` | The stage is being worked on, including after you asked for changes |
| `Awaiting Approval` | The stage's result waits for your explicit approval. During Implement, it means a finding waits for your decision |
| `Completed` | The stage is finished: approved, or for Implement, every parent slice is complete and [Full Tests](/docs/guides/testing/#full-tests) has passed, was skipped for a documentation-only Story, or left only failures that you have decided on. For Reconcile, it means the Story is closed |
| `Skipped` | Sandbox only: you decided that this Story needs no prototype |

**A Story is closed only when its Reconcile stage is `Completed`.** That a stage's document exists does not make the stage complete, and the version's summary table of Stories does not close a Story either.

A state may carry a note after it, such as `In Progress (2 of 5 parent slices complete; next action: slice 3)` during Implement. A state is what was recorded, not a verification that the work is right. The exact format of the table is on [Record formats](/docs/reference/records/#story-stages).

## Approval gates {#approval-gates}

The agent does not run from the idea to the end on its own. Under the methodology:

1. After **Specify**, it waits for you to approve the specification.
2. After **Plan**, it waits for you to approve the plan.
3. If **Sandbox** is performed, it waits for you to approve the prototype. If you decide to skip Sandbox, you say so, and the agent records `Skipped`.
4. After **Tasks**, it first checks that the slices cover every approved requirement, acceptance criterion and test scenario, then waits for you to approve the task list. Implement starts only with an approved specification, plan and task list, and Sandbox `Completed` or `Skipped`.
5. During **Implement**, each parent slice has to pass its planned verification before it is checked off. A check that fails twice stops the work and is reported to you, and a finding that needs a decision waits for yours. After the last slice, [Full Tests](/docs/guides/testing/#full-tests) runs the project's ordinary regression tests once, without asking for approval.
6. **Reconcile** runs when you invoke it and, when its checks pass, closes the Story. By default it needs no further approval; if you ask with `--propose`, it shows you its proposed changes first. Decisions reserved to you still wait for you.

Your approval is explicit, usually given in words in the conversation with the agent; the agent then records it in the Story's hub. A file that exists is never an approval. How to review each result and phrase a decision is described in [Review and approve work](/docs/guides/review-and-approve/#approve).

> [!TIP]
> A gate is where a disagreement costs least. Before Implement, changing a decision means changing a document; after it, it also means changing code and tests.

## Going back {#loops}

The stages are ordered, but two loops are built in:

- **Plan and Sandbox** can alternate. If a prototype shows that the plan is wrong, the plan is revised and approved again. See [Returning to Plan](/docs/story-lifecycle/sandbox/#plan-loop).
- **After implementation has begun**, you can authorize a return to Sandbox to refine the result, add or revise tasks, and implement them. Only you can open that loop; an agent does not decide it. See [Iterating after implementation has begun](/docs/story-lifecycle/sandbox/#implementation-iteration).

## What a Story leaves behind {#artifacts}

Everything about one Story sits in one folder, named with its number:

```text
knowledge/ongoing/v1/stories/004-export-to-csv/
├── 004-export-to-csv.md       the hub: name, relevant tags, stage states and key decisions
├── 01-spec.md                 what and why
├── 02-plan.md                 how, and how it is verified
├── 02b-sandbox-notes.md       only if Sandbox was performed
├── 03-tasks.md                the slices, checked off as they pass
├── 03-implementation-log.md   execution evidence, when it is kept in a file of its own
└── 04-reconcile.md            what was actually built
```

The folder's full path is the Story's identity. In the development state of the methodology, a Story can also be a part of a [Superstory](/docs/guides/parallel-work/#superstories), one level deeper; Superstories are **In development** and in no released version yet. A Sandbox prototype is not in this folder: it lives in the project's isolated Sandbox folder, which the hub and the Sandbox notes point to.

Months later, this folder answers why the feature is the way it is. What the product does *now* is answered by Fundamental knowledge, which Reconcile keeps current.

## Registering a Story ahead of time {#register}

`/rdd-specify` registers a new Story by itself, so registering first is optional. Under the methodology, `/rdd-register-story` reserves a Story's number and folder before anyone specifies it: it creates the hub with all six stages `Not Started`, an empty `01-spec.md` and a row in the version's Stories table, and does no research. It is meant for distributed development, where Stories are allocated by one person and handed out. The reserved Story is specified later with `/rdd-specify --story`. See [Agent commands](/docs/reference/skills/#rdd-register-story).
