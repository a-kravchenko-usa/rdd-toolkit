# 005-superstory-in-studio

- **Name:** Superstory in Studio
- **Version:** v3.1

## Relevant tags

- `+product/studio.md`
- `+product/visual-world.md`
- `+technical/studio.md`
- `+technical/visual-world.md`
- `+technical/project-validation.md`
- `+methodology/distributed-methodology.md`
- `+product/agent-integrations.md`
- `+product/public-documentation.md`
- `+testing/test-infrastructure.md`
- `+technical/build-and-tooling.md`

No explicit `+tag` was passed. All were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner on 2026-12-23, with one change applied first) | [01-spec.md](./01-spec.md), [research-notes.md](./research-notes.md) |
| 2. Plan | Completed (approved by the Product Owner on 2026-12-23, with one change applied; corrected after the Sandbox and approved again the same day) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Completed (approved by the Product Owner on 2026-12-23) | [02b-sandbox-notes.md](./02b-sandbox-notes.md), case `apps/sandbox/src/experiments/v3.1/005-superstory-in-studio/`, route `#/v3.1/005-superstory-in-studio` |
| 4. Tasks | Completed (approved by the Product Owner on 2026-12-23, with one rule added) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (6 of 6 parent slices; Full Tests: 7,720 of 7,722 passed; SC-005 fixed afterwards, `Q-080` left open by the Product Owner's decision) | [03-implementation-log.md](./03-implementation-log.md), [documentation-check.md](./documentation-check.md) |
| 6. Reconcile | In Progress (Fundamental updated, 19 pages checked; next action: their verification against the committed sources) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **2026-12-23, given by the Product Owner with the request:** what Studio must show and offer for a Superstory, and the limits (one level of nesting; Studio shows records and sends commands only; no methodology change; projects without a Superstory unchanged). Sandbox is required, with 2 or 3 building variants by day and by night in all states. The Product Owner's trial on a real project comes after closure and is no requirement, criterion or task of this Story.
- **2026-12-23, methodology gap decided by the Product Owner** ([notes, section 2](./research-notes.md#2-methodology-gap-a-pause-cannot-be-read)): Studio must show "paused". `Paused` becomes a status of its own in the parts table; date, reason and what it waits for stay an annotation for people. The correction is a separate small change outside this Story, under the unpublished number `3.1.0`, within the 6,000 characters by shortening Superstory wording. **It is a condition for starting Implement.** After the approval of the specification the Product Owner receives its exact text before and after, everything it touches, the new identity and the agent checks to run again; the methodology changes only after that is approved.
- **2026-12-23, left out by the Product Owner:** whether a fix listed in the hub is being worked on, and the free text of `## Current State`.
- **2026-12-23, `Paused` stays until the part is resumed, completed or removed** (Product Owner): this goes into the text of the correction.
- **2026-12-23, question 1, starting a new Superstory:** the New Story letter gets a choice between "Story" and "Superstory", with "Story" selected; the city does not change. With "Superstory" chosen, one short sentence explains it in plain words, for example "A Superstory groups several Stories under one goal." The choice appears only where `/rdd-superstory` is installed. **Exception accepted by the Product Owner** to "projects without a Superstory look and work exactly as before": this one extra line in projects that have the command but no Superstory yet.
- **2026-12-23, question 2, starting an approved part without a folder:** the New Story letter inside a Superstory lists the approved parts that have no folder yet, and "Another Story"; nothing is preselected. The city shows only what is on disk, so the Superstory's hub object must make visible that approved parts have not been started.
- **2026-12-23, question 3, the table and a Story's own hub disagree:** Studio shows the table, says calmly that it is out of date, names the part and both statuses, and suggests `/rdd-sync-superstory`. The hint is quiet, not an alarm. It appears only when the difference lasts, because an agent normally updates the two one after the other; the plan proposes the delay. Studio never runs the command by itself. A paused part is no difference.
- **2026-12-23, question 4, a hub that is missing or cannot be used:** a neutral "no information" building with the reason, one short plain sentence on what the user can do, and no commands of either kind. It stands only for a folder that has no usable hub and contains numbered folders of its own; an ordinary Story without a hub looks as today. The sentence promises only what works ([notes, section 3](./research-notes.md#3-what-helps-when-a-superstorys-hub-is-missing-or-broken)). A readable hub with a broken table is still a Superstory, with "no information" for its parts and working Stories inside.
- **2026-12-23, question 5, the release letter:** a separate statement about Superstories that are not closed; it only informs and never blocks Send. Its wording was corrected with the approval of the plan (below).
- **2026-12-23, one counting rule everywhere in Studio** for "X of Y parts finished": `Removed` parts are not counted in Y, and `Proposed` parts are shown separately as waiting for the Product Owner's decision. No conflict found.
- **2026-12-23, specification written** and presented. Open questions: none.
- **2026-12-23, specification approved by the Product Owner**, including the points decided in the draft without a question ([section 12](./01-spec.md#12-decisions-and-open-questions)), with one change applied first: a paused part carries a small "paused" sign on its building inside the Superstory, with words in the entries' list and on its actions board (FR-033). **Accepted exception** to "each nested Story looks exactly like an ordinary one". No conflict found.
- **2026-12-23, plan written** and presented ([02-plan.md](./02-plan.md)): a Superstory is recognized from an optional addition to the records message, and a Story by its full path and its parent; the existing pill, board, letter and dispatch carry the new commands; five browser scenarios. Five points were put to the Product Owner ([section 10](./02-plan.md#10-decisions-of-the-product-owner)): the two-minute delay of the hint, new recorded entry sizes, a rare case in which FR-019 and NFR-2 meet, the shared actions board, and what the server checks before a part is started.
- **2026-12-23, plan approved by the Product Owner** with the five recommendations and one change to the release letter: a Superstory that is not closed is named first, and the remaining Stories are called "other Stories" ("1 Superstory not closed (2 of 4 parts finished); 0 other Stories not completed"). Without a Superstory the sentence stays exactly as today. FR-030 and AC-014 are corrected accordingly.
- **2026-12-23, shape of the building chosen by the Product Owner in the Sandbox** ([notes](./02b-sandbox-notes.md)): a stepped high-rise of three towers grown into one, a relative of a Story's building; a fixed silhouette that does not stand for parts. Variants A, B and C are rejected. FR-032 and AC-002 speak of a choice among variants in all states; this difference is reported, and neither document is changed.
- **2026-12-23, shape and style approved; the building shows its state on one banner** (Product Owner): one icon and the count, the first true state in a fixed order; everything else is said in words and on the hub object. This is less than FR-004 asks. **The banner is a plain, flat flag on the roof that never moves and grows longer with the number**; a raspberry cloth, a hanging cloth, a vertical sign and a built-in panel are rejected. Colored side towers and a wider building are dropped. The specification and the plan are [corrected](./02b-sandbox-notes.md#corrections-of-the-specification-and-the-plan-approved-and-applied-on-2026-12-23) accordingly.
- **2026-12-23, approved by the Product Owner in the Sandbox:** the building with its flag, the hub object, the neutral building, the actions board and the letters' choices. The "paused" sign is a banner with the word "PAUSED" on the front of the building ([notes](./02b-sandbox-notes.md#the-other-objects-product-owner-2026-12-23)).
- **2026-12-23, methodology correction:** the Product Owner approved [its text](./methodology-correction-paused.md) and its twelve agent sessions on the condition that `rdd-reconcile` already sets the row when it resumes a paused part. It does not ([section 5 there](./methodology-correction-paused.md#5-gap-found-before-applying-rdd-reconcile)). At that time nothing was applied; one more sentence, the new identity and one more agent session wait for approval. Tasks do not wait for it; Implement does.
- **2026-12-23, tasks written** and presented: six slices in the order of the plan, with the release letter as a small slice of its own. No slice is estimated above ten minutes.
- **2026-12-23, tasks approved by the Product Owner** with one rule for everything visible: the approved drawings are carried over from the Sandbox code, not redrawn or improved, and compared with the Sandbox before a slice is completed; what cannot be carried over unchanged is shown to the Product Owner first. **Implement is started by the Product Owner with its own command.**
- **2026-12-23, methodology correction approved in full** by the Product Owner: changes 1 to 18, the identity `a1789d6c…` and thirteen agent sessions. Applied; all thirteen checks passed. The first version of the thirteenth was wrong: it expected Reconcile to begin while a decision of the Product Owner was open, which the rules exclude. The Product Owner approved a corrected check, which passed ([section 6](./methodology-correction-paused.md#6-application-and-agent-sessions-2026-12-23)).
- **2026-12-23, the flag's print at night** (Product Owner, in slice 1): it keeps the day's cream `#fff8ec`. The Sandbox's night cream gave 4.29:1, below the 4.5:1 that the city requires. Nothing else of the flag changes.
- **2026-12-23, recorded sizes and commits** (Product Owner): the new sizes of `snapshot`, `world` and `commands` are approved, and two commits on `v3.1` are allowed: this Story's work, then the verification of the pages.
- **2026-12-23, after Full Tests** (Product Owner): the lost Escape of the actions boards is fixed, for the Story board too; `Q-080` stays open and does not block this Story; Implement closes. Reconcile waits until the Product Owner has looked at Studio.
- **2026-12-23, accepted** (Product Owner): the Superstory in Studio, seen on the Snake project, is accepted as it is. Reconcile is ordered, with commits on `v3.1`.
- This Story and [004-superstory](../004-superstory/004-superstory.md) must ship in the same Toolkit release (its specification, section 4).
