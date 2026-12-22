# 006-agent-context-usage-indicator — Plan

Implements [01-spec.md](./01-spec.md), approved on 2026-12-17 with D-1 to D-4 as option A. Evidence: [01a-research.md](./01a-research.md) and [02a-planning-evidence.md](./02a-planning-evidence.md).

**Approved by the Product Owner on 2026-12-17**, with the decisions of [section 9](#9-decisions-at-this-gate) and two added verification requirements: the overhead of reporting itself ([7.5](#75-overhead-of-the-reporting-mechanism)) and the order of session events ([7.6](#76-order-of-sessions-and-turns)). Working on the second one showed a gap in the rules first presented, which [1.4](#14-matching-a-measurement-to-its-turn) now closes.

## 1. Architectural & Domain Changes

### 1.1 How it works

1. The user sends a command to Claude Code. The adapter checks that the user has no status line of their own.
2. Studio starts Claude with one extra argument, `--settings`, valid for that session only. It asks Claude to hand its own status data, and four session events, to a small local command.
3. That command passes the data to a private socket that only this user account can open. It prints nothing.
4. Studio matches the figures to the terminal, the session and the turn. Shortly after the turn ends it sends the page one small message.
5. Only that terminal's bar is redrawn.

If any step fails, the agent runs as it does today and there is no bar.

### 1.2 Parts

| Part | Change |
|---|---|
| `packages/agents/src/contract.ts` | New optional adapter member `reporting` (1.3) |
| `packages/agents/src/claude-code-reporting.ts` (new) | Pure: builds the `--settings` value and turns a Claude payload into a neutral fact |
| `packages/agents/src/claude-code-settings.ts` (new) | Read-only: does a status line of the user's exist? (1.5) |
| `packages/agents/src/invocation.ts` | `SessionRequest` gains optional `reporting` arguments, placed after the fixed arguments. Without them every command line is byte-identical to today's |
| `apps/studio/src/server/reporting/` (new) | `socket.ts` (private folder, socket, limits), `tracker.ts` (pure rules, 1.4), `index.ts` (service: open, bind, forget, subscribe, dispose) |
| `apps/studio/src/server/commands.ts` | Asks the adapter, opens a reporting slot, binds it to the terminal in the existing `created` step, revokes it when nothing started. It stays the only module that imports the Agents package |
| `server/terminal/protocol.ts`, `connection.ts`, `run.ts` | One new server message; the service is owned and disposed like the others |
| `apps/studio/src/page/terminal/` | `context-store.ts` (values by terminal) and the component that reads one value |
| `packages/presentation/src/windows/` | `ContextBar` (new) and an optional `meter` slot in `TerminalCloudFrame` |

Codex's adapter, the CLI's `rdd agent`, ordinary shells and the modules that start, read and draw terminals do not change.

### 1.3 The adapter capability

```ts
reporting?: {
  /** Whether the user's own configuration leaves room for reporting. Any doubt is `false`. */
  available(root: string): Promise<boolean>;
  /** Session-only arguments that make the agent run `command` with each report on its standard input. */
  arguments(command: string): readonly string[];
  /** One report as a neutral fact, or `undefined` when it is not one. Pure. */
  parse(payload: unknown): ReportFact | undefined;
}

type ReportFact =
  | { kind: "session"; session: string }
  | { kind: "measurement"; session: string; order: number; turn?: string; usage?: ContextUsage }   // no `usage`: an empty report
  | { kind: "turn-ended"; session: string; turn: string };

interface ContextUsage { percent: number; tokens?: number; window?: number }
```

`order` is a number from the agent that grows from one report to the next within a session, also after the session is resumed. It is never shown.

For Claude Code:

| Fact | Source |
|---|---|
| `session` | `SessionStart` |
| `measurement` | Status line data: `used_percentage`, `total_input_tokens`, `context_window_size`, `session_id`, `prompt_id`; `order` is the session's running time, `cost.total_duration_ms` |
| `turn-ended` | `Stop`, `StopFailure` or `Interrupt`, with `session_id` and `prompt_id` |

- A payload with `agent_id` (a subagent) is not a fact.
- A report is empty when its percentage is missing or its tokens are 0.
- A report without `order` is refused, since its age cannot be known.
- The percentage is rounded and capped at 100. A negative or non-numeric one is refused. Tokens and window are kept only together, as positive integers with tokens not above the window.
- The settings contain the status line and these four hooks, and nothing else. Hooks run in the background (`async`) with a 5-second limit. No refresh interval is set.

### 1.4 Matching a measurement to its turn

Three facts from Claude make a match exact, whatever order things arrive in:

- the **session event** says which session the terminal is in;
- the **turn id** is the same in the status report and in the turn's end;
- the **session clock** in every report says which of two reports is older, even after a resume.

The usual order is: the end, then the final report 0.3 s later.

Each terminal keeps: its current session and that session's starting point, at most two stored reports (for the latest two turns), at most one turn waiting to be published, the published value, and the highest clock seen in each of its latest sessions (at most 16 numbers).

| Rule | |
|---|---|
| **R1 Session** | Only a `session` fact changes the current session. A new session removes the published value, the stored reports and the waiting turn at once. The same session again (as after a compaction) changes nothing. Session facts are applied in the order they were accepted |
| **R2 Foreign facts** | A report or turn end of a session other than the current one is never stored or published. If that session was never seen in this terminal, the bar is also hidden, because the terminal has evidently moved on |
| **R3 Starting point** | Claude's first report after a session starts or resumes has no turn. Its clock is the session's starting point: everything with an older clock is dropped, stored or shown. Nothing is published before the starting point is known |
| **R4 Never backwards** | A report whose clock is not newer than the published one, or than the highest seen when the session was last left, is dropped |
| **R5 Mid-turn** | A report is only stored under its turn; the newer clock wins. An empty report is not stored |
| **R6 Turn end** | The turn becomes the waiting one and a single one-shot timer of **1.5 s** starts. If another turn was still waiting, that one is settled first |
| **R7 Settling** | The report stored for that turn is published. Without one, the bar keeps its value |
| **R8 Very late report** | If a turn settled with nothing to publish, its first report publishes on arrival, unless a later turn has already ended |
| **R9 End of life** | When the process ends the value stays. When the terminal is closed, everything is dropped and its key is revoked |

The rules were tried in a model on every arrival order of two turns, of a session change, and of a return to an earlier session ([evidence and limits](./02a-planning-evidence.md#4-matching-rules-tried-against-every-order)). When in doubt they skip an update rather than show a doubtful one.

Hence at most one published update for each turn end, no polling and no timer unless a turn has just ended.

| Situation | Outcome |
|---|---|
| Final report arrives after the end (normal) or before it | Both are stored when the timer fires; the newest is published |
| Next turn starts within 1.5 s | Its reports carry another turn id and cannot replace the first turn's |
| Next turn also ends within 1.5 s | The first is settled at once, then the second on its own timer |
| Interrupted or failed | Published if the turn produced a report, otherwise the value stays |
| Compaction during a turn | The empty report is ignored; the later real one is published |
| `/compact` by hand | No turn end and an empty report: the value stays until the next turn |
| `/clear` or `/resume` | The session fact hides the bar; the next turn's end shows the new value |
| Delayed report of the session just left | Dropped by R2. It cannot switch back, since only a session fact can |
| Delayed report of an old turn, arriving **after returning** to its session | Dropped by R3 and R4: its clock is older than the return |
| A user's own hook makes Claude continue after a turn end | One update for each end |
| A lost event | No update, or no bar until the next session fact. Never another session's value |

### 1.5 Respecting the user's own status line (D-2)

Before each start the adapter reads only whether the key `statusLine` is present in:

- the user's settings (`$CLAUDE_CONFIG_DIR` or `~/.claude`, file `settings.json`);
- `.claude/settings.json` and `.claude/settings.local.json` in the project;
- `.claude/settings.local.json` in every parent folder, because Claude uses the one at a repository's root.

A file that does not exist is fine. One that cannot be read or parsed, is larger than 1 MiB or is not an object means "cannot be determined", so reporting is not attached. Nothing read is kept, logged or shown.

Settings managed by an organization win over `--settings` in Claude itself, so their status line runs, Studio receives nothing and there is no bar.

Accepted and documented gap: a linked Git worktree ([P-1](#9-decisions-at-this-gate)).

## 2. Security and Architectural Exceptions

Studio's web server stays exactly as it is: same address, same session check, no request body, no new route. A web request can never deliver a report. No environment variable is set for the agent.

### E-1. A private socket in a temporary folder (approved)

Claude runs its commands as separate programs, so a report needs a way into Studio that does not weaken the web server.

- **What.** On the first start of an agent that can report, Studio creates one folder in the user's private temporary directory (readable by that user only) with one Unix socket and one small key file for each terminal. The key is 256 random bits.
- **What it changes.** Today Studio listens only on its loopback address and "writes nothing outside the project root". Both statements gain this one exception.
- **Protection.** Other user accounts and web pages cannot reach it. A report is accepted only with a live terminal's key. The key is in a file, never in the arguments, so the process list does not show it. Studio holds only the key's digest, compared in constant time. The socket answers nothing.
- **Limits.** 1 MiB and 2 seconds for each report, 32 connections at once, and a rate limit for each terminal. A breach drops that report only.
- **Not protected.** Another program of the same user could read the key and send a false figure. It could then show a wrong bar and nothing else: no fact starts, stops or types anything. Such a program can already do whatever the user can.
- **Cleanup.** A key goes when its terminal closes and the folder when Studio stops, on a forced stop too. If Studio is killed, the folder stays until macOS clears it. It holds no content and its socket is dead.
- **If it cannot be created,** the agent starts without reporting.

| Alternative | Why not |
|---|---|
| Accept reports on the existing web server | It would need a route with a body and without the page's session: a direct weakening |
| A second network port | Reachable by every local account and by web pages, and its secret would show in the process list |
| Files that Studio watches | No lasting gain in safety, unreliable notifications, and content on disk |

### E-2. Looking into Claude's settings (approved)

D-2 can only be honored by checking for a status line, partly outside the project. The check is read-only, in one module, and looks for one key. The approval covers this purpose only: no other setting may be read or used.

### E-3. Session-only `--settings` (approved as D-4)

A guard fixes its content to the status line and the four hooks of 1.3.

### Guards that change

| Guard today | Becomes |
|---|---|
| Studio listens only in `server.ts`, on loopback | Plus one Unix socket path, only in `reporting/socket.ts`; a network address there still fails |
| Studio writes files only in `claim.ts` | Plus `reporting/socket.ts`, only inside the folder it created |
| The Agents package reads files only in `process.ts` | Plus `claude-code-settings.ts`, reading only |
| The Agents package names no configuration location and no `--settings` | Allowed only in the two Claude reporting modules |

All other guards keep their assertions, including those that keep agent names, file access and the Agents package out of `terminal/`. New guards: shared code names no agent for this feature; nothing in `reporting/` logs; the reporting settings hold only the approved keys.

## 3. Channel and Page

- **Message.** `{ type: "context", session, usage }`, where `usage` is `{ percent, tokens?, window? }` or `null` (hide). It is separate from the terminal list, so an update does not resend or redraw the list. It goes to authenticated pages only, and each current value is sent once after a page connects. The page validates it like every other message.
- **Store.** The page keeps values outside the main page state. Each bar subscribes to its own terminal only. Therefore an update redraws one bar: not the terminal's screen, not its window, not other terminals.
- **Memory only.** The value lives in the server's and the page's memory. A closed terminal's value is removed.

## 4. User Interface

- **Place.** In the header, after the terminal's name and before the keys. Initial size 44 by 6 px, rounded, with a faint outline. No text.
- **Colors.** Three levels from Studio's existing calm palette, one set for each theme: below 60%, from 60%, from 80%. The filled length carries the same information, so color is never the only sign. A contrast test fixes the final values.
- **Motion.** None: the fill changes at once.
- **Tooltip.** The same native delayed tooltip as the header's other controls. Initial wording, with no agent name:

  > Context: 95% used, as reported by the agent.
  > 380,000 tokens in use. The model's full window is 1,000,000 tokens.
  > The agent may measure its percentage against a smaller working limit, so it can differ from tokens divided by the window.

  With a percentage only, just the first line is shown.
- **Accessibility.** The same text is the bar's accessible name. It is not focusable and not a live region.
- **Narrow header.** Below the existing 22 rem step the bar is hidden. Dragging by the header works over the bar too. Confirmed by the Sandbox (2026-12-17). The production header has no effort control, so nothing else competes for the space.
- **Integration.** The bar is added to the current production header only through the optional `meter` slot. Every existing control (state, name and rename, wrap and close keys) and every earlier approved change stays as is. The shared frame's optional `effort` part is not touched, and Studio keeps passing none.
- **Shared package.** `ContextBar` and the optional `meter` slot are compatible additions to contract `components` 1. A consumer that passes nothing sees no difference. The contract document's name list is updated. No presentation release is produced (PM-2).

## 5. Cross-Cutting Requirements

| Obligation | How it is met |
|---|---|
| Local-first, no AI cost | A local socket; no model request; hooks print nothing, so nothing enters the agent's context |
| Version control independence | No Git use or detection, which is why P-1 exists |
| Agent independence, Shared Core | Differences live in the adapter; no logic is duplicated |
| Project isolation | No project file is written. Reads outside the project are limited to E-2 |
| Distribution integrity | The new built files enter the distribution inventory. No new dependency, executable or binary: the command uses macOS's own `cat` and `nc` |
| Data affected | Percentage, tokens, window, session and turn ids: in memory, not personal. Payloads can hold conversation text and paths: parsed, then discarded, never stored, logged or sent on. The project defines no further data classification |
| Persistence, database, synchronization, Show-Runners | Not applicable: none exists for this scope, and no profile is configured |

**PM-1.** In Implement, the statements of `studio/terminals` and `reference/agent-integrations` are updated, `guides/ai-agents` is checked, and the validator runs. `docs/openai-codex.md` states that Codex has no indicator.

**Existing Documentation drift.** It is recorded apart, as [Issue `Q-036`](../../../v2.1/ISSUES.md) with [its own record](./documentation-drift.md). This Story refreshes digests only for pages that it changes or whose statements it has checked, page by page, with a record for each. If `Q-036` is still open at Reconcile, a page that drifts from both causes is listed and left, not refreshed. If PM-1 then cannot be fully confirmed, this is put to the Product Owner.

**Fundamental updates at Reconcile:** `product/agent-integrations.md`, `product/studio.md`, `technical/studio.md`, `product/visual-world.md`, `technical/workspace-architecture.md` and `testing/test-infrastructure.md`.

## 6. Sequencing with Story v3/005

Story 005 is not modified. Its Slices 17 to 20 are open and its Reconcile is in progress.

| Open slice of 005 | Shared with this Story | Effect |
|---|---|---|
| 17 (only 17.4: a browser test and Documentation statements) | Page `studio/terminals` | Text only |
| 18 Carousel and contained world | `CONTRACTS.md` name lists | Small merge |
| 19 Pause and touch | Terminal frame and its styles | Same files |
| 20 Accessibility audit | Every shared control | Will cover the new bar if it runs later |

- **No dependency.** This Story needs none of them. The header it builds on (rename, move and resize keys) is already committed.
- **Order.** Implement this Story while none of Slices 17 to 20 is being implemented. If 005 resumes first, this Story waits for that slice and starts from its result. Two sessions never edit these files at once.
- **Audit.** This Story delivers its own accessibility evidence for the bar (AC-004, AC-005) and leaves nothing for Slice 20 to finish.
- **Presentation releases.** `presentation-9` is unaffected. The bar reaches consumers only through a later release that the Product Owner authorizes.

**Delivery boundaries for Tasks,** in order: (1) adapter capability and settings check; (2) socket service and matching rules; (3) dispatch, message and page store; (4) the bar; (5) documentation, inventory and real-agent acceptance.

## 7. Verification

**Classification:** user-facing feature, so typecheck, unit, component, integration and guard tests, and six deterministic scenarios.

The deterministic tests use the existing fixture agent, which will run the given commands exactly as Claude does. No test can find a real agent.

### 7.1 Already verified, and still to verify

| Behavior | State |
|---|---|
| Events, ids, order and timing of Claude's reports; background hooks stay invisible; delivery when Studio is gone or stuck | **Observed** on the real 2.1.352 with a fake model |
| A `--settings` status line replaces the user's; the user's hooks still run; local settings are found in a parent folder and from a worktree | **Observed**, same conditions |
| Matching rules, key checks, limits, page isolation, look | **Designed, not built.** Deterministic tests |
| Reported figures with a real model and account; subagents and background work; no visible effect in real use | **Not verified.** Real-agent acceptance |
| Other Claude versions | Not verified; stated as a limitation |

### 7.2 Unit, component, integration and guard checks

| ID | Check | Covers |
|---|---|---|
| **VC-01** | Claude parsing: recorded payload shapes, empty, partial, out of range, over 100, subagent, wrong types | FR-007, FR-014, BR-1, BR-2; AC-007, AC-014, AC-025 |
| **VC-02** | Reporting settings hold exactly the approved keys; arguments without reporting, and all of Codex's, are unchanged | FR-017, FR-019; AC-019 |
| **VC-03** | Settings check: absent, present in each place, in a parent folder, unreadable, invalid, oversized, custom configuration folder | FR-018; AC-018 |
| **VC-04** | Matching rules R1 to R9 with a fake clock: each row of the situations table, then the orders of [7.6](#76-order-of-sessions-and-turns) | FR-008 to FR-013; AC-008 to AC-011, AC-013 |
| **VC-05** | Socket: permissions, wrong, missing and revoked key, oversize, slow, too many, over the rate, removal on normal and forced stop, failure to create | FR-014; NFR-4, NFR-5; AC-012, AC-014, AC-022 |
| **VC-06** | Message: validation on both sides, authenticated pages only, only the approved fields | FR-015, NFR-6; AC-015, AC-022 |
| **VC-07** | Page store: one update notifies one bar; twenty updates cause no redraw of a terminal's screen, its window or another bar | NFR-1; AC-023 |
| **VC-08** | `ContextBar`: fill, levels at 59, 60, 79, 80 and 100, tooltip with and without tokens, accessible name, no focus, nothing rendered without a value | FR-001 to FR-006; AC-001 to AC-003, AC-005, AC-006 |
| **VC-09** | In both browser engines: contrast in both themes, header height unchanged, smallest size, dragging over the bar | FR-004; AC-004, AC-023 |
| **VC-10** | Guards of section 2, including a test-only agent that gets a bar with no change to shared code | FR-016; AC-016 |
| **VC-11** | Existing terminal performance, flow, drag and resize suites, unmodified in assertion | NFR-1; AC-023 |
| **VC-13** | Overhead of the reporting mechanism: the measurements of [7.5](#75-overhead-of-the-reporting-mechanism) | NFR-1; AC-023 |
| **VC-12** | Distribution inventory, contract document, Documentation validator | FR-020, NFR-7; AC-024 |

### 7.3 Scenarios

### SC-001: A working session shows its context [Happy Path]
- **Target Surface:** Studio process with the fixture agent, and an authenticated page client
- **Precondition:** An initialized project with the reporting fixture agent; no user status line; one page connected.
- **Steps:**
  1. Send `/rdd-plan` to a new session.
  2. Let the agent start, report mid-turn at 20% and 30%, end the turn, then report 35% after 0.3 s.
  3. Run a second turn that ends at 95%, 380,000 tokens, window 1,000,000.
- **Expected Result (Pass/Fail Oracle):** No context message before the first end. Exactly one within 2 s of each end: 35%, then 95% with both figures. 20% and 30% never reach the page.

### SC-002: Late, early, interrupted, failed and compacted turns [Edge Case]
- **Target Surface:** As SC-001
- **Precondition:** A session showing 95%.
- **Steps:**
  1. Interrupt a turn that produced no report.
  2. Fail a turn that reported 96%.
  3. Run a turn that compacts (empty report) and ends at 5%, its final report arriving before the end.
  4. End two turns 0.4 s apart, at 6% and 7%.
- **Expected Result (Pass/Fail Oracle):** 95% stays after step 1; then 96%; then 5%, with no 0% at any time; after step 4 the last value is 7%, with at most one message for each turn.

### SC-003: Leaving a session and returning to it [Edge Case]
- **Target Surface:** As SC-001
- **Precondition:** Session A shows 40%.
- **Steps:**
  1. The agent starts session B.
  2. A delayed turn end and report of A at 45% arrive.
  3. B completes a turn at 3%.
  4. The agent resumes A.
  5. Another delayed turn end and report of A at 48%, made before A was left, arrive.
  6. A completes a new turn at 41%.
- **Expected Result (Pass/Fail Oracle):** The bar is hidden within 2 s of step 1 and stays hidden in step 2. Then 3%; hidden again from step 4 through step 5; then 41%. The values 45% and 48% are never sent.

### SC-004: Two terminals, two pages and a reload [Cross-Cutting]
- **Target Surface:** Studio process, two page clients, two fixture agents
- **Precondition:** Both agent terminals are running; a third terminal is an ordinary shell.
- **Steps:**
  1. Both agents end turns at the same moment, at 10% and 80%.
  2. Send a report for terminal 1 with a wrong key, then with terminal 2's key.
  3. Reload one page.
  4. Close terminal 1 and send a report with its old key.
- **Expected Result (Pass/Fail Oracle):** Each terminal has its own value on both pages. The wrong key changes nothing. The report with terminal 2's key never affects terminal 1. The reloaded page gets both values once. The closed terminal's report changes nothing. The shell never has a value.

### SC-005: Configurations that must not be touched [Guard]
- **Target Surface:** Studio process with the fixture agents
- **Precondition:** Variants: a status line in user, project, local and parent-folder settings; invalid settings; Codex.
- **Steps:**
  1. Start a command in each variant.
  2. Complete a turn.
- **Expected Result (Pass/Fail Oracle):** In every variant the agent's arguments equal today's, no context message is sent, and all settings files are byte-identical.

### SC-006: Reporting breaks, the agent does not [Guard]
- **Target Surface:** Studio process with the fixture agent
- **Precondition:** A reporting session is running.
- **Steps:**
  1. Remove the socket and complete a turn.
  2. Make the socket accept but never answer, and complete a turn.
  3. In a new instance, make the private folder impossible to create, and start a command.
- **Expected Result (Pass/Fail Oracle):** Every reporting command exits 0 with no output, within 3 s. Every turn completes. The agent in step 3 starts without reporting. Terminal output is identical to a run without reporting.

### 7.4 Acceptance with real Claude Code and a real model

Run in Implement, after the deterministic checks pass, in a synthetic project, with the user's normal sign-in. It uses a small amount of the Product Owner's Claude allowance: about five short sessions. Only settings digests, context figures and results are recorded, not conversation text.

| ID | Check | Covers |
|---|---|---|
| **RA-1** | In a session started by a real Studio command (a Skill), after its first and a later turn, the tooltip equals the percentage, tokens and window Claude itself shows | AC-001, AC-017 |
| **RA-2** | A turn with several tool calls: the bar does not move until the end | AC-008 |
| **RA-3** | Interrupt, then `/compact` and a turn, then `/clear` and a turn, then `/resume` to the first session and a turn, done quickly. The order, clocks and delays of all events are recorded and compared with [7.6](#76-order-of-sessions-and-turns) | AC-009, AC-010, AC-013 |
| **RA-4** | Two Claude terminals at once, one using a subagent: each shows its own main session | AC-012 |
| **RA-5** | A status line in the project's local settings: it shows as before, and there is no bar | AC-018 |
| **RA-6** | Settings digests before and after are equal, a hook of the project's own still runs, no extra text in Claude, and Studio's forced stop leaves nothing behind | AC-020, AC-021, AC-022 |
| **RA-7** | The Product Owner looks at the bar in use, in both themes | FR-003, FR-004 |
| **RA-8** | While Claude is working (streaming text and running tools), typing, scrolling, dragging and resizing are compared with the same work in a session without reporting ([7.5](#75-overhead-of-the-reporting-mechanism)) | AC-023 |

A failure is handled under the usual two-attempt limit. Any difference between the fake and the real model that breaks a rule of 1.4 stops Implement and returns here.

### 7.5 Overhead of the reporting mechanism

Required by the Product Owner on 2026-12-17. It measures the whole path: the commands Claude runs, their delivery, Studio's handling and the page. Every measurement is made **with and without reporting**, alternating, three times each on the same machine, and the medians are compared. All values are recorded.

| Measured (VC-13) | Load | Limit |
|---|---|---|
| Typing: echo time in a terminal | Another agent floods output; four terminals send a report every second, far more than in real use | p95 at most 50 ms, and at most 5 ms above the run without reporting |
| Studio's server staying responsive | The same, plus 16 turns ending at once and one report of the maximum size | Event loop delay p99 below 50 ms |
| Handling one report in Studio | Normal size; maximum size | p95 at most 5 ms; at most 25 ms |
| The command Claude runs | Normal size | p95 at most 50 ms, no output |
| Dragging, resizing and scrolling a terminal in the page | Output flowing and bars updating once a second, in both browser engines | p95 time between frames at most 5 ms above the run without updates |
| Length of an agent's turn | Fixture agent, Studio normal and stuck | No measurable wait: the hooks run in the background |

**With the real agent (RA-8).** Echo time is measured through the channel while Claude works, against the first limit above. Scrolling, dragging and resizing are also judged by hand. The comparison session is one whose project has a status line of its own: Studio then starts it without reporting, so no special switch is needed.

The differences of 5 ms are initial limits. If the runs *without* reporting differ from each other by more than that, the noise is reported and the Product Owner decides; a limit is never relaxed silently. A real regression stops Implement after two attempts.

### 7.6 Order of sessions and turns

Required by the Product Owner on 2026-12-17. A measurement must never be attributed to the wrong session or turn.

**What the rules rely on, and how each is verified**

| Assumption | State today | Verified by |
|---|---|---|
| Every session change is announced before that session's first report | Observed with a fake model: `/clear` and `/resume`, always about 0.3 s before | RA-3 |
| The announcements arrive in their true order | Follows from at least one user action between them | RA-3; SC-003 |
| The session clock grows within a session and continues after a resume | Documented by Anthropic and observed: 0.9 s before leaving, 5.9 s on return | VC-01 with recorded data; RA-3 |
| A turn's end and its report share one id | Observed in every run with plain prompts. **Not yet observed for a Skill command**, which is how Studio starts an agent | RA-1, RA-2, RA-3 |

**VC-04 runs these orders on the real implementation:**

- one session, two turns with mid-turn, empty and late reports: every order;
- a session change with two old turns: every order;
- leaving a session and returning to it, with old reports, old turn ends and an old starting report arriving at every point, for turns that Studio had and had not seen before, and the return's own first report on time and late.

It asserts that no value is published under another session, that each value belongs to its own turn, that the bar never goes back to an older turn, and that each end publishes at most once. The checks are themselves tested: versions with the clock, the starting point or the session rule removed must fail.

**Known limit.** If three separate messages of the old session and the first report of the resumed one are all late at the same time, an old figure *of the same session* can show until that first report arrives. It then removes the old figure by itself.

**If real Claude breaks an assumption,** Implement stops and returns here. The likely answer would be one more session event, at the start of a turn. It is not included now because it would also hand Studio the user's prompt text.

### 7.7 Coverage

Every acceptance criterion and its checks:

| AC | Checks | AC | Checks |
|---|---|---|---|
| 001 | VC-08, RA-1 | 014 | VC-01, VC-05 |
| 002 | VC-08 | 015 | VC-06, SC-004 |
| 003 | VC-08 | 016 | VC-10 |
| 004 | VC-09 | 017 | RA-1, RA-3 |
| 005 | VC-08, VC-09 | 018 | VC-03, SC-005, RA-5 |
| 006 | VC-08, SC-004, SC-005 | 019 | VC-02, SC-005 |
| 007 | VC-01, VC-04, SC-002 | 020 | SC-005, RA-6 |
| 008 | VC-04, SC-001, RA-2 | 021 | SC-006, RA-6 |
| 009 | VC-04, SC-002, RA-3 | 022 | VC-05, VC-06, RA-6 |
| 010 | VC-04, SC-002, RA-3 | 023 | VC-07, VC-09, VC-11, VC-13, RA-8 |
| 011 | VC-04 | 024 | VC-12 |
| 012 | VC-05, SC-004, RA-4 | 025 | VC-01, VC-08 |
| 013 | VC-04, SC-003, RA-3 | | |

RA-7 is the Product Owner's own look at the result and adds to VC-09. The count of model requests in AC-021 is checked by repeating the fake-model run with and without reporting.

### 7.8 Risks

| Risk | Mitigation |
|---|---|
| A Claude update changes a field or event | Parsing is strict: the bar disappears and nothing else breaks. The verified version is documented |
| The final report takes longer than 1.5 s on a busy computer | R8 covers a turn with no value yet. If an earlier value of that turn was already published, it stands until the next turn |
| The user adds a status line while a session is running | It appears in the next session. Documented |
| Temporary folder path too long or unusual for a socket | Checked before use; the agent starts without reporting |
| Claude changes its own compaction point | The percentage moves without new tokens, as approved in D-1. The tooltip explains it |

## 8. Sandbox

**Approved by the Product Owner on 2026-12-17.** It is limited to the bar's dimensions, placement, colors, narrow-header behavior and tooltip wording. One case: the real header with the bar at several values, in both themes and at the narrowest size, to settle exactly those points. The bar joins a shared component with a public contract, so its look is cheaper to settle first. The reporting side is not part of it.

**Completed on 2026-12-17.** The Product Owner approved the design exactly as presented: the plan's initial design (plain 44 × 6 px bar, after the name, the colors and thresholds above, the tooltip wording above, hidden below 22 rem). No value changed. Record: [02b-sandbox-notes.md](./02b-sandbox-notes.md).

## 9. Decisions at this gate

Decided by the Product Owner on 2026-12-17. No question is open.

| ID | Decision |
|---|---|
| **E-1** | **Approved:** the private Unix socket, with all the security, isolation and cleanup safeguards of [section 2](#2-security-and-architectural-exceptions) |
| **E-2** | **Approved:** read-only inspection of Claude Code's settings, exclusively to detect an existing status line |
| **P-1** | **Option A:** the linked Git worktree gap is accepted and documented. Studio does not detect Git |
| **Sandbox** | **Approved,** strictly for the points in [section 8](#8-sandbox) |
| **Added** | Verification of the reporting mechanism's own overhead ([7.5](#75-overhead-of-the-reporting-mechanism)) and of the session order ([7.6](#76-order-of-sessions-and-turns)) |

### P-1. Linked Git worktrees

Claude also reads `settings.local.json` from the **main checkout** of a Git worktree. Studio cannot see that without recognizing a worktree, and the constitution says the product must not detect Git.

Concrete case: the user opens Studio in a worktree, and their personal status line is defined *only* in the main checkout's `.claude/settings.local.json`. In a Claude started by Studio they see Studio's silent line instead of their own, for that session. No file changes. Status lines are normally kept in the user's settings, which are checked.

The alternative, hiding the bar in every linked worktree, would need a constitutional exception for detecting Git. The limitation is stated in the user documentation (VC-12).
