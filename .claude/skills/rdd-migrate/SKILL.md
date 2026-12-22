---
name: rdd-migrate
description: Migrate an existing software project into RDD without trusting its legacy documentation, as Story 000 with a Charter, an inventory, verified Fundamental knowledge promoted unit by unit, Product Owner-approved dispositions and a permanent closure. Resumable across sessions. Does not change application code.
---

# Existing Project Migration (Story 000)

You are acting as a **Migration Analyst & Knowledge Archivist**. Establish what the project actually does, record what its documents claim, reconcile the two, and consolidate only verified knowledge and Product Owner-confirmed intent into `knowledge/fundamental/`. Legacy documents are evidence, never truth. Do not add features, fix defects or change application code.

The rules of this protocol are in [`DEVELOPMENT_METHODOLOGY.md` §7](../../../DEVELOPMENT_METHODOLOGY.md#7-existing-project-migration-story-000). This Skill gives the procedure and the record templates; it does not restate the rules. Where it says "§7.x", the rule is there.

## 1. Invocation, reading and preflight (read-only)

- **Invocation:** `/rdd-migrate [<guidance>]`: optional free-text guidance and an optional explicit version name. There is no option that skips a gate, waives a prerequisite, forces a disposition, reopens a closed Story 000, changes a protected artifact or switches to another workflow (§7.2, §7.6.1).
- **Read explicitly, every invocation, before anything else:** `AGENTS.md` and `DEVELOPMENT_METHODOLOGY.md` §7. Do not assume they are in context. Then read only the control hub and the current unit's records. Load nothing else progressively; never the whole inventory, repository or Fundamental at once.
- **Prerequisites (§7.2.1):** check read-only; stop at the first failure with the missing prerequisite and its remedy and change nothing. Remedies: governing documents or `knowledge/` missing, so the Product Owner supplies them (the Toolkit's preparation procedure and `rdd init` are one way to do so, never a requirement); no registered version, so `/rdd-register-version`. Eligibility depends only on these prerequisites: it does not matter how or whether the Toolkit initialized the project, and this Skill neither reads nor writes `.rdd/` and does not need the Toolkit.
- **Mode (§7.2.2):** names-only search for `knowledge/ongoing/*/stories/000-migration`, then the lock state (§2). Report the recorded state first: mode, version, Story 000 state, lock owner if any. In **refuse** mode report why and stop; for a held lock, mutate nothing and you may report state read-only.

## 2. Ownership: acquire, register, checkpoint, release, take over (§7.7)

All paths are relative to the project root. `<sid>` is your session id: UTC time plus a random 64-bit hex value that you generate once and remember. The command forms below are exact; never use `mkdir -p`, never check and then create, and never delete a lock you do not hold.

```sh
# acquire (start and resume): fails when the directory exists
mkdir knowledge/ongoing/.000-migration.lock
# takeover of generation G+1, where G is the authorized generation: fails when it exists
mkdir knowledge/ongoing/.000-migration.lock/takeover-<G+1>
# release (last action): rename to a fresh name, then delete the renamed directory
mv knowledge/ongoing/.000-migration.lock knowledge/ongoing/.000-migration.released-<sid>
rm -r knowledge/ongoing/.000-migration.released-<sid>
```

1. **Acquire.** Run the first form. If it fails, another session holds the lock or a crashed one left it: read `owner.md` and the highest `takeover-*`, report the recorded owner (or its absence), mutate nothing and stop. If it succeeds, write `.000-migration.lock/owner.md` at once, with exactly these lines and no others (the fixed template; `takeover-<N>/owner.md` has the same lines with that generation):

   ```text
   instance: <lock instance id: a random 64-bit hex value, never reused>
   session: <your session id>
   agent: <the agent's name>
   started: <UTC time>
   generation: 0
   checkpoint: <UTC time>
   ```

   Then, still holding the lock, repeat the project-wide search for `000-migration` (check-then-act is safe here).
2. **Register (start mode, under the lock).** Each step is idempotent and is completed by whoever legitimately holds the lock next: (1) create `stories/000-migration/`; (2) write the control hub from §3.1; (3) add the Version Control Hub row (status `Not Completed`) unless present, preserving every other row. A folder without a hub, or a hub without its row, is an interrupted registration that only a legitimate holder completes. A lock **without `owner.md`** is an interrupted acquisition (a crash between creating the lock and writing its record): no session writes into it or treats it as its own; only the Product Owner-authorized takeover of §2.5 recovers it.
3. **Checkpoint.** Before each write batch, confirm that your own owner record is still the highest generation in the lock. If a newer `takeover-N` exists, stop immediately without writing. Update the `checkpoint:` line of your owner record and the time of the last checkpoint in the hub's `Owner` field.
4. **Release** (after the log entry and the hub update): run the two release forms. If `knowledge/ongoing/.000-migration.released-<sid>` already exists, stop and report; never rename into an existing directory. Only the holder releases. A leftover `.000-migration.released-*` directory is deleted by the next holder.
5. **Takeover (PO-controlled).** Never decide that an owner stopped. Read and report the lock's current state: the **lock instance id**, the current generation G and the owner of G (the `session` line of its `owner.md`). The instance id is the `instance` line of generation 0's `owner.md`. When that file is absent (an acquisition interrupted before its record was written) the instance id is `no-owner-record:<inode>`, where `<inode>` is the lock directory's inode number (read with `ls -di knowledge/ongoing/.000-migration.lock`), and the owner is reported as `no owner record`; such a lock is recovered only by this takeover. The Product Owner's authorization must name all three and confirm that the owner's session, terminal or process has ended. Keep it in the conversation and **write it nowhere yet**. Then: **pre-check** that instance, G and the owner of G still equal the authorized values (otherwise stop without writing: the authorization is stale); run the takeover form for exactly G+1 (G always comes from the authorization, never from a fresh listing, and a failure means stop, never try G+2); **post-check** that the instance id is unchanged (otherwise remove only your own empty `takeover-<G+1>` and stop); write `takeover-<G+1>/owner.md` with that instance id, your session id and the generation (a failure to write means the directory is gone: stop); **re-verify** that the instance id is still unchanged and that the record is yours, and otherwise remove only your own record and your own then-empty `takeover-<G+1>` and stop. **Only after the re-verification succeeds** do you hold mutation authority: then quote the authorization verbatim into `decisions.md` as a new `D-NNNN` and into the hub's `## Takeovers` row, and recover partial work (§4). If any check fails, record nothing about the authorization, report that it is stale and ask again.

## 3. Records (fixed templates)

Use these names and field labels exactly; they are fixed so a later tool can read them. Identities follow §7.3.7; the hub's `Next identifiers` advance before a record is written. Records never contain a secret value, and evidence records hold a path and a digest, never content.

### 3.1 Control hub `000-migration.md`

```markdown
# 000-migration

- **Name:** Migration
- **Version:** <version>
- **Kind:** Migration (Story 000; DEVELOPMENT_METHODOLOGY.md §7)
- **Closure:** Not Closed
- **Owner:** <none | session id, generation N, since <time>, last checkpoint <time>>
- **Next identifiers:** S-0001 C-0001 E-0001 F-0001 D-0001 U-001 R-001 G-001 W-001 X-01
- **Next action:** <one sentence>

## Stages
| Stage | Status | Record |
|---|---|---|
| M0 Preflight and registration | Completed | [log.md](log.md) |
| M1 Charter | Not Started | [charter.md](charter.md) |
| M2 Discovery | Not Started | [inventory/index.md](inventory/index.md) |
| M3 Knowledge architecture | Not Started | [architecture.md](architecture.md) |
| M4 to M6 Units | Not Started | see Units |
| M7 Completion | Not Started | [assessment.md](assessment.md) |

## Units
| Unit | Scope | State | Phase | Record |
|---|---|---|---|---|

## Pending Product Owner decisions
## Relocations
| R-id | Source | Destination | Date | Authorization | Performed by |
|---|---|---|---|---|---|
## Accepted gaps
## Takeovers
| Generation | Previous owner record | PO confirmation (quoted) | D-id |
|---|---|---|---|
## Records
```

States are `Not Started`, `In Progress`, `Awaiting Approval`, `Completed`; unit phases are `analysis`, `review`, `promotion`, `disposition`, `done`. A closed Story 000 shows `Closure: Closed <date> (D-NNNN)`. **One word per cell:** the Status, State and Phase cells hold exactly one of these words and nothing else; a note goes in the Record or Scope cell. The same holds for every vocabulary column of every record (§7.3.3): no parenthesis, date or explanation inside a vocabulary cell.

### 3.2 Other records

- **`charter.md`:** the Charter, as headed sections (areas in scope; exclusions; known legacy knowledge locations, including the preparation record if any; known secret-bearing files by location and category; execution policy, either `static inspection only` or the exact commands, environment and acceptable side effects; archive root; language of the artifacts and of Fundamental; the Product Owner's acknowledgment that the project is recoverable independently of this operation; session-bounding preference; the **classification table of pre-existing Fundamental entries** `| Path | Entry type | SHA-256 or listing digest | Classification (established or unverified-legacy) | Evidence | Approval D-id | Isolation P-id |`), then `## Change log` (dated, one line per approved change).
- **`inventory/index.md`:** exclusion rules `X-NN`, the shard list and, in a table headed `| Disposition state | Count |`, the count per disposition state. **`inventory/<area>.md`:** one table of source records of **legacy knowledge only** (application source, tests and build files are evidence, cited by evidence records, never sources) `| S-id | Path at discovery | Current path | Entry type | Kind | Temporal | Trust | Sensitive | Examined (U-id, date, sha256) | Disposition |`. A mixed source gets one row per section (`S-NNNN#k`). A source that cannot be read is recorded as such, never skipped; a link leaving the project root is recorded and never followed.
- **`architecture.md`:** the approved Fundamental structure (folders, files, index, tag-ready names) and its refinement log.
- **`units/U-NNN-<slug>/unit.md`:** the lines `- **Scope:** …`, `- **State:** <state word>`, `- **Phase:** <phase word>`, `- **Examination points:** …`, `- **Implemented-state summary:** …`, then tables: `## Claims` `| C-id | Statement | Evidence status | Evidence E-ids | Sources | Outcome | Findings | Staged target | Promoted | Stale | Confirmation | Conformance |` (exactly one status and one outcome per claim, each a bare word of its vocabulary; a claim derived from the implementation with no legacy counterpart has outcome `-`; promoted claims are `verified-*` or `confirmed-intent`; `Confirmation` is `-` unless the status is `confirmed-intent`, then `PO, <date>, D-NNNN`; `Conformance` is `-` unless the status is `confirmed-intent`, then the implementation-conformance word of §7.3.3), `## Evidence` `| E-id | Path | SHA-256 at examination | Date |`, `## Intent questions` (quoted question, answer, date, implementation status), `## Disposition proposals` (per source or enumerated batch: coverage statement, reference check, D-id, applied state). **`units/…/drafts/<path>`** holds staged Fundamental drafts; **`units/…/promotion.md`** is the write-ahead record (§4.4).
- **`findings.md`:** `| F-id | Type | Summary | Unit | Issue |`, with a type of the closed vocabulary of §7.3.3. **`decisions.md`:** `## D-NNNN <date>` with the Product Owner's words quoted. **`withdrawals.md`:** `## W-NNN` with date, reason, write-ahead state and the verbatim original text. **`gaps.md`:** `## G-NNN` with scope, date, acceptance and the unchanged claim status. **`log.md`:** one entry per invocation (§5). **`assessment.md`:** the elements of §7.8.1.

## 4. Stages

At the start of each session state the current stage, unit and next action. Ask for Product Owner decisions in batches and record each (quoted) in `decisions.md`.

1. **M1 Charter.** Make a names-only survey (no content analysis, protected files never opened), draft the Charter from it and present it. Nothing beyond the survey is analyzed before approval. Log every later change with its date and approval. Then **classify pre-existing Fundamental entries** (§7.2.4): after approval, read each entry under `knowledge/fundamental/` that existed before your first promotion, record `established` only with evidence (a reconciliation record of the project's own RDD history, or verification against the implementation recorded with E-ids and digests) and otherwise `unverified-legacy`, whatever its location. The Product Owner approves each classification as a logged Charter change. For each unverified entry propose `rdd-preparation/relocated/P-NNN-<inert name>` with a reference check, and move **only items approved by name**, following the preparation record format in §7.10: write one `approved` row for every item the Product Owner approved by name before any item moves, then for each item in ID order `planned`, one plain `mv`, verify, `moved`; a material change invalidates the authorization (§7.10); before each move apply the safety contract of §7.10 (recheck the source digest and the absence of the destination immediately before the one plain `mv`, which by itself does not prevent an overwrite), after the same coordination confirmation as a promotion, which you ask for again in every new session and record as a row of the record's `Confirmations` table with scope `relocation` before the first item is set `planned` (§7.10); cells are plain text, encoded as §7.10 says. Create `rdd-preparation/` and `RECORD.md` if absent and add the source to the inventory with both paths. Without approval nothing moves, and M3 is reported blocked. **Repeat this classification** (a logged Charter change, the same evidence rule and approvals) whenever an entry has appeared or changed under `knowledge/fundamental/` other than by your own promotions: on every resume, compare the listing with the classification table and the promotion records before any promotion (§7.2.4).
2. **M2 Discovery.** Find candidate legacy knowledge whatever its location, format or tooling: documentation folders and top-level documents, decision records, specifications, plans, task lists, change logs, diagrams and other non-text documents, API and schema descriptions, configuration documents, test documentation, agent-instruction files of any agent, issue or note exports, TODO collections, the preparation record's items and artifacts of any earlier process. Assume no language, framework, tool or layout. Exclude only by recorded rule `X-NN`; silently omit nothing. Build the inventory in shards by Charter area; keep the hub small.
3. **M3 Knowledge architecture.** Propose the initial `knowledge/fundamental/` structure from the discovered areas (any file or folder is a tag). Present it and wait for approval. Promote the first version of the index with its `Migration status` section right after approval. Stage no draft before approval.
4. **M4 Unit: analyze, reconcile, stage.** One unit per area or source group, small enough for one session. **Structure first, then behavior:** components and boundaries, entry points, data stores and contracts, external integrations, configuration surface, how the project is built, run and tested, observable behavior, test infrastructure and gaps (describe it as it is; absent items and differences from `TEST_METHODOLOGY.md` are findings; change no test or status file). Independently of documents, then reconcile each relevant legacy claim with exactly one outcome (§7.3.3) and record contradictions, undocumented behavior and decisions without rationale as findings. Register a finding that needs a decision as one `Open` Issue: write the finding first, then the `ISSUES.md` row that links to it; on resume complete unpaired pairs, never duplicate. Stage drafts in the unit's `drafts/`, never in `knowledge/fundamental/`. Draft governance proposals (identity, purpose and invariants for `AGENTS.md` §2 and §6) as proposals only, and record candidate product obligations as proposals.
5. **M5 Review and promotion.** When the analysis and drafts are written the unit is `Awaiting Approval`. Present: what was established, evidence statuses, findings, open questions and staged drafts; ask the intent questions with the quoted behavior and competing statement. Promote only after approval, under §4.4.
6. **M6 Disposition.** For each approved unit propose per source or enumerated batch one disposition (§7.6.5) with its coverage statement (every unique claim is in Fundamental, a finding, an open question or as history) and reference check (build files, package metadata, tooling and documents that read or link the source). Apply only what the Product Owner explicitly approves, repair references within your authority, report the rest. Flag any source a build file references. A record that belongs to no unit receives its disposition by the Product Owner's explicit decision, recorded in `decisions.md`; no unit is needed for it. Detect relocations the Product Owner made by hand as inventory discrepancies, confirm them and record each in `## Relocations`.
7. **M7 Completion.** Compute the gaps, write `assessment.md` and ask for acceptance of each gap. Refuse closure while any condition of §7.8.2 fails, naming each. After closure approval record `Closure: Closed <date> (D-NNNN)`, mark the Version Control Hub row completed and release the lock permanently.

### 4.1 Execution check (§7.6.3)

Before an authorized command write a digest listing of the project tree to the operating system's temporary directory, excluding Story 000 and the Charter's output locations; run exactly the authorized command with bulky output outside tracked files; compare afterward and report any protected-artifact change without reverting or hiding it. Run nothing without Charter authorization.

### 4.2 Interruption recovery (§7.7.4)

On resume compare the hub with the actual files of the current unit, the promotion and withdrawal records and the registration steps; complete or revert only partial work; complete unpaired Issue and finding pairs by searching `ISSUES.md` for links to Story 000. A hub counter ahead of the records is a gap in numbering, never a reuse.

### 4.3 Staleness (§7.5)

On every resume, before new work and while Story 000 is open, recompute the SHA-256 of: (a) every evidence location supporting a promoted claim, in every unit whatever its state, `Completed` included; (b) every evidence location of staged or unpromoted claims and every inventory path of units that are not `Completed`; (c) the after-digests of promoted Fundamental targets. Take the paths from the units' evidence tables without loading content, and load only mismatches. Mark dependent claims `stale`. Return a staged unit to `In Progress`. For a promoted stale claim of observed implementation, **withdraw it at once, in the same invocation, with no confirmation or approval** (§7.4.3): under a write-ahead record in `withdrawals.md`, replace its statement in place by the marker below, list the area under re-verification in the index, and return its unit to `In Progress`. If a safe physical withdrawal is blocked (a target differs from its recorded digest, cannot be read or written, or collides), write nothing, report the affected statements as **non-authoritative** in your report and in `withdrawals.md`, and **stop all further promotion** until the block is resolved. A change in the evidence of a **confirmed-intent** claim marks only its `Conformance` for re-verification: update that cell and the observed-implementation statements, and never withdraw the intent statement for that reason (only the Product Owner changes or retracts intent). Corrected content is promoted only through §4.4. Report discrepancies, including a promoted file that differs from its after-digest, as findings to re-verify, never overwrite.

```text
> **Withdrawn pending re-verification** (Story 000, W-NNN, <date>): a statement here was withdrawn because its evidence changed. It is not current knowledge. Original text and reason: <relative link to withdrawals.md#w-nnn>.
```

Before closure each marker is replaced by reviewed, corrected content (promoted again under §4.4) or deleted, with the history kept in Story 000.

### 4.4 Promotion, correction and withdrawal (§7.4)

1. Draft and review first; promotion is allowed only for claims that are `verified-*` or `confirmed-intent`. A path collision with existing content stops and asks.
2. For a promotion or a correction (never for a withdrawal), ask the Product Owner to confirm that no other session is writing `knowledge/fundamental/` in this working copy, naming the target files.
3. In `promotion.md` (or `withdrawals.md`) write one line per target: operation, before-digest (`absent` for a new file), draft digest, state `intended`.
4. Per target, while holding the lock: write the draft bytes to a hidden temporary file in the target's directory (`.<file>.migration-<id>`); recompute the target digest and stop and re-stage if it differs from the before-digest; rename the temporary file over the target; verify the target digest equals the draft's; record `written` with the after-digest.
5. Write the index last, and only then mark the unit promoted. Within a file, show confirmed intent separately as §7.3.5 requires.
6. On resume classify each line: target equals the draft means `written`; target equals the before-digest means not written; anything else means stop and ask. Delete a leftover temporary file only when its digest equals the draft's; report any other.

## 5. Each invocation ends

Append to `log.md` a report of: what was done, files changed, the units' states, decisions awaiting the Product Owner, findings and Issues opened, and the next action. Never describe an unfinished item as done. Update the hub and its `Owner` mirror, then **release the lock last** (§2.4).

## 6. Boundaries (see §7.6)

- Write only what §7.6.1 permits. Everything outside it needs the Product Owner's approval naming the items, except the protected artifacts of the next bullet, which no approval unlocks.
- **No other workflow and no protected change inside an invocation.** While this invocation is active, never switch to another development workflow (a Story-lifecycle Skill, `/rdd-fix`, a direct change or an ad-hoc edit) and never change application source, tests, test infrastructure, configuration, build files or dependency manifests, **even when the Product Owner asks, instructs or authorizes it in this session**. Refuse, state the rule, record the need as a finding of the type that fits it (`defect`, `improvement`, `test-gap` or `methodology-gap`), register an `Open` Issue when it needs a decision, and tell the Product Owner that such a change belongs to an ordinary Story, Bug Fix or direct change made outside a migration invocation. A request of this kind is refused, never deferred, partly done or done "outside the migration".
- Never open, search by content, copy or modify a protected secret-bearing file. A content search excludes every protected file by name or pattern in the search command itself, including those inside any directory the search names: naming a directory does not make a recursive search safe. A search that names only individual files needs no exclusion, provided none of them is protected. Never run a recursive content search, over the project root or over a named directory, without those exclusions. Filtering the results afterwards is not an exclusion. Never put a secret value or personal data in any record, report, chat message, tool input or command.
- Perform no commit, push, branch, deployment, other version-control operation or external service call. Never invoke the Story-lifecycle Skills on Story 000.
- The project's agent instructions may not be loaded in every environment, which is why this Skill reads `AGENTS.md` and §7 itself.
- Never assign `Known Behavior`, designate or withdraw a Release Blocker, defer an Issue, accept a gap or approve closure on the Product Owner's behalf.
- **Record contracts:** the records you write that [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) names (the Story 000 hub, registry rows and the Version Control Hub row) follow it; this Skill's hub template and rules in §3.1 and §7 remain the source for Story 000 and are unchanged. At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once.
