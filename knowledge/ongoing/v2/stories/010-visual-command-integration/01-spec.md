# 010-visual-command-integration — Specification

- **Story:** `knowledge/ongoing/v2/stories/010-visual-command-integration/`
- **Revision:** 3 (2026-12-12), **approved by the Product Owner on 2026-12-12**.
  - **Revision 3** applies the Product Owner's approval of plan decision PD-1, alternative D. Claude Code documents no safe way to deliver into a running interactive session ([research note](./research-fr-017-session-delivery.md)). So "continue an existing session" now means **continuing the conversation of an ended Studio-started agent in a new terminal**. The Product Owner's clarifications of the same day are also applied:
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
| **Story Control Console** (the existing control console of a Story hub), extended with command controls | a Story's level | `rdd-specify` (registered-Story form), `rdd-plan`, `rdd-sandbox`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile` |
| **Repair Workshop** action | an unbuilt repair workshop at Ongoing's root, and every real repair workshop | `rdd-fix` |
| **Launchpad** (the existing empty launch platform with a plus) | Ongoing's root level | `rdd-register-version` |

The user writes the command's text in one shared **command composer** and chooses where it runs. The command can either **continue the conversation of an agent session Studio started and that has ended** (in a new terminal) or **start a new agent session**, with the model and reasoning effort the user picks, as far as the agent supports them. The user then confirms deliberately and **continues the conversation directly in that terminal**. The console **suggests** the Story's current or next command from its records, without restricting any other. What the agent actually changes on disk reaches the world only through the existing observation, recorded states and live animations.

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
5. Guide the user toward the relevant current or next command from recorded context, keeping every other available command just as reachable, and enforce nothing.
6. Stay truthful: Studio reports only that it started or sent a command, never that the command succeeded, and the world changes only when the disk does.
7. Reuse what exists: the approved objects, the terminal clouds and their sessions, the authenticated channel, the agent adapter, the observation and the live changes. Add no separate command-execution infrastructure.

## 4. Scope & Out of Scope

### In scope

- The four controls above, as **action objects or controls** in the Ongoing city, using the approved drawings (`ghostBuilding`, `launchpad`, `controlConsole`, `repairWorkshop`) and the approved visual language.
- One **command composer** shared by every control. It holds the text, the destination choice, the model and effort choices, a preview and the deliberate confirmation.
- One **dispatch** with two destinations:
  - Start the project's recorded agent in a **new terminal cloud** of the existing terminal capability.
  - Or **continue the conversation** of an ended agent session that Studio started, in a new terminal cloud (FR-017).
- **Model and reasoning-effort selection** for a new session, limited to what the agent integration's adapter declares it supports (FR-014).
- **Discovery** of command availability and of the invocation form from the project's installed methodology and recorded agent integration.
- **Contextual guidance** on a Story's console, derived from its recorded stages, without enforcement (FR-004).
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
- **Workflow enforcement** of any kind: gating, blocking, warning before, or requiring confirmation of a command because of recorded state.
- Any model or effort that Studio chooses or recommends.
  - No model, effort or destination is assigned to a methodology command or stage.
  - The user's choices are not persisted.
  - No agent argument is passed beyond those the adapter declares for model and effort.
- Adding agents or agent integrations, and model or effort options for the CLI's `rdd agent` (unchanged). Issue `Q-006` is untouched: an initialized project without an integration still cannot obtain one.
- Any new object metaphor, hose, pipe, gauge or obsolete concept; any change to the Fundamental city.
- Persisting drafts, command history or preferences.

## 5. User Stories

