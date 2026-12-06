# 002-methodology-distribution — Tasks (Vertical Slices)

Inputs: approved `01-spec.md` (19 FR, 19 AC) and `02-plan.md` revision 2 (Product Owner, 2026-12-05). Sandbox: `Skipped` (no `02b-sandbox-notes.md`). Plan §7 gives five delivery boundaries; the large tools boundary is split in two here (Slices 3 and 4), giving six parent slices in strict dependency order.

Verification commands: `npm test` is the only supported way to execute tests; each gate uses `npm test -- --workspace <dir>` (repeatable), so results are recorded in `tests/status/TEST-STATUS.md`. No `SC-*` identifiers exist: the plan classifies the Story as Pure Engine / Backend Utility with 0 E2E scenarios (plan §6.1). Every slice also runs `npm run typecheck` and `npm run lint`.

Ordering constraint (plan §1.9, BR-13): the version ledger makes a version permanent, so `1.0.0` is assigned only after the copied resources are confirmed against the Product Owner's authoritative source. Slices 1 to 4 and 6 use only fixtures and in-repository data; **only Slice 5 needs the authoritative source, and it stops for Product Owner direction if the source is not available.**

## Slice List

- [x] **1. Methodology format layer**
  - **Scope:** `packages/methodology`: pure functions and constants (`methodologyLocation`, resource kinds, manifest parse and serialize, logical-path and version rules, storage mapping, resource-set identity, SHA-256), `package.json` `files`, per plan §1.2 to §1.6. No `node:fs` and no resources yet. Demoable as the package's public interface rejecting every invalid manifest, path and version and producing byte-identical serialization.
  - **Dependencies:** None
  - **Requirements:** FR-002 (storage mapping and byte-exact serialization), FR-004 (kind set), FR-005 (inert storage form), FR-006 (version format, identity digest), FR-008 (manifest format and determinism), FR-011 (path syntax rules), FR-019 (methodology package boundary); AC-005, AC-006, AC-008, AC-009, AC-011, AC-014 (identity digest), AC-019 (methodology guard)
  - **Data & Classifications:** None. No persisted data; fixtures only (plan §5).
  - **Cross-Cutting:** Constitution §6 Methodology authority (resources are opaque), Independent versioning, Version control independence, Local-first, Sandbox isolation. Product obligations: N/A (empty Product Methodology).
  - [x] **1.1 Logical-path and version rules, storage mapping, checksum and identity digest** (plan §1.2, §1.3, §1.5)
  - [x] **1.2 Manifest types, strict parser and deterministic serializer** (plan §1.4)
  - [x] **1.3 `methodologyLocation`, exports and `package.json` `files`** (plan §1.6)
  - **Verify (after full parent slice):** `npm run typecheck`, `npm run lint`; `npm test -- --workspace packages/methodology --workspace packages/core --workspace packages/agents --workspace apps/cli --workspace apps/studio` (the methodology package and all of its dependents). It must run `packages/methodology/test/manifest.test.ts`, `paths.test.ts`, `boundary.test.ts` and the unchanged smoke tests, including the CLI installation test that already packs `packages/methodology`. Unlocked SC-*: None (plan §6.1).
  - **Show-Runners (after tests pass):** None. No Show-Runner profiles are configured (`knowledge/fundamental/show-runners/` does not exist) and the slice has no user-facing surface.

