# 010-visual-command-integration — Specification

- **Story:** `knowledge/ongoing/v2/stories/010-visual-command-integration/`
- **Revision:** 4 (2026-12-12), **approved by the Product Owner on 2026-12-12** together with plan revision 4, under their final decisions on plan revision 3 (UD-1 to UD-8).
  - **Revision 4** aligns the requirements with the Sandbox case the Product Owner approved as the visual and behavioral reference ([02b-sandbox-notes.md](./02b-sandbox-notes.md), "Final approval") and with their decisions on it ([02-plan.md](./02-plan.md), section 0.1):
    - the **Story Actions Board** replaces the console's command controls, and presents each Story command's shortcut as offered, needing the Product Owner's direction, or unavailable, as **graphical guidance only** (UD-1: the methodology, `AGENTS.md` and the record contracts are unchanged; no dispatch is refused because a shortcut is unavailable; the terminal stays unrestricted);
    - the five availability cases UD-2 to UD-6 as recommended, and no graphical restriction where the records are missing, unreadable, contradictory or insufficient;
    - the **Paper Flight** composer and its movements;
    - the **slim terminal cloud** for every terminal (UD-7), and the **planet's bottom-left placement with the grass-covered ground and rooted trees** (UD-8), as targeted amendments to Story `v2/007`'s approved visual foundation;
    - a lost connection or a missing answer is an **unknown outcome**, never a confirmed failure;
    - fixture agents are isolated from any real agent installation.

    The requirements changed are the overview, goal 5, the scope, US-2, US-9, FR-004, FR-006, FR-010, FR-011, FR-018, FR-019, FR-023, FR-024, FR-028, BR-1, BR-9, BR-12, NFR-4 to NFR-6, AC-004, AC-006, AC-010, AC-011, AC-018, AC-019, AC-023, AC-024, AC-027, AC-029, EC-9, EC-13 and EC-23, plus the new FR-029 to FR-031, AC-030 to AC-032 and EC-28 to EC-34.
  - **Revision 3** (approved 2026-12-12) applies the Product Owner's approval of plan decision PD-1, alternative D. Claude Code documents no safe way to deliver into a running interactive session ([research note](./research-fr-017-session-delivery.md)). So "continue an existing session" now means **continuing the conversation of an ended Studio-started agent in a new terminal**. The Product Owner's clarifications of the same day are also applied:
    - the preview follows the editable text without duplicating the adapter's logic;
    - reserving a conversation is atomic;
    - the version status is re-read at dispatch;
    - normal and forced ends are distinguished;
    - no running agent is ever ended automatically.

    The requirements changed are FR-005, FR-010, FR-013, FR-016 to FR-020, FR-025, FR-027, BR-4, BR-9, NFR-2, AC-011, AC-013, AC-015, AC-017 to AC-020, EC-3, EC-8, EC-20, EC-21 and EC-24, plus the new EC-26 and EC-27.
  - **Revision 2** was approved on 2026-12-12 with OQ-6, OQ-7 and OQ-8 decided as recommended.
  - **Revision 1** (2026-12-11) was revised by the Product Owner's decisions of 2026-12-12:
  - OQ-1 revised: an existing session can be continued safely, or a new one started with a chosen model and effort.
  - OQ-2, OQ-3 and OQ-5 approved.
  - OQ-4 rejected: no Ghost Building in Released versions, with conservative behavior for an unknown status.
  - FR-004 replaced: contextual guidance without enforcement.
- **Sources:** the Product Owner's approved interaction concept (the request of 2026-12-11) and decisions (2026-12-12), Fundamental ([product/visual-world.md](../../../../fundamental/product/visual-world.md), [technical/visual-world.md](../../../../fundamental/technical/visual-world.md), [product/studio.md](../../../../fundamental/product/studio.md), [technical/studio.md](../../../../fundamental/technical/studio.md), [product/agent-integrations.md](../../../../fundamental/product/agent-integrations.md), [methodology/distributed-methodology.md](../../../../fundamental/methodology/distributed-methodology.md)), the installed Skills, Story `v1/004`'s agent contract (FR-020, FR-024), and the public interfaces of `packages/agents` (`AgentInvocation`, `describeInvocation`) and `apps/studio/src/page/world/objects/actions.tsx`. The roadmap is not a source of requirements or visual design (Story `v2/009` BR-13).

## 1. Overview

Studio draws the project's two knowledge cities and hosts real terminals, but nothing in the world does anything: the methodology's commands are typed by hand into a terminal. This Story makes four places of the Ongoing city **send an RDD methodology command to the project's AI agent**, through **one common dispatch mechanism** built on the existing agent and terminal infrastructure:

| Control | Where | Command |
|---|---|---|
| **Ghost Building** (the existing translucent construction placeholder with a plus) | the `stories/` level of a version **recorded `In Development`** | `rdd-specify` |
| **Story Actions Board** (a new board drawn in every Story's level, between the hub's console and the specification; revision 4) | a Story's level | `rdd-specify` (registered-Story form), `rdd-plan`, `rdd-sandbox`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile` |
| **Repair Workshop** action | an unbuilt repair workshop at Ongoing's root, and every real repair workshop | `rdd-fix` |
| **Launchpad** (the existing empty launch platform with a plus) | Ongoing's root level | `rdd-register-version` |

The user writes the command's text in one shared **command composer** and chooses where it runs. The command can either **continue the conversation of an agent session Studio started and that has ended** (in a new terminal) or **start a new agent session**, with the model and reasoning effort the user picks, as far as the agent supports them. The user then confirms deliberately and **continues the conversation directly in that terminal**. The Story Actions Board **suggests** the Story's current or next command from its records and presents each shortcut's availability as graphical guidance; it restricts nothing outside itself, and every command stays fully usable in a terminal. What the agent actually changes on disk reaches the world only through the existing observation, recorded states and live animations.

## 2. Problem Statement

1. The world shows the RDD workflow but cannot start any part of it; the user must leave the picture, open a terminal, start the agent and type the exact command and the Story's identity by hand.
2. A naive "button that types into a terminal" is dangerous:
   - Text typed into a busy program or a permission prompt can approve an action.
   - Text typed into a shell can execute arbitrary commands (shell injection).
   - A stray Enter submits unfinished input.
3. A naive integration also lies. An agent's printed words, a terminal that stays open or a program that exits say nothing reliable about whether a methodology command succeeded. A building drawn before the files exist is a fabrication.
4. Users deliberately choose **where and how** a command runs. One example: Specify with one model, Plan with a stronger one, Tasks with the first one again. Users also start a fresh session to shed accumulated context, even with the same model. A control that always starts a new session, or that picks a model for them, takes that choice away.
5. The world draws each Story's recorded stages but does not point to the command those records make relevant next. That guidance must never turn into enforcement: the methodology decides eligibility, gates and approvals.
6. Earlier Stories set the boundaries this Story crosses:
   - Story `v2/004` established that the only data reaching a terminal is the user's own keyboard and paste input. It explicitly left "a deliberate, separately specified way to send input to a session" to a later Story (`v2/004` §4, FR-021).
   - Story `v2/009` built no action object (`v2/009` FR-005, BR-12).
   - Story `v1/004` forbade any model flag (`v1/004` FR-020).

   This Story revises those boundaries deliberately and only as far as stated (BR-9).

## 3. Goals

1. Start the methodology's Story, Bug Fix and version-registration commands from the world, with one mechanism for all controls.
2. Use the methodology **as installed in the project** (which commands exist, how the agent is invoked) and invent no command syntax, argument schema, agent flag or eligibility rule.
3. Let the user choose the destination, and keep it the user's choice:
   - Continue a selected existing agent session **safely**.
   - Or start a new one, with the model and reasoning effort they pick where the agent supports them.
4. Make dispatch safe:
   - No accidental submission.
   - No shell or keystroke injection.
   - Never into an unsuitable or busy session.
5. Guide the user toward the relevant current or next command from recorded context, and make the methodology easier to learn. The board may present a shortcut as unavailable where the records validly show that its command's own stated precondition is unmet (FR-029). That is graphical guidance: Studio enforces nothing, refuses no dispatch for it, and never restricts the terminal or the agent.
6. Stay truthful: Studio reports only that it started or sent a command, never that the command succeeded, and the world changes only when the disk does.
7. Reuse what exists: the approved objects, the terminal clouds and their sessions, the authenticated channel, the agent adapter, the observation and the live changes. Add no separate command-execution infrastructure.

## 4. Scope & Out of Scope

### In scope

- The four controls above, as **action objects or controls** in the Ongoing city, using the approved drawings (`ghostBuilding`, `launchpad`, `repairWorkshop`, the new unbuilt workshop and the new Story Actions Board) and the approved visual language; the `controlConsole` keeps its drawing and has no command controls.
- One **command composer** shared by every control. It holds the text, the destination choice, the model and effort choices, a preview and the deliberate confirmation.
- One **dispatch** with two destinations:
  - Start the project's recorded agent in a **new terminal cloud** of the existing terminal capability.
  - Or **continue the conversation** of an ended agent session that Studio started, in a new terminal cloud (FR-017).
- **Model and reasoning-effort selection** for a new session, limited to what the agent integration's adapter declares it supports (FR-014).
- **Discovery** of command availability and of the invocation form from the project's installed methodology and recorded agent integration.
- The **Story Actions Board** (FR-006): contextual guidance derived from the Story's recorded stages, a suggestion (FR-004) and the graphical availability of its shortcuts (FR-029), without enforcement.
- The **Paper Flight** composer and its movements, sequencing and asynchronous results (FR-010, FR-030).
- Two targeted refinements of Story `v2/007`'s approved visual foundation, approved through this Story's Sandbox (FR-031): the **slim terminal cloud** and the **planet's bottom-left placement with its grass-covered ground and rooted trees**.
- Words for every unavailable, refused, suggested, started and sent state; keyboard and assistive-technology access.
- The deliberate, bounded revision of the Story `v1/004`, `v2/004` and `v2/009` boundaries that this requires (BR-9).

### Out of scope

