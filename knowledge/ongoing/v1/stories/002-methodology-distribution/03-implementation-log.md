# 002-methodology-distribution — Implementation Log

Execution record for `/implement` (Story 002). Evidence only; requirements stay in [01-spec.md](./01-spec.md), the design in [02-plan.md](./02-plan.md) and the slices in [03-tasks.md](./03-tasks.md).

Test evidence is produced by `npm test` and recorded in `tests/status/TEST-STATUS.md`. Failed attempts count toward the 2-strike circuit breaker and are listed here.

## Failed-attempt ledger

| Slice | Check | Attempts failed | Notes |
|---|---|---|---|
| 3 | `tools/methodology/test/boundary.test.ts`: "modify files only in regenerate.ts…" and "have no bump, default or increment mode…" | **2 (circuit breaker tripped)** | Stopped; the Product Owner authorized exactly one additional attempt, which passed (attempt 3 below). History preserved. |
| 4 | `tools/methodology/test/boundary.test.ts`: "is named by no test outside this workspace's comparison and command-line tests" (AC-015 guard) | **2 (circuit breaker tripped)** | Stopped; the Product Owner approved the proposed guard fix and one more verification run, which passed (attempt 3). History preserved. |
| 6 | `tools/methodology/test/packaged-install.test.ts` "is installed in a path with a space…" | 1 | Test defect corrected; rerun passed (attempt 2). Breaker not tripped. |

## Slice 1. Methodology format layer

Started 2026-12-05 (implement session). Entry gate verified: Specify, Plan and Tasks approved by the Product Owner, Sandbox skipped, version `v1` In Development; no Show-Runner profiles configured; Product Methodology empty.

### Code checkpoints

- 2026-12-05: sub-slices 1.1 to 1.3 coded (not yet verified). Files: `packages/methodology/src/{paths,checksum,manifest,location,index}.ts`; `package.json` `files` is now `["dist", "resources", "manifest.json"]`; `tsconfig.json` gains `types: ["node"]` (the package imports `node:path`, `node:url`, `node:crypto`). No `node:fs`, no resources yet.

### Verification (after the full parent slice)

- `npm run typecheck`: pass (12 of 12 tasks). `npm run lint`: pass (8 of 8). One intermediate typecheck error in the new `manifest.test.ts` (a `delete` on a required property of a test helper type) was a compile error in the new test, corrected before any test was executed; it is not a test failure and no test attempt was consumed.
- Tests written: `packages/methodology/test/manifest.test.ts` (80 tests: SHA-256 vectors, round-trip, byte-identical serialization, every invalid manifest form, identity digest), `paths.test.ts` (101 tests: logical-path acceptance and rejection including every AC-011 syntax case, version cases, storage mapping round-trip and injectivity, inertness against the plan §1.2 auto-discovery patterns, `methodologyLocation`) and `boundary.test.ts` (8 tests). The existing `smoke.test.ts` is unchanged. `methodologyLocation` assertions sit in `paths.test.ts`; no separate file was added.
- Command: `npm test -- --workspace packages/methodology --workspace packages/core --workspace packages/agents --workspace apps/cli --workspace apps/studio`. Result: 346 executed, 346 passed, 0 failed, recorded in `tests/status/TEST-STATUS.md` at `30f63b18c908` / `dirty:ecf5ebea2479`. This included the CLI installation test, which packs `packages/methodology` with the new `files` list, and the unchanged golden-help and exit-code tests.
- A second run of `npm test -- --workspace packages/methodology` (same tree) also passed: 190 of 190. It was a redundant rerun, recorded with identical results.
- Failed attempts this slice: 0.
- Requirements covered: FR-002 (mapping and byte-exact serialization), FR-004, FR-005 (inert storage form), FR-006 (format and identity digest), FR-008, FR-011 (path syntax), FR-019 (package boundary); AC-005 (mapping part), AC-006, AC-008, AC-009, AC-011 (syntax), AC-014 (identity digest), AC-019 (package guard).
- Show-Runners: none configured (`knowledge/fundamental/show-runners/` does not exist); the slice has no user-facing surface.
- Slice 1 complete. Next: Slice 2 (Core resource access).

