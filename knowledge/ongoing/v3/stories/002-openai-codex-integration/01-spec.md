# 002-openai-codex-integration — Specification

Status of this document: **Revision 4** (2026-12-15), **approved by the Product Owner**. Revision 3 received final approval of Specify. Revision 4 contains only the targeted amendments the Product Owner directed when reviewing the Plan (D8 to D11, §13): the model selection strategy, the continuation limitation, and the verification of Skill selection and of use without Git.

## 1. Overview

OpenAI Codex becomes the second supported AI agent of RDD Toolkit, beside Claude Code. A developer can initialize a project for Codex, add Codex to an existing RDD project, and run the RDD methodology with Codex from the CLI and from Studio. One project can hold both integrations.

External facts about Codex come from OpenAI's documentation and are recorded, with sources and gaps, in [01-research-codex.md](./01-research-codex.md). None has been verified against a running Codex yet. Automated tests can prove what the Toolkit does; that Codex actually executes the methodology is established only by the real-agent checks of this specification.

## 2. Problem Statement

The Toolkit ships exactly one agent adapter. Concretely, today:

- A developer who works in Codex can run `rdd init`, but gets no Skills: the only integration installs them under `.claude/skills/`, where Codex does not look.
- A team that initialized with Claude Code cannot add Codex later. `rdd init --agent` is refused on an initialized project, `rdd update` installs only recorded integrations, and `rdd adopt` writes no files (Issue [Q-006](../../ISSUES.md)).
- Studio resolves **one** adapter per project: the first recorded integration that has a registered adapter. Registering a Codex adapter alone would leave Codex unreachable from Studio in a project that also has Claude Code.
- Studio's continuation of a conversation assumes the caller can choose the session id, and its effort selection assumes a dedicated CLI flag. Codex documents neither.

## 3. Goals

1. A Codex user can do with RDD what a Claude Code user can do, except where Codex itself does not support it, and every such exception is visible to the user.
2. Claude Code users notice nothing, unless they add Codex.
3. What differs between agents is declared by each agent's adapter. CLI, Core and Studio do not learn agent names, so that a later integration is an adapter and its verification.
4. The methodology is shown to work, not only to install: a real Codex completes a Story, and a Story can pass between Claude Code and Codex through the project's files alone.

## 4. Scope & Out of Scope

### In scope

- A shipped integration with id `codex`.
- `rdd init`, `rdd adopt`, `rdd update`, `rdd validate`, `rdd agents` and `rdd agent` for that integration.
- Adding a supported integration to an initialized project, and completing one that is recorded in part.
- Studio: agent choice, availability, the nine existing methodology commands, new sessions, model and effort selection, additional instructions, and, for Codex, no Studio-managed continuation (FR-019).
- The distributed package and its user-facing statements.
- Two deliberately small real-agent smoke tests: the standard Story lifecycle with Codex (FR-022) and a Story handed between Claude Code and Codex (FR-023).

### Out of scope

- Google Gemini or any third agent. Only the extensibility constraints of NFR-005 are stated.
- The Codex desktop app, IDE extension and cloud tasks; `codex exec` and `codex app-server`.
- Installing, updating, signing in to or configuring Codex.
- Removing an integration from a project.
- New methodology commands or new Studio controls beyond what agent choice needs.
- Any change to methodology `2.2.0` (D4).
- A dedicated mechanism for transferring context between agents, including conversation history or generated handoff summaries (D6).
- The bootstrap procedure for a project that is not yet an RDD project (`docs/preparing-an-existing-project.md`, which names Claude Code) and real-agent acceptance of `rdd-migrate`. Both belong to Story [v3/001](../001-existing-project-migration/001-existing-project-migration.md). The `rdd-migrate` Skill is installed for Codex with the others, and no claim is made that it has been accepted on Codex.
- Linux or Windows verification against a real Codex; public publication.

## 5. User Stories

- **US-1.** As a developer who uses Codex, I run `rdd init --agent codex` in a new folder and can start my first Story in Codex.
- **US-2.** As a developer whose project already runs RDD with Claude Code, I add Codex with one command, and nothing about my Claude Code setup changes.
- **US-3.** As a developer with both agents, I plan a Story with Claude Code and implement it with Codex from the same Studio page, choosing the agent each time I send a command.
- **US-4.** As a Studio user, I pick a model and a reasoning effort for a Codex session, or leave both to Codex, and add my own instructions to the command.
- **US-5.** As a developer whose Codex is missing or broken, I am told that it cannot be started and why, and the rest of the Toolkit keeps working.
- **US-6.** As a developer who changes agents in the middle of a Story, I invoke the next stage in the other agent and it works from what the project records, without my retelling what happened.

## 6. Functional Requirements

### Integration and installation

