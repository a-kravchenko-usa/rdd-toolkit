# RDD Development Methodology

This document is the RDD Core. It defines the universal development process and governs product-specific process extensions. [`AGENTS.md`](AGENTS.md) supplies the Project Constitution, and [`TEST_METHODOLOGY.md`](TEST_METHODOLOGY.md) governs testing policy, execution, verification and quality gates.

> **Constitutional Baseline:** All work in this repository is governed by [`AGENTS.md`](AGENTS.md). Every stage must comply with the constitution. This document defines the workflow, stage outputs and transition gates; the relevant Skills define execution instructions, and specialized knowledge defines domain-specific requirements. Report conflicts rather than silently choosing between sources.

**The commands hold the details.** For each command, this document says what it is for, when it is used and its main boundaries. The detailed steps are only in the command's Skill. Before doing work that belongs to a command, read its Skill completely, also when the request names no command, and read it again after a session was resumed or its context was shortened. Reading a Skill does not start its command. If a project does not have the Skill, ordinary work continues under this document. Stop only when the detailed steps are needed: name the missing command, change nothing and do not make up the steps. With the RDD Toolkit, `rdd init --agent claude-code` or `rdd init --agent codex` adds the commands, also to a project that was initialized without them; if it reports an earlier methodology, run `rdd update` first.

---

## 1. Knowledge & Document Architecture

Project knowledge is divided into two strict categories:

* **`knowledge/ongoing/<version>/`** — Active discovery, story specs, technical plans, task slices, version tracking, and temporary fix workspaces.
* **`knowledge/fundamental/`** — Durable, verified truth about the product, architecture, design, and tests. Updated through reconciliation to reflect verified reality. Parallel Stories may encounter changes reconciled by other Stories; no session owns or freezes the shared Fundamental.

