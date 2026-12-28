# Methodology Updates (`rdd update`)

Verified current behavior of `rdd update`: moving the methodology files of an initialized project to the methodology bundled with the installed Toolkit, only when the user confirms a reviewed plan. Source: `apps/cli/src/commands/update.ts`, `update-output.ts` and `packages/core/src/update/`; how it is built is in [technical/methodology-updates.md](../technical/methodology-updates.md). Established by Story `v1/007-methodology-updates`.

## What it is

`rdd update [--confirm <plan-id>]` operates on the working directory (global `--cwd`).

- **Opt-in.** A project's methodology files and the methodology version in its manifest change only through a confirmed `rdd update`. No other command, no installation or upgrade of the Toolkit, no change of the bundled methodology and no passage of time changes them. (What a user does to the files themselves is outside this rule, including a confirmed **Discard Changes** in Studio's [Working Tree Review](studio.md#working-tree-review-story-v2011), which restores or deletes exactly the files it names, methodology files among them.) The Toolkit version never decides whether an update applies.
- **Report by default.** Without `--confirm` the command prints a plan and is strictly read-only. `--confirm <plan-id>` applies exactly the plan that identifier names, and only that plan.
- **Whole set, one direction.** It moves a project from the methodology version its manifest records to the one bundled version. There is no target selection, no downgrade, no `--force`, `--yes`, `--agent`, `--to`, `--dry-run`, `--json` or quiet mode. It never prompts and never reads standard input.
- **Not repair, not migration.** Absent or modified files at equal versions are `rdd validate`'s report; Knowledge, Stories and registries are never migrated or read; an updated project is not certified. An update needs a valid manifest. The Toolkit has no baseline for a project without a manifest whose governing documents match nothing in the bundle, so that project, and any project without RDD, is prepared with the documented AI-assisted preparation (`docs/preparing-an-existing-project.md`), initialized with `rdd init --agent claude-code` and migrated with the migration Skill, whose real-agent acceptance is unfinished.

Usage errors (exit 2, `Run "rdd update --help" for usage.`), all detected before anything is read from or written to the project: an extra argument, an unknown or repeated option, an empty `--cwd`, `--confirm` without a value, and a `--confirm` value that is not 64 lowercase hexadecimal characters.

## Order of the run

Each step ends the run if it decides the outcome, and a later step's inspection is not performed for an outcome decided earlier.

1. Usage. 2. Working directory (the existing messages).
3. **Manifest inspection:** only `.rdd` and `.rdd/manifest.json` are examined. Not an initialized project is an operational failure with `rdd validate`'s message; any other problem (a link, a non-file, a case-only variant, unreadable, over 1 MiB, invalid UTF-8, schema or format-version rejection) is `existing project manifest ".rdd/manifest.json" is invalid: <reason>; nothing was changed`. The manifest's records are data only here.
4. **Bundled version discovery:** only the bundled methodology's version is read; a failure is `the bundled methodology cannot be used: <message>`.
5. **Version comparison** (numeric `MAJOR.MINOR.PATCH` precedence, so `2.10.0` is later than `2.9.0`; Toolkit and package versions are never consulted):
   - **Equal:** exit 0, `Already up to date with methodology <v>. Nothing was changed.` Only `.rdd`, the manifest and the bundled version were inspected: no bundled resource is verified, no adapter or contribution resolved, no project resource file examined, no coordination state created, and the outcome is identical with or without `--confirm` and whatever its value. If the `.rdd/` listing shows the coordination state, a notice follows.
   - **Project later than bundled:** exit 1, naming both versions, `an update never downgrades`. Same minimal inspection. Versions are ordered by number only.
   - **Project earlier:** an update is available; the run continues.
6. **Adapter registration:** every integration the manifest records must have a registered adapter. One without is an operational refusal (exit 1, nothing changed, naming the integration id; the Toolkit offers no way to drop a record). It applies only at an earlier version; at equal or later versions step 5 has already ended the run.
7. **Resource verification:** the bundled resources the update needs (every `governing` and `template` resource and what each recorded integration's adapter consumes) are read through Core's verified read.
8. **Contribution resolution** of each recorded integration's adapter, from the verified resources; an operational failure of an adapter propagates unchanged before anything is written.
9. **Admission** of every location the update would read or write, before any project resource path is examined (below). A violation is `the bundled methodology cannot be used: <reason>`.
10. **Exclusivity** (a confirmed run only): the run establishes its coordination state, then repeats steps 3 to 9 under it, so the applied plan never mixes inputs read before and after it. An up-to-date or downgrade finding under exclusivity releases it and gives that outcome. A preview never reaches this step.
11. **Planning:** the first examination of project resource files. 12. Preview, or confirmation check and application.

## Admission of resource locations

A location is **admitted** only if it passes every rule; both sources (the bundled methodology's resources and the recorded integrations' contributions) are checked, and **a manifest record is never a source of locations**. A refusal ends the run, in a preview too, with no project resource path examined.

1. A valid logical path.
2. Not equal to or inside `knowledge/`, not equal to or inside `.rdd/`, and no segment naming version-control data (compared ignoring letter case: `.git`, `.gitattributes`, `.gitignore`, `.gitmodules`, `.hg`, `.hgignore`, `.hgsub`, `.hgsubstate`, `.hgtags`, `.svn`, `.bzr`, `.bzrignore`, `CVS`, `.cvsignore`, `RCS`, `SCCS`, `.jj`, `.pijul`, `.fslckout`, `.fossil-settings`).
3. A core resource is a `governing` or `template` file at the project root; a `skill` is never a core resource.
4. No overlap with another location (equal, differing only by letter case, or ancestor and descendant).
5. **The bundled location set must be accepted.** The location-set identity (SHA-256 over every bundled path and kind, excluding contents, sizes and the version; see [distributed methodology](../methodology/distributed-methodology.md#accepted-update-locations)) must be in the Toolkit's literal accepted list. Adding, removing, renaming or re-kinding a bundled location therefore needs an explicit Product Owner approval of a new accepted set. Three sets are accepted; the bundled `3.0.0` uses the third (18 locations: fourteen Skills and the four root documents). No file name is in Core.
6. **A contributed file is either a bundle pass-through or an adapter-owned file.** A pass-through is at the path of a bundled resource with that resource's kind and exact verified bytes. A contributed `skill` is always of this origin: it is either at the bundled skill's own path, or, for an adapter that declares a skills location, at `<location>/<name>/<file>` with exactly the bytes of the one bundled skill of that name and file (Codex: `.agents/skills`); any other contributed `skill` refuses the run. Any other contribution is adapter-owned: it must pass rules 1 to 4 **before** the adapter's own layout rule is consulted, and must be admitted by that rule, which can only narrow. For Claude Code that is the `CLAUDE.md` pointer as a `template`. A contributed directory is admitted only as an ancestor of an admitted contributed file.

**Residual limits, stated:** a mistakenly approved location set, an adapter's own files (admitted by reviewed Toolkit code) and a tampered installation. Their damage is bounded by the rules below (a path is written only if absent or recorded and verified unmodified; an unrecorded existing file is compared and never replaced) and by the user's confirmation.

## The plan

Every run that reaches planning builds a complete plan from the actual filesystem, the manifest and the verified bundled methodology. It covers every admitted `governing` and `template` resource, every file each recorded integration's adapter contributes, and every recorded path in neither set. Each path has exactly one action, in code-unit path order:

| Action | Meaning |
|---|---|
| `replace` | a managed file whose bytes equal its record and differ from the target: replaced by the target bytes |
| `create` | nothing exists at the path (no case-only variant): created with the target bytes, recorded or not |
| `current` | the file already equals the target: no write; its record is newly verified |
| `keep` | the methodology file did not change (record equals target) but the file differs from its record or cannot be verified: left as is, the existing baseline record is retained, nothing is claimed about the current file |
| `leave` | stays as it is and is not managed after the update |
| `retire` | a recorded path the target does not contain: not examined, not touched, no deletion; management ends |
| `conflict` | the update cannot be applied safely at this path |

**Ordered decision rules** (the first match decides; they are total, so every combination of record, role, target and entry state has exactly one outcome). R is the recorded record and role, T the target, S the entry (*absent*, a *file*, or *unverifiable*: a link, a directory or other non-file, a case-only variant of the name, an unreadable entry or an unverifiable parent). A role is the owner (the core or an integration id) with the kind.

| # | Condition | Action |
|---|---|---|
| 0 | R exists and the path is not in the target | `retire` |
| 1 | S absent | `create` |
| 2 | S is a file equal to T | `current` (target role) |
| 3 | R exists, role differs, S equals R | `replace` (target role) |
| 4 | R exists, role differs, S equals neither or is unverifiable | `conflict` |
| 5 | R exists, same role, S equals R | `replace` |
| 6 | R exists, same role, T equals R, S differs from R or is unverifiable | `keep` |
| 7 | R exists, same role, T differs from R, S differs from both, kind `governing` or `skill` | `conflict` |
| 8 | same, kind `template` | `leave` |
| 9 | R exists, same role, T differs from R, S unverifiable | `conflict` |
| 10 | R absent (the path is in the target), S differs from T or is unverifiable | `leave` |

A managed file is *unmodified* if and only if it is a regular file whose size and SHA-256 equal its record and which holds no byte beyond the recorded size; no timestamp, permission or content interpretation is used. A file whose size differs from the relevant record or target is classified as different without being read; a file is never read beyond that size plus one byte. Templates are the user's after installation: a customized template is never a conflict and is never overwritten. Governing documents and skills belong to the methodology: a user edit that the methodology also changes is a conflict. A role change (owner or kind) never downgrades protection: a file equal to neither its record nor the target is a conflict in either direction. A recorded path that differs from a target path only by letter case is a different path. The Toolkit replaces whole files or leaves them; it never merges, diffs or interprets.

**Conflicts.** Exactly rules 4, 7 and 9. Any conflict makes the whole run refuse: a confirmed run with a conflict changes nothing, not even entries that could have been updated. A customized template, an unrecorded customized or unverifiable file, a `keep`, a `current` and a retired path are reported and never block.

## Preview

Without `--confirm` the command writes no file, directory or temporary file, creates, changes and removes no coordination state, never takes exclusivity and runs no process. Exit 0 without a conflict; with one, exit 1 and the refusal on stderr. A preview describes the state at that moment; it does not predict that writes will succeed or that no other update is running.

Output (stdout, plain text, no ANSI, project-relative `/` paths, directories ending in `/`, every filesystem-derived value escaped as `rdd validate` escapes it):

- `Project root: <root>`, then `Methodology: project <p>, bundled <b>`; a lock notice if one was observed.
- `Plan:` with one row per path `<path>  <kind>  <action>  <reason>` (columns padded; directories to create appear as `<dir>/  directory  create  needed for <file>`). The kind column is the kind, with the integration id for a contribution and `adapter file` for an adapter-owned file. A `replace` row names the permission bits that will be kept and whether the file has other hard links (which keep the old content).
- `Counts: <n> replace, <n> create, <n> current, <n> keep, <n> leave, <n> retire, <n> conflict, <n> directories to create`.
- When any file is replaced: `A replaced file becomes a new file with the same POSIX permission bits. Its owner becomes the user running the update, and ACLs, extended attributes and other hard links of the old file are not carried over, so who can actually access it may differ.`
- `Not managed after the update:` with each `leave` and `retire` path.
- The closing statement: only managed methodology files and the manifest are changed; Knowledge, Stories and registries are not migrated or read and no file is deleted; records of replaced, created and current files describe bytes verified or written during the update while kept records are preserved from before and say nothing about the current files; the manifest does not certify the project, its current file contents or its readiness; run `rdd validate` to check the structure.
- Without a conflict: `Plan identifier: <id>`, a confirmation command, and `Report only: nothing was changed.`. The command is `rdd update --confirm <id>`; when the preview was invoked with `--cwd` it is `rdd update --cwd '<root>' --confirm <id>` (POSIX single quotes, `'` written `'\''`), or, when the root contains a character the display escaping changes, `rdd update --confirm <id>` with an instruction to set `--cwd` to the root in the header.
- With a conflict: the report and closing statement on stdout, and on stderr `rdd: error: update refused because of <n> conflict(s)` followed by each conflict with its reason and `Nothing was changed.`. No identifier is printed.

## Confirmation: the plan identifier

The identifier is 64 lowercase hexadecimal characters: a SHA-256 of a canonical serialization, identical for identical state in any directory, on any machine and at any time (no timestamp, absolute path, random value or coordination state). It binds: the exact bytes of the manifest examined; the bundled version, its resource-set identity and each recorded integration's resolved contribution (paths, kinds, sizes, checksums and origins); for every planned path its record and role, target record and role, origin, action and reason class, and for `replace` its permission bits and whether it has other hard links; the planned directory operations with the state of their parents; and the exact resulting manifest (which includes the running Toolkit's version).

A confirmed run plans afresh under exclusivity and decides in this order: (1) if the plan has any conflict, the run is the **conflict refusal** (report on stdout, refusal on stderr, exit 1) whatever identifier was given, and the identifier is not compared; (2) otherwise, if the identifier differs, `rdd: error: the current update plan differs from the reviewed plan; run "rdd update" to review it again` (exit 1, nothing changed); (3) otherwise it applies.

Changes that **invalidate** a confirmation (give the plan-differs refusal unless they create a conflict): the manifest rewritten even only reformatted; a managed file edited, restored or deleted so that its action, reason class or precondition changes without making it a conflict; the permission bits or hard-link state of a file to be replaced; an entry or a case-only variant appearing or disappearing at a planned path; a parent becoming verifiable or unverifiable; a different bundled methodology, adapter contribution or Toolkit version; a previous run having completed part of the work. Changes that **do not** invalidate it: further edits to a `leave` or `keep` file in the same reason class; any change to a `retire` path; anything under `knowledge/` or outside the examined paths; unrelated non-colliding files added in a listed directory; timestamps; permissions of paths not replaced; coordination state. Reverting an invalidating change restores the identical identifier.

## What an update writes

Only: the planned `replace` and `create` files of the core resources and of the recorded integrations' contributions; the directories those creations need; `.rdd/manifest.json`; and, inside `.rdd/`, the temporary files and the coordination state of the run itself. It never creates, modifies, renames, replaces, deletes, repairs or reformats anything else: not Knowledge, Stories, registries or version folders, not the user's own skills, `.claude/commands/` or a `CLAUDE.md` of other content, not a `leave`, `keep` or `retire` path, not the `.rdd/` directory itself. The only removals are the temporary files and the coordination state that the same run created. Nothing in the user's project is ever deleted.

**Order and safety.**

- **Preparation first.** Every temporary file the run needs (each replacement, each creation and the new manifest) is written completely in `.rdd/` before the first project write. A failure or handled interruption during preparation changes no methodology file and no manifest.
- **Permission bits.** The temporary file of a replacement (and of the manifest) is created with the POSIX permission bits observed on the existing file during planning, and the bits it actually received must equal them. If the observed bits include set-user-ID, set-group-ID or sticky, or the process's file-creation mask removed a bit, the run fails during preparation with `its permissions cannot be preserved`, before any project file or directory is changed. If a file's bits or hard-link state changed after planning, the final verification before that replacement fails (`the file changed after it was verified`); changes this run already made stay. **Permission bits are not effective access:** ownership (the new file belongs to the user running the update), ACLs, extended attributes, file flags and other hard links are not preserved, so effective access may differ in either direction. This is disclosed in the preview and in `rdd update --help`, not claimed as covered.
- **Replacement.** A file is replaced only if, immediately before its replacement (after the parent checks and the check of its temporary file), it is still a regular file whose size and SHA-256 equal its record, with no byte beyond, and with the planned bits and hard-link state. The check and the replacement are two operations: the replacement is **not** a compare-and-swap, and a writer other than a confirmed update that changes the file between them is not detected. The replacement is atomic (one `rename`): a path holds either all its previous bytes or all its target bytes.
- **Creation** is exclusive and never replaces: an entry that appears at the path after planning is not replaced, even if its bytes equal the target's, and the run fails there.
- Before every directory creation, temporary-file creation, replacement, creation and removal the root and each parent are checked to be real directories (not links), as in `rdd init`.
- **Order:** preparation, then missing directories (parents first), then files in path order, then the manifest, last. The signal is checked before each directory, file and the manifest.
- **Rechecks and commit point.** Immediately before the manifest is committed, every `current` entry is rechecked against its target size and checksum and the manifest against the exact bytes examined under exclusivity; any difference fails the run before the commit and nothing is recorded (`keep`, `leave` and `retire` entries are not rechecked). **The commit point is the successful replacement of the manifest.** From it on the result is always success (exit 0), even if a signal arrives or a temporary file or the coordination state cannot be removed (a warning).

## The new manifest

Format version 1, deterministic text exactly as `rdd init` writes it. It records `methodologyVersion` = the bundled version, `toolkitVersion` = the Toolkit that ran the update (recorded only), the resources and, for each previously recorded integration, that integration's resources. Two kinds of record are kept apart:

- **Newly verified records** (`replace`, `create`, `current`): bundled kind, size and SHA-256, written because the run verified or wrote exactly those bytes, as rechecked before the commit.
- **Preserved baseline records** (`keep`): the existing record, retained unchanged because it equals the target's. It asserts what the Toolkit recorded earlier, not that the file matches; `rdd validate` still reports the discrepancy exactly as before (`resource-modified`, `resource-unusable`).

`leave` and `retire` paths are not recorded. A manifest written by an update records only integrations with a registered adapter. When every target resource is newly verified and no entry is `keep`, the manifest is byte-identical to the one `rdd init` (or `rdd init --agent`) writes for the same Toolkit version and bundle. The manifest never certifies current file contents or a consistent snapshot of the filesystem. A version bump with no file change is a valid update that rewrites only the manifest.

## Failure, interruption and recovery

After any ending before the commit point (an unmet check, a failed write, a permission or space error, a handled interruption, a crash, an uncatchable kill): no managed file is partial under its final name; every file that was replaced or created is entirely its target bytes and every other file is untouched; the manifest is the previous complete one; nothing is rolled back and nothing is deleted except the temporary files and coordination state the run created. **Convergence:** running `rdd update` again plans from the state found (files already at the target are `current`), and a confirmed run ends in the same final methodology files and manifest as an uninterrupted update, **only** if the rerun uses the same target bundle (same version, resource set and contributions), a Toolkit with compatible update behavior and no external change between the runs. A Toolkit upgrade to a different bundle between the runs is a new update from a mixed state: files already at the first target differ from their record and from the new target and are conflicts; nothing is overwritten, and the user moves such a file aside, after which it is created again. There are no backups and no journal.

Failure reasons are those of `rdd init` plus `the file changed after it was verified`, `the manifest changed after it was read`, `its permissions cannot be preserved` and `cannot be replaced (<code>)`. A failure to remove the temporary file the lock was made from is not one of these path reasons: it is its own error, `rdd: error: the lock's temporary file could not be removed (<code>)`.

Output of an ending before the commit point (stderr): `rdd: error: cannot update "<path>": <reason>` (exit 1) or `rdd: error: update was interrupted` (exit 130, or termination by SIGTERM after stderr has drained), then `Changed before the failure:` or `Changed before the interruption:` with the files really changed (or `No methodology file and no manifest was changed.`), `Left in place:` rows for any temporary file or coordination state that remains, `The project's methodology files may be a mix of versions until the update is completed. This run wrote no manifest.` when something changed, and `Run "rdd update" again to review what remains.`. `Nothing was changed.` appears only when no methodology file, no manifest and no run-state artifact was changed or left. An interrupted preview ends the same way with `Nothing was changed.`

**Not guaranteed:** durability across an operating-system crash or power loss; cleanup after an uncatchable kill (which leaves temporary files and the run's coordination state in place); any report from a killed process; protection against a hostile or racing writer that is not a confirmed update; protection against a change between a verification and the write that follows it; and an automatic way back to the earlier methodology version.

## Serialization of confirmed updates

At most one confirmed update of a project applies at a time **among cooperating Toolkit versions, that is every version that honors the same coordination state**, across working copies, Toolkit versions and bundled methodology versions. A program that does not honor it (another tool, a manual edit, a Toolkit without update support) is not serialized.

- **The coordination state** is the entry `.rdd/update.lock`, of any type, **or an entry whose name differs only by letter case** (on case-sensitive and case-insensitive volumes alike). Its location and meaning are a stable contract. It is not in the manifest, not in the plan identifier and not a methodology resource; its content is fixed text naming its purpose, with no time, process, user or host data.
- **Refusal, not waiting.** A confirmed run that finds it, or cannot tell whether another update is active, ends at once as an operational refusal (exit 1) that changes nothing: `a confirmed update cannot start because "<name found>" exists`, with the statement that it may belong to a running update or remain from an earlier one or from someone else and that the Toolkit cannot tell which, and the recovery below. If it cannot be created: `exclusive access for the update cannot be established: ".rdd/update.lock" cannot be created (<code>)`. It never waits, never displaces or takes over an active run, never uses age or process identity as proof of staleness, and never removes state it did not establish. No message says why the state exists.
- **Ownership** begins at the moment the state is published (a hard link of a complete temporary file, ownership recorded by device and inode), and every ending after publication (success, a refusal under exclusivity, an operational failure, conflicts, a plan that differs, a failure, an interruption) attempts its release, only if it is still the state this run established. A failure to release is reported on every outcome, as a warning on a successful run (`rdd: warning: ".rdd/update.lock" could not be released: <reason>; remove it yourself once no update is running`).
- **Preview is outside the mechanism:** it never creates, changes or removes the state; if one exists it says so (`Note: "<name>" exists. A confirmed update will be refused while it exists; see "rdd update --help".`), also after the up-to-date message.
- **Recovery is user-driven.** After an uncatchable kill, power loss, a crash or a failed release the state may remain. Make sure no `rdd update` is running for the project on any machine or terminal that can reach it, remove `.rdd/update.lock` (and any case-only variant) yourself, run `rdd update` to review what remains, then confirm. A kill before publication leaves no lock (only a temporary file). Leftover state never causes loss of a user file.
- **`rdd init` and `rdd adopt`.** A first initialization and an adoption neither take nor honor the mechanism: they never write once a valid manifest exists, and an update requires a valid manifest and replaces it atomically, so they cannot interleave writes with a confirmed update of the same project. **`rdd init --agent` in an already initialized project does take it** when it has something to create or record, and refuses while another run holds it (see [project-initialization.md](project-initialization.md)); a run with nothing to do and a dry run take no lock.
- **Temporary files** keep the name `init-<16 hex>.tmp` in `.rdd/`, so `rdd validate` reports a leftover as the `temporary-file-present` warning, whose message and hint name `rdd update` among the possible owners. `rdd validate` does not report `.rdd/update.lock`.

## Integrations

An update touches integrations only through the manifest's `integrations` records. For each recorded integration the target contribution is computed from the verified bundled methodology (for `claude-code`, the distributed skills and the `CLAUDE.md` pointer, which is a `template`; for `codex`, the distributed skills under `.agents/skills/`) and its files are planned like core files, in one plan when both are recorded; the plan, the report and the identifier distinguish bundle pass-throughs from adapter-owned files. An integration the manifest does not record is never installed: a project with `.claude/skills/` files but no `claude-code` record gains none. The user's other skills, `.claude/commands/` and a `CLAUDE.md` of other content are never read beyond the permitted listings and never modified. The update makes no claim that the agent loads the files; an environment-dependent case in which Claude Code did not load a project's instructions was observed and not explained (Issue `Q-003`, resolved by the Product Owner's acceptance, not by a found cause).

## What is examined

The manifest; `.rdd/` and its names (temporary-file, coordination-state and case-variant checks); each admitted planned path and each recorded path that is also an admitted planned path, itself and without following links; the files it must compare; and the non-recursive, names-only listings of the project root, `.rdd/` and each existing directory in which the plan creates or replaces a file (used only to find case-only variants, with the single extra listing of `Q-002`). Nothing inside `knowledge/` is opened, listed or counted, no version-control data is touched, and no path that is neither an admitted planned path nor `.rdd/` is examined; the work never grows with Knowledge or with the user's own skills. A recorded path that the target does not contain is `retire`: it is not examined, read, touched or deleted, and the report states that management ends and that no deletion is performed, without saying whether the file exists and without recommending removal. The manifest never widens what an update touches.

## Boundaries

In every form (help, usage error, up to date, preview, refusal, confirmed run) `rdd update` never runs a child process, never accesses the network, never reads standard input or any global or user configuration, never reads or writes `.git`, `.gitignore` or other version-control data (results are identical with and without them), and neither the command nor Core's update sources read an environment variable. It does not validate the project's structure or judge Stories, versions or registries. `--help`, usage errors, the up-to-date outcome and every preview leave the project and the home directory unchanged.

## Exit codes and streams

| Outcome | stdout | stderr | Exit |
|---|---|---|---|
| Up to date (preview or confirmed) | `Project root:` and the up-to-date message | — | 0 |
| Preview, no conflict | the report, the plan identifier, `Report only: nothing was changed.` | — | 0 |
| Preview or confirmed run with conflicts (whatever identifier is given) | the report | the conflict refusal, with run-state leftovers if any | 1 |
| Confirmed, plan differs from the reviewed one | — | the plan-differs message, run-state lines | 1 |
| Confirmed, exclusivity not established | — | the lock refusal, run-state lines | 1 |
| Confirmed, applied | the report, `Changed:`, the closing statement and `Updated: methodology <p> to <b>: <n> replaced, <n> created, <n> current, <n> kept, <n> not managed.` | `rdd: warning: …` only if a temporary file or the lock remains | 0 |
| Project's version later than the bundled one | — | the downgrade refusal | 1 |
| Recorded integration without a registered adapter, project's version earlier | — | the integration refusal | 1 |
| Not initialized, invalid manifest, unusable bundled methodology or contribution, inadmissible location | — | the messages of the order above | 1 |
| Failed before the commit point | — | `cannot update "<path>": <reason>` and the report of what remains | 1 |
| Interrupted before the commit point | — | `update was interrupted` and the report | 130 or termination by SIGTERM |
| Usage error | — | the CLI's usage message | 2 |

Output is deterministic for identical state, contains no file content or checksum of a user file, and carries the one absolute path in the `Project root:` header (and, for a preview invoked with `--cwd`, the confirmation command).

## Updating from an earlier version

An update always ends at the one bundled version, now `3.1.1` (below; the published Toolkit `3.0.0` bundles `3.0.0`, `3.1.0` bundles `3.1.0` and `3.1.1` bundles `3.1.1`), directly from any earlier recorded version. What each version changed is in [distributed-methodology.md](../methodology/distributed-methodology.md#what-is-distributed). The parts of the methodology that some features need arrive with the update: a project still on `2.0.0` or `2.1.0` has no record contracts (so no record layer in `rdd validate` and no recorded states in Studio), and one before `2.3.0` has no `rdd-rename-version` Skill, so Studio's Rename Version pencil reads "not installed" there; one before `3.1.0` has no Superstory rules or Skills, and its `DEVELOPMENT_METHODOLOGY.md` still holds the detailed steps that `3.1.0` keeps only in the Skills.

## The path to methodology `3.1.0` and `3.1.1`

The bundled methodology is `3.1.1`, with the 20 locations of `3.1.0` and ten changed files, and the counts below are the same for both. `3.1.0` has 20 resources: the 18 locations of `2.3.0` to `3.0.0` and the two Superstory Skills (location set approved on 2026-12-23). For the authenticated historical `2.0.0` project the preview counts `15 replace, 4 create, 2 current, 0 keep, 0 leave, 0 retire, 0 conflict, 4 directories to create`; for the captured `2.1.0` project, `15 replace, 3 create, 3 current, 0 keep, 0 leave, 0 retire, 0 conflict, 3 directories to create` (both projects are byte-exact fixtures in `tests/fixtures/historical/`). No Knowledge document is read, converted or rewritten.

**From `3.0.0`:** on a project made by `rdd init` of the published Toolkit `3.0.0`, a private build with the same rule text (Story `v3.1/005`, build 4, numbered `3.0.3`) replaced 13 files and created 2, and `rdd validate` then gave no error and no warning. That was before the compact core (Story `v3.1/008`): in the final `3.1.0`, 15 of the shared files differ from `3.0.0`, `TEST_METHODOLOGY.md` and `rdd-migrate` now among them, and the same two are new. Practice projects made with the published Toolkit `3.0.0` were updated to it on 2026-12-23 with the repository's build, one with Claude Code and one with Codex: every methodology file then equaled the distributed one. With an edited core the update refused and changed nothing; `rdd validate` gave the same record findings before and after; the records of an unfinished Story 000 stayed unchanged. A customized `AGENTS.md` keeps its §3 sentence on Story folders; the Superstory rules are complete in `DEVELOPMENT_METHODOLOGY.md`, so the old sentence is incomplete, not contradictory.

**A project with its own version of a command compares it itself.** In an adopted project a Skill that differs from the bundled one is not managed: the update leaves it and lists it under `Not managed after the update`. The update still replaces the core, whose detailed steps are now only in the distributed Skills, so an own version may lack steps that the project had before. The changelog and the public page on updating say so; the command prints no hint of its own. A project **without** commands gets the short core, which says how to add them (`rdd init --agent …`).

**A project with a customized `AGENTS.md` changes two passages itself,** because an update never overwrites a customized file: in §7, the testing sentences, which name the testing levels and the Commit Gate, and, when the project comes from a version before `2.4.0`, in §9 the Release Blocker settlement rule. Until it does, the old sentences contradict the updated documents. The testing rules themselves are stated completely in `TEST_METHODOLOGY.md`. A Story already in Implement when its project updates runs Full Tests when its last Parent Slice completes.

## Limitations

- The repository's tests run on macOS with Node 24.22.2; the Core and CLI suites were also run in Linux containers (see [test-infrastructure.md](../testing/test-infrastructure.md)). Through the installed package, the command was verified on macOS under Node 20.19.0, 22.12.0 and 24.22.2 and in Linux containers, for the candidates and with the limits stated in [distribution.md](distribution.md). On macOS a case-sensitive volume is simulated through a port, not exercised on a real one. Windows is not supported.
- Up to the published `3.1.0`, the last package candidate that passed every gate bundles methodology `2.2.0`. The file of `3.1.0` was checked with two accepted test failures ([distribution.md](distribution.md#the-published-package-310-2026-12-24)). The updates above rest on the repository's tests, on the update cases of the installed command matrix and, for `3.1.0`'s text, on a private build of Story `v3.1/005` and the practice projects of Story `v3.1/008`.
- The evidence for filesystem behavior is a trace of the Node `fs` API, not of the operating system. Network and environment non-use rest on static guards and behavior tests.
- Not verified, and not claimed: operating-system crashes and power loss, a hostile or racing writer that is not a confirmed update, and the effective access of a replaced file (owner, ACLs, extended attributes).
- Hard links are required for creation and for the coordination state; on a filesystem without them (for example FAT or exFAT) a creation fails with a reported reason and nothing partial.
- A methodology that the Product Owner numbers lower than an earlier one would be refused as a downgrade: versions are ordered only by number.
- Equal-version repair or synchronization does not exist.
