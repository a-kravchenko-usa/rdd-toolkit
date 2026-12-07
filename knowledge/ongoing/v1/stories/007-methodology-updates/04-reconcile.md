# 007-methodology-updates — Reconciliation

Reconciled 2026-12-07 in default mode (no `--propose`). Inputs: the Story hub, `01-spec.md` (revision 3, approved), `02-plan.md` (revision 2a, approved), `03-tasks.md` (approved, all nine parent slices checked), `03-implementation-log.md`, the working tree and the recorded results in `tests/status/TEST-STATUS.md`. The audit was made from the persisted project state, not from earlier session context. Closure is not release approval: nothing is committed, pushed, deployed or released.

## 1. Entry gate

| Gate | Result |
|---|---|
| Specify, Plan, Tasks approved; Sandbox | Completed (revision 3), Completed (revision 2a), Completed; Sandbox `Skipped` (Product Owner decision 2026-12-06: no interactive UI to prototype) |
| Implement | `Completed`; 9 of 9 parent slices checked (`03-tasks.md`: 39 checkboxes checked, none open), each backed by a recorded gate in the implementation log, with the failed attempts and Product Owner directions of slices 5 and 8 preserved |
| Final gate of record | `npm run build` 0, `npm run typecheck` 0, `npm run lint` 0, and the full `npm test` 0 with **1,883 of 1,883 passed** (recorded at revision `273902567bfa`, working tree `dirty:84606229e587`, macOS Darwin 27.2.0, Node 24.22.2; each command run on its own with its own exit status). **Checked again here:** every one of the 1,883 rows of that fingerprint in `tests/status/TEST-STATUS.md` is `passed`; the last product file changed (`packages/core/test/boundary.test.ts`, 09:33:02) is older than the first row of that run (09:33:12), and no product file changed after it, so the evidence is not stale. `npm run typecheck`, `lint` and `build` were rerun in this session and each exited 0, but all three were served from the Turborepo cache (`FULL TURBO`): they confirm that the inputs are unchanged since the earlier successful runs, not a fresh execution. `npm test` was **not** rerun here (the recorded run is current). A smoke check of the built `rdd` showed `rdd update --help`, the global help listing `update`, and `rdd update --confirm abc` ending as a usage error (exit 2) |
| Independent reviews | None owed: `knowledge/fundamental/show-runners/` does not exist (no profile applies) |
| Product Methodology | `PRODUCT_METHODOLOGY.md` holds only its heading: no obligation applies (rechecked) |
| Methodology `2.0.0` identity | `packages/methodology/manifest.json` `c9134b15…e713` and `version-ledger.json` `6c538ff4…10f9` byte-identical to the baseline recorded at the start of Implement (recomputed here); no resource changed; no methodology version added; the development-only `update-location-record.json` is outside `package.json` `files` |

## 2. Requirement audit

Every row was checked against the code and the recorded results of the final run, not against a checkbox. All 21 FR, 13 BR, 8 NFR, 32 AC and 5 SC are accounted for; none is Partial, Deferred or Dropped, and no outcome needed a deviation approval beyond those recorded in §5.

### Functional requirements

