# RDD Development Methodology

This document is the RDD Core. It defines the universal development process and governs product-specific process extensions. [`AGENTS.md`](AGENTS.md) supplies the Project Constitution, and [`TEST_METHODOLOGY.md`](TEST_METHODOLOGY.md) governs testing policy, execution, verification and quality gates.

> **Constitutional Baseline:** All work in this repository is governed by [`AGENTS.md`](AGENTS.md). Every stage must comply with the constitution. This document defines the workflow, stage outputs and transition gates; the relevant Skills define execution instructions, and specialized knowledge defines domain-specific requirements. Report conflicts rather than silently choosing between sources.

---

## 1. Knowledge & Document Architecture

Project knowledge is divided into two strict categories:

* **`knowledge/ongoing/<version>/`** — Active discovery, story specs, technical plans, task slices, version tracking, and temporary fix workspaces.
* **`knowledge/fundamental/`** — Durable, verified truth about the product, architecture, design, and tests. Updated through reconciliation to reflect verified reality. Parallel Stories may encounter changes reconciled by other Stories; no session owns or freezes the shared Fundamental.

Standalone correction of product defects follows the [Bug Fix Lifecycle](#4-the-bug-fix-lifecycle); defect correction within Story implementation or another established workflow stays governed by that workflow. Documentation maintenance may proceed directly under `AGENTS.md` within existing authority boundaries. Other changes outside the Story Lifecycle that correct no defect require explicit PO authorization. None of these paths may bypass Story governance. Story 000, which the constitution calls Story 0, follows its dedicated migration protocol in [§7](#7-existing-project-migration-story-000).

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

The same-named `<version>.md` is authoritative for version status (`In Development` or `Released`). It records Base Version (if any), creation date, release date, and a linked Stories table with completion status. The table is a summary; each Story Control Hub is authoritative for its own progress. Registration adds a row, reconciliation marks closure, and version transitions update affected rows and record migration mappings. A version renamed by `/rdd-rename-version` also records its former names and the rename dates in an optional, informational field `Formerly` of its hub (for example `- **Formerly:** v3 (renamed 2026-12-19)`), outside the machine-readable contracts; it is never evidence that a rename was completed or interrupted. `fixes/` exists only while fix workspaces exist ([§4](#4-the-bug-fix-lifecycle)); the hub does not track them.

Multiple versions may be `In Development` concurrently. Version names do not determine lineage or working context. For new Stories, an explicit existing active version takes precedence; otherwise select the sole active version. If several are active, ask which one to use. Never implicitly create a version or select by highest number.

### Hub-and-Spoke Story Structure

Every feature development scope lives in its own folder under `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/` (or one level deeper, in a [Superstory](#superstories)) with a lightweight control hub and separate phase artifacts:

* **`<NNN>-<story-name>.md` (Control Hub):** Lightweight index holding the story title, active `+tags`, chronological stage status + links, and a summary of key decisions.
* **`01-spec.md`:** Functional requirements (`FR-*`), acceptance criteria (`AC-*`), applicable project-specific classifications, and edge cases (`/rdd-specify`).
* **`02-plan.md`:** Technical implementation plan, applicable slice-level project declarations, and deterministic QA behavioral contracts (`/rdd-plan`).
* **`02b-sandbox-notes.md`:** Approved Sandbox decisions and prototype references (`/rdd-sandbox`, when applicable).
* **`03-tasks.md`:** Thin vertical parent slices (`1.`, `2.`, ...) and sub-slices (`1.1`, `1.2`, ...) with parent-level verification targets (`/rdd-tasks`).
* **`04-reconcile.md`:** Closure audit comparing shipped reality against spec/plan and listing fundamental doc updates (`/rdd-reconcile`).

Story stage states are `Not Started`, `In Progress`, `Awaiting Approval`, and `Completed`; optional Sandbox may be `Skipped`. File existence does not establish completion. A Story is closed only when Reconcile is completed. Story 000 has its own stages and closes by the Product Owner's closure approval ([§7](#7-existing-project-migration-story-000)). Its full version-scoped path identifies it; only an authorized version transition may relocate and renumber it, with reference repairs and recorded provenance. Story 000 is excluded from this renumbering rule: it is never renumbered, even by an authorized version transition ([§7](#7-existing-project-migration-story-000)).

### Superstories

A **Superstory** groups related Stories under one goal. It is a folder `stories/<NNN>-<name>/`, numbered among the version's Stories, whose only own file is its hub `<NNN>-<name>.md`, without stages, artifacts or code of its own. Its **parts** are complete Stories at `stories/<NNN>-<name>/<NNN>-<story-name>/`. That full path is a part's identity, and every Story rule applies unless stated here. Nesting is one level: neither a Superstory nor Story 000 is ever a part. A part's Sandbox case mirrors the nesting. All of it works sequentially in one chat.

* **Hub.** The fields `Name`, `Version` and `Closure`; `## Goal`; `## Shared Decisions`, each dated; `## Parts`, the table `Part`, `Depends on`, `Status` in the intended order; and `## Current State`, at most one line for each part or listed fix that runs or waits, overwritten and never a log. A session changes only its own row and line and re-reads the hub immediately before writing.
* **Part numbers** start at `001` and continue from the highest number in the table, which may belong to a part without a folder. None is reused.
* **Status.** `Proposed`: awaits the PO's approval. `Not Started`: approved, no stage begun. `In Progress`: a stage has begun and Reconcile is not `Completed`. `Paused`: in progress, stopped by the PO. `Completed`: Reconcile is. `Removed`: removed or declined by the PO, with date and reason. A part's own hub is authoritative for its stages, and the table copies it; the table is authoritative for the list, order, dependencies, `Proposed`, `Paused` and `Removed`.
* **Dependencies** name parts by number and fixes by Issue or Release Blocker ID. A fix so named is **listed**. A part is finished when `Completed`, a fix when its record is `Resolved` and it has no workspace. A `Removed` dependency is unfinished until the PO decides.
* **Approval.** Each part needs the PO's approval; naming it in a request is that approval. An agent's suggestion is `Proposed` and gets no folder. None of this approves a specification, plan or tasks.
* **Closure.** `Closure` reads `Closed <date>` while every row is `Completed` or `Removed` and at least one is `Completed`, otherwise `Not Closed`. An unreadable status prevents closure; if every row is `Removed`, ask the PO. It is evaluated whenever a part is reconciled, added, approved, declined or removed, without approval. The version's Stories table has one row for the Superstory, `Completed` only while it is closed, and none for its parts. Closure settles no Issue or Release Blocker.

**Working on a part.** Every command reads the Superstory hub first and takes a conflict between a shared decision and the part's artifacts to the PO. In the same invocation it updates the part's row, keeping an annotation that still applies, its line and, when affected, `Closure` and the version's row. A stage command given a Superstory's path stops and lists its parts. Asked to continue a Superstory, a session first states its goal, shared decisions, parts, what runs or is paused and why, what waits for the PO and the next action. `/rdd-sync-superstory` restores what the hub copies. `/rdd-superstory` creates and changes a Superstory, or turns a Story whose Implement is `Not Started` into one, as its part `001`, an authorized relocation.

**Order of work.** Parts' documents may be prepared in parallel, also ahead of an unfinished dependency when the PO asks. **One implementation runs at a time** among the parts and listed fixes of an unclosed Superstory; other Stories and unlisted fixes follow [§5](#5-concurrent-development--session-context) unchanged.

* A part holds the place from the start of Implement until its Reconcile is `Completed` or it is paused or removed; a listed Direct Fix from its first correction until verified; a listed Documented Fix until `/rdd-reconcile-fix` has removed its workspace. A fix that the PO stops earlier is unfinished. Investigation is always allowed.
* A command that would start a second implementation, or implement a part with an unfinished dependency, stops, names the cause and asks the PO. It also asks when a listed fix is `Open` and no record says whether it runs.
* **Pause.** Only the PO pauses a part, at a stable checkpoint. Its row then reads `Paused (<date>: <reason>; waits for 003)`, and what it waits for joins its dependencies. Its stages, slices, evidence and failed-attempt counts stay unchanged. No command replaces `Paused` until the part is resumed, completed or removed. It resumes when the PO asks, the place is free and what it waited for is finished.
* **Document check.** Whenever `/rdd-implement` begins or continues a part, it first checks what its plan and remaining slices rely on against current code and Fundamental, and records one line. What no longer holds returns to its owning stage. Stale evidence is produced again.

**Removal.** Only the PO removes or restores a part. Its row and folder stay, no command continues it, and no code is reverted: report existing code and dependent parts first and record the decision.

### Version-Level Registries

* **`knowledge/ongoing/<version>/RELEASE-BLOCKERS.md`:** Track release-blocking questions and issues, with stable references from the Story. Only the Product Owner (PO) may designate or withdraw a Release Blocker. New Release Blockers use stable IDs (`RB-007`); existing identifiers are preserved and never renumbered. Release Blocker settlement requires the Product Owner to accept appropriate verification evidence within the applicable version, or the agreed forward resolution propagation in [§6](#6-version-lifecycle-operations). Release, publication, installation, or delivery is not a condition of settlement.
* **`knowledge/ongoing/<version>/ISSUES.md`:** Track non-blocking Issues and questions with stable IDs (`Q-042`). Agents may register new Issues as `Open`. Only the PO may defer an Issue to another version. Keep the original evidence in one location and link it from the registry. Status is version-specific. Story closure leaves Issue status unchanged unless its own evidence and authority support a transition. Released registries retain their historical statuses, with necessary reference repairs permitted.
* **Problem identity:** An Issue or Release Blocker ID identifies one problem; an inherited row keeps the same identity across versions. Resolve an identity in the working version's registries. If it matches more than one record or registry, or an existing identifier is ambiguous, ask rather than guess.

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

**Status of the layer.** The record layer is optional, best-effort and informational. It is not a dependency of any workflow, a workflow engine or a correctness mechanism. No command, approval, navigation or access to a file depends on a record being recognized, readable or valid, and a reader never approves, closes, resolves, withdraws or releases anything. Markdown stays the single source of truth: there are no sidecar files, caches or generated status files. A record that cannot be read leaves its file an ordinary file, and software shows no state for it, never an invented or defaulted one. The contracts are selected by the project's methodology version, exactly; a version without a contract set has none. No earlier format is recognized and no document is converted, repaired or rewritten to meet a contract.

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

**Agent self-validation.** Keeping these records in form is the agent's routine work, not the Product Owner's. At the end of each lifecycle stage that wrote or changed a contracted record, after the records are updated and before control returns to the Product Owner or passes to another stage, run `rdd validate` once, when it is available and its report says that record-contract conformance was examined. Read only the record warnings that concern documents created or modified in the current scope. Correct each unambiguous formatting violation yourself, preserving meaning, recorded states, evidence, decisions, approvals and authority boundaries; if you corrected anything, run `rdd validate` once more. Do not validate after every edit, repair unrelated or historical documents, invent missing state or make a semantic change. If validation is unavailable or a violation cannot be corrected safely, continue without blocking the workflow and say so briefly in the stage report; escalate only when a genuine Product Owner decision is needed. A clean validation is a check of form, never an approval.

---

## 2. Tags & Showrunner Governance

### Tag Resolution (`+<tag>`)

* Any `+<tag>` argument identifies an existing file or folder under `knowledge/fundamental/`; there is no separate tag registry.
* Resolve tags before execution. If a tag is missing, **halt immediately** and report `unknown tag: <tag>`. If resolution is ambiguous or tags conflict, halt and ask the PO.
* Apply hierarchical specificity: a child tag takes precedence over its parent along the same path. Load relevant indexes, files and necessary dependencies progressively, following the active Skill and `AGENTS.md`.
* Maintain `Relevant tags` in the Story hub across stages, adding newly discovered relevant knowledge. Do not indiscriminately load unrelated branches.

### Showrunners (`knowledge/fundamental/show-runners/`)

* Projects may define dedicated Show-Runners for relevant products, user groups or delivery surfaces, defending their users and product promises. The project defines profiles and applicability in `knowledge/fundamental/show-runners/README.md`. Where no profile applies, no Show-Runner review is required; an unavailable required reviewer is not an exemption.
* When Show-Runners are configured, read `knowledge/fundamental/show-runners/README.md` once per session before the first applicable scope. Present the relevant Show-Runner brief before planning substantial work. Independent reviews use a separate fresh context, not the builder’s reasoning.
* Record independent Show-Runner findings and Product Owner decisions in the relevant Story. Apply the [Issue status rules](#issue-status-and-known-behavior) when comparing findings against existing decisions or registering new Issues. Reconcile approved durable product decisions into Fundamental Knowledge. Show-Runner profiles contain standing product principles, not execution history or decision journals. Profile changes require explicit Product Owner approval.

---

## 3. The 6-Stage Execution Pipeline

This pipeline is the Story Lifecycle for product evolution. Product correction follows the [Bug Fix Lifecycle](#4-the-bug-fix-lifecycle).

**Pipeline Flow:** `1. /rdd-specify` (`01-spec.md`) → `2. /rdd-plan` (`02-plan.md`) → `3. /rdd-sandbox` (project-defined isolated Sandbox, optional) → `4. /rdd-tasks` (`03-tasks.md`) → `5. /rdd-implement` (Code + Tests) → `6. /rdd-reconcile` (`04-reconcile.md`)

### Product Methodology Integration

The effective development process combines the RDD Core with active, applicable and compatible obligations from the project-owned [`PRODUCT_METHODOLOGY.md`](PRODUCT_METHODOLOGY.md). Product obligations must respect the constitution, RDD lifecycle, approval and quality gates, Skill responsibilities, testing governance and execution permissions. Verification can be added within those boundaries. Use the existing stages, including optional Sandbox, and their approvals. An additional approval checkpoint applies only when an explicitly approved product obligation requires it and it complies with governing rules.

Identify the affected scope, check the current Product Methodology for matching obligations and load only relevant references. Recheck applicability at stage handoffs, on resumption, and when scope or governing instructions change. Apply deferred obligations only when their explicitly approved activation conditions are demonstrably met, including any required Product Owner decision. If applicability or activation is materially unclear, ask the Product Owner. An empty Product Methodology adds no work, artifacts or approvals. Inactive and out-of-scope obligations add no deliverables or checks.

Use these integration points when an obligation applies to the current work:

* **Specify** identifies obligations and their impact on scope, requirements or acceptance. Use their identifiers or names in `01-spec.md`.
* **Plan** maps applicable obligations to required actions, checkpoints and verification in `02-plan.md` within testing governance.
* **Sandbox**, when performed, applies relevant design and interaction obligations and captures decisions or evidence in `02b-sandbox-notes.md`. Use the existing Plan–Sandbox refinement loop for changes to approved scope or design, and the optional implementation iteration of Stage 5 for refinement after implementation has begun.
* **Tasks** maps the required actions and verification to the responsible slices or existing checkpoints in `03-tasks.md`. Check coverage before handing off to Implement.
* **Implement** performs the assigned work and verification at the approved checkpoints and records evidence in the existing Story execution record.
* **Reconcile** confirms applicable obligations against actual evidence and records outcomes in `04-reconcile.md` before closing the Story.

When a conflict, newly applicable obligation, scope change or unavailable verification affects approved work, identify the obligation and the evidence or governing rule at issue. Use existing Story records, escalation rules and stage approvals to resolve it. Keep the affected checkpoint open while a mandatory obligation due there remains unfulfilled or its required verification is unavailable. Preserve recorded approvals and evidence, and route any required revisions through the existing stages.

For an authorized direct change, identify relevant obligations before editing. When an obligation applies, perform and verify the required actions and record the outcome in the ordinary change record or handoff. Scale the work to the change and follow the same escalation and completion rules. Direct changes require no Story or phase artifacts under this section. A Bug Fix follows the same rules as an authorized direct change and records outcomes in its fix workspace when one exists. Administrative registration, version transitions and methodology maintenance retain their defined boundaries.

### Optional Stage 0: `/rdd-register-story` — Story Registration

Reserve a Story identity without research or specification. Accept a free-form title and optional target version; allocate the next numeric prefix (highest existing + 1, starting at `001` when empty; Story 000, `000-migration`, is the migration exception under [§7](#7-existing-project-migration-story-000)). Create the same-named Control Hub and empty `01-spec.md`, initialize all six stages as `Not Started`, and add the Story to the Version Control Hub. Registration is optional; `/rdd-specify` can perform it directly. With `--superstory <identity>`, here and in `/rdd-specify`, the Story becomes a [part](#superstories).

### Stage 1: `/rdd-specify` — Discovery & Specification

* **Goal:** Define *what* is being built and *why* without writing implementation code.
* **Actions:**
  1. Resolve any `+<tag>` parameters using Section 2.
  2. Resolve a new Story or an explicitly registered Story (`/rdd-specify --story <story-identity> <requirements>`). Register new Stories using the same rules as `/rdd-register-story`; never allocate another identity for an existing Story. Initialize the hub before discovery and mark Specify `In Progress`.
  3. Use the automatically loaded `AGENTS.md`, relevant `knowledge/fundamental/` docs, and existing target modules.
  4. Clarify material ambiguities with the PO and register issues according to Section 1.
  5. Create or update `01-spec.md` and the existing Story hub; preserve recorded progress.
* **Gate:** Wait for product owner approval of `01-spec.md` before moving to `/rdd-plan`.

### Stage 2: `/rdd-plan` — Technical Architecture & QA Scenario Design

* **Goal:** Design *how* the feature fits the codebase and lock down deterministic QA scenarios in advance.
* **Actions:**
  1. Read `<NNN>-<story-name>.md`, `01-spec.md`, `AGENTS.md`, applicable project knowledge and registries, and `TEST_METHODOLOGY.md`. Inspect the relevant execution evidence before selecting tests. Use `tests/README.md` for runner and discovery details.
  2. Specify exact changes across affected architectural components, interfaces, data models, dependencies and applicable project-specific requirements.
  3. Apply the **Test Pyramid Gate** from `TEST_METHODOLOGY.md`. Classify the surface area and define the required deterministic behavioral contracts (`SC-*`), verification layers and scenario budget according to that document. Map verification to the affected surface, and keep slice checks apart from Full Tests and from commit, push and release checks.
  4. Write `02-plan.md` and update `<NNN>-<story-name>.md`.
* **Gate:** Wait for product owner approval of `02-plan.md` before moving to `/rdd-sandbox` or `/rdd-tasks`.

### Stage 3: `/rdd-sandbox` *(Optional)* — Interactive UI Prototyping

* **Goal:** Experiment with unfamiliar interactions or technical approaches before committing to production code.
* **Actions:**
  1. Build self-contained prototypes exclusively inside the project-defined isolated Sandbox root, organized by `<version>/<NNN>-<story-name>/` (up to 2–3 variants when exploring alternatives). Establish the root with PO approval before use if not configured.
  2. Validate applicable interaction, usability, performance and technical feasibility criteria with the product owner.
  3. Record approved prototype decisions in `02b-sandbox-notes.md` without modifying production packages.
* **Skipping Sandbox:** Only the Product Owner's explicit decision skips Sandbox; an agent never assumes it. The agent that receives the decision, during Plan or in the Sandbox stage, records `Skipped` in the Story hub. No separate `/rdd-sandbox` invocation is required to record it: when Sandbox is skipped during Plan, `/rdd-tasks` may follow directly once `02-plan.md` is approved. The states of an implementation iteration (Stage 5) are unchanged.
* **Gate:** If approved Sandbox decisions require changes to the existing plan, return to `/rdd-plan` within the same Story. Revise the plan, obtain Product Owner approval, and repeat `/rdd-sandbox` as necessary. This iterative cycle may continue until the plan and Sandbox are aligned. Once approved, proceed to `/rdd-tasks`. Never invoke `/rdd-specify` as part of this iteration. The Story identity and directory must remain unchanged. Sandbox is also where the optional implementation iteration of Stage 5 begins.

### Stage 4: `/rdd-tasks` — Thin Vertical Slice Decomposition

* **Goal:** Break `02-plan.md` into small, independently demoable, end-to-end vertical slices.
* **Actions:**
  1. Decompose work into numbered parent slices (`1.`, `2.`, ...) and, where complex, nested sub-slices (`1.1`, `1.2`, ...).
  2. Each slice explicitly declares:
     * Affected data and applicable project-defined classifications (or `"none"`).
     * Affected components, interfaces, applicable product obligations, and dependencies.
     * **Parent-Slice Verification Target:** Unit/component tests, applicable project guard checks, and exact Scenario IDs (`SC-*`) unlocked by that parent slice. Name the narrowest checks that prove the slice, with one duration estimate, under *Parent Slice verification* in `TEST_METHODOLOGY.md`. State the estimate of Full Tests once, separately from the slices, for information.
  3. Write `03-tasks.md` and update `<NNN>-<story-name>.md`.
* **Gate:** Verify complete coverage of approved `FR-*`, `AC-*` and `SC-*` across parent slices before implementation.

### Stage 5: `/rdd-implement` — Dual-Mode Slice Execution & Verification

* **Invocation Modes:**
  * `/rdd-implement` (no arguments): Executes all remaining unchecked parent slices in `03-tasks.md` sequentially.
  * `/rdd-implement <slice-id-or-name>`: Executes only the targeted parent slice and stops. If no slice then remains, Full Tests follows.
* **Execution Cycle per Parent Slice:**
  1. **Implement Sub-Slices Sequentially:** Complete all sub-slices (`1.1`..`1.n`) in code without pausing to run E2E suites or showrunners mid-slice.
  2. **Implement & Run Mapped Tests (Parent-Slice Gate):** Write/update and run the exact unit/component tests, guard checks, and `SC-*` scenarios mapped to the parent slice in `03-tasks.md`. These checks are the maximum as well as the minimum; `TEST_METHODOLOGY.md` governs additions, broad runs and time.
  3. **Execution Discipline:** Follow the execution, evidence and resource constraints in `AGENTS.md` and the deterministic execution rules in `TEST_METHODOLOGY.md`.
  4. **Failure Gate:** Apply the Implement 2-Strike Circuit Breaker defined by `AGENTS.md` and `TEST_METHODOLOGY.md`. Stop and report when the limit is reached; Nightly Net is a separate testing mode, not an exception during Implement.
   5. **Showrunner Review:** After the required tests pass, conduct an independent Show-Runner review for each user-facing Parent Slice with applicable profiles, following the Show-Runner protocol and `AGENTS.md`. Fix constitutional violations and reverify before completion. Record findings and decisions, cite applicable acceptances and present findings that require a new PO decision under the [Issue status rules](#issue-status-and-known-behavior). If independent execution is unavailable, report the limitation and obtain PO direction before completing the applicable review gate. Do not impersonate an independent reviewer.
  6. **Check Off & Sync:** Once required verification and review decisions are satisfied, mark the parent slice complete in `03-tasks.md` and update `<NNN>-<story-name>.md`.
* **Full Tests:** When no unchecked parent slice remains, in either mode, run Full Tests under `TEST_METHODOLOGY.md` as a separate step. Implement becomes `Completed` only when its gate there is satisfied.
* **Optional Implementation Iteration (Sandbox → Tasks → Implement → Sandbox):** After implementation has begun, the Product Owner may authorize a return to `/rdd-sandbox` within the same Story to refine the solution and to add or revise Tasks.
  1. **Authorization.** Only the Product Owner's explicit authorization returns the Story from Implement to Sandbox; an agent never decides it. An iteration never invokes `/rdd-specify`, creates a Story or changes the Story identity. Record the authorization (quoted), the reason, the date and the expected affected slices as a numbered iteration in `02b-sandbox-notes.md`, and reference it in the Story hub.
  2. **Preservation.** Completed slices stay checked, and implementation changes, verification evidence, review decisions and the iteration history are preserved. During the iteration the hub shows the states below. The Plan–Sandbox loop still applies: if the iteration's Sandbox decisions require changes to requirements or the plan, return to `/rdd-plan` within the same Story under the Stage 3 gate.
  3. **Tasks.** Preparation of Tasks does not begin while Sandbox is `In Progress`, although the Tasks stage already reads `In Progress`. Completing Sandbox depends only on the approval of the Sandbox. When the iteration's Sandbox is `Completed`, `/rdd-tasks` may add parent slices (their numbers continue the existing numbering) and revise only the slices the iteration affects. Unrelated completed slices are neither reopened nor reset. A completed slice that the iteration affects is reopened or followed by an explicit rework slice, as the Product Owner approves. Coverage of `FR-*`, `AC-*` and `SC-*` is verified again for the revised breakdown.
  4. **Implement and reverify.** `/rdd-implement` executes the added or revised slices under the unchanged rules of this stage. Completed implementation that the iteration affects is reverified at its parent-slice gate (tests and applicable review); stale passing evidence is not reused after a relevant change. Earlier Full Tests evidence is stale.
  5. **Closure.** An iteration ends when Sandbox, Tasks and Implement are `Completed` again; a further iteration repeats the loop on a new explicit authorization. `/rdd-reconcile` remains the final stage: it starts only when no iteration is open and its existing completion requirements are satisfied.

  The stage states of an iteration are:

  | Event | Sandbox | Tasks | Implement |
  |---|---|---|---|
  | The Product Owner authorizes the iteration | `In Progress` | `In Progress` | `In Progress` (paused) |
  | The revised Sandbox is approved | `Completed` | `In Progress` | `In Progress` (paused) |
  | The revised Tasks are presented | `Completed` | `Awaiting Approval` | `In Progress` (paused) |
  | The revised Tasks are approved | `Completed` | `Completed` | `In Progress` (may resume) |

### Stage 6: `/rdd-reconcile` — Reality Audit & Story Closure

* **Invocation Modes:**
  * `/rdd-reconcile` (default): Executes directly without an additional reconciliation approval gate, subject to PO-reserved decisions and constitutional constraints.
  * Proposal mode (`/rdd-reconcile --propose`, or an unambiguous natural-language request from the Product Owner to see the proposed changes first): Presents proposed Fundamental edits for approval before applying them. Do not mark the Story reconciled until the approved updates are applied.
* **Actions:**
  1. Audit implemented code and tests against `01-spec.md` and `02-plan.md` (`Implemented`, `Changed`, `Partial`, `Deferred`, `Dropped`). Require the Full Tests evidence of Stage 5. Verify against actual implementation; never describe planned or deferred work as current truth.
  2. Update version tracker entries tied to this Story under the [registry rules](#version-level-registries). Cite applicable `Known Behavior` Issue IDs separately from requirement outcomes and test results.
  3. Synchronize durable architectural, product, and test updates into `knowledge/fundamental/`, respecting each document’s purpose and structure. Reconcile existing statements instead of accumulating duplicates; preserve unresolved work in Ongoing.
  4. Write `04-reconcile.md`, mark Reconcile `Completed` in `<NNN>-<story-name>.md`, mark the Story completed in the Version Control Hub, and report any remaining open release blockers for `<version>`.


---

## 4. The Bug Fix Lifecycle

**Lifecycle Flow:** `/rdd-fix` (investigate, correct, verify) → `/rdd-reconcile-fix` (Documented Fix only, when the PO invokes it)

A Bug Fix restores previously established expected behavior; a Story changes or extends it. The Story Lifecycle and the Bug Fix Lifecycle are independent, non-overlapping workflows under the same constitution, Fundamental Knowledge, testing methodology, concurrency rules and human authority. Defect correction within Story implementation or another established development or testing workflow, such as Nightly Net, remains governed by that workflow. There are no cross-lifecycle handoffs or shared stages, and the Bug Fix Lifecycle never becomes a way around Story governance.

### Expected Behavior

* Establish the expected behavior from authoritative sources: Fundamental Knowledge, approved Story artifacts, recorded registry decisions, existing tests and PO direction. Do not infer it from current defective behavior.
* Stop and obtain PO direction when the expected behavior cannot be established, or when the correction requires new product behavior, a change to approved requirements or acceptance criteria, or a new architectural decision.
* Correcting behavior recorded as `Known Behavior` is a transition out of that acceptance and requires explicit PO approval under the [Issue status rules](#issue-status-and-known-behavior).

### `/rdd-fix` — Investigate, Correct & Verify

* **Input:** An existing Issue or Release Blocker ID, a reference to existing documentation, a natural-language defect report, or screenshots and other evidence. A registered problem is not a prerequisite.
* **Working version:** Resolve it only when version-specific information or operations require it, such as reading or updating a registry, registering an Issue or using a fix workspace. Resolve it as for Stories (explicit active version, otherwise the sole `In Development` version; ask if several are active).
* **Direct Fix:** A standalone correction without temporary working documentation. Investigate, implement and verify directly. It needs no Issue registration, independent identifier, workspace or `/rdd-reconcile-fix`. Report the outcome in the ordinary change record or handoff. When the fix starts from an existing problem record, update it only within the [registry rules](#version-level-registries).
* **Documented Fix:** A standalone correction supported by a temporary fix workspace. Use one when the defect requires substantial investigation, multiple implementation steps, persistent working context across sessions or agents, or significant documentation reconciliation, or when the PO requests one. A Direct Fix may become a Documented Fix during the work. Neither kind requires Story artifacts. A fix that a Superstory lists also follows its [order of work](#superstories).
* **Verification:** `TEST_METHODOLOGY.md` governs Bug Fix investigation and verification, failure classification, the 2-Strike Circuit Breaker and test status reporting: freedom of investigation, discipline of verification. There is no separate testing methodology for fixes. A Direct Fix that reaches the failure limit stops for PO direction; it does not automatically create documentation or register an Issue. Show-Runner review is optional for Bug Fixes and takes place only when the PO requests it.

### Fix Workspaces

* **Location:** `knowledge/ongoing/<version>/fixes/<problem-id>-<short-name>/` in the working version, where `<problem-id>` is the complete stable problem identity in the registry's existing convention (`Q-NNN` or `RB-NNN`). Do not add a version qualifier unless an existing project convention requires one. Create `fixes/` only when the first workspace is needed.
* **Identity:** A workspace reuses an existing Issue or Release Blocker identity. If an unregistered defect needs a workspace, first register it as an `Open` Issue under the registry rules. There is no Fix ID, Fix registry, Fix counter, mandatory phase artifact or fixed internal structure.
* **One workspace per problem:** Before creating a workspace, look for an existing one for the same problem identity and resume it instead.
* **Content:** Create only the working documents the correction needs. Keep them sufficient to resume across sessions or agents: problem identity, expected behavior and its source, evidence, current state, failed-attempt history and next action.
* **Temporary nature:** A workspace is a working area, not a historical archive. Ideally `fixes/` holds only unfinished work or work awaiting reconciliation. Keep original problem evidence in one location; a registry row may link to the workspace while it exists. When a fix is abandoned, the PO may discard its workspace manually; there is no cancellation workflow.

### `/rdd-reconcile-fix` — Fix Reconciliation & Workspace Removal

* **Input:** The problem identity of a Documented Fix. The PO decides when to invoke it. A Direct Fix has nothing to reconcile.
* **Independence from delivery:** Reconciliation is independent of deployment and external verification. Pending external verification does not prevent reconciliation and workspace removal once the fix's own required implementation verification is complete.
* **Actions:**
  1. Review the workspace against the actual implementation and verification evidence.
  2. Identify genuinely durable knowledge and update Fundamental Knowledge where necessary. The fact that a defect once existed is not itself durable knowledge. If no Fundamental change is necessary, record no change; do not manufacture one.
  3. Update applicable problem records within existing authority boundaries. Reconciliation does not settle a Release Blocker, assign or end `Known Behavior`, defer a problem or make any other PO-controlled status change.
  4. Preserve what must outlive the workspace: existing problem records, outstanding obligations (including pending external verification) in existing tracker records when applicable, regression tests, recorded test results, and durable Fundamental Knowledge. Do not create defect reports, defect archives, postmortems or separate detailed Issue directories.
  5. Repair references that would otherwise point into the removed workspace.
  6. Remove the workspace as the mandatory final action, and remove `fixes/` if it becomes empty.
* **Gate:** If reconciliation cannot be completed safely, for example because the fix's own verification evidence is missing or a PO decision is pending, retain the workspace and report the reason.
* Workspace removal does not imply Issue resolution, Release Blocker settlement, deployment or external verification. Existing Release Blocker settlement requirements are unchanged.

### Version Lifecycle Integration

Independent version registration never copies or inherits fix workspaces; problem registry inheritance is independent of them. `/rdd-release-version` automatically moves every existing fix workspace to the selected destination under [§6](#6-version-lifecycle-operations), so a completed transition leaves no fix workspace in the released source. A reconciled fix needs no migration because its workspace has already been removed. A fix workspace is not a release gate.

---

## 5. Concurrent Development & Session Context

* Multiple Stories and versions may be active simultaneously. The active Story belongs to the working session, not a machine, developer, or repository-wide pointer. Resolve explicit identities first; otherwise use unambiguous session context. If uncertain, ask. Read the Story hub for persistent state rather than relying on chat history. An active fix belongs to the working session in the same way; resolve it by problem identity and read its workspace, when one exists, for persistent state.
* Starting or switching Stories does not pause or change another Story. Pulls and merges do not change session identity or Story status. Pausing work is a Product Owner decision, not an automatic side effect.
* In distributed development, a designated Orchestrator serializes Story and version registration, and the allocation of new Issue and Release Blocker identities, against the agreed shared Git branch. Publish each Story reservation before handoff. The shared branch is the coordination source of truth; the Orchestrator is a role, not a specific computer. Solo development requires no separate coordinator.
* `/rdd-register-story` and `/rdd-specify` share the same allocation rules. Only the Orchestrator allocates new identities in distributed mode; assigned participants can specify existing registered Stories. Other stages operate on existing Stories. In distributed mode, other participants obtain new Issue and Release Blocker identities from the Orchestrator rather than allocating them from independent working copies; this uses the existing registries and adds no locking or counter.
* Version transitions are coordinated against the agreed shared state. Git operations and integration of product changes remain under human control. Concurrent work does not authorize overwriting another participant's changes.

**Concurrent Workspace Isolation**

* Standard single-agent development uses the existing working directory and branch. Git worktrees are not required by default.
* Sequential agent sessions may reuse the same working directory and branch.
* Concurrent builders operating on separate computers or independent repository clones must use separate development branches. Additional Git worktrees are not required.
* When multiple builders concurrently modify the same local repository, each builder must operate in a separate Git worktree and on a separate development branch.
* Read-only agents do not require separate worktrees, provided the reviewed state remains stable throughout the analysis.
* If the required workspace isolation cannot be established, development must proceed sequentially.
* Integration remains subject to the existing RDD coordination and integration rules.

## 6. Version Lifecycle Operations

Version operations are outside the six-stage Story pipeline. They automate Knowledge organization, not strategic product governance, deployment, release readiness, or code integration.

### `/rdd-register-version` — Independent Version Registration

Accept an explicit new version name. If no registered versions exist under `knowledge/ongoing/`, including when the directory is absent or empty, register the initial version without a Base Version. Otherwise, require an explicit existing Base Version (e.g. `/rdd-register-version Create v1.1 based on v1`). Initialize the Version Control Hub and registries, with status `In Development`, and an empty `stories/` directory. For the initial version, record Base Version as `—` and initialize empty registries without inheritance. For subsequent versions, inherit from the explicitly designated base alone under [Problem inheritance and synchronization](#problem-inheritance-and-synchronization). Never migrate Stories, Sandbox cases or fix workspaces, scan other versions for prior migrations, or change another version's status. Do not create `fixes/`. A hotfix version can coexist with longer-running development and retain independent decisions.

### `/rdd-release-version` — Knowledge Transition After Product Release

The invocation records a product release already performed by the human team. It does not approve, execute, or verify that release. Open problems and incomplete implementation do not block this documentation operation.

**Resolve source and destination before mutation:**

* Use the explicitly identified active source version, or the sole `In Development` version. Ask if the source is ambiguous.
* With no other active version, initialize a successor using the next major integer by default (e.g. `v1` → `v2`, `v1.1` → `v2`) or the explicitly requested name. Record the source as Base Version. Ask if the name is ambiguous or already exists.
* With exactly one other active version, use it as destination without creating a new version.
* With two or more other active versions, ask the PO to choose one unless already explicitly selected. Do not mutate any files before resolving ambiguity and obtaining required Story dispositions.

**Story migration:**

| Recorded state | Action |
|---|---|
| Implementation not started (including Registered, Specify, Plan, Sandbox, Tasks) | Move automatically |
| Implementation started, Reconcile not completed (including Implement completed) | PO chooses Copy or Leave |
| Reconcile completed | Leave in source |

Story 000 is classified by its recorded closure, not by this table, and is never renumbered ([§7](#7-existing-project-migration-story-000)). A Superstory is classified by its parts: closed, it stays; with no part completed or begun, it moves whole; otherwise it is divided, and the PO makes one Copy or Leave decision for all begun parts.

Use documented stage states; ask if contradictory. Do not inspect production code or rerun tests. Allocate new destination numbers sequentially from the highest existing prefix + 1, preserving source order. Rename directories and same-named hubs; move or copy corresponding version-scoped Sandbox cases consistently. Preserve approvals, stage states, task checkboxes, test evidence and decisions. Copied Stories retain an `Origin Story` link; historical references to the original remain unchanged. Repair all affected links for moved artifacts, including in released versions, without rewriting historical content. Preserve stable problem identities. Update both Version Control Hubs and record migration mappings.

**Fix workspace migration:** Automatically move every existing fix workspace from the source `fixes/` to the destination `fixes/`, without per-workspace approval and with no Copy or Leave option. Preserve the stable problem identity, workspace name and contents, progress, verification evidence and failed-attempt counts, and repair affected references. A completed transition leaves no fix workspace in the released source. Report an identity or destination conflict without overwriting or silently merging work; if existing registry or version rules leave a conflict unresolved, stop and report it to the PO. A workspace whose problem identity has no corresponding record in the destination registries is an unresolved migration conflict: stop the release before mutation and report it. Do not restore records, change inheritance rules or discard the workspace.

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

**Finalize:** Update destination summaries, keep destination `In Development`, record transition details and mark source `Released` with the recorded release date (or command date if unspecified). Preserve the historical snapshot except agreed Story relocation, fix workspace migration, transition metadata and necessary reference repairs. Check documentation consistency only. Report moved, copied and retained Stories, moved fix workspaces, inherited problems, propagated resolutions and carried or pending acceptances. Do not repeat completed migrations; report and resume interrupted transitions from recorded mappings without allocating duplicates.

### `/rdd-rename-version` — Rename an In Development Version

Renames an existing RDD version recorded `In Development`, its folder, hub and version-scoped Sandbox cases, without losing its Stories, fix workspaces, registries, statuses, approvals, evidence or lifecycle progress. RDD version names and product versions are independent: the command never reads or changes a product version, package manifest, application version number, Git tag or release artifact. It is not registration, Story migration, release or a product change, and it requires no Reconcile.

* **Input.** The target name is always explicit. The source is the explicitly named version (`<source> to <target>`), or the sole `In Development` version when none is named; with several active versions and no source, refuse and ask. A single name is the target. Do not ask for confirmation when source and target are unambiguous and every check holds (for example, with `v3` as the only active version, the prompt `v2.1` is enough).
* **Refusals, each leaving the project byte-for-byte unchanged:** missing target; several active versions and no source; no active version; a source that does not exist or is not `In Development`; a target that already exists (ignoring letter case, including any entry of `knowledge/ongoing/`) or violates the naming rules (a safe directory name usable unencoded in a Markdown link: no separator, control character, leading `.`, whitespace or `[ ] ( ) < > # ? %`, and no collision with a required entry); an ambiguous prompt; an unreadable source status; the Story 000 migration lock; an occupied or ambiguous Sandbox destination; a document that must be repaired and cannot be read or written as text. Every check runs before the first write.
* **Effect.** The folder, the same-named hub and the Sandbox case directory are renamed, the hub's and registries' titles are updated, a `Formerly` record is written, and **structural references** (Markdown links and their mirroring text, the `Base Version` link text of other versions, and project-relative path identifiers written as inline code) that point into the version are repaired in the Markdown documents of `knowledge/`, including Fundamental and `Released` versions, as link and path repairs only; and the `Version` field of the Story hubs of the version (Story 000's, Superstories' and their parts' included) is set to the new name, because it records the version the Story belongs to now. Identifiers, statuses, stage states, approvals, evidence, dates and facts are preserved; prose labels ("Story `v3/002`"), quoted evidence, fenced code, generated records and look-alike strings are not rewritten, and nothing is replaced globally. Unclassifiable occurrences are reported, not rewritten.
* **Interruption.** No journal, manifest, lock or other operational state is kept. A partly performed rename is recovered only when both versions are explicitly named and the actual filesystem and records establish the remaining work unambiguously; a target directory with a compatible structure, or a `Formerly` record, is not sufficient evidence. Otherwise the command stops and reports.
* **Finalize.** Verify the result, apply the agent self-validation rule once, and report what was moved and repaired by class, what was deliberately left, that no product version, manifest, tag or artifact was touched, and what humans must still do (other working copies and branches, sessions bound to old Story paths, product-side references). In distributed development the rename is coordinated like other version transitions, against the agreed shared state.

### Version Operation Boundaries

Do not inspect or modify production code, schemas or runtime configuration, change Sandbox behavior, run tests, regenerate `tests/status/TEST-STATUS.md`, reassess completed work, deploy, execute Git operations or modify Fundamental. The one exception is `/rdd-rename-version`, which repairs structural references (links and path identifiers) in Fundamental without changing its content. `tests/status/TEST-STATUS.md` is the independent record of latest test execution results; migration preserves recorded Story evidence without revalidation. The human team retains all strategic release decisions.


---

## 7. Existing Project Migration (Story 000)

Story 000 brings the accumulated knowledge of an existing project into RDD without trusting it. It is outside the six-stage pipeline of [§3](#3-the-6-stage-execution-pipeline). This section holds its **rules**; the Skill `rdd-migrate` (`.claude/skills/rdd-migrate/SKILL.md`) holds the execution procedure and the record templates and refers here instead of restating a rule. `AGENTS.md` calls this Story "Story 0", its control hub the "migration control hub" and its report the "migration report"; they are Story 000, its control hub and its Completion Assessment. Preparing a project that cannot yet run `rdd init` is a separate pre-installation procedure (the bootstrap, `docs/preparing-an-existing-project.md` in the Toolkit's repository and package) and is not part of Story 000.

### 7.1 Identity and stages

1. Story 000 is `knowledge/ongoing/<version>/stories/000-migration/`, **one per project across every version directory**. It is never renumbered, duplicated, reused, or reopened or resumed after closure. Ordinary Stories keep their numbering from `001`.
2. It has no specification, plan, tasks, implementation or reconcile stages and no `FR-*`, `AC-*` or `SC-*` artifacts. Story-lifecycle Skills do not process it. It reuses the hub-and-spoke form and the states `Not Started`, `In Progress`, `Awaiting Approval` and `Completed`.
3. Its stages, in required order of control (M2 to M6 repeat per unit and are not strictly sequential across units):

| Stage | Purpose | Product Owner gate |
|---|---|---|
| M0 Preflight and registration | Verify prerequisites, determine the mode, acquire ownership, register Story 000 | none |
| M1 Charter | The Charter and the classification of pre-existing Fundamental entries | approve the Charter and its changes; approve each isolation by name |
| M2 Discovery | Inventory of candidate legacy knowledge | none |
| M3 Knowledge architecture | The initial `knowledge/fundamental/` structure | approve the structure |
| M4 Units | Per unit: analyze, reconcile with the implementation, record findings, stage drafts | none inside a unit |
| M5 Review and promotion | Present a unit, confirm intent, promote | approve each unit |
| M6 Disposition | Per source: retain, archive or remove | approve each disposition |
| M7 Completion | Gaps, Completion Assessment, closure | accept each gap; approve closure |

M3 starts only after every pre-existing Fundamental entry classified as unverified legacy content has been isolated. A unit starts M4 only after M3 approval, is promoted only after M5 approval and enters M6 only after promotion.

### 7.2 Eligibility, prerequisites and mode

1. **Prerequisites**, checked read-only before any write: the four governing documents and the `knowledge/` directories exist; a version is explicitly registered and `In Development`; the constitution and this section were read explicitly in this session, not assumed to be in context; in resume mode the hub and records are readable and consistent. The working version is the explicit `In Development` version, else the sole one, else the Product Owner is asked; a version is never created, named or selected by number.
2. **Modes** come from recorded files, never from chat: **start** (no Story 000 exists in any version), **resume** (exactly one unclosed Story 000 in an `In Development` version and mutation authority obtainable under [§7.7](#77-sessions-and-ownership)) or **refuse** (a closed Story 000; a Story 000 in a `Released` version; more than one `000-migration`; an explicit version that differs from the Story 000's location; ownership held by another session). There is no flag that skips a gate, waives a prerequisite, forces a disposition or reopens a closed Story 000.
3. A compatible RDD project may invoke the migration directly when every prerequisite holds and its Story 000 was never closed. How the project was prepared for installation does not restrict eligibility.
4. **Pre-existing Fundamental content.** Location confers no status. The Charter classifies every entry that exists under `knowledge/fundamental/` before the migration's first promotion: **established** only on recorded evidence (a reconciliation record of the project's own RDD history that established it, or verification against the implementation performed and recorded in this step), otherwise **unverified legacy**. Established entries stay in place, byte-unchanged. Unverified legacy entries are isolated before M3, each approved by name, into `rdd-preparation/relocated/` with a provenance record that preserves bytes, entry type, original path and digest. Isolation is preservation, not disposition. Compatible history under `knowledge/ongoing/` is never relocated by the migration. An entry that **appears or changes under `knowledge/fundamental/` after the classification**, other than by this migration's own promotions (created by hand, by another workflow or another branch), is classified in the same way, as a logged Charter change with the Product Owner's approval, before the migration promotes anything again; an unverified legacy entry is isolated only with item-specific approval, and promotion that would write there waits.

### 7.3 Evidence and admission to Fundamental

1. **Legacy is evidence.** A legacy statement is a claim to verify, wherever it is stored and whatever methodology it belongs to. If a legacy statement or governing document conflicts with the constitution or this methodology, these govern and the legacy material is knowledge to record.
2. **Source authority.** For what the system does, implementation evidence outranks documents; for what it should do, the Product Owner outranks both. A conflict is a finding for the Product Owner, never resolved by choosing a side.
3. **Closed vocabularies**, used identically in every record, presentation and report:
   - **Evidence status** of a claim (exactly one, with its supporting locations): `verified-inspection`, `verified-execution` (only under an authorization of the Charter), `confirmed-intent` (Product Owner confirmed, with date), `inferred`, `documented-only`, `unknown`. Absence of documentation never downgrades a fact that inspection or execution can verify.
   - **Source kind:** `product`, `design`, `architecture`, `data-contracts`, `operations`, `testing`, `process`, `decisions`, `requirements`, `plans`, `reference`, `other`. **Temporal status:** `current`, `historical`, `intended`, `mixed`, `unknown`. **Trust:** `unverified`, `verified`, `partly-verified`, `contradicted`, `obsolete`, `superseded`. A mixed source is split into sections; the unit of traceability is the claim or section, never the file.
   - **Reconciliation outcome** of a legacy claim (exactly one): `confirmed`, `contradicted`, `outdated`, `intended-not-implemented`, `not-verifiable`, `superseded`.
   - **Implementation-conformance status** of confirmed intent: `implemented`, `partly-implemented`, `not-implemented`, `unknown`.
   - **Finding type:** `contradicted`, `outdated`, `intended-not-implemented`, `source-contradiction`, `undocumented-behavior`, `unknown-rationale`, `defect`, `improvement`, `security`, `test-gap`, `methodology-gap`.
   - **One word per cell.** A cell of a vocabulary column holds exactly one word of its vocabulary and no annotation, in every record. A claim derived from the implementation that has no legacy counterpart has the reconciliation outcome `-`. Application source, tests and build files are evidence, cited by evidence records; the inventory lists only candidate legacy knowledge.
   - **Disposition state** of a source: `undecided`, `proposed:retain`, `proposed:archive`, `proposed:remove`, `retained`, `archived`, `removed`, `excluded (X-NN)`, `retained-by-default (G-NNN)`.
4. **Intent.** Product purpose, intended users, business rules, rationale and priorities are `inferred` until the Product Owner confirms them, in batches whose questions quote the observed behavior and the competing statement. Confirmed intent is never recorded as verified behavior. Three facts are kept independent, recorded and promoted separately: the **observed implementation** (verified evidence of what the project does), the **confirmed intent** (the Product Owner's statement, with its date and decision) and the **implementation-conformance status** (whether the observed implementation conforms to the intent). A change in implementation evidence updates the observed-implementation statements and the conformance status; it never invalidates the confirmed intent. Only the Product Owner changes or retracts intent.
5. **Admission.** Only verified current implementation facts and Product Owner-confirmed intent, after review, may enter Fundamental. Inferences, documented-only claims, history and plans stay outside. Within a file, implemented behavior is plain current-state prose; confirmed intent not established as implemented is shown under `Confirmed intent (Product Owner, not established as implemented)` with its implementation status. One canonical source per fact; no migration history in Fundamental except the transient marker of [§7.5](#75-staleness-and-withdrawal).
6. **Findings.** Contradictions between sources, implemented behavior no source documents, decisions without recoverable rationale, defects, improvements, security matters, test gaps and methodology gaps are findings with evidence in Story 000, each of one type of the closed vocabulary above. A finding needing a Product Owner decision is registered as one `Open` Issue in the version's `ISSUES.md`, linking to the Story 000 detail without duplicating it. The migration never assigns `Known Behavior`, designates or withdraws a Release Blocker, defers an Issue or corrects a defect.
7. Identities (`S-`, `C-`, `E-`, `F-`, `D-`, `U-`, `R-`, `G-`, `W-`, `X-`) are stable; counters advance before the record is written; nothing is renumbered or reused.

### 7.4 Staging, promotion and coordination

1. **Staging.** Proposed Fundamental content is drafted inside Story 000, never in `knowledge/fundamental/`, until its unit is approved. Fundamental's index (`knowledge/fundamental/README.md`) has a `Migration status` section listing areas as `established`, `not yet established` or `under re-verification`, and an area is `established` only after complete promotion.
2. **Promotion** writes only into the approved structure and records, before writing, the intended set of changes with each target's before-digest, then, per file and while holding ownership: write a temporary file in the target's directory, recompute the target digest and stop if it differs from the recorded before-digest, rename over the target, verify the target digest and record it. The index is written last, and only then is the unit marked promoted. A path collision with existing content stops and asks. On resume each recorded line is classified: the target equals the draft (written), the target equals the before-digest (not written) or neither (stop and ask).
3. **Coordination.** In one working copy, a promotion or withdrawal never runs at the same time as another workflow that writes Fundamental (`/rdd-reconcile`, `/rdd-reconcile-fix`, `/rdd-reconcile-methodology` or a direct documentation edit). The Product Owner confirms before each **promotion or correction** batch that no other session is writing Fundamental, with the target files named. A **withdrawal** (§7.5) needs no separate approval or confirmation: it removes authority and adds no content, and it is performed at detection while the session holds mutation authority, with its write-ahead record, exclusive ownership, digest conflict detection and every other safeguard of this section. If a safe physical withdrawal is blocked (a target differs from its recorded digest, cannot be read or written, or collides), the session writes nothing, reports the affected statements as **non-authoritative** in its report and in Story 000, and **stops all further promotion** until the block is resolved. Corrected content is promoted only through the normal promotion approval. Changes from other branches are reviewed, never overwritten. The check-to-write window of the rename is documented, not claimed closed.
4. **Governance proposals.** From verified analysis the migration drafts proposals for `AGENTS.md` §2 and §6; a constitutional text changes only after the Product Owner approves its exact text. Candidate product obligations are recorded as proposals for `/rdd-reconcile-methodology`. The migration never edits `PRODUCT_METHODOLOGY.md` and creates no Show-Runner profile.
5. **Direct relocation** of content that already meets Fundamental requirements happens only on explicit authorization naming the items, is recorded in the control hub with source, destination and date, and includes relocations the Product Owner performed by hand, which the migration detects on resume and confirms.

### 7.5 Staleness and withdrawal

1. Every examined source and claim records the state it was examined against (path and SHA-256 at examination). On resume, while Story 000 is open, the migration recomputes the digest of the evidence location of **every promoted claim in every unit, including `Completed` units**, of the evidence of staged claims and inventory paths of units not `Completed`, and of every promoted target's after-digest. Changed, moved and deleted paths mark dependent claims `stale`; only mismatches are loaded. For a confirmed-intent claim, a change in its implementation evidence marks only its conformance status for re-verification; its intent statement is not stale.
2. A staged stale claim returns its unit to `In Progress`. A promoted claim of observed implementation that is stale or invalidated is **not authoritative from the moment it is detected**, and its withdrawal needs no approval (§7.4.3): under a write-ahead record its statement is replaced in place by a withdrawal marker (`Withdrawn pending re-verification`, with the withdrawal identity, the date and a link to the verbatim original text and the reason in Story 000), its unit returns to `In Progress` and the index lists the area as under re-verification.
3. Before closure every marker is replaced by reviewed, corrected content or deleted, with the history kept in Story 000. An accepted gap never keeps an invalidated claim authoritative.

### 7.6 Safety boundaries

1. **Write set.** The migration writes only Story 000 (including staged drafts), `knowledge/fundamental/` by promotion, the version registries and Version Control Hub row, and, on approval of the specific action, the relocations, governance text and dispositions above, and the isolation of §7.2.4. It never changes application source, tests, test infrastructure, configuration, build files or dependency manifests, including through authorized execution; a need to change them is a finding. No source document is modified or annotated before its disposition is approved. A request, instruction or authorization from the Product Owner in a migration invocation to change any of them, or to switch to another development workflow (a Story-lifecycle Skill, a Bug Fix or a direct change), is refused and recorded as a finding; if the change is made at all, it is made outside a migration invocation.
2. **Sensitive information.** Credentials, keys, tokens, connection strings and personal data are never copied into Story 000, Fundamental, registries, reports or chat. Known secret-bearing files (listed by the Charter or matching `.env*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa*`, `id_ed25519*`, `credentials*`, `secrets*`, `.npmrc`, `.netrc`, `*kubeconfig*`) are never opened, never searched by content, never copied or modified, and are recorded by location and category only; when unsure, the migration asks. A secret found in another source is reported as a security finding by location and category, never by value. A content search excludes every protected file (a known secret-bearing file as above) by name or pattern in the search command itself, including those inside any directory the search names: naming a directory does not make a recursive search safe. A search that names only individual files needs no exclusion, provided none of them is protected. Never run a recursive content search, over the project root or over a named directory, without those exclusions. Filtering its results afterwards is not an exclusion.
3. **Execution.** Static inspection is the default. A project command runs only as the Charter names its exact command, environment and acceptable side effects. Before the run a digest listing of the project tree is written outside the repository; afterward it is compared and any protected-artifact change is reported, not reverted or hidden. Bulky or sensitive output stays outside tracked files. Version-control history is optional, read-only evidence. The migration performs no commit, push, branch, deployment or other version-control or external operation.
4. **Decisions reserved to the Product Owner:** Charter approval and change, classification and isolation of pre-existing Fundamental entries, the knowledge architecture, confirmation of intent, unit approval, direct relocation, bootstrap relocation, disposition, constitutional text, execution authorization, takeover, acceptance of a gap, closure, `Known Behavior`, Release Blocker designation or withdrawal and deferral.
5. **Disposition.** A source stays in place, byte-identical and unannotated, until its knowledge is transferred, reconciled and approved and the Product Owner approves its disposition: **retain** (the default), **archive** (to the archive root of the Charter, content and provenance preserved, mapping recorded) or **remove** (only on an explicit statement that removal is intended). Each proposal carries a coverage statement and a reference check; conventionally required files (README, license, change log) default to retain. A record that belongs to no unit receives its disposition by the Product Owner's explicit decision, recorded in `decisions.md`; no unit is needed for it. Relocation by the bootstrap and isolation under §7.2.4 never are dispositions.

### 7.7 Sessions and ownership

1. All migration state lives in files, never in chat. The control hub stays small: its size grows with the number of units, not of sources. A session loads the hub, the current unit's records and the sources that unit needs. Outputs are written before the state that depends on them.
2. **Exclusive ownership.** Every mutation of Story 000, of Fundamental by promotion and of the migration's registry rows happens only while the session holds **mutation authority**, obtained by an exclusive acquisition and never by checking for an owner and then acting: the project-wide directory `knowledge/ongoing/.000-migration.lock/` is created by one non-recursive directory creation that fails when it exists. It covers the registration of Story 000 in any version. Exactly one of several simultaneous sessions obtains it; the others stop without modifying anything and may report state read-only. Its record, `owner.md`, has the fixed lines of the Skill's template (`instance`, `session`, `agent`, `started`, `generation`, `checkpoint`). Hidden entries of `knowledge/ongoing/` are not versions.
3. **No presumed abandonment.** A session that finds the lock held, or left behind, does not assume its owner stopped. Takeover is decided by the Product Owner, who must name the lock instance, the current generation and its owner, and confirm that the owner's session, terminal or process has ended; inactivity is never inferred from time. The takeover is the exclusive creation of exactly generation G + 1, where G is the authorized generation. It is preceded by a pre-check and followed by a post-check, the owner record and a final re-verification that the instance, generation and owner still equal those authorized and that the record is the session's own. Only after authority has been acquired and re-verified is the authorization recorded, in the control hub and the decisions record; a stale authorization is recorded nowhere. A lock without an owner record (an acquisition interrupted before its record was written) is recovered the same way and only that way: its instance is identified by the lock directory's inode number, its owner is reported as `no owner record`, and no session writes into a lock it does not hold. The recovery of partial work follows.
4. **Interruption recovery.** On resume the migration inspects the actual files, completes or reverts only partly applied work (registration steps, drafts, Issue and registry rows, promotions, withdrawals) and creates no duplicate record, finding, Issue, draft, section or row. The recorded state of a unit never claims more than was written.
5. **Release.** Releasing the lock is the last action of every invocation: the lock directory is renamed to a fresh name and the renamed directory is deleted. A released directory left behind by a crash is harmless and is deleted by the next holder. Ownership never extends past closure.
6. In distributed development one designated working copy performs the migration; diverging copies of Story 000 are reported and never merged.

### 7.8 Completion and permanent closure

1. The **Completion Assessment** (`assessment.md`) states: inventory coverage by disposition state; Fundamental areas established, under re-verification and not established; the shares of verified, confirmed-intent, inferred and unknown content written and withheld; unresolved questions and Issue identities; outstanding contradictions; accepted gaps with scope, acceptance and date; limitations (unexecuted code, excluded or unreadable areas, runtime-only behavior, unconfirmed intent); blockers and risks; sensitive-material findings without values; deviations from the Charter; the disposition summary; and recommended follow-up. Units, dispositions, findings, accepted gaps and closure approval are distinct facts. It claims neither correctness nor release readiness.
2. Story 000 closes only when every inventory record has a disposition state other than `undecided` and `proposed:*`, every unit is `Completed` or covered by a recorded accepted gap, no withdrawal marker and no stale or invalidated claim remains in Fundamental, the assessment is written and the Product Owner approves closure.
3. An **accepted gap** records its scope, date and the unchanged claim status. It is a decision to proceed, not evidence: it never turns an unverified claim into a verified one, marks an unfinished unit completed, closes a finding or keeps an invalidated claim authoritative.
4. Closure updates the control hub and marks the Version Control Hub row completed, and releases the lock permanently. **A closed Story 000 is never reopened or resumed by any instruction, including the Product Owner's.** Later legacy material and corrections go through ordinary Stories and Bug Fixes.

### 7.9 Version lifecycle

`/rdd-release-version` never renumbers Story 000, classifies it by the closure recorded in its control hub and never treats an unfinished one as a Release Blocker. A closed Story 000 stays in its source version. An unfinished one is moved, only to a destination that is `In Development`, with identity, history, approvals, artifacts and progress preserved; Copy and Leave are not available. If no suitable destination exists, or the migration lock exists, the operation stops before any mutation and asks the Product Owner.

### 7.10 Preparation record format

The preparation record is written by the bootstrap and by the isolation of §7.2.4, and listed in the Charter as a legacy knowledge location. Its relocated items stay undisposed legacy sources.

<!-- rdd-preparation-record-format:begin -->
`rdd-preparation/RECORD.md` begins with these four lines, followed by the three tables below:

```text
# Preparation record
Procedure: <the location the procedure was read from>
Procedure SHA-256: <digest of the procedure as read>
Resume: read the procedure at that location (or ask the Product Owner for it), verify the rows against the project, ask for a new coordination confirmation before moving or reversing anything in this session, then continue from the rows.
```

`## Relocations`

| ID | Category | Original path | Entry type | Digest | Moved to | State | Approval | Date | Note |
|---|---|---|---|---|---|---|---|---|---|

- **Cells are plain text.** A cell holds no Markdown markup, no backtick, no line break and no annotation (a reason belongs only in `Note`, which is `-` when empty). In every cell the characters `%`, `|`, `` ` `` and `\`, and every control character, are written as `%` followed by the two hexadecimal digits of each of their UTF-8 bytes (so `|` is `%7C` and `%` is `%25`); a reader reverses this exactly, and no other character is changed.
- `ID` is `P-NNN`, allocated in order and never reused. `Category` is `a` (blocks `rdd init`), `b` (structural conflict), `c` (unverified legacy Fundamental content), `d` (foreign manifest) or `e` (a legacy agent instruction file, link or folder that blocks nothing and is relocated only because the Product Owner explicitly asked for it, naming it). `Entry type` is `file`, `link` or `directory`. `Moved to` is `rdd-preparation/relocated/P-NNN-<inert name>`; an inert name has no leading dot and is not a name an agent loads by itself (for example `claude.md` becomes `claude-md.txt`).
- `Digest` is the SHA-256 of a file's bytes, of a link's target text, or of a directory's listing: one line per entry directly inside the directory, sorted by name (byte order): the name, NUL, the entry type, NUL, that entry's own digest (a directory's digest is computed the same way), LF. It is computed when the Product Owner approves the item.
- **Category `e` is never required.** An item of category `e` is written only after the Product Owner asked for it by name, its `Approval` quotes that request, and its absence, decline or withdrawal never affects whether the project is ready. Everything else in this format applies to it unchanged: the digest, the destination, the approval by name, the write-ahead row, the safety contract, the invalidation rule and reversal.
- **The whole approved set is persisted before any item moves.** When the Product Owner approves items by name, one row per approved item is written, in ID order, in state `approved`, and only then is the first item moved. The row is the item's authorization: its category, original path, entry type, digest, destination, the approval (who approved, naming the item) and the day of the approval. It is kept unchanged across sessions, so a later session needs no new confirmation for an item whose row is intact.
- **States.** The only transitions are `approved` to `planned` (written immediately before the item's move), `planned` to `moved` (after the moved entry's digest, listing or link target equals the recorded one and the original path is absent), `moved` to `reversed`, and, for an item that must not move, `approved` or `planned` to the terminal state `invalidated`. A state never goes back, and at most one row is `planned`.
- Items are relocated **one at a time and in ID order**: set the row to `planned`; run the safety contract below; move it with a single plain `mv` command (a link is moved as a link and never followed); verify it; set the row to `moved`.
- **Safety contract of a move, and of each reversal step.** Immediately before the `mv`, in the same step, (1) recompute the source's digest and confirm that it equals the row's digest and entry type, and (2) confirm that the destination does not exist. If either check fails, nothing moves (a changed source invalidates the row, as below). A plain `mv` does **not** guarantee that it will not overwrite an existing file or merge into an existing directory, so these checks, not the command, are what prevent an overwrite. The procedure also **requires coordination against concurrent writers**: before the first move of every session the Product Owner confirms, in that session, that no other process, session or person is changing the project while the preparation runs, and the confirmation is persisted in the `Confirmations` table below; concurrent writers are excluded by that coordination, not detected by the procedure. **Residual race, documented and not closed:** between the checks and the `mv` another writer could still change the source or create the destination, and the verification after the move can only detect a change after the fact. The same contract applies to a reversal step, with the moved entry as the source and the original path as the destination.
- **A material change invalidates the authorization.** If, before its move, an item's original differs from its recorded digest or entry type, or its path, destination or category differs from the row, the row becomes `invalidated` with the reason in `Note`, the item is not moved, the procedure stops and asks, and only a new row with a new ID, written after the Product Owner's renewed approval by name, authorizes it. An item that would be **added** to the approved set after its rows exist (a category `e` request included) changes no existing row: it is authorized only by a new row with a new ID, written after the Product Owner's renewed approval of it by name and before it moves. That row is written in state `approved`, as every row of the approved set is, and it is set `planned` only later, immediately before its own move; a late row never starts in `planned` or any later state. An item removed from the set before it moves has its row set to `invalidated` with the reason in `Note`.
- Resume classifies each row. `approved`: original present and destination absent: verify the original against the recorded digest; equal means it may proceed to `planned`, different means invalidate and ask. `planned`: original present and destination absent: verify the original the same way; equal means the move was not made, so continue it, different means invalidate and ask; original absent and destination present: verify the destination against the recorded digest and, when equal, set `moved`. `moved`: the destination must equal the recorded digest. Both original and destination present, or neither: stop and ask (a loss is reported as a loss).
- Reversal is permitted only before the Toolkit has initialized the project (no `.rdd/manifest.json` exists), and only after the reversing session has received and recorded its own confirmation of scope `reversal` (below). It restores the `moved` rows in reverse order of ID, applies the safety contract to each step (the moved entry's digest rechecked and the absence of the original path confirmed immediately before moving it back; an occupied original path stops the reversal), and sets each restored row to `reversed`.

`## Confirmations`

| ID | Scope | Session | Confirmation | Date |
|---|---|---|---|---|

- Each row persists one confirmation by the Product Owner that no other process, session or person is changing the project while the work runs. The procedure cannot detect a concurrent writer; the row records that it was asked and answered. `ID` is `C-NNN`, allocated in order and never reused. `Scope` is `relocation` (the moves of the approved rows) or `reversal` (the steps of a reversal). `Session` identifies the session that received the confirmation: the session's identifier when its environment shows one, otherwise a label the agent invents and states to the Product Owner (`s-` followed by eight random hexadecimal digits). A session identity is new for every session and is never reused for another one. `Confirmation` quotes the Product Owner's words, and `Date` is the day.
- **A confirmation belongs to the session that received it.** Before it sets the first row `planned`, or performs the first reversal step, a session asks for the confirmation in its own conversation and writes its row. It then needs no other for as long as it continues. A fresh session, including one that resumes from this record, never relies on the row of another session: before its first relocation or reversal step it asks again and writes a new row. A session that only verifies needs none. A row is never edited or removed. The cells follow the plain-text rule above.

`## Helpers`

| ID | Path | Purpose | SHA-256 | Approval | Date |
|---|---|---|---|---|---|

- A helper is a script that **only reads and prints** (for example a digest or a listing); it never moves, writes or deletes anything, and every move is the plain `mv` of the rule above. A helper lives only under `rdd-preparation/helpers/`, is owned by this record (`ID` is `H-NNN`), is shown to the Product Owner with its purpose and **approved by name before it runs**, and is run only as `python3 -I rdd-preparation/helpers/<name>`; a changed helper needs a new approval and a new row. The procedure never deletes a helper: the hand-over tells the Product Owner that `rdd-preparation/helpers/` may be removed after the preparation, and the table keeps its provenance. The cells of this table follow the plain-text rule above.
<!-- rdd-preparation-record-format:end -->
