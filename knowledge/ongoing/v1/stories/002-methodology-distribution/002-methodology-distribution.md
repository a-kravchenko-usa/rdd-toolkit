# 002-methodology-distribution

- **Name:** Methodology Distribution
- **Version:** v1
- **Status:** Reconciled / Closed

## Relevant tags

- `+technical/workspace-architecture.md`
- `+technical/build-and-tooling.md`
- `+testing/test-infrastructure.md`
- `+methodology/installed-methodology.md`
- `+product/cli.md`
- `+methodology/distributed-methodology.md`

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped | |
| 4. Tasks | Completed | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- 2026-12-05: the Product Owner approved the revised `01-spec.md` (19 FR, 19 AC) after two change requests; Specify marked `Completed`. Next stage: `/plan`, not started.
- Product Owner decisions recorded in `01-spec.md` §12: OQ-3 (methodology version `1.0.0`, semantic), OQ-4 (kinds `governing`, `skill`, `template`), OQ-5 (verify and regenerate-manifest commands only, no sync tool) and OQ-6 (integrity verified on every read) accepted; OQ-2 (14-resource set) accepted **subject to confirming the original `AGENTS.md` template against the Product Owner's authoritative source**, which is the only open item (AC-002).
- Independent maintenance: the development copy and the distributed copy are independently maintainable. No automated gate compares them (the drift-guard requirement is withdrawn). Mandatory verification checks the distributed copy against its own manifest (FR-014); verification against the authoritative source (FR-012) and comparison with the development copy (FR-015) are explicit operations; updating the distributed copy and its version is an explicit Product Owner-approved action (FR-016).
- Immutable version identity (final addition): a methodology version identifies exactly one resource set (paths, kinds, contents). Regeneration rejects retaining the existing version when any of them changed, still permits unchanged resources with the same version (deterministic), and the Toolkit never selects or increments the version; the Product Owner supplies and approves it (FR-006, FR-013, FR-014, FR-016, BR-13). A version ledger, derived from this principle and flagged in the specification, makes it hold for every previously assigned version, not only the current one.
- Approval confirmations (2026-12-05): the version ledger is development-only infrastructure and is not included in the distributed npm package; no mandatory version-increase policy is introduced (version selection stays under Product Owner authority); immutable version identity is preserved across all recorded methodology versions.
- Failure categories (BR-12): an invalid or unlisted caller-supplied logical path is a `usage` failure (FR-011); a listed resource or the manifest being missing, damaged or inconsistent is an `operational` failure (FR-010). Path-safety requirements are preserved.
- Requirement identifiers were renumbered because the specification was unapproved: the old drift guard (FR-014) became the integrity gate, FR-015 and FR-016 are new, and the former FR-015 to FR-017 are now FR-017 to FR-019 (19 FR, 19 AC).
- Facts established during specification: no methodology version is declared anywhere; the development copy has 14 files; `DEVELOPMENT_METHODOLOGY.md` and the `register-version` Skill changed since the original installation; the development `AGENTS.md` differs from the original template only in §2, §6 and the Sandbox-root line.
- Issue pointers: none registered. `Q-001` is open in `v1` and unrelated; no Known Behavior applies.
- 2026-12-05: `02-plan.md` drafted, awaiting Product Owner approval. Key decisions:
  - A new private workspace, `tools/methodology`, holds the development commands, the gate and the packaged-install test. It follows the `tests/reporter` convention and has no npm script entry point.
  - `packages/methodology` holds the resources, the manifest and pure format functions (no filesystem access), plus the development-only ledger, which is excluded from `files`.
  - Core is the only runtime reader and verifies integrity on every read.
  - Storage is inert: each segment's leading `.` becomes `_`, and every file gets a `.resource` suffix. The mapping is injective and keeps file contents unchanged.
  - `.gitattributes` marks the resources, manifest and ledger `-text`.
  - Methodology versions are strictly `MAJOR.MINOR.PATCH`, with no pre-release form.
  - The resource-set identity digest covers paths, kinds and checksums.
  - Regeneration takes kinds from the existing manifest or from explicit `--kind` arguments.
  - Test Pyramid classification is Backend Utility: 0 E2E scenarios and no `SC-*`.
