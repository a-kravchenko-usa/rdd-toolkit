# 008-cli-distribution — Tasks (Vertical Slices)

**Inputs:** `01-spec.md` (approved, revision 3; 24 FR, 13 BR, 9 NFR, 25 AC), `02-plan.md` (approved, revision 2, with conditions C-1 to C-10 and S-1, S-2; scenarios SC-001 to SC-006; sections cited as "plan §x"), Sandbox `Skipped` (Product Owner decision, 2026-12-07: no interactive UI). The Story changes **no product source**: all new code is development infrastructure in `tools/distribution`, plus the root rename and one convenience script (plan §4.1).

## Conventions

- **Tests run only through `npm test`** (recorded in `tests/status/TEST-STATUS.md`). A direct `vitest` run is not evidence (`tests/README.md`).
- **"Standard gate"** in a `Verify` line means: `npm run build`, `npm run typecheck`, `npm run lint`, then `npm test -- --workspace tools/distribution --workspace tools/methodology` (the second workspace because its guard scans every npm script and `turbo.json`, plan F-7). **"Full gate"** means the same three commands followed by a full `npm test`. **Exit-status integrity (FR-021, AC-021, AC-025):** each command is run on its own, its exit status is read from that command, and no `&&` chain, pipeline, background task or summary line stands for several commands. No gate is recorded as passed without its own observed status. Gate attempts are recorded in `03-implementation-log.md`.
- **Verification runs after the whole parent slice.** Sub-slices are code checkpoints only (`TEST_METHODOLOGY.md` §4).
- **No product change, no methodology change.** In every slice the implementation log records that no file under `apps/*/src`, `apps/*/bin`, `packages/*/src` or any `package.json` other than the root's and the new workspace's changed, and that the distributed methodology's resources, manifest and ledger are byte-identical (version `2.0.0`, identity `95b0d729…2d46`). A slice that finds it needs a product change stops and returns to the Product Owner.
- **Existing tests unchanged.** Every existing test keeps its assertions. The only removals are the two installation test files, in slice 4, last, under plan §7.6. The old rows stay in `tests/status/TEST-STATUS.md`.
- **Guard rule F-7.** Development-copy names (`version-ledger`, `packages/methodology` and similar) appear only in contract JSON; tests that name them never compute the repository root; no npm script or `turbo.json` entry contains a forbidden string.
- **Network.** Nothing in `npm test` or in packing or verification uses the network. The acquisition entry (slice 7) is the only code allowed to, runs only on explicit invocation, and the Product Owner has already authorized acquiring official Node distributions and one official Node image for isolated verification (FR-024). No publication, account, token or registry write exists anywhere.
- **Rehearsal versus final.** Candidates, runs and bundles made before slice 8 are **rehearsal**: they have no evidential status, are never written to the repository, and are never described as verification of the final artifact (FR-020, BR-11).
- **Isolation wording.** Records and statements name their evidence kind (E1 to E4, FR-016); "no network connection was made" is written only where E4 was demonstrated with its positive control.
- **Synthetic data only** (BR-9): temporary directories, isolated HOME and npm caches, mock agents. No real project, Clutchbook, real agent or credential.
- **Circuit breaker and time.** The 2-strike circuit breaker applies to every slice gate (`TEST_METHODOLOGY.md` §4). A run estimated over ten minutes is put to the Product Owner first (plan §7.3 estimates none). Code is never edited during a long run. **Nothing is committed or pushed, and nothing is published, by any slice.** Files written into the working tree are left for the Product Owner to commit.
- **Product Methodology:** `PRODUCT_METHODOLOGY.md` holds only its heading, so no obligation applies (rechecked against the approved plan). **Show-Runners:** none configured (`knowledge/fundamental/show-runners/` does not exist), so no slice has a review; each slice states this explicitly. **Data classification:** the constitution defines none, so "Data" lists the affected data only.
- **Issues:** `Q-004` stays Open; its missing evidence (informational invocations of every command at process level) is produced in slice 4 and identified in the records for **Reconcile's** review. `Q-003` is a disclosed limitation (statement, slice 5 and 8). No Issue or Release Blocker is registered by this breakdown; a defect found later follows BR-8. No Known Behavior applies.
- **Sequencing decision (for approval).** Plan §8 names six delivery boundaries. They are kept in order and refined into **eight** parent slices so that each gate stays small and demoable: boundary 2 (assembly and packing) becomes slices 2 and 3 (a verified staged candidate, then safe publication); boundary 4 (evidence and statement, and the refusal probe) becomes slices 5 and 6 (the probe is an independent subsystem); the module-graph closure rules belong with assembly (slice 2) so `verify` is complete there; plan §7.6's migration and removal of the two old test files stay **inside slice 4, last**, as the plan requires; the `tests/README.md` sections are written in the slice that introduces the behavior (3, 5, 8).

