As the Product Owner, you read what an agent prepared and decide on it. This guide describes what you approve at each gate, what to check before you do, how to approve or ask for changes, and where your decisions are recorded. The checklists are guidance written for this site; the rules they refer to are the methodology's.

## Before you begin {#before}

- **A stage waits for you.** The Story's hub shows the stage as `Awaiting Approval`. The states are explained in [Stage states](/docs/story-lifecycle/#states).
- **You can read the Story folder,** `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/`, in an editor of your choice.
- **An agent session for your answer.** You reply in the session in which the stage ran, or in a new one in which you name the Story; see [Work with an AI agent](/docs/guides/ai-agents/#session-context).

## What you are approving at each gate {#gates}

Each gate approves one document or result, and only that. The gates themselves are described in [Approval gates](/docs/story-lifecycle/#approval-gates).

| Gate | What you approve | What your approval allows | What it does not approve |
|---|---|---|---|
| Specify | `01-spec.md`: what is built and why, its requirements (`FR-*`) and acceptance criteria (`AC-*`) | Plan can start | Any technical design |
| Plan | `02-plan.md`: how it is built, its verification layers and test scenarios (`SC-*`), and the Sandbox recommendation | Sandbox or Tasks can start | A correction to the approved specification, which is presented and approved separately |
| Sandbox, when performed | The prototype, whose decisions the agent then records in `02b-sandbox-notes.md` | Tasks can start, when the prototype agrees with the approved plan | A change to the requirements or the plan, which goes back to Plan |
| Tasks | `03-tasks.md`: the slices, their order and dependencies, their coverage and each parent slice's verification | Implement can start | That any slice is implemented; a full regression suite, or a verification of more than ten minutes, that the agent did not present to you separately |

Skipping Sandbox is a decision of its own: you tell the agent that the Story needs no prototype, and it records `Skipped`. During Implement there is no gate per slice, but findings and failures can need your decision; see [During implementation](#during-implement). Reconcile runs when you invoke it and needs no further approval unless you ask it to propose its changes first; see [Reconcile](/docs/story-lifecycle/reconcile/#propose).

## Reviewing a specification {#review-spec}

1. Open `01-spec.md` in the Story folder. Its sections are described in [The specification](/docs/story-lifecycle/specify/#spec).
2. Read it against the checklist below.
3. Answer each open question in the agent.
4. Approve it, or ask for changes.

Check that:

- **The problem and the goals** are the ones you want solved.
- **Scope and Out of Scope** are right: nothing you need is excluded, and nothing you did not ask for is included.
- **Each functional requirement** describes behavior you can recognize, without choosing a technology unless Fundamental knowledge already mandates it.
- **Each acceptance criterion** is something that can be checked objectively, and names the requirements it traces to. Every requirement is covered by at least one criterion; the agent checks this too.
- **The edge cases** include the failures and unusual inputs you care about.
- **Conflicts with Fundamental knowledge** that the agent highlighted are decided, not left open.
- **The relevant tags** in the hub name the knowledge the Story touches.
- **Dependencies** on existing functionality, other Stories in progress or Fundamental knowledge are listed; see [Dependencies between Stories](/docs/guides/parallel-work/#dependencies).

## Reviewing a plan {#review-plan}

1. Open `02-plan.md` in the Story folder.
2. Read the agent's summary of the plan.
3. Read the plan against the checklist below.
4. Decide on the Sandbox recommendation: prototype first, or skip Sandbox.
5. Approve it, or ask for changes.

Check that:

- **The changes stay within the approved specification.** The plan names the components, interfaces, data and dependencies it changes, and adds no requirement of its own.
- **The test layers match the kind of change.** The plan classifies the Story's surface area and assigns test layers and a scenario budget accordingly; see [Choosing test layers](/docs/story-lifecycle/plan/#test-pyramid).
- **Each scenario is a contract you can judge:** an exact precondition, the steps, and an observable pass or fail result. New or changed rules are tested both where they accept and where they refuse.
- **The risks and unresolved decisions** are ones you can accept or decide now.
- **A proposed correction to the specification,** if the plan contains one, is something you want. It changes `01-spec.md` only with your explicit approval, given separately from the plan's.
- **Show-Runners**, if your project has profiles that apply to a substantial scope: the agent presented their brief before planning.
- **Your project's own rules,** if it has any in `PRODUCT_METHODOLOGY.md`, are mapped to actions and checks.

## Reviewing a prototype {#review-sandbox}

1. Open the prototype at the location the agent gives, in the project's Sandbox folder.
2. Try the interaction. If the agent built variants, switch between them and compare.
3. Answer the agent's questions about the variants and the flow.
4. Read the effects the agent names on requirements, acceptance criteria, test scenarios or dependencies, and decide each of them separately.
5. Approve the prototype, or ask for changes. Invoking `/rdd-sandbox` again refines the same prototype.

If the prototype you approved needs a change to the requirements or the plan, the agent records what is affected and asks you to invoke `/rdd-plan`; Sandbox is not marked `Completed` until the plan agrees again. See [Returning to Plan](/docs/story-lifecycle/sandbox/#plan-loop).

## Reviewing tasks {#review-tasks}

1. Open `03-tasks.md` in the Story folder. Its structure is described in [Tasks](/docs/story-lifecycle/tasks/#declarations).
2. Read it against the checklist below.
3. Approve it, or ask for changes.

Check that:

- **The order makes sense:** each parent slice comes after the slices it depends on, and its dependencies are declared.
- **Each parent slice is something you could see working** on its own, end to end, rather than one technical layer.
- **The coverage is complete:** every requirement, acceptance criterion and test scenario is assigned to a slice. The agent checks this before presenting the list.
- **Each parent slice says how it is verified:** the narrowest checks that prove it, the scenario identifiers it makes testable and one estimate of the duration. A full regression suite, or a verification estimated to take more than ten minutes, is presented to you separately, with its reason and estimate; decide on it separately. The estimate for Full Tests, which follows the last slice, is stated once and needs no approval. See [Verification during a Story](/docs/guides/testing/#parent-slice).
- **Show-Runners are assigned** to each slice that users can see, when profiles apply, or `None` with a reason.

## During implementation {#during-implement}

Implement has no approval per slice, but it stops for your decision in these cases:

- **A finding needs a decision,** for example from an independent Show-Runner review. You can authorize a change within the approved scope, accept the existing behavior as [Known Behavior](/docs/concepts/issues-and-blockers/#known-behavior), drop the suggestion, or postpone the work. While your decision is pending, Implement is `Awaiting Approval` and the next slice does not start.
- **A check failed twice.** The agent stops and reports the failure, the evidence and its hypothesis; further attempts need your direction. See [When a check fails](/docs/story-lifecycle/implement/#circuit-breaker).
- **Broader or longer verification is needed.** Between parent slices, a full regression suite needs your approval before it runs, and so does verification of a slice that takes more than ten minutes in total. The agent states what would run, why, the estimate and a narrower alternative.
- **Full Tests shows a failure that the Story did not cause.** The agent records it and asks you what to do about it.
- **The work needs a material change** of scope, requirements or architecture. The agent stops and asks for your direction instead of changing approved documents.
- **A refinement is needed.** Only you can authorize a return to Sandbox after implementation has begun; see [Iterating after implementation has begun](/docs/story-lifecycle/sandbox/#implementation-iteration).

When every parent slice is complete, the agent runs [Full Tests](/docs/guides/testing/#full-tests) once, which needs no approval. When Full Tests has passed, was skipped for a documentation-only Story, or you have decided about what remains, the agent reports that the Story is ready for Reconcile. You decide when to invoke `/rdd-reconcile`; in its audit, deciding that a requirement is Deferred or Dropped is also yours.

## Approving {#approve}

1. Read the document and the agent's summary of it.
2. Tell the agent explicitly that you approve, and what. For example:

   ```text
   I approve the plan for Story 004-export-to-csv.
   ```

3. Check the hub: the stage now reads `Completed`.

What the methodology requires of an approval:

- **It is explicit.** A stage is not approved automatically, and a document that exists is never an approval. The agent records your approval in the hub and only then marks the stage `Completed`.
- **It covers what you reviewed.** An earlier approval does not cover revised content: a revised document needs your approval again.
- **It does not start the next stage.** The agent does not start the next stage by itself; the next command is yours to give.

Approval is usually given in words in the conversation with the agent, as in the example; the methodology requires that it be explicit, not that it take a particular form. The methodology defines no conditional approval. If you would approve only after a change, ask for the change first and approve the revised document.

## Asking for changes {#revise}

1. Tell the agent what to change: which requirement, scenario or slice, what is wrong with it, and what you want instead. For example:

   ```text
   Not yet. AC-002 should also cover an empty address: the CSV then contains an empty field, not the word "null". Please add an edge case for it, and keep FR-003 as it is.
   ```

2. Wait for the agent to revise the same document. The stage returns to `In Progress` and then to `Awaiting Approval`; no new Story is created.
3. Review the revised document, as for the first version.

Some changes take another route:

- **A change to an approved specification** is approved through Plan: the agent presents the correction, and changes `01-spec.md` only with your explicit approval. `/rdd-specify` is not run again. See [Revising a plan](/docs/story-lifecycle/plan/#revisions).
- **After implementation has begun,** the agent stops and asks for your direction before it revises an approved scope or invalidates work already done.
- **During a bug fix,** a correction that would change approved requirements stops the fix for your direction; see [Fix a bug](/docs/guides/fix-a-bug/#expected-behavior).

## Where decisions are recorded {#records}

| Decision | Where it is recorded |
|---|---|
| Approval of a stage, and its state | The Story's hub, in its Stages table (format: [Record formats](/docs/reference/records/#story-stages)) |
| Key decisions, and an approved correction to the specification | The Story's hub, as a summary of decisions |
| Approved prototype decisions; the authorization of a return to Sandbox after implementation has begun, quoted | `02b-sandbox-notes.md` |
| Decisions on findings during Implement, with their reasons | The Story, for example its implementation log |
| An acceptance as Known Behavior | The Story or other record where it was decided, linked from the Issue's row in `ISSUES.md` |

The hub stays short: it summarizes decisions and links to the documents that hold the detail.

## Next steps {#next}

- [The Story lifecycle](/docs/story-lifecycle/): the six stages and their gates.
- [Roles and decisions](/docs/concepts/roles/): every decision reserved to the Product Owner.
- [Issues and Release Blockers](/docs/concepts/issues-and-blockers/): Known Behavior and Release Blockers.
- [Fix a bug](/docs/guides/fix-a-bug/): deciding when a defect needs your direction.
- [Test and verify](/docs/guides/testing/): what verification the agent runs.
