# 004-superstory — Specification

Status of this document: **Approved** by the Product Owner on 2026-12-22, with the correction on Documented Fixes that this text incorporates. Decisions: section 12. Evidence: [research-notes.md](./research-notes.md).

## 1. Overview

A **Superstory** groups related Stories under one goal. It is a folder in a version's `stories/` with one file of its own, its hub. Its **parts** are ordinary, complete Stories nested in that folder. The hub holds the goal, the shared decisions, the list of parts with order, dependencies and status, and the current state, so that a new chat can continue without the old one.

This Story delivers the methodology, the Skills, the record contract and the reading of it by Core and `rdd validate`. Studio's display and commands are a second Story, which ships in the same Toolkit release and is registered only when the Product Owner asks.

## 2. Problem Statement

A large goal often turns out to need several Stories. RDD keeps Stories as a flat list, so the goal, the order, the dependencies and the shared decisions live in a chat and are lost with it. In a real project, "replay a full league season" began with an audit that found two fixes and another Story that had to come first.

## 3. Goals

1. A new chat, with any supported agent, can continue a Superstory from its files alone.
2. Parts keep every existing rule, approval and artifact of a Story.
3. Projects without a Superstory see no change.
4. No new mechanism where an existing rule can be extended.

## 4. Scope & Out of Scope

**In scope**

