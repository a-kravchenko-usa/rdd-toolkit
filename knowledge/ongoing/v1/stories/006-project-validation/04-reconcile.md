# 006-project-validation — Reconciliation

Reconciled 2026-12-06 in default mode (no `--propose`). Inputs: the Story hub, `01-spec.md` (revision 3, approved), `02-plan.md` (revision 2, approved), `03-tasks.md` (approved, all seven parent slices checked), `03-implementation-log.md`, the working tree and the recorded results in `tests/status/TEST-STATUS.md`. Closure is not release approval: nothing is committed, pushed, deployed or released.

> **Correction (2026-12-06, after review by the Product Owner).** The first version of this report was written from the reconciliation session's own earlier context and not from the persisted project state, which had moved on: it recorded the final gate as 1,486 of 1,486 at working tree `dirty:f9ab8053b8c9` with build, typecheck and lint "clean", and `Q-005` as Open and uninvestigated. The persisted state at that time already held: the investigation of `Q-005` (a defect of the test's oracle, not of the product), the corrected test with a deterministic regression test, the Product Owner's acceptance (`Q-005` **Resolved**), the finding that the slice 6 and slice 7 typecheck and lint statements were wrong (`apps/cli/test/validate-process.test.ts` failed typecheck and lint and the gates had masked it), its fix, and a repeated complete gate: **1,487 of 1,487 passed** at HEAD `6b7dc2733a69`, working tree `dirty:146b889c9098`, with build, typecheck and lint each exiting 0 on their own (typecheck and lint also uncached). The statements below are corrected to that state; the superseded statements are not repeated as current, and the history they refer to is preserved in `03-implementation-log.md` ("Q-005 test correction" and "Verification history correction and repeated final gate"), `ISSUES.md`, `tests/status/FLAKY.md` and the hub. Re-verified for this correction without changing any product or test code: `npm run build`, `npm run typecheck` and `npm run lint` each exit 0, and `turbo run typecheck --force` and `turbo run lint --force` exit 0 with nothing cached; `tests/status/TEST-STATUS.md` holds 1,487 latest rows at `dirty:146b889c9098`, all passed.

## 1. Entry gate

| Gate | Result |
|---|---|
| Specify, Plan, Tasks approved; Sandbox | Completed, Completed, Completed; Sandbox `Skipped` (Product Owner decision: a plain-text terminal report, no interactive flow to prototype) |
| Implement | `Completed`; 7 of 7 parent slices checked (26 checkboxes, none open), each backed by a recorded gate in the implementation log; the final gate of record (repeated after the corrections below, each command run separately with its own exit status): `npm run build` 0, `npm run typecheck` 0, `npm run lint` 0, uncached typecheck and lint 0, and the full `npm test` 0 with **1,487 of 1,487 passed** at HEAD `6b7dc2733a69`, working tree `dirty:146b889c9098`; the slice 6 and slice 7 records had stated typecheck and lint "clean" incorrectly (corrected in the log) |
| Product Methodology | `PRODUCT_METHODOLOGY.md` holds only its heading: no obligation applies (rechecked) |
| Show-Runners | `knowledge/fundamental/show-runners/` does not exist: no review applies or was owed |
| Methodology `2.0.0` identity | `manifest.json` `c9134b15…e713` and `version-ledger.json` `6c538ff4…10f9` byte-identical to the start of the Story, no resource changed (`git status`), anchors passing |

## 2. Requirement audit

Every row below was checked against the code and the recorded results of the final run (1,487 of 1,487, `dirty:146b889c9098`; the evidence tests named were part of it and passed; the two corrections since the first full run changed only `adoption-faults.test.ts` and the typing and escaping code of `validate-process.test.ts`, with no assertion weakened), not against a checkbox. All 19 FR, 18 AC and 5 SC are **Implemented**; none is Changed, Partial, Deferred or Dropped. No requirement was added, removed or renumbered; the clarifications C-1 to C-13 are in effect.

### Functional requirements