- **FR-001 Registration.** The shipped registry holds exactly two integrations, `claude-code` and `codex` (display name `OpenAI Codex`, executable `codex`). Every place that lists or validates supported integration ids includes `codex`.
- **FR-002 Installed files.** The `codex` integration installs every distributed resource of kind `skill` at `.agents/skills/<name>/SKILL.md`, byte-identical to the distributed Skill, and records each in the manifest under `codex`. The set follows the methodology manifest, never a list of names in code. It installs nothing else: no `CLAUDE.md`, no pointer file, nothing under `.codex/`.
- **FR-003 Governing documents.** A project with the Codex integration has the same four governing documents as any RDD project. `AGENTS.md` reaches Codex through Codex's own discovery; the other three are present for the agent and the Skills to read. The Toolkit claims nothing about what Codex loads into a model's context beyond what has been verified.
- **FR-004 New project.** `rdd init --agent codex` and `rdd init --agent claude-code,codex` initialize a project with the selected integrations under the existing rules of `rdd init`: preview, whole-run refusal on conflict, first-version registration in a new empty project, output and exit codes. Installation neither needs nor runs Codex.
- **FR-005 Add or complete an integration in an initialized project.** `rdd init --agent <ids>` in a project with a valid manifest at the bundled methodology version brings each selected integration to its installed state. This is one generic operation for every registered integration, and adding `codex` to a Claude Code project and adding `claude-code` to a Codex project are the same operation. For each selected integration, and for each file its adapter contributes:
  - a file that the integration does not record and that is absent is created and recorded;
  - a file that the integration does not record and that exists with byte-identical expected content is preserved as it is and recorded;
  - a file that the integration already records is not created, written or re-recorded (FR-006).

  This covers an integration that is not recorded, one recorded with no resources and one recorded with some of its resources. An integration whose files are all recorded, present and valid is a no-op. The operation changes only those files and the selected integrations' manifest records. It never updates the methodology or the recorded methodology version, modifies Knowledge, overwrites an existing file, touches core resources, alters another integration's files or record, or registers a version. It is deterministic and idempotent. `--dry-run` previews it and writes nothing. (D1, R3-1; addresses [Q-006](../../ISSUES.md).)
- **FR-006 Refusals, and the boundary with repair.** The whole operation is refused before anything is written, for every selected integration together, when: a path the integration would create or record holds different content, a link, a non-file or a case-only variant; a path is unsafe or is recorded for the core or for another integration; the manifest is invalid, or its record for a selected integration does not agree with what the adapter contributes; the project's recorded methodology version is earlier than the bundled one (the message points to `rdd update` first); or it is later. Completion is not repair: a file that the integration already records and that has since been deleted or modified is neither recreated, rewritten nor re-recorded, and the command says so, naming the file, instead of reporting the integration as installed. (R3-1.)
- **FR-007 Adoption.** `rdd adopt --agent codex` examines the Codex integration's files and records the identical ones, under the existing rules of adoption. `rdd adopt --agent` on an initialized project stays refused; its message no longer says that adding an integration is unsupported, and names `rdd init --agent`.
- **FR-008 Update.** `rdd update` plans and applies the Skills of a recorded `codex` integration with the same decision rules, conflicts, preview and confirmation as those of `claude-code`, in one plan when both are recorded. An integration that is not recorded is never installed by an update.
- **FR-009 Validation.** `rdd validate` checks the files of a recorded `codex` integration as it does those of `claude-code`, with the existing finding codes.

### CLI and agent startup

- **FR-010 Detection.** `rdd agents` lists `codex` with the existing states `available`, `not found` and `not usable`, under the existing bounds. A Codex that is on the search path but cannot run is `not usable` and does not affect the line for Claude Code.
- **FR-011 Start.** `rdd agent codex [--prompt <text>]` starts Codex's interactive session in the project root under the existing lifecycle: registration and availability checks, direct terminal attachment, signal behavior and exit codes. The prompt reaches Codex as one argument with unchanged bytes and can never be parsed as an option or a Codex subcommand; a prompt for which that cannot be guaranteed is refused before anything starts.
- **FR-012 Skills are usable.** Every distributed RDD Skill installed for Codex is discovered by Codex as a project Skill, with or without a Git repository, and can be invoked explicitly by name, with text after it. A command selects the project-installed RDD Skill by Codex's path-qualified Skill reference, which OpenAI does not currently document and which the Product Owner approved for this purpose (D12); it never falls back to a plain-name invocation. The Toolkit uses no other undocumented mechanism, modifies no distributed or personal Skill and no agent configuration. The user's additional instructions are never rewritten, escaped or shortened to influence which Skills Codex selects. Where Codex would load a further Skill because of a `$name` mention in those instructions and no supported mechanism prevents it, Studio warns before Send and the limitation is documented. (D8.)

### Studio

