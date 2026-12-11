# 006-machine-readable-record-contracts — Specification

**Story:** `knowledge/ongoing/v2/stories/006-machine-readable-record-contracts/` (roadmap Story 013a). **Version:** v2. **Revision:** 1, **approved by the Product Owner on 2026-12-10**, including decisions SD-1 to SD-5. The Product Owner's clarification for Plan on proportionality is recorded in the Story hub.

**Amendment A-1 (Product Owner, 2026-12-10, authorized during Implement of slice 4): agent self-validation.** Adds FR-030 (§6.1) and AC-034 (§9) and nothing else; no other requirement, scope boundary, decision or verification strategy changes. It reuses the existing validator and the canonical section and adds no command, script, dependency or repair mechanism.

**Inputs.** The Product Owner-approved [architectural direction](./architectural-direction.md) (decisions D1 to D10) and the Product Owner's clarification **D11** of 2026-12-10 (recorded verbatim in §2a of that record, which also revises D8). D11 supersedes any conflicting earlier requirement. This specification states what the Story must do. It makes no technical decision that the Plan owns (parser, module layout, finding codes, wording, sequencing).

---

## 1. Overview

The methodology defines **machine-readable contracts** for the few places in existing Markdown records that hold authoritative structured state: Story stage states, version status and metadata, the Issue and Release Blocker registries, parent-slice task progress and the Story 000 record. The methodology owns the contracts, the Skills keep them, and a deterministic Core reader reads them. No other source of truth exists.

The layer is an **optional, best-effort, informational enhancement**, meant mainly to let a later Studio add dynamic state to its visual experience (D11). It is not a functional dependency, a workflow engine or a mandatory correctness mechanism. When a record cannot be recognized or read, nothing is blocked: the file stays an ordinary file, and the visual enhancement that needed it is simply absent. This Story delivers the contracts, the reader, informational conformance findings in `rdd validate` and methodology `2.2.0`. It delivers **no** visual representation and changes no Studio behavior.

**Product obligations.** `PRODUCT_METHODOLOGY.md` holds only its heading, so no Product Methodology obligation applies. **Show-Runners:** `knowledge/fundamental/show-runners/` does not exist, so no profile applies. **Data and classification:** the contracted records are existing Markdown Knowledge; the Story creates no persisted data, and the project defines no data classification. **Issue registry:** the active version's Issues `Q-003` to `Q-015` and Release Blockers `RB-001` and `RB-002` concern the Migration Story's environment, Studio's verification and Studio's documents; none concerns record contracts, and no `Known Behavior` decision applies. No Issue or Release Blocker is registered by this Specify stage.

### 1.1 How D11 shapes this specification

| Where D11 acts | Requirement it produced |
|---|---|
| "optional, best-effort informational enhancement … not a functional dependency" | BR-001, BR-002, FR-021 to FR-025, AC-021 to AC-025, AC-030 |
| "Recognition failures must fall back to ordinary filesystem representation. State extraction failures must simply omit the corresponding visual enhancement." | BR-002, FR-011, FR-019 |
| "Never substitute invented state or falsely report zero open Release Blockers." | BR-003, FR-011, FR-014 |
| "Contract-conformance findings in rdd validate must be informational or non-blocking warnings." (D8 revised) | FR-021 to FR-025 |
| "No legacy parsers, recovery mechanisms, automatic repairs, complex compatibility layers, or unnecessary abstractions." | BR-006, FR-018, FR-019, FR-028, FR-029 |
| "Lightweight and proportional" implementation and verification | BR-011, NFR-005, NFR-006, AC-032 |

### 1.2 Decisions made in this specification, for explicit Product Owner confirmation

These interpretations fill gaps the approved direction left open. Each is the simplest reading consistent with D1 to D11. Approval of this specification confirms them.

| ID | Decision | Why |
|---|---|---|
| SD-1 | **A project on a methodology version without a contract set gets no output change from `rdd validate`:** no finding and no notice. (A not-verified notice, like `layout-rules-unsupported`, would add "N check(s) could not be performed" to every existing 2.0.0 and 2.1.0 project.) | D11: preserve existing functional behavior; the layer is optional. |
| SD-2 | **A whole contracted document that is absent produces no contract finding.** The existing layout checks already report a missing version hub, registry or Story hub, and `03-tasks.md` legitimately does not exist before the Tasks stage. | Avoids false findings and duplicate reporting. |
| SD-3 | **The Version Stories table (C9) is read as non-authoritative values only.** This Story builds no comparison between it and the Story hubs, and a mismatch is never a finding (D5 said "may", not "shall"). | A comparison is a semantic check (level 3), outside D8 and D11. |
| SD-4 | **The separator grammar** (FR-008) is: after the state term the cell ends, or continues with `;`, or continues with one space followed by `(`. It matches the form of every one of the 51 annotated cells that already exist (a survey on 2026-12-10 of the stage cells of every Story hub and the status cells of every registry under `knowledge/ongoing/`: ` (` 49 times, `; ` twice; 58 further cells are a bare term), so it is not new machinery. | D2 required an explicit grammar. |
| SD-5 | **Any non-value result on a contracted value is an informational warning in `rdd validate`, except as SD-1 and SD-2 say.** Rows or labels that are not contracted (for example an extra row in a Stages table) are ignored, never reported. | Keeps the report proportional. |

---

## 2. Problem Statement

RDD Studio is deterministic software. It must show a project's actual recorded state without interpreting natural language, inventing workflow state or calling an AI. Agents write semantically equivalent Markdown in varying shapes, so a consumer would have to guess. A guess is not acceptable, and neither is a mandatory format that blocks the product when one record is imperfect.

The product needs a small, owned, deterministic way to read the authoritative state that is already recorded, that returns either a value or an explicit reason it has none, and that nothing depends on. Today the state is only prose and tables with no defined reading rules: no Skill or Core section defines the registry table columns, the Story hub's redundant `Status:` closure line is generated by `rdd-reconcile` although the Core does not define it, and cells carry free annotations with no grammar. Structural validation deliberately reads no document content, so nothing can tell an agent that a contracted record has drifted. Even so, such a finding must never stop the product or a user.