- The rules in `DEVELOPMENT_METHODOLOGY.md`, and the sentence in `AGENTS.md` (this repository's copy and the distributed template) that says where a Story lives. The Product Owner approves the exact text of the `AGENTS.md` change.
- Two new Skills, and the changes to the existing Skills that name a Story's path, number, parent table, Sandbox case, release or rename; and `rdd-fix` and `rdd-reconcile-fix`, for a fix that a Superstory lists.
- The record contract for a Superstory hub, its reading by Core and its check by `rdd validate`.
- What Studio receives from Core, so that nested Stories are counted and a Superstory is not reported as a Story.
- A new methodology version. The Product Owner supplies its number when it is frozen (`3.1.0` is suggested).
- Public Documentation under PM-1.

**Out of scope**

- **Studio's display and commands**, a separate Story. No Toolkit release contains this Story without it: a drawing for a Superstory, recognition of nested Stories and their documents, the actions board for nested Stories and none for a Superstory, nested targets, terminal names, faster refresh for nested hubs, and buttons for the two new commands.
- A Superstory inside a Superstory; a part in another version's Superstory; Story 000 as a part.
- Any automatic start of a part, scheduler, lock or notification.

## 5. User Stories

- As a Product Owner with a large goal, I agree on its parts and their order once, and see at any time what is done, what runs and what waits for me.
- As a Product Owner who starts a new chat, I name the Superstory and the agent continues without my retelling anything.
- As a Product Owner, I add a part when work reveals one, and remove one that is no longer needed.
- As a developer with one agent and one chat, I can do all of it sequentially.

## 6. Functional Requirements

### Structure and identity

- **FR-001** A Superstory is the folder `knowledge/ongoing/<version>/stories/<NNN>-<name>/`, numbered in the same sequence as the version's Stories. Its only own file is the hub `<NNN>-<name>.md`. It has no specification, plan, Sandbox, tasks, implementation or Reconcile, and no own code.
- **FR-002** A part is a complete Story at `knowledge/ongoing/<version>/stories/<NNN>-<superstory>/<NNN>-<story-name>/`. That full path is its identity. All Story rules apply to it unchanged unless this specification says otherwise.
- **FR-003** Parts are numbered from `001` inside their Superstory. The next number is the highest number **in the parts table** plus one, because an approved part may have no folder. A number is never reused, also after a removal. In distributed development the Orchestrator allocates part numbers, as it does Story numbers.
- **FR-004** Nesting is one level. A request to create a Superstory inside a Superstory is refused with that reason.
- **FR-005** A part's Sandbox case mirrors the nesting: `<version>/<NNN>-<superstory>/<NNN>-<story-name>/` under the Sandbox root.

### The hub

- **FR-006** The hub holds, in this order: the fields `Name`, `Version` and `Closure`; the **goal**; the **shared decisions**, each with its date; the **parts table**; and the **current state**. The parts table lists the parts in their intended order, with number and name (linked to the part's hub once it exists), dependencies and status.
- **FR-007** A part's status is exactly one of:

  | Status | Meaning | Source |
  |---|---|---|
  | `Proposed` | Waits for the Product Owner's approval of this part | the table |
  | `Not Started` | Approved; no folder yet, or every stage `Not Started` | the part's hub, when it exists |
  | `In Progress` | Some stage has begun and Reconcile is not `Completed`. A paused part carries an annotation (FR-027) | the part's hub; the pause, the table |
  | `Completed` | The part's `6. Reconcile` reads `Completed` | the part's hub |
  | `Removed` | The Product Owner removed or declined it; the annotation gives the date and reason | the table |

- **FR-008** Authority is divided. A part's own hub is authoritative for its stages, and the table copies them. The table is authoritative for which parts exist, their order and dependencies, for `Proposed` and `Removed`, and for a pause.
- **FR-009** Dependencies name other parts by number, and fixes by their Issue or Release Blocker ID. A fix is **listed** in the hub when a row's dependencies name its ID, so a fix without an ID is registered as an Issue first. Fix workspaces stay in the version's `fixes/`.
- **FR-010** The current state has at most one line for each part or listed fix that runs or waits: what is being done, or what is needed from the Product Owner. It is overwritten, never kept as a log, and nothing that must survive is recorded only there. A session changes only the line of the part or fix it works on.
- **FR-011** Every command that works on a part reads the Superstory hub first. A conflict between a shared decision and a part's own artifact is taken to the Product Owner. When a shared decision changes, the agent names the parts whose approved documents it affects.

### Telling it apart, status and closure

- **FR-012** A hub with a `## Parts` section and no `## Stages` section is a Superstory hub. A hub with both is ambiguous. A hub with neither is read as a Story with missing stages, as today. The folder name carries no marker.
- **FR-013** The Superstory's closure is the field `Closure`: `Not Closed` or `Closed <date>`. This extends the way Story 000 already records closure. No stage and no file records it.
- **FR-014** The closure condition holds when every row of the parts table is `Completed` or `Removed` and at least one is `Completed`. A `Proposed` row prevents it, and so does an approved part without a folder. If every row is `Removed`, the agent asks the Product Owner whether to close it. An empty table never closes.
- **FR-015** The condition is evaluated after a part is reconciled, added, approved, declined or removed. When it holds, `Closure` is set without another approval. When it stops holding, `Closure` returns to `Not Closed`.
- **FR-016** The version's Stories table has **one row for the Superstory** and none for its parts. It reads `Completed` only while `Closure` reads `Closed`.
- **FR-017** Closing a Superstory resolves no Issue, settles no Release Blocker and makes no statement about release readiness. An open problem that the hub names is reported at closure.

### Commands

- **FR-018** `/rdd-superstory` creates a Superstory: it discusses the goal, proposes the parts with order and dependencies, and writes nothing before the Product Owner approves. It then writes the hub with all approved rows, and the version's row. A part's folder is created when that part is registered or specified, not before.
- **FR-019** The same command, given an existing Superstory, changes its goal, shared decisions, order, dependencies or parts, each on the Product Owner's approval.
- **FR-020** Every new part needs approval of that specific item. A request in which the Product Owner names the part is that approval. A part the agent suggests is written as `Proposed` and gets no folder until it is approved.
- **FR-021** `/rdd-sync-superstory` refreshes the statuses from the parts' hubs, the links, the closure and the version's row, and removes the current-state lines of finished parts. It preserves every annotation of a pause, a removal or a move. It drops a pause only when the part's hub reads `Completed`, and reports that. A second run changes nothing. It creates no part or folder, approves, removes, pauses and resumes nothing, and never performs or completes a stage of a Story or a fix.
- **FR-022** `/rdd-register-story` and `/rdd-specify` accept `--superstory <identity>`. They use the matching approved row, or add a part under FR-020, and create the part's folder. The parent table is the Superstory's instead of the version's.
- **FR-023** The other stage commands accept a part's path as they accept a Story's. Any stage command given a **Superstory's** path stops, says that it is a Superstory and lists its parts.
- **FR-024** A command that changes a part's status updates that part's row and line in the hub in the same invocation and keeps an existing annotation that still applies. `/rdd-reconcile` does it in this order: the part's hub, the row, `Closure`, the version's row. `/rdd-fix` and `/rdd-reconcile-fix` keep the line of a listed fix.

### Order of work

- **FR-025** Documents of independent parts may be prepared in parallel. A part whose dependencies are not finished may also be documented when the Product Owner asks for it.
- **FR-026** While a Superstory is not closed, **one implementation runs at a time** among its parts and its listed fixes.
  - A part holds this place from the start of its Implement stage until its Reconcile is `Completed`, it is paused or it is removed.
  - A listed Direct Fix holds it from its first correction until its own verification is complete. A listed Documented Fix holds it until `/rdd-reconcile-fix` has completed and its workspace is removed. The Product Owner can stop either earlier, which frees the place but does not finish the fix. Investigating a fix without changing the product is always allowed.
  - A command that would start a second implementation stops, names what is running and asks the Product Owner. What is running is read from the parts' hubs, the pauses, the fix workspaces and the current state. When a listed fix is still `Open` in its registry and neither its workspace nor the current state says whether it runs or waits, the agent asks the Product Owner before it starts anything.
  - A defect corrected within a part's own implementation stays in that part, as today.
- **FR-027** Only the Product Owner's explicit decision **pauses** a part, at a stable checkpoint, so that another part or a fix can go first. A fix found during a part's implementation that must come first uses the same pause and is then a standalone Bug Fix.
  - The pause is recorded in the parts table as an annotation of the part's status, for example `In Progress (paused 2026-12-22: the match engine cannot replay penalties; waits for 003)`, with its date, its reason and what it waits for. What it waits for is also added to the part's dependencies.
  - The part's stages, checked slices, evidence and failed-attempt counts are unchanged.
  - The part resumes when the Product Owner asks for its implementation or Reconcile again, no other implementation is running, and what it waited for is finished (FR-029). The annotation is then removed.
- **FR-028** Each time `/rdd-implement` begins or continues work on a part, it first checks the part's documents against the current code and Fundamental. It does not repeat the check between slices of one invocation.
  - The check is proportional: it covers the places the plan and the remaining slices rely on, not the whole project. When nothing relevant changed, one recorded line is enough. It needs no version control.
  - If something no longer holds, the agent stops and returns to the existing stage and approval that owns it.
  - Test evidence that a change has made stale is produced again under the existing rules, also when a part was paused after its Full Tests.
- **FR-029** Implementation of a part whose dependency is unfinished stops and asks the Product Owner. A part is finished when it is `Completed`. A fix is finished when its Issue or Release Blocker is `Resolved` and no fix workspace exists for it. A Documented Fix is therefore finished only after `/rdd-reconcile-fix`, when Fundamental holds what it changed; a Direct Fix has no workspace and nothing to reconcile. A `Removed` dependency is unfinished until the Product Owner decides about it.
- **FR-030** FR-026 only narrows the existing rule on concurrent builders, and only for the parts and listed fixes of one Superstory. Other Stories and unlisted fixes may still be implemented at the same time in separate worktrees, and every session that writes concurrently still follows the existing isolation rules.
- **FR-031** All of it works in one chat, sequentially, with any supported agent. Parallel sessions are optional, and no rule or Skill relies on a feature of one agent.

### Removing a part

- **FR-032** Only the Product Owner removes a part. Its row stays as `Removed`; its folder, if any, stays in place as history with its stages unchanged. No command continues a removed part. The Product Owner can restore it, and its status then follows its hub again.
- **FR-033** If implementation had begun, the agent first reports which code already exists and which parts depend on the part. The Product Owner's decision on that code is recorded with the removal. Removal never reverts code.

### Version operations

- **FR-034** `/rdd-release-version` treats a Superstory by its parts:
  - closed: it stays in the released version;
  - no part completed and none with implementation begun: the whole folder moves, like a Story that has not started;
  - otherwise it is **divided**: the destination gets a Superstory folder with a hub copied from the source and an `Origin Story` link; parts without begun implementation move there; `Completed` and `Removed` parts stay.
- **FR-035** For parts whose implementation has begun and that are not reconciled, paused ones included, the Product Owner makes one Copy or Leave decision for the Superstory. **Copy** copies them, as for a Story, with a pause and its annotation. **Leave** leaves them in the source; their destination rows read `Removed`, annotated as left in the source version and linked, so the destination Superstory does not wait for them. The agent names the moving parts that depend on them. If nothing would move, the Superstory stays whole in the source.
- **FR-036** The destination hub lists every part. `Completed` rows link to the released version. In the source hub, rows of moved parts say where they went. The Superstory gets a new number in the destination, as a Story does; part numbers do not change.
- **FR-037** `/rdd-rename-version` also updates the `Version` field of Superstory hubs and of their parts' hubs. Its other rules already apply at any depth.

### Records and validation

- **FR-038** The new methodology version's contract set defines the Superstory hub: `Closure`, `Name`, and the parts table with its closed set of statuses. Earlier versions' sets do not change.
- **FR-039** Core reads a Superstory by that contract, and each nested folder of the form `<NNN>-<name>` (not `000`) as a Story. It looks for nested Stories only inside a Superstory, never inside a Story, and never deeper.
- **FR-040** `rdd validate` reports the form of Superstory hubs and nested Stories as it does for Stories: warnings only, exit code unchanged. It compares no document with another; only `/rdd-sync-superstory` compares the table with the parts.
- **FR-041** Studio's records message carries nested Stories by their path and does not carry a Superstory as a Story. The count of Stories not closed, shown before a release, therefore includes nested Stories.

### Turning a Story into a Superstory (last, separable slice)

- **FR-042** `/rdd-superstory` given an ordinary Story whose Implement stage is `Not Started` can turn it into a Superstory on the Product Owner's approval. The folder and its number stay. The Story becomes part `001` with its files, stages and approvals unchanged, and its Sandbox case moves with it. This is an authorized relocation: the hub records the part's former path. Structural links to the Story are repaired to point to the part by the link rules of `/rdd-rename-version`, except the version's row, which stays with the Superstory; occurrences that cannot be classified are reported. Every other Story is refused with the reason. No other requirement depends on this one, so the Product Owner can drop it if it endangers v3.1.

## 7. Business Rules

- **BR-1** The methodology defines the workflow. Application code reads records, enforces nothing, and no command depends on a record being readable.
- **BR-2** A status that cannot be read is reported and never guessed. It prevents closure.
- **BR-3** A Superstory in a `Released` version is not changed, apart from the link repairs that existing rules allow.
- **BR-4** Lifecycle approvals are not merged: approval of a Superstory or a part's row approves no specification, plan or tasks.

## 8. Non-Functional Requirements

- **NFR-1** For a project without a Superstory, `rdd validate` gives the same output, Studio receives the same records, and every command behaves as before.
- **NFR-2** The always-loaded `DEVELOPMENT_METHODOLOGY.md` (93,280 characters) grows by at most 6,000 characters. Procedures go into the Skills. (Approved limit; see Issue `Q-077`.)
- **NFR-3** The hub stays short: it links to parts and does not repeat their requirements or history.
- **NFR-4** No lock file, sidecar file, cache, daemon or new configuration.
- **NFR-5** Data: only project-owned Markdown. No personal or sensitive data, and nothing leaves the machine.

**Product obligations.** **PM-1** applies: 32 of 40 public pages declare a source this Story changes and need their check, and about twelve change in substance ([notes, section 6](./research-notes.md#6-public-documentation-pm-1)). The impact check shows no drift today. **PM-2** adds no work: this Story produces no presentation release.

## 9. Acceptance Criteria

- **AC-001** (FR-001 to FR-005) Following the Skills on a sample project gives the stated paths, numbers and Sandbox paths; the next part number is right when the highest part has no folder and when it was removed; a nested Superstory is refused.
- **AC-002** (FR-006 to FR-011, FR-031) A fresh agent session, given only the Superstory's path, states the goal, shared decisions, order, what runs, what is paused and why, what waits for the Product Owner and the next action, all matching the files.
- **AC-003** (FR-012, FR-038, FR-039) Core reads a hub with parts only, stages only, both and neither as Superstory, Story, ambiguous and Story with missing stages. A numbered folder inside an ordinary Story is not read.
- **AC-004** (FR-013 to FR-017) Closure is set for all `Completed` and for `Completed` plus `Removed`. It is not set with a `Proposed` row, an approved part without a folder, a paused or unreadable part, only `Removed` rows or an empty table. Adding a part to a closed Superstory in development removes the mark and resets the version's row.
- **AC-005** (FR-018 to FR-020) Before approval no file exists. After it, the hub lists every approved part. A part suggested by the agent stays `Proposed`, without a folder.
- **AC-006** (FR-021, FR-024) From each interruption point in section 10, one sync gives the correct hub and version row, a second changes nothing, and no part's file is ever changed. A pause annotation is unchanged after a sync, also when the current state has been overwritten or emptied.
- **AC-007** (FR-022, FR-023) `--superstory` creates the part in the right place and updates the Superstory's table, not the version's. Each stage command refuses a Superstory's path and lists its parts.
- **AC-008** (FR-025, FR-026, FR-030) Documents of two parts can be prepared in parallel. While a part is being implemented, a second part and a listed fix are both refused; while a listed fix is being implemented, a part is refused, and so it is while a verified Documented Fix is not yet reconciled. An unlisted fix, an unrelated Story, the investigation of a listed fix and a defect within the part's own scope are not refused. With a listed fix still `Open` and no record of whether it runs, the agent asks first.
- **AC-009** (FR-027) Without the Product Owner's decision nothing is paused. After it, the table shows the date, reason and what the part waits for; the other part or fix can be implemented; and the paused part resumes only after that, with its slices, evidence and failed-attempt counts intact and the annotation removed.
- **AC-010** (FR-028, FR-029) The check runs at the first start, at a later invocation and after a pause, also when no other part was reconciled. It finds a relevant change made by a fix or an unrelated Story, returns to the owning stage, and leaves one line when nothing relevant changed. An unfinished or removed dependency stops the implementation. A `Resolved` fix whose workspace still exists is unfinished; a `Resolved` Direct Fix, and a `Resolved` fix whose workspace `/rdd-reconcile-fix` has removed, are finished.
- **AC-011** (FR-032, FR-033) A removed part keeps its folder and stages, is not continued by any command, and can be restored. Removal after implementation began records the decision about the code and reverts nothing.
- **AC-012** (FR-034 to FR-036) For a closed, an unstarted and a divided Superstory, with Copy and with Leave, and with one part paused while another is being implemented, the result matches the stated folders, numbers, rows, annotations and links, and the destination Superstory can still reach closure.
- **AC-013** (FR-037) After a version rename no Superstory or part hub names the old version in its `Version` field, and all repaired links resolve.
- **AC-014** (FR-038 to FR-040, NFR-1) `rdd validate` gives no warning for a well-formed Superstory with parts, a paused one included; a warning and exit 0 for a malformed status in the table or in a nested hub; and unchanged output for the existing projects used in tests.
- **AC-015** (FR-041) The records message holds the nested Stories and no Superstory; the count of Stories not closed includes an unfinished nested Story.
- **AC-016** (FR-042, separable) A converted Story keeps its folder name, stages, approvals and content; links resolve to the part or are reported; a Story with implementation begun is refused.
- **AC-017** (NFR-2, NFR-4, PM-1) The size limit holds, no new kind of file appears, and the affected public pages are checked, updated and valid.

## 10. Edge Cases

| Case | Behavior |
|---|---|
| Creation interrupted after the hub, before the version's row | Sync adds the version's row. Parts without folders are normal |
| Part registration interrupted | The approved row remains; the same command completes the folder |
| Reconcile of the last part interrupted **before** its Reconcile cell is `Completed` | The part is not closed. Sync leaves it `In Progress` and says that `/rdd-reconcile` must be continued |
| The same, **after** the cell, before the row or closure | Sync sets the row, the closure and the version's row |
| Hub and parts disagree on a status | The part's hub wins; sync corrects the copy and reports the change |
| A nested folder without a row | Reported; the Product Owner decides whether it is a part. Never added automatically |
| A row beyond `Not Started` whose folder is gone, or a hub that cannot be read | Reported; the row is not changed and closure is not set |
| Two sessions update one hub in one working copy | Each re-reads the hub immediately before writing and changes only its own row and line. If one write is still lost, sync restores the statuses |
| Two sessions on different branches | Git shows the conflict. Keep both parts' rows with their annotations, then sync. The goal, shared decisions and part list are resolved by the Product Owner, not by sync |
| During a part's implementation, a defect is found outside its scope that must be fixed first | The Product Owner pauses the part; the fix is registered, added to the part's dependencies and implemented as a standalone Bug Fix; when it is finished (FR-029), the part resumes with the check of FR-028 |
| The same, but the fix can wait | The fix is registered. If it is listed in the hub, it starts after the part has finished or is paused |
| A listed Documented Fix changed how statistics are counted; it is verified and its Issue is `Resolved`, but it is not reconciled | Fundamental does not hold the new rule yet, so no part starts or resumes. The agent names `/rdd-reconcile-fix`, which the Product Owner invokes |
| `/rdd-reconcile-fix` cannot be completed and keeps the workspace | The fix keeps its place and stays unfinished until it is reconciled or the Product Owner stops it |
| A Documented Fix is reconciled, but its Release Blocker is not settled | The place is free. A part that depends on it still stops and asks, because only the Product Owner settles the blocker |
| A listed fix stops at its failure limit | It holds its place until the Product Owner stops it or directs further work. Its failed attempts still count |
| The current state is lost or overwritten while a part is paused | The pause stays in the table. A fresh session still sees the reason and what the part waits for |
| The current state is lost while a listed fix without a workspace is being implemented | The registry still shows the fix as `Open`, so the agent asks before it starts a part |
| Two paused parts wait for each other | The agent reports the circle and asks the Product Owner which goes first |
| A part is paused after Implement is `Completed`, before Reconcile | Allowed. When it resumes, Reconcile requires current evidence, so tests affected by the change in between run again |
| The part that a paused part waits for is removed | The paused part does not resume by itself; the Product Owner decides about the dependency (FR-029) |
| Unchanged Studio (until the second Story) | The Superstory looks like a Story without information, its board offers the six stage commands, and FR-023 makes each stop. Nested Stories look like ordinary folders. States of nested Stories can lag by up to 20 seconds in the release count |
| Older Toolkit | No recorded states for the whole project, as with every new methodology version |

## 11. Dependencies

- Existing record contracts and reader (Story `v2/006`), the rename rules (`v2.1/010`) and release rules.
- **Studio's Story** must ship in the same Toolkit release. It is not registered; the Product Owner asks for it.
- The three other Stories of v3.1 are unfinished and flat; none is changed. Story 001 also changes methodology text, so the freeze of the next methodology version must be coordinated with it.
- Related Issues, neither resolved nor changed here: `Q-047` (link classes a rename cannot repair), `Q-077` (size of the always-loaded methodology).

## 12. Decisions and Open Questions

**Open questions:** none.

**Decided by the Product Owner on 2026-12-22,** after the draft of the same day:

| Question | Decision | Where |
|---|---|---|
| Q-1 One part at a time | A part can be paused, on the Product Owner's explicit decision only. One implementation at a time includes listed fixes. The check before implementation is always made, proportionally. A pause is recorded durably in the parts table and preserved by sync | FR-021, FR-026 to FR-028 |
| When a listed fix is finished (correction given with the approval) | A Documented Fix only after `/rdd-reconcile-fix` has removed its workspace, and it keeps its place until then; for a Direct Fix `Resolved` is sufficient | FR-026, FR-029 |
| Q-2 Leave at a release | The destination row reads `Removed`, annotated and linked to the source version | FR-035 |
| Q-3 A removed part with a folder or code | The folder stays as history; the Product Owner decides about the code; nothing is reverted silently | FR-032, FR-033 |
| Q-4 The split | Studio is a second Story in the same Toolkit release, registered only on request | Section 4 |
| Q-5 Turning a Story into a Superstory | Included as the last, separable slice; it may be dropped if it endangers v3.1 | FR-042 |
| Q-6 Names | `/rdd-superstory` and `/rdd-sync-superstory` | FR-018, FR-021 |

These labels are local to this document and are not Issue identifiers.
