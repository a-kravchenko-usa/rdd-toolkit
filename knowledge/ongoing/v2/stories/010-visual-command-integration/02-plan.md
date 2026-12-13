# 010-visual-command-integration — Technical Plan

Revision 4, 2026-12-12, **approved by the Product Owner on 2026-12-12** (final). It applies the Product Owner's final decisions on revision 3: all eight outstanding decisions (UD-1 to UD-8) are resolved by the Product Owner, and four technical review findings are corrected (section 0.1). Every decision of revisions 2 and 3 that section 0.1 does not name stands unchanged.

Revision 3, 2026-12-12, was a targeted refinement after Sandbox: it aligns the approved revision 2 with the Sandbox case the Product Owner approved on 2026-12-12 as the visual and behavioral reference ([02b-sandbox-notes.md](./02b-sandbox-notes.md), "Final approval"). Section 0 lists what changed and why. Every decision of revision 2 that is not named there stands unchanged.

Revision 2, 2026-12-12, was **approved by the Product Owner on 2026-12-12**, conditional on RA-1, which passed the same day (section 7.4).
- **Approved:** the Product Owner approved PD-1 (alternative D, with the specification amendments, now spec revision 3) and PD-2 to PD-8.
- **Clarifications applied** in revision 2:
  - the preview is composed by the adapter on the server (PD-4, revised);
  - reservation is atomic (2.3);
  - the version status is re-read at dispatch (2.3);
  - normal and forced ends are distinguished, and running agents are never terminated (2.3).
- **RA-1:** authorized, and run before implementation (section 7.4).

- **Input:** the approved [01-spec.md](./01-spec.md) revision 4 (31 FR, 32 AC, 12 BR, 7 NFR, 34 EC; OQ-1 to OQ-16 decided; section 2.9).
- **Sources read:**
  - the Story hub;
  - `DEVELOPMENT_METHODOLOGY.md` (record contracts, Story stages);
  - `TEST_METHODOLOGY.md`;
  - `PRODUCT_METHODOLOGY.md`, which is empty;
  - the hub's tags;
  - Claude Code's official documentation and the installed `claude` 2.1.96 ([research note](./research-fr-017-session-delivery.md));
  - the code named below. This was targeted reading, and nothing was changed.
- **Not used:** no model was called, and the roadmap was not read (BR-10).

**Mode:** revisions 3 and 4 are a **refinement after Sandbox** (the Plan–Sandbox loop of the methodology's Stage 3). Revision 2 was a revision of an unapproved plan; section 2.1 keeps the FR-017 alternatives as the record of that decision.

**Revision 3 also read:** the approved Sandbox case's code (`apps/sandbox/src/experiments/v2/010-visual-command-integration/`, with the shared `05-architecture-gallery/constructionBoard.tsx` and `04-two-cities/slimCloud/`), the Stage 1 to 6 and record-contract sections of `DEVELOPMENT_METHODOLOGY.md`, the entry gates of the installed stage Skills (`rdd-specify`, `rdd-plan`, `rdd-sandbox`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile`), `AGENTS.md` §6, and Studio's entries' list (`CityWorld.tsx`, `studio.css`) and terminal restoration (`technical/studio.md`).

**Revision 4 also read:** the case's timing code (`paperTiming.ts`, `useCommandFlight.tsx`, `commandComposer.tsx`, `StoryActionsBoard.tsx`, `storyActionsBoard.css`), its planet and ground (`planetCorner.ts`, `rootedTrees.ts`, the case's `index.tsx`), the slim cloud (`04-two-cities/slimCloud/`), Studio's `WorldLayout.tsx`, `terminal/TerminalCloud.tsx`, `CityWorld.tsx`, the foundation's `geometry.ts`, `scene/useNavigation.ts` and `look/sky.ts`, Agents' `detection.ts`, the terminal test harness (`apps/studio/test/terminal-harness.ts`), and the Stage 5 implementation-iteration rules of `DEVELOPMENT_METHODOLOGY.md`.

## 0. Revisions 3 and 4: the approved Sandbox and the Product Owner's decisions

### 0.1 Revision 4: the Product Owner's final decisions and the review corrections

**All eight outstanding decisions are resolved by the Product Owner (2026-12-12).** The consolidated Sandbox case remains the approved visual and behavioral reference.

| # | Product Owner's decision | Effect on this plan |
|---|---|---|
| UD-1 | Keep `AGENTS.md`, the Development Methodology and the record contracts unchanged, **and** keep the board's disabled Run buttons. Availability is graphical interface guidance, not methodological enforcement: Studio is a graphical interface that makes the methodology easier to learn; the board's actions are contextual shortcuts that compose and send prompts through the existing terminal; disabling one never prohibits the command; Studio never executes the methodology, advances stages or approves artifacts. No server-side methodology enforcement layer and no methodology-based dispatch refusal; the approved technical validation, security checks and fresh target validation stay; manual terminal use stays unrestricted. Neither option A nor B of revision 3. | Step 5a and the `no-longer-offered` refusal class are **removed** (2.3, 2.7.6, 4). The rules live in the page only (`page/commands/guided.ts`), imported by no server module (2.7.5). Section 2.7.7 records the decision. |
| UD-2 | Specify `Awaiting Approval`: withheld in the board. | Matrix as recommended (2.7.2). |
| UD-3 | Tasks after implementation began, outside a recognizable round: available, with the Product Owner's direction needed. | As recommended. |
| UD-4 | Implement after `Completed`: available where the methodology permits. | As recommended. |
| UD-5 | A reconciled Story: all six withheld. | As recommended (rule 4). |
| UD-6 | Sandbox after `Skipped`: available. | As recommended. |
| UD-7 | Adopt the approved **slim terminal cloud** in production, for every terminal cloud, keeping its terminal behavior. No further visual discussion. | New 2.10.1; replaces revision 3's "frame unchanged" (2.6). |
| UD-8 | Adopt the approved **planet placement** (bottom-left), orientation, visible arc, **grass-covered ground** and **rooted trees** from the actual Sandbox configuration; targeted amendments to the visual foundation are authorized and belong to this Story. | New 2.10.2; removed from "not carried" (sandbox notes). |

**Review corrections.**