- **US-1.** As a developer looking at the Stories folder of a version in development, I press the Ghost Building, describe the feature I want and confirm. My agent starts specifying a new Story, and I continue the conversation in its terminal. When the Story folder is written, its construction site rises in the world.
- **US-2.** As a developer standing at a Story, I start Specify, Plan, Sandbox, Tasks, Implement or Reconcile for **this** Story from its console without typing its identity. I add any extra instructions and answer the agent's questions in the terminal.
- **US-3.** As a developer who found a defect, I describe it at the Repair Workshop and the agent starts `/rdd-fix` with my description.
- **US-4.** As a developer at Ongoing's root, I press the Launchpad and write which version to register (and its base). The agent starts `/rdd-register-version`, and the new version's headquarters appears when its folder exists.
- **US-5.** As a developer, I can never send a command by accident, never have my words run as a shell command, and never have Studio deliver into an agent that is busy or asking me something.
- **US-6.** As a developer whose project lacks a command, an agent integration or an available agent, I am told plainly why a control cannot be used, and nothing starts.
- **US-7.** As a developer using the keyboard or a screen reader, I reach every control and the composer and understand what each will do.
- **US-8.** As a developer, I choose for each command whether to continue the agent session I am already working in or start a fresh one. For a fresh one I choose its model and reasoning effort: for example Specify with one model, Plan with a stronger one, and Tasks in a fresh session with the first model again. Studio never makes that choice for me.
- **US-9.** As a developer at a Story's console, I can see which command the Story's records make relevant now and why. I can still start any other available command just as easily, and the agent and the methodology decide whether it may proceed.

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
- **FR-004 (contextual guidance without enforcement).** On a recognized Story's console, Studio **suggests** the command that the Story's recorded stages make relevant now. The suggestion is visual and states its reason in words drawn from the records, for example "Suggested: Plan. Specify is recorded Completed and Plan Not Started."
  - **Inputs.** The only inputs are the Story's six stage rows as read under the record contract (C1), and whether the Story's version is recorded `In Development`. These are read by the reading that already draws the console's lamps and the version's rocket.
  - **Derivation.** Take the first stage, in the contract's row order, that is not recorded `Completed` or `Skipped`:
    - If it is recorded `In Progress` or `Not Started`, its command is suggested. Specify's command is `rdd-specify` in its registered-Story form.
    - If that stage is Sandbox and it is `Not Started`, Tasks is suggested as well, because the record contract allows Sandbox to be `Skipped`.
    - If it is recorded `Awaiting Approval`, **no command is suggested**. The words say that the stage awaits the Product Owner's approval, which is given in the agent conversation.
    - If every stage is `Completed` or `Skipped`, nothing is suggested.
  - **Neutral, never guessed.** There is no suggestion, and the words say why ("No suggestion: the Story's stages cannot be read"), in each of these cases:
    - any row is "no information";
    - a later stage is recorded as more advanced than an earlier one that is unfinished;
    - the version is not recorded `In Development`;
    - the entry is the Story 000 cargo terminal.
  - **Not enforcement.** A suggestion never disables, hides, removes, reorders, delays or blocks any command. It never asks for an extra confirmation, warns against another command or adds a step. The commands keep their fixed order (FR-006), and every available command stays reachable with the same actions as the suggested one.
  - **Never a choice of where or how.** A suggestion never proposes a model, an effort or a destination.
  - **Not a statement of eligibility.** Whether a command may proceed is decided by the installed methodology, in the agent's session, where the user sees and answers it.
  - **Presentation.** The visual presentation is explored at Plan and, if needed, Sandbox, within the approved language (FR-024). It is never conveyed by color alone.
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
- **FR-006 (Story Control Console).** For every recognized Story (a construction site, not the Story 000 cargo terminal), the Story's **control console** offers **command controls**, in this fixed lifecycle order:
  - `rdd-specify`, in its registered-Story form;
  - `rdd-plan`;
  - `rdd-sandbox`;
  - `rdd-tasks`;
  - `rdd-implement`;
  - `rdd-reconcile`.

  Each command is available or unavailable by FR-002. Each opens the composer for that command and that Story, and may carry the suggestion of FR-004. The console's existing behavior is kept:
  - Opening the hub document from the console keeps working exactly as today.
  - The console's lamps keep showing the recorded stages.
  - Where the console stands in the world is unchanged.

  How its controls are presented (on the object, in its focused-entry chip or in the composer) is decided at Plan and Sandbox within the approved language.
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
  - **After a dispatch.** After a successful dispatch the composer closes. A refused dispatch keeps the composer open with the text and choices intact, and the reason.
