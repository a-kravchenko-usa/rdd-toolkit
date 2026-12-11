# 006-machine-readable-record-contracts — Approved Architectural Direction

**Status:** approved by the Product Owner on 2026-12-10, before specification, and **amended on the same date by decision D11** (§2a), which revises D8 and supersedes any conflicting statement below. This is the input for `/rdd-specify`. It is not a specification, plan or task breakdown, and it changes no Fundamental Knowledge. Specify is `Not Started`. The specification turns this direction into requirements and acceptance criteria. Where this record and a later approved Story artifact differ, the later approved artifact governs.

The direction comes from a read-only investigation (2026-12-10) of the governing documents, every RDD Skill, the templates, the methodology distribution and validation code, Studio's Markdown rendering, and every record under `knowledge/ongoing/`.

## 1. Problem and objective

RDD Studio is deterministic software. It must show an RDD project's actual recorded state without interpreting natural language, inventing workflow state or calling an AI. Agents write semantically equivalent Markdown in varying shapes. Studio is not to get better at guessing. Instead, the methodology defines **machine-readable contracts** for the limited parts of its documents that record authoritative structured state. The methodology owns the contracts, the Skills maintain them, and deterministic consumers read them. There is no second source of truth.

## 2. Product Owner decisions (2026-12-10)

