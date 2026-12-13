# 010-visual-command-integration — Reconciliation

**Date:** 2026-12-13. **Result:** closed. Every FR, AC and SC is **Implemented** or **Changed** with the Product Owner's approval; none is Partial, Deferred or Dropped. Story closure is not release approval.

## 1. Entry gate

Specification (revision 4), Plan (revision 4) and Tasks approved; Sandbox `Completed`; Implement `Completed`, five of five parent slices checked, no iteration open. No Show-Runner profile exists and `PRODUCT_METHODOLOGY.md` holds only its heading, so no review or product obligation applies. No project-defined data classification exists.

## 2. Approved differences

The Product Owner directed these during Implement, approved all changes on 2026-12-13 ("I approve all changes") and, at this Reconcile, approved D-4, D-5, D-7 and D-8 expressly.

| ID | Difference | Why |
|---|---|---|
| D-1 | Corrections from by-hand testing: an empty `stories/` folder opens where New Story stands; the city sign's name keeps contrast (a defect from Story `v2/007`); the back sign's offset; action name plates placed once; the close key's place and centering of glyphs and chips; trees drawn over the buildings; giving focus back does not move the planet | Product Owner reports and requests |
| D-2 | The letter: cursor after the pre-fill; the earlier preview stays until the next arrives, Send waiting; the sheet does not re-center while typing. The terminal draws a snapshot at its own size before fitting (a Story `v2/004` replay defect made visible by command output) | Product Owner reports |
| D-3 | The slim cloud became the **Porthole**: header with state, command and location, wrap key and compact preview, effort shown with **Change**, a tighter closing question in short clouds; target, effort asked and resumed are listed to the instance's pages | Product Owner direction, explored in a Sandbox case that was removed afterwards at their word |
| D-4 | **Effort Change** puts the adapter's `/effort` at a running session's prompt, without submitting it. An explicit, user-initiated exception to FR-025, BR-11 and "Studio types nothing into a running terminal" | Approved |
| D-5 | Earlier conversations are rows; the newest one that ended by itself is listed first and marked **Suggested**; nothing is selected or resumed. Narrows FR-013 and BR-11. "Newest" is by when Studio first started the conversation, not by when it last ended | Approved |
| D-6 | A wrapped cloud repeats the last three rows of the screen, less a framed prompt at the bottom (`page/terminal/tail.ts`). **Reading terminal screen content is permitted solely for rendering that compact preview.** It authorizes no semantic analysis, persistent storage, methodology decision or automated action based on output. The rows are read only while a cloud is wrapped and are held in page memory | Approved (narrows FR-025, AC-025 and "output is never read") |
| D-7 | AC-024's contrast assertions did not cover the Porthole or the conversation rows: `porthole-contrast.test.ts` added at this Reconcile | Audit finding A-2, approved |
| D-8 | The `studio-terminal` disclosure said Studio types nothing into a running terminal, which D-4 made untrue; corrected in `PLATFORMS.md` and `required-disclosures.json`: "…except that pressing Change beside a session's effort puts the agent's effort command at the prompt without sending it." | Audit finding A-1, approved |

## 3. Requirement audit

