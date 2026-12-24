# 007-theme-switch-in-studio

- **Name:** Theme switch in Studio
- **Version:** v3.1

## Relevant tags

- `+product/studio.md`
- `+product/visual-world.md`
- `+technical/studio.md`
- `+technical/visual-world.md`
- `+product/cli.md`
- `+product/distribution.md`
- `+technical/distribution.md`
- `+technical/workspace-architecture.md`
- `+technical/build-and-tooling.md`
- `+technical/project-initialization.md`
- `+product/public-documentation.md`
- `+testing/test-infrastructure.md`

No explicit `+tag` was passed. All were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner on 2026-12-23) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (revised after the Sandbox; revision approved by the Product Owner on 2026-12-23) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Completed (approved by the Product Owner on 2026-12-23) | [02b-sandbox-notes.md](./02b-sandbox-notes.md) |
| 4. Tasks | Completed (approved by the Product Owner on 2026-12-23) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (5 of 5 parent slices; Full Tests 2026-12-23; next action: /rdd-reconcile when the Product Owner asks) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (2026-12-23) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **2026-12-23, given by the Product Owner with the request:** three choices, Light (always midday), Dark (always midnight) and Auto (as today, the default), with the season always by the calendar; a pill at the top right, left of the launcher, that opens into "Lights up", "Go dark" and "Follow the sun"; a change of about one second; one remembered choice for all projects on the computer; no flash at opening. A Sandbox is required: the pill, folded and open, and the change of light are shown before anything is built.
- **2026-12-23, question 1, where the choice is kept** (Product Owner): in one small settings file per user, beside the launcher records, not in the browser. The constitution does not allow this file yet; the exact text of a narrow exception is proposed in [section 13](./01-spec.md#13-approved-text-for-the-constitution) and is approved together with the specification.
- **2026-12-23, question 2, pages already open** (Product Owner): they follow a new choice by themselves, also those of other projects.
- **2026-12-23, specification written** and presented. The choices made without a question are listed in its [section 12](./01-spec.md#12-decisions-and-open-questions). Open questions: none.
- **2026-12-23, specification approved by the Product Owner**, including the six choices of section 12 made without a question and the exact text for `AGENTS.md` §6 in section 13. That text is added as the first step of Implement, not before.
- **2026-12-23, order of work** (Product Owner): implementation of this Story starts only after Story [005](../005-superstory-in-studio/005-superstory-in-studio.md) is closed. Both change the same page files. Next stage: Plan, when the Product Owner starts it.
- **2026-12-23, plan written** and presented. Main choices: no change in the shared presentation package; the choice in `theme.json`, read every 2 s while a page is connected; a small script of Studio's own, before the first picture, instead of the operating system's setting; tests get a settings folder of their own before anything is written. One point waits for the Product Owner: a Linux account without `~/.local/share` ([section 10](./02-plan.md#10-decision-for-the-product-owner)).
- **2026-12-23, plan approved by the Product Owner.** The text for `AGENTS.md` §6 stays exactly as approved with the specification: on a Linux account without `~/.local/share` the choice is not remembered, and the page says so. Next stage: Sandbox, which is required, when the Product Owner starts it.
- **2026-12-23, Sandbox ready for review.** By the Product Owner's order the pill was added to the existing case Two cities, not to a case of its own: `apps/sandbox/src/experiments/04-two-cities/`, route `#/04-two-cities`. Six points wait for a decision ([notes](./02b-sandbox-notes.md#decisions)). Two findings would revise the plan: the open pill must lie above the windows, and the sentence of FR-020 should not stay on a pinned document.
- **2026-12-23, Sandbox approved by the Product Owner**: the switch as it is in the case, and all six proposals ([notes](./02b-sandbox-notes.md#decisions)).
- **2026-12-23, plan revised after the Sandbox**, by the Product Owner's order in three points only: the open pill lies above document windows; the sentence of FR-020 leaves after 8 seconds and stays readable in the open pill; smoothness on a large project is checked during Implement. In the specification one sentence of section 10 (edge cases) was corrected for the first point, by the same order; no requirement or criterion changed. The revised plan waits for approval.
- **2026-12-23, revised plan approved by the Product Owner**, with the corrected sentence in section 10 of the specification. Next stage: Tasks, when the Product Owner starts it.
- **2026-12-23, rule for Tasks** (Product Owner): the pill, its icons and the change of light were approved in the Sandbox. They are carried over from the Sandbox code (`apps/sandbox/src/experiments/04-two-cities/theme/`), not redrawn or improved, and compared with the Sandbox before the slice is completed.
- **2026-12-23, tasks written** and presented: five parent slices, none above ten minutes of verification. The plan's step for the memory is two slices (3 and 4), and the package inventory changes with the slice that changes the package. Implement starts only after Story 005 is closed.
- **2026-12-23, tasks approved by the Product Owner**: the five slices. For slice 4 only: if its verification takes longer than ten minutes, it may continue up to 25 minutes in total without asking; above that, stop and ask. Next stage: Implement, when the Product Owner starts it, after Story 005 is closed.
- **2026-12-23, Implement** (Product Owner): an earlier attempt was postponed and stopped before it changed anything. Work through all five slices without waiting between them, then run Full Tests. A failure that is clearly a mistake in a test just written may be corrected and rerun up to two more times without asking; for a product failure the normal limit stays. In slice 5 the commit on `v3.1` that the page verification needs is allowed, without Story 008 and its row; never push. Issue `Q-080` does not block this Story.
- **2026-12-23, accepted for closure** (Product Owner): the theme switch, including the wrapped status chips at 800 x 600. The changelog entry under New is in their words. Passing results are reused and Full Tests is not repeated. `Q-080` and `Q-084` stay open.