- **FR-012 (text rules).** The text is taken byte-exact as the user wrote it: no trimming, rewriting, escaping or stripping.
  - **Refused visibly, never altered** when it:
    - exceeds a bound fixed at Plan;
    - is not valid text;
    - holds a control character other than line feed and tab (or another set fixed at Plan).
  - **Empty text.** For the Ghost Building, the Repair Workshop and the Launchpad, an empty or blank text is refused ("Describe … first"), because each opens a prompt for the user's own input. For a console command, an empty text is allowed.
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
  - the page holds no terminal capability, is disconnected or Studio is stopping;
  - the command is no longer available (FR-002);
  - the target is no longer observed (the Story or `stories/` folder is gone, or Ongoing is not drawn);
  - for the Ghost Building, the version's status re-read from disk at dispatch is not `In Development`, or cannot be read (FR-005);
  - the adapter refuses the prompt;
  - the text breaks FR-012;
  - a model or effort choice is no longer declared;
  - the selected conversation is unknown to this instance, is still running, or is reserved by another dispatch (FR-017);
  - the agent is **not available** by the same detection as `rdd agent` ("Claude Code is not available: not found on the search path").

  Racing dispatches never exceed the session limit.
- **FR-019 (continue in the terminal).** After a dispatch, **the keyboard focus moves into the terminal** in the page that dispatched it:
  - **New session.** Its cloud appears as every new cloud does (grown from the placeholder, in front).
  - **Continued conversation.** Its new cloud appears in the same way. The ended terminal it continues is left as it is.

  The user then continues the conversation directly: they read the agent, answer its questions and permission prompts themselves, and interrupt or close it as in any terminal. The cloud may state, as Studio's own fact, which command it was started with ("Started with /rdd-plan"). It states nothing derived from output.
- **FR-020 (truthful outcome).** Studio reports **only what it did**:
  - "Started Claude Code with /rdd-plan in Terminal 5 (model requested: <choice>, effort requested: <choice>)";
  - "Continued Terminal 3's conversation in Terminal 6 with /rdd-tasks";
  - or the refusal.

  It never says, shows or implies that a command succeeded, failed, finished, is working or is waiting, or that the agent uses the model requested. It infers nothing from the agent's output, from the terminal staying open, or from the agent's exit status. When the agent ends, its cloud says that the terminal ended and how, exactly as for any terminal, and nothing more.

### Reflection of real changes

- **FR-021 (the disk is the only outcome).** What a command achieves reaches the world **only** through the existing observation and record reading:
  - a Story folder written by `/rdd-specify` makes its construction site appear by the existing live change;
  - a hub's stage edited by `/rdd-plan` changes its lamps, floors and the console's suggestion;
  - a version folder registered by `/rdd-register-version` makes its headquarters (and, with readable records, its rocket and its Ghost Building) appear;
  - a `fixes/` folder makes its repair workshop appear.

  The existing rules of adoption at rest, continuity of the user's place, neutral "no information" and staleness apply unchanged.
- **FR-022 (no fabrication).** For a dispatched command:
  - No pending, provisional, skeleton, optimistic or remembered object is ever drawn.
  - No object, state, count, suggestion or word is changed because a command was sent.
  - An action object keeps its look (FR-009).
  - An object made by a command that is later removed from disk disappears like any entry.

### Access and presentation

- **FR-023 (keyboard and assistive technology).** Every action object and every console command control is a native control reachable by keyboard, and named in words with its command, its state and any suggestion: "Plan this Story: starts /rdd-plan; suggested: Specify is recorded Completed", or "unavailable: /rdd-sandbox is not installed in this project". The action objects are entries of the existing entries' list, in their place in the order. In the composer:
  - It is labelled.
  - Its fields and controls are named, the destination, model and effort included.
  - Its refusals and its started or sent sentence are announced politely.
  - Focus moves into it when it opens, and returns to the control that opened it when it is cancelled.
  - It never traps the user's focus away from the rest of the page beyond the existing window rules.
