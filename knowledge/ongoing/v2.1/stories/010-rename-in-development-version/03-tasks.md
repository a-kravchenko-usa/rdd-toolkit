# 010-rename-in-development-version — Tasks (Vertical Slices)

Inputs: the approved [01-spec.md](./01-spec.md), the approved and refined [02-plan.md](./02-plan.md) (sections 10 and 11), and the approved Sandbox ([02b-sandbox-notes.md](./02b-sandbox-notes.md), case `#/v2.1/010-rename-in-development-version`, the visual reference for slice 3). Status of this document: **Approved** by the Product Owner on 2026-12-19 (all six slices and their verification), with the implementation instructions of the last section, which refine slice 6's dependencies and order.

**Common rules for every slice** (stated once; not repeated below).

- Tests run only through `npm test` (`-- --workspace <dir>` and forwarded filters), never through a workspace's own `test` script (`tests/README.md`). `npm run typecheck` and `npm run lint` are part of every slice's verification. The Story 009 changes in the working tree (modified `apps/studio/src/page/WorldLayout.tsx`, `packages/presentation/CONTRACTS.md`, `tests/status/*`, Fundamental and other files, plus its untracked files) are **preserved**: each slice re-reads a file immediately before editing it, never reverts, overwrites or commits unrelated work, and a recorded `npm test` run updates the generated `tests/status/` files that already hold Story 009's uncommitted results (no commit is made here without the Product Owner).
- No Fundamental file is edited in any slice (Reconcile does it). The specification, plan and Sandbox notes are not edited. The Toolkit's own `v3` is never renamed or used as a test input; every rename test uses a synthetic temporary project.
- **Show-Runners:** none are configured (`knowledge/fundamental/show-runners/` does not exist), so no profile applies to any slice and no independent Show-Runner review is run. The Product Owner may still request a review.
- **Data & classifications:** project-defined classifications: none apply (spec section 11). Affected data are named per slice.
- **Product Methodology:** PM-1 applies; PM-2 does not (no presentation release). Each slice lists the public Documentation pages it owns (plan section 5.3); a page's digests are refreshed only with `tools/presentation verify-page` after its statements were checked against the current sources, page by page; drift owned by `Q-036` is left to it. The Documentation validator runs at the gate of slices 1, 3 and 5.
- A parent slice's checkbox means recorded complete, not verified. Verification runs after the whole parent slice.