Standalone correction of product defects follows the [Bug Fix Lifecycle](#4-the-bug-fix-lifecycle). Documentation maintenance may proceed directly under `AGENTS.md` within existing authority boundaries. Other changes outside the Story Lifecycle that correct no defect require explicit PO authorization. None of these paths may bypass Story governance. Story 000, which the constitution calls Story 0, follows its dedicated migration protocol in [§7](#7-existing-project-migration-story-000).

**Empty folders.** Git does not keep an empty folder, so an empty `.gitkeep` holds its place. It is not content: migration and preparation never classify, list, move or ask about it. A command that creates a folder under `knowledge/` that stays empty, or leaves a permanent one such as `stories/` empty, adds it; a command that puts the first Story or document into the folder removes it. The optional `fixes/` is removed when empty. A `.gitkeep` that holds anything is an ordinary user file.

### Version Control Hub

Each version has the following structure:

```text
knowledge/ongoing/<version>/
├── <version>.md
├── ISSUES.md
├── RELEASE-BLOCKERS.md
├── stories/
└── fixes/          (optional, temporary)
```

The same-named `<version>.md` is authoritative for version status (`In Development` or `Released`). It records Base Version (if any), creation date, release date, and a linked Stories table with completion status. The table is a summary; each Story Control Hub is authoritative for its own progress. Registration adds a row, reconciliation marks closure, and version transitions update affected rows and record migration mappings. A version renamed by `/rdd-rename-version` also records its former names and the rename dates in an optional, informational field `Formerly` of its hub (for example `- **Formerly:** v3 (renamed 2026-12-19)`), outside the machine-readable contracts; it is never sufficient evidence that a rename was completed or interrupted. `fixes/` exists only while fix workspaces exist ([§4](#4-the-bug-fix-lifecycle)); the hub does not track them.

Multiple versions may be `In Development` concurrently. Version names do not determine lineage or working context. For new Stories, an explicit existing active version takes precedence; otherwise select the sole active version. If several are active, ask which one to use. Never implicitly create a version or select by highest number.

### Hub-and-Spoke Story Structure

Every feature development scope lives in its own folder under `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/` (or one level deeper, in a [Superstory](#superstories)) with a lightweight control hub and separate phase artifacts:

* **`<NNN>-<story-name>.md` (Control Hub):** Lightweight index holding the story title, active `+tags`, chronological stage status + links, and a summary of key decisions.
* **`01-spec.md`:** Functional requirements (`FR-*`), acceptance criteria (`AC-*`), applicable project-specific classifications, and edge cases (`/rdd-specify`).
* **`02-plan.md`:** Technical implementation plan, applicable slice-level project declarations, and deterministic QA behavioral contracts (`/rdd-plan`).
* **`02b-sandbox-notes.md`:** Approved Sandbox decisions, prototype references, and feedback marked as not approved (`/rdd-sandbox`, when applicable).
* **`03-tasks.md`:** Thin vertical parent slices (`1.`, `2.`, ...) and sub-slices (`1.1`, `1.2`, ...) with parent-level verification targets (`/rdd-tasks`).
* **`04-reconcile.md`:** Closure audit comparing shipped reality against spec/plan and listing fundamental doc updates (`/rdd-reconcile`).

Story stage states are `Not Started`, `In Progress`, `Awaiting Approval`, and `Completed`; optional Sandbox may be `Skipped`. File existence does not establish completion. A Story is closed only when Reconcile is completed. Story 000 has its own stages and closes by the Product Owner's closure approval ([§7](#7-existing-project-migration-story-000)). The full version-scoped path of an ordinary Story identifies it; only an authorized version transition may relocate and renumber it, or `/rdd-superstory` when it turns the Story into a Superstory, with reference repairs and recorded provenance.

### Superstories

A **Superstory** groups related Stories under one goal. It is a folder `stories/<NNN>-<name>/`, numbered among the version's Stories, whose only own file is its hub `<NNN>-<name>.md`, without stages, artifacts or code of its own. Its **parts** are complete Stories at `stories/<NNN>-<name>/<NNN>-<story-name>/`. That full path is a part's identity, and every Story rule applies unless stated here. Nesting is one level: neither a Superstory nor Story 000 is ever a part. A part's Sandbox case mirrors the nesting. A Superstory also works sequentially in one chat.

* **Hub.** The fields `Name`, `Version` and `Closure`; `## Goal`; `## Shared Decisions`, each dated; `## Parts`, the table `Part`, `Depends on`, `Status` in the intended order; and `## Current State`, at most one line for each part or listed fix that runs or waits, overwritten and never a log. A session changes only its own row and line and re-reads the hub immediately before writing.
* **Part numbers** start at `001` and continue from the highest number in the table, which may belong to a part without a folder. None is reused.
* **Status.** `Proposed`: awaits the PO's approval. `Not Started`: approved, no stage begun. `In Progress`: a stage has begun and Reconcile is not `Completed`. `Paused`: in progress, stopped by the PO. `Completed`: Reconcile is. `Removed`: removed or declined by the PO, with date and reason, or left in a released version (`Removed (left in <source>: <link to the part>)`). A part's own hub is authoritative for its stages, and the table copies it, except for a part that moved to another version, whose row keeps its status and says where it went; the table is authoritative for the list, order, dependencies, `Proposed`, `Paused` and `Removed`.
* **Dependencies** name parts by number and fixes by Issue or Release Blocker ID. A fix so named is **listed**, if it is made in the Superstory's version. A part is finished when `Completed`, a fix when its record is `Resolved` and it has no workspace. A `Removed` dependency is unfinished until the PO decides.
* **Approval.** Each part needs the PO's approval; naming it in a request is that approval. When a Superstory is created, its goal, order and dependencies are proposed first, and nothing is written before the PO approves them; a suggestion declined then gets no row. An agent's suggestion is `Proposed` and gets no folder. None of this approves a specification, plan or tasks.
* **Closure.** `Closure` reads `Closed <date>` while every row is `Completed` or `Removed` and at least one is `Completed`, otherwise `Not Closed`. An unreadable status prevents closure; if every row is `Removed`, ask the PO. In both cases leave the field as it is and report it. It is evaluated whenever a part is reconciled, added, approved, declined, removed or restored, without approval. The version's Stories table has one row for the Superstory, `Completed` only while it is closed, and none for its parts. Closure settles no Issue or Release Blocker.

**Working on a part.** Every command reads the Superstory hub first and takes a conflict between a shared decision and the part's artifacts to the PO. In the same invocation it updates the part's row, keeping an annotation that still applies, its line and, when affected, `Closure` and the version's row. In a working copy shared under §5, the coordinating session makes these changes, but the session that is changing code writes its own part's row and line and what follows from them; when there is no coordinating session, each session does so for its own part. A stage command given a Superstory's path stops and lists its parts. Asked to continue a Superstory, a session first states its goal, shared decisions, parts, what runs or is paused and why, what waits for the PO and the next action. `/rdd-sync-superstory` restores what the hub copies. `/rdd-superstory` creates and changes a Superstory, or turns a Story whose Implement is `Not Started` into one, as its part `001`, an authorized relocation.

**Order of work.** Parts' documents may be prepared in parallel, also ahead of an unfinished dependency when the PO asks. **One implementation runs at a time** among the parts and listed fixes of an unclosed Superstory; other Stories and unlisted fixes follow [§5](#5-concurrent-development--session-context) unchanged.

* A part holds the place from the start of Implement until its Reconcile is `Completed` or it is paused or removed; a listed Direct Fix from its first correction until verified; a listed Documented Fix until `/rdd-reconcile-fix` has removed its workspace. A fix that the PO stops earlier is unfinished. Investigation that changes no product file is always allowed.
* A command that would start a second implementation, or implement a part with an unfinished dependency, stops, names the cause and asks the PO. It also asks when a listed fix is `Open` and no record says whether it runs.
* **Pause.** Only the PO pauses a part, at a stable checkpoint. Its row then reads `Paused (<date>: <reason>; waits for 003)`, and what it waits for joins its dependencies. Its stages, slices, evidence and failed-attempt counts stay unchanged. No command replaces `Paused` until the part is resumed, completed or removed. It resumes when the PO asks, the place is free and what it waited for is finished.
* **Document check.** Whenever `/rdd-implement` begins or continues a part, it checks, after place, dependencies and pause and before any code, what its plan and remaining slices rely on against current code and Fundamental, and records one line. What no longer holds returns to its owning stage, under that stage's rules. Stale evidence is produced again.

**Removal.** Only the PO removes or restores a part. Its row and folder stay, no command continues it, and no code is reverted: report existing code and dependent parts first and record the decision.

### Version-Level Registries

* **`knowledge/ongoing/<version>/RELEASE-BLOCKERS.md`:** Track release-blocking questions and issues, with stable references from the Story. Only the Product Owner (PO) may designate or withdraw a Release Blocker. New Release Blockers use stable IDs (`RB-007`). Release Blocker settlement requires the Product Owner to accept appropriate verification evidence within the applicable version, or the agreed forward resolution propagation in [§6](#6-version-lifecycle-operations). Release, publication, installation, or delivery is not a condition of settlement.
* **`knowledge/ongoing/<version>/ISSUES.md`:** Track non-blocking Issues and questions with stable IDs (`Q-042`). Agents may register new Issues as `Open`. Only the PO may defer an Issue to another version. As at a release, it is carried there with the same ID and a link to the original evidence, and its row in the source version stays exactly as it was: a registry shows the problems as they were in its version. Keep the original evidence in one location and link it from the registry. Status is version-specific. Story closure leaves Issue status unchanged unless its own evidence and authority support a transition. Released registries retain their historical statuses, with necessary reference repairs permitted.
* **Problem identity:** An Issue or Release Blocker ID identifies one problem; an inherited row keeps the same identity across versions. Resolve an identity in the working version's registries, or, when a fix is reconciled, in those of the version that holds its workspace. If it matches more than one record or registry, or an existing identifier is ambiguous, ask rather than guess.

The registry table form, the identifier forms and the status vocabularies of both registries are defined in [Machine-Readable Record Contracts](#machine-readable-record-contracts).

#### Issue status and Known Behavior

| Status | Meaning |
|---|---|
| `Open` | Investigation, a decision, remediation, or required verification is outstanding. |
| `Resolved` | Appropriate evidence establishes resolution within the applicable version, including authorized forward resolution under §6. |
| `Known Behavior` | Existing system behavior the PO is aware of and explicitly accepts without an obligation to correct it. This status creates no mandatory implementation, remediation, or remediation-verification obligation and does not block a release. |

Only the PO may assign `Known Behavior` or approve any transition out of it. Preserve the original Issue ID, observed behavior, consequences and evidence, plus the acceptance rationale, decision date and applicable scope. Use the existing Issue row's Status and Evidence cells. Link to the original finding and the acceptance in the existing Story or other authoritative decision record. Preserve prior decisions and subsequent changes in that history. Ignoring a finding, rejecting a proposal or deferring work does not establish acceptance.

Before registering or escalating a likely repeat, start with relevant Story pointers and existing context. Search the active version's Issue registry by ID, behavior or affected surface, then read only the relevant finding and decision. Follow a linked source or base-version record when applicability needs clarification. Cite an applicable unchanged acceptance without duplicate registration or escalation. Mandatory full-registry loading is unnecessary for routine work.

Present materially new evidence, consequences, requirements or applicability changes against the existing Issue when it is the same finding. Keep the recorded acceptance and its scope until the PO explicitly supersedes it. If the behavior has been corrected, including incidentally, present the evidence and propose a transition. Changing `Known Behavior` to `Resolved` requires explicit PO approval and appropriate resolution evidence. Acceptance cannot waive mandatory constitutional, security, legal, privacy or verification requirements. Report such conflicts and apply the existing gates. An acceptance does not amend approved Story requirements or criteria. Use the existing approval path for any change to them.

#### Release Blocker withdrawal

Record `Withdrawn` only when the PO explicitly withdraws the classification. Keep the original blocker identity and evidence, decision rationale, date and scope. Withdrawal removes that classification within the stated scope and does not establish a technical resolution. If the PO also explicitly accepts the underlying behavior, register or update the corresponding Issue as `Known Behavior`, reuse any existing Issue identity, and cross-reference both records and their supporting evidence. Withdrawal alone does not assign an Issue status or establish acceptance.

### Machine-Readable Record Contracts

A few places in the records hold authoritative structured state that deterministic software, such as the Toolkit's validator and Studio, may read: the Story stage states, the version status and metadata, the two registries, the parent-slice progress and the Story 000 record. This subsection defines, once, how those places are written and read. It is the only definition of these contracts: Skills and other documents refer to it and do not restate it.

**Status of the layer.** The record layer is optional, best-effort and informational. It is not a dependency of any workflow, a workflow engine or a correctness mechanism. No command, approval, navigation or access to a file depends on a record being recognized, readable or valid, and a reader never approves, closes, resolves, withdraws or releases anything. Markdown stays the single source of truth: there are no sidecar files, caches or generated status files. A record that cannot be read leaves its file an ordinary file, and software shows no state for it, never an invented or defaulted one. The contracts are selected by the project's methodology version, exactly; a version without a contract set has none. No earlier format is recognized and no document is converted, repaired or rewritten to meet a contract. An exception is a mere defect of form in a current record that a command needs: it never blocks the command. Within the command's boundaries the agent corrects the defect when the correction is unambiguous, and it stops and asks only when it cannot tell what the record actually says. Historical records and the records of a released version are not corrected this way; the link repairs allowed there remain.

**Reading rules.** Readers recognize only the following forms.

1. A contracted **section** is an unindented ATX heading (`#` to `######`) whose text equals the contracted text exactly, case-sensitive, at the contracted level. It runs to the next heading of the same or a higher level.
2. A contracted **table** is a pipe table, its header and delimiter rows beginning with `|`, inside that section, whose header row contains every required column name exactly once (exact text after trimming). Extra columns, any column order, whitespace and alignment are free; `\|` in a cell is a literal pipe. A registry has no heading anchor: its document must hold exactly one table with the required columns.
3. A contracted **field** is a top-level list item `- **<Label>:** <value>` with the exact label, before the first heading of level two or deeper. An indented item is never a field. The value is the rest of the line, trimmed.
4. Nothing inside a fenced code block (three or more backticks or tildes, closed by a line of the same character at least as long) or an HTML block is read: a line beginning with `<` starts one, which ends at `-->` for a comment, at the closing tag for `script`, `pre`, `style` and `textarea`, and otherwise at the next blank line. An unclosed fence or comment hides the rest of the document.
5. LF and CRLF are equivalent. A document is read only if it is a regular file inside the project, valid UTF-8 and no larger than 1 MiB.
6. More than one matching section, table, field, required column or row label is ambiguous. The first match is never chosen.

A heading indented by spaces, a heading underlined in the setext form and a table without a leading pipe are not anchors.

**State cells.** A state value is the text of a cell or field, trimmed. It reads as a term of its closed set only if it begins with exactly one term of that set, written plainly (no emphasis, code formatting, link or HTML before or around it; case-sensitive), and the term is followed by the end of the text, by `;`, or by one space and `(`. Whatever follows is human annotation: readers ignore it and never interpret it. Every other form is invalid, including an unknown term, another case, an emphasized or code-formatted term, a term followed by a letter or other punctuation, and an empty cell. No term of a set begins another term of the same set. The Story 000 cells keep their stricter existing rule of one word and no annotation ([§7](#7-existing-project-migration-story-000)).

**Contracts.**

| Contract | Document | Anchor, columns and fields | Closed terms |
|---|---|---|---|
| C1 Story stages | Story Control Hub `<NNN>-<story-name>.md` | section `## Stages`; table columns `Stage` and `Status`; rows labeled exactly `1. Specify`, `2. Plan`, `3. Sandbox`, `4. Tasks`, `5. Implement`, `6. Reconcile` (other rows are ignored) | `Not Started`, `In Progress`, `Awaiting Approval`, `Completed`; `Skipped` for `3. Sandbox` only |
| C2 Version status | Version Control Hub `<version>.md` | field `Status` | `In Development`, `Released` |
| C3 Issues | `ISSUES.md` | the table with columns `ID` and `Status`; identifiers `Q-` and three or more digits | `Open`, `Resolved`, `Known Behavior` |
| C4 Release Blockers | `RELEASE-BLOCKERS.md` | the table with columns `ID` and `Status`; identifiers `RB-` and three or more digits | `Open`, `Resolved`, `Withdrawn` |
| C5 Task progress | `03-tasks.md` | section `## Slice List`; the parent slices are its unindented items `- [ ] **N. Title**` and `- [x] **N. Title**` with `N` an integer; indented sub-slices are not counted | checked or unchecked |
| C6 Version metadata | Version Control Hub | fields `Base Version` (`—` or a Markdown link whose text is the version name), `Created` (`YYYY-MM-DD`) and `Released` (`—` or a date, with an optional annotation) | none |
| C7 Story name | Story Control Hub | field `Name`: free, non-empty text | none |
| C8 Story 000 | `000-migration/000-migration.md` | field `Closure` (`Not Closed`, or `Closed <date> (D-NNNN)`); section `## Stages`, table columns `Stage` and `Status`, rows `M0 Preflight and registration`, `M1 Charter`, `M2 Discovery`, `M3 Knowledge architecture`, `M4 to M6 Units`, `M7 Completion` | `Not Started`, `In Progress`, `Awaiting Approval`, `Completed` |
| C9 Version Stories summary | Version Control Hub | section `## Stories`; table columns `Story` and `Status`; a non-authoritative summary | `Completed`, `Not Completed` |
| C10 Superstory | Superstory hub `<NNN>-<name>.md` | field `Closure` (`Not Closed`, or `Closed <date>`); section `## Parts`, table columns `Part` and `Status` | `Proposed`, `Not Started`, `In Progress`, `Paused`, `Completed`, `Removed` |

A Story is identified by its path, never by its `Name` or its title heading. The Story whose folder is `000-migration` is read as C8 and never as C1. A hub with a `## Parts` and no `## Stages` section is a Superstory hub, read as C10 and C7 and never as C1; a hub with both is ambiguous. Only inside a Superstory's folder, each folder `<NNN>-<name>` except `000-…` is read as a Story.

**Registry table.** `ISSUES.md` and `RELEASE-BLOCKERS.md` each hold one table with this header, one row per problem:

```text
| ID | Summary | Status | Evidence |
```

The `ID` cell holds the plain identifier. The `Status` cell holds a term of the registry's closed set, then any annotation after the separator. Identifiers are preserved and never renumbered. A repeated identifier in one registry makes its rows ambiguous. The Release Blocker statuses are `Open`, `Resolved` and `Withdrawn`, and the Issue statuses are `Open`, `Resolved` and `Known Behavior`; the rules for designation, withdrawal, settlement and acceptance, and the Product Owner's authority over them, are those of [Version-Level Registries](#version-level-registries) and are unchanged.

**Results and derived facts.** A contracted value reads as a value or as exactly one of: *missing* (the document is readable but the section, table, row, label or field is absent, or the document is absent), *unreadable* (the document cannot be read under rule 5), *invalid* (the form is broken: a wrong header, an unknown or malformed term, identifier or date), *ambiguous* (rule 6, or a repeated identifier) or *unsupported* (the methodology version has no contract set). A result is never replaced by a default, a guess or a most likely value, and a problem in one cell or row affects only the values that depend on it. Derived facts follow:

* An ordinary Story is closed only if its `6. Reconcile` row reads `Completed`. The existence of `04-reconcile.md`, a `Status:` line and the Version Stories table never establish it. Story 000 is not closed that way: it has no `6. Reconcile` row and is closed only as its existing `Closure` field records, under its dedicated rules in [§7](#7-existing-project-migration-story-000).
* A version is released only if its `Status` reads `Released`.
* Open Release Blockers are the known open ones plus the undetermined ones. A registry that is absent, unreadable, ambiguous or invalid is never counted as zero. Issues and Release Blockers are version-specific and never merged across versions, and a closed Story never implies a resolved Issue.
* A checked parent slice means recorded complete, never verified. During an implementation iteration several stages may read `In Progress`, and no current or paused stage is inferred.
* A derived fact is information, never a decision.

**Outside the contracts.** Markdown content outside the contracted elements is not restricted by these contracts. It may be written freely within the existing methodology rules, and readers ignore it.

**Rules for writers.** Keep every contracted heading, table header, field label, row label and identifier exactly as defined. Change only the cells within your authority, never duplicate a contracted section or registry table, and write any human annotation after the state term and the separator. Never write a Story-level closure line such as `Status: Reconciled / Closed`: closure is recorded only by the `6. Reconcile` cell. Do not rewrite a historical record to meet a contract. A record that does not conform produces at most an informational warning from `rdd validate`, never an error and never a blocked command.

**Agent self-validation.** Keeping these records in form is the agent's routine work, not the Product Owner's. At the end of each lifecycle stage or invocation that wrote or changed a contracted record, after the records are updated and before control returns to the Product Owner or passes to another stage, run `rdd validate` once, when it is available and its report says that record-contract conformance was examined. Read only the record warnings that concern documents created or modified in the current scope. Correct each unambiguous formatting violation yourself, preserving meaning, recorded states, evidence, decisions, approvals and authority boundaries; if you corrected anything, run `rdd validate` once more. Do not validate after every edit, repair unrelated or historical documents, invent missing state or make a semantic change. If validation is unavailable or a violation cannot be corrected safely, continue without blocking the workflow and say so briefly in the stage report; escalate only when a genuine Product Owner decision is needed. A clean validation is a check of form, never an approval.

---

## 2. Tags & Showrunner Governance

### Tag Resolution (`+<tag>`)

* Any `+<tag>` argument identifies an existing file or folder under `knowledge/fundamental/`; there is no separate tag registry.
* Resolve tags before execution. If a tag is missing, **halt immediately** and report `unknown tag: <tag>`. If resolution is ambiguous or tags conflict, halt and ask the PO.
* Apply hierarchical specificity: a child tag takes precedence over its parent along the same path. Load relevant indexes, files and necessary dependencies progressively, following the active Skill and `AGENTS.md`.
* Maintain `Relevant tags` in the Story hub across stages, adding newly discovered relevant knowledge. Do not indiscriminately load unrelated branches.

### Showrunners (`knowledge/fundamental/show-runners/`)

* Projects may define dedicated Show-Runners for relevant products, user groups or delivery surfaces, defending their users and product promises. The project defines profiles and applicability in `knowledge/fundamental/show-runners/README.md`. Where no profile applies, no Show-Runner review is required, and the task list gives the reason briefly; an unavailable required reviewer is not an exemption.
* When Show-Runners are configured, read `knowledge/fundamental/show-runners/README.md` once per session before the first applicable scope. Present the relevant Show-Runner brief before planning substantial work. Independent reviews use a separate fresh context, not the builder’s reasoning.
* Record independent Show-Runner findings and Product Owner decisions in the relevant Story. Apply the [Issue status rules](#issue-status-and-known-behavior) when comparing findings against existing decisions or registering new Issues. Reconcile approved durable product decisions into Fundamental Knowledge. Show-Runner profiles contain standing product principles, not execution history or decision journals. Profile changes require explicit Product Owner approval.

---

## 3. The 6-Stage Execution Pipeline

This pipeline is the Story Lifecycle for product evolution. Product correction follows the [Bug Fix Lifecycle](#4-the-bug-fix-lifecycle).

**Pipeline Flow:** `1. /rdd-specify` (`01-spec.md`) → `2. /rdd-plan` (`02-plan.md`) → `3. /rdd-sandbox` (project-defined isolated Sandbox, optional) → `4. /rdd-tasks` (`03-tasks.md`) → `5. /rdd-implement` (Code + Tests) → `6. /rdd-reconcile` (`04-reconcile.md`)

### Product Methodology Integration

The effective development process combines the RDD Core with active, applicable and compatible obligations from the project-owned [`PRODUCT_METHODOLOGY.md`](PRODUCT_METHODOLOGY.md). Product obligations must respect the constitution, RDD lifecycle, approval and quality gates, Skill responsibilities, testing governance and execution permissions. Verification can be added within those boundaries. Use the existing stages, including optional Sandbox, and their approvals. An additional approval checkpoint applies only when an explicitly approved product obligation requires it and it complies with governing rules.

Identify the affected scope, check the current Product Methodology for matching obligations and load only relevant references. Recheck applicability at stage handoffs, on resumption, and when scope or governing instructions change. Apply deferred obligations only when their explicitly approved activation conditions are demonstrably met, including any required Product Owner decision. If applicability or activation is materially unclear, ask the Product Owner. An empty Product Methodology adds no work, artifacts or approvals. Inactive and out-of-scope obligations add no deliverables or checks.

Obligations enter the work through the stages, each as its command says: Specify identifies them, Plan maps them to actions and verification, Tasks assigns these to slices, Implement performs them and Reconcile confirms them before the Story is closed. Use the existing Plan–Sandbox refinement loop for changes to approved scope or design, and the optional implementation iteration of Stage 5 for refinement after implementation has begun.

When a conflict, newly applicable obligation, scope change or unavailable verification affects approved work, identify the obligation and the evidence or governing rule at issue. Use existing Story records, escalation rules and stage approvals to resolve it. Keep the affected checkpoint open while a mandatory obligation due there remains unfulfilled or its required verification is unavailable. Preserve recorded approvals and evidence, and route any required revisions through the existing stages.

For an authorized direct change, identify relevant obligations before editing. When an obligation applies, perform and verify the required actions and record the outcome in the ordinary change record or handoff. Scale the work to the change and follow the same escalation and completion rules. Direct changes require no Story or phase artifacts under this section. A Bug Fix follows the same rules as an authorized direct change and records outcomes in its fix workspace when one exists. Administrative registration, version transitions and methodology maintenance retain their defined boundaries.

`/rdd-reconcile-methodology`: Reviews and maintains `PRODUCT_METHODOLOGY.md`, also to add or revise obligations on the Product Owner's instruction. It edits only that file, and a change of product policy needs the Product Owner's approval.

### Optional Stage 0: `/rdd-register-story` — Story Registration

Reserve a Story identity without research or specification. Allocate the next numeric prefix (highest existing + 1, starting at `001` when empty and never reusing a reserved or migrated number; Story 000, `000-migration`, is the migration exception under [§7](#7-existing-project-migration-story-000)). Create the same-named Control Hub and an `01-spec.md` template, initialize all six stages as `Not Started`, and add the Story to the Version Control Hub. Registration is optional; `/rdd-specify` can perform it directly. With `--superstory <identity>`, here and in `/rdd-specify`, the Story becomes a [part](#superstories).

### Stage 1: `/rdd-specify` — Discovery & Specification

* **Goal:** Define *what* is being built and *why* without writing implementation code.
* **Work:** Registers a new Story or continues a registered one, clarifies material ambiguities with the Product Owner and writes `01-spec.md`. It makes no technical decisions.
* **Gate:** Wait for product owner approval of `01-spec.md` before moving to `/rdd-plan`.

### Stage 2: `/rdd-plan` — Technical Architecture & QA Scenario Design

* **Goal:** Design *how* the feature fits the codebase and lock down deterministic QA scenarios in advance.
* **Work:** Writes `02-plan.md`: the exact changes to the affected parts of the project, and the verification under the Test Pyramid Gate of `TEST_METHODOLOGY.md`, with planned scenarios (`SC-*`) where they apply. It changes no code.
* **Gate:** Wait for product owner approval of `02-plan.md` before moving to `/rdd-sandbox` or `/rdd-tasks`.

### Stage 3: `/rdd-sandbox` *(Optional)* — Interactive UI Prototyping

* **Goal:** Experiment with unfamiliar interactions or technical approaches before committing to production code.
* **Work:** Builds self-contained prototypes only inside the project-defined isolated Sandbox root, organized by `<version>/<NNN>-<story-name>/`, and records approved decisions in `02b-sandbox-notes.md`. It never changes production packages. A project without such a root needs the Product Owner's approval of one first.
* **Skipping Sandbox:** Only the Product Owner's explicit decision skips Sandbox; an agent never assumes it. The agent that receives the decision, during Plan or in the Sandbox stage, records `Skipped` in the Story hub. No separate `/rdd-sandbox` invocation is required to record it: when Sandbox is skipped during Plan, `/rdd-tasks` may follow directly once `02-plan.md` is approved. The states of an implementation iteration (Stage 5) are unchanged.
* **Gate:** If approved Sandbox decisions require changes to the existing plan, return to `/rdd-plan` within the same Story, which the Product Owner starts. Revise the plan, obtain Product Owner approval, and repeat `/rdd-sandbox` as necessary. This iterative cycle may continue until the plan and Sandbox are aligned. Once approved, proceed to `/rdd-tasks`. Never invoke `/rdd-specify` as part of this iteration. The Story identity and directory must remain unchanged. Sandbox is also where the optional implementation iteration of Stage 5 begins.

### Stage 4: `/rdd-tasks` — Thin Vertical Slice Decomposition

* **Goal:** Break `02-plan.md` into small, independently demoable, end-to-end vertical slices.
* **Work:** Writes `03-tasks.md`. Each parent slice names what it covers and affects, its dependencies and the narrowest checks that prove it.
* **Gate:** Verify complete coverage of approved `FR-*`, `AC-*` and `SC-*` across parent slices, and wait for product owner approval of `03-tasks.md`, before implementation.

### Stage 5: `/rdd-implement` — Dual-Mode Slice Execution & Verification

* **Invocation Modes:**
  * `/rdd-implement` (no arguments): Executes all remaining unchecked parent slices in `03-tasks.md` sequentially.
  * `/rdd-implement <slice-id-or-name>`: Executes only the targeted parent slice and stops. If no slice then remains, Full Tests follows.
* **Going on after an interruption:** when the session was resumed or its context was shortened, also by a plain "go on", first read the Skill `rdd-implement` again, then the hub and the records; a summary of the session does not replace the Skill.
* **Work, for each parent slice:** first the code of all its sub-slices, then the checks mapped to it (the Parent-Slice Gate), then a Show-Runner review where one is required. Only then is the slice marked complete. `AGENTS.md` and `TEST_METHODOLOGY.md` govern execution, additional checks, time and the 2-Strike Circuit Breaker.
* **Showrunner Review:** After the required tests pass, conduct an independent Show-Runner review for each user-facing Parent Slice with applicable profiles, following the Show-Runner protocol and `AGENTS.md`.
* **Full Tests:** When no unchecked parent slice remains, in either mode, run Full Tests under `TEST_METHODOLOGY.md` as a separate step. Implement becomes `Completed` only when its gate there is satisfied.
* **Optional Implementation Iteration (Sandbox → Tasks → Implement → Sandbox):** After implementation has begun, the Product Owner may authorize a return to `/rdd-sandbox` within the same Story to refine the solution and to add or revise Tasks.
  1. **Authorization.** Only the Product Owner's explicit authorization returns the Story from Implement to Sandbox; an agent never decides it. An iteration never invokes `/rdd-specify`, creates a Story or changes the Story identity. Record the authorization (quoted), the reason, the date and the expected affected slices as a numbered iteration in `02b-sandbox-notes.md`, and reference it in the Story hub.
  2. **Preservation.** Completed slices stay checked, and implementation changes, verification evidence, review decisions and the iteration history are preserved. During the iteration the hub shows the states below. The Plan–Sandbox loop still applies: if the iteration's Sandbox decisions require changes to requirements or the plan, return to `/rdd-plan` within the same Story under the Stage 3 gate.
  3. **Tasks.** Preparation of Tasks does not begin while Sandbox is `In Progress`, although the Tasks stage already reads `In Progress`. Sandbox is `Completed` once it is approved and in line with the approved plan. When the iteration's Sandbox is `Completed`, `/rdd-tasks` may add parent slices (their numbers continue the existing numbering) and revise only the slices the iteration affects. Unrelated completed slices are neither reopened nor reset. A completed slice that the iteration affects is reopened or followed by an explicit rework slice, as the Product Owner approves. Coverage of `FR-*`, `AC-*` and `SC-*` is verified again for the revised breakdown.
  4. **Implement and reverify.** `/rdd-implement` executes the added or revised slices under the unchanged rules of this stage. Completed implementation that the iteration affects is reverified at its parent-slice gate (tests and applicable review); stale passing evidence is not reused after a relevant change. Earlier Full Tests evidence is stale.
  5. **Closure.** An iteration ends when Sandbox, Tasks and Implement are `Completed` again; a further iteration repeats the loop on a new explicit authorization. `/rdd-reconcile` remains the final stage: it starts only when no iteration is open and its existing completion requirements are satisfied.

  The stage states of an iteration are:

  | Event | Sandbox | Tasks | Implement |
  |---|---|---|---|
  | The Product Owner authorizes the iteration | `In Progress` | `In Progress` | `In Progress` (paused) |
  | The revised prototype is ready for review | `Awaiting Approval` | `In Progress` | `In Progress` (paused) |
  | The revised Sandbox is approved and in line with the approved plan | `Completed` | `In Progress` | `In Progress` (paused) |
  | The revised Tasks are presented | `Completed` | `Awaiting Approval` | `In Progress` (paused) |
  | The revised Tasks are approved | `Completed` | `Completed` | `In Progress` (may resume) |

### Stage 6: `/rdd-reconcile` — Reality Audit & Story Closure

* **Invocation Modes:**
  * `/rdd-reconcile` (default): Executes directly without an additional reconciliation approval gate, subject to PO-reserved decisions and constitutional constraints.
  * Proposal mode (`/rdd-reconcile --propose`, or an unambiguous natural-language request from the Product Owner to see the proposed changes first): Presents all proposed changes for approval and changes nothing in the repository before it.
* **Work:** Compares what was built with the specification and the plan, brings verified facts into `knowledge/fundamental/`, updates the version trackers and hubs, writes `04-reconcile.md` and closes the Story. It changes no application code, and closing a Story settles no Issue or Release Blocker.

---

## 4. The Bug Fix Lifecycle

**Lifecycle Flow:** `/rdd-fix` (investigate, correct, verify) → `/rdd-reconcile-fix` (Documented Fix only, when the PO invokes it)

A Bug Fix restores previously established expected behavior; a Story changes or extends it. The Story Lifecycle and the Bug Fix Lifecycle are independent, non-overlapping workflows under the same constitution, Fundamental Knowledge, testing methodology, concurrency rules and human authority. Defect correction within Story implementation or another established development or testing workflow, such as Nightly Net, remains governed by that workflow. There are no cross-lifecycle handoffs or shared stages, and the Bug Fix Lifecycle never becomes a way around Story governance.

### Expected Behavior

* Establish the expected behavior from authoritative sources: Fundamental Knowledge, approved Story artifacts, recorded registry decisions, existing tests and PO direction. Do not infer it from current defective behavior.
* Stop and obtain PO direction when the expected behavior cannot be established, or when the correction requires new product behavior, a change to approved requirements or acceptance criteria, or a new architectural decision.
* Correcting behavior recorded as `Known Behavior` is a transition out of that acceptance and requires explicit PO approval under the [Issue status rules](#issue-status-and-known-behavior).

### `/rdd-fix` — Investigate, Correct & Verify

Investigates a defect, establishes the expected behavior, corrects the defect and verifies the correction. Use it for a standalone defect, whether or not it is registered.

* **Direct Fix:** A standalone correction without temporary working documentation. It gets no Issue for the corrected defect unless the PO asks for one, and it needs no independent identifier, workspace or `/rdd-reconcile-fix`.
* **Documented Fix:** A standalone correction supported by a temporary fix workspace. It is for a defect that needs more than a direct correction, or when the PO requests one. Neither kind requires Story artifacts. A fix that a Superstory lists also follows its [order of work](#superstories).
* **Verification:** `TEST_METHODOLOGY.md` governs Bug Fix investigation and verification, failure classification, the 2-Strike Circuit Breaker and test status reporting: freedom of investigation, discipline of verification. There is no separate testing methodology for fixes.

### Fix Workspaces

* **Location:** `knowledge/ongoing/<version>/fixes/<problem-id>-<short-name>/` in the working version, where `<problem-id>` is the complete stable problem identity in the registry's existing convention (`Q-NNN` or `RB-NNN`). Do not add a version qualifier unless an existing project convention requires one. Create `fixes/` only when the first workspace is needed.
* **Identity:** A workspace reuses an existing Issue or Release Blocker identity. If an unregistered defect needs a workspace, first register it as an `Open` Issue under the registry rules. There is no Fix ID, Fix registry, Fix counter, mandatory phase artifact or fixed internal structure.
* **One workspace per problem:** Before creating a workspace, look for an existing one for the same problem identity and resume it instead.
* **Content:** Create only the working documents the correction needs. Keep them sufficient to resume across sessions or agents: problem identity, expected behavior and its source, evidence, current state, failed-attempt history and next action.
* **Temporary nature:** A workspace is a working area, not a historical archive. Ideally `fixes/` holds only unfinished work or work awaiting reconciliation. Keep original problem evidence in one location; a registry row may link to the workspace while it exists. When a fix is abandoned, the PO may discard its workspace manually; there is no cancellation workflow.

### `/rdd-reconcile-fix` — Fix Reconciliation & Workspace Removal

Closes a Documented Fix: it checks the workspace against the actual implementation and evidence, keeps what has lasting value and removes the workspace. It makes no PO-controlled status change and does not depend on deployment.

* **Input:** The problem identity of a Documented Fix. The PO decides when to invoke it. A Direct Fix has nothing to reconcile.

---

## 5. Concurrent Development & Session Context

* Multiple Stories and versions may be active simultaneously. The active Story belongs to the working session, not a machine, developer, or repository-wide pointer. Resolve explicit identities first; otherwise use unambiguous session context. `/rdd-specify` without `--story` always means a new Story. If uncertain, ask. Read the Story hub for persistent state rather than relying on chat history. Also read the Skill of the command in progress again, as the beginning of this document says. An active fix belongs to the working session in the same way; resolve it by problem identity and read its workspace, when one exists, for persistent state.
* Starting or switching Stories does not pause or change another Story. Pulls and merges do not change session identity or Story status. Pausing work is a Product Owner decision, not an automatic side effect.
* In distributed development, a designated Orchestrator, and nobody else, allocates new identities, and serializes Story and version registration and the allocation of new Issue and Release Blocker identities, against the agreed shared Git branch. Publish each Story reservation before handoff. The shared branch is the coordination source of truth; the Orchestrator is a role, not a specific computer. Solo development requires no separate coordinator.
* `/rdd-register-story` and `/rdd-specify` share the same allocation rules. Assigned participants can specify existing registered Stories. Other stages operate on existing Stories. In distributed mode, other participants obtain new Issue and Release Blocker identities from the Orchestrator rather than allocating them from independent working copies; this uses the existing registries and adds no locking or counter.
* Version transitions are coordinated against the agreed shared state, in distributed development by the designated Orchestrator. Git operations and integration of product changes remain under human control. Concurrent work does not authorize overwriting another participant's changes.

**Concurrent Workspace Isolation**

* Standard single-agent development uses the existing working directory and branch. Git worktrees are not required by default.
* Sequential agent sessions may reuse the same working directory and branch.
* Concurrent builders operating on separate computers or independent repository clones must use separate development branches. Additional Git worktrees are not required.
* When multiple builders concurrently modify the same local repository, each builder must operate in a separate Git worktree and on a separate development branch.
* Sessions that only prepare documents of different Stories may share one working copy, also with the one session that is changing code: each writes only in its own Story's folder, and shared files, new numbers and commits go through one coordinating session. The session that is changing code also writes the files its commands require; new numbers and commits still go through the coordinating session when there is one.
* Read-only agents do not require separate worktrees, provided the reviewed state remains stable throughout the analysis.
* If the required workspace isolation cannot be established, development must proceed sequentially.
* Integration remains subject to the existing RDD coordination and integration rules.

## 6. Version Lifecycle Operations

Version operations are outside the six-stage Story pipeline. They automate Knowledge organization, not strategic product governance, deployment, release readiness, or code integration.

### `/rdd-register-version` — Independent Version Registration

Registers a new development version beside the existing ones, from a Base Version that is named, or the first version without one. It moves no Story and changes no other version. It inherits problems under [Problem inheritance and synchronization](#problem-inheritance-and-synchronization). A hotfix version can coexist with longer-running development and retain independent decisions. Its steps are only in the Skill `rdd-register-version`; without that Skill, stop before any change and say how to add it, as the beginning of this document says.

### `/rdd-release-version` — Knowledge Transition After Product Release

The invocation records a product release already performed by the human team. It does not approve, execute, or verify that release. Open problems and incomplete implementation do not block this documentation operation.

It marks the source version `Released` and carries its unfinished work into another `In Development` version, an existing or a new one. For Stories whose implementation has begun and that are not closed, the Product Owner decides whether they are copied or left. Story 000 always stays ([§7](#7-existing-project-migration-story-000)). Do not mutate any files before resolving ambiguity and obtaining required Story dispositions. Its steps are only in the Skill `rdd-release-version`; without that Skill, stop before any change and say how to add it, as the beginning of this document says.

#### Problem inheritance and synchronization

Use the explicit base for registration and the selected source and destination for release. Match stable problem identity and original evidence reference. Evaluate recorded acceptance applicability separately. Carry applicable `Known Behavior` with its original identity, rationale, scope and evidence and decision links. Carrying it applies the PO's recorded decision within its scope. Omit acceptances explicitly outside the destination's scope. Preserve independent decisions across active versions and hotfixes.

| Source Issue | Destination absent | Destination unresolved | Destination `Resolved` | Destination `Known Behavior` |
|---|---|---|---|---|
| Unresolved | Carry the unresolved reference | Retain destination status | Retain `Resolved` | Retain acceptance and report material conflicts |
| `Resolved` | No new row | During `/rdd-release-version` only, apply authorized forward resolution with source provenance | Retain `Resolved` | Retain acceptance and present relevant resolution evidence for a PO decision |
| `Known Behavior` with established applicability | Carry the original identity, acceptance and evidence | Retain destination status and present the acceptance conflict | Retain `Resolved` and report incompatible evidence or decisions | Retain one matching record and report differences in decision or scope |

When `Known Behavior` applicability is uncertain or decisions conflict, preserve destination statuses and the original acceptance and evidence references. Record the unresolved matter in the existing version operation record or hub, report it to the PO, and complete the documentation operation. Leave an absent destination Issue unassigned where applicability is uncertain. These uncertainties create no Release Blocker and do not alter escalation for identity collisions or unrelated lifecycle ambiguities. An independently active destination blocker takes precedence over carrying an incompatible acceptance. Record the acceptance conflict and preserve the blocker. Never choose a decision by the newest date or highest version number.

For Release Blockers, carry unresolved references and synchronize unresolved and `Resolved` states as before, using the first two rows and first three destination states above. `Withdrawn` is a version-scoped classification decision. Preserve a withdrawn source record in its version without creating a new blocker in the destination, applying technical resolution propagation, or changing an independent destination classification. Retain a destination's `Withdrawn` decision as recorded. Any associated Issue follows the Issue matrix separately. An incompatible classification outside the Known Behavior exception still follows existing escalation rules.

Forward resolution assumes the human team has integrated the fix. Version operations do not inspect implementation, verify the fix or perform integration. Preserve source statuses and original evidence. Repair links when Stories move, and retain links to the original evidence and acceptance when Stories are copied. Match identity, provenance and decision on retry so completed writes, rows and pending conflict records are reused.

### `/rdd-rename-version` — Rename an In Development Version

Renames an existing RDD version recorded `In Development`, its folder, hub and version-scoped Sandbox cases, without losing its Stories, fix workspaces, registries, statuses, approvals, evidence or lifecycle progress. RDD version names and product versions are independent: the command never reads or changes a product version, package manifest, application version number, Git tag or release artifact. It is not registration, Story migration, release or a product change, and it requires no Reconcile. Its steps are only in the Skill `rdd-rename-version`; without that Skill, stop before any change and say how to add it, as the beginning of this document says.

### Version Operation Boundaries

Do not inspect or modify production code, schemas or runtime configuration, change Sandbox behavior, run tests, regenerate `tests/status/TEST-STATUS.md`, reassess completed work, deploy, execute Git operations or modify Fundamental. The only exceptions are `/rdd-rename-version` and, for artifacts that a release moves, `/rdd-release-version`: they repair structural references (links and path identifiers) in Fundamental without changing its content. `tests/status/TEST-STATUS.md` is the independent record of latest test execution results; migration preserves recorded Story evidence without revalidation. The human team retains all strategic release decisions.


---

## 7. Existing Project Migration (Story 000)

Story 000 brings the accumulated knowledge of an existing project into RDD without trusting it. It is outside the six-stage pipeline of [§3](#3-the-6-stage-execution-pipeline). `/rdd-migrate` starts and continues it, and the Product Owner approves its Charter, every unit, every disposition and its closure. Its rules (7.1 to 7.10), its procedure and its record templates are only in the Skill `rdd-migrate`. What other work must know:

* **Names.** `AGENTS.md` calls this Story "Story 0", its control hub the "migration control hub" and its Completion Assessment the "migration report".
* **Identity.** Story 000 is `knowledge/ongoing/<version>/stories/000-migration/`, one per project across every version directory. It always stays in the version where it was started, closed or not, and is never moved, copied, renumbered or reused. An interrupted one is resumed and finished in place, also when its version is `Released`: it becomes part of that version's historical record only when it is closed. Once closed, it is never reopened or resumed by any instruction, including the Product Owner's. Ordinary Stories are numbered from `001`.
* **No Story stages.** It has no specification, plan, tasks, implementation or reconcile stages and no `FR-*`, `AC-*` or `SC-*` artifacts. Story-lifecycle Skills do not process it.
* **Lock.** The directory `knowledge/ongoing/.000-migration.lock/` means that a migration session may be writing. Only the session that holds it changes Story 000, promotes to Fundamental or writes the migration's registry rows. A session that finds the lock held, or left behind, does not assume its owner stopped: takeover is decided by the Product Owner, who must name the lock instance, the current generation and its owner, and confirm that the owner's session, terminal or process has ended. While it exists, `/rdd-release-version` and `/rdd-rename-version` stop before any change and ask the Product Owner. Without it, and without taking it, a rename may rename the folder that contains Story 000, update its `Version` field and repair its links, and a release may repair its links. Hidden entries of `knowledge/ongoing/` are not versions.
* **Fundamental.** In one working copy, a promotion or withdrawal never runs at the same time as another workflow that writes Fundamental (`/rdd-reconcile`, `/rdd-reconcile-fix`, `/rdd-reconcile-methodology` or a direct documentation edit). The section `Migration status` of `knowledge/fundamental/README.md` lists each area as `established`, `not yet established` or `under re-verification`; only an established area is completely promoted. A statement replaced by the marker `Withdrawn pending re-verification` is not current knowledge; its original text and the reason are in Story 000. Only the Product Owner changes or retracts intent; confirmed intent not established as implemented is shown under `Confirmed intent (Product Owner, not established as implemented)` with its implementation status.
* **Release.** `/rdd-release-version` never moves or copies Story 000, never asks about it and does not stop because it is not closed.