| ID | Decision (Product Owner's words) | Meaning approved in the proposal |
|---|---|---|
| D1 | "Existing headings and table headers as structural anchors. No HTML markers." | A contracted section is found by its exact heading and the first table under it whose header matches exactly (for example `## Stages` with `Stage \| Status \| Artifact`), or by its exact bold field label (for example `- **Status:**`). No `<!-- … -->` markers: Studio's Preview shows raw HTML as literal text, and no existing document has markers. |
| D2 | "State-first cell rule, with an explicitly defined separator grammar." | A state cell begins with exactly one term from its closed set, written plainly (no emphasis or code formatting, case-sensitive). Optional human annotation may follow after a defined separator, and consumers ignore it. Terms are matched longest first, and each set must be prefix-free. The exact separator grammar is defined in the specification. |
| D3 | "Stop generating redundant Story closure status fields. Preserve historical records." | `rdd-reconcile` stops writing the Story hub's `- **Status:** Reconciled / Closed` line. Story closure remains only the Core rule: Reconcile is `Completed`. Existing `Status:` lines in historical and current hubs are not removed or rewritten. |
| D4 | "Approve the proposed Release Blocker status vocabulary, ensuring consistency with existing lifecycle rules." | Release Blocker statuses are `Open`, `Resolved` and `Withdrawn`. Today the RDD Core states `Resolved` and `Withdrawn` explicitly, and `Open` only in practice. Formalizing them must not change designation, withdrawal or settlement rules, or Product Owner authority. |
| D5 | "Version Stories table remains a non-authoritative summary." | Its values are `Completed` and `Not Completed`. Consumers may use it only as a consistency diagnostic, never as Story state. The Story Control Hub stays authoritative. |
| D6 | "No legacy contract support." | Contracts exist only for methodology 2.2.0. A project on any other methodology version reads as `Unsupported`: no rule sets written after the fact, and no nearest-version fallback. |
| D7 | "Parser selection remains a Plan-level decision." | Candidates: reuse the micromark and mdast GFM table and task-list stack already pinned for Studio, which reads what the Preview shows (the investigation's preliminary preference), or a minimal reader. Decided and justified in Plan. |
| D8 (revised by D11) | Original decision: "Approve limited deterministic record-contract validation through `rdd validate`." **Revised meaning (2026-12-10, D11):** `rdd validate` may report contract-conformance findings only as informational or non-blocking warnings. They never independently cause a validation failure, never change an existing validation failure condition and never change the exit code. The original meaning, "reports contract conformance so agents can check their own edits", is kept only in that informational sense. Validation never judges semantic correctness or workflow transitions. | Superseded wording: "`rdd validate` reports contract conformance (level 2 below), so agents can check their own edits. It does not judge semantic correctness or workflow transitions." Read it only as revised by D11 (§2a). |
| D9 | "Approve methodology version 2.2.0, subject to existing versioning rules and coordination with the unfinished Migration Story." | 2.2.0 carries the contracts and the implementation-iteration loop already in the development copy. See §6. |
| D10 | "Count parent slices only." | Task progress is the number of checked top-level parent slices out of all parent slices. Sub-slices are code checkpoints and are not counted. |
| D11 | Optional, best-effort informational layer (Product Owner, 2026-12-10, after D1 to D10 were approved; verbatim in §2a). | The machine-readable record layer is an optional, best-effort informational enhancement, intended primarily to enrich the future visual experience of RDD Studio. It is not a functional dependency, a workflow engine or a mandatory correctness mechanism. It supersedes any conflicting earlier requirement and revises D8. See §2a. |

### 2a. Product Owner clarification D11 (2026-12-10, recorded durably)

Given by the Product Owner with the instruction to specify this Story, as an additional decision "superseding any conflicting earlier requirements". Verbatim:

> The machine-readable record layer is an optional, best-effort informational enhancement intended primarily to enrich the future visual experience of RDD Studio. It is not a functional dependency, workflow engine, or mandatory project correctness mechanism.
>
> * Recognition failures must fall back to ordinary filesystem representation.
> * State extraction failures must simply omit the corresponding visual enhancement.
> * Missing, malformed, ambiguous, unreadable, or unsupported records must never block normal product functionality.
> * Never substitute invented state or falsely report zero open Release Blockers.
> * Contract-conformance findings in rdd validate must be informational or non-blocking warnings. They must not independently cause validation failure or change existing validation failure conditions.
> * Do not introduce legacy parsers, recovery mechanisms, automatic repairs, complex compatibility layers, or unnecessary abstractions.
> * Keep implementation and verification lightweight and proportional to the auxiliary nature of this feature.
>
> Preserve existing methodology authority, filesystem access boundaries, and functional behavior. Record this clarification durably and update the earlier D8 decision accordingly. Prioritize simplicity, graceful degradation, and zero functional dependency.

Effect on the statements of this record (the approved specification states each as a requirement):

| Earlier statement | Effect of D11 |
|---|---|
| D8, and §5.2 "Validation levels", level 2: `rdd validate` reports contract conformance "so agents can check their own edits" | Revised: informational or non-blocking warnings only; no effect on any existing failure condition or on the exit code. |
| §8, open item "the shape and exit-code effect of the `rdd validate` report (D8) within the approved limits" | The exit-code effect is settled: none. The shape (codes, wording) remains a Plan matter within D11. |
| §5.2 Writers: "with a sync test against the methodology text" | Scaled to D11: at most one lightweight consistency check between the reader's literal term sets and the contract text, in a form chosen at Plan; no elaborate sync machinery. |
| D7 parser selection, left to Plan | Unchanged, but Plan chooses the lightest approach that meets the approved contracts and adds no abstraction or dependency D11 does not justify. |
| D5 "consumers may use it only as a consistency diagnostic" | Permissive wording, not an obligation: this Story builds no comparison of the Version Stories table with Story hubs. |
| §3 progressive enhancement, layers 2 and 3 | Reinforced: recognition and state extraction are optional enhancements, never dependencies of any product function. |
| §5.2 results `Missing`, `Unreadable`, `Invalid`, `Ambiguous`, `Unsupported` and "an unreadable or invalid registry never means zero" | Unchanged and consistent with D11: a non-value result omits the enhancement, never invents state and never reports zero. |

## 3. Scope clarification: one current contract and progressive enhancement

The Product Owner's words: "We explicitly do not want to invest in backward-compatible document parsing, historical format recognition, automatic document conversion, or legacy visualization compatibility. Support one current machine-readable contract." And: "Do not introduce compatibility machinery to solve this problem."

The future Studio visualization follows a **progressive enhancement architecture**. This Story implements none of it, but its outputs must make it possible:

1. **Filesystem representation:** every normally accessible directory and Markdown document stays navigable, independently of methodology recognition.
2. **Methodology recognition:** recognized reserved entities may get specialized visual representations.
3. **State extraction:** successfully parsed authoritative records may add dynamic states, counters, progress and animations.

An unrecognized directory stays an ordinary skyscraper, and an unrecognized Markdown document stays an ordinary billboard. A recognized entity whose state cannot be parsed stays accessible without invented state. Failures of recognition or state extraction never hide accessible filesystem objects or prevent ordinary navigation.

## 4. Additional requirements and boundaries

- More than one matching contracted section, field or table produces an `Ambiguous` diagnostic. The first match is never selected silently.
- Markdown remains the single source of truth. No JSON sidecars, databases, generated status files or duplicated metadata.
- Lifecycle semantics and Product Owner authority are unchanged. This includes the six-stage lifecycle, reconciliation, Issue and Release Blocker governance, version lifecycle, migration, the Bug Fix Lifecycle and testing governance. Deterministic consumers read, validate and display. They never approve, close, resolve, withdraw or release.
- Historical documents are not rewritten.
- No visual representations or Studio animations in this Story.
- Implementation and verification stay proportional to the actual scope.
- The methodology version transition is coordinated with the unfinished Migration Story without disrupting its evidence, candidate inputs or checkpoints (§6).

## 5. Approved contract proposal (to be made exact in the specification)

### 5.1 Inventory

| Contract | Classification | Authoritative source | Consumer use |
|---|---|---|---|
| C1 Story stages | Necessary | Story Control Hub, `## Stages` table, rows `1. Specify` … `6. Reconcile` | State of each stage; Story closed only if Reconcile is `Completed` |
| C2 Version status | Necessary | Version Control Hub, `- **Status:**` (`In Development`, `Released`) | Released or in development |
| C3 Issue registry | Necessary | `ISSUES.md` table: `ID` (`Q-NNN`, unique), `Status` (`Open`, `Resolved`, `Known Behavior`) | Open Issues; Known Behavior shown separately |
| C4 Release Blocker registry | Necessary | `RELEASE-BLOCKERS.md` table: `ID` (`RB-NNN`, unique), `Status` (`Open`, `Resolved`, `Withdrawn`) | Number of open blockers |
| C5 Task progress | Useful | `03-tasks.md`, top-level checkboxes `- [ ] **N. Title**` under `## Slice List` | Parent slices recorded complete out of total (D10) |
| C6 Version metadata | Useful | Version hub `Base Version`, `Created`, `Released` (an ISO date or `—` first) | Lineage and dates |
| C7 Story name | Useful | Story hub `- **Name:**` | Label |
| C8 Story 000 | Useful, no new rules | The existing fixed template of `rdd-migrate` §3.1 (`Closure:`, stages M0–M7, one word per cell) | Migration shown as migration, never as the six-stage lifecycle |
| C9 Version Stories table | Summary only (D5) | Version hub `## Stories` (`Completed`, `Not Completed`) | Consistency diagnostic only |

Not contracted: the Artifact column, the Story `Status:` line (D3), Relevant tags, Key Decisions, implementation logs, fix workspace contents (fix workspaces are identified only by their existing folder convention `fixes/<problem-id>-<short-name>/`), and the content of specifications, plans and reconciliations.

### 5.2 How consumers read the records

- **Results:** every contracted value reads as a value, or as `Missing` (document, section, row or field absent), `Unreadable` (read failure, not UTF-8), `Invalid` (grammar broken: unknown term, wrong header, malformed ID, ID with the wrong prefix for its registry), `Ambiguous` (duplicate section, field, stage label or ID) or `Unsupported` (the project's methodology version has no contract set). No optimistic default.
- **Table parsing:** GFM tables. Required columns are found by exact header text, and extra columns and any column order are allowed. Whitespace and alignment are irrelevant, and escaped `\|` is respected. A table inside a code block is not a table.
- **Derived facts:** a Story is closed only if Reconcile reads `Completed`; the existence of `04-reconcile.md`, the `Status:` line and the version table never establish it. A version is released only if its Status reads `Released`; the existence or name of its folder never establishes it. Open Release Blockers are reported as known open plus undetermined; an unreadable or invalid registry never means zero. Issues are version-specific and never merged across versions; a closed Story never implies a resolved Issue. A checked parent slice means recorded complete, never verified. During an implementation iteration, several stages may be `In Progress` at once; no "current stage" or "paused" state is inferred.
- **Writers:** a canonical contract section in `DEVELOPMENT_METHODOLOGY.md`, referenced by the Skills rather than repeated. Writers keep anchors, headers, labels and IDs, change only cells within their authority, never duplicate a contracted section, and put annotations after the state term. Version-keyed literal record rule data in `@rdd-toolkit/methodology` (beside the structural rule sets), with a sync test against the methodology text.
- **Validation levels:** (1) Markdown syntax: no check needed. (2) Contract conformance: deterministic, in Core and reported by `rdd validate` (D8). (3) Semantic correctness and (4) workflow authorization: out of scope.

## 6. Methodology version 2.2.0 and the Migration Story

- 2.2.0 includes the record contracts and the implementation-iteration loop already in the development copy (commit `7ecd63b`; not yet carried by any methodology version).
- Methodology `2.1.0` was first committed in `6714cce` and belongs to the unfinished Migration Story ([v2/001](../001-existing-project-migration/001-existing-project-migration.md), roadmap Story 009). Its evidence, candidate inputs (including candidate `65880247…c0a6`) and checkpoints must not be overwritten or invalidated. The 2.1.0 resources, manifest identity, ledger entry and rule set stay unchanged; 2.2.0 is a new version under the existing regeneration and ledger rules.
- **Plan of this Story determines the safe sequencing** of development-copy changes and the 2.2.0 freeze relative to the Migration Story's remaining slices 8 to 13. These include its final candidate and development-copy checks, which already differ from the distributed `2.1.0` because of the iteration loop. The unfinished Migration Story does not block this Story's Specify or Plan.
- Roadmap: this Story is roadmap Story 013a, before Visual World Foundation (014) and the later visualization Stories. The Migration Story's AC-059 is verified against the roadmap as committed in `6714cce`, under the Product Owner's authorization recorded in that Story's hub on 2026-12-10.

## 7. Verified findings behind the direction (2026-12-10)

- **Already deterministic:** all 14 Story hubs have one `## Stages` heading, the exact header and the six exact stage labels. All 84 stage cells begin with a valid state term (41 carry annotations). All 19 registry rows in the four registries use `ID | Summary | Status | Evidence`, unique well-formed IDs, and Status cells that begin with a valid term (10 annotated). Both version hubs have a valid Status. All 114 parent slices in the 14 tasks documents use `- [ ] **N. Title**`.
- **Why cells carry annotations:** `rdd-implement` Step 5 tells agents to write "state, completed parent-slice count and next action" in the Implement cell.
- **Redundant closure line:** `rdd-reconcile` sets "Story status to `Reconciled / Closed`", a field the registration template does not contain and the Core does not define (D3).
- **Missing template:** no Skill or Core section defines the registry table columns; `rdd-register-version` refers to "RDD Core conventions" that do not exist.
- **Studio rendering:** the Preview renders raw HTML, comments included, as literal text (Story v2/005, `apps/studio/src/page/documents/markdown.ts`). The `01-spec.md` reservation comment is also shown as text.
- **Existing invariants:** structural validation reads no document content, and Fundamental states that no code interprets content (`knowledge/fundamental/methodology/distributed-methodology.md`, `knowledge/fundamental/product/project-validation.md`). This Story introduces reading of contracted records only, which must be reconciled into those statements.
- **Copied Stories:** identity is the path, not the H1. v2/001 still carries the H1 of v1/009.

## 8. Open items for Specify and Plan

- The exact separator grammar (D2) and the exact term sets, including how D4 is stated consistently with the Release Blocker lifecycle rules.
- The parser (D7). The shape (codes, wording) of the `rdd validate` report (D8, revised by D11). Its exit-code effect is settled by D11: none.
- The sequencing of development-copy changes and the 2.2.0 freeze (§6).
- Known gap, outside this Story unless the Product Owner decides otherwise: the Core does not say how an Issue deferred to another version is recorded in its source registry.
