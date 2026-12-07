# Distributed Methodology

The methodology resources that travel inside the Toolkit's npm package, how they are stored, versioned and read, and the development commands and gates that keep them honest. The distributed copy is **separate** from the methodology files that govern work on this repository (see [installed-methodology.md](installed-methodology.md)): the two are maintained independently and differences between them are legitimate.

## What is distributed

`packages/methodology` carries one methodology version, currently **`2.0.0`**, with 16 resources:

| Kind | Resources |
|------|-----------|
| `governing` (2) | `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md` |
| `template` (2) | `AGENTS.md` (the generic template: sections 2 and 6 hold their placeholder text, with none of this project's identity or invariants; every other section equals the development copy's) and `PRODUCT_METHODOLOGY.md` (the starting document: the heading `# Product Methodology` only) |
| `skill` (12) | `.claude/skills/<name>/SKILL.md` for `rdd-fix`, `rdd-implement`, `rdd-plan`, `rdd-reconcile`, `rdd-reconcile-fix`, `rdd-reconcile-methodology`, `rdd-register-story`, `rdd-register-version`, `rdd-release-version`, `rdd-sandbox`, `rdd-specify`, `rdd-tasks` |

The governing documents and Skills are byte-for-byte the repository's methodology files at the time of acceptance. Provenance of `1.0.0`: the Product Owner declared that no separate authoritative source exists and approved the repository's methodology as the starting point, with the two templates above. Its accepted resource set has the identity digest `a2a0dbc78a5a67b428156478bc2ebeb85a233aab3770394b9c20391a7fc9f4ba` (see below).

Provenance of `2.0.0`: a Product Owner-approved revision of the development copy that puts every Skill under the `rdd-` namespace (directory name, frontmatter `name` and slash command) and adds the Bug Fix Lifecycle (`rdd-fix`, `rdd-reconcile-fix`, and the related rules in the governing documents and the version lifecycle Skills). The ten earlier Skill paths are no longer distributed. Its resource set has the identity digest `95b0d7290ce41cc82877d054d3af2f9347ef968d2ab58751ea67c25b3f1e2d46`. No project knowledge, Story, test or roadmap file is distributed.

## Package contents (`packages/methodology`)

