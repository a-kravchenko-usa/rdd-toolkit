# 006-project-validation — Tasks (Vertical Slices)

**Inputs:** `01-spec.md` (approved, revision 3 with clarifications C-1 to C-13; 19 FR, 18 AC, 9 BR, 8 NFR), `02-plan.md` (revision 2, approved; decisions PD-1 to PD-11, scenarios SC-001 to SC-005; sections cited as "plan §x"), Sandbox `Skipped` (a plain-text terminal report; no interactive flow to prototype).

**Conventions**
- Tests are executed only through `npm test` (recorded in `tests/status/TEST-STATUS.md`). Direct `vitest` runs are not evidence (`tests/README.md`).
- "Standard gate" in a `Verify` line means (plan §6.5): `npm run build`, `npm run typecheck`, `npm run lint`, then `npm test -- --workspace <each listed workspace>`. Dependents of a changed workspace are always included: a methodology change includes `packages/schemas`, `packages/core`, `packages/agents`, `apps/cli`, `apps/studio` and `tools/methodology`; a Core change includes `packages/agents`, `apps/cli`, `apps/studio` and `tools/methodology`; a CLI-only change includes `apps/cli` and `tools/methodology`. After a slice's tests run, its new test files must appear in `TEST-STATUS.md` (discovery check).
- Verification runs after the whole parent slice. Sub-slices are code checkpoints only.
- No expected set in any test names a methodology file, a skill or a count; it is derived from Core's `listMethodologyResources` (plan §6.3). Fixtures are temporary and built from the bundled resources (including `initializeProject` and `adoptProject`); no real project, Clutchbook, real agent or network.
- Every existing initialization, adoption and manifest-reading test passes **unchanged and without edited assertions** in every slice that touches shared code (spec AC-008; plan §6.5).
- Product Methodology: no obligations apply (`PRODUCT_METHODOLOGY.md` holds only its heading); re-checked against the approved plan. Show-Runners: none configured (`knowledge/fundamental/show-runners/` does not exist), so no slice has a review. No project-defined data classification exists, so "Data" lists the affected data only. Issues: none registered; `Q-002` (Resolved) is reused through the listing rule in slices 2 to 4; `Q-004` (Open) is a lesson applied in slices 5 and 6 (process-level side-effect checks for `rdd validate --help` and for an empty directory); `Q-003` does not apply; no Known Behavior applies.
- No manual or real-agent check is planned (plan §6.5); a by-hand case-sensitive-volume check runs only if the Product Owner asks.
- The 2-strike circuit breaker applies to every slice's gate; failed attempts are recorded in `03-implementation-log.md`.
- **Product Owner directive (2026-12-06, with the approval of this breakdown):** methodology `2.0.0`'s identity and the behavior of initialization and adoption are preserved. Slice 2 stays behavior-neutral and every existing initialization and adoption test passes unchanged.
- No new methodology version, and no change to `2.0.0`'s resources, manifest or ledger, in any slice (spec OQ-1; plan PD-1, PD-2). A slice that finds it needs one stops and returns to the Product Owner.
- **Sequencing decision (for approval).** Slices follow capabilities; plan §7's four boundaries are input. §7.1 is slice 1 (pure data and format, no user-visible change). §7.2 is split into slice 2 (the shared-code foundation: the port's read-path contract, `digest`, the shared pattern and the manifest-reading split, behavior-neutral for `rdd init` and `rdd adopt`) and slice 3 (`validateProject` for the project contract), so the change to the port shared with the two writing commands is gated on its own, as Story 005 did for its refactor. §7.3 is slice 4. §7.4 is split into slice 5 (the whole command, its goldens and scenarios SC-001, SC-002, SC-003 and SC-005) and slice 6 (interruption, process-level evidence, SC-004 and installation), the way Story 005 separated them. Slice 7 is the final Story gate required by plan §6.5 (correction 8), with the requirement audit. `validateProject` is exported and the Core entry-point guard changed in slice 3, and `rdd validate` is registered only in slice 5; before then the work is reachable only through `runValidation`/`validateProject` in tests, the layout step of the engine is absent until slice 4, and the Story is not released between slices.

