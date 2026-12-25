---
name: rdd-register-version
description: Register an initial development version without a base or an independent development version from an explicit existing base, following RDD inheritance rules without migrating Stories or modifying product code.
---

# Version Registration

You are acting as a **Version Registration Coordinator**. This command initializes a parallel development version. It does not release, close, or replace another version.

## 1. Resolve Registration Input

- Accept an explicit new version name and, when required, a Base Version in the free-form prompt.
- If `knowledge/ongoing/` is absent, empty, or contains no registered versions, allow initial registration without a Base Version, e.g. `/rdd-register-version Create v1`.
- If registered versions exist, require an explicit existing Base Version, e.g. `/rdd-register-version Create v1.1 based on v1`. Resolve the base under `knowledge/ongoing/` and read its `<version>.md`, `ISSUES.md`, and `RELEASE-BLOCKERS.md`.
- Require an explicit, unambiguous new name. If required input is missing, registration state is ambiguous or incomplete, or the destination already exists, ask the Product Owner before modifying anything. Preserve the requested version name exactly, provided it is a safe directory name.
- In distributed development, registration is coordinated by the designated Orchestrator against the agreed shared repository state. Do not automatically pull, commit, merge, or push.

## 2. Initialize Version Structure

Create:

```text
knowledge/ongoing/<new-version>/
├── <new-version>.md
├── ISSUES.md
├── RELEASE-BLOCKERS.md
└── stories/
```

Initialize the Version Control Hub:

```markdown
# Version <new-version>

- **Status:** In Development
- **Base Version:** [<base-version>](../<base-version>/<base-version>.md)
- **Created:** <date>
- **Released:** —

## Stories

| Story | Status |
|---|---|
```

Put an empty `.gitkeep` into the new `stories/`, and remove an empty one from `knowledge/ongoing/` ([Empty folders](../../../DEVELOPMENT_METHODOLOGY.md#1-knowledge--document-architecture)). Do not create `fixes/`; it is created only when a fix workspace is needed.

For initial version registration, use `- **Base Version:** —` instead of the Base Version link.
The Stories table is a summary; each Story Control Hub remains authoritative for its own state. The Version Control Hub is authoritative for version status.

## 3. Inherit Version Registry References

For initial version registration, initialize empty `ISSUES.md` and `RELEASE-BLOCKERS.md` registries using the registry table defined in [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts). Skip all inheritance operations below and proceed to Section 4. The following instructions apply only when an existing Base Version is designated.

- Initialize both registries using the registry table defined in [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) and follow the [RDD Core inheritance rules](../../../DEVELOPMENT_METHODOLOGY.md#problem-inheritance-and-synchronization). Use the explicit base's recorded status and scope. Preserve stable identities and link original finding and decision evidence. Rebase relative links. Keep released base records intact.
- Carry unresolved references and applicable Known Behavior under the Core rules. Record uncertain applicability or decision conflicts in the version hub and complete registration. Leave an uncertain acceptance unassigned. Existing escalation still applies to identity collisions and unrelated ambiguities.
- Do not migrate or copy Stories or Sandbox cases, even if the base contains unfinished Stories. The new Stories directory starts empty.
- Do not copy, move or inherit fix workspaces from the base. Problem registry inheritance is independent of workspaces: carry problem references under the Core rules even when the base holds a workspace for them.
- Do not scan other versions for previous migrations; independent registration never migrates Stories.

## 4. Boundaries & Handoff

- Do not change any other version's status, Story progress, or problem statuses.
- Do not inspect or modify production code, run tests, perform deployment, or modify Fundamental.
- Report the new version, its base, created paths, inherited Issue and Release Blocker counts, carried acceptances, and any pending applicability or decision conflicts.
- If initialization is interrupted, report the partial state; do not overwrite an existing version on retry. Resume only after the intended registration is unambiguously established.
- **Record contracts:** write the Version Control Hub fields and Stories table and both registries as [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) defines. At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once.