---

## 3. Goals

1. Define the contracts once, in the methodology, for exactly the records of §5.1 of the direction, and make the Skills reference them.
2. Provide one deterministic, read-only Core reader that returns a value or one of five explicit non-value results for every contracted value.
3. Let `rdd validate` report contract nonconformance as informational warnings that change no existing outcome.
4. Stop generating the redundant Story closure `Status:` line and formalize the Release Blocker status vocabulary without changing any lifecycle rule.
5. Deliver the contracts as methodology `2.2.0` through the existing explicit update path, with no legacy support.
6. Keep every product function independent of the layer (zero functional dependency) and the work proportional.

---

## 4. Scope & Out of Scope

### In scope

- The canonical contract section of the RDD Core, the Skill changes that reference it or stop writing the closure line, and the Release Blocker status vocabulary.
- Contracts C1 to C9 (FR-012 to FR-017).
- The deterministic Core reader and its tests with valid and invalid fixtures.
- Informational contract findings in `rdd validate` for projects on methodology `2.2.0`.
- Methodology `2.2.0`: the resource set (the contracts, the changed Skills and the implementation-iteration loop already in the development copy), the version ledger entry, the contract data keyed by version and the structural rule set for `2.2.0`.
- Reconciliation of the Fundamental statements that this Story makes untrue (§11).

### Out of scope

- **Any visual representation, Studio animation, Studio change or Studio use of the reader.** Navigation never depends on recognition (BR-002).
- Legacy parsing, historical format recognition, automatic conversion or rewriting of any existing document, nearest-version fallback, repair or recovery of malformed records, compatibility layers.
- Semantic validation (level 3: whether a value is right, a transition is allowed or tables agree) and workflow authorization (level 4).
- JSON sidecars, databases, caches, generated status files or duplicated metadata.
- Contracting the Artifact column, the Story `Status:` line, `Relevant tags`, Key Decisions, implementation logs, fix workspace contents or the content of specifications, plans and reconciliations.
- Any change to lifecycle semantics: the six stages, reconciliation, Issue and Release Blocker governance, version lifecycle, migration, the Bug Fix Lifecycle, testing governance or Product Owner authority.
- A new command, command option, exit code or output mode for the Toolkit.
- Changes to `AGENTS.md` (a need to change it is escalated to the Product Owner).
- How an Issue deferred to another version is recorded in its source registry (a known Core gap, see §12).
- The roadmap document.

---

## 5. User Stories

- **US-1.** As a Studio developer in a later Story, I want a deterministic reader that returns either a recorded value or an explicit reason it has none, so a visual can show real state or simply omit the enhancement.
- **US-2.** As an AI agent writing RDD records, I want one defined place that says how contracted cells and fields are written, so my edits stay readable without repeating rules in every Skill.
- **US-3.** As a developer using RDD, I want `rdd validate` to tell me, informationally, that a contracted record has drifted, without my project ever failing validation or my work being blocked because of it.
- **US-4.** As the Product Owner, I want the layer to stay optional and lightweight, so that no product function, file navigation or decision depends on a record being perfect.
- **US-5.** As an existing project owner, I want methodology `2.2.0` to arrive only through the explicit update path, with none of my historical documents rewritten.

---

## 6. Functional Requirements

### 6.1 Methodology definition