- **Version release**, any release control, the rocket's launch and its transformation into a satellite, and archive behavior: the subsequent *Version Release & Archive* Story.
- **The Development Methodology Channel** (deferred by the Product Owner; [Story 009's note](../009-ongoing-visualization/future-development-methodology-channel.md)).
- Every other methodology command: `rdd-register-story`, `rdd-release-version`, `rdd-reconcile-fix`, `rdd-migrate`, `rdd-reconcile-methodology`.
- Delivering any command into a **running** agent or terminal:
  - **Excluded:** raw keystrokes or paste, channels, MCP bridges, background sessions and any custom agent orchestration (PD-1).
  - **Excluded:** ending a running agent in order to continue its conversation.
  - **Excluded:** continuing a shell terminal, or an agent the user started by hand (OQ-6).
- Reading, parsing or classifying terminal output for any purpose, including detecting whether an agent is busy or ready.
- Summarizing an agent's work, answering its prompts, or any chat or approval layer.
- **Workflow enforcement** of any kind: Studio never refuses, blocks, delays, warns before or requires confirmation of a methodology command because of recorded state, and never executes the methodology, advances its stages or approves artifacts. The board's graphical availability (FR-029) is guidance about its own shortcuts, not enforcement: the command stays usable through the terminal and the agent, and the server refuses no dispatch because a shortcut is unavailable (UD-1).
- Any model or effort that Studio chooses or recommends.
  - No model, effort or destination is assigned to a methodology command or stage.
  - The user's choices are not persisted.
  - No agent argument is passed beyond those the adapter declares for model and effort.
- Adding agents or agent integrations, and model or effort options for the CLI's `rdd agent` (unchanged). Issue `Q-006` is untouched: an initialized project without an integration still cannot obtain one.
- Any new object metaphor, hose, pipe, gauge or obsolete concept; any change to the Fundamental city other than FR-031's world-wide refinements (the terminal cloud, the planet's placement and its ground).
- Persisting drafts, command history or preferences.

## 5. User Stories

- **US-1.** As a developer looking at the Stories folder of a version in development, I press the Ghost Building, describe the feature I want and confirm. My agent starts specifying a new Story, and I continue the conversation in its terminal. When the Story folder is written, its construction site rises in the world.
- **US-2.** As a developer standing at a Story, I start Specify, Plan, Sandbox, Tasks, Implement or Reconcile for **this** Story from its Story Actions Board without typing its identity. I add any extra instructions and answer the agent's questions in the terminal.
- **US-3.** As a developer who found a defect, I describe it at the Repair Workshop and the agent starts `/rdd-fix` with my description.
- **US-4.** As a developer at Ongoing's root, I press the Launchpad and write which version to register (and its base). The agent starts `/rdd-register-version`, and the new version's headquarters appears when its folder exists.
- **US-5.** As a developer, I can never send a command by accident, never have my words run as a shell command, and never have Studio deliver into an agent that is busy or asking me something.
- **US-6.** As a developer whose project lacks a command, an agent integration or an available agent, I am told plainly why a control cannot be used, and nothing starts.
- **US-7.** As a developer using the keyboard or a screen reader, I reach every control and the composer and understand what each will do.
- **US-8.** As a developer, I choose for each command whether to continue the agent session I am already working in or start a fresh one. For a fresh one I choose its model and reasoning effort: for example Specify with one model, Plan with a stronger one, and Tasks in a fresh session with the first model again. Studio never makes that choice for me.
- **US-9.** As a developer new to RDD, standing at a Story's board, I can see which command the Story's records make relevant now and why, and which shortcuts do not apply at this stage and why. I can still run any command myself in a terminal, and the agent and the methodology decide whether it may proceed.

## 6. Functional Requirements

### Common mechanism

- **FR-001 (one mechanism).** Every control of this Story opens **the same command composer** (FR-010 to FR-014) and sends through **the same dispatch** (FR-015 to FR-020). No control has a path of its own, and no other page feature, message or route starts an agent or delivers a command.
- **FR-002 (command availability, discovered).** A control's command is **available** only when all of these hold at that moment:
  - (a) the project is an initialized RDD project whose manifest is valid;
  - (b) the manifest records an agent integration whose adapter is registered in the Toolkit;
  - (c) the manifest lists the command's Skill among that integration's installed resources (for Claude Code, `.claude/skills/<command>/SKILL.md`);
  - (d) that file is present now as a regular file inside the project.

  Otherwise the command is **unavailable**, with its reason in words. Reasons include "this folder is not an initialized RDD project", "the project's manifest cannot be read", "the project records no agent integration" and "`/rdd-plan` is not installed in this project".

  Studio holds **no list of commands of its own beyond the fixed set of this Story's controls**. It reads no Skill's content to decide anything, and never falls back to a default, bundled or remembered list. The agent's own availability is checked at dispatch (FR-018), and the availability of each destination by FR-013 and FR-017.
- **FR-003 (invocation form, not invented).** The command text given to the agent is composed **only** by the recorded integration's adapter (Agents' `commandPrompt` and `refusePrompt`), exactly as `rdd agent <id> --prompt <text>` composes it: for Claude Code, `/<command> <text>`, or `/<command>` with no text.
  - **For a new session**, the executable and arguments come only from the adapter: `describeInvocation`, plus the model and effort arguments the adapter declares for the user's choices (FR-014).
  - **For a continued conversation**, the executable and arguments come from the same description, with the adapter-declared resume arguments in place of the model and effort ones (FR-017).

  Studio adds no syntax, option, flag, prefix or suffix of its own. A prompt the adapter refuses is refused with the adapter's reason (FR-018).
- **FR-004 (the suggestion, without enforcement).** On a recognized Story's **Story Actions Board** (FR-006), Studio **suggests** the command that the Story's recorded stages make relevant now. The suggestion is visual (a "suggested" tag and highlight on its row, never color alone) and states its reason in words drawn from the records, for example "Suggested: Plan. Specify is recorded Completed and Plan Not Started."
  - **Inputs.** The only inputs are the Story's six stage rows as read under the record contract (C1), whether the Story's version is recorded `In Development`, and the board's availability of each command (FR-029). These are read by the reading that already draws the console's lamps and the version's rocket.
  - **Derivation** (revision 4; the first that applies decides):
    1. **No suggestion, with words,** for the Story 000 cargo terminal, a version not recorded `In Development`, any row that cannot be read, and rows that are **not in a recognizable order** (FR-029).
    2. **A stage in progress:** each stage recorded `In Progress` whose command the board offers is suggested ("Suggested: continue Tasks"). If none is offered, nothing is suggested, with words. Only rows recorded `In Progress` are read; no current or paused stage is inferred.
    3. **Awaiting approval:** if any stage is recorded `Awaiting Approval`, nothing is suggested. The words say which stage awaits the Product Owner's approval, which is given in the agent conversation.
    4. **All done:** every stage `Completed` or `Skipped`: nothing is suggested ("Story completed").
    5. **Otherwise** the first stage recorded `Not Started`, if the board offers its command. Specify's command is `rdd-specify` in its registered-Story form. **Sandbox `Not Started` suggests Sandbox alone**, with "run it, or tell it to skip": `/rdd-tasks` stops until Sandbox is `Completed` or `Skipped`, and skipping is recorded by `/rdd-sandbox`.
  - **Not enforcement.** A suggestion never disables, hides, reorders, delays or blocks any command, never asks for an extra confirmation and never adds a step. The board's availability is FR-029's alone.
  - **Never a choice of where or how.** A suggestion never proposes a model, an effort or a destination.
  - **Not a statement of eligibility.** Whether a command may proceed is decided by the installed methodology, in the agent's session, where the user sees and answers it.
  - **Scope.** The other three controls carry no guidance in this Story.

### The four controls

