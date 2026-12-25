---
name: rdd-rename-version
description: Rename an existing In Development RDD version, its folder, hub and version-scoped Sandbox cases, repairing structural references and preserving every Story, fix workspace, registry row, status, approval, evidence and fact. Changes no product version, manifest, Git tag or release artifact, and is not registration, migration or release.
---

# Version Rename

You are acting as a **Version Knowledge Coordinator**. This command renames an RDD version (the folder `knowledge/ongoing/<version>/`). RDD version names and product versions are independent concepts: one RDD version may stand for a coordinated release of several applications and services, each with its own product version. This command never reads or changes a product version. It is not version registration, Story migration, version release or a product change, and it requires no Reconcile.

## 1. Resolve Input (read-only)

Everything in sections 1 to 3 is read-only. Nothing is written, created, moved or removed until section 4 begins.

- Parse the free-form prompt. The accepted shapes are: `<target>`; `<source> to <target>`; either of them introduced by words such as `rename` or `rename version`. A name is a run of non-whitespace characters. Exactly one `to` between two names makes the first the **source** and the second the **target**. A single name is the target. Two names with no `to`, more than two names, or a prompt from which source and target cannot be told apart is **ambiguous**: refuse and ask. Never swap, guess or default a name.
- The **target is always explicit.** Never invent, suggest or default one. If it is missing, refuse and ask for it.
- Discover the versions under `knowledge/ongoing/` (non-hidden directories) and read each `<version>.md` hub for its recorded `Status` (`In Development` or `Released`, per [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts)). Nothing is inferred from a name, a number or a date. Never select a source by highest version number.
- The **source** is the version named as such. When none is named and exactly one version is `In Development`, it is that version. Do not ask for confirmation or clarification when source and target are unambiguous and every check below holds: if `v3` is the only `In Development` version, the whole prompt `v2.1` is enough.

**Refuse, saying which rule failed and what is needed, when:**

1. the target is missing;
2. several versions are `In Development` and no source is named;
3. no version is `In Development`;
4. the named source does not exist, or is not recorded `In Development` (a `Released` version is never renamed);
5. the target already exists (see section 2, check 2);
6. the target violates the naming rules of section 2;
7. the prompt is ambiguous.

A refusal leaves the project **byte-for-byte unchanged**: no file or directory is created, changed, moved or removed, and no temporary, marker or lock file is written.

## 2. Preflight (read-only; complete before the first write)

Every check below runs before anything is written. Any failure is a refusal that writes nothing.

1. **Source.** The source hub `knowledge/ongoing/<source>/<source>.md` is a readable regular file and its `Status` field reads `In Development`. A status that is missing, or of which you cannot tell what it says, refuses. A mere defect of form whose meaning is unambiguous, such as an emphasized term, does not: it is corrected with the first changes of section 4, and nothing is written before the checks are complete.
2. **Target name.** Checked in this order, naming the rule that fails. The target must be a safe directory name, usable unencoded as a Markdown link target in the records this methodology writes:
   - not empty, and at most 255 bytes of UTF-8;
   - not `.` and not `..`; no `/`, no `\`, no control character; no leading `.` (a hidden entry is not a version);
   - no whitespace, and none of `[`, `]`, `(`, `)`, `<`, `>`, `#`, `?`, `%`;
   - not equal to the source ignoring letter case (a case-only change is refused), and not equal, ignoring letter case, to any entry of `knowledge/ongoing/` (a released or active version, a hidden entry, a stray file);
   - not making a required entry collide: compared ignoring case, the target is not `ISSUES`, `RELEASE-BLOCKERS`, `stories` or `fixes`.
   The name is preserved exactly as given.