- **FR-001 Canonical contract section.** `DEVELOPMENT_METHODOLOGY.md` (development copy, and the `2.2.0` resource) defines the contracts **once**, in one section. It covers contracts C1 to C9, the anchors, table and field reading rules, the state-cell grammar, the closed term sets, the result kinds, the derived-fact rules and the rules for writers. It states that the layer is optional, best-effort and informational, never a dependency, workflow engine or correctness mechanism.
- **FR-002 Skills reference, never restate.** Every Skill that writes a contracted record references the canonical section. No Skill, and no other document, restates the grammar, the term sets or the table columns. The set of Skills concerned is determined at Plan by searching the Skills for the records of §6.3; it includes at least `rdd-register-story`, `rdd-register-version`, `rdd-specify`, `rdd-plan`, `rdd-sandbox`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile`, `rdd-release-version` and `rdd-migrate` where each writes such a record.
- **FR-003 Registry template.** The canonical section defines the registry table (`ID | Summary | Status | Evidence`) once, for `ISSUES.md` and `RELEASE-BLOCKERS.md`. The reference in `rdd-register-version` to "RDD Core conventions" for the registries is replaced by a reference to that definition.
- **FR-004 Release Blocker statuses.** The Core states that the Release Blocker statuses are `Open`, `Resolved` and `Withdrawn` (the Issue statuses stay `Open`, `Resolved`, `Known Behavior`), consistently with the existing rules. The rules for designation, withdrawal, settlement and Product Owner authority are not changed.
- **FR-005 Story closure line.** `rdd-reconcile` no longer sets a Story `Status:` value such as `Reconciled / Closed`. The Core continues to define Story closure only as Reconcile being `Completed`. Existing `Status:` lines in historical and current hubs are not removed or rewritten (D3).
- **FR-030 Agent self-validation (Amendment A-1).** The canonical section carries one concise rule, and each Skill that writes a contracted record applies it by reference. At the end of each lifecycle stage that wrote or changed a contracted record, after the records are updated and before control returns to the Product Owner or passes to another stage, the agent runs `rdd validate` once, when it is available and reports that record-contract conformance was examined. It reads only the record warnings concerning documents created or modified in the current scope; corrects each unambiguous formatting violation itself, preserving meaning, recorded states, evidence, decisions, approvals and authority boundaries; and, if it corrected anything, validates once more. It does not validate after every edit, repair unrelated or historical documents, invent missing state or make a semantic change. If validation is unavailable or a violation cannot be corrected safely, it continues without blocking the workflow and says so briefly in the stage report, and it escalates only when a genuine Product Owner decision is needed. The routine upkeep of machine-readable record formatting is the agent's, not the user's. A clean validation is a check of form, never an approval.
- **FR-006 Rules for writers.** A writer keeps the contracted anchors (headings, table headers, field labels, stage labels, identifiers), changes only the cells within its authority, never duplicates a contracted section, and writes any human annotation **after** the state term and the separator. The instruction of `rdd-implement` to record "state, completed parent-slice count and next action" in the Implement cell is expressed in that form.

### 6.2 Grammar

- **FR-007 Anchors and table reading** (D1).
  1. A contracted **section** is a heading line whose text equals the contracted text exactly (case-sensitive) at the contracted level, outside code blocks. Its content runs to the next heading of the same or a higher level.
  2. A contracted **table** is a GFM table inside that section whose header row contains every required column name exactly once, compared as exact header text after trimming whitespace. Extra columns, any column order and any whitespace or alignment are allowed. An escaped pipe (`\|`) inside a cell is a literal character. A table inside a code block is not a table. No HTML markers are used or recognized.
  3. A contracted **field** is a top-level list item of the form `- **<Label>:** <value>` with the exact label (case-sensitive), outside code blocks. Its value is the rest of the line, trimmed. Indented list items are never fields.
  4. LF and CRLF line endings are equivalent.
  5. **More than one** matching section, table, field, required column or contracted row label is `Ambiguous`. The first match is never selected silently.
- **FR-008 State-cell grammar and separator** (D2, SD-4). A state value is the cell (or field) text trimmed of surrounding whitespace. It reads as a term of its closed set only if it **begins** with exactly one term of the set, written plainly (no emphasis, code formatting, link or HTML before or around the term; case-sensitive), and the term is followed by (a) the end of the text, or (b) `;`, or (c) one space immediately followed by `(`. Whatever follows is human annotation: consumers ignore it and never interpret it. Any other form (an unknown term, a different case, an emphasized or code-formatted term, a term followed by another letter or punctuation, an empty cell, a term not first) is `Invalid`. Every closed set is prefix-free (no term is the beginning of another term of the same set), so matching needs no ordering rule.
- **FR-009 Closed term sets.**

  | Value | Terms |
  |---|---|
  | Story stage state (C1), rows `1. Specify` to `6. Reconcile` | `Not Started`, `In Progress`, `Awaiting Approval`, `Completed`; `Skipped` only for `3. Sandbox` |
  | Story 000 stage state (C8) and migration state words | `Not Started`, `In Progress`, `Awaiting Approval`, `Completed`, one term per cell with no annotation (the existing rule of `DEVELOPMENT_METHODOLOGY.md` §7.3.3) |
  | Version status (C2) | `In Development`, `Released` |
  | Issue status (C3) | `Open`, `Resolved`, `Known Behavior` |
  | Release Blocker status (C4) | `Open`, `Resolved`, `Withdrawn` |
  | Version Stories table status (C9) | `Completed`, `Not Completed` |
  | Story 000 closure (C8) | `Not Closed`, or `Closed <ISO date> (D-NNNN)` exactly as the existing `rdd-migrate` hub template writes it |
- **FR-010 Identifiers and dates.** A registry `ID` is plain text: `Q-` for `ISSUES.md` and `RB-` for `RELEASE-BLOCKERS.md`, followed by three or more decimal digits; any other form, including the other registry's prefix, is `Invalid`. A repeated `ID` within one registry makes every row carrying it `Ambiguous`. A date is `YYYY-MM-DD`. Version fields: `Created` is a date; `Released` is `—` or a date, followed by an optional annotation under FR-008; `Base Version` is `—` or a Markdown link whose text is the version name. A stage row is identified only by its exact label (`1. Specify` … `6. Reconcile`).
- **FR-011 Results, never a default** (D11, §5.2 of the direction). Every contracted value reads as **a value** or as exactly one of:

  | Result | Meaning |
  |---|---|
  | `Missing` | the document is readable but the section, table, row, label or field is absent |
  | `Unreadable` | the document cannot be read (read failure, a link, outside the project, not valid UTF-8, or larger than the read bound of FR-020) |
  | `Invalid` | the grammar is broken: wrong header, unknown or malformed term, malformed identifier or date, a registry identifier with the wrong prefix, a state term outside its set |
  | `Ambiguous` | more than one candidate (FR-007.5, repeated identifiers) |
  | `Unsupported` | the project's methodology version has no contract set (FR-018) |

  No result is ever replaced by a default, a guess or a "most likely" value. A problem in one cell, row, field or identifier affects only the values that depend on it; a problem with a whole section or table (absent, ambiguous, wrong header) affects every value read from it.

### 6.3 Contracts

- **FR-012 C1, Story stages.** From the Story Control Hub (`<NNN>-<story-name>.md`), `## Stages` table with columns `Stage` and `Status`, each of the six rows `1. Specify`, `2. Plan`, `3. Sandbox`, `4. Tasks`, `5. Implement`, `6. Reconcile` yields its own state or non-value result. A **Story is closed only if** row `6. Reconcile` reads `Completed`; the existence of `04-reconcile.md`, any `Status:` line and the Version Stories table never establish it. Several stages may read `In Progress` at once (an implementation iteration); no "current stage" and no "paused" state is derived. Rows whose label is not one of the six are ignored.
- **FR-013 C2, C6, C7, version and Story metadata.** From the Version Control Hub (`<version>.md`): field `Status` (`In Development` or `Released`), `Base Version`, `Created`, `Released`. A version is released only if `Status` reads `Released`; its folder's existence or name never establishes it. From a Story hub: field `Name`, whose value is its free text, trimmed and non-empty. The Story's identity is its path, never its `Name` or its H1.
- **FR-014 C3 and C4, registries.** From `ISSUES.md` and `RELEASE-BLOCKERS.md`: the table with columns `ID` and `Status`. The registry has no heading anchor: the document must hold exactly one such table, and two read `Ambiguous`. Each row yields an `ID` and a `Status`, or a non-value for either. The reader's counts report, per registry, the rows read with each status plus the number of rows whose status or identity is a non-value (**undetermined**). Open Release Blockers are reported as "known open" plus "undetermined"; an absent, unreadable, ambiguous or invalid registry table makes the whole count undetermined and **never zero**. A table with its header and no rows is a valid registry with zero rows. `Known Behavior` Issues are reported separately from `Open` ones. Registries are version-specific and are never merged across versions. A closed Story never implies a resolved Issue.
- **FR-015 C5, task progress.** From `03-tasks.md`, section `## Slice List`: the parent slices are the **unindented** task-list items of the form `- [ ] **N. Title**` or `- [x] **N. Title**` (`[X]` is read as checked, as GFM does), with `N` an integer. The value is the number of checked parent slices out of the number of parent slices (D10); sub-slices (indented items) are never counted. A checked parent slice means "recorded complete", never verified. A repeated `N` is `Ambiguous`; an unindented task-list item in the section that does not have the parent form is `Invalid`; a section with no parent slice reads `Missing`, never `0 of 0`.
- **FR-016 C8, Story 000.** The Story whose folder is `000-migration` is read by its own existing template (`rdd-migrate` §3.1) and never by the six-stage contract: the field `Closure` (FR-009) and the `## Stages` table (`Stage`, `Status`) rows `M0 Preflight and registration`, `M1 Charter`, `M2 Discovery`, `M3 Knowledge architecture`, `M4 to M6 Units`, `M7 Completion`. No new rule is added to the migration records.
- **FR-017 C9, Version Stories table (summary only).** From the Version Control Hub's `## Stories` table (`Story`, `Status`), each row's status reads `Completed` or `Not Completed`. The values are non-authoritative (D5): they never define Story state, and nothing in this Story compares them with the Story hubs (SD-3).
- **FR-018 One current contract; `Unsupported`.** The contract data is selected by **exact equality** of the project's recorded methodology version (the manifest's `methodologyVersion`) with a version that has a contract set. This Story defines the set for `2.2.0` only. For any other version, including `2.0.0`, `2.1.0`, an unknown version or an unusable manifest, every contracted value reads `Unsupported`, no contracted document is read, and no nearest, highest or earlier set is used (D6). No legacy parser, rule set written after the fact or format recognition is added.

