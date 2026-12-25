A few places in an RDD project's Markdown files hold state that software can read: the stage states of each Story, the status of each version, the two registries and the progress of the task list. This page gives the exact form of each, and how `rdd validate` reports a record that does not follow it. The formats are defined by the methodology, in its RDD Core, `DEVELOPMENT_METHODOLOGY.md`, since version 2.2.0; version 3.1.0 adds the record of a [Superstory](#superstory). See [The governing documents](/docs/concepts/governing-documents/).

Agent commands write these records for you. You need the formats when you edit a record by hand, or when `rdd validate` warns about one.

## What records are {#what}

A record is an ordinary part of a Markdown document, such as a table row or a list item, written in an exact form. There are no other files: the Markdown document stays the single source of truth.

- **Informational only.** Reading records is optional and best-effort. No command, approval or workflow depends on a record being readable, and reading a record never approves, closes, resolves or releases anything.
- **Read by software.** `rdd validate` checks their form, and RDD Studio shows the states they record. A record that cannot be read gives no state at all, never an invented or default one.
- **Recorded, not verified.** A record says what was written down. A checked parent slice, for example, means recorded as complete, not verified.
- **Methodology 2.2.0 or later.** The formats apply to projects on methodology 2.2.0, 2.3.0, 2.4.0, 3.0.0, 3.1.0 and 3.1.1. Projects on an earlier methodology version have no record formats.

## How records are read {#reading}

The formats are strict, so that a reader never has to guess.

- **A section** is a heading starting at the line's first character, written with `#` marks, whose text is exactly the one named, including letter case, at the level shown (for example `## Stages`, not `### Stages`). It runs until the next heading of the same or a higher level. An indented heading, or one underlined with `===` or `---`, does not count.
- **A table** is a pipe table inside that section whose header and separator lines begin with `|`, and whose header contains each required column exactly once. Other columns, their order, spacing and alignment are free. `\|` in a cell is a literal pipe.
- **A field** is a list item at the left margin, written `- **Label:** value`, before the document's first heading of level two or deeper. An indented item is never a field.
- **Ignored content.** Nothing inside a fenced code block or an HTML block is read. An unclosed fence or HTML comment hides the rest of the document.
- **Files.** LF and CRLF line endings are equivalent. A document is read only if it is a regular file inside the project, valid UTF-8 and no larger than 1 MiB.
- **One match only.** If a section, table, field, column or row label appears more than once, the value is ambiguous. The first one is never chosen.

**State cells.** A state is read from the start of a cell or field value. It counts only if the text begins with exactly one of the allowed terms, written plainly and with the same letter case, and the term is followed by nothing, by `;`, or by one space and `(`. Anything after that is your annotation and is ignored. `In Progress (2 of 5 parent slices complete)` reads as `In Progress`; `in progress`, `**Completed**` and `Done` are invalid.

## Story stages {#story-stages}

In each Story's hub, `<NNN>-<story-name>.md`:

| Element | Exact form |
|---|---|
| Section | `## Stages` |
| Table columns | `Stage` and `Status` |
| Row labels | `1. Specify`, `2. Plan`, `3. Sandbox`, `4. Tasks`, `5. Implement`, `6. Reconcile`. Other rows are ignored |
| States | `Not Started`, `In Progress`, `Awaiting Approval`, `Completed`; also `Skipped` for `3. Sandbox` only |

For example, an excerpt of a hub during implementation:

```md
## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped | |
| 4. Tasks | Completed | [03-tasks.md](./03-tasks.md) |
| 5. Implement | In Progress (2 of 5 parent slices complete; next action: slice 3) | |
| 6. Reconcile | Not Started | |
```

**A Story is closed only when its `6. Reconcile` row reads `Completed`.** The existence of `04-reconcile.md`, a status line elsewhere in the hub, or the version's Stories table never closes it. What the stages and states mean is explained on [the Story lifecycle overview](/docs/story-lifecycle/#states).

## Version status and metadata {#version}

In each Version Control Hub, `knowledge/ongoing/<version>/<version>.md`, four fields:

