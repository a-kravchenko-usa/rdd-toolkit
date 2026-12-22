This tutorial takes one small feature through a complete Story, from the first request to a closed Story, with the optional Sandbox stage skipped. Following it requires an installed RDD Toolkit; see [Installation](/docs/getting-started/installation/).

What this page says the agent does is what the methodology instructs it to do. Everything the agent prints, and every file excerpt, is an illustrative example: an agent's responses vary between runs, and the files it writes in your project will be worded differently.

## What you will build {#goal}

The example is the invented garden website from [Start a new project](/docs/getting-started/new-project/). Each of its pages has a content file that records the date of the page's last update, but the pages do not show it. You will add a line below the text of the About page:

```text
Last updated: 14 December 2026
```

On the way you give one request, answer one question, approve three documents, skip the Sandbox stage, and read what the agent reports at the end of each stage. The Story can span several agent sessions: the methodology instructs the agent to read the Story's state from its files, not from an earlier conversation.

## Before you begin {#before}

- **An initialized project with a described identity.** Complete [Start a new project](/docs/getting-started/new-project/), including section 2 and section 6 of `AGENTS.md`, and keep Claude Code running in the project folder, started with `rdd agent claude-code`.
- **Code to change.** The example's website is in `site/`, with an About page, and its Fundamental knowledge has one document, `knowledge/fundamental/product/pages.md`, that describes the pages. The example also assumes that the project has a typecheck and tests. Where a project has none, the methodology does not require them first: the plan verifies the change in the simplest way the project's technology offers. In your own project, choose a change of a similar size.
- **Time to read.** You read a specification, a plan and a task list before any code is written, and the report at the end.

## 1. Specify {#specify}

1. In the agent, enter:

   ```agent
   /rdd-specify Add a "last updated" line below the text of the About page
   ```

   The agent registers a new Story in version `v1`: it allocates the number `001`, creates the folder `knowledge/ongoing/v1/stories/001-last-updated-line/` with its hub, and adds the Story to the Stories table of `v1.md`. It then reads the relevant Fundamental knowledge and code, writes `01-spec.md`, sets Specify to `Awaiting Approval` and reports. For example:

   ```text
   Story: knowledge/ongoing/v1/stories/001-last-updated-line/001-last-updated-line.md
   Specification: 01-spec.md (FR-001, AC-001, AC-002)
   Open question: how should the date be written, as 2026-12-14 or as 14 December 2026?
   Specify: Awaiting Approval
   ```

2. Open `01-spec.md` in the Story folder and read it. Check that the requirements describe what you want, and that each acceptance criterion is something you could check yourself. For example, an excerpt:

   ```md
   ## 6. Functional Requirements

   - **FR-001** The About page shows, below its text, the line "Last updated:" followed by the date of the page's last update recorded in its content file.

   ## 9. Acceptance Criteria

   | ID | Criterion | Traces to |
   |---|---|---|
   | AC-001 | With 2026-12-14 recorded as the About page's last update, the page shows "Last updated:" and that date below its text. | FR-001 |
   | AC-002 | When no date is recorded, the About page shows no "Last updated" line. | FR-001 |

   ## 12. Open Questions

   1. How should the date be written, as 2026-12-14 or as 14 December 2026?
   ```

3. Answer the open question in the agent. For example:

   ```text
   Write the date as day, month name and year, in English, for example 14 December 2026.
   ```

   The agent sets Specify back to `In Progress`, adds a requirement for the format to the same `01-spec.md`, for example `FR-002`, checks again that every requirement is covered by an acceptance criterion, and returns Specify to `Awaiting Approval`.

