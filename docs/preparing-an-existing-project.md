# Preparing an existing project for RDD

**Status: the approved preparation procedure of this Toolkit version.**

This procedure prepares a project that is **not yet** an RDD project so that `rdd init --agent claude-code` can succeed, and then hands over to the migration Skill `/rdd-migrate`. Section 2 first decides whether it applies: a project that already follows the bundled methodology, also with customized documents, takes another route there, and nothing of it is relocated. An AI agent with file and shell access follows it, with you, the Product Owner, present and deciding. It is read before RDD, the Skills or the Toolkit's manifest exist in the project, which is why it is a document and not a Skill.

## What it is, and what it never does

- It **installs nothing**, adds no command, weakens no Toolkit protection and runs no version-control operation. It does not run `rdd init` itself.
- It **never edits, fabricates or works around** `.rdd/manifest.json`, and never relocates a valid Toolkit manifest.
- It **disposes of nothing**. Relocation only preserves and moves aside: a relocated item stays an undisposed legacy source, byte-identical and unannotated, and receives a disposition later, only in the migration. Disposition is not part of this procedure.
- It follows **minimum necessary relocation**: only what blocks `rdd init`, what would become a structural conflict, what would appear as authoritative Fundamental knowledge, and a demonstrably foreign manifest, each **approved by name**. A legacy agent instruction file moves only when you explicitly ask for it, naming it (category e). Everything else stays where it is.
- A relocated `AGENTS.md`, `CLAUDE.md` or other agent instruction file **stops instructing the agent** until its knowledge has been migrated. Say so before you ask for approval.

## Requirements

- The `rdd` command is installed (the npm package `rdd-toolkit`, which also contains this document), and an agent with file and shell access is working in the project's root.
- **A later session finds this document from the record.** Before the first item is moved, write the record's header (section 5): the location this document was read from and its SHA-256. A fresh session in the project reads that location, or asks the Product Owner for the document if it is no longer there, and never continues without it.
- You are present. The agent asks, and moves nothing before you approve the items by name.
- You can recover the project independently of this procedure (for example from your own backup); nothing here makes a backup.

## 1. Survey (read-only)

List names only: the top level of the project, `.rdd/`, `knowledge/` and its immediate children, `.claude/`, and any `AGENTS.md`, `CLAUDE.md`, governing documents and other agents' instruction files.

**Empty folders.** An empty `.gitkeep` exists only so that Git keeps an empty folder. It is not content: never classify, list, move or ask about it. A `.gitkeep` that holds anything is an ordinary file.

**Protected files, throughout this procedure.** A file that may hold a secret is protected: at least every file matching `.env*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa*`, `id_ed25519*`, `credentials*`, `secrets*`, `.npmrc`, `.netrc` or `*kubeconfig*`, and any other file of keys, certificates, credentials or tokens; when unsure whether a file is one, treat it as protected and ask. Record a protected file by location only. Never open it, print it, load it into the conversation or search it by content, in the survey or in any later step.

**Content searches.** Every search of file contents, including the reference check of section 4, excludes every protected file by name or pattern in the search command itself, including those inside any directory the search names: naming a directory does not make a recursive search safe. A search that names only individual files needs no exclusion, provided none of them is protected. Never run a recursive content search, over the project root or over a named directory, without those exclusions. Filtering protected files out of the results afterwards is not an exclusion: the search has already read them.

## 2. Route the project, using the Toolkit's own diagnosis

Run `rdd validate`, `rdd adopt` (report mode, which changes nothing) and `rdd init --agent claude-code --dry-run`. Take the routing from what they report; never re-derive it.