- `resources/`: the stored resources (storage form below).
- `manifest.json`: the integrity manifest and the only place the methodology version is declared.
- `version-ledger.json`: the **development-only** ledger of every version ever assigned. It is excluded from the npm package.
- `src/`: pure functions, no `node:fs` and no dependencies (only `node:path`, `node:url`, `node:crypto`). Exports: `methodologyLocation` (absolute `resourceRoot` and `manifestPath`, derived from the module's own location), `RESOURCE_KINDS` and the `ResourceKind`, `Manifest`, `ManifestEntry`, `MethodologyLocation` types, `parseManifest`, `serializeManifest`, `ManifestFormatError`, `isValidLogicalPath`, `isMethodologyVersion`, `toStoragePath`, `fromStoragePath`, `resourceSetIdentity`, `sha256Hex`, and the placeholder `packageName`.
- `package.json` `files`: `["dist", "resources", "manifest.json"]`.

### Storage form: inert and byte-exact

A resource is addressed by its **logical path** (its path in the methodology, for example `.claude/skills/specify/SKILL.md`). It is stored under `resources/` by an injective, reversible mapping: a leading `.` of each path segment becomes `_`, and `.resource` is appended to the file name (`_claude/skills/specify/SKILL.md.resource`). Contents are stored unchanged. No stored name or directory is one that agents auto-discover (`AGENTS.md`, `CLAUDE.md`, `SKILL.md`, `.claude/`, `.cursor/`, `.github/`, and so on), and no stored directory starts with a dot. `.DS_Store` is ignored wherever a directory is scanned.

The root `.gitattributes` marks `packages/methodology/resources/**`, `manifest.json` and `version-ledger.json` as `-text`, so Git never converts line endings.

### Logical paths and versions

- A logical path is non-empty and made of `/`-separated segments, each matching `^\.?[A-Za-z0-9][A-Za-z0-9._-]*$`. This rejects `.`, `..`, empty segments, absolute paths, backslashes, `%`, control characters including NUL, spaces and non-ASCII characters. A segment never starts with `_`, which keeps the storage mapping injective. Two manifest paths that differ only by case are invalid.
- A methodology version is strictly `MAJOR.MINOR.PATCH` (integers without leading zeros; no pre-release or build suffix). The initial value was `1.0.0`; the ledger records `1.0.0` and `2.0.0`. The methodology version is independent of every package `version` field and of the Toolkit version; it is never derived from them, from dates or from version control.

### Manifest

`manifest.json` has exactly `methodologyVersion` and `resources`; each entry has exactly `path`, `kind` (`governing`, `skill` or `template`), `size` (bytes) and `sha256` (64 lowercase hex). Entries are strictly sorted by path in code-unit order (so there are no duplicates). Serialization is deterministic: fixed key order, two-space indentation, final LF. Unknown fields and wrong types make a manifest invalid.

### Version ledger and immutable version identity

A methodology version identifies exactly one resource set (paths, kinds and contents) for ever. The ledger (`{ "versions": [ { "version", "identity" } ] }`, sorted by semantic-version precedence, no duplicates) records the identity digest of every assigned version. The identity is the SHA-256 of `rdd-methodology-identity-v1\n` followed by one line `<path>\0<kind>\0<sha256>\n` per resource in path order (it excludes the version and sizes). The same resource set may appear under more than one version. The Toolkit never selects, suggests, defaults or increments a version; the Product Owner supplies it.

## Core access (`@rdd-toolkit/core`)

Core is the only runtime reader of the distributed copy. Its public API is exactly three read functions, each taking an optional `MethodologyLocation` (default: `methodologyLocation`) and each reading and validating the manifest afresh (no cache):

- `getMethodologyVersion()`: the manifest's version.
- `listMethodologyResources()`: `{ path, kind, size, sha256 }` for each resource, sorted by path.
- `readMethodologyResource(logicalPath)`: the exact bytes, verified.

There is no write, delete or update operation, and no code interprets content. The CLI imports nothing from the methodology package; `rdd --version` reports the Toolkit version, not the methodology version. Project initialization (`initializeProject`, see [project-initialization.md](../product/project-initialization.md)) is a separate Core operation that uses these three functions to read the version and the resources it installs into a project; it adds nothing to the methodology API. With a selected agent integration it also reads every resource of every kind through the same verified access and hands the bytes, as copies, to the integration.

`readMethodologyResource` checks in this order: (1) the path's syntax, with no filesystem access; (2) the manifest; (3) membership of the exact (case-sensitive) path in the manifest; (4) the resource: `lstat` (missing, symbolic link or non-regular file), a `realpath` containment check (a link in an intermediate directory is refused), the manifest size, a read with `O_NOFOLLOW`, then the SHA-256. Unverified content is never returned and nothing is repaired.

| Condition | Failure category | Message form |
|-----------|------------------|--------------|
| Invalid path syntax | `usage` | `invalid methodology resource path: "<p>"` |
| Valid path not in the manifest (including a stray file on disk) | `usage` | `methodology resource is not listed: "<p>"` |
| Manifest unreadable or invalid (any of the three operations) | `operational` | `methodology manifest cannot be read` / `methodology manifest is invalid: <reason>` |
| Listed resource missing, a link or not a regular file, unreadable, or not matching size or checksum | `operational` | `methodology resource is missing\|is not a regular file\|cannot be read\|does not match the manifest: "<p>"` |

Messages never contain absolute filesystem paths. One damaged resource does not affect the others or the list and version operations.

## Development commands (`tools/methodology`)

A private workspace (`@rdd-toolkit/methodology-tools`, never distributed). Run after `npm run build` with `node tools/methodology/dist/cli.js <command>`. **No npm script, Turborepo task or test invokes it against the real repository**; a guard test enforces this. Options `--resources`, `--manifest` and `--ledger` override the default locations (the ledger defaults to `version-ledger.json` beside the manifest). Exit codes: 0 success or no differences; 1 request rejected or differences found; 2 usage or operational error. Output is plain, sorted and deterministic, with no timestamps or absolute paths.

- **`regenerate --version <MAJOR.MINOR.PATCH> [--kind <logical-path>=<kind> …]`**: rewrites `manifest.json` and updates the ledger from the files currently in `resources/` and an **explicitly supplied** version (a missing or malformed version is a rejection, exit 1; there is no default, bump mode or environment fallback). Kinds come from the existing manifest or `--kind` (required for every new path). It never changes resource files and never copies. All checks run before anything is written; a rejection changes nothing. Rejected: a version the ledger records for a different resource set (retaining the manifest's version after any path, kind or content change lists the `added`, `removed`, `kind-changed` and `content-changed` paths); an unreadable, invalid or mutually inconsistent manifest and ledger; a missing manifest or ledger when the other exists. Permitted: unchanged resources with the same version (byte-identical output, not rewritten), a new unrecorded version (one ledger entry appended; a lower version is accepted, since ordering is the Product Owner's decision) and a new version for the same resource set.
- **`verify --source <dir>`**: compares the resource files with a source directory by logical path and checks the manifest. Neither side is modified. Findings, in this order and then by path: `manifest`, `unrecognized`, `missing` (in the source, not in the copy), `extra`, `different` (any byte difference, including line endings), `invalid` (a symbolic link or a directory where a file is expected). A source file is compared when it is listed in the manifest, has a logical path present in the copy, or matches the methodology layout (root `AGENTS.md`, root `*_METHODOLOGY.md`, anything under `.claude/skills/`); other files are only counted. The walk does not follow links and prunes `.git`, `node_modules` and the distributed resource root; a source that is the resource root or lies inside it is refused (exit 2), while one that merely contains it is accepted. With neither manifest nor ledger it reports the pre-version state and compares content only; with a ledger but no manifest it reports an inconsistent state.
- **`verify --development-copy [--include-templates] [--repository <dir>]`**: the same comparison with the repository's development copy as the source (the repository root is computed from the tool's location; `--repository` overrides it and exists for isolated tests). Requires a valid manifest. Templates are reported `not-compared` unless `--include-templates`. Differences are information: exit 0 whenever the comparison ran. No gate consumes it.

