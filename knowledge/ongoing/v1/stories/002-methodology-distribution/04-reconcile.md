# 002-methodology-distribution — Reconciliation

Reconciled 2026-12-06 in default mode.

**Inputs:**
- [`01-spec.md`](./01-spec.md): approved (19 FR, 19 AC), including the FR-007/AC-007 correction approved during planning and the source decision recorded in §12 during implementation
- [`02-plan.md`](./02-plan.md): approved (revision 2)
- [`03-tasks.md`](./03-tasks.md): approved, all six parent slices and all sub-slices checked
- [`03-implementation-log.md`](./03-implementation-log.md)
- `tests/status/TEST-STATUS.md` and `tests/status/TEST-STATUS-by-hand.md`
- the working-tree source

**Entry gate:**
- Specify, Plan and Tasks: Completed, with Product Owner approvals recorded in the hub.
- Sandbox: `Skipped` by Product Owner decision.
- Implement: Completed. All 6 parent slices are checked, each with recorded verification. Circuit-breaker history is in the implementation log.
- Show-Runner reviews: none are required (no profiles are configured).
- Product Methodology obligations: none (`PRODUCT_METHODOLOGY.md` holds only its heading).

The gate is satisfied.

## 1. Verification evidence

**Re-verified during reconciliation on the exact working tree that is being closed:**
- `npm run build`, `npm run lint` and `npm run typecheck` passed.
- A full, unfiltered `npm test` executed 655 tests: 655 passed, 0 failed, recorded at `30f63b18c908` / `dirty:98432f9eefec` (about 14 s). By workspace: `apps/cli` 128, `apps/sandbox` 1, `apps/studio` 1, `packages/agents` 1, `packages/core` 95, `packages/methodology` 190, `packages/schemas` 1, `tests/reporter` 30, `tools/methodology` 208.
- A checksum over `packages/methodology/resources/`, `manifest.json` and `version-ledger.json` was identical before and after that whole chain (AC-016; the earlier records are in `TEST-STATUS-by-hand.md`).
- `git status` shows no change to `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `PRODUCT_METHODOLOGY.md` or `.claude/` (the development copy is unmodified, AC-005). Existing assertions of Story 001's CLI and Core tests were not edited: the diff of `apps/cli/test` and `packages/core/test` only adds lines.
- `tests/status/TEST-STATUS.md` holds 655 latest rows, all `passed`. It also keeps the failed attempts of both Stories (16 rows), including those of this Story's circuit-breaker events.

**Manual verification (recorded in `tests/status/TEST-STATUS-by-hand.md`):** the initial distribution acceptance P1, A1 to A6 and P3, and the AC-016 checksum records, executed 2026-12-05 and 2026-12-06.

**Implementation evidence:** the implementation log records every attempt. Failures were all defects in new tests (guard regexes that were too broad or wrong, wrong expectations, a macOS `/var` link), never in product code. Slices 3 and 4 each tripped the 2-strike breaker once; the Product Owner authorized one additional attempt for each, and both passed. No test was deleted, skipped or weakened.

**Limitations:**
- Local verification on macOS with Node 24.22.2 only; the declared engines `^20.19.0 || >=22.12.0` are not verified on 20.x or 22.x. It is not release-environment verification, and nothing was published.
- The initial acceptance (AC-002) compared the distribution with an isolated snapshot that was itself derived from this repository's methodology files (see §2, Changed). It confirms fidelity to the approved derivation, not to an independent source. The snapshot lived outside the repository (the session scratchpad), so its checksums, recorded in the implementation log, are the lasting evidence.
- Three tests (an unreadable manifest, an unreadable resource, an unreadable stored file) rely on `chmod` and are skipped when run as root; they executed here.

## 2. Requirement audit

Outcomes are **Implemented** unless noted. Tests are in `packages/methodology/test/`, `packages/core/test/`, `apps/cli/test/` and `tools/methodology/test/`.

| ID | Outcome | Evidence | Slice |
|---|---|---|---|
| FR-001 / AC-001 | Implemented | `packaged-install.test.ts`: tarballs installed offline into an isolated prefix; the installed Core lists and reads all resources; no network, download or build step | 5, 6 |
| FR-002 / AC-002 | Implemented; **closure evidence Changed** (approved) | Fixture part: `methodology.test.ts` (CRLF, mixed endings, no trailing newline, byte-order mark, non-ASCII, empty, non-UTF-8 and long-line content read back byte-identical), `manifest.test.ts`, `paths.test.ts` (reversible mapping). Real copy: A1 and A4 (`verify --source`: no differences, before and after version assignment). Changed: the Product Owner decided on 2026-12-05 that no separate authoritative directory exists and that the repository's methodology is the canonical source, so the verification ran against an isolated snapshot derived from it, and the Product Owner approved the inventory and templates before `1.0.0`. | 1, 2, 4, 5 |
| FR-003 / AC-003 | Implemented | `methodology.test.ts` (sorted list, stray file never listed and a usage failure), `integrity.test.ts`, `compare.test.ts`, `distributed-copy.test.ts`; manual A2 (exactly the 14 approved paths) | 2, 4, 5 |
| FR-004 / AC-004 | Implemented | `manifest.test.ts` (kind set), `distributed-copy.test.ts` (valid kinds); manual A2 and A3 (template text byte-identical to the original at `e71dc34`; `PRODUCT_METHODOLOGY.md` is the starting heading). Template content is checked manually by design (plan §6.3), not by a permanent test. | 1, 5 |
| FR-005 / AC-005 | Implemented | `tools/methodology` `boundary.test.ts` (no runtime source names a development-copy file; the no-test-reads-development-copy heuristic; inertness of every stored file; `.gitattributes` rules), `paths.test.ts` (mapping never matches an auto-discovery pattern), `distributed-copy.test.ts`; development copy unmodified | 1, 3, 5 |
| FR-006 / AC-006 | Implemented | `manifest.test.ts`, `ledger.test.ts`, `methodology.test.ts` (version from the manifest; every malformed form refused as operational), `integrity.test.ts` and `regenerate.test.ts` (ledger identity), `accepted-version.test.ts` (anchor) | 1 to 5 |
| FR-007 / AC-007 | Implemented, as corrected | `methodology.test.ts` (changing only the manifest version changes Core's result; package `version` fields unchanged), Core and CLI `boundary.test.ts` (Core reads no `package.json`; the CLI imports no methodology package and names no manifest). `rdd --version` still reports the Toolkit version (Story 001 tests unchanged). | 2 |
| FR-008 / AC-008 | Implemented | `manifest.test.ts`, `regenerate.test.ts` (three repeated regenerations byte-identical), `distributed-copy.test.ts` | 1, 3, 5 |
| FR-009 / AC-009 | Implemented | `methodology.test.ts`; Core `boundary.test.ts` (exactly three exported read functions, no mutating filesystem call); CLI `boundary.test.ts` | 2 |
| FR-010 / AC-010 | Implemented | `methodology.test.ts`: changed byte, deleted file, directory, links to files inside and outside the root (with identical content), intermediate-directory link, unreadable file, wrong size or checksum, invalid or unreadable manifest; intact resources unaffected | 2 |
| FR-011 / AC-011 | Implemented | `paths.test.ts`, `methodology.test.ts` (every syntax case, case variants, unlisted and stray paths, the four-step order of checks) | 1, 2 |
| FR-012 / AC-012 | Implemented | `compare.test.ts`, `cli.test.ts` (missing, extra, different including line endings only, manifest mismatch, deterministic output, nothing modified, pre-version state); real runs A1 and A4 | 4, 5 |
| FR-013 / AC-013 | Implemented | `regenerate.test.ts`, `cli.test.ts`, `ledger.test.ts`; guards: no version from `package.json`, dates, environment, child process or version control | 3 |
| FR-014 / AC-014 | Implemented | `integrity.test.ts` (each failure condition and each ledger condition, naming the path or version; identical findings beside three different development copies), `manifest.test.ts` (identity digest), `distributed-copy.test.ts` (gate on the real copy) | 1, 3, 5 |
| FR-015 / AC-015 | Implemented | `compare.test.ts` and `cli.test.ts` (templates `not-compared` by default, compared when requested, informational exit 0, nothing modified); guards: no script, task or test runs the diagnostic except isolated fixture runs; real run P3 | 4, 5 |
| FR-016 / AC-016 | Implemented | `TEST-STATUS-by-hand.md` AC-016 checksum records (identical across the full build, lint, typecheck and test chain, twice, and again during reconciliation); `cli.test.ts` (no default version, no environment fallback); guards on scripts and tasks | 3 to 6 |
| FR-017 / AC-017 | Implemented | `packaged-install.test.ts` (offline, space and non-ASCII prefix, bytes equal the repository copy, manifest verifies, tarball holds only `package.json`, `dist/**`, `manifest.json`, `resources/**`, no ledger, global prefix unchanged, directory removed) | 6 |
| FR-018 / AC-018 | Implemented | The full recorded `npm test` above (655 tests, all passing, all new tests present in `TEST-STATUS.md`), build, lint and typecheck pass; tests use temporary directories and synthetic fixtures | 6 |
| FR-019 / AC-019 | Implemented | Methodology, Core and CLI `boundary.test.ts`; Story 001's golden-help, exit-code and process tests pass unchanged | 1, 2, 6 |
| `SC-*` | None planned | Plan §6.1 classifies the Story as Pure Engine / Backend Utility with 0 E2E scenarios | — |

**Approved changes and dispositions:**
- **AC-002 / OQ-2 closure source** (Changed, Product Owner, 2026-12-05): described in the AC-002 row and recorded in `01-spec.md` §12 and `02-plan.md` §1.9.
- **FR-007 / AC-007** (corrected during planning, approved): Core reports the methodology version and the CLI the Toolkit version.
- **Exit code 1 for a missing or malformed methodology version** and the development-only **`--repository <dir>`** override of the diagnostic: approved by the Product Owner (2026-12-05).
- **Version ledger** (development-only, excluded from the package; no mandatory version-increase policy): approved with the specification.

**Implementation details within the approved plan.** These are not specification deviations; they are recorded for transparency:
- A source file is a comparison candidate when it is listed in the manifest, has a logical path present in the distributed copy, **or** matches the methodology layout. The middle clause extends plan §1.8 so that in the pre-version state a distributed resource outside the layout is compared rather than reported extra. It hides nothing (files outside the layout are counted). It was disclosed to the Product Owner at the Slice 4 stop.
- `tools/methodology` declares a development-only `devDependency` on `@rdd-toolkit/core`, so the permanent gate reads the distribution through Core's public interface and Turborepo builds Core first. The plan's graph showed only `→ methodology`. Core does not depend on the tools, so there is no cycle.
- The `methodologyLocation` assertions sit in `paths.test.ts` (no separate test file). `ledger.test.ts` (24 tests) was added for the ledger module, beyond the plan's file list.
- Writes use a temporary file and an atomic rename; unchanged files are not rewritten.

**Non-functional requirements:**
- **Determinism:** manifest, ledger, listing, findings and tool output are sorted and byte-stable; repeated regenerations are identical.
- **Integrity and security:** SHA-256, path syntax before any filesystem access, `lstat`, containment `realpath` check and `O_NOFOLLOW`; content is never decoded, executed or interpolated (guards).
- **Portability:** line-ending protection by `.gitattributes -text`; macOS only, with the Node limitation noted in §1.
- **Size:** the 14 resources total about 148 KB; nothing assumes the set stays small.
- **Privacy:** messages name logical paths only; tests assert no absolute path in Core messages and tool output.

All are met.

**Constitutional obligations (§6):** confirmed by code inspection and the guard tests.
- Local-first, Version control independence: offline, directory comparison only, no Git use by shipped code.
- Methodology authority: resources are opaque bytes; no methodology rule is encoded in TypeScript.
- Filesystem truth, Knowledge integrity: damage is reported, never repaired; neither side of a comparison is modified; the development copy is untouched.
- Independent versioning: the version lives only in the manifest, is supplied explicitly and is never chosen by the Toolkit.
- Shared Core: Core is the only runtime reader; the CLI does not touch the methodology package.
- Sandbox isolation: unaffected. Distribution integrity: the methodology package ships its resources and manifest (the Toolkit's whole-package policy belongs to Story 008). Agent independence: not exercised.

## 3. Reviews and product obligations

- **Show-Runners:** not applicable. `knowledge/fundamental/show-runners/` does not exist, so no review was required or performed.
- **Product Methodology:** `PRODUCT_METHODOLOGY.md` holds only its heading, so no obligations apply.

## 4. Fundamental knowledge updated

| File | Change |
|---|---|
| `knowledge/fundamental/methodology/distributed-methodology.md` (new) | The verified distributed-methodology contract: resources and version, package contents, inert storage form, logical paths and versions, manifest, version ledger and identity, Core access and its failure categories, the development commands, the permanent gates, how the distribution changes, initial acceptance and limitations. New, because no existing file described distributed content. |
| `knowledge/fundamental/methodology/installed-methodology.md` | Pointer to the distributed copy; `PRODUCT_METHODOLOGY.md` described precisely (heading only, 21 bytes) instead of "empty (zero lines)"; `TEST-STATUS-by-hand.md` no longer listed as absent. |
| `knowledge/fundamental/technical/workspace-architecture.md` | `tools/methodology` workspace; Core and methodology package content and public interfaces; dependency graph (including the tools' development-only Core dependency and the CLI's independence from the methodology package); `.gitattributes`; `tests/status` contents. |
| `knowledge/fundamental/technical/build-and-tooling.md` | Root `workspaces` list; per-workspace scripts and `types` for the new workspace and package; line-ending protection; verified run updated to 655 tests, about 14 s; `files` allow-list for the methodology package. |
| `knowledge/fundamental/testing/test-infrastructure.md` | Inventory updated (655 tests in 34 files, by workspace), guard and packaged-install conventions, permission-dependent tests, and the manual verification record; `TEST-STATUS-by-hand.md` no longer "not established". |
| `knowledge/fundamental/README.md` | Index entry for `methodology/distributed-methodology.md`, verification note, narrowed "Not yet established" list, and the product-methodology wording. |

Also corrected: a stale statement in `tests/README.md` ("`TEST-STATUS-by-hand.md` … created when the first manual verification … exists"). It is not Fundamental, but it is the testing entry point.

Not changed: `product/cli.md` (CLI behavior is unchanged; its statement about the packable dependency chain remains accurate), `AGENTS.md` and the Show-Runner standing principles (no constitutional or structural change).

## 5. Issues and release blockers

- **New Issues:** none. All discovered problems were defects in new tests, fixed within the Story under the circuit-breaker rules.
- **Existing Issue Q-001** (Open, non-blocking, originated in Story 001): unaffected by this Story; no new evidence. It stays Open.
- **Known Behavior:** none applies.
- **Release Blockers:** none designated; `RELEASE-BLOCKERS.md` is empty. No version release blockers remain.
- **Release readiness:** closing this Story is local verification only. It is not release-environment verification and not release approval.
