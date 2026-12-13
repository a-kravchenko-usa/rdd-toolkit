# 010-visual-command-integration — Tasks (Vertical Slices)

Revision 1 (2026-12-12), **approved by the Product Owner on 2026-12-12**, including the four sequencing decisions and the removal of the redundant Sandbox tree-rooting wrapper. With the approval the Product Owner added one checkpoint: a **visual approval of slice 1 before slice 2**, with the approved Sandbox appearance preserved in both affected cases.

**Inputs:**
- [01-spec.md](./01-spec.md), approved revision 4: 31 FR, 32 AC.
- [02-plan.md](./02-plan.md), approved revision 4: cited as "plan §x"; checks VC-01 to VC-18; scenarios SC-001 to SC-006.
- [02b-sandbox-notes.md](./02b-sandbox-notes.md), Sandbox `Completed`: the approved case `apps/sandbox/src/experiments/v2/010-visual-command-integration/` is the visual and behavioral reference ("Final approval" as corrected by "Final alignment").

## Conventions

- **Tests run only through `npm test`**, which records them in `tests/status/TEST-STATUS.md`. A new or moved test is confirmed to appear there.
- **"Standard gate"** means these commands, each run on its own with its own observed exit status: `npm run build`, `npm run typecheck`, `npm run lint`, then `npm test -- --workspace <the slice's workspaces and the dependents the repository's selection reports>`. An Onion expected to exceed ten minutes is put to the Product Owner first. The **full `npm test` runs only on the Product Owner's explicit authorization**, asked for in slice 5.
- **Circuit breaker:** two failed attempts per failing test, then stop and report (`TEST_METHODOLOGY.md` §4).
- **Verification runs after the whole parent slice.** Sub-slices are code checkpoints; tests are written in the sub-slice that creates the behavior and run at the parent gate.
- **Entry condition.** Sub-slice 1.1 records the current commit and a baseline run of the Studio, Agents, Sandbox and distribution suites in `03-implementation-log.md`. Failures already present are classified there, not fixed by this Story. Uncommitted work is preserved; nothing is committed or pushed unless the Product Owner asks.
- **Assertion change register.** Every changed assertion is recorded in `03-implementation-log.md` with its old value, new value and the approved behavior change behind it, in the slice that causes it. No assertion is weakened.
- **No real agent, model call or real login** (NFR-6). Tests and scenarios use the fixture agent only.
- **By-hand scenarios** are run by the Product Owner in their browser on a synthetic project and recorded in `tests/status/TEST-STATUS-by-hand.md`. The agent prepares the fixture and the steps, drives no browser, and claims no scenario it has not seen reported as passed.
- **Sandbox isolation:** code is ported from the approved case; no production package imports the Sandbox.
- **Product Owner visual checkpoint after slice 1** (added with the Tasks approval): once slice 1's automated verification passes, implementation stops and presents the visual foundation for inspection. Slice 2 does not start, and slice 1 stays unchecked, until the Product Owner approves the look. This applies to a run of all remaining slices too. It is a visual approval, not a test scenario.
- **Other stop points for the Product Owner** (nothing is applied before the answer): a corner carry that cannot reproduce the approved composition (plan §2.10.2); a shape module the page and server builds cannot share (PD-6); a visual departure from the approved case; a need for a new dependency, message type or abstraction beyond the plan; a test that can only pass by weakening it; SC-004 after slice 4; the full `npm test` and the other five scenarios in slice 5.
- **Product Methodology:** `PRODUCT_METHODOLOGY.md` holds only its heading, so no obligation applies to any slice. **Show-Runners:** `knowledge/fundamental/show-runners/` does not exist, so no profile applies. **Data classifications:** the project defines none; each "Data" line states the data touched.
- **Issues:** none registered by this breakdown; no `Known Behavior` decision applies. `Q-006`, `Q-007`, `Q-013`, `Q-017` and `RB-002` stay as they are.