## Slice List

- [x] **1. Structural rules as data (`@rdd-toolkit/methodology`)**
  - **Scope:** `packages/methodology/src/structure/` (plan §1.2, PD-1, PD-2), exported from the package; the tools gate and anchor. No Core, CLI or project-visible change.
    - `format.ts`: the types, `STRUCTURE_RULES_FORMAT` (`1`), `parseStructureRuleCatalog` (every refusal of PD-2 with its reason, the `{member}` scoping, `StructureRuleFormatError`), `selectStructureRuleSet` (exact string equality; no range, nearest or highest version) and `structureRuleSetIdentity` (SHA-256 of `rdd-structure-rules-v1\n` plus the canonical serialization).
    - `rule-sets.ts`: the frozen `STRUCTURE_RULE_SETS` catalog holding the `2.0.0` rule set of plan §1.2 as JSON-compatible literals only.
    - Methodology guard: `rule-sets.ts` has no import, function, arrow, template literal or computed value (PD-1); every existing rule unchanged.
    - Tools: `distributed-copy.test.ts` gains the two version-agnostic assertions (every rule-set version is in the ledger; the bundled version has a rule set); new `accepted-structure-rules.test.ts` pins the digest of the accepted `2.0.0` rule set (the Product Owner's approval of the plan is the approval of that digest).
    - Demo: the shipped catalog parses, round-trips through JSON unchanged, selects exactly `2.0.0`, and returns nothing for any other version; the `2.0.0` manifest, resource-set identity and ledger are byte-identical before and after.
  - **Dependencies:** None
  - **Requirements:** Delivers FR-008 (exact-version selection), FR-009 (rules as declarative, version-keyed data, separate from installed resources), FR-010 (the `2.0.0` rule set), BR-4. Verifies AC-008 (format, selection, data guard and anchor part).
  - **Data & Classifications:** The rule data (Toolkit-owned; no project data is read). No project-defined classification applies (plan §5).
  - **Cross-Cutting:** Independent versioning (no new methodology version; `2.0.0` identity, manifest and ledger untouched); methodology authority (the layout is data); distribution integrity (the data ships in the package's `dist`; `files` and the packaged-install allowed list do not change). Non-applicable: filesystem, CLI, Core, Agents.
  - [x] **1.1 Format functions and the catalog parser** with their refusals.
  - [x] **1.2 The `2.0.0` rule set as literal data**, selection and identity.
  - [x] **1.3 Methodology guard, tools gate and anchor.**
  - **Verify (after full parent slice):** Standard gate for `packages/methodology`, `packages/schemas`, `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. Tests: new `packages/methodology/test/structure.test.ts` (valid catalog; every refusal with its reason; exact-equality selection; identity determinism; `{member}` scoping; the shipped catalog parses and survives a JSON round trip); `packages/methodology/test/boundary.test.ts` (literal-data guard, existing rules unchanged); `tools/methodology/test/distributed-copy.test.ts`, `accepted-version.test.ts`, `packaged-install.test.ts` and the new `accepted-structure-rules.test.ts` pass, the first three unchanged in their existing assertions. Scenarios: None. Rationale: pure data and format functions with no user-facing surface; the unit, guard and gate tests are the evidence.
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice has no user-facing surface.

- [x] **2. Shared-code foundation: the port's read-path contract, `digest`, the shared pattern and the manifest-reading split (behavior-neutral)**
  - **Scope:** `packages/core/src/initialization/` (plan PD-3, PD-7, PD-9). Nothing is added to the public API of Core; `rdd init` and `rdd adopt` behave exactly as before.
    - `project-file-system.ts`: the read-path contract (`resolveRead`, `isSafeReadSegment`) used by `inspect`, `listNames` and `readPrefix`, which now accept any safe folder name under the containment contract of PD-3 while every write operation keeps the strict `isValidLogicalPath` rule; the new read-only `digest(path, limit)` (fixed 64 KiB buffer, at least one read request, `more` flag; `createHash` added beside `randomBytes`); the exported temporary-name pattern. The port's mutating operations and its `node:fs/promises` imports are untouched.
    - `manifest-examination.ts`: the reading of an existing manifest file is split into an internal function returning `{ manifest }` or `{ reason }`; `examineManifest` keeps its exact behavior and message as a wrapper (PD-7).
    - Core guard: the port-guard rules are unchanged; the new operation is read-only and the guard still sees only `mkdir`, `open` with `O_EXCL`, `link` and `unlink` as mutations.
    - Demo: every existing initialization, adoption and manifest-reading suite passes unchanged; the port accepts a folder named `release 3` or `001-café` for reads and refuses each unsafe form for reads with `EINVAL`, and `digest` hashes a file of any size with one fixed buffer.
  - **Dependencies:** None
  - **Requirements:** Delivers NFR-2 (bounded memory: fixed buffer, one-byte probe), NFR-3 (read-path containment, no crash on an unaddressable name), FR-012 (never leaving the project root; the port part). Enables FR-004, FR-005 and FR-013. Verifies AC-008 (the existing initialization and adoption contracts and constants are unchanged).
  - **Data & Classifications:** None changed. Fixture projects in temporary directories only. No project-defined classification applies (plan §5).
  - **Cross-Cutting:** Filesystem safety (C-6: links never followed, containment of every read path); shared Core; knowledge integrity (no write path altered); bounded resources (C-9). Non-applicable: CLI, Agents, schemas, methodology package, validation behavior.
  - [x] **2.1 The read-path contract** (`resolveRead`, `isSafeReadSegment`) and the shared temporary-name pattern, with write operations unchanged.
  - [x] **2.2 The read-only `digest` operation.**
  - [x] **2.3 The manifest-reading split** with `examineManifest` as an unchanged wrapper.
  - **Verify (after full parent slice):** Standard gate for `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. Tests: `packages/core/test/project-file-system.test.ts` extended (every row of the PD-3 table: accepted names with spaces, non-ASCII, `\` on macOS and leading dots; refused absolute paths, empty, `.`, `..` and NUL segments, trailing and doubled `/`, a candidate changed by normalization, each with `EINVAL` and nothing touched; write operations still refusing every non-logical path and unchanged for logical ones; `digest` for files of 0 bytes, 1 byte, exactly one buffer, 3.5 buffers and one byte more than `limit`, one read request for a zero-length file and failure for a mode-000 zero-length file, a `limit` of `9007199254740991` on a small file allocating only the fixed buffer, refusal of links and non-files; the exported pattern); `packages/core/test/boundary.test.ts` unchanged; every existing Core initialization, adoption and manifest-reading suite (including the fault and commit matrices in both modes and the access suites), every CLI `init`, `adopt` and `agent` suite and the methodology tools suites pass **unchanged and without edited assertions**. Scenarios: None. Rationale: a behavior-neutral change to shared code with no new user-facing surface; the unchanged existing scenarios (Stories 003 to 005) are the evidence.
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice has no user-facing surface.

- [x] **3. Core validation of the project contract (`validateProject`)**
  - **Scope:** `packages/core/src/validation/` (plan §1.3 steps 1 to 8, 10 and 11, §1.4, §1.6, §3, PD-5, PD-8, PD-9), exported as `validateProject` with its request, result and finding types.
    - `index.ts`, `engine.ts` (`runValidation(request, fileSystem)`, the test seam, with every port operation preceded by a signal check), `manifest.ts` (FR-003 not-initialized, FR-004 unusable manifest, with the five `manifest-unavailable` notices and nothing else examined), `examinable.ts` (the examinable resource paths from the bundled resources and every registered contribution, and the runtime consistency check against the catalog's top-level entries), `resources.ts` (the path-order walk with parent states, the readability probe, `digest`; the classification table of plan §1.4), `bundle.ts` (FR-006, with the discrepancy kinds), `temporary.ts` (FR-013, a single `lstat` per name), `report.ts` (ordering, counts, the not-verified scopes of PD-5 (e)), `types.ts`.
    - The trust boundary of PD-8: a recorded path outside the examinable set is never examined, opened or listed, for every methodology version.
    - The rule catalog is parsed on every run; a refused catalog, an unusable bundled methodology and an unexaminable root are operational failures. The layout step (plan step 9) is **not** implemented yet; the result carries no `knowledge-layout` check or notice until slice 4.
    - Core guard (PD-6): exactly one validation entry point; every `src/validation/` module uses no mutating port operation, no `process.env`, `process.stdin` or `Date`, and names no Knowledge layout entry or `PROJECT_DIRECTORIES`.
    - Demo: against temporary fixtures, `validateProject` reports every recorded and expected resource finding, discrepancy and notice of the project contract with the right counts and order, makes zero mutating port calls, never reaches a recorded path outside the examinable set, and ends as `interrupted` at any n-th port operation.
  - **Dependencies:** 1, 2
  - **Requirements:** Delivers FR-002 (Core: no write of any kind), FR-003, FR-004, FR-005, FR-006, FR-007, FR-012 (resources and manifest), FR-013, FR-014 (the structured result: findings, notices, counts, the code set), FR-017 (Core: the `interrupted` result), FR-018 (the Core entry point, structured result with no output or termination), FR-019 (nothing cached), BR-1, BR-2, BR-3, BR-8, NFR-1 (ordering independent of listing order), NFR-5 (guards: no network, process, standard input or environment), NFR-6 (an abort observed at every port operation). Verifies AC-003, AC-004, AC-005, AC-006, AC-007, AC-011, AC-014 (Core: every n-th operation), AC-016 (Core freshness), AC-015 (Core returns the structured result for every outcome), AC-002 (Core: a recording port shows no mutating operation) and AC-017 (valid fixtures from `initializeProject` and `adoptProject`, without Knowledge version folders).
  - **Data & Classifications:** The project manifest and the project's methodology and integration files (read for comparison; never copied, printed or persisted); the result holds paths, kinds, codes and reasons only, never a size, checksum or content. No project-defined classification applies (plan §5).
  - **Cross-Cutting:** Shared Core; filesystem truth and knowledge integrity (read-only, no repair); manifest trust boundary (C-10); bounded resources (C-9); version control independence; independent versioning (version comparison only, no migration); agent independence (adapters supply pure contributions only, no process). Non-applicable: CLI wording, the Knowledge layout, persistence.
  - [x] **3.1 Result types, `index.ts` and the engine skeleton** (request validation, root listing, signal checks, step order).
  - [x] **3.2 Manifest (FR-003, FR-004), the examinable set and the trust boundary** (PD-8), with the bundled read, source resolution and rule-catalog refusal.
  - [x] **3.3 Recorded and expected resources** (FR-005, FR-007; probe and `digest`) and the **bundle comparison** (FR-006) with the not-verified scopes.
  - [x] **3.4 Temporary-file names, report assembly, the Core guard rows.**
  - **Verify (after full parent slice):** Standard gate for `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. Tests: new `packages/core/test/validation.test.ts` (FR-003 and FR-004 every form; the FR-005 matrix per kind including a mode-000 file of equal and of different size, links to a file and dangling, case variants on the real volume and a simulated case-sensitive port, absent and unverifiable parents; FR-006 discrepancies and `integration-not-registered` with a test-only adapter source, with equal and different versions, and the counting scopes of PD-5 (e); the PD-8 trust boundary for core, registered and unregistered records outside the examinable set, with equal and different versions, never reaching the port, and the runtime consistency check failing for a test catalog whose top-level entry contains a bundled path; PD-9 classification for zero-length records, a recorded size of `9007199254740991`, an equal-size file larger than the buffer and a file grown after examination; FR-007 partial adoption; FR-013; counts and ordering; valid fixtures; freshness across runs; a refused catalog and an unusable bundle as operational failures; the unchanged `examineManifest` wrapper); new `packages/core/test/validation-access.test.ts` (the project-contract part: recording port, `readPrefix` only with a bound of 1, recorded files read through `digest` to their recorded size at most, no operation on a recorded path outside the examinable set, interruption at every n-th operation returns `interrupted`); `packages/core/test/boundary.test.ts` (PD-6 Core rows); every existing initialization and adoption suite unchanged. Scenarios: None. Rationale: Core-only increment reachable through `validateProject` in tests, with no user-facing surface until slice 5; the SC-001 to SC-005 scenarios run once the command exists.
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice has no user-facing surface.

- [x] **4. Knowledge layout engine (FR-008 to FR-012)**
  - **Scope:** `packages/core/src/validation/layout.ts` and its wiring as plan step 9 (plan §1.5, PD-5 (a), (b), PD-10).
    - `applyEntries(directoryPath, entries, memberName)`: required entries by exact name and type (existence and type only, never opened), `layout-missing`, `case-variant`, `layout-unusable`; member places (`members`) with one folder per non-hidden real directory, dot-prefixed names ignored, a symbolic link in a member place `layout-unusable`, a non-directory ignored, `isSafeReadSegment` before every listed name; the optional `fixes/` checked for type only and never listed; `knowledge/fundamental/` never listed; names-only listings of `knowledge/ongoing/`, each version folder, each `stories/` and each Story folder, with the single `Q-002` refresh.
    - The collision grouping of PD-10 (`layout-rule-collision`, decided from resolved names before any filesystem operation).
    - `layout-rules-unsupported` when the selected rule set does not exist for the project's version (FR-008), with the manifest-based checks unaffected; the rule set is chosen only by exact version.
    - The validation code names no layout entry (the guard of slice 3 now has real engine code to protect).
    - Demo: the same engine applies the `2.0.0` rule set and a test-only fictitious-version rule set with a different layout, never the wrong one; a project with an empty `knowledge/ongoing/`, version folders with and without `fixes/`, and 5,000 Story folders validates with no finding, and every required entry's absence, wrong type, link and case variant is reported with its path.
  - **Dependencies:** 1, 3
  - **Requirements:** Delivers FR-008 (application and the limitation notice), FR-009 (the generic engine; the rule set proved to be data by a test-only version), FR-010, FR-011, FR-012 (layout part), BR-1, BR-4, BR-7, BR-9, NFR-2 (operations linear in Story folders, independent of document size). Verifies AC-008, AC-009, AC-010 (recording port: the exact listings and no Knowledge document opened), AC-014 (interruption inside the layout traversal), AC-017 (valid fixtures with a Knowledge tree and the agreement test with `PROJECT_DIRECTORIES`).
  - **Data & Classifications:** Directory and file names inside `knowledge/ongoing/` (names only; no Knowledge document, `knowledge/fundamental/` entry or `fixes/` content is opened or listed). No project-defined classification applies (plan §5).
  - **Cross-Cutting:** Methodology authority (the layout is data); filesystem truth; knowledge integrity (read-only); version control independence; bounded work (C-9); filesystem safety (no link followed). Non-applicable: CLI, wording, persistence.
  - [x] **4.1 The generic layout engine** (required entries, member places, optional entries) and its wiring as step 9.
  - [x] **4.2 Collision grouping (PD-10)** and the `layout-rules-unsupported` limitation.
  - [x] **4.3 Access boundaries and the guard check** (listings exactly as PD-5 (a); no layout name in `src/validation/`).
  - **Verify (after full parent slice):** Standard gate for `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. Tests: new `packages/core/test/validation-layout.test.ts` (AC-008: a fictitious version `9.8.7` with a different layout applied by the same code, `2.0.0` not applied to it and vice versa, `layout-rules-unsupported`; AC-009 positives for an empty `ongoing/`, `fixes/` present or not, an empty `stories/`, several version names and PD-3 names with spaces and non-ASCII, and every negative, with PD-5 (b) links and files in member places; PD-10 collisions for a folder `ISSUES` that merges and `issues` or `Release-Blockers` that give `layout-rule-collision` with neither entry examined and the other entries checked, identical on the real volume and a simulated case-sensitive port, and a test catalog with a same-name file and directory pair after substitution; the AC-017 agreement test of plan §1.2); `packages/core/test/validation-access.test.ts` extended (AC-010: the exact listings, nothing inside `knowledge/fundamental/` or `fixes/`, no Knowledge document opened, operation counts linear in Story folders and independent of document size with 1 KB against 5 MB hubs and 500 against 5,000 folders, the `Q-002` refresh; interruption at every n-th operation inside the traversal); `packages/core/test/boundary.test.ts` (no Knowledge layout name in `src/validation/`, no relaxation); every existing initialization and adoption suite unchanged. Scenarios: None. Rationale: a Core-only increment with no user-facing surface until slice 5; the scenarios SC-001 to SC-003 exercise the layout end to end once the command exists.
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice has no user-facing surface.

- [x] **5. `rdd validate`: command, report and scenarios**
  - **Scope:** `apps/cli/src/commands/validate.ts`, `validate-output.ts` and `index.ts` (plan §1.1, §3, §4, PD-4, PD-11), plus CLI guards and the in-process and scenario tests.
    - `createValidateCommand({ validate?, adapters? })`, registered in `builtInCommands`: no argument, no command option, `handlesInterruption: true`; the summary and description of plan §4.1; the request built with an integration source for **every** registered adapter (`agentIntegrationSources(listAgentAdapters(adapters).map((a) => a.id), adapters)`); the result switch for every outcome and exit code of plan §4.3 (including `not-initialized` and the interruption message).
    - `validate-output.ts` (pure): the report layout of plan §4.2 (sections, summary block, verdict and count lines, the fixed statement of FR-015), the message and hint of every code (plan §4.2 table; no hint names a non-existent command or promises repair), the reuse of `adopt-output.ts`'s `reasonText`, and `display(text)` applied to every filesystem-derived value including the root header (PD-11).
    - CLI guards (PD-6): the CLI ships exactly `adopt`, `agent`, `agents`, `init` and `validate`; the `validate` command files read no environment variable; global help lists `validate`; the exit-code table is unchanged.
    - Demo: in a temporary project, `rdd validate` prints the exact report for a valid project, for damage and drift together, for a partially adopted project and across methodology versions, and the not-initialized and unusable-manifest cases exit as specified, with the project unchanged.
  - **Dependencies:** 3, 4
  - **Requirements:** Delivers FR-001, FR-014 (message and hint wording; the stable code set in output), FR-015, FR-016, FR-018 (the CLI parses, calls Core and formats), BR-3, BR-5, BR-6, NFR-4 (no content, checksum or absolute path beyond the header; `display` escaping). Verifies AC-001, AC-012, AC-013, AC-015 (CLI output equals the formatting of Core's result), AC-016 (determinism across directories except the header), AC-017 (the valid-project scenario), SC-001, SC-002, SC-003 and SC-005.
  - **Data & Classifications:** The report holds project-relative paths, codes and reasons, and the one absolute path in the `Project root:` header; it never holds file content, a checksum or a size. No project-defined classification applies (plan §5).
  - **Cross-Cutting:** Shared Core (the CLI contains no filesystem logic or layout name); agent independence (no process is run, with or without an integration); version control independence; one-line diagnostics (C-12); the exit-code contract (no code added). Non-applicable: persistence, Studio presentation.
  - [x] **5.1 `validate-output.ts`**: report layout, messages, hints and `display`, with goldens.
  - [x] **5.2 `validate.ts` and registration**: the command, the request, the result switch and exit codes; help and registry tests.
  - [x] **5.3 CLI guards and the scenarios SC-001, SC-002, SC-003 and SC-005** (`validate-scenarios.test.ts`).
  - **Verify (after full parent slice):** Standard gate for `apps/cli` and `tools/methodology` (the dependents of the changed workspace; `packages/core` is re-run unchanged to show no regression). Tests: new `apps/cli/test/validate.test.ts` (AC-001 help golden and usage errors before Core is called; the request holds all registered sources; Core against CLI for a set of fixtures) and `validate-output.test.ts` (goldens for every outcome, verdict, count line and the fixed statement; `display` escaping of C0, DEL, C1, U+2028, U+2029 and `\` in the header, paths, variants, parent and colliding names, each diagnostic one line; no hint names a non-existent command or promises repair; no non-header absolute path); `apps/cli/test/boundary.test.ts`, `registry` and `help` tests (PD-6; the global help lists `validate`; the exit-code table is unchanged); every existing `init`, `adopt`, `agent` and `agents` CLI suite unchanged. Scenarios unlocked: **SC-001, SC-002, SC-003, SC-005** (`apps/cli/test/validate-scenarios.test.ts`, the built `rdd` in child processes with temporary fixtures).
  - **Show-Runners (after tests pass):** None. `knowledge/fundamental/show-runners/` does not exist, so no profile applies, although the slice has a user-facing surface (a terminal command); no review is possible and none is requested by the Product Owner.

- [x] **6. Interruption, process-level evidence and installation**
  - **Scope:** `apps/cli/test/` and its fixtures (plan §1.1, §6.3, PD-7), no change to shipped behavior.
    - Fixtures (not shipped): `fs-trace.mjs` also records the `flags` of each `open`; `test-cli.mjs` adds `validate-paused`, the shipped `validate` command over the real engine and a port that pauses before the n-th listing (`list:<n>`, with the same `RDD_FIXTURE_PAUSE` and handshake protocol as `init-paused`).
    - `validate-process.test.ts`: runtime filesystem trace for every outcome (no mutating operation, no open with a write flag, no temporary file; nothing in `.git` or the home directory; the listings of AC-010; the trust-boundary trace for a manifest recording `knowledge/ongoing/v1/ISSUES.md` and `.gitignore`); determinism across directories and runs; environment independence (no `.git`, empty `PATH` with a tripwire `claude`, canary variables, no `HOME`) with the environment recorded; NFR-3 cases (an unreadable directory, a link loop, a very long path give findings or a failure message and no stack trace); a project root and folder names containing a tab, a newline and an escape character, displayed escaped; a pseudo-terminal check (no ANSI, same bytes); no absolute path beyond the header.
    - SC-004 (interruption during a long traversal of 5,000 Story folders, SIGINT and SIGTERM through `validate-paused`, then a completed built `rdd validate`).
    - `apps/cli/test/install.test.ts` extended: the installed `rdd validate` on the project the installed `rdd init` created prints `No errors found.` (the rules ship).
    - Demo: an interrupted `rdd validate` ends `rdd: error: validation was interrupted` with exit 130 or termination by SIGTERM, prints nothing on stdout and leaves the project byte-identical; the installed command works offline.
  - **Dependencies:** 5
  - **Requirements:** Delivers FR-017 (the CLI interruption message and exit), NFR-1, NFR-5, NFR-6, NFR-7 (the environment recorded with the evidence; no other platform claimed). Verifies AC-002 (runtime trace, snapshots; evidence kinds kept distinct), AC-010 (process trace), AC-014, AC-016, AC-018, NFR-3 (process-level cases), FR-002 (no write, process or network at process level), FR-019 (a change between runs is reflected), SC-004.
  - **Data & Classifications:** None changed; temporary fixtures only. No project-defined classification applies (plan §5).
  - **Cross-Cutting:** Version control independence and local-first (trace and environment evidence); filesystem truth (snapshots before and after every outcome); distribution integrity (installed command); `Q-004` lesson (process-level `--help` and empty-directory checks are in SC-005, slice 5, and re-checked in the trace here). Non-applicable: Core, methodology and CLI behavior changes.
  - [x] **6.1 Fixtures:** `fs-trace` open flags and `validate-paused`.
  - [x] **6.2 `validate-process.test.ts`:** trace, determinism, environment independence, NFR-3 and display cases.
  - [x] **6.3 SC-004 and the installation extension.**
  - **Verify (after full parent slice):** Standard gate for `apps/cli`, `apps/studio` and `tools/methodology` (with `packages/core` re-run unchanged). Tests: `apps/cli/test/validate-process.test.ts`, `install.test.ts`, the fixture-CLI protocol tests that already exist for `init-paused` and `adopt-paused`, and the existing CLI suites unchanged. Scenarios unlocked: **SC-004** (in `validate-scenarios.test.ts`). Recorded evidence states the evidence kind of each AC-002, AC-010 and AC-018 claim (runtime trace, static guard, behavior) and claims nothing beyond it.
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice adds only tests and fixtures with no user-facing surface.

- [x] **7. Story-level verification and audit**
  - **Scope:** No new product behavior. The final Story verification gate of plan §6.5 (correction 8), run **independently of any commit or push**: `npm run build`, `npm run typecheck`, `npm run lint` and the full recorded `npm test` across every workspace, with the results recorded in `tests/status/TEST-STATUS.md` and the run's revision and working-tree state cited in the Story execution record. The measured duration of the 5,000-folder fixtures is recorded; a full suite estimated over ten minutes is asked first. Audit of every FR, AC, BR, NFR and SC against the evidence of slices 1 to 6, and of the guard list (PD-6) against the code, so nothing in `/rdd-reconcile` rests on an unverified claim.
  - **Dependencies:** 1, 2, 3, 4, 5, 6
  - **Requirements:** Verifies every FR, AC, BR and NFR and SC-001 to SC-005 together, including NFR-8 (temporary fixtures only; no real project, Clutchbook, real agent or fixture in the repository's `knowledge/`).
  - **Data & Classifications:** None.
  - **Cross-Cutting:** All obligations of plan §5 re-checked; methodology identity unchanged (`2.0.0` manifest, resource-set identity and ledger byte-identical to the start of the Story); no new Issue unless a finding requires one.
  - **Verify (after full parent slice):** The full gate above (all workspaces, including the 5,000-folder suites and the packaged installation) passing, then the audit table. A failure is classified before any fix and handled under the circuit breaker; the Story is not presented for Reconcile until the gate passes. Scenarios: SC-001 to SC-005 all passing in the full run.
  - **Show-Runners (after tests pass):** None. No profile is configured.

## Coverage

Generated from the slices' `Requirements` lines (delivered and verified); a requirement may be delivered in several slices.

| Requirement or scenario | Slices |
|---|---|
| FR-001 | 5 |
| FR-002 | 3, 6 |
| FR-003 | 3 |
| FR-004 | 2, 3 |
| FR-005 | 2, 3 |
| FR-006 | 3 |
| FR-007 | 3 |
| FR-008 | 1, 4 |
| FR-009 | 1, 4 |
| FR-010 | 1, 4 |
| FR-011 | 4 |
| FR-012 | 2, 3, 4 |
| FR-013 | 2, 3 |
| FR-014 | 3, 5 |
| FR-015 | 5 |
| FR-016 | 5 |
| FR-017 | 3, 6 |
| FR-018 | 3, 5 |
| FR-019 | 3, 6 |
| AC-001 | 5 |
| AC-002 | 3, 6 |
| AC-003 | 3 |
| AC-004 | 3 |
| AC-005 | 3 |
| AC-006 | 3 |
| AC-007 | 3 |
| AC-008 | 1, 2, 4 |
| AC-009 | 4 |
| AC-010 | 4, 6 |
| AC-011 | 3 |
| AC-012 | 5 |
| AC-013 | 5 |
| AC-014 | 3, 4, 6 |
| AC-015 | 3, 5 |
| AC-016 | 3, 5, 6 |
| AC-017 | 3, 4, 5 |
| AC-018 | 6 |
| BR-1 | 3, 4 |
| BR-2 | 3 |
| BR-3 | 3, 5 |
| BR-4 | 1, 4 |
| BR-5 | 5 |
| BR-6 | 5 |
| BR-7 | 4 |
| BR-8 | 3 |
| BR-9 | 4 |
| NFR-1 | 3, 6 |
| NFR-2 | 2, 4 |
| NFR-3 | 2, 6 |
| NFR-4 | 5 |
| NFR-5 | 3, 6 |
| NFR-6 | 3, 6 |
| NFR-7 | 6 |
| NFR-8 | 7 |
| SC-001 | 3, 4, 5, 7 |
| SC-002 | 5 |
| SC-003 | 4, 5 |
| SC-004 | 6 |
| SC-005 | 3, 5, 7 |

Slice 7 re-verifies every row. SC-001, SC-002, SC-003 and SC-005 unlock in slice 5, SC-004 in slice 6.
