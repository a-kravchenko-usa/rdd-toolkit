# 007-methodology-updates — Technical Plan

**Revision 2a (2026-12-06), approved by the Product Owner on 2026-12-06** (together with `01-spec.md` revision 3, the 16-entry initial location inventory and its digest `13582c6c…2257`, and the permission-preservation contract with its documented limitations; Plan `Completed`, Sandbox `Skipped`). The Product Owner approved revision 2's architectural decisions, guard changes G-1 to G-6, both additive interface changes and the Sandbox skip, and asked for two clarifications, applied here: (1) the initial location inventory as 16 individual entries with the digest recomputed and confirmed against them (PD-1); (2) the permission guarantee split into failure before any project write (P1) and failure before a particular replacement (P2), and POSIX permission bits distinguished from effective access, ownership and ACLs (PD-3; spec FR-010, BR-13, AC-030 and an edge case clarified). Nothing else changed.

**Revision 2 (2026-12-06).** Revision 1 was approved by the Product Owner on 2026-12-06 **in principle** (the overall architecture, PD-1 to PD-9 and the Sandbox skip) subject to twelve corrections, applied here. The requirement changes they need are in `01-spec.md` **revision 3** (PC-1 to PC-12, BR-13, AC-030 to AC-032; identifiers preserved), written under the Product Owner's explicit authority to update the affected requirements. The proposed location digest is **not** yet approved: its inventory is returned below (PD-1) for that decision.

| # | Correction | Where |
|---|---|---|
| PC-1 | Location approval with a human-readable inventory; later approvals show additions, removals and kind changes; initial inventory returned | PD-1 items 2 to 5, §0 inventory table; spec FR-021 item 5, AC-032 |
| PC-2 | Bundle pass-through and adapter-owned resources distinct; `admits` never authorizes an unbundled skill or bypasses a global restriction | PD-1 item 6; spec FR-017, FR-021 item 6, AC-025 |
| PC-3 | Permission bits preserved exactly or the replacement refused (P1 before any project write, P2 before that replacement; revision 2a); ownership, extended attributes, ACLs and hard links documented; no extra filesystem capability | PD-3; spec FR-010, BR-13, AC-030 |
| PC-4 | Temporary files complete first; parent checks and final target verification last before the atomic replacement, for files and the manifest; non-CAS limitation kept | PD-3, §1.5; spec FR-010, FR-011, AC-030 |
| PC-5 | Lock acquisition state transitions; ownership at publication; a published lock never lost track of | PD-4 transition table; spec FR-015.3, AC-028 |
| PC-6 | Case-only lock variants on every volume; run-state leftovers reported for every outcome; no "nothing was changed" while leftovers remain; no removal of an unowned lock | PD-4, PD-7; spec FR-013, FR-015 3a/3b, FR-019, AC-020, AC-028 |
| PC-7 | Temporary-file pattern reused; `temporary-file-present` message and hint name `rdd update`; code, severity and behavior unchanged | PD-5; spec §4, OQ-6, NFR-7, AC-013, AC-023 |
| PC-8 | Directory creations and replacement consequences in the preview; all material actions and preconditions bound; confirmation command correct with `--cwd` | PD-6, PD-7; spec FR-007, FR-008, FR-019, AC-031 |
| PC-9 | No inference about why a lock exists; closing statement distinguishes newly verified and preserved baseline records | PD-7; spec FR-015.5, FR-019, AC-020 |
| PC-10 | Deterministic lock failure coverage, SIGKILL before and after publication, termination around the commit point; convergence apart from run-state leftovers; init/adopt contract verified; serialization qualified | §6; spec FR-013 (5), FR-015, NFR-3, AC-012, AC-013, AC-015 |
| PC-11 | SC-002 contradiction resolved (conflicts decided before the identifier); unregistered integration only at an earlier version | PD-6, §1.3, SC-002, SC-005; spec FR-008, FR-012, FR-017, FR-019, AC-006, AC-008, AC-016 |
| PC-12 | Scope, `2.0.0` identity, gate exit-status integrity, init and adoption contracts preserved | §5, §6.5 |

**The SC-002 contradiction (PC-11), explained.** Revision 1's step 4 edited a governing document that the update replaces, expecting the plan-differs refusal; but an edited governing document that the methodology also changed is a conflict (BR-3 rule 7), and the engine refuses conflicts first. The engine order is now fixed in the specification (FR-008): conflicts first, whatever identifier is given; only a conflict-free plan is compared with the identifier. SC-002 now invalidates the confirmation with a change that creates no conflict (a deleted replaceable file becomes `create`), and AC-008 lists which invalidating changes give which refusal.