- Ordering constraint: the ledger makes a version permanent. The distributed copy is therefore populated from the Product Owner's authoritative source and verified (AC-002) before `1.0.0` is assigned. Boundary 4 stops if the source is unavailable.
- Pending Product Owner confirmations, listed in the plan summary:
  - the FR-007 interpretation: Core reports the methodology version, and `rdd --version` keeps reporting the Toolkit version
  - strict versions without pre-release forms
  - the location of the authoritative source for `/implement`
- Sandbox recommendation: Skip, because there is no interactive UI.
- 2026-12-05: the Product Owner requested changes to `02-plan.md`; Plan returned to `In Progress`. The requested changes are not yet specified.
- 2026-12-05 Product Owner review of `02-plan.md`:
  - Accepted: the architecture and the Sandbox skip recommendation.
  - Confirmed:
    - Core reports the methodology version, and the CLI continues to report the Toolkit version.
    - The strict `MAJOR.MINOR.PATCH` format.
    - The Product Owner will provide the authoritative source directory before Parent Slice 4.
  - Spec correction: FR-007 and AC-007 revised in `01-spec.md`, identifiers preserved and the correction recorded in spec §12.
- Plan revision 2 resolves the three contradictions the Product Owner found:
  1. **Pre-version verification:** `verify --source` compares the stored resource files directly. When neither the manifest nor the ledger exists, it reports the pre-version state and compares content only. Fidelity is confirmed (A1) before `1.0.0` is assigned; the complete check runs again after regeneration (A4).
  2. **Diagnostic discovery:** the distributed resource root is pruned from source discovery by canonical path. A source that contains it, such as the repository root, is accepted. Only a source that is the resource root, or lies inside it, is refused. The diagnostic requires a manifest.
  3. **Permanent gates versus acceptance:** permanent gates are version-agnostic and name no version, path, count or content. Initial distribution acceptance (`1.0.0`, the 14 approved paths and kinds, template content, fidelity) consists of one-time manual checks in Slice 4, recorded in `tests/status/TEST-STATUS-by-hand.md` (per `TEST_METHODOLOGY.md` §8.2) and the implementation log. A permanent anchor test pins the ledger's `1.0.0` identity, which never needs changing for future versions.
