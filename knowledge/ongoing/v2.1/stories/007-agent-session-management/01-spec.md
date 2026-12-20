# 007-agent-session-management — Specification

Revision of 2026-12-18 (reduced scope, by Product Owner direction). The earlier specification and plan are superseded: archive, restore and permanent deletion are **deferred**, no SDK and no new discovery are introduced. Research that still applies: [01a-research.md](./01a-research.md) §1, [02b-revised-options.md](./02b-revised-options.md) (rename route and Codex facts). Status: for Product Owner approval.

## 1. Overview

A new **archive cloud** in the Visual World opens a **Session Management window**. It shows the agent sessions that Studio already knows for the open project, the ones the command dispatch form lists for continuation, with the same status indicators, and lets the user **rename** a session inline where the agent offers a lightweight native way. The window is a new entry point and view over existing functionality; the rename is the one new operation.

## 2. Problem Statement

Sessions started from Studio accumulate under labels such as "/rdd-plan in Terminal 3". The dispatch form shows them, but only inside a letter, and the user cannot give them a meaningful name. The user wants to see them in one place and name them.

## 3. Goals

- One click from the world to the project's known sessions, in their familiar form.
- Real renaming: the agent's own session name changes, and the dispatch form shows it.
- Minimal cost: reuse the dispatch form's discovery, indicators and window behavior; no new service, store, dependency or polling.

## 4. Scope & Out of Scope

**In scope:** the archive cloud; the window; listing of the known sessions; inline rename for sessions and agents where a native lightweight mechanism exists; the dispatch form showing new names.

**Out of scope (deferred or excluded):**
- **Archiving, restoring and permanent deletion**, and any control, placeholder or text announcing them. The cloud's cabinet icon is the approved visual concept, not a promise of these functions.
- Discovery of sessions this Studio instance did not start (native, earlier or other-instance sessions), of Codex sessions, and Codex continuation.
- Reading names back from the agents, tags, search, sorting, bulk actions, worktrees, any SDK or new dependency, databases, background services, polling.
- Story `v3/006` (suspended, untouched), the command dispatch airship and every other world object.

## 5. User Stories

- As a developer, I open the cloud and see the sessions Studio has for this project, running or not.
- I rename a finished session to something I recognize, and see that name in the dispatch form when I continue it.
- I am told plainly, without a dead button, when a session cannot be renamed (it is running, or the agent has no native way).

## 6. Functional Requirements

- **FR-001** The world holds an **archive cloud**: a cloud with an archive-cabinet icon in the visual language of the "Open terminal" placeholder (same cloud form, outline, colors, themes and accessible-control conventions), a native control with a name in words. Pressing it opens the window. Every existing world object and behavior, the airship included, is unchanged, and the terminal placeholder keeps its plus.
- **FR-002** The **Session Management window** reuses Studio's existing floating-window behavior and controls (open, close, focus, move, resize, keyboard operation).
- **FR-003 Listing.** The window lists the sessions of the **existing discovery used by the command dispatch form**, for the open project, **without any new discovery, request or timer**: it shows the same information the dispatch form holds and changes when that changes. Each row shows the **name**, the **agent** and the **state**. Order and the *Suggested* mark are the dispatch form's.
- **FR-004 Indicators.** State is shown with the dispatch form's existing indicators and words, unchanged in meaning (green: running or being continued; amber: ended forcibly; grey: ended by itself). No new state, color or semantics is introduced.
- **FR-005 Agents.** Every agent integration the project offers appears through its adapter. An agent for which Studio keeps no session list (today Codex) shows no rows, and the window says so in words. Only sessions of this project are shown; none of another project.
- **FR-006 Rename.** A session that is **not running and not being continued** can be renamed inline: a field holding the current name, saved with Enter or the tick, discarded with Escape or the cross, following the terminal-naming conventions and rule already in Studio (trimmed, 1 to 60 characters, no control or separator characters). The new name is stored **in the agent's own session record** through the agent's own supported command declared by its adapter; a name the agent cannot store is refused with the reason, never kept as a Studio-only alias.
- **FR-007 Availability.** Rename is offered for a session only when its agent's adapter declares a native rename. An adapter without one (today Codex) offers no rename and no control for it. A running or reserved session shows its state words (end it first, or rename inside the agent) and no rename control. No disabled placeholder button for any deferred function exists.
- **FR-008 Refresh.** After a successful rename the window and the dispatch form's session selector show the new name, with no reload. A failed or refused rename changes nothing and says which class occurred; an outcome that cannot be known (connection lost) is reported as not known and never repeated automatically. The name shown is the label given by this feature until the session is renamed again, and the dispatch form falls back to its existing label for a session never renamed here.
- **FR-009 Safety.** The server checks every rename again from its own facts (the session is known for this project and agent, is not running or reserved, the adapter declares the rename, the name rule); nothing the page says is trusted. Renaming **never ends, signals or writes to a running agent or terminal**, makes **no AI model request**, and runs the agent's command as one short-lived process, started with no shell, bounded in time and ended after the operation.
- **FR-010 Privacy.** Names and session identities are sent only to authenticated pages, held in memory only, and never written to the project, browser storage, logs, errors or Studio's output.

## 7. Business Rules

- The agent is the source of truth for the name it stores; Studio keeps in memory only the last name it wrote, to display it (FR-008). Renames made inside the agent are not read back (limitation).
- A session is renamed one at a time; a second request for the same session while one runs is refused.
- A deferred function is never simulated: no archive, restore or deletion is offered, hidden or kept as a Studio-only record.

