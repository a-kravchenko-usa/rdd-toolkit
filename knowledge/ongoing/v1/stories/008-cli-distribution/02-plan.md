# 008-cli-distribution — Technical Plan

**Revision 2, 2026-12-07. Approved by the Product Owner on 2026-12-07** together with specification revision 3, C-1 to C-10 and the three additional decisions. Two approval conditions are applied here as written: **S-1**, OS-level network isolation for the refusal probe or a documented fallback (§4.11), and **S-2**, the scope of the evidence authorization (§4.10). Plan is `Completed`. Input: `01-spec.md` revision 3 (approved).

**Revision history.**
- Revision 1 (2026-12-07) proposed the architecture, decisions D-1 to D-3, interpretations I-1 to I-3 and six scenarios.
- The Product Owner then approved D-1 (Option 1), D-2, D-3, I-1 to I-3 and skipping Sandbox, and set conditions C-1 to C-10.
- Revision 2 applies those conditions. It keeps the approved architecture, scope, verification requirements and the six scenarios. Scenario identifiers are preserved, and SC-006 is corrected. §11 maps each condition to the sections that apply it.

No application source, configuration, registry or Fundamental knowledge was changed while planning. Nothing was committed, pushed or published.

Context loaded: the Story hub and specification; `AGENTS.md`; `DEVELOPMENT_METHODOLOGY.md` §1 and §3; `TEST_METHODOLOGY.md`; `tests/README.md`; Fundamental `product/cli.md`, `product/agent-integrations.md` (signals), `technical/workspace-architecture.md`, `technical/build-and-tooling.md`, `testing/test-infrastructure.md`, `methodology/distributed-methodology.md` (by reference); the `v1` Issue registry; the recorded results of `install.test.ts` and `packaged-install.test.ts` in `tests/status/TEST-STATUS.md` (all passed, 2026-12-07); the package manifests, `apps/cli/bin/rdd.js`, `apps/cli/src/version.ts`, `packages/methodology/src/location.ts`, both installation tests, the test helpers and the `tools/methodology` guard. `PRODUCT_METHODOLOGY.md` holds only its heading, so no Product Methodology obligation applies. There are no Show-Runner profiles, so there is no brief and no review.

---

## 1. Summary

- A new development workspace, **`tools/distribution`** (`@rdd-toolkit/distribution-tools`, private, never distributed), holds:
  - the packing command and the content verification
  - the installed-package verification harness
  - the evidence, gate and consistency tooling
  - the npm refusal probe
  - a separate acquisition entry

  Its **contract files** (`tools/distribution/contract/`) are hand-authored and reviewed.
- The tarball **`rdd-toolkit-0.0.0.tgz`** is **one package with no dependencies**. Its root is laid out like the CLI package (`bin/rdd.js`, `dist/**`, `package.json`). The four internal components are vendored under `lib/<component>/` with their internal layout unchanged. Only the import specifiers `@rdd-toolkit/<component>` are rewritten to relative paths. **No product code changes**, and there is no bundler and no new external dependency.
- `npm test` gains the toolchain-Node verification of the distribution (≈ +40–60 s wall time). The multi-Node run (macOS), the Linux container run and acquisition are separate recorded runs. Build and packing are separate gates with their own observed exit statuses. The final evidence bundle is kept as tracked Story history.
- **Classification:** User-Facing Feature / Multi-Step Flow, with six scenarios (SC-001 to SC-006) run as child-process tests. **Sandbox: Skipped** (approved).

## 2. Research findings (planning evidence)

All experiments ran on 2026-12-07 in the session's scratch directory, outside the repository, with an isolated HOME, npm cache and configuration and the registry set to `http://127.0.0.1:9/`. Toolchain: Node 24.22.2, npm 11.19.1, macOS arm64. Docker 29.9.3 (server arm64) responds.