- **FR-024 (visual language).** These elements use the approved drawings and the approved floating-window, chip and caption language:
  - the four controls;
  - the console's command controls and their suggestion;
  - the composer and its choices;
  - the unbuilt repair workshop.

  Reduced motion, light and dark, the seasons and the contrast rules hold for everything new. Every new visual element is reviewed before implementation. No hose, pipe, gauge or obsolete concept is drawn, and the existing guard against them is kept and extended to this Story's objects.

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
- **FR-028 (records stay optional for commands).** Command availability, destinations and model and effort choices never depend on any record being readable. A Story whose stages are "no information", a version whose status cannot be read, and a project with no record contract offer exactly the same commands. Only two things use records, and when records are unavailable they become absent or neutral with words, never guessed:
  - the Ghost Building's placement (FR-005);
  - the console's suggestion (FR-004).

## 7. Business Rules

- **BR-1 (methodology authority).** The installed methodology defines what each command does, which inputs it accepts, its gates and its approvals. Studio duplicates none of it (`AGENTS.md` §6). Studio's only methodology facts are:
  - this Story's fixed control-to-command set and the registered-Story form of Specify;
  - the availability of FR-002;
  - the adapter's invocation form;
  - the record contract's stage order and states, read for the suggestion (FR-004);
  - the placement rule of FR-005.

  A suggestion is guidance and the Ghost Building's placement is a drawing rule. Neither is an eligibility decision, and neither prevents a command the methodology may accept.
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
  - **Story `v1/004`:** FR-020's "never passes a flag that … selects a model", and the adapter contract's corresponding "never a … model … flag". These now allow, for Studio's sessions only, adapter-declared model and effort arguments chosen by the user, and adapter-declared conversation-identity and resume arguments. The CLI's `rdd agent` is unchanged.

  Everything else in those Stories stands. Reconcile records the revised boundaries in Fundamental.
- **BR-10 (the roadmap is not a source).** No requirement or design here is taken from `RDD-TOOLKIT-ROADMAP.md`.
- **BR-11 (the user controls where and how).** These are always the user's explicit choice:
  - the destination;
  - the model;
  - the reasoning effort.

  No model, effort or destination is assigned to, defaulted for or suggested for any methodology command or stage. None is remembered beyond the page's lifetime, and Studio never substitutes one for another.
- **BR-12 (guidance is not enforcement).** No recorded state ever makes an available command harder to reach, slower, hidden, refused or accompanied by a warning. The suggestion and its words are the only visible effects of recorded context on the console.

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
- **NFR-4 (responsiveness).** Opening the composer and presenting availability, eligibility and suggestions never block the world. The started, continued or refused sentence appears without a reload. Plan fixes measured bounds for the time from Send to the terminal's appearance, for a new and a continued conversation, with fixture agents. No guarantee is claimed for a real agent.
- **NFR-5 (accessibility and motion).** As FR-023 and FR-024. Under reduced motion, every new movement reaches its end in one step.
- **NFR-6 (proportionate verification).** Automated verification uses fixture agent executables and the Agents test seam on synthetic projects (`TEST_METHODOLOGY.md`). This includes test adapters that declare model, effort and conversation-identity arguments.
  - **No real agent, model call or real login** is used unless the Product Owner requests a dedicated real-world check. A check that calls a model needs separate authorization, as in Story `v1/004` FR-024.
  - Compatibility of the model, effort, conversation-identity and resume arguments with the real agent is established at Plan, by documentation, inspection and the authorized real-agent check RA-1. It is not claimed from fixtures.
  - By-hand scenarios on a synthetic project are planned at Plan.
  - The page's size is measured and reported.
- **NFR-7 (maintainability, proportionality).** One composer and one dispatch. There is no separate execution service, queue, daemon or background agent manager. Continuing a conversation reuses the same start path as a new session: the agent's own resume argument, the existing channel and the terminal registry. There are no channels, MCP bridges or background-session supervisors. Plan proposes the smallest approach, and adds no new dependency without approval.