### 6.4 The reader

- **FR-019 Deterministic, read-only Core reader.** `@rdd-toolkit/core` provides a reader that, for a project and a contracted document, returns the results of FR-011 to FR-017 as plain structured data. It is deterministic (the same bytes and methodology version always give the same result; it uses no clock, environment variable, locale or directory-listing order), read-only (it never writes, repairs, normalizes, caches or persists anything, and creates no file), and **total**: a problem with a document or a value is a result, never a thrown error, a crash or an aborted caller. Pure reading of text is separable from file access so that it can be tested with fixtures alone. The reader makes no decision: it never approves, closes, resolves, withdraws or releases, and it returns no value derived from guessing.
- **FR-020 Access boundaries.** The reader opens only the contracted documents of FR-012 to FR-017, inside the project root, under the rules Core's existing project file access already enforces: no symbolic link is followed, nothing outside the project root is opened, and each read is bounded in size (the bound is set at Plan and is documented). A document that cannot be opened under those rules, is not valid UTF-8 or exceeds the bound reads `Unreadable` and is not partially interpreted.

### 6.5 `rdd validate`

- **FR-021 Informational contract warnings** (D8 revised by D11). When the project's methodology version has a contract set, `rdd validate` reads the contracted records of the documents that exist and reports every `Missing`, `Unreadable`, `Invalid` or `Ambiguous` result of a contracted value as a **warning** with a stable code, the document's project-relative path, the contract concerned and the result kind. A project whose contracted records all read as values receives no such warning.
- **FR-022 Non-blocking.** A contract warning never is an error and never changes the exit code, the "no errors found" or "n error(s) found" line, the count of errors, the notices, or the existing findings of the same project. The existing failure conditions are exactly those of the version before this Story. Contract warnings are counted only as warnings.
- **FR-023 Scope of the check.** `rdd validate` reports no contract finding (a) for a project on a version without a contract set (SD-1: its output and exit code are identical to the version before this Story), (b) for a contracted document that is absent as a whole (SD-2), or (c) for anything semantic: a Version Stories table that disagrees with a hub, a `Released` version with `Released: —`, a closed Story with an open Issue, a skipped or reordered stage, or any workflow transition.
- **FR-024 Truthful and content-free output.** A contract warning names the document, the contract and the result kind. It may name a stage label or a registry `ID` that matched the grammar. It never prints cell text, an annotation or any other document content, and every printed value from the project is escaped as the existing output rules require. The closing statement of the report stays truthful for projects whose records were read: it says that only the conformance of the contracted records was examined, that their meaning was not judged and that validation does not certify the project. No output says that records are valid, complete or correct.
- **FR-025 Fault containment.** An internal failure of the contract reading inside `rdd validate` omits the contract warnings and leaves every other result, the output and the exit code exactly as without the layer. It is never an error and never aborts the command.

### 6.6 Methodology version `2.2.0`

- **FR-026 Methodology `2.2.0`.** A new methodology version `2.2.0` is frozen under the existing versioning rules (resource set, manifest, version ledger identity, byte-equal development copy and distributed resources). Its resource set holds the canonical contract section (FR-001), the changed Skills (FR-002, FR-003, FR-005, FR-006) and the implementation-iteration loop already in the development copy (commit `7ecd63b`). The package also carries, keyed by `2.2.0`, the contract data of FR-018 and the structural rule set for `2.2.0`, whose Knowledge layout equals that of `2.1.0` (so a `2.2.0` project does not receive `layout-rules-unsupported`). The distribution gates that tie a bundled version to a rule set and a ledger entry pass.
- **FR-027 Existing versions and the Migration Story untouched.** The resources, manifest identity, ledger entries and rule sets of `2.0.0` and `2.1.0` are unchanged. The Migration Story (`v2/001`) keeps its `2.1.0` evidence, candidate inputs (including candidate `65880247…c0a6`) and checkpoints; no artifact of that Story is modified by this Story. The safe sequencing of the development-copy changes and of the `2.2.0` freeze relative to that Story's remaining slices is decided at Plan and approved there.
- **FR-028 Delivery by the explicit update path.** `2.2.0` reaches an existing project only through `rdd update` under its existing report, plan and confirmation rules, with no new command, option or exit code. Neither the update nor any other mechanism converts, repairs or rewrites a Knowledge document.

