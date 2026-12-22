# Project Adoption

Verified current behavior of `rdd adopt`, the command that attaches the Toolkit to an existing RDD project by establishing its project manifest, and the guarantees it does and does not make. Source: `packages/core/src/initialization/adoption.ts`, `adoption-inspection.ts`, `adoption-types.ts`, `apps/cli/src/commands/adopt.ts` and `adopt-output.ts`. It reuses the manifest, the existing-manifest examination, the classification rules and the write path of [project-initialization.md](project-initialization.md), the integration selection of [agent-integrations.md](agent-integrations.md) and the CLI contract of [cli.md](cli.md); the construction is in [technical/project-initialization.md](../technical/project-initialization.md).

## What the command does

`rdd adopt [--confirm] [--agent <ids>]` inspects the working directory (global `--cwd`, default the process working directory; it must already exist) as an existing RDD project and, with `--confirm`, writes its project manifest. It takes no positional argument, never prompts and never reads standard input. There is no `--dry-run`, `--force` or confirmation token.

- **Without `--confirm` it reports.** It writes nothing (no file, directory or temporary file) and runs no process. It exits 0 when no blocking finding exists in the state inspected at that moment, which establishes adoption **eligibility**, and 1 when one exists. Exit 0 is not a guarantee that a confirmed run succeeds: a permission failure, a read-only volume or a later filesystem change can still prevent it, and a report cannot detect a failing write.
- **With `--confirm` it inspects again** (every run inspects the actual filesystem afresh; nothing is cached) and, if no blocking finding exists, writes the manifest. With a blocking finding it writes nothing, not even `.rdd/`, and exits 1.
- **`--agent <ids>`** has the syntax, validation and usage errors of `rdd init --agent` (see [agent-integrations.md](agent-integrations.md)): the selection is explicit, never detected, and an invalid selection is a usage error (exit 2) before anything is read, written or run. Without `--agent` no integration is examined or recorded.

## What is inspected