| ID | Requirement | Evidence | Outcome |
|---|---|---|---|
| FR-001 | Command surface and usage errors | CLI `update.test.ts` (golden help, registration, option list, fifteen usage errors with Core never called), `update-scenarios.test.ts` SC-005, CLI `boundary` and `process` help goldens | Implemented |
| FR-002 | Explicit, opt-in updates | `update-process.test.ts` and `update-scenarios.test.ts` SC-005 (no other command or Toolkit-version difference changes an earlier project), Core `update.test.ts` | Implemented |
| FR-003 | Order and preconditions (steps 1 to 12) | Core `update.test.ts` (each step with the traces of what was and was not examined), `update-concurrency.test.ts` (steps 3 to 9 repeated under exclusivity) | Implemented |
| FR-004 | Version comparison and its three outcomes | Core `update-version.test.ts`, `update.test.ts` (minimal inspection for equal and later), `update-scenarios.test.ts` SC-005 | Implemented |
| FR-005 | The plan and its actions | Core `update-plan.test.ts`, `update-decide.test.ts` | Implemented |
| FR-006 | Conflicts refuse the whole run | `update-plan.test.ts`, `update-decide.test.ts`, `update-concurrency.test.ts` (conflict before the identifier), SC-002 | Implemented |
| FR-007 | Strictly read-only preview, consequences, confirmation command | `update-plan.test.ts` (no write, no lock), `update-process.test.ts` (no write-flag open, no process), CLI `update-output.test.ts` (the four forms of the command), SC-001, SC-002 | Implemented |
| FR-008 | Confirmation bound to the reviewed plan | `update-plan.test.ts` (every invalidating and non-invalidating change), `update-plan-id.test.ts`, `update-concurrency.test.ts`, SC-002 | Implemented |
| FR-009 | What an update writes | `update-apply.test.ts` (every mutating operation is at a planned path, the manifest, or a run artifact), `update-process.test.ts`, SC-001 | Implemented |
| FR-010 | Replacement and creation safety, permission bits | `update-apply.test.ts`, `update-permissions.test.ts` (masks 000 and 022, special bits, the recording port), `update-faults.test.ts` | Implemented (the non-compare-and-swap gap is documented and tested as open, as the requirement states) |
| FR-011 | Order, commit point, rechecks | `update-apply.test.ts` (`current` recheck, manifest recheck, signal after the commit point), `update-permissions.test.ts` (order of the last operations), `update-faults.test.ts` | Implemented |
| FR-012 | The new manifest, two kinds of record | `update-plan.test.ts` and `update-apply.test.ts` (parity with `rdd init` and `rdd init --agent`, newly verified versus preserved baseline records, no unregistered integration) | Implemented |
| FR-013 | Failure, interruption, convergence | `update-faults.test.ts` (an interruption before every port operation and a failure at every mutating step, core-only and with an integration; convergence; a different bundle gives conflicts), `update-process.test.ts` | Implemented |
| FR-014 | Interruption handling | `update-faults.test.ts`, `update-process.test.ts` (SIGINT and SIGTERM at `file:2`, before and after the manifest), CLI `update.test.ts` (exit mapping) | Implemented |
| FR-015 | Serialization of confirmed updates | `project-file-system-update.test.ts` (A0 to A4, planted names, case-only variants, faults), `update-concurrency.test.ts` (every deterministic interleaving, 100 randomized pairs, `init` and `adopt` during an update), `update-process.test.ts` (SIGKILL at each stage, recovery), SC-003, SC-004 | Implemented (qualified to cooperating Toolkit versions, as specified) |
| FR-016 | Preservation, reading and trust boundaries | `update-plan.test.ts` (the access trace; a 3,000-file Knowledge tree and none give the same work), `update-process.test.ts`, `update-apply.test.ts` | Implemented |
| FR-017 | Integrations | Core `update.test.ts` (registration at earlier, equal and later versions), `update-apply.test.ts`, Agents `claude-code.test.ts` and `contract-conformance.test.ts` (`admits`), SC-005 | Implemented |
| FR-018 | Retired and unrecognized records | `update-plan.test.ts` (the access trace for `retire`), `update-apply.test.ts` | Implemented |
| FR-019 | Output and exit codes | CLI `update-output.test.ts` (goldens for every outcome), `update.test.ts`, `update-scenarios.test.ts` | Implemented |
| FR-020 | Boundaries | `update-process.test.ts` (tripwire executable, empty `PATH`, canary environment, no `HOME`, open standard input, with and without `.git`), Core and CLI guards (G-4, G-6) | Implemented |
| FR-021 | Admission of resource locations | Core `update.test.ts` step 9 (every rule with fixture methodologies and adapters), methodology `update-locations.test.ts`, tools `locations.test.ts`, `accepted-update-locations.test.ts`, `distributed-copy.test.ts` | Implemented |

### Business rules and non-functional requirements