### 6.7 Boundaries

- **FR-029 Nothing existing is rewritten or changed in behavior.** This Story modifies no existing Story hub, tasks document, registry, Version Control Hub or other record under `knowledge/ongoing/`, other than this Story's own artifacts and its own rows in the version trackers; it contains no automatic conversion. No command other than `rdd validate` reads a contracted record; `rdd init`, `rdd adopt`, `rdd update`, `rdd agent`, `rdd agents` and `rdd studio` behave exactly as before. No file of Studio changes and Studio's behavior does not change.

---

## 7. Business Rules

- **BR-001 Optional layer (D11).** The record layer is an optional, best-effort informational enhancement. It is not a functional dependency, a workflow engine or a mandatory correctness mechanism. No product function, command outcome, validation failure, update decision, navigation or access to any file or directory depends on a contracted record being recognized, readable or valid.
- **BR-002 Progressive enhancement.** Filesystem representation comes first: every accessible directory and Markdown document stays navigable regardless of recognition. Recognition of a reserved entity may add a specialized representation; extraction of state may add dynamic detail. A recognition failure falls back to the ordinary filesystem representation. A state-extraction failure omits only the enhancement that needed it. A recognized entity whose state cannot be read stays accessible without invented state. This binds every consumer, including the later Studio Stories.
- **BR-003 Never invented, never falsely zero (D11).** A non-value result is never replaced by a default or an inference. An unreadable, invalid, ambiguous or absent Release Blocker registry is never reported as zero open Release Blockers; it is reported as undetermined.
- **BR-004 One source of truth.** Markdown remains the single source of truth. The methodology owns the contracts, the Skills maintain them and deterministic consumers read them. There are no sidecars, databases, generated status files or duplicated metadata.
- **BR-005 Authority unchanged.** Lifecycle semantics and Product Owner authority are unchanged. A deterministic consumer reads, validates and displays. It never approves, closes, resolves, withdraws or releases, and a derived fact is never a decision. The Product Owner alone designates or withdraws a Release Blocker, assigns `Known Behavior`, defers an Issue and decides release readiness.
- **BR-006 One current contract, no machinery (D6, D11).** Contracts exist only for methodology `2.2.0`. There are no legacy parsers, historical format recognition, recovery mechanisms, automatic repairs, conversions, compatibility layers or abstractions that the contracts do not need.
- **BR-007 Derived facts.** A Story is closed only if Reconcile reads `Completed`. A version is released only if its `Status` reads `Released`. Open Release Blockers are "known open" plus "undetermined". Issues are version-specific and never merged across versions. A checked parent slice means recorded complete, never verified. During an implementation iteration several stages may be `In Progress` and no current or paused stage is inferred.
- **BR-008 Validation levels.** Level 1, Markdown syntax: no check is needed. Level 2, contract conformance: deterministic, in Core, and reported by `rdd validate` only as informational warnings (FR-021 to FR-025). Level 3, semantic correctness, and level 4, workflow authorization: out of scope.
- **BR-009 Writers.** Contracted anchors, headers, labels and identifiers are kept; only cells within the writer's authority change; annotations follow the state term and the separator; a contracted section is never duplicated.
- **BR-010 Historical records.** Historical records are never rewritten to meet a contract. A `2.2.0` project may hold earlier-format records; they read as non-values where they do not conform and produce at most informational warnings.
- **BR-011 Proportionality (D11).** Implementation and verification stay lightweight and proportional to an auxiliary feature: no abstraction, dependency, test infrastructure or process beyond what the contracts of this specification require.
- **BR-012 Durable record.** The Product Owner's clarification D11 and the revision of D8 are recorded durably in the Story's approved direction record, referenced from the Story hub and from this specification.

---

## 8. Non-Functional Requirements

- **NFR-001 Zero functional dependency.** With the layer absent, disabled or failing, every existing output, exit code and behavior of every command is identical (the same project on the same Toolkit gives the same result apart from the added contract warnings of FR-021).
- **NFR-002 Determinism and locality.** Results depend only on the bytes read and the methodology version. No network, no AI, no process, no clock, no environment variable, no locale and no version-control data is used.
- **NFR-003 Bounded work.** The work grows only with the number of contracted documents (version level: the version hub and the two registries; Story level: the Story hub and `03-tasks.md`), never with the size or number of unrelated documents. Each contracted document is read under a size bound. No recursion beyond the existing validation traversal is added, and `fixes/` and `knowledge/fundamental/` remain unread.
- **NFR-004 Security and privacy.** The existing containment, link and read-only guarantees of Core file access hold. Contracted content is treated as data, never as instructions, and is never printed (FR-024).
- **NFR-005 Lightweight verification.** Verification is deterministic and fixture-driven within the existing test infrastructure: no browser, network, model, new runner or new harness. The Plan states the proportional budget and adds only the contract fixtures that the acceptance criteria need.
- **NFR-006 No dependency without need.** A runtime dependency is added to Core only if the Plan justifies it against a minimal reader (D7); the self-contained package invariant is preserved.
- **NFR-007 Distribution integrity.** The Toolkit stays one self-contained npm package; methodology `2.2.0` is part of it and its identity is verifiable by the existing gates.
- **NFR-008 Constitutional invariants.** Local-first, version-control independence, methodology authority (application code does not duplicate or enforce workflow reasoning), filesystem truth (nothing is fabricated, repaired or shown as complete), knowledge integrity, independent versioning, shared Core and project isolation all hold.

