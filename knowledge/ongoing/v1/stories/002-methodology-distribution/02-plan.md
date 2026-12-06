# 002-methodology-distribution — Technical Plan

**Input:** approved [`01-spec.md`](./01-spec.md) (Product Owner, 2026-12-05; 19 FR, 19 AC; OQ-1 and OQ-3 to OQ-6 resolved), including the FR-007/AC-007 correction approved during planning (spec §12). OQ-2 is accepted, except that the `AGENTS.md` template must still be confirmed against the authoritative source before closure (AC-002).

**Revision 2 (2026-12-05), in response to the Product Owner's review:**
- FR-007 and AC-007 corrected.
- Strict version format and the authoritative-source timing confirmed.
- Three contradictions resolved:
  - pre-version source verification (§1.8, §1.9)
  - diagnostic source discovery inside the repository root (§1.8)
  - initial distribution acceptance separated from permanent integrity gates (§6.3)

**Context checked during planning:**
- **Show-Runners:** none are configured, so there is no brief and no review obligation.
- **Product Methodology:** empty, so no obligations apply.
- **`v1` registries:** Q-001 is open and unrelated to this scope, and no Known Behavior applies.
- **Current code:**
  - `packages/methodology` exports only `packageName`, has no dependencies, and Core already depends on it.
  - Core exports the failure categories and `resolveWorkingDirectory` (`product/cli.md`).
  - The CLI installation test (`apps/cli/test/install.test.ts`) already packs `packages/methodology`.
- **Recorded evidence:** `tests/status/TEST-STATUS.md` holds 189 passing tests (Story 001); none cover methodology.
- **Development copy:** 14 files, LF only.
  - At the original installation (`e71dc34`), `PRODUCT_METHODOLOGY.md` was the 21-byte heading `# Product Methodology` with no trailing newline.
  - Since installation, `DEVELOPMENT_METHODOLOGY.md` and the `register-version` Skill have gained generic initial-version rules.
  - `.claude/skills/.DS_Store` exists locally; it is ignored by Git.

## 1. Architecture & Domain Changes

### 1.1 Component responsibilities

| Component | Role | Ships to users |
|---|---|---|
| `packages/methodology` (`@rdd-toolkit/methodology`) | Holds the distributed copy (`resources/`), the manifest (`manifest.json`), and pure format functions: manifest parsing and serialization, logical-path rules, storage mapping, identity digest, SHA-256. **No filesystem access.** It also holds the version ledger (`version-ledger.json`), which is development-only and excluded from the package. | Yes, except the ledger |
| `packages/core` | The only runtime reader of the distributed copy: version, sorted listing, verified bytes (FR-009 to FR-011) | Yes |
| `tools/methodology` (`@rdd-toolkit/methodology-tools`), **new private workspace** | Development commands: integrity verification (FR-014), comparison with a source and the development-copy diagnostic (FR-012, FR-015), manifest regeneration with the ledger (FR-013). It also hosts the gate test and the packaged-install test. | No |

The new workspace follows the existing `tests/reporter` convention (a private development-infrastructure workspace with a `dist/cli.js`). It is added to the root `workspaces` as `tools/methodology` and depends on `@rdd-toolkit/methodology`.

It cannot live inside `packages/methodology`:
- Development code there would ship, or would need a separate build.
- Core and the methodology package must stay free of ledger and regeneration logic.
- A `packages/methodology` test importing the tools would create a dependency cycle.

The dependency graph becomes `tools/methodology → methodology`. Everything else is unchanged; the CLI still does not depend on methodology.

### 1.2 Storage form: inert and byte-exact (FR-002, FR-005)

Resources are stored under `packages/methodology/resources/` using an injective, reversible mapping from each logical path:
- In each path segment, a leading `.` is replaced by `_`.
- `.resource` is appended to the file name.

| Logical path | Stored file |
|---|---|
| `AGENTS.md` | `resources/AGENTS.md.resource` |
| `DEVELOPMENT_METHODOLOGY.md` | `resources/DEVELOPMENT_METHODOLOGY.md.resource` |
| `.claude/skills/specify/SKILL.md` | `resources/_claude/skills/specify/SKILL.md.resource` |

**Why this is injective:** valid logical-path segments never start with `_` (§1.3), so `_claude` can only come from `.claude`.

**What it achieves:**
- The directory structure is preserved, and file contents are stored unchanged.
- No stored file has a name that agents auto-discover, and no stored directory is a dot-directory. That also removes the risk of packaging tools that skip dot-directories.
- The `.resource` suffix keeps Markdown tooling from treating the files as documents.

**Auto-discovery patterns excluded** (enumerated for AC-005 and enforced by a guard test):
- **File names, case-insensitive:** `AGENTS.md`, `AGENT.md`, `CLAUDE.md`, `CLAUDE.local.md`, `GEMINI.md`, `SKILL.md`, `copilot-instructions.md`, `.cursorrules`, `.windsurfrules`, `.clinerules`, `*.mdc`.
- **Directories:** `.claude/`, `.cursor/`, `.gemini/`, `.codex/`, `.github/`, `.agents/`, `.windsurf/`, `.roo/`, `.kiro/`, `.continue/`.

