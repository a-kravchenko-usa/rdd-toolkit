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

No explicit `+tag` was passed. All were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner on 2026-12-23, with one change applied first) | [01-spec.md](./01-spec.md), [research-notes.md](./research-notes.md) |
| 2. Plan | Not Started | |
| 3. Sandbox | Not Started | |
| 4. Tasks | Not Started | |
| 5. Implement | Not Started | |
| 6. Reconcile | Not Started | |

## Key Decisions / Open Questions

- **2026-12-23, given by the Product Owner with the request:** what Studio must show and offer for a Superstory, and the limits (one level of nesting; Studio shows records and sends commands only; no methodology change; projects without a Superstory unchanged). Sandbox is required, with 2 or 3 building variants by day and by night in all states. The Product Owner's trial on a real project comes after closure and is no requirement, criterion or task of this Story.
- **2026-12-23, methodology gap decided by the Product Owner** ([notes, section 2](./research-notes.md#2-methodology-gap-a-pause-cannot-be-read)): Studio must show "paused". `Paused` becomes a status of its own in the parts table; date, reason and what it waits for stay an annotation for people. The correction is a separate small change outside this Story, under the unpublished number `3.1.0`, within the 6,000 characters by shortening Superstory wording. **It is a condition for starting Implement.** After the approval of the specification the Product Owner receives its exact text before and after, everything it touches, the new identity and the agent checks to run again; the methodology changes only after that is approved.
- **2026-12-23, left out by the Product Owner:** whether a fix listed in the hub is being worked on, and the free text of `## Current State`.
- **2026-12-23, `Paused` stays until the part is resumed, completed or removed** (Product Owner): this goes into the text of the correction.
- **2026-12-23, question 1, starting a new Superstory:** the New Story letter gets a choice between "Story" and "Superstory", with "Story" selected; the city does not change. With "Superstory" chosen, one short sentence explains it in plain words, for example "A Superstory groups several Stories under one goal." The choice appears only where `/rdd-superstory` is installed. **Exception accepted by the Product Owner** to "projects without a Superstory look and work exactly as before": this one extra line in projects that have the command but no Superstory yet.
- **2026-12-23, question 2, starting an approved part without a folder:** the New Story letter inside a Superstory lists the approved parts that have no folder yet, and "Another Story"; nothing is preselected. The city shows only what is on disk, so the Superstory's hub object must make visible that approved parts have not been started.
- **2026-12-23, question 3, the table and a Story's own hub disagree:** Studio shows the table, says calmly that it is out of date, names the part and both statuses, and suggests `/rdd-sync-superstory`. The hint is quiet, not an alarm. It appears only when the difference lasts, because an agent normally updates the two one after the other; the plan proposes the delay. Studio never runs the command by itself. A paused part is no difference.
- **2026-12-23, question 4, a hub that is missing or cannot be used:** a neutral "no information" building with the reason, one short plain sentence on what the user can do, and no commands of either kind. It stands only for a folder that has no usable hub and contains numbered folders of its own; an ordinary Story without a hub looks as today. The sentence promises only what works ([notes, section 3](./research-notes.md#3-what-helps-when-a-superstorys-hub-is-missing-or-broken)). A readable hub with a broken table is still a Superstory, with "no information" for its parts and working Stories inside.
- **2026-12-23, question 5, the release letter:** a separate statement about Superstories that are not closed; it only informs and never blocks Send.
- **2026-12-23, one counting rule everywhere in Studio** for "X of Y parts finished": `Removed` parts are not counted in Y, and `Proposed` parts are shown separately as waiting for the Product Owner's decision. No conflict found.
- **2026-12-23, specification written** and presented. Open questions: none.
- **2026-12-23, specification approved by the Product Owner**, including the points decided in the draft without a question ([section 12](./01-spec.md#12-decisions-and-open-questions)), with one change applied first: a paused part carries a small "paused" sign on its building inside the Superstory, with words in the entries' list and on its actions board (FR-033). **Accepted exception** to "each nested Story looks exactly like an ordinary one". No conflict found.
- This Story and [004-superstory](../004-superstory/004-superstory.md) must ship in the same Toolkit release (its specification, section 4).
