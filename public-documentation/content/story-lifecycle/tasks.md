Tasks is the fourth stage of a Story. It breaks the approved plan into thin vertical slices, each with the checks that prove it works, and writes them into `03-tasks.md`. The stage ends when you approve the task list. What this page says the agent does is what the methodology instructs it to do.

In the agent, enter:

```agent
/rdd-tasks
```

Tasks starts only from a specification and a plan you approved explicitly, with Sandbox `Completed` or `Skipped`. If a refinement is pending or a document is out of date, the agent stops and reports which earlier stage has to run first.

Under the methodology, Tasks does not change application code, Fundamental knowledge, or the approved specification, plan and Sandbox notes. If the plan lacks a decision that the breakdown needs, the agent asks you, or for a refinement of the plan, instead of inventing one.

## Vertical slices {#slices}

A **vertical slice** delivers a complete, demonstrable and verifiable piece of the feature, through every layer it needs. Its opposite is a horizontal slice, such as all database tables first and all screens afterwards. Horizontal slices are avoided, except where a purely foundational piece is strictly required first.

For example, for a CSV export, "Export the visible rows" is a vertical slice: it touches the table, the file and the download, and can be demonstrated. "Create the export service" is not.

Slices are ordered by what they need: each declares the slices it depends on.

## Parent slices and sub-slices {#structure}

The breakdown is a numbered list of **parent slices**: `1.`, `2.` and so on. A straightforward Story has a flat list. A complex parent slice is divided into numbered **sub-slices**, `1.1`, `1.2` and so on, which are steps of code done in order, not separate deliveries with their own checks.

`03-tasks.md` follows a fixed structure. For example, the first slice of an invented Story:

```md
# 004-export-to-csv — Tasks (Vertical Slices)

## Slice List
- [ ] **1. Export the visible rows**
  - **Scope:** Export menu on the order list; CSV file built from the rows shown; download.
  - **Dependencies:** None
  - **Requirements:** FR-001, AC-001
  - **Data & Classifications:** Order data already shown to the user; no project-defined classification applies (plan, cross-cutting requirements)
  - **Cross-Cutting:** N/A
  - [ ] **1.1 Build the file from the table**
  - [ ] **1.2 Offer the file for download**
  - **Verify (after full parent slice):** Typecheck of the web application; `csv-builder.test.ts`; `export-menu.test.ts`; SC-001; about 2 minutes
  - **Show-Runners (after tests pass):** None: the project has no Show-Runner profiles

## After All Slices
- **Full Tests:** about 6 minutes
```

The checkboxes record progress during Implement. A parent slice's box is checked only when the whole slice, including its verification, is complete, and a checked box means recorded as complete, not verified. The exact form that software reads is on [Record formats](/docs/reference/records/#tasks).

When the breakdown is revised, slices that are not affected keep their numbers. In an [implementation iteration](/docs/story-lifecycle/sandbox/#implementation-iteration), added parent slices continue the existing numbering.

## What each slice declares {#declarations}

Each parent slice states:

| Item | What it states |
|---|---|
| Scope | The files or modules affected and the behavior delivered, with references to approved Sandbox decisions where they apply |
| Dependencies | The parent slices it needs first, by number, or `None` |
| Requirements | The `FR-` and `AC-` identifiers it delivers and verifies |
| Data & Classifications | The data it affects and any project-defined classification, with a reference to the plan's reasoning, or `None` |
| Cross-Cutting | The cross-cutting obligations and the project's own rules that apply to it, and their deliverables, or `N/A` |
| Verify | The exact checks that run after the whole parent slice is implemented, with one duration estimate |
| Show-Runners | The Show-Runner profiles that review it, or `None` with the reason |

Each item refers to the specification and the plan rather than copying them. An obligation that applies to a slice is completed within that slice, not deferred silently. Where the project's own rules require work or checks, these are assigned to the responsible slice or checkpoint.

## Verification per parent slice {#verify}

Under the methodology, verification is attached to parent slices only, not to sub-slices:

- **Verify** names the narrowest exact checks that prove the slice, written so that they can be run as named, such as typecheck and unit, component, integration or guard tests, and the scenario identifiers from the plan that the slice makes testable, such as `SC-001`. The kinds of test follow the plan's [Test Pyramid Gate](/docs/story-lifecycle/plan/#test-pyramid). When a slice needs no scenario, it says `None` with the reason. Scenario steps are not repeated here, and no exploratory tests are added.
- **Show-Runners** names the profiles that review the slice. A review is required for every parent slice that users can see when a profile applies to it; `None` is allowed only when no profile applies, with the reason. You can ask for an additional review. See [Show-Runners](/docs/concepts/roles/#show-runners).

Verify also gives one duration estimate for the slice, and a reason when it runs a whole component's test suite. A full regression suite is not scheduled for a slice unless it is presented to you separately, with its reason and estimate, and so is slice verification of more than ten minutes: approving the task list otherwise authorizes neither. See [Verification during a Story](/docs/guides/testing/#parent-slice). [Full Tests](/docs/guides/testing/#full-tests), which follows the last slice, is not a slice check and needs no approval: the task list states its estimate once, separately, under `After All Slices`.

The checks and reviews of a slice run only after the full parent slice is implemented; see [Verification gate](/docs/story-lifecycle/implement/#verification).

## Coverage check {#coverage}

Before it asks for your approval, the agent checks that the slices cover all of the following:

- every functional requirement (`FR-`) and acceptance criterion (`AC-`), including those verified by tests other than end-to-end scenarios;
- every test scenario (`SC-`) the plan defines;
- the order of dependencies, the approved Sandbox decisions, and the obligations that belong in each slice;
- the work and checks that the project's own rules require.

Gaps are resolved before the task list is presented. After an implementation iteration changes the breakdown, the coverage is checked again. In the RDD Core, this coverage check is the gate condition for moving on to Implement, alongside your approval of the task list.

## The gate {#gate}

When the coverage is complete, the agent sets Tasks to `Awaiting Approval` and presents the slice order, the dependencies, the coverage and each parent slice's verification. You approve the task list explicitly, usually in words in the conversation with the agent, or ask for changes; a change returns Tasks to `In Progress`, and an earlier approval does not cover revised content. How to review a task list is described in [Review and approve work](/docs/guides/review-and-approve/#review-tasks).

After your approval, the agent records it in the hub and marks Tasks `Completed`. This means the breakdown is approved, not that any slice is implemented. The agent does not start Implement by itself, and `/rdd-implement` runs only from an approved task list.