## Slice List

- [x] **1. Contract, strict archive reader and content verification** (`tools/distribution`, first part)
  - **Scope:** plan §4.1 (workspace), §4.4 (contract files), §4.5 steps 1 to 7 and 9, the first guards of §7.2 `boundary.test.ts`. No assembly and no packing yet; a tarball for tests comes from a synthetic archive writer.
    - New workspace `tools/distribution` (`@rdd-toolkit/distribution-tools`, private, `"files": []`, ESM, the same four scripts as `tools/methodology`), added to the root `workspaces`; its development dependencies per plan §4.1; the lockfile updated with `npm install --offline` (no download). It builds `dist/cli.js` with the command `verify <tarball> --sha256 <hex>`.
    - Strict gzip and ustar reader (64 MiB decompressed cap, header checksums, no trailing data, never extracts) and the archive-safety rules of FR-008.
    - The hand-authored contract files: `descriptor.json`, `inventory.json` (about 96 entries by plan §4.2 and F-9, with `executable-root` and `verification-root` roles), `exclusions.json`, `scan-patterns.json`, `policy.json`, `required-disclosures.json`. No code writes them and no mode accepts or rewrites them from a build.
    - Inventory comparison in both directions (missing, unexpected, duplicate, type, executable bit, governed content), including the descriptor's `files` against the inventory.
    - Exclusion categories, the bounded scan (content, names and archive metadata, patterns versioned in `scan-patterns.json`), the named policies of FR-023, identity and metadata checks (name, version source, `engines`, `private: true`, exactly one `bin`, no lifecycle script, no dependencies), the methodology checks (per-resource size and SHA-256, byte equality with the repository copy, `resourceSetIdentity` equal to the ledger's), and the optional statement-fingerprint check.
    - Step 8 (module-graph closure) is **not** part of this slice; slice 2 adds it.
    - **Demo:** `cli.js verify` accepts a synthetic archive built from the contract's own entries and rejects, with the entry and reason named, one archive per FR-008 kind and each AC-007, AC-009 and AC-023 negative.
    - **Mandatory Product Owner gate inside this slice (approved 2026-12-07):** the **complete distribution inventory** (`inventory.json`, with its sibling contract files) is presented for the Product Owner's review. **Slice 2 does not begin without the Product Owner's explicit approval of the inventory.** The inventory is the independent contract of FR-007, so it is not adjusted to fit a build.
  - **Dependencies:** None
  - **Requirements:** FR-005 (metadata check), FR-006 (static check (a)), FR-007, FR-008, FR-009 (not the installed `--ignore-scripts` equality), FR-010 (content checks), FR-023 (inventory, safety, policy reuse); AC-005 (metadata), AC-006(a), AC-007, AC-008, AC-009, AC-010 (content), AC-023 (synthetics).
  - **Data & Classifications:** Synthetic archives; repository methodology resources, manifest and ledger **read only** for byte and digest comparison. Classification: None defined.
  - **Cross-Cutting:** Distribution integrity (exact inventory, safe archives); independent versioning (nothing regenerates or edits the methodology; guard F-7); Sandbox and Studio exclusion; local-first (a guard allows no network module outside the later acquisition entry and probe); no `npm publish` string anywhere (guard); the contract is never written by code (guard). Product obligations: N/A.
  - [x] **1.1 Workspace** `tools/distribution`, root `workspaces`, lockfile, build and a `verify` stub
  - [x] **1.2 Strict reader and archive-safety rules**, with one synthetic archive per rejected kind
  - [x] **1.3 Contract files and inventory comparison**, then the Product Owner's review of the contract
  - [x] **1.4 Exclusions, bounded scan, policy, identity and methodology checks; `verify` command** and the first boundary guards
  - **Verify (after full parent slice):** Standard gate. New tests: `tar.test.ts`, `archive-safety.test.ts`, `inventory.test.ts`, `exclusions.test.ts`, `scan.test.ts`, `policy.test.ts`, `boundary.test.ts` (partial). Unlocked `SC-*`: **None.** SC-005 and SC-006 need the packing command (slice 3) and the consistency gate (slice 5); their units are covered here.
  - **Show-Runners (after tests pass):** None. No user-facing UI, and no Show-Runner profile exists.

- [x] **2. Assembly: a verified staged candidate**
  - **Scope:** plan §4.3 and §4.5 step 8. The candidate is assembled and archived inside a staging area; nothing is published and there is no `pack` command yet. The unit under test is the library function that stages a candidate, with the test-only assembler hook (a parameter, never an option) of plan §4.3.
    - Emission of `cli`, `core`, `agents`, `schemas` and `methodology` through the TypeScript program API from each workspace's `tsconfig.build.json`, into the staging area, never reading or writing the shared `dist/`.
    - Byte-preserving rewrite of only the `@rdd-toolkit/<component>` specifiers in static `import`/`export … from` declarations and literal `import()` calls; refusal of any other bare specifier, a non-built-in `node:` specifier, a non-literal `import()` or `require`, and a specifier leaving the staged package.
    - Module-graph closure with the declared roots, the classification (runtime, verification-admitted, type-only omitted, unnecessary, undeclared) and the bounded probe imports; the same closure applied to an archive's content as `verify` step 8.
    - Generated `package.json` (static fields from `descriptor.json`; `version` from `apps/cli/package.json`, its single declaration; `engines` from the root; fixed key order, LF); byte copies of `bin/rdd.js`, `LICENSE`, `contract/PLATFORMS.md` and the 16 resources and `manifest.json`; a **draft** `contract/PLATFORMS.md` for rehearsal only (the final claims are written in slice 8); `npm pack` of the staged package into the staging area in an isolated environment.
    - **Demo:** a candidate is staged from the current sources (96 entries), `cli.js verify` passes on it with its SHA-256, and the closure rejects a synthetic unnecessary module, an undeclared module, a mislisted type-only module and a probe import outside the roots.
  - **Dependencies:** 1
  - **Requirements:** FR-005 (version from one place), FR-007 (closure, undeclared module), FR-009 (no lifecycle script generated), FR-023 (closure rules reusable by component); AC-005 (version from its one place), AC-007 (closure), AC-023 (extra synthetic component, synthetic dependency and native file).
  - **Data & Classifications:** Repository sources (read), per-run staging area (own), a temporary npm environment. Classification: None defined.
  - **Cross-Cutting:** Distribution integrity (no bundler, no new dependency, no product change); independent versioning (resources, manifest and ledger untouched; byte equality of the emitted CLI with the shared `dist`, plan F-3); concurrency safety (emission never touches shared `dist`, plan R-14); no network (npm pack offline, registry unreachable). Product obligations: N/A.
  - [x] **2.1 Emission through the program API**, with the byte-equality test against the shared `dist`
  - [x] **2.2 Specifier rewrite** and its refusals
  - [x] **2.3 Closure rules** (assembly and `verify` step 8), with the roots and the type-only omissions
  - [x] **2.4 `package.json` generation, governed copies, draft statement, isolated `npm pack`**, and the staging library function with its test hook
  - **Verify (after full parent slice):** Standard gate. New tests: `assembly.test.ts`; additions to `inventory.test.ts`, `policy.test.ts` and `boundary.test.ts`. Unlocked `SC-*`: **None.** SC-004 and SC-005 need the packing command.
  - **Show-Runners (after tests pass):** None. No user-facing UI, and no profile exists.

- [x] **3. The packing command: staging, publication point and honest outcomes**
  - **Scope:** plan §4.6, §4.1 (root rename, convenience script), §7.2 `publication.test.ts` and `pack.test.ts`.
    - `node tools/distribution/dist/cli.js pack --out <dir> [--staging-root <dir>]` (the gate form). Preconditions: `--out` exists and is writable; staging on the same device (`st_dev`) or refuse.
    - Exclusive, uniquely named staging area; ownership by recorded top-level subtrees; any other entry is foreign.
    - Verification of the exact staged file; the exclusive non-replacing `link` publication point; the digest and identity check afterwards with the five honest outcomes and exit codes; cleanup only of owned subtrees; foreign entries kept and reported; cleanup failure after a verified publication gives a warning and exit 0, before publication a non-zero exit.
    - Concurrency (one winner, the others refused naming the file), handled SIGINT, SIGTERM and SIGHUP before and after publication (exit 130, 143, 129 before; outcome after), the documented SIGKILL and interference limits in `--help` and in `tests/README.md`, and the pause-point hook with handshake files (confined to `tools/distribution` by a guard).
    - Output and exit codes (path, name, version, size, file count, SHA-256; 0, 1, 2).
    - Root `package.json`: renamed `rdd-toolkit-repository`, `version` removed (D-2), the `distribution:pack` convenience script (never gate evidence), no forbidden F-7 string.
    - **Demo:** `cli.js pack --out <tmp>` prints one tarball identity; a second run is refused naming the existing file and changes nothing; an interrupted run at `before-publication` leaves only the unrelated file.
  - **Dependencies:** 2
  - **Requirements:** FR-001, FR-002, FR-005 (root rename, single version), FR-021 (printed identity; two packs equal); AC-001, AC-002 (a) to (j), AC-005 (root rename), AC-021 (two packs equal); **SC-004, SC-005**.
  - **Data & Classifications:** Temporary output directories with an unrelated `notes.txt`; staging areas; the published tarball (untracked, ignored `*.tgz` or outside the repository). Classification: None defined.
  - **Cross-Cutting:** BR-12 (never overwrite or delete a pre-existing file); BR-11 (the published bytes are the verified bytes; any difference is reported honestly); local-first and version-control independence (no `git commit` or `git add` anywhere in the tooling, guard); documented limits (SIGKILL, interference) in `tests/README.md`. Product obligations: N/A.
  - [x] **3.1 Preconditions, staging area, ownership**
  - [x] **3.2 Publication point, post-publication outcomes, cleanup**
  - [x] **3.3 Signals, concurrency, test hooks**
  - [x] **3.4 `pack` output and exit codes, `--help` limits, `tests/README.md` section, root rename and convenience script**
  - **Verify (after full parent slice):** **Full gate** (the root `package.json` changed). New tests: `publication.test.ts`, `pack.test.ts`, `scenarios.test.ts` (SC-004, SC-005), additions to `boundary.test.ts`. About four real packs run in `npm test` (plan §7.3). Unlocked `SC-*`: **SC-004, SC-005.** Measured duration of the full run is recorded and compared with plan §7.3.
  - **Show-Runners (after tests pass):** None. No user-facing UI, and no profile exists.

- [x] **4. Installed-package verification inside `npm test`, and migration of the 19 contracts**
  - **Scope:** plan §4.7, §4.8, §7.2 (`installed`, `matrix`, `coverage`, `fixtures`), §7.6.
    - Harness `src/harness/**`, self-contained (only `node:` built-ins and its own modules, guard): the `platform` evidence module, the `install` entry (both modes, isolated roots, digest check before installing, FR-003, FR-004, `--ignore-scripts` equality, FR-015, FR-012, forced-failure cleanup, path with a space and `ü é 日本`), the `matrix` entry (every FR-013 case on a **read-only** installation, exit codes 0, 1, 2 and 130, informational invocations of **every** command at process level, selected E3 traces, project-local pass, the FR-010 probes and the I-5 probe through the verification root `dist/index.js`), and the `reference` entry (repository-build runs, earlier-project trees, expected identity).
    - Derived command coverage (FR-014) from the installed help.
    - vitest globalSetup owning the shared candidate, the shared global-style and project-local installations and the reference data; freezing (read-only), fingerprinting, frozen accessors, refusing mutating helpers, per-file `afterAll` fingerprint checks, teardown (plan §4.8).
    - Tests `installed.test.ts`, `matrix.test.ts`, `coverage.test.ts`, `fixtures.test.ts`, and SC-001 to SC-003.
    - **Migration (plan §7.6):** write the 19-contract traceability table into the implementation log from recorded passing identities, check each mapping as equal or stricter, then remove `apps/cli/test/install.test.ts` and `tools/methodology/test/packaged-install.test.ts` **last**, then run `npm test` again to show discovery.
    - **Demo:** `npm test` installs the candidate in both modes, runs every command through the installed `rdd`, equal to the repository build; the `Q-004` evidence is identified in the records.
  - **Dependencies:** 3
  - **Requirements:** FR-003, FR-004, FR-005 (equal versions through `init`), FR-009 (`--ignore-scripts`), FR-010 (installed probes), FR-011, FR-012, FR-013, FR-014, FR-015, FR-017 (`npm test` under the toolchain Node only, no network, extra Node or Docker), FR-022, FR-023 (coverage rule); AC-003, AC-004, AC-005, AC-009 (installed), AC-010 (installed), AC-011, AC-012, AC-013, AC-014, AC-015, AC-017 (the `npm test` part), AC-022, AC-023 (coverage rule); **SC-001, SC-002, SC-003**.
  - **Data & Classifications:** Per-test temporary roots (HOME, npm cache, prefixes, projects), shared read-only fixtures with fingerprints, synthetic projects, mock agents, a stub `claude`. Classification: None defined.
  - **Cross-Cutting:** Local-first (E1, E2 and E3 wording only; no E4 claim here); fixture ownership and isolation (C-9); no test deleted, skipped or weakened (FR-022; removal only after the traceability check); `Q-004` evidence identified (BR-13), status unchanged; duration measured against plan §7.3 (a full run over ten minutes goes to the Product Owner first). Product obligations: N/A.
  - [x] **4.1 Harness base:** platform evidence, isolated roots, `install` entry
  - [x] **4.2 `matrix` and `reference` entries**, derived coverage
  - [x] **4.3 globalSetup, fixture ownership, freezing and fingerprints**
  - [x] **4.4 The new test files** and SC-001 to SC-003
  - [x] **4.5 Traceability of the 19 contracts**, checked against recorded passing runs
  - [x] **4.6 Remove the two old test files; rerun `npm test` to show discovery**
  - **Verify (after full parent slice):** **Full gate**, run first with the old files still present (sub-slices 4.4 and 4.5), then after their removal (4.6). New tests: `installed.test.ts`, `matrix.test.ts`, `coverage.test.ts`, `fixtures.test.ts`, `scenarios.test.ts` (SC-001 to SC-003), additions to `boundary.test.ts` (harness self-contained; no Docker, other Node path or acquisition import). Unlocked `SC-*`: **SC-001, SC-002, SC-003.**
  - **Show-Runners (after tests pass):** None. The installed CLI's output is unchanged, and no profile exists.

- [x] **5. Gates, evidence bundle, statement grammar and consistency gate**
  - **Scope:** plan §4.9, §4.10, §7.2 `evidence.test.ts`.
    - `cli.js gate <name> --evidence <dir> -- <command…>`: direct spawn with no shell, argument vector, status and signal read from that process, times, platform evidence, artifact identity, informational repository state, complete stdout and stderr; refuses to record a pass with no observed status; refuses the convenience script or any command chaining `build` and `pack`; checks the gate order.
    - The statement grammar (fixed headings, canonical sentence plus claim tag, no digest), `required-disclosures.json` use, `fingerprint-statement`, and the `consistency` gate with its ten distinct reason codes.
    - The evidence bundle writer: layout, the three substitutions with counts, the bounded scan before saving, the 5 MiB cap, accepted files only (sanitized UTF-8 text; refusal of archives, binaries, unsanitized records and credential-shaped content; S-2).
    - Wording rules for isolation claims (FR-016) and for the Linux outcomes (FR-018): only the permitted wording for each evidence kind and outcome.
    - `tests/README.md` sections: the gates, the evidence location and retention.
    - **Demo:** `consistency` on the three synthetic archives A, B and C with their synthetic bundles gives exactly the oracle of SC-006, each failure with its own reason code.
  - **Dependencies:** 4
  - **Requirements:** FR-016 (wording and evidence-kind tagging), FR-017 (records separate toolchain from runtime), FR-018 (Linux outcome wording), FR-019 (disclosure), FR-020, FR-021; AC-016, AC-019, AC-020, AC-021, AC-017 and AC-018 (record format only); **SC-006**.
  - **Data & Classifications:** Synthetic evidence and archives; the bundle writer handles only sanitized text. No evidence is written to the repository in this slice. Classification: None defined.
  - **Cross-Cutting:** BR-11 (evidence bound to one SHA-256); constitution §8 (the tracked-evidence authorization is the S-2 scope, enforced by the writer's refusals); no commit by any code (guard). Product obligations: N/A.
  - [x] **5.1 Gate runner and gate-order rules**
  - [x] **5.2 Statement grammar, fingerprint and `consistency` with its reason codes**
  - [x] **5.3 Evidence bundle writer** (substitutions, scan, size cap, refusals)
  - [x] **5.4 Wording rules and `tests/README.md` sections**
  - **Verify (after full parent slice):** Standard gate. New tests: `evidence.test.ts` (AC-016 wording, AC-020 grammar, each reason code, AC-021 missing status, other digest, combined `build && pack` record, gate order), `scenarios.test.ts` (SC-006), additions to `boundary.test.ts`. Unlocked `SC-*`: **SC-006.**
  - **Show-Runners (after tests pass):** None. No user-facing UI (the shipped statement is text with no profile).

- [x] **6. The npm refusal probe under enforced network isolation (S-1)**
  - **Scope:** plan §4.11 and §7.2 `safeguard.test.ts`.
    - `cli.js safeguard-probe --tarball <f> --sha256 <hex>`: digest check; static check (a); the probe child process under `node --permission` with the exact read and write allowances (flag spelling checked against the toolchain Node's documentation; an unaccepted flag makes the probe fail, never run unprotected); `deny-network.mjs` replacing every network, child-process and worker path before any npm code loads; `probe.mjs` calling the toolchain npm's own `libnpmpublish` `publish()` with the exact manifest and bytes, registry `http://192.0.2.1/`, no credentials; the exhaustive pass condition.
    - The independent OS-level isolation with its positive control: macOS `sandbox-exec` (four-step control), the Linux `--network none` control logic (executed in slice 7), and the **fallback**: when isolation cannot be shown, the probe is not executed and `reduced-evidence` is recorded.
    - Inspection (c): the installed `libnpmpublish` publication routine parsed, never executed, its first statement the `EPRIVATE` refusal.
    - **The real npm routine is not executed in `npm test`** (S-1). The tests use stand-ins and synthetic outcomes. No `npm publish`, dry-run or real, is ever invoked (guard).
    - **Demo:** the fail-closed negatives each make the probe fail with the attempt recorded and blocked; (a) and (c) pass on the toolchain npm 11.19.1; the isolation logic maps each synthetic outcome to "execute" or "reduced evidence".
  - **Dependencies:** 4 (the shared read-only tarball), 1
  - **Requirements:** FR-006, FR-016 (E4 only with its positive control); AC-006 (a), (b) logic, (c) and the disclosed limit, AC-016 (E4 claims), AC-024 (no publish string, probe the only exception); the real executed probe is verified in slice 8.
  - **Data & Classifications:** The shared tarball (read only), the toolchain npm's installation (read only, never executed outside the probe's controlled child), temporary probe directories. Classification: None defined.
  - **Cross-Cutting:** Local-first (the network is technically denied and recorded); S-1 (enforced OS-level isolation or no execution; reduced evidence documented); no publication command anywhere; `npm test` keeps no dependency on `sandbox-exec`. Product obligations: N/A.
  - [x] **6.1 Static check (a), inspection (c)**
  - [x] **6.2 Isolation controls and the fallback logic**
  - [x] **6.3 Probe child process, interception module, permission flags, exhaustive pass condition**
  - [x] **6.4 Fail-closed negatives with stand-ins**
  - **Verify (after full parent slice):** Standard gate. New tests: `safeguard.test.ts` (the static check, the inspection with a negative on a synthetic routine whose refusal is not the first statement, the isolation-control logic against synthetic outcomes, and the fail-closed negatives: TCP attempt, DNS lookup, `fetch`, child process, no throw, another error, missing `libnpmpublish`), additions to `boundary.test.ts`. Unlocked `SC-*`: **None.** The probe's contract is covered by the tests above (AC-006), and the executed probe is recorded in slice 8 (V-4).
  - **Show-Runners (after tests pass):** None. No user-facing UI, and no profile exists.

- [x] **7. Acquisition, multi-Node run and Linux container run (tooling and rehearsal)**
  - **Scope:** plan §4.12, §4.7 (platform evidence), §4.8 item 5, §7.5 V-1 to V-3.
    - `dist/acquire.js`, never imported by any other module, script or test (guard): `node <version> --into <tmp>` (official darwin-arm64 archive and `SHASUMS256.txt`; checksum result and signature result recorded **separately**, signature "not performed — no OpenPGP tool installed" unless a tool exists; a mismatch means not run), `image <tag>` (presence before, pull, digest, size, os-release), `remove` (only the Node directories and only the images this acquisition pulled).
    - `cli.js verify-node`: the same installed-package verification under Node 20.19.0, 22.12.0 and 24.22.2, installed once by the toolchain npm, **sequentially**, with exact platform evidence per version, `sandbox-exec` attempted with its positive control, and the fingerprint re-verified after each version and at the end.
    - `cli.js verify-linux`: `dist/harness` and the tarball copied into the container's own filesystem (never a repository mount), non-root user, `--network none` with its positive control, the image's npm recorded, every check **passed, failed or excluded** with reasons, substitutes (for example the terminal-comparison helper on Linux) as separate checks, and exactly one of "full", "partial" with counts and names, or "not verified" with the reason.
    - **Rehearsal runs (by hand, recorded, no evidential status):** V-1 (acquire the three Node distributions and the official Node images), V-2 and V-3 against a rehearsal candidate; their outcomes inform the claims drafted in slice 8. Rehearsal bundles are temporary and never written to the repository.
    - **Demo:** a rehearsal multi-Node and Linux run end to end, with acquired items removed afterwards and only images this run pulled removed.
  - **Dependencies:** 4, 5 (record format, wording rules), 6 (the isolation control logic and the Linux probe record)
  - **Requirements:** FR-016 (E4 controls), FR-017, FR-018, FR-024; AC-016, AC-017, AC-018, AC-024 (tooling and offline logic; the final runs are in slice 8).
  - **Data & Classifications:** Acquired Node archives and one or more official images (temporary, removable), the tarball, platform evidence, container output. Classification: None defined.
  - **Cross-Cutting:** Network use only in the acquisition entry, on explicit invocation, with the Product Owner's standing authorization for this purpose (FR-024); no permanent external environment (NFR-9; removal of acquired items and of only the images the run pulled; no other image or container touched); BR-7 (exact versions only; any version not run is disclosed; incomplete verification never called full); the Docker server shares a kernel with the host's Linux virtual machine, stated in the record. Product obligations: N/A.
  - [x] **7.1 Acquisition entry** (checksum and signature separate; removal rules)
  - [x] **7.2 `verify-node`** (sequential, platform evidence, fingerprint re-verification)
  - [x] **7.3 `verify-linux`** (container, non-root, no network, check classification, substitutes, wording)
  - [x] **7.4 Offline tests of the tooling logic** (synthetic mismatch, classification, fingerprint, controls, guards)
  - [x] **7.5 Rehearsal runs V-1 to V-3** (recorded in the implementation log as non-evidential)
  - **Verify (after full parent slice):** Standard gate, with new offline tests (checksum-mismatch logic, check classification and overall wording, fingerprint re-verification detecting a change, positive-control logic, a guard that `acquire.js` is imported nowhere, packing and `npm test`-scope verification running with `acquire.js` absent and Docker off the `PATH`), plus the rehearsal runs V-1 to V-3 recorded as manual verification with their commands, outcomes and platform evidence. Unlocked `SC-*`: **None.** The by-hand runs are recorded verification, not scenarios.
  - **Show-Runners (after tests pass):** None. No user-facing UI, and no profile exists.

- [x] **8. Finalization: the final candidate, bound evidence and the tracked bundle**
  - **Scope:** plan §4.10 finalization procedure, §7.5 V-4 and V-5, §8 boundary 6. **No commit at any step.**
    - **8.1** Finalize `contract/PLATFORMS.md` (canonical claims and tags, from the rehearsal outcomes) and record the `statement-fingerprint` gate **before** packing.
    - **8.2** `build` gate, then the `pack` gate (the direct command, never the convenience script) producing the final candidate; its SHA-256 is the identity.
    - **8.3** On that exact file: `lint`, `typecheck`, `npm-test` (with `RDD_DISTRIBUTION_TARBALL` and `RDD_DISTRIBUTION_SHA256`), `multi-node`, `linux`, `safeguard` (the S-1 positive control, then the executed probe or the documented reduced-evidence fallback), plus one `npm test` attempted under `sandbox-exec`.
    - **8.4** The `consistency` gate; save the tracked bundle `evidence/<sha256>/` in this Story folder after the bounded scan and size check (a credential-shaped hit or more than 5 MiB stops the save and goes to the Product Owner); summaries in `tests/status/TEST-STATUS-by-hand.md` linking to the bundle; the finalization procedure in `tests/README.md`; the `Q-004` evidence pointer; measured durations; two consecutive identical runs.
    - Any failure, or any byte that must change, means a **new candidate and every gate again**; no result is carried from one digest to another.
    - **Demo:** `consistency` passes on the final tarball; the tracked bundle opens record by record; every record carries the artifact's SHA-256 and an observed exit status.
  - **Dependencies:** 1, 2, 3, 4, 5, 6, 7
  - **Requirements:** FR-005, FR-006, FR-010, FR-016, FR-017, FR-018, FR-019, FR-020, FR-021, FR-024 (final runs and records); AC-005, AC-006 (executed or reduced-evidence record), AC-010, AC-016, AC-017, AC-018, AC-019, AC-020, AC-021, AC-024, AC-025 (recorded durations, consecutive identical runs, independently observed statuses of build, lint and typecheck).
  - **Data & Classifications:** The final tarball (untracked, kept until Reconcile recomputes its digest), the raw evidence copy **outside** the repository, the tracked sanitized bundle (JSON and text only, three substitutions, at most 5 MiB), acquired items (temporary). Classification: None defined; no credential or personal datum is intended in any record, and the scan is bounded detection, stated as such.
  - **Cross-Cutting:** Constitution §8 and S-2 (tracked evidence limited to sanitized records; never tarballs, binaries, credentials or unsanitized records); BR-11 and BR-13 (immutable verified artifact; `Q-004` stays Open for Reconcile); constitution §7 (no run over ten minutes; each gate a separate command); BR-7 (claims exactly as strong as the evidence). Product obligations: N/A.
  - [x] **8.1 Finalize the statement; record its fingerprint**
  - [x] **8.2 `build` gate, then `pack` gate: the final candidate**
  - [x] **8.3 Verification gates on that exact file**
  - [x] **8.4 Consistency gate, tracked bundle, summaries and the finalization record**
  - **Verify (after full parent slice):** The gates of plan §4.9 are the verification: `build`, `lint`, `typecheck`, `statement-fingerprint`, `pack`, `npm-test` (full), `multi-node`, `linux`, `safeguard`, `consistency`, each its own command with its own independently observed exit status and the artifact's SHA-256 in its record. Unlocked `SC-*`: **None new.** SC-001 to SC-006 run inside the `npm-test` gate against the final candidate. Plan §7.3 durations are compared with the measured ones.
  - **Show-Runners (after tests pass):** None. No user-facing UI and no profile exists. The Product Owner reviews the tracked bundle and the finalization record.

## Traceability

### Functional requirements

| Requirement | Slices |
|---|---|
| FR-001 | 3 |
| FR-002 | 3 |
| FR-003 | 4 |
| FR-004 | 4 |
| FR-005 | 1 (metadata), 2 (version from its one place), 3 (root rename), 4 (equal through `init`), 8 |
| FR-006 | 1 (static), 6 (probe, inspection), 8 (executed probe or reduced evidence) |
| FR-007 | 1, 2 (closure) |
| FR-008 | 1 |
| FR-009 | 1 (content, scan, policy), 2 (no lifecycle script generated), 4 (`--ignore-scripts` equality) |
| FR-010 | 1 (content), 4 (installed probes), 8 |
| FR-011 | 4 |
| FR-012 | 4 |
| FR-013 | 4 |
| FR-014 | 4 |
| FR-015 | 4 |
| FR-016 | 5 (wording), 6 (E4 control), 7, 8 |
| FR-017 | 4 (`npm test`), 5 (record format), 7, 8 |
| FR-018 | 5 (wording), 7, 8 |
| FR-019 | 5 (disclosure), 8 |
| FR-020 | 5, 8 |
| FR-021 | 3 (identity, equal packs), 5 (gates, bundle), 8 |
| FR-022 | 4 |
| FR-023 | 1, 2, 4 |
| FR-024 | 1 (guard), 6 (no publish string), 7, 8 |

### Acceptance criteria

| Criterion | Slices |
|---|---|
| AC-001 | 3 |
| AC-002 (a) to (j) | 3 |
| AC-003 | 4 |
| AC-004 | 4 |
| AC-005 | 1, 2, 3, 4, 8 |
| AC-006 | 1 (a), 6 (b logic, c), 8 (executed probe or reduced evidence) |
| AC-007 | 1, 2 (closure) |
| AC-008 | 1 |
| AC-009 | 1, 4 (installed `--ignore-scripts`) |
| AC-010 | 1, 4, 8 |
| AC-011 | 4 |
| AC-012 | 4 |
| AC-013 | 4 |
| AC-014 | 4 |
| AC-015 | 4 |
| AC-016 | 5, 6, 7, 8 |
| AC-017 | 4 (`npm test` part), 5 (format), 7, 8 |
| AC-018 | 5 (format), 7, 8 |
| AC-019 | 5, 8 |
| AC-020 | 5, 8 |
| AC-021 | 3 (equal packs), 4 (digest check before installing), 5, 8 |
| AC-022 | 4 |
| AC-023 | 1, 2, 4 (coverage rule) |
| AC-024 | 1 (guards), 6, 7, 8 |
| AC-025 (NFR-1 to NFR-9) | Every slice's gate; durations, identical runs and observed statuses in 8 |

### Scenarios

| Scenario | Unlocked by |
|---|---|
| SC-001, SC-002, SC-003 | Slice 4 |
| SC-004, SC-005 | Slice 3 |
| SC-006 | Slice 5 |

All six scenarios are within the Story's budget of 3 to 6. The by-hand runs V-1 to V-5 are recorded verification, not scenarios.

### Non-functional requirements

| NFR | Slices |
|---|---|
| NFR-1 (offline and network separation) | 1 (guard), 4, 6, 7, 8 |
| NFR-2 (isolation, cleanup) | 3, 4, 7, 8 |
| NFR-3 (determinism) | 3 (equal packs), 4, 8 (identical consecutive runs) |
| NFR-4 (duration and structure) | 3, 4, 7, 8 (measured against plan §7.3) |
| NFR-5 (size and cleanliness) | 1, 3 |
| NFR-6 (security and privacy) | 1, 5, 6 |
| NFR-7 (paths) | 4, 8 |
| NFR-8 (failure behavior) | 3, 5 |
| NFR-9 (no permanent external environment) | 7, 8 |

### Business rules and plan conditions

| Obligation | Where it is delivered and verified |
|---|---|
| BR-1 to BR-4 (integrity, local-first, independent versioning, isolation) | 1, 2, 4 (guards, byte-equality, exact inventory) |
| BR-5, BR-9 (no project touched, synthetic data) | 3, 4 |
| BR-6 (version-control independence) | 3 (no `git commit` or `git add` in tooling), 4 (behavior with and without `.git`, existing tests) |
| BR-7 (evidence over claims) | 5, 7, 8 |
| BR-8 (defects found while verifying) | Every slice (Issue registration if a command's own behavior is wrong) |
| BR-10 (open source) | 1 (`LICENSE` governed), 4 |
| BR-11 (immutable verified artifact) | 3, 5, 8 |
| BR-12 (never overwrite or delete) | 3 |
| BR-13 (`Q-004` stays Open) | 4 (evidence), 8 (pointer); disposition at Reconcile |
| C-1, S-1 (probe) | 6, 8 |
| C-2 (root rename, 19 contracts) | 3 (rename), 4 (migration) |
| C-3 (fingerprint before pack) | 5, 8 |
| C-4 (closure with roots) | 1 (inventory roles), 2 |
| C-5 (separate `build` and `pack` statuses) | 5, 8 |
| C-6 (SC-006 with per-artifact digests) | 5 |
| C-7, S-2 (retention and sanitization) | 5 (writer), 8 (saved bundle) |
| C-8 (honest post-publication outcome) | 3 |
| C-9 (fixture ownership) | 4 |
| C-10 (platform evidence; checksum and signature separate) | 4 (platform module), 7 |

### Plan obligations that need no slice

Database, API and UI sections (plan §5): none. Fundamental knowledge updates (plan §6) are made at `/rdd-reconcile`, not here.