**Affected data.**
- User-authored prompt text, which may be sensitive (FR-026, NFR-2).
- The user's model and effort choices.
- The project's manifest and installed Skill files, read for availability only.
- Story and version identities (paths), and the recorded stages and statuses, read for the suggestion and the Ghost Building's placement.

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
- **AC-004 (FR-004, BR-12).** Stage fixtures:

  | Recorded stages | Suggestion and words |
  |---|---|
  | Specify `Not Started` or `In Progress` | `rdd-specify --story` |
  | Specify `Awaiting Approval` | none; words "awaits approval" |
  | Specify `Completed`, Plan `Not Started` | `rdd-plan` |
  | Plan `Completed`, Sandbox `Not Started` | `rdd-sandbox` and `rdd-tasks` |
  | Sandbox `Skipped`, Tasks `In Progress` | `rdd-tasks` |
  | all `Completed` or `Skipped` | none |
  | any row "no information" | none; words |
  | a later stage advanced beyond an earlier unfinished one | none; words |
  | version `Released` or unreadable | none; words |
  | Story 000 | none; words |

  In every case:
  - The set, order and availability of the console's commands are identical, and every available command is activated with the same actions.
  - No suggestion names a model, an effort or a destination.
  - The suggestion's words appear in the accessible name.
- **AC-005 (FR-005).**
  - **Stands:** a recognized `stories/` level of a version recorded `In Development` shows a "New Story" ghost building at the end of the level, which opens the composer for `rdd-specify`.
  - **Absent, with the stated words,** for a version recorded `Released`, recorded with another word, unrecorded, unreadable, not in the contracted form, without a record contract, or not read yet.
  - **Absent** where `stories/` is a file, a link or another case.
  - **Live change.** A status change from `In Development` to `Released` removes it at the next adoption.
  - **Re-check at dispatch.** A dispatch from a composer opened before that change is refused.
- **AC-006 (FR-006).** A recognized Story's console offers the six commands in the fixed order. The Specify command's text is pre-filled with `--story <path>`, and the others with the Story's path. Opening the hub document from the console still works. The Story 000 cargo terminal offers none.
- **AC-007 (FR-007).** The unbuilt repair workshop at Ongoing's root and every real repair workshop each open the composer for `rdd-fix`. The unbuilt workshop is drawn in the translucent action idiom, distinct from a real one. No real repair workshop is drawn for a `fixes/` folder that does not exist.
- **AC-008 (FR-008).** At Ongoing's root, a "New Version" launchpad stands after the versions and opens the composer for `rdd-register-version`. It stands nowhere else.
- **AC-009 (FR-009).** Action objects:
  - appear in the entries' list named as actions;
  - cannot be entered or opened;
  - add nothing to any volume, count or breadcrumb;
  - are absent when their level is not drawn;
  - have a drawing identical before, during and after a dispatch (static render comparison).
- **AC-010 (FR-010).** The composer shows the command, the agent, the destination, the model and effort choices for a new session, the target, the editable pre-filled text, the exact composed text, Send and Cancel. Editing the text changes the preview to the adapter's composition of the current text, and Send is disabled until it does. The text sent equals the preview shown. A guard asserts that the page holds no copy of the adapter's composition. The Ghost Building, Repair Workshop and Launchpad pre-fill nothing.
- **AC-011 (FR-011).**
  - **No dispatch** is sent over all input paths: Enter, Shift+Enter, Escape, Cancel, close, changing the destination, model or effort, navigation, reload, disconnection, a hidden page.
  - **Only Send** dispatches, and a rapid double activation of Send yields exactly one dispatch.
  - **A refused dispatch** keeps the text and choices.
  - **No fallback.** A refused continuation never starts a new session, and a refused new-session dispatch never continues a conversation.