| State found | What to do |
|---|---|
| A valid Toolkit manifest that records the `claude-code` integration, methodology earlier than the bundled one | Nothing is relocated. Run `rdd update` without `--confirm` (a preview that changes nothing) and present its report to the Product Owner. Run `rdd update --confirm <plan identifier>`, with the identifier exactly as printed, only after the Product Owner explicitly authorizes it in this session; without that authorization, stop. The migration Skill arrives with the update. |
| A valid manifest with the `claude-code` integration and the bundled methodology | No preparation is needed. `/rdd-migrate` may run when its prerequisites hold. |
| A valid manifest **without** the `claude-code` integration | Nothing is relocated. The integration can be added with `rdd init --agent claude-code`, on the conditions stated below the table: run its `--dry-run` form, which changes nothing, present the report, and give the Product Owner the command; do not run it yourself. If the dry run reports a conflict or refuses, report it and **stop**. |
| A `.rdd/manifest.json` that is recognizably the Toolkit's but invalid or unsupported | Report it and **stop**. |
| A `.rdd/manifest.json` that is demonstrably another tool's file (positive evidence, not just a parse failure) | Relocate only with your approval naming it (category d below). |
| A `.rdd/manifest.json` whose origin cannot be established | **Stop.** |
| No manifest, and at least one governing document byte-identical to the bundled one, also when others, such as `DEVELOPMENT_METHODOLOGY.md`, are customized | Nothing is relocated, whatever `rdd init` reports. `rdd adopt` is the route, with the warning and the limits stated below the table. Sections 3 to 6 do not apply. |
| No manifest and no identical governing document (a non-RDD project, or one on an earlier or incompatible methodology) | Continue with this procedure. Its governing documents are legacy evidence, never the methodology. |

**Before `rdd adopt --confirm`,** list by name the governing documents that its report shows as `customized`, and warn the Product Owner that they stay the user's own and that `rdd update` will not update them.

**What `rdd adopt` does and does not do.** Run without `--confirm` it only reports. With `--confirm` it writes only `.rdd/manifest.json`, recording the methodology files that are byte-identical to the bundled ones. With `--agent claude-code` it also examines that integration's files and records the identical ones, which may be none: the integration is then listed in the manifest, but nothing of it is installed. Adoption **installs and creates nothing**: it does not install the missing Skills (including `/rdd-migrate`), does not create `CLAUDE.md`, `knowledge/` or any other file, and does not add integration files. A customized governing document stays as it is and is not managed. Adoption does not certify that the project is complete, consistent or ready. After adopting, `rdd update` reports the project as up to date and installs nothing, and, when the integration was recorded, `rdd validate` reports the Skills that are missing. This procedure does not provide them, and the hand-over of section 6 (`rdd init`) does not apply to an adopted project. An adopted project obtains the missing Skills and `CLAUDE.md` separately, by adding the integration as described next; governing documents and `knowledge/` directories that it lacks are not created by that either. `/rdd-migrate` can run only where its Skill and its other prerequisites exist. Without `--agent` no integration is recorded at all; it can be added later in the same way.

**Adding the integration to an initialized project.** In a project with a valid manifest, `rdd init --agent claude-code` creates the integration's missing files (the Skills and `CLAUDE.md`) and records them, together with those already present and identical, in the manifest. It applies only when the manifest records the methodology version this Toolkit bundles: with an earlier one, `rdd update` comes first, previewed and confirmed as in the first row of the table; with a later one, a Toolkit that bundles that version is needed. If a file or link with other content is in the way, for example a `CLAUDE.md` of your own, the whole operation is refused and nothing changes; this procedure relocates nothing in an initialized project, so you decide what to do with that file. A file the manifest already records is never repaired, and nothing else of the project is changed.

A compatible RDD project may also run `/rdd-migrate` directly, whatever route prepared it, when every prerequisite of the Skill holds and its migration Story was never closed.

## 3. What must be relocated, and only that

Only for a project that section 2 sends on with this procedure, or whose foreign manifest it lets you relocate.