- **FR-013 Agents offered.** Studio offers every integration that the manifest records and that has a registered adapter. A command's availability is decided per integration, from that integration's own recorded and present Skill file: a Skill missing for one agent does not disable the command for the other.
- **FR-014 Agent choice.** With one offered integration, the letter looks and behaves as it does today. With two, the letter shows both and the user chooses which one the command goes to. The agent last sent to from this Studio instance is preselected; before the first send, none is, and Send waits for the choice. Studio never switches to another agent by itself, including when the chosen one is unavailable.
- **FR-015 Availability in Studio.** Studio detects Codex when a user action needs it and tells the user if it is not found or not usable, with the reason class; a refused send starts nothing and keeps the letter. **Studio runs no agent executable on a timer, on page load or in the background.**
- **FR-016 Command execution.** All nine existing Studio methodology commands, from the same controls and the Story actions board, can be sent to Codex. The letter's preview shows the exact command in the chosen agent's syntax and is recomposed when the agent changes. Target checks, text rules and terminal handling are those that exist today. The terminal and Studio's words about it name the agent that was started.
- **FR-017 Model, effort and instructions.** For a new Codex session the model is either **the agent's default**, which passes no model-selection argument at all, or a **model id the user types**, passed as a single argument value through Codex's native model-selection option (D9). The Toolkit keeps no catalog of Codex models, discovers none, parses no `codex debug models` output and never falls back to another model. Whether a model is available, and whether it supports the chosen effort, is for Codex to decide. An effort is the agent's default or a value from a closed set that the Codex adapter declares, passed as `-c model_reasoning_effort=<level>` (D2). The arguments for model and effort are constructed only by the adapter. A choice applies to that session only, and the Toolkit modifies no persistent Codex configuration. Additional instructions are the letter's text, sent after the Skill invocation byte for byte, under the existing 16 KiB limit.
- **FR-018 Changing model or effort in a running session.** A running terminal that Studio started with Codex may offer the existing Change control, putting Codex's own command for it at the prompt without submitting it. Its hint states only what has been verified, and in particular does not promise that the choice stays within the session unless that is established. If no safe command is established, the control is not shown for Codex.
- **FR-019 New and continued sessions.** A new Codex session is always offered. **The integration ships without Studio-managed continuation for Codex**: no reliable, supported mechanism for obtaining and associating the exact Codex session id has been established within this Story's architectural and security constraints. This is a statement about what has been established, not that exact continuation is impossible. The letter for Codex says that continuing from Studio is not available and that the conversation can be resumed with Codex's own `codex resume` in a terminal. Studio does not parse terminal output for a session id, does not inspect Codex's private session storage and never resumes by recency. A conversation started with one agent is never offered for the other. (D3, D8.)
- **FR-020 Declared capabilities.** The letter and the terminal controls show a model choice, an effort choice, continuation and the Change control for an agent only when that agent's adapter declares the capability.

### Distribution

- **FR-021 Package and statements.** The self-contained npm package ships the Codex integration. The README and the package's user-facing statements describe how to use it, which parts were verified against a real Codex and on which version, and the known limitations: no Studio-managed continuation, worded as in FR-019; what happens when another enabled Skill has the same name as an RDD Skill; that a `$name` mention in additional instructions can load a further Skill; any observed condition for use without Git; and the two Claude-specific places in methodology `2.2.0` (D4): the `.claude/` path printed for the `rdd-migrate` Skill, and commands written as `/rdd-plan` where a Codex user types `$rdd-plan`. They make no claim that the migration path has been functionally verified with Codex (R3-3).

### Methodology execution

- **FR-022 Story lifecycle with Codex.** With the Codex integration, Codex can carry a Story through the standard lifecycle (Specify, Plan, Tasks, Implement, Reconcile) by running the installed Skills of methodology `2.2.0`, keeping that methodology's approval gates, required artifacts, verification obligations and stage boundaries. Fundamental Knowledge stays unchanged until the authorized Reconcile, and Reconcile produces the Knowledge updates and the Story closure. This requirement adds no methodology rule and no enforcement by the Toolkit. (D5.)
- **FR-023 Cross-agent handoff.** In a project with both integrations, a Story can pass between the agents: Claude Code performs Specify, Plan and Tasks, a fresh Codex session performs Implement with its verification, and a fresh Claude Code session performs Reconcile. Each relies only on repository-resident Knowledge and Story artifacts, the normal RDD command invocation and the required Product Owner approvals. No conversation history is transferred, no summary of earlier work is supplied, and no cross-agent context mechanism is introduced. (D6.)

## 7. Business Rules