- **AC-012 (FR-012).**
  - Texts over the bound, invalid text and disallowed control characters are refused, with a visible reason and the text unchanged.
  - A blank text is refused for the Ghost Building, the Repair Workshop and the Launchpad, and accepted for console commands.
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
- **AC-019 (FR-019, FR-027).**
  - **Focus.** After any dispatch the new cloud is in front, with focus in its terminal, in the dispatching page only.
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
  - Every action and command control is a native button with the stated name, including the suggestion, reachable by keyboard in the entries' list or the focused chip.
  - The composer's fields and controls are named (the destination, model and effort included), and its sentences are in a polite live region.
  - Focus enters the composer on opening and returns on cancel.
  - Reduced motion stills every new movement.
- **AC-024 (FR-024).**
  - **Static renders** are produced of every new or extended object (the suggestion included), in light and dark, in every season and in each state.
  - **Contrast assertions** cover the new text and controls.
  - **The guard** against hoses, pipes, gauges and unapproved objects passes, and covers this Story's files.
  - **Review.** The new visual elements were reviewed by the Product Owner before implementation (Sandbox or plan review, as Plan decides).
- **AC-025 (FR-025, BR-9).** The Story `v2/004` send-path test is updated. The only page-to-session data remains keyboard, paste and emulator replies, plus the two specified initial-prompt paths (FR-016, FR-017). No running session receives a command. No new code reads terminal output, and the terminal code holds no list of programs.
- **AC-026 (FR-026, NFR-2).** A sentinel text and sentinel choices dispatched in tests are found in no file of the project, no Studio output or error, no browser storage and no test report. The updated disclosure text is asserted where the existing one is.
- **AC-027 (FR-028).** On fixtures without readable records, or without a record contract, the commands, their availability, the destinations and the model and effort choices are identical to those of a fixture with records. The Ghost Building is absent and the suggestion is neutral, each with its words.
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
  - No test uses a real agent, model call or real login.
  - The page's size is reported.
  - No new service, queue or daemon process exists.

## 10. Edge Cases

- **EC-1** The project records an integration, but the agent is not installed, not on `PATH`, or its version query fails. A new-session dispatch is refused with the detection's reason (FR-018). The controls stay available by FR-002, because installation is not checked in advance.
- **EC-2** The agent starts but is not logged in, asks to trust the folder, or exits at once. The user sees and answers it in the terminal, or the cloud says it ended and how. Studio says nothing more (FR-020).
- **EC-3** The agent asks a permission question while the user is elsewhere in the world. Nothing in Studio indicates it (Story `v2/004` FR-021 unchanged), and the terminal is where the conversation is. Studio sends it nothing. Continuing its conversation is refused while it runs (FR-017).
- **EC-4** A Story is deleted or renamed while its composer is open. The dispatch is refused as "no longer there" (FR-018); a rename is a different target.
- **EC-5** Several Stories or versions share a name in different versions. The pre-filled path identifies the exact one.
- **EC-6** A project records more than one integration (possible only with test adapters today). The composer asks which agent to use, and Studio never chooses silently. The conversations listed are those of the chosen agent.
- **EC-7** The user has unsaved edits in the document window of a Story's hub and dispatches a command that edits the hub. Studio saves nothing automatically. The existing conflict rules of the document workspace apply when the agent's change lands.
- **EC-8** Sixteen terminals are open. A new-session dispatch is refused with the limit sentence, and the composer keeps the text. A continuation also starts a terminal, so it is refused at the limit as well.
- **EC-9** The connection drops between Send and the answer. The page does not resend. On reconnection a started terminal is simply listed like any other, and the composer says the outcome is not known instead of guessing.
- **EC-10** The page reloads while the composer is open. The draft and choices are lost (FR-026), and nothing was sent.
- **EC-11** A Skill exists on disk but the manifest does not list it, or the manifest lists it but the file is missing, a link or a folder. The command is unavailable (FR-002).
- **EC-12** A personal (user-level) Skill of the same name exists. Studio cannot know; the agent's own resolution applies (agent-integrations limitation).
- **EC-13** The project's methodology version has no record contract (today, every project distributed with a frozen methodology until `2.2.0` is frozen and adopted), or its records are unreadable.
  - **Unchanged:** every console command is offered as usual (FR-028).
  - **Absent:** **no Ghost Building stands anywhere**, and no suggestion is shown. Each is said in words.
  - **Still a way to specify:** a new Story can still be specified from the terminal by hand, and a reserved Story from its console.
