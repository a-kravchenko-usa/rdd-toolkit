# 002-serious-mode

- **Name:** Serious Mode
- **Version:** v3.2

## Relevant tags

- `+product/studio.md`
- `+product/workbench.md`
- `+product/visual-world.md`
- `+technical/studio.md`
- `+technical/visual-world.md`
- `+product/public-documentation.md`
- `+product/distribution.md`
- `+technical/workspace-architecture.md`
- `+technical/distribution.md`
- `+technical/public-documentation.md`
- `+product/cli.md`
- `+testing/test-infrastructure.md`

`studio.md` and `visual-world.md` of both folders were given with the request; `product/workbench.md` came with Reconcile; the others were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the orchestrating agent under the Product Owner's delegation of 2026-12-30) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (approved by the orchestrating agent under the Product Owner's delegation of 2026-12-30) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Completed (approved by the Product Owner on 2026-12-30, as shown; case `apps/sandbox/src/experiments/v3.2/002-serious-mode/`, route `#/v3.2/002-serious-mode`) | [02b-sandbox-notes.md](./02b-sandbox-notes.md) |
| 4. Tasks | Completed (approved by the orchestrating agent under the Product Owner's delegation of 2026-12-30) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (2026-12-31: 14 of 14 parent slices; commits `258659b` and `ef539f1` on `v3.2`, not pushed; Full Tests at `ef539f1`: 8,531 of 8,532 passed, the one failure is a registered flaky test) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (2027-01-01; closed with the Product Owner's answer «Да, закрывай») | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

### Who approves what

- **Sandbox: approved by the Product Owner,** 2026-12-30, as shown: «Конкретно я только визуал утверждаю, поэтому я утверждаю сэндбокс».
- **Specification, plan and tasks: the Product Owner delegated their approval to the orchestrating agent,** 2026-12-30: «Я даю тебе на откуп ... ты имеешь право утверждать спецификацию, план», «я даю автоматически approve, пускай он дальше имплементит аж, и пока только дойдет до реконсайла и остановится». He has not approved their content himself. An approval is recorded here only after the orchestrating agent gave it.
- **Specification and plan: approved by the orchestrating agent,** 2026-12-30, after reading both in full, with three corrections that are made: no existing element of the world moves at 1280 px and more (FR-007); the availability definition is applied and not changed; a VoiceOver pass is recorded as not done. It also confirmed that open pages do not follow a switch made elsewhere (FR-060), and the names on the switches, "World view" and "Workbench view".
- **Not delegated:** constitutional and Product Methodology changes, availability terms, Release Blockers, Known Behavior, commits, pushes, publication, a full regression suite between slices, a slice whose verification exceeds ten minutes.
- **Reconcile was ordered by the Product Owner on 2027-01-01:** «Все, что мне нужно, это чтобы ты сделал reconcile». He uses the result afterwards and polishes it with later fixes or Stories; the Story closes as a first version.

### Decisions of the Product Owner

D-1 to D-13 in [section 5 of the specification](./01-spec.md#5-fixed-decisions-of-the-product-owner): parity, one shared logic, the world unchanged, Studio's own elements and palette, one Knowledge window with all progress and actions, documents above and terminals below, no overview, one design, and **the chosen mode is remembered across starts**.

**At the closure, 2027-01-01:** «Да, закрывай», to the question whether to close the Story with the terminal messages staying in the Workbench (the world stays without them, which replaces OQ-8), with the one failure of Full Tests accepted, and with local commits on `v3.2`.

### Decisions of the orchestrating agent under the delegation

OQ-1 without a remembered choice Studio opens in the world, and no question on the first start; OQ-3 World and Workbench, the names in one place; OQ-5 one ordinary Story; OQ-6, OQ-10, OQ-12 as recommended; OQ-7 plain words in Serious Mode only; OQ-8 messages removed on 2026-12-18 stay removed (replaced on 2027-01-01, above); OQ-9 no shortcuts; the switch at the right. Details: [section 14](./01-spec.md#14-open-questions).

### The constitution

**Settled.** Remembering the mode needed a new exception in `AGENTS.md` section 6. Its wording was approved by the Product Owner on 2026-12-31 («Да, на оба»); the orchestrating agent put it into `AGENTS.md` word for word and released slice 13 the same day ([plan, 5.1](./02-plan.md#51-remembering-the-mode)). The same answer allows one local commit of the whole Story on `v3.2`, without a push, which the orchestrating agent makes.

### Open proposals to the Product Owner

- **An obligation that every feature works in both modes** (OQ-4), as a Product Methodology obligation. Not written.
- **A question on the first start** with a picture of each mode (OQ-1).
- **"Show" at a running session,** which the approved case had: the server does not tell the page which terminal holds a conversation, and it is offered nowhere today (D-1). Left out by the orchestrating agent's decision of 2026-12-30, which tells the Product Owner. A candidate for later.
- **Three things that a change of view does not keep:** a name being typed into a pencil's field, an open menu of a row, and the unfolded Story Actions Board of the World. Accepted by the orchestrating agent, 2026-12-31; candidates for later.
- **A mark on a folded version** for something that waits inside, and the other [weak points of the design](./02b-sandbox-notes.md#weak-points-now-visible): candidates for later.

### What the revision changed (2026-12-30)

- **Specification:** D-8 to D-13; FR-008, FR-010, FR-012, FR-023 and NFR-2 revised; FR-054 to FR-060 and AC-046 to AC-051 added; AC-008 and AC-010 revised; no identifier retired.
- **Plan:** the windows are the package's own pieces, tiled; the tree is a `treegrid` with its actions on the rows; the composer's parts in two halves; the mode's file; VC-15 and VC-16 added; still six scenarios.

### Technical direction

One set of properties for two layouts; the world's rules reused through an internal package entry; terminals moved and not rebuilt on a switch; the windows drawn by the same components as in the world; the mode in one small per-user file, with the theme's mechanism ([plan](./02-plan.md)).

### Dependencies and records

- [Story v3.2/001](../001-agent-context-usage-indicator/001-agent-context-usage-indicator.md) is suspended after 3 of 7 slices. Its server part is in the code, no bar is shown in either presentation. This Story gives both a shared terminal head with a place for the bar and touches nothing of 001.
- PM-1 and PM-3 apply. PM-2 is not triggered. No Show-Runner profile is configured.
- Issues `Q-093` and `Q-094` were registered at Reconcile; `Q-094` keeps the open proposals and later candidates. No Release Blocker.
- **To tell the Product Owner** (the orchestrating agent does it): the pages call Serious Mode Available by the existing definition; the name of the switch in the world.
- **Tasks: approved by the orchestrating agent,** 2026-12-30, with the planned changes to assertions of slices 2, 3 and 13 and the complex infrastructure test `presentation-build` in slice 3. It is asked after slices 2, 7 and 12, and slice 13 stayed blocked until it confirmed the constitutional wording on 2026-12-31.
- **Next:** nothing in this Story. What stays open is in `Q-093` and `Q-094`.