---

## 9. Acceptance Criteria

Verification is by deterministic fixtures and inspection; the Plan defines the scenarios and their budget.

**Methodology definition**

- **AC-001 (FR-001).** The development copy of `DEVELOPMENT_METHODOLOGY.md` contains the contract section exactly once. It defines C1 to C9, the anchors and reading rules, the state-cell grammar with the separator, every term set of FR-009, the five result kinds, the derived-fact rules, the writer rules and the statement that the layer is optional, best-effort and informational. It is byte-identical in the `2.2.0` distributed resource.
- **AC-002 (FR-002).** Every Skill that writes a contracted record contains a reference to the canonical section. A search of all Skills and governing documents finds the separator grammar, the term sets and the registry columns **only** in the canonical section.
- **AC-003 (FR-003).** The canonical section defines the registry columns `ID | Summary | Status | Evidence`. `rdd-register-version` refers to that definition and no longer to "RDD Core conventions" for the registries.
- **AC-004 (FR-004).** The Core lists Release Blocker statuses `Open`, `Resolved`, `Withdrawn`. A comparison with the previous text shows no change to the rules on designation, withdrawal, settlement or Product Owner authority.
- **AC-005 (FR-005).** `rdd-reconcile` contains no instruction to write a Story `Status:` value; the Core states closure only through Reconcile `Completed`. No existing hub under `knowledge/ongoing/` differs from before in any `Status:` line.
- **AC-034 (FR-030, Amendment A-1).** The canonical section contains the self-validation rule exactly once, with each element of FR-030 (one validation at the end of the stage, only the warnings of documents in the current scope, autonomous correction of unambiguous formatting violations preserving meaning, states, evidence, decisions, approvals and authority, one follow-up validation only if something was corrected, no validation after every edit, no repair of unrelated or historical documents, no invented state, non-blocking continuation and escalation only for a genuine Product Owner decision). Each of the twelve Skills that write a contracted record applies it by a reference and does not restate its procedure; `rdd-reconcile-methodology` does not. No command, script, option, dependency or repair mechanism is added.
- **AC-006 (FR-006).** The writer rules are in the canonical section, and the `rdd-implement` progress instruction places the annotation after the state term.

**Grammar and results**

- **AC-007 (FR-007).** Fixtures show: a table is found when its columns are in any order, with extra columns, varied whitespace and alignment, and with an escaped `\|` in a cell; a heading, field or table inside a code block is ignored; CRLF and LF files read identically; an indented `- **Name:**` is not a field; two matching headings, two matching tables, two matching fields, a repeated required column or a repeated row label each read `Ambiguous` and none selects a first match.
- **AC-008 (FR-008).** For a state cell, `Completed`, `Completed (revision 2 approved 2026-12-08)` and `Completed; approved` read `Completed`. `**Completed**`, `` `Completed` ``, `completed`, `Done`, `Completed - note`, `Completed, note`, `Completedx`, `(Completed)`, an empty cell and a cell whose first word is annotation each read `Invalid`.
- **AC-009 (FR-009).** Each term set accepts exactly its members. `Skipped` reads as a value only for `3. Sandbox` and is `Invalid` elsewhere and in Story 000. `Withdrawn` is `Invalid` in `ISSUES.md`; `Known Behavior` is `Invalid` in `RELEASE-BLOCKERS.md`. A check shows that no term of any set is the beginning of another term of the same set.
- **AC-010 (FR-010).** `Q-014` and `RB-001` read as identifiers in their own registries; `RB-001` in `ISSUES.md`, `Q-14`, `Q-` and `q-014` read `Invalid`; two rows sharing an `ID` both read `Ambiguous`. `Created: 2026-12-07` reads a date; `2026-13-45` and `Dec 7` read `Invalid`. `Released: —` and `Released: 2026-12-07 (date of the transition)` read a value; `Base Version: —` and `Base Version: [v1](../v1/v1.md)` read `none` and `v1`.
- **AC-011 (FR-011).** For one fixture per result kind, the reader returns exactly `Missing`, `Unreadable`, `Invalid`, `Ambiguous` or `Unsupported` and never a value; the result of one invalid cell does not change the other cells of its table; an absent, ambiguous or wrong-header table changes every value read from it.

**Contracts**

- **AC-012 (FR-012).** A Story hub fixture with the six stages in different states returns each state. The Story reads closed only when `6. Reconcile` reads `Completed`: a fixture with `04-reconcile.md` present, a `Status: Reconciled / Closed` line and `Completed` in the version table, but Reconcile `In Progress`, reads not closed. A fixture with `In Progress` on Sandbox, Tasks and Implement at once returns exactly those states and derives no current or paused stage. An extra row `7. Extra` is ignored. A hub without the `## Stages` section reads `Missing` for all six.
- **AC-013 (FR-013).** A version hub fixture returns `Status`, `Base Version`, `Created` and `Released`. A version reads released only when `Status` reads `Released`: a folder named like a released version with `Status: In Development` reads in development. A Story hub returns `Name`; a Story whose H1 differs from its folder name keeps its path identity and its field `Name`.
- **AC-014 (FR-014).** Registry fixtures: a valid table returns the counts per status with `Known Behavior` separate from `Open`; a row with an invalid status or a repeated `ID` counts as undetermined; a registry with no table, an unreadable file, a wrong header or two tables makes the Release Blocker count undetermined and the result is **never zero**; a table with a header and no rows reads zero known open and zero undetermined; two versions' registries are never merged; a closed Story fixture leaves its Issues unchanged.
- **AC-015 (FR-015).** A task fixture with 6 parent slices of which 4 are `[x]`, with sub-slices in either state, reads 4 of 6 (sub-slices not counted); `[X]` counts as checked; a repeated number reads `Ambiguous`; an unindented task item without the parent form reads `Invalid`; a `## Slice List` with no parent slice reads `Missing`, never `0 of 0`; a `## Slice List` inside a code block is ignored.
- **AC-016 (FR-016).** A `000-migration` hub fixture with `Closure: Not Closed` and with `Closure: Closed 2026-12-20 (D-0007)` reads each; its stage rows read one of the four terms; an annotation in a Story 000 stage cell reads `Invalid`; the same hub is never read as a six-stage Story, and an ordinary Story hub is never read as Story 000.
- **AC-017 (FR-017).** A Version Stories table fixture returns each row's `Completed` or `Not Completed`; a row that disagrees with its Story hub produces no finding in the reader and none in `rdd validate`.
- **AC-018 (FR-018).** With the manifest version `2.2.0`, contracted values read. With `2.0.0`, `2.1.0`, `3.0.0` and with an unusable manifest, every value reads `Unsupported` and a trace shows no contracted document opened. No set is chosen by proximity.