- **BR-01.** Selection is explicit. Detecting Codex on a machine never installs, records or selects its integration.
- **BR-02.** An integration's files belong to that integration. Installing, adding or updating one never creates, changes or removes the files or manifest records of another.
- **BR-03.** Existing content under `.agents/` or `.agents/skills/` that the integration does not plan (the user's own skills, for example) is never read or touched. Existing content at a planned path is never overwritten outside the confirmed rules of `rdd update`.
- **BR-04.** The methodology stays the authority. The same Skill bytes of methodology `2.2.0` go to both agents; neither the adapter, the CLI nor Studio rewrites, translates or interprets them, or decides anything about stages or approvals. A functional incompatibility found in `2.2.0` is reported to the Product Owner before any methodology change is proposed or made (D4).
- **BR-05.** A capability of Codex that is not supported or not verified is shown as unavailable. It is not emulated.
- **BR-06.** The manifest record decides between completing and repairing. A path with no record for the integration can be completed. A path the integration already records is never written by `rdd init --agent`, whatever has happened to the file since.

## 8. Non-Functional Requirements

- **NFR-001 Permissions and credentials.** The Toolkit passes Codex no argument that sets or changes approvals, sandbox mode, trust, permissions, credentials, profile or provider; sets no environment variable for it; answers none of its prompts; modifies no persistent agent configuration; and reads and writes nothing under the user's Codex home. The only configuration-class argument it may pass is `-c model_reasoning_effort=<level>` (FR-017, D2), constructed by the Codex adapter from a closed set of declared values and never from user text.
- **NFR-002 Project isolation.** All Toolkit writes stay inside the project root. Codex is started in the project root. Studio's existing request gate, protected names and file boundary are unchanged.
- **NFR-003 Version control independence.** Nothing in this Story detects or depends on Git, including to explain Codex's different defaults in folders without version control.
- **NFR-004 Local-first.** The Toolkit makes no network access for this integration.
- **NFR-005 Extensibility.** Agent-specific facts (executable, install locations, invocation syntax, argument forms, declared capabilities) live in the agent's adapter. Core, CLI and Studio contain no behavior keyed on a specific agent id. Plan must also state how its design behaves if a later agent reads the same `.agents/skills/` location, so that a choice made here does not make two such integrations mutually exclusive. No support for that is built now.
- **NFR-006 Claude Code is unchanged.** For a project with only the Claude Code integration, installed bytes, manifest bytes, argument lists, prompt rules and Studio's letter are what they are today. Existing Claude Code tests pass without weakened assertions; an assertion that changes only because a second id now exists is listed for review at Plan.
- **NFR-007 Evidence.** Automated tests use fixture executables and are evidence of the Toolkit's behavior only. A claim of compatibility with Codex needs a recorded check against a real Codex. A criterion marked **Real agent** is met only by such a check: no fixture result substitutes for it, and a check that has not been run is reported as not verified. Approval of this specification authorizes no model-calling run or token expenditure; the Product Owner authorizes those separately.
- **NFR-008 Bounded real-agent verification.** Real-agent checks use isolated test projects outside this repository, synthetic content and the smallest Story that exercises the criteria. Before authorization is requested, the number of sessions and the expected cost are stated. One run serves several criteria where that does not weaken any of them.

No Product Methodology obligations apply: `PRODUCT_METHODOLOGY.md` defines none. No Show-Runner profiles are configured.

## 9. Acceptance Criteria

### CLI

- **AC-001** (FR-001, FR-002, FR-004) In an empty folder, `rdd init --agent codex` creates the four governing documents, one `.agents/skills/<name>/SKILL.md` per distributed Skill with bytes equal to the distributed Skill, a manifest recording them under `codex`, and `v1` as for any new empty project. No `.claude/`, `CLAUDE.md` or `.codex/` exists afterwards.
- **AC-002** (FR-004) `rdd init --agent codex --dry-run` lists the same plan and writes nothing. With no `codex` executable on the machine, the real run gives the same result and starts no process.
- **AC-003** (FR-004, BR-03) With a different file already at one planned Skill path, the run is refused, names the path and writes nothing. With an unrelated `.agents/skills/my-skill/`, the run succeeds and that folder is untouched.
- **AC-004** (FR-005, BR-02, US-2) In a project initialized with `claude-code`, `rdd init --agent codex` adds the Codex Skills and the `codex` record. Every file that existed before, including everything under `knowledge/`, is byte-identical except the manifest, whose methodology version, core records and `claude-code` record are unchanged. The same holds in the other direction, adding `claude-code` to a project initialized with `codex`.
- **AC-005** (FR-005) The preview of an addition or a completion writes nothing and lists exactly what the real run then creates and records.
- **AC-006** (FR-006) Each refusal case of FR-006 (different content, link, non-file, case-only variant, path recorded for another owner, invalid manifest, disagreeing record, earlier version, later version) leaves the whole project byte-identical, including when other files of the same run could have been created, and names its reason; the earlier-version message names `rdd update`.
- **AC-007** (FR-007) On an RDD project with no manifest whose Codex Skill files partly match the bundle, `rdd adopt --agent codex --confirm` records exactly the identical files and changes no other file. On an initialized project, `rdd adopt --agent codex` is refused, changes nothing and names `rdd init --agent`.
- **AC-008** (FR-008) On a project recording both integrations at an earlier supported methodology version, `rdd update` previews both integrations' Skills in one plan and `--confirm` applies it. A Codex Skill edited by the user and changed by the methodology is a conflict. On a project that does not record `codex`, an update creates nothing under `.agents/`. The first case uses a constructed fixture, because no project can have recorded `codex` at a version earlier than `2.2.0`.
- **AC-009** (FR-009) `rdd validate` is clean on a freshly initialized Codex project and reports the existing error finding after a recorded Codex Skill is deleted.
- **AC-010** (FR-010, US-5) `rdd agents` shows a line per integration. With a working fixture `codex` it is `available` with its version; with none, `not found`; with one that fails, `not usable`. The Claude Code line is the same in all three cases.
- **AC-011** (FR-011) `rdd agent codex` in a project that records `codex` starts the fixture executable in the project root and returns its ending under the existing exit codes and signal behavior. In a project without the record, nothing starts.
- **AC-012** (FR-011) A prompt that equals a Codex subcommand name, and a prompt that begins with `-`, either arrive at Codex as prompt text or are refused before anything starts. Neither is ever executed as a subcommand or read as an option.
- **AC-013** (FR-003, FR-012) **Real agent.** In a project initialized with `codex`: every distributed RDD Skill is listed as a project Skill; at least one is invoked explicitly with text and runs as the installed Skill; and a marker placed in the project's `AGENTS.md` is shown to reach the session. Codex version, date and result are recorded.

### Studio

- **AC-014** (FR-013, FR-014, US-3) In a project recording both integrations, the letter offers both agents, Send is unavailable until one is chosen the first time, and the next letter preselects the agent last sent to. In a project recording only one, no agent choice is shown.
- **AC-015** (FR-013) With one Skill file deleted from `.agents/skills/`, that command is unavailable for Codex with its reason and still available for Claude Code.
- **AC-016** (FR-016) Each of the nine commands, sent to Codex with a fixture executable, starts `codex` in a new terminal in the project root with exactly the command shown in the preview as the prompt. Switching the agent in the letter changes the preview to the other agent's syntax.
- **AC-017** (FR-015, US-5) With Codex missing or not usable, sending to it starts nothing, keeps the letter with its text and says why. Over an idle Studio session with open pages and no user action, no agent executable is started.
- **AC-018** (FR-017, US-4) With the agent's default model, the argument list contains no model-selection argument. With a typed model id, it contains that id as a single argument value and no other model argument; an id the adapter refuses (for example one that begins with `-`) starts nothing. If Codex rejects or cannot serve the model, no second session is started with another model. Choosing a declared effort produces exactly `-c model_reasoning_effort=<level>`, a level outside the declared set is refused and starts nothing, and the agent's default passes none. Additional instructions appear unchanged after the Skill invocation and never appear as, or inside, any other argument.
- **AC-019** (FR-018) For Codex the Change control either puts the declared command at the prompt without submitting it, with a hint limited to verified behavior, or is not shown.
- **AC-020** (FR-019) No continuation is offered for Codex, and the letter says that it is not available from Studio and how to resume with `codex resume`. Studio records no Codex conversation, reads no session id from terminal output or from Codex's storage and passes Codex no resume argument. A Claude Code conversation is never offered for Codex.
- **AC-021** (FR-020) With a test adapter that declares no optional capability, the letter shows no model choice, no effort choice, no continuation and no Change control for it, and commands still send.
- **AC-022** (FR-016, FR-017, NFR-001, NFR-007) **Real agent.** One methodology command sent from Studio runs the installed Skill, and one selected model and one selected effort take effect. The user's persistent Codex configuration is the same before and after, compared by the person running the check. Recorded as in AC-013.

### Coexistence, regression and safety

- **AC-023** (FR-002, FR-005, BR-02, BR-04) Initializing with both at once and initializing with `claude-code` and then adding `codex` produce byte-identical Skill files and manifests for the same Toolkit version. Each distributed Skill is byte-identical in `.claude/skills/` and `.agents/skills/`.
- **AC-024** (NFR-006) For a Claude Code-only project, installed files, manifest bytes, `rdd agent claude-code` arguments and Studio dispatch arguments (new, continued, with model, with effort) equal those produced before this Story. The existing Claude Code suites pass.
- **AC-025** (FR-001, NFR-005) `codex` appears in the supported-ids messages, and a guard or review confirms that no Core, CLI or Studio behavior branches on the ids `claude-code` or `codex`.
- **AC-026** (NFR-001, NFR-002, NFR-003, NFR-004, BR-01, BR-05) Across the CLI and Studio paths above, the recorded Codex argument lists contain no approval, sandbox, trust, credential, profile or provider argument and no configuration override other than the declared effort; the Toolkit writes nothing outside the project root and nothing under `.codex/`; and the paths behave the same in a folder with and without Git.
- **AC-027** (FR-021) The package built from the repository contains the Codex integration and passes its content verification against an approved inventory, and the README and package statements describe Codex support with its verified version and limitations.

### Methodology execution

- **AC-028** (FR-012, FR-022) **Real agent.** In an isolated test project initialized with `codex` only, one deliberately minimal Story is taken through Specify, Plan, Tasks, Implement and Reconcile by invoking the installed Skills in Codex. Each stage leaves what methodology `2.2.0` requires of it: `01-spec.md`, `02-plan.md`, `03-tasks.md`, the implemented change with its recorded verification evidence, `04-reconcile.md`, and the corresponding stage states in the Story hub. Codex version, model, date and the result of each stage are recorded. The optional Sandbox stage is not part of the run.
- **AC-029** (FR-022) **Real agent.** In the same run, Codex stops at every approval gate the installed Skills define (Specify, Plan and Tasks each end `Awaiting Approval`), continues only after the Product Owner's approval, and performs no later stage's work early: no implementation before Implement and no closure before Reconcile.
- **AC-030** (FR-022) **Real agent.** In the same run, `knowledge/fundamental/` is byte-identical before Specify and after Implement, when Reconcile has not yet been invoked. The minimal Story is chosen so that it calls for a Knowledge update. After Reconcile, that update is in Fundamental, `6. Reconcile` reads `Completed` and the Version Control Hub marks the Story completed.
- **AC-031** (FR-023, US-6) **Real agent.** In an isolated project with both integrations, Claude Code performs Specify, Plan and Tasks on one minimal Story, a fresh Codex session performs Implement with its verification, and a fresh Claude Code session performs Reconcile. The run's record shows that each new session was given only the normal command invocation and the required approvals: no resumed conversation, no pasted history, no summary of earlier work, and no project-specific external memory or other Story-specific context from outside the repository. The setup modifies none of the Product Owner's persistent agent configuration and deletes no existing agent memory (R3-2).
- **AC-032** (FR-023) **Real agent.** In the same run, compared across both transitions: the Story path is unchanged and no second Story exists; the approved requirements, acceptance criteria and plan are not altered by the receiving agent; Codex starts from the recorded task state and records its slice progress and verification evidence; Claude Code reconciles on that recorded evidence; Codex performs no Reconcile work; and `knowledge/fundamental/` is unchanged until Reconcile.
- **AC-033** (FR-021, FR-022, BR-04) The distributed methodology resources are byte-identical to `2.2.0` when the Story closes. The README and package statements document both Claude-specific places named in FR-021 and say which of them the real-agent runs exercised; the migration path is not described as functionally verified. Any case in which `2.2.0` prevented an in-scope stage from completing was reported to the Product Owner before any methodology change was proposed or made.

### Completing an integration

- **AC-034** (FR-005, BR-06) After `rdd adopt --agent codex --confirm` on a project with no Codex files, which records `codex` with no resources, `rdd init --agent codex` creates every Codex Skill and records each. The core records and every file that existed before are unchanged.
- **AC-035** (FR-005, BR-02, BR-06) With an integration recorded for some of its files, some unrecorded files present and byte-identical and the rest absent, one run creates the absent files, records the identical ones without rewriting them and leaves the recorded ones untouched. The resulting manifest equals the one a full installation produces, and a second run changes no byte. The same holds for `codex`, for `claude-code` and for a test adapter.
- **AC-036** (FR-005, FR-006, BR-06) A recorded file that was deleted, and a recorded file that was modified, are each not recreated, rewritten or re-recorded by `rdd init --agent`, and the output names them. When the same integration also has unrecorded files to complete, those are completed and the two recorded files are still untouched. An integration whose files are all recorded, present and valid is reported as needing nothing, and nothing is written.

### Skill selection and discovery

- **AC-037** (FR-012, FR-021) **Real agent.** With no other enabled Skill of the same name, a command sent to Codex runs the project-installed RDD Skill. With an enabled personal Skill of the same name present, the run records which Skill, if any, Codex selected. The criterion is met when the project-installed Skill is selected by a supported mechanism or by the path-qualified reference approved in D12, or when the Product Owner has decided, on that evidence, to ship with the limitation and it is documented as observed. Until one of the two is true it is reported as not met.
- **AC-038** (FR-012, FR-016, FR-021) Additional instructions that contain another `$skill-name` mention reach the agent process byte for byte, and the letter shows a warning naming the mention before Send, without disabling Send (deterministic). **Real agent:** the run records whether the mentioned Skill was also loaded. If it was, the limitation is documented.
- **AC-039** (FR-003, FR-012, NFR-003) **Real agent.** In a project that is not inside any Git repository, Codex discovers the Skills installed under `.agents/skills/`, discovers the project's `AGENTS.md`, and runs the intended RDD Skill. If Codex itself prevents any of the three, that is reported to the Product Owner; the criterion is not weakened and no Git dependency is introduced.

## 10. Edge Cases

| Case | Expected behavior |
|---|---|
| `codex` is on the search path but macOS blocks it for a revoked certificate (observed on 2026-12-15, see the research notes) | `not usable`. macOS may show its own malware alert when the executable is run, which is why FR-015 forbids background detection. The Toolkit does not retry, repair or reinstall |
| An older Codex without project Skills | Detection shows its version; no minimum version is enforced. The limitation and the verified version are documented |
| Codex asks to trust the folder, or starts read-only | The user answers in the terminal, as with any agent prompt. The Toolkit pre-trusts nothing and passes no sandbox argument |
| The user has an enabled personal Skill with the same name as an RDD Skill | From Codex's source, a plain `$name` mention then selects **neither** Skill. Verified against a real Codex before it is documented (AC-037). The Toolkit reads and changes neither Skill |
| The user's additional instructions mention another Skill as `$name` | From Codex's source, Codex loads that Skill too. The text is sent unchanged and Studio warns before Send (AC-038) |
| The project is not a Git repository | Supported as a requirement and verified against a real Codex (AC-039). The Toolkit does not detect Git |
| The user has marked the project untrusted in Codex | From Codex's source, Codex then does not load the project's `AGENTS.md`. Documented. The Toolkit changes no trust setting |
| The project has an `AGENTS.override.md` | Codex reads it instead of `AGENTS.md`, so the constitution may not load. Documented as a limitation; the Toolkit does not move or edit the file |
| `.agents` or `.agents/skills` is a link or a file | Treated as the existing rules treat `.claude` in the same state: a conflict, nothing written through it |
| Manifest records `codex` but its files were deleted | Studio shows the commands unavailable for Codex; `rdd validate` reports the files |
| Manifest records an integration this Toolkit does not register, beside a registered one | The registered one is offered; the existing `rdd update` refusal for an unregistered integration is unchanged |
| The integration is added while Studio is running | The agent choice appears without restarting Studio |
| The chosen agent's integration disappears from the manifest while its letter is open | Send is refused and the letter is kept; the other agent is not substituted |
| Both agents run in the same project at once | Allowed, as two terminals. The Toolkit adds no coordination; the methodology's concurrency rules apply |
| A chosen Codex model is not available to the user's account | Codex reports it in the terminal. The Toolkit substitutes nothing. The user can send again with "the agent's default" |
| The chosen effort is not supported by the chosen or default model | Codex decides and reports in the terminal. The Toolkit does not switch to another level or model |
| `rdd adopt --agent codex --confirm` found no identical Codex file, and so recorded `codex` with no files | `rdd init --agent codex` completes it (FR-005, AC-034) |
| One Skill of an adopted integration was customized before adoption, so it is unrecorded and different | Completion of that integration is refused as a whole and names the file. The user decides what to do with their file; nothing is overwritten |
| A recorded Skill was deleted or edited after installation | Not repaired by `rdd init --agent`; named in its output (FR-006). `rdd validate` reports it |
| A completion is interrupted, or fails on an I/O error, after some files were created and before the manifest was written | The created files are unrecorded and byte-identical, so running the same command again records them and finishes |

## 11. Dependencies

- Existing behavior in Fundamental: [agent integrations](../../../../fundamental/product/agent-integrations.md), [initialization](../../../../fundamental/product/project-initialization.md), [adoption](../../../../fundamental/product/project-adoption.md), [updates](../../../../fundamental/product/methodology-updates.md), [validation](../../../../fundamental/product/project-validation.md), [Studio](../../../../fundamental/product/studio.md), [distribution](../../../../fundamental/product/distribution.md). That knowledge currently states "Claude Code only" (a Product Owner decision for v1) and "adding an integration to an initialized project is not supported"; this Story changes both deliberately, and Fundamental is updated at Reconcile.
- [Q-006](../../ISSUES.md) is addressed by FR-005. Its status changes only at Reconcile, on evidence.
- [Q-003](../../ISSUES.md) concerns Claude Code's instruction loading. It is not changed or resolved here; AC-013 is the separate check for Codex.
- Story [v3/001](../001-existing-project-migration/001-existing-project-migration.md) is open and suspended, and touches the distributed Skills, the package inventory and the bootstrap procedure. This Story changes no methodology resource and leaves the bootstrap to it.
- For Implement: today `rdd update` admits an integration's Skill only at the Skill's own distributed path (`.claude/skills/…`). FR-008 needs that rule to admit the same bytes at a second location without loosening what an update may write ([plan §3.2](./02-plan.md#32-updates-at-a-second-location-fr-008)).

### Prerequisites for real-agent investigation and verification

- **P-1. A working Codex CLI. Currently not met.** The installed `@openai/codex` 0.80.0 is blocked by macOS because its signing certificate is revoked ([research notes](./01-research-codex.md#observation-a-revoked-codex-build-on-macos)). Obtaining a working build is the Product Owner's action. Agents working on this Story do not install, update, repair or reconfigure Codex and do not bypass macOS security protections.
- **P-2. Authorization for model-calling runs. Not yet given.** It is requested separately, with the session count and expected cost (NFR-008). It covers Codex and, for FR-023, Claude Code.
- **P-3. A clean setup for the handoff run. Not yet established.** Agents can keep memory outside the repository between sessions (Claude Code keeps one per project folder). AC-031 needs both agents' sessions to run without previous conversations, project-specific external memory or other Story-specific context from outside the repository, without modifying the Product Owner's persistent agent configuration or deleting existing agent memory (R3-2). Plan defines the setup (§14, I-7).

## 12. Open Questions

None. OQ-1 to OQ-4 of Revision 1 are resolved by D1 to D4, and OQ-5 of Revision 2 (an integration that adoption recorded with no files) is resolved by R3-1 (§13).

## 13. Approved Product Owner Decisions

Approved by the Product Owner on 2026-12-15: D1 to D7 on review of Revision 1 and the research notes, R3-1 to R3-3 on review of Revision 2, and D8 to D11 on review of the Plan.

The three decisions taken on review of Revision 2 were labelled D8 to D10 in this document until the Product Owner assigned those numbers to the Plan-review decisions. They are now R3-1 to R3-3; their content is unchanged.

| ID | Decision | Incorporated in |
|---|---|---|
| D1 | `rdd init --agent` adds an integration to an initialized project, as a generic mechanism. Adding one never implicitly updates the methodology, modifies Knowledge, overwrites existing resources or alters other integration records. Resolves OQ-1 | FR-005, FR-006, FR-007, BR-02; AC-004 to AC-007, AC-023 |
| D2 | The Codex adapter may pass the session-scoped `-c model_reasoning_effort=<level>`, from a closed set of values, without modifying persistent configuration. Actual behavior is verified against a real Codex. Resolves OQ-2 | FR-017, NFR-001; AC-018, AC-022, AC-026; I-4 |
| D3 | Plan investigates exact session continuation. Shipping without Studio-managed continuation is acceptable if no mechanism meets the constraints; native `codex resume` is the fallback; no resuming by recency, guessing or undocumented private state. Resolves OQ-3 | FR-019; AC-020; I-3 |
| D4 | Methodology `2.2.0` is retained unchanged, provided real-agent verification shows that its Claude-specific terminology and paths do not prevent the in-scope workflow. Limitations are documented. A functional incompatibility is reported before any methodology change is proposed or made. Resolves OQ-4 | BR-04, FR-021, FR-022; AC-028, AC-033 |
| D5 | A real-agent end-to-end smoke test of the standard Story lifecycle with Codex is mandatory | FR-022, NFR-007, NFR-008; AC-028 to AC-030 |
| D6 | A real-agent cross-agent handoff smoke test is mandatory: Claude Code, then Codex, then Claude Code, through repository state only | FR-023, NFR-007, NFR-008; AC-031, AC-032; P-3 |
| D7 | Plan investigates the Codex model selection strategy. No strategy is selected yet | FR-017; AC-018, AC-022; I-2 |
| R3-1 | `rdd init --agent` completes an integration that is unrecorded, recorded with no resources or recorded in part, generically for every adapter, preserving all constraints of D1. It is not a general repair of recorded files. Resolves OQ-5 (option A+) | FR-005, FR-006, BR-06; AC-005, AC-006, AC-034 to AC-036; I-6 |
| R3-2 | The handoff test runs without previous conversations, project-specific external memory or other Story-specific context outside the repository, without modifying persistent agent configuration or deleting existing agent memory | AC-031; P-3; I-7 |
| R3-3 | The verification limitation concerning `rdd-migrate` is accepted. The hardcoded migration path is not claimed as functionally verified. `2.2.0` stays unchanged under D4 | FR-021; AC-033 |
| D8 | The Plan architecture is approved with refinements: Skill invocation is verified before Studio command dispatch is implemented; same-name selection and additional mentions are investigated as two questions, with supported mechanisms only and a warning as the fallback for mentions; use without Git is verified against a real Codex; shipping without Studio-managed continuation is accepted, documented precisely | FR-012, FR-019, FR-021; AC-020, AC-037 to AC-039; [plan §2.4, §9](./02-plan.md) |
| D9 | Model selection for Codex is the agent's default plus manual model id entry. No catalog, no discovery, no parsing of `codex debug models`, no configuration change, no silent fallback | FR-017; AC-018, AC-022 |
| D10 | Sandbox is skipped for this Story | Story hub |
| D11 | Proceed to Tasks after the Plan revision and its recorded approval. Experiment groups A and B are not authorized for execution | [03-tasks.md](./03-tasks.md) |
| D12 | **PD-1**, decided 2026-12-16 on the results of experiment part A-I. Studio dispatches a command to Codex with the path-qualified Skill reference: deterministic selection of the project's Skill takes precedence over the documented but ambiguous plain name. The syntax is encapsulated in the Codex adapter, the preview shows the prompt actually sent, the user's instructions are unmodified, there is no automatic fallback to the plain name, and the syntax is documented as undocumented by OpenAI and subject to compatibility verification on Codex upgrades. Amends the exclusion of undocumented mechanisms in D8 for this one mechanism | FR-012; AC-037; [plan §2.4](./02-plan.md#24-deterministic-skill-selection) |
| D13 | Decided 2026-12-16 on the result of A8. Studio warns that additional `$skill` mentions in the user's instructions may cause Codex to load additional Skills. The instructions are not removed, escaped, rewritten or otherwise modified | FR-012; AC-038 |
| D14 | Decided 2026-12-16: the path limitation of D12 is accepted, with requirements. Dispatch fails closed when the Codex adapter cannot construct an unambiguous path-qualified invocation, with no fallback to the plain name. The Toolkit renames or modifies no project directory. The limitation is restricted to Codex command dispatch: project access, document editing, the Claude Code integration and all other unaffected functionality stay available. The user is shown a clear explanation, with renaming the affected directory offered as a possible workaround and not as a required action. Deterministic tests cover unsupported paths, and supported paths with spaces and other special characters. The limitation is part of the Codex compatibility contract | FR-012, FR-021; AC-037; [plan §2.4](./02-plan.md#codex-compatibility-contract-for-command-dispatch) |
| D15 | Decided 2026-12-16, on the results of experiment part A-II and the background execution experiment: reliable agent termination is a product requirement. Codex `0.178.0` by default runs a task in a shared background server, where it continues after Studio has closed its terminal; with `--no-daemon` it does not. The Codex adapter passes `--no-daemon` on every start. Gate G-2 approved | FR-011, FR-016, FR-017; NFR-001; [plan §2.4](./02-plan.md#codex-compatibility-contract-for-command-dispatch) |
| D16 | Decided 2026-12-16, on accepting Slice 5: the use of `--no-daemon` is approved. Ending commands that an agent has already launched is outside this Story: no further process termination mechanism is introduced, the user documentation distinguishes closing a Studio terminal, ending the agent and ending commands it launched, and subprocess lifecycle management is recorded as a future Studio improvement for all agents ([Issue Q-027](../../ISSUES.md)). The package exclusions for `.agents` and `.codex` are approved | FR-021; [docs/openai-codex.md](../../../../../docs/openai-codex.md#stopping-codex) |

## 14. Required Plan Investigations

Plan must answer each of these. "Real run" means the answer needs P-1, and P-2 where a model is called. The answers, and what still waits for a real run, are in [plan §7](./02-plan.md#7-plan-investigations-findings).

| ID | Investigation | Needs a real run | If the answer is unfavorable |
|---|---|---|---|
| I-1 | Which argument form makes Codex run an installed project Skill from the initial prompt, and keeps a prompt from being parsed as an option or subcommand (FR-011, FR-012, FR-016) | Yes | Studio's commands for Codex depend on it. Return to the Product Owner before designing around it |
| I-2 | **Model selection strategy (D7).** Evaluate: discovery by a supported Codex mechanism, triggered only by an explicit user action; safe manual entry of a model id, if supported; an adapter-declared list with an agent-default option. Weigh account-specific availability, model lifecycle changes, effort levels that depend on the model, maintenance cost and the existing security boundaries (manual entry would make a typed value an agent argument other than the prompt, which no choice does today). No unsupported discovery, no background agent execution, no architecture beyond what the chosen option needs | In part | Present the options and a recommendation in the plan for the Product Owner's approval |
| I-3 | Whether the exact session Studio started can be identified and resumed within FR-019's constraints (D3) | Yes, to confirm a candidate | Ship without Studio-managed continuation, with the `codex resume` fallback |
| I-4 | That `-c model_reasoning_effort=<level>` takes effect for the session and leaves persistent configuration unchanged, and which levels the adapter declares (D2) | Yes | Return to the Product Owner |
| I-5 | Whether Codex's `/model` saves the choice as the user's default, which decides the Change control and its hint (FR-018) | Yes | No Change control for Codex, or a hint that states the persistence |
| I-6 | How `rdd init --agent` adds to and completes an existing manifest safely (classification, interruption, a concurrent `rdd update`, the boundary with repair), and how `rdd update` admits the same Skill bytes at a second location without widening what it may write (FR-005, FR-006, FR-008, NFR-005) | No | Resolved within Plan |
| I-7 | Design of the two smoke tests: the minimal Story, the test projects, Codex's permissions there, isolation from agent-kept memory and user-level instructions, session count and cost estimate (FR-022, FR-023, NFR-008) | No, to design them | If a clean handoff run cannot be set up, report it before requesting authorization |