Inputs read for revision 1 are unchanged (see the first paragraph of revision 1's text below in §0); for revision 2 additionally `apps/cli/src/run.ts` (how `--cwd` reaches the command), the `temporary-file-present` wording in `apps/cli/src/commands/validate-output.ts` and `product/project-validation.md`, and `packages/methodology/manifest.json` (the inventory). Product Methodology: none applies. Show-Runners: none exist. Data classification: none defined. Issues: none new; `Q-002` reused; `Q-003` unaffected; `Q-004` and `Q-005` lessons applied. Recorded test evidence: as inspected for revision 1 (1,522 `passed` rows, two stale `failed` rows for identities that no longer exist; `FLAKY.md` lessons apply to the fault and concurrency suites).

---

## 0. Planning Decisions

PD-1 to PD-7 are the items reserved for explicit Product Owner approval; PD-8 records interpretations, PD-9 shared-code changes, and §0.1 lists every guard change. Revision 1's inputs: the Story hub and `01-spec.md`; `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `tests/README.md`, `PRODUCT_METHODOLOGY.md`; the Fundamental files of the hub's tags and the Fundamental README; the v1 registries; the Story 006 plan; the code of `packages/core/src/initialization/`, `packages/core/src/validation/manifest.ts` and `temporary.ts`, `packages/agents/src/`, `packages/methodology/src/manifest.ts`, `packages/schemas/src/project.ts`, `apps/cli/src/` (command, parse, validate, adopt and their output modules), the Core, CLI, methodology and tools guards and the fixtures `fs-trace.mjs` and `test-cli.mjs`.

### PD-1 Accepted update locations, their inventory, and adapter admission (FR-021; PC-1, PC-2) — approval required

**Why.** Shape rules would accept any valid root-level file as a core location; the only thing that makes a location writable today is that the bundled manifest lists it, which is distribution integrity, not a decision that an update may write that location into users' projects.

1. **Location-set identity** (`@rdd-toolkit/methodology`, `src/update/locations.ts`): `updateLocationSetIdentity(entries)` = SHA-256 of `rdd-update-locations-v1\n` followed by `<path>\0<kind>\n` per bundled resource in code-unit path order. It covers every bundled resource (governing, template and skill) and excludes contents, sizes and the version: a content-only methodology version keeps the identity; any added, removed, renamed or re-kinded location changes it.
2. **Accepted digests at run time** (`src/update/accepted-locations.ts`, literal data like the rule sets): `ACCEPTED_UPDATE_LOCATION_SETS`, a frozen list of digests, no file name. Core refuses the run before any project resource path is examined unless the bundled identity is listed (`the bundled methodology cannot be used: its resource locations are not accepted for updates`). Tests supply fixture lists through the request seam `acceptedLocationSets`; the shipped CLI never passes it.
3. **Human-readable inventory (PC-1):** a **development-only** record `packages/methodology/update-location-record.json`, `{ "locationSets": [ { "identity": "<digest>", "locations": [ { "path": "…", "kind": "…" } ] } ] }`, append-only, beside the version ledger and, like it, **not packed** (`package.json` `files` is unchanged, so the existing packaged-install assertion already excludes it). It is data, not source, so no code guard about file names applies to it.
4. **Repository gate** (`tools/methodology/test/distributed-copy.test.ts`): the runtime list equals the record's identities in order; every record inventory recomputes to its identity, is sorted and has valid paths and kinds; the bundled location identity is accepted and its inventory equals the bundled `(path, kind)` listing. **Anchor** (new `accepted-update-locations.test.ts`): pins the list of accepted identities; changing it needs explicit PO approval.
5. **Showing changes for approval (PC-1):** a new **read-only** development command `node tools/methodology/dist/cli.js locations [--manifest <file>] [--record <file>]` prints the bundled inventory (`<path>  <kind>` rows), its identity and `accepted` or `not accepted`; when not accepted it lists, against the latest accepted inventory, `added <path> <kind>`, `removed <path> <kind>` and `kind-changed <path> <old> -> <new>`. Exit 0 accepted, 1 not accepted, 2 error. It writes nothing; no script, task or test runs it against the real repository (existing tools guard). **Approval procedure:** run `locations`, the PO reviews the inventory and the differences and approves; then, in one change, the record entry, the runtime digest and the anchor pin are added.
6. **Adapter admission (PC-2), two distinct origins:**
   - **Bundle pass-through:** a contributed file at the path of a bundled resource. It must have that resource's kind and its exact verified bytes; it is then admitted only through the accepted location set (items 1 to 4). Every `skill` an adapter contributes must be of this origin.
   - **Adapter-owned:** any other contributed file. It must first pass every global rule (valid logical path; not equal to or inside `knowledge/` or `.rdd/`, compared case-insensitively; no version-control segment, PD-2; no overlap with any other target location, bundled or contributed, BR-12), must not be of kind `skill`, and only then is the adapter's optional, pure `admits(path, kind)` consulted, which can only narrow. A source without `admits` contributes no admissible adapter-owned file (the run is refused as an unusable contribution).
   - **Claude Code's `admits`:** only the pointer `CLAUDE.md` as `template` (its existing declaration). Its skills are pass-throughs and need no adapter rule.
   - A contributed directory is admitted only as an ancestor of an admitted contributed file. Origins appear in the plan, the report and the identifier (PD-6, PD-7).
7. **Kept from FR-021:** a core location is a root-level file of kind `governing` or `template`; no `skill` is a core location; equal, case-only and ancestor/descendant overlaps across all target locations refuse the run.

**Initial inventory for approval of the proposed digest (PC-1).** Location set of the bundled methodology `2.0.0`, computed from `packages/methodology/manifest.json` during planning: identity **`13582c6c70682572ad0f20834a86bc3dd8f5c6f2acf5446b3b44c6b7327f2257`**. It authorizes exactly these 16 locations (path order); Implement recomputes the identity through the new function and the gate verifies the inventory:

| # | Path | Kind |
|---|---|---|
| 1 | `.claude/skills/rdd-fix/SKILL.md` | skill |
| 2 | `.claude/skills/rdd-implement/SKILL.md` | skill |
| 3 | `.claude/skills/rdd-plan/SKILL.md` | skill |
| 4 | `.claude/skills/rdd-reconcile-fix/SKILL.md` | skill |
| 5 | `.claude/skills/rdd-reconcile-methodology/SKILL.md` | skill |
| 6 | `.claude/skills/rdd-reconcile/SKILL.md` | skill |
| 7 | `.claude/skills/rdd-register-story/SKILL.md` | skill |
| 8 | `.claude/skills/rdd-register-version/SKILL.md` | skill |
| 9 | `.claude/skills/rdd-release-version/SKILL.md` | skill |
| 10 | `.claude/skills/rdd-sandbox/SKILL.md` | skill |
| 11 | `.claude/skills/rdd-specify/SKILL.md` | skill |
| 12 | `.claude/skills/rdd-tasks/SKILL.md` | skill |
| 13 | `AGENTS.md` | template |
| 14 | `DEVELOPMENT_METHODOLOGY.md` | governing |
| 15 | `PRODUCT_METHODOLOGY.md` | template |
| 16 | `TEST_METHODOLOGY.md` | governing |

Skills are written into a project only through a recorded integration's pass-through; the core writes only rows 13 to 16. Adapter-owned files are not in this inventory: today exactly one, `CLAUDE.md` (`template`, Claude Code), admitted by the adapter's rule under the global restrictions. There is no earlier accepted set, so no additions, removals or kind changes apply to this first approval.

**Recomputation (revision 2a, 2026-12-06).** The digest was recomputed from the 16 entries above, written out individually in a scratch script outside the repository (`rdd-update-locations-v1\n` followed by `<path>\0<kind>\n` per entry): the entries are already in code-unit path order, they equal the `(path, kind)` pairs of `packages/methodology/manifest.json` (version `2.0.0`) exactly, and both computations give `13582c6c70682572ad0f20834a86bc3dd8f5c6f2acf5446b3b44c6b7327f2257`. The manifest and ledger were only read (SHA-256 `c9134b15…e713` and `6c538ff4…10f9`). Implement recomputes the digest through `updateLocationSetIdentity`, and the gate (AC-032) checks it against the record.

**Residual exposure, stated and justified.** A mistakenly approved location set (bounded by FR-010 and BR-3 and by the user's confirmation of the previewed plan); adapter-owned files, admitted by reviewed Toolkit code, never skills, never past a global restriction; a tampered installation (outside NFR-3). Methodology `2.0.0`'s resources, manifest, ledger and resource-set identity `95b0d729…2d46` are unchanged; no methodology file name enters Core or the methodology package source.

### PD-2 Denied version-control names and the `.git` guard (FR-021 item 2) — approval required

Unchanged from revision 1. A location is refused if any segment equals, ignoring letter case: `.git`, `.gitattributes`, `.gitignore`, `.gitmodules`, `.hg`, `.hgignore`, `.hgsub`, `.hgsubstate`, `.hgtags`, `.svn`, `.bzr`, `.bzrignore`, `CVS`, `.cvsignore`, `RCS`, `SCCS`, `.jj`, `.pijul`, `.fslckout`, `.fossil-settings` (names starting with `_`, such as `_darcs`, `_FOSSIL_`, `_MTN`, are already refused as logical paths). Used only to refuse; never passed to the port. One declaration, `VERSION_CONTROL_NAMES` in `packages/core/src/update/admission.ts`, with an exact-declaration exception to the Core `.git` guard and a rule that it is referenced only there (G-1). It applies to bundled and adapter-owned locations alike, before `admits`.

### PD-3 Replacement: preparation, permission bits and ordering (FR-010, FR-011; PC-3, PC-4) — approval required

- **Atomic replacement (unchanged):** one port operation `replace(record, target)` that accepts only a temporary record of the same port, re-verifies its device and inode, requires a valid logical target and calls `rename` (G-2). The port drops the temporary record once `rename` succeeds.
- **Permission bits without a new capability (PC-3):**
  - New **read** operation `inspectMetadata(path)`: `lstat` without following links, returning type, size, permission bits (`mode & 0o7777`) and link count. No new import (it uses `lstat`), so the read guard is unchanged.
  - `writeTemporary(bytes, { mode })` gains an optional `mode`, passed as the third argument of the same exclusive `open(…, O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW, mode)`; the process's file-creation mask can only **remove** bits, so the new file can never be broader than the existing one. The port returns the bits actually received (`fstat` on the open handle, already used).
  - A replacement (and the manifest) is prepared with the permission bits the planning examination observed on the existing file; the received bits must **equal** them exactly.
  - **Not proposed:** `fchmod`/`chmod` to restore bits under a restrictive mask; it would be an additional filesystem capability (forbidden by the guard) and is not needed for the safety property. It could be proposed later to remove the refusal under unusual masks.
- **What is guaranteed, and when a failure happens (revision 2a).** Two different points of failure, with different guarantees:
  - **(P1) Before any project write.** The bits that can be known at planning are checked during the preparation phase (§1.5 phase 1), which ends before the first directory is created and before the first file is replaced or created. If a planned replacement's (or the manifest's) observed bits include a set-user-ID, set-group-ID or sticky bit, or a prepared temporary file received bits different from the observed ones (the file-creation mask removed one), the run fails with `its permissions cannot be preserved` **before any project file or directory is changed**; only run-state artifacts in `.rdd/` (temporaries, lock) exist, and they are removed or reported. This guarantee rests on the phase order, which the implementation must establish and AC-030 verifies with a recording port (no project-mutating operation before every temporary file is prepared and checked).
  - **(P2) Before a particular replacement.** Immediately before each replacement, the final target verification compares the file's current permission bits and link count with those observed at planning. If they changed during the run (someone ran `chmod` or added a hard link), **that** replacement does not happen and the run fails at that path with `the file changed after it was verified`; directories, creations and replacements that this run already made **stay** (no rollback, FR-013), and the report lists them. This is not a guarantee about the project as a whole.
  - **Gap, stated:** the final verification and the `rename` are two operations; a permission change between them is not detected (the non-compare-and-swap limitation, NFR-3).
- **Permission bits are not effective access.** The guarantee covers only the POSIX permission bits (`mode & 0o7777`): a replaced file gets exactly the bits the old file had at planning, never broader or different **bits**. It does **not** preserve:
  - **Ownership:** the new file belongs to the user running the update, and its group follows the system's rules for new files (on macOS, the parent directory's group). With the same bits, a different owner or group changes who can read or write: for example `0640` owned by `alice:staff`, replaced by `bob`, gives `bob` read-write access and `alice` at most group access.
  - **ACLs:** not read, not detected (Node has no ACL interface and none is added) and not carried over. Removing ACL entries can **narrow** access (an entry that granted access disappears) or **broaden** it (an entry that denied access disappears).
  - **Extended attributes and file flags:** not carried over; a flag that prevents replacement (for example an immutable flag) makes `rename` fail, which is a failure of type P2 at that path.
  - **Additional hard links:** other names keep the old content and their own metadata.

  So "never broader permissions" holds for the permission bits only. **Effective access** may differ in either direction because of ownership and ACLs; this is disclosed in every preview that has a replacement (PD-7), in `rdd update --help` and in Fundamental at Reconcile, and is not claimed as covered.