## Slice 2. Core resource access

### Code checkpoints

- 2026-12-05: sub-slices 2.1 to 2.3 coded (not yet verified). `packages/core/src/methodology.ts` (`getMethodologyVersion`, `listMethodologyResources`, `readMethodologyResource`; check order per plan §1.7; the manifest is read afresh on every call; `lstat`, `realpath` containment check, size pre-check, `O_RDONLY | O_NOFOLLOW` open and handle `fstat`; SHA-256 verified before any byte is returned). Exports added to `packages/core/src/index.ts` (the three functions and the `MethodologyResource` and `MethodologyLocation` types). Guards extended in `packages/core/test/boundary.test.ts` (no mutating filesystem calls, no decoding or evaluation in the methodology module, exact export set) and `apps/cli/test/boundary.test.ts` (no methodology import or manifest mention). Existing assertions are unchanged.

### Verification (after the full parent slice)

- `npm run typecheck`: pass (12 of 12). `npm run lint`: first run reported one error in the new test (`realpath` imported but unused, `no-unused-vars`); fixed by removing the import, then pass (8 of 8). That was a static check, not a test execution; no test attempt was consumed.
- Tests written: `packages/core/test/methodology.test.ts` (65 tests: byte-exact reads for CRLF, mixed endings, no trailing newline, byte-order mark, non-ASCII, empty, non-UTF-8, 200,000-character line and manifest-like content; sorted listing; empty distribution; copies; space and non-ASCII directory; package reached through a symbolic link; no caching; version equals the manifest with package `version` fields unchanged; every invalid version form; every invalid or unreadable manifest form; each AC-010 damage case including a symbolic link to identical content inside and outside the root and an intermediate-directory link; each AC-011 usage case; the FR-011 order cases; no absolute location in any message), plus guard extensions in `packages/core/test/boundary.test.ts` (3 new tests) and `apps/cli/test/boundary.test.ts` (1 new test). Existing assertions unchanged.
- Command: `npm test -- --workspace packages/core --workspace packages/agents --workspace apps/cli --workspace apps/studio`. Result: 225 executed, 225 passed, 0 failed, recorded at `30f63b18c908` / `dirty:0cd642a394e7`. The CLI golden-help, exit-code and process tests ran unchanged and passed. The two permission-dependent tests (unreadable manifest, unreadable resource) executed (not skipped); they are skipped only when the process runs as root.
- Failed attempts this slice: 0.
- Requirements covered: FR-002 (bytes through Core), FR-003 (listing), FR-006 (version through Core, bad version refused), FR-007 (Core reports the manifest version; the CLI imports nothing from the methodology package), FR-009, FR-010, FR-011, FR-019 (Core and CLI guards); AC-002 (fixture part), AC-003 (listing, stray file, unlisted request), AC-006, AC-007, AC-009, AC-010, AC-011, AC-019 (Core and CLI guards).
- Show-Runners: none configured; no user-facing surface.
- Slice 2 complete. Next: Slice 3 (development tools workspace).

## Slice 3. Development tools: integrity verification and manifest regeneration with the ledger

### Code checkpoints

