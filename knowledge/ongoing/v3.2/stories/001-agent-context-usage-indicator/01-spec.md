# 006-agent-context-usage-indicator — Specification

**Approved by the Product Owner on 2026-12-17**, with the four decisions of [section 12](#12-decisions). Evidence: [01a-research.md](./01a-research.md). Marks such as **(D-1)** show where a decision applies.

## 1. Overview

A terminal that Studio started with an AI agent shows a small bar in its header: how full the agent's context is. The bar changes only when the agent finishes a turn. Hovering shows the figures.

The figures come from the agent itself, through an optional part of its adapter. An agent that cannot report them reliably simply has no bar.

## 2. Problem Statement

Managing context is central to RDD: the user decides when to start a new session, hand over or compact. Today they must interrupt their work and ask the agent for its context state.

## 3. Goals

- See context use at a glance, without asking the agent.
- Show only figures that the agent reported for that session.
- Cost nothing noticeable: no AI request, no polling, no effect on the terminal.
- Let a future agent join through its adapter alone.

## 4. Scope & Out of Scope

**In scope**

- The indicator in the header of terminals started by a Studio command.
- An optional context reporting capability in the agent adapter contract.
- Its implementation for Claude Code.
- Documented limitations, for Claude Code and for Codex.

**Out of scope**

- Codex reporting **(D-3)**. The indicator stays hidden for Codex.
- Agents the user starts by typing in an ordinary shell terminal, and `rdd agent` in the user's own terminal.
- Dashboards, history, cost or subscription usage, automatic compaction, optimization, notifications and settings for the indicator.
- The wrapped (small) form of a terminal.

## 5. User Stories

- **US-1.** As a user running a Story in an agent terminal, I want to see how full its context is, so that I can decide when to start a new session.
- **US-2.** As a user with several agent terminals, I want each bar to describe its own session only.
- **US-3.** As a user with my own Claude Code setup, I want Studio to leave it exactly as it is.
- **US-4.** As a maintainer adding an agent, I want to support the indicator in the adapter, without touching Studio's interface.

## 6. Functional Requirements

### The indicator

- **FR-001.** The header of a terminal with a measurement shows one small horizontal bar whose filled part is the context usage percentage. No text, number, icon or label stands beside it.
- **FR-002.** Hovering shows the standard delayed tooltip that Studio's other header controls use. It states the percentage and, when both are reliably known, the tokens in context and the model's context window, worded so that the percentage is not mistaken for the ratio of the two **(D-1)**. Example: "Context 95% used · 380,000 tokens · model window 1,000,000".
- **FR-003.** The bar's color has three levels: normal below 60%, elevated from 60%, high from 80%. These bounds are initial values that Sandbox may tune.
- **FR-004.** The bar follows Studio's visual language in the light and dark themes and does not increase the header's height. When the header is too narrow, the state, the name and the keys keep their space and the bar gives way.
- **FR-005.** Assistive technology can read the same information as the tooltip. A change is not announced, and the bar adds no keyboard stop.

### When it shows

- **FR-006.** There is no bar, and no empty space for one, when the terminal is an ordinary shell, the agent declares no reporting, or no valid measurement has arrived. Absence is never shown as 0%.
- **FR-007.** An empty report from the agent (no answer yet, or just compacted) is not a measurement and is never shown.

### When it updates

- **FR-008.** The bar changes only after a turn ends: completed, failed or interrupted. It then shows the last measurement the agent reported for that turn, including one that arrives shortly after the end.
- **FR-009.** While the agent works, the last value stays unchanged, including when the agent reports new values mid-turn.
- **FR-010.** After a compaction the last value stays until the next turn ends with a valid measurement, which may be lower.
- **FR-011.** After the agent's process ends, the last value stays until the terminal is closed.

### Whose measurement it is

- **FR-012.** A measurement is bound to the terminal it was reported for and to the agent session inside it.
- **FR-013.** When the agent starts another session in the same terminal (for example Claude's `/clear`), the previous value is removed at once and the bar stays hidden until that session has its own.
- **FR-014.** A report that is malformed, oversized, unauthenticated or for an unknown, closed or different terminal changes nothing.
- **FR-015.** Every open page of the Studio instance shows the same value. It survives a reload, lives in memory only and is gone when Studio stops.

### Agents

- **FR-016.** The adapter contract gains one optional capability: how the agent is asked to report, and how its report becomes an agent-neutral measurement (percentage, optional tokens, optional window, session). Shared Studio and presentation code contains no agent name or agent-specific rule for it.
- **FR-017.** Claude Code reports through its documented status line data, with its documented turn events as the turn signal, passed for that session only **(D-4)**.
- **FR-018.** If the user's own Claude Code settings already define a status line, or Studio cannot tell, Studio does not attach reporting. The user's status line works as before and the bar is hidden **(D-2)**.
- **FR-019.** Codex declares no reporting, and starts with exactly the arguments it has today **(D-3)**.
- **FR-020.** The limitations of each agent are documented for users: Codex has no indicator, and for Claude Code the cases in [section 10](#10-edge-cases).

## 7. Business Rules

- **BR-1.** The percentage is the one the agent reports for itself **(D-1)**. Studio does not derive it from output, conversation length or a table of model limits.
- **BR-2.** Cumulative tokens, subscription limits and cost are never shown as context.
- **BR-3.** When in doubt, the bar is hidden. A missing bar is acceptable; a wrong one is not.
- **BR-4.** Reporting is informational. It never blocks, delays or changes an agent's turn and is never used for a workflow decision.

## 8. Non-Functional Requirements

- **NFR-1 Performance.** No polling, periodic timer or animation for this feature, and no reading of terminal output. At most one update reaches a page per ended turn. An update does not re-render any terminal's screen. The existing terminal limits still hold (echo p95 of 50 ms under load).
- **NFR-2 No AI cost.** The feature makes no model request and adds nothing to the agent's context.
- **NFR-3 User configuration.** No agent settings file, trust decision or project file is written. The user's own hooks keep running. Nothing is added to the agent's visible interface.
- **NFR-4 Isolation of failure.** If reporting fails, or Studio is gone, the agent works as if the feature did not exist and shows no error.
- **NFR-5 Security.** Reports are accepted only from this computer and only with proof that they belong to that terminal. The proof is not readable in the process list. Studio's existing protections of its page and channel are not weakened. If Plan finds that one must change, it returns to the Product Owner.
- **NFR-6 Privacy.** An agent's report can contain more than context figures (for example its last message and file paths). Only the fields of FR-016 are kept. The rest is neither stored, logged nor sent to a page.
- **NFR-7 Applicable obligations.** **PM-1** applies: pages `studio/terminals`, `reference/agent-integrations` and `guides/ai-agents` are affected ([details](./01a-research.md#4-public-documentation-impact-pm-1)). The header belongs to the shared presentation package, so the bar is an optional part of it, and a consumer that supplies nothing sees no change. **PM-2** requires nothing here: no release is part of this Story.

## 9. Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| **AC-001** | With a report of 95%, 380,000 tokens and a 1,000,000 window, the bar is 95% full (within 1 point) and the tooltip states those three figures. No other visible text is added to the header | FR-001, FR-002, BR-1 |
| **AC-002** | With a percentage only, the tooltip states the percentage and no token figure | FR-002 |
| **AC-003** | The level is normal at 59%, elevated at 60% and 79%, and high at 80% and 100% | FR-003 |
| **AC-004** | In both themes, each level's fill has at least 3:1 contrast with the bar's track, and the bar's outline with the header. The header's height is the same with and without the bar. At the smallest terminal size the state, name and keys are not covered or pushed out | FR-004 |
| **AC-005** | A screen reader finds the same figures as the tooltip; an update triggers no announcement; the tab order is unchanged | FR-005 |
| **AC-006** | No bar and no gap: for a shell terminal, for a shell in which the user typed the agent's command, for an agent without the capability, and before the first measurement | FR-006 |
| **AC-007** | An empty report (zeros or `null`), before the first answer or after a compaction, never shows as 0% and never replaces a value | FR-007, FR-010 |
| **AC-008** | In a turn with several mid-turn reports, the page receives none of them. Within 2 seconds of the turn's end it receives exactly one update with the last value. This holds whether that report arrives before or after the turn-end signal | FR-008, FR-009, NFR-1 |
| **AC-009** | After an interrupted or failed turn, the bar shows the last valid measurement of the session, and the next completed turn updates it | FR-008 |
| **AC-010** | A compaction from 95% followed by a turn reported at 2% shows 95% until that turn ends, then 2% | FR-010 |
| **AC-011** | After the agent exits, its last value remains until the terminal is closed | FR-011 |
| **AC-012** | With two agent terminals reporting at the same time, each shows only its own values. A report that names the other terminal, or lacks valid proof, changes neither | FR-012, FR-014, NFR-5 |
| **AC-013** | After the agent switches session in the same terminal, the old value disappears within 2 seconds and never returns | FR-013 |
| **AC-014** | Malformed, oversized and out-of-range reports, and reports for a closed terminal, change nothing and interrupt nothing | FR-014 |
| **AC-015** | Two pages show the same value; a reload restores it; nothing about it is written to the project, browser storage or logs | FR-015, NFR-6 |
| **AC-016** | A test-only agent whose adapter declares the capability gets a working bar with no change to shared code. A guard fails if shared code for this feature names an agent | FR-016 |
| **AC-017** | With the real Claude Code, a started command shows a value that equals Claude's own reported percentage after the first turn, after a later turn, and after a compaction | FR-017 |
| **AC-018** | With a status line in the user's Claude settings (user, project or local), or with settings that cannot be read, Claude starts with the same arguments as today, the user's line shows, and there is no bar. Exception: the worktree case in [section 10](#10-edge-cases) | FR-018 |
| **AC-019** | Codex's arguments are identical to today's and its terminal has no bar | FR-019 |
| **AC-020** | The user's agent settings files are byte-identical after a session; the user's own hooks ran; Claude's interface shows no added text | NFR-3 |
| **AC-021** | With Studio stopped or the report refused, the agent completes its turns with no error, no visible message and no added context. The number of model requests is the same with and without the feature | NFR-2, NFR-4, BR-4 |
| **AC-022** | No report content other than the fields of FR-016 appears in any message to a page, log or file, and the proof of NFR-5 is absent from the process list | NFR-5, NFR-6 |
| **AC-023** | Twenty updates in a row cause no re-render of a terminal's screen. The existing echo, drag and resize checks pass within their limits with the feature active. No timer exists for it while no turn is ending | NFR-1 |
| **AC-024** | The user-facing limitations are documented, the affected public pages are updated, and the Documentation validator passes | FR-020, NFR-7 |
| **AC-025** | The tooltip and documentation describe context only, with no cumulative, subscription or cost figure | BR-2 |

BR-3 is covered by AC-006, AC-007, AC-014 and AC-018.

## 10. Edge Cases

| Case | Behavior |
|---|---|
| Claude's folder trust dialog not accepted, or hooks disabled by the user or an organization | No report, so no bar |
| Claude changes its own auto-compact window during a session | The percentage can move without a change in tokens (observed: 380,000 tokens as 95%, then 48%). Shown as reported |
| Conversation continued from Studio | No bar until the first turn ends. Claude's report at launch uses a different base and is not shown |
| Model changed in the session | The previous value stays until the next turn ends |
| Claude Code older than 2.1.336 | Its percentage is relative to the model's full window. Shown as reported, and documented |
| The agent continues by itself after a turn ended (a user's hook, background work) | The bar may update at each end |
| A status line defined only in the main checkout of a linked Git worktree | Not detected: in a Claude started from Studio, that line is missing for the session. No file changes. Documented (P-1, approved by the Product Owner on 2026-12-17 as an exception to D-2) |
| Percentage above 100 | The bar is full and the tooltip says 100% |
| Tokens above the window, or only one of the two | The tokens are left out |

## 11. Dependencies

- Terminals started by commands and the adapter contract: `product/studio.md`, `product/agent-integrations.md`.
- The shared terminal header (Story v3/005, still open for Slices 17 to 20). This Story changes the same component and needs no unfinished slice of it.
- Claude Code's documented status line, hooks and `--settings`, verified on 2.1.352.
- No open Issue or Release Blocker of v3 blocks this Story, and no Known Behavior decision applies.

**Statements in Fundamental that this Story would change**, if approved:

- "The one configuration-class argument is Codex's session-scoped effort override": Claude Code would get a second one **(D-4)**.
- The header shows only facts Studio itself holds: it would also show a figure the agent reported.

## 12. Decisions

All four were decided by the Product Owner on 2026-12-17, each as option A. No question is open.

| ID | Question | Decision | Not chosen, and why |
|---|---|---|---|
| **D-1** | What does 100% mean? | **The percentage the agent reports for itself.** Studio does not calculate use against the model's theoretical maximum window. | Share of the full window: the figures would agree, but Claude's current models compact near 400K of 1M tokens, so the bar would hardly pass 40% and the warning colors would practically never appear. |
| **D-2** | What if the user has their own Claude status line? | **It is preserved, and the bar is hidden** when a conflict exists or the effective configuration cannot be determined reliably. | Running theirs inside Studio's (Studio would reproduce Claude's settings rules), or replacing it (breaks the user's configuration). |
| **D-3** | What about Codex? | **Claude Code is the only reporting implementation in this Story.** Codex's invocation and behavior stay unchanged: no app server, no transcript parsing, no other Codex mechanism. | The app server needs a server per terminal that outlived the terminal program in the test. The session file format is documented as not stable. |
| **D-4** | May Studio pass Claude Code `--settings`? | **Yes, session-scoped and exclusively for context reporting.** This authorizes no other configuration override and no persistent change. | Keeping the old rule: no supported agent would then have an indicator. |