Exactly: every distributed methodology resource of kind `governing` or `template` (the set follows the bundled manifest's kinds, never a list of names); for each selected integration, the files its adapter contributes; the existence and type of `knowledge/`, `knowledge/fundamental/` and `knowledge/ongoing/`; and `.rdd/` and `.rdd/manifest.json`. The paths are walked in code-unit order, parents first.

Permitted filesystem operations: examining an inspected path itself without following links; reading an inspected file as below; and the non-recursive, names-only listings of `rdd init`, used only to find case-only variants, of the project root, `knowledge/` and `.rdd/` (each when it exists) and of each existing directory in which a selected integration plans a file, with one extra listing when the filesystem contradicts a listing. The names are used only for that comparison. **Prohibited:** opening, reading, listing, traversing or counting anything inside `knowledge/fundamental/` or `knowledge/ongoing/`, any Knowledge document, or any path that is not inspected. The number of inspected paths and operations is bounded and does not grow with the project or with the content of `knowledge/`; the time and memory of a permitted listing may grow with its number of entries.

If an inspected directory's parent is absent, its entries are absent without any filesystem operation; if the parent cannot be verified (a link, a non-directory, a case-only variant, unexaminable), its entries are unverifiable with the reason `parent` and are not examined.

## Classification

| File state | Meaning |
|---|---|
| `identical` | a regular file whose bytes equal the bundled resource's |
| `customized` | a regular file whose bytes differ, including an empty one. A file whose size differs from the bundled size is customized **without being read**; an equal-size file is read, never beyond the bundled size |
| `absent` | nothing exists at the path and no case-only variant |
| `unverifiable` | with a reason: a symbolic link (never followed), a directory or other non-file, a name differing only by letter case (on any volume, even when the exact name also exists), an entry that cannot be examined or read, or an unverifiable parent |

The three knowledge directories are `present` (a real directory), `absent` or `unverifiable`; they are reported only and never created. Each reported entry shows its path, its kind (`governing`, `template`, `skill`, `directory`, `manifest`) and its state, so a customized template (expected: templates are the user's to edit) is told apart from a customized governing document or skill (it differs from the distributed methodology). Core returns structured reasons; the CLI words them (`a symbolic link (not followed)`, `a directory or other non-file` or `a file or other non-directory`, `an entry differing only by letter case exists: "<name>"`, `cannot be examined (<code>)`, `cannot be read (<code>)`, `its parent "<dir>/" is not a verifiable directory`). Nothing about a non-identical file is retained but its path, kind, state and reason: no size, checksum or bytes, and none of it is printed or persisted.

## Recognition and blocking findings

Adoption is refused, and nothing is written, only for these findings, all reported together in this order and determined from the inspection before any manifest is constructed:

1. **The manifest path cannot be used.** An invalid existing manifest ends the run at once with `rdd init`'s message (`existing project manifest ".rdd/manifest.json" is invalid: <reason>; nothing was changed`), without examining anything else. The other `.rdd` conflicts (`.rdd` a link or a non-directory, a case-only variant such as `.RDD` or `.rdd/Manifest.json`, an entry that cannot be examined, or a manifest that appeared after the examination, reported with init's text `an entry appeared at this path after planning (EEXIST)`) are collected with item 2 under `the project manifest cannot be created safely:`.
2. **The methodology is not recognized (the only content rule).** Recognition requires at least one `governing` resource that is byte-identical to the bundle, whatever else is customized or missing. With every `governing` resource absent the message says that no RDD methodology was found and that a new project is started with `rdd init`; otherwise it says that no governing document matches the bundled methodology `<version>`, so the methodology the project follows cannot be established, and lists each governing resource with its state. A project on an earlier methodology is not refused as such: it is refused only when no governing document matches, and otherwise adopted partially with nothing migrated.

No other finding blocks adoption. Everything else (customized, absent or unverifiable files, absent or unverifiable knowledge directories, integration files in any state) is reported, not managed and never changes the exit code. A valid existing manifest is not a finding: see below.

## The manifest

Written in format version 1, deterministic and byte-for-byte the serialization of `rdd init`. It records: `methodologyVersion` (the bundled version); `toolkitVersion` (as `rdd init` records it); `resources` (the core resources classified identical, with the bundled kind, size and SHA-256); and `integrations` (for each selected id, sorted by id, a record whose `resources` are that integration's identical files, each with its kind; an explicitly selected integration none of whose files is identical is still recorded, with empty `resources`, and the report says so; `[]` without `--agent`). Customized, absent and unverifiable entries are not recorded, and nothing is recorded about them. The manifest holds no timestamp, absolute path, user, host, environment value, or marker that tells adoption from initialization.

When every inspected core resource (and, with `--agent`, every file of the selected integrations) is identical, the manifest is byte-identical to the one `rdd init` (respectively `rdd init --agent`) writes for the same Toolkit version.

**What the manifest means.** Every record is a statement of fact about bytes compared at adoption. `methodologyVersion` identifies the bundled methodology against which the recorded resources were verified; it does not certify the version, completeness, consistency or readiness of the project. An unlisted resource is **unmanaged, not necessarily absent**: it may exist customized, exist but be unverifiable, or be missing, so validation and updates must not infer its state from the manifest and may independently inspect and classify it; `rdd validate` does so (see [project-validation.md](project-validation.md)). Recording an integration reflects the user's explicit selection and is independent of the verified resources; it satisfies only the integration-registration prerequisite of `rdd agent` and guarantees nothing about the executable, login, instruction loading, Skills or a successful session.

## What adoption writes, and never does

Its entire effect is `.rdd/` (when absent) and `.rdd/manifest.json`, through the write path of `rdd init` (the shared Core `apply`): a complete temporary file `.rdd/init-<16 hex>.tmp`, published by a hard link that never replaces anything; parent re-checks before every mutation; ownership-checked cleanup; the manifest's publication is the commit point; cooperative interruption before it and never after it; the failure and concurrency model of [project-initialization.md](project-initialization.md) unchanged (two runs at once, adoption with adoption or with `rdd init`, never overwrite or truncate each other, at most one creates the manifest, each reports only what it created, and a rerun converges).

It never creates, modifies, renames, replaces, deletes, repairs or reformats any other file or directory: a missing methodology document, template, skill, `CLAUDE.md` pointer or knowledge directory stays missing and is reported. It never migrates, updates, converts or rewrites a methodology resource, never shows a content difference, and never suggests an update. Everything outside `.rdd/` is byte-identical afterwards: Stories, registries, released-version snapshots, user documents, custom skills and commands, and a user's own `CLAUDE.md`.

## Initialized projects and repetition

Before anything else `.rdd/manifest.json` is examined as `rdd init` does. A valid manifest means the project is already initialized: nothing else is examined, the bundled methodology is not read, and with or without `--confirm` the command changes nothing and exits 0 with `Already initialized with methodology <v>. Nothing was changed: rdd adopt does not update or verify an initialized project.` With `--agent` it is refused instead (exit 1, `the project is already initialized; to add an integration to it, run "rdd init --agent <ids>". Nothing was changed.`). Consequently a repeated `rdd adopt --confirm` is harmless, `rdd adopt` after `rdd init` changes nothing, and `rdd init` after adoption reports that the project is already initialized.

## Claude Code

With `--agent claude-code` the integration's files (the distributed `skill` resources and the `CLAUDE.md` pointer, from the adapter's contribution, which can fail before anything is read exactly as in `rdd init`) are classified like any other file and the identical ones are recorded under `claude-code`. Skills the user keeps under other names, `.claude/commands/` and a user's `CLAUDE.md` of other content are never modified; a `CLAUDE.md` that is not the Toolkit's pointer is customized and not recorded, and the report adds, from the adapter's optional `unmanagedNote`, that the file was preserved, which four imports it needs, and that whether Claude Code loads them is the user's responsibility (see Issue `Q-003`). The note is printed for any non-identical file of the integration that the adapter has a note for (customized, absent or unverifiable). Adoption never runs a process and does not need Claude Code installed.

## OpenAI Codex

With `--agent codex` the integration's files (the distributed `skill` resources at `.agents/skills/<name>/SKILL.md`) are classified the same way and the identical ones are recorded under `codex`. The integration has no pointer file and no unmanaged-file note, and nothing under `.codex/` is examined. See [agent-integrations.md](agent-integrations.md).

## Output and exit codes

Plain text, deterministic for identical state, project-relative `/` paths (a directory ends in `/`), no ANSI sequence; the one absolute path is the stdout header `Project root: <root>`, printed once. Under determinism, comparisons across directories exclude that header. It never prints the content of a user file or a checksum of a customized file.

The inspection block (stdout, for a report, a refusal and a confirmed run): the header, `Bundled methodology: <v>`, then the sections `Methodology resources:`, `Integration <id>:` (one per selected integration), `Project structure:` and `Project manifest:` (an empty section is omitted), each as rows `<path>  <kind>  <state>` with the path column padded to its longest entry and the kind column to nine characters, then `Notes:` when there are adapter notes or an integration with no identical file (`Integration <id>: no file is identical, so it would be recorded with no resources; that does not make the integration ready to use.`, `is recorded` after a confirmed run).

| Outcome | stdout | stderr | Exit |
|---|---|---|---|
| Report, eligible | the inspection block, the statement below and `Report only: nothing was changed. "rdd adopt --confirm" would record <n> resource(s) as identical to the bundled methodology <v>; <m> would not be managed.` | — | 0 |
| Report or confirmed run with a blocking finding | the inspection block | `rdd: error: adoption refused because of <n> blocking findings` (`1 blocking finding` for one), the findings (items above, indented) and `Nothing was changed.` | 1 |
| Confirmed, adopted | the inspection block, `Created:` (`.rdd/` when created, `.rdd/manifest.json`), `Recorded:` and `Not managed:` (paths, integration entries ending ` (<id>)`), the statement and `Adopted: <n> resource(s) recorded as identical to the bundled methodology <v>; <m> not managed.` (`Adopted with integration <ids>: …` when selected) | `rdd: warning: …` only if a temporary file remains | 0 |
| Already initialized | `Project root:` and the message above | — | 0 |
| Already initialized, with `--agent` | — | the refusal above | 1 |
| Invalid existing manifest | — | init's message | 1 |
| Failed before the commit point | — | `rdd: error: cannot create "<path>": <reason>`, `Created before the failure:` or `Nothing was created.`, a temporary-file block if any, and `No manifest was written by this run. Run "rdd adopt --confirm" again after resolving the cause.` | 1 |
| Interrupted before the commit point | — | `rdd: error: adoption was interrupted`, the same list forms (`Created before the interruption:`) and the same closing sentence; for a report, `Nothing was changed.` | 130, or termination by SIGTERM |
| Unusable bundled methodology, unknown Toolkit version, uncomputable contribution | — | init's messages | 1 |
| Usage error | — | the CLI's usage messages and `Run "rdd adopt --help" for usage.` | 2 |

The statement, on every eligible report and every confirmed adoption, whatever is absent: `Only verified and recorded resources are managed by the Toolkit. Adoption does not certify that the project is complete, consistent or ready for development.` The counts: *recorded* is the number of identical files (core and integrations), *not managed* the number of customized, absent and unverifiable files; directories and the manifest path are reported, not counted. From the commit point on the result is success, even if a signal arrives (exit 0).

## Boundaries

Adoption in every form never runs a child process (it neither looks for nor needs an agent), never accesses the network, never reads standard input or any global or user configuration, never reads or writes `.git`, `.gitignore` or any version-control data (the result is identical with and without them), and the adopt command and adoption sources read no environment variable. It does not validate the project's structure or document content, judge Stories, versions or registries, or interpret any document: classification uses only paths, kinds, sizes and bytes of the distributed resources.

How this is evidenced, and what is not: a runtime filesystem trace (no `.git` or `.gitignore`, nothing inside `knowledge/fundamental/` or `knowledge/ongoing/`, nothing outside the inspected paths and the run's own temporary file, nothing in the home directory); runtime behavior (a tripwire `claude` that is never executed, an open standard-input pipe that is never waited on); static guards (no network or child-process import, no `process.env`, no standard-input use in the adoption sources); and environment independence (identical results with and without `.git`, an empty `PATH`, canary environment values and no `HOME`). **There is no runtime trace of network use, of child processes other than the agent executable, or of environment reads.**

## Limitations

- Only the one methodology version the Toolkit bundles can be recognized, byte for byte; there is no baseline for an earlier version and no migration. A project in which no `governing` document matches is refused. Such a project reaches the bundled methodology with an agent and not through the CLI: it is prepared with the [preparation procedure](../../../docs/preparing-an-existing-project.md), initialized with `rdd init` and migrated with the Skill `/rdd-migrate`. That migration is Experimental and its full real-agent acceptance is unfinished ([distributed-methodology.md](../methodology/distributed-methodology.md)).
- Adoption never creates missing files, so a project adopted without a core document or a Knowledge folder has no Toolkit command that adds it while its methodology version equals the bundled one: `rdd update` recreates a missing managed file only when the project's recorded version is earlier than the bundled one, and at equal versions reports up to date and writes nothing (see [methodology-updates.md](methodology-updates.md)). Integration files are different: after adoption, `rdd init --agent <ids>` adds an integration, or creates the files of a recorded one that adoption found absent ([project-initialization.md](project-initialization.md#adding-or-completing-an-integration)). `rdd validate` reports, on demand, what a partially adopted project lacks (see [project-validation.md](project-validation.md)).
- Verified on macOS with Node.js 24.22.2, and, for the repository's Core and command-line suites, on Debian 12 (arm64 container, Node.js 22.12.0). The case-only-variant rule on a case-sensitive volume is covered by a simulated port, not by a real volume. Hard links are required, as for `rdd init`. Through installed packages, the command was also verified on macOS and in Linux containers under Node.js 20.19.0, 22.12.0 and 24.22.2 (see [distribution.md](distribution.md)). Linux is supported as Beta; Windows is not supported.
- A change to a file after it was inspected, a hostile writer and an operating-system crash are not covered (the failure and concurrency model of [project-initialization.md](project-initialization.md#failure-and-concurrency-model)).
- No real project or real agent was used: all verification uses temporary fixtures built from the bundled resources and mock executables.