| ID | Outcome | Evidence |
|---|---|---|
| BR-1 | Implemented | `update-version.test.ts`, `update.test.ts` (Toolkit version ignored) |
| BR-2, BR-3, BR-4, BR-6, BR-11, BR-12 | Implemented | `update-decide.test.ts` (an exhaustive enumeration of 1,710 combinations, the ten rules row by row, totality, role transitions), `update-plan.test.ts` |
| BR-5 | Implemented | `update-plan.test.ts`, `update-apply.test.ts` (`keep` is never presented as verified; validation still reports the discrepancy) |
| BR-7 | Implemented | `update-apply.test.ts` (a version bump alone rewrites only the manifest) |
| BR-8, BR-9 | Implemented | `update-plan.test.ts`, `update-apply.test.ts` (nothing deleted; a recorded path never widens access) |
| BR-10 | Implemented | `update.test.ts` (equal versions), `update-apply.test.ts` (partially adopted project); the roadmap question is open by design (§3) |
| BR-13 | Implemented | `update-permissions.test.ts` |
| NFR-1 | Implemented | `update-plan.test.ts` (determinism across directories and listing order), `update-plan-id.test.ts`, SC-001 |
| NFR-2 | Implemented | `update-plan.test.ts` (3,000-file Knowledge tree), `update-process.test.ts` |
| NFR-3 | Implemented as a stated model | `update-apply.test.ts` (the documented gap), `update-concurrency.test.ts` |
| NFR-4 | Implemented | `update-process.test.ts`, G-4 |
| NFR-5 | Implemented | Core guard (one entry point `updateProject`), CLI guard (G-6) |
| NFR-6 | Implemented | the implementation log's gates, each command with its own status |
| NFR-7 | Implemented | existing suites unchanged except the approved goldens (§5); methodology `2.0.0` identical; guards exactly G-1 to G-6 |
| NFR-8 | Implemented | the limits are stated in `product/methodology-updates.md` and below |

### Acceptance criteria

| ID | Evidence | Outcome |
|---|---|---|
| AC-001 | CLI `update.test.ts`, SC-005 | Implemented |
| AC-002 | `update-process.test.ts`, SC-005 | Implemented |
| AC-003 | Core `update.test.ts` (traces per step; tagged by its FR) | Implemented |
| AC-004 | Core `update.test.ts`, `update-version.test.ts` (tagged by its FR) | Implemented |
| AC-005 | `update-decide.test.ts` | Implemented |
| AC-006 | `update-plan.test.ts`, `update-concurrency.test.ts` (tagged by its FR), SC-002 | Implemented |
| AC-007 | `update-plan.test.ts`, `update-process.test.ts` | Implemented |
| AC-008 | `update-plan.test.ts`, `update-concurrency.test.ts` | Implemented |
| AC-009 | `update-apply.test.ts`, `update-plan.test.ts`, `update-process.test.ts`, `update-scenarios.test.ts` | Implemented |
| AC-010 | `update-apply.test.ts`, `update-scenarios.test.ts` | Implemented |
| AC-011 | `update-apply.test.ts` | Implemented |
| AC-012 | `update-faults.test.ts`, `update-process.test.ts` | Implemented |
| AC-013 | `update-process.test.ts` | Implemented |
| AC-014 | `update-apply.test.ts` (tagged by its FR) | Implemented |
| AC-015 | `update-concurrency.test.ts` | Implemented |
| AC-016 | `update-apply.test.ts`, Core `update.test.ts` | Implemented |
| AC-017 | `update-apply.test.ts` | Implemented |
| AC-018 | `update-apply.test.ts`, `update-plan.test.ts` | Implemented |
| AC-019 | `update-apply.test.ts`, `update-faults.test.ts` | Implemented |
| AC-020 | CLI `update-output.test.ts`, `update.test.ts` | Implemented |
| AC-021 | `update-process.test.ts` | Implemented |
| AC-022 | `update-plan.test.ts` | Implemented |
| AC-023 | the existing suites pass unchanged except the approved goldens; methodology package byte-identical; guards G-1 to G-6 (final gate of record) | Implemented |
| AC-024 | the implementation log's gates, each command run separately with its own status (rechecked in §1) | Implemented |
| AC-025 | Core `update.test.ts` step 9 (tagged by its FR) | Implemented |
| AC-026 | `update-decide.test.ts`, `update-plan.test.ts` | Implemented |
| AC-027 | `update-decide.test.ts`, `update-plan.test.ts` (tagged by their FR and BR) | Implemented |
| AC-028 | `project-file-system-update.test.ts`, `update-faults.test.ts`, `update-process.test.ts` | Implemented |
| AC-029 | `update-apply.test.ts`, `update-permissions.test.ts` | Implemented |
| AC-030 | `update-permissions.test.ts` | Implemented |
| AC-031 | CLI `update-output.test.ts`, `update-plan.test.ts`, `update-scenarios.test.ts` | Implemented |
| AC-032 | tools `locations.test.ts`, `accepted-update-locations.test.ts`, `distributed-copy.test.ts` (tagged by their FR) | Implemented |

### Scenarios (executed against their approved oracles)

