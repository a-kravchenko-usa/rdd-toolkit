# 008-cli-distribution — Reconciliation

**Reconciled and closed 2026-12-07** (`/rdd-reconcile`, default mode). Inputs: `01-spec.md` revision 3, `02-plan.md` revision 2, `03-tasks.md`, `03-implementation-log.md`, the tracked evidence bundle `evidence/5f5e5be2f83c34afbb090ad0077a61ffd9f60c1a64a4553d45af405704e0fe46/`, the pre-Reconcile confirmation run, the source of `tools/distribution`, and the Product Owner's directions of 2026-12-07. Entry gate: specification revision 3, plan revision 2 and tasks approved; Sandbox `Skipped`; Implement `Completed`; all 43 checkboxes of `03-tasks.md` ticked, each parent slice backed by recorded gates in the log (including the circuit-breaker stops of slice 6 and their dispositions by the Product Owner). No Show-Runner profile exists (`knowledge/fundamental/show-runners/` is absent), so no independent review applies; none was substituted.

**Final verified state (local).** `rdd-toolkit-0.0.0.tgz`, SHA-256 `5f5e5be2f83c34afbb090ad0077a61ffd9f60c1a64a4553d45af405704e0fe46`, 132,094 bytes, 96 entries; every mandatory gate passed with an independently observed exit status bound to this digest; a further full `npm test` against the same file and the final implementation state also passed (exit 0, 2,328 of 2,328, fingerprint `bfa96a9de7ba` / `dirty:3e0037ec5938`). This is **local** verification: nothing was published, no release environment was used, and nothing here is release readiness.

## 1. Requirement audit

Outcomes use the original audit vocabulary. "Test" means a recorded passing test of `tools/distribution` (or the named workspace) in the final run; "gate" means a record in the final evidence bundle.

### Functional requirements

