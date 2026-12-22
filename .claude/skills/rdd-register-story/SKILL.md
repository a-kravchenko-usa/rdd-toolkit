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

- Inspect `knowledge/ongoing/<version>/stories/` and allocate the highest existing numeric prefix + 1, starting at `001` if empty. Use at least three digits and a concise kebab-case title.
- Never overwrite an existing Story, reuse a reserved number, or create a second Story for an ambiguous duplicate request. Ask if a collision or duplicate is detected.
- The full path `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/` is the Story identity. Only an authorized version transition may relocate or renumber it, with provenance and reference repairs. No UUID or separate registry is required. Consult recorded migration mappings and reservations to avoid reusing previously allocated numbers.

## 3. Initialize Story Template

Create the Story directory and the following two files, then update the selected Version Control Hub as described below:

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

- Read `knowledge/ongoing/<version>/<version>.md` before mutation. If the hub or its Stories table is missing or inconsistent, stop and ask rather than inventing a replacement.
- Add exactly one linked row to its existing Stories table, pointing to the new Story Control Hub and marking the Story as `Not Completed`, using the established table format. Preserve all existing rows, metadata, and version status.
- The Story Control Hub remains authoritative for stage progress; the Version Control Hub is a summary.
- Treat creation of the Story files and the hub row as one registration operation. If interrupted, report partial state and resume the same reservation only when unambiguous; never allocate another number merely to retry.

## 5. Boundaries & Handoff

- Do not research, inspect application code, plan, prototype, implement, test, or modify Fundamental or issue and release-blocker registries. The only version-level update is the Stories table in the selected Version Control Hub.
- Do not change the state of any other Story or set a repository-wide Active Story.
- Report the allocated identity, full directory path, both created files, and the updated Version Control Hub. State that Specify remains Not Started.
- Provide the handoff invocation: `/rdd-specify --story knowledge/ongoing/<version>/stories/<NNN>-<story-name>/ <requirements>`.
- In distributed development, the Orchestrator must publish the reservation and the assigned participant must obtain it before specification begins. Do not claim publication unless verified.
- **Record contracts:** the Story Control Hub you initialize and the Version Control Hub row you add are machine-readable records; write them as [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) defines. At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once.