## Gates

Permanent, run by `npm test`:

- `tools/methodology/test/distributed-copy.test.ts`: the real distributed copy passes the integrity check with its ledger (every file listed and matching, valid kinds, the ledger records the manifest's version with the current resource-set identity), is served consistently by Core, and every stored file is inert. It names no version, path, count or content, so it needs no change when a new version is approved.
- `tools/methodology/test/accepted-version.test.ts`: the ledger records `1.0.0` and `2.0.0` with their accepted identities above. Ledger entries are never removed or changed, so this stays true for every later version.
- Guard tests: the methodology package imports only `node:path`, `node:url` and `node:crypto`; the methodology access in Core never writes (only the single project port module of the initialization code may, see [technical/project-initialization.md](../technical/project-initialization.md)) and does not decode or evaluate content; the CLI does not import the methodology package or mention its manifest; the tools read no package version, date, environment, child process or version-control data; no runtime source names a development-copy file; no script or task invokes the tools; `.gitattributes` holds the `-text` rules.
- `tools/methodology/test/packaged-install.test.ts`: packs `packages/methodology`, `packages/schemas` and `packages/core`, installs them offline into an isolated prefix (path with a space and non-ASCII characters), reads the whole distribution through the installed Core, checks bytes equal the repository's copy and verify against the manifest, checks the tarball holds only `package.json`, `dist/**`, `manifest.json` and `resources/**` (no ledger, tests or fixtures), and that the global npm prefix is untouched.

The development copy is **not** compared by any gate; changing it never requires, triggers or fails anything about the distributed copy.

## Changing the distribution

Only through an explicit action approved by the Product Owner: replace the resource files, run `regenerate` with an explicit new version, and commit the result. No install, build, test, packaging or verification step creates or changes the resources, the manifest, the ledger or the version (checksums of the three were identical before and after build, lint, typecheck and test; recorded in `tests/status/TEST-STATUS-by-hand.md`).

## Initial acceptance of `1.0.0`

One-time manual checks, recorded in `tests/status/TEST-STATUS-by-hand.md`: the resource files were compared with an isolated snapshot of the approved source before any version existed (the pre-version state) and again after version assignment, with no differences; the set, kinds and template content were confirmed and approved by the Product Owner; the accepted identity was recorded. Because the snapshot was derived from the repository's own files, these checks confirm fidelity to the approved derivation, not to an independent source.

## Acceptance of `2.0.0`

One-time checks, recorded in `tests/status/TEST-STATUS-by-hand.md`: the governing documents and the twelve Skills were copied from the approved development copy, and the `AGENTS.md` template was built from the development copy with its sections 2 and 6 replaced by the unchanged placeholders; `regenerate --version 2.0.0` added the version with the identity above while keeping the `1.0.0` ledger entry; `verify --development-copy` reported no differences outside the templates; build, lint, typecheck and the full test suite, including the offline packaged installation, passed.

## Limitations

- Verified on macOS with Node 24.22.2 only; Windows is deferred.
- The tools' comparison layout (root `AGENTS.md`, root `*_METHODOLOGY.md`, `.claude/skills/`) is development-only and would need extending if a methodology resource is added elsewhere; files outside it are counted, not hidden.
- `rdd init` installs the `governing` and `template` resources into a user's project and records them in the project manifest. `rdd init --agent claude-code` also installs the `skill` resources, byte for byte at their logical paths, through the Claude Code adapter, plus a Toolkit-authored `CLAUDE.md` pointer (see [agent-integrations.md](../product/agent-integrations.md)). The set of skills follows the manifest's kinds, never a list of names. `rdd adopt` establishes the manifest of an existing project from the resources that are byte-identical to the bundled copy, installing and changing nothing (see [project-adoption.md](../product/project-adoption.md)). Nothing adapts or translates a resource for an agent or updates a project's methodology; updates belong to a later Story.