| ID | Outcome | Evidence |
|---|---|---|
| FR-001 | Implemented | `pack.test.ts` (real command, identity printed and true, a file-access trace with no write in the repository, distributed files unchanged, a refused missing output directory); SC-001 and SC-004; gate `pack` |
| FR-002 | Implemented | `publication.test.ts` (a) to (j): an existing artifact is never replaced; contested runs; SIGINT, SIGTERM and SIGHUP at three points before publication; a signal after it; SIGKILL leaves a recognizable remnant and a later run neither reuses nor removes it; the five honest post-publication outcomes; cleanup limited to owned subtrees; documented limits in `--help` |
| FR-003 | Implemented | `installed.test.ts` (only the distribution is installed; no dependency; no link leaving the prefix; no reference to the repository; clean `npm ls`) |
| FR-004 | Implemented | `installed.test.ts` (both modes, `command -v`, executable bit, shebang, from anywhere, through a link, path with spaces and non-ASCII); `matrix.test.ts` |
| FR-005 | Implemented | `identity.test.ts`, `assembly.test.ts` (single declaration), `installed.test.ts` (version equal in three places), `pack.test.ts` (root has no version) |
| FR-006 | **Changed** (approved: Product Owner decision D-1, plan revision 1, spec revision 3) | npm 11.19.1 does not refuse `npm publish --dry-run` for a private package, so the safeguard is verified by the static check, the syntax-tree inspection of npm's refusal and an executed library-level probe inside an OS-level network block (gate `safeguard`; `safeguard.test.ts`). The probe passed under `sandbox-exec` with its positive control. No publish command was ever run |
| FR-007 | Implemented | `inventory.test.ts`, `assembly.test.ts` (closure); the inventory is hand-authored, approved by the Product Owner, never written by code (guard) and byte-unchanged |
| FR-008 | Implemented | `archive-safety.test.ts` (27 synthetic archives, each rejected with entry and reason; no later step accepts) |
| FR-009 | Implemented | `exclusions.test.ts`, `scan.test.ts`, `policy.test.ts`, `installed.test.ts` (`--ignore-scripts` gives the same tree). The scan is bounded detection and says so. Review point 6 (Product Owner) removed name-prefix and generic-folder exclusion rules; the inventory is the primary allow-list |
| FR-010 | Implemented | `methodology-content.test.ts`; `matrix.test.ts` probes with no home directory (16 resources, identity `95b0d729…2d46`, equal to the repository copy) |
| FR-011 | Implemented | `matrix.test.ts` (`agents`, `init --agent claude-code`, `agent` with a mock agent), `coverage.test.ts` |
| FR-012 | Implemented | `installed.test.ts` (real global prefix, real home names and the repository's distributed files unchanged; cleanup after a forced failure); read-only installations in `matrix.test.ts` |
| FR-013 | Implemented | `matrix.test.ts`: 37 cases equal to the repository build; exit codes 0, 1, 2 and 130 observed; informational invocations of every command leave the project and home unchanged |
| FR-014 | Implemented | `coverage.test.ts` (commands read from the installed help; a command added to a copy of the installation fails the check) |
| FR-015 | Implemented | SC-003 in `installed.test.ts` (re-install, uninstall, two prefixes, project untouched) |
| FR-016 | Implemented | `evidence.test.ts`; records carry the evidence kind (E4 only with its positive control) |
| FR-017 | Implemented | `npm test` under the toolchain Node only, no network, extra Node or Docker (guards; `runs.test.ts` runs with an empty `PATH`); gate `multi-node`: Node 20.19.0, 22.12.0, 24.22.2 on macOS; exact versions in the records |
| FR-018 | Implemented | gate `linux`: three containers, full, 42 of 42 checks each, E4, non-root, no mount; `runs.test.ts` (wording, no-container record) |
| FR-019 | Implemented | the statement says so, tagged and consistency-checked |
| FR-020 | Implemented | `contract/PLATFORMS.md` written and fingerprinted before the final pack; consistency gate passed (also from the tracked bundle); finalization order followed |
| FR-021 | Implemented | gate records (observed status, argument vector, artifact digest) and the tracked sanitized bundle; two consecutive packs gave the same SHA-256 |
| FR-022 | Implemented | 19 contracts traced and the two old files removed last (implementation log); fixtures owned by the global setup and fingerprinted; duration estimates in the plan |
| FR-023 | Implemented | `policy.test.ts`, `assembly.test.ts` (a synthetic component of plain files), `coverage.test.ts`; the Studio contract holds |
| FR-024 | Implemented | `acquire.ts` imported by nothing; checksum and signature recorded separately; items removed; guards; `npm test` and packing run offline |

### Acceptance criteria

| ID | Outcome | Evidence |
|---|---|---|
| AC-001 | Implemented | `pack.test.ts`, `publication.test.ts`, SC-001 |
| AC-002 (a) to (j) | Implemented | `publication.test.ts`, SC-004. Signals are exercised at the pause points `emit`, `verify` and `before-publication`; ending the `npm pack` child on a signal is coded but not separately exercised (**limitation**, see §6) |
| AC-003, AC-004, AC-005 | Implemented | `installed.test.ts`, `identity.test.ts`, `assembly.test.ts`, `pack.test.ts` |
| AC-006 | **Changed** (approved) | as FR-006: (a), (b) executed under an effective block, (c); the disclosed dry-run limit is in the statement |
| AC-007, AC-008, AC-009 | Implemented | `inventory.test.ts`, `archive-safety.test.ts`, `exclusions.test.ts`, `scan.test.ts`, `policy.test.ts`, `installed.test.ts` |
| AC-010, AC-011 | Implemented | `methodology-content.test.ts`, `matrix.test.ts` |
| AC-012 to AC-015 | Implemented | `installed.test.ts`, `matrix.test.ts`, `coverage.test.ts` |
| AC-016 | Implemented | `evidence.test.ts` (a network claim only with E4 and its control); records name their evidence kind |
| AC-017, AC-018, AC-019 | Implemented | gates `multi-node`, `linux`; guards; statement. No Linux-only defect was found, so none was registered |
| AC-020, AC-021 | Implemented | `evidence.test.ts` (each reason code; missing status; other digest; combined record; order); the final bundle; the raw copy is retained outside the repository |
| AC-022 | Implemented | traceability in the log; global setup and `fixtures.test.ts`; durations: see NFR-4 |
| AC-023 | Implemented | `assembly.test.ts`, `policy.test.ts`, `coverage.test.ts`; no Studio file or command in the package |
| AC-024 | Implemented | `acquire.test.ts`, `boundary.test.ts`; records with separate checksum and signature results; the extracted directories and only the three pulled images were removed |
| AC-025 | Implemented | durations recorded; two consecutive packs identical; build, lint and typecheck gates with observed statuses |

### Scenarios

| ID | Outcome | Evidence |
|---|---|---|
| SC-001 | Implemented | `scenarios.test.ts` (real pack, install, commands equal to the repository build, uninstall) |
| SC-002 | Implemented | `scenarios.test.ts` (shared read-only project-local installation through a symbolic link; update of an earlier project) |
| SC-003 | Implemented | `installed.test.ts` |
| SC-004 | Implemented | `scenarios.test.ts` (real command: SIGINT, a clean run, a refused third run) |
| SC-005 | Implemented | `scenarios.test.ts` (an undeclared module; a hostile archive) |
| SC-006 | Implemented | `scenarios.test.ts` (three synthetic archives, each failure with its own reason) |

### Non-functional requirements and business rules

NFR-1 to NFR-9: Implemented. NFR-1 and NFR-9: only `acquire.js` uses the network and it was run by hand; acquired items removed. NFR-2: the real home, global prefix and repository files unchanged (tests). NFR-3: two identical consecutive packs; no timing assumption. **NFR-4:** the full `npm test` takes 372.7 s on the reference machine (plan estimate 220–265 s, because the existing `apps/cli` suite alone takes about 5 minutes); `tools/distribution` adds about 20 s (plan estimate +40–65 s); no run reached ten minutes. NFR-5 to NFR-8: Implemented (96 entries, the bounded scan, paths with spaces and non-ASCII characters, failures publish nothing). BR-1 to BR-12: held. BR-13: `Q-004` is resolved at this Reconcile (§4) after its evidence was verified and reviewed.

## 2. Verification, review and obligations

Recorded verification: every slice's Standard or Full gate (log), the final gates bound to the artifact, and the pre-Reconcile `npm test` (2,328 of 2,328). Independent review: none applies (no Show-Runner profiles). Product Methodology: `PRODUCT_METHODOLOGY.md` holds only its heading, so no obligation applies. Data classification: none defined by the constitution. Constitutional obligations: local-first (offline package; network only in the separate acquisition entry), version-control independence, shared Core, sandbox isolation (Sandbox never packed), distribution integrity, knowledge integrity and independent versioning (the methodology `2.0.0` manifest, ledger and resources byte-unchanged) all held.

## 3. Approved decisions and changes

D-1 (the FR-006 correction), D-2 (root rename), D-3 (migrate 19 contracts), I-1 to I-3, C-1 to C-10, S-1 and S-2 (plan revision 2); the inventory approval with review point 6 changed; the specification interpretations and the four implementation interpretations approved by the Product Owner on 2026-12-07 (the binding-failure reasons separated by the diagnostic fingerprint, never accepting evidence of another digest; a Linux not-verified claim needs an attempted-verification record with its reason; the `sandbox-exec` block covers the matrix commands, not the offline install; raw evidence kept in the Product Owner's home directory). No unapproved deviation exists.

## 4. Registries

| ID | Change |
|---|---|
| Q-004 | **Open → Resolved** (see the row in `ISSUES.md`): the missing process-level evidence exists in `matrix.test.ts`, runs on macOS under three Node versions and in Linux containers, and passes in the final full runs; reviewed here from its recorded evidence at the Product Owner's direction |
| Q-003 | **Unchanged, Open** by the Product Owner's direction; disclosed as a known limitation in the shipped statement |
| New Issues | none: no defect of a command's own behavior, and no Linux-only defect, was found |
| Release Blockers | none registered for this Story or this version. Local verification is not release-environment verification |

## 5. Fundamental knowledge

Created: `technical/distribution.md` (the verified mechanisms and the verified state of the final candidate), `product/distribution.md` (what the package is, how it is installed, the verified platform matrix and what is unverified). Updated: `README.md` (index, last-verified line, not-yet-established), `product/cli.md` (local installation; known limitations), the limitation lines of `product/project-initialization.md`, `project-adoption.md`, `project-validation.md`, `methodology-updates.md` and `agent-integrations.md` (the installed package was also verified on other Node versions and in Linux containers; real-agent verification unchanged), `technical/workspace-architecture.md` (the `tools/distribution` workspace, the root rename), `technical/build-and-tooling.md` (packaging, the convenience script), `testing/test-infrastructure.md` (the new suites, the removed tests, counts), `methodology/distributed-methodology.md` (packed-methodology verification). `tests/README.md` and `tests/status/TEST-STATUS-by-hand.md` were updated during implementation. **Historical versus final:** Fundamental states only the final verified state; the history (the circuit-breaker stops, the rehearsal runs, superseded intermediate runs, the sandboxed `npm test` attempt) stays here and in `03-implementation-log.md`.

## 6. Limitations and remaining work

- Verified only on macOS 27.2.1 arm64 and Debian 12 aarch64 containers, Node 20.19.0, 22.12.0 and 24.22.2, with the npm versions named; every other platform, architecture, Node and npm version is unverified; Windows is not supported. Containers share the host virtual machine's kernel. Signatures of acquired items were not verified.
- The package is not published and the name is not reserved; publication, accounts and release notes remain outside this Story (roadmap Step 16). Studio is not part of the package.
- Ending the `npm pack` child on a signal is implemented but was not separately exercised; the handled signals were tested at the pause points. After SIGKILL the staging area may remain (documented).
- The raw evidence (`~/rdd-toolkit-evidence/008-cli-distribution/final` and `…/pre-reconcile`) and the final tarball (`…/artifact/`) stay outside the repository until the Product Owner decides after Reconcile.
- Nothing is committed, pushed or published. The two removed test files are deleted in the working tree (not staged).
