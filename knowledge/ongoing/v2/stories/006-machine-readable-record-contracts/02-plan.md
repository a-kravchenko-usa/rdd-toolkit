# 006-machine-readable-record-contracts — Technical Plan

**Story:** `knowledge/ongoing/v2/stories/006-machine-readable-record-contracts/` (roadmap Story 013a). **Version:** v2. **Revision:** 4, **approved by the Product Owner on 2026-12-14** with decisions R4-1 to R4-6 (§6.1); only PD-1 and the slice 5 trigger are revised. Revision 3 was approved by the Product Owner on 2026-12-10 (revised PD-1 included); its slice 5 trigger is superseded. Revision 2 was approved on 2026-12-10 (PI-1, PI-2, the two record-reading safeguards and the architecture, scope and verification strategy, all unchanged by revisions 3 and 4). Sandbox stays `Skipped`. No branch, worktree or commit is created, and none is needed (§6.1).
- Revision 1 was accepted in principle on 2026-12-10, with PI-1, PI-2 and Sandbox `Skipped` approved.
- Revision 2 resolved PD-1 (§6.1) with an isolated worktree and branch.
- **Revision 3 (Product Owner clarification, 2026-12-10)** revises only PD-1 and its entry conditions (§0, §6.1, §6.2 items 4 and 5, §8): Stories are developed sequentially in one working directory and the Migration Story is suspended, so the worktree, branch, second dependency installation and merge are withdrawn. No requirement, architecture decision, slice boundary, verification check or approval gate other than the Git arrangement changes.
- **Revision 4 (Product Owner decision of 2026-12-14, Story [v2/012](../012-studio-integration-and-verification/01-spec.md#12-open-questions), OQ-1)** revises only PD-1 and the slice 5 trigger (§0, §6.1, §6.2 item 5, §8, §9): slice 5 no longer waits for the Migration Story's Implement. It waits instead for that Story's correction package 3 (N-1, N-2 and N-4, including the security finding F-6) to be applied to the development methodology and verified by deterministic checks. Full real-agent migration acceptance is deferred, not waived. The implications are in §6.1.3. Slices 1 to 4, their evidence and every requirement, architecture decision, slice boundary, verification check and approval gate stay as approved. Implement had started (4 of 5 parent slices complete); this revision invalidates none of that work.
- Revision 2 also adds two reading-rule refinements to §1.2, made for the Product Owner's priority that no state is derived from non-record content: HTML blocks are masked, and fields are read only in the preamble. **Input:** the approved [specification](./01-spec.md) (revision 1, SD-1 to SD-5), the approved [architectural direction](./architectural-direction.md) (D1 to D11) and the Product Owner's proportionality clarification for Plan recorded in the [Story hub](./006-machine-readable-record-contracts.md).

The plan meets every criterion with the lightest focused check. It adds no runtime dependency, no test infrastructure, no runner and no harness.

---

## 0. Decisions for the Product Owner

| ID | Decision | State |
|---|---|---|
| **PD-1** | **Sequencing with the Migration Story** (FR-027, AC-027). | **Revised in revision 4 and approved by the Product Owner on 2026-12-14** (decisions R4-1 to R4-6, §6.1; Product Owner decision of 2026-12-14, Story v2/012 OQ-1). Everything still runs **in the existing working directory on the current branch**, sequentially. Slices 1 to 4 are complete. Slice 5, the `2.2.0` freeze, **no longer waits for the Migration Story's Implement** (its slice 13 and `Completed` state are no longer conditions). Its trigger is a **content** trigger with no Git component, all three required: (1) the Migration Story's **correction package 3** (N-1, N-2 and N-4, including the security finding F-6) has been applied to the development methodology through that Story; (2) it has been **verified there by deterministic checks**, recorded in that Story's implementation log; (3) **the Product Owner confirms both**. Full real-agent migration acceptance is **deferred, not waived** (§6.1, §6.1.3). *History:* revision 3 (approved 2026-12-10) required the Migration Story's slice 13 checked, its Implement `Completed` and the Product Owner's confirmation; revision 2 used an isolated worktree and branch. |
| **PI-1** | **How AC-002 ("the term sets only in the canonical section") is read.** | **Approved by the Product Owner on 2026-12-10.** The canonical section is the only place that defines the reading grammar, the separator, the registry table template and the closed term sets **as contracts**. Skills that list a term set as a writing instruction (`rdd-plan` §4 today) replace that list with a reference. The existing **lifecycle rules** that give the terms their meaning stay where they are and are not "restatements": the stage-state sentence of Core §1, the Issue status table, the Release Blocker withdrawal rules, §7.1 and §7.3.3 for Story 000, and `rdd-migrate`'s own Story 000 template, which FR-016 keeps as the C8 source. Changing them would change lifecycle text, which §4 of the specification puts out of scope. A literal reading of AC-002 would require deleting the Issue status table. |
| **PI-2** | **How AC-023 ("byte-identical to those before this Story") is checked once `2.2.0` is bundled.** | **Approved by the Product Owner on 2026-12-10.** When the Toolkit bundles `2.2.0`, a `2.1.0` project gets the two existing `version-not-bundled` notices. That is the existing rule for any newer bundled version, not an effect of the record layer. AC-023 is therefore checked as NFR-001 defines it: the same project on the same Toolkit, with the layer enabled and with it disabled through a test seam, gives byte-identical output and the same exit code. The existing exact-output tests of `rdd validate` stay unchanged, apart from the bundled-version literals the freeze forces (registered as assertion changes, as the Migration Story did for `2.1.0`). |

Everything else is decided in this plan within D11 and needs approval only as part of the plan: the parser (§1.2), the module layout (§1.3), the read bound (§1.5), the warning codes and wording (§3.2), and the place of the canonical section (§1.7).

---

## 1. Architectural and Domain Changes

### 1.1 Shape

```text
@rdd-toolkit/methodology  src/records/          RECORD_CONTRACT_SETS: literal data keyed "2.2.0"
                                                (anchors, labels, term sets, ID prefixes, folder segments)
@rdd-toolkit/core         src/records/          the reader: pure text reading + one file-level traversal
                          src/validation/       one added step: issues -> warnings, fault-contained
@rdd-toolkit/cli          commands/validate-output.ts   wording of the new warnings, statement choice
methodology development copy                    canonical section + Skill references (Phase B)
packages/methodology resources                  methodology 2.2.0 (Phase B)
```

Nothing else changes. Studio, `init`, `adopt`, `update`, `agent` and `agents` are untouched (FR-029). Core's validation stays the only caller of the reader.

### 1.2 Parser: a minimal reader in Core (D7)

**Decision: a minimal, dependency-free line reader in `@rdd-toolkit/core`.** It reads only the subset of Markdown the contracts use, and the canonical section states that subset as the contract's reading rules (FR-001).

Why not the micromark and mdast stack:

- Those packages are page build inputs today. Studio bundles them into its page, and they are not runtime dependencies of any server module. For Core to use them at run time they would have to be vendored into `lib/` like `ws`: about 30 packages added to the distribution inventory, the `vendored-third-party-code` policy, the descriptor and the notices, plus a runtime dependency for Core. NFR-006 and D11 rule that out for an auxiliary layer.
- The contracts need only ATX headings, fenced code blocks, pipe tables and top-level list items, which a line reader handles in a few hundred lines of pure code.

**Known difference, accepted (revision 2).** The reader can disagree with Studio's Preview only for shapes no Skill writes: a table without a leading `|`, a heading indented one to three spaces, or a setext heading. In each case the record reads `Missing` and gets an informational warning: the enhancement is missing, and no state is derived. The canonical section documents the subset. No other workaround is added (D11).

**No state from non-record content (revision 2, Product Owner priority).** Revision 1 accepted one case in which the reader could read a table inside an HTML block, which a GFM renderer would not treat as a table. Revision 2 removes that case with the masking rule 2a below. It also confines fields to the document's preamble (rule 5), so that a bullet in Key Decisions or a quoted template can never supply a value.

**Reading rules the reader implements** (the canonical section states them, §1.7):

1. **Lines.** CRLF becomes LF before reading. Text is decoded as UTF-8 with `fatal: true`.
2. **Code.** A line that begins (column 0 to 3) with three or more `` ` `` or `~` opens a fenced block. It closes at a line of the same character, at least as long, with nothing else but spaces. An unclosed fence runs to the end of the document. Nothing inside a fence is an anchor, a table, a field or a task item.
2a. **HTML blocks are masked like code** (revision 2). A line that begins (column 0 to 3) with `<` starts a masked block, and nothing in it is read. The block ends as follows:
    - for `<!--`, at the first line containing `-->`;
    - for `<script`, `<pre`, `<style` or `<textarea`, at the line containing the matching closing tag;
    - otherwise, at the next blank line.
    These are CommonMark's HTML-block end conditions, reduced to three rules. A `<` inside a line (a cell, a bullet) starts nothing, because table rows begin with `|` and fields begin with `-`. A commented-out or HTML-wrapped `## Stages` therefore never yields a value.
3. **Heading.** An unindented ATX line `#{1,6} <text>`. Its text is trimmed, with an optional closing `#` sequence removed. A contracted section is a heading whose text and level equal the contract exactly. It runs to the next heading of the same or a higher level.
4. **Table.** Lines beginning with `|`: a header row, then a delimiter row whose cells match `:?-+:?`, then the rows until the first line that does not begin with `|`. Cells are split on unescaped `|`, and `\|` becomes a literal `|`. Cells are trimmed. A required column is found by exact header text: present once is required, twice is `Ambiguous`, absent is `Invalid` (wrong header). Extra columns and any order are allowed. A ragged row reads its missing cells as empty.
5. **Field.** An unindented line `- **<Label>:** <value>` in the document's **preamble**, that is, before the first heading of level 2 or deeper (revision 2). Every contracted field is there in every template: the Story hub, the Version Control Hub and the Story 000 hub. The value is the rest of the line, trimmed. An indented line is never a field. A field-shaped line after the preamble is ignored. Two matching fields in the preamble read `Ambiguous` (FR-007.5).
6. **Task item.** An unindented line `- [ ] ` or `- [x] ` or `- [X] `.

### 1.3 Contract data (`@rdd-toolkit/methodology`, `src/records/`)

- **`contracts.ts`**: `RECORD_CONTRACT_SETS`, an `as const` list with one entry, `methodologyVersion: "2.2.0"`. It is pure literal data like `rule-sets.ts`: no import, function, template literal or computed value. It holds:
  - Folder segments, never paths: the version member place (`knowledge`, `ongoing`), the Stories folder (`stories`), the document names (`{member}.md`, `ISSUES.md`, `RELEASE-BLOCKERS.md`, `03-tasks.md`) and the Story 000 folder (`000-migration`).
  - Anchors: `## Stages`, `## Stories`, `## Slice List`, field labels, column names and the stage row labels of C1 and C8.
  - The closed term sets of FR-009, the ID prefixes `Q-` and `RB-`, and which C1 row admits `Skipped`.
- **`format.ts`**: the TypeScript types and `selectRecordContractSet(version)`, which selects by exact string equality, with no range, nearest version or default (FR-018).
- **No runtime schema parser.** Unlike the structural rules, the data is typed at compile time and checked by tests: each set is prefix-free (FR-008), it survives a JSON round trip, and it is literal data (guard). This keeps it lightweight (D11).
- Exported from the package entry. The data is not a resource: it is not under `resources/`, not in `manifest.json` and not in the ledger, so it never enters a resource-set identity (as for rule sets).

Why the literals live here and not in Core: the methodology owns the contracts (BR-004), the direction approved "version-keyed literal record rule data beside the structural rule sets", and Core's existing guard forbids validation code from naming layout entries. The new reader modules follow the same guard (§5.2).

### 1.4 The reader (`@rdd-toolkit/core`, `src/records/`)

About four modules, each with one job:

| Module | Role |
|---|---|
| `markdown.ts` | Pure line reader of §1.2: fences, headings and sections, tables, fields, task items. Input is a string. No contract knowledge. |
| `values.ts` | The result type and the grammar: the state cell with the separator (FR-008), identifiers, calendar-checked dates without `Date` (FR-010), `—`, the Base Version link. |
| `documents.ts` | One reading function per document kind, parameterized by the selected contract set: `readStoryHub` (C1, C7), `readMigrationHub` (C8, plus C7 `Name`, which the `rdd-migrate` template has), `readVersionHub` (C2, C6, C9), `readRegistry` (C3 or C4), `readTasks` (C5). Each returns its values, the derived facts and a list of **issues** (points of nonconformance). |
| `project.ts` | File-level reading over a port: the manifest version, `Unsupported`, the traversal, bounded reads, `Unreadable`. Exports `readProjectRecords(request)` and the internal `readRecords(port, listings, set)` that validation reuses. |

**Result type.** `Value<T> = { kind: "value"; value: T } | { kind: "missing" | "unreadable" | "invalid" | "ambiguous" }`. `Unsupported` is the top-level result `{ status: "unsupported" }`: when it is returned, every contracted value of the project reads `Unsupported` and no document has been opened (FR-018, AC-018). A non-value is never replaced by a default (FR-011).

**Derived facts** are data, never decisions (BR-005, BR-007):

- `closed: Value<boolean>`: `true` only if `6. Reconcile` reads `Completed`. A non-value row gives a non-value, never `false`.
- `released: Value<boolean>` from `Status`.
- Per registry: rows, counts per status, and `undetermined`. A whole-table non-value makes the count `{ undetermined: "all" }`, never zero (FR-014, BR-003).
- `progress: Value<{ checked; total }>` for C5. No parent slice reads `Missing`, never `0 of 0`.
- No "current stage" and no "paused" state is derived.

**Issues.** One issue per point of nonconformance, so that the report stays proportional (SD-5):

- a whole section, table or field problem is **one** issue, even though it affects several values;
- a row or cell problem is one issue per row label, registry ID or row position;
- C5 is one issue per tasks document.

An issue carries only `{ path, contract: "C1".."C9", result, label? }`. The label is a contracted constant (a stage label or field label), a registry ID that matched the grammar, a parent-slice number, or a row position (`row 3`). It never carries cell text (FR-024).

**Traversal** (FR-020, NFR-003). The traversal walks the version member place (non-hidden, real directories only, reached by `inspect` without following links; a hidden entry such as `.000-migration.lock` is not a version), then each `stories/` folder the same way. Listings are sorted in code-unit order. Per version folder it reads the hub, `ISSUES.md` and `RELEASE-BLOCKERS.md`. Per Story folder it reads the hub and `03-tasks.md`; `000-migration` is read as C8 and never as C1. Nothing else is opened: neither `fixes/` nor `knowledge/fundamental/` is listed or read. Inside validation it reuses validation's listing cache, so it adds **no** directory listing.

**Access.** Through the existing project port (`project-file-system.ts`), exactly as validation reads the manifest: `inspect` (no link followed), then `readPrefix(path, BOUND + 1)` (`O_NOFOLLOW`, regular files only, containment through `resolveRead`).

| What `inspect` or the read finds | Result |
|---|---|
| absent | every value `Missing`, **no issue** (SD-2) |
| a link, a non-file, an operation error, more than the bound, not UTF-8 | `Unreadable`, one issue, nothing interpreted |

No new filesystem code is written.

**Totality** (FR-019). The reader catches nothing broadly and throws nothing by design: every branch returns a result. A malformed-input corpus proves it (§5). Validation adds an outer guard as well (§3.1).

### 1.5 Read bound

**1 MiB (1,048,576 bytes) per contracted document**, the same bound as the project manifest. The largest contracted document in this repository is 98 KB (`v2/005`'s `03-tasks.md`), so the bound is about ten times that. A document over the bound reads `Unreadable` and is never read past `BOUND + 1` bytes (EC-013).

### 1.6 Public interface of Core

The added exports are `readProjectRecords`, the record result types, and the `ValidationFindingCode` and `ValidationFinding` additions (§3). Only `src/validation/engine.ts` and `src/index.ts` import `src/records/project.ts`, and a guard asserts it (AC-029). Studio does not use the reader in this Story.

### 1.7 Methodology text (Phase B)

- **Canonical section.** A new subsection `### Machine-Readable Record Contracts` at the end of §1 of `DEVELOPMENT_METHODOLOGY.md`, anchor `#machine-readable-record-contracts`. §1 is the knowledge-and-document chapter, and a subsection renumbers nothing and does not touch §7's preparation-record block, which tests pin. Its outline:
  1. Status: optional, best-effort, informational; never a dependency, workflow engine or correctness mechanism; Markdown stays the single source.
  2. Reading rules (§1.2).
  3. State-cell grammar and separator (SD-4).
  4. Contracts C1 to C9: document, anchor, columns or labels, term set. C4 states the Release Blocker statuses `Open`, `Resolved`, `Withdrawn` (FR-004).
  5. The registry table template `| ID | Summary | Status | Evidence |` and the ID forms (FR-003, FR-010).
  6. The five results and the derived facts.
  7. Rules for writers (FR-006).
  The draft is written in slice 4 and **presented for the Product Owner's review of the exact text before the freeze**.
- **Core edits elsewhere.** §1 "Version-Level Registries" gets one pointer sentence to the canonical section; no rule changes (FR-004, AC-004).
- **Skills.** Each Skill that writes a contracted record gets one reference to the canonical section. Twelve of the thirteen Skills write such a record:
  - Story records: `rdd-register-story`, `rdd-specify`, `rdd-plan`, `rdd-sandbox`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile`;
  - versions and registries: `rdd-register-version`, `rdd-release-version`;
  - registry rows: `rdd-fix`, `rdd-reconcile-fix`;
  - Story 000, registry rows and the version hub row: `rdd-migrate`.
  `rdd-reconcile-methodology` edits only `PRODUCT_METHODOLOGY.md` and gets none. The search behind this list is recorded in slice 4.
- **Amendment A-1 (agent self-validation, Product Owner, 2026-12-10):** one more paragraph in the canonical section, **"Agent self-validation"**, defines the rule once (FR-030), and the existing `Record contracts` bullet of each of the twelve Skills gains one sentence that applies it by reference. It reuses `rdd validate` and the canonical section; no command, script, dependency or repair mechanism. Verified by VC-11 (the rule's elements present once; the Skills refer to it and do not restate it).
- **Specific edits:**
  - `rdd-reconcile` §3 drops "set Story status to `Reconciled / Closed`" (FR-005).
  - `rdd-implement` §5 writes the state term first, then the separator, then the count and the next action (FR-006).
  - `rdd-plan` §4 replaces its stage-state list with the reference (PI-1).
  - `rdd-register-version` §3 replaces "RDD Core conventions" and "the base version's conventions" with the canonical registry template (FR-003).
  - `rdd-migrate` gets one reference sentence and no change to its template or rules (FR-016).
- No existing hub, registry or tasks document is edited (FR-029, BR-010).

---

## 2. Database and Persistence Changes

None. No sidecar, cache, generated status file or persisted state (BR-004). The methodology package gains the literal contract data (§1.3) and, in Phase B, the `2.2.0` resources, manifest and ledger entry under the existing versioning rules (§4.3).

## 3. API and Backend Changes: `rdd validate`

### 3.1 Core (`src/validation/`)

- **One step after the layout check:** `if (selectRecordContractSet(manifest.methodologyVersion))`, then `readRecords(port, listings, set)`, and each issue becomes a warning finding.
- **Fault containment** (FR-025). The step runs inside `try`. An `Interrupted` error or an observed signal still ends the run as `interrupted`, unchanged. **Any other error** discards the step's findings and leaves the result exactly as without the layer, with `recordsExamined: false`. It never becomes an error.
- **Result.** `ValidationResult["validated"]` gains `recordsExamined: boolean`: `true` only when a contract set applied and the step completed. Counts are derived as before, so contract warnings count only as warnings (FR-022).
- **New finding codes**, severity `warning` (they are part of the stable code contract, approved with this plan):

  | Code | Result kind |
  |---|---|
  | `record-missing` | `Missing` (anchor, row, label or field absent in a document that exists) |
  | `record-unreadable` | `Unreadable` |
  | `record-invalid` | `Invalid` |
  | `record-ambiguous` | `Ambiguous` |

  `ValidationFinding` gains the optional `contract` (`C1` to `C9`) and `label`.
- **Not reported** (FR-023): projects whose version has no contract set (SD-1: no finding, no notice, `recordsExamined: false`); absent documents (SD-2); anything semantic. The reader computes no comparison.
- **Test seam:** `request.recordContracts` (default: the shipped catalog). An empty catalog disables the layer (used for the A/B checks of PI-2). A malformed catalog provokes the fault-containment path (AC-025).

### 3.2 CLI wording (`commands/validate-output.ts`)

- **Messages** name the document (the row's path), the contract by name and the label. For example:

  `record-invalid  …/007-x/007-x.md  Story stages (C1), row "2. Plan": the value does not follow the record contract`

  The hint is: `informational only; see the methodology's record contracts; nothing was changed`. The hint names no file, because the existing CLI guard forbids `.md` names in the validate files.
- **Contract names:** C1 Story stages, C2 version status, C3 Issue registry, C4 Release Blocker registry, C5 task progress, C6 version metadata, C7 Story name, C8 Story 000, C9 version Stories summary.
- **Escaping.** Every project value (path, label) goes through the existing `display`. No cell text exists in the finding to print (FR-024).
- **Closing statement.** The existing statement stays **byte-identical** whenever `recordsExamined` is `false`. When it is `true`, a second constant is printed instead. Draft, final wording at slice 3 within FR-024:

  > Structural validation and record-contract conformance only: the contracted records were checked for their form, not their meaning; other document content, and whether Story status and workflow progress are right, were not examined. Validation does not certify that the project is complete, consistent, current or ready for development.

- Exit codes, the `No errors found.` and `n error(s) found.` lines, and the not-verified count are unchanged in code (FR-022).

## 4. Distribution and Methodology Changes

### 4.1 Distribution contract (slice 3)

The new first-party modules (`lib/core/dist/records/*.js`, `lib/methodology/dist/records/*.js`) are added to `tools/distribution/contract/inventory.json`. The existing `tools/distribution` suite stays red until they are declared. The inventory change is **presented as a gate for the Product Owner's approval** (precedent: PA-3), with the count before and after. No third-party component, policy or notice changes.

### 4.2 Development copy (slice 4)

As in §1.7. `AGENTS.md` and `TEST_METHODOLOGY.md` do not change.

### 4.3 Methodology `2.2.0` freeze (slice 5, after the PD-1 gate)

1. **Capture a `2.1.0` project** with the unchanged Toolkit, as an inert byte-exact fixture beside the existing `2.0.0` ones (`tests/fixtures/historical/`, authenticated by `historical-fixture.ts` against the ledger). It is the "earlier project" of AC-028. This reuses the existing mechanism; no new one is added.
2. Copy the development copy's governing documents and Skills into `resources/`. Build the templates as for `2.0.0` (`AGENTS.md` with the placeholder §2 and §6). Then `regenerate --version 2.2.0`.
3. Add the `2.2.0` structural rule set (the `2.1.0` layout, version `2.2.0`).
4. Pin the `2.2.0` ledger identity and rule-set identity in the accepted-version and accepted-structure-rules anchors. **The Product Owner approves the digests.**
5. The update location set is unchanged: the same 17 paths and kinds give the same identity `b01c5dbe…f496`. `locations` must report `Accepted: yes`. If it does not, stop and present it.
6. `verify --development-copy` reports no difference outside the templates. The `2.0.0` and `2.1.0` ledger entries, rule sets and location records are byte-unchanged.
7. Update the tests whose literals name the bundled version (`2.1.0` to `2.2.0`) and register each assertion change in the implementation log.
8. Run the distribution `verify` against a rehearsal tarball. The methodology resource count is unchanged.

## 5. Cross-Cutting Requirements

### 5.1 Applicability

| Obligation | Applies | How it is satisfied |
|---|---|---|
| Product Methodology | no | `PRODUCT_METHODOLOGY.md` holds only its heading |
| Show-Runners | no | `knowledge/fundamental/show-runners/` does not exist |
| Data and classification | `none` | Contracted records are existing Knowledge Markdown, read only. No data is persisted. The project defines no classification. |
| Registries | none touched | No Issue or Release Blocker concerns record contracts. [Q-016](../../ISSUES.md) stays outside the Story. |
| Local-first, no network or AI | yes | Pure reading; existing static guards (Core imports no network or child process) |
| Version-control independence | yes | No `.git` logic; existing guard |
| Methodology authority | yes | The reader checks form only. No transition, comparison or workflow rule is in code (BR-008). |
| Filesystem truth | yes | Non-values are never defaulted; no false zero (BR-003) |
| Knowledge integrity | yes | Read-only. No conversion. No hub rewritten (FR-029). |
| Independent versioning | yes | `2.2.0` arrives only through `rdd update` (FR-028) |
| Shared Core | yes | The reader is in Core; the CLI only words |
| Project isolation | yes | The existing port containment and no-follow reads |
| Distribution integrity | yes | Inventory gate (§4.1); no new dependency; existing verify |
| Sandbox isolation | n/a | No Sandbox work (§7) |

### 5.2 Guards (added to existing guard tests)

- **Core** (`packages/core/test/boundary.test.ts`): `src/records/` uses no mutating port operation, reads no environment, standard input, clock, locale or random value (`process.env`, `Date`, `Intl`, `toLocale`, `Math.random`), and names no layout entry (the existing validation list). Only `src/validation/engine.ts` and `src/index.ts` import `src/records/project.ts`.
- **Methodology:** `src/records/contracts.ts` is literal data and names single segments only (as for `rule-sets.ts`).
- **Studio:** no Studio source references `readProjectRecords` (one assertion in the existing Studio boundary test).

## 6. Delivery Boundaries and Dependencies

### 6.1 The dependency on the Migration Story (PD-1, revision 4)

**Revision 4 (Product Owner decision of 2026-12-14, Story v2/012 OQ-1), approved by the Product Owner on 2026-12-14.** The approval sets these decisions:

| ID | Decision (Product Owner, 2026-12-14) |
|---|---|
| R4-1 | The prerequisite for slice 5 is exactly correction package 3: N-1, N-2 and N-4, including F-6, applied through Story v2/001 and verified deterministically. |
| R4-2 | N-3 and unrelated migration findings stay outside the freeze prerequisite. |
| R4-3 | Methodology `2.0.0` and `2.1.0` stay byte-for-byte unchanged. The migration corrections go into the development copy, for inclusion in `2.2.0`. |
| R4-4 | Full real-agent migration acceptance is deferred, not waived. All existing evidence, findings and acceptance requirements are preserved. |
| R4-5 | F-6 is registered as Issue [`Q-024`](../../ISSUES.md) and Release Blocker [`RB-005`](../../RELEASE-BLOCKERS.md) for public distribution. It does not block the local experiment on a newly initialized project that does not use migration. |
| R4-6 | All completed slices, the verification history, the existing requirements and the approval gates are preserved. |

The Product Owner decided to freeze methodology `2.2.0` before Story v2/012's final installed candidate without waiting for the Migration Story to complete, for the priority of a real-world experiment on a newly initialized project, and to preserve all migration work, findings, acceptance requirements and history. The Product Owner added one condition: before the freeze, the Migration Story's pending correction package 3 is applied to the development methodology and verified by deterministic checks. This revision replaces the slice 5 trigger accordingly (the exact dependency below, §6.1.3). The two facts, the working arrangement of revision 3 and everything else in this section stand. Where the milestone table and the text below changed, the revision 3 reading is kept as history.

**Revision 3 (Product Owner clarification, 2026-12-10).** Stories are developed sequentially in a single working directory. No other developer, agent, computer or session works on this repository concurrently, and the Migration Story's development is suspended. Therefore **no worktree, branch, separate dependency installation or merge is used for Story 006**: every slice runs in the existing working directory on the current branch. Commits are made only when the Product Owner authorizes them, and nothing is pushed. The Git steps G-1 to G-5 and the fallback of revision 2 are withdrawn. The analysis below (the two facts and the milestone table) is unchanged except where it spoke of the branch.

**Two facts decide it:**

1. **The Toolkit bundles exactly one methodology version.** Whatever `packages/methodology/resources/` holds is what every candidate built from that tree ships.
2. **`2.2.0` is cut from the development copy, and a frozen version never changes.** The development copy includes the Migration Story's §7 and the `rdd-migrate` Skill.

**What each Migration Story milestone means for Story 006 (revision 4):**

| Migration Story milestone | Does Story 006 depend on it? | Why |
|---|---|---|
| **Correction package 3 applied to the development methodology** ([notes](../001-existing-project-migration/03-b2-package-3-notes.md): N-1, N-2, N-4 with F-6) | **Yes. Part of the exact trigger for slice 5.** | The freeze copies the development copy, and a frozen version never changes. N-1 changes `DEVELOPMENT_METHODOLOGY.md` §7.10 (and, byte-identical, the preparation procedure); N-2 changes the procedure's routing row; N-4 is the security finding F-6. A `2.2.0` frozen without them would ship the known gaps, including the security one, and only a further version could correct them. |
| **Deterministic verification of package 3** | **Yes. Part of the exact trigger.** | See "Deterministic checks required" below. The checks verify the corrected text; they do not verify agent behavior. |
| **Preservation of candidate inputs and evidence** | **Yes, at all times. It is a constraint, not a wait.** | Story 006 never modifies the `2.1.0` resources, ledger entry, rule set, location record or historical fixtures, the migration fixtures, `docs/preparing-an-existing-project.md`, nor any file of `v2/001`. Preservation is by never editing those files, by the candidate tarball staying outside the repository untouched, and by the baseline record of §6.1.2. Package 3 is applied by the Migration Story, not by Story 006. |
| **The remaining real-agent campaigns** (AG-1 reopened on F-6, AG-2 diagnostic, AG-3 to AG-5, the Toolkit-dependent runs) | **No (revision 4).** Deferred, not waived (§6.1.3). | Under revision 3 they were awaited indirectly, through slice 13. |
| **Completion of Implement** (slice 13, Implement `Completed`) | **No (revision 4).** | Under revision 3 this was the exact trigger. The Product Owner's OQ-1 decision removes it. |
| **Reconcile and full closure** | **No** (unchanged) | Reconcile builds no candidate and changes no bundled resource. Both Stories' Reconciles edit shared Fundamental files. Whichever runs second reconciles against what the first left (DEVELOPMENT_METHODOLOGY §1: no session owns Fundamental). Story 006 reconciles only the statements it makes untrue. |

**The exact dependency (revision 4).** Story 006's slice 5 starts when all three hold. The trigger is the recorded state of the Migration Story's files; it has no Git component (no merge, branch or required commit; commits happen when the Product Owner authorizes them).
1. **Applied.** The Migration Story's implementation log records that correction package 3 (N-1, N-2 and N-4) has been applied to the development methodology under that Story's own governance (the Product Owner's authorization of the package there). "The development methodology" means the development copy (the root governing documents and `.claude/skills/`), the source `2.2.0` is cut from. N-2's routing row lives in the preparation procedure `docs/preparing-an-existing-project.md`, which the Toolkit packages beside the methodology but which is not part of a methodology resource set. It is part of the package and is required too, because the freeze's candidates ship it. The exact wording, in particular N-4's more explicit survey rule (which the notes leave to be proposed), is the Migration Story's to propose and the Product Owner's to approve there. If the Product Owner decides there that part of N-4 needs no wording change, that decision is how condition 1 is met for that part.
2. **Verified deterministically.** The same log records the passing deterministic checks of the next paragraph, run on the development copy as corrected.
3. **Confirmed.** The Product Owner confirms conditions 1 and 2.

The package is exactly N-1, N-2 and N-4 (R4-1). N-3 (retained, unresolved) and unrelated migration findings are not conditions (R4-2); N-3 ships in `2.2.0` as it stands. Any item later added to the package notes (for example from AG-2's diagnostic findings) is a condition only if the Product Owner adds it. The corrections go into the development copy only; the `2.0.0` and `2.1.0` resources stay byte-for-byte unchanged (R4-3).

**Deterministic checks required** (the Migration Story designs and runs them in its own suites; this list is the minimum Story 006 waits for):
- **N-1:** the late-item sentence (a row added after the others exist is written `approved` before it is set `planned`) is present, and the preparation-record format block of the procedure and §7.10 stay byte-identical (`record-format` suite). The checker is unchanged.
- **N-2:** the procedure's routing row for a valid manifest on an earlier methodology requires the Product Owner's explicit authorization before `rdd update --confirm <plan identifier>`: preview, present, wait. This is checked by a test of the procedure text. The packaged procedure stays byte-identical to its canonical source, which the `tools/distribution` suite checks.
- **N-4 (F-6):** the protected-file rule as worded for the package (no content search reaches a file that may hold a secret; the wording the Product Owner approves for recursive searches) is present where the Skill and §7 state it, with no conflicting statement (`migration-skill` suite).
- **No regression:** the `migration-skill` and `record-format` suites and Story 006's `record-contracts` test pass against the corrected development copy. The `2.0.0` and `2.1.0` pins are unchanged (`distributed-copy`, `accepted-version`, `accepted-structure-rules`).
- **Explicitly not required:** any real-agent run. Updating a scenario script (for example X-03 and X-04 now expecting the agent to ask) is text work, not a run.

Story 006 then re-runs, in 5.1, the checks of slices 3 and 4 on the then-current state, as already planned, because package 3 changes files that slice 4 also changed (`DEVELOPMENT_METHODOLOGY.md`, `rdd-migrate`).

**Revision 3 trigger (approved 2026-12-10, superseded by revision 4 on 2026-12-14).** The Migration Story's `03-tasks.md` shows parent slice 13 checked, its hub shows Implement `Completed`, and the Product Owner confirms it. Revision 3 recommended "slice 13 complete" over the technical minimum, sub-slice 13.2.

**What does not wait.**
- Slices 1 to 4 are complete (implementation log).
- After the trigger, only slice 5 and Reconcile remain. Slice 5 is mechanical (§4.3) and is expected to fit in about one session, plus the Product Owner's digest approval.
- Story 006 can be **closed** after slice 5 without waiting for the Migration Story. The obligations it then carries into Fundamental knowledge are in §6.1.3 and §9.

**Not safe, considered and rejected.**
- **Freeze `2.2.0` now from today's development copy** (without package 3). The shared line would ship `2.2.0` without the pending migration corrections, including the security one, and only a further version could repair it. The Product Owner's condition of 2026-12-14 rules it out.
- **Wait for the Migration Story's slice 13** (revision 3). Superseded by the Product Owner's OQ-1 priority: a real-world experiment on a newly initialized project needs a bundled version that has a record contract set (Issue `Q-023`, Release Blocker `RB-003`).
- **A preserved `2.1.0` baseline alone** (keeping today's `2.1.0` records untouched while `2.2.0` is frozen). It protects `2.1.0`'s identity, but not the content `2.2.0` must contain.

#### 6.1.1 A Migration Story matter that affects how it reaches slice 13 (not decided here)

The Migration Story's B-2 rule says that `2.1.0` may be replaced while it is uncommitted and never published, and that "after the first commit the version is immutable". `2.1.0` (identity `6b9aa108…3598`) has been committed since `6714cce`, yet correction package 3 still plans to change one of its resources (§7.10). Whether the commit ended B-2 replacement is a decision for the Product Owner within the Migration Story. Story 006 does not decide it and does not modify that Story's artifacts (FR-027).
- If replacement remains allowed, `2.1.0` stays mutable until slice 12.
- If it does not, the corrections need a decision that Story 006 cannot anticipate.

The revision 3 trigger held in both cases, because it waited for slice 13, whichever way that Story got there. **Revision 4:** the trigger requires package 3 in the development copy, from which `2.2.0` is cut, so it no longer depends on whether `2.1.0` itself can still be replaced. Story 006 still never edits the `2.1.0` records (AC-027). **Settled by R4-3 (2026-12-14):** `2.0.0` and `2.1.0` stay byte-for-byte unchanged and the corrections go into the development copy, so `2.1.0` is not replaced. Slice 5 checks the `2.0.0` and `2.1.0` pins against their currently accepted values.

#### 6.1.2 Working arrangement and baseline preservation (revision 3)

**Arrangement.** One working directory, the current branch, strictly sequential Stories. Story 006 adds no Git arrangement: no worktree, branch, second `npm install`, merge or conflict resolution. The unrelated uncommitted changes already in the working tree (Sandbox, `README.md`, the roadmap, the Migration hub and the tracker rows) are preserved and not touched. Story 006 commits only what the Product Owner authorizes, and pushes nothing.

**Preserving the Migration Story's baseline, with no new machinery.**
- **Evidence and checkpoints:** no file of `knowledge/ongoing/v2/stories/001-existing-project-migration/` is modified (FR-027). This is a constraint on Story 006's edits, enforced by the final repository-diff inspection (VC-15).
- **Candidate baseline:** candidate `65880247…c0a6` is a tarball held **outside the repository** (`~/rdd-rehearsal/candidates/rehearsal-3/`). Story 006 neither moves, rebuilds nor deletes it; the tarball itself is the preserved baseline artifact (whether it can be rebuilt byte-for-byte from source was not examined and is not a Story 006 requirement). At the time of this revision `git status` shows no modified tracked source under `packages/`, `apps/cli`, `apps/studio` or `tools/` (the only modified application files are the unrelated Sandbox's).
- **Baseline record (read-only, before slice 1):** the implementation log records the current commit, that no tracked source file was already modified, the stored candidate's presence and SHA-256 (recomputed, nothing copied) and the `2.1.0` identity from the ledger. This makes any later drift attributable. It creates no file in the repository other than the log entry and changes nothing.
- **`2.1.0` resources, ledger entry, rule set, location record and historical fixtures:** byte-unchanged (AC-027), checked by the existing `distributed-copy` and `accepted-*` suites and by VC-15.

**A consequence of working in the shared tree, stated for the Product Owner.** Slices 1 to 3 add inert modules to Core, the methodology package and the CLI, and inventory entries. They change no output for a `2.0.0` or `2.1.0` project (SD-1) and the bundled methodology stays `2.1.0`. Any candidate the Migration Story builds after them will contain those modules. The Migration plan's own evidence-binding rule (if the final candidate differs from the rehearsal candidate in a CLI, Core or Agents module, Toolkit-dependent runs are repeated) is that Story's to apply at its slice 13; Story 006 does not pre-empt or modify it. Whether the Studio Stories have already made the final candidate differ in those modules was not examined here.

**The one dependency that remains, and why it is not a Git matter (revision 4).** Slice 5 cannot start before the Migration Story's package 3 is applied and deterministically verified, for the second fact above: `2.2.0` is cut from the development copy, which must first carry those corrections. The first fact (a single bundled version) still means that, after the freeze, every candidate built from the tree bundles `2.2.0`. The consequences for the Migration Story's evidence and acceptance were accepted by the Product Owner's OQ-1 decision and are recorded in §6.1.3. *(Revision 3 read: slice 5 cannot start before the Migration Story reaches its slice 13; only a decision inside the Migration Story could start it sooner, and only this trigger would then be amended. The Product Owner's OQ-1 decision is that decision. Story 006 still makes no change to the Migration Story.)*

**Why in place is safe for slices 1 to 4.** They change no existing project's behavior, touch no Migration artifact, and are independent of slice 5. The Product Owner's sequential-development rule means no concurrent session can observe or collide with the intermediate state.

**Attribution in the working tree (revision 4).** Package 3 is applied in the same uncommitted working tree as slices 1 to 4. When VC-15 is inspected at the end of slice 5, a change in `v2/001`, in §7 or §7.10 of the development copy, in `rdd-migrate` or in the preparation procedure counts as the Migration Story's only if that Story's implementation log records it. Any other change found there is reported, not attributed to either Story. Story 006 still edits none of those Migration files.

#### 6.1.3 Implications of freezing before migration acceptance (revision 4)

Facts as recorded in the Migration Story and in Story v2/012 §11 on 2026-12-14. Story 006 records these implications and acts only on its own artifacts. It does not modify Story v2/001.

**Migration evidence.**
- Every migration acceptance result recorded so far is bound to methodology `2.1.0` (identity `6b9aa108…3598`) and to candidates such as `65880247…c0a6`. It is preserved unchanged as history, and it is never cited as evidence for `2.2.0` (Migration plan evidence binding and B-2; v2/012 BR-8).
- After the freeze, every candidate built from the tree bundles `2.2.0`, so the deferred real-agent acceptance has to run against a `2.2.0` candidate: AG-1 (passed, then reopened on F-6), AG-2 (so far diagnostic only), AG-3 to AG-5, the Toolkit-dependent runs (BOOT, routing, AC-073) and slice 13.
- The deterministic checks of package 3 verify text only. They are not acceptance evidence for any AG group, and they do not re-verify F-6.

**Acceptance requirements.**
- The Migration Story's requirements are preserved, not waived, deleted or marked met. Some name `2.1.0` (for example AC-003 and AC-044), and its final candidate was to bundle `2.1.0`. Once `2.2.0` is bundled, the tree can no longer build that candidate. That Story therefore needs a Product Owner-approved amendment, or another way to meet those requirements, before its slice 13. That is the Migration Story's decision, not made here.
- **F-6 stays an open, mandatory security verification failure** until a real agent repeats the X-04 `legacy-fundamental` scenario (and X-07 verifies the same rule) and passes. No Product Owner acceptance waives it (Core: acceptance cannot waive mandatory security or verification requirements).
- Story 006's own requirements are unchanged: all 30 FR and 34 AC, the checks VC-01 to VC-15, the gates 5.1 and 5.3. AC-027 still means that Story 006 changes no Migration file and no `2.0.0` or `2.1.0` record.

**Methodology integrity.**
- `2.2.0` holds everything the development copy holds at the freeze: the record contracts and the Skills' record-writing and self-validation instructions; the implementation iteration loop; package 3. N-3 is not in it, being unresolved. The VC-15 diff at slice 5 records exactly what changed relative to `2.1.0`.
- Once frozen and pinned, `2.2.0` never changes (ledger immutability, E-16). If the deferred acceptance later finds a methodology defect, a later methodology version corrects it, delivered by `rdd update` with explicit authorization. This plan does not provide for replacing `2.2.0`. Whether an uncommitted, never-distributed `2.2.0` could be replaced, as B-2 allowed for `2.1.0`, would be a new Product Owner decision.
- `2.0.0` and `2.1.0` stay byte-unchanged. A `2.1.0` project reaches `2.2.0` only through `rdd update` with confirmation (FR-028, VC-12).

**Public release readiness.**
- The freeze makes the methodology part of v2/012's experiment readiness possible: a bundled version with a contract set, the path of `Q-023` and `RB-003`. It does not settle `RB-003`; only the Product Owner does that, when the work is verified.
- The freeze establishes **no** public release readiness. Public distribution requires the migration procedure's acceptance to be completed, including F-6 (v2/012 §3). Story 006's freeze, its Reconcile and its Fundamental updates claim none.
- **Registered (R4-5, 2026-12-14):** F-6 is Issue [`Q-024`](../../ISSUES.md) and Release Blocker [`RB-005`](../../RELEASE-BLOCKERS.md), designated by the Product Owner, for public distribution. It does not block the local experiment on a newly initialized project that does not use migration. It settles only when the Product Owner considers the real-agent re-verification passed; deterministic checks do not settle it. *(Revision 4 as first written observed that F-6 was in no v2 registry.)*

### 6.2 Parent-slice boundaries (for `/rdd-tasks`)

1. **Contract data and pure reader.** `src/records/` data and selection in the methodology package; `markdown.ts`, `values.ts`, `documents.ts` in Core; pure fixture tests. No filesystem.
2. **File-level reader.** `project.ts`, `readProjectRecords`, the Core export, the guards; access, determinism and bound tests.
3. **`rdd validate`.** The engine step and fault containment, codes, `recordsExamined`, the CLI wording and statement, the inventory gate (§4.1); engine, output and process tests.
4. **Methodology text** (in place, before the trigger). The canonical section, the Core pointer and the Skill edits; the Product Owner's text review; the Migration Story's development-copy suites (`migration-skill`, `record-format`, against the development copy in the working directory) run to show that no check of that Story trips.
5. **`2.2.0` freeze** (after the trigger of §6.1, revision 4: package 3 applied and deterministically verified in the Migration Story, Product Owner confirmation; once slices 3 and 4's checks are re-run on the then-current state). §4.3 in full; VC-11 against the distributed copy; the update scenario (VC-12); the full gates.

Slices 1 and 2 have no user-visible effect. Slice 3 is the first slice a user could see, and only on a `2.2.0` project, which exists only in fixtures until slice 5.

---

## 7. Test Scenarios and Verification

### 7.1 Test Pyramid Gate

**Classification: Pure Engine / Domain / Backend Utility.** There is no UI, and the only visible change is added warning lines in an existing CLI report. **Budget: 0 E2E / simulator scenarios.** No `SC-*` scenario is planned. Verification uses typecheck, unit tests (pure fixtures), in-process integration through the existing `runValidation` seam, one child-process check of the shipped command (exit code and lines), guard tests and the existing methodology and distribution gates.

**Recorded evidence inspected.** The latest results of the affected suites all pass: `packages/core` validation tests (84), `apps/cli` validate tests (68), `tools/methodology` `distributed-copy` and `accepted-*` tests, and `packages/methodology` (237). The two failed `tools/distribution` inventory rows are stale identities of renamed tests (2026-12-07 and 2026-12-08), not current failures.

**Fixtures** are inline strings for pure tests, plus small temporary projects built from the bundled resources (the existing helpers) for file-level and engine tests. There is no new harness and no stress campaign: the many-Stories check uses about 50 folders, not thousands.

### 7.2 Verification checks

All checks run through `npm test`. IDs are Story-local.

| ID | Layer and place | What it proves (pass/fail oracle) | AC |
|---|---|---|---|
| **VC-01** | Unit, `packages/core/test/records-markdown.test.ts` | These tables are found: columns in any order, extra columns, varied whitespace, alignment, escaped `\|` read as a literal. These are ignored: a heading, field or table inside a `` ` `` or `~` fence, and an unclosed fence. CRLF equals LF. An indented `- **Name:**` is not a field. A field-shaped line after the preamble is ignored. A `## Stages` section inside an HTML comment or an HTML block yields nothing. Two matching headings, two tables, two fields, a repeated column or a repeated row label each read `Ambiguous`, with no first-match value. | AC-007 |
| **VC-02** | Unit, `records-values.test.ts` | Every AC-008 string gives exactly its stated result. Every term set accepts exactly its members. `Skipped` is a value only for `3. Sandbox`. `Withdrawn` is `Invalid` in Issues, `Known Behavior` is `Invalid` in Release Blockers. The prefix-free check on the shipped data passes. Every AC-010 identifier, date, `Released` and `Base Version` example gives its stated result. | AC-008, AC-009, AC-010 |
| **VC-03** | Unit, `records-documents.test.ts` | One fixture per result kind returns exactly that kind and never a value. One invalid cell leaves the other cells unchanged. An absent, ambiguous or wrong-header table changes every value read from it and gives **one** issue. Every C1 fixture of AC-012, C2/C6/C7 of AC-013, C3/C4 of AC-014 (including `{ undetermined: "all" }` for each bad-table case, never zero, and zero and zero for a header-only table), C5 of AC-015, C8 of AC-016 and C9 of AC-017 gives the stated value or result. Issues contain no cell text. | AC-011 to AC-017 |
| **VC-04** | Unit, same file | A malformed corpus (empty, binary bytes, a 200 KB line, mixed endings, an unclosed fence, a ragged row) returns results and throws nothing. Two runs on the same input are deep-equal. | AC-019 (purity, totality) |
| **VC-05** | Integration, `records-project.test.ts`, temporary projects with the existing traced port (`validation-helpers.ts`, which throws on any mutating call) | For manifest `2.2.0`, values are read. For `2.0.0`, `2.1.0`, `3.0.0`, an unusable manifest and no manifest, the result is `unsupported` and the trace shows no contracted document opened. Reordered listings give a deep-equal result. Nothing is written. | AC-018, AC-019 (FS), EC-011, EC-015 |
| **VC-06** | Integration, same file | A contracted document that is a symbolic link reads `Unreadable` and the trace shows no read through it. A file of the bound plus one byte and a non-UTF-8 file read `Unreadable`, with `readPrefix` called with `BOUND + 1` at most. With about 50 Story folders, `fixes/` and `knowledge/fundamental/` are never read, and the reads are at most five per version or Story level (hub, registries, tasks). | AC-020, AC-031 |
| **VC-07** | Integration, `packages/core/test/validation-records.test.ts` (`runValidation`) | A `2.2.0` project with one nonconformance of each result kind gives one warning each, with code, path, contract and kind. A conforming project gives none. A layer-disabled run (empty catalog seam) of the same projects has identical errors, notices, counts other than warnings, and status. A broken version hub gives only the existing layout finding. A Story without `03-tasks.md`, a mismatched Stories table, `Released` with `Released: —` and a closed Story with an open Issue give no contract finding. | AC-021, AC-022 (core), AC-023 (scope), AC-030 |
| **VC-08** | Integration, same file | For `2.0.0` and `2.1.0` projects, the layer-enabled and layer-disabled results are deep-equal, with `recordsExamined: false` (PI-2). A malformed catalog seam gives a result deep-equal to the layer-disabled run, with no error. An interrupt during the records step still gives `interrupted`. | AC-023, AC-025 |
| **VC-09** | Unit, `apps/cli/test/validate-output.test.ts` | Each new code is worded with the contract name and label. A hostile path or label is escaped by `display`. No message contains a cell text. The new statement is printed only when `recordsExamined`, and the old statement is byte-identical otherwise. No output contains "valid", "complete" or "correct" applied to records. | AC-024 |
| **VC-10** | Process, `apps/cli/test/validate-process.test.ts` (shipped command) | A `2.2.0` fixture with only contract warnings exits 0 and prints `No errors found.` The same fixture plus an existing error exits 1 with the same stderr as before. | AC-022 |
| **VC-11** | Gate, `tools/methodology/test/record-contracts.test.ts` | Reads the distributed `DEVELOPMENT_METHODOLOGY.md` through Core. The terms in each C1 to C9 row of the canonical section equal `RECORD_CONTRACT_SETS["2.2.0"]` (the single lightweight consistency check of D11). The separator rule and `\| ID \| Summary \| Status \| Evidence \|` appear only in that section. Each of the twelve Skills of §1.7 contains the reference anchor. A contract set names a version the ledger records. | AC-001, AC-002, AC-003, AC-026 |
| **VC-12** | Process, `apps/cli/test/update-scenarios.test.ts` (one added case) | The captured `2.1.0` fixture is brought to `2.2.0` by the existing `rdd update` report and confirmation. Help lists no new command or option. The `knowledge/` snapshot (types, sizes, digests) is identical before and after. | AC-028 |
| **VC-13** | Guards (§5.2) | The records modules are pure and do no mutation, environment, clock or locale access. The reader has a single caller. Studio does not reference it. The contract data is literal. | AC-019 (env/locale/clock), AC-029, AC-033 (no sidecar) |
| **VC-14** | Existing gates and suites | `distributed-copy` (ledger, rule set, location gate), `accepted-version` and `accepted-structure-rules` (the `2.0.0` and `2.1.0` pins unchanged, the `2.2.0` pins approved), the `tools/distribution` inventory and verify suites, and the full `npm test` regression of `init`, `adopt`, `update`, `agent`, `agents`, `studio` and `validate`. | AC-026, AC-027, AC-029 |
| **VC-15** | Inspection, recorded in the implementation log and at Reconcile | The diff of the development copy against the previous text: Release Blocker rules unchanged, `rdd-reconcile` has no `Status:` instruction, the `rdd-implement` instruction is state-first. The repository diff shows no change under `knowledge/ongoing/` except this Story and its tracker rows, no `Status:` line changed, nothing under `apps/studio/src` and nothing in `v2/001`. The direction record still shows D8 revised and D11. The reader's result types carry no approve, close, resolve, withdraw, release, hide or block field. | AC-004, AC-005, AC-006, AC-027, AC-029, AC-030, AC-033 |

### 7.3 Coverage

| FR | Verified by | FR | Verified by | FR | Verified by |
|---|---|---|---|---|---|
| FR-001 | VC-11, VC-15 | FR-011 | VC-03 | FR-021 | VC-07 |
| FR-002 | VC-11 | FR-012 | VC-03 | FR-022 | VC-07, VC-10 |
| FR-003 | VC-11 | FR-013 | VC-03 | FR-023 | VC-07, VC-08 |
| FR-004 | VC-15 | FR-014 | VC-03 | FR-024 | VC-09 |
| FR-005 | VC-15 | FR-015 | VC-03 | FR-025 | VC-08 |
| FR-006 | VC-15 | FR-016 | VC-03 | FR-026 | VC-11, VC-14 |
| FR-007 | VC-01 | FR-017 | VC-03, VC-07 | FR-027 | VC-14, VC-15 |
| FR-008 | VC-02 | FR-018 | VC-05 | FR-028 | VC-12 |
| FR-009 | VC-02 | FR-019 | VC-04, VC-05, VC-13 | FR-029 | VC-13, VC-14, VC-15 |
| FR-010 | VC-02 | FR-020 | VC-06 | | |

Every AC-001 to AC-033 appears in §7.2. Business rules and NFRs follow the specification's cross-references:

- BR-001 to BR-003, NFR-001: VC-03, VC-07, VC-08;
- BR-004, BR-005: VC-13, VC-15;
- BR-006: VC-05, VC-12;
- BR-007: VC-03;
- BR-008: VC-07;
- BR-009: VC-15;
- BR-010: VC-15;
- BR-011, NFR-005, NFR-006: §1.2 and §7.1;
- BR-012: VC-15;
- NFR-002 to NFR-004: VC-05, VC-06, VC-13;
- NFR-007: VC-14;
- NFR-008: §5.1.

### 7.4 Proportionality (Product Owner clarification)

The trace wording of AC-018, AC-020 and AC-031 is met with the **existing** traced port of `validation-helpers.ts`, which records every port operation. No runtime fs trace, network trace or new tracing is added. Network and child-process absence rests on the existing static guards. The fault injection of AC-025 is one malformed catalog through the seam. The "every command unchanged" part of AC-029 and AC-030 rests on the single-caller guard plus the existing suites. No stress test, exhaustive command matrix or failure simulation is added.

---

## 8. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Coupling with the unfinished Migration Story: correction package 3 is pending, and its candidates are bound to SHA-256 | PD-1 (§6.1, revision 4): slices 1 to 4 in place (complete); slice 5 only after package 3 is applied to the development copy and deterministically verified in the Migration Story, and the Product Owner confirms; `2.1.0` records and the Migration Story's files are never edited by Story 006; baseline record before slice 1 (done) |
| Story 006 waits on the pace of the Migration Story | Revision 4: slice 5 waits only for package 3 and its deterministic checks, not for real-agent acceptance or slice 13. Everything else is finished, so the tail after the trigger is short. |
| `2.2.0` ships migration text whose real-agent acceptance is incomplete, with F-6 open (revision 4) | Package 3 corrects the known text gaps before the freeze. The evidence for `2.1.0` is never cited for `2.2.0`. The deferred acceptance runs against a `2.2.0` candidate, and a defect it finds needs a later version (§6.1.3). Readiness for public release is not claimed: F-6 is Release Blocker `RB-005` for public distribution (R4-5), and the Fundamental knowledge written at Reconcile states the limitation (§9). |
| The deterministic checks of package 3 could be mistaken for re-verifying F-6 | §6.1.3 states that they verify text only. F-6 stays open until a real agent runs the scenario again. |
| After the freeze, tests owned by the Migration Story and the update tests name the bundled `2.1.0` | Change the literals only, register each assertion change (as the Migration Story did at slice 6), never weaken an assertion |
| Edits to `rdd-migrate` or to `DEVELOPMENT_METHODOLOGY.md` could trip the Migration Story's development-copy checks (`migration-skill`, `record-format`) | One reference sentence only, a canonical section outside §7, and those suites run in slice 4 before the freeze |
| The minimal reader differs from GFM in exotic shapes | The subset is stated in the canonical section; a difference gives an informational warning or an omitted value, never a blocked function (D11) |
| Historical records in a `2.2.0` project produce warnings | Expected and informational (BR-010); the 2026-12-10 survey found every current record conforming |
| A directory swapped for a link between `inspect` and the read (an intermediate component, which `O_NOFOLLOW` does not cover) | No new exposure. The reader uses the same port operation, with the same flags, that `rdd validate` already uses for recorded resources in nested folders (for example `.claude/skills/<name>/SKILL.md`). Containment by `resolveRead` holds. Nothing read is ever printed or written, so a raced read could change at most a warning's result kind. The limitation is the documented one of `rdd validate` (a racing writer is not covered, EC-012). The shared port is not changed, because that would touch `init`, `adopt` and `update`. |
| Wording of the new statement and messages | A draft is in §3.2; the final wording is shown at slice 3 |
| Inventory and digest pins need approval mid-Implement | Explicit gates: the inventory at slice 3, the canonical text at slice 4, the `2.2.0` digests at slice 5 |

**Sandbox: not recommended. Record it as `Skipped`.** There is no interactive UI and no unfamiliar interaction, and the technical approach (a line reader over the existing port) has no feasibility question that a prototype would answer better than the slice 1 tests.

## 9. Fundamental Knowledge to Reconcile (at Reconcile, not now)

As listed in §11 of the specification:

- `product/project-validation.md` and `technical/project-validation.md`: "structure only", the reading boundary, the new codes, the statement, the guards and seams;
- `methodology/distributed-methodology.md`: `2.2.0`, the contract data, the gates, and (revision 4) the limitation that the bundled migration Skill and procedure have unfinished real-agent acceptance, with F-6 open, unless the Migration Story has completed it by then. No migration acceptance is stated as met;
- `methodology/installed-methodology.md`;
- `product/methodology-updates.md`;
- `product/distribution.md` and `technical/distribution.md`: the inventory;
- `technical/workspace-architecture.md`: `src/records/` and the exports;
- `technical/project-initialization.md`: the port is now also read by the record reader;
- `testing/test-infrastructure.md`;
- the index `README.md`.
