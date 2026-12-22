Plan is the second stage of a Story. It designs how the approved specification will be built and how the result will be verified, and writes both into `02-plan.md`. The test scenarios are fixed here, before any code exists. The stage ends when you approve the plan. What this page says the agent does is what the methodology instructs it to do.

## What Plan decides {#purpose}

Plan answers *how*: where the change fits in the existing code, what changes in each part, and which checks will prove that it works. It starts only from a specification you approved explicitly; a specification file that exists is not an approval.

In the agent, enter:

```agent
/rdd-plan
```

The agent works on the Story you name in your message, or the one this session is already working on. You can add tags, as for [Specify](/docs/story-lifecycle/specify/#start).

Under the methodology, the agent reads the specification, the relevant Fundamental knowledge, the project's testing methodology and the recorded results of existing tests, and inspects the affected code selectively. When the project has Show-Runners and the work is substantial, it presents their brief before planning; see [Show-Runners](/docs/concepts/roles/#show-runners). When it finds a critical ambiguity or a conflict, it stops and asks you.

Plan does not change application code, configuration or Fundamental knowledge; it plans those changes for later stages. It does not add requirements that the approved specification does not contain.

## Plan contents {#contents}

`02-plan.md` contains the sections that are relevant to the feature:

| Section | What it holds |
|---|---|
| Architectural and domain changes | Module boundaries, domain logic, validation, and the project's existing conventions |
| Database and persistence changes | Schemas, migrations, storage and synchronization, where applicable |
| API and backend changes | Interfaces, contracts, payloads, validation and authorization, where applicable |
| User interface changes | Affected screens, state, interaction and recovery behavior, where applicable |
| Cross-cutting requirements | The constitution's obligations that apply and how they are met; the data affected and any project-defined classification, or `none`; the registries affected; the project's own rules that apply. Obligations that do not apply are named as such |
| Test scenarios | The verification layers and the `SC-*` scenarios. This section is mandatory |
| Risks and mitigations | Technical edge cases, performance, dependencies and unresolved decisions, and whether Sandbox is recommended |

Every functional requirement and acceptance criterion of the specification is mapped to the verification that will prove it: a unit, component, integration or guard test where an end-to-end scenario is not appropriate. The plan gives Tasks enough information to assign every scenario to a slice. Verification is mapped to the affected surface, and slice checks are kept apart from Full Tests and from commit, push and release checks; see [Verification during a Story](/docs/guides/testing/#parent-slice).

## Choosing test layers {#test-pyramid}

Before any test is designed, the testing methodology's Test Pyramid Gate classifies the Story's surface area. The class decides which kinds of test are required, and how many end-to-end scenarios are allowed. End-to-end here includes simulator and browser scenarios.

| Surface area | Examples | Required test layers | End-to-end scenarios |
|---|---|---|---|
| Pure engine, domain or backend utility | Domain calculations, data transformations, validation, interfaces without a user interface change | Typecheck, unit tests, integration or guard tests | None |
| User interface component or isolated visual polish | Button styling, a layout adjustment with no change to a multi-screen journey | Typecheck, unit tests, component tests | 0 or 1, only if the interaction flow changed |
| User-facing feature or multi-step flow | A new user workflow, synchronization behavior, a multi-step configuration | Typecheck, unit tests, component tests, applicable end-to-end flows | 3 to 6 deterministic scenarios |

A check or layer of this table that your project's stack does not have, such as a typecheck or component tests, is not required and blocks no stage; changed behavior is still tested. See [Before you begin](/docs/guides/testing/#before).

Whatever the class, every new or changed behavioral rule is tested for the conditions it accepts and those it rejects, where they apply, at the appropriate layer and within the budget. Every new ordinary automated test has to be found by its test runner, so that it takes part in the project's gates.

## Test scenarios {#scenarios}

For a user-facing feature, the testing methodology requires 3 to 6 scenarios for the whole Story, not per slice: not only one happy path, and not more than six. They are spread over four kinds:

| Kind | How many | What it covers |
|---|---|---|
| Happy Path | 1 or 2 | A complete journey from the entry point to a verifiable result |
| Edge Case | 1 or 2 | Domain rules, state transitions or recovery, such as undoing an action |
| Offline | 1, required when the feature touches mobile or persistence | An explicit interruption of connectivity or execution, then resuming and checking the required state |
| Guard | 1 | Invalid input or a blocked state, handled gracefully, without crashing |

A scenario is a **behavioral contract**, not a test script: at planning time the code it tests may not exist. Each one has a stable identifier, a title and its kind, then the surface it runs on, its exact starting state, the user's steps and the observable result that decides pass or fail. For example:

```md
### SC-001: Export the orders shown [Happy Path]
- **Target Surface:** The order list page of the web application
- **Precondition:** A signed-in user on the order list, with three orders shown and no filter applied.
- **Steps:**
  1. Open the export menu.
  2. Choose "Export as CSV".
  3. Open the downloaded file.
- **Expected Result (Pass/Fail Oracle):** The file contains one header line and three data lines, one for each order shown, in the order shown on the page.
```

Identifiers are local to the Story: `SC-001`, `SC-002` and so on. They are kept when the plan is revised; a new scenario gets a new identifier, and a retired identifier is not reused. Tasks, Implement and Reconcile use them to trace each scenario to its evidence. During [Implement](/docs/story-lifecycle/implement/#verification), the scenarios are translated into deterministic test files and run.

## Recommending Sandbox {#sandbox-recommendation}

Among its risks, the plan states whether a [Sandbox](/docs/story-lifecycle/sandbox/) prototype is recommended and why, for example for a screen or an interaction the project has not used before. The decision is yours. Before Tasks can start, the Sandbox outcome has to be recorded: either a prototype you approved, or `Skipped` because you said so. If you skip Sandbox during Plan, the agent records it then, and Tasks can follow once you approve the plan, without a `/rdd-sandbox` command. The methodology does not let an agent assume that Sandbox was skipped.

## Revising a plan {#revisions}

The agent determines from the Story's records which situation it is in:

- **Initial planning:** there is no plan yet.
- **Revision before approval:** you asked for changes to a plan you have not approved. Plan returns to `In Progress`, the same `02-plan.md` is revised, and the plan returns to `Awaiting Approval`.
- **Refinement after Sandbox:** an approved prototype calls for changes to an approved plan. The plan is revised in place. Decisions and scenario identifiers that are not affected are kept, and material changes and their reasons are recorded in the hub.

An earlier approval does not cover revised content: a revised plan needs your approval again. After a refinement, the affected Sandbox validation is reset to `Not Started`, or to `In Progress` within an [implementation iteration](/docs/story-lifecycle/sandbox/#implementation-iteration), so that it is repeated, and documents that are now out of date cannot be used by Tasks. If implementation has already started, the agent stops and asks for your direction before revising the approved scope or invalidating work already done.

**Corrections to an approved specification** are handled here too. If a Sandbox decision affects a functional requirement or an acceptance criterion, the agent presents the proposed correction to you. It changes `01-spec.md` only with your explicit approval, keeps the requirement identifiers, and records the approved correction in the hub. `/rdd-specify` is not run again, and no new Story is created. The same rule applies to any change to approved requirements found while planning: it is brought to you for approval, and an unapproved requirement is not used as input to the plan.

## The gate {#gate}

When the plan is ready, the agent sets Plan to `Awaiting Approval` and presents a summary: the plan, the verification layers and scenarios, the tags, the unresolved decisions and the Sandbox recommendation. Plan is not marked `Completed` because its file exists. After your explicit approval, the agent records it in the hub and marks Plan `Completed`.

Sandbox or Tasks starts only after this gate. The agent does not start either of them by itself: the next command is yours to give. How to review a plan is described in [Review and approve work](/docs/guides/review-and-approve/#review-plan).
