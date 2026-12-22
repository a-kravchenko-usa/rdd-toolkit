# Project Validation

Verified current behavior of `rdd validate`, the read-only command that reports the structural state of an initialized RDD project, and the guarantees it does and does not make. Source: `packages/core/src/validation/`, `packages/methodology/src/structure/`, `apps/cli/src/commands/validate.ts` and `validate-output.ts`. Established by Story `v1/006-project-validation`; extended by Story `v2/006-machine-readable-record-contracts` with the informational record layer (below). It consumes the manifest of [project-initialization.md](project-initialization.md) (as written by `rdd init` and `rdd adopt`, see [project-adoption.md](project-adoption.md)), the integrations of [agent-integrations.md](agent-integrations.md) and the CLI contract of [cli.md](cli.md); the construction (modules, rule format, guards, test seams) is in [technical/project-validation.md](../technical/project-validation.md); the methodology it compares with is in [distributed-methodology.md](../methodology/distributed-methodology.md).

## What the command does

`rdd validate` examines the working directory (global `--cwd`, default the process working directory; it must already exist) as an initialized RDD project and reports every structural problem it can establish. It takes no positional argument and **no command option** (no `--fix`, `--strict`, `--json` or quiet mode), never prompts and never reads standard input. It never writes, repairs, creates, deletes or reformats anything, creates no temporary file, runs no process (it never looks for an agent), accesses no network and no version-control data, reads no environment variable in its sources and no global or user configuration.

It checks **structure**, and nothing more except the informational record layer below: which paths exist, their types, whether recorded files can be read and still match the manifest, and the file and directory layout the methodology of the project prescribes. Apart from that layer (only for a project whose methodology version defines record contracts) it does not read or interpret any Knowledge document, and it never judges Story status, numbering, stage progress, version relationships, registries or any workflow rule: gaps or duplicates in Story numbers, an empty or arbitrary document, or a Story whose later artifacts are missing are never findings.

## Order, and the two cases that end it early

