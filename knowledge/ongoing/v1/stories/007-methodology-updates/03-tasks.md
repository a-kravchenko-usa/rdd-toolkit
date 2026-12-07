# 007-methodology-updates — Tasks (Vertical Slices)

**Inputs:** `01-spec.md` (approved, revision 3; 21 FR, 13 BR, 8 NFR, 32 AC, with the Product Owner's corrections C-1 to C-14 and PC-1 to PC-12), `02-plan.md` (revision 2a, approved; decisions PD-1 to PD-9, guard changes G-1 to G-6, scenarios SC-001 to SC-005; sections cited as "plan §x"), Sandbox `Skipped` (Product Owner decision, 2026-12-06: no interactive UI to prototype). The approved location-set digest is `13582c6c70682572ad0f20834a86bc3dd8f5c6f2acf5446b3b44c6b7327f2257` (16 entries, plan PD-1).

**Conventions**
- Tests are executed only through `npm test` (recorded in `tests/status/TEST-STATUS.md`). Direct `vitest` runs are not evidence (`tests/README.md`).
- **"Standard gate"** in a `Verify` line means (plan §6.5): `npm run build`, `npm run typecheck`, `npm run lint`, then `npm test -- --workspace <each listed workspace>`. **Exit-status integrity (NFR-6, AC-024):** each of these is its own command; its own exit status is captured and read together with its output; no `&&` chain, pipeline or background task stands for several commands, and no gate is recorded as passed without its own verified status. Dependents of a changed workspace are always included: a methodology change includes `packages/schemas`, `packages/core`, `packages/agents`, `apps/cli`, `apps/studio` and `tools/methodology`; a Core change includes `packages/agents`, `apps/cli`, `apps/studio` and `tools/methodology`; an agents change includes `apps/cli`, `apps/studio` and `tools/methodology`; a CLI-only change includes `apps/cli` and `tools/methodology`. After a slice's tests run, its new test files must appear in `TEST-STATUS.md` (discovery check).
- Verification runs after the whole parent slice. Sub-slices are code checkpoints only.
- **Fixture rule (NFR-6; plan §6.1).** No test names a methodology file, a skill or a resource count of the real bundle; expected sets derive from Core's `listMethodologyResources`. Earlier projects are synthesized (a valid manifest recording `0.9.0` and synthetic older bytes; synthetic retired records); in-process suites use fixture methodologies with fixture accepted lists through the request seam `acceptedLocationSets`, which the shipped CLI never passes. No real project, Clutchbook, real agent or network.
- Every existing initialization, adoption, validation, agent and manifest-reading test passes **unchanged and without edited assertions** in every slice that touches shared code. The only permitted changes to existing tests are the goldens that list commands (slice 7) and the `temporary-file-present` wording goldens of PD-5 (slice 7).
- **Methodology independence.** No new methodology version, and no change to `2.0.0`'s resources, manifest, ledger or resource-set identity (`95b0d729…2d46`), in any slice (spec §4; plan PD-1). No methodology file name enters Core or the methodology package source. A slice that finds it needs one stops and returns to the Product Owner.
- **Guard changes** are exactly the approved G-1 to G-6 (plan §0.1), each in the slice named below; any other relaxation of any guard stops the slice and returns to the Product Owner.
- Permission tests set the file-creation mask only in child processes they spawn (never in the test runner) and are skipped when running as root. Fault, interleaving and randomized suites use port hooks, never timing, and oracles that count actual writers (`tests/status/FLAKY.md`; `Q-005` lesson).
- The 2-strike circuit breaker applies to every slice's gate; failed attempts are recorded in `03-implementation-log.md`. An Onion or full suite estimated over ten minutes is asked first. **Nothing is committed or pushed by any slice without the Product Owner's explicit authorization.**
- Product Methodology: no obligations apply (`PRODUCT_METHODOLOGY.md` holds only its heading); re-checked against the approved plan. Show-Runners: none configured (`knowledge/fundamental/show-runners/` does not exist), so no slice has a review; each user-facing slice says so explicitly. No project-defined data classification exists, so "Data" lists the affected data only. Issues: none registered; `Q-002` (Resolved) is reused through the listing rule in slices 4 and 5; `Q-004` (Open) is a lesson applied in slice 7 (process-level side-effect checks of `rdd update --help` and an empty directory); `Q-005` (Resolved) is a lesson applied in slices 5, 6 and 8; `Q-003` does not apply; no Known Behavior applies.
- No manual or real-agent check is planned (plan §6, §8).
- **Sequencing decision (for approval).** Slices follow capabilities; plan §7's five boundaries are the input. §7.1 is slice 1 and §7.2 is slice 2 (pure data and port capabilities, no user-visible change). §7.3 is split into slice 3 (the update entry point and the outcomes decided before planning: version comparison, integration registration, admission) and slice 4 (examination, classification, plan, identifier and the read-only preview result), so the admission contract is gated before anything examines a project file. §7.4 is split into slice 5 (exclusivity and the confirmed run up to the plan check, without applying) and slice 6 (the confirmed application), so the coordination mechanism and its init/adopt contract are gated on their own. §7.5 is split into slice 7 (the whole command, its output, help and the validation wording, with SC-001, SC-002 and SC-005) and slice 8 (process-level interruption, termination, concurrency evidence and installation, with SC-003 and SC-004), the way Stories 005 and 006 separated them. Slice 9 is the final Story gate and audit required by plan §6.5. `updateProject` is exported and the Core entry-point guard changed in slice 3, and `rdd update` is registered only in slice 7; before then the work is reachable only through `updateProject`/`runUpdate` in tests, and the Story is not released between slices.
- **Interim seam in slice 5.** Until slice 6, the engine's application step is a seam: a confirmed run whose plan has no conflict and whose identifier matches ends, in tests only, at an internal status `apply-reached` that is not part of the exported result union and is removed in slice 6.

## Slice List

- [x] **1. Accepted update locations (`@rdd-toolkit/methodology`, tools)**
  - **Scope:** plan PD-1 (items 1 to 5), §1.1; no Core, CLI or project-visible change.
    - `packages/methodology/src/update/locations.ts`: `updateLocationSetIdentity(entries)` (SHA-256 of `rdd-update-locations-v1\n` plus `<path>\0<kind>\n` per bundled resource in code-unit order; content, size and version excluded), exported with its entry type.
    - `packages/methodology/src/update/accepted-locations.ts`: `ACCEPTED_UPDATE_LOCATION_SETS`, one frozen literal list of digests (no file name, no function), initially the approved `13582c6c…2257`.
    - Development-only, append-only `packages/methodology/update-location-record.json` holding the approved 16-entry inventory; `package.json` `files` unchanged, so it is not packed.
    - Tools: the read-only `locations [--manifest <file>] [--record <file>]` command (inventory rows, identity, `accepted` or `not accepted`, and for an unaccepted set the exact `added`, `removed` and `kind-changed` lines against the latest accepted inventory; exit 0, 1, 2; writes nothing); the gate additions in `distributed-copy.test.ts`; the new anchor `accepted-update-locations.test.ts`.
    - Methodology guard G-5: `accepted-locations.ts` is literal data exporting one list; every existing rule unchanged.
    - Demo: recomputing the identity from `packages/methodology/manifest.json` through the new function gives the approved digest and equals the record's inventory; `locations` against fixture manifests prints the exact difference lines and exit codes; the checksums of `2.0.0`'s resources, manifest and ledger are byte-identical before and after (recorded).
  - **Dependencies:** None
  - **Requirements:** Delivers FR-021 (items 1 to 5: location-set identity, accepted list, inventory approval), NFR-5 (no methodology file name in code), NFR-7 (`2.0.0` identity untouched; guard G-5). Verifies AC-032, AC-023 (methodology package part).
  - **Data & Classifications:** Toolkit-owned methodology data only; no project data is read. No project-defined classification applies (plan §5).
  - **Cross-Cutting:** Independent versioning (no new methodology version; identity, manifest and ledger untouched); methodology authority and independence; distribution integrity (the record is not packed; the packaged-install assertion stays unchanged). Non-applicable: Core, CLI, filesystem of a project.
  - [x] **1.1 `updateLocationSetIdentity` and the accepted list** with the approved digest.
  - [x] **1.2 The development-only record and the `locations` command.**
  - [x] **1.3 Repository gate, anchor and the methodology guard (G-5).**
  - **Verify (after full parent slice):** Standard gate for `packages/methodology`, `packages/schemas`, `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. Tests: new `packages/methodology/test/update-locations.test.ts` (determinism, order independence, sensitivity to path and kind, insensitivity to content, size and version, distinct prefix, frozen hexadecimal list); `packages/methodology/test/boundary.test.ts` (G-5, existing rules unchanged); `tools/methodology/test/distributed-copy.test.ts` extended (list equals the record's identities in order; each inventory recomputes to its identity, sorted, valid paths and kinds; the bundled set is accepted and its inventory equals the bundled listing), new `accepted-update-locations.test.ts` (pins the accepted identities), new `locations.test.ts` (output and exit codes for the bundle and for a fixture with an added root file, a removed skill and a changed kind; writes nothing); `accepted-version.test.ts`, `accepted-structure-rules.test.ts` and `packaged-install.test.ts` pass unchanged. Scenarios: None. Rationale: pure data, an identity function and a development tool with no user-facing surface; the unit, gate, anchor and guard tests are the evidence.
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice has no user-facing surface.

- [x] **2. Port capabilities and the write and coordination guards (`@rdd-toolkit/core`, no behavior change to existing commands)**
  - **Scope:** plan PD-3 (port part), PD-4 (transitions), PD-9, §0.1 G-2 and G-3, `packages/core/src/initialization/`.
    - `project-file-system.ts`, additive only: `inspectMetadata(path)` (`lstat`, type, size, permission bits, link count; read-only); the optional `mode` of `writeTemporary(bytes, { mode })` (the same exclusive `open`, the bits actually received reported); `replace(record, target)` (one `rename`, only for a temporary record of the same port, identity re-verified, valid logical target); `establishCoordination()`, `heldCoordination()`, `releaseCoordination(record)` with the A0 to A4 transitions, ownership recorded at publication, ambiguous publication errors resolved by identity, case-only variants of `.rdd/update.lock` refused on every volume; the constant `UPDATE_LOCK_NAME`.
    - `apply.ts`: `checkParents`, `installFile`, `removePendingTemporaries`, `ApplyFault` and the reason table exported with no logic change (PD-9).
    - Core guard: G-2 (`rename` allowed only in `replace`, exactly one `rename(` call, `replace` called only from `src/update/apply.ts`) and G-3 (the coordination operations called only from `src/update/coordination.ts`; every `O_CREAT` still with `O_EXCL`; no `chmod`, `fchmod` or other new primitive). The two caller files do not exist yet; the guard states the rule and passes vacuously until they do.
    - Demo: `replace` is atomic and drops the record, refuses a foreign or changed record (`ESTALE`), an invalid path and a directory target, and replaces a link entry unfollowed; bits received never broader than requested under masks `022` and `077` and reported exactly; each coordination transition under injected faults leaves exactly the documented state; every existing initialization, adoption and validation suite passes unchanged.
  - **Dependencies:** None
  - **Requirements:** Delivers FR-010 (the replacement capability; creation never replaces), FR-011 (the atomic replacement of the manifest, port part), FR-013 (ownership-checked cleanup, port part), FR-015 (coordination transitions, ownership at publication), BR-13 (permission bits through the port), NFR-3, NFR-7 (guards G-2 and G-3, narrowest and approved). Verifies AC-028 (port transitions), AC-030 (port part: metadata and mode), AC-023 (existing suites unchanged).
  - **Data & Classifications:** Transient run state in `.rdd/` (temporary files, the lock); fixture projects in temporary directories only. No project-defined classification applies (plan §5).
  - **Cross-Cutting:** Filesystem safety (links never followed, ownership checked before any removal, exclusive creation unchanged); the concurrency contracts of `rdd init` and `rdd adopt` unchanged (their suites pass unchanged here; the explicit contract check is slice 5); shared Core. Non-applicable: CLI, agents, methodology package.
  - [x] **2.1 `inspectMetadata` and `writeTemporary` with `mode`.**
  - [x] **2.2 `replace` and the shared `apply.ts` exports.**
  - [x] **2.3 Coordination transitions A0 to A4.**
  - [x] **2.4 Guards G-2 and G-3.**
  - **Verify (after full parent slice):** Standard gate for `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. Tests: `packages/core/test/project-file-system.test.ts` extended per plan §6.3 (`inspectMetadata` bits, link count, no link followed; `writeTemporary` with `mode` under masks `022` and `077`; `replace` atomicity, foreign or changed record, invalid path, directory target, link entry, dropped record; every coordination transition including the ambiguous publication error, each fault leaving exactly the documented state, ownership from publication, case-only variants on the real and a simulated case-sensitive port); `packages/core/test/boundary.test.ts` (G-2, G-3, every existing rule unchanged); every existing Core initialization, adoption, validation and manifest-reading suite, every CLI `init`, `adopt`, `validate` and `agent` suite, and the methodology tools suites pass **unchanged and without edited assertions**. Scenarios: None. Rationale: additive port capabilities with no user-facing surface; the unchanged existing scenarios (Stories 003 to 006) are the evidence that nothing changed for them.
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice has no user-facing surface.

- [x] **3. The update entry point: version outcomes, integration registration and location admission (Core preflight; agents `admits`)**
  - **Scope:** plan PD-1 (items 2, 6, 7), PD-2, PD-8 (a), (d), (f), §1.2 (`index.ts`, `engine.ts`, `version.ts`, `admission.ts`), §1.3 steps 3 to 9, §3, `packages/core/src/update/`, `packages/agents/src/`.
    - `index.ts`: `updateProject(request)` (request: `root`, `toolkitVersion`, `confirm?`, `integrationSources`, `signal?`, `methodology?`, `acceptedLocationSets?`), exported from Core with its types (the statuses `not-initialized`, `up-to-date` with `lockObserved`, `downgrade-refused`, `integration-unregistered`, and the operational failures of the preflight; later slices add the others).
    - `engine.ts` (`runUpdate(request, fileSystem)`, the test seam): step 3 through `examineProjectManifest` (only `.rdd` and the manifest examined, the lock notice from its listing); step 4 (the bundled version only); step 5 through `version.ts` (numeric precedence; equal and later end the run with no bundled resource verified, no adapter resolved, no project resource file examined); step 6 (registration, earlier version only); steps 7 and 8 (the verified read and `resolveSources`); step 9 (admission).
    - `admission.ts`: the accepted location set bound at run time (`the bundled methodology cannot be used: its resource locations are not accepted for updates`); `VERSION_CONTROL_NAMES` (PD-2; guard G-1); the global restrictions (valid logical path; not equal to or inside `knowledge/` or `.rdd/`, case-insensitively; no version-control segment; core locations root-level files of kind `governing` or `template`; no `skill` as a core location); bundle pass-through versus adapter-owned origins; overlaps (equal, case-only, ancestor and descendant) across all target locations; contributed directories admitted only as ancestors of admitted files.
    - `IntegrationSource.admits?` (Core) and `AgentAdapter.admits?` (agents) as optional, pure and narrowing only; Claude Code's `admits` accepts only the pointer `CLAUDE.md` as `template`; `agentIntegrationSources` passes it through; `init`, `adopt` and `validate` ignore it.
    - Core guard G-4 (first part): exactly one update entry point; `src/update/` reads no environment, standard input or clock and names no layout entry or `.md`.
    - Demo: an equal-version and a later-version project end with a trace showing only `.rdd`, the manifest and the bundled version read; an earlier project with an unregistered integration is refused before any bundled resource is verified, and the same project at an equal or later version gets the up-to-date or downgrade outcome; fixture bundles and adapters with an unaccepted set, `knowledge/…`, `.rdd/…`, `.git/…`, `.gitignore`, a nested core path, a `skill` as a core resource, a contribution refused by `admits`, and overlapping locations are each refused with no project resource path examined.
  - **Dependencies:** 1
  - **Requirements:** Delivers FR-003 (steps 3 to 9 in Core), FR-004, FR-017 (registration refusal, `admits`, origins), FR-021 (items 1 to 7 at run time), FR-016 (no project resource path before admission), FR-020 (Core sources: no process, network, standard input, environment or version-control access), BR-1, BR-9 (bundle and contribution side), BR-10, BR-12 (overlaps among target locations), NFR-4, NFR-5. Verifies AC-003, AC-004, AC-025, AC-016 (registration at an earlier, equal and later version), AC-002 (the Toolkit version never decides), AC-027 (overlaps among target locations), AC-021 (Core static guards), AC-023 (existing agents, initialization, adoption and validation suites unchanged).
  - **Data & Classifications:** The manifest (read); the bundled resources and adapter contributions (read from the verified package); no project resource file is read. No project-defined classification applies (plan §5).
  - **Cross-Cutting:** Methodology independence (no file name in Core; G-4); version control independence (`VERSION_CONTROL_NAMES` only refuses; G-1); the trust boundary of FR-021 and BR-9; agent independence (adapters contribute pure data, no process). Non-applicable: planning, classification, any write, CLI wording.
  - [x] **3.1 Types, `updateProject`, engine steps 3 to 5 and `version.ts`.**
  - [x] **3.2 Registration, verified read and contribution resolution; `admits` in Core, agents and Claude Code.**
  - [x] **3.3 Admission, version-control names and the guards G-1 and G-4.**
  - **Verify (after full parent slice):** Standard gate for `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. Tests: new `packages/core/test/update-version.test.ts` (numeric precedence including `2.10.0` after `2.9.0`); new `packages/core/test/update.test.ts` (preflight part: AC-003 order with a trace per failing step, AC-004 minimal inspection, AC-016 registration, AC-025 admission with fixture accepted lists and test adapters including the global rules before `admits`, every PD-2 name, pass-through with other bytes or kind, an unbundled skill, adapter-owned refusals; AC-027 overlaps); `packages/agents/test/claude-code.test.ts` and `contract-conformance.test.ts` extended (`admits`); `packages/core/test/boundary.test.ts` (G-1, G-4 first part, existing rules unchanged); every existing suite unchanged. Scenarios: None. Rationale: Core and agents increment reachable only through `updateProject` in tests, with no user-facing surface until slice 7; SC-001, SC-002 and SC-005 exercise these outcomes through the command.
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice has no user-facing surface.

- [x] **4. Examination, classification, plan, identifier and the read-only preview result (Core)**
  - **Scope:** plan PD-6, PD-8 (b), (c), (e), §1.2 (`examine.ts`, `decide.ts`, `plan.ts`), §1.3 steps 11 and 12 (preview), §1.4, §3, `packages/core/src/update/`.
    - `examine.ts`: the entry state of each planned and recorded path (verifiable parents, absent, file, unverifiable with its structured reason; names-only listings for case variants with the single `Q-002` refresh; `inspectMetadata` for entries that would be replaced; size-first comparison and bounded `digest`); only admitted planned paths and the manifest are examined; a recorded path outside the target set is never examined.
    - `decide.ts`: `decide(R, T, S)`, BR-3 rules 0 to 10, pure and total, including role (owner and kind) transitions (BR-11).
    - `plan.ts`: ordered entries with origins, reasons and consequences (permission bits, other hard links), directories to create with the first file needing each, counts, the resulting manifest bytes (newly verified records, preserved baseline records, no record for `leave` and `retire`), and the plan identifier of PD-6 (64 lowercase hexadecimal characters; canonical serialization; everything the preview shows as an action, precondition or consequence is bound; lock notice and invocation hint are not).
    - Engine: `previewed` (with the identifier only when there is no conflict) and `refused` (conflicts decided before any identifier comparison); strictly read-only, no lock, no mutating port call; `lockObserved` from the listing.
    - Core guard G-4 (second part): no mutating port operation anywhere in `src/update/` except the files `apply.ts` and `coordination.ts`, which do not exist yet.
    - Demo: against synthesized projects, `updateProject` previews produce each action with its reason; the identifier is identical in two directories and under reordered listings; each invalidating change of FR-008 changes it and each non-invalidating change does not; a preview makes zero mutating port calls; reads are bounded to size plus one byte; a very large `knowledge/` tree changes neither the examined paths nor the listings.
  - **Dependencies:** 2, 3
  - **Requirements:** Delivers FR-005, FR-006, FR-007 (Core: strictly read-only), FR-008 (identifier construction), FR-009 (the planned write set), FR-012 (the resulting manifest: newly verified versus preserved baseline records), FR-016 (reading boundaries), FR-017 (contributions planned like core files), FR-018 (retire, unexamined), FR-019 (structured results and reasons), BR-2, BR-3, BR-4, BR-5 (record rules in the plan), BR-6, BR-7 (a plan with no write), BR-8, BR-9 (manifest records never widen access), BR-11, BR-12, NFR-1, NFR-2. Verifies AC-005, AC-006 (preview conflicts), AC-007 (Core trace), AC-008 (identifier determinism and its invalidating and non-invalidating changes, by comparing previews), AC-009 (planning access), AC-017 (retire, unexamined), AC-018 (partial manifests, plan), AC-019 (manifest-only plan), AC-022, AC-025 (adapter-owned files through the plan), AC-026, AC-027, AC-031 (directories, consequences and bindings, Core part).
  - **Data & Classifications:** The manifest; the project's methodology files at planned paths (read for byte comparison only, never copied, printed or persisted); directory names (names-only listings). No project-defined classification applies (plan §5).
  - **Cross-Cutting:** Filesystem truth and knowledge integrity (nothing in `knowledge/` is opened, listed or counted; no repair); determinism; bounded resources; the trust boundary (BR-9); `keep` asserts nothing about the current file. Non-applicable: any write, locking, CLI wording.
  - [x] **4.1 Entry examination (`examine.ts`).**
  - [x] **4.2 `decide.ts` (BR-3 rules 0 to 10, role transitions) with the exhaustive enumeration.**
  - [x] **4.3 Plan, directories, consequences and the resulting manifest.**
  - [x] **4.4 Plan identifier, `previewed` and `refused` results, guard G-4 (second part).**
  - **Verify (after full parent slice):** Standard gate for `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. Tests: new `update-decide.test.ts` (AC-005 and AC-026 enumeration: every combination of recorded or not, kind, core or integration, T equal to or different from R, entry absent, equal to T, equal to R, equal to neither at equal and different size, each unverifiable reason, role unchanged and changed; totality; a replaced file always holds exactly the target bytes and no output shows a difference), new `update-plan-id.test.ts` (determinism across directories and reordered listings; every PD-6 field including origins, permission bits, hard links and directories), `update.test.ts` extended (AC-006 preview conflicts, AC-008 comparing identifiers, AC-017, AC-018, AC-019, AC-025, AC-027 both volume kinds, AC-031 Core part), new `update-access.test.ts` (AC-007, AC-009, AC-022: no mutating operation and no lock in a preview; nothing inside `knowledge/`; the listings of plan PD-8 (b) only; reads bounded; scale); `boundary.test.ts` (G-4); every existing suite unchanged. Scenarios: None. Rationale: Core read-only increment with no user-facing surface until slice 7; SC-001, SC-002 and SC-005 are its end-to-end evidence.
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice has no user-facing surface.

- [x] **5. Exclusivity and the confirmed run up to the plan check (Core)**
  - **Scope:** plan PD-4, PD-6 (engine order), PD-8 (a), §1.2 (`coordination.ts`, `engine.ts`), §1.3 step 10, §3, `packages/core/src/update/`.
    - `coordination.ts`: the A0 to A4 transitions driven over the port; one `finally` around everything after A1 releases whatever `heldCoordination()` returns and removes this run's pending temporaries on every ending (up to date or downgrade under exclusivity, operational failure, conflicts, plan differs, failure, interruption); an unowned lock or case-only variant is never removed.
    - `engine.ts`: step 10 for a confirmed run (acquire exclusivity, then repeat steps 3 to 9 under it); the engine order of PD-6: plan, then conflicts (`refused`, identifier not compared), then identifier mismatch (`plan-differs`), then the application seam; the statuses `exclusivity-refused` (`present` with the name found, or `unavailable` with a code), `refused`, `plan-differs`, `operational-failure` after A1, and the `runState` (lock `not-taken`, `released` or `left` with reason; leftover temporaries) carried by every status reached after A1.
    - The application seam returns the internal `apply-reached` for tests until slice 6.
    - Core guard G-3 completed against the real caller (`coordination.ts` only).
    - Demo: a confirmed run refuses at once with `present` for a planted lock of any type or content and for a case-only variant, and with `unavailable` for an injected publication fault, never waiting and never removing what it did not establish; it releases only its own lock, on every ending; a fault or interruption injected at each lock transition leaves exactly the documented state; a preview never touches the lock; `initializeProject` and `adoptProject` during a held lock write nothing and report the project already initialized.
  - **Dependencies:** 2, 4
  - **Requirements:** Delivers FR-015 (serialization), FR-003 (step 10, steps 3 to 9 repeated under exclusivity), FR-008 (engine order: conflicts first, then the identifier), FR-007 (the preview never takes exclusivity; lock notice), FR-013 (run-state reporting; `Nothing was changed.` never with leftovers), FR-014 (interruption through the lock phase), FR-019 (structured statuses of refusals), NFR-3. Verifies AC-015 (exclusivity: same and different fixture Toolkit versions and bundles, in every deterministic interleaving and 100 randomized pairs, writer-counting oracle; the init and adopt contract), AC-028, AC-008 (the refusal kind of each invalidating change), AC-006 (a confirmed run with a conflict changes nothing), AC-012 (the lock-phase part of the fault and interruption matrix), AC-007 (a preview while a lock exists).
  - **Data & Classifications:** The lock and temporary files (transient run state); no project data changes. No project-defined classification applies (plan §5).
  - **Cross-Cutting:** Concurrency contracts of `rdd init` and `rdd adopt` preserved and **verified explicitly** (not merely by their unchanged suites); honest failure model (no automatic removal or takeover of an unowned lock; serialization only among cooperating Toolkit versions); `Q-005` lesson (the oracle counts actual writers); `Q-002` reuse in the fresh `.rdd/` listings. Non-applicable: methodology files, manifest, CLI wording.
  - [x] **5.1 `coordination.ts` over the port with the `finally` release and run state.**
  - [x] **5.2 Engine step 10 and the repeat of steps 3 to 9 under exclusivity.**
  - [x] **5.3 Engine order, the refusal statuses and the application seam.**
  - **Verify (after full parent slice):** Standard gate for `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. Tests: new `update-concurrency.test.ts` (planted locks as file, directory, link and any content; case-only variants on the real and a simulated case-sensitive port; the same and different fixture Toolkit versions and bundles in every deterministic interleaving and 100 randomized pairs, at most one applies-or-reaches-the-seam and the other is refused at once; release only of the run's own lock on every ending; `initializeProject` with and without an integration source and `adoptProject` confirmed during a held lock at each step and in 100 randomized interleavings, writer count 0); new `update-faults.test.ts` (a fault and an interruption at every lock transition, convergence asserted separately from the exact run-state leftovers); `update.test.ts` extended (AC-006, AC-008 refusal kinds, AC-007 with a lock present); `boundary.test.ts` (G-3, G-4); every existing suite unchanged. Scenarios: None. Rationale: Core increment with no user-facing surface until slice 7; SC-003 and SC-004 are its process-level evidence in slice 8.
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice has no user-facing surface.

- [x] **6. Confirmed application: preparation, permissions, replacement, rechecks, commit and recovery (Core)**
  - **Scope:** plan PD-3, §1.2 (`apply.ts`), §1.5, §3, §2, `packages/core/src/update/`.
    - `apply.ts`: phase 1, preparation of every temporary file (each replacement with the permission bits observed at planning and verified; each creation with default bits; the new manifest with its observed bits) before any project write, with the P1 refusal `its permissions cannot be preserved` for special bits or bits the mask removed; phase 2, directories parents first; phase 3, files in path order with `checkParents`, `verifyTemporary`, the final target verification (P2) and `replace`, or `publish` (never replaces) with removal of the temporary name; phase 4, the rechecks of every `current` entry and of the manifest, then the manifest `replace`, which is the commit point; phase 5, cleanup. Nothing is rolled back; only this run's own temporaries and lock are removed.
    - Results `updated` (with `Changed:` lists and the post-commit warnings), `failed` and `interrupted` (what this run changed, the run state, no manifest written); the application seam of slice 5 and `apply-reached` are replaced.
    - Core guard G-2 completed against the real caller (`replace` only from `apply.ts`); mutating port operations only in `apply.ts` and `coordination.ts` (G-4).
    - Demo: a confirmed update from fixture methodology A to B writes exactly the planned files with the observed permission bits, rewrites the manifest (identical to `rdd init`'s for a fully managed, unmodified project), and a second run is up to date; a fault or interruption at every mutating step satisfies FR-013 (1) to (4) and (6), and with the same bundle a rerun converges; an interruption after the commit point is success; a different bundle after an interruption is refused with the conflicts FR-013 (5) names and overwrites nothing.
  - **Dependencies:** 5
  - **Requirements:** Delivers FR-009 (the writes), FR-010, FR-011, FR-012 (the written manifest), FR-013, FR-014, BR-5 (newly verified records rechecked; `keep` never presented as verified), BR-7 (a manifest-only update), BR-13, NFR-3. Verifies AC-010, AC-011, AC-012, AC-014, AC-029, AC-030 (P1, P2, ordering with a recording port, manifest bits), AC-009 (after an update), AC-016 (integration files applied), AC-017 (retire after an update), AC-018 (partial manifests, apply), AC-019, AC-015 (interleavings including the application), AC-028 (states after interruption).
  - **Data & Classifications:** The manifest (rewritten); the managed methodology files (replaced or created from verified bytes); the user's files at those paths (replaced only if verified unmodified; read for comparison). No project-defined classification applies (plan §5).
  - **Cross-Cutting:** Write safety (preparation first; parents and final verification last before each atomic step; creation never replaces); permission bits preserved or refusal, with ownership, ACLs, extended attributes and other hard links documented as not preserved (the disclosure text is slice 7); the check-then-replace limitation (not a compare-and-swap, NFR-3); no deletion; convergence conditions (FR-013 (5)). Non-applicable: CLI wording, help.
  - [x] **6.1 Preparation and permission bits (P1).**
  - [x] **6.2 Directories and files: final verification (P2), `replace`, `publish`.**
  - [x] **6.3 Rechecks, the manifest commit point, cleanup, `updated`, `failed` and `interrupted` results.**
  - [x] **6.4 Convergence and the different-bundle rerun; guard completion.**
  - **Verify (after full parent slice):** Standard gate for `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. Tests: new `update-permissions.test.ts` (bits kept for `0644`, `0600`, `0444`, `0664` under a permitting mask; P1 refusal under mask `022` for `0664` and for special bits, with a recording port showing no project-mutating operation before the refusal and temporaries removed; manifest bits kept; P2 with bits changed or a hard link added after planning failing at that file while earlier replacements stay, with the final verification immediately before each `replace`; no assertion about owner, group, ACLs or effective access); `update-faults.test.ts` extended (a fault at every mutating step and an interruption before every step, core-only and with an integration; convergence of files and manifest separate from run-state leftovers; the different-bundle rerun; rechecks; a post-commit interruption is success); `update-concurrency.test.ts` extended (the same interleavings with the application and the writer-counting oracle); `update.test.ts` extended (AC-010, AC-011, AC-014, AC-016, AC-017, AC-018, AC-019, AC-029); `update-access.test.ts` extended (writes only at planned paths and the manifest); `boundary.test.ts` (G-2, G-3, G-4 complete); every existing suite unchanged. Scenarios: None. Rationale: Core increment with no user-facing surface until slice 7; SC-001 and SC-002 exercise the application end to end there.
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice has no user-facing surface.

- [x] **7. `rdd update`: the command, its output, help and the validation wording (CLI)**
  - **Scope:** plan §1.1, §3, §4, PD-5, PD-7, PD-9, §0.1 G-6, `apps/cli/src/`.
    - `commands/update.ts` (`rdd update [--confirm <plan-id>]`; usage errors before the project is read; `handlesInterruption`; the request builds one integration source per registered adapter and never passes `methodology` or `acceptedLocationSets`), `commands/update-output.ts` (pure formatting of every outcome with the PD-7 strings verbatim, run-state lines, the replacement consequences statement, the closing statement, the confirmation hint in its four forms), registration in `builtInCommands`, the global help and the exit-code table, and `rdd update --help` (the command, the confirmation, what is and is not changed, permission and ownership consequences, the lock and the recovery procedure, exit codes).
    - Additive `CommandContext.cwdGiven` (`command.ts`, `run.ts`), used only by the confirmation hint.
    - `commands/validate-output.ts`: the `temporary-file-present` message and hint name `rdd update` (PD-5); code, severity, detection and every other validation behavior unchanged.
    - CLI guards G-6: exactly six commands; the update files read no environment variable and never pass the seams.
    - Demo: SC-001, SC-002 and SC-005 against the built `rdd`.
  - **Dependencies:** 6
  - **Requirements:** Delivers FR-001, FR-002 (no other command or condition changes a project's methodology), FR-007 (the preview through the CLI), FR-019 (wording, streams and exit codes), FR-020 (CLI: no process, network, standard input, environment or version-control access), NFR-1 (deterministic output), NFR-5 (the CLI only parses, calls Core and formats), NFR-7 (guard G-6, PD-5 and command-listing goldens only). Verifies AC-001, AC-002 (process level: every other command leaves an earlier project byte-identical), AC-007 (process trace of a preview), AC-009 (process traces), AC-020 (every outcome's exact stdout, stderr and exit code), AC-021 (CLI part: environment independence; `--help` and an empty directory at process level, `Q-004` lesson), AC-023 (CLI suites unchanged except the two golden kinds), AC-031 (the four confirmation hints; the hinted command executed from another directory applies), SC-001, SC-002, SC-005.
  - **Data & Classifications:** None new; output holds project-relative paths, kinds, actions and reasons, and the one absolute path in the `Project root:` header (and in the `--cwd` hint, disclosed, plan PC-8); never file content or a checksum of a user file. No project-defined classification applies (plan §5).
  - **Cross-Cutting:** The user-facing terminal contract (plain text, no ANSI, no prompt, no standard input, deterministic); exit codes unchanged; privacy; shared Core (no behavior in the CLI). Non-applicable: Core behavior changes, methodology package.
  - [x] **7.1 The command, parsing, registration and `cwdGiven`.**
  - [x] **7.2 `update-output.ts` for every outcome and the confirmation hint.**
  - [x] **7.3 `rdd update --help`, the global help and the PD-5 validation wording with their goldens.**
  - [x] **7.4 CLI guards (G-6) and the process-level side-effect checks.**
  - **Verify (after full parent slice):** Standard gate for `apps/cli`, `apps/studio`, `tools/methodology`. Tests: new `apps/cli/test/update.test.ts` (AC-001; the request: all registered sources, no seams), new `update-output.test.ts` (AC-020 goldens for every outcome including run-state lines and the lock wording; AC-031 hints for no `--cwd`, a plain root, a root with `'` and a root with a control character), new `update-process.test.ts` (AC-002, AC-007 trace, AC-009 and AC-021 traces and environment independence, `rdd update --help` and an empty-directory run leaving the project and the home directory unchanged, the `--cwd` hint executed from another directory), new `update-scenarios.test.ts` for SC-001, SC-002 and SC-005, `validate-output.test.ts` (the new wording golden; code and severity unchanged); `help.test.ts`, `registry.test.ts` and `boundary.test.ts` updated only for the command list and G-6; every other existing CLI suite unchanged. Scenarios unlocked: SC-001, SC-002, SC-005.
  - **Show-Runners (after tests pass):** None. This slice is user-facing, but no Show-Runner profile is configured (`knowledge/fundamental/show-runners/` does not exist) and the Product Owner has requested none.

- [x] **8. Process-level interruption, termination, concurrency evidence and installation (test evidence)**
  - **Scope:** plan §6.2 (SC-003, SC-004), §6.3 (child-process and installation rows); no product code unless a test reveals a defect, which is classified before any fix (`TEST_METHODOLOGY.md` §6).
    - The test-only fixture CLI command `update-paused` in `apps/cli/test/fixtures/test-cli.mjs` (not shipped): the shipped `update` command over the real engine and a pausing port at `lock-written`, `lock-published`, `file:<n>`, `before-manifest` and `after-manifest`, with `RDD_FIXTURE_PAUSE` and `RDD_FIXTURE_HANDSHAKE`, like `init-paused` and `adopt-paused`.
    - `update-process.test.ts` extended: SIGINT and SIGTERM at `file:<n>` and `before-manifest` (interrupted) and at `after-manifest` (success); SIGKILL at `lock-written` (no lock; the next confirmed run proceeds; `rdd validate` lists the temporary), `lock-published` (lock and temporary left; refusal; recovery), `file:<n>`, `before-manifest` (old manifest) and `after-manifest` (new manifest, lock left, the next run up to date with the lock notice); recovery by removing the lock by hand.
    - `update-scenarios.test.ts` extended with SC-003 and SC-004; `install.test.ts` extended: the installed `rdd update` previews and applies on a synthesized earlier project.
    - Demo: SC-003 and SC-004 against the built `rdd` and the fixture CLI.
  - **Dependencies:** 7
  - **Requirements:** Verifies FR-013, FR-014 and FR-015 at process level (interruption, termination, serialization, init and adopt during an update), FR-020 and NFR-4 (boundaries), NFR-8 (stated limits); AC-013, AC-012 (process parts), AC-015 (process-level concurrency), AC-028 (recovery after SIGKILL), AC-021 (process-level boundaries), AC-002 (process-level opt-in), AC-009 (process traces), AC-023 (the installed command; existing suites unchanged); SC-003, SC-004.
  - **Data & Classifications:** None changed; synthesized fixture projects in temporary directories. No project-defined classification applies (plan §5).
  - **Cross-Cutting:** The failure and concurrency model with its stated limits (SIGKILL, power loss, hostile writers); `Q-005` lesson (writer counting, port hooks); distribution integrity (installed behavior equals the repository build). Non-applicable: new product behavior.
  - [x] **8.1 The `update-paused` fixture command and the signal and kill rows.**
  - [x] **8.2 SC-003 and SC-004.**
  - [x] **8.3 Installation.**
  - **Verify (after full parent slice):** Standard gate for `apps/cli`, `apps/studio`, `tools/methodology`. Tests: `update-process.test.ts`, `update-scenarios.test.ts` (SC-003, SC-004) and `install.test.ts` as above; every existing CLI suite unchanged. Scenarios unlocked: SC-003, SC-004.
  - **Show-Runners (after tests pass):** None. No user-facing behavior is added by this slice, and no Show-Runner profile is configured.

- [x] **9. Story verification gate and requirement audit**
  - **Scope:** no production change. The final Story gate (plan §6.5): `npm run build`, `npm run typecheck`, `npm run lint` and the full `npm test`, each run as its own command with its own verified exit status, recording revision, working-tree state, each status and the platform and its limits in `03-implementation-log.md`; the audit of every FR, BR, NFR, AC and SC against its evidence; the check that `2.0.0`'s manifest, ledger, resources and identity are byte-identical to their checksums at the start of the Story, that the initialization, adoption, validation and agent suites pass unchanged, that every guard change is exactly G-1 to G-6, and that `tests/status/TEST-STATUS.md` shows every new test file; the list of Fundamental statements Reconcile must update (plan §5), and the roadmap question C-1 recorded as still open.
  - **Dependencies:** 1, 2, 3, 4, 5, 6, 7, 8
  - **Requirements:** Delivers NFR-6 (exit-status integrity), NFR-8 (stated limits). Verifies AC-024, AC-023, NFR-3 and re-verifies every FR, BR, NFR, AC and SC row of the Coverage table.
  - **Data & Classifications:** None changed.
  - **Cross-Cutting:** Verification integrity (no pipeline, chain or background task stands for a command's status); independent versioning; honest limitations (macOS with Node 24.22.2 only; no power-loss, hostile-writer, real case-sensitive-volume or Windows evidence).
  - [x] **9.1 The four gate commands, each with its own verified status.**
  - [x] **9.2 The audit and the Reconcile input list.**
  - **Verify (after full parent slice):** The final Story gate above; SC-001 to SC-005 pass in the recorded full run. Scenarios: SC-001 to SC-005 (all, re-run).
  - **Show-Runners (after tests pass):** None. No profile is configured.

## Coverage

Each row lists the parent slices that deliver or verify the item; slice 9 re-verifies every row. Generated from the `Requirements` lines of the slice list and checked against `01-spec.md` (every FR, BR, NFR and AC) and `02-plan.md` (SC-001 to SC-005); no item is uncovered.

### Functional requirements

| ID | Slices |
|---|---|
| FR-001 | 7, 9 |
| FR-002 | 7, 9 |
| FR-003 | 3, 5, 9 |
| FR-004 | 3, 9 |
| FR-005 | 4, 9 |
| FR-006 | 4, 9 |
| FR-007 | 4, 5, 7, 9 |
| FR-008 | 4, 5, 9 |
| FR-009 | 4, 6, 9 |
| FR-010 | 2, 6, 9 |
| FR-011 | 2, 6, 9 |
| FR-012 | 4, 6, 9 |
| FR-013 | 2, 5, 6, 8, 9 |
| FR-014 | 5, 6, 8, 9 |
| FR-015 | 2, 5, 8, 9 |
| FR-016 | 3, 4, 9 |
| FR-017 | 3, 4, 9 |
| FR-018 | 4, 9 |
| FR-019 | 4, 5, 7, 9 |
| FR-020 | 3, 7, 8, 9 |
| FR-021 | 1, 3, 9 |

### Business rules

| ID | Slices |
|---|---|
| BR-1 | 3, 9 |
| BR-10 | 3, 9 |
| BR-11 | 4, 9 |
| BR-12 | 3, 4, 9 |
| BR-13 | 2, 6, 9 |
| BR-2 | 4, 9 |
| BR-3 | 4, 9 |
| BR-4 | 4, 9 |
| BR-5 | 4, 6, 9 |
| BR-6 | 4, 9 |
| BR-7 | 4, 6, 9 |
| BR-8 | 4, 9 |
| BR-9 | 3, 4, 9 |

### Non-functional requirements

| ID | Slices |
|---|---|
| NFR-1 | 4, 7, 9 |
| NFR-2 | 4, 9 |
| NFR-3 | 2, 5, 6, 9 |
| NFR-4 | 3, 8, 9 |
| NFR-5 | 1, 3, 7, 9 |
| NFR-6 | 9 (and the standard gate of every slice, by the conventions) |
| NFR-7 | 1, 2, 7, 9 |
| NFR-8 | 8, 9 |

### Acceptance criteria

| ID | Slices |
|---|---|
| AC-001 | 7, 9 |
| AC-002 | 3, 7, 8, 9 |
| AC-003 | 3, 9 |
| AC-004 | 3, 9 |
| AC-005 | 4, 9 |
| AC-006 | 4, 5, 9 |
| AC-007 | 4, 5, 7, 9 |
| AC-008 | 4, 5, 9 |
| AC-009 | 4, 6, 7, 8, 9 |
| AC-010 | 6, 9 |
| AC-011 | 6, 9 |
| AC-012 | 5, 6, 8, 9 |
| AC-013 | 8, 9 |
| AC-014 | 6, 9 |
| AC-015 | 5, 6, 8, 9 |
| AC-016 | 3, 6, 9 |
| AC-017 | 4, 6, 9 |
| AC-018 | 4, 6, 9 |
| AC-019 | 4, 6, 9 |
| AC-020 | 7, 9 |
| AC-021 | 3, 7, 8, 9 |
| AC-022 | 4, 9 |
| AC-023 | 1, 2, 3, 7, 8, 9 |
| AC-024 | 9 (and the standard gate of every slice, by the conventions) |
| AC-025 | 3, 4, 9 |
| AC-026 | 4, 9 |
| AC-027 | 3, 4, 9 |
| AC-028 | 2, 5, 6, 8, 9 |
| AC-029 | 6, 9 |
| AC-030 | 2, 6, 9 |
| AC-031 | 4, 7, 9 |
| AC-032 | 1, 9 |

### Scenarios

| ID | Slices |
|---|---|
| SC-001 | 7, 9 |
| SC-002 | 7, 9 |
| SC-003 | 8, 9 |
| SC-004 | 8, 9 |
| SC-005 | 7, 9 |

SC-001, SC-002 and SC-005 unlock in slice 7; SC-003 and SC-004 in slice 8. Slices 1 to 6 have no scenarios (plan §6.1: Core and data increments with no user-facing surface; their evidence is the unit, integration and guard layers).