| ID | Evidence | Outcome |
|---|---|---|
| SC-001 An earlier project is previewed, updated and validated | `update-scenarios.test.ts`, against the built `rdd` (including `--cwd` and the printed confirmation command run from another directory) | Implemented |
| SC-002 A conflict, a stale confirmation and their resolution | `update-scenarios.test.ts` | Implemented |
| SC-003 Interrupted, killed, recovered | `update-scenarios.test.ts`, `update-process.test.ts` | Implemented |
| SC-004 Concurrent confirmed updates, and init and adopt during an update | `update-scenarios.test.ts` (passed after the Product Owner-directed correction of one test assertion, §5) | Implemented |
| SC-005 Refusals, opt-in and invalid input change nothing | `update-scenarios.test.ts` | Implemented |

### Plan decisions

PD-1 (accepted locations, inventory and gate), PD-2 (version-control names and G-1), PD-3 (preparation, permission bits, G-2), PD-4 (the coordination lock and its transitions, G-3), PD-5 (names and the validation wording), PD-6 (the identifier and the engine order) and PD-7 (wording) are implemented as approved. PD-8 and PD-9 hold as recorded.

## 3. Registries

- `ISSUES.md`: **no change.** No new Issue is registered. `Q-002` (Resolved) was reused for the listing rule. `Q-003` (Open) is unaffected (the update claims nothing about instruction loading). `Q-004` (Open) is unaffected; its lesson was applied (`--help` and the empty-directory run are checked at process level). `Q-005` (Resolved) lesson applied (the concurrency oracle counts writers). No Known Behavior applies.
- `RELEASE-BLOCKERS.md`: **empty; no change.** The version still has no Release Blocker designated.
- **Open roadmap decision, recorded and not closed by this Story (spec C-1, OQ-3):** how an unrecognized, earlier-methodology project reaches the bundled methodology. It is a Product Owner decision to be taken before real-world Clutchbook integration (roadmap Step 08); a possible direction recorded for that decision is for the Toolkit to carry, with each methodology version, the checksums of its files. Equal-version repair or synchronization (adding a missing methodology file) is likewise a separate capability. It is recorded in the Fundamental documents (`README.md`, `product/methodology-updates.md`, `methodology/distributed-methodology.md`) and was not registered as an Issue because only the Product Owner decides whether it is one.
- The flaky registry `tests/status/FLAKY.md` gained the third occurrence of an existing row and one new row; neither relates to this Story's code (cause and rerun evidence are in the registry).

## 4. Verification, reviews and obligations

- Verification: the final gate of record (§1). Process-level evidence: SIGINT, SIGTERM and SIGKILL on real processes at each pause point; the installed `rdd update` previews and applies on a synthesized earlier project exactly as the repository build.
- Independent reviews: none applied (no Show-Runner profile). Product obligations: none (`PRODUCT_METHODOLOGY.md` holds only its heading).
- **Limits of the evidence (stated, not claimed as covered):** macOS with Node 24.22.2 only; no operating-system crash or power-loss durability, no hostile or racing writer that is not a confirmed update, no real case-sensitive volume (a simulated port is used), no Windows or Linux evidence; the process-level traces are of the Node `fs` API, not of the operating system, and none of network or environment reads (those rest on static guards and behavior tests); the permission guarantee covers POSIX bits only (not owner, group, ACLs, extended attributes or hard links); the check-then-replace limitation (not a compare-and-swap) is documented and tested as an open gap.
- This is **local** verification. Nothing was verified in a release environment, and no Release Blocker depends on it.

## 5. Deviations from the approved artifacts (all within authority and recorded)