**Reader**

- **AC-019 (FR-019).** Running the reader twice over the same fixtures gives identical results, independent of working directory, environment variables, locale, clock and the order a directory lists its entries. A corpus of malformed inputs (empty file, binary data, a very long line, mixed line endings, unclosed code fence, a table with a ragged row) returns results and throws nothing. A before-and-after snapshot of the project shows nothing written or created. The parsing of text is exercised with fixtures alone, without a filesystem.
- **AC-020 (FR-020).** A contracted document that is a symbolic link reads `Unreadable` and the link is not followed; a link whose target lies outside the project root is never opened; a file over the bound and a file that is not valid UTF-8 read `Unreadable`; a trace of a run shows only contracted documents opened, all read-only.

**`rdd validate`**

- **AC-021 (FR-021).** On a `2.2.0` fixture project with one nonconforming record of each result kind, `rdd validate` prints one warning per nonconformance with a stable code, the document path, the contract and the result kind; on a `2.2.0` fixture whose records all conform it prints none.
- **AC-022 (FR-022).** For the same fixture project with and without nonconforming records, the errors, notices, existing findings, counts and exit code are identical, and with only contract warnings the exit code is 0 and the line `No errors found.` appears. With an existing error the exit code is 1 as before.
- **AC-023 (FR-023).** Golden outputs and exit codes of `rdd validate` on `2.0.0` and `2.1.0` fixture projects are byte-identical to those before this Story. A fixture lacking its version hub produces only the existing layout finding; a Story without `03-tasks.md` produces no finding; fixtures with a mismatched Version Stories table, `Released` with `Released: —`, and a closed Story with an open Issue produce no contract finding.
- **AC-024 (FR-024).** No contract warning contains a cell text, an annotation or other content; a hostile value in a label, row or path is escaped as the existing rules require; the closing statement for a `2.2.0` project says that only the conformance of contracted records was examined and that their meaning was not judged, and no output says that records are valid, complete or correct.
- **AC-025 (FR-025).** With an injected failure inside the contract reading, `rdd validate` exits and prints exactly as it does for the same project without the layer, and shows no error for the failure.

**Methodology `2.2.0`**

- **AC-026 (FR-026).** `2.2.0` appears in the manifest and the version ledger with its identity digest; the development copy and distributed resources of every governing document and Skill are byte-identical; the structural rule set for `2.2.0` has the Knowledge layout of `2.1.0` and a `2.2.0` fixture project gets no `layout-rules-unsupported` notice; the contract data is keyed `2.2.0`; the existing distribution gates (rule set and ledger consistency, resource verification) pass.
- **AC-027 (FR-027).** Byte comparison shows the `2.0.0` and `2.1.0` ledger entries, identity digests, resources and rule sets unchanged, and no file of the Migration Story folder or its evidence is modified by this Story. The Plan records and the Product Owner approves the sequencing before any development-copy change that could affect that Story.
- **AC-028 (FR-028).** A fixture project on `2.1.0` is brought to `2.2.0` with the existing `rdd update` report and confirmation; the command line shows no new command or option; no Knowledge document differs after the update.

**Boundaries and obligations**

- **AC-029 (FR-029).** A difference of the working tree before and after the implementation shows no change to an existing record under `knowledge/ongoing/` other than this Story's artifacts and its version-tracker rows, and no change under `apps/studio`. The behavior of `rdd init`, `rdd adopt`, `rdd update`, `rdd agent`, `rdd agents` and `rdd studio` is unchanged by the existing suites; a guard or inspection shows that no module other than the `rdd validate` path calls the reader.
- **AC-030 (BR-001, BR-002, NFR-001).** For a `2.2.0` fixture project whose contracted records are all missing, invalid, ambiguous or unreadable, every command other than the added warnings behaves exactly as for a project whose records are valid, and no file or directory becomes inaccessible. The reader's results carry no instruction to hide or block anything.
- **AC-031 (NFR-003, NFR-004, NFR-002).** On a fixture with many Story folders, a trace shows at most the contracted documents opened per Story and per version, no read of `fixes/` or `knowledge/fundamental/`, no network and no child process; a document of a very large size is not read beyond its bound.
- **AC-032 (BR-011, NFR-005, NFR-006).** The verification added by this Story uses the existing test infrastructure only and no browser, model or network; no new runtime dependency is added to Core, or the Plan records the justification for it against a minimal reader.
- **AC-033 (BR-012, BR-003, BR-004, BR-005).** The direction record shows D8 revised and D11 verbatim; the Story hub refers to both; the reader's public result carries no field that approves, closes, resolves, withdraws or releases; no sidecar, cache or generated status file exists after any run.

### Coverage

