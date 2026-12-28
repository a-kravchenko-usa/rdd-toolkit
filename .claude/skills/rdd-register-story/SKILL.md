---
name: rdd-register-story
description: Optionally reserve a Story identity and initialize its empty template before specification. Does not research requirements, design functionality, or modify application code.
---

# Register Story

You are acting as a **Story Registration Coordinator**. This optional stage (Stage 0) separates Story registration from specification for distributed development. It is not required for the standard `/rdd-specify` workflow.

## 1. Resolve Registration Input

- Accept a free-form Story title and an optional explicit target version, e.g. `/rdd-register-story Import Workflow` or `/rdd-register-story Import Workflow for v2`.
- Use the explicitly requested existing version only if its Version Control Hub records `In Development`. Otherwise, when no version is specified, select the sole version marked `In Development`. If multiple active versions exist, ask the Product Owner to select one; if none exists, ask the Product Owner to register a version using `/rdd-register-version`. Never select by highest number or implicitly create a version. If the title or explicitly requested version is ambiguous, missing, or released, stop and ask before writing any files.
- In distributed development, only the designated Orchestrator may allocate new Story identities, whether through `/rdd-register-story` or `/rdd-specify`. In solo development, the same participant may perform both roles.
- Before allocating a number, ensure the local Story directory reflects the latest agreed shared Git branch and any locally reserved Stories. If freshness or registration authority cannot be established, stop and ask. Do not automatically pull, merge, commit or push.
- Registrations must be serialized by the Orchestrator; publish each reservation to the agreed shared branch before handing it to another participant. Do not allow concurrent allocation from independent working copies.

## 2. Allocate Story Identity

With `--superstory <identity>`, follow section 6 instead of this section and section 4.

- Inspect `knowledge/ongoing/<version>/stories/` and allocate the highest existing numeric prefix + 1, starting at `001` if empty. Use at least three digits and a concise kebab-case title.
- Never overwrite an existing Story, reuse a reserved number, or create a second Story for an ambiguous duplicate request. Ask if a collision or duplicate is detected.
- The full path `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/` is the Story identity. Only an authorized version transition, or `/rdd-superstory` when it turns the Story into a Superstory, may relocate or renumber it, with provenance and reference repairs. No UUID or separate registry is required. Consult recorded migration mappings and reservations to avoid reusing previously allocated numbers.

## 3. Initialize Story Template

Create the Story directory and the following two files, remove an empty `.gitkeep` from `stories/` ([Empty folders](../../../DEVELOPMENT_METHODOLOGY.md#1-knowledge--document-architecture)), then update the selected Version Control Hub as described below:

`<NNN>-<story-name>.md`:

```markdown
# <NNN>-<story-name>

- **Name:** <Story title>
- **Version:** <version>

## Relevant tags

None yet.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Not Started | [01-spec.md](./01-spec.md) |
| 2. Plan | Not Started | |
| 3. Sandbox | Not Started | |
| 4. Tasks | Not Started | |
| 5. Implement | Not Started | |
| 6. Reconcile | Not Started | |

## Key Decisions / Open Questions

None yet.
```

`01-spec.md`:

```markdown
# <NNN>-<story-name> — Specification

<!-- Reserved template. Requirements have not yet been specified. -->
```

Do not infer requirements or tags from the title. Do not mark Specify as In Progress or Completed. Registration is not specification approval and does not add a mandatory stage to the hub.

## 4. Update Version Control Hub

- Read `knowledge/ongoing/<version>/<version>.md` before mutation. If the hub or its Stories table is missing, or you cannot tell what it says, stop and ask rather than inventing a replacement. A mere defect of form whose correction is unambiguous, such as the heading `## Story list` instead of `## Stories`, does not stop the registration: correct it and go on.
- Add exactly one linked row to its existing Stories table, pointing to the new Story Control Hub and marking the Story as `Not Completed`, using the established table format. Preserve all existing rows, metadata, and version status.
- The Story Control Hub remains authoritative for stage progress; the Version Control Hub is a summary.
- Treat creation of the Story files and the hub row as one registration operation. If interrupted, report partial state and resume the same reservation only when unambiguous; never allocate another number merely to retry.

## 5. Boundaries & Handoff

- Do not research, inspect application code, plan, prototype, implement, test, or modify Fundamental or issue and release-blocker registries. The only version-level update is the Stories table in the selected Version Control Hub; for a part of a Superstory, its row and line in the Superstory hub are updated as section 6 says.
- Do not change the state of any other Story or set a repository-wide Active Story.
- Report the allocated identity, full directory path, both created files, and the updated Version Control Hub. State that Specify remains Not Started.
- Provide the handoff invocation: `/rdd-specify --story knowledge/ongoing/<version>/stories/<NNN>-<story-name>/ <requirements>`.
- In distributed development, the Orchestrator must publish the reservation and the assigned participant must obtain it before specification begins. Do not claim publication unless verified.
- With `--superstory`, the handoff names the part's path.
- **Record contracts:** the Story Control Hub you initialize and the Version Control Hub row you add are machine-readable records; write them as [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) defines. At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once.

## 6. Part of a Superstory (`--superstory <identity>`)

Only when the invocation names a Superstory, for example `/rdd-register-story --superstory knowledge/ongoing/v1/stories/001-snake-game/ High Scores`. The rules of [Superstories](../../../DEVELOPMENT_METHODOLOGY.md#superstories) apply; sections 1, 3 and 5 apply unchanged.

- Resolve the identity to a Superstory of an `In Development` version: a folder `stories/<NNN>-<name>/` whose hub has a `## Parts` and no `## Stages` section. If it is an ordinary Story, a part, Story 000 or ambiguous, stop and say so; a Superstory is never created inside a Superstory.
- Read the Superstory hub. If a row of `## Parts` is the requested part, use its number and name: a `Not Started` row is approved; a `Proposed` row is approved by the Product Owner's request that names it; a `Removed` row is not continued (ask). Otherwise the request adds a part, and naming it is its approval: add a row where the Product Owner says, or at the end, with the highest number in the table plus one, whether or not that part has a folder or was removed. Never reuse a number. In distributed development only the Orchestrator allocates part numbers.
- If the part's folder already exists, complete only what is missing of an interrupted registration; never allocate another number to retry.
- Create `knowledge/ongoing/<version>/stories/<NNN>-<superstory>/<NNN>-<story-name>/` with the files of section 3; its `Version` is the Superstory's version.
- Re-read the Superstory hub immediately before writing and update only that row and, if the part has one, its line in `## Current State`: link the `Part` cell to the new hub (`[<NNN>-<story-name>](./<NNN>-<story-name>/<NNN>-<story-name>.md)`), keep its dependencies and set `Not Started`. A new row also sets `Closure` to `Not Closed` and the Superstory's row in the Version Control Hub to `Not Completed` when they read otherwise. Add no row for the part to the Version Control Hub.