| # | Finding | Correction |
|---|---|---|
| T-1 | **Animation timings.** Revision 3 and the notes' final table give the send movement as **910 ms**. The case's code (`paperTiming.ts`, `sendSchedule`) gives **1,260 ms**: form out 60, folds 120 + 130 + 120 + 130 with three 50 ms gaps, a 50 ms pause on the airplane, and the 500 ms flight. The 350 ms "Sending…" pause is a separate mock wait (`commandComposer.tsx`) that this total never included; 910 came from subtracting it a second time. Every other length matches the code: open 586 (`max(540, 0.4 × 540 + 370)`, the form fading in over its last 60 ms), cancel 380 (200 + 0 + 180), cloud 550, board 620 to unfold and 465 to fold (three quarters), each scaled by the share of the way left; the lamp breathes over 6 s; hover lifts the board 3 px. | 2.8, FR-030, NFR-4, VC-16 and the sandbox notes corrected to the code, which is authoritative. |
| T-2 | **Dispatch outcome uncertainty.** Revision 3's SC-004 expected "no process exists" after a connection loss, and its send state machine treated a lost connection like a refusal. The server continues a dispatch whatever the page's connection does, so a lost connection or missing answer is an **unknown outcome**, not a failure. SC-004's "disconnect the network" also could not drop a loopback channel. | A third outcome, `unknown`, in the Send state machine (2.5, 2.8): the text and choices are kept, no movement plays, nothing is resent, and the started terminal, if any, is found through the existing terminal listing and restoration (`SessionItem.started`) and the conversation's state. No new message, request matching or execution mechanism (2.3, VC-06, VC-14, SC-004). |
| T-3 | **Fixture-agent isolation.** The real `claude` is installed on the Product Owner's machine (`~/.local/bin`). Revision 3's SC-005 step 3 ("relaunch Studio without the fixture") would let detection find it, and SC-003 step 5 typed `claude` in a Studio terminal, whose login shell can restore the user's own path. The existing harness puts a tripwire `claude` first on the shells' `PATH`, which detection would also find. | An explicit agent search-path seam for `server/commands.ts` in tests, composed only of the test's temporary directories; guards; scenario preconditions that prove what `claude` resolves to; fixtures run by absolute path (7.2, VC-18, SC-001 to SC-005). |
| T-4 | **Guided availability consistency.** Revision 3 judged inconsistent rows command by command, so hand-edited or contradictory rows (SC-003's Story 006: Plan `Not Started`, Tasks `Completed`) still withheld commands. | Rows **not in a recognizable order** (a combination no methodology path produces, defined in 2.7.1) withhold nothing, like unreadable rows. Checked against the Stage 3 loop and the Stage 5 iteration so that no legitimate iterative state is misread (2.7.2, 2.7.3, VC-15). |

### 0.2 Revision 3: what the approved Sandbox changes

**What is approved.** The Product Owner approved the consolidated Sandbox case as the visual and behavioral reference for production, kept their latest refinements, and asked for no further visual exploration. The approved experience is recorded in [02b-sandbox-notes.md](./02b-sandbox-notes.md), "Final approval". This revision changes only what that experience requires.

**Differences between plan revision 2 and the approved case:**

| # | Revision 2 planned | The approved case | Revision 3 |
|---|---|---|---|
| D-1 | The console's six command controls in the focused-entry chip and the entries' list, with "on the object" left to Sandbox (2.5, FR-006) | A **Story Actions Board** of its own in every Story level, which expands to the six stages and a Run each. The console has **no command panel** and opens the hub document | 2.5, 2.6; spec correction of FR-006 |
| D-2 | Every command stays equally available; guidance only (FR-004, BR-12, "no workflow enforcement" out of scope) | **Methodology-guided availability:** some commands are withheld in the board, others need the Product Owner's direction; the terminal is unaffected | 2.7 (the matrix, graphical guidance only, UD-1); spec revision 4: FR-004, FR-028, BR-1, BR-12, the scope line, new FR-029 |
| D-3 | FR-004 suggests Sandbox **and** Tasks when Sandbox is `Not Started`, and nothing while rows are out of order | Sandbox alone ("run it, or tell it to skip"), because `/rdd-tasks` stops until Sandbox is `Completed` or `Skipped`; during a return from Implement, the round under way | 2.7.3; FR-004 |
| D-4 | The composer is "a floating window in the existing window language" | The **Paper Flight** composer: a letter on a floating sheet, not a window (no title bar, not moved or resized) | 2.5; FR-010, FR-024 |
| D-5 | No movement planned beyond the existing cloud growing from its placeholder | Open, Cancel and Send movements with fixed lengths; the board folds before the composer opens; after Send the cloud comes out of where the airplane vanished | 2.8; new FR-030; FR-019 |
| D-6 | The four controls' words in the chip | Paper's "To / Re / At" header, "Your text", "Where it runs", "Exact command sent" | 5 |
| D-7 | The entries' list holds the action objects | The case shows a visible list as a mock tool; production keeps Studio's list **visually hidden except for the focused entry** (already so, Story `v2/009`), and adds the board's entry to it | 2.5; FR-023 |
| D-8 | The unbuilt workshop's drawing to be chosen | Variant A, the **ghost shed** | 2.6 |
| D-9 | The terminal cloud unchanged | The case's arrival uses the **slim cloud frame** | Adopted for every terminal cloud (**UD-7**, 2.10.1) |
| D-10 | — | The planet in the bottom-left corner, grass all over, trees rooted | Adopted in this Story (**UD-8**, 2.10.2) |

**What stays as approved in revision 2:** Agents' declarations (2.2, PD-2), the dependency `studio → agents` (PD-3), the registry's program sessions, the conversation book, atomic reservation and the dispatch steps (2.3), the shared shape module (2.4, PD-6), the protocol unchanged (4; revision 3's added class is withdrawn under UD-1), the preview per text revision composed on the server (PD-4), the placement words (PD-5), the bounds (PD-7), RA-1 and its limitations (7.4), the disclosures, and the out-of-scope list except the line on enforcement. No backend, adapter, terminal infrastructure or protocol redesign is made, and nothing that the approved case needs requires one.

**The approved experience adds no new technical risk to the dispatch:** the server, the adapter and the terminals behave exactly as revision 2 planned (revision 4 withdraws revision 3's one re-check). What grows is the page and the foundation: a board, a paper composer with its movements, one pure rule module in the page, the slim terminal cloud, and the planet's corner placement with its ground (section 12).

## 1. Summary and classification

The Story adds **one composer and one dispatch** on top of what exists. It is built from four pieces:

1. **Agents** (`packages/agents`): pure, additive declarations in the Claude Code adapter.
   - Its model and effort choices (FR-014).
   - Its session-identity arguments (PD-1).
   - One pure function that composes a session's command line from them.

   `describeInvocation` and `rdd agent` are unchanged.
2. **Studio's server:**
   - The terminal registry learns to start a session whose process is the agent, not the login shell (FR-016, OQ-7).
   - One new module, `server/commands.ts`, discovers availability (FR-002), keeps the record of the conversations Studio started (FR-013), and validates and performs a dispatch (FR-015 to FR-018).
   - Two new channel messages carry this (section 4).
3. **The page:**
   - The **Paper Flight composer** and its movements (FR-010 to FR-014, FR-030).
   - The **Story Actions Board** in every Story level, with its guided availability and suggestion (FR-004, FR-006, FR-029).
   - The three creation placeholders and the real workshops' action, placed by `ongoing.ts` (FR-005, FR-007 to FR-009).
   - The terminal's arrival and focus (FR-019).
4. **The foundation:** two new drawings, the **unbuilt repair workshop** (FR-007, the ghost shed) and the **Story Actions Board** (compact and expanding), settled in Sandbox; and two targeted amendments (FR-031, 2.10): the **slim terminal cloud** with its optional `from` box (UD-7), and the **planet's bottom-left placement with the grass-covered ground and rooted trees** (UD-8).
5. **One pure rule module in the page** (`page/commands/guided.ts`) holding the board's availability matrix and the suggestion (2.7). It is graphical guidance only: no server module imports it, and no dispatch is refused on it (UD-1).

**Surface classification (Test Pyramid Gate):** a **User-Facing Feature / Multi-Step Flow**.
- **Automated layers:**
  - typecheck;
  - unit tests (Agents, the server's availability and validation, the page's composer, flight and guidance logic, the city mapping, the corner placement and the slim cloud's geometry);
  - component tests (the foundation's static markup and contrast);
  - integration tests (a real Studio instance and channel, with **fixture agent executables**);
  - guards;
  - a measurement.
- **By-hand scenarios:** **six**, run by the Product Owner on a synthetic project with a fixture agent (section 7.3). The repository has no browser driver, and none is added (NFR-6).
- **No real agent or model call** is used by any test. Section 7.4 lists the one optional real-agent check, which needs separate authorization.

## 2. Architectural and domain changes

### 2.1 FR-017: the investigation and the alternatives (PD-1)

Full findings: [research-fr-017-session-delivery.md](./research-fr-017-session-delivery.md).

**The answer.** Claude Code provides **no documented, generally available mechanism that delivers a methodology command into a running interactive session** while meeting FR-017 (a) to (e).
- Its interactive sessions take input only from their terminal.
- Streamed input exists only in non-interactive `--print` mode.
- The two documented delivery mechanisms each fail a mandatory property (alternatives A and B below).
- The installed agent here is 2.1.96, far older than the versions the documentation describes.

| | Alternative | How | Meets | Fails | Effort |
|---|---|---|---|---|---|
| **A** | **Channels** (research preview) | Studio ships an MCP stdio "channel" server, and an authenticated local bridge from Studio's server to each session's channel server. Each agent is started with MCP-configuration and `--dangerously-load-development-channels` flags. | (b) by queueing on the next turn; (c); (e). | **(d) and FR-003:** the command arrives as a tagged `<channel>` event, not the user's message, and slash and Skill expansion is undocumented, so `/rdd-plan` is not reliably a command. **Access:** a research preview; a confirmation dialog at every agent start; claude.ai or Console-key authentication only; organization enablement required. **Dependencies:** a new MCP SDK dependency. | **Large:** about 3 to 4 parent slices, a new process type and IPC, and a security review. |
| **B** | **Background sessions** (`--bg`, `claude attach`, `--resume <id> "<prompt>"`; research preview) | Studio starts agents as background sessions owned by Claude Code's supervisor. Its clouds run `claude attach`, a dispatch runs `claude --resume <id> "<prompt>"`, and readiness comes from `claude agents --json`. | (b) by a documented status; (c); (e). | **FR-003, decisively:** the documentation says a prompt starting with `/` is not sent, so no methodology command can be delivered. **Versions:** v2.1.285 or later. **Ownership:** sessions outlive their terminals and Studio, against OQ-7 and `v2/004` FR-016. | **Not implementable** for slash commands. Otherwise large. |
| **C** | Hooks for readiness, plus writing to the terminal | Readiness from Stop, PermissionRequest or `idle_prompt` hooks; the command typed into the session's terminal. | — | **(c):** raw keystrokes, forbidden by FR-017 and FR-025; the user's unsent input is invisible. **BR-7:** hooks must be written into the agent's settings files. | Medium. **Excluded** by the spec. |
| **D** | **Continue the conversation in a new terminal (recommended)** | Studio starts every agent with `--session-id <uuid>`, a Studio-generated identity (documented, and present in 2.1.96). To continue, once that agent has **ended**, Studio starts the agent in a new terminal with `--resume <uuid>` and the composed prompt as its initial prompt. Arguments only, through the same path as a new session. | (b) by construction: no other process runs the conversation, and Studio refuses while its own terminal still runs it. (c): one argument, nothing typed. (d): the history plus the new message in the user's conversation. (e). FR-003, exactly as a new session. | **(a):** it continues **the conversation** of an *ended* Studio-started agent, not a *running* agent. To continue, the user first ends the agent (for example `/exit`); a running one is listed with that reason. **Not documented:** that a slash command in a *resumed* initial prompt is expanded. It is for a new session's (Story `v1/004` record). This needs the authorized real-agent check RA-1 (section 7.4). | **Small:** two adapter declarations and part of one parent slice. |
| **E** | **Defer existing-session delivery** | Ship new sessions only, keep FR-017 as written but unmet, and register an Issue until Claude Code documents a suitable mechanism. | — | All of FR-013 (b) and FR-017. | None now. |

**What alternative D preserves.** It meets the Product Owner's stated motivation: continuing the agent's context into the next stage, or deliberately starting fresh.
- It needs no research-preview feature, no development flag, no daemon, no IPC, no settings change and no new dependency.
- It is the same mechanism as a new session (an argument list given to the agent's process), so it adds no execution infrastructure (NFR-7).
- The user can still change the model inside the conversation with the agent's own `/model`.

**What it changes.** Requirement (a) moves from "the running agent" to "the conversation of an ended Studio-started agent". That is a change to approved requirements, so it is **not applied silently**. Section 2.1.1 lists the exact correction for the Product Owner's approval.

**Not recommended for this Story:** a variant D+, which ends a still-running agent on the user's confirmation and continues its conversation. Ending an agent mid-work is destructive, the user's unsent input would be lost, and whether a terminated session resumes cleanly is undocumented.

**Decision (Product Owner, 2026-12-12): D,** with the specification correction of 2.1.1, applied as spec revision 3. Channels, MCP bridges, background sessions and custom orchestration are excluded.
- **If the Product Owner rejects D:** the choice is between A (large, preview, and still failing (d)) and E (defer).
- **If the Product Owner chooses A or E,** sections 2.3, 4 and 8 lose the continuation part. Under A they gain the channel server and bridge, and the plan is revised before Tasks.

#### 2.1.1 Specification correction required by D (approved; applied in spec revision 3, identifiers preserved)

- **FR-013 (b):** "continue a conversation that Studio started through this dispatch in this instance". A conversation **can be continued when its agent has ended**. One whose agent is still running is listed as unavailable, with the reason "Terminal 5 is still running Claude Code: end it first (for example with /exit), then continue its conversation".
- **FR-017:** the delivery is the start of the recorded agent **in a new terminal cloud resuming that conversation by the identity Studio gave it**, with the composed command as its initial prompt. Requirements (b) to (e) are then met **by construction**, and (a) becomes: the conversation is one Studio started, and no Studio terminal runs it now.
- **FR-016:** a new session is also given the adapter-declared session-identity argument. The identity is generated by Studio, held only in memory and never shown.
- **FR-025:** the second added data path is the initial prompt of a resumed session.
- **BR-9:** Story `v1/004` FR-020 is also revised for the adapter-declared session-identity and resume arguments.
- **AC-013, AC-017, EC-20 and EC-21** are rewritten accordingly: a running session is refused with the stated reason, and a resumed one receives the exact argument list.
- **A new edge case:** someone resumes the same conversation by hand in another terminal at the same time. Studio cannot know this; the documentation warns that both processes then write to one transcript. Stated in the disclosure.

### 2.2 Agents: declarations, not behavior (FR-003, FR-014, BR-5, BR-9)

- **`contract.ts`:** `AgentInvocation` gains two **optional, pure** members. An adapter without them offers only "the agent's default" and no continuation:
  - `sessionChoices?: { models: readonly Choice[]; efforts: readonly Choice[] }`, where `Choice = { id: string; label: string; arguments: readonly string[] }`;
  - `sessionIdentity?: { start(id: string): readonly string[]; resume(id: string): readonly string[] }`, under PD-1 D only. The `id` is a UUID Studio generates.
- **`describeSessionInvocation(adapter, request)`:** a new pure function, beside the unchanged `describeInvocation`.
  - **Request:** `{ prompt, identity?: { mode: "start" | "resume"; id }, model?: choiceId, effort?: choiceId }`.
  - **Result:** `{ executable, arguments }`, with the arguments in this order: `fixedArguments`, then the identity arguments, then the model and effort `Choice.arguments`, then `promptPrefix`, then the prompt.
  - **Refusals:** a choice id the adapter does not declare is refused (`undefined`). `refusePrompt` applies unchanged.
- **The Claude Code adapter's declarations (PD-2).** Studio holds none of these words.
  - **Models:** `opus`, `sonnet`, `haiku`, mapped to `["--model", "<alias>"]`, with the labels "Opus", "Sonnet" and "Haiku" and "(latest)" as the documentation's alias meaning.
  - **Efforts:** `low`, `medium`, `high`, `max`, mapped to `["--effort", "<level>"]`. These are the levels present both in 2.1.96 and in the current reference; `xhigh` and `ultracode` are left out (PD-2).
  - **Identity:** `start: ["--session-id", id]` and `resume: ["--resume", id]`.
- **Guards** (updating Story `v1/004`'s AC-016 test, an approved behavior change, not a weakened test):
  - every declared argument is one of `--model`, `--effort`, `--session-id` or `--resume` with a declared value;
  - nothing in `fixedArguments` or the declarations is a permission, approval, bypass, credential, configuration or sandbox flag;
  - `rdd agent`'s arguments are unchanged.

### 2.3 Studio's server

**The dependency (PD-3).**
- `apps/studio` gains `"@rdd-toolkit/agents": "*"`, so the graph becomes `studio → agents → core` and `studio → core`.
- **Why not Core:** exposing the Agents package through Core would invert today's `agents → core` edge, and Core is agent-agnostic by design.
- **What still holds:** the guard that nothing in `server/terminal/` imports the Agents package stays, and a new guard forbids the page from importing it. Only `server/commands.ts` imports it.

**The terminal registry (FR-016, OQ-7):** `registry.create` and `TerminalSession.start` gain an optional `program: { executable: string; arguments: readonly string[]; started: string }`, given **only by `commands.ts`** and never derived from a page message.
- **Start:** with a program, the session spawns that executable **directly** (no shell, no `-l`), with the same `terminalEnvironment`, the canonical root as working directory, the root identity check, the size, the limit and the serialized creation.
- **Ending:** when the agent exits, the session ends with its exit information, as any terminal whose process ends (OQ-7).
- **Closing:** a running agent session is **never** "idle" for the close rule, so closing it always asks for confirmation (AC-016). The shell idleness rule is unchanged.
- **The cloud's fact:** `SessionItem` gains an optional `started` field (the command name, for example `rdd-plan`), so the cloud can say "Started with /rdd-plan". This is Studio's own fact.
- **The terminal code still holds no list of programs:** it receives an executable path, and names none.

**`server/commands.ts`, new.**
- **Availability (FR-002, FR-028):**
  - It reads the manifest through Core's `readProjectManifest`, and finds the recorded integration's adapter with `findAgentAdapter`.
  - For each command of the fixed set, it checks that the manifest lists `.claude/skills/<command>/SKILL.md` and that `lstat` finds a regular file inside the root. The path comes from the manifest's resource list, not built by Studio. Content is never read.
  - It recomputes on the same triggers as the records delivery of Story `v2/009`: at start, after a relevant observation message, and every 20 s. It also recomputes at every dispatch.
  - It sends `commands` only when changed.
- **The conversation book (FR-013, FR-017):**
  - **Contents:** the conversations this instance started, each with an opaque 32-hex identifier for the page, and kept server-side: the UUID (never sent), the agent id, the command it was started with, its current terminal session, and **how its agent ended**.
  - **State, from Studio's own facts only:**
    - `running` while its terminal session runs;
    - `reserved` while a dispatch is continuing it;
    - `ended-normally` when the session's process exited by itself with an exit code;
    - `ended-forcibly` when it ended by a signal, or because Studio ended it (the user confirmed closing a running terminal, which the registry marks as Studio-ended).
  - **No termination:** the book never asks the registry to end a running session, and a guard asserts this.
  - **Bounds:** held in memory only, at most 64 entries (the oldest ended one is dropped first), and gone when Studio stops (Story `v2/004` BR-5).
- **Atomic reservation (FR-017 (e)).** Node runs the server's JavaScript on one thread, so **checking a conversation's state and setting it to `reserved` happen in one synchronous step, with no `await` between them**. A second dispatch, from any connection, then sees `reserved` and is refused as "already being continued".
  - **Afterwards:** the reservation is held through the remaining asynchronous checks and the registry's serialized creation.
  - **On success**, the book points the conversation at its new terminal session, which makes it `running`.
  - **On any refusal or failure**, it returns to its previous ended state, in a `finally`.
  - **New conversations** are added to the book in the same synchronous step that records the registry's `created` outcome.
- **A dispatch (FR-015 to FR-018)** runs these steps in order, all re-checked server-side:
  1. Validate the message (section 4).
  2. The command is in the fixed set, and the target kind matches its control.
  3. The target is still observed (2.4).
  4. For a continuation, **reserve** the conversation atomically, which requires an ended state.
  5. For a stories-level target, **re-read the records from disk now** with Core's `readProjectRecords({ root })`, and require that this version is recorded `In Development`. The records delivery's cached reading is never used for this decision, and an unreadable status refuses.
  6. The command is available (recomputed now).
  7. The text rules (FR-012) hold.
  8. The choices are declared.
  9. `refusePrompt` passes.
  10. `detectAgent` returns `available`, within the existing 5 s limit.
  11. `registry.create` succeeds, with the program composed by `describeSessionInvocation`.

  **Outcomes:**
  - Every refusal starts nothing and releases any reservation, and is answered with a reason class.
  - Racing dispatches go through the registry's serialized creation, so the limit holds.
  - The full re-read costs one record reading per Ghost-Building dispatch, and is included in VC-13's measurement.
  - **No guidance step (revision 4, UD-1).** No step reads the board's rules or refuses a Story command because the board would not offer it. Steps 1 to 11 are the technical validation, security checks and fresh target validation approved in revision 2, unchanged.
  - **The connection does not decide the outcome (revision 4, T-2).** Once a dispatch has been received, `server/commands.ts` runs its steps to their end whatever happens to the dispatching connection (it does not tie them to that connection's lifetime), and sends `dispatch-result` only if that connection is still open. Aborting on a closed connection would not make the outcome knowable to the page either, because the connection can close at any moment, including after the start. A started session is then in the registry like any other: it is listed to every page in `terminals` with its `started` command, restored through the existing attach, snapshot and stream of Story `v2/004`, and, for a continuation, its conversation reads `running` in `commands`. Nothing is added to the server for this.

### 2.4 Targets: one pure shape module (PD-6)

The page's `ongoing.ts` already recognizes versions, `stories/` folders and Stories. The server needs the same shape rules to re-check a target, so the pure shape functions are moved into one module that both the page and the server import, with no duplicate. If the page and server builds cannot share a module, implementation stops and reports it.

The three kinds of target:
- **`story`:** `knowledge/ongoing/<v>/stories/<NNN>-<name>`, with `NNN` not `000`.
- **`stories`:** `knowledge/ongoing/<v>/stories`.
- **`none`:** for the Repair Workshop and the Launchpad.

The server checks the path shape, then `lstat` (a directory, not a link) inside the canonical root.

### 2.5 The page

**The composer: `page/commands/` (new folder).**
- **`composer.ts`, pure logic:**
  - **Text rules:** the bound is **16,384 UTF-8 bytes**. Refused: C0 controls other than tab and line feed, DEL, C1 controls and lone surrogates. A blank text is refused for the three creation placeholders and the real workshop's action.
  - **Composition (PD-4, revised per the Product Owner's clarification):** the page **never composes** the command text.
    - **Request.** On every change of the text (debounced 150 ms), and when the composer opens, the page sends a `preview` request with the command and the current text, tagged by a per-composer **text revision** number.
    - **Answer.** The server answers with the adapter's own `commandPrompt` and `refusePrompt` result for exactly that text: the composed text, or the adapter's refusal.
    - **Display.** The composer shows only the answer for the **current** revision. Send stays disabled while the newest answer belongs to an older revision, or while none has arrived.
    - **Dispatch.** It carries the text, which the server composes again by the same function, so the text sent equals the preview shown.
    - **No copy in the page:** a guard asserts that `page/` contains no command-prompt composition.
  - **The Send state machine (revisions 3 and 4):** `editing` → `sending` (on Send: Send and Cancel disabled, the button reads "Sending…", nothing else sends), then exactly one of:
    - `started` (Studio's answer): the send movement (2.8);
    - `refused` (Studio's answer, a **confirmed** outcome): back to `editing`, with the reason, the text and the choices;
    - `unknown` (the connection closed after the message left and before an answer; revision 4, T-2): back to `editing` with the text and the choices and the words "The connection was lost after Send: whether the terminal started is not known. If it started, it is listed among the terminals once Studio reconnects. Check there before sending again." No movement plays, nothing is resent, and the outcome is never shown as a failure or a success. Send becomes possible again only through the ordinary rules (connected, and the current revision's preview answered), by the user's own deliberate press.

    **Disconnected before Send** is different and confirmed: the page sends nothing, Send is disabled while the channel is down, and the reason line says "not connected: nothing was sent".

    **No client timeout** turns silence into an outcome: while the channel is open, the page waits for the answer, which the server always sends within its bounded steps (detection's 5 s limit and the registry's serialized creation; VC-04, VC-13). Only the channel's own existing silence detection (Story `v2/003`'s heartbeat) can end the wait, and then the outcome is `unknown`.
- **`PaperComposer.tsx`, `PaperFrame.tsx`, `paper.ts`, `paperTiming.ts` (D-4, PD-10):** the **Paper Flight** composer as approved ([02b-sandbox-notes.md](./02b-sandbox-notes.md), "Final approval"), ported from the case without its Sandbox tooling.
  - **The sheet:** a letter with a "To" line (the integration's display name from `commands`, never a word of the page's own), "Re" (the command) and "At" (the target path, when there is one), ruled writing lines and a turned corner.
  - **Fields, in order:** "Your text" (a labelled multi-line field; Enter inserts a line break; "Enter adds a line; only Send sends."), "Where it runs" (the destination radio group of FR-013; the model and effort selects for a new session only, each with "the agent's default"; the conversations with their state words), "Exact command sent" (the preview, hidden characters made visible, "…composing" until the current revision's answer), a refusal line, Cancel and Send.
  - **Layout:** at most 496 px wide, centred in the free sky; below 820 px of height a compact layout keeps Send visible without scrolling.
  - **A non-modal dialog** labelled "Send /rdd-plan". A press outside it neither closes it nor is blocked, so a draft is never lost to a stray press (PD-12).
  - **`paper.ts`** is pure geometry (the dart's four folds, the unfolding quarters, the crumple, the placement in space and the shading). **`PaperFrame.tsx`** draws the moment the flight gives it and holds no form state. **`paperTiming.ts`** holds the approved lengths as constants: no sliders, replay or "slow" mode.
  - **Memory:** text and choices live in page memory only (FR-026).
- **`flight.ts` (`useCommandFlight`), the one flight controller (2.8):** every entry point opens the composer through it, and only it plays the board's hand-over, the paper's movements and the terminal's arrival.
- **The guidance** is the pure module `page/commands/guided.ts` (2.7), imported by the board only (revision 4, UD-1).
- **Not carried:** the Kite composer and the three window layouts of iteration 1 (the Product Owner's latest choice is Paper Flight; earlier variants are not reverted to).

**Objects, the board and the console (`ongoing.ts`, `city.ts`, `CityWorld.tsx`).**
- **Action entries:** the recognizer adds **action entries** to a drawn level: the ghost building per FR-005, and the launchpad and the unbuilt repair workshop at Ongoing's root.
  - `city.ts` treats them as actions per FR-009: named as actions, not entered or opened, and outside volumes, counts and breadcrumbs.
  - They draw with the existing `ghostBuilding` and `launchpad`, and the new `unbuiltWorkshop`.
- **The real workshop's action:** a real `fixes/` workshop keeps its drawing and exposes "Report a defect: starts /rdd-fix" as a native button in its focused entry, as the case does.
- **The board's slot (PD-9):** every recognized Story level (a construction site's own level, never Story 000's) gets **one board slot**, laid out between the hub's console and the specification so that it overlaps neither. The slot is not an entry of the folder: it is never entered or opened, adds nothing to volumes, counts or breadcrumbs, and is never treated as observed (FR-009's rules, applied to it). It is drawn by the foundation's new `storyActionsBoard` (2.6).
- **The console (D-1):** keeps opening the hub document and showing the recorded stages with its lamps. It has **no command controls**.
- **The entries' list (D-7):** stays Studio's existing list: visually hidden except for the focused entry, which shows as the chip, with a roving focus and one tab stop (Story `v2/009`, DEP-2). It gains the action entries ("New Story: action, starts /rdd-specify") and, in a Story level, a **"Story actions"** entry right after the console ("Story actions for 003-export-reports: Plan suggested"), whose activation expands the board. The board's drawing is pointer-only, so the keyboard has no second tab stop.
- **The expanded board:** an HTML dialog laid over the drawing, labelled "Story actions", holding the six rows of 2.7 with native Run buttons, each named in words: "Run Plan: starts /rdd-plan; suggested: Specify is recorded Completed and Plan Not Started", "…; needs your direction: implementation has begun", or disabled with "…; unavailable: needs an approved plan".
- **Dismissal (the veil):** while the board is expanded, a full-page layer under it takes the first press (its pointer-down is prevented and its click folds the board), so no world object or control beneath is activated. Escape, and moving the focus out of the dialog, fold it too. Focus enters the dialog as it expands and returns to the board's entry when it folds.

**Dispatch and focus.**
- `connection.ts` routes `commands`, `preview-result` and `dispatch-result`.
- On `started`, the flight controller plays the send movement. At its end the new cloud emerges and the terminal controller focuses its xterm, **only in the page whose `request` id matches** (FR-019, FR-027). Every other page shows the new terminal as any new terminal.
- After an `unknown` outcome, a terminal the dispatch did start reaches the page through the reconnection's ordinary `terminals` listing and restoration (Story `v2/004`), appears as any new terminal (grown from the placeholder, no movement, no focus move), and carries "Started with /rdd-…" on its cloud; for a continuation, `commands` lists the conversation as `running`. The page does not try to match it to the draft (the protocol carries no such link, and none is added).

### 2.6 The foundation

- **New drawing: `unbuiltWorkshop`** in `objects/actions.tsx`, variant A (the **ghost shed**: the real workshop's silhouette in the ghost building's translucent, dashed idiom, an unbuilt plot outline and a plus), drawn from `workshop.tsx`'s silhouette.
- **New object: `storyActionsBoard`** (PD-9), ported from the case's `StoryActionsBoard.tsx`:
  - the compact board: footing, two posts, the framed face with its side faces, the words "Story actions", the lamp bar on two arms and its beam;
  - the expanding geometry as a **pure function of one progress value** (rise and turn level, widen, then open downward and upward with fading creases; the words fade out by 22 %, the content fades in over the last 18 %);
  - the stage marks and their palette (`StateMark`, `lookOf`), moved from the Sandbox's `constructionBoard.tsx` into the foundation;
  - light and dark; the lamp's slow breathing is CSS and stops under reduced motion.
- **The terminal cloud's arrival (PD-13, revised by UD-7):** the slim terminal cloud (2.10.1) takes an optional **`from` box**, as the approved case's `SlimTerminalCloud` does: a cloud given one grows out of that small box instead of the placeholder. Without it, a cloud grows from the placeholder as today.
- **The slim terminal cloud and the planet's corner placement, ground and rooted trees** are targeted amendments to the foundation (2.10).
- **Unchanged otherwise:** the new drawings are additions, and every other existing caller (the Sandbox included) behaves as before.
- **Guard:** the hose and unapproved-object guard is extended to the new files.

### 2.7 Methodology-guided availability (FR-029, FR-004 revised; graphical guidance only)

#### 2.7.1 Sources, principle and what it is

- **What it is (UD-1, decided).** The board is a visual navigation aid that makes the methodology easier to understand and use. Its Run buttons are contextual shortcuts that compose a prompt and send it to the agent through the existing terminal. Presenting a shortcut as unavailable is **graphical interface guidance, not methodological enforcement**: it never prohibits the command, which the user can always run in a terminal, by hand, at any time. Studio never executes the methodology, advances its stages, approves artifacts or replaces the installed Skills' authority. `AGENTS.md`, the Development Methodology and the record contracts are unchanged.
- **Sources, and nothing else:** the methodology's Stages 1 to 6 (including Stage 3's Plan–Sandbox loop and Stage 5's implementation iteration), the record contracts C1 (Story stages) and C2 (version status), and the entry gates of the **installed stage Skills**. Every unavailability below cites a precondition that the command's own Skill states it checks, and on which it stops.
- **The principle:** a shortcut is **withheld** only when the six rows, read validly and in a recognizable order, show **unambiguously** that its Skill's stated precondition is unmet. Where the records cannot decide (an authorization the records do not show, a row that cannot be read, rows that contradict every methodology path), the shortcut stays offered, with words. **A completed stage is not by itself a reason to withhold**: Plan, Sandbox, Tasks and Implement may each legitimately be revisited.
- **Inputs:** the six C1 rows and the version's C2 status, read as Studio already reads them, and whether the command's Skill is installed (FR-002). Nothing else: not `03-tasks.md`, the notes or any approval sentence.
- **Scope:** the board only. No server module imports the rules, and no dispatch is refused on them (2.7.6). The terminal, `rdd agent`, the agent's session and the methodology are never restricted. The installed Skill still decides, in the agent's session, whether it proceeds.
- **Version:** the rules apply only where the record contract applies, that is, for the project's methodology version that has the C1 contract (`2.2.0`). Otherwise the rows read "unsupported", and nothing is withheld.
- **Rows not in a recognizable order (revision 4, T-4).** The rows contradict every methodology path when any of these holds:
  - (a) any of Plan to Reconcile is beyond `Not Started` (Sandbox `Skipped` included) while Specify is not `Completed`: every later stage begins only after the specification's approval, and corrections never reopen Specify (`rdd-plan`, `rdd-sandbox`: "never invoke `/rdd-specify`");
  - (b) any of Sandbox to Reconcile is beyond `Not Started` while Plan is `Not Started`: Plan never returns to `Not Started` (only Sandbox does, for revalidation);
  - (c) Implement or Reconcile is beyond `Not Started` while Tasks is `Not Started`: implementation begins only from approved tasks, and Tasks never returns to `Not Started`;
  - (d) Reconcile is beyond `Not Started` while Plan, Tasks or Implement is not `Completed`, or Sandbox is not `Completed` or `Skipped`: Reconcile starts only with no iteration open.

  **Checked against the legitimate iterative states**, none of which matches: the Plan–Sandbox loop before implementation (Plan back to `In Progress` or `Awaiting Approval` with Sandbox in any state, as this Story's own hub was); Sandbox returned to `Not Started` for revalidation with Tasks already `Completed`; an implementation iteration (Sandbox and Implement `In Progress`, Tasks `Completed`; then Sandbox `Completed`; then Tasks revised, `In Progress` or `Awaiting Approval`); a Plan return inside an iteration (Plan `In Progress` with Sandbox and Implement `In Progress`). Each is judged by the matrix below.

#### 2.7.2 The matrix

Three outcomes:
- **Offered:** Run is enabled.
- **Needs your direction:** Run is enabled, and the row says what the Product Owner must authorize. The Skill will ask.
- **Withheld:** Run is disabled, and the row says why.

**Rules for the whole Story, in order (the first that applies decides):**

| # | Condition | Every command of the six | Source |
|---|---|---|---|
| 1 | The command's Skill is not installed | Withheld: "not installed in this project" (that command only) | FR-002 |
| 2 | The version is recorded `Released` | Withheld: "v1 is recorded Released" | Every stage Skill: "If the version is `Released`, stop and ask the Product Owner" |
| 3 | Any of the six rows cannot be read (missing, invalid, ambiguous, unsupported), **or the rows are not in a recognizable order** (2.7.1) | Offered: "the Story's stages cannot be read" or "the Story's stages are not in a recognizable order: no guidance" | Record contracts: "No command … depends on a record being recognized, readable or valid"; FR-028; the Product Owner's consistency direction (T-4) |
| 4 | Reconcile is recorded `Completed` (a closed Story) | Withheld: "Story completed" (**UD-5, decided**) | Record contracts: a Story is closed only by its `6. Reconcile` row; no stage defines re-entry after closure |
| 5 | Otherwise | the per-command table below | |

A version status other than `Released` (`In Development`, another word, unreadable) withholds nothing by itself. When it is not `In Development`, the note says so, and nothing is suggested.

**Per command** (rows: S Specify, P Plan, X Sandbox, T Tasks, I Implement; NS `Not Started`, IP `In Progress`, AA `Awaiting Approval`, C `Completed`; "X done" means X is `Completed` or `Skipped`; "begun" means I is not NS):

| Command | Offered | Needs your direction | Withheld | Skill gate cited |
|---|---|---|---|---|
| `/rdd-specify --story` | S is NS or IP | — | S is AA: "awaits your approval, in its conversation" (**UD-2, decided**); S is C: "approved: corrections go through Plan" | `rdd-specify`: "Accept only Stories whose Specify stage is `Not Started` or `In Progress`"; `rdd-plan` and `rdd-sandbox`: refinement "must never invoke `/rdd-specify`" |
| `/rdd-plan` | S is C and not begun, whatever P is (a first plan, a revision before approval, a refinement after Sandbox) | S is C and begun: "implementation has begun" | S is not C: "needs an approved specification" | `rdd-plan`: "Require explicit PO approval of the specification"; "If implementation has already started, stop and obtain PO direction" |
| `/rdd-sandbox` | P is C and not begun, whatever X is (X `Skipped`: **UD-6, decided**); P is C, begun, and X is IP or AA (the round under way) | P is C, begun, and X is neither IP nor AA: "a return from Implement needs your authorization" | P is not C: "needs an approved plan" | `rdd-sandbox`: "Require explicit PO approval of the current specification and plan. If implementation has already started, proceed only under an implementation iteration that the PO has explicitly authorized" |
| `/rdd-tasks` | P is C, X done, not begun, whatever T is; P is C, X done, begun, and T is IP or AA (the round under way) | P is C, X done, begun, and T is NS or C: "only within an authorized return whose Sandbox is completed" (**UD-3, decided**) | P is not C: "needs an approved plan"; X not done: "needs Sandbox completed or skipped" | `rdd-tasks`: "Require explicit PO approval of the current specification and plan, and Sandbox `Completed` or explicitly `Skipped`"; "If implementation has begun, change the breakdown only under an implementation iteration … whose Sandbox is `Completed`" |
| `/rdd-implement` | P is C, X done and T is C, whatever I is (I C: **UD-4, decided**) | — | P is not C: "needs an approved plan"; X not done: "Sandbox is not finished" (this is also the paused Implement of an open return); T is not C: "needs approved tasks" | `rdd-implement`: "Require current approved Specification, Plan and Tasks, and Sandbox `Completed` or explicitly `Skipped`"; "During an implementation iteration, the iteration's Sandbox must be `Completed` and its revised Tasks approved" |
| `/rdd-reconcile` | P, T and I are C, and X is done (R is NS, IP or AA) | — | I is not C: "needs Implement completed"; X or T not done: "a return is still open" | `rdd-reconcile`: "Require … Sandbox `Completed` or explicitly `Skipped`, and Implement `Completed`, with no implementation iteration open" |

**What this covers, from the Product Owner's list:**
- **Normal progression:** each next command is offered as soon as the rows show its Skill's gate met.
- **Optional Sandbox:** Tasks needs Sandbox `Completed` or `Skipped`. Skipping is recorded by `/rdd-sandbox` itself ("If the PO explicitly skips it, record `Skipped`"), so the board offers Sandbox, with "run it, or tell it to skip".
- **Approval gates:** a stage awaiting approval never makes the next command offered: the next Skill's gate needs `Completed`. The approval itself is given in the agent's conversation, never by Studio.
- **Returning from Sandbox to Plan:** Plan stays offered before implementation, whatever Sandbox's state.
- **Repeated Sandbox, Tasks and Implement:** before implementation, Sandbox and Tasks stay offered when completed. After it has begun, a return needs the Product Owner's authorization (Needs your direction), and the round under way is offered.
- **Revisited completed stages:** Plan, Sandbox, Tasks and Implement stay offered or need direction when completed. Only Specify, once approved, is withheld, because the Skills route corrections through Plan; and every shortcut of a reconciled Story (UD-5).
- **Missing, unreadable, malformed, ambiguous, contradictory or insufficient records:** nothing is withheld (rule 3), and the words say why no guidance applies. Where the rows are valid but cannot show an authorization (a return), the shortcut needs direction instead of being withheld (UD-3).
- **Completed Stories:** rule 4 (UD-5). **Released versions:** rule 2.

#### 2.7.3 The suggestion (FR-004, revised)

The first that applies decides:
1. **No suggestion, with words,** for Story 000, a version not recorded `In Development`, any row that cannot be read, or rows not in a recognizable order (2.7.1).
2. **A stage in progress:** if any row is IP, each IP stage whose command is **Offered** is suggested ("Suggested: continue Tasks"). If none is offered, no suggestion, with words. During a return this suggests the round under way, which the case showed; it reads only rows recorded IP and infers no current or paused stage (the record contracts forbid that inference).
3. **Awaiting approval:** if any row is AA, no suggestion; the words say which stage awaits the Product Owner's approval, given in the agent's conversation.
4. **All done:** every row C or `Skipped`: no suggestion, "Story completed".
5. **Otherwise** the first stage that is NS: its command, if Offered. **Sandbox NS suggests Sandbox alone**, "Suggested: Sandbox (run it, or tell it to skip)" (D-3); Tasks is not offered there.

Revision 3's separate "out of order" rule is replaced by rule 1's single definition (2.7.1), so a Sandbox returned to `Not Started` with Tasks `Completed` now suggests Sandbox instead of nothing.

A suggestion never names a model, an effort or a destination, and never withholds, reorders or delays anything by itself.

#### 2.7.4 Where the matrix differs from the case's prototype rules (decided)

The approved case drew its availability from `storyActionRules.ts`, a prototype. The Product Owner decided the five differences as recommended (2026-12-12):

| | State | The case | Production (decided) |
|---|---|---|---|
| UD-2 | Specify `Awaiting Approval` | Specify offered | **Withheld** ("awaits your approval, in its conversation") |
| UD-3 | Implementation begun, Sandbox done, Tasks NS or C | Tasks withheld | **Needs your direction** |
| UD-4 | Implement `Completed`, not reconciled | Implement withheld | **Offered** |
| UD-5 | Reconcile `Completed` | a mixture, some "rule not settled" | **All six withheld**, "Story completed" |
| UD-6 | Sandbox `Skipped`, before implementation | enabled with "rule not settled" | **Offered**, with the recorded state |

Revision 4 adds one difference the case did not show: rows not in a recognizable order withhold nothing (T-4). Everything else in the case's availability is the same as the matrix.

#### 2.7.5 One pure module, in the page

`page/commands/guided.ts` holds the matrix and the suggestion as pure functions of the six row values, the version status and the installed set. It is imported by the board only. A guard asserts there is one copy, and that no module under `server/` imports it or holds a rule of it (UD-1). Each rule carries the Skill gate it cites in a comment, so a methodology change is traceable to the line to revise.

#### 2.7.6 No re-check at dispatch (UD-1, decided)

Revision 3's step 5a and its refusal class `no-longer-offered` are withdrawn. A dispatch from the board passes through exactly the technical validation of 2.3 (availability by FR-002, the target still observed, the text, the choices, the adapter, the agent's detection, the registry), and is never refused because the board would not offer its command now. If the records change after a composer opened, the board's rows follow the new reading, the open composer is not affected, and the installed Skill decides in the agent's session (EC-28).

#### 2.7.7 The constitution and the record layer (UD-1, decided)

Revision 3 reported a tension between the board's withholding and `AGENTS.md` §6 ("Application code must not duplicate or independently enforce methodological reasoning or workflow governance") and the record contracts ("A derived fact is information, never a decision"). The Product Owner **rejected the interpretation** that contextual availability of graphical controls is independent enforcement of the methodology. The intended relationship:
- the RDD Methodology defines the process and its rules;
- the CLI provides tooling for working with it;
- Studio provides a graphical interface that makes it easier to understand, navigate and use, deliberately lowering the learning curve.

So `AGENTS.md`, the Development Methodology and the record contracts are **not changed**; the disabled Run buttons stay; no server-side methodology enforcement layer exists; no dispatch is refused because a shortcut is unavailable; the approved technical dispatch validation, security checks and fresh target validation stay; manual terminal use stays entirely unrestricted. Options A and B of revision 3 are both withdrawn.

### 2.8 Movements, sequencing and asynchronous results (new; FR-030)

- **One flight controller** (`useCommandFlight`) for every entry point. Its states: no composer; `opening`; `open`; `closing` (back to no composer); `sending` (waiting for `dispatch-result`); then, on `started`, `folding-and-flying` and `arriving`, or, on `refused` or an `unknown` outcome, back to `open`.
- **The approved lengths** (verified against the case's code in revision 4, T-1; `paperTiming.ts`'s `PAPER_TIMING` is copied as constants, without its sliders):

  | Movement | Parts (ms) | Length |
  |---|---|---|
  | Board unfolds | one progress value, scaled by the share of the way left | 620 ms |
  | Board folds | three quarters of the unfolding, scaled the same way | 465 ms |
  | Composer opens | the sheet flies in 540; it unfolds for 370 from 40 % of the flight (216); the form fades in over the last 60 | 586 ms |
  | Cancel or Escape | crumple 200, pause on the ball 0, throw away 180 | 380 ms |
  | Send, after `started` | form out 60; folds 120, 130, 120, 130 with 50 between them; pause on the airplane 50; flight 500 | **1,260 ms** |
  | The cloud appears | out of the airplane's vanishing point (`vanishingPoint` of the case), growing into its place | 550 ms |
  | The board's lamp | breathing, alternate | 6 s |

  The case's 350 ms pause on "Sending…" (`sendPause`) was the mock's stand-in for the server's answer; production replaces it with the real wait, and it is not part of any length above. The case's four-times "slow" mode and replay are tooling and are not carried. Under reduced motion each movement ends in one step.
- **Sequencing:**
  - Run on the board first folds it; the composer starts opening only when the folding has ended, out of the board.
  - While the board is moving or a composer is out, the board does not expand, and another entry point does not open a second composer: its activation moves focus to the composer that is out. A second Run while the board folds does nothing.
  - Navigating to another level keeps an open composer with its target, and folds an expanded board.
- **Send, one at a time:** one dispatch per activation (revision 2). In `sending`, Send and Cancel are disabled and the button reads "Sending…". **No movement starts before the answer.**
  - **Refused:** the sheet stays unfolded, with the text, the choices and the reason. No airplane, cloud or terminal appears.
  - **Unknown outcome** (the connection closed after the dispatch left, before an answer; T-2): the sheet stays unfolded with the text and choices and the unknown-outcome words (2.5). No airplane or cloud movement plays; nothing is resent. A terminal the server did start appears later through the ordinary listing, as any new terminal, without moving focus (EC-9).
  - **Started:** the four folds, the airplane's flight, then the cloud emerges from where the airplane vanished (the foundation's `from` box, PD-13). Focus moves into the terminal at the end.
- **Output is never lost.** The server starts the session at dispatch, whatever the page does. The dispatching page attaches the new session at `started`, through the existing attach, snapshot and stream of Story `v2/004` (scrollback 1,000 lines, snapshot at most 4 MiB). So whatever the agent prints during the movement is in the terminal when the cloud appears, once and in order. Only the cloud's drawing waits for the movement.
- **Animations are presentation only.** The process, the conversation book and the messages never wait for an animation, and an animation waits for nothing but `dispatch-result`. Hiding or closing the page, reduced motion, or a resize during a movement ends it at its end state; the terminal runs regardless. A movement is never replayed for a session already shown.
- **Cancellation:** Cancel or Escape crumples the sheet (or ends at once under reduced motion), and focus returns to the opener: the entry's list item, or the drawing that was pressed. Both are disabled in `sending`. The board folds on an outside press (which activates nothing beneath), on Escape and when focus leaves it; focus returns to its entry.

### 2.9 Specification correction (revision 4; applied under the Product Owner's decisions; identifiers preserved)

Revision 3 of this plan proposed the correction; revision 4 adjusts it to the Product Owner's decisions and applies it to [01-spec.md](./01-spec.md) as **specification revision 4**, approved by the Product Owner with this plan on 2026-12-12. Compared with the proposal of revision 3:
- **UD-1:** the scope's "Workflow enforcement of any kind" stays out of scope, with a clarification that the board's availability is graphical guidance, not enforcement (no "enforcement inside the guided interface" wording). FR-018 states that no dispatch is refused because a shortcut is unavailable, and the proposed refusal cause "no longer offered" is dropped.
- **UD-2 to UD-6** are part of FR-029, and recorded as OQ-10 to OQ-14.
- **UD-7 and UD-8** are a new FR-031 with AC-032, and BR-9 records the amendment of Story `v2/007`.
- **T-1 to T-4** are in FR-030 (the corrected lengths), FR-018 and EC-9 (the unknown outcome), NFR-6 and AC-029 (fixture isolation), and FR-029 (rows not in a recognizable order withhold nothing).

**Changed:** the revision line; the overview's table and paragraph; goal 5; in scope; out of scope (enforcement, the Fundamental city); US-2, US-9; FR-004, FR-006, FR-010, FR-011, FR-018, FR-019, FR-023, FR-024, FR-028; BR-1, BR-9, BR-12; NFR-4, NFR-5, NFR-6; the affected data; AC-004, AC-006, AC-010, AC-011, AC-012 (wording only), AC-018, AC-019, AC-023, AC-024, AC-027, AC-029; EC-9, EC-13, EC-14, EC-23 (EC-14 wording only); the dependencies (Sandbox completed, Story `v2/007`).

**Added:** FR-029 (graphical availability in the board), FR-030 (movements, sequencing and asynchronous results), FR-031 (visual foundation refinements); AC-030, AC-031, AC-032; EC-28 to EC-34; OQ-9 to OQ-16 (the decisions).

**Coverage after the correction:** 31 FR and 32 AC; every FR is covered (FR-029 by AC-030, FR-030 by AC-031, FR-031 by AC-032).

### 2.10 Visual foundation refinements (new in revision 4; FR-031; UD-7, UD-8)

The Product Owner authorized these targeted amendments to Story `v2/007`'s approved foundation. Each is **ported from the approved Sandbox code**, not reconstructed; where production does something the case does not show, the rule below says how the case's own technique is carried, and implementation stops and reports if that cannot reproduce the case's composition.

#### 2.10.1 The slim terminal cloud (UD-7)

- **Source:** `apps/sandbox/src/experiments/04-two-cities/slimCloud/` (`slimCloudShape.ts`, `SlimTerminalCloud.tsx`), the cloud the approved case's terminal arrives in.
- **The shape** moves into the foundation as `world/chrome/cloud/slimCloudShape.ts`, exported through `world/index.ts`, with its values unchanged: the band 13 px on top, 8 px at the sides, 6 px underneath (`DEFAULT_BAND`), the 24 px core corner (`CORNER`), the 24 px header strip for the close control (`HEADER`), seeded uneven lobes (seed 23), the foundation's `OUTLINE_POINTS` count starting at the top middle and running clockwise, so the foundation's placeholder blends into it point by point, and `slimTextBox` for the terminal's text area.
- **Studio's `terminal/TerminalCloud.tsx`** draws the slim frame for **every** terminal's open cloud, ported from `SlimTerminalCloud.tsx`, and keeps every production behavior that the Sandbox component does not carry: `initial` (`open` for a terminal already running when the channel first listed it, so restoration does not replay the growth), `masked`, the `watermark`, the stacking `z` and raise, the 30 px cascade, the move by the body and the resize from the rim within `approved.windows.cloudLimits`, the close control and its confirmation in the body, `FOCUS_ESCAPE_HELP` and the focus escape, and the fades. The emulator is fitted to `slimTextBox`, so columns and rows follow the new inside.
- **The `from` box** (PD-13) is the Sandbox component's optional `from` prop: the dispatched terminal's cloud grows out of the airplane's vanishing point. Every other cloud grows from the placeholder.
- **Unchanged:** the placeholder cloud (the foundation's `Cloud`, phase `idle`) and its caption; the document window; the terminal registry, protocol and controller.
- **Existing tests:** assertions of the old open cloud's geometry are updated to the slim frame as an approved behavior change (recorded per test at implementation), never deleted or weakened; the behavioral terminal-cloud tests stay as they are.

#### 2.10.2 The planet's placement, ground and trees (UD-8)

- **Source:** the approved case's `planetCorner.ts`, `rootedTrees.ts` and its scene context (`surface: 1`).
- **The placement** becomes a foundation function (`world/layout/corner.ts`), with the case's constants unchanged: `DISTANCE = 1140` px from the screen's bottom-left corner, `TURN = −13.6°` (the direction from the centre into the screen, a little above level), the planet's radius unchanged (`approved.layout.radius`), `edge = radius − DISTANCE`, the centre `(−DISTANCE·cos TURN, height − DISTANCE·sin TURN)`, and the level's middle at the middle of the visible arc (between where the arc leaves the left side and the bottom). Objects and gaps are laid out on the foundation's left-standing planet in a frame tall enough to lose nothing, and **carried** round the planet's centre by `TURN` into the corner (positions, tips and angles), exactly as the case does.
- **Carried for what the case does not show.** The case draws one still level. In production the same rigid carry is applied to everything the navigation computes in the left-standing frame: the carousel's scrolling along the arc, the planetary turn between levels (`useNavigation`'s frame), the live changes' poses, the open country (`OpenCountry`), the back signs and hit-testing. The visible-track bounds (`trackOf`, culling) are computed for the visible corner arc. The sky's celestial bodies use the corner planet wherever `skyAt` uses the planet (its limb). **If carrying any of these cannot reproduce the case's composition without a new design choice, implementation stops and reports to the Product Owner** (no visual exploration in this plan).
- **The ground:** `surface: 1` (grass all over) in every scene Studio draws.
- **The trees:** the case's rooting rule (`rootedTrees.ts`) moves into `look/pastel/environment.tsx` itself: each gap spot is sunk into the grass by as far as its depth could carry a tree outward (`EXTRUDE` at 30°, `GROUND_DEPTH` 44 px, scaled, plus a 6 px margin), times `surface`, so with `surface: 1` every tree stands on the ground and with `surface: 0` nothing changes. This is the correction that keeps trees from hanging in the air.
- **Where it applies:** the whole world, both cities, every level and the open country, because there is one planet; the Fundamental city changes only by this (spec, out of scope).
- **Not carried:** the placement experiment's other positions (`08-planet-placement`), the case's "Ground" menu and its `surface: 0` comparison.

## 3. Database and persistence

None.
- **Nothing is persisted:** drafts, the text, choices and the conversation book live in memory only (FR-026).
- **Nothing is written:** Studio writes no file in the project and no agent setting.
- **The agent's own files:** Claude Code keeps its conversation transcripts in its own store, as it always does. Studio does not read them.

## 4. Protocol: three server messages and two client messages

All of them are on the authenticated channel, behind the terminal capability, under the existing validation, size and rate discipline (NFR-1). No HTTP route is added.

**Client `dispatch`.** Exactly these keys; anything else closes the connection, as for other terminal messages:

```
{ type: "dispatch", request: <32 hex>,
  command: "rdd-specify" | "rdd-plan" | "rdd-sandbox" | "rdd-tasks" | "rdd-implement" | "rdd-reconcile" | "rdd-fix" | "rdd-register-version",
  target: { kind: "story" | "stories" | "none", path: string | null },
  destination: { kind: "new", model: string | null, effort: string | null } | { kind: "continue", conversation: <32 hex> },
  text: string, cols: number, rows: number }
```

- **Limits:** the text is at most 16,384 UTF-8 bytes; the whole message at most 24 KiB.
- **Rate:** the control bucket.
- **Choices:** model and effort ids are checked against the adapter's declared ids, and anything else is refused.

**Server `commands`.** Sent after `terminals` on connection, and when changed:

```
{ type: "commands", status: "available", agent: { id, displayName },
  commands: [{ id, available: true } | { id, available: false, reason }],
  choices: { models: [{ id, label }], efforts: [{ id, label }] },
  conversations: [{ id, label, started, state: "running" | "reserved" | "ended-normally" | "ended-forcibly", exit?: { code } | { signal } }] }
| { type: "commands", status: "unavailable", reason }
```

The unavailable reasons are: not initialized, manifest unreadable, no integration, integration not registered.

**Client `preview`** (PD-4, revised):

```
{ type: "preview", request: <32 hex>, revision: <safe integer>, command, text }
```

The same text bound as `dispatch` applies. It uses the high-rate bucket, because typing produces bursts, and the page debounces it.

**Server `preview-result`.** Sent to the requesting connection only:

```
{ type: "preview-result", request, revision, outcome: "composed", prompt }
| { type: "preview-result", request, revision, outcome: "refused", reason }
```

The answer is computed by the recorded adapter's `commandPrompt` and `refusePrompt`, and nothing else. With no recorded adapter, the outcome is refused with the availability reason.

**Server `dispatch-result`.** Sent to the dispatching connection only:

```
{ type: "dispatch-result", request, outcome: "started", session, label, command, model?, effort?, continued: boolean }
| { type: "dispatch-result", request, outcome: "refused", reason: <class> }
```

The reason classes map to the words of FR-018. They never contain a path, a stack or the text. Revision 3's proposed class `no-longer-offered` is withdrawn (UD-1): the classes are revision 2's. No message, key or route is added, including for the unknown outcome (T-2), which the page derives from its own connection state.

## 5. User interface

**The words** (final wording settled at implementation, within these meanings):
- **The action names:** "New Story: action, starts /rdd-specify"; "New Version: action, starts /rdd-register-version"; "Report a defect: action, starts /rdd-fix".
- **The board** (revision 3): its entry "Story actions for 003-export-reports" (with "; Plan suggested" when something is suggested); in the expanded board, per row, the stage, its recorded state in words, "suggested", and the reason line ("Needs you: implementation has begun", "Needs an approved plan", "Not installed in this project"); each Run named "Run Plan: starts /rdd-plan", with "; suggested: …", "; needs your direction: …" or "; unavailable: …"; the foot note ("Suggested: Plan", "Specify is awaiting your approval", "Story completed", or why nothing is suggested).
- **The sheet** (revision 3): "To" the agent's display name, "Re" the command, "At" the target; "Your text", "Enter adds a line; only Send sends.", "Where it runs", "Exact command sent", "…composing", "Sending…", Cancel and Send.
- **The outcome words** (revision 4): "not connected: nothing was sent" (before Send); "The connection was lost after Send: whether the terminal started is not known. If it started, it is listed among the terminals once Studio reconnects. Check there before sending again." (unknown).
- **The board's "no guidance" words** (revision 4): "the Story's stages cannot be read" and "the Story's stages are not in a recognizable order: no guidance".
- **The started sentence:** "Started Claude Code with /rdd-plan in Terminal 5 (model requested: Opus, effort requested: high)", or "Continued Terminal 3's conversation in Terminal 6 with /rdd-tasks".
- **The refusals:** per FR-018. A running conversation reads "end it first", and a reserved one "already being continued". An ended conversation reads "ended by itself" (with any exit code) or "ended forcibly (closed while running): its last turn may be incomplete".
- **The placement words** of FR-005: in the caption, beside Ongoing's existing caption sentences (PD-5).

**Sandbox items:** settled by the Product Owner's approval of the case on 2026-12-12 ([02b-sandbox-notes.md](./02b-sandbox-notes.md), "Final approval"): the Story Actions Board, its suggestion and availability presentation, the Paper Flight composer and its movements, and the unbuilt workshop's ghost shed.

## 6. Cross-cutting requirements

### 6.1 Constitutional invariants

- **Local-first and version-control independence:** no network, account or Git. A guard asserts this (AC-028).
- **Methodology authority:**
  - Studio holds only the fixed control-to-command set, the record contract's stage order for guidance, FR-005's placement and the board's presentation rules of 2.7, each rule citing the Skill gate it mirrors.
  - It parses no Skill.
  - The agent and the methodology decide eligibility. The board's availability is graphical interface guidance about its own shortcuts: no dispatch is refused on it, no server module holds it, and the terminal and the agent are never restricted (BR-1, BR-12).
  - **Decided (UD-1):** the Product Owner rejected the reading of contextual graphical availability as independent enforcement; `AGENTS.md` §6, the Development Methodology and the record contracts are unchanged (2.7.7).
- **Filesystem truth:** the outcome comes only from observation and records (FR-021, FR-022). The book's state comes from Studio's own terminal sessions, never from output.
- **Agent independence:**
  - It uses the recorded integration and its existing login.
  - It manages no credential.
  - The only arguments are those declared for model, effort and session identity, chosen by the user (BR-4, BR-9).
- **Shared Core:** the manifest comes through Core. Invocation, detection and declarations come through Agents, with no copy in Studio (BR-5).
- **Project isolation:**
  - The agent starts in the canonical root.
  - Studio writes no file.
  - The agent itself has the user's normal permissions, as in any terminal.
- **Distribution integrity:** the Agents package is already shipped for the CLI, and Studio's new dependency is inside the same package (6.4).

### 6.2 Data declaration

- **User text:** prompt text, which may be sensitive. It is sent only to the server and to the agent's arguments (FR-026).
- **Choices:** model and effort ids.
- **Identities:** session-identity UUIDs, held in server memory only and passed as agent arguments. They are visible in process listings, which is disclosed (NFR-2).
- **Read only:** the manifest and the Skill files' existence.
- **Read only:** record facts that are already read.
- **Classifications:** none are defined by the project, so none apply.

### 6.3 Obligations that do not apply

- **Product Methodology:** empty, so no obligation applies.
- **Show-Runners:** not configured, so there is no review profile. The Product Owner's visual review is the Sandbox's.
- **Real-world and persona tests:** not requested.

### 6.4 Registries, distribution and records

- **Disclosures** (`rdd studio --help`, the package statement, the `studio-terminal` disclosure) are updated to say that Studio starts the project's recorded agent when the user sends a command. They state that its prompt, model, effort and conversation identity are visible to process listings. Under D they add the concurrent-resume caveat.
- **Distribution:** the expected inventory and graph assertions are updated **after verifying the actual inventory at implementation**, as the Story `v2/009` plan's PD-9 lesson requires. No counts are taken from Fundamental.
- **Records:** no record, registry or tracker of the project is written by Studio.
- **The visual foundation:** FR-031 amends Story `v2/007`'s foundation (terminal cloud frame, planet placement, ground, tree rooting); Reconcile records it in Fundamental (section 11).
- **Issues:** none are registered. `Q-006`, `Q-007`, `Q-013`, `Q-017` and `RB-002` are only cited. Under PD-1 E, one Issue would be registered for the deferred FR-017.

## 7. Verification

### 7.1 Automated verification contracts

| VC | Layer | Contract |
|---|---|---|
| **VC-01** | Unit (`packages/agents`) | `describeSessionInvocation` returns exactly fixed + identity + declared choice arguments + `--` + prompt, byte for byte. This holds for prompts with `;`, `&&`, `$(…)`, backticks, quotes, a leading `-`, line feeds and non-ASCII. Undeclared choice ids are refused. The declarations contain only the four allowed flags with declared values. `describeInvocation` and `rdd agent` are unchanged, with Story `v1/004` AC-016's test updated for the new declarations. |
| **VC-02** | Unit and integration (server, synthetic projects) | Availability: all present gives all available. Each of these gives the stated reason: a Skill file removed, a Skill unlisted, a Skill that is a link or a folder, an invalid manifest, no integration, an unregistered integration, an uninitialized folder. Restoring a file is picked up on the next trigger. A spy proves no Skill file is opened for reading. |
| **VC-03** | Unit (registry and session, with fake `spawn`) | A program session spawns the executable directly with its arguments, cwd the root, and the environment of `v2/004` AC-004. A changed root identity is refused. The agent's exit ends the session with its exit information. Closing a running agent session needs confirmation. The limit and racing creations hold at 16. A shell session is unchanged. |
| **VC-04** | Integration (real instance, raw channel clients) | `dispatch` and `preview` validation. **Status re-read:** a dispatch from a stories level whose version hub was edited on disk to `Released` (or to an unreadable row) **after** the last delivered `records` message is refused, proving the decision used a fresh reading. Also: each malformed, oversize or extra-key message, unknown command, wrong target kind, foreign or traversing path, undeclared choice, free model string, unknown or foreign conversation, and missing capability is refused under the existing connection discipline, and starts nothing. Every FR-018 refusal cause returns its class, with no process, terminal or file left. |
| **VC-05** | Integration (fixture agent) | The book lists only conversations this instance started; a shell terminal or a hand-run fixture is never listed. **State:** a fixture exiting with code 0 or 1 reads `ended-normally`; one killed by a signal, or closed by a confirmed close while running, reads `ended-forcibly`. **Continuing:** a `running` conversation is refused with its reason, nothing is started, and **no signal is sent to it** (spy on the session's `end`). An ended one (each kind) starts exactly one new session, with `--resume <the same UUID>` and the composed prompt. **Concurrency:** 2, 5 and 20 concurrent continuations of one conversation, from one and from two connections, start exactly one; the rest are refused as "already being continued". **Release:** a continuation refused after reservation (agent not found by seam, limit, adapter refusal) releases it, and a later one succeeds. A restarted instance has an empty book. |
| **VC-06** | Unit (page, pure `composer.ts`) | The preview tracks revisions: an answer for an older revision is not shown, and Send is disabled until the current revision's answer arrives. The server's `preview-result` equals `commandPrompt` for that text (integration). Text bound, control characters, lone surrogates and blank-text rules. The pre-fill per command, including `--story <path>`. The preview marks direction and invisible characters, and the text sent is unchanged. Only Send dispatches: no other event (Enter, Escape, Cancel, close, choice changes, navigation, reload, disconnect, hidden, **an outside press**) produces a dispatch. A double Send gives one dispatch. **The Send state machine (revisions 3 and 4):** `sending` disables Send and Cancel; `refused` returns to `editing` with the text, the choices and the reason; a connection closed after the message left returns to `editing` as **`unknown`**, with the text, the choices and the unknown-outcome words, **never** a refusal or failure word, and sends nothing more by itself; a page disconnected before Send sends nothing and says "not connected: nothing was sent". No client timer produces an outcome. There is never a fallback between destinations. |
| **VC-07** | Unit (pure `page/commands/guided.ts`: the suggestion) | AC-004's table **as revised** (2.7.3): Sandbox `Not Started` suggests Sandbox alone; a round under way suggests its IP stage when offered; awaiting approval, all done, rows not in a recognizable order, unreadable, not `In Development` and Story 000 suggest nothing, each with its words; Sandbox returned to `Not Started` with Tasks `Completed` suggests Sandbox. There is never a model, effort or destination in a suggestion, and a suggestion never changes an outcome of the matrix. |
| **VC-08** | Unit (city mapping on model fixtures) | Ghost Building present only when the version is recorded `In Development`, and absent with its words for `Released`, another word, unrecorded, unreadable, not contracted, no contract or not read. Launchpad at the root only. Unbuilt workshop at the root plus the action on real workshops, and no real workshop without `fixes/`. **Every recognized Story level has exactly one board slot, between the console and the specification, and Story 000 none; the slot is not an entry, not enterable, and outside volumes, counts and breadcrumbs. The console has no command controls and still opens the hub document. The entries' list holds the action entries and one "Story actions" entry after the console.** Actions are named as actions, are not enterable, and are outside volumes, counts and breadcrumbs. With records unavailable, the commands offered are identical and the ghost and suggestion are neutral. |
| **VC-09** | Component (foundation static markup) | Static render of `unbuiltWorkshop` (ghost shed) and of **`storyActionsBoard` compact and at progress 0.25, 0.5, 0.82 and 1**, and of the **paper sheet's states** (folded small, unfolded, mid-crumple, each of the four folds, the airplane), in light and dark, every season and each state. Action drawings are identical before and after a dispatch. Contrast assertions cover new text and controls, the board's rows and Run states included. The hose and unapproved-object guard covers the new files. |
| **VC-10** | Integration (real instance, fixture agents) | `dispatch-result` words. Fixtures printing "Done", "Success", "Error" or nothing, exiting 0 or 1, or staying running change nothing but the existing ended state. A fixture that writes a Story folder and hub, a stage edit, a version folder with an `In Development` hub, or `fixes/` produces the corresponding observation and records messages without a reload. Between dispatch and writing, no message differs. |
| **VC-11** | Guards | `server/commands.ts` never calls a session's or the registry's ending operations. No module under `server/` imports `page/commands/guided.ts` or refuses a dispatch on a stage row (UD-1); `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md` and the methodology resources are unchanged by this Story's diff. The page holds no command-prompt composition. `server/terminal/` and the page do not import `@rdd-toolkit/agents`. No code reads terminal output to produce a word or state. The terminal code names no program. Studio's source holds no model or effort word. No command or stage maps to a choice. No Git, roadmap, release control, launch animation or methodology channel. A sentinel text and choices dispatched in tests appear in no project file, Studio output or error, and no test report. Nothing is written to browser storage by `page/commands/`. |
| **VC-12** | Component (static markup) and logic | Native buttons with the stated accessible names, the suggestion and reasons included. The entries' list stays visually hidden except for the focused entry, and holds the board's entry. The expanded board is a labelled dialog; the veil takes the first outside press and activates nothing beneath; Escape and focus leaving it fold it; focus returns to its entry. The composer's labelled fields and controls. A polite live region. Focus entry and return, in logic. Reduced motion stills every new movement, the lamp's breathing included. |
| **VC-13** | Measurement and distribution | Send to terminal-listed time with the fixture agent (target at most 1.5 s on the Product Owner's machine, reported, not guaranteed); continuation likewise. The dispatching page adds the fixed 1,260 ms and 550 ms movements, reported separately (NFR-4). The page's size before and after. The disclosure texts asserted where the existing ones are. The distribution inventory updated after verification. |
| **VC-15** | Unit (pure `page/commands/guided.ts`: the matrix) and integration (real instance) | **Unit:** every cell of 2.7.2's tables and the four whole-Story rules, each with its reason words; UD-2 to UD-6 as decided. **Exhaustive invariants** over all 5,120 combinations of the six rows, for each version status (`In Development`, `Released`, unreadable), with one row unreadable, and with each Skill missing: unreadable rows and rows not in a recognizable order withhold nothing except by FR-002 (and `Released`); `Released` withholds all six; Specify is withheld once `Completed`; no command is withheld only because its own stage is `Completed`, except Specify and rule 4; Implement is withheld whenever Sandbox is not done. **Legitimate iterative states** (2.7.1's list: the Plan–Sandbox loop, Sandbox revalidation with Tasks done, each step of an implementation iteration, a Plan return inside it) are each asserted to be in a recognizable order, with the outcome the matrix states. **Integration (UD-1):** a board dispatch whose Story hub is edited on disk after the last delivered `records` (for example, Specify from `Completed` to `Awaiting Approval` under a composer for Plan) is **started**, exactly as before the edit: no refusal, no extra word, and the fixture receives `/rdd-plan …`. **Guards:** one copy of the rules, imported by the page's board only. |
| **VC-16** | Unit (page: the flight controller, with a fake clock and animator) and integration (fixture agent) | **Sequencing:** Run folds the board, and the composer starts opening only after the fold ends; no second composer opens while one is out (focus moves to it); the board does not expand while a composer is out; a second Run while folding does nothing. **No movement before the answer:** `refused` and `unknown` leave the sheet unfolded, and no airplane or cloud movement plays; `started` plays fold, flight and arrival, then focuses the terminal. **Lengths (T-1):** the constants equal the case's `PAPER_TIMING` and board values, and the movements last 620 / 465 / 586 / 380 / 1,260 / 550 ms on the fake clock (the board's scaled by the share of the way left). **Independence:** a hidden page, reduced motion and a resize end a movement at its end state; nothing server-side waits for a movement. **Cancellation:** Cancel and Escape crumple and return focus to the opener, and are disabled while sending. **Output:** a fixture agent that prints immediately and keeps printing during the movement shows its whole output, once and in order, when the cloud appears. |
| **VC-14** | Integration (two clients) | `dispatch-result` and `preview-result` go only to the requesting connection. Both clients see the new terminal in `terminals`, and the conversation's new state in `commands`. Two clients continuing the same ended conversation yield exactly one start. **Unknown outcome (T-2):** a raw client sends a valid new-session dispatch, and one a continuation, and closes before the answer (also with the fixture's version query delayed, so the close lands mid-dispatch); each dispatch still completes or refuses on its own: a started one is exactly one session, which a new connection sees in `terminals` with its `started` command and restores through the existing attach and snapshot, its conversation `running` in `commands`; a refused one leaves nothing and releases its reservation; nothing is ever started twice. |
| **VC-17** | Unit, component (static markup) and existing terminal suites | **The slim cloud (UD-7):** `slimOutline` has `OUTLINE_POINTS` points starting at the top middle, clockwise; the band, corner, header and seed are the approved values; `slimTextBox` lies inside the core; the placeholder's outline blends into it point by point; a cloud with a `from` box starts there; static renders, light and dark, opening and open; `initial: open` does not replay the growth; move, resize limits, cascade, raise, close confirmation and focus escape hold (existing suites, with geometry assertions updated for the approved frame only). **The planet (UD-8):** for 1024 × 700 and 1440 × 900, the centre is at distance 1,140 from the bottom-left corner in the direction −13.6°, the radius is unchanged, and the level's middle entry is at the middle of the visible arc; after the carry every placed object's base lies on the planet's rim and its angle is turned by −13.6°; scrolling, the turn between levels and hit-testing keep objects on the arc. **The ground:** with `surface: 1`, every tree base of every level, season and density lies on the ground (its distance from the centre at most the radius); with `surface: 0` the spots are unchanged. Static renders of Ongoing's and Fundamental's root levels, a `stories/` level and a Story level, light and dark. |
| **VC-18** | Guards (test harness) and scenario preconditions | **Fixture isolation (T-3):** `server/commands.ts` takes its agent search path from an injected seam (default: the environment's `PATH`, as `detectAgent` does); every Story 010 test that can dispatch sets it to directories inside the test's temporary root only: a fixture `bin` holding the fixture `claude`, or an empty directory for "not found". A harness guard asserts, before and after each such test, that every directory of the seam is inside the temporary root, that `findExecutable("claude", seam)` is the fixture's path or nothing, that the executable a session spawned is inside the temporary root, and that the existing tripwire did not run. The fixture `claude` is a `/bin/sh` script that `exec`s the absolute `process.execPath`, so it needs no `PATH`. Process-level tests launch Studio by absolute paths with a `PATH` of the temporary `bin` and `/usr/bin:/bin:/usr/sbin:/sbin`, and assert that no directory of it holds a `claude` other than the one they put there. |


### 7.2 Commands and gates

**Affected workspaces:** `packages/agents` and `apps/studio`, plus their dependents (`apps/cli`, `tools/distribution`).

**Per parent slice:**
- `npm run typecheck` and `npm run lint`;
- `npm test -- --workspace <ws> -- <files>` for the slice's VCs;
- the Onion of `tests/README.md` before each commit (Ring 0: `npm test -- --affected`).

**The full `npm test`** runs only on the Product Owner's explicit authorization.

**The fixture agent:** a script that answers `--version`, records its arguments **outside the project** (in the test's temporary directory), and reads lines, writing a fixture file on a fixed command word. It can delay its version answer by a fixture-only setting (never read by Studio), so a test or scenario can act while a dispatch is in flight. It is added to the existing synthetic-project fixture (`apps/studio/test/fixtures/ongoing-fixture.mjs`) as a `claude` executable in a fixture `bin` directory, a `/bin/sh` script that `exec`s the absolute path of Node, so it needs no `PATH` itself.

**Fixture isolation (revision 4, T-3; NFR-6).** No test or scenario may discover or start a real installed agent; no real agent execution or model call is authorized. The Product Owner's machine has a real `claude` (`~/.local/bin`), and a Studio terminal's login shell may restore the user's own `PATH` from their profile.
- **Automated:** the agent search path of `server/commands.ts` is an injected seam, set in every test to the test's temporary directories only (VC-18). The shells' `PATH` keeps the existing tripwire first, and the tripwire must not have run. The "agent not available" cases use an empty temporary directory, never the inherited `PATH` and never a system directory.
- **By hand:** the scenarios' runbook (written at Tasks) launches Studio with Node and the CLI by absolute paths and a `PATH` of exactly `<fixture-bin>:/usr/bin:/bin:/usr/sbin:/sbin`. Its first check, in the same shell, is `command -v claude`, which must print the fixture's path (or, for the unavailable step, nothing); the scenario stops otherwise. Inside Studio's terminals, the fixture is run only by its absolute path, never as `claude`.

### 7.3 By-hand scenarios (Product Owner, synthetic project, fixture agent, no model call)

#### SC-001: Plan a Story from its board, in a new session with a chosen model and effort [Happy Path]
- **Target Surface:** Studio in the Product Owner's browser.
- **Precondition:**
  - The synthetic project is initialized with the `claude-code` integration and every Skill.
  - The methodology declares `2.2.0`.
  - Version `v2` is recorded `In Development`.
  - Story `v2/003` has Specify `Completed` and Plan `Not Started`.
  - Studio is launched by the isolation runbook (7.2): `command -v claude` under Studio's `PATH` printed the fixture's path, and nothing else named `claude` is on that `PATH`.
- **Steps:**
  1. Go to Story 003 and press its Story Actions Board.
  2. Read the expanded board, then press Run on Plan.
  3. On the sheet, choose "New session", model "Opus", effort "high". Add " focus on tests" after the pre-filled path. Press Enter once, then press Send.
  4. In the new terminal, type the fixture's command word that records Plan as `In Progress` in the hub.
- **Expected Result (Pass/Fail Oracle):**
  - Step 1: the board expands; the page behind is veiled.
  - Step 2: six rows in lifecycle order with their recorded states. Plan is suggested, with "Specify is recorded Completed and Plan Not Started". Specify is withheld ("approved: corrections go through Plan"); Sandbox, Tasks, Implement and Reconcile are withheld, each with its reason. After Run, the board folds to compact first, and only then does the sheet come out of it, "Re /rdd-plan", "At knowledge/ongoing/v2/stories/003-…", the text field focused.
  - Step 3: Enter added a line and sent nothing. After Send the button read "Sending…"; then the sheet folded into an airplane that flew away, and exactly one new cloud, in the slim frame, came out of where it vanished, in front, with focus in its terminal. The fixture shows its arguments: `--session-id <uuid> --model opus --effort high -- "/rdd-plan knowledge/ongoing/v2/stories/003-… focus on tests"`, and its first printed line is in the terminal. The words said "Started Claude Code with /rdd-plan in Terminal N (model requested: Opus, effort requested: high)".
  - Step 4: the console's Plan lamp shows in progress. In the board, Plan stays suggested ("continue Plan"). Nothing else changed before the file did.

#### SC-002: A new Story, then continue its conversation [Happy Path]
- **Target Surface:** Studio.
- **Precondition:** as SC-001. `v2/stories/` is in view.
- **Steps:**
  1. Activate the "New Story" ghost building, type "Export to CSV", choose "New session", the agent's default, and Send.
  2. In that terminal, type the fixture's command word that creates `stories/004-export-csv/` with its hub (Specify `Completed`).
  3. Expand Story 004's board, Run Plan, and choose "Continue Terminal N's conversation".
  4. End the fixture agent in Terminal N, and choose "Continue Terminal N's conversation" again. Send.
- **Expected Result (Pass/Fail Oracle):**
  - Step 1: the fixture's arguments are `--session-id <uuid> -- "/rdd-specify Export to CSV"`, with no model or effort argument.
  - Step 2: a construction site for 004 rises by the live change, and the ghost building's look never changed.
  - Step 3: the continuation is unavailable, with "still running … end it first", and Send starts nothing.
  - Step 4: one new terminal in front with focus. The fixture's arguments are `--resume <the same uuid> -- "/rdd-plan knowledge/ongoing/v2/stories/004-export-csv"`. The sentence names the continued conversation.

#### SC-003: Placement, guided availability and the suggestion follow the records; nothing outside the board is restricted [Edge Case]
- **Target Surface:** Studio, and an ordinary Studio terminal.
- **Precondition:** the synthetic project also has:
  - `v1`, recorded `Released`, with one Story;
  - `v3`, whose hub's status row is unreadable;
  - Story `v2/005` with Specify `Awaiting Approval`;
  - Story `v2/006` with Plan `Not Started` but Tasks `Completed` (not a recognizable order);
  - Story `v2/007` with Specify, Plan, Sandbox and Tasks `Completed` and Implement `In Progress`.
- **Steps:**
  1. Visit the `stories/` level of `v1`, `v2` and `v3`.
  2. Expand the boards of Stories 005, 006, 007 and the `v1` Story.
  3. On Story 007's board, Run Plan and Send with the default choices.
  4. On Story 003's board (as in SC-001), Run Plan; before Send, edit 003's hub on disk so that Specify reads `Awaiting Approval`; then Send.
  5. In an ordinary Studio terminal, run the fixture **by its absolute path** (never as `claude`) with `/rdd-tasks knowledge/ongoing/v2/stories/005-…`.
- **Expected Result (Pass/Fail Oracle):**
  - Step 1: a ghost building in `v2` only. `v1` reads "recorded Released" and `v3` reads "status cannot be read". In every level the planet stands in the bottom-left corner on grass, as in the approved case, and no tree hangs in the air.
  - Step 2: the rows follow plan section 2.7.2 exactly. 005: no suggestion, "Specify is awaiting your approval"; Specify withheld ("awaits your approval, in its conversation"), Plan withheld, "needs an approved specification". 006: every command offered, "the Story's stages are not in a recognizable order: no guidance", no suggestion. 007: Plan and Sandbox "need your direction: implementation has begun", Tasks "needs your direction", Implement offered and suggested ("continue Implement"), Reconcile withheld. `v1`: all six withheld, "v1 is recorded Released".
  - Step 3: the dispatch started, with no extra confirmation or warning.
  - Step 4: the dispatch **started**: the airplane flew, one terminal appeared, and the fixture received `/rdd-plan knowledge/ongoing/v2/stories/003-…`. No refusal or warning was shown (the agent's Skill decides). Re-expanding 003's board now shows Plan withheld, "needs an approved specification".
  - Step 5: nothing in Studio prevented or commented on it.

#### SC-004: Interruption, stopping and reload [Offline]
- **Target Surface:** Studio.
- **Precondition:** as SC-001. The composer is open with text.
- **Steps:**
  1. Stop Studio (Ctrl+C in its terminal) with the composer open, then relaunch it and reload the page.
  2. With the fixture set to delay its version answer by a few seconds, open the Launchpad's composer, type "v3 from v2" and press Send. While it reads "Sending…", suspend Studio's server process (`kill -STOP <its pid>`, from the Terminal panel) until the page says the connection is lost; then resume it (`kill -CONT <its pid>`).
  3. Wait for the page to reconnect, and look at the terminals.
  4. Press Send again, deliberately.
- **Expected Result (Pass/Fail Oracle):**
  - Step 1: nothing was sent. The relaunched page has no draft and an empty continuation list. No terminal was left running.
  - Step 2: the sheet stays unfolded with the text and choices kept, and says the outcome is **not known** ("…whether the terminal started is not known…"). It says neither "refused" nor "failed". No airplane or cloud movement played.
  - Step 3: either **exactly one** new terminal is listed, with "Started with /rdd-register-version", appearing as any new terminal without taking focus, or **none** (the dispatch ended in a refusal Studio could not deliver); which one is not predicted, because the server's timing during the suspension decides it. In neither case was anything sent again, and the sheet still holds the text.
  - Step 4: exactly one more terminal starts, by the user's own press.

#### SC-005: Hostile input and refusals [Guard]
- **Target Surface:** Studio.
- **Precondition:** as SC-001. The Repair Workshop at Ongoing's root is in view.
- **Steps:**
  1. Open the Repair Workshop and press Send with an empty text.
  2. Type `$(touch pwned); y` followed by a line break and `--dangerously-skip-permissions`, then Send.
  3. Relaunch Studio by the isolation runbook with a `PATH` of exactly `/usr/bin:/bin:/usr/sbin:/sbin` (no fixture), after checking that `command -v claude` under that `PATH` prints **nothing**; then Send any text from the Launchpad.
  4. Delete `.claude/skills/rdd-sandbox/SKILL.md`, and expand Story 003's board.
- **Expected Result (Pass/Fail Oracle):**
  - Step 1: refused with "Describe … first". Nothing started.
  - Step 2: the fixture received one prompt argument equal to `/rdd-fix ` plus the exact text. No `pwned` file exists anywhere. No permission prompt was answered.
  - Step 3: refused with "Claude Code is not available: not found on the search path", and no terminal. The real agent installed on the machine was not found or started.
  - Step 4: within the period, Sandbox is withheld with "not installed in this project", and every other row is as before.

#### SC-006: Keyboard, screen reader, dismissal and reduced motion through every entry point [Edge Case]
- **Target Surface:** Studio, keyboard only for steps 1 and 2, with VoiceOver if the Product Owner chooses (not required; recorded as stated).
- **Precondition:** as SC-001. Reduced motion on.
- **Steps:**
  1. Using only the keyboard, reach through the entries' list the Launchpad, the unbuilt workshop, a real workshop of `v2/fixes/`, a ghost building, and Story 003's "Story actions" entry. Expand the board, move through its rows, press Escape.
  2. Open a composer, tab through every field, cancel it, then reopen it and send.
  3. With the pointer, expand Story 003's board, then press on the hub's console visible under the veil.
- **Expected Result (Pass/Fail Oracle):**
  - Step 1: the list shows only the focused entry, as a chip; every entry is named with its command, state and any suggestion. The board's dialog is announced, each Run is named with its reason, and Escape folds it with focus back on its entry.
  - Step 2: focus entered the composer and returned to the opener on Cancel. After Send, focus is in the new terminal. Sentences were announced politely. No movement animated: each ended in one step.
  - Step 3: the press only folded the board; the hub document did not open.

### 7.4 Real-agent check RA-1 (authorized 2026-12-12; run 2026-12-12; **passed, with the limitations below**)

**Setup.**
- **The project:** a disposable project outside the repository, `/private/tmp/claude-501/s/440567147435/scratchpad/ra1-project`. It holds:
  - a probe Skill, `rdd-ra-check`, which answers exactly `RA1-OK $ARGUMENTS` and uses no tool;
  - project hooks, `SessionStart` and `UserPromptSubmit`, that append their input to `ra1-hook.log`;
  - the driver `ra1.sh`, which runs the product's exact argument forms.
- **Who ran it:** the Product Owner, in the Terminal panel, with their existing login. They answered Claude Code's trust dialog and typed `/exit`.
- **The evidence:** read afterwards from the hook log, the driver's exit codes and Claude Code's own transcripts of the two conversations (`f222bb2d-…` and `2bb20d27-…`).
- **Cost:** three small model calls.

**Events, as reported by the Product Owner and confirmed by the transcripts.**
- **The 401 error.** Step 1's first model call failed with an OAuth 401 (`authentication_error`, "OAuth access token is invalid"). The Product Owner ran `/login` in the same session, and retyped the same command there.
- **The update.** Claude Code **auto-updated from 2.1.96 to 2.1.346 between steps 1 and 2**. Steps 2 and 3 ran on 2.1.346, the version now installed.

| Step | Arguments (exactly the product's form) | Version | Result |
|---|---|---|---|
| 1. New conversation | `--session-id f222bb2d-… --model haiku --effort low -- "/rdd-ra-check new-conversation"` | 2.1.96 | The argument prompt **was expanded as the Skill command**: the transcript's user message carries the command name and arguments, and the Skill's body was loaded before the call. That first call failed with the 401. The `RA1-OK new-conversation` answer came from the **same command retyped by hand** after `/login`. The model was `claude-haiku-4-5-20251001` (`haiku` alias, SessionStart hook and transcript). Exit 0 after `/exit`. |
| 2. Resume the ended conversation | `--resume f222bb2d-… -- "/rdd-ra-check resumed-conversation"` | 2.1.346 | **Passed.** The hook's `SessionStart` had `source: resume` with **the same session id**. The same transcript file continued, with the earlier history in context. The argument prompt was expanded as the Skill command, and the answer was `RA1-OK resumed-conversation`. The requested model stayed `claude-haiku-4-5-20251001`, with no `--model` passed. Exit 0. |
| 3. New conversation, other choices | `--session-id 2bb20d27-… --model sonnet --effort high -- "/rdd-ra-check second-model"` | 2.1.346 | **Passed.** The Skill was invoked from the argument prompt (`invokedSkill: projectSettings:rdd-ra-check`), and the answer was `RA1-OK second-model`. The model was `claude-sonnet-5-5`. **Effort `high` was applied**: the recorded API request carries `output_config.effort: "high"`, and the turn records `effort: "high"`. Exit 0. |

**Established.**
- **Slash commands from the argument prompt run as Skill commands:**
  - in a **new** conversation, fully on 2.1.346 (step 3), and up to the call on 2.1.96 (step 1);
  - in a **resumed** conversation, fully on 2.1.346 (step 2).
- **Conversation identity:** `--session-id` sets the conversation's identity, and `--resume <that id>` continues the same conversation with its history.
- **Model selection** works (`haiku` and `sonnet` resolved to different models), and **effort selection** works on a model that supports it (`high` on Sonnet 5.5).
- **Ending:** `/exit` ends the agent with exit code 0, which Studio records as "ended normally".

**Limitations (stated, not claimed away).**
1. **Step 1's success is partial.** On 2.1.96, the argument path was verified only up to the model call (the 401). Its successful answer was a hand-typed retry. The argument path is fully verified on 2.1.346 only.
2. **Mixed versions.** The steps ran on two versions. Resume was verified only on 2.1.346, continuing a conversation created by 2.1.96.
3. **Effort was observed only for `high` on Sonnet 5.5.**
   - `low` on Haiku 4.5 left no trace: the transcript of 2.1.96 records no effort, and the resumed turn on Haiku 4.5 recorded `perTurnEffort: null`.
   - The documentation says models it does not list (Haiku 4.5 among them) do not support effort.
   - `medium` and `max` were not exercised.
4. **Alias resolution depends on the version.** On 2.1.96, `haiku` resolved to Haiku 4.5; the documentation maps it to Haiku 5.5 from v2.1.293. Studio's words therefore stay "model requested: Haiku" (FR-020), never a resolved model name.
5. **A resumed conversation kept its earlier model.** That model was Haiku 4.5, not the agent's default. EC-24's wording is corrected to state this observation.
6. **The permission mode changed.** Step 3's conversation ran in the `auto` permission mode, while steps 1 and 2 ran in `default`. Studio passed no permission flag; this is the agent's own configuration after its update, and is recorded as an observation. Studio neither sets nor relies on it.
7. **Not exercised here:** concurrent resumes of one conversation, a forced end, and a Ctrl+C ending. These are Studio-side behaviors, covered by VC-05 with fixture agents.
8. **One machine:** one macOS machine, one account, the Anthropic provider. No other provider or OS.

### 7.5 Traceability

| AC | Verification |
|---|---|
| AC-001 | VC-04, VC-11 |
| AC-002 | VC-02, SC-005 |
| AC-003 | VC-01, VC-03, SC-005 |
| AC-004 | VC-07, SC-001, SC-003 |
| AC-005 | VC-08, SC-003 |
| AC-006 | VC-08, VC-09, SC-001 |
| AC-007 | VC-08, VC-09, SC-006 |
| AC-008 | VC-08, SC-006 |
| AC-009 | VC-08, VC-09, SC-002 |
| AC-010 | VC-06, SC-001 |
| AC-011 | VC-06, VC-16, SC-001, SC-004 |
| AC-012 | VC-06, SC-005 |
| AC-013 | VC-05, SC-002 |
| AC-014 | VC-01, VC-06, SC-001 |
| AC-015 | VC-04 |
| AC-016 | VC-03, VC-10, SC-001 |
| AC-017 | VC-05, SC-002, RA-1 (run, passed with limitations) |
| AC-018 | VC-03, VC-04, VC-05, VC-14, VC-15, SC-003, SC-004, SC-005 |
| AC-019 | VC-14, VC-16, VC-17, SC-001, SC-004 |
| AC-020 | VC-10, SC-001 |
| AC-021 | VC-10, SC-001, SC-002 |
| AC-022 | VC-10, SC-002 |
| AC-023 | VC-12, SC-006 |
| AC-024 | VC-09, VC-17, plus the Sandbox review (approved 2026-12-12) |
| AC-025 | VC-11 |
| AC-026 | VC-11, VC-13 |
| AC-027 | VC-08, VC-02, VC-15 |
| AC-028 | VC-01, VC-11 |
| AC-029 | VC-13, VC-18, SC-001, SC-005 |
| AC-030 | VC-15, VC-07, VC-11, SC-001, SC-003, SC-005 |
| AC-031 | VC-16, VC-10, SC-001, SC-004, SC-006 |
| AC-032 | VC-17, SC-001, SC-003 |

**Every FR is reached through its ACs:**
- FR-001 to FR-012: AC-001 to AC-012.
- FR-013: AC-013.
- FR-014: AC-014.
- FR-015: AC-003 and AC-015.
- FR-016: AC-016.
- FR-017: AC-017.
- FR-018: AC-018.
- FR-019 and FR-027: AC-019.
- FR-020 to FR-026: AC-020 to AC-026.
- FR-028: AC-027.
- FR-029, FR-030 and FR-031: AC-030, AC-031 and AC-032.

## 8. Delivery boundaries (for `/rdd-tasks`)

A suggested order of **five parent slices** (revision 4); `/rdd-tasks` decides the slices. Slices 1 and 2 are revision 2's, with two additions to slice 2. Revision 3's separate "guided rules" slice is folded into the board's slice, because the rules no longer touch the server (UD-1), and a foundation slice takes its place.

1. **Agents declarations** (FR-003, FR-014, PD-1 D's identity), with VC-01. Backend only.
2. **Agent sessions and the dispatch on the server** (FR-002, FR-013, FR-015 to FR-018, FR-025, FR-026):
   - the registry's program sessions;
   - `server/commands.ts`, with its agent search-path seam (T-3);
   - the shape module;
   - the protocol (revision 2's classes);
   - the `studio → agents` dependency;
   - the disclosures and the distribution update;
   - the fixture agent and its isolation guards.

   VC-02 to VC-05, VC-10, VC-11, VC-13, VC-14 (the unknown outcome included) and VC-18. Nothing visible changes yet.
3. **Visual foundation refinements** (FR-031; UD-7, UD-8; 2.10):
   - the slim terminal cloud for every terminal, with the optional `from` box;
   - the planet's corner placement, carried through the navigation, the live changes, the open country and the sky;
   - the grass-covered ground and the rooting rule for trees.

   VC-17, with the existing terminal-cloud and foundation suites updated only where they assert the old geometry. Visible in every level; no command yet. Placed before the composer because the composer's arrival grows out of the slim cloud's `from` box and its origin is an object placed on the corner arc.
4. **The Paper Flight composer and the creation placeholders** (FR-001, FR-005, FR-007 to FR-012, FR-019 to FR-024, FR-030):
   - `page/commands/` with the paper composer, its geometry, the Send state machine (the `unknown` outcome included) and the flight controller;
   - the ghost building, launchpad, unbuilt workshop (ghost shed) and the real workshop's action;
   - the cloud's arrival from the airplane's vanishing point, the started words and focus.

   VC-06, VC-08, VC-09, VC-12, VC-16. Unlocks SC-002 (its first half), SC-004, SC-005 and SC-006 (steps 1 and 2 for the placeholders).
5. **The Story Actions Board and its guidance** (FR-004, FR-006, FR-013, FR-023, FR-028, FR-029, FR-030):
   - `page/commands/guided.ts` (the matrix and the suggestion, graphical guidance only);
   - the foundation's `storyActionsBoard`, its slot in every Story level, and its entry in the entries' list;
   - the expanded dialog with the guided rows, the suggestion, the veil and the dismissals;
   - the hand-over: fold, then the composer out of the board; continuation from the board.

   VC-07, VC-08, VC-09, VC-11 (the UD-1 guards), VC-12, VC-15, VC-16. Unlocks SC-001, SC-002, SC-003 and SC-006.

## 9. Risks and mitigations

- **Claude Code moves fast, and the local agent is old** (2.1.96 against a reference describing 2.1.3xx).
  - *Mitigation:* declare only what both the installed help and the current reference document (PD-2).
  - Record the version in RA-1 if authorized.
  - An unsupported choice is the agent's message in the terminal (EC-22). Studio says only "requested".
- **A resumed initial prompt's slash expansion is not documented** (PD-1 D). *Mitigation:* RA-1 on authorization. Otherwise the limitation is stated, and FR-020's truthful sentence never claims the command ran.
- **The same conversation is resumed by hand in another terminal while Studio continues it.**
  - Studio cannot know, and the documentation warns that both processes write to one transcript.
  - *Mitigation:* disclosure. Studio itself never runs one conversation twice, because the book refuses while running.
- **The agent as a session's process changes close and idle semantics.** *Mitigation:* a running agent session is always "not idle" (confirmation), and VC-03 covers it. Shell sessions are untouched.
- **The page and server sharing a shape module may hit the build split** (PD-6). *Mitigation:* stop and report, never duplicate.
- **Availability freshness** (Skill files are outside `knowledge/`, so the observation may not see them). *Mitigation:* the 20 s period plus a re-check at every dispatch. A stale "available" is refused at Send with the true reason.
- **An unknown outcome is hard to stage by hand** (SC-004; a loopback channel survives a network disconnection). *Mitigation:* SC-004 suspends the server process and accepts either honest outcome; the deterministic coverage is VC-06 (the page's states) and VC-14 (a raw client closing mid-dispatch).
- **A lost connection hides a started terminal** (T-2). *Mitigation:* the dispatch completes on the server regardless; the page says the outcome is not known, keeps the draft and never resends; the existing listing and restoration show any started terminal with its `started` command. Residual: a user who presses Send again without looking may start a second terminal, by their own deliberate choice; the words ask them to check first.
- **A real agent reached by a test or scenario** (T-3). *Mitigation:* the agent search-path seam limited to temporary directories, the tripwire, the guards of VC-18, and scenario preconditions that print what `claude` resolves to; fixtures run by absolute path in terminals.
- **Distribution tests already recorded failing** (stale counts). *Mitigation:* classify before changing them, and update only for this Story's real additions.
- **The guided rules mirror the installed Skills' gates and can drift from them** when the methodology changes. *Mitigation:* they apply only to the methodology version with the record contract; every rule cites its Skill gate (2.7.5); unreadable or contradictory rows withhold nothing; no dispatch is refused on them, and the terminal is never restricted, so a stale rule can at worst disable a board shortcut the user can still run by hand. Reconcile records the dependency in Fundamental.
- **A legitimate iterative state misread as contradictory, or the reverse** (T-4). *Mitigation:* the four contradiction conditions are only those no stage Skill can produce, each checked against the Stage 3 loop and the Stage 5 iteration (2.7.1); VC-15 asserts every listed legitimate state; a misreading in either direction relaxes the board, never the commands.
- **Carrying the corner placement through navigation, scrolling, the planetary turn and the sky** (UD-8), which the case shows only for one still level. *Mitigation:* the case's own rigid carry, applied to the navigation's frame (2.10.2), with VC-17's geometric assertions at two viewports and static renders; if it cannot reproduce the case's composition without a new design choice, implementation stops and reports, with no visual exploration.
- **The slim cloud replacing every terminal's frame** (UD-7) touches the existing terminal-cloud suites. *Mitigation:* behavior is kept (2.10.1); only geometry assertions change, each recorded as an approved behavior change; the emulator is fitted to the new text box and its resize path is covered by the existing suites.
- **Animations and asynchronous results** (the send movement starts only after `dispatch-result`; output arrives during it). *Mitigation:* the session is attached at `started` through the existing snapshot and stream, so nothing waits for an animation and no output is lost (2.8, VC-16).
- **Porting the Sandbox's drawing code** (`paper.ts`, the board's geometry) brings code written as a prototype. *Mitigation:* it is pure and already typechecked and linted; production adds the unit and static-render tests of VC-09 and VC-16, and drops the Sandbox tooling.
- **Narrow windows:** the expanded board is at most 520 × 500 px and the sheet at most 496 px wide, with the sheet's compact layout below 820 px of height, as approved. *Mitigation:* VC-09's static renders include a 1024 × 700 viewport.

**Sandbox: `Completed`** (revision 4). The Product Owner approved the consolidated case on 2026-12-12 and asked for no further visual exploration ([02b-sandbox-notes.md](./02b-sandbox-notes.md), "Final approval" and "Final alignment"). The decisions UD-1 to UD-8 keep what the case shows (the disabled Run buttons, the slim cloud, the planet and ground), so no further Sandbox iteration is needed; the alignment is finalized by this revision, and the stage is recorded `Completed` as the Product Owner directed.

## 10. Plan decisions for the Product Owner's approval

- **PD-1 (FR-017): approved, D**, with the specification correction of section 2.1.1 (spec revision 3).
- **PD-2 (declared choices): approved.**
  - **Models:** `opus`, `sonnet`, `haiku` (aliases, "latest" by the documentation).
  - **Efforts:** `low`, `medium`, `high`, `max`.
  - **Not declared:** `xhigh`, `ultracode`, `fable`, `opusplan` and full model names. They are not in the installed agent's help, or are version-gated, so they are left until verified.
- **PD-3 (dependency): approved.** `studio → agents`, imported only by `server/commands.ts`. No exposure through Core.
- **PD-4 (preview text, revised and approved with the clarification).** A `preview` request and answer per text revision, composed by the recorded adapter on the server. Send is enabled only for the current revision's answer.
- **PD-5 (placement words): approved.** FR-005's reasons go in Ongoing's caption.
- **PD-6 (shape module): approved.** One pure module shared by the page and the server for target shapes.
- **PD-7 (bounds): approved.** The text is at most 16,384 UTF-8 bytes; the `dispatch` message at most 24 KiB; the book at most 64 conversations, in memory.
- **PD-8 (Sandbox): approved.** Recommended, for the four visual items of section 9.
- **RA-1: authorized** by the Product Owner on 2026-12-12, to run before implementation. Results are in section 7.4.

**Revision 3: plan decisions** (approved with revision 4, 2026-12-12).
- **PD-9 (the board as an object with a slot):** the Story Actions Board is a foundation object drawn in a slot of every recognized Story level, between the console and the specification. The slot is not an entry. The board is reached through the entries' list, and expands into a dialog of native buttons.
- **PD-10 (the composer):** the Paper Flight sheet is ported from the case without its Sandbox tooling, with the approved lengths as constants (corrected in revision 4, T-1). The Kite and the three window layouts are not carried.
- **PD-11 (the guided rules), revised by UD-1:** one pure module, `page/commands/guided.ts`, in the page only. No server re-check and no `no-longer-offered` refusal.
- **PD-12 (the flight and sequencing):** one flight controller; the board folds before the composer opens; one composer at a time; no movement before `dispatch-result`; the sheet is non-modal and is never dismissed by an outside press.
- **PD-13 (the cloud's arrival), revised by UD-7:** the slim terminal cloud's optional `from` box, so that a dispatched terminal's cloud grows out of the airplane's vanishing point in the dispatching page.

**Revision 3's unresolved decisions: all eight resolved by the Product Owner on 2026-12-12** (section 0.1; spec OQ-9 to OQ-16):
- **UD-1:** keep `AGENTS.md`, the Development Methodology and the record contracts unchanged, and keep the disabled Run buttons as graphical interface guidance, not methodological enforcement; no server-side enforcement or methodology-based refusal; technical validation kept; the terminal unrestricted. Options A and B are both withdrawn.
- **UD-2:** Specify `Awaiting Approval`: withheld.
- **UD-3:** Tasks after implementation began, outside a recognizable round: needs your direction.
- **UD-4:** Implement `Completed`: offered where its gates hold.
- **UD-5:** a reconciled Story: all six withheld.
- **UD-6:** Sandbox after `Skipped`: offered.
- **UD-7:** the slim terminal cloud, for every terminal cloud (2.10.1).
- **UD-8:** the planet's bottom-left placement, grass-covered ground and rooted trees, in this Story (2.10.2).

**Revision 4: approved by the Product Owner on 2026-12-12.**
- The application of these decisions throughout the plan, and the review corrections T-1 to T-4 (section 0.1): accepted.
- Specification revision 4 (2.9): approved.
- Plan and Sandbox recorded `Completed`. No further planning or visual exploration is required.

## 11. Fundamental knowledge to update at Reconcile

- **`product/studio.md` and `technical/studio.md`:**
  - the dispatch and its messages;
  - program sessions;
  - the conversation book;
  - the revised input-path rule;
  - the disclosure.
- **`product/agent-integrations.md`:**
  - Studio starts the recorded agent;
  - the declarations;
  - the revision of Story `v1/004` FR-020;
  - the compatibility facts of the research note.
- **`technical/workspace-architecture.md`:** `studio → agents`.
- **`product/visual-world.md` and `technical/visual-world.md`:**
  - action objects;
  - the unbuilt workshop (the ghost shed);
  - the Story Actions Board, its slot and its guided availability (with the methodology dependency of 2.7.5);
  - the Paper Flight composer and its movements;
  - the slim terminal cloud and its `from` box (UD-7);
  - the planet's corner placement, the grass-covered ground and the tree-rooting rule (UD-8), as amendments of Story `v2/007`'s foundation;
  - the board's availability as graphical guidance, not enforcement (UD-1);
  - the revised "no action objects" rule.
- **`product/distribution.md`:** the disclosures.
- **`testing/test-infrastructure.md`:** the fixture agent.
- **`AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md` and the record contracts:** not changed (UD-1).

## 12. Implementation scope and effort (revision 4)

**Affected components.**

| Component | Revision 2 | Revision 4 |
|---|---|---|
| `packages/agents` | declarations, `describeSessionInvocation` | unchanged |
| Studio server: registry, `server/commands.ts`, protocol | program sessions, the book, the dispatch, three messages | unchanged, plus the agent search-path seam for tests; revision 3's step 5a and refusal class withdrawn |
| Shared pure modules | target shapes (PD-6) | unchanged |
| Page: `page/commands/` | composer window, `composer.ts`, `guidance.ts` | the Paper Flight composer (`PaperComposer.tsx`, `PaperFrame.tsx`, `paper.ts`, `paperTiming.ts`), `composer.ts` with the Send states (`unknown` included), the flight controller, `guided.ts` (the matrix and the suggestion) |
| Page: `ongoing.ts`, `city.ts`, `CityWorld.tsx` | action entries, console controls in the chip and list | action entries, the board's slot and list entry, the dialog and veil; no console controls; `surface: 1` and the corner carry of the navigation's frame |
| Foundation | `unbuiltWorkshop`, maybe console controls | `unbuiltWorkshop` (ghost shed), `storyActionsBoard`, the state marks, `slimCloudShape.ts`, the corner placement (`layout/corner.ts`), the tree-rooting rule in `environment.tsx` |
| Terminal page code | focus on `started` | `TerminalCloud.tsx` in the slim frame with `from`; attach at `started`, reveal after the movement, then focus |
| Tests | VC-01 to VC-14, SC-001 to SC-006 | VC-06 to VC-09, VC-12, VC-14 and VC-15 extended, VC-16 to VC-18 added; existing terminal-cloud and foundation geometry assertions updated; the six scenarios updated, none added |

**Expected scope.** Five parent slices (section 8). The backend and the adapter are as approved; the server's only growth since revision 2 is a test seam. Most new work is a port of approved, typechecked Sandbox code:
- the paper sheet: about 300 lines of pure geometry, a 185-line frame and the timing constants;
- the board: about 230 lines and its stylesheet, plus the state marks;
- the flight controller: about 170 lines, without the Sandbox's tuning;
- the rules: about 60 lines in the case, plus the exhaustive tests;
- the slim cloud: about 175 lines of shape and 135 of component, merged into `TerminalCloud.tsx` with its production behaviors;
- the corner placement and rooted trees: about 40 and 25 lines in the case, plus the carry through the navigation, which the case does not have.

**Effort, an estimate, not a measurement.**
- **Against revision 3:** UD-1 removes a little (the server step, its class and its integration test become one guard). UD-7 and UD-8 add about one parent slice: the slim cloud is a port with existing suites to update, and the corner placement is small in the case but must be carried through scrolling, the planetary turn, the live changes, the open country and the sky. T-2 to T-4 add tests, not components. In all, **about 15 to 25 % more than revision 3**, that is **about 60 to 75 % more than revision 2**, concentrated in the page, the foundation and their tests.
- **The largest uncertainty** is the corner carry through navigation (2.10.2), the one part the case does not demonstrate; its stop-and-report rule bounds it.
- **Not increased:** no new dependency, process, message type, route, service or persistence; the protocol keeps revision 2's messages and classes; RA-1 needs no repetition, because the agent's arguments are unchanged, and no real agent or model call is authorized.