- **Ordering (PC-4):** every temporary file (each replacement, each creation and the new manifest) is prepared completely before the first project write (§1.5 phase 1). For each file and for the manifest, the last operations before the atomic step are, in order: the signal check, `checkParents` of the target and of the temporary file, `verifyTemporary`, then — for a replacement — the **final target verification** (`inspectMetadata`: a regular file with the planned permission bits and link count and the recorded size; `digest(path, size)`: the recorded SHA-256 and no byte beyond), and immediately the `replace` (for a creation, `publish`, which never replaces). The check and the replacement remain two operations: **not a compare-and-swap** (NFR-3).
- `EXDEV` (`.rdd/` on another volume) is a failure with the FR-013 guarantees.

### PD-4 Coordination: the lock, its transitions and its reporting (FR-015; PC-5, PC-6, PC-9) — approval required

- **Form:** one entry, `.rdd/update.lock` (`UPDATE_LOCK_NAME`). Its existence, of any type, **or an entry whose name differs only by letter case**, means a confirmed update must not start. Stable contract honored by every Toolkit version that supports `rdd update`. Not in the manifest, not in the identifier, not a resource. Content: fixed text naming its purpose and pointing to `rdd update --help`, no time, process, user or host data.
- **Acquisition transitions (PC-5).** Port operation `establishCoordination()`, plus `heldCoordination()` (the ownership record, or none) and `releaseCoordination(record)`:

| # | State | Entered when | Failure or interruption in this state | Ownership |
|---|---|---|---|---|
| A0 | none | start of step 10; a fresh `.rdd/` listing shows no exact or case-only lock name (otherwise: refusal `present`, nothing created) | signal before A1 → `interrupted`, nothing created | none |
| A1 | lock temporary written | exclusive `.rdd/init-<16 hex>.tmp` with the lock content, registered as pending the moment it exists | write fails → remove it (identity-checked) → refusal `unavailable (<code>)`; signal before A2 → remove it → `interrupted`; a removal failure is a reported leftover | the temporary file only |
| A2 | **published** | `link(temporary, .rdd/update.lock)` returns; the port records ownership (the temporary's device and inode) **before any further await** | `EEXIST` → not published → remove temporary → refusal `present`; any other error → the port `lstat`s the lock name: same device and inode → **published after all (A2, owned)**; otherwise not published → remove temporary → refusal `unavailable (<code>)` | **the lock**, from this moment |
| A3 | established | the temporary name is removed (identity-checked); no signal check between A2 and A3 | removal fails → the lock stays owned; the run ends before planning as `failed` (`the lock's temporary file could not be removed`), releases the lock and reports the temporary leftover | the lock |
| A3v | variant check | after A3, a fresh `.rdd/` listing | a case-only variant now exists beside the exact name (case-sensitive volume) → release own lock → refusal `present` naming the variant | the lock until released |
| A4 | released | `releaseCoordination`: `lstat` of the exact name; same device and inode → `unlink` | changed → left, reported; vanished → reported (someone removed it during the run); `unlink` error → left, reported with its code; a variant is never touched | none |

  A single `finally` around everything after A1 releases whatever `heldCoordination()` returns and removes this run's pending temporary files, on **every** ending: up to date or downgrade under exclusivity, an operational failure (which is then returned as a result carrying its run state, §3), conflicts, plan differs, failure, interruption and success. A published lock is therefore never lost track of, and an unowned lock (or variant) is never removed.
- **SIGKILL:** at A1 the lock temporary remains and there is no lock (a later confirmed run proceeds; `rdd validate` reports the temporary); at A2 lock and temporary remain; from A3 on the lock (and any prepared temporaries) remain. Nothing is removed automatically.
- **Refusal, not waiting:** `present` and `unavailable` end at once, exit 1, no retry, no removal.
- **Run-state reporting (PC-6):** every result after an attempt at A1 carries `runState`: the lock (`not-taken`, `released` or `left` with a reason) and leftover temporary files. Output says `Nothing was changed.` only when no methodology file, no manifest and no run-state artifact was changed or left; otherwise it says `No methodology file and no manifest was changed.` (or lists what changed) and lists what was left (PD-7).
- **Wording (PC-9):** messages say that the lock exists and what the user may do, never why it exists: it may belong to a running update, be left by one that was stopped or could not remove it, or have been created by hand.
- **Recovery (documented in the refusal and `rdd update --help`):** make sure no `rdd update` is running for this project on any machine or terminal that can reach it; remove `.rdd/update.lock` (and any case-only variant) yourself; run `rdd update` to review what remains, then confirm.
- **Serialization claim (PC-10):** among cooperating Toolkit versions honoring this lock; other programs are not serialized (spec FR-015, NFR-3). Init and adopt neither take nor honor it; their contract is verified explicitly (§6).

### PD-5 Temporary-file names and the validation wording (spec §11.3; PC-7) — approval required

- Update temporary files (including the lock temporary) keep `init-<16 hex>.tmp` in `.rdd/`, created by the same port operation, so `rdd validate` detects them unchanged.
- **Wording change (authorized by PC-7), in `apps/cli/src/commands/validate-output.ts` only:** message `the name of a temporary file of rdd init, rdd adopt or rdd update; it may be left over from an earlier run or belong to an operation running now`; hint `confirm that no rdd init, rdd adopt or rdd update is running in this project before deciding what to do with it`. Code `temporary-file-present`, severity `warning`, detection (name pattern, regular file, one `lstat`), ordering and every other validation behavior unchanged. The affected goldens in `validate-output.test.ts` (and any scenario or process golden carrying that line) are updated; spec AC-013 and AC-023 are amended.
- `rdd validate` does not report `.rdd/update.lock`.

### PD-6 The plan identifier and the engine order (FR-008; PC-8, PC-11) — approval required

- **Form:** 64 lowercase hexadecimal characters, SHA-256 of `rdd-update-plan-v1\n` plus a canonical serialization. `--confirm` must match `^[0-9a-f]{64}$` (usage error otherwise, before the project is read).
- **Content:** (1) SHA-256 of the exact source manifest bytes; (2) bundled version, resource-set identity, and per recorded integration (by id) each contributed file's path, kind, size, SHA-256 **and origin** (`bundle` or `adapter`); (3–5) entries in path order: path, origin, recorded record and role or `null`, target record and role or `null`, action, reason class (the structured reason the report shows) and, **for `replace`, the permission bits and whether the file has other hard links** (PC-8); (4) directories to create, in order, each with its parent's state (`exists` or `created-by-this-plan`) and the first planned file that needs it; (6) SHA-256 of the exact resulting manifest bytes (which include the running Toolkit's version).
- Everything the preview shows as an action, a precondition or a consequence is therefore bound; the lock notice and the confirmation hint are not (they describe run state and invocation, not the plan).
- **Engine order under exclusivity (PC-11):** plan → if any conflict: `refused` (report on stdout, refusal on stderr), the identifier is not compared → else if the identifier differs: `plan-differs` → else apply.

### PD-7 Report and message wording (FR-019; PC-6, PC-8, PC-9) — approval required

Strings tested verbatim; filesystem-derived values escaped with the existing `display`.

| Element | Text |
|---|---|
| Header | `Project root: <root>` then `Methodology: project <p>, bundled <b>` |
| Plan rows | `Plan:` then `  <path>  <kind>  <action>  <reason>`, columns padded; kind label: core `<kind>`; pass-through `<kind> (<id>)`; adapter-owned `<kind> (<id>, adapter file)` |
| Directory rows (PC-8) | `  <dir>/  directory  create  needed for <first file that needs it>`, in path order with the files |
| `replace` | `unmodified since it was recorded; the bundled file differs` or `unmodified; its role changes from <role> to <role>`, then `; permission bits <0644> are kept`, and, when it has other hard links, `; it has other hard links, which keep the old content` |
| `create` | `nothing exists at this path` |
| `current` | `already equal to the bundled file` |
| `keep` | `<differs from its record \| cannot be verified: <reason>>; the methodology file did not change, so its existing record is kept; nothing is claimed about the current file` |
| `leave` | `customized template: differs from its record and from the bundled file` / `not recorded and differs from the bundled file` / `not recorded and cannot be verified: <reason>` |
| `retire` | `no longer part of the methodology; management ends; not examined; no deletion is performed` |
| `conflict` | `modified: differs from its record and from the bundled file` / `its role changes from <role> to <role> and it <differs from its record and from the bundled file \| cannot be verified: <reason>>` / `must be replaced but cannot be verified: <reason>` |
| Unverifiable `<reason>` | `rdd adopt`'s existing `reasonText` |
| Counts | `Counts: <n> replace, <n> create, <n> current, <n> keep, <n> leave, <n> retire, <n> conflict, <n> directories to create` |
| Replacement consequences (when any `replace`) | `A replaced file becomes a new file with the same POSIX permission bits. Its owner becomes the user running the update, and ACLs, extended attributes and other hard links of the old file are not carried over, so who can actually access it may differ.` |
| Not managed block | `Not managed after the update:` then `  <path>  <action>` for every `leave` and `retire` |
| Lock notice (preview, and after the up-to-date message) | `Note: "<.rdd/update.lock or the variant found>" exists. A confirmed update will be refused while it exists; see "rdd update --help".` |
| Closing statement | `Only managed methodology files and the manifest are changed. Knowledge, Stories and registries are not migrated or read, and no file is deleted.` / `In the manifest, the records of replaced, created and current files describe bytes verified or written during the update; kept records are preserved from before and say nothing about the current files. The manifest does not certify the project, its current file contents or its readiness.` / `Run "rdd validate" to check the project's structure.` |
| Preview, no conflict | `Plan identifier: <id>` / one of: `To apply exactly this plan, run: rdd update --confirm <id>` (no `--cwd` given); `To apply exactly this plan, run: rdd update --cwd '<root>' --confirm <id>` (`--cwd` given; POSIX single quotes, `'` written as `'\''`); `To apply exactly this plan, run "rdd update --confirm <id>" with --cwd set to the project root shown above.` (`--cwd` given and the root contains a character `display` changes) / `Report only: nothing was changed.` |
| Confirmed, applied | the report, `Changed:` (created directories, replaced and created files), the closing statement, `Updated: methodology <p> to <b>: <n> replaced, <n> created, <n> current, <n> kept, <n> not managed.` |
| Up to date | `Already up to date with methodology <v>. Nothing was changed.` (plus the lock notice when the `.rdd/` listing shows one) |
| Conflicts (stderr) | `rdd: error: update refused because of <n> conflict(s)` / `  <path>: <reason>` / run-state lines |
| Plan differs | `rdd: error: the current update plan differs from the reviewed plan; run "rdd update" to review it again` / run-state lines |
| Lock present | `rdd: error: a confirmed update cannot start because "<name found>" exists` / `It may belong to an update that is running now, or remain from an earlier update or from someone else; the Toolkit cannot tell which.` / `If you are sure that no "rdd update" is running for this project, remove "<name found>" yourself, then run "rdd update" to review what remains.` / run-state lines |
| Lock unavailable | `rdd: error: exclusive access for the update cannot be established: ".rdd/update.lock" cannot be created (<code>)` / run-state lines |
| Run-state lines (every confirmed outcome) | none left: `Nothing was changed.` (or, after changes, nothing extra); something left: `No methodology file and no manifest was changed.` when that is true, then `Left in place:` and `  <path>  <reason>` rows (`the lock could not be released: <reason>`, `it was no longer present when the run ended`, the temporary-file reasons of `rdd init`) |
| Downgrade | `rdd: error: the project records methodology <p>, which is later than the bundled methodology <b>; an update never downgrades. Nothing was changed.` |
| Unregistered integration (earlier version only) | `rdd: error: the project records the integration "<id>", and this Toolkit has no adapter for it, so the update cannot proceed. Nothing was changed.` |
| Operational failure under exclusivity | the existing message, then the run-state lines |
| Failure / interruption | `rdd: error: cannot update "<path>": <reason>` or `rdd: error: update was interrupted` / `Changed before the failure:` or `Changed before the interruption:` list, or `No methodology file and no manifest was changed.` / `Left in place:` rows if any / `The project's methodology files may be a mix of versions until the update is completed. This run wrote no manifest.` (when something changed) / `Run "rdd update" again to review what remains.` |
| After the commit point | `rdd: warning: …` lines for leftovers: `rdd init`'s temporary-file warning and `rdd: warning: ".rdd/update.lock" could not be released: <reason>; remove it yourself once no update is running` |

New failure reasons: `the file changed after it was verified`, `the manifest changed after it was read`, `its permissions cannot be preserved`, `the lock's temporary file could not be removed`. `rdd update --help` describes the command, the confirmation, what is and is not changed, permission and ownership consequences, the lock and the recovery procedure, and the exit codes.

### PD-8 Interpretations (review requested)

- (a) Steps 3 to 9 repeated under exclusivity: now written into spec FR-003 step 10 (revision 3).
- (b) Listings: the root, `.rdd/` and each existing parent directory of a non-`retire` planned path, once each, plus the single `Q-002` refresh and the two fresh `.rdd/` listings of the lock transitions (A0, A3v). They never grow with Knowledge.
- (c) Directories created are the absent ancestors of `create` files; contributed directory lists serve admission only.
- (d) The up-to-date outcome reuses the `.rdd/` listing of step 3 for the lock notice; nothing else is inspected (spec FR-004).
- (e) FR-011 (b) compares the manifest's bytes (at most 1 MiB + 1 byte) with the bytes examined under exclusivity, and its permission bits with those planned.
- (f) Step 3 uses `examineProjectManifest` (root listing, `.rdd`, the manifest path), as `rdd validate` does.

### PD-9 Small changes to shared code (no behavior change to existing commands)

- `initialization/apply.ts`: export `checkParents`, `installFile`, `removePendingTemporaries`, `ApplyFault` and the reason table (no logic change).
- `initialization/project-file-system.ts`: additive `inspectMetadata`, the optional `mode` of `writeTemporary`, `replace`, the coordination operations; existing operations and their results unchanged, so existing tests pass unchanged.
- `validation/manifest.ts`: `examineProjectManifest` reused read-only.
- `IntegrationSource.admits?` (Core) and `AgentAdapter.admits?` (agents), optional; `agentIntegrationSources` passes it through; init, adopt and validate ignore it.
- `apps/cli/src/command.ts` and `run.ts`: an optional, additive `CommandContext.cwdGiven` (`true` when the user supplied `--cwd`), used only by the update's confirmation hint (PC-8).
- CLI wording reused, not changed: `reasonText`, `display`, `NOT_INITIALIZED_MESSAGE`, `leftoverWarnings`. The one wording change is PD-5's.

### 0.1 Guard changes requiring approval

| ID | Guard | Change | Kind |
|---|---|---|---|
| G-1 | Core `.git` literal rule | one exact-declaration exception for `VERSION_CONTROL_NAMES` in `src/update/admission.ts`; a new rule that the name is referenced only there | narrow exception |
| G-2 | Core port mutation rule | `rename` removed from the port's forbidden list and added to its allowed imports (`link`, `lstat`, `mkdir`, `open`, `readdir`, `rename`, `unlink`); exactly one `rename(` call, inside `replace`; `replace` called only from `src/update/apply.ts` | relaxation (the approved replacement capability) |
| G-3 | Core port use | `establishCoordination`, `heldCoordination`, `releaseCoordination` called only from `src/update/coordination.ts`; every `O_CREAT` still with `O_EXCL` (the `mode` argument adds nothing to the rule); no `chmod`, `fchmod` or other new primitive | new restriction |
| G-4 | Core update sources | exactly one update entry point (`updateProject`); `src/update/` reads no environment, standard input or clock and names no layout entry or `.md`; mutating port operations only in `update/apply.ts` and `update/coordination.ts` | new restriction |
| G-5 | Methodology package | `src/update/accepted-locations.ts` is literal data exporting one list; existing rules (no methodology file name, imports) unchanged | new restriction |
| G-6 | CLI | "exactly five commands" becomes exactly six (`update` added); the update files read no environment variable and never pass `methodology` or `acceptedLocationSets` | expected update + new restriction |
| G-7 | Tools | none: the `locations` command is covered by the existing "no script, task or test invokes the tools" guard | — |

No other prohibition is relaxed.

### Decisions within authority (recorded, no approval sought)

Module layout under `packages/core/src/update/`; a small pure version comparison; results as a discriminated union with structured reasons; test file names; the fixture CLI command `update-paused`.

---

## 1. Architecture & Domain Changes

### 1.1 Component responsibilities

| Package | Change |
|---|---|
| `@rdd-toolkit/methodology` | `src/update/locations.ts`, `src/update/accepted-locations.ts`, exported; development-only `update-location-record.json` (not packed). Resources, `manifest.json`, the ledger and `files` unchanged. |
| `@rdd-toolkit/methodology-tools` | the read-only `locations` command; the gate and anchor (PD-1). |
| `@rdd-toolkit/core` | `src/update/`; port additions (PD-3, PD-4); `IntegrationSource.admits?`; exports from `apply.ts`. Public: `updateProject` and the update types. |
| `@rdd-toolkit/agents` | `AgentAdapter.admits?`; Claude Code's `admits` (the pointer only); pass-through in `agentIntegrationSources`. |
| `@rdd-toolkit/cli` | `commands/update.ts`, `commands/update-output.ts`; registration; global help; `CommandContext.cwdGiven`; the PD-5 wording in `validate-output.ts`. |
| `@rdd-toolkit/schemas` | none. |

### 1.2 Core modules (`packages/core/src/update/`)

| File | Role | Filesystem access |
|---|---|---|
| `index.ts` | `updateProject(request)` | none directly |
| `engine.ts` | `runUpdate(request, fileSystem)`, the test seam; FR-003 steps; the `finally` that releases the lock and removes temporaries | through the port |
| `version.ts` | numeric version comparison | none |
| `admission.ts` | PD-1, PD-2, BR-12 | none |
| `examine.ts` | entry state S (parents, listings, case variants, `inspectMetadata`, size-first `digest` comparison) | read operations |
| `decide.ts` | `decide(R, T, S)`, BR-3 rules 0–10, pure and total | none |
| `plan.ts` | plan, directories, resulting manifest, identifier (PD-6) | none |
| `coordination.ts` | the PD-4 transitions over the port | coordination operations and `listNames` |
| `apply.ts` | the phases of §1.5 | read and mutating operations |
| `types.ts` | types | none |

### 1.3 The procedure (FR-003)

1. Usage (CLI). 2. Working directory. 3. `examineProjectManifest`. 4. Bundled version only. 5. Comparison: equal → `up-to-date` (lock notice from the step-3 listing); later → `downgrade-refused`. 6. Earlier only: each recorded integration needs a source among `integrationSources` → else `integration-unregistered`. 7. Verified read. 8. `resolveSources` for recorded integrations. 9. Admission (PD-1, PD-2). 10. Confirmed only: lock transitions A0–A3v; then steps 3 to 9 again. 11. Planning. 12. Preview → `previewed`; confirmed → conflicts `refused`; else identifier differs → `plan-differs`; else apply → `updated`, `failed` or `interrupted`. The lock and temporaries are released in the `finally` on every ending after A1.

### 1.4 Classification

As revision 1 (BR-3 ordered rules, size-first comparison, unverifiable reasons, totality by enumeration), with `inspectMetadata` providing permission bits and link count for entries that would be replaced.

### 1.5 Application phases (FR-009 to FR-014; PC-3, PC-4)

1. **Preparation:** for every `replace` (with the bits observed at planning, verified), every `create` (default bits, as `rdd init`) and the new manifest (with the manifest's observed bits, verified), write the complete temporary file in `.rdd/`. The signal is checked before each. Any failure or interruption here, including a permission refusal of type P1 (PD-3): temporaries removed or reported, no project file, directory or manifest changed.
2. **Directories**, parents first: signal check, `checkParents`, `makeDirectory` (`EEXIST` with a real directory accepted as `rdd init` does).
3. **Files in path order:** signal check; `checkParents` (target, temporary); `verifyTemporary`; for a replacement the final target verification (PD-3); then `replace`, or `publish` (never replaces) followed by removal of the temporary name.
4. **Rechecks:** each `current` entry (size and SHA-256); then the manifest's final verification (bytes as examined, permission bits as planned), `checkParents`, `verifyTemporary`, and immediately `replace` of the manifest: **the commit point**.
5. **Cleanup:** remaining temporaries and the lock (`finally`). After the commit point every problem is a warning on `updated`.

Before the commit point a failure or interruption returns `failed` or `interrupted` with what this run changed, the run state, and no manifest written. Nothing is rolled back; only this run's own temporaries and lock are ever removed. After a SIGKILL, prepared temporaries may remain (more than one); `rdd validate` reports each, and the documentation says so.

---

## 2. Database & Persistence Changes

No database. The project manifest (format 1, unchanged) is rewritten by a confirmed update, deterministically, with newly verified records (`replace`, `create`, `current`), preserved baseline records (`keep`) and no record for `leave` and `retire`; it keeps the existing manifest's permission bits. The lock and temporaries are transient run state. The development-only location record (PD-1) is repository data, not shipped.

## 3. API & Backend Changes

- **Core:** `updateProject(request)`. Request: `root`, `toolkitVersion`, `confirm?`, `integrationSources`, `signal?`, `methodology?`, `acceptedLocationSets?`. Result `status`: `not-initialized`; `up-to-date` (version, `lockObserved`); `downgrade-refused`; `integration-unregistered`; `previewed` (versions, entries with origins, directories, counts, consequences, identifier or `undefined`, `lockObserved`); `refused`; `plan-differs`; `exclusivity-refused` (`present` with the name found, or `unavailable` with a code); `operational-failure` (message; only after A1, so the run state can be reported); `updated`; `failed`; `interrupted`. Every status reached after A1 carries `runState` (lock: `not-taken` / `released` / `left` with reason; leftover temporaries). Operational failures before A1 throw `RddFailure("operational", …)` as today.
- **Port:** `inspectMetadata`, `writeTemporary(bytes, { mode })`, `replace`, `establishCoordination`, `heldCoordination`, `releaseCoordination`.
- **Agents:** `AgentAdapter.admits?`; `IntegrationSource.admits?`.
- **Methodology:** `updateLocationSetIdentity`, `ACCEPTED_UPDATE_LOCATION_SETS`. **Tools:** `locations`.
- **CLI framework:** optional `CommandContext.cwdGiven`.

## 4. User Interface Changes (terminal output contract)

`rdd update [--confirm <plan-id>]`, `rdd update --help`, `update` in the global help; outcomes, streams and exit codes per spec FR-019 with the PD-7 strings; the one validation wording change of PD-5. No prompt, no standard input.

---

## 5. Cross-Cutting Requirements

| Obligation | How it is satisfied |
|---|---|
| Local-first, no network, no child process | existing guards; process tests (tripwire `claude`, empty `PATH`, unread standard input) |
| Version-control independence | no `.git` access (trace), identical results with and without `.git`; PD-2 names only refuse (G-1) |
| Methodology authority and independence | no methodology file name in Core or in the methodology package source; inventory in development-only data; `2.0.0` resources, manifest, ledger and identity untouched; no methodology version introduced |
| Filesystem truth, knowledge integrity | only planned paths, the manifest and own run state written; no deletion; Knowledge never opened, listed or counted; `keep` asserts nothing about the current file |
| Write safety | strict write paths; preparation first; parents and final verification last before each atomic step; permission bits preserved or refusal; creation never replaces |
| Concurrency | PD-4 transitions; serialization among cooperating Toolkit versions; init and adopt contracts preserved and verified |
| Honest failure model | not a compare-and-swap; no durability across power loss; ownership, attributes, ACLs and hard links not preserved; leftovers always reported |
| Shared Core | all behavior in Core; the CLI parses, calls and formats |
| Distribution integrity | new methodology data ship in `dist`; the record is not packed (packaged-install test) |
| Privacy | no content, checksum or extra absolute path (except the `--cwd` confirmation hint, PC-8) |
| Gate exit-status integrity | §6.5 |
| Data | the manifest (rewritten); managed methodology files (replaced or created from verified bytes); the user's files at those paths (read for comparison only); `.rdd/` temporaries and lock. Classification: none defined |
| Registries | no new Issue; `Q-002` reused; `Q-004`, `Q-005` lessons applied |
| Product Methodology, Show-Runners | none apply |

Fundamental statements Reconcile must update (not changed now): `product/cli.md`, a new `product/methodology-updates.md`, `product/project-validation.md` (the `temporary-file-present` wording), the "not provided" statements in `product/project-initialization.md`, `product/project-adoption.md`, `product/agent-integrations.md` (`admits`), `technical/project-initialization.md` (port additions, G-1 to G-3), a technical description of `src/update/`, `technical/workspace-architecture.md`, `testing/test-infrastructure.md`, `methodology/distributed-methodology.md` (location identity, accepted list, record, `locations`, gate, anchor) and the Fundamental README. The roadmap question C-1/OQ-3 stays recorded.

---

## 6. Test Scenarios & Verification

### 6.1 Test Pyramid classification

**User-Facing Feature**: typecheck, unit, integration (in-process and child-process) and guard tests, and **5 deterministic scenarios** against the built `rdd` and, where a pause is needed, the test-only fixture CLI (`apps/cli/test/update-scenarios.test.ts`). The Offline / Cross-Cutting bucket is interruption, forced kill and recovery.

**Fixture rule (NFR-6).** No test names a methodology file or resource count of the real bundle. Earlier projects are synthesized from `listMethodologyResources` (a valid manifest recording `0.9.0` and synthetic older bytes; synthetic retired records). In-process suites use fixture methodologies with fixture accepted lists.

### 6.2 Scenarios

#### SC-001: An earlier project is previewed, updated and validated [Happy Path]
- **Target Surface:** built `rdd` in child processes, macOS, Node 24.22.2, isolated home.
- **Precondition:** a synthesized earlier project (`claude-code` recorded): governing documents at older bytes, unmodified, one with bits `0600` and one with a second hard link outside the project; one template recorded and customized; one template already equal to the bundled bytes; all but one skill recorded at older bytes, one bundled skill absent with its directory absent; two synthetic retired skill records with edited files; `CLAUDE.md` recorded and unmodified; a user's own skill, `.claude/commands/x.md`; Knowledge sentinels in `knowledge/fundamental/` and two version folders; `.git/` with a sentinel.
- **Steps:**
  1. From another directory, run `rdd update --cwd <project>`.
  2. From that directory, run the confirmation command printed in step 1 exactly.
  3. Run `rdd validate` in the project.
  4. Run `rdd update` and `rdd update --confirm <identifier from step 1>` in the project.
- **Expected Result (Pass/Fail Oracle):** step 1 exits 0 with the exact report: `replace` rows with their permission bits (`0600` kept) and the hard-link note, the directory row for the absent skill's folder (`needed for …`), `create` for the skill, `current` for the equal template, `leave` for the customized template, `retire` rows, `CLAUDE.md` labelled as an adapter file, the consequences statement, counts, closing statement, identifier and the `--cwd '<root>'` confirmation command; empty stderr; project snapshot unchanged. Step 2 exits 0 with `Changed:` and the `Updated:` line; replaced and created files equal the bundled bytes; the `0600` file still has `0600`; the outside hard link keeps the old bytes; the customized template, retired files, user's skill, `.claude/commands/`, Knowledge and `.git/` are byte-identical; the manifest has the bundled version and no `leave`/`retire` record; `.rdd/` holds only the manifest. Step 3 exits 0 with no error finding. Step 4 prints the up-to-date message twice, exit 0, no change.

#### SC-002: A conflict, a stale confirmation and their resolution [Edge Case]
- **Target Surface:** built `rdd`.
- **Precondition:** a synthesized earlier project (core only) where one recorded governing document is edited by the user and the others are unmodified older files.
- **Steps:**
  1. Run `rdd update`.
  2. Run `rdd update --confirm <a well-formed identifier that was never printed>`.
  3. Move the edited document aside (rename it in the same folder) and run `rdd update`.
  4. Delete another, unmodified recorded governing document, then run `rdd update --confirm <identifier from step 3>`.
  5. Write that document's original bytes back, then run `rdd update --confirm <identifier from step 3>` again.
- **Expected Result (Pass/Fail Oracle):** step 1 exits 1: stdout the report with the `conflict` row (`modified: …`) and no identifier; stderr `rdd: error: update refused because of 1 conflict(s)`, the conflict line, `Nothing was changed.`. Step 2 exits 1 with **the same conflict refusal** (stdout report, stderr refusal), not the plan-differs message, and an unchanged snapshot; no lock or temporary remains. Step 3 exits 0 with `create` for the moved-aside path. Step 4 exits 1 with the plan-differs message (no stdout) and `Nothing was changed.`; snapshot unchanged (the deleted file is not recreated). Step 5 exits 0 and applies (the identical state gives the identical identifier): every planned file equals the bundled bytes, the moved-aside path is created, the renamed copy is byte-identical.

#### SC-003: Interrupted, killed, recovered [Offline / Cross-Cutting]
- **Target Surface:** fixture CLI `update-paused` (the shipped command over the real engine with a pausing port: `lock-written`, `lock-published`, `file:<n>`, `before-manifest`, `after-manifest`; `RDD_FIXTURE_PAUSE`, `RDD_FIXTURE_HANDSHAKE`) and the built `rdd`.
- **Precondition:** a synthesized earlier project with `claude-code` recorded and at least four files to replace; its preview identifier; the uninterrupted result of the same fixture as the reference.
- **Steps:**
  1. Run `update-paused --confirm <id>` paused at `file:2`; send SIGINT. Then run `rdd update` and confirm its identifier.
  2. Restore the precondition. Run `update-paused --confirm <id>` paused at `file:2`; send SIGKILL.
  3. Run `rdd update`, then `rdd update --confirm <its id>`, then `rdd validate`.
  4. Remove `.rdd/update.lock` by hand; run `rdd update` and confirm its identifier.
- **Expected Result (Pass/Fail Oracle):** step 1: exit 130; stderr `rdd: error: update was interrupted`, `Changed before the interruption:` with exactly the replaced files, the mixed-version sentence, `This run wrote no manifest.`, rerun guidance, no `Left in place:` block; old manifest byte-identical; no lock, no temporary; the rerun shows those files `current` and ends with methodology files and manifest equal to the reference. Step 2: every file is all old or all new bytes; the old manifest stands; the lock and the prepared temporaries remain. Step 3: the preview exits 0 with the lock notice (no claim about why it exists); the confirmation exits 1 with the lock-present refusal and recovery text, the lock untouched; `rdd validate` lists each remaining temporary with the message naming `rdd update`. Step 4 exits 0 for both; the methodology files and manifest equal the reference; the run-state leftovers of step 2's temporaries are listed by `rdd validate` and by nothing else (they are not removed by the Toolkit).

#### SC-004: Concurrent confirmed updates, and init and adopt during an update [Edge Case]
- **Target Surface:** fixture CLI `update-paused` and the built `rdd`.
- **Precondition:** a synthesized earlier project and its identifier.
- **Steps:**
  1. Run `update-paused --confirm <id>` paused at `file:1`.
  2. While paused: run `rdd update --confirm <id>`, `rdd update`, `rdd init`, `rdd init --agent claude-code` and `rdd adopt --confirm`.
  3. Release the paused run.
  4. Run `rdd update --confirm <id>`.
- **Expected Result (Pass/Fail Oracle):** in step 2 the confirmed update exits 1 at once with the lock-present refusal and `Nothing was changed.`; the preview exits 0 with the lock notice; `init` and `adopt` report the project already initialized, exit as today, and write nothing (the trace preload's write log shows no write by them); the lock is untouched. Step 3 exits 0 and reports exactly the files it wrote. Step 4 prints the up-to-date message. Only the first run wrote project files.

#### SC-005: Refusals, opt-in and invalid input change nothing [Guard]
- **Target Surface:** built `rdd`, isolated home.
- **Precondition:** temporary directories: empty; no `.rdd`; invalid JSON manifest; initialized by `rdd init` (equal version) with one governing document deleted and one modified; a synthesized later-version project; synthesized projects recording an integration `other-agent` at an **earlier**, an **equal** and a **later** version; a synthesized earlier project; a synthesized earlier project with `.rdd/Update.lock` (a case-only variant).
- **Steps:**
  1. Run `rdd update` and `rdd update --confirm <well-formed id>` in each of the first eight directories.
  2. In the earlier project run `rdd init`, `rdd adopt`, `rdd adopt --confirm`, `rdd validate`, `rdd agents`, `rdd --help`, `rdd --version`, `rdd update --help`, then `rdd update extra`, `rdd update --force`, `rdd update --confirm`, `rdd update --confirm XYZ`, `rdd update --confirm <id> --confirm <id>`, `rdd update --cwd=`.
  3. In the variant-lock project run `rdd update`, then `rdd update --confirm <its id>`.
  4. Run `rdd update --help` and `rdd update` in an empty directory.
- **Expected Result (Pass/Fail Oracle):** not initialized: exit 1, the not-initialized message; invalid JSON: exit 1, init's invalid-manifest message; equal version: exit 0, up-to-date for both forms, nothing created or repaired; later version: exit 1, downgrade; `other-agent`: earlier → exit 1 unregistered-integration refusal; **equal → exit 0 up to date; later → exit 1 downgrade** (never the unregistered message). Step 2: the earlier project is byte-identical after every command; usage errors exit 2 before anything is read. Step 3: the preview prints the notice naming `.rdd/Update.lock`; the confirmation exits 1 with the lock-present refusal naming it; the variant still exists, nothing else changed (on the real volume and, in `update-concurrency.test.ts`, on a simulated case-sensitive port). Step 4: project, a sentinel beside it and the home directory unchanged (`Q-004` lesson). No step leaves a lock or a temporary file, except the hand-made variant.

### 6.3 Verification matrix (lower layers)

| Layer | Location | What it proves |
|---|---|---|
| Unit (methodology) | `packages/methodology/test/update-locations.test.ts` | identity determinism, order independence, sensitivity to path and kind, insensitivity to content, size and version; distinct prefix; frozen hexadecimal list |
| Guard (methodology) | `packages/methodology/test/boundary.test.ts` | G-5; existing rules unchanged |
| Gate, anchor, tool (tools) | `distributed-copy.test.ts`, `accepted-update-locations.test.ts`, new `locations.test.ts`, `packaged-install.test.ts` | AC-032: list equals record identities; each inventory recomputes; bundled set accepted with equal inventory; failure for a mismatched digest, a list/record difference and an unaccepted bundle; `locations` output and exit codes for the bundle and for a fixture with an added root file, a removed skill and a changed kind (exact `added`/`removed`/`kind-changed` lines), writing nothing; the record is not packed; `2.0.0` ledger and identity anchors unchanged |
| Unit (agents) | `claude-code.test.ts`, `contract-conformance.test.ts` | Claude Code's `admits` accepts only the pointer as template; refuses skills and every other path; pass-through in `agentIntegrationSources` |
| Unit (port) | `project-file-system.test.ts` | `inspectMetadata` (bits, links, no link followed); `writeTemporary` with `mode` (bits received never broader; reported exactly, under masks `022` and `077`); `replace` (atomic, foreign or changed record `ESTALE`, invalid path, directory target, link entry replaced unfollowed, record dropped); coordination transitions A0–A4 including the ambiguous publication error, each fault leaving exactly the documented state, ownership from publication |
| Unit (Core) | `update-decide.test.ts`, `update-version.test.ts`, `update-plan-id.test.ts` | AC-005, AC-026 enumeration; numeric precedence; identifier determinism and every PD-6 field, including origins, permission bits, hard links and directories |
| Integration (Core) | `update.test.ts` | AC-003, AC-004, AC-006 (conflict refusal with an earlier preview's identifier and with an arbitrary one), AC-008 (each invalidating change with its refusal kind; non-invalidating changes; revert restores the identifier), AC-010, AC-011, AC-016 (unregistered at earlier, equal and later versions; origins), AC-017, AC-018, AC-019, AC-025 (unaccepted location set; pass-through with other bytes or kind; unbundled skill admitted by a test adapter's rule; adapter-owned file refused by the global rules although `admits` returns true; every PD-2 name), AC-027 (both volume kinds), AC-031 (directories, consequences, bindings) |
| Integration (Core) | `update-access.test.ts` | AC-007, AC-009, AC-022: no mutating operation and no lock in a preview; nothing in `knowledge/`; the PD-8 (b) listings only; reads bounded to size + 1 |
| Integration (Core) | `update-permissions.test.ts` | AC-030: bits kept for `0644`, `0600`, `0444`, `0664` (permitting mask); **P1**: refusal during preparation under mask `022` for `0664` and for special bits, with a recording port showing no project-mutating operation (no directory, publication or replacement) before the refusal, no project file changed, temporaries removed; manifest bits kept; **P2**: bits changed or a hard link added to the second of several files after planning fail at that file while the first file stays replaced, reported in `Changed before the failure:`, no manifest written; the recording port shows the final verification immediately before each `replace`; no assertion about owner, group, ACLs or effective access beyond the disclosure text |
| Integration (Core) | `update-faults.test.ts` | AC-012, AC-014, AC-029: a fault at every mutating step (every preparation temporary, directory, replacement, creation, each lock transition and release, the manifest) and an interruption before every step, core-only and with an integration; convergence of methodology files and manifest asserted separately from the exact run-state leftovers of each case; different-bundle rerun; rechecks; post-commit interruption is success; `Nothing was changed.` never with leftovers |
| Integration (Core) | `update-concurrency.test.ts` | AC-015, AC-028: two updates (same and different fixture Toolkit versions and bundles) in every deterministic interleaving and 100 randomized pairs: at most one applies, the other refused at once; writer-counting oracle; planted locks (file, directory, link, any content) and case-only variants on the real and a simulated case-sensitive port refuse and stay; release only of the run's own lock on every ending; **init/adopt contract**: `initializeProject` (with and without an integration source) and `adoptProject` confirmed during a held lock at each step and around the manifest replacement, and in 100 randomized interleavings, return already initialized and write nothing (writer count 0) while the update's result is unaffected |
| Guard (Core) | `boundary.test.ts` | G-1 to G-4; every existing rule unchanged |
| In-process (CLI) | `update.test.ts`, `update-output.test.ts`, `validate-output.test.ts` | AC-001; the request (all registered sources, no seams); AC-020 goldens for every outcome including run-state lines and the lock wording; AC-031 confirmation hints (no `--cwd`, `--cwd` with a plain root, a root with `'`, a root with a control character); PD-5 golden of the new temporary-file wording (code and severity unchanged) |
| Child process (CLI) | `update-process.test.ts` | AC-002 opt-in; AC-007 preview trace; AC-009, AC-021 traces and environment independence; AC-013: SIGINT and SIGTERM at `file:<n>` and `before-manifest` (interrupted) and `after-manifest` (success); SIGKILL at `lock-written` (no lock; next confirmed run proceeds; temporary reported by `rdd validate`), `lock-published` (lock and temporary left; refusal; recovery), `file:<n>`, `before-manifest` (old manifest) and `after-manifest` (new manifest, lock left, next run up to date with the lock notice); the `--cwd` confirmation command executed from another directory applies (AC-031) |
| Guard (CLI) | `boundary.test.ts`, `registry`, `help` | G-6; global help |
| Installation | `install.test.ts` | the installed `rdd update` previews and applies on a synthesized earlier project |

Permission tests set the file-creation mask only in child processes they spawn (never in the test runner); tests that need a specific mask or permission behavior are skipped when running as root, as today. Existing tests stay unchanged except goldens listing commands and the PD-5 temporary-file goldens (AC-023).

### 6.4 Traceability

| Requirement | Verified by |
|---|---|
| FR-001, AC-001 | `update.test.ts`, help, registry, SC-005 |
| FR-002, AC-002, BR-1 | `update-process.test.ts`, SC-005 |
| FR-003, AC-003 | `update.test.ts`, SC-005 |
| FR-004, AC-004, BR-10 | `update-version.test.ts`, `update.test.ts`, SC-005 |
| FR-005, FR-006, AC-005, AC-006, BR-2, BR-3, BR-4, BR-6, BR-12 | `update-decide.test.ts`, `update.test.ts`, SC-001, SC-002 |
| FR-007, AC-007, AC-031 | `update-access.test.ts`, `update.test.ts`, `update-output.test.ts`, `update-process.test.ts`, SC-001, SC-004 |
| FR-008, AC-008, NFR-1 | `update-plan-id.test.ts`, `update.test.ts`, SC-002 |
| FR-009, FR-016, FR-018, AC-009, AC-017, BR-8, BR-9 | `update.test.ts`, `update-access.test.ts`, `update-process.test.ts`, SC-001 |
| FR-010, FR-011, BR-13, AC-030 | port tests, `update-permissions.test.ts`, `update-faults.test.ts`, SC-001 |
| FR-012, AC-010, AC-011, BR-5 | `update.test.ts`, SC-001 |
| FR-013, FR-014, AC-012, AC-014, AC-029, NFR-3 | `update-faults.test.ts`, SC-003 |
| FR-013, FR-014, FR-015, AC-013 | `update-process.test.ts`, SC-003 |
| FR-015, AC-015, AC-028 | `update-concurrency.test.ts`, port tests, SC-004, SC-005 |
| FR-017, AC-016 | `update.test.ts`, agents tests, SC-001, SC-005 |
| AC-018 | `update.test.ts` |
| BR-7, AC-019 | `update.test.ts` |
| FR-019, AC-020 | `update-output.test.ts`, SC-001 to SC-005 |
| FR-020, AC-021, NFR-4, NFR-8 | `update-process.test.ts`, guards, SC-005 |
| NFR-2, AC-022 | `update-access.test.ts` |
| NFR-5, NFR-7, AC-023 | guards, unchanged suites, `validate-output.test.ts`, methodology anchors |
| NFR-6, AC-024 | §6.5 |
| FR-021, AC-025, AC-032 | `update.test.ts`, methodology and tools tests, agents tests |
| BR-11, AC-026 | `update-decide.test.ts`, `update.test.ts` |
| AC-027 | `update.test.ts` |

### 6.5 Gates during `/rdd-implement`

Per Parent Slice: `npm run build`, `npm run typecheck`, `npm run lint`, then the slice's recorded tests through `npm test -- --workspace …` for the changed workspaces and their dependents; every existing initialization, adoption, validation and manifest-reading test passes unchanged (only the goldens of AC-023 change). Before a commit, the applicable Onion; before a push (only on the PO's authorization), `npm test`.

**Exit-status integrity (NFR-6, AC-024, PC-12):** each gate command is run as its own command, its own exit status captured and read with its output; no `&&` chain, pipeline or background task stands for several commands. **Final Story gate:** `npm run build`, `npm run typecheck`, `npm run lint` and the full recorded `npm test`, each passing on its own verified status, with revision, working-tree state, each status and the platform and its limits recorded in the Story execution record.

Fault, interleaving and randomized suites follow `tests/status/FLAKY.md`: port hooks instead of timing, explicit generous time limits for matrices, oracles counting actual writers. An Onion or full suite estimated over ten minutes is asked first. Two-strike circuit breaker per `TEST_METHODOLOGY.md` §4.

---

## 7. Delivery Boundaries (input for `/rdd-tasks`)

1. **Accepted update locations** (methodology, tools): identity, accepted list, development-only record with the `2.0.0` inventory, `locations` command, gate, anchor, guard. No user-visible change. Precedes 3.
2. **Port capabilities** (Core port, guards G-1 to G-3): `inspectMetadata`, `writeTemporary` mode, `replace`, coordination transitions, port tests. Precedes 3 and 4.
3. **Read-only planning** (Core, agents): `updateProject` through steps 1–9 and 11, admission with origins, examination, `decide`, plan and identifier, preview and refusal results, Claude Code's `admits`; decide, plan-id, update and access suites. Depends on 1, 2.
4. **Confirmed application** (Core): lock transitions in the engine, re-examination, engine order, phases, permission preservation, rechecks, commit, run-state reporting; permissions, faults and concurrency suites (including the init/adopt contract). Depends on 3.
5. **`rdd update` and the validation wording** (user-facing): command, output, help, `cwdGiven`, PD-5 wording and goldens, CLI guards, `update-paused`, process tests, SC-001 to SC-005, install. Depends on 3, 4.

Show-Runner review: none applies.

## 8. Potential Risks & Mitigations

| Risk | Mitigation |
|---|---|
| The replacement capability weakens the write guard | G-2: one `rename`, only from `update/apply.ts`, only with this port's temporary file; every other prohibition kept |
| A replaced file gets different permission bits | PD-3: bits requested from the observed ones and verified equal; refusal before any project write (P1) or before that replacement if they changed during the run (P2); AC-030 |
| Same bits, different effective access (owner, group, ACLs) | not preserved and not detected; disclosed in every preview with a replacement, in help and in Fundamental; never claimed as covered (PD-3) |
| Users with unusual masks or special bits cannot update | the refusal names the file and reason before anything changes; documented; a later `fchmod` proposal possible (not in scope) |
| Ownership, attributes, ACLs or hard links silently lost | disclosed in every preview with a replacement, per-file hard-link note, documented |
| Check-then-replace mistaken for a compare-and-swap | stated in spec, help-adjacent documentation and evidence; only defined checks are tested |
| A published lock lost track of | ownership recorded at publication inside the port; `heldCoordination` drives the `finally`; ambiguous publication errors resolved by identity; fault tests per transition |
| A stale, manual or variant lock blocks users | preview and up-to-date notices, exact recovery text; SC-003, SC-005; never removed automatically |
| Many temporaries after a SIGKILL (preparation first) | reported by `rdd validate` with the new wording; documented; they never block an update |
| Plan identifiers drift | canonical serialization of sorted structured data; determinism tests across directories and reordered listings |
| Location acceptance adds friction | only location or kind changes need approval; the `locations` command shows exactly what changed |
| `EXDEV` | failure with FR-013 guarantees; documented |
| Large suites slow or destabilize `npm test` | pure enumeration, bounded samples, port hooks, measured durations, `FLAKY.md` lessons |
| Verification limits | macOS with Node 24.22.2 only; no power-loss, hostile-writer, real case-sensitive volume or Windows evidence (NFR-8) |

**Sandbox: Skipped** (Product Owner decision, 2026-12-06; recorded in the hub). No interactive UI; the wording is fixed in PD-7 and tested verbatim.
