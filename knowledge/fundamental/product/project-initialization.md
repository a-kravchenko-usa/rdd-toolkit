# Project Initialization

Verified current behavior of `rdd init`, the project manifest it writes, and the guarantees it does and does not make. Source: `packages/core/src/initialization/`, `packages/schemas/src/project.ts`, `apps/cli/src/commands/init.ts` and `init-output.ts`. Architecture and test seams are in [technical/project-initialization.md](../technical/project-initialization.md); the CLI contract in [cli.md](cli.md); the agent integrations in [agent-integrations.md](agent-integrations.md); the methodology it installs in [distributed-methodology.md](../methodology/distributed-methodology.md).

## What the command does

`rdd init [--dry-run] [--agent <ids>]` turns the working directory (global `--cwd`, default the process working directory; it must already exist) into an RDD project. It takes no positional argument; `--agent <ids>` (a comma-separated list of integration ids: `claude-code`, `codex`) selects AI agent integrations to install, or, in a project that is already initialized, to add or complete (see [Integrations and `--agent`](#integrations-and---agent)). It never overwrites, renames, merges, deletes or repairs existing content, has no force mode, never prompts and never reads standard input.

It creates, when absent:
- **Resources:** every distributed methodology resource whose kind is `governing` or `template`, at its logical path, byte-for-byte as returned by Core's verified read. The set follows the manifest's kinds, not file names. In every bundled version so far, through `3.1.0`, it is `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md`, `PRODUCT_METHODOLOGY.md` and `TEST_METHODOLOGY.md` (the two templates keep their placeholder text; `PRODUCT_METHODOLOGY.md` has no trailing newline). Resources of kind `skill` are **not** installed by the core: they are agent-specific and are installed only through a selected agent integration (see [Integrations and `--agent`](#integrations-and---agent)).
- **Directories:** `knowledge/`, `knowledge/fundamental/`, `knowledge/ongoing/` and `.rdd/` (the list is `PROJECT_DIRECTORIES` in `@rdd-toolkit/schemas`). `knowledge/` is a planned entry in its own right. A created `knowledge/fundamental/` also gets an empty hidden file `.gitkeep` ([below](#the-first-version-of-a-new-empty-project)).
- **The first version**, in a new empty project only: `knowledge/ongoing/v1/` with its hub, both registries and a `stories/` that holds one empty hidden file, `.gitkeep` (see [below](#the-first-version-of-a-new-empty-project)).
- **The manifest:** `.rdd/manifest.json` (`PROJECT_MANIFEST_PATH`), written last.

It creates nothing else: no other version, no Story, no test or Sandbox file, no placeholder, no `.rdd/local.json`, and no `.gitignore`. It never reads, writes or detects `.git` or `.gitignore`, and runs no child process (with or without `--agent`: it never looks for, runs or needs the agent), network access or global configuration read.

## The first version of a new empty project

A run on a **new empty project** also registers version `v1` as `In Development`. In every other project `rdd init` registers nothing and the first version is created with `/rdd-register-version`. There is no flag or option for it, and the name is always `v1`.

**New and empty** means all of the following, on a project without a manifest, where *visible* is a name that does not begin with `.`:
- every visible name in the project root is one this run installs or creates (the visible entries of a selected integration count; `.git` and every other hidden entry are ignored generically, so no version control is detected);
- `knowledge/`, when present, holds no visible entry other than `fundamental/` and `ongoing/`;
- `knowledge/fundamental/`, when present, holds no visible entry;
- `knowledge/ongoing/`, when present, holds no visible entry other than `v1`.

A directory among these that cannot be examined or listed makes the project not new and empty. So an empty folder and a folder right after `git init` get `v1`; a clone that already holds a `README.md`, an existing codebase and a project prepared for migration do not.

**What is created.** `v1/v1.md` (`Status` `In Development`, `Base Version` `—`, `Created` the local calendar day, `Released` `—`, an empty `## Stories` table), `v1/ISSUES.md` and `v1/RELEASE-BLOCKERS.md` (each the contracted registry table with no rows) and the directory `v1/stories/` with one empty hidden file, `v1/stories/.gitkeep`: the initial-registration form that methodology `2.2.0` defined and `3.1.0`, the bundled version it is pinned to since Story `v3.1/004`, keeps unchanged. `knowledge/fundamental/`, the other folder that init leaves empty, gets the same empty `.gitkeep` (below). Git keeps no empty directory, so without these files a project committed right after `rdd init` and then cloned would lack both folders and `rdd validate` would report them missing (Issue `Q-030`, Product Owner decision of 2026-12-21). A `.gitkeep` is a technical placeholder, not a Story and not knowledge: it is ignored when a folder is examined, Studio draws nothing for it, and a folder that holds only it counts as empty. The six entries of the version join the ordinary plan, preview, write path and commit point. They are **the user's project knowledge**: the manifest does not record them, `rdd validate` reports no managed-file finding when they are edited or deleted, and `rdd update` does not plan them.

**What is already at `knowledge/ongoing/v1`** decides the rest. Hidden names inside it are ignored, except that a `.gitkeep` in `stories/` must be empty: one with content is not ours, and `v1` is then left as it is and nothing is registered. A version found complete without the file (one made by an earlier Toolkit) gets the file added by a rerun, and nothing else.

**The placeholder of `knowledge/fundamental/`.** The run adds an empty `knowledge/fundamental/.gitkeep` when it creates that folder (any project, new and empty or not) and, for a new empty project, also when the folder exists and is empty. It never adds one where the folder already holds anything of the user's. An ordinary `init` that finds the folder does not list it (the access bounds below are unchanged); only after an interrupted run of ours, which leaves `.rdd/` without a manifest, is an existing `knowledge/fundamental/` read, for its names alone and nothing inside it, to see whether it is empty, so that a rerun converges (accepted by the Product Owner on 2026-12-21 as the narrow reading of the access bound of `AC-016`). A `.gitkeep` that is not empty is the user's file, never taken for a placeholder: it is left as it is, and in `knowledge/fundamental/` or `stories/` it keeps the project from counting as new and empty. The placeholders are not recorded in the manifest. **Outstanding, not part of this behavior:** the text of the bundled methodology `3.0.0` for Story 000 (the Charter's classification of what is under `knowledge/fundamental/`) and the preparation procedure say nothing about this file, so it is an entry of that folder to a reader that lists hidden names; changing those instructions is deferred by the Product Owner (Issue `Q-076`), and Migration compatibility with the placeholders is therefore not claimed.

| Found | New and empty | Not new and empty |
|---|---|---|
| nothing, or an empty directory | `v1` is registered | nothing is registered |
| an empty `stories/`, alone or with `ISSUES.md`, or with both registries, each registry byte-identical to the one init writes, and no hub | the missing entries are created | **the run is refused**, for a preview and a real run, with nothing changed (below) |
| all four members as init writes them, the hub with any valid `Created` day | the run completes; the recorded day is kept | nothing is registered |
| anything else: other content, another member, members out of creation order, a link, a file, a case variant, anything unreadable | nothing is registered, nothing is added to it, and it is no reason to refuse | the same |

The second row is exactly what an `rdd init` stopped between its own steps can leave: directories are created first and files in path order, so the hub is the last of them. In a project that is still empty a rerun finishes it, on any later day. Once the user has added something of their own, the rerun refuses rather than write a hub into that project or publish a manifest over a half-written version; after the user moves or removes the folder, initialization proceeds as for any non-empty project.

**Authorship is never inferred.** A `v1` registered by hand can be byte-identical to what init writes, so nothing depends on who wrote a file: init only creates a name that does not exist, leaves what exists as it is, or refuses the run.

## Plan, classification and refusal

Every run first builds a complete plan from the actual filesystem and the verified bundled methodology. Each planned entry is exactly one of `create`, `unchanged` or `conflict`; entries are in code-unit path order, so parents precede children.

| Conflict reason | Message text |
|---|---|
| a file with different content (including an empty file) at a resource path | `a file with different content exists` |
| a symbolic link at a planned path, whatever it points to | `a symbolic link exists` |
| the wrong type (a directory at a file path, a non-directory at a directory path) | `a directory or other non-file exists where a file is planned` / `a file or other non-directory exists where a directory is planned` |
| a name differing only by letter case (on any volume, even when the exact name also exists) | `an entry differing only by letter case exists: "<name>"` |
| an entry that cannot be examined | `cannot be examined (<code>)` |
| a half-written first version at `knowledge/ongoing/v1/` in a project that is not new and empty | `it holds an incomplete initial version and the project is no longer empty; move or remove this folder, then run "rdd init" again` |

- A real directory at a planned directory path is `unchanged`, and its other contents are never read or touched. An identical file is `unchanged` and is never rewritten.
- A conflict at a directory is reported once; planned paths beneath it are omitted.
- Besides the planned paths, only what the [first-version decision](#the-first-version-of-a-new-empty-project) needs is examined: names and types in the root, `knowledge/`, `knowledge/fundamental/`, `knowledge/ongoing/`, `v1/` and `v1/stories/` (each when it exists, never recursively) and the bytes of the four files init would have written in `v1/` (the hidden `stories/.gitkeep` among them). The listings for case-only variants are one non-recursive listing of names in the project root, `knowledge/` and `.rdd/` (each only when it exists), and, with an integration, in each existing directory in which the integration plans an entry (for example `.claude/`, `.claude/skills/` and an existing skill folder), used to find case-only variants. The number of listings is bounded by the planned directories, never by what the user keeps in them. If the filesystem contradicts a listing (an entry appeared after it was made, as in a concurrent run), the directory is listed once more and the entry is classified by what it is.
- Any conflict refuses the whole run: nothing is created, not even non-conflicting entries. The user resolves the conflict (for example by moving a file) and runs again.

## Existing manifest

Before planning, `.rdd/manifest.json` is examined without following links:
- **Valid manifest:** the project is already initialized. Nothing else is examined or changed (the bundled methodology is not even read, and no integration is resolved), exit 0 without `--agent`, even if the recorded methodology version differs or managed files were since edited or deleted. The output says that `rdd init` does not update or verify an initialized project. **With `--agent` the selected integrations are added or completed instead**; see [Adding or completing an integration](#adding-or-completing-an-integration).
- **No manifest** (including a `.rdd` that is missing, a link or a file, or a case-only variant such as `.rdd/Manifest.json`, which is never read): the plan decides. A run interrupted before the manifest was written, or a manual copy of identical resources, is completed by running again and converges to the same result as a clean run (a first version's hub records the day it was created).
- **The manifest path exists but is invalid:** an operational failure `existing project manifest ".rdd/manifest.json" is invalid: <reason>; nothing was changed`, for a real run and a preview. Reasons: `it is not a regular file` (a directory or a link), `it cannot be read (<code>)`, `it cannot be examined (<code>)`, `it is larger than 1 MiB`, `it is not valid UTF-8 text`, or the parser's reason (not valid JSON, an unknown field, a wrong type, an unsupported format version, and so on).

## Preview

`--dry-run` builds the same plan, writes the plan to stdout and writes nothing (no file, directory or temporary file). It exits 0 when the real run would be accepted and 1, with the refusal on stderr, when it would be refused. A successful preview describes planning and conflict classification for the state at that moment. It does not predict that writes will succeed (a read-only root previews cleanly and the real run fails), and the real run always plans again.

## Output

**Attribution:** with `--agent`, every entry that an integration contributes ends with ` (<id>)` in the preview plan, the `Created:` and `Unchanged:` lists, the refusal's conflict lines and the created lists of a failure or an interruption (for example `.claude/skills/rdd-fix/SKILL.md (claude-code)`); core entries keep their form. The summaries name the selected ids, sorted: `Initialized with methodology <v> and integration claude-code: <n> created, <n> unchanged.` and `Dry run with integration claude-code: no changes were made (…)` (`integrations a, b` for several). Without `--agent` every output is exactly as described below.

A run that registers the first version prints one more line, directly before the summary line: `Version v1 is registered as In Development.`, or in a preview `Version v1 will be registered as In Development.` No other run prints it.

All output is plain text, deterministic for identical state, with project-relative `/` paths (a directory ends in `/`, except in a failure's `cannot create "<path>": <reason>` line, which prints the path without it). The canonical project root is the one absolute path printed, once, in the stdout header `Project root: <root>`, exactly as resolved; it is never written to any file, and failures after the root is resolved print relative paths only. Failures that resolve the root itself keep the working-directory messages of [cli.md](cli.md).

| Outcome | stdout | stderr | Exit |
|---|---|---|---|
| Initialized | `Project root:`, `Created:` list, `Unchanged:` list (each omitted when empty), `Initialized with methodology <v>: <n> created, <n> unchanged.` | warning lines only if a temporary file remains | 0 |
| Already initialized | `Project root:` and `Already initialized with methodology <v>. Nothing was changed: rdd init does not update or verify an initialized project.` | — | 0 |
| Preview | `Project root:`, `Plan:` with one line per entry (`create`, `unchanged` or `conflict` plus the reason), `Dry run: no changes were made (<n> to create, <n> unchanged, <n> conflicts).` (`1 conflict` for one) | the refusal, when there are conflicts | 0, or 1 with conflicts |
| Refused (real run) | — | `rdd: error: initialization refused because of <n> conflicts; nothing was changed` (`1 conflict` for one), then one `  <path>: <reason>` line per conflict | 1 |
| Failed while applying | — | `rdd: error: cannot create "<path>": <reason>`, `Created before the failure:` list (or `Nothing was created.`), a `Temporary files that could not be removed:` block if any, `No manifest was written by this run. Run "rdd init" again after resolving the cause.` | 1 |
| Interrupted before the commit point | — | `rdd: error: initialization was interrupted`, then the same list forms (heading `Created before the interruption:`) and `No manifest was written by this run. Run "rdd init" again to complete the initialization.` | 130 for SIGINT; termination by SIGTERM for SIGTERM |
| Other | — | `the bundled methodology cannot be used: <message>`, `the Toolkit version cannot be determined`, the invalid-manifest message above | 1 |

Usage errors (`rdd init extra`, an unknown or repeated option, an empty `--cwd`, an invalid `--agent` selection) exit 2 with the CLI's usage messages; an invalid selection is rejected before anything is read or written (see [agent-integrations.md](agent-integrations.md)). The failure reasons are `permission denied (EACCES)`, `no space left on device (ENOSPC)`, `disk quota exceeded (EDQUOT)`, `read-only file system (EROFS)`, `name too long (ENAMETOOLONG)`, `an entry appeared at this path after planning (EEXIST)`, `a parent directory changed after planning`, `the temporary file changed after it was written`, `the file was created, but its temporary file could not be removed`, and `cannot be created (<code>)` for any other error code.

## Applying the plan, and the commit point

Order: missing directories (parents first), then the files in path order (resources, integration files and, when registered, the four files of the first version), then the manifest.
- Each file is first written completely to a temporary file `.rdd/init-<16 hex>.tmp`, created exclusively, and then published by a hard link to its final name. The final name therefore never holds a partial file, and publication never replaces anything: if the name exists, the link fails and the run fails.
- Immediately before every directory creation, temporary-file creation, publication and removal, the root and each parent are checked to be real directories (not links). Directories are created one level at a time; a directory that appears at a planned path is accepted only if it is a real directory, and is then reported as unchanged. The two directories of a first version are the exception: if `v1/` or `v1/stories/` appears after the run found it absent, the run fails instead of writing into it.
- The temporary files a run created are removed in a `finally` step, only through that run's ownership records and only if each is still the file it created. A file that cannot be removed safely is left in place and reported; nothing else is ever deleted, and nothing created is rolled back.
- **The commit point is the successful link of the manifest.** Before it, a failure or a handled interruption ends the run with a report that *this run* wrote no manifest (a resource's temporary file that cannot be removed also stops the run). From it on, the result is always success with exit 0, even if a signal arrives or the manifest's temporary file cannot be removed (reported as a warning).
- Interruption is cooperative: the signal is checked before each directory, each file and each link up to the commit point, and never after it.
- No data is flushed to disk explicitly.

## Failure and concurrency model

Init protects an honest user working in a directory they control. It uses ordinary filesystem operations, has no transactions and no locks, and is not a defense against a hostile process that can already write to the project.

| Situation | Guaranteed | Not guaranteed |
|---|---|---|
| Ordinary interruption of one run (SIGINT, SIGTERM, a handled error, a failed write, a crash of the process) | No resource or manifest is partial under its final name; entries already created stay; no manifest unless every resource was installed or verified; a rerun converges | Durability across an operating-system crash or power loss (an incomplete file under a final name would then be reported as a differing-file conflict); cleanup of temporary files after an uncatchable kill (they are left, never deleted by init); any report from a killed process |
| Two runs on one directory at once | Neither overwrites or truncates what the other created; each ends in success or a reported failure and reports only entries it created; at most one run creates the manifest; a rerun converges. A run that plans after the other has published a byte-identical manifest (an `rdd init` after an `rdd adopt`, say) succeeds with that manifest reported as unchanged, never as created; the other run is then the only creator (verified by a deterministic test, Story `v1/006-project-validation`, `Q-005`) | Locking, a deterministic winner, or the same report from both runs |
| An entry appearing at a planned path after planning | It is not replaced; the run fails and names the path (an identical file that appears is still a collision) | That the earlier preview still describes the state |
| A parent replaced, or an installed or unchanged file edited, during or after the run | Planning does not follow links; each parent is re-checked immediately before each mutation; the manifest records the bytes init created or compared | Protection against a swap between that check and the write; detection of any later change to an installed or unchanged file; any statement about the project after the run ends |

**The first version and the manifest.** A run that registers `v1` publishes the manifest only after every entry of `v1` was created or verified, and a run that finds the half-written state in a project that is not new and empty publishes nothing. That holds within this model and is **not** guaranteed: when a user adds files while two `rdd init` runs overlap, so that one run stops qualifying before the other has created `v1/stories/`; when `rdd adopt --confirm` (which does not look inside `knowledge/ongoing/`) runs against an interrupted `rdd init`; for an entry of `v1` that someone edits or deletes after it was created or verified and before the manifest is linked; or against a hostile writer, a power loss or an operating-system crash.

The manifest records what init established; it is not a continuing guarantee, and later drift is reported by `rdd validate` (see [project-validation.md](project-validation.md)), which never repairs it. The Toolkit is not a security boundary against actors that can already write to the project.

## Project manifest, format version 1

`.rdd/manifest.json` is deterministic text: fixed key order, two-space indentation, sorted entries, a final LF, no timestamps, absolute paths, user, host, environment or random values. A reformatted manifest still parses.

```json
{
  "formatVersion": 1,
  "methodologyVersion": "3.0.0",
  "toolkitVersion": "3.0.0",
  "integrations": [],
  "resources": [
    { "path": "AGENTS.md", "kind": "template", "size": 16152, "sha256": "<64 lowercase hex>" }
  ]
}
```

| Field | Rule |
|---|---|
| `formatVersion` | Integer 1. A larger integer is refused as `unsupported format version <n>`; anything else that is not a positive integer is invalid |
| `methodologyVersion` | Strict `MAJOR.MINOR.PATCH`, the version of the bundled methodology installed |
| `toolkitVersion` | Semantic version (optional `-prerelease` and `+build`) of the CLI package that ran init. Recorded only; independent of the methodology version and never used to decide anything |
| `resources` | The core-installed resources: exactly `path`, `kind` (`governing`, `skill` or `template`), `size`, `sha256` of the installed bytes; sorted by path in code-unit order; `unchanged` resources are recorded like created ones |
| `integrations` | Selected integrations, each exactly `id` (lowercase kebab-case) and `resources` (same entry form), sorted by `id`. `[]` without `--agent`; with `--agent claude-code`, one record `claude-code` listing its skills (kind `skill`) and its `CLAUDE.md` (kind `template`) |

Validation is strict: unknown fields or wrong types are invalid; no path may be duplicated or differ only by case across `resources` and every integration's resources; no path may be `.rdd` or lie inside `.rdd/`. The parser and serializer are pure functions in `@rdd-toolkit/schemas` (`parseProjectManifest`, `serializeProjectManifest`), shared by every command that reads or writes the manifest.

## Integrations and `--agent`

Core's `initializeProject` accepts integrations in two forms: a data list (`integrations`: id, directories, files with kind and bytes) and a list of integration sources (`integrationSources`: an id and a pure function that computes the contribution from Core's verified read of the methodology). The shipped CLI uses sources only, built from the registered agent adapters (see [agent-integrations.md](agent-integrations.md)). Their entries enter the same plan, preview, classification, refusal, write path and manifest as the core resources, attributed to the integration's id (`integration` on a plan entry, `integrationPaths` on the written results, a record under `integrations` in the manifest), and the core `resources` entries do not change meaning or position.

- **Order:** usage errors (the `--agent` syntax), then the existing-manifest rule (an initialized project with a selected integration goes to the completion operation below; what follows in this list is for a project without a manifest), then the verified read of every distributed resource of every kind (only when a source is present, so damage to a skill matters only then), then the sources, then planning, preview, refusal or apply.
- **Safety:** every integration entry is subject to everything above: classification, whole-run refusal, exclusive creation, atomic publication, parent re-checks, ownership-checked cleanup, interruption, the commit point and the failure and concurrency model. A user's existing `.claude/`, `.claude/skills/`, `.agents/` or `.agents/skills/` is preserved (a real directory is `unchanged`; its other contents are never read or touched); an identical file is `unchanged`, recorded and not rewritten.
- **Programming errors**, thrown before anything is read or written: an invalid or duplicate id (across both lists), a reserved or invalid path, an unplanned parent, a collision with a core path, another integration's path or a case-only clash, a source that throws a failure of a category other than operational. An operational failure thrown by a source (for example a skill the adapter cannot install) propagates unchanged, before any write.
- `readProjectManifest(root)` (Core) reads and validates the project manifest only: `absent` or the parsed manifest, or the invalid-manifest failure above. It follows no link and writes nothing; `rdd agent` uses it.

## Adding or completing an integration

In a project with a valid manifest at the bundled methodology version, `rdd init --agent <ids>` brings each selected integration to its installed state. It is one operation for every registered integration: adding `codex` to a Claude Code project and adding `claude-code` to a Codex project are the same thing. The unit of decision is one contributed file of one selected integration, and **the manifest decides first**:

| The integration records the path? | On disk | Result |
|---|---|---|
| No | absent | created and recorded |
| No | present with exactly the expected bytes | left as it is and recorded |
| No | anything else (other bytes, a link, a non-file, a case-only variant) | conflict: the whole operation is refused, for every selected integration |
| Yes | present as recorded | unchanged |
| Yes | deleted, or no longer as recorded | **not repaired**: nothing is created, written or re-recorded, and the file is named as `missing` or `no longer as recorded` |

The operation is also refused, before anything is written, when the manifest's record for a selected integration disagrees with what its adapter contributes, when a path is recorded for the methodology or for another integration, when the project's methodology version is earlier than the bundled one (the message points to `rdd update`) or later, and when another run holds the project. It never changes the recorded methodology version, Knowledge, core resources or another integration's files or record, and registers no version. An integration that needs nothing is reported as such and nothing is written. `--dry-run` prints the plan (`create`, `record`, `unchanged`, `missing`, `changed`, `conflict`) and writes nothing.

It runs under the same exclusivity as a confirmed `rdd update` (`.rdd/update.lock`). **The replacement of the manifest is the commit point.** Before it, anything the run created is unrecorded and byte-identical, so after a failure or an interruption the same command records it and finishes; there is no journal and no rollback.

| Outcome | Message | Exit |
|---|---|---|
| Added or completed | the lists `Created:` and `Recorded (already present and identical):`, then `Completed integration <id>: <n> files created, <n> recorded.` (with `, <n> not repaired` when any) | 0 |
| Nothing needed | `Already initialized with methodology <v> and integration <id>. Nothing was changed.` | 0 |
| A recorded file is missing or changed | it is listed under `Not repaired:`, with ``rdd init does not repair a recorded file. "rdd validate" reports the project's state.`` | 0 |
| Preview | `Dry run with integration <id>: no changes were made (<n> to create, <n> to record, <n> unchanged, <n> not repaired, <n> conflicts).` | 0, or 1 when the run would be refused |
| Conflicts | `the integration cannot be completed because of <n> conflicts; nothing was changed`, then one line per conflict | 1 |
| Earlier methodology recorded | `the project records methodology <a> and this Toolkit bundles <b>; run "rdd update" first, then add the integration. Nothing was changed.` | 1 |
| Later methodology recorded | `the project records methodology <a>, which is newer than the <b> this Toolkit bundles; use a Toolkit that bundles it. Nothing was changed.` | 1 |
| Another run holds the project | `another run holds the project (".rdd/update.lock" exists); nothing was changed. If no "rdd update" or "rdd init" is running, remove that file and try again.` | 1 |
| Failed or interrupted before the commit point | what was created, then that the project manifest was not changed by this run and that the same command finishes the work | 1, or 130 (termination by SIGTERM for SIGTERM) |

## Limitations

- **The first version has one name and one form.** There is no option to choose another name or to decline it, a project initialized earlier does not receive one, and the form is written only while the bundled methodology is `3.1.0` (the form is the one methodology `2.2.0` defined, unchanged since; reviewed for `3.1.0` at its freeze, where Superstories add nothing to a new version; the Core text pins the bundled version, so approving another bundled version fails a test until the form has been reviewed for it). With `--agent`, a new project also receives the `rdd-rename-version` Skill and, in the development state's `3.1.0`, the two Superstory Skills (16 Skills in all) among the integration's resources.
- The first-version behavior was verified by automated tests and process-level runs of the repository build. Through an installed package, `rdd init` in an empty folder was run in Linux containers only for a development package built before the `.gitkeep` placeholders were added; no run of the placeholders from an installed package is recorded.
- **Hard links are required.** On a filesystem without them (for example FAT or exFAT) the publication fails with a reported reason and nothing partial; there is deliberately no non-exclusive fallback (Product Owner decision).
- Verified on macOS with Node.js 24.22.2, and, for the repository's Core and command-line suites, on Debian 12 (arm64 container, Node.js 22.12.0). The case-only-variant rule was also verified by hand on a case-sensitive APFS volume. Through installed packages, the commands were also verified on macOS and in Linux containers under Node.js 20.19.0, 22.12.0 and 24.22.2 (see [distribution.md](distribution.md)). Linux is supported as Beta; Windows is not supported.
- Repairing a recorded integration file is not provided; methodology updates exist only as the confirmed, plan-bound `rdd update` (see [methodology-updates.md](methodology-updates.md)), and `rdd validate` reports the structural state of an initialized project (see [project-validation.md](project-validation.md)); a user's existing `CLAUDE.md` with other content refuses `--agent claude-code` and must be moved by the user. An existing project whose files differ from the bundle cannot use `rdd init` (any different file refuses the whole run); it is attached with `rdd adopt` (see [project-adoption.md](project-adoption.md)).
- No guarantee beyond the model above (operating-system crashes, uncatchable kills, a hostile or racing writer).