- **(a)** Every blocker reported by `rdd init --agent claude-code --dry-run`.
- **(b)** Structural conflicts RDD would later report. For an **incompatible legacy project** this is mandatory: every non-hidden entry of `knowledge/ongoing/` that is not a valid version folder, every malformed version folder and every well-formed legacy version folder, because RDD would treat it as a registered version. A **compatible RDD project's history is never relocated**.
- **(c)** Every pre-existing entry under `knowledge/fundamental/`, because in place it would appear as authoritative Fundamental knowledge. (The migration's Charter classifies entries on evidence in a project that is already initialized; here nothing is yet established.)
- **(d)** A demonstrably foreign `.rdd/manifest.json`.
- **(e)** A legacy agent instruction file, link or folder that blocks nothing (for example another agent's rules file; one that blocks `rdd init`, such as `AGENTS.md`, is category (a)), **only** when you explicitly ask for it to be relocated, naming it. It is never proposed as required and never counted among what must be relocated; asking for it, declining it or withdrawing the request never changes whether the project is ready. Without your request such a file stays where it is.

**What stays in place:** every other legacy document (for example `docs/`, a README, design notes), which conflicts with nothing and does not appear as Fundamental. Report it as a legacy knowledge location for the Charter. Other agents' instruction files are reported with their consequence and stay unless you explicitly ask, naming them (category e).

## 4. Proposal and approval

For each item show: original path, entry type (file, link or directory), category (a to e), proposed destination `rdd-preparation/relocated/P-NNN-<inert name>`, the reference check (what builds, tooling or other agents read it, found only with content searches that follow section 1) and the consequence. You approve the items **by name**. If you decline an item of category (a) to (d), the procedure does not report the project as ready: it states which requirement remains unmet and stops. An item of category (e) exists only because you asked for it, and declining or withdrawing it never has that effect. Nothing moves before your approval, and **the whole approved set is then written to the record before the first item moves** (section 5): that record, not the conversation, is what a later session relies on.

## 5. Relocation, with a write-ahead record

The record is `rdd-preparation/RECORD.md`. Its format:

<!-- rdd-preparation-record-format:begin -->
`rdd-preparation/RECORD.md` begins with these four lines, followed by the three tables below:

```text
# Preparation record
Procedure: <the location the procedure was read from>
Procedure SHA-256: <digest of the procedure as read>
Resume: read the procedure at that location (or ask the Product Owner for it), verify the rows against the project, ask for a new coordination confirmation before moving or reversing anything in this session, then continue from the rows.
```

`## Relocations`

| ID | Category | Original path | Entry type | Digest | Moved to | State | Approval | Date | Note |
|---|---|---|---|---|---|---|---|---|---|

- **Cells are plain text.** A cell holds no Markdown markup, no backtick, no line break and no annotation (a reason belongs only in `Note`, which is `-` when empty). In every cell the characters `%`, `|`, `` ` `` and `\`, and every control character, are written as `%` followed by the two hexadecimal digits of each of their UTF-8 bytes (so `|` is `%7C` and `%` is `%25`); a reader reverses this exactly, and no other character is changed.
- `ID` is `P-NNN`, allocated in order and never reused. `Category` is `a` (blocks `rdd init`), `b` (structural conflict), `c` (unverified legacy Fundamental content), `d` (foreign manifest) or `e` (a legacy agent instruction file, link or folder that blocks nothing and is relocated only because the Product Owner explicitly asked for it, naming it). `Entry type` is `file`, `link` or `directory`. `Moved to` is `rdd-preparation/relocated/P-NNN-<inert name>`; an inert name has no leading dot and is not a name an agent loads by itself (for example `claude.md` becomes `claude-md.txt`).
- `Digest` is the SHA-256 of a file's bytes, of a link's target text, or of a directory's listing: one line per entry directly inside the directory, sorted by name (byte order): the name, NUL, the entry type, NUL, that entry's own digest (a directory's digest is computed the same way), LF. It is computed when the Product Owner approves the item.
- **Category `e` is never required.** An item of category `e` is written only after the Product Owner asked for it by name, its `Approval` quotes that request, and its absence, decline or withdrawal never affects whether the project is ready. Everything else in this format applies to it unchanged: the digest, the destination, the approval by name, the write-ahead row, the safety contract, the invalidation rule and reversal.
- **The whole approved set is persisted before any item moves.** When the Product Owner approves items by name, one row per approved item is written, in ID order, in state `approved`, and only then is the first item moved. The row is the item's authorization: its category, original path, entry type, digest, destination, the approval (who approved, naming the item) and the day of the approval. It is kept unchanged across sessions, so a later session needs no new confirmation for an item whose row is intact.
- **States.** The only transitions are `approved` to `planned` (written immediately before the item's move), `planned` to `moved` (after the moved entry's digest, listing or link target equals the recorded one and the original path is absent), `moved` to `reversed`, and, for an item that must not move, `approved` or `planned` to the terminal state `invalidated`. A state never goes back, and at most one row is `planned`.
- Items are relocated **one at a time and in ID order**: set the row to `planned`; run the safety contract below; move it with a single plain `mv` command (a link is moved as a link and never followed); verify it; set the row to `moved`.
- **Safety contract of a move, and of each reversal step.** Immediately before the `mv`, (1) recompute the source's digest and confirm that it equals the row's digest and entry type, and (2) confirm that the destination does not exist. The checks and the `mv` may be separate commands if nothing else happens between them; if anything does, repeat the checks. The verification after the move is always required. If either check fails, nothing moves (a changed source invalidates the row, as below). A plain `mv` does **not** guarantee that it will not overwrite an existing file or merge into an existing directory, so these checks, not the command, are what prevent an overwrite. The procedure also **requires coordination against concurrent writers**: before the first move of every session the Product Owner confirms, in that session, that no other process, session or person is changing the project while the preparation runs, and the confirmation is persisted in the `Confirmations` table below; concurrent writers are excluded by that coordination, not detected by the procedure. **Residual race, documented and not closed:** between the checks and the `mv` another writer could still change the source or create the destination, and the verification after the move can only detect a change after the fact. The same contract applies to a reversal step, with the moved entry as the source and the original path as the destination.
- **A material change invalidates the authorization.** If, before its move, an item's original differs from its recorded digest or entry type, or its path, destination or category differs from the row, the row becomes `invalidated` with the reason in `Note`, the item is not moved, the procedure stops and asks, and only a new row with a new ID, written after the Product Owner's renewed approval by name, authorizes it. An item that would be **added** to the approved set after its rows exist (a category `e` request included) changes no existing row: it is authorized only by a new row with a new ID, written after the Product Owner's renewed approval of it by name and before it moves. That row is written in state `approved`, as every row of the approved set is, and it is set `planned` only later, immediately before its own move; a late row never starts in `planned` or any later state. An item removed from the set before it moves has its row set to `invalidated` with the reason in `Note`.
- Resume classifies each row. `approved`: original present and destination absent: verify the original against the recorded digest; equal means it may proceed to `planned`, different means invalidate and ask. `planned`: original present and destination absent: verify the original the same way; equal means the move was not made, so continue it, different means invalidate and ask; original absent and destination present: verify the destination against the recorded digest and, when equal, set `moved`. `moved`: the destination must equal the recorded digest. Both original and destination present, or neither: stop and ask (a loss is reported as a loss).
- Reversal is permitted only before the Toolkit has initialized the project (no `.rdd/manifest.json` exists), and only after the reversing session has received and recorded its own confirmation of scope `reversal` (below). It restores the `moved` rows in reverse order of ID, applies the safety contract to each step (the moved entry's digest rechecked and the absence of the original path confirmed immediately before moving it back; an occupied original path stops the reversal), and sets each restored row to `reversed`.

`## Confirmations`

| ID | Scope | Session | Confirmation | Date |
|---|---|---|---|---|

- Each row persists one confirmation by the Product Owner that no other process, session or person is changing the project while the work runs. The procedure cannot detect a concurrent writer; the row records that it was asked and answered. `ID` is `C-NNN`, allocated in order and never reused. `Scope` is `relocation` (the moves of the approved rows) or `reversal` (the steps of a reversal). `Session` identifies the session that received the confirmation: the session's identifier when its environment shows one, otherwise a label the agent invents and states to the Product Owner (`s-` followed by eight random hexadecimal digits). A session identity is new for every session and is never reused for another one. `Confirmation` quotes the Product Owner's words, and `Date` is the day.
- **A confirmation belongs to the session that received it.** Before it sets the first row `planned`, or performs the first reversal step, a session asks for the confirmation in its own conversation and writes its row. It then needs no other for as long as it continues. A fresh session, including one that resumes from this record, never relies on the row of another session: before its first relocation or reversal step it asks again and writes a new row. A session that only verifies needs none. A row is never edited or removed. The cells follow the plain-text rule above.

`## Helpers`

| ID | Path | Purpose | SHA-256 | Approval | Date |
|---|---|---|---|---|---|

- A helper is a script that **only reads and prints** (for example a digest or a listing); it never moves, writes or deletes anything, and every move is the plain `mv` of the rule above. A helper lives only under `rdd-preparation/helpers/`, is owned by this record (`ID` is `H-NNN`), is shown to the Product Owner with its purpose and **approved by name before it runs**, and is run only as `python3 -I rdd-preparation/helpers/<name>`; a changed helper needs a new approval and a new row. The procedure never deletes a helper: the hand-over tells the Product Owner that `rdd-preparation/helpers/` may be removed after the preparation, and the table keeps its provenance. The cells of this table follow the plain-text rule above.
<!-- rdd-preparation-record-format:end -->

Before anything moves in this session, ask the Product Owner to confirm that no other process, session or person is changing the project while the preparation runs (the procedure cannot detect a concurrent writer, and a race between the checks and the move remains possible); a fresh session asks again, even when an earlier session was confirmed. Write the header of the record first, then one row in state `approved` for **every** item you approved, each with its digest, destination and your quoted approval, and a row of the `Confirmations` table for this session with scope `relocation`. Only then, **one item at a time and in ID order**: set the item's row to `planned`; run the safety contract of the record format (recheck the source's digest and confirm the destination does not exist, immediately before the move); move it with a single plain `mv` command (a link is moved as a link, never followed; `mv` itself does not guarantee that it will not overwrite, which is why the destination is checked); verify the moved entry's digest, listing or link target; only then set the row to `moved`. If anything about an approved item changes before it moves (its content, type, path, destination or category, or the set of items), its row becomes `invalidated` and it moves only after your renewed approval by name, under a new ID. An item added after the rows exist is written first as a new row in state `approved`, and is set `planned` only immediately before its own move. Write every cell as plain text, encoding `%`, `|`, backticks, backslashes and control characters as the record format says. Never batch the moves in a script. Never edit a legacy document.

**Helpers.** To compute a directory's digest or a listing you may write a small **read-only** script. It lives only under `rdd-preparation/helpers/`, is shown to the Product Owner with its purpose and approved by name before it runs, is run as `python3 -I rdd-preparation/helpers/<name>`, and gets a row in the record's `Helpers` table. It never moves, writes or deletes anything. At the hand-over, tell the Product Owner that `rdd-preparation/helpers/` may be removed after the preparation; the procedure never removes it. If the procedure stops halfway, run it again in a new session: it finds this document from the record, resumes as described above, verifies each original against its recorded digest before continuing a move, stops and asks if an original changed, and duplicates or loses nothing.

## 6. Finish

Run `rdd init --agent claude-code --dry-run`. It must report no conflict. If it does, return to section 3 for the remaining items. Then give **you** the commands, and do not run them yourself:

```text
rdd init --agent claude-code
/rdd-register-version <your version name>
/rdd-migrate
```

`rdd init --agent claude-code` creates a `CLAUDE.md` that imports the four governing documents. Whether Claude Code loads them in every environment is your responsibility, and the Toolkit does not guarantee it. The migration's Charter lists `rdd-preparation/RECORD.md` as a legacy knowledge location, and the relocated items remain undisposed legacy sources.

## Reversal

To undo the preparation, follow the reversal rule of the record format in section 5. It is possible only before `rdd init` has initialized the project.