- 2026-12-05: sub-slices 3.1 to 3.5 coded. 3.1: new private workspace `tools/methodology` (`@rdd-toolkit/methodology-tools`, `package.json`, `tsconfig.json`, `tsconfig.build.json`), root `workspaces` entry, `npm install --offline` (lock file gains only the workspace link and entry), `.gitattributes` with the three `-text` rules. 3.2: `src/scan.ts`, `src/integrity.ts` (findings with a code, a subject and a message; inputs are only the resource root, the manifest and an optional ledger). 3.3: `src/ledger.ts`, `src/regenerate.ts` (all checks before any write; manifest and ledger written through a temporary file and an atomic rename; unchanged files are not rewritten). 3.4: `src/run.ts` (`regenerate` command, `--help`, exit codes 0, 1, 2), `src/cli.ts` (entry), `src/index.ts`. 3.5: guard tests in `test/boundary.test.ts`.
- Interpretation recorded: a missing or malformed `--version` is a rejection (exit 1, as plan §1.8 step 1 states) rather than an argument error (exit 2). Unknown options, missing option values, an unknown command and a malformed `--kind` are argument errors (exit 2).
- No npm script, Turborepo task or other workspace invokes the tool; the guard test enforces it.
- Tests written (static checks pass): `test/ledger.test.ts`, `integrity.test.ts`, `regenerate.test.ts`, `cli.test.ts`, `boundary.test.ts`, with `helpers.ts` and `inert.ts` as shared test support. Next unfinished action: run the Slice 3 verification through `npm test`.

### Verification attempts (after the full parent slice)

- Static checks: `npm run build`, `npm run typecheck`, `npm run lint` pass; `npm ls --workspaces` exits 0.
- **Attempt 1** — `npm test -- --workspace tools/methodology --workspace packages/methodology` (recorded in `tests/status/TEST-STATUS.md`, tree `dirty:bd313fe7ad19`): 344 executed, 337 passed, **7 failed**. All 7 were classified before any change (TEST_METHODOLOGY §6) as **test-side defects, none a product defect**:
  1. `boundary.test.ts` "modify files only in regenerate.ts…": the writer regex matched the word "link" inside a message string. Over-broad guard.
  2. `boundary.test.ts` "have no bump, default or increment mode…": the test read raw source, so it matched the word "default" in a comment. The test did not strip comments.
  3. `integrity.test.ts` "a directory on the way is a symbolic link": the expected finding order was wrong; findings sort by subject, so `docs` precedes `docs/beta.md`.
  4. `integrity.test.ts` "when the ledger lists a version twice": my greedy regex produced invalid JSON, so the ledger was invalid for the wrong reason.
  5. `regenerate.test.ts` "a manifest without a ledger" and 6. "a ledger without a manifest": the asserted wording did not match the message the tool prints.
  7. `regenerate.test.ts` "a new path needs a --kind": the first path without a kind, in sorted order, is `.hidden/skills/gamma/SKILL.md`, not `docs/beta.md`.
  Corrections made to the tests only (no production source changed, no assertion removed or relaxed; guard 1 was narrowed from words to call and import forms and now also checks the `node:fs` import list).
- **Attempt 2** — the same command (recorded, tree `dirty:61abfd69f8d9`): 344 executed, 342 passed, **2 failed**. Tests 3 to 7 now pass. Still failing, both in `tools/methodology/test/boundary.test.ts`:
  - "modify files only in regenerate.ts, and there only the manifest and the ledger": `AssertionError: expected [ 'file: string', … ] to deeply equal [ 'options.ledgerPath', … ]`.
  - "have no bump, default or increment mode…": `AssertionError: expected '<regenerate.ts source>' to match /options\.version/`.
- **Second failure for these two tests: the 2-strike circuit breaker has tripped. Execution stopped; no further reruns, no edits after attempt 2.**
- Root-cause hypotheses (not yet acted on; both are again defects in the new guard tests, not in `regenerate.ts`):
  1. The regex `writeAtomically\(\s*([^,)]+)` that collects write targets also matches the function **declaration** (`async function writeAtomically(file: string, …)`), so it captures `file: string` in addition to the two real call targets. Proposed fix: skip the declaration (for example a negative lookbehind for `function `), keeping the assertion that the only targets are `options.manifestPath` and `options.ledgerPath`.
  2. The assertion `toMatch(/options\.version/)` assumes property access; `regenerate.ts` destructures (`const { version } = options;`). Proposed fix: assert the real contract instead, that the version comes only from `options` (match the destructuring) while keeping the check that no bump, increment, default or latest mode exists.