### Sequencing decisions (approved 2026-12-12)

The five slices keep plan §8's content and change its cut:

1. **The visual foundation refinements go first** (plan §8's slice 3). They depend on nothing, the Product Owner sees them at once, and the plan's largest uncertainty (carrying the corner placement through navigation) is met before anything is built on it.
2. **The Agents declarations join the server dispatch** (plan §8's slices 1 and 2): alone they are a layer with nothing that uses them.
3. **Continuing a conversation becomes its own slice** (slice 4), end to end from the conversation book to the composer's list. Its safety properties (one start, no running agent touched) are then verified on their own.
4. **One consequence of plan §2.10.2, not named in the plan:** once tree rooting is in the foundation, the Sandbox's `rootedTrees.ts` wrapper would sink the same trees twice. Slice 1 removes the wrapper from the two cases that use it (the approved case and `08-planet-placement`), so they look as they do now.

**Interim states, stated once.**
- After slice 2 the server dispatches but the page offers nothing. The conversation list is empty, so every `continue` destination is refused as unknown.
- After slice 3 only the four creation and defect entry points exist, and the composer shows "continue a conversation" as unavailable because the list is still empty. Story commands arrive with slice 5.
- No scenario runs against an interim state, and nothing is released from one.

## Slice List

- [x] **1. The slim terminal cloud and the planet in the corner (FR-031; UD-7, UD-8; plan §2.10)**
  - **Scope:**
    - `world/chrome/cloud/slimCloudShape.ts`, ported unchanged from `apps/sandbox/src/experiments/04-two-cities/slimCloud/`, exported through `world/index.ts`.
    - `page/terminal/TerminalCloud.tsx` draws the slim frame for every open terminal cloud, with the optional `from` box (PD-13), keeping every behavior listed in plan §2.10.1. The placeholder cloud and the document window are unchanged.
    - `world/layout/corner.ts` (the case's `planetCorner.ts` as a foundation function), carried through scrolling, the planetary turn, the live changes, the open country, the back signs, hit-testing, culling and the sky.
    - `surface: 1` in every scene Studio draws; the rooting rule in `look/pastel/environment.tsx`; the Sandbox wrapper removed (sequencing decision 4).
    - **Preserved:** the approved case and `08-planet-placement` keep their approved Sandbox appearance.
    - **Demo:** Studio on an existing synthetic project shows the planet in the bottom-left corner on grass, with rooted trees, in both cities and at every level; a terminal opens in the slim cloud and moves, resizes, closes and restores as before.
  - **Dependencies:** None.
  - **Requirements:** FR-031, FR-024 (these refinements); AC-032, AC-024 (the slim cloud's renders).
  - **Data & Classifications:** None: drawing and layout only.
  - **Cross-Cutting:** Accessibility (focus escape and reduced motion kept); Sandbox isolation; Story `v2/007`'s approved foundation is amended only as BR-9 states. Page size reported. Not applicable: server, protocol, distribution contents, disclosures.
  - [x] **1.1 Entry condition:** the commit and baseline runs, in `03-implementation-log.md`.
  - [x] **1.2 The slim cloud:** the shape, then `TerminalCloud.tsx` with the emulator fitted to `slimTextBox`, and `from`.
  - [x] **1.3 The corner placement:** `corner.ts` and the carry through the navigation, the live changes, the open country and the sky. Stop and report if the approved composition cannot be reproduced.
  - [x] **1.4 Ground and trees:** `surface: 1`, the rooting rule, the Sandbox wrapper. Before the wrapper is removed, the two cases' static tree markup is captured; after removal it must be identical, recorded in `03-implementation-log.md`.
  - [x] **1.5 Tests (VC-17):** geometry at 1024 × 700 and 1440 × 900, the tree bases, the static renders; existing geometry assertions updated through the register.
  - **Verify (after full parent slice):** Standard gate on `apps/studio`, `apps/sandbox` and dependents. **VC-17**; the existing terminal-cloud, terminal, navigation and foundation suites pass, changed only where they state the old geometry; the two Sandbox cases' tree markup unchanged. Scenarios: **None**: no scenario is complete at this slice (SC-001 and SC-003 read these refinements at slice 5).
  - **Product Owner visual checkpoint (after the automated verification passes; before slice 2):** stop and present, for inspection:
    - Studio on the synthetic project of `ongoing-fixture.mjs`: both cities, their root and nested levels, a Story level, and a terminal in the slim cloud, in light and dark;
    - the two Sandbox cases, `#/v2/010-visual-command-integration` and `#/08-planet-placement`, with their approved appearance.

    The decision is recorded in the implementation log and the Story hub. A rejected look is redrawn within this slice and presented again. No entry is made in `TEST-STATUS-by-hand.md`.
  - **Show-Runners (after tests pass):** None: no profile exists.

- [x] **2. A new agent session can be dispatched (server, end to end over the channel; plan §2.2 to §2.4, §4)**
  - **Scope:**
    - `packages/agents`: `sessionChoices`, `sessionIdentity` and `describeSessionInvocation`, with the Claude Code declarations (PD-2).
    - `apps/studio` depends on `@rdd-toolkit/agents` (PD-3).
    - The terminal registry and session accept a `program` (FR-016, OQ-7); `SessionItem.started`.
    - `server/commands.ts`: availability (FR-002), `preview`, `dispatch` to a **new** session with every technical check of plan §2.3, the fresh reading of the version status, the agent search-path seam.
    - The shared target-shape module (PD-6).
    - The five messages of plan §4 with their full closed validation; `conversations` is empty until slice 4.
    - The disclosures for starting the recorded agent (prompt, model, effort and identity visible to process listings) and the distribution inventory and graph, updated from the actual build.
    - The fixture agent, added to `ongoing-fixture.mjs`, and its isolation guards.
    - **Demo (by integration test):** a real Studio instance takes a channel client's dispatch and starts the fixture agent in a new terminal with exactly the adapter's arguments; every refusal starts nothing.
  - **Dependencies:** no code dependency; starts only after slice 1's Product Owner visual approval.
  - **Requirements:** FR-001 to FR-003, FR-005 (re-check at dispatch), FR-012, FR-014 (declarations and arguments), FR-015, FR-016, FR-018, FR-020, FR-021, FR-025, FR-026, FR-027, FR-028; AC-001, AC-002, AC-003, AC-005, AC-012, AC-014, AC-015, AC-016, AC-018, AC-020, AC-021, AC-025, AC-026, AC-027, AC-028, AC-029 (each for the server's part).
  - **Data & Classifications:** the user's prompt text and model and effort choices (to the server and the agent's arguments only, never stored or logged); the session-identity UUID (server memory, agent argument); the manifest and Skill file existence, and the version status (read only).
  - **Cross-Cutting:** Shared Core (manifest through Core; invocation and detection through Agents, no copy); Agent independence (existing login; no permission, approval, sandbox or configuration argument); Project isolation (canonical root, no file written); Local-first and version-control independence; Methodology authority (no Skill parsed, no guidance on the server); Distribution integrity; NFR-3 bounds. Not applicable: any drawing.
  - [x] **2.1 Agents declarations (VC-01),** with Story `v1/004` AC-016's test updated.
  - [x] **2.2 Program sessions** in the registry and session (VC-03).
  - [x] **2.3 Availability and the shape module** (VC-02).
  - [x] **2.4 Protocol and dispatch:** validation, `preview`, the ordered checks, `dispatch-result`, the dispatch finishing whatever the connection does.
  - [x] **2.5 Fixture agent and isolation** (VC-18): the search-path seam, the harness guards, the fixture's recording of arguments outside the project.
  - [x] **2.6 Disclosures, distribution and measurement** (VC-13).
  - [x] **2.7 Integration and guard tests** (VC-04, VC-10, VC-11, VC-14, their new-session and server parts).
  - **Verify (after full parent slice):** Standard gate on `packages/agents`, `apps/studio` and dependents (`apps/cli`, `tools/distribution`). **VC-01, VC-02, VC-03**; **VC-04** (all but the conversation causes); **VC-10** (server side); **VC-11** (no ending operations, no output read, no model or effort word in Studio, the import rules, no Git, the sentinel text and choices found nowhere); **VC-13** (Send to terminal-listed time, page size, disclosures, inventory); **VC-14** (new session, unknown outcome included); **VC-18**. Scenarios: **None**: a backend and protocol slice with nothing visible.
  - **Show-Runners (after tests pass):** None: nothing user-facing and no profile exists.

- [x] **3. Start a command from the world: the Paper Flight composer and the four creation and defect entry points (plan §2.5, §2.6, §2.8)**
  - **Scope:**
    - `page/commands/`: `composer.ts` (text rules, preview revisions, the Send states with `unknown`), `PaperComposer.tsx`, `PaperFrame.tsx`, `paper.ts`, `paperTiming.ts` (1,260 ms send) and `flight.ts`, ported from the case without its Sandbox tooling.
    - `objects/actions.tsx`: `unbuiltWorkshop`, the ghost shed.
    - `ongoing.ts`, `city.ts`, `CityWorld.tsx`: the ghost building with its FR-005 placement and caption words, the launchpad, the unbuilt workshop and the real workshop's action, named as actions and outside volumes, counts and breadcrumbs.
    - The composer's destination (new session, model, effort), the started and refused words, the cloud growing from the airplane's vanishing point, and focus.
    - **Demo:** on the fixture, "New Story" opens the sheet; Send folds it into an airplane, the slim cloud arrives with focus, and the construction site rises when the fixture writes the Story. New Version and Report a defect work the same way.
  - **Dependencies:** 1, 2.
  - **Requirements:** FR-001, FR-005, FR-007 to FR-012, FR-014, FR-018 (words and unknown outcome), FR-019 to FR-024, FR-026, FR-027, FR-030 (composer and arrival); AC-001, AC-005, AC-007 to AC-012, AC-014, AC-019 to AC-024, AC-026, AC-027, AC-029, AC-031.
  - **Data & Classifications:** the draft text and choices (page memory only); version statuses and `fixes/` presence already held by the page.
  - **Cross-Cutting:** Filesystem truth (no pending or optimistic object; an action never changes its look); Accessibility (native buttons with stated names in the entries' list, labelled sheet, polite announcements, focus entry and return, reduced motion); Local-first (no storage, no new network); no copy of the adapter's composition in the page. Page size reported. Not applicable: distribution contract (page assets only).
  - [x] **3.1 Composer logic** (`composer.ts`) and its tests (VC-06).
  - [x] **3.2 The paper sheet, its movements and the flight controller** (VC-16).
  - [x] **3.3 The ghost shed and the action entries** (VC-08, VC-09), updating Story `v2/009`'s "no action object" guard through the register.
  - [x] **3.4 Dispatch wiring:** `connection.ts`, the outcome words, the terminal's arrival and focus.
  - [x] **3.5 Component and guard tests** (VC-11 page part, VC-12).
  - **Verify (after full parent slice):** Standard gate on `apps/studio`, `apps/sandbox` and dependents. **VC-06, VC-08** (action entries and placement), **VC-09** (ghost shed, sheet states, action drawings unchanged by a dispatch, contrast, object guard), **VC-11** (page composes no command; nothing in browser storage), **VC-12**, **VC-16** (composer and arrival). Scenarios: **None**, with rationale: SC-004 needs the continuation list of slice 4, and SC-005 and SC-006 need the board of slice 5. The Product Owner may try the composer on the fixture (optional, not a gate).
  - **Show-Runners (after tests pass):** None: no profile exists.

- [x] **4. Continue an ended conversation (plan §2.3, §2.5; PD-1 D)**
  - **Scope:**
    - `server/commands.ts`: the conversation book (states from Studio's own facts, 64 entries, memory only), atomic reservation, the `--resume` start, `conversations` in `commands`, the continuation's `dispatch-result`.
    - The composer's "Continue a conversation" list with state words, unavailable reasons and the forced-end caveat; no model or effort for it; no fallback between destinations.
    - The disclosure for resuming, with the concurrent-resume caveat.
    - **Demo:** on the fixture, start a command, try to continue while it runs (refused, "end it first"), end it, continue it: one new terminal resumes the same identity.
  - **Dependencies:** 2, 3.
  - **Requirements:** FR-010, FR-011, FR-013, FR-014, FR-017, FR-018, FR-020, FR-023, FR-025 to FR-027; AC-011, AC-013 to AC-015, AC-017 to AC-020, AC-023, AC-025, AC-026, AC-028, AC-029.
  - **Data & Classifications:** conversation identities (server memory and agent argument only), opaque page identifiers, each conversation's command and how its agent ended.
  - **Cross-Cutting:** Agent independence (no agent is ever ended to continue it; no channel, bridge or background session); Accessibility (states in words); NFR-3 (refusal releases the reservation); privacy (nothing persisted). Page size reported.
  - [x] **4.1 The book, its states and reservation** (VC-05).
  - [x] **4.2 The resume dispatch and its refusals** (VC-04, VC-10, VC-14 continuation parts).
  - [x] **4.3 The composer's list and words** (VC-06, VC-12).
  - [x] **4.4 Disclosure, guards and the continuation measurement** (VC-11, VC-13).
  - **Verify (after full parent slice):** Standard gate on `apps/studio`, `tools/distribution` and dependents. **VC-05**; **VC-04, VC-06, VC-10, VC-12, VC-14** (continuation parts); **VC-11** (no code ends an agent; no command reaches a session's input); **VC-13** (continuation time, disclosure). Scenario: **SC-004** (Interruption, stopping and reload).
  - **Show-Runners (after tests pass):** None: no profile exists.

- [x] **5. The Story Actions Board and its guidance (plan §2.5 to §2.8; PD-9, PD-11, PD-12)**
  - **Scope:**
    - `page/commands/guided.ts`: the availability matrix and the suggestion (plan §2.7.2, §2.7.3), each rule citing its Skill gate; imported by the board only.
    - `storyActionsBoard` and the stage marks in the foundation; one slot per recognized Story level between the console and the specification; its "Story actions" entry after the console.
    - The expanded dialog, Run controls, veil, Escape and focus rules; fold before the composer opens; one composer at a time; the Story's path pre-filled (`--story <path>` for Specify).
    - The fixture's further versions and Stories for SC-001 to SC-006.
    - **Demo:** at a Story, the board shows the six stages with what is offered, needs direction or is unavailable and why; Run Plan starts it, in a new session or an ended conversation.
  - **Dependencies:** 3, 4.
  - **Requirements:** FR-001, FR-004, FR-006, FR-010, FR-018, FR-021, FR-023, FR-024, FR-028 to FR-030; AC-001, AC-004, AC-006, AC-010, AC-018, AC-021, AC-023, AC-024, AC-027, AC-028, AC-030, AC-031.
  - **Data & Classifications:** the six recorded stage rows, the version status and the installed command set (read only); Story paths as pre-fill.
  - **Cross-Cutting:** Methodology authority (UD-1: graphical guidance only; no server import, no refusal; `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md` and methodology resources unchanged); no inference from uncertain records; Accessibility (labelled dialog, named Run buttons, reduced motion, lamp included). Page size reported.
  - [x] **5.1 `guided.ts`** and its exhaustive tests (VC-07, VC-15).
  - [x] **5.2 The board drawing and its slot** (VC-08, VC-09); the console keeps no command controls.
  - [x] **5.3 The dialog, entries' list and dismissal** (VC-12).
  - [x] **5.4 The hand-over to the composer** (VC-16).
  - [x] **5.5 Fixture variants, the UD-1 guards and integration check** (VC-11, VC-15).
  - **Verify (after full parent slice):** Standard gate on `apps/studio`, `apps/sandbox` and dependents, then the **full `npm test`** on the Product Owner's authorization. **VC-07, VC-08** (board slot and entry), **VC-09** (the board at its progress points), **VC-11** (UD-1 guards), **VC-12, VC-15, VC-16** (board sequencing). Scenarios: **SC-001, SC-002, SC-003, SC-005, SC-006**.
  - **Show-Runners (after tests pass):** None: no profile exists.

## Scenario runbook (fixture isolation; plan §7.2, NFR-6)

For SC-001 to SC-006. The fixture script prints the project directory and the fixture `bin` directory; slice 2 fixes the fixture agent's command words, which are added here when it is built.

In a new terminal in the repository, run these one at a time:

```bash
npm run build
```

```bash
export PROJECT="$(mktemp -d)"
```

```bash
node apps/studio/test/fixtures/ongoing-fixture.mjs "$PROJECT" --commands
```

```bash
export NODE_BIN="$(command -v node)" REPO="$PWD"
```

```bash
export PATH="<fixture-bin>:/usr/bin:/bin:/usr/sbin:/sbin"
```

```bash
command -v claude
```

**Stop unless this prints exactly `<fixture-bin>/claude`.** Then launch:

```bash
"$NODE_BIN" "$REPO/apps/cli/bin/rdd.js" --cwd "$PROJECT" studio
```

- **SC-005 step 3:** stop Studio, set `export PATH="/usr/bin:/bin:/usr/sbin:/sbin"`, check that `command -v claude` prints **nothing**, then launch again.
- **Inside Studio's terminals,** run the fixture only by its absolute path, never as `claude`.
- **Fixture agent's command words** (added at slice 2): `plan` records Plan `In Progress` in the Story of its prompt; `story 004-export-csv` creates that Story in v2; `version v4` creates a version; `fixes Q-010-x` creates a fix workspace; `say <words>` prints them; `/exit` (or `/exit 1`) ends. A file `version-delay` in `<fixture-bin>` holding milliseconds delays its version answer (SC-004).

## Coverage

| Slice | FR | AC | VC | SC |
|---|---|---|---|---|
| 1 | 024, 031 | 024, 032 | 17 | — |
| 2 | 001–003, 005, 012, 014–016, 018, 020, 021, 025–028 | 001–003, 005, 012, 014–016, 018, 020, 021, 025–029 | 01–04, 10, 11, 13, 14, 18 | — |
| 3 | 001, 005, 007–012, 014, 018–024, 026, 027, 030 | 001, 005, 007–012, 014, 019–024, 026, 027, 029, 031 | 06, 08, 09, 11, 12, 16 | — |
| 4 | 010, 011, 013, 014, 017, 018, 020, 023, 025–027 | 011, 013–015, 017–020, 023, 025, 026, 028, 029 | 04–06, 10–14 | 004 |
| 5 | 001, 004, 006, 010, 018, 021, 023, 024, 028–030 | 001, 004, 006, 010, 018, 021, 023, 024, 027, 028, 030, 031 | 07–09, 11, 12, 15, 16 | 001–003, 005, 006 |

- **FR:** all of FR-001 to FR-031 are in at least one slice.
- **AC:** all of AC-001 to AC-032 are delivered and verified by at least one slice.
- **VC:** all of VC-01 to VC-18 are assigned.
- **SC:** all of SC-001 to SC-006 are assigned, each to the slice where its last step becomes possible.
