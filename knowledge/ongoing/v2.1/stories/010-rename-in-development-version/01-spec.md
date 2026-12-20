# 010-rename-in-development-version — Specification

Status of this document: **Approved** by the Product Owner on 2026-12-19, subject to the decisions recorded in section 12, which this text incorporates.  Facts, assumptions, recommendations and decisions are labelled as such. Raw discovery: [research-notes.md](./research-notes.md).

## 1. Overview

A new methodology command, `/rdd-rename-version`, renames an existing RDD version recorded `In Development` — its folder, its hub and everything that structurally points at it — without losing any Story, fix workspace, Release Blocker, Issue, status, approval, test evidence or lifecycle progress, and without touching any actual product version. In Studio, a small pencil beside the version rocket starts it through the command mechanism Studio already has.

**Terms.** *RDD version* is the folder `knowledge/ongoing/<version>/` (what the methodology calls a version). *Product version* is a version of an application, package or service (`package.json`, an app's version number, a Git tag, a release artifact). The two are independent: one RDD version may stand for a coordinated release of several products, each with its own product version. This Story never reads or changes a product version.

## 2. Problem Statement

The scope of a release changes while it is developed: a version registered as `v3` may turn out to be the incremental `v2.1`. Today the only way to change the name is to register a new version and move Stories by hand, or to rename folders and repair links manually. Both lose provenance or break references (Story identities are full paths; the base-version link of other versions, the migration mappings of a released version and Sandbox case paths all name the version). The methodology has no operation that renames a version and keeps its identity.

## 3. Goals

1. Rename an `In Development` version with one short instruction, with no redundant questions when source and target are unambiguous.
2. Preserve the version's identity and complete development history; repair only what structurally points at the old name.
3. Refuse every unsafe or ambiguous request before any change, leaving the project byte-for-byte unchanged.
4. Deliver the command through the existing methodology distribution and agent integrations, with no new subsystem and no new CLI subcommand.
5. Offer the same operation in Studio as a small, unobtrusive control that adds no new infrastructure.

## 4. Scope & Out of Scope

**In scope**

- The command's behavior, refusals, rename semantics, validation and report.
- Its methodology text, distribution, agent integrations and validation expectations.
- The Studio pencil, tooltip and compact Rename Version form, and a mandatory focused Sandbox for them.
- Fundamental knowledge and public Documentation (PM-1) affected by the above.

**Out of scope**

- Renaming a `Released` version; renaming Stories, Issues, Release Blockers or fix workspaces; renumbering anything.
- Changing, reading or synchronizing product versions, package manifests, application version numbers, Git tags or release artifacts; semantic-version automation; release automation.
- Any change to version registration or release beyond making them remain compatible.
- A separate version-management window, menu, settings page or CLI subcommand; a redesign of the rocket, the release pill or the Visual World.
- **Renaming the Toolkit repository's own `v3`.** It is a separate dogfooding operation after this Story is reconciled. Nothing in this Story's verification runs the command against this repository's real Knowledge; verification uses disposable projects.

## 5. User Stories

- As a developer whose `v3` has become `v2.1`, I type `/rdd-rename-version v2.1` (my only active version) and the version is renamed with its whole history.
- As a team with several active versions, I name the source and the target, and nothing is renamed if I do not.
- As a Studio user, I press the pencil beside the rocket, type the new name and press **Rename**, without opening the full command letter.
- As a maintainer, I can trust that a refused request changed nothing and that a performed rename changed no product version.

## 6. Functional Requirements

### The command

- **FR-001 Command.** A methodology command `/rdd-rename-version`, distributed as the Skill `rdd-rename-version` (directory name, frontmatter `name` and slash command identical, as for every Skill). It belongs to the version lifecycle operations next to `/rdd-register-version` and `/rdd-release-version`, outside the Story and Bug Fix lifecycles and the six-stage pipeline.
- **FR-002 Resolving source and target.** The target name must always be given explicitly. The source is the explicitly named version, or, when none is named and exactly one version is `In Development`, that version. The explicit form is `<source> to <target>` (optionally introduced by words such as "rename"); a single name is the target. Two names with no `to` between them, or any prompt from which source and target cannot be told apart, is ambiguous and refused (FR-003). Studio always sends the explicit form (FR-023).
- **FR-003 Refusals.** The command refuses, naming the reason and what is needed, when: (a) the target is missing; (b) several versions are `In Development` and no source is named; (c) no version is `In Development`; (d) the named source does not exist or is not recorded `In Development`; (e) the target already exists; (f) the target violates the version naming rules (business rule BR-3); (g) the prompt is ambiguous (FR-002); (h) another precondition of FR-005 fails. Missing target and unspecified source ask for clarification; the others state the refusal.
- **FR-004 No redundant confirmation.** When source and target are unambiguous and every precondition holds, the command renames without asking for confirmation or clarification. If `v3` is the only `In Development` version, the whole prompt `v2.1` is sufficient.
- **FR-005 Preflight before the first write.** Every check runs before anything is written: the source's hub is readable and records `In Development`; the target is free (the version folder, and the version-scoped Sandbox case folder where one exists to be moved); the Story 000 migration lock does not exist; every document that would be repaired can be read and written as text, and a reference that cannot be examined is never skipped silently (the command either refuses before mutation or reports it, as the Plan decides per case). A failed check is a refusal.
- **FR-006 Refusals change nothing.** A refusal leaves the whole project byte-for-byte unchanged: no file or directory is created, changed, moved or removed, including temporary, marker or lock files.

### Rename semantics

- **FR-007 Folder and hub.** The version folder and its same-named hub are renamed together; the hub's own title and each version registry's title name the new version. The hub's `Status`, `Created`, `Released` and the Base Version it points at are unchanged. No other member of the folder is rewritten except for the references of FR-009.
- **FR-008 Sandbox cases.** The version-scoped Sandbox case folder, under the project-defined isolated Sandbox root, is renamed with the version, using the project's version/Story directory convention, as `/rdd-release-version` already does when it moves cases. A project without a Sandbox root or without cases for the version has nothing to move. The command changes no Sandbox behavior and no Sandbox source other than the references of FR-009.
- **FR-009 Structural references.** Every **structural reference** to the renamed version is repaired so that it resolves to the same artifact under the new name. Structural references are: (1) Markdown link targets, and the visible text of a link when that text is the same path or the version's name as a label, that resolve into the version's folder or its Sandbox case folder, wherever they appear in the project's Knowledge (inside the version, in other `In Development` and `Released` versions, in registries' evidence cells, in fix workspaces, in Fundamental); (2) the Base Version link of every version based on it (link text is the version name, record contract C6); (3) project-relative path identifiers of the version, its Stories, fix workspaces and Sandbox cases written as such (for example `knowledge/ongoing/v2.1/stories/009-…` or the Sandbox case path) in inline code or links; (4) the hub's and registries' titles; (5) migration mappings and other recorded path identifiers of the version; (6) *(added 2026-12-19, section 12)* the `Version` field of the hub of every Story of the renamed version, Story 000's included: it records the version the Story belongs to now, so it is current metadata and is set to the new name. Relative links inside the version that remain correct are not touched.
- **FR-010 Preserved records.** Story, Issue and Release Blocker identifiers and numbers; Story names and order; every status and stage state; approvals and approval dates; task checkboxes and progress; verification evidence, gate records and decisions; fix workspace names and identities; the version's dates and Base Version — all unchanged. A Story's identity changes only by the version segment of its path, and its hub's `Version` field follows (FR-009 (6)).
- **FR-011 Preserved history and facts.** The command distinguishes structural references from everything else and performs **no global text replacement**. It preserves: identity labels in prose (for example "Story `v3/002`", "version v3"), quoted output, logs, test results and fenced code, evidence and historical statements, generated files, and every string that merely looks like the version (a product version such as `3.0.0`, `v3.1`, a URL, a dependency). Preserving a label leaves it resolvable through the rename record (FR-013).
- **FR-012 What it never touches.** Product versions; package manifests and lock files; application version numbers; Git tags, branches, history and index; release artifacts; production or Sandbox source and configuration other than FR-008 and FR-009; tests and `tests/status/` records; the project's installed methodology resources, Skills and `.rdd/` manifest; the Story 000 lock; other versions' status, registries' rows or Stories (apart from FR-009 repairs).
- **FR-013 Rename record.** The renamed hub records the former name and the rename date (approved, OQ-3), so that preserved historical labels stay resolvable. Repeated renames keep every former name with its date. The record is documentation only: it is never evidence that a rename was performed completely or was interrupted (FR-016). The record is a field outside the machine-readable contracts and does not change them.
- **FR-014 Not a transition.** Renaming is not registration, Story migration, version release or a product change: it changes no Story stage, registry row or status, reconciles nothing, does not modify Fundamental knowledge other than the references of FR-009, and requires no Reconcile in the consuming project. It is compatible with the version lifecycle operations afterwards: registering a Story or a version based on the renamed version, releasing it (including its Sandbox case and Story migration), and renaming it again all behave as for any version.
- **FR-015 Validation and report.** After the rename the command verifies the result and reports it: the old folder is gone and the new one holds the required members; every repaired reference resolves; no structural reference to the old identity is left in the examined documents; and, when available, `rdd validate` has been run once under the agent self-validation rule, its relevant findings read, unambiguous formatting violations of documents it wrote corrected and a second run made if it corrected anything. The report names: source and target; what was moved; references repaired by class with counts; references **deliberately left** (prose labels, evidence, files outside the write set such as tests, generated status and source, with the reason); that no product version, manifest, tag, artifact or Git state was touched; and what the humans must still do (integrate the change in other working copies and branches, re-resolve running sessions bound to old Story paths, update product-side references the command is forbidden to touch). It never states that the release scope or any product version changed.
- **FR-016 Interruption (lightweight).** No transaction subsystem, recovery manifest, journal, extra lock file or other persistent operational state is introduced. When a rename request finds the project in a state that may be a partly performed rename (for example the requested source is absent while the target folder exists, or a repaired and an unrepaired reference coexist), the command inspects the **actual filesystem and the knowledge records**, never the Formerly record alone and never chat history. It continues only when the remaining work can be determined unambiguously from what it finds, and then completes it without duplicating a record or altering preserved content. Otherwise it stops, changes nothing further, and reports the partial state and the human intervention required.
- **FR-017 Boundaries.** The command runs no Git operation (no pull, commit, branch, tag or push), no tests, does not regenerate `tests/status/TEST-STATUS.md`, inspects no production code and does not reassess completed work (the Version Operation Boundaries, with FR-009's reference repair as the stated exception for Fundamental). In distributed development the rename is coordinated like other version transitions: against the agreed shared state, by the designated Orchestrator; when freshness cannot be established it asks. Solo work needs no coordinator.

### Distribution and agent integrations

- **FR-018 Methodology text.** The Development Methodology gains the command's definition in its version lifecycle operations (including its boundary text and the optional former-name record in the Version Control Hub description); the constitution is changed only as far as necessary to name the command among the version lifecycle operations and to permit the structural reference repairs of a rename; no unrelated constitutional principle changes (authorized by the Product Owner on 2026-12-19). The text of the development copy and of the distributed copy stay in step as they do for every other change.
- **FR-019 Distribution.** The Skill is a methodology resource distributed by the existing mechanism: bundled in the package, listed in the manifest, installed by `rdd init` and `rdd adopt`, delivered to an existing project by `rdd update`, and expected by `rdd validate` in a project whose methodology version includes it. It is part of a methodology version newer than the frozen `2.2.0` (assumption A-1: methodology `2.3.0`, which is neither frozen nor released by this Story without separate Product Owner approval; the frozen `2.2.0` resources and the historical fixtures are preserved). No new CLI subcommand, no separate version-management subsystem.
- **FR-020 Agent integrations.** Every supported integration (Claude Code, OpenAI Codex) offers the command the way it offers the others, through its adapter's existing rule, and Studio's availability rule (Skill recorded for the integration and present as a regular file) applies unchanged.

### Studio

- **FR-021 Pencil.** A small, unobtrusive pencil (edit) icon stands beside the pad rocket, only while the version it renames is recorded `In Development`. For a version recorded `Released`, or whose status cannot be read, there is no pencil. With exactly one `In Development` version the pencil stands beside the existing rocket; with several, a small pencil stands beside each `In Development` entry of the rocket's existing list, and the source is that entry's version (OQ-1, approved).
- **FR-022 Tooltip, hover and access.** The pencil's tooltip is **Rename Version**; it is also its accessible name; it lights on hover and focus as the neighbouring objects do; it is reachable and operable by keyboard; it is drawn in light and dark themes and seasons, and still under reduced motion.
- **FR-023 The form.** Clicking the pencil opens a compact **Rename Version** form with **one editable field**, the new version name, and **Rename** and **Cancel**. The source is determined by the version of the selected rocket and is shown as context, not as a field. A blank name is refused visibly. The page applies no other naming rule (methodology authority: the command alone judges the name). Escape cancels; focus returns to the pencil.
- **FR-024 Dispatch.** **Rename** starts `/rdd-rename-version` through Studio's existing command execution, the same dispatch, checks and agent integrations as the other commands, passing the source and the target explicitly in the explicit form of FR-002. The server re-reads the source's status from disk and refuses unless `In Development` (as for Release). It starts a **new session** with the agent last sent to from this Studio instance or the only one offered, with that agent's default model and effort; when several agents are offered and none was used before, the existing agent selection of the letter is reused. No setting and no session-management infrastructure is added (OQ-2, approved). Studio does not rename a directory, write or edit a knowledge document, or judge the name.
- **FR-025 Cancel.** **Cancel** closes the form and dispatches nothing and writes nothing.
- **FR-026 After sending.** The form closes; Studio claims no success, shows no result strip, and changes only when the records change: the world reflects the renamed version through the existing observation and refresh. A rename is confirmed only by the records: the version recorded `In Development` under the new name and the old name gone. A refusal by the command is read in the agent's terminal. Existing live-change behavior applies, with no new mechanism, when the user stands inside the renamed version or has its documents open.
- **FR-027 Nothing else changes.** The rocket's drawing and navigation, the release pill and the release sequence are unchanged. No new window, menu, settings page or infrastructure is added.
- **FR-028 Availability and consumers.** Where the command cannot be sent (no initialized project, no integration, the Skill not installed — for example a project still on methodology `2.2.0` — or the version not `In Development`) the control says why in the words existing controls use. The control is offered only where the consumer of the presentation supplies the means to start the command; a consumer that supplies none, such as the public Landing website, shows none (presentation interfaces expose no machine capability).
- **FR-029 Limitation.** If the control cannot be built from existing mechanisms without a significant architectural change, the limitation is reported for Product Owner review rather than worked around. *(Preliminary finding, not a plan: the `version` target kind, the server's status re-check, the per-integration availability and the observation refresh already exist; the two points that are new are OQ-1 and OQ-2.)*

### Sandbox

- **FR-030 Mandatory Sandbox.** A small Sandbox, strictly about this interaction, in the project-defined Sandbox root under `v3/010-rename-in-development-version/`, demonstrates: the pencil's placement beside the rocket; hover and tooltip; the compact form; Rename and Cancel; light and dark themes. It redesigns neither the rocket nor the Visual World. It uses mock data only.
- **FR-031 Approval gate.** Production implementation of the Studio integration requires the Product Owner's explicit approval of the Sandbox.

### Knowledge and Documentation

- **FR-032 Fundamental.** Reconcile updates the Fundamental documents the Story makes untrue (section 11). Specify and Plan do not.
- **FR-033 Public Documentation (PM-1).** The pages of section 11 are mapped at Plan, updated at Implement, validated at the parent-slice gate and re-verified at Reconcile after Fundamental is updated.

## 7. Business Rules

- **BR-1 Authority.** Only an `In Development` version can be renamed. The version hub's recorded `Status` decides; nothing is inferred from names, numbers or dates. Never select a source by highest version number.
- **BR-2 Explicit target.** The command never invents, suggests or defaults a target name.
- **BR-3 Naming (assumption A-2, approved).** The target must be a safe directory name under the rules that already exist and that registration applies: not empty, not `.` or `..`, no path separator or control character, not hidden (a leading `.`), not differing from an existing version or any entry of `knowledge/ongoing/` only by letter case (a case-only change of the source's own name is therefore refused), not making a required entry collide (`layout-rule-collision`), and usable unencoded as a Markdown link target in the records the methodology writes (so no whitespace, brackets, parentheses, angle brackets, `#`, `?` or `%`). The last clause clarifies "safe"; it is not a new product rule for versions already registered. The name is preserved exactly as given.
- **BR-4 Identity.** The renamed version is the same version: same status, Base Version, creation date, Stories and numbering, registries and fix workspaces. Its name is the only identity component that changes.
- **BR-5 Structural versus historical.** A reference is structural when it points at a location or identity of the version by link or full project-relative path (FR-009). Anything that names the version only as a word, a label or evidence of the past is historical (FR-011). When a reference cannot be classified with confidence, it is reported, not rewritten.
- **BR-6 Version independence.** Product versions, Toolkit versions and methodology versions are independent of RDD version names and never derived from them.
- **BR-7 Released snapshots.** A `Released` version is never renamed. Its documents may receive FR-009 reference repairs only, "a link repair is not a historical content revision".
- **BR-8 Product Owner authority.** Only the Product Owner approves the Sandbox, changes the constitution, and freezes a methodology version.

## 8. Non-Functional Requirements

- **NFR-1 Local-first, version-control independent.** Filesystem only; no network, no Git (constitution §6). The command and Studio work identically with or without Git.
- **NFR-2 Filesystem truth and knowledge integrity.** Nothing is silently overwritten, deleted or fabricated; a document that cannot be handled is reported. Project isolation: only paths inside the project are read or written, links to outside paths are never followed.
- **NFR-3 Deterministic result.** For the same project and the same request the resulting tree is the same, independent of file order or repetition.
- **NFR-4 Methodology authority.** The rules of the rename live only in the methodology and its Skill. Application code (Studio, the CLI) does not duplicate or enforce them and never renames or edits knowledge.
- **NFR-5 Verification by outcome.** The command is carried out by an agent following the Skill, so its behavior is judged by the resulting project tree (before and after digests, resolved links, validator report), never by what the agent says. How much of it is verified with a real agent, and which agents, is decided at Plan with the Product Owner, and the unverified remainder is stated.
- **NFR-6 Studio quality.** The control and form meet the Visual World's contrast, keyboard, focus, reduced-motion and theme rules; the form's accessible name and descriptions are exposed; text is subject to the dispatch's existing limits (16 KiB, no control characters).
- **NFR-7 Privacy.** The typed name and composed command are handled like every command text: never written to the project, browser storage, Studio output or errors.

## 9. Acceptance Criteria

Command

- **AC-001** The Skill `rdd-rename-version` exists in the development copy and in the distributed methodology, with directory, frontmatter name and slash command identical, in the version lifecycle group. *(FR-001, FR-018, FR-019)*
- **AC-002** In a disposable project whose only `In Development` version is `v3`, the prompt `v2.1` alone renames it: no question is asked and the result satisfies AC-012 to AC-017. *(FR-002, FR-004, FR-007)*
- **AC-003** With two `In Development` versions, `v3 to v2.1` renames `v3` and leaves the other version untouched except for FR-009 repairs. *(FR-002)*
- **AC-004** A prompt with no target is refused with a request for it. *(FR-003a)*
- **AC-005** With several `In Development` versions and no source, the request is refused with a request to name one; two bare names with no `to` are refused as ambiguous. *(FR-002, FR-003b, FR-003g)*
- **AC-006** With no version `In Development`, the request is refused. *(FR-003c)*
- **AC-007** A named source that does not exist, or that is recorded `Released`, is refused. *(FR-003d, BR-7)*
- **AC-008** A target that is the name of an existing version (released or in development, differing even only by letter case), of another entry of `knowledge/ongoing/`, or of the source itself, is refused. *(FR-003e, BR-3)*
- **AC-009** Targets that are empty, `.`, `..`, hidden, contain a separator, a control character, whitespace or a link-breaking character, or that collide with a required entry, are refused. *(FR-003f, BR-3)*
- **AC-010** A request is refused when the source's status cannot be read, the Story 000 migration lock exists, a destination path (version folder or Sandbox case folder) is occupied, or a document to be repaired cannot be read or written as text. *(FR-003h, FR-005)*
- **AC-011** For every refusal of AC-004 to AC-010 the digest of the complete project tree (names, types, contents, no new files) is identical before and after. *(FR-006)*

Rename semantics

- **AC-012** After the rename `knowledge/ongoing/<old>/` does not exist; `<new>/` holds the hub `<new>.md`, `ISSUES.md`, `RELEASE-BLOCKERS.md`, `stories/` and, if there were any, `fixes/`; the hub's and registries' titles name `<new>`; `Status`, `Created`, `Released` and Base Version are unchanged. *(FR-007)*
- **AC-013** The version-scoped Sandbox case folder is renamed to the new version, with its contents unchanged but for FR-009 repairs; a project without a Sandbox root or cases is renamed without error. *(FR-008)*
- **AC-014** In a fixture built to hold every structural class — a link from another `In Development` version, a link from a `Released` version's migration mapping, an Issue's evidence cell inherited from another version, a version based on the renamed one, a link from Fundamental, a project-relative path in inline code, a Sandbox case path, a fix workspace — each reference resolves to the same artifact under the new name and the Base Version link's text is the new name; and the `Version` field of each Story hub of the renamed version, Story 000's included, reads the new name. *(FR-009)*
- **AC-015** After the rename no relative link or project-relative path in the repaired set resolves to the old identity or fails to resolve, except those the report lists as deliberately left. *(FR-009, FR-015)*
- **AC-016** Compared before and after, every Story, Issue and Release Blocker identifier and status, every stage state, approval, task checkbox, evidence block, fix workspace and date is unchanged; a Story's path differs only by its version segment and its hub's `Version` field names the new version; Story 000, if present, keeps its number. *(FR-010, FR-014)*
- **AC-017** In the same fixture, prose labels ("Story `v3/002`"), quoted evidence and fenced code, test results, generated status files, and look-alike strings (`3.0.0`, `v3.1`, a URL containing `v3`, a dependency range) are byte-identical; a count of changed lines per document matches the report. *(FR-011)*
- **AC-018** The fixture's package manifests, application version numbers, Git tags and history, release artifacts, source, tests, `tests/status/`, `.rdd/` manifest and installed resources are byte-identical; no Git command was run. *(FR-012, FR-017)*
- **AC-019** The renamed hub records the former name and the date; a second rename keeps both; the record is outside the machine-readable contracts and `rdd validate`'s record layer reads the hub as before. *(FR-013)*
- **AC-020** No Story stage, registry row, version status or Fundamental statement other than a structural reference changed; no Reconcile is asked or needed. *(FR-014)*
- **AC-021** `rdd validate` on the result reports no new finding about layout or the records of the documents written, and the command's report states what was verified and what could not be. *(FR-015)*
- **AC-022** For a project left after the folder move, and one left mid-repair, repeating the request completes the rename only when the remaining work is unambiguous from the filesystem and the records, with no duplicate record, no double edit and no change to preserved content; for an ambiguous partial state (for example a Formerly record with no other evidence, or conflicting folders) it changes nothing further and reports the partial state and the intervention required. No journal, manifest, lock or other state file exists afterwards. *(FR-016)*
- **AC-023** The report names source, target, moved items, repaired references by class and count, references deliberately left and why, the untouched product-side items, and the follow-ups for humans, and says nothing about changing a product version. *(FR-015)*
- **AC-024** After a rename: a new Story is registered in the renamed version with the next number; a version is registered based on it; it is released (its Stories and Sandbox cases migrate with the new names and links); and it is renamed again — each behaves as for any version. *(FR-014)*

Distribution and integrations

- **AC-025** The development and distributed `DEVELOPMENT_METHODOLOGY.md` define the command and the former-name record in step with each other; the constitution lists the command, after the Product Owner's approval of that wording. *(FR-018, BR-8)*
- **AC-026** A project created or adopted by the new methodology version contains the Skill, recorded in the manifest and expected by `rdd validate`; `rdd update` brings a `2.2.0` project to it; no new CLI subcommand and no new subsystem exists. *(FR-019)*
- **AC-027** The command is available through the Claude Code and the OpenAI Codex integrations by their adapters' existing rule; in a project without the Skill Studio says it is not installed. *(FR-020, FR-028)*

Studio

- **AC-028** A pencil stands beside the pad rocket for an `In Development` version; there is none for a `Released` version, an unreadable status, or when the consumer supplies no means to start commands; with several `In Development` versions a pencil stands beside each such entry of the rocket's list, and none beside a `Released` one. *(FR-021, FR-028)*
- **AC-029** The pencil's tooltip and accessible name read "Rename Version"; it lights on hover and focus, is operable by keyboard, and is drawn legibly in light and dark themes and under reduced motion. *(FR-022, NFR-6)*
- **AC-030** Clicking it opens a compact form with one editable field (the new name), Rename and Cancel, the source shown as context; a blank name is refused visibly; Escape cancels and focus returns to the pencil. *(FR-023)*
- **AC-031** **Rename** sends one command whose text names source and target explicitly; the server refuses it when the source is no longer `In Development`; nothing in Studio renames a directory or writes a document. *(FR-024)*
- **AC-032** **Cancel** dispatches and writes nothing. *(FR-025)*
- **AC-033** After a successful rename by the agent the world shows the new name through the existing refresh, the old one gone, the pencil standing for the new name; Studio never claims success; the open-document and inside-the-version cases follow the existing live-change behavior without a crash. *(FR-026)*
- **AC-034** The rocket's drawing and navigation, the release pill and sequence behave exactly as before, and no window, menu or settings page was added. *(FR-027)*
- **AC-035** If the control cannot be built from existing mechanisms without a significant architectural change, the limitation is reported to the Product Owner instead. *(FR-029)*

Sandbox and Documentation

- **AC-036** The Sandbox shows placement, hover and tooltip, the form, Rename and Cancel, in light and dark, with mock data, and nothing else. *(FR-030)*
- **AC-037** No production Studio change is made before the Product Owner's recorded approval of the Sandbox. *(FR-031)*
- **AC-038** At Reconcile the affected Fundamental documents are updated and every public Documentation page of section 11, and any page the impact check adds, is re-verified and validated. *(FR-032, FR-033)*
- **AC-039** The Toolkit's own `v3` is unchanged by this Story, and every renaming test ran on disposable projects. *(Scope)*
- **AC-040** *(added 2026-12-19, section 12)* A rename that leaves any Story hub of the renamed version (Story 000's included) with its `Version` field at the old name is rejected as wrong by the outcome check; the `Version` field of a Story hub of any other version, and a `Version` field whose value is not the old name, are left unchanged. *(FR-009 (6), FR-010)*

## 10. Edge Cases

- Prompt has the target equal to an existing In Development version: refused as existing (a lone `v3` when `v3` is the only active version).
- Target equals the name of a `Released` version: refused.
- Rename `v3` → `v2.1` while another version is based on `v3`: its Base Version link text and target change; its own status and Stories do not.
- A version based on the renamed one is `Released`: its hub is repaired, not otherwise edited (BR-7).
- A registry in another version carries rows inherited from the renamed version with evidence links into it: links repaired, row identity and status untouched.
- A fix workspace exists: it moves with the folder; its problem identity and name are unchanged.
- Story 000 lives in the renamed version: it keeps its number and closure; an unfinished migration (lock present) blocks the rename.
- Several agent sessions or working copies are bound to old Story paths: the command cannot see them; the report says they must be re-resolved. Running Studio sessions started with a target in the old version keep their in-memory target.
- The user is standing inside the renamed version in Studio, or has its documents open: existing live-change and vanished-document behavior applies.
- A document is a symbolic link, is over the record-reading limit (1 MiB) or is not valid UTF-8: reported or refused per FR-005, never silently skipped.
- A look-alike string (`v3` as a product version, a URL, a dependency): preserved.
- A path in a fenced code block or quoted evidence: preserved; a path in inline code or a link: repaired.
- Only the case of the name changes (`v3` → `V3`): refused (BR-3).
- Sandbox root absent or no case for the version: nothing to move, no error.
- Concurrent renames or other version operations: not coordinated by the command; distributed projects serialize them through the Orchestrator (FR-017).
- The same request repeated after success: the source no longer exists, so it is refused as in AC-007; when the filesystem instead shows a partly performed rename, FR-016 applies, and the Formerly record alone never decides.

## 11. Dependencies, Affected Surfaces and Product Methodology

**Existing functionality.** `/rdd-register-version`, `/rdd-release-version` (Story and Sandbox-case migration and reference repair precedent), the record contracts C2, C6, C9, `rdd validate`, Studio's command dispatch, availability and observation refresh, the pad rocket and its version list, the shared presentation package, the methodology distribution ledger and `rdd update`.

**Assumptions (approved).** *A-1:* the command is delivered in methodology `2.3.0`; `2.2.0` and the historical fixtures stay as they are, and `2.3.0` is not frozen or released without separate Product Owner approval; it carries its structural rule set and record contract set carried over unchanged in layout. *A-2:* BR-3's safe-name restrictions are approved.

**Affected Fundamental documentation (updated at Reconcile).** `methodology/distributed-methodology.md` (resources and Skills counts, ledger, the new version); `methodology/installed-methodology.md`; `product/studio.md` (the commands from the world, the new control); `product/visual-world.md` and `technical/visual-world.md` (the rocket's pencil); `technical/studio.md`; `product/agent-integrations.md`; `product/distribution.md` and `technical/distribution.md` (the contract inventory); `product/methodology-updates.md` and `technical/methodology-updates.md` (update location sets); `product/project-validation.md` and `technical/project-validation.md` (resource expectations, rule and contract sets for the new version); `product/project-initialization.md` (installed Skills); `testing/test-infrastructure.md`; the Fundamental index.

**Distributed methodology resources and agent integrations.** The Skill resource, the manifest, the methodology's `DEVELOPMENT_METHODOLOGY.md` and `AGENTS.md` templates (and `TEST_METHODOLOGY.md` if it names version commands), the update location record, the distribution contract inventory, the agents' command set and fixtures; the development copies in this repository (`.claude/skills/`, `DEVELOPMENT_METHODOLOGY.md`, and `AGENTS.md`, which needs the Product Owner's approval of its changed wording, constitution §10). Historical fixtures of earlier methodology versions are never edited.

**Validation rules.** `rdd validate`'s layout rules are unchanged by a rename (a version folder's name is never interpreted); the new methodology version needs its rule set, contract set and expected-resource list; the command's own post-rename verification is FR-015.

**Studio surfaces.** The pad rocket's neighbourhood and its version list, the command set and availability, the dispatch's `version` target check, the Rename form, the shared presentation package's contract for consumers (an optional capability that a consumer must supply), and a Sandbox case.

**Public Documentation under PM-1.** The impact check names no drift to resolve for this Story yet, since nothing has changed; by declared sources and text the likely pages are `reference/skills`, `guides/versions`, `concepts/versions`, `reference/project-structure`, `reference/records`, `reference/glossary`, `studio/visual-world`, `studio/terminals`, `guides/ai-agents`, `guides/parallel-work` and `concepts/roles`; about 35 pages declare an affected source and will be re-verified. The authoritative list comes from the impact check at Plan and again at Reconcile. Availability terms, installation, existing-project migration (`RB-005`), platform and agent-integration restrictions are unchanged. PM-2 (presentation releases) does not apply: no release is produced.

**Other obligations.** Constitution §6 invariants applied above: local-first, version-control independence, methodology authority, filesystem truth, knowledge integrity, independent versioning (methodology update needs explicit authorization), agent independence, shared Core, presentation deliverables, Sandbox isolation. No project-defined data classification applies; the affected data are knowledge documents, directory names and, in Studio, a typed name.

**Show-Runners.** To be read and applied at Plan, for the user-facing parent slice (the Studio control).

## 12. Decisions and Clarifications (Product Owner, 2026-12-19)

No open question remains. The specification was approved subject to the following, all incorporated above.

- **OQ-1 (option B).** One `In Development` version: pencil beside the existing rocket. Several: a small pencil beside each entry of the existing rocket list. (FR-021, AC-028)
- **OQ-2 (option B).** A new session with the last-used or only available agent, its default model and effort; with several agents and none used before, the existing agent selection is reused; no settings, no new session-management infrastructure. (FR-024)
- **OQ-3.** The `Formerly` record in the Version Hub, keeping former names and rename dates across repeated renames. (FR-013, AC-019)
- **OQ-4.** Structural link and path repairs within Knowledge, including Fundamental and Released version documents, and relocation of the corresponding Sandbox case directory; historical facts and evidence unchanged. The §6 exception for Fundamental is limited to these repairs. (FR-009, FR-012, BR-7)
- **A-1.** Next methodology version `2.3.0`; `2.2.0` resources and historical fixtures preserved; no freeze or release of `2.3.0` without separate approval.
- **A-2.** The safe-name restrictions of BR-3.
- **Constitution.** Only the narrowly scoped changes needed to name the new Version Lifecycle command and permit structural reference repairs during renaming; no unrelated principle changes. This authorizes that wording, which Plan drafts and Implement applies.
- **Interruption and recovery.** Lightweight: no transaction subsystem, recovery manifests, extra lock files, journals or persistent operational state; the Formerly record alone is not evidence of an interrupted or completed rename; the filesystem and the records are inspected, the operation continues only when the remainder is unambiguous, otherwise it stops and reports. (FR-013, FR-016, AC-019, AC-022)
- **Scope and verification.** All other approved requirements stand, including the separation of RDD version identifiers from product versions. Studio is limited to the unobtrusive pencil and compact form, reusing existing components and dispatch; the Sandbox stays small and focused; the Toolkit's own `v3` is not renamed and all rename verification uses disposable projects.
- **Validation of this repository.** `rdd validate` cannot examine this repository: it is not an initialized RDD project (it has no `.rdd` manifest), and `rdd validate` refuses with "not an initialized RDD project". The repository is not reinitialized and its configuration is not modified. The record forms of this Story's hub and of the Version Control Hub row were written by hand to the Machine-Readable Record Contracts (C1 stage rows, C7 `Name`, C9 row) and are unvalidated by the tool; validation of the command's behavior uses disposable projects.
- **Correction after the first real-agent run (Product Owner, 2026-12-19; option A).** The first real Claude Code run showed that a Story hub keeps `- **Version:** <old name>`, a knowledge integrity defect and not an acceptable limitation. FR-009 gains item (6) and FR-010 its clause; AC-014 and AC-016 are extended; AC-040 is added; no identifier is renumbered. The `Version` field of Story hubs (the field `/rdd-register-story` and `/rdd-migrate` write) is the only field of the record contracts and Skill templates found to name the version a Story currently belongs to; Story 000's hub carries the same field and is covered; other mentions of a version name are links (rules R1 to R3), titles (R4), the Base Version link (R2) or historical labels, which stay. Historical references, migration provenance, evidence, Story identifiers, statuses, approvals and lifecycle progress are preserved. Methodology version `2.3.0` is kept: the earlier freeze approval of the same day is **withdrawn**, the earlier candidate (identity `7b01ed8a76e68b2bafafd0d73e0bfa1d1f43c90052ef85f5d720c67e430c6221`, location set `f224ae73fd540c3ff6b0fb46cee3584f8d730674c1e44f404ec367fae45cef05`, Skill `34cce5d1a7b62fbff135958da440c3beb743881c493ecc7af44c48026f647cf8`) is **superseded**, and a corrected `2.3.0` candidate is presented for renewed freeze approval (a narrowly authorized correction of an unreleased, uncommitted methodology version; the immutability of released versions is unchanged).

## 13. Coverage Check

Every FR is covered: FR-001 to FR-006 by AC-001 to AC-011 (FR-001: AC-001; FR-002: AC-002, AC-003, AC-005; FR-003: AC-004 to AC-010; FR-004: AC-002; FR-005: AC-010, AC-011; FR-006: AC-011); FR-007: AC-002, AC-012; FR-008: AC-013; FR-009: AC-014, AC-015; FR-010: AC-016; FR-011: AC-017; FR-012: AC-018; FR-013: AC-019; FR-014: AC-016, AC-020, AC-024; FR-015: AC-015, AC-021, AC-023; FR-016: AC-022; FR-017: AC-018; FR-018: AC-001, AC-025; FR-019: AC-001, AC-026; FR-020: AC-027; FR-021: AC-028; FR-022: AC-029; FR-023: AC-030; FR-024: AC-031; FR-025: AC-032; FR-026: AC-033; FR-027: AC-034; FR-028: AC-027, AC-028; FR-029: AC-035; FR-030: AC-036; FR-031: AC-037; FR-032, FR-033: AC-038. The scope constraint on the Toolkit's own `v3` is AC-039. AC-040 (added in the correction of section 12) covers FR-009 (6) and FR-010; FR-009 and FR-010 are therefore also covered by AC-014, AC-016 and AC-040.