- Product code evidence: all 47 `regenerate.test.ts`, 47 `integrity.test.ts`, the ledger and CLI tests, and all 190 methodology-package tests pass; only the two guard tests above fail.
- Awaiting Product Owner direction before any further attempt. Slice 3 is **not** marked complete; sub-slices 3.1 to 3.5 are code checkpoints only. Slices 4 to 6 not started.

- **Product Owner direction (2026-12-05):** approved the two proposed test corrections and authorized exactly one additional verification attempt; approved exit code 1 for a missing or malformed version and the development-only `--repository <dir>` override for Slice 4; instructed to stop at Slice 5 if the authoritative source directory has not been provided, and not to commit.
- **Corrections applied (tests only):** the write-target guard now skips the `writeAtomically` function declaration (negative lookbehind) and still asserts the only targets are `options.manifestPath` and `options.ledgerPath`; the version guard now accepts property access or destructuring of `options` and keeps the prohibition on bump, increment, default and latest modes. No assertion removed or weakened.
- **Attempt 3 (the one authorized additional attempt)** — same command (recorded, tree `dirty:1b3f8afeecce`): 344 executed, **344 passed, 0 failed** (tools 154, methodology package 190). `npm ls --workspaces` exit 0; build, typecheck and lint pass.
- Requirements covered: FR-005 (guards), FR-006 (ledger, immutable identity), FR-008, FR-013, FR-014 (verification mechanism), FR-016 (no script or task invokes the tool), FR-019 (tools guards), BR-13; AC-005, AC-006, AC-008, AC-013, AC-014, AC-016, AC-019 (tools guards).
- Show-Runners: none configured. **Slice 3 complete. Next: Slice 4.** The failed-attempt count for Slice 3 stays recorded; Slice 4 starts with its own count at 0.

## Slice 4. Development tools: comparison with a source and the development-copy diagnostic

### Code checkpoints

- 2026-12-05: sub-slices 4.1 to 4.4 coded. `tools/methodology/src/compare.ts` (source discovery without following links, pruning `.git`, `node_modules` and the distributed resource root by canonical path, layout candidates, refusals; `verify --source` content comparison and manifest check including the pre-version state; the development-copy mode with templates `not-compared` unless requested; fixed category order, deterministic output, exit codes); `run.ts` gains the `verify` command with `--source`, `--development-copy`, `--include-templates` and the Product Owner-approved `--repository <dir>` override, plus usage text; `index.ts` exports.
- Interpretation recorded: a source file is a comparison candidate when it is listed in the manifest, **or has a logical path present in the distributed copy**, or matches the methodology layout. The middle clause is an addition to plan §1.8 so that, in the pre-version state (no manifest yet), a distributed resource whose path lies outside the layout is compared rather than wrongly reported as extra. It never hides anything: files outside the layout are still counted in the output.
- Tests written: `test/compare.test.ts` (23), the `verify` sections of `test/cli.test.ts`, and new AC-015 guards in `test/boundary.test.ts`.

### Verification attempts

- Static checks pass (`build`, `typecheck`, `lint`).
- **Attempt 1** — `npm test -- --workspace tools/methodology` (recorded, tree `dirty:29658150d70b`): 196 executed, 193 passed, **3 failed**. Classified before any change as test-side defects, none a product defect:
  1. AC-013 guard "read no package version, date, environment, child process or version-control data": it applied the `.git` pattern to `compare.ts`, whose only mention is the discovery pruning list (`new Set([".git", "node_modules"])`). Not version-control access; the guard scope was too broad.
  2. AC-015 guard "is named by no test outside…": it matched the prose phrase "development-copy" in `packages/methodology/test/boundary.test.ts` (a test title).
  3. `compare.test.ts` "refuses the distributed copy itself and anything inside it": the test passed `resources/.claude`, which does not exist (the stored directory is `_claude`), so the tool correctly reported "does not exist".
  Corrections: guard 1 now allows exactly the one pruning statement in `compare.ts` (asserted present, then removed before the unchanged pattern checks); guard 2 now matches `--development-copy`, `developmentCopy` and `compareWithSource` instead of prose; test 3 uses the existing `_claude` directory. No assertion removed.