- **Product Owner directions during Implement:** after three failures of one test of slice 5 (the interleaving test; root cause a test defect: its counting probe counted two calls its pacing proxy could not pace), the test was corrected on the Product Owner's direction (test only, one shared counting mechanism, every pacing point asserted reached); after two failed attempts of one SC-004 assertion in slice 8 (a case-sensitive regular expression, a test defect), the Product Owner authorized the one-assertion correction and its single rerun. No product behavior or oracle was weakened; both failed-attempt sequences remain recorded in the log.
- **The internal injection point `seams.apply` of `runUpdate` is retained** (Product Owner approval 2026-12-07, on the condition that it is unreachable through the public API and never substitutes production behavior). A guard test confirms that `runUpdate` is not exported, `updateProject` passes no seam, and no production path produces the temporary `apply-reached`.
- **Decisions within authority, recorded in the log:** an unusable manifest or `.rdd` is the structured status `manifest-unusable` (Core's guard forbids the wording of a link; the CLI words it); the location-set identity is computed over every bundled resource after the verified read; the additive Core export `COORDINATION_STATE_PATH` so that the CLI words the lock path without naming `.rdd`; wording details PD-7 left open (row ordering, the `Changed:` block, the run-state rows); the access, determinism and identifier tests sit in `update-plan.test.ts` rather than a separate `update-access.test.ts`.
- **Goldens changed, and only these:** the command lists (`process.test.ts` help, CLI `boundary.test.ts`), and the `temporary-file-present` message and hint in `validate-output.test.ts` (code, severity and detection unchanged; the allowed-command list of the hint test now includes `update`), as spec PC-7 authorizes. Modified existing test files otherwise: the agents `admits` additions, the Core and methodology guards (G-1 to G-5), `distributed-copy.test.ts`, `install.test.ts` and the fixture CLI.
- **Findings of this audit, none a product defect or an unresolved requirement:** (1) the hub's `Status` line still said slice 7 of 9 while the stage table said Implement `Completed`; corrected by this closure. (2) The implementation log says 27 of 32 acceptance criteria are named in test descriptions; actually nine are not tagged with their own identifier (AC-003, AC-004, AC-006, AC-014, AC-023, AC-024, AC-025, AC-027, AC-032). Each has evidence under its requirement or business-rule tags (the rows above); the tagging gap is a documentation matter, not an evidence gap. (3) `tests/status/TEST-STATUS.md` still lists six `failed` rows: five name tests whose titles no longer exist (renamed or replaced in earlier Stories or by development corrections within this Story) and one is a failure of an earlier revision of a test since renamed; each corresponds to a test that passes in the final run, and the generated file keeps the last row of a renamed test by design (`testing/test-infrastructure.md`, "Not established": pruning of rows for deleted or renamed tests).

## 6. Fundamental Knowledge

| File | Change and why |
|---|---|
| `product/methodology-updates.md` (new) | The verified user-visible contract of `rdd update`: opt-in, the order of the run, admission, the plan and its ten ordered rules, conflicts, the preview, the plan identifier, what is written and the safety rules, the manifest, failure and convergence, serialization, integrations, what is examined, boundaries, exit codes, limitations |
| `technical/methodology-updates.md` (new) | The Core modules, the port additions, the guards G-1 to G-6, adapter admission, the CLI wiring and the test seams |
| `product/cli.md` | Six commands; `rdd update` section; `cwdGiven`; the `createUpdateCommand` seam; the warning line; interruption list; boundaries (guards, process execution, writes); installation |
| `product/project-initialization.md`, `product/project-adoption.md` | The "not provided" statements: methodology updates now exist as the confirmed, plan-bound `rdd update`; adoption's limitation says a missing file is recreated only at an earlier recorded version |
| `product/project-validation.md` | The `temporary-file-present` row and its description name `rdd update` (code, severity and detection unchanged) |
| `product/agent-integrations.md` | The optional `admits` rule and the update of a recorded integration |
| `technical/project-initialization.md` | A pointer to the port additions and the three narrow relaxations; the guard sentence now lists the one `rename` inside `replace` and the single `.git` declaration exception |
| `technical/workspace-architecture.md` | The CLI, Core, methodology, agents and tools rows; the public interfaces |
| `methodology/distributed-methodology.md` | The new "Accepted update locations" section (identity, accepted list, development-only record, approval procedure), the `locations` command, the new gates and guard, the updated usage statements |
| `testing/test-infrastructure.md` | Counts (1,883 tests in 92 files), the update suites, the `update-paused` fixture, the access trace and installation test, the flaky registry (five rows) |
| `README.md` | Index, last-verified line, the "not yet established" list |

No Fundamental statement from Story 007 is a plan, a proposal or a Sandbox detail. `AGENTS.md`, the knowledge architecture and the Show-Runner principles were not changed. Links and anchors in `knowledge/fundamental/` were checked by script (none broken).

**Relevant tags** in the Story hub now include the two new canonical documents; every earlier tag still resolves.

## 7. Limitations and what closure does not mean

- Closing the Story is not release approval and not issue closure. Nothing is committed or pushed; the working tree holds all of this Story's product code, tests and Knowledge as uncommitted changes, and the Product Owner decides about the commit.
- No release-environment verification exists. The unresolved roadmap decision (§3) is outside this Story and still open.
- The Fundamental documents describe the verified state at 2026-12-07; the evidence is the recorded final run named in §1.