The guard enforces the general rules (every stored file ends in `.resource`, and no stored path segment starts with `.`) and also asserts each enumerated pattern literally.

**Ignored files:** `.DS_Store` (macOS Finder metadata) is ignored everywhere a directory is scanned (gate, regeneration, comparison), and npm already excludes it from packing. Any other unexpected file is reported.

**Line-ending protection** (NFR Portability): a new root `.gitattributes` marks `packages/methodology/resources/**`, `packages/methodology/manifest.json` and `packages/methodology/version-ledger.json` as `-text`, so Git never converts line endings. Any other accidental byte change fails the integrity gate (FR-014). It cannot be legitimized under the same version, because regeneration rejects that.

### 1.3 Logical paths and versions

**A valid logical path** is non-empty and made of `/`-separated segments, each matching `^\.?[A-Za-z0-9][A-Za-z0-9._-]*$`. This rejects:
- `.` and `..`
- empty segments
- leading or trailing `/`
- absolute paths
- backslashes
- `%` (encoded separators)
- NUL and other control characters
- spaces and non-ASCII characters

All 14 current paths are valid.

A manifest whose paths include two that differ only by case is invalid, because the development filesystem is case-insensitive. Requests are matched exactly (case-sensitively) against the manifest, so a case variant is never listed.

**A valid methodology version** is `MAJOR.MINOR.PATCH`: non-negative integers without leading zeros, and no pre-release or build suffix. This rejects `1`, `1.0`, `v1.0.0`, `1.0.0-rc.1`, `01.0.0` and the empty string; the initial value is `1.0.0` (OQ-3). Pre-release forms are rejected because nothing needs them and the specification's edge cases list `1.0.0-rc.1` among the cases to reject. Allowing them later would be a compatible relaxation. This strict format was accepted by the Product Owner on 2026-12-05.

### 1.4 Manifest (`packages/methodology/manifest.json`, FR-006, FR-008)

```json
{
  "methodologyVersion": "1.0.0",
  "resources": [
    { "path": "AGENTS.md", "kind": "template", "size": 1234, "sha256": "<64 lowercase hex>" }
  ]
}
```

- Keys are exactly `methodologyVersion` and `resources`; each entry has exactly `path`, `kind`, `size`, `sha256`. Unknown fields and wrong types make the manifest invalid.
- `kind` is one of `governing`, `skill`, `template`. `size` is a non-negative safe integer. `sha256` is 64 lowercase hex characters.
- Entries are strictly sorted by `path` in code-unit order, which also rules out duplicates.
- Serialization uses a fixed key order, two-space indentation and a final LF, so it is deterministic.
- The manifest is the single declaration of both the resource set and the methodology version. No package `version` field is involved (FR-007).

### 1.5 Version ledger (`packages/methodology/version-ledger.json`, FR-006)

`{ "versions": [ { "version": "1.0.0", "identity": "<64 lowercase hex>" } ] }`

- Entries are sorted by semantic-version precedence; duplicates and unknown fields are invalid.
- Only regeneration writes the ledger. Only the gate and regeneration read it. It is excluded from the package because the package's `files` list does not include it.

**Resource-set identity:** SHA-256 over the UTF-8 text `rdd-methodology-identity-v1\n` followed by one line per resource in path order, `<path>\0<kind>\0<sha256>\n`. It covers paths, kinds and checksums, and excludes the version and sizes. Sizes are implied by the checksums.

### 1.6 `@rdd-toolkit/methodology` public interface (runtime, pure)