- **Attempt 2** — same command (recorded, tree `dirty:9fd23bdb3814`): 196 executed, 195 passed, **1 failed**: AC-015 guard "is named by no test outside this workspace's comparison and command-line tests": `AssertionError: tools/methodology/test/integrity.test.ts: expected '<source>' not to match /--development-copy|developmentCopy|compareWithSource/`.
- **Second failure for this test: the 2-strike circuit breaker has tripped. Execution stopped; no further edits or reruns.**
- Root-cause hypothesis (not acted on; again a test-side defect): `integrity.test.ts` contains a helper function named `developmentCopy(variant)` that builds the arbitrary fixture development copies required by AC-014 ("the outcome is identical whatever the content of a fixture development copy"). It never runs the diagnostic, but the guard's identifier pattern `developmentCopy` matches the helper name. Proposed fix, keeping the contract (no test runs the diagnostic except the isolated comparison and command-line tests): match only the calls that run it, `compareWithSource` and the `--development-copy` argument, and drop the bare identifier `developmentCopy` from the pattern, or equivalently rename the helper to `makeFixtureDevelopmentCopy` (which also matches nothing). Either keeps the assertion that no other test invokes the diagnostic.
- Evidence the product code is sound: all 23 `compare.test.ts` tests, the `verify` CLI tests, and every other tools and methodology test pass; only the guard test above fails.
- Awaiting Product Owner direction before any further attempt. Slice 4 is **not** marked complete (sub-slices 4.1 to 4.4 are code checkpoints only). Slices 5 and 6 not started.

- **Product Owner direction (2026-12-05):** "Yes, apply fix" to the proposed correction of the AC-015 guard, with one more verification run.
- **Correction applied (test only):** the guard now matches only the calls that run the diagnostic (`--development-copy` argument and `compareWithSource`); the bare identifier `developmentCopy` is no longer matched, so the fixture-builder helper in `integrity.test.ts` is not flagged. The rule that no other test runs the diagnostic is unchanged, and the cli guard that every `verify --development-copy` test run carries `--repository` remains.
- **Attempt 3** — `npm test -- --workspace tools/methodology` (recorded, tree `dirty:125987312d9c`): 196 executed, **196 passed, 0 failed**. Build, typecheck and lint pass. The run includes `compare.test.ts` (23), the full `cli.test.ts`, and all Slice 3 tests.
- Requirements covered: FR-002 and FR-003 (fidelity, missing and extra reported), FR-012, FR-015, FR-016 (no gate consumes the diagnostic), FR-018 (tool fixtures); AC-002 (mechanism), AC-003, AC-012, AC-015, AC-016, AC-018 (tool tests).
- Show-Runners: none configured. **Slice 4 complete. Next: Slice 5, sub-slice 5.1 (availability checkpoint).**

## Slice 5. Populate, accept and version the distributed copy

### 5.1 Availability checkpoint

- 2026-12-05: the Product Owner's authoritative methodology source directory has **not been provided** in this conversation. Per the approved Tasks and the Product Owner's instruction, Slice 5 stops here. No file was copied, no `resources/`, `manifest.json` or `version-ledger.json` exists, and the development copy was not used as a substitute (OQ-2). Awaiting the directory path.
- 2026-12-05 (second request): the Product Owner's message to resume Slice 5 still contained the template placeholder `<INSERT ABSOLUTE DIRECTORY PATH HERE>` instead of a directory path. No path was guessed or searched for; 5.1 remains unmet and Slice 5 stays stopped.

### 5.1 Revised source decision and snapshot (2026-12-05)