| FR | AC | FR | AC | FR | AC |
|---|---|---|---|---|---|
| FR-001 | AC-001 | FR-011 | AC-011 | FR-021 | AC-021 |
| FR-002 | AC-002 | FR-012 | AC-012 | FR-022 | AC-022 |
| FR-003 | AC-003 | FR-013 | AC-013 | FR-023 | AC-023 |
| FR-004 | AC-004 | FR-014 | AC-014 | FR-024 | AC-024 |
| FR-005 | AC-005 | FR-015 | AC-015 | FR-025 | AC-025 |
| FR-006 | AC-006 | FR-016 | AC-016 | FR-026 | AC-026 |
| FR-007 | AC-007 | FR-017 | AC-017 | FR-027 | AC-027 |
| FR-008 | AC-008 | FR-018 | AC-018 | FR-028 | AC-028 |
| FR-009 | AC-009 | FR-019 | AC-019 | FR-029 | AC-029 |
| FR-010 | AC-010 | FR-020 | AC-020 | FR-030 | AC-034 |

Business rules and non-functional requirements are covered by AC-029 to AC-033 and by the criteria they cross-reference (BR-001 to BR-003: AC-030, AC-033; BR-004, BR-005: AC-033; BR-006: AC-018, AC-028, AC-029; BR-007: AC-012 to AC-014; BR-008: AC-021 to AC-023; BR-009: AC-006; BR-010: AC-029; BR-011, NFR-005, NFR-006: AC-032; NFR-001: AC-030; NFR-002 to NFR-004: AC-019, AC-020, AC-031; NFR-007: AC-026; NFR-008: AC-029, AC-031, AC-033).

---

## 10. Edge Cases

- **EC-001 Empty or heading-only document.** Reads `Missing` for every contracted value of that document; never an error.
- **EC-002 Annotation content.** An annotation may hold emphasis, code, links, escaped pipes or parentheses; it is ignored after the separator. A leading emphasis before the term is `Invalid`.
- **EC-003 Stages table without rows, or a stage label repeated.** No rows: the six stages read `Missing`. A repeated label: that stage reads `Ambiguous`; the other stages are unaffected.
- **EC-004 Historical and copied Stories.** A `2.2.0` project may hold Stories written under earlier conventions (a `Status:` line, an H1 that differs from the folder). Only the contracted anchors matter; non-conforming ones read as non-values and yield informational warnings; nothing is rewritten.
- **EC-005 `Released` with `Released: —`, or `In Development` with a release date.** Both fields read as values; no judgment (level 3).
- **EC-006 Registry rows.** An Issue row with `Withdrawn`, or a Release Blocker row with `Known Behavior`, reads `Invalid` for that row and counts as undetermined.
- **EC-007 Registry with notes outside the table.** Text before or after the table is ignored; two tables with the required columns read `Ambiguous`.
- **EC-008 Task items.** Checked parent with unchecked sub-slices counts as one checked parent. Nested items with a parent-like form are indented and are never parent slices.
- **EC-009 Story 000 absent, present in another version, or hub missing.** Absence yields no value and no finding (SD-2). Only the folder name `000-migration` selects the Story 000 reading.
- **EC-010 Folder `fixes/`.** Never read; fix workspaces are identified only by their folder convention.
- **EC-011 Manifest unusable or version unknown.** The version has no contract set: every value `Unsupported`, nothing read, and `rdd validate` behaves exactly as before.
- **EC-012 Concurrent edit during a read.** The result describes the bytes read; no lock or retry is added (consistent with `rdd validate`'s existing limitation).
- **EC-013 Very large document or line.** Over the read bound the document reads `Unreadable`; it is never read whole, and the reader does not slow other values.
- **EC-014 Studio running at the same time.** Unaffected: this Story changes nothing in Studio and holds no lock.
- **EC-015 The reader is called on a project that is not initialized.** Every value reads `Unsupported` (no manifest, no version); nothing is read.

---

## 11. Dependencies

- **Governing documents.** `AGENTS.md` (not changed), `DEVELOPMENT_METHODOLOGY.md` (changed: the contract section, the Release Blocker statuses, the Reconcile closure rule; its §3 Stage 5 iteration loop is already in the development copy), `TEST_METHODOLOGY.md` (applies unchanged), `PRODUCT_METHODOLOGY.md` (empty).
- **Skills** changed or referencing the contract: see FR-002.
- **Existing code.** Core's validation (`packages/core/src/validation/`) and its structural rule format, the methodology package (`packages/methodology`: resources, manifest, version ledger, structural rule sets), Core's project file access (the exact, bounded, link-refusing reads of `packages/core/src/documents/`), the CLI's `validate` command and output.
- **Stories.** `v2/001` (Migration, unfinished: its `2.1.0` evidence and checkpoints must stay intact, sequencing at Plan); `v1/006` (structural validation: the existing output and exit-code contract to preserve); `v1/007` (the update path); roadmap Stories 014 and later (the future consumers; none is built here).
- **Fundamental statements that this Story makes untrue, to be reconciled at Reconcile, never edited at Specify:** `product/project-validation.md` and `technical/project-validation.md` ("structure only", "no Knowledge document is ever opened or read", the closing statement, the traversal bounds, the finding table), `methodology/distributed-methodology.md` (the current version and its provenance, the ledger, the rule sets, the contract data), `methodology/installed-methodology.md` (the development copy), `product/methodology-updates.md` and `product/distribution.md` / `technical/distribution.md` (the version, the resource identity and the inventory counts), `technical/workspace-architecture.md` (the reader's place), `testing/test-infrastructure.md` (the added suites) and the index `README.md`.

---

## 12. Open Questions

1. **For approval:** SD-1 to SD-5 (§1.2). Approving this specification confirms them.
2. **For the Product Owner, outside this Story unless decided otherwise:** the known Core gap noted in the direction (how an Issue deferred to another version is recorded in its source registry). Shall it be registered as an `Open` Issue in `v2/ISSUES.md`? It is not registered here.
3. **Decided at Plan, within D11 (not open to the Product Owner unless the Plan needs it):** the parser (D7: a minimal reader or the existing micromark and mdast stack) judged by the lightest approach; where the contract data and the single lightweight consistency check with the contract text live; the module layout; the warning codes and wording; the read bound; the sequencing of the `2.2.0` freeze with the Migration Story.
