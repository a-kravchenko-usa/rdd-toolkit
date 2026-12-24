Sandbox is the optional third stage of a Story. The agent builds an interactive prototype in a separate part of the project, so that you can try an unfamiliar screen, interaction or technical approach before production code is written. Its decisions are recorded in `02b-sandbox-notes.md`, and the stage ends when you approve the prototype or decide to skip it. What this page says the agent does is what the methodology instructs it to do.

## When to use it {#when}

Sandbox is for questions that are easier to answer by trying than by reading: a screen or an interaction the project has not used before, or a technical approach whose feasibility is uncertain. With the prototype in front of you, you judge its interaction, usability, performance or feasibility. The plan states whether it recommends Sandbox and why; see [Recommending Sandbox](/docs/story-lifecycle/plan/#sandbox-recommendation).

Sandbox starts only from a specification and a plan that you approved explicitly. In the agent, enter:

```agent
/rdd-sandbox
```

## The Sandbox root {#root}

Prototypes are built only inside the project's **isolated Sandbox root**: a folder that the project defines in its governing knowledge for this purpose. Each Story's prototype, called its case, sits in `<version>/<NNN>-<story-name>/` under that folder, so that it can be found again. If the project has not defined a Sandbox root, the agent asks you to approve one before it creates any prototype; see [What to fill in after initialization](/docs/concepts/governing-documents/#fill-in).

A part of a [Superstory](/docs/guides/parallel-work/#superstories), which is **In development** and in no released version yet, has its case one level deeper, at `<version>/<NNN>-<superstory>/<NNN>-<story-name>/`.

Under the methodology, Sandbox stays inside these boundaries:

- Code changes are limited to the Sandbox root. Production applications, core packages, backend endpoints, migrations and automated test suites are not changed.
- The prototype keeps its state in memory with realistic but fictional data. It does not connect to real databases, authentication or network storage.
- Document changes are limited to the Story's hub and its Sandbox notes, and new Issues where needed. Fundamental knowledge, the specification and the plan are not rewritten.
- The prototype is a sketch, not production code, and not proof that the acceptance criteria pass.

## Variants and review {#variants}

For an interaction pattern that is new to the project, the agent provides two or three distinct variants of the layout or interaction, with a simple switcher between them, so that you can compare them and combine ideas. For an established pattern it does not create variants that are not needed. In methodology 3.1.0, which is **In development** and in no released version yet, one finished variant is enough for a new pattern too: the agent provides two or three only when you ask for them or the choice is really open.

The agent presents where to open the prototype, the reasoning behind the layout, the interaction flow and the variants, and asks you targeted questions. Your feedback refines the same case: invoking `/rdd-sandbox` again continues the existing prototype instead of creating another.

When the prototype is ready for review, Sandbox is `Awaiting Approval`. If you ask for changes, it returns to `In Progress`. It is not `Completed` merely because the prototype exists.

Approving a prototype is not the same as approving a change to the requirements or the plan. The agent names any effect of the prototype on requirements, acceptance criteria, test scenarios or dependencies, so that you can decide those separately. How to review a prototype is described in [Review and approve work](/docs/guides/review-and-approve/#review-sandbox).

## `02b-sandbox-notes.md` {#notes}

The Sandbox notes record the decisions you approved: layout choices, component behavior, the selected variants, and the location of the case. They are the visual reference that Plan, Tasks and Implement use. Decisions about the project's own rules, with their evidence, are recorded there too, and so is each iteration after implementation has begun.

The Story's hub stays concise: the stage state, the relevant tags, a short history of decisions and the reference to the case, not the full notes.

## Skipping Sandbox {#skip}

Sandbox is optional. When you tell the agent that a Story does not need a prototype, the agent records `Skipped` as the Sandbox state in the hub, and no prototype is created. You can say so during Plan or in the Sandbox stage: the agent you tell records it, so you do not need to run `/rdd-sandbox` only to skip it. `Skipped` is a state only Sandbox can have.

Skipping is your explicit decision: the methodology does not let an agent assume it. Before Tasks, the Sandbox outcome must be recorded, and Tasks and Implement start only when Sandbox is `Completed` or `Skipped`.

## Returning to Plan {#plan-loop}

A prototype can show that the plan, or even a requirement, should change. In that case, under the methodology, the agent:

1. records which requirements or parts of the plan are affected;
2. leaves Sandbox open, not `Completed`, and records in the hub that a refinement is pending;
3. stops and asks you to invoke `/rdd-plan`.

Plan then revises the plan, and corrects the specification only with your explicit approval; see [Revising a plan](/docs/story-lifecycle/plan/#revisions). After you approve the revised plan, `/rdd-sandbox` continues with the same case. The loop repeats until the prototype and the latest approved plan agree. Then Sandbox is marked `Completed`, with your approval and the case's location recorded in the hub, and the next stage is [Tasks](/docs/story-lifecycle/tasks/).

Throughout the loop the Story keeps its identity: `/rdd-specify` is not run, and no new Story is created. The agent does not start `/rdd-plan` or `/rdd-tasks` by itself; it tells you which step comes next.

```visual
id: VA-07
kind: diagram
purpose: Show the two loops within one Story
shows: Plan and Sandbox alternating until they agree; and, after implementation has begun, a return from Implement to Sandbox, then Tasks, then Implement, opened only by the Product Owner's authorization
caption: Loops within one Story.
alt: Arrows between Plan and Sandbox, and from Implement back to Sandbox, Tasks and Implement, marked "Product Owner authorization".
```

## Iterating after implementation has begun {#implementation-iteration}

Once Implement has started, you can still return to Sandbox to refine the solution, and add or revise tasks. This is an **implementation iteration**, and only your explicit authorization opens it: the methodology does not let an agent decide it. If the agent finds during Implement that a refinement is needed, it stops and asks you to authorize one.

An iteration works within the same Story:

- **It is recorded.** Your authorization, quoted, with the reason, the date and the slices expected to be affected, is recorded as a numbered iteration in `02b-sandbox-notes.md` and referenced in the hub.
- **Completed work is kept.** Completed slices stay checked, and the implementation, verification evidence, review decisions and earlier iterations are preserved. While the prototype is refined, the hub shows Sandbox and Tasks `In Progress`, and Implement `In Progress`, paused.
- **Plan is involved when needed.** If the iteration's decisions change requirements or the plan, the loop with Plan above applies.
- **Tasks are revised selectively.** Once the iteration's Sandbox is `Completed`, `/rdd-tasks` adds parent slices, whose numbers continue the existing ones, and revises only the slices the iteration affects. Completed slices that are not affected are neither reopened nor reset. A completed slice that is affected is reopened or followed by a rework slice, as you approve. Coverage of requirements, criteria and scenarios is checked again, and you approve the revised tasks.
- **Affected work is verified again.** `/rdd-implement` runs the added or revised slices. Completed work the iteration affects is verified again at its parent-slice gate; earlier passing results are not reused after a relevant change. Earlier [Full Tests](/docs/guides/testing/#full-tests) results are stale too, so Full Tests runs once more when all slices are complete again.

The hub shows these states during an iteration. Preparing the tasks does not begin while Sandbox is `In Progress`, although Tasks already reads `In Progress`.

| Event | Sandbox | Tasks | Implement |
|---|---|---|---|
| You authorize the iteration | `In Progress` | `In Progress` | `In Progress` (paused) |
| You approve the revised Sandbox | `Completed` | `In Progress` | `In Progress` (paused) |
| The revised tasks are presented | `Completed` | `Awaiting Approval` | `In Progress` (paused) |
| You approve the revised tasks | `Completed` | `Completed` | `In Progress` (may resume) |

In methodology 3.1.0, which is **In development** and in no released version yet, the table also names the moment before your approval: when the revised prototype is ready for review, Sandbox reads `Awaiting Approval`. It is `Completed` once you approved it and it is in line with the approved plan.

The iteration ends when Sandbox, Tasks and Implement are `Completed` again. Another iteration needs a new authorization. [Reconcile](/docs/story-lifecycle/reconcile/) starts only when no iteration is open.
