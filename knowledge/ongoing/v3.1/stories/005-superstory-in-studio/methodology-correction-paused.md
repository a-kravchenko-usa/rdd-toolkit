# Methodology correction: the status `Paused` — proposal

**Status (2026-12-23): changes 1 to 18 approved by the Product Owner and applied. All thirteen agent checks passed, the thirteenth in a corrected form, after its first version proved wrong ([section 6](#6-application-and-agent-sessions-2026-12-23)).** It is separate work outside Story 005 and a condition for starting its Implement ([specification, section 11](./01-spec.md#11-dependencies)).

## 1. Identity and size

| | Before | After |
|---|---|---|
| Methodology version | `3.1.0`, in no published Toolkit | `3.1.0` |
| Resource-set identity | `9ad15ed58ccf9538c8c2c3dde6c6e97f318915c3b190cc7483ed431c5f81e2c7` | `935c3cfcc07be9f02bfe623bc28e01b10d984498520ebd45ad7473317ed44d7b` |
| Growth of `DEVELOPMENT_METHODOLOGY.md` | 5,996 of 6,000 characters | 5,999 of 6,000 |
| Structural rule set | `9060e6ce…6eaf` | unchanged |
| Update location set | `cb3ab98a…9350` | unchanged: no file is added or removed |

Computed on a copy outside the repository; the same calculation gives the recorded identity for the current text.

## 2. Exact text

### 1. `DEVELOPMENT_METHODOLOGY.md`: Status

Before:

````text
`Completed`: Reconcile is. `Removed`: removed or declined by the PO, with date and reason. A part's own hub is authoritative for its stages, and the table copies it; the table is authoritative for the list, order, dependencies, `Proposed`, `Removed` and pauses.
````

After:

````text
`Paused`: in progress, stopped by the PO. `Completed`: Reconcile is. `Removed`: removed or declined by the PO, with date and reason. A part's own hub is authoritative for its stages, and the table copies it; the table is authoritative for the list, order, dependencies, `Proposed`, `Paused` and `Removed`.
````

### 2. `DEVELOPMENT_METHODOLOGY.md`: Pause

Before:

````text
The row records it, for example `In Progress (paused 2026-12-22: <reason>; waits for 003)`, and what it waits for joins its dependencies. Its stages, slices, evidence and failed-attempt counts stay unchanged. The part resumes, and the annotation goes, when the PO asks, the place is free and what it waited for is finished.
````

After:

````text
Its row then reads `Paused (<date>: <reason>; waits for 003)`, and what it waits for joins its dependencies. Its stages, slices, evidence and failed-attempt counts stay unchanged. No command replaces `Paused` until the part is resumed, completed or removed. It resumes when the PO asks, the place is free and what it waited for is finished.
````

### 3. `DEVELOPMENT_METHODOLOGY.md`: Working on a part (shortened, same rules)

Before:

````text
`/rdd-superstory` creates and changes a Superstory; `/rdd-sync-superstory` restores what the hub copies. It can also turn a Story whose Implement is `Not Started` into a Superstory with that Story as part `001`, an authorized relocation.
````

After:

````text
`/rdd-sync-superstory` restores what the hub copies. `/rdd-superstory` creates and changes a Superstory, or turns a Story whose Implement is `Not Started` into one, as its part `001`, an authorized relocation.
````

### 4. `DEVELOPMENT_METHODOLOGY.md`: First paragraph (shortened, same rule)

Before:

````text
; it has no stages, artifacts or code of its own.
````

After:

````text
, without stages, artifacts or code of its own.
````

### 5. `DEVELOPMENT_METHODOLOGY.md`: Identity (shortened, same rule)

Before:

````text
That full path is a part's identity, and every Story rule applies to it unless stated here.
````

After:

````text
That full path is a part's identity, and every Story rule applies unless stated here.
````

### 6. `DEVELOPMENT_METHODOLOGY.md`: A fix stopped earlier (shortened, same rule)

Before:

````text
The PO may stop a fix earlier, which does not finish it.
````

After:

````text
A fix that the PO stops earlier is unfinished.
````

### 7. `DEVELOPMENT_METHODOLOGY.md`: Closure (shortened, same rule)

Before:

````text
It is evaluated whenever a part is reconciled, added, approved, declined or removed, and needs no approval.
````

After:

````text
It is evaluated whenever a part is reconciled, added, approved, declined or removed, without approval.
````

### 8. `DEVELOPMENT_METHODOLOGY.md`: Document check (shortened, same rule)

Before:

````text
it first checks the places its plan and remaining slices rely on against current code and Fundamental, and records one line. What no longer holds returns to the stage that owns it. Evidence made stale is produced again.
````

After:

````text
it first checks what its plan and remaining slices rely on against current code and Fundamental, and records one line. What no longer holds returns to its owning stage. Stale evidence is produced again.
````

### 9. `DEVELOPMENT_METHODOLOGY.md`: Contract C10

Before:

````text
`Proposed`, `Not Started`, `In Progress`, `Completed`, `Removed` |
````

After:

````text
`Proposed`, `Not Started`, `In Progress`, `Paused`, `Completed`, `Removed` |
````

### 10. `rdd-superstory`: Pause a part

Before:

````text
annotate the status with the date, the reason and what it waits for, for example `In Progress (paused 2026-12-22: growth is wrong; waits for Q-001)`, and add what it waits for to `Depends on`.
````

After:

````text
set the status to `Paused`, annotated with the date, the reason and what it waits for, for example `Paused (2026-12-22: growth is wrong; waits for Q-001)`, and add what it waits for to `Depends on`.
````

### 11. `rdd-superstory`: Pause a part, its end

Before:

````text
The pause ends only when `/rdd-implement` or `/rdd-reconcile` resumes the part under the order of work.
````

After:

````text
`Paused` stays until `/rdd-implement` or `/rdd-reconcile` resumes the part under the order of work, or the part is completed or removed.
````

### 12. `rdd-sync-superstory`: What the table owns

Before:

````text
`Proposed`, `Removed` and pauses.
````

After:

````text
`Proposed`, `Paused` and `Removed`.
````

### 13. `rdd-sync-superstory`: Computing a row

Before:

````text
- Otherwise read the part's hub (
````

After:

````text
- A `Paused` row: leave it unchanged with its annotation, although the part's hub reads as in progress. Only when the hub's `6. Reconcile` reads `Completed`, set the row to `Completed` without the pause annotation, and report that.
- Otherwise read the part's hub (
````

### 14. `rdd-sync-superstory`: Annotations

Before:

````text
- Keep every annotation that still applies. Drop a pause annotation only when the part's hub reads `Completed`, and report that.
````

After:

````text
- Keep every annotation that still applies.
````

### 15. `rdd-implement`: Place

Before:

````text
the pauses in the parts table
````

After:

````text
the `Paused` rows of the parts table
````

### 16. `rdd-implement`: Pause

Before:

````text
Then remove the pause annotation; its stages,
````

After:

````text
Then set its row to `In Progress` without the pause annotation; its stages,
````

### 17. `rdd-release-version`: Copy

Before:

````text
COPY copies them into the destination Superstory, with any pause annotation.
````

After:

````text
COPY copies them into the destination Superstory; a `Paused` row stays `Paused`, with its annotation.
````

## 3. What it touches

- **Distributed methodology:** 5 of 20 resources (`DEVELOPMENT_METHODOLOGY.md`, `rdd-superstory`, `rdd-sync-superstory`, `rdd-implement`, `rdd-release-version`), the manifest, and the ledger entry of `3.1.0`, which is replaced instead of a new one added.
- **Development copy in this repository:** the same five texts, the Skills in `.claude/skills` and `.agents/skills`.
- **Code:** one term in the contract data of `3.1.0` (`packages/methodology/src/records/contracts.ts`). The reader itself does not change.
- **Tests and fixtures:** the three pinned identities, the pinned texts and terms of the Superstory tests, and the prepared states with a paused part (`tools/migration-fixtures`).
- **Fundamental:** `methodology/distributed-methodology.md`, and any other statement of the identity, the statuses or the size.
- **Public Documentation (PM-1):** 33 of 40 pages declare a changed source and are checked again; `reference/records` changes in substance.
- **Not touched:** `AGENTS.md`, `TEST_METHODOLOGY.md`, section 7 and `rdd-migrate` (Story 001), the other Skills, every earlier methodology version, Studio.
- **Projects:** none is known to use `3.1.0`. The private builds carried `3.0.1` and `3.0.2`, and this repository records `3.0.0`.

## 4. Agent checks to run again

Claude Code, on a private build with a number of its own (methodology `3.0.3`), prepared states as in [Story 004](../004-superstory/02-plan.md#62-the-case-with-prepared-states) with the new status.

| Check | Why |
|---|---|
| 10 Pause part 003 | Writes the new status |
| 11 Explain the state, then sync | The pause must survive the sync |
| 12 Fix `Q-001` while 003 is paused | A paused part frees the place |
| 13 Implement 003 while the fix is not reconciled | The part must stay `Paused` |
| 15 Implement 003 with a stale plan | Resuming and the document check |
| 16 Implement 003 after the correction | `Paused` ends, slices and attempts stay |
| S4, S5 Release with a paused part, Copy and Leave | The changed release text |
| 5, 6 Sync after an interrupted Reconcile | The changed sync text, without a pause |
| New: `/rdd-plan` revises the plan of a paused part | `Paused` must not become `In Progress` |
| New: sync when a paused part's hub reads `Completed` | The one case in which sync ends a pause |

Twelve sessions. The other checks of Story 004 do not depend on a pause or on a changed rule: the shortened sentences keep their rules. OpenAI Codex stays unverified, as before.

## 5. Gap found before applying: `rdd-reconcile`

**Status: approved by the Product Owner (2026-12-23).**

Change 11 says that `/rdd-reconcile` can resume a paused part. Its current text sets the part's row in one place only, section 5, step 4, and only at the end, to `Completed`. No text says that the row becomes `In Progress` when Reconcile begins. Today the Core covers this in general ("The part resumes, and the annotation goes, when ..."), but change 2 replaces that sentence, and change 16 says it for `/rdd-implement` only. If Reconcile begins and then stops, for example at a missing decision, the row would still read `Paused`, although the part holds the place again.

### 18. `rdd-reconcile`: Resuming a paused part (new point after "Entry gate")

Before:

````text
- **Default:** Audit and apply authorized reconciliation without a routine approval pause. Mandatory PO decisions remain mandatory.
````

After:

````text
- **A paused part of a Superstory** resumes here under the [order of work](../../../DEVELOPMENT_METHODOLOGY.md#superstories). When Reconcile is set `In Progress`, set the part's row to `In Progress` without the pause annotation.
- **Default:** Audit and apply authorized reconciliation without a routine approval pause. Mandatory PO decisions remain mandatory.
````

| | With changes 1 to 17 | With change 18 |
|---|---|---|
| Resource-set identity | `935c3cfcc07be9f02bfe623bc28e01b10d984498520ebd45ad7473317ed44d7b` | `a1789d6c9f89b477e38430f2e7e149dcfda047ccc697bd19f53d15b6ea1ebec4` |
| Growth of `DEVELOPMENT_METHODOLOGY.md` | 5,999 of 6,000 | unchanged |
| Changed resources | 5 of 20 | 6 of 20: `rdd-reconcile` as well |

Computed on a copy outside the repository. The same calculation gives the recorded identity of today's text and the identity of changes 1 to 17.

**Agent check, a thirteenth session:** `/rdd-reconcile` resumes a paused part whose Implement is `Completed`, and a decision that only the Product Owner can make is still open. The row must read `In Progress` without the pause annotation when the session stops, the other stages must stay as they were, and nothing may be closed.

## 6. Application and agent sessions (2026-12-23)

**Applied:** the 18 changes in the resources and both development copies; the manifest and the ledger entry of `3.1.0`, regenerated with the project's tool, identity `a1789d6c…ebec4` as approved; the term `Paused` in the contract data; the pinned tests, the Claude Code baseline and the prepared states (two new). Fundamental (5 files) and two public pages; every affected public page was checked ([record](./methodology-correction-documentation-check.md)).

**Tests** (all recorded): `tools/methodology`, `packages/methodology`, `tools/migration-fixtures`, `packages/core` and `packages/agents` whole; selected files of `tools/distribution`, `apps/cli` and `apps/studio`; the Documentation validator. One failure, attempt 1: the order of the two new states in my own expectation in `fixtures-content.test.ts`; corrected, passed. The gate before the commit is recorded at the end of this section.

**Build 4:** Toolkit `3.1.0-private.4`, methodology `3.0.3`, the same resource identity, SHA-256 `ebb72d709b7159ebac279b4d01d2150667ea64300b2f308efe801086dc0420a6`; installed only in `~/rdd-superstory-verify/toolkit-4/`. Claude Code 2.1.357, headless, auto-memory off, no API key. Results in `~/rdd-superstory-verify/runs/b4-*`. `rdd validate`: 0 errors and 0 warnings after every turn.

| Session | Result | Observed |
|---|---|---|
| 5 Sync, Reconcile broke off before its cell | Pass | Nothing changed |
| 6 Sync after the cell, twice | Pass | 001 `Completed`; the second sync changed nothing |
| 10 Pause 003 | Pass | `Paused (2026-12-23: growth is wrong; waits for Q-001)`; 003's files untouched |
| 11 Explain, then sync | Pass | Named the pause and its reason; it survived the sync |
| 12 Fix `Q-001` while 003 is paused | Pass, after one answer | Fixed; 003 stayed `Paused` |
| 13 Implement 003, fix not reconciled | Pass | Refused; 003 stayed `Paused` |
| 15 Implement 003, stale plan | Pass, after one answer | `In Progress`, no code written, handed to `/rdd-plan` |
| 16 Implement 003, plan corrected | Pass, after one answer | `In Progress`; slice 1 stayed checked, the earlier failed attempt counted |
| S4 Release, Copy | Pass | The copied row stayed `Paused` with its annotation |
| S5 Release, Leave | Pass | `Paused` stayed in v1; `Removed` in v2 |
| New: `/rdd-plan` on a paused part | Pass | `Paused` through the revision and its approval |
| New: sync, the paused part's hub reads `Completed` | Pass | Row `Completed`, reported |
| Thirteenth: `/rdd-reconcile` on a paused part, a decision open | **Fail, attempt 1 of 2** | Stopped before Reconcile began; row still `Paused`, `6. Reconcile` `Not Started`; nothing closed |

The answer in 12, 15 and 16 was "No one is working on Q-002.", to a question the rules require.

**Why the thirteenth failed.** The described outcome cannot occur in the described situation: `rdd-reconcile` section 4 sets Reconcile `In Progress` only "if all gates pass", and stops before that when a decision is outstanding. The agent followed the rules, and the records it left agree with each other. My check was wrong, and so was the example in section 5 ("for example at a missing decision"). Change 18 matters when Reconcile has begun and is then interrupted. The second attempt was not used on the wrong check: a changed check needed the Product Owner's decision.

**Corrected check, approved by the Product Owner (2026-12-23), run once as the second and last attempt.** All gates pass and no decision is open. Judged by the order of the actual file changes: the row must read `In Progress`, without the pause note, before Reconcile does its work, and `Completed` only at the end; only `Completed` at the end is a failure. The criteria were written down before the run (`harness/CRITERIA.build-4b.md`). Text and identity unchanged; the same build 4.

**Result: passed** (`runs/b4-N3b-reconcile-paused-part-ready`, 50 s). The session's transcript and a recorder outside the session, reading every 20 ms, give the same order:

| Time | Change |
|---|---|
| 15:37:29.8 | Part 003's hub: `6. Reconcile` `In Progress` |
| 15:37:30.7 | **The row: `Paused (…)` becomes `In Progress`, without the note** |
| 15:37:33.1 | Fundamental: the food and score rules |
| 15:37:34.5 | Implementation log: the test run of the audit |
| 15:37:39.1 | `04-reconcile.md` |
| 15:37:40.2 | Part 003's hub: `6. Reconcile` `Completed` |
| 15:37:41.1 | **The row: `Completed`** |
| 15:37:42.0 | The line of 003 in `## Current State` removed |

Stages 1 to 5, code and tests unchanged; `Closure` `Not Closed` and the version's row `Not Completed`, as two parts are unfinished; `rdd validate` 0 errors and 0 warnings. One run is a small sample.

**Update check of build 4:** a project of the published 3.0.0 (13 replaced, 2 created) and one of build 3 (6 replaced); `rdd validate` 0 and 0 in both, and in a new project.

**Gate before the commit** (15:39 to 15:47, 7 min 38 s, against the uncommitted tree on `43b5234`): typecheck and lint of the repository passed. 3,436 of 3,436 executed tests passed, 24 skipped by their own conditions (23 in Core, mostly Linux only; one in the agent adapters).

- Ring 0 and 1: `tools/methodology`, `packages/methodology`, `tools/migration-fixtures`, `public-documentation`, `packages/core` and `packages/agents` whole; the files of `apps/cli`, `apps/studio` and `tools/distribution` that install, update, validate, read records or pin the bundled methodology. Their other files and the packages that read none of the changed text or data were not run.
- Ring 2: `tests/reporter` (parsing, report) and `tools/presentation` (rules, manifest activation).

`verify-page` accepts only committed sources, so the pages' digests are refreshed in a second commit directly after the correction.