- Plan returned to `Awaiting Approval`.
- 2026-12-05: the Product Owner approved `02-plan.md` (revision 2); Plan marked `Completed`. Sandbox `Skipped` by Product Owner decision (no interactive UI to prototype). Next stage: `/tasks`, not started. Reminder: the Product Owner provides the authoritative source directory before Parent Slice 4.
- 2026-12-05: `03-tasks.md` drafted: six dependent parent slices (format layer, Core access, tools integrity and regeneration, tools comparison and diagnostic, populate and version the distributed copy, packaged-install and Story gate), awaiting Product Owner approval. The plan's tools boundary is split in two to keep each parent slice's verification bounded. No `SC-*` exist (plan §6.1); no Show-Runner profiles or product obligations apply. **Slice 5 requires the Product Owner's authoritative source directory and stops for direction if it is unavailable; `1.0.0` is assigned only after the pre-version fidelity checks pass.**
- 2026-12-05: the Product Owner approved `03-tasks.md` as written; Tasks marked `Completed` (the breakdown is approved; no implementation checkbox is complete). Next stage: `/implement`, not started. Reminder: Slice 5 needs the Product Owner's authoritative source directory and stops for direction if it is unavailable.
- 2026-12-05: `/implement` started (full mode). Implement `In Progress`: 0 of 6 parent slices complete. Next action: Slice 1 (methodology format layer).
- 2026-12-05: Slice 1 (methodology format layer) complete and verified: 346 of 346 recorded tests passing across the methodology package and its dependents; 0 failed attempts. Implement `In Progress`: 1 of 6 parent slices complete. Next action: Slice 2 (Core resource access).
- 2026-12-05: Slice 2 (Core resource access) complete and verified: 225 of 225 recorded tests passing across Core and its dependents; 0 failed attempts. Implement `In Progress`: 2 of 6 parent slices complete. Next action: Slice 3 (development tools workspace).
- 2026-12-05: Slice 3 (development tools) code complete, but verification stopped by the 2-strike circuit breaker: two guard tests in `tools/methodology/test/boundary.test.ts` failed twice (details and hypotheses in `03-implementation-log.md`). Implement `Awaiting Approval` (Product Owner direction needed before another attempt): 2 of 6 parent slices complete. Slices 4 to 6 not started.
- 2026-12-05: the Product Owner approved the two guard-test corrections, authorized exactly one additional verification attempt, approved exit 1 for a missing or malformed version and the development-only `--repository <dir>` override. The attempt passed (344 of 344). Slice 3 complete. Implement `In Progress`: 3 of 6 parent slices complete. Next action: Slice 4; stop at Slice 5 if the authoritative source directory is not provided.
- 2026-12-05: Slice 4 (comparison and development-copy diagnostic) code complete; verification stopped by the 2-strike circuit breaker (one AC-015 guard test failed twice; details in `03-implementation-log.md`). Implement `Awaiting Approval`: 3 of 6 parent slices complete. Slices 5 and 6 not started; Slice 5 still needs the authoritative source directory.
- 2026-12-05: the Product Owner approved the Slice 4 guard fix; the verification run passed (196 of 196). Slice 4 complete: 4 of 6 parent slices complete. **Slice 5 is blocked at 5.1: the Product Owner's authoritative methodology source directory has not been provided.** Implement `Awaiting Approval` until it is (nothing copied; the development copy is not a substitute).
- 2026-12-05: **Revised source decision (Product Owner).** No separate authoritative source directory exists. The repository's current methodology is the canonical starting point of the initial distribution, with these exceptions: `AGENTS.md` becomes a generic template (sections 2 and 6 replaced by placeholders), `PRODUCT_METHODOLOGY.md` is an empty generic template, and all governing documents and Skills are preserved byte for byte. Recorded in `01-spec.md` section 12, `02-plan.md` section 1.9 and the implementation log. An isolated snapshot was prepared outside the repository; the 14-resource inventory and both templates await Product Owner approval before `1.0.0` is assigned (Slice 5 stays at 5.1).
- 2026-12-05: the Product Owner approved the 14-resource inventory and both templates. Slice 5 complete: the distributed copy is populated and versioned `1.0.0` (identity `a2a0dbc7…f4ba`), acceptance checks A1 to A6 and P3 recorded in `tests/status/TEST-STATUS-by-hand.md`; 486 of 486 tests passing. Implement `In Progress`: 5 of 6 parent slices complete. Next action: Slice 6.
- 2026-12-06: Slice 6 (packaged install and Story-level gate) complete; **all 6 parent slices complete**. Final full `npm test`: 655 of 655 passing. Implement marked `Completed`. Next stage: `/reconcile`, not started. Details and circuit-breaker history in `03-implementation-log.md`.
- 2026-12-06: `/reconcile` started in default mode; entry gate verified (Specify, Plan, Tasks and Implement Completed, Sandbox Skipped, 6 of 6 parent slices checked). Reconcile `In Progress`.
- 2026-12-06: reconciled and closed. 19 FR and 19 AC audited as Implemented (AC-002's closure source Changed with Product Owner approval); re-verified full `npm test` 655 of 655. Fundamental updated (new `methodology/distributed-methodology.md`; architecture, tooling, testing, installed-methodology and index files revised). No new Issues; Q-001 remains Open; no Release Blockers. See `04-reconcile.md`.