| Export | Purpose |
|---|---|
| `methodologyLocation` | `{ resourceRoot, manifestPath }`, absolute paths derived from `import.meta.url` (the package root's `resources/` and `manifest.json`). This works from `src` and from `dist`, through `npm link`, and in paths containing spaces or non-ASCII characters. |
| `RESOURCE_KINDS`, `ResourceKind`, `Manifest`, `ManifestEntry` | Types and constants |
| `parseManifest(text)` / `serializeManifest(manifest)` | Strict validation (§1.4). `parseManifest` throws `ManifestFormatError` with a reason that names fields or logical paths, never absolute paths. |
| `isValidLogicalPath(path)`, `isMethodologyVersion(version)` | The §1.3 rules |
| `toStoragePath(logical)`, `fromStoragePath(stored)` | The §1.2 mapping; `fromStoragePath` returns `undefined` for anything not produced by the mapping |
| `resourceSetIdentity(entries)`, `sha256Hex(bytes)` | §1.5 |

The methodology package imports only `node:path`, `node:url` and `node:crypto`. It has no `node:fs`, no dependencies and no development-copy names. `packageName` stays, so the existing smoke test is unchanged.

`package.json` changes:
- `"files": ["dist", "resources", "manifest.json"]`

### 1.7 Core methodology access (`packages/core/src/methodology.ts`, FR-009 to FR-011)

- `getMethodologyVersion(location?)` returns `Promise<string>`.
- `listMethodologyResources(location?)` returns `Promise<readonly MethodologyResource[]>`, where a `MethodologyResource` is `{ path, kind, size, sha256 }`, sorted by path.
- `readMethodologyResource(logicalPath, location?)` returns `Promise<Uint8Array>`.

`location` defaults to `methodologyLocation`; tests pass fixture locations. Every call reads and validates the manifest afresh, with no caching (OQ-6). No write, delete or update operation exists.

**`readMethodologyResource` order** (FR-011):

1. **Path syntax:** if `!isValidLogicalPath(path)`, fail with a usage failure: `invalid methodology resource path: "<p>"`. There is no filesystem access before this check.
2. **Manifest:** read it as UTF-8 and pass it to `parseManifest`.
   - If it can't be read: operational failure, `methodology manifest cannot be read`.
   - If it is invalid: operational failure, `methodology manifest is invalid: <reason>`.
3. **Membership:** look for an exact match among the manifest entries. If there is none, fail with a usage failure: `methodology resource is not listed: "<p>"`.
4. **Resource** (each failure is operational and names the logical path):
   - Compute `stored = join(resourceRoot, toStoragePath(p))` and call `lstat`. ENOENT gives `methodology resource is missing: "<p>"`.
   - A symbolic link or non-regular file gives `methodology resource is not a regular file: "<p>"`.
   - If `realpath(stored)` does not equal `join(realpath(resourceRoot), toStoragePath(p))`, the same failure applies. This catches symbolic links in intermediate directories, and the content is not read.
   - Open with `O_RDONLY | O_NOFOLLOW` and read all bytes. EACCES or any other read error gives `methodology resource cannot be read: "<p>"`.
   - If the size or SHA-256 differs from the manifest entry, the result is `methodology resource does not match the manifest: "<p>"`, and no content is returned.
5. Return the verified bytes.

`getMethodologyVersion` and `listMethodologyResources` perform step 2 only. A damaged resource does not affect them or other resources (AC-010). Messages never contain absolute paths (NFR Privacy).

**Exports added to `packages/core/src/index.ts`:** the three functions and the `MethodologyResource` and `MethodologyLocation` types.

**Version reporting (FR-007, as corrected):** Core reports the methodology version from the manifest, and its methodology code reads no package `version` field. The CLI continues to report the Toolkit version (`rdd --version`, the CLI package's declared version, `product/cli.md`), and it neither imports `@rdd-toolkit/methodology` nor reads the manifest. Guard tests and fixture tests prove the two are independent.

### 1.8 Development commands (`tools/methodology`)

Invocation: `npm run build`, then `node tools/methodology/dist/cli.js <command> …`. **No npm script** in the root, any workspace or `turbo.json` invokes the tool, so no script, test or gate runs the diagnostic (AC-015). Options `--resources <dir>`, `--manifest <file>` and `--ledger <file>` override the real `packages/methodology` locations for fixtures.

Exit codes for the tool:
- 0: success or no differences
- 1: differences found or the request rejected
- 2: usage or operational error

Output is plain, sorted, deterministic text with no timestamps.

**`verify --source <dir>`** (FR-012) has two independent parts:

1. **Content comparison.** It compares the distributed copy's resource files with the source, by logical path. It does not need a manifest.
   - **Distributed side:** the files actually present in `resources/`, decoded with `fromStoragePath`. A stored file that does not decode is reported as `unrecognized`.
   - **Source side:** discovered as defined below.
2. **Manifest check.** It depends on which development artifacts exist:

   | State | Manifest check |
   |---|---|
   | Manifest present | The integrity check of the distributed copy against its manifest (the gate's check, without the ledger), reported as `manifest` findings |
   | **Pre-version state:** neither the manifest nor the ledger exists | Not performed. The output says so on a fixed line: `manifest: absent (pre-version state); content compared only`. The exit code comes from the content comparison alone. |
   | Ledger present but manifest absent | Reported as an inconsistent state (a `manifest` finding, exit 1) |

   The pre-version state lets resource fidelity be confirmed **before** any manifest, ledger entry or version exists (§1.9). After regeneration, the same command performs both parts, which is the complete FR-012 check.

**Source discovery** (shared by both comparison modes):
- **The walk:** the source tree is walked without following symbolic links. These are pruned and never read:
  - `.git/` and `node_modules/`
  - the distributed resource root, when it lies inside the source. Pruning compares canonical paths, so it holds for the repository root and any other directory that contains the distributed copy.
- **Ignored names:** `.DS_Store` and `.gitkeep`.
- **Candidates:** a file is a candidate resource when its path relative to the source:
  - is listed in the manifest (when one exists), or
  - matches the methodology layout: root `AGENTS.md`, root `*_METHODOLOGY.md`, or any file under `.claude/skills/`.
- **Non-candidates:** other files are not compared, and only their count is printed: `N source files outside the methodology layout were not compared`.
- **Candidate symbolic links:** a symbolic link at a candidate path is reported as `invalid`.
- **Refusals (exit 2):** the source is not a directory, or the source **is** the distributed resource root or lies **inside** it. In those cases discovery would read distributed files as the source. A source that merely **contains** the distributed copy is accepted, because that subtree is pruned.

**Findings** are printed one per line, grouped by category in this order and then sorted by path:

| Category | Meaning |
|---|---|
| `manifest` | An integrity finding (reason given), or the pre-version line |
| `unrecognized <stored name>` | A stored file that does not decode to a logical path |
| `missing <p>` | In the source, not in the distributed copy |
| `extra <p>` | In the distributed copy, not in the source |
| `different <p>` | Byte content differs, including line endings |
| `invalid <p>` | The source entry is a symbolic link, a directory where a file is expected, or unreadable |
| `not-compared <p>` | A template skipped by the development-copy diagnostic |

All kinds are compared, so the `AGENTS.md` template confirmation needs no flag. The command never writes; neither side's contents or modification times change. The exit code is 0 with no findings and 1 with findings (the pre-version line is not a finding).

**`verify --development-copy [--include-templates]`** (FR-015): the same comparison with the repository root as the source. The root is computed from the tool's own location; this is development-only code.
- The distributed resource root is pruned from discovery, so the repository root is accepted as a source. Only layout and manifest-listed files are compared, so the rest of the repository is only counted.
- **It requires a manifest,** because kinds come from it. In the pre-version state it exits 2 with `the development-copy diagnostic requires a manifest`.
- Templates are reported as `not-compared` by default, and compared with `--include-templates`.
- Differences are informational, so the exit code is 0 whenever the comparison ran. It is non-zero only for operational or usage errors.

**`regenerate --version <x> [--kind <logical-path>=<kind> …]`** (FR-013):

1. **Validate the arguments.** A missing or malformed `--version` is a rejection. There is no default, no bump mode and no environment or configuration fallback.
2. **Read the existing state:**
   - Neither manifest nor ledger exists: this is a first regeneration.
   - Exactly one exists: rejected as inconsistent.
   - Both exist: both must be valid, and the ledger must record the manifest's version with the identity of the manifest's entries. Otherwise the request is rejected as inconsistent.
3. **Scan `resources/`:**
   - Every file must decode with `fromStoragePath`. A symbolic link, a non-regular file or an undecodable name is a rejection that names the file. `.DS_Store` is ignored.
   - Each kind comes from the existing manifest entry. A `--kind` value overrides it and is required for every new path.
   - A `--kind` for a path that has no file is a rejection.
4. **Compute** the entries and the identity.
5. **Check the ledger:**
   - If the ledger has the version with a **different** identity, the request is rejected, naming the version.
   - When the version equals the existing manifest's version, the rejection also lists the `added`, `removed`, `kind-changed` and `content-changed` paths.
   - When it is an older version, the message says it was assigned to a different resource set.
6. **Write** only after every check passes, using a temporary file and an atomic rename:
   - The manifest is always written; it is byte-identical when nothing changed.
   - The ledger gains exactly one entry, re-sorted, only for an unrecorded version.

The ledger enforces identity only. A lower version is accepted, because ordering is the Product Owner's decision. A rejection changes nothing, so a retry behaves exactly like the first attempt.

**The source never reads** package `version` fields, dates, environment variables or version control. A guard test enforces this (AC-013).

**Integrity verification** (FR-014), shared by the gate, `verify` and the packaged-install test. It returns findings that each name a logical path or the version:
- the manifest is invalid (a parse reason)
- a listed resource is missing
- a file is unlisted, or has an undecodable name
- a stored entry is a symbolic link or a non-regular file
- a size or checksum is wrong
- with the ledger: the ledger is invalid, it lacks the manifest's version, or it records that version with a different identity

Its inputs are only the resource root, the manifest and the optional ledger. It has no parameter or code path for the development copy or any external source.

### 1.9 Populating the distributed copy and initial acceptance (FR-016, AC-002 to AC-004, AC-006)

This is a one-time, Product Owner-approved action performed during `/implement`. It is not tooling (OQ-5). The Product Owner will provide the authoritative source directory, outside the repository, before Parent Slice 4 is implemented. **If it is not available when Slice 4 is reached, the slice stops for Product Owner direction.** Earlier slices use only fixtures.

| Step | Action | Required outcome |
|---|---|---|
| P1 | Copy the 14 resources byte-for-byte from the authoritative source into `resources/`, using the §1.2 storage names. `AGENTS.md` is the source's original template; `PRODUCT_METHODOLOGY.md` is its starting document. | Files in place; no manifest and no ledger exist yet (pre-version state) |
| A1 | **Pre-version fidelity check:** `verify --source <authoritative dir>` | The pre-version line, no findings, exit 0. This confirms fidelity **before** any version is assigned. |
| A2 | **Initial set and kinds:** compare the decoded stored paths with the approved set (OQ-2), and confirm the kind to assign to each | Exactly the 14 approved paths: `governing` for `DEVELOPMENT_METHODOLOGY.md` and `TEST_METHODOLOGY.md`; `template` for `AGENTS.md` and `PRODUCT_METHODOLOGY.md`; `skill` for the ten `.claude/skills/<name>/SKILL.md` |
| A3 | **Template content:** the distributed `AGENTS.md` and `PRODUCT_METHODOLOGY.md` | `AGENTS.md` keeps the placeholder text of §2 Project Identity and §6 Global Project Invariants and contains none of this project's §2 or §6 text (for example `RDD Toolkit is an open-source`, `apps/sandbox/`, `Local-first:`). `PRODUCT_METHODOLOGY.md` is the empty starting document. |
| P2 | **Assign the version:** `regenerate --version 1.0.0` with a `--kind` for each of the 14 paths, as confirmed in A2 | Manifest and ledger created, exit 0 |
| A4 | **Post-version complete check:** `verify --source <authoritative dir>` again | No findings, and the manifest check passes. This is the complete FR-012 run, the AC-002 closure evidence and the OQ-2 confirmation. |
| A5 | **Version through Core:** `getMethodologyVersion()` and `listMethodologyResources()` on the real copy | `1.0.0`, and the 14 approved paths with the kinds from A2, sorted |
| A6 | **Record the accepted identity:** the ledger's identity digest for `1.0.0` | Becomes the literal in the accepted-version anchor test (§6.3) |
| P3 | **Development-copy diagnostic:** `verify --development-copy` | Output recorded for information only. Differences are expected and are not failures. |

**Ordering rule:** A1 to A3 happen before P2, so `1.0.0` is assigned only to content already confirmed against the authoritative source (BR-13). If A1, A2 or A3 fails, nothing has been assigned. The Product Owner decides how to correct it, because the authoritative source prevails (OQ-2), and the same steps are repeated.

**Recording:** A1 to A6 and P3 are manual verification. Each is recorded with its command, outcome and execution context in `tests/status/TEST-STATUS-by-hand.md`, which is created by this first manual verification (`TEST_METHODOLOGY.md` §8.2, `tests/README.md`), and in `03-implementation-log.md`. These are **initial distribution acceptance checks**: they establish that version 1.0.0 is the approved distribution. They are not repeated as permanent automated gates (§6.3).

**Revision of the source (2026-12-05, Product Owner).** The "authoritative source directory" of this section is an isolated snapshot prepared from the repository's current methodology files (see the Story hub and implementation log), because no separate source exists. The steps, checks and ordering rule are unchanged: A1 to A3 run against that snapshot before P2 assigns `1.0.0`, and the Product Owner approves the exact inventory and both templates before P2.

## 2. Database & Persistence Changes

There is no database. The persisted development artifacts are `resources/`, `manifest.json` and `version-ledger.json`. They are written only by the explicit actions of §1.8 and §1.9, never by install, build, test or packaging (FR-016).

## 3. API & Backend Changes

The changes are in-process library interfaces only (§1.6, §1.7), plus the development command interface (§1.8). The CLI is unchanged: no command, output or exit code differs from Story 001.

## 4. User Interface Changes

None. `rdd` does not print the methodology version in this Story.

## 5. Cross-Cutting Requirements

| Obligation | How it is satisfied |
|---|---|
| Methodology authority (BR-1) | Runtime code only stores, hashes and returns bytes. Guards forbid decoding or evaluating resource content in Core's methodology module and the methodology package. |
| Independent versioning (BR-2, FR-007) | The version is declared only in the manifest. It is never derived from package versions, dates or version control. The Toolkit never selects a version. |
| No silent rewrite, filesystem truth (BR-3, BR-8) | Integrity is checked on every read. Damage is reported, never repaired. Tools never modify a source or the development copy. |
| Local-first, version control independence (BR-4, BR-5) | Offline only. Comparison works on directories. `.gitattributes` is repository configuration, not product behavior. |
| Shared Core (BR-6) | Core is the only runtime reader. The CLI imports no `@rdd-toolkit/methodology` (guard). |
| Distribution integrity (BR-7) | Resources and the manifest ship in the methodology package; the packed-install test proves it. |
| Sandbox isolation (BR-9) | No dependency on `apps/sandbox`, enforced by the existing guards. |
| Independent maintenance (BR-11) | No gate reads the development copy; the diagnostic is explicit and informational. |
| Immutable version identity (BR-13) | The ledger is checked by the gate and enforced by regeneration. |

- **Affected data:** methodology resource files (public, already MIT-licensed content), the manifest and the ledger. No personal data. Data classification: none (no project-defined classifications exist).
- **Registries:** none affected.
- **Product Methodology obligations:** none. **Show-Runners:** none configured.
- **Fundamental knowledge, updated at `/reconcile` (not now):**
  - `technical/workspace-architecture.md`: the new tools workspace, methodology package contents and the graph.
  - `technical/build-and-tooling.md`: `.gitattributes` and `files`.
  - `testing/test-infrastructure.md`: new tests, the permanent gate and anchor, the packaged-install test, and the newly created `tests/status/TEST-STATUS-by-hand.md`.
  - `methodology/installed-methodology.md`: the distributed copy beside the development copy.
  - a new Fundamental file for distributed-methodology contracts (storage, manifest, ledger, versioning rules, Core access), decided at reconciliation.
  - `product/cli.md`: no change expected.

## 6. Test Scenarios & Verification

### 6.1 Test Pyramid classification

**Pure Engine / Domain / Backend Utility.** The Story has no user interface and no multi-step user flow, so it gets **0 E2E/simulator scenarios and no `SC-*`**.

Required layers:
- typecheck and lint
- unit tests: format, paths, mapping, identity
- integration tests against temporary fixture copies (Core access, integrity, comparison, regeneration, the tool CLI)
- guard tests
- the gate on the real distributed copy
- the packaged-install test

All tests use temporary directories and synthetic fixtures, run through `npm test`, and are recorded in `TEST-STATUS.md`. Fixture distributed copies are built by a test helper that writes files through `toStoragePath` and a manifest through `serializeManifest`.

### 6.2 Verification matrix

| Test file | Covers | AC |
|---|---|---|
| `packages/methodology/test/manifest.test.ts` | Valid manifest round-trip; every invalid form (missing, empty, invalid JSON, unknown fields, wrong types, duplicate, unsorted, case-colliding paths, invalid path, negative or non-integer size, bad checksum); each version case (`1`, `1.0`, `v1.0.0`, `1.0.0-rc.1`, `01.0.0`, empty); byte-identical serialization; the identity digest ignores the version and changes on any path, kind or content change | AC-006, AC-008, AC-014 |
| `packages/methodology/test/paths.test.ts` | Logical-path acceptance and rejection (every AC-011 syntax case, plus non-ASCII, space, deep nesting); storage mapping round-trip and injectivity; mapped names never match an auto-discovery pattern | AC-005, AC-011 |
| `packages/methodology/test/boundary.test.ts` | Guard: imports only `node:path`, `node:url`, `node:crypto`; no `node:fs`, no content decoding or evaluation, no network, child-process or VCS imports; no development-copy names; no `package.json` or version reading | AC-009, AC-019 |
| `packages/core/test/methodology.test.ts` | Version, sorted list and exact bytes from fixtures, including CRLF, a missing trailing newline, a BOM, non-ASCII and an empty file. Each AC-010 operational case: a changed byte; a deleted file; a directory; a symbolic link to a file inside or outside the root, and an intermediate-directory link (content not returned even when the outside file would match the checksum); an unreadable file; a size or checksum mismatch. An invalid or unreadable manifest fails list, version and read. Intact resources are unaffected by one damaged resource. Each AC-011 usage case, and the order cases (an invalid path plus an invalid manifest is usage; an unlisted path plus an invalid manifest is operational; an unlisted file that exists on disk is usage). Changing only the fixture's version changes the result while package `version` fields stay unchanged. Messages contain no absolute paths. | AC-002, AC-003, AC-006, AC-007, AC-009, AC-010, AC-011 |
| `packages/core/test/boundary.test.ts` (extended) | Adds: no write, delete or rename filesystem calls anywhere in Core; the methodology module does no `TextDecoder`, `toString(`, `eval` or `new Function` on content and does not mention `package.json`; the exported methodology API is exactly the three read functions. Existing assertions are unchanged. | AC-009, AC-019 |
| `apps/cli/test/boundary.test.ts` (extended) | Adds: CLI sources import no `@rdd-toolkit/methodology` and contain no reference to the methodology manifest (`manifest.json`), so the CLI reports only the Toolkit version. Existing assertions are unchanged; the golden help and exit-code tests are untouched. | AC-007, AC-009, AC-019 |
| `tools/methodology/test/integrity.test.ts` | One fixture for each FR-014 failure condition (missing, unlisted, undecodable name, symbolic link, size or checksum mismatch, invalid kind or path, duplicate or unsorted entries, malformed version; an invalid or unsorted ledger with duplicate or malformed digests; the ledger lacking the version; the ledger recording the version with a different identity after a content, path or kind change), each naming the path or version. The same distributed fixture gives identical findings next to three arbitrarily different fixture development copies. | AC-003, AC-006, AC-014, AC-016 |
| `tools/methodology/test/compare.test.ts` | An identical source gives no differences (exit 0). Missing, extra, different (including a line-ending-only difference) and a manifest mismatch are each reported by category and path in deterministic order (exit 1). Neither side's contents or modification times change. The development-copy mode uses a fixture development copy: templates are `not-compared` by default and compared with `--include-templates`; it is informational (exit 0). Source edge cases: not a directory, empty, the distributed copy itself, a directory where a file is expected, a symbolic link, files outside the layout (counted). **Pre-version state** (no manifest, no ledger): an identical source gives the pre-version line and exit 0; a content difference gives exit 1; a ledger without a manifest is reported as inconsistent; the development-copy mode exits 2. **Source containment:** a source that is the resource root, or lies inside it, is refused (exit 2). A fixture source that contains a fixture distributed copy, laid out like the repository (resources inside `packages/methodology/` of the source), runs in both modes, never reads or reports any file inside the pruned subtree, and counts the other non-layout files. | AC-003, AC-012, AC-015 |
| `tools/methodology/test/regenerate.test.ts` | Unchanged resources with the same version give a byte-identical manifest and ledger, repeated three times. A new version updates the manifest and appends exactly one ledger entry; resource files are untouched. The same version is rejected, naming the version and items, with nothing changed (file checksums and modification times compared), after an added, removed or renamed resource, a kind change, a one-byte change or a line-ending-only change. Reusing an older recorded version for a different set is rejected. A missing, empty or malformed version is rejected. An unreadable or invalid manifest or ledger is rejected. A manifest and ledger that disagree (including a hand-edited manifest version) are rejected. A missing `--kind` for a new path is rejected. A lower unrecorded version is accepted. A retry after a rejection behaves like the first attempt. The first regeneration creates both files. | AC-008, AC-013, AC-016 |
| `tools/methodology/test/cli.test.ts` | The tool CLI as a child process against fixtures: argument errors (exit 2), `verify` and `regenerate` exit codes, deterministic output, no default version | AC-012, AC-013 |
| `tools/methodology/test/distributed-copy.test.ts` (**permanent gate**, version-agnostic) | The real distributed copy passes integrity with the ledger: every file is listed and matches, and the manifest's version is recorded in the ledger with the identity of the current resources. Every kind is valid. Through Core's default location: the version equals the manifest's version; the list equals the manifest's entries, sorted; every listed resource reads back with matching size and checksum. Inertness patterns hold. Reads only the distributed copy, through `methodologyLocation`. **It names no version, path, count or content.** | AC-003, AC-004, AC-006, AC-008, AC-014 |
| `tools/methodology/test/accepted-version.test.ts` (**permanent anchor**) | The ledger records `1.0.0` with the identity accepted in §1.9 A6 (a literal). Ledger entries are immutable and never removed, so this stays true for every future version and resource set. It does not read the current resources. | AC-006, AC-014 |
| `tools/methodology/test/boundary.test.ts` | Guards. AC-013: regeneration sources read no `version` from `package.json`, no `Date`, no `process.env`, no child process or VCS. AC-015, AC-016: no `package.json` script (root or any workspace) and no `turbo.json` task mentions the tool or writes to the distributed copy. AC-005: runtime sources (`apps/*/src`, `packages/*/src`) contain no development-copy file names or `.claude/skills`. AC-005, heuristic: no test source both computes a repository-root path and names a development-copy file, with this guard file exempt. AC-005: inertness patterns hold for every stored file. NFR: `.gitattributes` holds the `-text` rules. | AC-005, AC-013, AC-015, AC-016 |
| `tools/methodology/test/packaged-install.test.ts` | Pack `packages/methodology`, `packages/schemas` and `packages/core`, then install offline into a temporary prefix whose path contains a space and non-ASCII characters, with HOME, cache and npm configuration isolated and inherited `npm_*` variables removed (the Story 001 technique). A probe script imports the installed `@rdd-toolkit/core` and lists and reads everything. The bytes equal the repository's distributed copy. Integrity of the installed copy passes. `tar -tzf` shows only `package.json`, `dist/**`, `manifest.json` and `resources/**`, with no ledger, test or fixture. Resource and manifest checksums are identical before and after packing. The real global npm prefix is unchanged. The temporary directory is removed. | AC-001, AC-016, AC-017 |

**Recorded manual checks.** These are recorded in `tests/status/TEST-STATUS-by-hand.md` (`TEST_METHODOLOGY.md` §8.2) and in `03-implementation-log.md`. They are not automated, because the source lies outside the repository and a test cannot run `npm test` recursively.
- **Initial distribution acceptance** (§1.9 A1 to A6), covering AC-002 to AC-004 and AC-006.
- **AC-016:** a checksum of `resources/`, `manifest.json` and `version-ledger.json` taken before and after `npm run build && npm run lint && npm run typecheck && npm test` is identical. Packing is covered by the automated test above.

**AC-018** is met by all of the above passing under `npm test`, with build, lint and typecheck passing. **AC-019** is met by the guards plus Story 001's unchanged CLI tests.

**FR traceability:** in the specification, each FR-0NN is verified by AC-0NN, and AC-001 also covers FR-017. So the matrix above covers FR-001 to FR-019.

### 6.3 Permanent gates versus initial distribution acceptance

| | Permanent integrity gates | Initial distribution acceptance |
|---|---|---|
| **Purpose** | Each distributed copy is internally consistent, readable through Core, inert, and its version identity is never reused | The first distribution is the approved one: version `1.0.0`, the 14 approved paths and kinds, template content, fidelity to the authoritative source |
| **Where** | Automated tests under `npm test`: `distributed-copy.test.ts`, `integrity.test.ts`, `regenerate.test.ts`, `compare.test.ts`, the packaged-install test, the guards, the anchor test | §1.9 A1 to A6, run once in Slice 4 and recorded in `TEST-STATUS-by-hand.md` and the implementation log |
| **What they name** | Nothing version-specific: no version number, resource path, resource count or resource content, except the anchor test, which names only the historical `1.0.0` ledger record | `1.0.0`, the approved paths, kinds and template text |
| **Future approved versions** | Pass unchanged once the Product Owner replaces resources and regenerates with a new explicit version. No permanent test needs editing for a new version, resource count or resource set. | Not repeated. A future version's acceptance belongs to the Story that introduces it. |

The permanent anchor bridges the two: it automates, forever, the fact that `1.0.0` denotes the accepted set. It needs no change when later versions are added, because the ledger keeps every entry.

Fixture-based tests (`packages/methodology`, Core, tools) use synthetic versions and resource sets. They never depend on the real copy's version or count.

### 6.4 Gates during `/implement`

- Affected-workspace checks for each parent slice, including dependents: methodology changes include Core, agents, the CLI, Studio and the tools.
- Onion verification before each commit.
- `npm run build`, `lint` and `typecheck` must pass.
- Results must be recorded by `npm test`.

## 7. Delivery Boundaries (input for `/tasks`)

1. **Methodology format layer:** pure functions, `methodologyLocation`, `package.json` `files`, tests and guard. Uses fixtures only.
2. **Core access:** the three functions, exports, fixture tests and extended guards (Core and CLI).
3. **Development tools workspace:** integrity, ledger, regeneration, comparison, the CLI, fixture tests and guards; root `workspaces` and `.gitattributes`.
4. **Populate, accept and version the distributed copy** (§1.9). **Requires the Product Owner's authoritative source, provided before this slice.** Performs P1, A1 to A3, P2, A4 to A6 and P3. Records the acceptance checks in `TEST-STATUS-by-hand.md` and the implementation log. Adds the permanent gate test (version-agnostic) and the accepted-version anchor test.
5. **Packaged-install verification and Story-level gate:** the packaged-install test, the AC-016 recorded check and the full `npm test`.

Each boundary depends on the previous one. Boundaries 1 to 3 do not need the authoritative source.

## 8. Potential Risks & Mitigations

| Risk | Mitigation |
|---|---|
| The authoritative source is unavailable, or differs from the development copy | The Product Owner will provide it before Slice 4; if it is not available, Slice 4 stops. Fidelity is confirmed in the pre-version state (A1) before `1.0.0` is assigned, so the version is never spent on unconfirmed content. If the source differs from the development copy, the source prevails (OQ-2). |
| The storage mapping changes physical names | It is injective, reversible and tested. Logical paths are the only interface, and Core and later Stories (003) work with logical paths. |
| Accidental byte changes from editors or Git | `.gitattributes -text`, the `.resource` suffix, and the gate, which fails on any change and cannot be appeased under the same version. |
| Symbolic-link races between the `realpath` check and `open` | `O_NOFOLLOW` covers the final component. Intermediate-directory races remain theoretical for a read-only local package; this is documented. |
| The test-reads-development-copy guard is heuristic | The rule and its limits are documented. The structural protection is that gate code locates files only through `methodologyLocation` and has no development-copy parameter. |
| The comparison's methodology layout pattern could miss a future resource added upstream outside it | Source files outside the layout are counted in the output, never hidden. The pattern is development-only and can be extended in a later Story. |
| The packaged-install test adds time to `npm test` | Expected to be similar to Story 001's (about 1.4 s), since it packs three workspaces. To be measured. |
| Validated only on macOS with Node 24 | Stated as a limitation, as in Story 001. |
| Stricter `MAJOR.MINOR.PATCH` versions than full semantic versioning | Accepted by the Product Owner. It can be relaxed compatibly later. |
| The pre-version state could hide a missing manifest after the initial distribution | Pre-version applies only when **both** the manifest and the ledger are absent, and it is stated on its own output line. Once a ledger exists, a missing manifest is an inconsistent state (exit 1), and the permanent gate fails without a manifest. |
| Source discovery could read the distributed copy when the source contains it | That subtree is pruned by canonical path. A source that is the resource root, or lies inside it, is refused. Both are covered by fixture tests that mirror the repository layout. |

**Sandbox recommendation: Skip.** There is no interactive UI to prototype.
