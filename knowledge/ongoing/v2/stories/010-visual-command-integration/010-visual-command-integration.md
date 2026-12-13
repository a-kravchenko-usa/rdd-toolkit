# 010-visual-command-integration

- **Name:** Visual Command Integration
- **Version:** v2

## Relevant tags

- `+product/visual-world.md` (the Ongoing city, its recognized objects, the approved action drawings, live changes; Story `v2/009`'s "no action object" rule revised; Story `v2/007`'s planet placement, ground and tree rule amended by FR-031)
- `+technical/visual-world.md` (the foundation's `ghostBuilding`, `launchpad`, `controlConsole`, `repairWorkshop`, `ongoing.ts`'s recognition, `live/`, the guards; the cloud shape, `geometry.ts`, `useNavigation.ts`, `look/pastel/environment.tsx` and `look/sky.ts` for FR-031)
- `+product/studio.md` (terminals, their clouds (the slim frame of UD-7), sessions, limit, capability and disclosure; Story `v2/004`'s input-path rule revised for the dispatch)
- `+technical/studio.md` (the channel and its reconnection, the terminal registry, protocol and restoration, `TerminalCloud.tsx`, the dependency `studio → core` and its guards)
- `+product/agent-integrations.md` (the adapter's invocation description, detection and `rdd agent`; "Studio starts no agent" and Story `v1/004` FR-020's "no model flag" revised for adapter-declared model and effort)
- `+methodology/distributed-methodology.md` (installed Skills as manifest resources: the source of command availability)
- `+methodology/installed-methodology.md` (the governing documents and stage Skills whose entry gates the board's graphical availability cites; `AGENTS.md` §6 and the record contracts unchanged by UD-1)
- `+product/project-initialization.md` (the manifest and its integration record)
- `+technical/workspace-architecture.md` (the dependency graph; how Studio reaches the shared Agents code)
- `+product/distribution.md` (the `studio-terminal` disclosure to update)
- `+testing/test-infrastructure.md` (fixture agents and their isolation from a real agent, the terminal harness's tripwire, synthetic projects, guards)

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (revision 4, approved by the Product Owner on 2026-12-12) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (revision 4, approved by the Product Owner on 2026-12-12) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Completed (2026-12-12: the approved case, aligned by plan revision 4) | [02b-sandbox-notes.md](./02b-sandbox-notes.md) |
| 4. Tasks | Completed (approved by the Product Owner on 2026-12-12) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (5 of 5 parent slices complete; SC-001 to SC-006 accepted by the Product Owner; next action: `/rdd-reconcile`) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (2026-12-13) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **2026-12-11: registered by `/rdd-specify`** (new Story in v2, the only version `In Development`; the next number after Story 009). The Product Owner approved the interaction concept: Ghost Building (`/rdd-specify`), Story Control Console (plan, sandbox, tasks, implement, reconcile), Repair Workshop (`/rdd-fix`) and Launchpad (`/rdd-register-version`), all through one common dispatch built on the existing interactive agent terminal; stop at Specify approval.
- **2026-12-11: revision 1 written; Specify `Awaiting Approval`** (FR and AC numbers in this entry are revision 1's; [01-spec.md](./01-spec.md): 25 FR, 25 AC, every FR covered; 10 BR, 7 NFR, 19 edge cases). Discovery findings that shape it: the foundation already draws the ghost building, launchpad, console and repair workshop (the Sandbox `two-cities` mocked the two actions); the installed Skills define **no machine-readable argument contract**, and the only invocation contract is the Agents adapter's `commandPrompt`/`refusePrompt`, which `rdd agent --prompt` already uses, so availability is discovered from the manifest's installed Skills and the form from the adapter (FR-002, FR-003); Studio cannot tell whether an agent in an existing terminal is busy without reading its output, which is forbidden, so the spec writes the recommended **new terminal per dispatch** (FR-014, OQ-1); no eligibility is inferred from recorded states (FR-004); outcomes come only from the disk (FR-018, FR-019). The deliberate revision of Story `v2/004` (input path, agent registry) and `v2/009` (no action objects) is stated in BR-9. Studio reaching `packages/agents` (today `studio → core` only) is an architectural decision left to Plan for approval.
- *(Revision 1's open questions, superseded by the decisions below:)* OQ-1 where a command runs (recommended A: a new terminal cloud per dispatch); OQ-2 the Repair Workshop's place (recommended: one unbuilt-workshop action at Ongoing's root, plus the action on every real workshop); OQ-3 whether the console also offers `/rdd-specify --story` (recommended: yes); OQ-4 the Ghost Building in every `stories/` level rather than only in versions recorded `In Development` (recommended: every level, FR-004); OQ-5 pre-filling the Story's path into the editable text (recommended: yes, Story commands only).
- **2026-12-12: Product Owner decisions on revision 1, applied as revision 2.**
  - **OQ-1 revised.** A new session per command is not mandatory. The composer lets the user continue a selected existing agent session or start a new one, choosing its model and reasoning effort where the agent supports them. Models are not tied to stages.
    - Safe dispatch into an existing session is a mandatory requirement; its mechanism is investigated at Plan (FR-013, FR-014, FR-017, BR-11).
    - Model and effort options come only from the adapter's declaration, established at Plan, which revises Story `v1/004` FR-020 (BR-9).
  - **OQ-2, OQ-3 and OQ-5 approved.**
  - **OQ-4 rejected.** The Ghost Building stands only in versions recorded `In Development`, and is absent with words for `Released`, unknown or unreadable status (FR-005). A consequence: no Ghost Building in projects without a record contract (EC-13).
  - **FR-004 replaced** by contextual guidance without enforcement: the console suggests the current or next command from recorded stages, and keeps every command equally reachable (FR-004, BR-12).
- **2026-12-12: revision 2 written; Specify `Awaiting Approval`.**
  - Content: [01-spec.md](./01-spec.md) has 28 FR and 29 AC, with every FR covered. It also has 12 BR, 7 NFR and 25 edge cases.
  - Investigations for Plan, which need Product Owner approval there:
    - the safe existing-session delivery and its readiness source, never from output and never raw keystrokes;
    - Claude Code's actual model and effort options;
    - Studio's route to `packages/agents`;
    - an agent as a session's process.
  - **Open questions for the Product Owner:**
    - OQ-6: which sessions can be continued (recommended: only those Studio started through the dispatch).
    - OQ-7: when a Studio-started agent exits, the cloud ends (recommended) or returns to a shell.
    - OQ-8: confirm the suggestion's derivation as FR-004 states.
- No Product Methodology obligation applies (it holds only its heading); no Show-Runner profile is configured; no `Known Behavior` decision applies; no Issue or Release Blocker is registered (`Q-006`, `Q-007`, `Q-013`, `Q-017` and `RB-002` are only cited). Out of scope: release, rocket launch and satellite transformation (the Version Release & Archive Story) and the Development Methodology Channel (deferred). A Sandbox stage is expected for the new visual elements.
- **2026-12-12: Specify approved by the Product Owner; stage `Completed`.** Revision 2 was approved with these decisions:
  - OQ-6: only agent sessions Studio started through its dispatch can be continued.
  - OQ-7: the terminal ends when its agent exits.
  - OQ-8: the suggestion's derivation is approved as FR-004 states.

  No open question remains. The Product Owner asked `/rdd-plan` to investigate FR-017 first, keep the implementation proportionate, report the alternatives and their effort before adopting any substantial architecture, run no real model call without authorization, and stop at Plan approval.
- **2026-12-12: `/rdd-plan` began with the FR-017 investigation** ([research-fr-017-session-delivery.md](./research-fr-017-session-delivery.md); documentation and the installed `claude` 2.1.96 only, no model call).
  - **Finding:** Claude Code documents **no generally available way to deliver a methodology command into a running interactive session** that meets FR-017 (a) to (e).
    - Hooks give readiness without delivery.
    - Channels (research preview, behind a "dangerously" development flag) deliver a tagged event rather than the user's command.
    - Background sessions refuse every `/` prompt and need v2.1.285 or later.
  - **What remains:** the one documented, local mechanism is resuming a conversation by its identity (`--session-id`, `--resume`) once its agent has ended.
- **2026-12-12: plan revision 1 written; Plan `Awaiting Approval`** ([02-plan.md](./02-plan.md): 14 verification contracts, 6 by-hand scenarios with a fixture agent, an optional real-agent check RA-1, every AC traced).
  - **PD-1:** recommends **alternative D**, continuing an ended Studio-started conversation in a new terminal. It requires an explicit **specification correction of FR-013 (b) and FR-017 (a)** (plan section 2.1.1), which has not been applied. The alternatives are A (channels: large, preview, still fails (d)), B (not implementable for slash commands) and E (defer, and register an Issue).
  - **PD-2:** declared choices `opus`/`sonnet`/`haiku` and `low`/`medium`/`high`/`max`.
  - **PD-3:** `studio → agents`.
  - **PD-4 to PD-7:** the preview text from the server, placement words in the caption, a shared target-shape module, and bounds.
  - **PD-8:** Sandbox recommended for the console controls, the suggestion, the composer and the unbuilt repair workshop.
  - **Status:** no Issue registered.
- **2026-12-12: Product Owner decisions on plan revision 1.**
  - **PD-1:** alternative D approved, applied as **spec revision 3**. A Studio-started conversation is continued once its agent has ended, in a new terminal via `--resume`. A running agent is never ended to continue it. Channels, MCP bridges and custom orchestration are excluded.
  - **PD-2 to PD-8 approved,** with these clarifications, applied as **plan revision 2**:
    - the preview is composed by the adapter on the server for each text revision, with no page copy;
    - reservation of a conversation is atomic;
    - the version status is re-read from disk at dispatch;
    - "ended normally" and "ended forcibly" are distinguished;
    - no automatic termination.
  - **RA-1:** authorized, to run before implementation.
- **2026-12-12: RA-1 run by the Product Owner; passed with limitations** ([02-plan.md section 7.4](./02-plan.md)).
  - **New conversation:** a slash command from the argument prompt ran the Skill. This was verified fully on Claude Code 2.1.346; on 2.1.96 the first call hit an expired login (OAuth 401) and was retried by hand after `/login`.
  - **Resume:** `--resume <id>` continued the same conversation and ran the Skill, on 2.1.346. Claude Code auto-updated from 2.1.96 to 2.1.346 between steps.
  - **Choices:** `--model haiku` and `--model sonnet` took effect, and `--effort high` was applied on Sonnet 5.5. `low` on Haiku 4.5 left no trace (the model does not support effort), and `medium` and `max` were not exercised.
  - **EC-24's wording** was corrected to the observation that a resumed conversation kept its earlier model.
- **2026-12-12: Plan approved by the Product Owner; stage `Completed`,** conditional on RA-1, which passed. Plan revision 2 is approved: 14 verification contracts, 6 by-hand scenarios, RA-1 recorded. Next: Sandbox for the console's command controls, the suggestion, the composer and the unbuilt repair workshop (PD-8).
- **2026-12-12: Sandbox iteration 1 built; Sandbox `Awaiting Approval`** ([02b-sandbox-notes.md](./02b-sandbox-notes.md)).
  - **Case:** `apps/sandbox/src/experiments/v2/010-visual-command-integration/`, at route `#/v2/010-visual-command-integration`. It is mock only and draws with the foundation.
  - **Variants to choose:**
    - console controls: chip and list, on the object, or a deck window;
    - the suggestion mark: a tag, a filled pill, or a pennant;
    - the composer: one column, two-step, or side by side;
    - the unbuilt repair workshop: a ghost shed, or an outlined plot.
  - **Supporting change:** the Sandbox registry now discovers version-scoped Story cases, and its README says so.
  - **Impact:** none identified on requirements or the plan.
- **2026-12-12: Sandbox iteration 2** ([02b-sandbox-notes.md](./02b-sandbox-notes.md), "Iteration 2"). The Product Owner chose to continue only with the **Kite** composer direction for now. It is the case's default, with open-from-action, fly-away and send-into-terminal-cloud movements (mock only). Adopting it needs a `/rdd-plan` refinement (the plan describes the composer as a window); the console controls, the suggestion mark and the unbuilt workshop are still to choose. Sandbox `Awaiting Approval`.
- **2026-12-12: Sandbox iteration 3** ([02b-sandbox-notes.md](./02b-sandbox-notes.md), "Iteration 3"). The Product Owner rates the Kite 5 out of 5 and asked for **Paper Flight** as a second, selectable concept (paper unfolds from the action, is crumpled on Cancel, folds into an airplane on Send, then the cloud appears). The Kite is unchanged and stays the default. Neither is approved. Sandbox `Awaiting Approval`.
- **2026-12-12: the Product Owner made Paper Flight the default composer** of the Sandbox case, with their own animation lengths ([02b-sandbox-notes.md](./02b-sandbox-notes.md)). The Kite stays selectable. Not a production approval; Sandbox stays `Awaiting Approval`.
- **2026-12-12: expandable Story actions board explored** (Sandbox case `07-story-actions-board`; [02b-sandbox-notes.md](./02b-sandbox-notes.md)). It proposes blocking some actions in the guided board, which differs from FR-004/BR-12; not adopted. It also found that FR-004 suggests Tasks before Sandbox is Completed or Skipped, which `/rdd-tasks` does not accept.
- **2026-12-12: the Product Owner approved the Story actions board as a visual concept** and it was integrated into the Sandbox case ("Iteration 4" in [02b-sandbox-notes.md](./02b-sandbox-notes.md)). Not an approval to implement. Adopting it needs a specification correction (FR-004, BR-12, FR-006) and a plan refinement. Sandbox `Awaiting Approval`.
- **2026-12-12: Product Owner decision:** with the Story actions board, the console needs no command panel. Off by default in the Sandbox case; a specification correction of FR-006 goes with adopting the board.
- **2026-12-12: the Sandbox case's planet placed in the bottom-left corner** at the Product Owner's request, from the placement experiment. Placement is the visual foundation's (Story `v2/007`); adopting it in Studio needs a separate decision.
- **2026-12-12: the Product Owner approved the consolidated Sandbox case** as the visual and behavioral reference for production, with their latest refinements kept and no further visual exploration ([02b-sandbox-notes.md](./02b-sandbox-notes.md), "Final approval"). Recorded there: the creation placeholders (ghost building, launchpad, the unbuilt workshop's ghost shed), the Story Actions Board, the Paper Flight composer with the Product Owner's movement lengths, the board folding before the composer opens, outside-press dismissal that activates nothing beneath, and the entries' list kept visually hidden but for the focused entry. Not carried: the Kite, the three window layouts, the Sandbox tooling, the planet's corner placement and the all-grass ground. Case: `apps/sandbox/src/experiments/v2/010-visual-command-integration/`, route `#/v2/010-visual-command-integration`.
- **2026-12-12: `/rdd-plan` refinement after Sandbox; plan revision 3 written; Plan `Awaiting Approval`** ([02-plan.md](./02-plan.md), section 0). Ten differences from revision 2 (D-1 to D-10); the backend, adapter, terminals and protocol are unchanged except one re-check at dispatch and one refusal class.
  - **Guided availability:** an explicit matrix derived from the methodology's stages and the installed Skills' entry gates (section 2.7): withheld only where the rows unambiguously show a Skill's stated precondition unmet; unreadable rows withhold nothing; the terminal is never restricted; re-checked on a fresh reading at dispatch.
  - **Spec correction proposed, not applied:** revision 4 (section 2.9): FR-004, FR-006, FR-010, FR-018, FR-019, FR-023, FR-024, FR-028, BR-1, BR-12, the scope line on enforcement, NFR-4, NFR-5, new FR-029 and FR-030 with AC-030 and AC-031, and EC-28 to EC-32. Specify stays `Completed` at revision 3 until then.
  - **Decisions for the Product Owner:** PD-9 to PD-13; **UD-1** (the guided withholding against `AGENTS.md` §6 and the record layer's "a derived fact is information, never a decision"; blocks Tasks), UD-2 to UD-6 (five places where the derived matrix differs from the case's prototype rules), UD-7 (the slim cloud frame), UD-8 (the planet placement, recommended out of scope).
  - **Effort:** five parent slices instead of four, about 40 to 50 % more in total, almost all on the page and in the foundation (section 12). Verification adds VC-15 and VC-16; the six scenarios are updated, none added.
  - No Issue registered. Tasks and Implement not started.
- **2026-12-12: Product Owner's final decisions on plan revision 3; all eight outstanding decisions resolved** ([02-plan.md](./02-plan.md), section 0.1; spec OQ-9 to OQ-16).
  - **UD-1:** `AGENTS.md`, the Development Methodology and the record contracts stay unchanged, and the board's disabled Run buttons stay. Availability is graphical interface guidance, not methodological enforcement: Studio makes the methodology easier to learn; its shortcuts compose and send prompts through the existing terminal; disabling one never prohibits the command. No server-side methodology enforcement and no methodology-based dispatch refusal; the approved technical validation, security checks and fresh target validation stay; the terminal stays unrestricted. Neither option A nor B.
  - **UD-2 to UD-6:** approved as recommended. Completed stages that may be revisited are not disabled; missing, unreadable, contradictory or insufficient records bring no graphical restriction.
  - **UD-7:** the approved slim terminal cloud, in production, for every terminal cloud.
  - **UD-8:** the approved planet placement (bottom-left), orientation, visible arc, grass-covered ground and rooted trees, from the actual Sandbox configuration, as authorized targeted amendments to the visual foundation within this Story.
  - **Technical corrections requested:** verify the animation timings, distinguish confirmed failures from unknown dispatch outcomes, isolate fixture agents from any real agent, and keep guided availability from restricting legitimate iterative work on uncertain records. No real agent execution or model call is authorized.
- **2026-12-12: `/rdd-plan` revision 4 written; Plan `Awaiting Approval` (final confirmation); Specify revision 4 applied; Sandbox `Completed`.**
  - **Specification revision 4** applied to [01-spec.md](./01-spec.md) under these decisions (31 FR, 32 AC, 34 EC; new FR-029 board availability, FR-030 movements, FR-031 foundation refinements); its wording is confirmed with the plan.
  - **Timings verified against the code (T-1):** the send movement is **1,260 ms**, not the 910 ms of revision 3 and the notes, which subtracted the mock's 350 ms "Sending…" pause a second time; corrected in the plan, the spec and the notes. All other lengths matched.
  - **Unknown outcome (T-2):** a lost connection or missing answer after Send is "not known", never a failure: the draft is kept, nothing is resent, and a started terminal appears through the existing listing and restoration. SC-004, VC-06 and VC-14 corrected; no new mechanism.
  - **Fixture isolation (T-3):** the real `claude` on the Product Owner's machine could have been reached by SC-005 step 3 and SC-003 step 5 as written. Now: an agent search-path seam limited to temporary directories, guards (VC-18), and scenario preconditions proving what `claude` resolves to.
  - **Consistency (T-4):** rows not in a recognizable order withhold nothing; the definition is checked against the Plan–Sandbox loop and the implementation iteration.
  - **Scope and effort:** five parent slices (a foundation slice replaces revision 3's separate rules slice); about 15 to 25 % more than revision 3, about 60 to 75 % more than revision 2, an estimate. No Issue registered. Tasks and Implement not started; nothing committed.
- **2026-12-12: Plan revision 4 and Specification revision 4 approved by the Product Owner; Plan `Completed`, Sandbox `Completed`.** The Product Owner accepted all eight decisions (UD-1 to UD-8) and the four review corrections (T-1 to T-4), and asked for no further planning or visual exploration. Next: `/rdd-tasks` from plan revision 4 (five parent slices, section 8), when the Product Owner invokes it. Tasks and Implement not started; nothing committed.
- **2026-12-12: `/rdd-tasks` wrote revision 1 of the breakdown; Tasks `Awaiting Approval`** ([03-tasks.md](./03-tasks.md): five parent slices; every FR, AC, VC and SC assigned). It keeps plan section 8's content and changes its cut ("Sequencing decisions"): the foundation refinements go first, the Agents declarations join the server dispatch, and continuing a conversation is its own slice. It also names one consequence the plan does not: the Sandbox's `rootedTrees.ts` wrapper is removed from its two cases once the foundation roots trees. No Issue registered; no Product Methodology obligation or Show-Runner profile applies. Implement not started; nothing committed.
- **2026-12-12: Tasks approved by the Product Owner; stage `Completed`.** Approved: the five slices, all four sequencing decisions and the removal of the redundant Sandbox tree-rooting wrapper. Added by the Product Owner: after slice 1 passes its automated verification, implementation stops for their visual inspection of the foundation before slice 2 (a visual approval checkpoint, not a test scenario), and the approved Sandbox appearance is preserved in both affected cases. Implement not started; nothing committed, pushed or published.
- **2026-12-12: `/rdd-implement` built slice 1 and passed its automated verification** ([03-implementation-log.md](./03-implementation-log.md)); Implement `Awaiting Approval` at the Product Owner's visual checkpoint. Both Sandbox cases' static drawing is identical without the tree-rooting wrapper. Two things to judge at the checkpoint that the approved case did not show: the longitude lines that made the planetary turn readable are not drawn on the all-grass ground, and at 1024 × 700 Ongoing's sign reaches under the terminal placeholder cloud. Nothing committed, pushed or published.
- **2026-12-12: the Product Owner approved slice 1's visual result** and authorized slices 2 to 5 without intermediate checkpoints, the full `npm test` after slice 5, and deferring the six by-hand scenarios.
- **2026-12-12: `/rdd-implement` stopped in slice 2 at the two-attempt circuit breaker** ([03-implementation-log.md](./03-implementation-log.md)): two new program-session tests and one existing server guard await one more run. Slices 3 to 5 not started; nothing committed, pushed or published.
- **2026-12-13: the Product Owner directed an overnight run** (any tests may be run; implement as much as possible). `/rdd-implement` wrote slices 3 to 5 and finished slice 2; the full `npm test` passed (4,413 of 4,413). Slices 4 and 5 stay unchecked until the by-hand scenarios, none of which has been performed; `Q-018` registered. Nothing committed, pushed or published ([03-implementation-report.md](./03-implementation-report.md)).
- **2026-12-13: Product Owner decision: an empty `stories/` folder must be enterable,** so that the first Story of a newly registered version can be created through Studio. Applied as a minimal correction: it opens only where the New Story action stands (FR-005's placement, unchanged). Other empty folders stay closed (Story `v2/008`), and Reconcile should record this exception. The real repair workshop's interaction is left as is for the Product Owner to judge in the browser; `Q-018` stays separate.
- **2026-12-13: by-hand testing, two visual corrections asked by the Product Owner and applied** ([03-implementation-log.md](./03-implementation-log.md)): the city sign's name is readable at dawn and dusk (a defect from Story `v2/007`), and in the corner the back sign stands as far from the left as from the bottom. SC-001 is not yet reported.
- **2026-12-13: by-hand scenarios SC-002 to SC-006 accepted by the Product Owner** ([TEST-STATUS-by-hand.md](../../../../../tests/status/TEST-STATUS-by-hand.md)). SC-001 was run and led to corrections; its pass is not yet confirmed. The corrections made during testing are in [03-implementation-log.md](./03-implementation-log.md); the full test suite has not run since them.
- **2026-12-13: Product Owner decisions on a terminal cloud redesign, as a direct UI improvement without a new Story** (Sandbox case `09-terminal-cloud`; not yet in Studio). The Porthole design chosen; a wrap control; and a button that puts `/effort` at a command terminal's prompt **without Enter**. The last narrows FR-017 and BR-11 (Studio types nothing into a running session): applying it in Studio changes this Story's approved behavior, and Reconcile must record what was actually applied by then.
- **2026-12-13: the Porthole terminal cloud, its wrap key and `/effort` button, and the letter's earlier-conversation rows are in Studio**, at the Product Owner's direction and without a new Story ([03-implementation-log.md](./03-implementation-log.md)). This narrows FR-017 and BR-11 (text is pasted, never sent, at a running session's prompt) and redraws UD-7's cloud; Reconcile must record both. The by-hand results for SC-002 to SC-006 predate it.
- **2026-12-13: the Product Owner approved all changes and authorized testing.** Full `npm test` passed (4,437 of 4,437), slice 4 is complete, and SC-001 was walked by the agent with the expected result; slice 5 waits for the Product Owner's word on SC-001 ([03-implementation-log.md](./03-implementation-log.md)).
- **2026-12-13: the Product Owner stated that SC-001 passes; slice 5 is complete and Implement `Completed`.** Ready for `/rdd-reconcile`, not started; nothing committed.
- **2026-12-13: `/rdd-reconcile` stopped before closure; nothing written to Fundamental, the registries or the version hub.**
  - **A-1 (NFR-2, AC-026; blocking).** The `studio-terminal` disclosure (`tools/distribution/contract/PLATFORMS.md` and `required-disclosures.json`) says "Studio types nothing into a running terminal". Since the `/effort` **Change** button, Studio puts `/effort` at a running session's prompt (not sent). The statement is untrue.
  - **A-2 (FR-024, AC-024; blocking).** No automated contrast assertion covers the Porthole's header, effort control, wrapped form or keys, or the conversation rows' accent. Measured once during the audit: every text pair is at least 4.5:1; the dark wrap key's icon is 4.44:1 (icons need 3:1).
  - **Recorded as approved changes at closure, unless the Product Owner objects:** the wrapped cloud repeats rows read from the terminal's screen and leaves out a framed prompt (FR-025, AC-025 and "output is never read or parsed"); a conversation is marked **Suggested** (FR-013, BR-11: Studio recommends no destination); the `/effort` button (FR-025, BR-11).
  - **Limitation:** `/effort` was never tried against a real Claude Code (RA-1 did not cover it).
- **2026-12-13: the Product Owner approved the four decisions** (correct the disclosure; add the contrast test; screen content may be read solely to draw the wrapped cloud's compact preview, with no semantic analysis, storage, methodology decision or automated action from it; the newest normally ended conversation may be marked Suggested, nothing selected or resumed), with affected tests only. **Reconcile `Completed`** ([04-reconcile.md](./04-reconcile.md)). The effort Change control is not verified against a real Claude Code. Nothing committed.