| FR | Outcome | Slice | Evidence and difference |
|---|---|---|---|
| FR-001 | Implemented | 2, 3 | `boundary.test.ts` (one dispatch), `commands-dispatch.test.ts` |
| FR-002 | Implemented | 2 | `commands-availability.test.ts`; SC-005 |
| FR-003 | Implemented | 2 | `packages/agents` suites, `commands-dispatch.test.ts` |
| FR-004 | Implemented | 5 | `guided.test.ts`, `board.test.tsx`; SC-001, SC-003. The board shows the tag and foot note; the full reason is in the Run button's accessible name (as the approved case) |
| FR-005 | Changed | 3 | `actions.test.ts`, `commands-dispatch.test.ts`; SC-002, SC-003. Change: an empty `stories/` folder can be entered where the action stands (D-1) |
| FR-006 | Implemented | 5 | `slot.test.ts`, `board.test.tsx`; SC-001 |
| FR-007 | Implemented | 3 | `actions.test.ts`; SC-005 |
| FR-008 | Implemented | 3 | `actions.test.ts` |
| FR-009 | Implemented | 3 | `actions.test.ts`, `ongoing.test.ts` |
| FR-010 | Changed | 3, 4 | `composer.test.ts`, `composer-render.test.tsx`. Changes: the earlier preview stays while a newer one is composed (D-2), the cursor follows the pre-fill (D-2), earlier conversations are rows (D-5) |
| FR-011 | Implemented | 3 | `composer.test.ts`; SC-004, SC-006 |
| FR-012 | Implemented | 2, 3 | `composer.test.ts`, `commands-dispatch.test.ts`; SC-005 |
| FR-013 | Changed | 4 | `commands-continue.test.ts`, `porthole.test.ts`. Change: rows, order and the **Suggested** mark (D-5) |
| FR-014 | Implemented | 2 | agents suite, `commands-dispatch.test.ts` |
| FR-015 | Implemented | 2 | `commands-dispatch.test.ts`, `boundary.test.ts` |
| FR-016 | Implemented | 2 | `commands-session.test.ts`, `commands-dispatch.test.ts`; SC-001 |
| FR-017 | Implemented | 4 | `commands-continue.test.ts`; SC-002; RA-1 (resume) |
| FR-018 | Implemented | 2 to 5 | `commands-dispatch.test.ts`, `composer.test.ts`; SC-003, SC-004, SC-005 |
| FR-019 | Implemented | 3 | `terminal-send-paths.test.ts`; SC-001, SC-006 |
| FR-020 | Changed | 2, 3 | `commands-dispatch.test.ts`. Change: the cloud also states the command, Story and effort asked for (D-3) |
| FR-021 | Implemented | 2, 3 | `commands-dispatch.test.ts`; SC-001, SC-002 |
| FR-022 | Implemented | 3 | `actions.test.ts` |
| FR-023 | Implemented | 3, 5 | `board.test.tsx`, `composer-render.test.tsx`; SC-006 |
| FR-024 | Changed | 1, 3, 5 | static renders and contrast (`slim-cloud.test.tsx`, `board.test.tsx`, `composer-render.test.tsx`, `porthole-contrast.test.ts`). Change: the Porthole was approved after the Sandbox review (D-3) |
| FR-025 | Changed | 2 | `terminal-send-paths.test.ts`, `porthole.test.ts`, `boundary.test.ts`. Two approved exceptions (D-4, D-6) |
| FR-026 | Changed | 2, 4 | `commands-dispatch.test.ts`, `boundary.test.ts`. Change: target, effort asked and resumed are told to the instance's pages, in memory only (D-3) |
| FR-027 | Implemented | 2, 4 | `commands-continue.test.ts`, `commands-dispatch.test.ts` |
| FR-028 | Implemented | 2, 5 | `commands-availability.test.ts`, `guided.test.ts` |
| FR-029 | Implemented | 5 | `guided.test.ts` (all 5,120 combinations); SC-003 |
| FR-030 | Changed | 3, 5 | `flight.test.ts`, `board.test.tsx`: the approved lengths; a 260 ms wrap movement added (D-3) |
| FR-031 | Changed | 1 | `slim-cloud.test.tsx`, `corner.test.tsx`; the Product Owner's visual checkpoint. Changes: the cloud became the Porthole (D-3); trees over the buildings (D-1) |