- **Product Owner decision:** there is no separate authoritative source directory. The repository's current methodology is the canonical starting point, explicitly approved as the source of the initial distribution, with exceptions: `AGENTS.md` generic template (sections 2 and 6 replaced by placeholders), `PRODUCT_METHODOLOGY.md` an empty generic template, governing documents and Skills byte for byte. Recorded also in `01-spec.md` section 12 and `02-plan.md` (end of section 1.9). Requirements and acceptance criteria are unchanged; the working methodology files were not modified (`git diff` over them is empty).
- **Snapshot:** `/private/tmp/claude-501/s/001636966381/scratchpad/methodology-source-snapshot/` (outside the repository, not tracked, not part of any gate). 14 files, laid out as `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `PRODUCT_METHODOLOGY.md`, `.claude/skills/<name>/SKILL.md`. Thirteen files were copied byte for byte (`cmp` identical to the repository files). `AGENTS.md` was produced from the current file by replacing only the bodies of sections 2 and 6 with the placeholder text of the original template; the result is byte-identical to the original template at `e71dc34` (verified by comparison with `git show e71dc34:AGENTS.md`).
- **Inventory with checksums (SHA-256, bytes):**

| Logical path | Kind | Bytes | SHA-256 |
|---|---|---|---|
| `.claude/skills/implement/SKILL.md` | skill | 12159 | 3018db66967b7f16a122d316a8a301d1fb1e9ba543e34c0a55ed2b1c21cb7a23 |
| `.claude/skills/plan/SKILL.md` | skill | 10151 | 82f994c017ad9558d3c3c4ada16c47c4f8c6a04cf05413c8ac197892d365f7d2 |
| `.claude/skills/reconcile-methodology/SKILL.md` | skill | 4291 | 2c1a9408901c11a5bbecebc03087e4b9b2b3289138e84ddef69f4ab13e035ae0 |
| `.claude/skills/reconcile/SKILL.md` | skill | 11122 | 05d75e25a18eb716bbfeec02d2341941dac8621f67224918edd5880101680c7a |
| `.claude/skills/register-story/SKILL.md` | skill | 5127 | 35c2f9064af1c5415a6a78c29c8d0ed61c789f5860dcd347c8bef9a28a122b24 |
| `.claude/skills/register-version/SKILL.md` | skill | 3974 | 732fa74561c940902450fa6ad098986788fe66a63f0b6f1a8456ca8e9a03f25c |
| `.claude/skills/release-version/SKILL.md` | skill | 9140 | f186c4c4f01cba89f1a9a28eea8bab74b5aed457b0f4d7c062cb690298fd1f73 |
| `.claude/skills/sandbox/SKILL.md` | skill | 8040 | c50e6f6980f9112e9b203a4be95ae3dc85e0b53e0515b4066967148fc6edb06b |
| `.claude/skills/specify/SKILL.md` | skill | 10942 | d9011761d89c727eed6e06f84e67f68fd0ef1d079986e74f03fdb7a8ee7ac377 |
| `.claude/skills/tasks/SKILL.md` | skill | 8294 | 895bdc6f9d6c2f804a44d830b6cad8e247c73ea429e83126e7f69bc77762c856 |
| `AGENTS.md` | template | 13259 | 65582567832e868f3e376e14516db150559f7f9d98136c6b818a49e5b3d42098 |
| `DEVELOPMENT_METHODOLOGY.md` | governing | 30708 | 8c8ac6f217e7d1ed26bea782be46589cb323616cb9a50e718dd1131a6662c3d9 |
| `PRODUCT_METHODOLOGY.md` | template | 21 | 77a134cb6c127d070f203b1b7f2e6a5bf35977cb305cab5b63eda60e35507f91 |
| `TEST_METHODOLOGY.md` | governing | 18058 | 1f25ff1ed389d1380a3a26073021bddbe910fb0a5dd81e2f49558fd9ab75030e |

- Kinds shown are the proposed ones (A2), pending approval.
- **Gate:** the inventory and both templates are presented to the Product Owner for approval. Nothing has been copied into `packages/methodology`; no manifest, ledger or version exists. P1 and A1 to A3 follow approval, then P2 assigns `1.0.0`.
- 2026-12-05: **the Product Owner approved the 14-resource inventory and both templates** (`AGENTS.md` generic template; `PRODUCT_METHODOLOGY.md` as installed, 21 bytes). 5.1 complete: the source is the isolated snapshot. Proceeding with P1.

### 5.2 to 5.6 Population, acceptance and version assignment (2026-12-05)

Evidence is recorded in `tests/status/TEST-STATUS-by-hand.md` (created by this first manual verification) and summarized here.

- **P1:** 14 files copied byte for byte from the snapshot into `packages/methodology/resources/` under their storage names (`_claude/skills/<name>/SKILL.md.resource`, `AGENTS.md.resource`, and so on); no manifest or ledger at that point.
- **A1 (pre-version fidelity):** `node tools/methodology/dist/cli.js verify --source <snapshot>` printed `manifest: absent (pre-version state); content compared only`, `0 source files outside the methodology layout were not compared`, `result: no differences`; exit 0.
- **A2 (set and kinds):** exactly the 14 approved paths, none undecodable or non-regular. Kinds as approved: governing (2), template (2), skill (10).
- **A3 (templates):** `AGENTS.md` contains none of `RDD Toolkit is an open-source`, `apps/sandbox/`, `Local-first:`; it keeps both placeholder paragraphs and is byte-identical to `git show e71dc34:AGENTS.md`. `PRODUCT_METHODOLOGY.md` is the 21-byte heading.
- **P2:** `regenerate --version 1.0.0` with a `--kind` for each of the 14 paths: exit 0, `resources: 14`, `manifest: written`, `ledger: version added`. Created `manifest.json` and `version-ledger.json`.
- **A4:** `verify --source <snapshot>` again: no findings (complete FR-012 check, manifest check included); exit 0.
- **A5:** through the built Core, `getMethodologyVersion()` returned `1.0.0`; `listMethodologyResources()` returned the 14 paths sorted with the A2 kinds; all 14 `readMethodologyResource()` calls returned verified bytes of the manifest sizes.
- **A6:** the ledger records `1.0.0` with identity `a2a0dbc78a5a67b428156478bc2ebeb85a233aab3770394b9c20391a7fc9f4ba`, now the literal in `accepted-version.test.ts`.
- **P3 (information only):** `verify --development-copy` exit 0, templates not compared, no differences in the methodology-owned kinds; with `--include-templates`, `different AGENTS.md` (expected). The working methodology files were not modified.
- **Permanent tests added:** `tools/methodology/test/distributed-copy.test.ts` (4 tests; version-agnostic; names no version, path, count or content) and `accepted-version.test.ts` (1 test; the anchor).
- **Dependency note:** `tools/methodology/package.json` gains `devDependencies: { "@rdd-toolkit/core": "*" }` so that the gate can read the distributed copy through Core's public interface and Turborepo builds Core first. Development-only; Core does not depend on the tools workspace, so there is no cycle. Lock file updated (offline install). For `/reconcile`: the workspace graph becomes `tools/methodology → methodology` and, for tests only, `→ core`.
- **Verification:** `npm run build`, `typecheck`, `lint` pass. `npm test -- --workspace tools/methodology --workspace packages/methodology --workspace packages/core`: 486 executed, **486 passed, 0 failed** (tools 201, methodology 190, core 95), recorded at `30f63b18c908` / `dirty:00a0532010b9`. Failed attempts in this slice: 0.
- **For `/reconcile`:** `tests/README.md` (and the Fundamental test-infrastructure file) still say `TEST-STATUS-by-hand.md` is not created yet; it now exists. Not edited during implementation.
- Requirements covered: FR-001 (shipped copy exists), FR-002, FR-003, FR-004, FR-006, FR-008, FR-012 (real runs), FR-014 (permanent gate on the real copy), FR-015 (real diagnostic run), FR-016 (explicit approved action); AC-002 (closure evidence, against the approved snapshot per the Product Owner's revised source decision), AC-003, AC-004, AC-006, AC-008, AC-012, AC-014, AC-015.
- Show-Runners: none configured; the Product Owner confirmed the inventory and templates (A2, A3) before version assignment. **Slice 5 complete. Next: Slice 6.**

## Slice 6. Packaged-install verification and Story-level gate

### Code checkpoints

- 2026-12-06: sub-slice 6.1 coded: `tools/methodology/test/packaged-install.test.ts` (7 tests). It packs `packages/methodology`, `packages/schemas` and `packages/core`, installs the tarballs offline into an isolated prefix whose path contains a space and non-ASCII characters (HOME, npm cache and configuration isolated, inherited `npm_*` variables removed), probes the installed Core (version, listing, every read), compares the bytes with the repository's distributed copy, verifies the installed copy against its manifest, lists the methodology tarball (only `package.json`, `dist/**`, `manifest.json`, `resources/**`; no ledger; the installed package has no ledger), confirms the three development artifacts are byte-identical after packing, and confirms the global npm prefix is unchanged and the temporary directory removed. Sub-slice 6.2: the AC-016 check recorded in `tests/status/TEST-STATUS-by-hand.md`.

### Verification

- **Attempt 1** — `npm run build && npm run lint && npm run typecheck` pass; full `npm test` (recorded, tree `dirty:177f83e5e82a`): 655 executed, 654 passed, **1 failed**: `packaged-install.test.ts` "is installed in a path with a space and non-ASCII characters, and reads the installed copy": `expected '/private/var/folders/…' to be '/var/folders/…'`. Classified before any change: **test defect, not a product defect**. On macOS the temporary directory `/var` is a symbolic link to `/private/var` and Node reports the real path of an installed module; the test compared it with the unresolved prefix. (The product behavior is correct: the installed Core read the installed copy.) Correction: the expected path is now the `realpath` of the installed package. No assertion removed.
- **Attempt 2** — same commands: build, lint and typecheck pass; full `npm test` (recorded, tree `dirty:819aa8079697`): **655 executed, 655 passed, 0 failed** (all workspaces: CLI 128, agents 1, schemas 1, studio 1, core 95, methodology 190, test-reporter 30, tools 208, sandbox 1). The packaged-install test file takes about 1.1 s, an added cost to `npm test` as measured (plan §8 expected roughly 1.4 s).
- **AC-016:** the checksum of `resources/`, `manifest.json` and `version-ledger.json` was identical before and after both complete runs (recorded in `tests/status/TEST-STATUS-by-hand.md`).
- `tests/status/TEST-STATUS.md` holds no failed row in its latest results; the failed attempts of this Story remain in its failed-attempts table.
- Requirements covered: FR-001, FR-016 (AC-016 recorded check), FR-017, FR-018, FR-019 (CLI tests unchanged); AC-001, AC-016, AC-017, AC-018, AC-019.
- Show-Runners: none configured.
- **Slice 6 complete. All six approved parent slices are complete and verified.**

## Implement summary

- Parent slices 1 to 6 complete (6 of 6). Final full run: 655 of 655 tests passing, recorded.
- Circuit-breaker history: Slice 3 (2 failed attempts on two guard tests, one additional attempt authorized and passed), Slice 4 (2 failed attempts on one guard test, one additional attempt authorized and passed), Slice 6 (1 failed attempt, passed on the rerun). All failures were defects in new tests; none in product code. No test was deleted, skipped or weakened.
- Open items for `/reconcile`: Fundamental updates (`workspace-architecture`, `build-and-tooling`, `test-infrastructure`, `installed-methodology`, a new file for the distributed-methodology contracts); `tests/README.md` and the test-infrastructure file still say `TEST-STATUS-by-hand.md` is not created; the AC-002 closure uses the isolated snapshot per the Product Owner's revised source decision.
- Not done by design: nothing committed; the Story is not reconciled; version `v1` still lists Story 002 as Not Completed.