## Slice List
- [x] **1. The command in the development copy: Skill, methodology text, constitution wording, static guards**
  - **Scope:** `.claude/skills/rdd-rename-version/SKILL.md` as plan section 1.2 to 1.8 define it (input grammar, refusals, preflight, recovery from explicit source and target with unambiguous evidence, the five ordered steps, reference rules R1 to R5 (R5, added 2026-12-19: the `Version` field of the Story hubs of the version) and the never-rewritten list, the `Formerly` field, verification and report, boundaries, the record-contract self-validation sentence); `DEVELOPMENT_METHODOLOGY.md` (§1 hub description with the optional `Formerly` field, §6 `/rdd-rename-version`, Version Operation Boundaries with the stated Fundamental exception); `AGENTS.md` exactly as the approved wording of plan section 1.10; the command's Documentation pages (`reference/skills`, `guides/versions`, `concepts/versions`, `reference/project-structure`, `reference/records`, `reference/glossary`). Development copies only: nothing under `packages/methodology/` changes. Test-only guard `tools/methodology/test/rename-skill.test.ts` (plan 6.2 item 1).
  - **Dependencies:** None
  - **Requirements:** FR-001, FR-002, FR-003, FR-004, FR-005, FR-006, FR-007, FR-008, FR-009, FR-010, FR-011, FR-012, FR-013, FR-014, FR-015, FR-016, FR-017, FR-018, FR-033; AC-001 (development copy), AC-002 to AC-011, AC-012 to AC-025 and AC-040 (as instructions: their behavior is judged in slices 2 and 6), AC-039
  - **Data & Classifications:** Methodology resources and governing documents of this repository; no project data. Classifications: None.
  - **Cross-Cutting:** Methodology authority (all rules only here); version-control independence and project isolation (the Skill's boundaries); knowledge integrity; independent versioning (nothing is frozen or bundled); constitution changed only as approved. PM-1: the command pages above, written as development-state statements. Not applicable: Studio, presentation, distribution.
  - [x] **1.1 Skill: input grammar, refusals, preflight, recovery**
  - [x] **1.2 Skill: steps, reference rules, `Formerly`, verification, report, boundaries**
  - [x] **1.3 Methodology text and the approved constitution wording**
  - [x] **1.4 Static guard `rename-skill.test.ts`**
  - [x] **1.5 Command Documentation pages and the validator**
  - **Verify (after full parent slice):** `npm run typecheck`; `npm run lint`; `npm test -- --workspace tools/methodology -- rename-skill record-contracts distributed-copy compare`; `npm test -- --workspace public-documentation`; `tools/methodology` `verify --development-copy` shows only the informational differences from `2.2.0` (nothing under `packages/methodology/` changed: checked with `git status --short packages/methodology`). Scenarios unlocked: None (no UI; the plan's Test Pyramid classification gives a methodology resource no E2E scenarios).
  - **Show-Runners (after tests pass):** None: none configured and the slice has no user-facing change.

- [x] **2. The outcome oracle and synthetic fixture projects (test-only)**
  - **Scope:** `tools/methodology/test/rename-fixture.ts` (builds the synthetic disposable project of plan 6.2 item 2: `v1` Released, `v2` and `v3` In Development with Stories in several states, fix workspace, registries with inherited rows and evidence links, a Sandbox root with a `v3` case directory, product manifests and tag-like files, decoys, quoted evidence, fenced code, a `tests/status` file), `rename-oracle.ts` (judges any resulting tree from the specification: folder and hub rename, titles, `Formerly` chain, every structural class repaired and resolving through its own link resolver, preserved facts byte-identical, files outside the write set byte-identical, refusals byte-identical with no new file, partial-state outcomes including an unrelated compatible existing version used as the target, which must come out unchanged) and `rename-oracle.test.ts` (accepts hand-made good outcomes, rejects a catalog of wrong ones). It renames nothing and is never shipped.
  - **Dependencies:** None
  - **Requirements:** FR-006, FR-007, FR-008, FR-009, FR-010, FR-011, FR-012, FR-013, FR-014, FR-015, FR-016, FR-017 (the checkable oracle for each); AC-011 to AC-024, AC-040, AC-039
  - **Data & Classifications:** Synthetic fixture data only (constitution §8); no real project and no Toolkit knowledge is read. Classifications: None.
  - **Cross-Cutting:** Oracle strictly test-only and never an executable rename engine (Product Owner, 2026-12-19); methodology authority (it encodes expectations, not the method); version-control independence (compares file trees, no Git); project isolation (temporary directories). Not applicable: PM-1 (no product text), distribution, Studio.
  - [x] **2.1 Fixture builder and its self-check**
  - [x] **2.2 Oracle for the success outcomes and the preserved-fact comparisons**
  - [x] **2.3 Oracle for refusals and partial or ambiguous states**
  - [x] **2.4 Oracle self-tests (good outcomes accepted, wrong-outcome catalog rejected)**
  - **Verify (after full parent slice):** `npm run typecheck`; `npm run lint`; `npm test -- --workspace tools/methodology -- rename-oracle`; discovery confirmed in `tests/status/TEST-STATUS.md`; the guard that no test of the workspace both computes a repository-root path and names a development-copy file still passes (`npm test -- --workspace tools/methodology`). Scenarios unlocked: None (test support; the oracle's own tests are the evidence).
  - **Show-Runners (after tests pass):** None: none configured; no user-facing change.

- [x] **3. Studio: the Rename Version pencil, compact form and dispatch**
  - **Scope:** Sandbox decisions of `02b-sandbox-notes.md` (the approved prototype is the visual reference; nothing is redesigned). `packages/agents/src/command-contract.ts` (`COMMAND_IDS` gains `rdd-rename-version`, `COMMAND_TARGETS` takes `["version"]`); `packages/presentation/src/commands/` (prefill `"<v> to "`, name extraction, the empty-name rule and words, the compact `RenameForm` rendered by `PaperComposer` for this command, agent fieldset only when needed, header and reassurance line); `packages/presentation/src/world/` and `foundation/objects/padRocket.tsx` (`renameRequestOf`; the pencil plate drawn by `PadRocket` as a plate of the name label's kind with its helper shared with the label; the transparent button laid over it by `CityWorld`; per-entry pencils in `ShortcutButton`; exports; `CONTRACTS.md`); `apps/studio/src/page/` (wiring through the existing `action` handler, no release notice for this command; verification that `WorldLayout.tsx` needs no new handler); the Studio-facing Documentation pages (`studio/visual-world`, `studio/terminals`, `guides/ai-agents`, `guides/parallel-work`, `concepts/roles`). Studio's server is expected to need no change; any change is reported.
  - **Dependencies:** None (the Sandbox is approved and recorded; FR-031's gate is satisfied)
  - **Requirements:** FR-020, FR-021, FR-022, FR-023, FR-024, FR-025, FR-026, FR-027, FR-028, FR-029, FR-030, FR-031, FR-033; AC-027 (Studio half: command availability by adapter, "not installed" words), AC-028, AC-029, AC-030, AC-031, AC-032, AC-033, AC-034, AC-035, AC-036, AC-037, AC-039
  - **Data & Classifications:** A typed version name, held in page memory only and sent as part of one command text (NFR-7); no persistence. Classifications: None.
  - **Cross-Cutting:** Presentation deliverables (optional capability, drawn only with the consumer's `action` handler; no machine capability; `CONTRACTS.md` updated and enforced by its contract-document test); methodology authority (the page enforces only the empty name); Shared Core (no logic duplicated in CLI or Studio); project isolation and agent independence (existing dispatch only); accessibility (names, descriptions, focus, reduced motion, light and dark per NFR-6). PM-1: the Studio pages above. Not applicable: persistence, API additions, distribution, PM-2.
  - [x] **3.1 Command contract (agents) and its unit checks**
  - [x] **3.2 Presentation composer: prefill, name part, empty-name rule, words**
  - [x] **3.3 The compact `RenameForm` variant in the letter**
  - [x] **3.4 The pencil plate beside the name, its button, the list pencils, exports and `CONTRACTS.md`**
  - [x] **3.5 Studio wiring and in-process dispatch tests**
  - [x] **3.6 Browser scenarios SC-001 to SC-005 in Chromium and WebKit**
  - [x] **3.7 Studio Documentation pages and the validator**
  - **Verify (after full parent slice):** `npm run typecheck`; `npm run lint`; `npm test -- --workspace packages/agents`; `npm test -- --workspace packages/presentation`; `npm test -- --workspace apps/studio -- commands page/commands boundary`; `npm test -- --workspace tests/browser -- rename-version`; the existing suites that touch what changed run unchanged and green (`release`, `shortcuts`, `world`, `foundation boundary`, `contract-document`); `npm test -- --workspace public-documentation`. Scenarios unlocked: **SC-001, SC-002, SC-003, SC-004, SC-005**.
  - **Show-Runners (after tests pass):** None: no Show-Runner profile is configured, so none applies to this user-facing slice (the Product Owner's visual approval of the Sandbox is recorded; a review can still be requested).

- [x] **4. Methodology 2.3.0 candidate prepared and presented (nothing frozen)**
  - **Scope:** Prepare, **outside the repository** (the session scratchpad), the candidate resource set (the 17 resources of `2.2.0` as they stand in the bundle plus the Skill and the development copies' changes from slice 1: `DEVELOPMENT_METHODOLOGY.md`, the `AGENTS.md` template with the approved §5 sentence only), compute its manifest, identity digest and the new update location set identity with the existing tooling (`tools/methodology regenerate --version 2.3.0` into the scratch copy), and write the presentation for the Product Owner: the identity digests, the resource list and what differs from `2.2.0` byte by byte, the rule set and record contract set that would carry over unchanged in layout, the inventory change (209 to 210), the list of tests pinned to `2.2.0` that slice 5 will have to update (found by running the affected suites against the scratch copy, read-only). The slice ends by **stopping for the Product Owner's separate decision**; it writes nothing under `packages/methodology/`, to the ledger, the location record or any fixture.
  - **Dependencies:** 1
  - **Requirements:** FR-019, FR-018 (distributed copy), AC-001 (distributed copy), AC-026 (preparation); the Product Owner's condition of 2026-12-19 (the candidate is presented for separate approval before any freeze)
  - **Data & Classifications:** Methodology resources only; no project data. Classifications: None.
  - **Cross-Cutting:** Independent versioning (no freeze or release without the separate approval; frozen `2.2.0` resources and historical fixtures preserved: checked by an empty `git status --short packages/methodology tests/fixtures/historical` and by the ledger's unchanged `2.2.0` entry); distribution integrity (the existing mechanism only); local-first. Not applicable: Studio, PM-1 (no product text changes here), PM-2.
  - [x] **4.1 Scratch candidate and its identities**
  - [x] **4.2 The pinned-test ripple list and the Product Owner presentation**
  - **Verify (after full parent slice):** the scratch candidate passes `tools/methodology verify` (integrity of manifest and resources, identity recomputed); `git status --short packages/methodology tests/fixtures/historical` prints nothing from this slice; the presentation lists every item above. Scenarios unlocked: None (preparation; no behavior).
  - **Show-Runners (after tests pass):** None: none configured; no user-facing change.

- [x] **5. Freeze and bundle methodology 2.3.0 (starts only on the Product Owner's approval of slice 4's candidate)**
  - **Scope:** After the recorded approval only: the Skill and changed resources into `packages/methodology/resources/` by the storage mapping, `manifest.json` (`2.3.0`), `version-ledger.json`, `update-location-record.json` and `ACCEPTED_UPDATE_LOCATION_SETS`; `STRUCTURE_RULE_SETS` and `RECORD_CONTRACT_SETS` entries for `2.3.0` with the pinned fingerprint tests; `INITIAL_VERSION_METHODOLOGY`; `tools/distribution/contract/inventory.json`; the adapter baseline fixture; every test pinned to `2.2.0` that the run of slice 4 listed, updated for the new bundled version without touching `2.2.0` resources, its ledger entry, rule set, location set or the historical fixtures; installed-project scenarios (`rdd init`, `rdd adopt`, `rdd update` from a `2.2.0` project, `rdd validate`, Studio availability with the Skill recorded); Documentation statements that `2.3.0` carries the command (only if frozen), and the validator. If the approval is not given within this Story the slice stays unchecked and Reconcile records the dependent criteria as not verified.
  - **Dependencies:** 1, 4, and the Product Owner's recorded approval of the candidate
  - **Requirements:** FR-001 (distributed), FR-018, FR-019, FR-020 (installed half), FR-033; AC-001 (distributed), AC-025 (distributed copy), AC-026, AC-027 (installed half)
  - **Data & Classifications:** Methodology resources, manifest and ledger of the Toolkit; no project data. Classifications: None.
  - **Cross-Cutting:** Independent versioning and distribution integrity (self-contained package, one new inventory entry, `2.2.0` frozen); shared Core (the existing init, adopt, update and validate paths, no new CLI subcommand); methodology authority; PM-1 (statements of installability, distinguishing development from released and installable). Not applicable: Studio changes, PM-2.
  - [x] **5.1 Bundle resources, manifest, ledger and location record**
  - [x] **5.2 Rule and contract sets for `2.3.0`, initial-version constant, fingerprints**
  - [x] **5.3 Inventory, adapter baseline and the tests pinned to `2.2.0`**
  - [x] **5.4 Installed-project scenarios and the Documentation statements**
  - **Verify (after full parent slice):** `npm run typecheck`; `npm run lint`; `npm test -- --workspace packages/methodology --workspace packages/core --workspace packages/agents --workspace packages/presentation --workspace tools/methodology --workspace tools/distribution --workspace apps/cli --workspace apps/studio`; `npm test -- --workspace public-documentation`; then the full `npm test` (pre-push scale; asked of the Product Owner first if estimated over ten minutes). Scenarios unlocked: None new (the five of slice 3 are re-run only if slice 5 touches what they use; their rerun is then part of the affected suites).
  - **Show-Runners (after tests pass):** None: none configured; no user-facing change.

- [x] **6. Real Claude Code verification on disposable projects (authorized)**
  - **Scope:** Materialize the synthetic fixture of slice 2 as disposable projects outside the repository, install into each the Skill **byte-identical to the frozen distributed resource** `packages/methodology/resources/_claude/skills/rdd-rename-version/SKILL.md.resource` (checked by SHA-256 against the manifest before every run; no run uses any other content), and run the **fewest runs that cover each authorized family** with real Claude Code, judging every resulting tree with the oracle: refusals (missing target, several active and no source, no active version, source released or absent, target exists, invalid names, migration lock present; each tree byte-identical); success with one `In Development` version (prompt = the new name alone) and with several (explicit `<source> to <target>`); interruption states (after the folder move, mid-repair, and an unrelated compatible existing version as the target: it must be left unchanged and reported); post-rename lifecycle compatibility (register a Story, register a version based on it, release it, rename again). No real Codex run; the deterministic Codex checks of slice 3 stand. Evidence (prompts, agent versions, oracle verdicts, trees' digests) is kept **outside tracked files** unless the Product Owner approves; the Story's implementation log records the results and the boundary: one real agent (Claude Code), synthetic projects only, no Codex, and which acceptance criteria are therefore verified in behavior and which are not.
  - **Dependencies:** 1, 2, and 5 (the Skill under test is the **frozen distributed** Skill resource, per the Product Owner's instruction of 2026-12-19)
  - **Requirements:** FR-002 to FR-017 (behavior), AC-002 to AC-024, AC-040, AC-039; the Product Owner's authorization of 2026-12-19
  - **Data & Classifications:** Synthetic projects only (constitution §8); no real project, no credentials; evidence kept outside tracked files. Classifications: None.
  - **Cross-Cutting:** Agent independence (the agent's own authentication and installation; nothing configured or managed); local-first (no network beyond the agent's own); resource limits (inspect running processes first; stop only what this slice started); never edit code during a long test run; dedicated real-world tests stay outside automatic suites. Not applicable: PM-1, distribution, Studio.
  - [x] **6.1 Materialize the fixtures and the runner procedure**
  - [x] **6.2 Run the families and judge each tree with the oracle**
  - [x] **6.3 Record results and the verification boundary**
  - **Verify (after full parent slice):** every run's tree judged by the oracle (accept for the success and recovery cases, byte-identical for each refusal) with the verdicts recorded; an oracle verdict that disagrees with the agent's own report is reported as such; a failure stops under the two-failed-attempts rule and is reported, never worked around. Scenarios unlocked: None (these are dedicated real-world checks, not the Story's E2E budget).
  - **Show-Runners (after tests pass):** None: none configured; no user-facing change.

## Coverage

Every `FR-*` and `AC-*` of the specification and every planned `SC-*` maps to at least one parent slice (which delivers it) and to the verification named there. Requirements that Reconcile alone completes (FR-032, AC-038) and a requirement satisfied by the Sandbox stage (FR-030, FR-031, AC-036, AC-037, recorded as Completed on 2026-12-19) are listed with their slice for traceability.

| Requirement | Parent slices |
|---|---|
| FR-001 | 1, 5 |
| FR-002 to FR-017 | 1 (instructions and guards), 2 (oracle), 6 (real behavior) |
| FR-018 | 1, 4, 5 |
| FR-019 | 4, 5 |
| FR-020 | 3 (contract and adapters), 5 (installed) |
| FR-021 to FR-029 | 3 |
| FR-030, FR-031 | 3 (gate recorded satisfied; case already built) |
| FR-032 | Reconcile (not a slice) |
| FR-033 | 1, 3, 5, and Reconcile |

| Acceptance criterion | Parent slices |
|---|---|
| AC-001 | 1 (development copy), 4 and 5 (distributed) |
| AC-002 to AC-024, AC-040 | 1 (as instructions), 2 (oracle), 6 (behavior) |
| AC-025 | 1 (development copy and constitution), 5 (distributed copy) |
| AC-026 | 4, 5 |
| AC-027 | 3 (Studio half), 5 (installed half) |
| AC-028 to AC-035 | 3 |
| AC-036, AC-037 | 3 (recorded Sandbox approval) |
| AC-038 | Reconcile (not a slice); Documentation pages in 1, 3, 5 |
| AC-039 | 1, 2, 3, 6 (no use of the Toolkit's `v3`) |

| Scenario | Parent slice |
|---|---|
| SC-001, SC-002, SC-003, SC-004, SC-005 | 3 |

**Order and dependencies.** 1, 2 and 3 have no prerequisites and run in that order (1 first because slices 4 and 6 need it); 4 needs 1; 5 needs 1, 4 and the Product Owner's approval of the candidate; 6 needs 1, 2 and 5 (it verifies the final, frozen Skill content, so it cannot start before the freeze is approved and slice 5 is done) and is run last, after the other slices' checks, because a real-agent run is the costliest and must not be repeated after a Skill change. Slices 1, 3 and 5 own the Documentation pages and their validator gates (PM-1).

## Implementation instructions (Product Owner, 2026-12-19)

Recorded with the approval; they bind `/rdd-implement` and change no slice's scope except slice 6's dependency above.

- Preserve all unrelated Story 009 changes. Keep the outcome oracle strictly test-only. Keep `Q-042` outside this Story's scope. Do not rename the Toolkit repository's actual `v3`.
- **Stop after slice 4** and present the methodology `2.3.0` candidate for explicit Product Owner freeze approval. **Do not begin slice 5 before that approval.** Slices 1 to 4 may be implemented in the order above; slice 6 follows slice 5.
- Real-agent verification uses the **final Skill content, byte-identical to the frozen distributed Skill resource** once the freeze is approved. It stays economical (the fewest runs) while keeping all approved scenario families and acceptance criteria.
- Do not weaken assertions or bypass verification gates.
- After all implementation and automated verification are complete, **start Studio from the updated local implementation and give the Product Owner the exact URL** for manual acceptance. **Manual acceptance is not recorded on the Product Owner's behalf.**
- Do not commit, publish, release or reconcile without the Product Owner's explicit approval.

## Correction of 2026-12-19 (Product Owner, option A)

After the first real-agent run: rule R5 (the Story hubs' `Version` field) was added to the Skill, methodology text, spec (AC-040), plan (section 12), static guards, fixture and oracle; slices 1 and 2 are re-verified on the corrected content (their boxes stay checked once that verification has passed again). The earlier freeze approval is withdrawn and the repository is back to the pre-freeze state, so **slice 5 is not done** (its first execution is recorded in the log as superseded and is re-done after the renewed approval of the corrected candidate) and slice 6 resumes only after it. Slice 5's Verify remains blocked in part by `Q-045` and is not marked verified.

**Status after the renewed freeze (2026-12-19), final:** slice 5 was carried out again on the corrected candidate. Its `tools/distribution` verification was blocked by `Q-045` until the Product Owner's Direct Fix resolved it; with `tools/distribution` 678 of 678 and `tools/presentation` 315 of 315, **the Product Owner approved slice 5's completion (2026-12-19) and it is checked**. Slice 6 ran on the exact frozen Skill (17 runs, all accepted by the oracle) and is checked.
