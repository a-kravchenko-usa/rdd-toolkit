---
name: register-version
description: Register an independent development version from an explicit base and inherit applicable Issue and Release Blocker references under RDD rules without migrating Stories or modifying product code.
---

# Version Registration

You are acting as a **Version Registration Coordinator**. This command initializes a parallel development version. It does not release, close, or replace another version.

## 1. Resolve Registration Input

- Accept the new version name and Base Version in the free-form prompt, e.g. `/register-version Create v1.1 based on v1`.
- Resolve the base under `knowledge/ongoing/` and read its `<version>.md`, `ISSUES.md`, and `RELEASE-BLOCKERS.md`.
- Require an explicit, unambiguous new name and existing base. If either is missing, ambiguous, or the destination already exists, ask the Product Owner before modifying anything. Preserve the requested version name exactly, provided it is a safe directory name.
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

The Stories table is a summary; each Story Control Hub remains authoritative for its own state. The Version Control Hub is authoritative for version status.

## 3. Inherit Version Registry References

- Initialize both registries using the base version's conventions and follow the [RDD Core inheritance rules](../../../DEVELOPMENT_METHODOLOGY.md#problem-inheritance-and-synchronization). Use the explicit base's recorded status and scope. Preserve stable identities and link original finding and decision evidence. Rebase relative links. Keep released base records intact.
- Carry unresolved references and applicable Known Behavior under the Core rules. Record uncertain applicability or decision conflicts in the version hub and complete registration. Leave an uncertain acceptance unassigned. Existing escalation still applies to identity collisions and unrelated ambiguities.
- Do not migrate or copy Stories or Sandbox cases, even if the base contains unfinished Stories. The new Stories directory starts empty.
- Do not scan other versions for previous migrations; independent registration never migrates Stories.

## 4. Boundaries & Handoff

- Do not change any other version's status, Story progress, or problem statuses.
- Do not inspect or modify production code, run tests, perform deployment, or modify Fundamental.
- Report the new version, its base, created paths, inherited Issue and Release Blocker counts, carried acceptances, and any pending applicability or decision conflicts.
- If initialization is interrupted, report the partial state; do not overwrite an existing version on retry. Resume only after the intended registration is unambiguously established.