| ID | Requirement | Evidence | Outcome |
|---|---|---|---|
| FR-001 | Command and invocation (`validate`, no argument or option, help, global help) | `validate.test.ts` (golden help, global help, registration, nine usage errors with Core never called), `validate-scenarios.test.ts` SC-005, CLI `boundary`, `process` help golden | Implemented |
| FR-002 | Read-only; no process, network, environment, version control | `validate-process.test.ts` (runtime trace of eight outcomes: no mutating call, no write open, no `.git`, no home access; snapshots), Core `validation` and `validation-access` (a port that throws on any mutating call), Core and CLI guards | Implemented |
| FR-003 | Initialized project required; absence distinguished from an unusable path | `validation.test.ts` (not-initialized forms and the forms that are never not-initialized), SC-005 | Implemented |
| FR-004 | Unusable manifest: one error, five notices, nothing else examined | `validation.test.ts` (ten forms, each with the five notices and a trace showing no further examination), SC-005 | Implemented |
| FR-005 | Recorded resources: missing, unusable, readability probe, modified, templates | `validation.test.ts` (matrix per kind, mode-000 files of equal and different size, zero-length, equal-size larger than the buffer, a recorded size of `Number.MAX_SAFE_INTEGER`, growth after examination), `project-file-system-read.test.ts` (`digest`), SC-002 | Implemented |
| FR-006 | Manifest against the methodology it names; version scopes | `validation.test.ts` (discrepancies, `version-not-bundled`, `integration-not-registered` whatever the versions, the counting scopes), SC-003 | Implemented |
| FR-007 | Expected resources that are not recorded; probe only | `validation.test.ts` (partial adoption, unusable unrecorded files, a 5 MB file read to one byte), SC-003 | Implemented |
| FR-008 | Rules selected by the exact methodology version; limitation notice | `validation-layout.test.ts` (an exact version only, `layout-rules-unsupported`, any catalog order), `structure.test.ts`, SC-003 | Implemented |
| FR-009 | Rules are declarative data; the validation code names no layout entry | `validation-layout.test.ts` (a fictitious `9.8.7` set applied by the same code), `structure.test.ts`, Core guard (no layout name in `src/validation/`), methodology guard (literal data), the ledger gate and the pinned digest | Implemented |
| FR-010 | The layout of methodology 2.0.0 | `validation-layout.test.ts` (every positive and negative), SC-001, SC-002 | Implemented |
| FR-011 | Traversal and reading boundaries | `validation-access.test.ts` (5,000 Story folders, size-independent, no document opened), `validate-process.test.ts` (the exact listings and opened files), `validation-layout.test.ts` | Implemented |
| FR-012 | Types, links and case; never leaves the root | `project-file-system-read.test.ts`, `validation.test.ts`, `validation-layout.test.ts` (real and simulated case-sensitive volume), `validate-process.test.ts` (link loop) | Implemented |
| FR-013 | Temporary-file names (`temporary-file-present`) | `validation.test.ts`, `validate-output.test.ts` (wording: no interruption claim, no deletion advice), SC-002 | Implemented |
| FR-014 | Findings: severity, stable code, path, message, hint; all findings; not-verified notices | `validate-output.test.ts` (every code's wording, no hint naming a missing command or promising repair), `validation.test.ts` (codes, counts, order), SC-001 to SC-003 | Implemented |
| FR-015 | Output: sections, summary, verdict, fixed statement, escaping | `validate-output.test.ts` (goldens, `display`), `validate-process.test.ts` (hostile names, only the header absolute), SC-001 to SC-003 | Implemented |
| FR-016 | Exit codes 0, 1, 2, 130; none added | `validate.test.ts` (every outcome), scenarios SC-001 to SC-005, help goldens (table unchanged) | Implemented |
| FR-017 | Interruption: cooperative, `rdd: error: validation was interrupted`, 130 or SIGTERM | `validation-access.test.ts` (every n-th operation, also inside the traversal), `validate.test.ts`, SC-004 (SIGINT and SIGTERM) | Implemented |
| FR-018 | Shared Core: structured result, thin CLI, guards updated | `validate.test.ts` (CLI output equals the formatting of Core's result), Core and CLI guards | Implemented |
| FR-019 | Repeatable and fresh | `validation.test.ts` (changes between runs, identical across directories, independent of listing order), `validate-process.test.ts`, SC-001 | Implemented |

### Acceptance criteria

| ID | Criterion | Evidence | Outcome |
|---|---|---|---|
| AC-001 | Command surface | `validate.test.ts`, SC-005, help goldens | Implemented |
| AC-002 | Never changes anything | `validate-process.test.ts` (trace and snapshots for every outcome), Core recording-port tests, SC snapshots; evidence kinds kept distinct (see 4) | Implemented |
| AC-003 | Not initialized | `validation.test.ts`, SC-005 | Implemented |
| AC-004 | Unusable manifest | `validation.test.ts`, SC-005 | Implemented |
| AC-005 | Recorded resources | `validation.test.ts`, SC-002 | Implemented |
| AC-006 | Manifest against the methodology | `validation.test.ts`, SC-003 | Implemented |
| AC-007 | Partially adopted and expected resources | `validation.test.ts`, SC-003 | Implemented |
| AC-008 | Rules are data and version-aware; initialization and adoption unchanged | `validation-layout.test.ts`, `structure.test.ts`, guards, tools gates; every existing initialization and adoption test passes unchanged in the final run | Implemented |
| AC-009 | Knowledge layout, positive and negative | `validation-layout.test.ts`, `validation-access.test.ts` (5,000 folders), SC-001, SC-002 | Implemented |
| AC-010 | Traversal and reading boundaries | `validation-access.test.ts`, `validate-process.test.ts` | Implemented |
| AC-011 | Temporary-file names | `validation.test.ts`, `validate-output.test.ts`, SC-002 | Implemented |
| AC-012 | Findings and report (goldens, one line per diagnostic, no content or checksum) | `validate-output.test.ts`, `validate-process.test.ts`, SC-001 to SC-003 | Implemented |
| AC-013 | Exit codes | `validate.test.ts`, SC-001 to SC-005 | Implemented |
| AC-014 | Interruption | `validation-access.test.ts`, SC-004 | Implemented |
| AC-015 | Shared Core and guards | `validate.test.ts`, Core, CLI and methodology guards | Implemented |
| AC-016 | Fresh and repeatable | `validation.test.ts`, `validate-process.test.ts`, SC-001 | Implemented |
| AC-017 | Valid fixtures pass | `validation.test.ts` (init, init with an integration, adoption), `validation-layout.test.ts` (agreement with `PROJECT_DIRECTORIES`), SC-001, `install.test.ts` | Implemented |
| AC-018 | Environment independence | `validate-process.test.ts` (no `.git`, empty and tripwire `PATH`, canary variables, no `HOME`, terminal), guards | Implemented |

### Scenarios (executed against their approved oracles)

| ID | Scenario | Evidence (all passing in the final run) | Outcome |
|---|---|---|---|
| SC-001 | A valid project, then a repeated run | `validate-scenarios.test.ts`: exit 0, the exact report, byte-identical on repetition, from another directory and for a second identical project except the header; project and home unchanged | Implemented |
| SC-002 | Damage and drift together, then fixed by hand | `validate-scenarios.test.ts`: four errors in path order (the Story hub path shown with the tab escaped), the governing document and the temporary-file name as warnings, two edited templates counted, then exit 0 with the two warnings after the hand restorations, the temporary file untouched | Implemented |
| SC-003 | A partially adopted project, then another methodology version | `validate-scenarios.test.ts`: all five steps, including the six notices of step 4 with two unreadable files never examined and the two notices and the discrepancy of step 5 | Implemented |
| SC-004 | Interruption during a long traversal | `validate-scenarios.test.ts`: 5,000 Story folders, SIGINT (exit 130) and SIGTERM (terminated by the signal), only the interruption message on stderr, nothing on stdout, project unchanged, then a complete run exits 0 | Implemented |
| SC-005 | Not initialized, unusable manifests and invalid input change nothing | `validate-scenarios.test.ts`: the three not-initialized forms, the invalid-JSON and linked-`.rdd` forms, three usage errors and `--help`; every directory, a sentinel and the home unchanged | Implemented |

### Business rules and non-functional requirements

All 9 BR and 8 NFR are met, each through the evidence above: BR-1 (no document read: the access and process traces; Story numbering, empty and arbitrary hubs are never findings), BR-2 (an unlisted resource is inspected independently), BR-3 (severity: modified governing document or skill and temporary-file name are warnings, templates never flagged, notices carry no severity), BR-4 (the rule set is never applied to another version), BR-5 and BR-8 (no repair or restore wording; a modification is a difference, not a verdict), BR-6 (the fixed statement and the notices; no result with a notice is called valid or clean), BR-7 (extra entries are never reported), BR-9 (version folder names are never interpreted; every folder is judged by the same rule set). NFR-1 (determinism, independent of listing order), NFR-2 (a fixed three operations per Story folder, size-independent, a fixed 64 KiB hashing buffer), NFR-3 (links never followed, unreadable directories, loops and 255-character names give findings, no stack trace; no claim against a racing writer), NFR-4 (only the header holds an absolute path; no content or checksum), NFR-5 (local-first and independent: traces, environment runs, guards), NFR-6 (interruption at every operation), NFR-7 (macOS arm64, Node 24.22.2 recorded; no other platform claimed), NFR-8 (temporary fixtures only; none in the repository, no real project, Clutchbook or agent).

### Plan decisions

PD-1 to PD-11 were implemented as approved. PD-1 (rule data as a literal module in the methodology package, outside `resources/` and the manifest) and PD-2 (runtime schema validation distinct from the development-time fingerprint; no runtime tamper detection claimed; exact-version selection; gates and anchor) as specified; PD-3 (read-path contract, write paths strict) and PD-9 (`digest`, fixed buffer, always one read request) in the port; PD-4 (wording in the CLI); PD-5 (interpretations (a) to (f)); PD-6 (guards, none relaxed); PD-7 (the manifest-reading split and the shared pattern, no unrelated refactoring); PD-8 (the manifest trust boundary and the runtime consistency check); PD-10 (collisions of resolved names); PD-11 (escaped display). Deviations of detail are in section 5.

## 3. Registries

| ID | Status | Disposition |
|---|---|---|
| `Q-005` | **Resolved** (registered Open, non-blocking, during slice 6) | A randomized concurrency test of Stories 003 and 005 failed once (an `rdd adopt` and an `rdd init` both reported success, which the test counted as two manifest creators). Investigated: a **defect of the test's oracle, not of the product**: in a rare interleaving `rdd init` plans after the adoption published its byte-identical manifest and succeeds with it under `unchanged`, so only the adoption created it, exactly as the documented model says; the mechanism predates this Story (reproduced on a build of HEAD `6b7dc27`). The test was corrected within this Story (the oracle counts actual creators; a deterministic regression test reproduces the interleaving without timing; no assertion weakened; no product code, behavior or wording changed), verified, and accepted by the Product Owner, who marked `Q-005` Resolved on 2026-12-06. See `ISSUES.md` and `03-implementation-log.md` ("Q-005 test correction"). |
| `Q-002` | Resolved (unchanged) | Reused: names-only listings with at most one extra listing when the filesystem contradicts one; tested in `validation-layout.test.ts`. |
| `Q-004` | Open (unchanged) | Its lesson was applied here: process-level checks that `rdd validate --help`, a usage error and an empty directory leave the project and the home directory unchanged exist (`validate-process.test.ts`, SC-005). It concerns `rdd adopt` and stays Open for the Product Owner. |
| `Q-001`, `Q-003` | unchanged | Not affected. |

No Release Blocker exists or was registered for version `v1`. No Known Behavior applies. `tests/status/FLAKY.md` holds the Story 005 timing test and two timing-limit tests of Story 003 that this Story's runs added, none fixed (separate work), and the row of the `Q-005` test, which keeps the historical failure and now records the established cause (a test defect, corrected); see the Fundamental `testing/test-infrastructure.md`. This is local verification only; no release-environment verification exists or is claimed.

## 4. Verification, reviews and obligations

- **Gates:** every slice passed its recorded `npm test` gate. **Correction:** the slice 6 and slice 7 gates did not verify typecheck and lint: `apps/cli/test/validate-process.test.ts` failed typecheck (TS18048) and lint (`no-control-regex`); the command chain masked the failure (a pipeline into `tail`, joined with `;`) and the output was not read. The test results recorded then were correct. The file was fixed (test only, no assertion weakened, no rule disabled) and the complete gate repeated with each command on its own: build 0, typecheck 0, lint 0, uncached typecheck and lint 0, full `npm test` 0 with 1,487 of 1,487 passed (350 s) at HEAD `6b7dc2733a69`, working tree `dirty:146b889c9098`; the earlier full run recorded 1,486 (the difference is the new regression test of `Q-005`). Failed attempts during implementation, each followed by classification and one rerun: slice 1 one (out-of-date guard), slice 2 one (flaky timeout), slice 5 one (out-of-date help goldens) and two flaky timeouts, slice 6 one (the `Q-005` assertion, later established as a defect of the test's oracle and corrected); no test was failed twice in a row and the circuit breaker never stopped the work.
- **Independent reviews:** none (no Show-Runner profile exists).
- **Product obligations:** none apply (`PRODUCT_METHODOLOGY.md` holds only its heading).
- **Evidence kinds for AC-002, AC-010 and AC-018 (kept distinct):** the *runtime trace* is of the Node `fs` API (a preload wrapper), not of the operating system; the *behavior* checks are the tripwire executable, the environment runs and the snapshots; the *static guards* cover imports, `process.env` and standard input. **There is no runtime trace of network use, of child processes other than through the guards, or of environment reads.**
- **Not performed:** no by-hand check, real agent, real project or release-environment check (none was planned).

## 5. Deviations from the approved artifacts (all within authority and recorded)

1. Plan PD-1 says "frozen catalog": the exported literal is `as const` (a call such as `Object.freeze` would break the literal-data guard) and `parseStructureRuleCatalog` returns a deeply frozen copy, which Core uses on every run.
2. The runtime consistency-check failure is worded `the bundled structural rules cannot be used: a methodology resource lies inside the layout that a structural rule set describes` (PD-8 words it with "the Knowledge layout"); the plan fixes no exact string and the validation sources must name no layout entry.
3. The Core guard matches layout names as quoted or path-delimited names, because the plan's check id `knowledge-layout` is a label, not an entry.
4. The methodology guard now accepts relative imports that stay inside the package's `src/` (the approved `src/structure/` layout needs `../checksum.js`); external modules remain limited to `node:path`, `node:url` and `node:crypto`.
5. Existing tests changed by approved behavior, with no weakening: one expectation of `project-file-system.test.ts` (read operations accept `a b`, `é`, `_x` and `a\b`, PD-3) and the global-help goldens in `adopt`, `agent-command`, `agents-command`, `init`, `install` and `process` tests (the new command widens the command column). Every other existing initialization, adoption, manifest-reading and CLI test passed unchanged.
6. The slice sequencing (plan §7.2 and §7.4 split, a final gate slice) is the Product Owner-approved decision of `03-tasks.md`.
7. Two corrections after the first full run, both test code only and both authorized by the Product Owner within this Story: the oracle of `packages/core/test/adoption-faults.test.ts` (`Q-005`, with a new deterministic regression test; Core 449 to 450 tests), and the typing and escaping code of `apps/cli/test/validate-process.test.ts` (typecheck and lint). No product code, behavior, CLI wording or contract changed in either.

## 6. Fundamental Knowledge

Updated (Fundamental describes verified current state only; nothing proposed, abandoned or temporary was promoted):

- `product/project-validation.md` (new): the contract of `rdd validate`: what it checks and never does, the order and the two early cases, the findings and notices with their stable codes, recorded and expected resources, the readability probe, the manifest trust boundary, the Knowledge layout rule set for `2.0.0`, temporary-file names, output and exit codes, boundaries and how they are evidenced, limitations.
- `technical/project-validation.md` (new): the Core and CLI modules, the rule format, its runtime validation and development-time fingerprint, version selection, the port's read-path contract and `digest`, the guards and the test seams.
- `product/cli.md`: five commands, the `rdd validate` section, registration, interruption, boundaries, installation; the "validation does not exist yet" statement removed.
- `product/project-initialization.md`, `product/project-adoption.md`, `product/agent-integrations.md`: the limitation lines that said validation does not exist, and pointers to `rdd validate`.
- `technical/project-initialization.md`: the port's read-path contract, `digest`, the exported pattern and the shared manifest-file reading.
- `technical/workspace-architecture.md`: the validation modules, the rule sets in the methodology package and the new exports.
- `methodology/distributed-methodology.md`: the structural rule sets (data separate from the resources, runtime validation versus the fingerprint, selection, governance), the new gates and anchor, the package exports.
- `testing/test-infrastructure.md`: the counts (1,487 tests in 75 files, Core 450), the validation suites, the guards, the fixture CLI, the access trace flags, the installation test, the adoption concurrency suite's corrected oracle and regression test, and the flaky-test registry (three unfixed tests, and the `Q-005` test whose cause was established as a test defect and corrected).
- `README.md`: the index, the verification line and the "not yet established" list.

No change, with reason: `methodology/installed-methodology.md` (the inventory of the installed development copy is unchanged), `technical/build-and-tooling.md` (no tool, task or configuration changed), `tests/README.md` (commands and procedures unchanged), `AGENTS.md` and the other constitutional documents (not touched). The roadmap's record of Story 005's open decision about earlier methodology versions is unchanged and still applies to validation (limitations).

`Relevant tags` of the hub were checked against the canonical paths; `+product/project-validation.md` and `+technical/project-validation.md` were added; every tag resolves.

## 7. Limitations and what closure does not mean

- Closure is not release approval and not release-environment verification; nothing is committed or pushed.
- Verified on macOS (arm64) with Node 24.22.2 only; the case-only-variant rule on a case-sensitive volume is covered by a simulated port; the filesystem trace is of the Node `fs` API; nothing was run against a real project, Clutchbook or a real agent.
- Only methodology `2.0.0` has a structural rule set; a project on another version is validated by its manifest and files only, with the limitation reported. The decision about how an earlier methodology reaches the bundled one remains the open roadmap item recorded under Story 005.
- Validation checks existence and types: a passing result is not certification, and the report says so.
- `Q-005` is Resolved (a test defect, corrected and accepted by the Product Owner); the timing test of Story 005 and the two timing-limit tests of Story 003 remain unfixed and are registered in `tests/status/FLAKY.md`.
