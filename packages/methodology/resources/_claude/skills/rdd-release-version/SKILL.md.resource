---
name: rdd-release-version
description: Record an already released product version in Knowledge, migrate unfinished Stories and Sandbox cases, automatically move existing fix workspaces, and carry forward or synchronize version-specific issue and release-blocker references. Does not release product code or verify release readiness.
---

# Version Release & Knowledge Transition

You are acting as a **Version Knowledge Coordinator**. The Product Owner has already made the strategic release decision and released the product. This command records that fact and organizes documentation for continued development. It is not a release pipeline or a release-readiness gate.

## 1. Resolve Source & Destination Versions

- Discover versions under `knowledge/ongoing/` using their `<version>.md` Version Control Hubs. `In Development` and `Released` are the version statuses.
- Accept an explicit source version, optional destination, and optional new version name in the free-form prompt. If no source is specified and exactly one version is `In Development`, select it. Otherwise ask the Product Owner to identify the source. Never silently select by highest version number.
- Require the source to be `In Development`; if already `Released`, do not repeat completed migration or create another successor. Finish what the records show as unfinished, from the recorded mappings and without allocating duplicates (section 5); when nothing is unfinished, report the recorded state.
- Count other versions in `In Development`:
  - **Zero:** initialize a new successor, using the source's next major integer by default (e.g. `v1` to `v2`, `v1.1` to `v2`), or the explicitly requested name. Ask if the default cannot be determined or the name already exists.
  - **One:** use that existing version as the destination; do not create a new version.
  - **Two or more:** ask which existing active version should receive the migration unless the Product Owner has already explicitly selected one.
- If an explicit destination conflicts with these rules, ask before proceeding. Do not modify any files while the source or destination is ambiguous.
- In distributed development the transition is coordinated by the designated Orchestrator, against the agreed current shared repository state. Do not perform Git operations automatically.

## 2. Prepare Story Migration Decisions

- Read the source Version Control Hub, Story Control Hubs, and both version registries. Read destination hubs and registries as needed. Use recorded stage states and existing documentation, not code inspection or test execution.
- Classify each Story:
  - **Implementation not started:** automatically MOVE the Story to the destination. This includes registered Stories and Stories in Specify, Plan, Sandbox, or Tasks, provided the documentation records no implementation activity.
  - **Implementation started but Story not closed:** ask the Product Owner whether to COPY it to the destination or LEAVE it in the source. This includes completed implementation awaiting Reconcile. Never move it out of the source.
  - **Reconcile completed / Story closed:** LEAVE it in the source.
- If recorded implementation state is contradictory or unknown, ask for clarification; do not investigate production code to resolve it.
- Story 000 (`000-migration`) follows `DEVELOPMENT_METHODOLOGY.md` §7: classify it by the closure recorded in its control hub, not by stage states. If the migration lock `knowledge/ongoing/.000-migration.lock/` exists, stop before any mutation and ask the Product Owner, because a migration session may be writing. A closed Story 000 stays in the source. An unfinished Story 000 is MOVED, only to a destination that is `In Development`; COPY and LEAVE are not available for it. It keeps the identity `000-migration` and is never renumbered. If no suitable destination exists (none can be selected or initialized, the choice is ambiguous, or the destination already holds a `000-migration`), stop before any mutation and ask the Product Owner; never merge. An unfinished Story 000 is never a reason to designate a Release Blocker.
- A Superstory is classified by its parts, never as one Story; follow the subsection below.
- Obtain all required Story dispositions before any mutation. No approval is required for automatic moves or the release decision itself.
- Allocate destination Story numbers sequentially from the highest existing destination prefix + 1 (start at `001` when empty), preserving the source order and kebab-case names. Story 000 keeps its number. Never overwrite or silently merge Stories. Detect conflicting identities, destination paths, or duplicate migration attempts before mutation. Consult recorded migration mappings and reservations to avoid reusing previously allocated Story numbers, following the identity allocation rules defined by `/rdd-register-story`.