- **FR-005 (Ghost Building, In Development versions only).** In a level that is a recognized `stories/` folder of a version whose hub is **recorded `In Development`**, the existing **ghost building** stands as an **action** at the end of the level, labelled "New Story". Studio's recognition of the folder (Story `v2/009`) is unchanged. The status is read by the same reading that draws the version's rocket. Activating the action opens the composer for `rdd-specify` (new-Story mode).
  - **Conservative placement.** The Ghost Building **does not stand** in any of these cases:
    - the version is recorded `Released`;
    - its status is another word;
    - its status is "no information" for any reason (not recorded, cannot be read, not in the contracted form, recorded more than once, no record contract for the project's methodology version, records not readable, not read yet).
  - **Said in words.** The level says in words why no New Story action stands there, for example "No New Story action: v1 is recorded Released" or "No New Story action: v3's status cannot be read". Plan decides where (the caption, or the entries' list).
  - **Re-read at dispatch.** At dispatch, the server re-reads the version's recorded status from disk through Core's record reading. A cached or delivered reading is never enough. Any status other than `In Development` refuses the dispatch (FR-018).
  - **Placement, not eligibility.** This is a placement rule the Product Owner decided. It mirrors the installed methodology's own rule that Stories are specified in versions `In Development`. It decides where this action is drawn, and is not an eligibility judgment about any other command (FR-004).
- **FR-006 (Story Actions Board; revision 4).** For every recognized Story (a construction site, not the Story 000 cargo terminal), a **Story Actions Board** stands in the Story's level, between the hub's control console and the specification, overlapping neither. It replaces revision 3's command controls on the console.
  - **Compact:** a small framed board on two posts with the words "Story actions", lit by a lamp, as approved in Sandbox.
  - **Expanded:** activated, it unfolds into a board that lists the six stages in this fixed lifecycle order, each with its recorded state in words, the suggestion of FR-004 when it applies, its availability of FR-029 with its reason, and a **Run** control:
    - `rdd-specify`, in its registered-Story form;
    - `rdd-plan`;
    - `rdd-sandbox`;
    - `rdd-tasks`;
    - `rdd-implement`;
    - `rdd-reconcile`.
  - **Run** folds the board back and opens the composer for that command and that Story (FR-030).
  - **Not an entry.** The board is never entered or opened as a folder, adds nothing to volumes, counts or breadcrumbs, and is never treated as observed (FR-009's rules apply to it).
  - **The console** keeps its existing behavior and has **no command controls**: opening the hub document from it works exactly as today, its lamps keep showing the recorded stages, and where it stands is unchanged.
  - **Availability.** Each command is also available or unavailable by FR-002. A command unavailable by FR-002 is presented as unavailable in the board with that reason.
- **FR-007 (Repair Workshop).** The **Repair Workshop** action opens the composer for `rdd-fix`. It is offered in two places:
  - **At Ongoing's root, beside the launchpad.** It is drawn as an **unbuilt repair workshop**, in the ghost building's translucent action idiom, so it cannot be mistaken for a `fixes/` folder.
  - **On every real repair workshop** of a version's `fixes/` folder.

  A real repair workshop stays the drawing of an observed `fixes/` folder, and is never drawn for a folder that does not exist (FR-022).
- **FR-008 (Launchpad).** At Ongoing's root level the existing **empty launchpad** stands as an **action** after the versions, labelled "New Version". Activating it opens the composer for `rdd-register-version`.
- **FR-009 (actions are not entries).** An action object is told apart from every file and folder:
  - It is named as an action in the entries' list and the focused-entry chip ("New Story: action, starts /rdd-specify").
  - It is never entered, opened, counted in a folder's document volume, placed in the breadcrumbs, or treated as observed.
  - It stands only in a level that is itself drawn from the observed state, and only where FR-005, FR-007 and FR-008 place it.
  - It **never changes its look** to suggest that anything is pending, running or done.

  This deliberately revises Story `v2/009`'s FR-005 ("no object of the world is an action") for exactly these action objects (BR-9). Every other rule of that requirement stands.

### The composer

- **FR-010 (composer contents).** The composer shows, in words:
  - the command that will be sent (`/rdd-plan`);
  - the agent that will run it (the integration's display name);
  - the **destination** (FR-013);
  - for a new session, the **model** and **reasoning effort** choices (FR-014);
  - the target the command concerns (the Story's or version's name and path, when there is one);
  - an **editable text field**;
  - the **exact command text** that will be sent, reflecting the **current** editable text. It is composed only by the adapter (FR-003) and never by logic of the page's own. Send is possible only while the preview shown corresponds to the current text;
  - two controls, **Send** and **Cancel**.

  **Presentation (revision 4).** The composer is the approved **Paper Flight** sheet: a letter, not a window (no title bar; it is not moved or resized), with a "To" line (the agent's display name), "Re" (the command) and "At" (the target path, when there is one), then "Your text", "Where it runs" (destination, model and effort), "Exact command sent", a reason line, Cancel and Send. Its contents are those listed above.

  For a Story's commands, the text is **pre-filled with the Story's identity**: its project-relative path, the identity the methodology uses. For the registered-Story Specify command it is `--story <path>`, the methodology's documented form. The pre-fill is ordinary, visible, editable text. The other three controls pre-fill nothing. Studio adds nothing the user cannot see and edit.
- **FR-011 (no accidental submission).** A command is sent **only** by a deliberate activation of Send.
  - **These never send:**
    - opening the composer, focusing, hovering, typing or pasting;
    - pressing Enter in the text (Enter inserts a line break or does nothing, decided at Plan, and never sends);
    - pressing Escape, Cancel or closing the composer;
    - changing the destination, model or effort;
    - navigating the world or reloading;
    - losing the connection or the page becoming hidden.
  - **One send per activation.** One activation sends **at most one** command. While a dispatch is in flight, Send is disabled and further activations send nothing.
  - **No substitution.** A dispatch never changes the destination, model or effort the user chose, and never falls back from one destination to the other.
  - **After a dispatch.** After a dispatch that Studio confirms started, the composer leaves by the send movement (FR-030). A dispatch Studio confirms refused keeps the composer open with the text and choices intact, and the reason. A dispatch whose outcome is **not known** (FR-018) keeps them too, says so, and is never resent automatically.
- **FR-012 (text rules).** The text is taken byte-exact as the user wrote it: no trimming, rewriting, escaping or stripping.
  - **Refused visibly, never altered** when it:
    - exceeds a bound fixed at Plan;
    - is not valid text;
    - holds a control character other than line feed and tab (or another set fixed at Plan).
  - **Empty text.** For the Ghost Building, the Repair Workshop and the Launchpad, an empty or blank text is refused ("Describe … first"), because each opens a prompt for the user's own input. For a Story command from the board, an empty text is allowed.
  - **Hidden characters.** Characters that can reorder or hide text are shown visibly in the preview (as the world does for names). The text sent is unchanged.
- **FR-013 (destination: continue a conversation or start a new one).** The composer offers an explicit choice between two destinations:
  - (a) **start a new agent session** (FR-016);
  - (b) **continue a conversation**, from a list of the conversations Studio started through this Story's dispatch, in this instance. Each is named by its terminal and the command it was started with ("Terminal 5: started with /rdd-specify"). This is Studio's own record of what it started, not a detection of programs (OQ-6).

  **Each conversation's state, from Studio's own facts only:**
  - **Running:** its agent is still running in its terminal. It **cannot** be continued, and is listed with the reason "Terminal 5 is still running Claude Code: end it first (for example with /exit), then continue its conversation". Studio **never ends a running agent to continue its conversation**.
  - **Ended normally:** the agent exited by itself (an exit code), for example "ended by itself" or "ended by itself (exit code 1)". It can be continued.
  - **Ended forcibly:** the agent was ended by a signal, or by Studio, when the user closed its terminal while it ran or Studio stopped. It can be continued, and the list and composer say so in words: "Terminal 5 was ended forcibly (closed while running): its last turn may be incomplete".
  - **Reserved:** another dispatch is continuing it at this moment. It cannot be selected.

  **The choice is the user's.** It is always visible and never made silently. With no conversation that can be continued, option (b) is shown unavailable, with its reason. The initial choice is decided at Plan and Sandbox, and is never a conversation that cannot be continued. Studio never switches the choice by itself.

  **Not tied to the workflow.** Neither destination is tied to a command or a stage, and Studio never recommends one (FR-004, BR-11).
- **FR-014 (model and reasoning effort for a new session).** For a new session, the composer offers the model choices and reasoning-effort choices that **the recorded integration's adapter declares** it supports. It always also offers **"the agent's default"**, which passes no model or effort argument.
  - **Established at Plan.** The adapter's declaration is established at Plan from the agent's documentation and targeted local inspection, with the discipline of Story `v1/004` FR-024. Each declared choice maps to the adapter's own arguments.
  - **Nothing invented.** Studio passes no argument the adapter does not declare. It holds no model name or effort level of its own, and invents no option.
  - **Unsupported.** An adapter that declares no model selection offers only the default, and says so ("Model: the agent's default; Claude Code's model selection is not supported by this integration"). The same applies to effort.
  - **Safe arguments.** The selecting arguments never carry the user's text. They never change permissions, approvals, checks, credentials, configuration or sandboxing.
  - **The user's choice.** There is no default per command or per stage, and no suggestion (FR-004). A choice lives only in the page's memory and is never persisted.
  - **Continued conversations.** For a continued conversation, model and effort are **not offered**. Studio passes none, and the user may change them inside the agent with its own commands.

### The dispatch

- **FR-015 (no injection).** The text reaches the agent **only** as the command text composed by FR-003:
  - **New session.** As part of the one prompt argument passed to the agent's process directly.
  - **Continued conversation.** As the initial prompt argument of the resumed agent (FR-017).

  It is **never** interpreted by a shell, never written to a terminal as raw keystrokes or paste, and never placed in an environment variable, file or command string.

  **What the page may ask for** is limited to:
  - a command of this Story's fixed set;
  - its target;
  - the destination (a new session with **choices from the adapter's declared set**, or **the opaque identifier of a conversation in Studio's list**);
  - the text.

  The server never accepts an executable, argument, flag, model string, path, working directory or environment from the page. It re-checks availability (FR-002), the target, the destination and the choices itself, and refuses anything else, starting and delivering nothing.
- **FR-016 (new session).** A dispatch to a new session starts, **in a new terminal cloud of its own** of the existing terminal capability, the recorded agent in the project's canonical root. The agent is the session's process, with the composed prompt as its initial prompt and these adapter-declared arguments: the **conversation identity** that Studio generates (held only in Studio's memory, never shown), and the user's model and effort choices.

  In every other respect the new terminal is an ordinary Studio terminal, with these rules of Story `v2/004` unchanged:
  - the session limit;
  - the environment rule (no agent variable, and no permission, approval, sandbox, credential or configuration option; model and effort only as FR-014 allows);
  - the identity check of the root;
  - ending, and closing with confirmation;
  - reattachment and the restoration contract;
  - the treatment of output as untrusted data.

  When the agent exits, the terminal ends, as every terminal whose process ends does (OQ-7, approved).
- **FR-017 (continuing a conversation, safely).** A dispatch that continues a conversation starts, **in a new terminal cloud of its own**, the recorded agent resuming that conversation by the identity Studio gave it, with the composed command text as its initial prompt. The resume uses the adapter-declared resume arguments, and the terminal is otherwise as in FR-016. Each of these holds, or the dispatch is refused:
  - (a) **Studio's own, and not running.** The conversation is one this instance started, and no Studio terminal runs its agent now. It is "ended normally" or "ended forcibly" (FR-013).
  - (b) **No live agent is touched.** No running agent or terminal receives anything. The command reaches a fresh agent process only as an argument, so it can never land in a busy agent, a permission prompt or the user's unsent input.
  - (c) **Whole and unchanged.** The text arrives exactly as composed (FR-003). It is never executed by a shell, and never typed or pasted.
  - (d) **Visible.** The resumed conversation shows the command as the user's message.
  - (e) **Once, atomically.** Checking the conversation's state, **reserving** it, and starting its terminal are one step against every concurrent dispatch, from any page or connection. Concurrent attempts to continue one conversation start **exactly one** terminal, and the others are refused as "already being continued". A refused start releases the reservation. The continuation is never retried automatically.

  **Afterwards.** The continued conversation's new terminal is itself a conversation of Studio's list, running until its agent ends.

  **Never.** Studio never ends a running agent to continue it, and never falls back to a new session.
- **FR-018 (refusal starts and delivers nothing).** A dispatch is refused, with its reason in words in the composer, and **starts nothing, delivers nothing and leaves no terminal cloud behind**, when:
  - terminals are unavailable here (with the existing reason class);
  - the session limit is reached (new session);
  - the page holds no terminal capability, is disconnected **before** Send (the page then sends nothing, and says "not connected: nothing was sent"), or Studio is stopping;
  - the command is no longer available (FR-002);
  - the target is no longer observed (the Story or `stories/` folder is gone, or Ongoing is not drawn);
  - for the Ghost Building, the version's status re-read from disk at dispatch is not `In Development`, or cannot be read (FR-005);
  - the adapter refuses the prompt;
  - the text breaks FR-012;
  - a model or effort choice is no longer declared;
  - the selected conversation is unknown to this instance, is still running, or is reserved by another dispatch (FR-017);
  - the agent is **not available** by the same detection as `rdd agent` ("Claude Code is not available: not found on the search path").

  Racing dispatches never exceed the session limit.

  **No guidance refusal (revision 4, UD-1).** No dispatch is refused because the board presents its command as unavailable or needing direction (FR-029), or because the Story's recorded stages changed after the composer opened. The installed methodology decides in the agent's session. The previously approved technical checks above (availability by FR-002, the target, the Ghost Building's re-read version status, the text, the choices, the conversation, the adapter, the agent, the registry) are unchanged.

  **Confirmed and unknown outcomes (revision 4).** Only an answer from Studio confirms an outcome: started, or refused for a stated cause. When the connection is lost after Send and before Studio's answer arrives, or the answer is otherwise missing, the outcome is **not known**: the terminal may or may not have started, because the dispatch continues on the server whatever the page's connection does. The composer then:
  - says so in words ("The connection was lost after Send: whether the terminal started is not known. If it started, it is listed among the terminals once Studio reconnects. Check there before sending again.");
  - keeps the text and choices, plays no movement, and never resends by itself;
  - never treats the outcome as a failure or a success.

  A terminal the dispatch did start is shown, once the page reconnects, through the existing terminal listing and restoration, as every terminal is, with its cloud's "Started with /rdd-plan" and, for a continuation, its conversation's state in FR-013's list. Studio adds no other mechanism to find it.
- **FR-019 (continue in the terminal).** After a dispatch that Studio confirms started, **the keyboard focus moves into the terminal** in the page that dispatched it:
  - **New session.** In the dispatching page, its cloud comes out of the point of the sky where the composer's paper airplane vanished, after the send movement (FR-030). In every other page, it appears as every new cloud does (grown from the placeholder, in front).
  - **Continued conversation.** Its new cloud appears in the same way. The ended terminal it continues is left as it is.
  - **Unknown outcome.** A terminal that turns out to have started after an unknown outcome appears as every new terminal does, without the send movement and without moving focus.

  The user then continues the conversation directly: they read the agent, answer its questions and permission prompts themselves, and interrupt or close it as in any terminal. The cloud may state, as Studio's own fact, which command it was started with ("Started with /rdd-plan"). It states nothing derived from output.
- **FR-020 (truthful outcome).** Studio reports **only what it did**:
  - "Started Claude Code with /rdd-plan in Terminal 5 (model requested: <choice>, effort requested: <choice>)";
  - "Continued Terminal 3's conversation in Terminal 6 with /rdd-tasks";
  - or the refusal.

  It never says, shows or implies that a command succeeded, failed, finished, is working or is waiting, or that the agent uses the model requested. It infers nothing from the agent's output, from the terminal staying open, or from the agent's exit status. When the agent ends, its cloud says that the terminal ended and how, exactly as for any terminal, and nothing more.

### Reflection of real changes

- **FR-021 (the disk is the only outcome).** What a command achieves reaches the world **only** through the existing observation and record reading:
  - a Story folder written by `/rdd-specify` makes its construction site appear by the existing live change;
  - a hub's stage edited by `/rdd-plan` changes its lamps, floors and the board's suggestion and availability;
  - a version folder registered by `/rdd-register-version` makes its headquarters (and, with readable records, its rocket and its Ghost Building) appear;
  - a `fixes/` folder makes its repair workshop appear.

  The existing rules of adoption at rest, continuity of the user's place, neutral "no information" and staleness apply unchanged.
- **FR-022 (no fabrication).** For a dispatched command:
  - No pending, provisional, skeleton, optimistic or remembered object is ever drawn.
  - No object, state, count, suggestion or word is changed because a command was sent.
  - An action object keeps its look (FR-009).
  - An object made by a command that is later removed from disk disappears like any entry.

### Access and presentation

- **FR-023 (keyboard and assistive technology).** Every action object, the board and every board Run control is a native control reachable by keyboard, and named in words with its command, its state, any suggestion and any reason: "Run Plan: starts /rdd-plan; suggested: Specify is recorded Completed and Plan Not Started", "…; needs your direction: implementation has begun", or "…; unavailable: needs an approved plan".
  - **The entries' list.** The action objects and, in a Story level, one "Story actions" entry right after the console are entries of Studio's existing entries' list, in their place in the order. The list stays **visually hidden except for the focused entry** (Story `v2/009`), with one tab stop; it is never a permanently visible duplicate of the world.
  - **The expanded board** is a labelled dialog of native buttons. Focus enters it as it expands and returns to its entry when it folds. While it is expanded, the first press outside it only folds it back and activates nothing beneath; Escape and moving focus out of it fold it too.

  In the composer:
  - It is labelled.
  - Its fields and controls are named, the destination, model and effort included.
  - Its refusals and its started or sent sentence are announced politely.
  - Focus moves into it when it opens, and returns to the control that opened it when it is cancelled.
  - It never traps the user's focus away from the rest of the page beyond the existing window rules.
- **FR-024 (visual language).** These elements are those the Product Owner approved in this Story's Sandbox case as the visual and behavioral reference (2026-12-12), in the approved language:
  - the three creation placeholders (the ghost building, the launchpad, and the unbuilt repair workshop drawn as the **ghost shed**) and the real repair workshop's action;
  - the Story Actions Board, compact and expanding, with its suggestion and its availability presentation (an offered Run filled; a Run that needs direction outlined, with its reason in the warning color; an unavailable Run dashed and disabled, with its reason);
  - the Paper Flight composer and its movements (FR-030);
  - the refinements of FR-031.

  Reduced motion, light and dark, the seasons and the contrast rules hold for everything new. The review before implementation was the Product Owner's Sandbox approval. No hose, pipe, gauge or obsolete concept is drawn, and the existing guard against them is kept and extended to this Story's objects.

### Boundaries

- **FR-025 (the terminal's input path).** Only two data paths are added, and they are the one deliberate, specified exception that Story `v2/004` anticipated (BR-9):
  - the initial prompt argument of a session started by FR-016;
  - the initial prompt argument of a resumed conversation (FR-017).

  Otherwise the only data that reaches any terminal session is still the user's own keyboard and paste input in the page and the emulator's replies to terminal queries. No running session ever receives a command. Terminal output is still never read, parsed or classified. The terminal code still keeps no list of programs: eligibility is Studio's own record of the sessions it started.
- **FR-026 (privacy of the text).** These are never stored, logged, cached, or written to the project, browser storage, Studio's output, error messages or any test report:
  - the composer's text;
  - the composed command text;
  - the model and effort choices;
  - the conversation identities, which are held in server memory only.

  A draft lives only in the page's memory and is lost on reload. The text goes only to the request to the server and to the agent (its initial prompt argument, for a new or a continued conversation).
- **FR-027 (several pages).** A dispatch is made from one page. Its terminal appears in every page of the instance, as every terminal does, and focus moves only in the dispatching page. Each page has its own composer. Two pages continuing the same conversation start exactly one terminal (FR-017 (e)), and every page's list shows the conversation's new state.
- **FR-028 (records stay optional for commands).** Command availability (FR-002), destinations and model and effort choices never depend on any record being readable, and no dispatch depends on a record except the Ghost Building's re-read status (FR-005). Only three things use records, and when records are unavailable they become absent or neutral with words, never guessed:
  - the Ghost Building's placement (FR-005);
  - the board's suggestion (FR-004);
  - the board's graphical availability (FR-029), which presents nothing as unavailable on rows that are missing, unreadable, invalid, ambiguous, unsupported or not in a recognizable order.

  A Story whose stages are "no information" and a project with no record contract offer every installed command in the board.
- **FR-029 (graphical availability in the board; revision 4).** The board presents each Story command's shortcut in one of three ways: **offered** (Run enabled), **needs your direction** (Run enabled, with words saying what the Product Owner must authorize, which the Skill will ask), or **unavailable** (Run disabled, with its reason).
  - **What it is.** Graphical guidance that makes the methodology easier to follow: a contextual shortcut for composing and sending a prompt to the agent. It is **not** enforcement. Disabling a shortcut never prohibits the command: the user stays free to open a terminal and run any command, interact with the agent, or do unrelated work. Studio never executes the methodology, advances its stages or approves artifacts, and the installed Skills keep their authority. No dispatch is refused because of it (FR-018), and nothing outside the board is affected.
  - **Sources.** Each unavailability cites a precondition that the command's own installed Skill states it checks and stops on, read from the methodology's stages and the record contracts. Studio parses no Skill.
  - **When a shortcut is unavailable.** Only when the Story's rows, read validly, show **unambiguously** that the command's own stated precondition is unmet, or when the command is unavailable by FR-002, or when its version is recorded `Released` (every stage Skill stops there). The matrix is the plan's (02-plan.md section 2.7.2).
  - **Never unavailable on uncertain records.** When any row is missing, unreadable, invalid, ambiguous or unsupported, or the rows are **not in a recognizable order** (a combination no methodology path produces: a later stage begun while Specify is not `Completed`; a stage after Plan begun while Plan is `Not Started`; Implement or Reconcile begun while Tasks is `Not Started`; Reconcile begun while Plan, Tasks or Implement is not `Completed` or Sandbox is not `Completed` or `Skipped`), every installed command is offered, with words saying why no guidance applies.
  - **Revisited stages stay available.** A completed stage is not by itself a reason for unavailability: Plan, Sandbox, Tasks and Implement may legitimately be revisited. Where the records cannot show whether a revisit is authorized, the shortcut needs the Product Owner's direction rather than being unavailable. Only Specify, once `Completed`, is unavailable (corrections go through Plan), and every shortcut of a reconciled Story (UD-5).
  - **The Product Owner's decisions:** Specify `Awaiting Approval` is unavailable (UD-2); Tasks after implementation has begun, outside a recognizable round under way, needs direction (UD-3); Implement `Completed` stays offered where its gates hold (UD-4); a reconciled Story's six shortcuts are unavailable, "Story completed" (UD-5); Sandbox after `Skipped`, before implementation, is offered (UD-6).
  - **Freshness.** The board follows each new reading of the records. A composer already opened from the board is not affected by a later reading.
- **FR-030 (movements, sequencing and asynchronous results; revision 4).** The approved movements, with the Product Owner's lengths as fixed values (no tuning control):
  - **The board** unfolds in 620 ms and folds in three quarters of that (465 ms); a movement reversed part way takes the same share of its length. Its lamp breathes slowly (6 s), and the board lifts 3 px when hovered.
  - **The composer** opens in 586 ms (the sheet flies in for 540 ms; it unfolds for 370 ms from 40 % of the flight; the form fades in over the last 60 ms), is crumpled on Cancel or Escape in 380 ms (crumple 200 ms, throw 180 ms), and, **after Studio confirms the start**, folds and flies in 1,260 ms (form out 60 ms; four folds of 120, 130, 120 and 130 ms with 50 ms between them; a 50 ms pause on the airplane; the flight 500 ms). The terminal's cloud then grows out of the airplane's vanishing point in 550 ms.
  - **Sequencing.** Run folds the board first; the composer opens only once the folding has ended, out of the board. While the board moves or a composer is out, the board does not expand and no second composer opens: activating another entry point moves focus to the composer that is out, and activating the same one keeps what was typed. Navigating to another level keeps an open composer with its target and folds an expanded board.
  - **No movement before the answer.** While a dispatch is in flight, Send and Cancel are disabled and Send reads "Sending…". A refusal or an unknown outcome leaves the sheet unfolded, with no airplane, cloud or terminal drawn by the movement.
  - **Animations are presentation only.** The agent's process, the conversation list and the messages never wait for an animation. Output the agent prints during the movement is shown, once and in order, when the cloud appears. A hidden or closed page, reduced motion and a resize end a movement at its end state, and a movement is never replayed for a terminal already shown.
  - **The sheet is not modal.** A press outside it neither closes it nor is blocked, so a draft is never lost to a stray press.
  - Under reduced motion every movement, the board's and the lamp's included, ends in one step.
- **FR-031 (visual foundation refinements; revision 4).** Two refinements the Product Owner made deliberately in this Story's Sandbox are adopted in production as **targeted amendments to Story `v2/007`'s approved visual foundation**, taken from the approved Sandbox code and not reconstructed:
  - **The slim terminal cloud (UD-7).** Every terminal's open cloud uses the approved slim frame: a window-like core with a thin cloudy band of seeded, uneven lobes (13 px on top, 8 px at the sides, 6 px underneath), a 24 px corner radius, the close control in a 24 px header strip, and the text using almost all of the inside. Every existing terminal-cloud behavior is kept: growing from the placeholder (whose outline blends point by point into the slim one), moving, resizing, closing with its confirmation, stacking, cascading, restoration and the focus escape. The placeholder cloud stays the foundation's. A cloud may instead grow out of a given small box (FR-019).
  - **The planet's placement and ground (UD-8).** The planet stands in the **bottom-left corner**: its centre 1,140 px outside the screen's corner, in the direction turned 13.6° above level, its size unchanged, so the ground reaches about 360 px into the screen from the corner; each level's entries are centred on the visible arc. The ground is **grass all over**, and every tree stands **rooted on the ground**, never suspended in the air. This applies to the whole world (both cities and the open country), because there is one planet. Scrolling within a level, the planetary turn between levels, the live changes and hit-testing keep their behavior along the visible arc.


## 7. Business Rules

- **BR-1 (methodology authority).** The installed methodology defines what each command does, which inputs it accepts, its gates and its approvals. Studio duplicates none of it (`AGENTS.md` §6). Studio's only methodology facts are:
  - this Story's fixed control-to-command set and the registered-Story form of Specify;
  - the availability of FR-002;
  - the adapter's invocation form;
  - the record contract's stage order and states, read for the suggestion (FR-004);
  - the placement rule of FR-005;
  - the board's presentation rules of FR-029, each citing the installed Skill precondition it mirrors, tied to the methodology version that has the record contract (revision 4).

  A suggestion and the board's availability are graphical guidance, and the Ghost Building's placement is a drawing rule. None is an eligibility decision, none is enforced on a dispatch, and none prevents a command the methodology may accept: the user can always run it in a terminal (UD-1; `AGENTS.md` §6 is unchanged).
- **BR-2 (recorded, not verified).** Every state and suggestion the world draws is still what the project recorded, and a dispatch changes no state.
- **BR-3 (filesystem truth, no fabrication).** No missing artifact or object is invented, repaired or shown as completed (`AGENTS.md` §6; FR-021, FR-022).
- **BR-4 (agent independence).** Only an integration the project's manifest records and the Toolkit registers is used, with the agent's own installation and authentication.
  - **Arguments.** Studio manages no credential, and passes no argument that changes permissions, approvals, checks, credentials, configuration or sandboxing. Model and effort arguments are passed only as the adapter declares them and the user chooses them.
  - **The agent's interaction is kept.** Studio never answers or pre-answers a prompt, never ends an agent to continue it, and never replaces the agent's own interaction (`AGENTS.md` §6). A continued conversation's command is the user's own, visible in their conversation.
- **BR-5 (shared Core).** These are the ones the CLI uses (`packages/agents`, and Core for the manifest), and Studio does not reimplement them (`AGENTS.md` §6):
  - the invocation description;
  - the agent detection;
  - the declaration of model and effort capabilities (in the adapter, not in Studio);
  - the conversation-identity and resume arguments (in the adapter, not in Studio).

  How Studio reaches them is a Plan decision for approval (section 11).
- **BR-6 (local-first, version-control independence).** Nothing requires a network service, account or Git. Studio runs no Git operation and reads no Git state.
- **BR-7 (project isolation).** Studio's own actions stay inside the project: the agent starts in the canonical project root, and Studio writes no file for a dispatch. Studio never changes the user's agent settings. What the agent does is the agent's, with the user's normal permissions, as for any terminal.
- **BR-8 (deferrals).** Release, rocket launch and satellite transformation belong to the Version Release & Archive Story, and the Development Methodology Channel is deferred. Neither is previewed, stubbed or left as a placeholder here.
- **BR-9 (deliberate revision of earlier boundaries).** This Story revises the following, for its dispatch only:
  - **Story `v2/004`:**
    - FR-004 and BR-2 ("does not read the agent registry", "holds no agent logic");
    - FR-021 and AC-005/AC-023: the only data reaching a session, now plus the initial prompt of a new or continued conversation;
    - the environment rule's "no model option": model and effort are allowed as FR-014 allows;
    - the agent-integrations statement "Studio starts, detects, configures, authenticates and talks to no agent".
  - **Story `v2/009`:** FR-005, BR-12 and AC-028 (no action objects).
  - **Story `v2/007`** (revision 4, FR-031, authorized by the Product Owner as targeted amendments): the terminal cloud's frame, the planet's placement, the ground's surface and the trees' rooting rule.
  - **Story `v1/004`:** FR-020's "never passes a flag that … selects a model", and the adapter contract's corresponding "never a … model … flag". These now allow, for Studio's sessions only, adapter-declared model and effort arguments chosen by the user, and adapter-declared conversation-identity and resume arguments. The CLI's `rdd agent` is unchanged.

  Everything else in those Stories stands. Reconcile records the revised boundaries in Fundamental.
- **BR-10 (the roadmap is not a source).** No requirement or design here is taken from `RDD-TOOLKIT-ROADMAP.md`.
- **BR-11 (the user controls where and how).** These are always the user's explicit choice:
  - the destination;
  - the model;
  - the reasoning effort.

  No model, effort or destination is assigned to, defaulted for or suggested for any methodology command or stage. None is remembered beyond the page's lifetime, and Studio never substitutes one for another.
- **BR-12 (guidance is not enforcement; revision 4).** Recorded state affects only the board's presentation: its suggestion (FR-004) and its shortcuts' availability (FR-029), each with its reason in words. No recorded state ever refuses or delays a dispatch, adds a confirmation, or restricts the terminal, the agent or the methodology. Where the records cannot decide, the board restricts nothing.

## 8. Non-Functional Requirements

- **NFR-1 (security).** Dispatch is a terminal operation.
  - It requires the terminal capability on the authenticated channel, under the existing message validation, size and rate discipline.
  - It adds no HTTP route.
  - A malformed, foreign or oversize dispatch closes that connection, as other terminal messages do.
  - No page-supplied value can choose what executes, which arguments are passed, or which non-eligible session receives input (FR-015).
- **NFR-2 (privacy disclosure).** For a new session, the prompt and the model and effort arguments are arguments of the agent's process, and are therefore visible to process listings on the machine, as with `rdd agent --prompt` today.
  - This is stated where Studio's terminal disclosure is stated (`rdd studio --help`, the package statement, the `studio-terminal` disclosure).
  - Studio's own disclosure is updated to say that it starts the project's recorded agent, or resumes a conversation it started, when the user sends a command. The conversation identity is also visible to process listings. Resuming one conversation by hand in another terminal at the same time makes both write to one transcript, which is Claude Code's documented caveat. Plan fixes the wording.
- **NFR-3 (reliability).** A refused or failed dispatch leaves no process, no terminal, no delivered input and no file behind. It never affects another terminal, the observation, records, documents or the world. The agent's availability check is bounded (the existing 5 s detection limit), and neither it nor a readiness check ever stalls the channel, the observation or shutdown.
- **NFR-4 (responsiveness).** Opening the composer and presenting availability, eligibility and suggestions never block the world. The started, continued or refused sentence appears without a reload. Plan fixes measured bounds for the time from Send to the terminal's appearance, for a new and a continued conversation, with fixture agents. No guarantee is claimed for a real agent. In the dispatching page, the fixed movements (1,260 ms and 550 ms, FR-030) are stated separately from the measured server time.
- **NFR-5 (accessibility and motion).** As FR-023, FR-024 and FR-030. Under reduced motion, every new movement, the board's and its lamp's included, reaches its end in one step.
- **NFR-6 (proportionate verification).** Automated verification uses fixture agent executables and the Agents test seam on synthetic projects (`TEST_METHODOLOGY.md`). This includes test adapters that declare model, effort and conversation-identity arguments.
  - **No real agent, model call or real login** is used unless the Product Owner requests a dedicated real-world check. A check that calls a model needs separate authorization, as in Story `v1/004` FR-024.
  - **Fixture isolation (revision 4).** No automated test or by-hand scenario can discover or start a real installed agent executable, including those simulating an unavailable agent. The agent's search path in every test is composed only of the test's own temporary directories, and every environment and scenario precondition proves that the only `claude` it can find is the fixture's (or none). A tripwire records any run of a real agent's name.
  - Compatibility of the model, effort, conversation-identity and resume arguments with the real agent is established at Plan, by documentation, inspection and the authorized real-agent check RA-1. It is not claimed from fixtures.
  - By-hand scenarios on a synthetic project are planned at Plan.
  - The page's size is measured and reported.
- **NFR-7 (maintainability, proportionality).** One composer and one dispatch. There is no separate execution service, queue, daemon or background agent manager. Continuing a conversation reuses the same start path as a new session: the agent's own resume argument, the existing channel and the terminal registry. There are no channels, MCP bridges or background-session supervisors. Plan proposes the smallest approach, and adds no new dependency without approval.

**Affected data.**
- User-authored prompt text, which may be sensitive (FR-026, NFR-2).
- The user's model and effort choices.
- The project's manifest and installed Skill files, read for availability only.
- Story and version identities (paths), and the recorded stages and statuses, read for the suggestion, the board's availability and the Ghost Building's placement.

**Classifications, obligations and reviewers.**
- **Project-defined classifications:** none are defined in `AGENTS.md`, so none applies.
- **Product Methodology:** `PRODUCT_METHODOLOGY.md` holds only its heading, so **no product obligation applies**.
- **Show-Runners:** none configured.

## 9. Acceptance Criteria

- **AC-001 (FR-001).** Every control opens the same composer and sends through the same dispatch. A guard asserts that no other page feature, message type or route starts an agent or delivers a command.
- **AC-002 (FR-002).** On synthetic projects:
  - An initialized project recording the integration with all Skills present shows every command available.
  - Each of these makes the affected commands unavailable with the stated reason:
    - removing one Skill file;
    - removing it from the manifest;
    - an invalid manifest;
    - a manifest without the integration;
    - an uninitialized folder.
  - No Skill content is read.
  - Restoring the file makes the command available again without a reload.
- **AC-003 (FR-003, FR-015).** A fixture agent records its arguments. For a new session, the arguments it receives equal `describeInvocation(adapter, commandPrompt(command, text))`, plus exactly the adapter-declared arguments for the chosen model and effort, byte for byte. This holds for texts containing `;`, `&&`, `$(…)`, backticks, quotes, a leading `-`, line feeds and non-ASCII. Nothing was run by a shell (a fixture shell that records invocations is not called), and no raw keystroke was written to any session.
- **AC-004 (FR-004, BR-12).** Stage fixtures (version recorded `In Development`, every Skill installed):

  | Recorded stages | Suggestion and words |
  |---|---|
  | Specify `Not Started` or `In Progress` | `rdd-specify --story` |
  | Specify `Awaiting Approval` | none; words "awaits approval" |
  | Specify `Completed`, Plan `Not Started` | `rdd-plan` |
  | Plan `Completed`, Sandbox `Not Started` | `rdd-sandbox` alone, "run it, or tell it to skip" |
  | Sandbox `Skipped`, Tasks `In Progress` | `rdd-tasks` ("continue Tasks") |
  | a return under way: Sandbox and Implement `In Progress` | `rdd-sandbox` ("continue Sandbox"); Implement is not suggested, because the board does not offer it |
  | all `Completed` or `Skipped` | none; "Story completed" |
  | any row "no information" | none; words |
  | rows not in a recognizable order (FR-029) | none; words |
  | version `Released` or unreadable | none; words |
  | Story 000 | none; words |

  In every case:
  - The suggestion never changes the board's availability (FR-029), and a suggested command is always offered.
  - No suggestion names a model, an effort or a destination.
  - The suggestion's words appear in the accessible name.
- **AC-005 (FR-005).**
  - **Stands:** a recognized `stories/` level of a version recorded `In Development` shows a "New Story" ghost building at the end of the level, which opens the composer for `rdd-specify`.
  - **Absent, with the stated words,** for a version recorded `Released`, recorded with another word, unrecorded, unreadable, not in the contracted form, without a record contract, or not read yet.
  - **Absent** where `stories/` is a file, a link or another case.
  - **Live change.** A status change from `In Development` to `Released` removes it at the next adoption.
  - **Re-check at dispatch.** A dispatch from a composer opened before that change is refused.
- **AC-006 (FR-006).** Every recognized Story's level has exactly one Story Actions Board, between the console and the specification, and the Story 000 cargo terminal's level has none. The board is not an entry: it is not entered or opened, and adds nothing to volumes, counts or breadcrumbs. Expanded, it lists the six commands in the fixed order with their recorded states. Run opens the composer: the Specify command's text is pre-filled with `--story <path>`, and the others with the Story's path. The console has no command controls, opening the hub document from it still works, and its lamps are unchanged.
- **AC-007 (FR-007).** The unbuilt repair workshop at Ongoing's root and every real repair workshop each open the composer for `rdd-fix`. The unbuilt workshop is drawn in the translucent action idiom, distinct from a real one. No real repair workshop is drawn for a `fixes/` folder that does not exist.
- **AC-008 (FR-008).** At Ongoing's root, a "New Version" launchpad stands after the versions and opens the composer for `rdd-register-version`. It stands nowhere else.
- **AC-009 (FR-009).** Action objects:
  - appear in the entries' list named as actions;
  - cannot be entered or opened;
  - add nothing to any volume, count or breadcrumb;
  - are absent when their level is not drawn;
  - have a drawing identical before, during and after a dispatch (static render comparison).
- **AC-010 (FR-010).** The composer shows the command, the agent, the destination, the model and effort choices for a new session, the target, the editable pre-filled text, the exact composed text, Send and Cancel. Editing the text changes the preview to the adapter's composition of the current text, and Send is disabled until it does. The text sent equals the preview shown. A guard asserts that the page holds no copy of the adapter's composition. The Ghost Building, Repair Workshop and Launchpad pre-fill nothing. Static renders show the Paper Flight sheet's "To", "Re" and "At" lines and its fields.
- **AC-011 (FR-011).**
  - **No dispatch** is sent over all input paths: Enter, Shift+Enter, Escape, Cancel, close, changing the destination, model or effort, navigation, reload, disconnection, a hidden page.
  - **Only Send** dispatches, and a rapid double activation of Send yields exactly one dispatch.
  - **A refused dispatch** keeps the text and choices.
  - **An unknown outcome** (the connection closed after the dispatch left and before its answer) keeps the text and choices, shows the unknown-outcome words, plays no movement, and sends nothing more by itself.
  - **No fallback.** A refused continuation never starts a new session, and a refused new-session dispatch never continues a conversation.
- **AC-012 (FR-012).**
  - Texts over the bound, invalid text and disallowed control characters are refused, with a visible reason and the text unchanged.
  - A blank text is refused for the Ghost Building, the Repair Workshop and the Launchpad, and accepted for the board's Story commands.
  - A text with direction-formatting characters is shown visibly in the preview and sent unchanged.
- **AC-013 (FR-013).** The continuation list holds exactly the conversations this instance started through the dispatch.
  - **Never listed:** shell terminals, an agent started by hand, and another instance's conversations.
  - **State words:** each listed conversation shows its state in words: running, ended normally (with any exit code), ended forcibly, or reserved.
  - **Cannot be selected:** running and reserved conversations, each with its reason.
  - **The choice:** an empty list makes option (b) unavailable with its reason. The choice is always visible.
  - **A restarted instance** has an empty list.
- **AC-014 (FR-014, BR-11).**
  - **A declaring test adapter.** With a test adapter that declares models and efforts, the choices offered equal the declaration plus "the agent's default", and the arguments passed equal the declared mapping. "The agent's default" passes no model or effort argument.
  - **A non-declaring adapter.** It offers only the default, with the stated words.
  - **Guards** assert:
    - Studio's code holds no model name or effort level;
    - no choice is defaulted per command;
    - nothing is persisted (a reload resets the choices);
    - model and effort are not offered for a continued conversation.
- **AC-015 (FR-015, NFR-1).** Raw channel clients send a dispatch with:
  - an executable, extra argument or flag;
  - a free model string or an undeclared effort;
  - a path or environment;
  - an unknown command, or a command outside the fixed set;
  - a foreign target;
  - the identifier of an unknown conversation, a shell terminal, a terminal session in place of a conversation, or another instance's conversation;
  - oversize data;
  - no capability.

  Each is refused, starts and delivers nothing, and is handled under the existing connection discipline.
- **AC-016 (FR-016).** A successful new-session dispatch creates exactly one new terminal session in the project root, running the fixture agent directly with the composed prompt and declared arguments. No running session receives any input. The environment rule of Story `v2/004` AC-004 holds for it, except as FR-014 allows. Closing it with a running fixture agent asks for confirmation.
- **AC-017 (FR-017, FR-025).** With fixture agents:
  - **Started.** Continuing a conversation that ended normally, and one that ended forcibly, each starts exactly one new terminal session. Its fixture receives the adapter's resume arguments with **the same identity** as the original start, followed by the composed prompt, byte for byte.
  - **Nothing else receives input.** No running session receives any byte.
  - **Running.** Continuing a running conversation is refused with "end it first", starts nothing, and leaves the running agent untouched (no signal is sent).
  - **Concurrent.** Concurrent continuations of one conversation, from one or two connections, start exactly one terminal, and the others are refused as "already being continued".
  - **Release.** A continuation refused after reservation (for example, agent not found) releases it, so the conversation can be continued afterwards.
  - **Guards** assert that no command reaches a session through its input path, and that no code ends an agent to continue it.
- **AC-018 (FR-018, NFR-3).** Each refusal cause listed in FR-018 is exercised:
  - terminals unavailable (by test seam), limit reached, no capability, disconnected, stopping;
  - command removed, target folder removed, the version's status re-read at dispatch not `In Development` (including a status changed on disk after the last delivered reading);
  - adapter refusal, invalid text, undeclared choice;
  - conversation unknown, still running, or reserved;
  - agent not found, and the agent's version query failing or timing out.

  For each one, the composer shows the reason, no process or terminal remains, no input is delivered, and no file is written. Concurrent dispatches at the limit never exceed 16 sessions.
  - **No guidance refusal.** A board dispatch whose Story's hub is edited on disk after the composer opened, so that the board would now present the command as unavailable, is **started**, not refused.
  - **Unknown outcome, not failure.** A raw client that sends a valid dispatch and closes its connection before the answer leaves exactly one started terminal, which a new connection sees in the terminal listing with "Started with /rdd-…" (and, for a continuation, the conversation `running`); nothing is started twice. A page disconnected before Send sends nothing and says so.
- **AC-019 (FR-019, FR-027).**
  - **Focus.** After any dispatch that Studio confirms started, the new cloud is in front, with focus in its terminal, in the dispatching page only. In that page it grows out of the airplane's vanishing point after the send movement; elsewhere, and after an unknown outcome, it appears as any new cloud, without moving focus.
  - **Typing.** Keystrokes typed reach the fixture agent.
  - **A second page** shows the same terminal without its focus moving.
  - **Two pages, one conversation.** Two pages continuing the same conversation start exactly one terminal.
- **AC-020 (FR-020).** The only words Studio adds are the started, continued or refused sentence, the conversation states of FR-013, and the existing terminal states. The started sentence names the model and effort only as "requested". Fixture agents print "Done", "Success", "Error" or nothing, exit 0, exit 1 or stay running. In every case no Studio text, object, state or suggestion differs, except the existing ended sentence. A guard asserts that no dispatch or terminal code reads output to produce a word or state.
- **AC-021 (FR-021).** With Studio running on a synthetic project, a fixture agent does each of the following, and each takes effect without a reload, through the existing live changes:

  | The fixture agent | The world |
  |---|---|
  | creates a Story folder and hub | the construction site rises |
  | edits a stage | the lamp, floor and suggestion change |
  | creates a version folder with its hub recorded `In Development` | the headquarters and its Ghost Building appear |
  | creates `fixes/` | the workshop appears |
- **AC-022 (FR-022).** Between Send and the files' appearance, and when a fixture agent writes nothing, no object, state, count, suggestion or word of the world differs from before the dispatch. A fixture that creates and then removes a folder leaves nothing drawn.
- **AC-023 (FR-023, NFR-5).**
  - Every action, the board's entry and every Run control is a native button with the stated name, including the suggestion and any reason, reachable by keyboard through the entries' list (visually hidden except for the focused entry) and the expanded board's dialog.
  - The expanded board is a labelled dialog; the first outside press only folds it and activates nothing beneath; Escape and focus leaving it fold it; focus returns to its entry.
  - The composer's fields and controls are named (the destination, model and effort included), and its sentences are in a polite live region.
  - Focus enters the composer on opening and returns on cancel.
  - Reduced motion stills every new movement.
- **AC-024 (FR-024).**
  - **Static renders** are produced of every new or extended object (the ghost shed, the board compact and part way through its expansion, the paper sheet's states, the slim terminal cloud), in light and dark, in every season and in each state.
  - **Contrast assertions** cover the new text and controls, the board's rows and Run states included.
  - **The guard** against hoses, pipes, gauges and unapproved objects passes, and covers this Story's files.
  - **Review.** The new visual elements were reviewed and approved by the Product Owner in Sandbox on 2026-12-12; production reproduces the approved case, and the Sandbox tooling is not carried.
- **AC-025 (FR-025, BR-9).** The Story `v2/004` send-path test is updated. The only page-to-session data remains keyboard, paste and emulator replies, plus the two specified initial-prompt paths (FR-016, FR-017). No running session receives a command. No new code reads terminal output, and the terminal code holds no list of programs.
- **AC-026 (FR-026, NFR-2).** A sentinel text and sentinel choices dispatched in tests are found in no file of the project, no Studio output or error, no browser storage and no test report. The updated disclosure text is asserted where the existing one is.
- **AC-027 (FR-028).** On fixtures without readable records, without a record contract, or with rows not in a recognizable order, the commands' availability by FR-002, the destinations and the model and effort choices are identical to those of a fixture with records, and the board presents every installed command as offered. The Ghost Building is absent where the version's status is not readable, and the suggestion is neutral, each with its words.
- **AC-028 (BR-1, BR-4, BR-5, BR-6, BR-8, BR-10, BR-11).** Guards assert:
  - no Skill content is parsed;
  - the invocation, detection and model and effort declarations come from the shared Agents and Core code, with no copy in Studio;
  - no permission, approval, sandbox, credential or configuration argument is passed;
  - no Git is detected or run;
  - no release control, launch or transformation animation, or Development Methodology Channel exists;
  - the roadmap is read by no check;
  - no command or stage maps to a model, effort or destination.
- **AC-029 (NFR-4, NFR-6, NFR-7).**
  - The planned measurements are recorded with fixture agents: from Send to the terminal's appearance, for a new and for a continued conversation.
  - No test uses a real agent, model call or real login. Guards assert that every agent search path in the tests lies inside the test's temporary directory, that the only `claude` it can find is the fixture's (or none, for the unavailable cases), and that the tripwire did not run; each by-hand scenario's precondition shows `command -v claude` under Studio's search path resolving to the fixture only, or to nothing.
  - The page's size is reported.
  - No new service, queue or daemon process exists.
- **AC-030 (FR-029, FR-018, BR-12).** Pure rule tests over every combination of the six rows, for each version status, with one row unreadable, and with each command not installed:
  - every cell of the plan's matrix (02-plan.md section 2.7.2) with its reason words;
  - rows missing, unreadable, invalid, ambiguous, unsupported or not in a recognizable order present nothing as unavailable except by FR-002;
  - no shortcut is unavailable only because its own stage is `Completed`, except Specify and a reconciled Story;
  - UD-2 to UD-6 as decided;
  - a guard asserts that the rules exist once, in the page, and that no server module imports them or refuses on them.
- **AC-031 (FR-030, FR-011, FR-019).** With a fake clock and the fixture agent:
  - the lengths equal the approved values (FR-030);
  - Run folds the board before the composer opens, and no second composer opens while one is out;
  - no movement plays before Studio's answer; a refusal and an unknown outcome leave the sheet unfolded with its text;
  - a fixture that prints at once and during the movement shows its whole output, once and in order, when the cloud appears;
  - a hidden page, reduced motion and a resize end a movement at its end state, and nothing on the server waits for one.
- **AC-032 (FR-031).**
  - **The slim cloud:** its outline has the foundation's point count and start, so the placeholder blends into it; its band, corner, header and text box are the approved values; static renders in light and dark; every existing terminal-cloud behavior and its tests hold, with geometry assertions updated only for the approved frame.
  - **The planet:** for viewports of 1024 × 700 and 1440 × 900, the centre is 1,140 px from the bottom-left corner in the approved direction and the radius is unchanged; the level's entries are centred on the visible arc; scrolling, the turn between levels and hit-testing place every object on the arc.
  - **The ground:** with the grass-covered ground, every tree's base lies on the planet's ground in every level and season (none suspended); static renders of both cities' root levels and of a Story level.

## 10. Edge Cases

- **EC-1** The project records an integration, but the agent is not installed, not on `PATH`, or its version query fails. A new-session dispatch is refused with the detection's reason (FR-018). The controls stay available by FR-002, because installation is not checked in advance.
- **EC-2** The agent starts but is not logged in, asks to trust the folder, or exits at once. The user sees and answers it in the terminal, or the cloud says it ended and how. Studio says nothing more (FR-020).
- **EC-3** The agent asks a permission question while the user is elsewhere in the world. Nothing in Studio indicates it (Story `v2/004` FR-021 unchanged), and the terminal is where the conversation is. Studio sends it nothing. Continuing its conversation is refused while it runs (FR-017).
- **EC-4** A Story is deleted or renamed while its composer is open. The dispatch is refused as "no longer there" (FR-018); a rename is a different target.
- **EC-5** Several Stories or versions share a name in different versions. The pre-filled path identifies the exact one.
- **EC-6** A project records more than one integration (possible only with test adapters today). The composer asks which agent to use, and Studio never chooses silently. The conversations listed are those of the chosen agent.
- **EC-7** The user has unsaved edits in the document window of a Story's hub and dispatches a command that edits the hub. Studio saves nothing automatically. The existing conflict rules of the document workspace apply when the agent's change lands.
- **EC-8** Sixteen terminals are open. A new-session dispatch is refused with the limit sentence, and the composer keeps the text. A continuation also starts a terminal, so it is refused at the limit as well.
- **EC-9** The connection drops between Send and the answer (revision 4). The outcome is not known: the server may well have started the terminal. The page does not resend, keeps the text and choices, and says so. On reconnection a started terminal is listed like any other, with "Started with /rdd-…", and a continued conversation shows its state; the user checks there before deciding to send again.
- **EC-10** The page reloads while the composer is open. The draft and choices are lost (FR-026), and nothing was sent.
- **EC-11** A Skill exists on disk but the manifest does not list it, or the manifest lists it but the file is missing, a link or a folder. The command is unavailable (FR-002).
- **EC-12** A personal (user-level) Skill of the same name exists. Studio cannot know; the agent's own resolution applies (agent-integrations limitation).
- **EC-13** The project's methodology version has no record contract (today, every project distributed with a frozen methodology until `2.2.0` is frozen and adopted), or its records are unreadable.
  - **Unchanged:** every installed command is offered in the board (FR-028, FR-029).
  - **Absent:** **no Ghost Building stands anywhere**, and no suggestion is shown. Each is said in words.
  - **Still a way to specify:** a new Story can still be specified from the terminal by hand, and a reserved Story from its board.
- **EC-14** The observation is stale or the connection is lost. Actions, the board, its suggestion and availability stay drawn from the last state, with the existing words. A dispatch needs a live connection and a current check of the target, the version status and the destination (FR-018).
- **EC-15** A command creates a Story in a version other than the one whose `stories/` level the user was in (the Skill resolved another). The site appears where the files are; the world follows the disk.
- **EC-16** The text is very long or pasted with many lines. Within the bound it is sent unchanged; above it, it is refused, never truncated.
- **EC-17** The agent is started, then the user closes its cloud while it works. The existing closing confirmation applies. Partial files the agent wrote stay and are drawn as they are.
- **EC-18** Studio is running on this development repository, which is not an initialized project. Every command is unavailable with "not an initialized RDD project" (FR-002), and verification uses synthetic projects.
- **EC-19** Reduced motion, dark night, winter: the action objects, the suggestion and the composer follow the existing look rules.
- **EC-20** The selected conversation's agent is started again by another page, or another page reserves it, between selection and Send. The dispatch is refused as "already being continued" or "still running", and nothing is started.
- **EC-21** The user ends an agent with Ctrl+C or `/exit` (it ends by itself, normally), or closes its terminal while it runs (Studio ends it, forcibly). The list states which, and both can be continued, the forced one with its caveat (FR-013).
- **EC-22** The user's account or the installed agent version does not accept the requested model or effort. The agent says so in its terminal. Studio's sentence still says only "model requested", and Plan's compatibility record states which agent versions the declaration was established for.
- **EC-23** A version is recorded `Released` while its Stories folder is in view. The Ghost Building disappears at the next adoption, with its words. The Stories' boards present their six shortcuts as unavailable, "v1 is recorded Released", with no suggestion (FR-004, FR-029); the commands stay usable in a terminal, and a composer already open is not refused for it.
- **EC-24** A conversation started with one model is continued. Studio passes no model or effort for the continuation. Whatever model the agent then applies is the agent's own behavior; RA-1 observed Claude Code 2.1.346 keeping the conversation's earlier model. The user may change it in the agent (FR-014), and Studio claims nothing about it.
- **EC-25** The user continues a session whose conversation already concerns the Story. The pre-filled path is still offered, and the user may delete it.

- **EC-26** Someone resumes the same conversation by hand in another terminal, outside Studio, while Studio continues it. Studio cannot know; Claude Code documents that both processes then write to one transcript. This is disclosed (NFR-2), and Studio itself never runs one conversation twice.
- **EC-27** The agent cannot find the conversation to resume (its transcript was removed outside Studio). The agent says so in its terminal, and Studio's sentence still says only what it started (FR-020).
- **EC-28** The records change while the board is expanded or a composer from it is open. The board's rows follow the new reading; the open composer is unaffected and its dispatch is not refused for it (FR-018, FR-029).
- **EC-29** The page is hidden during a movement. The movement ends at its end state; the terminal and its output are intact.
- **EC-30** A dispatch from the board is refused. The sheet stays unfolded with the reason; the board stays compact.
- **EC-31** A return whose Sandbox has just completed, before its Tasks start: the rows look like ordinary implementation. Tasks needs the Product Owner's direction (UD-3); nothing is unavailable for it.
- **EC-32** A second press on the veil while the board folds does nothing more.
- **EC-33** A hand-edited hub records Plan `Not Started` with Tasks `Completed` (not a recognizable order). The board offers every installed command with words, and suggests nothing (FR-029).
- **EC-34** The user's real agent is installed on their machine while they run the by-hand scenarios. The scenarios' preconditions put only the fixture on Studio's search path and run the fixture by its absolute path in terminals, whose login shells may restore the user's own path (NFR-6).
## 11. Dependencies

- **Fundamental:**
  - the visual world and the two cities ([product/visual-world.md](../../../../fundamental/product/visual-world.md), [technical/visual-world.md](../../../../fundamental/technical/visual-world.md));
  - terminals, the channel and the capability ([product/studio.md](../../../../fundamental/product/studio.md), [technical/studio.md](../../../../fundamental/technical/studio.md));
  - the agent adapter contract, detection and `rdd agent` ([product/agent-integrations.md](../../../../fundamental/product/agent-integrations.md));
  - the manifest and installed Skills ([methodology/distributed-methodology.md](../../../../fundamental/methodology/distributed-methodology.md), [product/project-initialization.md](../../../../fundamental/product/project-initialization.md));
  - the dependency graph ([technical/workspace-architecture.md](../../../../fundamental/technical/workspace-architecture.md));
  - disclosures ([product/distribution.md](../../../../fundamental/product/distribution.md));
  - tests ([testing/test-infrastructure.md](../../../../fundamental/testing/test-infrastructure.md)).
- **Stories:**
  - `v1/004`: the agent contract; FR-020 is revised by BR-9, and FR-024's compatibility discipline is reused.
  - `v2/004`: terminals; revised by BR-9.
  - `v2/006`: the record contract C1 and the version status, read only through Core's existing reader. It is paused before freezing `2.2.0`, which is why EC-13 applies to frozen projects.
  - `v2/007`: the foundation and its action drawings; amended by FR-031 (BR-9).
  - `v2/009`: the Ongoing city, its recognition and the live changes; revised by BR-9.
- **Code to reuse (public interfaces inspected):**
  - `packages/agents`: `AgentInvocation.commandPrompt`, `refusePrompt`, `describeInvocation`, `detectAgent`, and the `adapters` test seam;
  - Studio's terminal registry and protocol: `create`, the session limit, the capability;
  - the foundation's `ghostBuilding`, `launchpad`, `controlConsole` and `repairWorkshop`;
  - `ongoing.ts`'s recognition, and its reading of stages and statuses;
  - the live changes.
- **Investigations and architectural decisions for Plan (need Product Owner approval there):**
  1. **Delivery into an existing session (FR-017): investigated and decided.** The investigation found no documented safe delivery into a running interactive Claude Code session ([research note](./research-fr-017-session-delivery.md)). The Product Owner approved alternative D on 2026-12-12: continuing an ended conversation by its identity, which this revision specifies. The compatibility check RA-1 is authorized, to run before implementation.
  2. **Model and effort capabilities (FR-014).** Plan establishes which model and reasoning-effort options Claude Code actually supports, and in what form. It extends the adapter contract with a declaration of them (revising `v1/004` FR-020 as BR-9 states). Plan records which are declared and why. Nothing undocumented or unverified is declared.
  3. **Reaching the shared Agents code (BR-5).** Studio today depends only on Core (`studio → core`), and a guard forbids its terminal code from importing `@rdd-toolkit/agents`. Plan proposes either a new dependency `studio → agents` or exposure through Core.
  4. **An agent as a session's process (FR-016).** Starting a session whose root process is the agent extends the terminal registry. Plan proposes the smallest extension. The terminal ends when its agent exits (OQ-7, approved).

  Real-agent checks of 1 and 2 run only on the Product Owner's request, and model-calling ones only on separate authorization (NFR-6).
- **Sandbox: completed.** The Product Owner approved the consolidated case on 2026-12-12 as the visual and behavioral reference ([02b-sandbox-notes.md](./02b-sandbox-notes.md)); revision 4 aligns these requirements with it.
- **Issues cited, none registered:**
  - `Q-006`: no integration can be added to an initialized project (EC-1, EC-18).
  - `Q-013`: terminal output untrusted, Partial verification; unchanged, and the readiness of FR-017 must not depend on output.
  - `Q-007` and `RB-002`: browser verification incomplete; unchanged.
  - `Q-017`: the Sandbox guard failure; unrelated.

  No `Known Behavior` decision applies.

## 12. Open Questions

### Decided by the Product Owner (2026-12-12)

- **OQ-1 (where a command runs): revised.** A new session per command is not mandatory. The composer offers the user an explicit choice:
  - continue a selected existing agent session, safely (FR-013, FR-017; the mechanism is investigated at Plan);
  - or start a new session with a chosen model and reasoning effort, as far as the agent supports them (FR-014, FR-016).

  No model is tied to a stage (BR-11).
- **OQ-2 (Repair Workshop placement): approved.** An unbuilt repair workshop action at Ongoing's root, plus the action on every real repair workshop (FR-007).
- **OQ-3 (`/rdd-specify --story` on the console): approved** (FR-006; on the board since revision 4).
- **OQ-4 (Ghost Building placement): recommendation rejected.** No Ghost Building in `Released` versions. It stands only where the version is recorded `In Development`, and is absent with words for an unreadable or unknown status (FR-005, EC-13, EC-23).
- **OQ-5 (pre-filled identity): approved.** The Story's editable path for Story commands only (FR-010).
- **FR-004: replaced by contextual guidance without enforcement.** The presentation is explored at Plan and Sandbox.

### Decided with the approval of revision 2 (2026-12-12)

- **OQ-6 (which existing sessions can be continued): approved.** Only agent sessions Studio started through its dispatch mechanism (FR-013). Agents started by hand in a shell terminal are not offered.
- **OQ-7 (when a Studio-started agent exits): approved.** The terminal ends when its agent exits, as every terminal whose process ends does today (FR-016).
- **OQ-8 (the suggestion's derivation): approved as specified** in FR-004.

### Decided on plan revision 3 (2026-12-12), applied as revision 4

- **OQ-9 (UD-1, the constitution and guided availability).** `AGENTS.md`, the Development Methodology and the record contracts stay unchanged. The board's disabled Run buttons stay, as **graphical interface guidance, not methodological enforcement**: Studio is a graphical interface that makes the methodology easier to understand and use; its shortcuts compose and send prompts through the existing terminal; disabling one never prohibits the command. No server-side methodology enforcement layer or methodology-based dispatch refusal; the approved technical validation, security checks and fresh target validation stay; manual terminal use is unrestricted (FR-018, FR-029, BR-1, BR-12).
- **OQ-10 (UD-2):** Specify `Awaiting Approval`: unavailable in the board.
- **OQ-11 (UD-3):** Tasks after implementation has begun, outside a recognizable round: available, needing the Product Owner's direction.
- **OQ-12 (UD-4):** Implement after `Completed`: available where the methodology's gates hold.
- **OQ-13 (UD-5):** a reconciled Story: all six shortcuts unavailable.
- **OQ-14 (UD-6):** Sandbox after `Skipped`: available.
- **OQ-15 (UD-7):** the approved slim terminal cloud, for every terminal cloud (FR-031).
- **OQ-16 (UD-8):** the approved planet placement, grass-covered ground and rooted trees, in this Story (FR-031).

No open question remains.