| AC | Outcome | Evidence |
|---|---|---|
| AC-001 | Implemented | `boundary.test.ts` |
| AC-002 | Implemented | `commands-availability.test.ts`; SC-005 |
| AC-003 | Implemented | agents suite, `commands-dispatch.test.ts`; SC-005 |
| AC-004 | Implemented | `guided.test.ts`; SC-001, SC-003 |
| AC-005 | Implemented | `actions.test.ts`, `commands-dispatch.test.ts`; SC-002, SC-003 (with D-1's empty folder) |
| AC-006 | Implemented | `slot.test.ts`, `board.test.tsx`; SC-001 |
| AC-007 | Implemented | `actions.test.ts`; SC-005 |
| AC-008 | Implemented | `actions.test.ts` |
| AC-009 | Implemented | `actions.test.ts` |
| AC-010 | Changed | `composer-render.test.tsx`, `composer.test.ts` (D-2) |
| AC-011 | Implemented | `composer.test.ts`; SC-004, SC-006. Change is not a dispatch |
| AC-012 | Implemented | `composer.test.ts`; SC-005 |
| AC-013 | Changed | `commands-continue.test.ts`, `composer-render.test.tsx` (D-5) |
| AC-014 | Implemented | `commands-dispatch.test.ts`, agents suite |
| AC-015 | Implemented | `commands-dispatch.test.ts` |
| AC-016 | Implemented | `commands-session.test.ts` |
| AC-017 | Implemented | `commands-continue.test.ts`; SC-002 |
| AC-018 | Implemented | `commands-dispatch.test.ts`, `commands-continue.test.ts`; SC-003, SC-004 |
| AC-019 | Implemented | `terminal-send-paths.test.ts`, `commands-continue.test.ts`; SC-001 |
| AC-020 | Changed | `commands-dispatch.test.ts`: new words (effort, Change, its hint, Suggested, Continue) and the wrapped cloud repeating output; no word or state is derived from output (D-3, D-4, D-5, D-6) |
| AC-021 | Implemented | `commands-dispatch.test.ts`; SC-001, SC-002 |
| AC-022 | Implemented | `actions.test.ts` |
| AC-023 | Implemented | `board.test.tsx`, `composer-render.test.tsx`; SC-006 |
| AC-024 | Changed | static renders and contrast, `porthole-contrast.test.ts` added 2026-12-13 (D-3, D-7) |
| AC-025 | Changed | `terminal-send-paths.test.ts`, `porthole.test.ts` (D-4, D-6) |
| AC-026 | Implemented | `commands-dispatch.test.ts` (sentinels), the CLI help test, the distribution statement tests (D-8) |
| AC-027 | Implemented | `commands-availability.test.ts`, `guided.test.ts` |
| AC-028 | Implemented | `boundary.test.ts` (Studio and agents) |
| AC-029 | Implemented | measurements: new session 51, 43, 44 ms, continuation 45 ms (one machine, fixture agent); `studio.js` 1,506,850 and `studio.css` 32,494 bytes |
| AC-030 | Implemented | `guided.test.ts` |
| AC-031 | Implemented | `flight.test.ts`, `board.test.tsx` |
| AC-032 | Changed | `slim-cloud.test.tsx`, `corner.test.tsx` (D-3): the cloud's approved values replaced; planet and ground as specified |

| SC | Outcome | Evidence ([TEST-STATUS-by-hand.md](../../../../../tests/status/TEST-STATUS-by-hand.md)) |
|---|---|---|
| SC-001 | Implemented | Accepted: the Product Owner stated that it passes (2026-12-13), after their earlier run led to corrections and the agent's walk-through of the final build matched |
| SC-002 to SC-006 | Implemented | Accepted by the Product Owner (2026-12-13), before the Porthole redesign (D-3), which they approved afterwards |

The test paths above are under `apps/studio/test/` (page suites under `test/page/`) unless another workspace is named.

## 4. Verification

| Check | Result |
|---|---|
| Full `npm test`, authorized, before this Reconcile | 4,437 executed, 4,437 passed, 7 opt-in skipped; `tools/methodology` with its development-copy root 276 of 276 |
| After D-7 and D-8, affected only (no further full run was authorized) | `typecheck`, `lint` exit 0; `porthole-contrast.test.ts` and `porthole.test.ts` 14 of 14; `tools/distribution` 584 of 584; `tools/methodology` 266 passed, 7 opt-in skipped |
| One failed attempt | The new contrast test first failed 4 of 14: its lookup read only the first of two rules with one selector. The test was corrected; no product code or threshold changed |
| Cross-cutting | Local-first, no Git, no new HTTP route, project isolation, privacy of the text, agent arguments from the adapter only: held by `boundary.test.ts`, the sentinel tests and the agents guards |

## 5. Limitations (stated, not claimed away)

1. **The effort Change control has not been verified against a real Claude Code.** No test or walk-through ran a real agent; that `/effort` opens the agent's picker is taken from its documentation.
2. Real-agent evidence is RA-1 alone ([02-plan.md](./02-plan.md), section 7.4), with its own limitations.
3. The new page surfaces were seen only in the Product Owner's browser (not named) and the agent's in-app browser; no other browser, screen reader or real touchpad. Release verification remains `RB-002` and `Q-007`.
4. No automated guard holds D-6's bound, and no test executes the page's effects (pointer, focus, wrap movement).
5. The Porthole's Sandbox case was removed at the Product Owner's word and is not in the repository; Studio is the reference for that design.
6. `rdd validate` could not check the record format: this repository is not an initialized RDD project.

## 6. Fundamental knowledge

| File under `knowledge/fundamental/` | Change |
|---|---|
| `product/studio.md` | New "Commands from the world" section (availability, the letter, continuation, dispatch, the effort exception, board guidance, privacy, verification); Porthole terminals and the preview exception; superseded statements revised |
| `product/visual-world.md` | Command actions, board and letter; Porthole; planet in the corner, grass and trees; empty `stories/`; focus return; departures; page size |
| `product/agent-integrations.md` | Studio's sessions, the three optional adapter declarations, real-agent evidence and what is unverified |
| `product/distribution.md`, `technical/distribution.md` | 197 entries, 137 runtime modules, the disclosure |
| `technical/studio.md`, `technical/visual-world.md`, `technical/workspace-architecture.md` | Server and page modules, program sessions, `studio` → `agents`, the cloud, objects and corner layout |
| `testing/test-infrastructure.md` | The fixture agent and its isolation, the contrast test |
| `README.md` | Index rows |

No change: methodology knowledge and `AGENTS.md` (the methodology is unchanged), project initialization, adoption, validation and updates, and `product/cli.md` (it points to `studio.md`; no command, option or exit code changed). The planet texture in the Sandbox case `04-two-cities` is an experiment and is not promoted.

## 7. Trackers

- **Registered:** `Q-019` (Open): the smallest cloud shows a session's state by color alone.
- **Registered during Implement, still open:** `Q-018`.
- **Resolved by this Story:** none. `Q-006`, `Q-007`, `Q-013` and `Q-017` are only cited. No `Known Behavior` decision applies.
- **Release Blockers of v2:** `RB-001` and `RB-002` remain open; this Story designates none. `RB-002`'s browser verification has these new surfaces to cover.