- **EC-14** The observation is stale or the connection is lost. Actions, console and suggestion stay drawn from the last state, with the existing words. A dispatch needs a live connection and a current check of the target, the version status and the destination (FR-018).
- **EC-15** A command creates a Story in a version other than the one whose `stories/` level the user was in (the Skill resolved another). The site appears where the files are; the world follows the disk.
- **EC-16** The text is very long or pasted with many lines. Within the bound it is sent unchanged; above it, it is refused, never truncated.
- **EC-17** The agent is started, then the user closes its cloud while it works. The existing closing confirmation applies. Partial files the agent wrote stay and are drawn as they are.
- **EC-18** Studio is running on this development repository, which is not an initialized project. Every command is unavailable with "not an initialized RDD project" (FR-002), and verification uses synthetic projects.
- **EC-19** Reduced motion, dark night, winter: the action objects, the suggestion and the composer follow the existing look rules.
- **EC-20** The selected conversation's agent is started again by another page, or another page reserves it, between selection and Send. The dispatch is refused as "already being continued" or "still running", and nothing is started.
- **EC-21** The user ends an agent with Ctrl+C or `/exit` (it ends by itself, normally), or closes its terminal while it runs (Studio ends it, forcibly). The list states which, and both can be continued, the forced one with its caveat (FR-013).
- **EC-22** The user's account or the installed agent version does not accept the requested model or effort. The agent says so in its terminal. Studio's sentence still says only "model requested", and Plan's compatibility record states which agent versions the declaration was established for.
- **EC-23** A version is recorded `Released` while its Stories folder is in view. The Ghost Building disappears at the next adoption, with its words. The Stories' consoles still offer every available command, with no suggestion (FR-004, FR-028).
- **EC-24** A conversation started with one model is continued. Studio passes no model or effort for the continuation. Whatever model the agent then applies is the agent's own behavior; RA-1 observed Claude Code 2.1.346 keeping the conversation's earlier model. The user may change it in the agent (FR-014), and Studio claims nothing about it.
- **EC-25** The user continues a session whose conversation already concerns the Story. The pre-filled path is still offered, and the user may delete it.

- **EC-26** Someone resumes the same conversation by hand in another terminal, outside Studio, while Studio continues it. Studio cannot know; Claude Code documents that both processes then write to one transcript. This is disclosed (NFR-2), and Studio itself never runs one conversation twice.
- **EC-27** The agent cannot find the conversation to resume (its transcript was removed outside Studio). The agent says so in its terminal, and Studio's sentence still says only what it started (FR-020).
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
  - `v2/007`: the foundation and its action drawings.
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
- **A Sandbox stage is expected** for the new visual elements (FR-024): the console's command controls and suggestion, the composer with its destination, model and effort choices, and the unbuilt repair workshop. The Product Owner may decide otherwise at Plan.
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
- **OQ-3 (`/rdd-specify --story` on the console): approved** (FR-006).
- **OQ-4 (Ghost Building placement): recommendation rejected.** No Ghost Building in `Released` versions. It stands only where the version is recorded `In Development`, and is absent with words for an unreadable or unknown status (FR-005, EC-13, EC-23).
- **OQ-5 (pre-filled identity): approved.** The Story's editable path for Story commands only (FR-010).
- **FR-004: replaced by contextual guidance without enforcement.** The presentation is explored at Plan and Sandbox.

### Decided with the approval of revision 2 (2026-12-12)

- **OQ-6 (which existing sessions can be continued): approved.** Only agent sessions Studio started through its dispatch mechanism (FR-013). Agents started by hand in a shell terminal are not offered.
- **OQ-7 (when a Studio-started agent exits): approved.** The terminal ends when its agent exits, as every terminal whose process ends does today (FR-016).
- **OQ-8 (the suggestion's derivation): approved as specified** in FR-004.

No open question remains.