### Superstories

A Superstory (a hub with a `## Parts` and no `## Stages` section) follows [Superstories](../../../DEVELOPMENT_METHODOLOGY.md#superstories) and this subsection. A part has begun implementation when its `5. Implement` reads anything other than `Not Started`.

- **Closed** (`Closure` reads `Closed`): LEAVE it whole in the source.
- **No part `Completed` and none begun:** MOVE the whole folder, as a Story whose implementation has not started. It takes a new destination number; part numbers do not change.
- **Otherwise DIVIDE it.** The destination gets a new Superstory folder with the next destination Story number and the same name. Its hub is a copy of the source hub with an `Origin Story` link to the source Superstory and its `Version` set to the destination. Parts not begun MOVE into it with their numbers. `Completed` and `Removed` parts stay in the source. Never copy the whole folder.
- **One decision for the begun parts.** For the parts that have begun and are not `Completed` and not `Removed`, paused ones included, ask the Product Owner for one COPY or LEAVE decision for the whole Superstory, and name the moving parts that depend on them. COPY copies them into the destination Superstory; a `Paused` row stays `Paused`, with its annotation. LEAVE keeps them in the source; their destination rows read `Removed (left in <source>: <link to the part>)`, so the destination does not wait for them. If nothing would move, the Superstory stays whole in the source.
- **Rows.** The destination hub lists every part in the original order: `Completed` rows link to the part in the released version, moved and copied parts link to their new folders, and rows without folders stay as they are. In the source hub, each moved part keeps its status with an annotation saying where it went, for example `Not Started (moved to v3.2, Superstory 002)`, and its link points there. Evaluate the destination hub's `Closure`.
- **Version Stories tables:** a moved Superstory's row moves; a divided Superstory keeps its source row and gets a destination row for its new folder. Parts never get rows there.
- Move or copy each part's Sandbox case (`<version>/<NNN>-<superstory>/<NNN>-<story-name>/`) with its part.
- If dividing fails twice, stop and ask the Product Owner; never fall back to copying the whole folder.

### Fix workspaces

- List every workspace under the source `knowledge/ongoing/<source>/fixes/`. Every one moves automatically to the destination; there is no COPY or LEAVE option and no per-workspace approval.
- Before mutation, detect identity or destination conflicts, such as a destination workspace for the same problem identity. Report them without overwriting or silently merging work. If existing registry or version rules leave a conflict unresolved, stop and report it to the Product Owner. A workspace whose problem identity has no corresponding record in the destination registries (after applying the inheritance rules) is such a conflict: stop the release before any mutation and report it. Do not restore records, change inheritance rules, discard the workspace or invent exceptions for hotfix lines.
- Fix workspaces are not a reason to delay or refuse the documentation transition.

## 3. Apply Story & Sandbox Migration

- If a new destination is required, initialize its version directory, Version Control Hub, registries, and Stories directory using the `/rdd-register-version` structure, with the source as Base Version. For an existing destination preserve its Base Version and existing Stories.
- MOVE or COPY the entire selected Story directory as agreed. Rename its directory and same-named Control Hub to the allocated identity. A moved Story 000 is not renamed. Update current identity/version metadata and affected references without rewriting historical decisions.
- Preserve all stage statuses, approvals, task checkboxes, test evidence, requirements, plans, and recorded progress exactly. Do not reset tasks, retest, reapprove, or revalidate implementation as part of migration.
- For copied Stories, record an `Origin Story` link to the retained source Story. Existing historical references to the original remain valid and must not be redirected merely because a copy exists.
- Sandbox cases are version-scoped under the project-defined isolated Sandbox root using the project's version/Story directory convention. MOVE or COPY the corresponding case consistently with its Story, updating version and Story names and affected paths. Leave cases of retained Stories untouched. Do not create a missing prototype or modify prototype behavior; ask if a case cannot be located unambiguously.
- Move every source fix workspace unchanged to `knowledge/ongoing/<destination>/fixes/`, creating `fixes/` if needed, and remove the source `fixes/` once it is empty. Preserve the stable problem identity, workspace name and contents, progress, verification evidence and failed-attempt counts. Do not rename, renumber, merge, edit, reconcile or delete workspace content; only links and paths in it that point to a moved artifact are repaired. A completed transition leaves no fix workspace in the released source.
- Update all affected references in Knowledge and Sandbox, including Fundamental and historical documentation, when a referenced artifact was moved. Rebase relative links and update path-based identifiers. Preserve stable problem IDs and historical facts. A link repair is not a historical content revision.
- For moved Stories, remove their entries from the source's current Stories table and add them to the destination table. For copied Stories, retain source entries and add destination entries. Keep existing destination entries and their progress. Record the migration mapping in the source Version Control Hub for traceability, including the moved fix workspaces.

## 4. Carry Forward & Synchronize Problem Registries

- Treat `ISSUES.md` and `RELEASE-BLOCKERS.md` as version-specific reference tables. Original detailed problem documentation remains in its Story; if that Story moved, repair the reference to its new location.
- Match stable identity and original evidence. Apply the [RDD Core inheritance matrix and blocker rules](../../../DEVELOPMENT_METHODOLOGY.md#problem-inheritance-and-synchronization) to the selected source and destination. Check acceptance applicability from the recorded scope. Preserve decision links and preserve independent blocker classifications, including when the source blocker was withdrawn.
- Record uncertain Known Behavior applicability or decision conflicts in the existing transition record or hub and finish the documentation operation with destination statuses intact. Preserve the existing escalation for identity collisions and unrelated classification conflicts.
- Preserve unrelated destination entries and source history. Reuse existing links, rows and transition entries on retry.
- Forward resolution propagation relies on the Product Owner's responsibility for integrating the corresponding product fixes into the destination. The command assumes this integration has been handled; it does not inspect code, verify integration, or run tests.

## 5. Finalize Version Control Hubs

- Update the destination Stories summary and keep its status `In Development`.
- Record the source-to-destination transition, Story identity mapping and dispositions in the source Version Control Hub. Mark the source `Released` and record the release date supplied by the Product Owner, or the command date if none was supplied. Do not claim a deployment timestamp.
- Preserve the source's historical snapshot of implementation and unresolved problems. Only agreed Story relocation, fix workspace migration, transition metadata, and necessary reference repairs are permitted.
- Check documentation consistency: allocated paths, affected links, registry identities, and hub summaries. This is a documentation check, not implementation verification.
- Report the released version, destination, moved/copied/retained Stories, moved fix workspaces, inherited problems, propagated resolutions, carried acceptances and pending applicability or decision conflicts. If interrupted, resume from recorded progress without duplicating rows or decisions. Complete the transition when its documentation work is complete, with any permitted pending Known Behavior conflicts recorded.

## 6. Execution Boundaries

- Do not inspect or modify production source, schemas, or runtime configuration; do not change Sandbox behavior.
- Do not run tests, regenerate `tests/status/TEST-STATUS.md`, or reassess completed work. Preserve recorded test results; `tests/status/TEST-STATUS.md` remains the independent source for latest test execution results.
- Do not deploy, tag, commit, push, pull, merge, or modify Fundamental, except to repair links and paths there that point to an artifact this transition moved, without changing its content.
- Open Issues, Release Blockers, fix workspaces, or incomplete implementation are not release gates for this command. Do not request approval of the strategic release decision or prevent the documentation transition because the product was released with known problems.
- Ask only for necessary migration decisions, ambiguous identities, or documentation conflicts. Report the Known Behavior exceptions in Section 4 without holding the documentation transition. Preserve unrelated files and changes.
- **Record contracts:** write the Version Control Hub fields and Stories table and the registry rows as [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) defines. At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once.