| # | Finding | Evidence | Consequence |
|---|---|---|---|
| F-1 | `npm pack` writes only regular-file entries, with modes `0644`/`0755`, uid/gid `0`, empty user and group names, a fixed mtime (1985-10-26) and no pax or directory entries. Two packs of the same workspace gave identical SHA-256. | Header dump; repeated pack | Strict archive-safety rules are feasible. A byte-identical tarball is likely. |
| F-2 | Packing the five workspaces took 1.09 s, the offline install of the five tarballs 0.29 s, an installed `rdd --version` 0.14 s and an installed `rdd init` 0.08 s. | Measured once | Basis of the estimates in §7.3. |
| F-3 | Emitting the CLI's 20 sources with the TypeScript program API (`noCheck`, the workspace's own `tsconfig.build.json`) took 0.59 s, **byte-identical** to `apps/cli/dist`. `ts.transpileModule` is not equivalent. | Scripted comparison | Staged emission uses the program API, with an equality test. |
| F-4 | npm 11.19.1 does **not** refuse `npm publish --dry-run` for a `private` package and makes registry read requests in dry-run (three `GET`s, 70 s). The `private` refusal is the first statement of `libnpmpublish.publish()`, which npm calls only outside dry-run. With credentials, npm reads the registry before reaching it. | Experiment, debug log, npm source | Applied as D-1 and C-1: FR-006 and AC-006 are corrected in specification revision 3. |
| F-5 | Two product modules resolve paths relative to themselves: the CLI reads `../package.json`, and the methodology reads `../resources` and `../manifest.json`. There is no dynamic `import()`. The only runtime specifiers are the four `@rdd-toolkit/*` packages and `node:` built-ins. | Source inspection | The layout in §4.2 keeps both with no source change. |
| F-6 | No candidate file contains the user name, the home path or `/Users/`. | `grep` | The bounded scan is not expected to fail today. |
| F-7 | The `tools/methodology` guard forbids `methodology-tools`, `tools/methodology`, `regenerate`, `packages/methodology`, `version-ledger` and `methodology/dist` in every npm script and in `turbo.json`. It also forbids any test that both computes the repository root and names a development-copy file. | Guard source | Development-copy names appear only in contract JSON. Tests that name them never compute the root. |
| F-8 | `gpg` is not installed. `sandbox-exec` and `script` are present. | `which` | Signature verification is recorded as **not performed**, separately from the checksum result (C-10). The macOS network block is attempted (I-2). |
| F-9 | Of the 78 runtime-source modules, **74** are reachable from `bin/rdd.js`. **`apps/cli/dist/index.js`** (the CLI's public entry) is reachable only by the moved I-5 probe. **Three Core modules emit exactly `export {};`** because they are type-only and their imports are erased: `initialization/adoption-types.js`, `initialization/types.js` and `update/types.js`. | Reachability script over `dist` and current sources | These facts are the basis of the closure roots in §4.3 (C-4). |

## 3. Decisions (approved by the Product Owner, 2026-12-07)

- **D-1, Option 1.** Keep `"private": true`. Verify it with (a) a static check and (b) the **refusal probe** of §4.11, which fails closed and is technically prevented from making any network request. No publish command is ever invoked. Specification revision 3 corrects FR-006, AC-006 and AC-024, with identifiers preserved.
- **D-2.** The root package is renamed `rdd-toolkit-repository` and its `version` field removed.
- **D-3.** The 19 installation test contracts move to the distribution tarball. The two old files are removed only after the procedure in §7.6.
- **I-1.** Linux installs use each image's bundled npm, with its version recorded.
- **I-2.** A `sandbox-exec` network block is attempted for the multi-Node run, for one by-hand `npm test` run and for the probe.
- **I-3.** The statement ships as `PLATFORMS.md`.
- **Sandbox:** Skipped.
- **S-1 (approval condition).** The refusal probe executes only under independently enforced OS-level network isolation demonstrated by a positive control. Otherwise it is not executed, and static verification plus inspection of the installed npm implementation stand, with the reduced evidence documented (§4.11).
- **S-2 (approval condition).** Sanitized primary records may be kept under `evidence/<sha256>/`, with the approved sanitization and the 5 MiB limit. Never tarballs, binaries, credentials or unsanitized records (§4.10).

## 4. Architectural & Domain Changes

### 4.1 Components, locations and configuration changes

| Change | Detail |
|---|---|
| New workspace `tools/distribution` | `@rdd-toolkit/distribution-tools`, private, `"files": []`, ESM, the same scripts as `tools/methodology`. It builds `dist/cli.js` (`pack`, `verify`, `verify-node`, `verify-linux`, `reference`, `gate`, `fingerprint-statement`, `consistency`, `safeguard-probe`), `dist/harness/**` (self-contained) and `dist/acquire.js` (separate entry). It is added to the root `workspaces`. |
| Its dependencies | Runtime: `@rdd-toolkit/methodology`. Development, so that `--affected` selects it: `@rdd-toolkit/cli`, `core`, `agents`, `schemas`, `methodology-tools` (for `verifyIntegrity`), and `typescript` (the root's existing `~6.0.3`). No new download; the lockfile is updated with `npm install --offline`. |
| Contract `tools/distribution/contract/` | `descriptor.json`, `inventory.json`, `exclusions.json`, `scan-patterns.json`, `policy.json`, `required-disclosures.json`, `PLATFORMS.md`. No code writes them (guard). |
| Root `package.json` | Renamed `rdd-toolkit-repository` with no `version` (D-2). Adds the workspace and a **convenience** script, `"distribution:pack": "TURBO_TELEMETRY_DISABLED=1 turbo run build && node tools/distribution/dist/cli.js pack"`, for daily use only. Its combined exit status is **never gate evidence** (§4.9). It names no string forbidden by F-7. |
| Unchanged | All product sources and their `package.json` files (the version is declared once, in `apps/cli/package.json`); `turbo.json`; the reporter; `apps/cli/test/fixtures/fs-trace.mjs`, which the harness reuses through `--import`. |
| Removed (D-3), last | `apps/cli/test/install.test.ts` and `tools/methodology/test/packaged-install.test.ts`, only after §7.6's procedure. |
| New tracked evidence location | `knowledge/ongoing/v1/stories/008-cli-distribution/evidence/<artifact SHA-256>/`, for the final candidate only (§4.10). |

### 4.2 Distribution layout (inside the archive's single top-level directory `package/`)

```
package/package.json              generated (§4.3); the only version declaration in the tarball
package/LICENSE                   bytes = repository LICENSE
package/PLATFORMS.md              bytes = contract/PLATFORMS.md; digest = the recorded fingerprint (§4.10)
package/bin/rdd.js                bytes = apps/cli/bin/rdd.js (0755): executable root
package/dist/**.js                the CLI's modules; dist/index.js is an admitted verification root (§4.3)
package/lib/core/dist/**.js       Core (without the three type-only modules, F-9)
package/lib/agents/dist/**.js     Agents (Claude Code adapter only)
package/lib/schemas/dist/**.js
package/lib/methodology/dist/**.js
package/lib/methodology/resources/**   bytes = packages/methodology/resources/** (16)
package/lib/methodology/manifest.json  bytes = packages/methodology/manifest.json
```

Expected entries from today's sources: **75 modules** (74 runtime and 1 admitted), 16 resources, `manifest.json`, `package.json`, `LICENSE`, `PLATFORMS.md` and `bin/rdd.js`, so **96 entries**. Exact paths are fixed in the inventory.

Why this works with no product change:
- `dist/version.js` reads `../package.json`, which is the distribution's own.
- `lib/methodology/dist/location.js` resolves its sibling `resources/` and `manifest.json`.
- Every `.js` file takes `"type": "module"` from the root `package.json`. There is no nested `package.json` or `node_modules`.
- There is **no `main` or `exports`**: no library entry point and no public internal API. Probes import installed files by absolute file URL.

### 4.3 Assembly and module-graph closure

1. **Emission from current sources.** For each of `cli`, `core`, `agents`, `schemas` and `methodology`, the TypeScript program API reads the workspace's `tsconfig.build.json` and emits into the run's staging area. Only `outDir`, `declaration: false`, `noCheck: true` and `incremental: false` are overridden. The shared `dist/` is never read or written (F-3). Type checking belongs to the separate build and typecheck gates.
2. **Specifier rewrite, by syntax tree and byte-preserving.** Only the string literals of static `import`/`export … from` declarations and of literal `import()` calls are rewritten, mapping `@rdd-toolkit/<c>` to the relative path of `lib/<c>/dist/index.js` (or `dist/index.js` for the CLI). Refused:
   - any other bare specifier (the named policy `no-runtime-dependencies`)
   - a `node:` specifier that is not a built-in
   - a non-literal `import()` or `require`
   - a specifier resolving outside the staged package
3. **Module-graph closure with defined roots (C-4).**
   - **Allowed graph roots**, declared in `inventory.json`, each with a `role`. No other module may act as a root.
     - **`executable-root`:** exactly one, `bin/rdd.js`. It must equal the descriptor's single `bin` target.
     - **`verification-root`:** a module admitted **only** because installed-package verification imports it, with a `reason` naming the check. Today exactly one: `dist/index.js`, the CLI's public entry, imported by the moved I-5 probe to call `runMain` with a test-only command. A verification root is never the executable root and is never imported by a runtime module.
   - **Classification of every emitted module:**
     - **runtime:** reachable from the executable root.
     - **verification-admitted:** reachable only from a verification root. Allowed only when it is itself a declared verification root or reachable from one, and every such module is listed in the verification output. Today that is only `dist/index.js` itself, because everything it re-exports is runtime.
     - **type-only, omitted:** reachable from no root **and** listed in `descriptor.json` `omittedTypeOnlyModules` **and** its emitted text is exactly `export {};` followed by a newline. Such a module is not staged. Today there are three (F-9). If a listed module has any other content, or becomes reachable from a root, the run fails, because the list would then be wrong.
     - **unnecessary:** reachable from no root and not a listed type-only module. **This fails** and names the module.
     - **undeclared:** any staged module missing from the inventory. **This fails** (FR-007).
   - **Probe imports are bounded.** A harness guard checks that every module a verification probe imports is either a declared verification root or a runtime module (the FR-010 probes import `lib/core/dist/index.js` and `lib/methodology/dist/index.js`, both runtime).
4. **Copies of governed bytes.** `bin/rdd.js`, `LICENSE`, `PLATFORMS.md`, the resources and `manifest.json` are copied byte for byte.
5. **`package.json` generation.** Static fields come from `descriptor.json`: `name: "rdd-toolkit"`, `description`, `license: "MIT"`, `private: true`, `type: "module"`, `bin: {"rdd": "bin/rdd.js"}` and `files`, the packaging inclusion configuration, which is independent of the inventory. `version` comes from `apps/cli/package.json`, its single declaration. `engines` comes from the root `package.json` and must equal `^20.19.0 || >=22.12.0`. Keys are in a fixed order with LF line endings. There are no dependencies, scripts, `os`, `cpu` or personal fields.
6. **Archive.** `npm pack <staged package> --pack-destination <staging>/out` runs with HOME, cache and configuration inside the staging area, `npm_*` variables removed, the registry unreachable and offline.

A test-only assembler hook (a library parameter, never a command-line option) supplies a fixture package to the publication tests.

### 4.4 Contract files (independently authored and reviewed)

| File | Content | Rules |
|---|---|---|
| `descriptor.json` | Static `package.json` fields; `files`; the component map; `omittedTypeOnlyModules` (three paths) | Read by assembly. `files` is compared with the inventory as a separate declaration. |
| `inventory.json` | Grouped by component. Each entry has its `path`, `type: "file"`, `executable`, optional `governedBy` (`{source}` for bytes, or `{manifest: true}`) and optional `role` (`executable-root`, `verification-root` with `reason`) | **Hand-authored and reviewed by the Product Owner** at slice 1's gate. Never written by code; no accept or rewrite mode (guard and AC-007). |
| `exclusions.json` | One rule list per FR-009 category | Checked category by category. Development-copy names live only here (F-7). |
| `scan-patterns.json` | `version`; patterns substituted at run time (the repository path and its real path, the home directory, the user name as a whole token); fixed credential shapes (private-key headers, npm, GitHub, AWS and Google keys, service-account JSON, `.npmrc` authentication lines) | Applies to content, names and archive metadata. Output says "detects only the listed patterns". |
| `policy.json` | Named FR-023 checks: `no-runtime-dependencies`, `no-native-modules`, `no-platform-specific-artifacts`, `no-install-scripts` | Each fails until this file is changed explicitly. |
| `required-disclosures.json` | The range disclosure; the npm limitation; Windows; Linux; the evidence kind per isolation claim; the FR-006 limit (dry-run is not a refusal); known limitations (Claude Code only; `Q-003`) | Used by the consistency gate. |
| `PLATFORMS.md` | The FR-020 statement (§4.10) | **Finalized and fingerprinted** before the final candidate is packed (C-3). |

### 4.5 Content verification (FR-007 to FR-011, run on the exact staged file and reusable on any tarball)

Order. A rejection ends verification, and no later step can accept the archive.

1. **Strict archive reader.** gzip through `node:zlib`, with a 64 MiB decompressed-size cap and no trailing data; ustar header checksums; the two end blocks; a truncated or malformed archive is rejected. It never extracts.
2. **Archive safety (FR-008).** Rejected:
   - a duplicate path
   - `..`, an absolute path, `\`, NUL or a control character, or invalid UTF-8
   - an entry outside `package/`
   - two paths equal after case folding, or after NFC/NFD normalization
   - an entry of type `1`, `2`, `3`, `4` or `6`
   - a pax or GNU extension header (`x`, `g`, `L`, `K`), or a directory entry, unless declared (none are)
   - a setuid, setgid or sticky bit, or group or world write
   - a non-empty `uname`/`gname` or a non-zero `uid`/`gid`

   The entry and the reason are named.
3. **Inventory (FR-007).** Every difference in both directions is reported with its path: missing, unexpected, duplicate, type, executable bit or governed content. The descriptor's `files` must agree with the inventory, and so must the staged directory.
4. **Exclusions and policy (FR-009, FR-023).**
5. **Bounded scan (FR-009).**
6. **Identity and metadata (FR-005, FR-006).** Including `private: true` and exactly one `bin`.
7. **Methodology (FR-010).** Manifest size and SHA-256 per resource; byte equality with the repository copy; `resourceSetIdentity` equal to the ledger's identity for the version (`95b0d729…` for `2.0.0`).
8. **Module-graph closure** (§4.3 step 3), on the archive's content.
9. **Statement fingerprint** (when a fingerprint is given). The digest of `package/PLATFORMS.md` equals the recorded fingerprint.

### 4.6 The packing command (FR-001, FR-002)

`node tools/distribution/dist/cli.js pack --out <dir> [--staging-root <dir>]` is the **gate form** (§4.9). `npm run distribution:pack -- --out <dir>` is the convenience form.

- **Preconditions.** `--out` exists, is a directory and is writable; otherwise the command refuses and creates nothing. The staging root defaults to the OS temporary directory and must share `st_dev` with `--out`; otherwise the command refuses and never copies across filesystems.
- **Staging and ownership.** An exclusive directory named `rdd-toolkit-pack-<ISO date>-<pid>-<random>.staging`. The run records the **top-level entries it creates** in it (`package/`, `npm-env/`, `out/`). Those subtrees, including the files its own `npm pack` child writes, are the run's own. Any other top-level entry is **foreign**. The staged tarball is written, `fsync`ed and digested, and the run keeps a file descriptor open on it.
- **Publication point.** `link(staged tarball, <out>/rdd-toolkit-<version>.tgz)`. This is atomic and never replaces: `EEXIST` or `EXDEV` means refuse. From here on the published path belongs to the maintainer, and **the run never deletes, renames, truncates or rewrites it**.
- **Final digest check and the honest outcome (C-8).** The run `lstat`s the published path and reads it again:

  | Observation | Outcome reported | Exit |
  |---|---|---|
  | Same device and inode as the staged file; digest equal | published and verified | 0 |
  | Same inode; digest differs | **modified after publication** | 1 |
  | Different inode | **replaced after publication by another file** | 1 |
  | `ENOENT` | **removed after publication** | 1 |
  | Another read error | **cannot be read: `<code>`** | 1 |

  Every failure line also says: "the file at `<path>` is not the verified artifact and must not be used; this run did not remove it."
- **Cleanup.** The run removes only its own subtrees, then the staging directory.
  - If foreign entries are present, it removes its own subtrees, leaves the directory and reports "staging area kept: `<path>` (contains entries this run did not create)".
  - If cleanup fails after a verified publication, the exit is 0 with `warning: staging area could not be removed: <path>`.
  - If cleanup fails before publication, the exit is non-zero and the report names the remnant.
- **Concurrency.** Separate staging areas and no shared output. One link wins and every other run gets `EEXIST` with the existing file named.
- **Signals.** SIGINT, SIGTERM and SIGHUP before publication: terminate the `npm pack` child, clean up as above, and exit 130, 143 or 129. Signals during cleanup are ignored. After publication: finish the digest check and the report, say that a signal arrived after publication, and exit with the outcome above (0 when verified), following the CLI's "a completed command keeps its outcome" rule.
- **Documented limits** (in the command's `--help` and in `tests/README.md`):
  - After SIGKILL, power loss or a crash the staging area may remain. It is never reused or removed by a later run, and is safe to delete by hand. A kill between the link and the report can leave a published file **without a report**: it has no reported digest and must not be used as a candidate.
  - External interference: a change to the staged file between verification and the link is caught by the final digest check. After the check nothing is guaranteed, so every use must verify the SHA-256 (all verification entries require `--sha256`). The run does not protect against interference inside its own subtrees.
- **Output and exit codes.** stdout gives the path, name, version, size in bytes, file count and SHA-256. Exit 0 published and verified; 1 refusal, failure or post-publication mismatch; 2 usage error; 128+n handled signal before publication.
- **Test hooks.** An environment variable that only the test suite sets names a pause point (`emit`, `verify`, `before-publication`, `after-link`, `before-cleanup`) and a handshake file. There are no sleeps, and a guard confines it to `tools/distribution`.

### 4.7 The installed-package verification harness (FR-003, FR-004, FR-012 to FR-015)

`src/harness/**` imports only `node:` built-ins and its own relative modules (guard), so `dist/harness/` can be copied alone into a container. It has three entry points:

- **`install`** (lifecycle, npm-dependent). Each check runs in its **own** fresh temporary root (HOME, npm cache, configuration, TMPDIR), with no `npm_*` variables, the registry unreachable and `--offline`. It covers:
  - global-style and project-local installs, under a path containing a space and `ü é 日本`
  - the digest check before installing
  - FR-003 (`npm ls` clean, only `rdd-toolkit`, no link leaving the prefix, no installed file naming the repository)
  - FR-004 (`command -v`, executable bit, unrelated directory, symbolic link, shebang)
  - `--ignore-scripts` equality
  - FR-015 (re-install, uninstall, two prefixes, an untouched and still-valid project)
  - FR-012 (real global prefix names, real HOME, repository metadata snapshot)
  - cleanup after a forced failure
- **`matrix`** (Node-dependent). Every FR-013 case runs through the installed `rdd` on a **read-only** installation it is handed, never changing it (§4.8). Each case records stdout, stderr, exit code and the resulting tree with the root normalized. It checks that the project and HOME are unchanged after informational invocations and that the installation is unchanged after every run. Selected cases run under `node --import fs-trace.mjs` (E3, traced processes only). A minimal pass of every command also runs in project-local mode.
- **`reference`** runs the same cases against the repository build (`node apps/cli/bin/rdd.js`) and writes a **reference bundle**: normalized results; the earlier-project fixture trees as data (made on the host with `writeEarlierProject`); the expected methodology identity; and the inventory's methodology entries. Under `npm test` the comparison is live; the multi-Node and Linux runs compare against a bundle produced in the same session.

**FR-013 cases.**

| Group | Cases |
|---|---|
| Global | `--help`, `-h`, `--version`, bare `rdd`, unknown command (2), unknown option (2), `--cwd <missing> validate` (1) |
| Every command (`adopt`, `agent`, `agents`, `init`, `update`, `validate`) | `<cmd> --help` (0) and `<cmd> --bogus` (2), with project and HOME unchanged. This is the `Q-004` evidence, together with `adopt` in an empty directory. |
| `init` | empty (0); `--dry-run` (0); `--agent claude-code` with no `claude` (0); conflict refusal (1) |
| `adopt` | report (0, nothing written); `--confirm --agent claude-code` (0, `init`'s manifest bytes); empty directory |
| `validate` | no findings (0); with findings (1); not initialized |
| `update` | preview of an earlier project (0); `--confirm <plan-id>` (0); nothing to update (0) |
| `agents` | no `claude` (0, `not found`); a stub `claude` (0) |
| `agent` | a mock agent with `--prompt` (0, exact arguments); `claude-code` absent (1, exact message); detached SIGINT relayed once, the mock agent exits non-zero, `rdd` exits **130** |
| Probes | The installed `dist/index.js` (a verification root) `runMain` maps Core's working-directory failure (I-5). The installed Core and methodology run FR-010 with no HOME. |

Exit codes 0, 1, 2 and 130 must each occur. **Coverage (FR-014):** the `Commands:` section of the installed help must equal the set of case groups. Each missing or extra group fails with its name.

**Exact platform evidence (C-10).** The harness's `platform` module records values read from the system and the processes, never typed:
- `sw_vers` ProductName, ProductVersion and BuildVersion (macOS), or `/etc/os-release` (Linux)
- `uname -r` and `uname -m`
- for every Node that ran: `process.version`, `process.arch`, `process.versions.v8` and the executable path
- the installing npm's `npm --version`
- for Linux: `docker version` (client and server), `docker image inspect` (digest), and the container's `uname -r` and mount table

### 4.8 Fixture ownership and isolation (C-9)

| Fixture | Owner | Consumers may | Consumers may not |
|---|---|---|---|
| The shared candidate tarball (`npm test`) | The `tools/distribution` vitest **globalSetup** | Read it; copy it into their own root (digest checked) | Rename, rewrite, `chmod` or remove it |
| The shared global-style and project-local installs | globalSetup | Run `rdd` from them; read their files | `chmod`, re-install, uninstall, write or remove them |
| The reference data (earlier-project trees, expected identity, live repository-build runner outputs) | globalSetup | Copy trees into their own project directories before any run | Write the originals or regenerate them |
| A per-test temporary root (projects, HOME, private prefixes) | That test | Anything | — |

Mechanisms:

1. **Creation and freezing.** globalSetup packs (or takes `RDD_DISTRIBUTION_TARBALL` after checking its digest), installs both modes and generates reference data. It then makes all of it read-only (`chmod -R a-w`; the tarball `0444`) and **fingerprints** it: path, type, mode, size and SHA-256 of every entry.
2. **Accessors and refusing helpers.** Consumers receive shared paths through a frozen accessor. Every mutating helper in the test support code (`chmodTree`, `removeTree`, `npmInstall`, `npmUninstall`, `writeTree`) refuses any path under the shared root and throws. Lifecycle tests (FR-015, `--ignore-scripts`, uninstall), `coverage.test.ts` (it copies the installation), the version-source pack and the publication tests use **their own** roots and their own installs from a private copy of the tarball.
3. **Detection.** Every test file's `afterAll` recomputes the fingerprint, which is cheap at about 100 entries plus the reference, and fails on any difference. globalSetup's teardown does the same before it restores write permission and removes the fixtures. Only the owner restores permissions and cleans up, after all files have finished.
4. **Parallelism.** Every root comes from `mkdtemp`, with no fixed names. No consumer regenerates reference data. Matrix cases write only inside their own project and HOME.
5. **Recorded runs.** In the multi-Node and Linux runs the harness process is the owner. It fingerprints the installation and the reference bundle, runs the Node versions **sequentially**, and re-verifies the fingerprint after each version and at the end. Each container receives its **own copy** of the inputs.

### 4.9 Gates, exit statuses and the gate runner (FR-021, C-5)

- **Gate runner.** `cli.js gate <name> --evidence <dir> -- <command…>` spawns the command directly, with no shell and no pipeline. It records:
  - the exact argument vector
  - the exit status and signal **read from that process** (`status` and `signal` of the spawn result)
  - start and end times
  - the exact platform evidence (§4.7)
  - for artifact gates, the artifact's identity
  - the repository HEAD and tree state (informational; no clean tree required; the tarball never depends on it)
  - the complete stdout and stderr (§4.10)

  It refuses to record a pass when no status was observed.
- **Mandatory gates and their exact commands.** Each is a separate record:

  | Gate | Command |
  |---|---|
  | `build` | `npm run build` |
  | `lint` | `npm run lint` |
  | `typecheck` | `npm run typecheck` |
  | `statement-fingerprint` | `cli.js fingerprint-statement`, before `pack` |
  | `pack` | `node tools/distribution/dist/cli.js pack --out <dir>`, **directly, never the convenience script** |
  | `npm-test` | `npm test`, with `RDD_DISTRIBUTION_TARBALL` and `RDD_DISTRIBUTION_SHA256` set |
  | `multi-node` | `cli.js verify-node …` |
  | `linux` | `cli.js verify-linux …` |
  | `safeguard` | `cli.js safeguard-probe --tarball … --sha256 …` |
  | `consistency` | `cli.js consistency …` |
- **Enforcement.** The gate runner refuses to record `build` or `pack` when the command is the convenience script, or any command that chains both. The consistency gate rejects such a record, and a record with no observed status (AC-021). Order is checked from the records: `build` before `pack`, and `statement-fingerprint` before `pack`.

### 4.10 Evidence bundle, statement fingerprint and consistency gate (FR-016, FR-020, FR-021, C-3, C-7)

- **Bundle layout**, for the final candidate:

  ```
  evidence/<sha256>/
    bundle.json                 artifact identity; index of every file with its SHA-256; substitution policy;
                                the raw copy's location (tokenized); the toolchain and platform per role
    statement-fingerprint.json  SHA-256 of contract/PLATFORMS.md, recorded before packing
    records/NN-<gate>.json      one per gate (§4.9)
    logs/NN-<gate>.stdout.txt   complete captured output, with substitutions
    logs/NN-<gate>.stderr.txt
    runs/node-<version>.json    per-check outcomes, platform evidence, evidence kinds
    runs/linux-<version>.json   passed / failed / excluded per check, substitutes, image digest, npm version,
                                os-release, kernel, mount table, positive control, uid
    acquisition/<item>.json     source, version, size, SHA-256, checksum result, signature result (separate)
  ```
- **Location and retention (C-7, FR-021).**
  - **Tracked (approved through specification revision 3).** The bundle is written to `knowledge/ongoing/v1/stories/008-cli-distribution/evidence/<sha256>/` and kept as permanent Story history. Reconcile opens the primary records there.
  - **Raw copy.** The raw, unsubstituted copy lives in the maintainer-chosen evidence directory **outside** the repository, until Reconcile completes. The Product Owner then decides about deletion. `bundle.json` holds the SHA-256 of each raw file.
  - **Substitutions at capture.** Exactly three: the repository path → `<REPOSITORY>`, the home directory → `<HOME>`, the user name → `<USER>`, applied longest first. The record lists them with their counts. Nothing else is changed.
  - **Before saving.** The bounded scan runs on the tracked bundle. A credential-shaped hit, or a size over 5 MiB, stops the save and is put to the Product Owner.
  - **Scope of the authorization (S-2).** The bundle writer accepts only sanitized UTF-8 text files: JSON records and text logs. It refuses, and saves nothing for, any `.tgz` or other archive, any file that is not valid UTF-8 text or contains NUL bytes (binaries), any unsanitized record (a captured log whose substitution step did not run), and any credential-shaped content. `evidence.test.ts` covers each refusal.
  - **The final tarball** stays, untracked, in its output directory until Reconcile has recomputed its digest.
  - **Rehearsal bundles** are temporary and never written to the repository.
  - `tests/status/TEST-STATUS-by-hand.md` holds the summaries, each linking to the tracked bundle.
  - **No commit is made.** Writing the bundle into the Story folder is a working-tree change for the Product Owner to commit.
- **Statement `PLATFORMS.md` (FR-020).** Fixed headings; local-tarball installation steps; then each claim as one **canonical sentence followed by a claim tag**, for example `- Verified: macOS 26.2 (arm64) with Node.js 20.19.0, installed with npm 11.19.1. <!-- claim: verified os=darwin os-version=26.2 arch=arm64 node=20.19.0 npm=11.19.1 -->`. The OS values are whatever the platform evidence records. It covers:
  - the declared range with its disclosure
  - the npm versions used and the disclosure that all others are unverified
  - the Linux wording of FR-018
  - Windows
  - each isolation claim with its evidence kind
  - the FR-006 limit
  - the known limitations

  It contains no digest or results.
- **Fingerprint (C-3).** `fingerprint-statement` records the SHA-256 of `contract/PLATFORMS.md` **before** the final pack. It makes **no commit**.
- **Consistency gate.** It reads `PLATFORMS.md` out of the tarball with the strict reader and fails with a **distinct reason code** for each case:

  | Code | Cause |
  |---|---|
  | `statement-fingerprint-mismatch` | The statement's digest differs from the fingerprint |
  | `non-canonical-claim` | A sentence that does not match its tag |
  | `untagged-claim` | A line naming a platform, a Node version or a network claim without a tag |
  | `unsupported-claim` | A claim with no supporting passed run |
  | `missing-disclosure` | A required disclosure is absent |
  | `no-evidence-for-digest` | No record is bound to the tarball's digest |
  | `evidence-bound-to-other-digest` | A record is bound to another digest |
  | `status-not-observed` | A record has no observed exit status |
  | `combined-gate-record` | A gate was recorded from the convenience command |
  | `gate-order` | A fingerprint or build recorded after the pack |
- **Finalization procedure.** Written into `tests/README.md` and followed in Implement:
  1. Rehearsal candidate and all gates, to learn the claims. No evidential status.
  2. Finalize `contract/PLATFORMS.md`.
  3. `statement-fingerprint`.
  4. `build`, then `pack` (the final candidate).
  5. `lint`, `typecheck`, `npm-test`, `multi-node`, `linux`, `safeguard`, all on that file.
  6. `consistency`.
  7. Save the tracked bundle.

  Any failure, or any byte that must change, means a **new candidate and all gates again**. No commit happens at any step without the Product Owner's authorization.

### 4.11 The npm refusal probe (FR-006, AC-006, C-1)

`cli.js safeguard-probe --tarball <f> --sha256 <hex>` checks the tarball's digest, reads its `package.json` with the strict reader (and asserts `private: true`, check (a)), then starts **one child process**:

```
node --permission --allow-fs-read=<npm dir> --allow-fs-read=<probe dir> --allow-fs-read=<tarball>
     --allow-fs-write=<probe tmp> --import <probe dir>/deny-network.mjs  <probe dir>/probe.mjs
```

(One `--allow-fs-read` per path. The exact flag spelling is checked against the toolchain Node's documentation during Implement. A flag that Node does not accept makes the probe fail, never run unprotected.)

- **Fail closed by construction.** `deny-network.mjs` runs **before any npm code is loaded**. It replaces, with functions that record the attempt to a file and then throw:
  - `net.connect`/`createConnection`, `net.Socket.prototype.connect`, `tls.connect`
  - `dgram.createSocket`, every `dns` and `dns/promises` lookup and resolve function
  - `http`/`https` `request`/`get` and `globalThis.fetch`
  - `child_process` (all functions), `worker_threads.Worker`
  - `process.binding` and `process._linkedBinding`

  Node's permission model independently denies child processes, workers, native addons and every file access outside the allowed paths. A future npm that changed its order of operations could still not reach the network. Its attempt would be blocked and recorded, and the probe would fail.
- **Independently enforced OS-level network isolation (S-1).** The probe child process is started **only** inside an OS-level network block, never without one.
  - **macOS (primary, the toolchain npm).** `sandbox-exec` with a profile that allows everything except network access (`(deny network*)`). **Positive control**, run immediately before the probe in the same sandbox profile:
    1. The gate opens a TCP listener on the loopback interface **outside** the sandbox.
    2. A connection from outside the sandbox succeeds, which is the control of the control.
    3. A connection from a process **inside** the sandbox fails with a permission error (`EPERM`/`EACCES`), not with refusal or timeout.
    4. A DNS lookup inside fails.

    Only when all four hold is the block recorded as effective (E4) and the probe started inside it.
  - **Linux container (additional record, the image's npm).** `--network none`. Positive control: TCP connections to non-loopback addresses fail inside the container, and the container has no interface other than loopback (read from `/proc/net/dev`). The probe then runs there with the image's npm. Loopback exists inside the container, so the probe's registry is a non-loopback, unroutable address (below).
  - **Fallback with reduced evidence.** If `sandbox-exec` is unavailable, or any step of its positive control fails, the probe is **not executed**. The `safeguard` gate then records:
    - (a) the static check
    - (c) the inspection below
    - an explicit `reduced-evidence` entry: "the npm refusal was not executed: OS-level network isolation could not be established (`<reason>`)"

    The statement and the records never claim an executed refusal in that case.
- **(c) Inspection of the installed npm implementation (always, without execution).** The toolchain npm's installed `node_modules/libnpmpublish/lib/publish.js` is **read, never executed or required**. It is parsed with the TypeScript parser, and the check requires that the exported publication function's **first statement** is the `manifest.private` test throwing the `EPRIVATE` error, before any call. The record names the file path (tokenized), its SHA-256 and the npm and `libnpmpublish` versions. A different structure fails the inspection and is put to the Product Owner. It is never silently accepted.
- **What it calls (only under effective isolation).** `probe.mjs` locates the toolchain npm's own installation: the real path of the `npm` executable on the developer's `PATH`, up to its package directory. It loads that npm's bundled `libnpmpublish` and calls `publish(manifest, tarballBytes, { registry: "http://192.0.2.1/" })` with **no credentials**. `192.0.2.1` is TEST-NET-1, a documentation address that is never routed, so even a failure of every other layer could only aim at an unreachable, non-loopback address that the OS block also stops. This is a library call. **No `npm publish` command, dry-run or real, is ever invoked**; a guard forbids that string in every source and script.
- **Pass condition, exhaustively.** The thrown error has code `EPRIVATE` **and** the attempt file is empty **and** the child exited with the probe's success status. Every other outcome fails: no throw, another error, any recorded attempt, a permission-model denial, npm or `libnpmpublish` not found, a timeout, or an unknown status. The record names the npm and `libnpmpublish` versions, every recorded attempt and the evidence kinds: in-process interception, E2 (unroutable registry) and **E4, which is mandatory for an executed probe** (S-1), with its positive-control results.
- **Where each part runs.**
  - `npm test` (`safeguard.test.ts`) runs (a), (c) and the fail-closed negatives. The negatives execute **no npm code**: they use test-only stand-ins aimed at `192.0.2.1`. The real npm routine is **not executed in `npm test`**, so `npm test` keeps no dependency on `sandbox-exec`.
  - The real probe executes only in the by-hand **`safeguard` gate** (V-4) under the macOS block. An additional record comes from the Linux container run (V-3).
  - Both records disclose that `npm publish --dry-run` is not a refusal under npm 11.19.1.

### 4.12 Acquisition (FR-024, C-10)

`node tools/distribution/dist/acquire.js` is never imported by any other module, script or test (guard). It is the only module allowed `fetch`, and only `docker pull`.

- **`node <version> --into <tmp>`.** Downloads `node-v<v>-darwin-arm64.tar.gz` and `SHASUMS256.txt` from `https://nodejs.org/dist/v<v>/`. Its record holds:
  - source URL, version, size, SHA-256
  - **`checksum`**: `match` or `mismatch`, against the line in `SHASUMS256.txt`, with the note that this establishes a match with the checksum file obtained from the same official origin over HTTPS, not authenticity independent of it
  - **`signature`**: `not performed — no OpenPGP tool installed` (F-8), or `verified` with key ID and tool if a tool is available later

  A mismatch means **not run** for that version.
- **`image <tag>`.** Records whether the image was present before, then runs `docker pull`, and records the digest, size and `/etc/os-release`. Checksum and signature for images: Docker's content-addressed digest is recorded. Image signatures (for example Docker Content Trust) are recorded as **not performed** unless they are actually verified.
- **`remove`.** Deletes the temporary Node directories, and only the images this acquisition pulled (by digest). No other image or container is touched.

### 4.13 Studio extension contract (FR-023)

Reusable unchanged:
- staging and publication (§4.6)
- the reader, safety, inventory, exclusions, scan, policy and closure rules (§4.3, §4.5); a new component adds roots, entries and expected files
- harness isolation and coverage
- fixture ownership (§4.8)
- evidence, gates and consistency (§4.9, §4.10)

Third-party dependencies, native modules, platform artifacts and install scripts each fail a **named** policy until `policy.json` changes with the Product Owner's approval. Readiness for them is not claimed.

## 5. Database & Persistence, API & Backend, User Interface

- **Persistence:** none in the product. The development records are `TEST-STATUS.md` (reporter), `TEST-STATUS-by-hand.md`, the Story's implementation log and the tracked final evidence bundle (§4.10).
- **API:** no public interface of any product package changes. The distribution has no library entry point.
- **UI:** none. `rdd` output, commands and exit codes are unchanged. The new user-visible content is `PLATFORMS.md`.

## 6. Cross-Cutting Requirements

| Obligation | How it is met | Verified by |
|---|---|---|
| Local-first (§6) | Network only in `acquire.js`. The probe technically denies network. | Guard (no `fetch`/`http`/`https`/`net`/`dns`/`dgram` outside `acquire.js`, the E4 positive control and `deny-network.mjs`); E1/E2 in every install; E4 in the Linux run |
| Version-control independence | The tarball depends only on sources and the contract. The gate runner records HEAD and tree state informationally. No `git commit` or `git add` anywhere in the tooling. | Guard |
| Distribution integrity | One self-contained package | AC-003, AC-007 |
| Sandbox isolation | `apps/sandbox` never staged | AC-009 |
| Knowledge integrity and filesystem truth | Packing writes only its own staging area and the published file, never touches a project, never removes foreign entries, and reports actual outcomes | AC-001, AC-002 (h, i), AC-012, AC-015 |
| Independent versioning | No methodology change or regeneration; the F-7 guard holds | AC-010 |
| Shared Core and methodology authority | Unchanged product code | Existing guards; differential matrix |
| Open source | `LICENSE` governed; `license: MIT` | AC-005 |
| Constitution §7 | `npm test` stays under 10 min. By-hand runs are separate commands, each under 10 min. | Recorded durations |
| Constitution §8 | The tracked final bundle is explicitly approved through specification revision 3, with privacy substitutions and a credential scan before saving. Synthetic data only. No publish, account or token. | Guard (AC-024); consistency gate; review at Reconcile |
| No autonomous commits | No step commits. The Product Owner commits. | Process; guard (no `git commit` in tooling) |

- **Data declaration.** Packed code and methodology resources (the repository's own, MIT); temporary synthetic projects, HOMEs and caches; acquired Node archives and images (temporary); the tarball and its digest; evidence records, whose tracked copy has the three declared substitutions. **Classification:** none defined. No credential or personal data is intended in any record. The scan is bounded detection, as stated.
- **Registries.** `Q-004` stays **Open**; the matrix's informational checks are its evidence, identified in the records for Reconcile. `Q-003` is a disclosed limitation. Linux-only and command-behavior defects become Issues (BR-8, FR-018); packaging defects are fixed inside the Story.
- **Product Methodology:** none. **Show-Runners:** none.
- **Fundamental knowledge to update at Reconcile:**
  - `technical/workspace-architecture.md`: the workspace, the layout and the root rename
  - `technical/build-and-tooling.md`: the scripts and gates
  - `testing/test-infrastructure.md`: the suites, the moved contracts and the by-hand runs
  - `product/cli.md`: local installation and limitations
  - possibly a new `technical/distribution.md`
  - `tests/README.md`: commands, finalization, the evidence location and the staging and SIGKILL limits

## 7. Test Scenarios & Verification

### 7.1 Test Pyramid classification

**User-Facing Feature / Multi-Step Flow.** Layers: typecheck, unit, integration (child processes), guard, and **6** scenarios against the real packing command and installed `rdd`. There are no component, browser or simulator tests. The by-hand runs are recorded verification, not E2E scenarios.

### 7.2 Test structure

Everything lives in `tools/distribution/test/` and runs under `npm test` (toolchain Node) unless marked "by hand".

| File | Layer | Covers | Fixture ownership (§4.8) |
|---|---|---|---|
| `tar.test.ts`, `archive-safety.test.ts` | unit | The reader; one synthetic archive per rejected kind (AC-008) | Own |
| `inventory.test.ts` | unit | Format; AC-007 negatives; `files` against the inventory | Own |
| `exclusions.test.ts`, `scan.test.ts`, `policy.test.ts` | unit | Categories; one leak per pattern in content, name and metadata; FR-023 synthetics. They never compute the repository root (F-7). | Own |
| `assembly.test.ts` | integration | Emission byte-equal to `dist`; rewrite only inside literals; **closure:** executable root, the admitted verification root with its reason, the three type-only omissions, a synthetic **unnecessary** module failing, a synthetic **undeclared** module failing, a listed type-only module with content failing, a probe import outside the roots failing; refusal of bare specifiers; version from its one place (AC-005) | Own staging |
| `publication.test.ts` | integration | AC-002 (a)–(g) with the fixture assembler, and **(h)** modified, replaced and removed after the link (pause `after-link`), each exiting 1 with its outcome named and the path left as found; **(i)** a foreign entry placed in the staging area at `before-cleanup` is kept and reported, and a cleanup failure after a verified publication gives exit 0 with a warning; **(j)** the `--help` text states the SIGKILL and interference limits | Own |
| `pack.test.ts` | integration | AC-001 (real pack; repository metadata snapshot, digests of the distributed artifacts, `fs-trace` with no write-open in the repository); AC-021 (two packs equal) | Own |
| `installed.test.ts` | integration | Harness `install` checks: AC-003, AC-004, AC-009 (`--ignore-scripts`), AC-012 (forced failure), AC-015, AC-019 | **Own roots**, from a private copy of the shared tarball |
| `matrix.test.ts` | integration | Harness `matrix` checks, one test per case, live against the repository build; exit-code coverage; informational invocations; E3; FR-010 probes; project-local pass | Shared installs, **read-only** |
| `coverage.test.ts` | integration | AC-014 on a **copy** of the shared installation | Own copy |
| `fixtures.test.ts` | integration | C-9: a mutating helper given a shared path throws; a planted change in a test-owned copy of a fingerprinted fixture is detected by the fingerprint check; globalSetup's freeze and fingerprint are present | Own copies |
| `evidence.test.ts` | unit | AC-016 wording; AC-020 grammar and **each consistency reason code** (§4.10); AC-021 (missing status, other digest, combined `build && pack` record, gate order) | Synthetic |
| `safeguard.test.ts` | integration | AC-006: (a) the static check; (c) inspection of the installed `libnpmpublish` without executing it, including a negative on a synthetic routine whose refusal is not the first statement; the positive-control logic of the isolation check against synthetic outcomes (an effective block, a connection that succeeds inside, an unavailable mechanism, each mapped to "execute" or "reduced evidence"). The real npm routine is **not executed here** (S-1; it runs in the V-4 gate). **Fail-closed negatives**, with test-only stand-ins (no npm code) aimed at `192.0.2.1` and loaded through the same probe harness: a stand-in that attempts a TCP connection, one that does a DNS lookup, one that calls `fetch`, one that spawns a child process, one that returns without throwing, one that throws another error, and a missing `libnpmpublish`. Each must make the probe **fail**, and the attempt must be recorded and blocked. | Shared tarball, read-only |
| `scenarios.test.ts` | scenario | SC-001 to SC-006 | As each scenario states |
| `boundary.test.ts` | guard | §6 guards; harness self-contained; contract never written and no accept or rewrite mode; no `npm publish` string anywhere; no `login`/`adduser`/`token`/`whoami`; no Docker, no other Node path and no `acquire` import outside its entry; no `git commit`/`git add`; no F-7 strings in scripts | Static |
| by hand | recorded | V-1 to V-5 (§7.5) | §4.8 item 5 |

### 7.3 Duration estimates (FR-022, NFR-4)

| Part | Estimate | Basis |
|---|---|---|
| One real pack | 4–6 s | Emission 0.59 s for 20 modules, so about 2.5–3 s for five programs (F-3); `npm pack` about 0.3–0.4 s (F-2); verification < 0.5 s |
| One install | 0.3–0.6 s | 0.29 s measured (F-2) |
| Matrix, both subjects | 10–15 s | about 45 cases × 2 × 0.08–0.14 s (F-2) |
| Lifecycle, project-local pass and fixture checks | 6–10 s | 5–7 private installs; about 20 runs; fingerprints of about 100 entries per file |
| Publication mechanics (about 22 runs, fixture package) | 12–18 s | about 0.3 s `npm pack` plus process start per run |
| Real packs in `npm test` (4) | 16–24 s | 4 × 4–6 s |
| Probe and its negatives (8 child processes) | 2–4 s | Node start and `libnpmpublish` load |
| Unit, evidence, guard | 3–5 s | Synthetic |
| **Added to `npm test`** | **≈ 55–95 s CPU, ≈ 40–65 s wall** | Sum, minus the removed tests (≈ 6 s) |
| `npm test` overall | ≈ 220–265 s | about 170 s on 2026-12-06, plus the above |
| Multi-Node run (V-2) | 1–2 min | Reference, one install, three matrices |
| Linux run (V-3) | 1–3 min | Per version 15–25 s |
| Acquisition (V-1) | Network-dependent | Three archives (≈ 50 MB each), three slim images (≈ 80 MB each, estimate) |
| One finalization pass | ≈ 10–12 min **across separate commands**, none over 10 min | Rehearsal plus final doubles it |

Measured durations are recorded during Implement. A single run estimated above 10 min is put to the Product Owner first.

### 7.4 Scenarios

### SC-001: Pack once, install globally-style, use every command, remove [Happy Path]
- **Target Surface:** the packing command (gate form) and the installed `rdd` (macOS, toolchain Node, child processes)
- **Precondition:** An empty, existing temporary output directory. An isolated HOME, npm cache and configuration with the registry unreachable and no `npm_*` variables. A test-owned global-style prefix whose path contains a space and non-ASCII characters. No `claude` on the search path.
- **Steps:**
  1. Run `node tools/distribution/dist/cli.js pack --out <dir>`.
  2. Install the reported tarball with `npm install --global --prefix <prefix> --offline`.
  3. In a new empty directory, run the installed `rdd --version`, `rdd init --agent claude-code`, `rdd validate` and `rdd agents`, and the repository build with the same inputs in a twin directory.
  4. Uninstall with `npm uninstall --global --prefix <prefix> rdd-toolkit`.
- **Expected Result (Pass/Fail Oracle):**
  - Exit 0 and exactly one `rdd-toolkit-0.0.0.tgz`, whose printed SHA-256 equals an independent digest and whose name, version, size and file count match the file.
  - The install exits 0. `--version` prints `0.0.0` and the manifest's `toolkitVersion` is `0.0.0`. Every installed run equals the repository build's (root normalized). `validate` prints `No errors found.`; `agents` prints `claude-code  Claude Code  not found`.
  - After uninstalling, the prefix equals its pre-install state. The real HOME, the global prefix names and the repository snapshot are unchanged, and every test-owned temporary directory is gone.

### SC-002: Project-local, read-only, through a symbolic link: update an earlier project [Happy Path]
- **Target Surface:** installed `rdd` in project-local mode (`node_modules/.bin/rdd`)
- **Precondition:** The **shared** read-only project-local installation (owned by globalSetup), under a path with a space and `ü é 日本`. A test-owned symbolic link to its `node_modules/.bin/rdd` in an unrelated directory. Twin earlier projects (methodology `1.0.0`, `claude-code`) copied from the reference trees into test-owned directories.
- **Steps:**
  1. Run `rdd update` through the link in one project, and the repository build in the twin.
  2. Run `rdd update --confirm <plan-id>` in both.
  3. Run `rdd update` and `rdd validate` again in both.
- **Expected Result (Pass/Fail Oracle):** Every step exits 0 and equals the repository build's output. The plan identifiers are equal and the manifests byte-identical after the confirmation. The third step reports `Already up to date with methodology `, `.rdd/` holds only `manifest.json` and `validate` reports no errors. The shared installation's fingerprint is unchanged.

### SC-003: Re-installation, replacement and removal never touch a project [Edge Case]
- **Target Surface:** npm lifecycle of the tarball plus the installed `rdd`
- **Precondition:** A **test-owned** global-style prefix with a private copy of the candidate installed (digest checked), and a project created by that installed `rdd init`, with a byte snapshot.
- **Steps:**
  1. Install the same tarball again into the same prefix.
  2. Uninstall, then install again.
  3. Install into a second test-owned prefix and run `rdd validate` on the project from each prefix.
- **Expected Result (Pass/Fail Oracle):**
  - Step 1: the installed content is identical (names, modes, bytes).
  - Step 2: the prefix equals its pre-install state after the uninstall, and the content is identical after the re-install.
  - The project is byte-identical after every step. Both prefixes report `No errors found.`, and the shared fixtures' fingerprint is unchanged.

### SC-004: Interrupted and contested packing never publishes unverified bytes or replaces anything [Offline]
- **Target Surface:** the packing command (child processes) and its output directory
- **Precondition:** A test-owned output directory holding an unrelated `notes.txt` with known bytes. A pause handshake at `before-publication`.
- **Steps:**
  1. Start a packing run, wait for the `before-publication` handshake and send SIGINT.
  2. Start a new packing run with no pause and let it finish.
  3. Start a third packing run into the same directory.
- **Expected Result (Pass/Fail Oracle):**
  - Run 1 exits 130, the directory holds only `notes.txt`, and run 1's staging area is gone.
  - Run 2 exits 0, publishes `rdd-toolkit-0.0.0.tgz` with a digest equal to its reported verified digest, and reports "published and verified".
  - Run 3 exits 1 naming the existing `rdd-toolkit-0.0.0.tgz`.
  - `notes.txt` and the tarball are byte-identical before and after run 3, and run 3 leaves no staging area.

### SC-005: A contract violation or a hostile archive is refused with its name [Guard]
- **Target Surface:** the packing command and `cli.js verify <tarball> --sha256 <hex>`
- **Precondition:** A test-only assembler hook that adds an undeclared `package/dist/stale-canary.js` to an otherwise real staging area. Separately, a synthetic archive containing `package/../escape.js` and a symbolic link entry, with its own computed digest.
- **Steps:**
  1. Run the packing command with the hook into an empty test-owned output directory.
  2. Run `verify` on the synthetic archive with its own digest.
- **Expected Result (Pass/Fail Oracle):**
  - Step 1 exits 1, names `package/dist/stale-canary.js` as undeclared, the output directory stays empty and the staging area is removed.
  - Step 2 exits 1, names the traversal entry and its reason, and reports no later check as passed. Nothing is written outside the verification's own temporary directory.

### SC-006: Evidence belongs to one artifact; unsupported claims and digest mismatches fail separately [Edge Case]
- **Target Surface:** `cli.js consistency` and `cli.js verify`
- **Precondition:** The test's archive writer produces three **synthetic** distribution-shaped archives from the shared candidate's entries. None of them is presented as a verified artifact. **Each has its own SHA-256**, computed by the test:
  - **A:** `PLATFORMS.md` claims exactly macOS arm64 with Node 24.22.2 and contains every required disclosure.
  - **B:** identical to A except that its `PLATFORMS.md` also claims Node 20.19.0 as verified.
  - **C:** identical to A except for one byte in `package/dist/help.js`. Its statement equals A's.

  Synthetic evidence bundles, **each bound to its own archive's digest** and each with a statement fingerprint equal to that archive's statement digest:
  - **E_A**, bound to `sha(A)`: an observed-status passed run for macOS arm64 Node 24.22.2.
  - **E_B**, bound to `sha(B)`: the same passed run only, with no run for 20.19.0.
  - C has no bundle of its own.
- **Steps:**
  1. Run `consistency` on A with E_A.
  2. Run `consistency` on B with E_B.
  3. Run `verify` on C with `--sha256 sha(A)`, then `consistency` on C with E_A.
  4. Run `consistency` on A with E_B.
- **Expected Result (Pass/Fail Oracle):**
  - Step 1 passes.
  - Step 2 fails with **`unsupported-claim`** naming `node=20.19.0`. The binding check passed, so the reason is **not** a digest reason.
  - Step 3: `verify` refuses with a **digest mismatch** (expected `sha(A)`, actual `sha(C)`), and `consistency` fails with **`no-evidence-for-digest`**, not `unsupported-claim`.
  - Step 4 fails with **`evidence-bound-to-other-digest`**.
  - Each failure carries exactly its own reason code.

### 7.5 Recorded by-hand runs

| ID | Run | Record (in the evidence bundle, §4.10) |
|---|---|---|
| V-1 | Acquisition (§4.12) | Per item: source, version, size, SHA-256, **checksum result**, **signature result** (separate; "not performed" with reason where applicable), image digest, "pulled by this run"; removal afterwards |
| V-2 | Multi-Node run, attempted under `sandbox-exec` | Exact platform evidence per Node version (§4.7); per-check outcomes; E4 only with its positive control; fingerprint re-verification after each version |
| V-3 | Linux run | Per version: passed / failed / excluded with reasons, substitutes, digest, the image's npm version, os-release, kernel, mount table, positive control, non-root uid, shared-kernel note, overall wording |
| V-4 | Gate records (§4.9), plus one `npm test` attempted under `sandbox-exec`. The `safeguard` gate runs the S-1 positive control and then either the probe under the block or the documented reduced-evidence fallback. | One record each, with the observed status. `build` and `pack` are separate. For `safeguard`: each positive-control step, the probe outcome or the `reduced-evidence` entry, and the inspection result. |
| V-5 | Fingerprint, consistency gate, tracked bundle saved | Fingerprint before pack; consistency outcome; bundle index and scan result |

### 7.6 Migration of the 19 installation test contracts (FR-022, AC-022, C-2)

**Procedure:**
1. Implement every new test below.
2. Run the affected scope through `npm test`, which records it.
3. For each contract, check the mapping against the recorded passing identity and the "equal or stricter" column, and write the result into the implementation log.
4. Only then remove `install.test.ts` and `packaged-install.test.ts`.
5. Run `npm test` again to show discovery and that nothing else changed.

The old rows in `tests/status/TEST-STATUS.md` are kept. They are neither pruned nor edited, and the Story 002–007 evidence is untouched.

| # | Existing contract | New identity (file › check) | Equal or stricter because |
|---|---|---|---|
| I-1 | `install.test.ts` resolves `rdd` on the isolated `PATH` | `installed.test.ts` › FR-004 `command -v` (both modes) | Both modes, executable bit, link, paths with spaces |
| I-2 | help, exit 0 | `matrix.test.ts` › Global `--help` | Byte equality with the repository build; project and HOME unchanged |
| I-3 | version equals the package version | `matrix.test.ts` › `--version`; `assembly.test.ts` › version source | Also equal to the tarball metadata and `init`'s record |
| I-4 | unknown command, exit 2, exact stderr | `matrix.test.ts` › unknown command | Same exact stderr |
| I-5 | Core working-directory failure via the installed public `runMain` | `matrix.test.ts` › probe on `dist/index.js` (verification root), plus `--cwd <missing> validate` | Same message; one Core copy guaranteed by the inventory |
| I-6 | `init` identical, `toolkitVersion` | `matrix.test.ts` › `init` | Unchanged oracle |
| I-7 | `init --agent claude-code`, no `claude`, identical | `matrix.test.ts` › `init --agent` | Unchanged oracle |
| I-8 | `adopt --confirm --agent`, original manifest bytes | `matrix.test.ts` › `adopt --confirm` | Unchanged oracle |
| I-9 | `validate`: no errors, same report | `matrix.test.ts` › `validate` (no findings) | Plus the findings and not-initialized cases |
| I-10 | `agents` not found; help lists `agent`/`agents`; `agent` refused | `matrix.test.ts` › `agents`, `agent`; `coverage.test.ts` | Coverage derived from help |
| I-11 | `update` preview and apply; up to date; only the manifest in `.rdd/` | `matrix.test.ts` › `update`; SC-002 | Also read-only and project-local |
| I-12 | cleanup; real global names unchanged | `installed.test.ts` › FR-012 | Plus forced-failure cleanup, real HOME and the repository |
| P-1 | `packaged-install.test.ts` path with space and non-ASCII; reads the installed copy | `matrix.test.ts` › FR-010 `methodologyLocation` inside the installed real path | Same; the prefix keeps `ü é 日本` |
| P-2 | full resource set through the installed interfaces | `matrix.test.ts` › FR-010 list and read | Also with no HOME |
| P-3 | bytes equal to the repository copy | `matrix.test.ts` › FR-010 bytes; content verification step 7 | Tarball and installation |
| P-4 | `verifyIntegrity` on the installed copy | `matrix.test.ts` › FR-010 `verifyIntegrity` on `lib/methodology` | Same function |
| P-5 | only `package.json`, `dist`, manifest and resources; no ledger | Inventory comparison; exclusion category "development-only methodology files" | The exact inventory is stricter |
| P-6 | resources, manifest and ledger unchanged after packing | `pack.test.ts` › AC-001 | Plus the repository snapshot and trace |
| P-7 | cleanup; global names | `installed.test.ts` › FR-012 | As I-12 |

Every existing guard still holds. The `tools/methodology` script guard (F-7) also covers the new script and workspace.

### 7.7 Requirement-to-verification map

| Requirement | Acceptance | Verification |
|---|---|---|
| FR-001 | AC-001 | `pack.test.ts`; SC-001 |
| FR-002 | AC-002 (a)–(j) | `publication.test.ts`; SC-004 |
| FR-003 | AC-003 | `installed.test.ts`; policy |
| FR-004 | AC-004 | `installed.test.ts`; SC-001, SC-002 |
| FR-005 | AC-005 | Content step 6; `assembly.test.ts`; matrix; root `package.json` check |
| FR-006 | AC-006 | `safeguard.test.ts` (including the fail-closed negatives); V-4 `safeguard` |
| FR-007 | AC-007 | `inventory.test.ts`; `assembly.test.ts` (closure); `boundary.test.ts`; SC-005 |
| FR-008 | AC-008 | `archive-safety.test.ts`; SC-005 |
| FR-009 | AC-009 | `exclusions.test.ts`, `scan.test.ts`, `policy.test.ts`, `installed.test.ts` |
| FR-010 | AC-010 | Content step 7; matrix probes |
| FR-011 | AC-011 | Matrix; inventory |
| FR-012 | AC-012 | `installed.test.ts`; SC-001 |
| FR-013 | AC-013 | `matrix.test.ts` (`Q-004` evidence identified) |
| FR-014 | AC-014 | `coverage.test.ts` |
| FR-015 | AC-015 | `installed.test.ts`; SC-003 |
| FR-016 | AC-016 | `evidence.test.ts`; V-2, V-3, V-5 |
| FR-017 | AC-017 | `boundary.test.ts`; V-2; V-4 |
| FR-018 | AC-018 | V-3 |
| FR-019 | AC-019 | Content; consistency; `installed.test.ts` |
| FR-020 | AC-020 | `evidence.test.ts` (each reason code, fingerprint mismatch); SC-006; V-5 |
| FR-021 | AC-021 | `pack.test.ts`, `evidence.test.ts`, `installed.test.ts`; V-4, V-5 (tracked bundle) |
| FR-022 | AC-022 | §7.2, §7.3, §7.6; `fixtures.test.ts`; all guards |
| FR-023 | AC-023 | `policy.test.ts`, `inventory.test.ts`, `assembly.test.ts`, `coverage.test.ts` |
| FR-024 | AC-024 | V-1; `boundary.test.ts`; packing and verification with `acquire.js` absent and Docker off `PATH` |
| NFR-1 to NFR-9 | AC-025 | As above, plus recorded durations, two consecutive identical runs and the observed statuses of build, lint and typecheck |

## 8. Delivery boundaries (input to `/rdd-tasks`)

1. **Contract and content verification:** workspace, contract files (**inventory reviewed by the Product Owner at the gate**), reader, safety, inventory, exclusions, scan, policy.
2. **Assembly and packing:** emission, rewrite, closure with roots, `package.json`, staging, publication, post-publication outcomes, cleanup ownership, signals, convenience script, root rename. SC-004 and SC-005.
3. **Harness and `npm test` integration:** globalSetup with fixture ownership, install, matrix, reference, coverage, new tests for the 19 contracts. SC-001 to SC-003. The **old files are removed last in this slice**, after §7.6 steps 2 and 3.
4. **Evidence, gates and statement:** gate runner, fingerprint, consistency gate, tracked bundle writer, refusal probe. SC-006.
5. **Acquisition, multi-Node and Linux:** entries, then V-1 to V-3.
6. **Finalization:** §4.10 procedure, V-4 and V-5, the `Q-004` evidence pointer, the tracked bundle saved. **No commit.**

Dependencies: 1 → 2 → 3 → 4. Slice 5 needs 3. Slice 6 needs all of them.

## 9. Potential Risks & Mitigations

| # | Risk | Mitigation |
|---|---|---|
| R-1 | npm changes its publication routine | The probe fails closed: network technically denied and recorded; every non-`EPRIVATE` outcome fails |
| R-2 | The permission model or the interception blocks `libnpmpublish` from loading (for example a needed file read) | Any denial makes the probe **fail**, never pass. The allowed read paths are adjusted only to npm's own installation directory, recorded in the record. |
| R-3 | Emission or rewrite not equivalent | Byte-equality test; literal-only rewrite; closure; differential matrix |
| R-4 | A new type-only module appears later | Closure classifies it **unnecessary** until it is listed in `omittedTypeOnlyModules`. That list is reviewable, and its content check prevents mislisting. |
| R-5 | Hard links unsupported, or staging on another volume | Refuse with a message; `--staging-root` |
| R-6 | No official image or archive for an exact version | Recorded **not run**; wording becomes partial or not verified mechanically |
| R-7 | `sandbox-exec` deprecated, incompatible, or not blocking loopback | For the multi-Node run and `npm test`: optional, and the weaker wording applies. For the refusal probe: the probe is not executed, and the documented reduced-evidence fallback (static check plus inspection) applies (S-1). |
| R-8 | Node 20.19.0 or 22.12.0 incompatibility in a command | Recorded failed; Issue registered; no claim; no product change (BR-8) |
| R-9 | Read-only fixtures block cleanup after a crash | Only the owner restores permissions, in teardown or `finally`; forced-failure cleanup tested |
| R-10 | A test mutates a shared fixture anyway | Refusing helpers; fingerprint checks in every file's `afterAll` and in teardown |
| R-11 | Captured logs contain other personal data | Credential scan before saving; the three substitutions; a scan hit or more than 5 MiB stops the save for the Product Owner |
| R-12 | Collision with the `tools/methodology` guard (F-7) | Names only in contract JSON |
| R-13 | `npm test` duration | Shared fixtures; fixture package for mechanics; about 4 real packs |
| R-14 | Concurrent `turbo run build` races | Emission never uses the shared `dist/` |
| R-15 | Turborepo telemetry | Disabled in the convenience script; the gate `build` record shows the environment; no Turborepo in the Linux run |
| R-16 | Platform-legitimate Linux differences | Failed unless shown legitimate, then excluded with reason and, where possible, a named substitute |

**Sandbox:** Skipped (approved).

## 10. Open items

None. Specification revision 3 and plan revision 2 were approved on 2026-12-07 with conditions S-1 and S-2, both applied. The next stage is `/rdd-tasks`, which the Product Owner invokes; it was not started.

## 11. Conditions C-1 to C-10: where applied

| # | Condition | Plan sections |
|---|---|---|
| C-1 | Fail-closed refusal probe, network technically prevented, no publish command | §4.11, §7.2 `safeguard.test.ts`, §7.7 |
| C-2 | Root rename; 19 contracts migrated; removal after verification; history kept | §4.1, §7.6, §8 slice 3 |
| C-3 | Finalize and fingerprint before the final pack; no commits | §4.4, §4.5 step 9, §4.10, §6 |
| C-4 | Closure with defined roots; admitted versus unnecessary modules | F-9, §4.3 step 3, §4.4, §7.2 `assembly.test.ts` |
| C-5 | Separate observed `build` and `pack` statuses; no combined status as evidence | §4.1, §4.9 |
| C-6 | SC-006 with per-artifact digests and separately tested failures | §7.4 SC-006, §4.10 reason codes |
| C-7 | Retention and location of final evidence bundles | §4.10 |
| C-8 | Post-publication digest and cleanup failures; honest outcome; ownership; documented limits | §4.6, §7.2 `publication.test.ts` (h)–(j) |
| C-9 | Fixture ownership and isolation | §4.8, §7.2 ownership column and `fixtures.test.ts`, SC-002 and SC-003 preconditions |
| C-10 | Exact platform and toolchain evidence; checksum separate from signature | §4.7 platform evidence, §4.12, §7.5 |
| S-1 | The probe only under independently enforced OS-level network isolation; otherwise static check plus inspection, with reduced evidence documented; never a publication command | §3, §4.11, §7.2 `safeguard.test.ts`, §7.5 V-4, R-7 |
| S-2 | The tracked evidence authorization is limited to sanitized records within 5 MiB | §3, §4.10 |