## 8. Non-Functional Requirements

- **Performance and simplicity:** no polling; the list is the one the page already receives, and rename is a single short process. No database, service, dependency or cache is added.
- **Security and privacy:** FR-010; the operation rides the same authenticated, capability-proved channel as the dispatch (no HTTP route); no agent credential is read or managed; no Git use; works without an installed agent (the window then lists nothing and says why).
- **Accessibility:** native controls with names and states in words, keyboard operation, contrast of the cloud and icon as for the placeholder (at least 3 to 1 for the drawing, 4.5 to 1 for text), light and dark themes.
- **Product obligation PM-1 (Public Documentation currency)** applies: user-visible Studio behavior changes and the pages that declare `studio.md`, `visual-world.md` and `agent-integrations.md` as sources are affected. Plan runs the impact check and names the pages; Reconcile re-runs it. PM-2 does not apply.
- **Verification:** deterministic tests with the fixture agent; a real-agent check of rename only on a disposable session and only when authorized by the Product Owner.

## 9. Acceptance Criteria

- **AC-001** (FR-001, FR-002) The cloud stands in the world, looks like a sibling of the terminal placeholder with the cabinet, in both themes, opens the window by pointer and keyboard; the airship, terminals and other objects, and the placeholder's plus, are unchanged.
- **AC-002** (FR-003, FR-004, FR-005) With known sessions in several states, the window shows exactly the dispatch form's sessions of this project with name, agent and the unchanged indicators and words; a session of another project is not shown; an agent without sessions shows its explanation; nothing new is requested or refreshed by a timer.
- **AC-003** (FR-006, FR-009) Renaming a finished session changes the name in the (fixture) agent's own record, and Escape or cancel changes nothing; an invalid name is refused with its reason.
- **AC-004** (FR-007) A running or reserved session, and a session of an agent without native rename, show no rename control; no archive, restore or delete control or text exists anywhere.
- **AC-005** (FR-008) After a successful rename the window and the open dispatch form show the new name without reload; a refused, failed and not-known outcome each change nothing and say which occurred.
- **AC-006** (FR-009, FR-010) A forged request (unknown session, another project, a running session, an unsupported agent, an invalid name, a second request while one runs) is refused by the server; no process is signalled or ended, no model request is made, the short process has ended, and names appear in no file, log or error.
- **AC-007** (Section 8) The Documentation impact is recorded, the affected pages are updated and the Documentation validator passes at the gate.

Traceability: FR-001 and FR-002 by AC-001; FR-003 to FR-005 by AC-002; FR-006 by AC-003; FR-007 by AC-004; FR-008 by AC-005; FR-009 by AC-003 and AC-006; FR-010 by AC-006.

## 10. Edge Cases

- No agent installed, no session known, or Studio just started: the window says there is nothing to show (the known list is the instance's own, empty at start).
- A session that ends or is continued while the window is open: its row and its rename availability follow the existing state changes.
- A very long or odd name: refused or shown safely by the name rule.
- The agent's command fails, times out or is missing: refused with its class; nothing changes.
- Two windows or pages: both follow the same list; one rename at a time per session.

## 11. Dependencies

- The command dispatch form's discovery (`ConversationBook`, `commands` message, the letter's rows and indicators), the Agent Adapter contract (a new optional pure declaration for a native rename), the world's cloud and window components, the authenticated channel.
- Claude Code's `/rename` in print mode (verified on 2.1.352: title written, no model request, about 0.5 s); no equivalent for Codex.
- Story `v3/006` is suspended and independent. The shared presentation package is touched for the cloud icon only; it follows the one-writer sequencing used with Story `v3/005`.

## 12. Open Questions and limitations (for approval; none blocks the base scope)

- **G-1 Codex.** The existing discovery lists only conversations of agents that declare a continuation identity (today Claude Code). Codex declares none, so **the window has no Codex rows and no Codex rename**. This is the one place where the request to support both agents cannot be met by reuse alone. *Recommended:* accept for this Story (the Codex adapter simply declares no rename, as FR-007 allows) and treat Codex session discovery, rename and the deferred functions as one later increment: a one-shot `codex app-server` already verified for list and rename, about 1.5 to 2 days more. *Alternative:* include that increment now.
- **G-2 Names.** The window and selector show the name last given through this feature (kept in memory only); a rename done inside the agent is not read back. *Recommended:* accept, it keeps Studio free of any store or polling.
- **G-3 Indicators.** The existing conversation indicators are green, amber and grey; there is no red one in the dispatch form. *Recommended:* reuse exactly these; say if "red" meant a different existing indicator.
- **G-4 Running sessions.** Rename is not offered while a session runs or is being continued, because the agent's command would write into a live session. *Recommended:* accept; the user ends it first or uses `/rename` inside the agent.
- **Concrete blockers:** none for the base scope. Remaining risks are the shared presentation edit for the icon (sequencing) and the real-agent rename check (needs your authorization, one disposable session).

## 13. Revised effort estimate (focused working days, including verification; an estimate, not a commitment)

| Part | Days |
|---|---|
| Adapter declaration, server rename operation and protocol, name display in the selector, tests | 1.25 |
| Cloud icon (shared package), cloud, window and inline rename, component tests, SC scenarios | 1.75 |
| PM-1 documentation pages and validator | 0.5 |
| Real-agent rename check (authorized, disposable) | 0.25 |
| Reconcile | 0.5 |
| **Total** | **about 4.25 (range 3.5 to 5.5)**; the optional Codex increment of G-1 adds about 1.5 to 2 |