3. **Migration lock.** `knowledge/ongoing/.000-migration.lock/` does not exist (a migration session may be writing under the version's paths). The rename does not take the lock: renaming the folder that contains Story 000, updating its `Version` field and repairing its links are allowed without it.
4. **Sandbox case.** Find the project-defined isolated Sandbox root in `AGENTS.md`. When there is one, find the directories named exactly `<source>` anywhere under it, excluding `node_modules`, `dist` and hidden directories. None: there is nothing to move. Exactly one: it will be moved, and a sibling named `<target>` (ignoring case) must not exist. More than one: refuse, as the case is ambiguous. A project without a Sandbox root has nothing to move.
5. **Documents.** Every Markdown document that section 5 may repair is a regular file (never a symbolic link), writable, valid UTF-8 and at most 1 MiB. A document that is not, **and** that holds a candidate reference to the version, refuses the request before mutation; one that holds no candidate is reported as not examined. A reference that cannot be examined is never skipped silently.
6. **Coordination.** In distributed development the rename is coordinated like the other version transitions, against the agreed shared repository state, by the designated Orchestrator. If freshness cannot be established, ask. Solo work needs no coordinator. Do not pull, merge, commit or push.

## 3. Recovery Detection (read-only)

No journal, recovery manifest, lock file, marker, transaction state or other persistent operational state exists or is created. A rename interrupted after its first write is recognized only from the **actual filesystem and the knowledge records**.

| What the filesystem shows | Meaning | Action |
|---|---|---|
| `<source>/` exists, no entry named `<target>` | Nothing was done | Continue with sections 1, 2 and 4 |
| `<source>/` absent, `<target>/` absent | The source does not exist | Refuse (rule 4) |
| `<source>/` **and** `<target>/` exist | A conflict, never a recovery | Refuse as "target exists"; if `<target>/` also holds files named after the source (for example `<source>.md`), say it may be a partial state, **stop**, and change nothing |
| `<source>/` absent, `<target>/` exists | Possibly done, possibly interrupted, **possibly an unrelated version** | Recover only as below; otherwise refuse |

A target directory with a compatible structure (the required members, an `In Development` hub) is **never sufficient evidence** of an interrupted rename: an unrelated existing version looks the same, and it is never modified on the assumption that it is a partial rename. Recovery requires **both versions named explicitly** in the request (a lone name is never recovered) and at least one item of evidence that ties `<target>/` to `<source>` specifically:

- (a) the hub inside `<target>/` is still named `<source>.md`;
- (b) the Sandbox directory named `<source>` still exists with no `<target>` sibling;
- (c) structural references in the write set are written against `<source>` but resolve at the same relative path under `<target>/`.

A hub title that still names `<source>`, or a `Formerly` entry that names `<source>`, supports (a) to (c) but **never suffices on its own**; the `Formerly` record is read only to say what it shows, never to decide that a rename happened or is finished. The remaining work is unambiguous only when `<target>/` holds the required members (`<target>.md` or `<source>.md`, `ISSUES.md`, `RELEASE-BLOCKERS.md`, `stories/`), its hub reads `In Development`, and each piece of remaining work is one of the idempotent steps of section 4. Then perform exactly the steps still missing (each step re-reads before it writes and writes nothing already done). If the relationship between source and target cannot be established confidently, **stop without a further change** and report the partial state and the human intervention required.

## 4. Perform the Rename

Perform the steps in this order; steps 1 to 3 are single filesystem renames, steps 4 and 5 are per-document edits that find nothing to do when repeated.

1. Rename the directory `knowledge/ongoing/<source>/` to `knowledge/ongoing/<target>/`.
2. Rename the hub `<source>.md` to `<target>.md` inside it.
3. Move the Sandbox case directory found in section 2 (check 4), if any, to its `<target>` name. Do not change any Sandbox behavior or source.
4. In the renamed hub, change the title to `# Version <target>`; change the titles of `ISSUES.md` and `RELEASE-BLOCKERS.md` where they name the version (`# Issues — <target>`, `# Release Blockers — <target>`); write the `Formerly` field (below); and correct a defect of form of the `Status` field that check 1 of section 2 accepted, without changing its meaning.
5. Repair the structural references of section 5 in every Markdown document under `knowledge/` that holds one: the renamed version's own documents, other `In Development` versions, `Released` versions and Fundamental.

**The `Formerly` field.** In the renamed hub, after the `Released` field and before the first heading, one top-level field: `- **Formerly:** <old-name> (renamed <YYYY-MM-DD>)` with the date of the rename. A later rename appends, oldest first, separated by `; `: `- **Formerly:** v3 (renamed 2026-12-19); v2.1 (renamed 2027-01-08)`. Write it once per rename: if its last entry already reads `<source>` with today's date, do nothing. It is documentation only. Its label is not a contracted one, so readers ignore it, and it changes none of the contracts.

Preserve all of the following exactly: the hub's `Status` (apart from the correction of its form in step 4), `Created`, `Released` and `Base Version`; every Story, Issue and Release Blocker identifier and number; Story names and order; every status and stage state; approvals and their dates; task checkboxes and progress; verification evidence, gate records and decisions; fix workspace names and identities. A Story's identity changes only by the version segment of its path, and its hub's `Version` field follows (rule R5). Story 000, if present, keeps its number and closure.

## 5. Structural References

The write set is the Markdown files (`*.md`) under `knowledge/` that are regular files: every version, Fundamental, hubs, registries, Stories, fix workspaces. Do **not** perform a global text replacement. Inside a document, **only the following are rewritten**:

- **R1 Link destinations.** An inline link `[text](destination)`, a reference definition `[label]: destination` and an autolink `<destination>` whose destination, resolved from the document's directory (or from the project root for a root-relative form), lies in `knowledge/ongoing/<source>/` or in the moved Sandbox directory. Only the source segment changes, and a final segment `<source>.md` that names the renamed hub changes with it; the fragment and the rest of the path are kept. A destination that does not resolve there is untouched.
- **R2 Link text that mirrors its destination.** The visible text is replaced only when it equals the old destination string exactly, or, for the `Base Version` field of a version hub, equals `<source>` (the link text of that field is the version name).
- **R3 Path identifiers in inline code.** A code span whose whole content is a project-relative path beginning `knowledge/ongoing/<source>` (optionally followed by `/…`, a trailing `/` and a fragment), or the moved Sandbox directory's path. A span with other content around the path (a command line, a sentence) is not rewritten. A path with a brace list, such as `knowledge/ongoing/<source>/stories/001-a/{01-spec.md, 02-plan.md}`, counts as one path only when every path it stands for lies in `knowledge/ongoing/<source>/` or in the moved Sandbox directory.
- **R4 Titles and the `Formerly` record** of the renamed version, and a corrected form of its `Status` field (section 4, step 4).
- **R5 The `Version` field of the Story hubs of the renamed version.** In the hub of each Story whose folder is `knowledge/ongoing/<source>/stories/<NNN>-<story-name>/` (the hub is the same-named `<NNN>-<story-name>.md`; Story 000's hub included), and in each Superstory hub there and each hub of its parts at `knowledge/ongoing/<source>/stories/<NNN>-<superstory>/<NNN>-<story-name>/`, the top-level field `- **Version:** <source>`, whose value is exactly the source name, becomes `- **Version:** <target>`. The field records the version the Story belongs **now**, so it is current metadata and not a historical statement. A value that is not exactly the source (another version's name, a note), the field in any other document, and the field in a Story hub of any other version are left; a `Version` field of a hub of the renamed version that does not read exactly the source is listed in the report.
- **R6 Sandbox routes.** A route `#/<source>/<case>` (optionally followed by `/…`) that is a whole link destination or the whole content of a code span, only when it leads to a case in the moved Sandbox directory. Only the source segment changes. A route inside a URL, a command or a sentence is left.

**Never rewritten:** the `Version` field of a Story hub of any version other than the renamed one; fenced code blocks; HTML comments and blocks; quoted output, logs, test results and generated records; any word or label that names the version only as a word (`v3`, "Story `v3/002`", "version v3"); any path in plain prose; `tests/status/` and every file outside `knowledge/`; product version strings (`3.0.0`, `v3.1`), URLs and dependency ranges; the manifest, installed resources and Skills. When an occurrence of `knowledge/ongoing/<source>` or of the moved Sandbox path, or a route `#/<source>/…`, matches none of R1 to R3 and R6, **do not rewrite it**: list it in the report as left, with its file and line, as it cannot be classified with confidence. References inside Sandbox source files are not rewritten either; list them as left.

## 6. Verify & Report

- Re-read and check: `<source>/` is absent; `<target>/` holds `<target>.md`, `ISSUES.md`, `RELEASE-BLOCKERS.md`, `stories/` and `fixes/` if there was one; the hub's `Status`, `Created`, `Released` and `Base Version` are as before, apart from a corrected form of `Status`; no structural reference to the old identity remains in the repaired set; every repaired link resolves to an existing file; no Story hub of the renamed version still names the source in its `Version` field.
- **Record contracts:** write every changed hub field and title in the form [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) defines. At the end of the operation, after the records are updated and before handing control back, apply its agent self-validation rule once (`rdd validate`, when it is available and its report says that record-contract conformance was examined; read only the warnings about documents you wrote; correct unambiguous formatting violations; run once more only if you corrected something). If validation is unavailable, say so and continue.
- **Report**, in these terms: source and target; what was moved (folder, hub, Sandbox directory); the structural references repaired, by class (R1 to R6) with counts and the number of documents changed; the references **deliberately left** and why (prose labels, evidence, files outside the write set such as tests, generated status files and source, unclassifiable occurrences, with file and line); that no product version, manifest, tag, release artifact or Git state was touched; and what the humans must still do (integrate the change in other working copies and branches, re-resolve running sessions that are bound to old Story paths, update product-side references this command never touches). State plainly what could not be verified. Never state that the release scope or any product version changed.
- If the operation was interrupted or stopped in a partial state, report the state, the work done and the work remaining; complete it only under section 3.

## 7. Execution Boundaries

- Do not inspect or modify production source, schemas, runtime configuration, package manifests, lock files, application version numbers, Git tags, branches or history, or release artifacts. Do not change Sandbox behavior.
- Do not run tests or regenerate `tests/status/TEST-STATUS.md`; do not reassess completed work; do not deploy, tag, commit, push, pull or merge.
- Change no Story stage, registry row, status or approval, and do not reconcile. The only edits to Fundamental are the structural reference repairs of section 5, as link and path repairs only, never a change of content, fact or evidence.
- Do not touch another version's status, registry rows or Stories beyond the reference repairs of section 5, and never modify an existing version that is not the source under the assumption that it is a partial rename.
- Preserve unrelated files and changes made by other people or agents.