| Field | Exact form |
|---|---|
| `Status` | `In Development` or `Released` |
| `Base Version` | `—`, or a Markdown link whose text is the base version's name |
| `Created` | A date, `YYYY-MM-DD` |
| `Released` | `—`, or a date, optionally followed by an annotation |

A hub renamed with [`/rdd-rename-version`](/docs/reference/skills/#rdd-rename-version), which is [**Available with limitations**](/docs/reference/platforms/#rename-version), also carries an informational line `- **Formerly:** <name> (renamed <date>)`, with one entry for each earlier name, oldest first. It is not one of the four fields above, and readers ignore it. It never shows that a rename was completed or interrupted.

For example, the hub `rdd init` writes for `v1`:

```md
# Version v1

- **Status:** In Development
- **Base Version:** —
- **Created:** 2026-12-16
- **Released:** —

## Stories

| Story | Status |
|---|---|
```

A version is released only if its `Status` reads `Released`. What versions are is explained on [Versions and releases](/docs/concepts/versions/#what).

## Issues and Release Blockers {#registries}

`ISSUES.md` and `RELEASE-BLOCKERS.md` in each version folder each hold exactly one table, with one row per problem and this header:

```md
| ID | Summary | Status | Evidence |
|---|---|---|---|
| Q-001 | The export ignores the selected date range | Open | [Story 004](./stories/004-export-to-csv/004-export-to-csv.md) |
```

| Registry | Identifier | Statuses |
|---|---|---|
| `ISSUES.md` | `Q-` and three or more digits, such as `Q-001` | `Open`, `Resolved`, `Known Behavior` |
| `RELEASE-BLOCKERS.md` | `RB-` and three or more digits, such as `RB-007` | `Open`, `Resolved`, `Withdrawn` |

- The table has no section heading: the document must contain exactly one table with the `ID` and `Status` columns.
- The `ID` cell holds the identifier alone. Identifiers are never renumbered or reused, and an identifier that appears twice in one registry makes its rows ambiguous.
- A Release Blocker registry that cannot be read is never counted as having no open Release Blockers.

Who may change which status is explained on [Issues and Release Blockers](/docs/concepts/issues-and-blockers/#authority).

## Task progress {#tasks}

In each Story's `03-tasks.md`, the section `## Slice List` lists the parent slices as items at the left margin. For example, with each slice's details left out:

```md
## Slice List

- [x] **1. Export the visible rows**
  - [x] **1.1 Build the file from the table**
  - [x] **1.2 Offer the file for download**
- [ ] **2. Respect the selected date range**
```

- A parent slice is `- [ ] **N. Title**` or `- [x] **N. Title**`, where `N` is a whole number, unindented.
- Indented sub-slices are not counted.
- A checked parent slice means recorded as complete, never verified.

The slices themselves are explained on [Tasks](/docs/story-lifecycle/tasks/#structure).

## Story name {#story-name}

In each Story's hub, the field `Name` holds the Story's title as free text, for example `- **Name:** Export to CSV`. It must not be empty.

A Story is identified by its folder path, never by its name or its title heading.

## Story 000 {#story-000}

Story 000, `stories/000-migration/`, is used only for [migration](/docs/getting-started/migration/). Its hub, `000-migration.md`, has its own record:

| Element | Exact form |
|---|---|
| Field `Closure` | `Not Closed`, or `Closed <date> (D-NNNN)` |
| Section and table | `## Stages`, with columns `Stage` and `Status` |
| Row labels | `M0 Preflight and registration`, `M1 Charter`, `M2 Discovery`, `M3 Knowledge architecture`, `M4 to M6 Units`, `M7 Completion` |
| States | `Not Started`, `In Progress`, `Awaiting Approval`, `Completed` |

Its state cells hold the term only, with no annotation. Story 000 is closed only as its `Closure` field records, never by a Reconcile row, which it does not have.

## Superstory {#superstory}

This record exists since methodology 3.1.0. [Superstories](/docs/guides/parallel-work/#superstories) are [**Available with limitations**](/docs/reference/platforms/#superstories). A Superstory's hub `<NNN>-<name>.md` has its own record:

| Element | Exact form |
|---|---|
| Field `Closure` | `Not Closed`, or `Closed <date>` |
| Section and table | `## Parts`, with columns `Part` and `Status` (and `Depends on`) |
| States | `Proposed`, `Not Started`, `In Progress`, `Paused`, `Completed`, `Removed` |

A hub with a `## Parts` section and no `## Stages` section is read as a Superstory, never as a Story; a hub with both is ambiguous. Only inside a Superstory's folder is each folder `<NNN>-<name>` read as a Story.

## Version Stories summary {#version-stories}

In each Version Control Hub, the section `## Stories` holds a table with the columns `Story` and `Status`. The status is `Completed` or `Not Completed`.

This table is a summary. Each Story's own hub is authoritative for its progress.

## Writing rules {#rules}

When you edit a record by hand:

- Keep every contracted heading, table header, field label, row label and identifier exactly as defined.
- Change only the cells you have the authority to change. Who decides which state is explained on [Roles and decisions](/docs/concepts/roles/#reserved).
- Write any annotation after the state term and its separator: `Completed; approved 2026-12-10`, or `In Progress (waiting for review)`.
- Never add a second copy of a contracted section or registry table.
- Never write a closing line such as `Status: Reconciled / Closed` in a Story hub. Closure is recorded only by the `6. Reconcile` row.
- Do not rewrite an old record to make it fit. A record that does not follow its format causes at most an informational warning.

The methodology instructs agent commands to keep their records in form themselves: at the end of each stage that changed a record, the agent runs `rdd validate` once, when it is available, corrects the formatting problems it reports in what that stage wrote, and runs it once more if it corrected anything. If validation is unavailable or a problem cannot be corrected safely, the work continues and the agent says so. Since methodology 3.1.0, a mere defect of form never holds up a command: the agent corrects it when the correction is unambiguous, and it asks only when it cannot tell what a record that it needs says. Old records and those of released versions are not corrected this way. This is a requirement of the methodology, not a verified guarantee; how little it has been checked with real agents is stated under [Known limitations](/docs/reference/platforms/#limitations).

## Validation warnings {#warnings}

For a project on methodology 2.2.0, 2.3.0, 2.4.0, 3.0.0, 3.1.0 or 3.1.1, `rdd validate` also reads the records: in each version folder the hub, `ISSUES.md` and `RELEASE-BLOCKERS.md`; in each Story folder the hub and `03-tasks.md`; and the hub of Story 000. It checks their form, never their meaning. A document that does not exist is not reported. For projects on other methodology versions it reads none of them.

A record that cannot be read in its exact form gives one warning:

| Code | Meaning |
|---|---|
| `record-missing` | A contracted section, table, row, label or field is absent from a document that exists |
| `record-unreadable` | The document cannot be read as a record: a symbolic link, larger than 1 MiB, not valid UTF-8, or not readable |
| `record-invalid` | A value does not follow its format: a state outside the allowed terms, or a malformed identifier or date |
| `record-ambiguous` | More than one candidate was found, so no value was taken |

Each warning names the document, the record and the row or field, and never prints the document's text. A warning never turns a clean result into a failing one: `rdd validate` still exits with `0` when there are no errors. Its other checks are on [CLI commands](/docs/reference/cli/#validate).

For example, a version hub whose status was written in lower case:

```md
- **Status:** in development
```

Typical output of `rdd validate` in that project, initialized with the Claude Code integration:

```output
Project root: /Users/you/projects/example
Warnings:
  knowledge/ongoing/v1/v1.md  record-invalid  version status (C2), "Status": the value does not follow the record contract
      informational only; see the methodology's record contracts; nothing was changed
Summary:
  Errors: 0
  Warnings: 1
  Not verified: 0
  Recorded resources intact: 19
  Recorded templates edited: 0
  Present but not managed: 0
No errors found.
Structural validation and record-contract conformance only: the contracted records were checked for their form, not their meaning; other document content, and whether Story status and workflow progress are right, were not examined. Validation does not certify that the project is complete, consistent, current or ready for development.
```

Writing `In Development`, with its exact letter case, removes the warning.