- [x] **2. Core resource access**
  - **Scope:** `packages/core/src/methodology.ts` (`getMethodologyVersion`, `listMethodologyResources`, `readMethodologyResource`), exports and types, and the extended Core and CLI guards (plan §1.7). Demoable: Core lists, versions and reads verified resource bytes from fixture copies, with the specified failure categories.
  - **Dependencies:** 1
  - **Requirements:** FR-002 (bytes through Core), FR-003 (listing is the manifest's set), FR-006 (Core returns the version, rejects a bad one), FR-007 (Core reports the methodology version; the CLI reports only the Toolkit version), FR-009, FR-010, FR-011, FR-019 (Core and CLI guards); AC-002 (fixture part), AC-003 (listing and unlisted file), AC-006, AC-007, AC-009, AC-010, AC-011, AC-019 (Core and CLI guards)
  - **Data & Classifications:** None. Reads fixture files only (plan §5).
  - **Cross-Cutting:** Constitution §6 Shared Core, Filesystem truth (damage reported, never repaired), Methodology authority, Local-first, Version control independence; error messages contain no absolute paths. Product obligations: N/A.
  - [x] **2.1 Manifest access and integrity-on-read** (steps 1 to 5 of plan §1.7)
  - [x] **2.2 Version and listing operations, exports in `src/index.ts`**
  - [x] **2.3 Extend the Core and CLI boundary guards** (plan §6.2)
  - **Verify (after full parent slice):** `npm run typecheck`, `npm run lint`; `npm test -- --workspace packages/core --workspace packages/agents --workspace apps/cli --workspace apps/studio` (Core and its dependents). It must run `packages/core/test/methodology.test.ts`, the extended `packages/core/test/boundary.test.ts` and `apps/cli/test/boundary.test.ts`, with the CLI golden-help, exit-code and process tests unchanged. Unlocked SC-*: None (plan §6.1).
  - **Show-Runners (after tests pass):** None. No profiles are configured and the slice has no user-facing surface.

- [x] **3. Development tools: integrity verification and manifest regeneration with the ledger**
  - **Scope:** new private workspace `tools/methodology` (`@rdd-toolkit/methodology-tools`, added to the root `workspaces`, with `npm install` updating the lock file), `.gitattributes` (`-text` rules), the shared integrity verification (FR-014), the version ledger and `regenerate` (FR-013), the tool CLI entry with the `regenerate` command and shared argument handling, the tools guard tests (plan §1.1, §1.5, §1.8). Demoable: `node tools/methodology/dist/cli.js regenerate --version <x> --resources <fixture> …` against a fixture copy.
  - **Dependencies:** 1
  - **Requirements:** FR-005 (guards: no test or runtime source reads the development copy), FR-006 (ledger and immutable identity), FR-008 (manifest generation), FR-013, FR-014 (verification mechanism), FR-016 (no automatic or defaulted version; no script or task invokes the tool), FR-019 (tools guards), BR-13; AC-005 (guards), AC-006 (ledger), AC-008, AC-013, AC-014 (fixtures), AC-016 (explicit version, no script invokes the tool), AC-019 (tools guards)
  - **Data & Classifications:** None. The workspace writes only to fixture copies in tests; the real `packages/methodology` resources, manifest and ledger are not created in this slice (plan §5).
  - **Cross-Cutting:** Constitution §6 Independent versioning, Methodology authority, Version control independence (no Git, dates, environment or package versions read by regeneration), Local-first, Sandbox isolation; no npm script, `turbo.json` task or gate invokes the tool; private workspace, never distributed. Product obligations: N/A.
  - [x] **3.1 Workspace scaffold:** `tools/methodology` package and TypeScript configuration, root `workspaces`, `npm install`, `.gitattributes`
  - [x] **3.2 Shared integrity verification** (plan §1.8 "Integrity verification")
  - [x] **3.3 Ledger and `regenerate`** (plan §1.8 `regenerate` steps 1 to 6, plan §1.5)
  - [x] **3.4 Tool CLI entry (`dist/cli.js`) with `regenerate` and argument handling**
  - [x] **3.5 Guard tests** (regeneration reads no package version, date, environment, child process or VCS; no script or task invokes the tool; runtime sources and tests do not read the development copy; `.gitattributes` rules; inertness patterns)
  - **Verify (after full parent slice):** `npm run build`, `npm run typecheck`, `npm run lint`; `npm test -- --workspace tools/methodology --workspace packages/methodology`, which must run `tools/methodology/test/integrity.test.ts`, `regenerate.test.ts`, the regeneration part of `cli.test.ts` and `boundary.test.ts`; `npm ls --workspaces` reports no problems. Unlocked SC-*: None (plan §6.1).
  - **Show-Runners (after tests pass):** None. No profiles are configured and the slice has no user-facing surface beyond a development command's plain-text output, which is covered by deterministic-output tests.

- [x] **4. Development tools: comparison with a source and the development-copy diagnostic**
  - **Scope:** `tools/methodology`: source discovery (pruning, layout candidates, refusals), `verify --source <dir>` (content comparison and manifest check, including the pre-version state), `verify --development-copy [--include-templates]`, finding categories and exit codes, extension of the tool CLI (plan §1.8). Demoable: `node tools/methodology/dist/cli.js verify --source <fixture>` reports missing, extra, different and invalid findings.
  - **Dependencies:** 3
  - **Requirements:** FR-002 (fidelity is checked by explicit verification), FR-003 (missing and extra reported), FR-012, FR-015, FR-016 (the diagnostic is never run by a gate), FR-018 (tool fixtures); AC-002 (verification mechanism), AC-003 (reported as extra and missing), AC-012, AC-015, AC-016 (no gate consumes the diagnostic), AC-018 (tool tests)
  - **Data & Classifications:** None. Read-only comparison; neither side is modified (plan §5).
  - **Cross-Cutting:** Constitution §6 Filesystem truth, Version control independence (directories, not repositories), Local-first, Knowledge integrity (nothing is written to either side); deterministic output with no timestamps. Product obligations: N/A.
  - [x] **4.1 Source discovery** (walk without following links, pruning by canonical path, layout candidates, refusals)
  - [x] **4.2 `verify --source`:** content comparison, manifest check, pre-version state, finding categories and ordering
  - [x] **4.3 `verify --development-copy` and `--include-templates`**
  - [x] **4.4 CLI wiring and deterministic output** for the `verify` commands
  - **Verify (after full parent slice):** `npm run build`, `npm run typecheck`, `npm run lint`; `npm test -- --workspace tools/methodology`, which must run `tools/methodology/test/compare.test.ts`, the full `cli.test.ts` and all Slice 3 tests, including the guard that no script, task or test invokes the diagnostic. Unlocked SC-*: None (plan §6.1).
  - **Show-Runners (after tests pass):** None. No profiles are configured and the slice has no user-facing surface beyond deterministic plain-text development output.

- [x] **5. Populate, accept and version the distributed copy** *(requires the Product Owner's authoritative source)*
  - **Scope:** a one-time, Product Owner-approved action (plan §1.9), not tooling: copy the 14 resources into `packages/methodology/resources/` byte-for-byte using the storage names, run the pre-version fidelity check, confirm the set, kinds and template content, assign `1.0.0` by `regenerate` (creating `manifest.json` and `version-ledger.json`), run the complete check again, confirm through Core, record the accepted identity, run the development-copy diagnostic for information, add the two permanent tests (`distributed-copy.test.ts`, `accepted-version.test.ts`) and create `tests/status/TEST-STATUS-by-hand.md` with the recorded checks. Demoable: Core lists and reads the real 14-resource distribution at version `1.0.0`.
  - **Dependencies:** 2, 4. **Requires the authoritative source directory from the Product Owner; if it is not available when this slice is reached, stop for Product Owner direction. Do not use the development copy as a substitute (OQ-2).**
  - **Requirements:** FR-001 (the shipped copy exists), FR-002, FR-003, FR-004, FR-006, FR-008, FR-012 (real runs), FR-014 (permanent gate on the real copy), FR-015 (real diagnostic run), FR-016 (explicit approved action); AC-002 (closure evidence), AC-003, AC-004, AC-006, AC-008, AC-012, AC-014 (real copy), AC-015 (real run)
  - **Data & Classifications:** None personal. The 14 methodology files, the manifest and the ledger are public, MIT-licensed content (plan §5).
  - **Cross-Cutting:** Constitution §6 Independent versioning (the version is supplied explicitly), Methodology authority, Knowledge integrity (the development copy is not modified), Filesystem truth; BR-13 immutable identity (ordering rule: A1 to A3 before assigning `1.0.0`); manual verification recorded per `TEST_METHODOLOGY.md` §8.2. Product obligations: N/A.
  - [x] **5.1 Availability checkpoint:** confirm the authoritative source directory is provided (stop and ask if not)
  - [x] **5.2 P1:** copy the 14 resources into `resources/` with the storage names; no manifest or ledger yet
  - [x] **5.3 A1 to A3:** pre-version fidelity check against the authoritative source, set and kinds, template content. **If any fails, nothing is assigned; stop for Product Owner direction.**
  - [x] **5.4 P2:** `regenerate --version 1.0.0` with a `--kind` for each of the 14 paths
  - [x] **5.5 A4 to A6 and P3:** complete check against the authoritative source, version through Core, accepted identity recorded, development-copy diagnostic output recorded for information
  - [x] **5.6 Permanent tests:** `distributed-copy.test.ts` (version-agnostic gate) and `accepted-version.test.ts` (anchor with the A6 literal); record A1 to A6 and P3 in `tests/status/TEST-STATUS-by-hand.md` and the implementation log
  - **Verify (after full parent slice):** `npm run build`, `npm run typecheck`, `npm run lint`; `npm test -- --workspace tools/methodology --workspace packages/methodology --workspace packages/core`, which must run the permanent gate and anchor tests on the real copy, plus the manual checks A1 to A6 and P3 (evidence in `tests/status/TEST-STATUS-by-hand.md` and the implementation log). Unlocked SC-*: None (plan §6.1).
  - **Show-Runners (after tests pass):** None. No profiles are configured; the Product Owner confirms the template and distribution content as part of A2 and A3.

- [x] **6. Packaged-install verification and Story-level gate**
  - **Scope:** `tools/methodology/test/packaged-install.test.ts` (plan §6.2): pack `packages/methodology`, `packages/schemas` and `packages/core`, install offline into an isolated prefix whose path contains a space and non-ASCII characters, run a probe through the installed Core, check the tarball contents (no ledger, tests or fixtures), compare bytes with the repository's distributed copy, confirm the global npm prefix is untouched. Also the AC-016 recorded check (a checksum of `resources/`, `manifest.json` and `version-ledger.json` before and after build, lint, typecheck and test) and the full `npm test`. Demoable: an installed package serves the full 14-resource distribution offline.
  - **Dependencies:** 5
  - **Requirements:** FR-001, FR-016 (AC-016 recorded check), FR-017, FR-018, FR-019 (CLI tests unchanged); AC-001, AC-016, AC-017, AC-018, AC-019
  - **Data & Classifications:** None. All writes go to an OS temporary directory that is removed afterwards, and the real global npm prefix is asserted unchanged.
  - **Cross-Cutting:** Constitution §6 Local-first (offline, no publication), Distribution integrity (asserts the methodology package's own contents, not the Toolkit's final packaging policy, which belongs to Story 008), Independent versioning (no step changes the manifest, ledger or version). Product obligations: N/A.
  - [x] **6.1 Packaged-install test**
  - [x] **6.2 AC-016 recorded check:** checksums of the three development artifacts before and after `npm run build && npm run lint && npm run typecheck && npm test`, recorded in `tests/status/TEST-STATUS-by-hand.md` and the implementation log
  - **Verify (after full parent slice):** `npm run build`, `npm run lint`, `npm run typecheck`; full unfiltered `npm test` (all workspaces), so every new test is recorded in `tests/status/TEST-STATUS.md` and the run is not partial. Measure and report the added duration of the packaged-install test (plan §8). Unlocked SC-*: None (plan §6.1).
  - **Show-Runners (after tests pass):** None. No profiles are configured and the slice has no user-facing surface.

## Coverage

Every approved requirement maps to the slices that deliver or verify it. Where several slices appear, each delivers or verifies part, as scoped above.

| Requirement | Slices | | Criterion | Slices |
|---|---|---|---|---|
| FR-001 | 5, 6 | | AC-001 | 6 |
| FR-002 | 1, 2, 4, 5 | | AC-002 | 2, 4, 5 |
| FR-003 | 2, 4, 5 | | AC-003 | 2, 4, 5 |
| FR-004 | 1, 5 | | AC-004 | 5 |
| FR-005 | 1, 3 | | AC-005 | 1, 3 |
| FR-006 | 1, 2, 3, 5 | | AC-006 | 1, 2, 3, 5 |
| FR-007 | 2 | | AC-007 | 2 |
| FR-008 | 1, 3, 5 | | AC-008 | 1, 3, 5 |
| FR-009 | 2 | | AC-009 | 1, 2 |
| FR-010 | 2 | | AC-010 | 2 |
| FR-011 | 1, 2 | | AC-011 | 1, 2 |
| FR-012 | 4, 5 | | AC-012 | 4, 5 |
| FR-013 | 3 | | AC-013 | 3 |
| FR-014 | 3, 5 | | AC-014 | 1, 3, 5 |
| FR-015 | 4, 5 | | AC-015 | 4, 5 |
| FR-016 | 3, 4, 5, 6 | | AC-016 | 3, 4, 6 |
| FR-017 | 6 | | AC-017 | 6 |
| FR-018 | 4, 6 | | AC-018 | 4, 6 |
| FR-019 | 1, 2, 3, 6 | | AC-019 | 1, 2, 3, 6 |

- `SC-*`: none are planned (plan §6.1), so there is nothing to map.
- **Plan verification matrix:** all 14 test files of plan §6.2 are assigned: Slice 1 (`manifest`, `paths`, methodology `boundary`), Slice 2 (Core `methodology`, extended Core and CLI `boundary`), Slice 3 (`integrity`, `regenerate`, the regeneration part of `cli`, tools `boundary`), Slice 4 (`compare`, the full `cli`), Slice 5 (`distributed-copy`, `accepted-version`), Slice 6 (`packaged-install`). The recorded manual checks of plan §6.2 are assigned to Slice 5 (A1 to A6, P3) and Slice 6 (AC-016).
- **Product obligations:** none apply (empty Product Methodology). **Show-Runners:** none configured.
- **Fundamental updates** (`workspace-architecture`, `build-and-tooling`, `test-infrastructure`, `installed-methodology`, and a new file for the distributed-methodology contracts) are deliberately not slices; they are made at `/reconcile` (plan §5).