4. Read the changed requirements, then approve the specification in the agent. For example:

   ```text
   I approve the specification.
   ```

   The agent records your approval in the hub and marks Specify `Completed`. Until you approve, the stage stays `Awaiting Approval`: a specification file that exists is never an approval. See [The gate](/docs/story-lifecycle/specify/#gate).

## 2. Plan {#plan}

1. In the agent, enter:

   ```agent
   /rdd-plan
   ```

   The agent reads the approved specification, `knowledge/fundamental/product/pages.md`, the project's testing methodology and the recorded results of existing tests, and inspects the About page's code. It writes `02-plan.md`, sets Plan to `Awaiting Approval` and reports. For example:

   ```text
   Plan: 02-plan.md
   Surface area: user interface component; no interaction flow changes, so no end-to-end scenario.
   Verification: typecheck; unit tests of the date format (FR-002); component tests of the About page with and without a recorded date (FR-001, AC-001, AC-002).
   Sandbox: not recommended; the line uses the page's existing layout.
   Plan: Awaiting Approval
   ```

2. Open `02-plan.md` and read it. Check that every requirement and acceptance criterion is mapped to a check that proves it. For example, an excerpt of its test section:

   ```md
   | Requirement or criterion | Verification |
   |---|---|
   | FR-001, AC-001, AC-002 | Component tests of the About page, with a recorded date and without one |
   | FR-002 | Unit tests of the date format |
   ```

   The plan classifies the change by the testing methodology's [Test Pyramid Gate](/docs/story-lifecycle/plan/#test-pyramid). Adding a line changes no interaction flow, so the plan defines no `SC-*` scenario; a new user workflow would need three to six.

3. Approve the plan in the agent. For example:

   ```text
   I approve the plan.
   ```

   The agent records your approval in the hub and marks Plan `Completed`.

## 3. Skip Sandbox {#sandbox}

1. Tell the agent that this Story needs no prototype. For example:

   ```text
   Skip Sandbox for this Story: the change needs no prototype.
   ```

   The agent records `Skipped` as the Sandbox state in the hub. Skipping is your decision: the methodology does not let an agent assume it. See [Skipping Sandbox](/docs/story-lifecycle/sandbox/#skip).

## 4. Tasks {#tasks}

1. In the agent, enter:

   ```agent
   /rdd-tasks
   ```

   The agent breaks the plan into vertical slices, checks that the slices cover every requirement and acceptance criterion, writes `03-tasks.md` and sets Tasks to `Awaiting Approval`. A change this small needs one slice. For example:

   ```md
   # 001-last-updated-line — Tasks (Vertical Slices)

   ## Slice List
   - [ ] **1. Show the last update on the About page**
     - **Scope:** Date format helper; About page template; the line below the page's text.
     - **Dependencies:** None
     - **Requirements:** FR-001, FR-002, AC-001, AC-002
     - **Data & Classifications:** The page's recorded update date, already public; no project-defined classification applies (plan, cross-cutting requirements)
     - **Cross-Cutting:** Invariant 2, no third-party requests: the line loads nothing
     - **Verify (after full parent slice):** Typecheck; unit tests of the date format; component tests of the About page with and without a recorded date; no scenario: the plan defines none (isolated visual change); about 1 minute
     - **Show-Runners (after tests pass):** None: the project has no Show-Runner profiles

   ## After All Slices
   - **Full Tests:** about 2 minutes
   ```

2. Read `03-tasks.md`. Check that every `FR-` and `AC-` identifier appears in a slice, and that each parent slice names the checks that prove it. See [Coverage check](/docs/story-lifecycle/tasks/#coverage).

3. Approve the task list in the agent. For example:

   ```text
   I approve the task list.
   ```

   The agent records your approval in the hub and marks Tasks `Completed`. That approves the breakdown; no slice is implemented yet.

## 5. Implement {#implement}

1. In the agent, enter:

   ```agent
   /rdd-implement
   ```

   The agent writes the code of slice 1, then runs exactly the checks named under its Verify and records the results. Only when they pass does it check the slice off in `03-tasks.md`. The project has no Show-Runner profiles, so no independent review follows. When every parent slice is complete, the agent runs [Full Tests](/docs/guides/testing/#full-tests), the project's ordinary tests as a whole, once and without asking you. When they pass, it marks Implement `Completed` and reports that the Story is ready for Reconcile; it does not start Reconcile itself. For example:

   ```text
   Slice 1, Show the last update on the About page: complete.
   Verification: typecheck passed; unit tests of the date format passed; component tests of the About page passed. Evidence recorded in 03-implementation-log.md.
   Full Tests: passed. Command, duration and tested revision recorded in 03-implementation-log.md.
   Implement: Completed. The Story is ready for /rdd-reconcile.
   ```

2. Review the changed code and tests in `site/`, for example with your own Git tools. `03-tasks.md` now shows the slice checked: `- [x] **1. Show the last update on the About page**`. A checked slice means recorded as complete, not verified.

**If Implement stops.** A check that fails twice stops the work under the 2-Strike Circuit Breaker: the agent reports the failure, its evidence and its hypothesis of the cause, and waits. Give your direction in words in the agent, for example which behavior is correct, and the agent continues from there. A finding that needs a product decision also waits for you, with Implement `Awaiting Approval`. See [When a check fails](/docs/story-lifecycle/implement/#circuit-breaker).

## 6. Reconcile {#reconcile}

1. In the agent, enter:

   ```agent
   /rdd-reconcile
   ```

   The agent checks that every stage before it is complete and that the evidence of the slice and of Full Tests is recorded. It audits each requirement and criterion against that evidence, writes the verified result into Fundamental knowledge, updates the records of `v1`, writes `04-reconcile.md` and marks `6. Reconcile` `Completed`, which closes the Story. By default it needs no further approval. To review every change before anything is written, enter `/rdd-reconcile --propose` instead; see [Proposing first](/docs/story-lifecycle/reconcile/#propose). For example:

   ```text
   Audit: FR-001, FR-002, AC-001, AC-002 Implemented.
   Fundamental: knowledge/fundamental/product/pages.md now states that the About page shows the date of its last update.
   Issues: none opened or resolved. Open Release Blockers in v1: none.
   Reconcile: Completed. The Story is closed.
   ```

2. Open `04-reconcile.md` and read the audit. The methodology does not prescribe its layout. For example:

   ```md
   | ID | Outcome | Evidence | Slice |
   |---|---|---|---|
   | FR-001 | Implemented | Component tests of the About page passed on 2026-12-16 | 1 |
   | FR-002 | Implemented | Unit tests of the date format passed on 2026-12-16 | 1 |
   | AC-001 | Implemented | Component test with a recorded date passed on 2026-12-16 | 1 |
   | AC-002 | Implemented | Component test without a recorded date passed on 2026-12-16 | 1 |
   ```

3. Open `knowledge/fundamental/product/pages.md` and read what changed. It now describes the About page as it is, including the new line, while the Story's folder keeps the history of how it got there.

A closed Story is not a claim that the website is ready to release. Reconcile does not commit, push or deploy without your explicit authorization.

## What you have now {#result}

```visual
id: VA-03
kind: diagram
purpose: Show how the Story hub records each stage's state as the Story progresses
shows: The Stages table of the hub of 001-last-updated-line at three moments: after the specification was approved, during Implement, and after Reconcile
caption: The Story hub records each stage's state.
alt: Three versions of a Stages table: after Specify approval, during Implement, after Reconcile.
```

The Story's folder holds every document of the Story. There is no `02b-sandbox-notes.md`, because Sandbox was skipped:

```text
knowledge/ongoing/v1/stories/001-last-updated-line/
├── 001-last-updated-line.md   the hub
├── 01-spec.md
├── 02-plan.md
├── 03-tasks.md
├── 03-implementation-log.md
└── 04-reconcile.md
```

The hub's Stages table changed at each stage. After you approved the specification, only `1. Specify` read `Completed`. While the slice was implemented, `5. Implement` read, for example, `In Progress (0 of 1 parent slices complete; next action: slice 1)`. Now the table reads:

```md
## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped | |
| 4. Tasks | Completed | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed | [04-reconcile.md](./04-reconcile.md) |
```

The Story is closed because `6. Reconcile` reads `Completed`. In `v1.md`, the Story's row in the Stories table reads `Completed`. Fundamental knowledge describes the About page as it is now, and the code and tests of the change are in `site/`, not committed: committing is your decision.

## Next steps {#next}

- [The Story lifecycle](/docs/story-lifecycle/): the stages, states and gates this tutorial used, in full.
- [Review and approve work](/docs/guides/review-and-approve/#gates): what to check at each gate.
- [Sandbox](/docs/story-lifecycle/sandbox/#when): when a prototype is worth building before Tasks.
- [Fix a bug](/docs/guides/fix-a-bug/): the shorter path for restoring behavior that was already agreed.
- [Work with an AI agent](/docs/guides/ai-agents/): sessions, requests and resuming after a break.