1. **Not an initialized project.** `.rdd` and `.rdd/manifest.json` are examined without following links. When `.rdd` does not exist (and has no case-only variant), or is a real directory in which `manifest.json` does not exist (and has no case-only variant), the command is an operational failure (exit 1): `the working directory is not an initialized RDD project. Run "rdd init" to start a new project, or "rdd adopt" to attach an existing one.` Nothing else is examined.
2. **Unusable manifest.** Anything else that is wrong at `.rdd` or the manifest path is one error finding, `manifest-unusable`, never "not initialized": `.rdd` a symbolic link, a file or unexaminable; a case-only variant of `.rdd` or of `manifest.json`; the manifest not a regular file, unexaminable or unreadable, larger than 1 MiB, not valid UTF-8, or rejected by the manifest schema (invalid JSON, an unknown field, a wrong type, an unsupported format version, a duplicate or case-clashing path, a path inside `.rdd/`). A problem at the manifest path uses the text `rdd init` gives (`it is not a regular file`, `it is larger than 1 MiB`, the parser's reason); a problem at `.rdd` uses the structured reason of the adoption report. The result then lists the five checks as not verified (`manifest-unavailable`) and nothing else is examined: `1 error(s) found.` and `5 check(s) could not be performed.`
3. Otherwise the bundled methodology and every registered integration contribution are read and verified (a failure is an operational failure, exit 1, `the bundled methodology cannot be used: …`), the structural rule catalog is validated (a refusal is an operational failure, `the bundled structural rules cannot be used: …`, which can only be a Toolkit defect), and the checks below run, **all of them**, reporting every finding rather than the first.

## Findings and notices

A finding has a severity, a stable code, a project-relative path (a directory ends in `/` in the report), usually a kind (`governing`, `template` or `skill`), the integration it concerns, and a structured reason. The codes are a stable contract (changing or reusing one needs Product Owner approval).

| Code | Severity | Meaning |
|---|---|---|
| `manifest-unusable` | error | the manifest or `.rdd` cannot be used (above) |
| `manifest-discrepancy` | error | a record is not part of, or differs (kind, size or checksum) from, the bundled methodology or the adapter's contribution it names (equal versions only) |
| `resource-missing` | error | a recorded or expected file is absent (no case-only variant exists) |
| `resource-unusable` | error | a recorded or expected file is a symbolic link, a directory or other non-file, cannot be examined, fails the readability probe, or lies in an unverifiable parent |
| `layout-missing` | error | a required layout entry is absent |
| `layout-unusable` | error | a layout entry has the wrong type, is a symbolic link, cannot be examined, or a folder in a member place cannot be listed or is a link |
| `case-variant` | error | an entry differing only by letter case exists where an exact name is required (on any volume, even if the exact name also exists) |
| `record-missing` | warning | a contracted record's anchor, row, label or field is absent in a document that exists (record layer) |
| `record-unreadable` | warning | a contracted document cannot be read as a record: a link, larger than 1 MiB, not valid UTF-8, unexaminable (record layer) |
| `record-invalid` | warning | a contracted value does not follow its contract: a state outside the term set, a malformed identifier or date (record layer) |
| `record-ambiguous` | warning | more than one candidate was found, so no value was taken (record layer) |
| `resource-modified` | warning | a recorded `governing` document or `skill` differs from its record (size or SHA-256) |
| `temporary-file-present` | warning | a file in `.rdd/` has the name of the temporary file of `rdd init`, `rdd adopt` and `rdd update` |

Not-verified notices have a code and the check they concern, and **no severity**: they are limitations of the checks, not properties of the project. `version-not-bundled` (two notices, naming both versions: the bundle comparison and the expected-resource check were not performed), `integration-not-registered` (one per recorded integration id with no registered adapter, whatever the versions), `layout-rules-unsupported` (no structural rules support the project's methodology version, so the Knowledge layout was not checked), `manifest-unavailable` (five, for an unusable manifest, and then alone), `resource-not-examined` (one per recorded path outside the examinable set) and `layout-rule-collision` (see Knowledge layout). Each skipped check is counted once, under one reason, and the count line equals the number of notices.

## Recorded resources

For every resource the manifest records (`resources` and each integration's `resources`) **whose path is examinable** (below), the path is examined without following links and classified:

| Found | Result |
|---|---|
| nothing, no case-only variant | `resource-missing` |
| a case-only variant | `case-variant` |
| a symbolic link, a directory or other non-file, an unexaminable entry, an unverifiable parent | `resource-unusable` with the structured reason (`parent` when a containing directory is itself absent or unverifiable: an absent parent makes everything beneath it missing without a filesystem operation) |
| a regular file that fails the **readability probe** | `resource-unusable` (`cannot be read (<code>)`), whatever its size |
| a readable file whose size differs from the record | modified |
| a readable file of the recorded size whose SHA-256 differs, or that holds a byte beyond the recorded size | modified |
| a readable file that matches | intact |

The **readability probe** opens the file without following links and reads at most one byte (discarded); a size never establishes readability, and a zero-length file also receives a real read request. A file of the recorded size is hashed incrementally through one fixed 64 KiB buffer, up to the recorded size and no further, so no memory is allocated in proportion to a recorded or actual size, including a malformed or enormous recorded size. *Modified* is a `resource-modified` warning for kinds `governing` and `skill`, and **no finding** for kind `template` (templates are expected to be edited; they are only counted). The warning says the file differs from what was recorded; it never prints a checksum, a size or content and never says which version is right.

## The manifest against the methodology it names

When the manifest's `methodologyVersion` equals the bundled version, every recorded core resource must be a resource of the bundled methodology with the same kind, size and SHA-256, and every recorded resource of an integration that has a registered adapter must equal the adapter's contribution; any other record is a `manifest-discrepancy`. When the versions differ, those comparisons and the expected-resource check are **not performed** (the Toolkit bundles one methodology and has no baseline for another; nothing is migrated): two `version-not-bundled` notices name both versions, and the manifest-versus-files checks above still run.

**The manifest never widens what is touched.** Validation examines, opens or lists a recorded path only if it is an *examinable resource path*: the path of a resource of the bundled methodology or of a file contributed by any registered integration (the CLI supplies a source for every registered adapter). A recorded path outside that set (a Knowledge document, a version-control file, an arbitrary file) is never examined: with equal versions it is a `manifest-discrepancy`; with different versions, and for any record of an integration without a registered adapter, it is one `resource-not-examined` notice. The set is the Toolkit's own catalog of resource locations, never a layout rule, and is never used to report a finding about an older version's layout.

## Expected resources that are not recorded

A manifest written by `rdd adopt` is partial (an unlisted resource is unmanaged, not necessarily absent). With equal versions, validation examines on its own every bundled `governing` and `template` resource the manifest does not record, and every file contributed by a **recorded** integration that has a registered adapter and is not recorded. An absent or unusable one is an error as above; a readable regular file is **not a finding**, whatever its content, and is counted as "present but not managed". It gets the readability probe only: its content is never compared, hashed or read beyond one byte. Skills are expected only through a recorded integration, never from the core, so a project initialized without an integration is never reported as lacking skills. A recorded integration with empty `resources` (an explicit selection at adoption) has its adapter's files expected all the same.

## Knowledge layout

Checked by a **structural rule set**: declarative data, selected by exact equality with the manifest's `methodologyVersion`, shipped with the methodology package and separate from the resources installed into projects (see [distributed-methodology.md](../methodology/distributed-methodology.md)). The validation code names no layout entry. A version with no rule set gets the `layout-rules-unsupported` notice and no layout finding (no nearest or highest version is ever used); the manifest-based checks are unaffected. The rule sets for methodology `2.0.0`, `2.1.0`, `2.2.0`, `2.3.0`, `2.4.0` and `3.0.0` (the six have the same layout, from `DEVELOPMENT_METHODOLOGY.md` §1) require, by existence and type only:

- `knowledge/`, `knowledge/fundamental/` and `knowledge/ongoing/` are directories (`ongoing/` may be empty).
- Every non-hidden directory in `knowledge/ongoing/` is a **version folder** (its name is a product-version identity, never interpreted, and no methodology version or release status is inferred from it; released and in-development folders are judged alike). It must hold the regular files `<folder-name>.md`, `ISSUES.md` and `RELEASE-BLOCKERS.md` and the directory `stories/` (which may be empty). A `fixes/` directory is optional: when present it must be a directory, and nothing inside it is inspected.
- Every non-hidden directory in a `stories/` directory is a **Story folder** and must hold the regular file `<folder-name>.md` (its Control Hub). Nothing else is required.

Extra entries (files, hidden directories, further documents) are never findings. A symbolic link in a member place is reported (`layout-unusable`: it cannot be verified as a folder without being followed, and skipping it could hide a whole folder). A name that differs from a required name only by letter case is `case-variant`. A folder whose name, substituted into the required names, makes two required entries collide (the same name with different types or contents rules, or names that differ only by case, for example a version folder `issues` against `ISSUES.md`) gets one `layout-rule-collision` notice naming the folder and the names; none of the colliding entries is examined, the folder's other entries are checked normally, and the result is the same on every volume. (A folder named exactly `ISSUES` is not a collision: its hub and the registry are one requirement.)

**Traversal and reading boundaries.** Names-only, non-recursive listings are made of the project root, `.rdd/`, `knowledge/`, `knowledge/ongoing/`, each version folder, each `stories/` directory and each Story folder, and of each existing parent directory of an examined recorded or expected file (for case-only variants); each at most once, plus the single extra listing of `Q-002` when the filesystem contradicts one. `knowledge/fundamental/` is examined for existence and type only and never listed; `fixes/` is never listed; **the layout check opens no Knowledge document** (the record layer below does, only for a methodology version that has a contract set). The work grows by a fixed number of operations per Story folder (three: inspect, listing, hub inspection) and never with the size or content of any document.

## The record layer (methodology `2.2.0` and later): informational record-contract warnings

It is an **optional, best-effort, informational enhancement**, mainly for the visual experience of Studio; it is not a functional dependency, a workflow engine or a correctness mechanism, and nothing in `rdd validate`'s errors, exit codes or structural checks depends on it.

- **When it runs.** After the layout check, only when the manifest's `methodologyVersion` is exactly a version that has a **record contract set** (today `2.2.0`, `2.3.0`, `2.4.0` and `3.0.0`, the later ones with the content of the first; the set is literal data in `@rdd-toolkit/methodology`, selected by exact equality, never the nearest or highest version). For a project on `2.0.0` or `2.1.0`, on any other version, or with an unusable manifest, **nothing changes**: no finding, no notice, the original closing statement byte for byte, and no contracted document is opened.
- **What it reads.** Through the same read-only port and the same listings as the layout check (no new traversal): in each version folder the version hub, `ISSUES.md` and `RELEASE-BLOCKERS.md`; in each Story folder the Story hub and `03-tasks.md`; the Migration Story `000-migration`'s hub as the Story 000 record. Each file is inspected without following links and read at most 1 MiB plus one byte (more is `Unreadable`); `knowledge/fundamental/` and `fixes/` are never read, and at most three documents are read per version folder, two per Story folder and one for the Migration Story. A document that is **absent as a whole is no finding** (a version without a task list is not reported).
- **What it checks: the form, never the meaning.** The nine contracts (C1 Story stages, C2 version status, C3 Issue registry, C4 Release Blocker registry, C5 task progress, C6 version metadata, C7 Story name, C8 Story 000, C9 version Stories summary) are defined in the canonical section of the project's `DEVELOPMENT_METHODOLOGY.md` ([distributed-methodology.md](../methodology/distributed-methodology.md#machine-readable-record-contracts-the-literal-contract-data-and-the-canonical-text)). A recognized, well-formed record gives nothing. A record that cannot be read in that form gives one warning of the four codes above, with the document's path, the contract by name and the label of the row or field (for example `Story stages (C1), "2. Plan"`). **No document text is ever printed**, every project value is escaped as elsewhere, and the hint is `informational only; see the methodology's record contracts; nothing was changed`. The layer never compares states between documents, never judges whether a stage is right, and never reports anything about content outside the contracted records.
- **Result and exit.** Warnings count only as warnings: `No errors found.` and the exit code are unchanged; one warning never turns a clean run into a failing one. The result carries `recordsExamined`, true only when a contract set applied and the step completed.
- **Fault containment.** An interruption still ends the run as interrupted. Any other failure inside the layer **discards its findings** and leaves the result exactly as without the layer (`recordsExamined` false); it never becomes an error.
- **Closing statement.** When `recordsExamined` is true the last line is instead: `Structural validation and record-contract conformance only: the contracted records were checked for their form, not their meaning; other document content, and whether Story status and workflow progress are right, were not examined. Validation does not certify that the project is complete, consistent, current or ready for development.` Otherwise the structural statement below, unchanged. Neither calls a record valid, complete or correct.
- **Writers keep conformance themselves.** The methodology tells the agents that write a contracted record to run `rdd validate` once at the end of a stage and correct what it reports; this adds no command, option, script or repair.

## Temporary-file names

A regular file in `.rdd/` named `init-<16 lowercase hexadecimal characters>.tmp` is a `temporary-file-present` warning. It is the name of the temporary file that `rdd init`, `rdd adopt` and `rdd update` create, so it may be left over from an earlier run **or** belong to an operation running now; validation cannot tell which. The message says exactly that, claims no interruption, recommends no deletion (the hint is to confirm that no `rdd init`, `rdd adopt` or `rdd update` is running before deciding), and the file is never opened or removed. A directory of that name, another pattern or a resembling name is no finding. In particular, the `.rdd-save-<16 hexadecimal characters>.tmp` file that a killed Studio document save can leave beside a Knowledge document, and Studio's settings file `.rdd/local.json`, are no finding and change no output of `rdd validate` (tested with the shipped commands; see [studio.md](studio.md)).

## Output and exit codes

Plain text, deterministic for identical state (independent of the order the filesystem lists entries; two directories give the same output except the `Project root:` header), no ANSI sequence, project-relative `/` paths, no prompt. Findings are sorted by path in code-unit order and then by code; notices with no path come first. The one absolute path is the stdout header `Project root: <root>`. **Every value that comes from the filesystem or the project (the root, paths, variant, parent and colliding names, ids, versions) is escaped** before printing: a backslash becomes `\\`, and every C0 control character, DEL, C1 control character, U+2028 and U+2029 becomes `\u` and four lowercase hexadecimal digits, so each diagnostic is one line. It never prints file content or a checksum.

```text
Project root: <root>
Errors:      (each row: path, code, message, then an indented hint line; omitted when empty)
Warnings:
Not verified:
Summary:     Errors, Warnings, Not verified, Recorded resources intact, Recorded templates edited, Present but not managed
No errors found.   |   <n> error(s) found.
<n> check(s) could not be performed.        (only when a notice exists)
Structural validation only: document content, Story status and workflow progress were not examined. Validation does not certify that the project is complete, consistent, current or ready for development.
```

(The last line is the record variant quoted above when the record layer ran. The `Warnings:` section then also lists the `record-*` warnings.)

A result with a notice is never called valid or clean. No hint names a command that does not exist, promises a repair or says which version of a modified file is right. The wording lives in the CLI, derived from Core's structured result.

| Outcome | stdout | stderr | Exit |
|---|---|---|---|
| no error (warnings and notices allowed) | the report | — | 0 |
| one or more errors | the report | `rdd: error: validation found <n> error(s)` | 1 |
| not initialized | — | the message above | 1 |
| unusable working directory, root, bundled methodology or rule catalog | — | the existing messages, or `the bundled structural rules cannot be used: <reason>` | 1 |
| usage error (an extra argument, an unknown or repeated option, an empty `--cwd`) | — | the usage messages and `Run "rdd validate --help" for usage.` | 2 |
| interrupted (SIGINT, SIGTERM) | — (no partial report) | `rdd: error: validation was interrupted` | 130, or termination by SIGTERM |

No exit code was added; a finding and a failure to run are told apart by the stderr message. Interruption is cooperative between filesystem operations (every port operation observes the signal); validation changes nothing, so there is nothing to clean up.

## Boundaries and how they are evidenced

Validation never writes, runs a process, accesses the network, reads standard input, reads the environment in its sources, or reads, writes or detects `.git` or `.gitignore`; the result is identical with and without `.git`, with an empty or populated search path (a tripwire `claude` is never run), with canary environment variables and without `HOME`. Evidence kinds are distinct: *runtime trace* of the Node `fs` API for eight outcomes (no mutating operation, no `open` for writing, no version-control or home-directory path, only the listed directories listed and only the manifest, the recorded files and, for a methodology version with a contract set, the seven named contracted record documents of the fixture opened (never another Knowledge file), a manifest that records Knowledge, version-control and arbitrary paths leaving them out of the trace); *behavior* (the tripwire, the environment runs, snapshots before and after every outcome); *static guards* (no network or child-process import, no `process.env` or standard-input use, no layout name in the validation sources). **There is no runtime trace of network use or of environment reads.**

## Limitations

- The one methodology version the Toolkit bundles (`3.0.0`) has a baseline for comparison, and rule sets exist for `2.0.0`, `2.1.0`, `2.2.0`, `2.3.0`, `2.4.0` and `3.0.0` (same layout); only `2.2.0`, `2.3.0`, `2.4.0` and `3.0.0` have a record contract set; a version folder's name is never interpreted, so `/rdd-rename-version` changes no finding about layout; a project on another version is validated by its manifest and files only, with the limitation reported. `rdd update` moves a project with a valid manifest to the bundled methodology (see [methodology-updates.md](methodology-updates.md)). The Toolkit has no baseline for a project without a manifest whose governing documents match nothing in the bundle, so that project, and any project without RDD, is prepared with the documented AI-assisted preparation (`docs/preparing-an-existing-project.md`), initialized with `rdd init --agent claude-code` and migrated with the migration Skill, whose real-agent acceptance is unfinished.
- Existence and type only for the layout, and the form of the contracted records only for the record layer: a hub with the right name and wrong content passes the layout, and a well-formed record can state something untrue. A passing result is not certification.
- The record layer's reading is a minimal line reader, not a full Markdown parser: an exotic shape can be reported as missing or ambiguous (a warning, never an error) or omitted. A document edited while it is read is not covered. Its verification is deterministic and uses fixtures and the bundled methodology. Real-agent evidence that agents keep the form is thin: `rdd validate` reported no error on two very small Stories written under methodology `2.2.0` (Story `v2.1/002`; record warnings were not reported separately), and no agent has run on the bundled `3.0.0`.
- A file changed during the run, a hostile or racing writer and an operating-system crash are not covered; the result describes each path at the moment it was examined.
- The repository's tests run on macOS with Node 24.22.2; the Core and CLI suites were also run in Linux containers (see [test-infrastructure.md](../testing/test-infrastructure.md)). Through the installed package, the command was verified on macOS under Node 20.19.0, 22.12.0 and 24.22.2 and in Linux containers, for the candidates and with the limits stated in [distribution.md](distribution.md). On macOS the case-only-variant rule on a case-sensitive volume is covered by a simulated port, not by a real volume. Automated verification uses temporary fixtures built from the bundled resources, not real projects.
- Nothing repairs a finding, and Studio does not run the validation or show its result (it reads the contracted records through the same reader).
