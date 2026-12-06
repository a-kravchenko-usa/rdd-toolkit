# 003-project-initialization — Technical Plan

**Input:** approved [`01-spec.md`](./01-spec.md) (Product Owner, 2026-12-06; 19 FR, 20 AC; OQ-1 to OQ-6 approved as recommended; deferral of `.rdd/local.json` and `.gitignore` approved; narrowing of the Core write guard approved).

**Revision 2 (2026-12-06), in response to the Product Owner's review.**

Approved in that review:
- no unsafe fallback when hard links are unsupported
- a symbolic link at `.rdd` is a conflict
- the User-Facing Feature classification with SC-001 to SC-005
- Sandbox skipped
- removal of the redundant `01-spec.md-E`, which has been done

Resolved in this revision:
1. **The manifest publication commit point** (§1.5.3), with truthful reporting of interruption and cleanup failure after it.
2. **Parent-directory checks and ownership** for temporary-file creation, publication and cleanup (§1.5.2, §1.7).
3. **A case-only variant at the manifest path** is a conflict (§1.4, §1.4.1).
4. **Directory modification times:** an existing directory that receives new entries is *preserved*, not required to be metadata-identical (§1.5.4, §6).
5. **Meaning of a successful dry run** (§1.4, §4).

The specification clarifications these need are applied in `01-spec.md` and listed there in §12 as C-1 to C-5. The Product Owner approved them together with this plan on 2026-12-06.

**Context checked during planning:**
- **Show-Runners:** none are configured (`knowledge/fundamental/show-runners/` is absent), so there is no brief and no review obligation.
- **Product Methodology:** `PRODUCT_METHODOLOGY.md` holds only its heading, so no obligations apply.
- **`v1` registries:** Q-001 is open (the `rdd --version` message for a broken installation). It is related in principle only; §1.6 keeps init's own messages free of that defect without changing `--version`. No Known Behavior applies. No release blockers exist.
- **Current code:**
  - Core exports the failure categories, `resolveWorkingDirectory` and three read-only methodology functions.
  - `packages/schemas` exports only `packageName` and has no dependencies; Core already depends on it.
  - The CLI registers commands through `builtInCommands` (empty). `runMain` exits immediately with 130 on SIGINT and installs no SIGTERM handler.
  - Command help has no `Exit codes:` section.
  - Guards:
    - Core forbids every filesystem mutation (`packages/core/test/boundary.test.ts`).
    - The CLI forbids writes, `.rdd` literals and any mention of `manifest.json`, and asserts that no commands ship (`apps/cli/test/boundary.test.ts`).
    - `tools/methodology/test/boundary.test.ts` forbids naming the four root methodology files in runtime sources. It also forbids naming them in any test that computes a repository-root path. Its patterns include the identifier `projectRoot`.
- **Recorded evidence:** `tests/status/TEST-STATUS.md` holds 655 passing tests and no current failures. The CLI installation test takes about 1.4 s and the methodology packaged-install test about 1.1 s.
- **Host volume:** the temporary directory volume is case-insensitive APFS (checked during planning).

## 1. Architecture & Domain Changes

### 1.1 Component responsibilities

| Component | Responsibility in this Story |
|---|---|
| `@rdd-toolkit/schemas` | **The project data contract**, as pure functions with no filesystem access. It covers the project manifest format (parse, validate, serialize), the manifest path and the required project directories. Later Stories reuse it: validation (006) and updates (007). |
| `@rdd-toolkit/core` | **The whole initialization behavior:** examining an existing manifest, reading the verified methodology, planning and conflict classification, applying, interruption, and structured results (NFR-5). A single module performs every filesystem mutation, bound to the project root it is given. |
| `@rdd-toolkit/cli` | **Presentation only:** the `init` command definition, argument handling, the Toolkit version, formatting of results, and the signal wiring that lets init stop cleanly. The CLI writes nothing itself (AC-018). |

Dependency changes: `schemas` → `methodology` (new; it reuses `isValidLogicalPath`, `isMethodologyVersion`, `RESOURCE_KINDS`). Core → `schemas` already exists. There is no cycle, and no new external dependency.

### 1.2 Project data contract (`packages/schemas/src/project.ts`)

Exports:
- `PROJECT_MANIFEST_PATH = ".rdd/manifest.json"`.
- `PROJECT_DIRECTORIES = ["knowledge", "knowledge/fundamental", "knowledge/ongoing", ".rdd"]`. This is the Toolkit-defined structural contract from OQ-4, defined once for init now and validation later.
- `PROJECT_MANIFEST_FORMAT_VERSION = 1`.
- `parseProjectManifest(text)`, which throws `ProjectManifestFormatError` with a one-line reason.
- `serializeProjectManifest(manifest)`.
- `isToolkitVersion(value)`.
- `isIntegrationId(value)`.
- The types `ProjectManifest`, `ProjectResource`, `ProjectIntegration`.

**Manifest schema, format version 1** (FR-006):

```json
{
  "formatVersion": 1,
  "methodologyVersion": "1.0.0",
  "toolkitVersion": "0.0.0",
  "integrations": [],
  "resources": [
    { "path": "AGENTS.md", "kind": "template", "size": 1234, "sha256": "<64 lowercase hex>" }
  ]
}
```

| Field | Rule |
|---|---|
| `formatVersion` | Integer. `1` is supported. A larger integer is refused as `unsupported format version <n>`. Any other value (0, negative, non-integer, string) is a wrong type or value. |
| `methodologyVersion` | `isMethodologyVersion` (strict `MAJOR.MINOR.PATCH`, as in Story 002). |
| `toolkitVersion` | Semantic version as npm writes it: `MAJOR.MINOR.PATCH` with optional `-prerelease` and `+build` parts. It is recorded only (BR-6) and is never compared with the methodology version. |
| `resources` | The core-installed resources. Each entry has exactly `path`, `kind` (`governing`, `skill` or `template`), `size` (non-negative safe integer) and `sha256` (64 lowercase hex). `path` must satisfy `isValidLogicalPath`. Entries are strictly sorted by path in code-unit order. |
| `integrations` | The selected integrations (FR-006.4, FR-018). Each entry has exactly `id` (lowercase kebab-case, the CLI command-name pattern) and `resources` (the same entry form as above). Entries are strictly sorted by `id`. In this Story the list is always `[]`. |

Further rules:
- Exactly these keys at each level. An unknown field and a wrong type are each invalid, with a reason naming the field (for example `resources[2].size must be a non-negative integer`).
- Across `resources` and every integration's resources, no two paths may be equal or differ only by letter case.
- No path may equal `.rdd/manifest.json` or lie inside `.rdd/`, because `.rdd/` is reserved for the Toolkit.
- Serialization uses fixed key order, two-space indentation, a final LF and no other whitespace variation (FR-007).
- Parsing accepts any valid JSON layout, so a reformatted manifest is still valid. It refuses everything else.
- Core resource entries stay in their own array, so adding integrations later never changes the meaning or position of existing entries (FR-018.3, AC-015).

There are no timestamps, paths outside the project, user, host or environment data, or random values (FR-007). Sizes and checksums describe the installed bytes.

### 1.3 Core public interface (`packages/core/src/initialization/`)

New runtime exports from `@rdd-toolkit/core`:
- `initializeProject`.
- `PROJECT_MANIFEST_PATH` and `PROJECT_DIRECTORIES`, re-exported from schemas so that the CLI imports only Core.
- Types: `InitializationRequest`, `InitializationResult`, `InitializationPlanEntry`, `InitializationConflict`, `InitializationIntegration`.

None of these names contains "methodolog", so the existing guard that the exported methodology API is exactly three read functions stays valid unchanged.

```ts
interface InitializationRequest {
  root: string;                    // canonical absolute project root (from resolveWorkingDirectory)
  toolkitVersion: string;          // supplied by the caller; Core reads no package.json
  dryRun?: boolean;
  integrations?: readonly InitializationIntegration[];   // FR-018; the CLI passes none
  signal?: AbortSignal;            // cooperative interruption (§1.6)
  methodology?: MethodologyLocation; // default: the bundled copy; tests use fixtures (AC-010)
}

interface InitializationIntegration {
  id: string;
  directories: readonly string[];
  files: readonly { path: string; kind: ResourceKind; content: Uint8Array }[];
}

type InitializationResult =
  | { status: "already-initialized"; root: string; methodologyVersion: string }
  | { status: "previewed"; root: string; methodologyVersion: string; plan: readonly InitializationPlanEntry[] }
  | { status: "refused"; root: string; plan: readonly InitializationPlanEntry[] }
  | { status: "initialized"; root: string; methodologyVersion: string; created: readonly string[]; unchanged: readonly string[];
      leftovers: readonly Leftover[] }   // temporary files that could not be removed safely (§1.5.2); usually empty
  | { status: "failed"; root: string; failure: { path: string; reason: string }; created: readonly string[]; leftovers: readonly Leftover[] }
  | { status: "interrupted"; root: string; created: readonly string[]; leftovers: readonly Leftover[] };

interface Leftover { path: string; reason: string }   // project-relative temporary file path and why it was not removed

interface InitializationPlanEntry {
  path: string;                      // project-relative, "/" separators
  type: "directory" | "file";
  action: "create" | "unchanged" | "conflict";
  conflict?: InitializationConflict; // present only when action is "conflict"
  integration?: string;              // the contributing integration's id
}

interface InitializationConflict {
  reason: "different-content" | "symbolic-link" | "wrong-type" | "case-variant" | "cannot-examine";
  detail?: string;   // the existing name for case-variant; the error code for cannot-examine
}
```

`previewed` carries conflicts in its plan when the real run would be refused. The CLI derives the refusal from that plan (FR-011).

`failed` and `interrupted` occur only **before** the commit point (§1.5.3), so they always mean "this run published no manifest". Once the manifest is published, the result is always `initialized`.

Two situations stop before planning and are thrown as `RddFailure("operational", …)`, following the existing Core convention:
- an invalid existing manifest (FR-012.3)
- an unusable bundled methodology (FR-013)

A malformed request is a programming error and throws a plain `Error`, which the CLI reports as an unexpected internal error. Examples:
- a relative root
- an invalid `toolkitVersion`
- an invalid or duplicate integration id, path or kind
- an integration path that collides with another planned path, lies in `.rdd/`, or has an ancestor that is not planned

There is one entry point. Every call plans afresh from the filesystem, so a preview can never be applied as a stale plan (FR-011, "the real run plans again").

**Module layout:**

| File | Role | Filesystem access |
|---|---|---|
| `index.ts` | `initializeProject`: binds the Node file system port and calls the engine | none directly |
| `engine.ts` | The ordered procedure in §1.4 and §1.5 | only through the port |
| `plan.ts` | Planned entries, classification and the case-variant rule | only through the port |
| `project-file-system.ts` | **The single writing module (§1.7):** a port bound to one project root | the only initialization file that imports `node:fs` |
| `types.ts` | Public types | none |

The engine and planner import no `node:fs`, so every project access passes through the port. Tests wrap the port to inject faults, collisions, parent swaps and pauses, and to record every access (AC-016 evidence).

### 1.4 Procedure

1. **Validate the request** (programming errors, as listed in §1.3).
2. **Examine the existing manifest (FR-012),** without following any link:
   - Determine whether `.rdd` exists under exactly that name in the root listing, and whether `manifest.json` exists under exactly that name in the `.rdd` listing (§1.4.1).
   - If `.rdd` is absent, a symbolic link, not a directory or only a case variant (for example `.RDD`), there is no manifest to examine. Nothing is followed, and planning classifies `.rdd/` (step 4).
   - If the `.rdd` listing has no entry named exactly `manifest.json`, there is no manifest (FR-012.2), and init plans. A case-only variant such as `.rdd/Manifest.json` is **not** a manifest: it is never opened or read, even when its content would be a valid manifest. Planning classifies the manifest path as a `case-variant` conflict (§1.4.1, rules 2 and 3), so a real run and a dry run refuse.
   - If `.rdd/manifest.json` is a symbolic link or not a regular file, cannot be opened or read, or is larger than 1 MiB, refuse: `existing project manifest ".rdd/manifest.json" is invalid: <reason>; nothing was changed`.
   - Otherwise read it (with `O_NOFOLLOW`) and parse it. If it is invalid, refuse with the parser's reason.
   - If it is valid, return `already-initialized` with the recorded `methodologyVersion`. Nothing else is read, compared or written. The bundled methodology is not consulted.
3. **Read the bundled methodology (FR-013),** before any write:
   - Read `getMethodologyVersion`, then `listMethodologyResources`, then `readMethodologyResource` for every resource whose kind is `governing` or `template`. The installed kinds are one constant, `INSTALLED_RESOURCE_KINDS`, in `plan.ts`; no file name appears in application code (FR-004).
   - An operational failure from these calls is rethrown as `RddFailure("operational", "the bundled methodology cannot be used: <Core's message>")`. Core's messages already contain no absolute paths.
   - A usage failure (an unlisted path) cannot occur for listed paths and is treated as internal.
4. **Build the planned entries and classify them** (§1.4.1). Planned entries:
   - the directories in `PROJECT_DIRECTORIES`
   - the integrations' directories
   - one file per installed resource and per integration file, with its bytes
   - `.rdd/manifest.json`, whose bytes are computed now from the planned resources: path, kind, size and SHA-256 of the planned bytes, together with the two versions and the integrations
   Every ancestor of a planned path is either the root or itself a planned directory; this is validated. Entries are sorted by path in code-unit order, so parents precede children.
5. **Stop on interruption:** if `signal` is aborted, return `interrupted` with `created: []`.
6. **Dry run:** return `previewed`. Nothing has been written, and no temporary file has been created (FR-011).

   **What a successful dry run means:** the plan was built and no entry is a conflict, for the state at that moment. A dry run performs no write and does not test write permission, free space, hard-link support or any other condition of applying. The real run plans again, and its writes can still fail (§1.5, FR-015) or meet a collision (§7, situation 3). A read-only root is the concrete example: the dry run exits 0 with every entry `create`, and the real run exits 1 with `permission denied` (tested, §6.3).
7. **Conflicts:** if any entry is a conflict, return `refused` (FR-009). Nothing is written.
8. **Apply** (§1.5).

#### 1.4.1 Classification (FR-003, FR-008)

**Listings:** the root is listed, and every **existing** planned directory that has planned children is listed. For this Story that is exactly the root, `knowledge/` and `.rdd/`, and each is listed only when it exists (FR-008, FR-019.4, NFR-3). `knowledge/fundamental/` and `knowledge/ongoing/` have no planned children and are never listed. Each listing is a single non-recursive `readdir` of names only, so no entry is opened.

**Each planned path P** is classified in path order:
1. **Beneath a conflict:** if an ancestor of P is a conflict, P is omitted from the plan, so a conflict at a directory is reported once (FR-009).
2. **Case variant:** if a listed name in P's parent differs from P's last segment and matches it case-insensitively, P is a conflict of reason `case-variant`, with the existing name as detail. The comparison uses `toLowerCase()` on both, in a locale-independent way. This catches variants on case-sensitive volumes, where the planned name may also be absent.
3. **Exact name absent:** `lstat(P)` without following links. If it succeeds although the exact name is not in the listing, the filesystem matched a variant (a case-insensitive volume), so P is a conflict of reason `case-variant`. If it fails with `ENOENT`, P is `create`. Any other error is a conflict of reason `cannot-examine`, with the error code as detail.
4. **Symbolic link:** a link at P, whatever it points to, is a conflict of reason `symbolic-link`.
5. **Planned directory:** a real directory is `unchanged`. Anything else is a conflict of reason `wrong-type`. A planned directory whose listing fails is a conflict of reason `cannot-examine`.
6. **Planned file:**
   - A directory or other non-regular entry is a conflict of reason `wrong-type`.
   - A regular file is opened with `O_RDONLY | O_NOFOLLOW`, and at most `planned size + 1` bytes are read. Equal bytes are `unchanged`; different bytes, including an empty file, are a conflict of reason `different-content`. An open or read failure is a conflict of reason `cannot-examine`.
   - The read is attempted even when the sizes differ, so an unreadable file is always classified as `cannot-examine` (AC-006).
7. **The manifest entry** goes through rules 1 to 6 like every other file. A manifest named exactly `manifest.json` never reaches planning, because step 2 either returned `already-initialized` or refused. In planning, the manifest path can therefore only be one of the following:
   - `create`
   - a `case-variant` conflict (for example `.rdd/Manifest.json`, detected by rule 2 on a case-sensitive volume and by rule 3 on a case-insensitive one)
   - omitted beneath a conflict at `.rdd/`
   - a `cannot-examine` conflict

FR-008.4 (an ancestor that is a link or not a directory) is covered by rule 5 applied to the planned ancestor, followed by rule 1. Unrelated entries are never opened or examined. Their names appear only in the three listings, and only for comparison. `.git`, `.gitignore` and the contents of existing directories are therefore never read (FR-019.3).

**Symbolic link at `.rdd` (approved by the Product Owner, 2026-12-06):** init never follows `.rdd` (FR-014.1).
- When `.rdd` itself is a link, init reports a planning conflict at `.rdd/`, reason `symbolic-link` (AC-006).
- The FR-012.3 refusal ("reached through a symbolic link") applies when `.rdd/manifest.json` itself is a link (AC-009).
FR-012.3 is clarified accordingly (spec §12, C-3).

### 1.5 Applying the plan (FR-010, FR-014, FR-015)

**Order:**
1. `create` directories, in path order (parents first).
2. `create` resource files, in path order.
3. The manifest, last (FR-014.4).

`unchanged` entries are never opened for writing (BR-1). The abort signal is checked before every step until the commit point (§1.5.3), and an aborted run returns `interrupted`.

#### 1.5.1 Parent check before every mutation (FR-014.1)

`checkParents(path)` runs `lstat` on the root and on every ancestor component of `path`, from the root down to its parent. Each must be a real directory and not a link. Otherwise the run fails at that entry, with reason `a parent directory changed after planning`.

It runs immediately before **every** mutating operation:

| Operation | Paths checked |
|---|---|
| Creating a directory | the directory's ancestors |
| Creating a temporary file | the root and `.rdd` |
| Publishing a file | the target's ancestors and the temporary file's (`.rdd`) |
| Removing a temporary file | the root and `.rdd` |

Within the approved threat model (§7), this narrows the window of situation 4 but cannot close it.

**Directory:** non-recursive `mkdir`.
- On success, the directory is created.
- On `EEXIST`, `lstat` it. A real directory is accepted as existing and reported as unchanged, never as created. Anything else fails with reason `an entry appeared at this path after planning` (FR-014.2, AC-020).

#### 1.5.2 Temporary files: ownership, publication and cleanup

Each file is published in four steps through the port (§1.7). The port is created once per `initializeProject` call. It keeps an in-memory registry of the temporary files **it** created, each as an ownership record `{ path, device, inode }` taken with `fstat` on the open handle. Ownership is therefore per invocation, not per naming pattern.

1. **Create:**
   - Run `checkParents(".rdd/…")`.
   - Open `.rdd/init-<16 random hex>.tmp` with `O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW` and the default mode (0o666, reduced by the umask). Creation is exclusive, so an existing name is never reused or truncated, whoever made it. An `EEXIST` here fails the run at that path.
   - Write all the bytes, record the device and inode, and close.
2. **Abort check** (only before the commit point).
3. **Publish:**
   - Run `checkParents` for the target and for the temporary file.
   - `lstat` the temporary file. It must still be a regular file with the recorded device and inode. Otherwise fail with `the temporary file changed after it was written`; the changed file is not published.
   - `link(temporary, target)`. A hard link is created atomically and fails with `EEXIST` if the target exists, whoever created it. A complete file therefore appears under its final name or nothing does, and nothing is ever replaced (FR-014.2, FR-014.3).
4. **Clean up** (in a `finally` block on every path the engine controls):
   - Removal goes only through the ownership record. The port refuses a record it did not create in this invocation, and accepts no plain path.
   - Run `checkParents(".rdd/…")`.
   - `lstat` the temporary file. It must still have the recorded device and inode.
   - Then `unlink`.

**Cleanup outcomes:**
- Removed: the record is dropped.
- Already absent (`ENOENT`): the record is dropped, and nothing of this run remains.
- The parent check fails, the name now holds a different file, or `unlink` fails: the file is **not removed**. It is reported as a leftover `{ path, reason }`. Init never deletes a file it cannot confirm as its own.

Files that merely match the naming pattern are never removed, whether they come from an earlier killed run or from a concurrent run. Temporary files live only in `.rdd/`. A file left by an uncatchable kill is therefore confined there, is never deleted by init (§7, situation 1), and never affects later runs, because the `.rdd/` listing is compared only with planned names.

#### 1.5.3 Commit point (FR-014.4, FR-015, FR-017)

The manifest is published with the same four steps. **The commit point is the successful `link` of the manifest's temporary file to `.rdd/manifest.json`.** Before it, this run has not initialized the project. From it on, the project is initialized by this run.

| Moment | Interruption | Failure | Result |
|---|---|---|---|
| Before the commit point: any directory, any resource, the manifest's temporary write and its pre-publication checks | Observed at the next check. The run stops and cleans up its own temporary file. | The run stops at the failing step. A resource's temporary file that cannot be cleaned up is also a failure, because further writes stop on an abnormal filesystem condition; the published resource is listed as created and the temporary file as a leftover. | `interrupted` or `failed`: this run published no manifest |
| The manifest `link` itself fails | — | `EEXIST` (another process published a manifest) or another error | `failed`: this run wrote no manifest. Any manifest another process published is left untouched and is not claimed. |
| After the commit point | Ignored. The engine no longer checks the signal; it finishes cleanup and returns. | Failure to remove the manifest's temporary file is not a run failure. | `initialized`, with any leftover reported |

So `failed` and `interrupted` never coexist with a manifest published by this run, and no report issued after the commit point says that no manifest was written. The CLI's exit outcome follows the result (§1.6): an interruption after the commit point exits 0, with a truthful success report.

There is no fsync: durability across an operating-system crash is outside the guarantee (§7, situation 1). A link that reports failure after actually succeeding, which some network filesystems can do, is outside scope.

#### 1.5.4 Preserved directories and modification times (FR-010, AC-007)

Creating an entry inside a directory necessarily updates that directory's modification and status-change times. No portable operation avoids this, and resetting the times afterwards would itself be a metadata write on user content, so init does not do it. Therefore:
- **An `unchanged` file** is never opened for writing. Its content, mode and modification time stay exactly as they were.
- **An `unchanged` directory that receives new entries is *preserved*.** This covers `knowledge/` and `.rdd/`, and also the project root, which is not a planned entry. Preserved means:
  - it is the same directory (same device, inode and mode)
  - it is never recreated, renamed or changed in mode
  - its pre-existing entries keep their content and metadata
  - the only names added inside it are planned entries (no temporary file remains, except a reported leftover)
  - its own modification and status-change times are **not** guaranteed
- **Every directory that receives no new entry keeps its full metadata, including its modification time.** This covers unrelated directories, `.git/` and user subdirectories inside `knowledge/`, and every directory in a refused, previewed or already-initialized run.

Tests use two assertions accordingly (§6.1): *unchanged* and *preserved*.

**Failure reasons (FR-015).** The first failing step ends the run with `failed`, carrying:
- the failing project-relative path
- a reason mapped from the error code:
  - `permission denied (EACCES)`
  - `no space left on device (ENOSPC)`
  - `disk quota exceeded (EDQUOT)`
  - `read-only file system (EROFS)`
  - `name too long (ENAMETOOLONG)`
  - `an entry appeared at this path after planning (EEXIST)`
  - any other code: `cannot be created (<code>)`
- the check failures above: `a parent directory changed after planning`, `the temporary file changed after it was written`
- `created`: the entries this run created, sorted
- `leftovers`

Nothing is deleted or rolled back, except the run's own temporary files that pass the ownership checks.

**Success:** `initialized`, with `created` and `unchanged` (sorted), the methodology version and `leftovers` (normally empty).

### 1.6 CLI (`apps/cli`)

**`src/commands/init.ts`:** `createInitCommand(dependencies?)` returns the `init` definition. `builtInCommands = [createInitCommand()]`.

| Field | Value |
|---|---|
| `name` | `init` |
| `summary` | `Initialize an RDD project in the working directory` |
| `options` | `--dry-run` (boolean): `Show the plan and any conflicts, then exit without changing anything` |
| `arguments` | none |
| `handlesInterruption` | `true` (see below) |
| `description` | The text in §4, built with Core's `PROJECT_DIRECTORIES` and `PROJECT_MANIFEST_PATH`, so the CLI contains no `.rdd` or `manifest.json` literal. The existing CLI guard rules stay as they are. |

**Dependencies** (defaults in parentheses; tests and the test-only fixture CLI supply their own):
- `initialize` (`initializeProject`). Tests use it to pass a fixture methodology location (AC-010) or an engine with an instrumented port. The CLI never names a location.
- `getToolkitVersion` (`readToolkitVersion` from `src/version.ts`).

**Handler:**
1. Obtain the Toolkit version. A failure becomes `RddFailure("operational", "the Toolkit version cannot be determined")`, with no path. This keeps Q-001's defect out of `init`. Changing `--version` is out of scope and stays with Q-001.
2. Call `initialize({ root: context.cwd, toolkitVersion, dryRun, signal: context.signal })`.
3. Format the result with pure functions in `src/commands/init-output.ts` (exact texts in §4):
   - Results go to stdout.
   - `initialized` prints the success report. Each leftover is printed to stderr as an `rdd: warning:` line. The exit code stays 0, because the project is initialized (commit point, §1.5.3).
   - `refused` and `failed` are thrown as `RddFailure("operational", <multi-line message>)`. The existing outcome mapping prints it as `rdd: error: …` with exit 1.
   - `interrupted` is thrown as the new CLI outcome `CommandInterrupted(<multi-line message>)`. `run()` prints it as `rdd: error: …` and returns exit code 130 (below).
   - A `previewed` plan with conflicts prints the plan to stdout, then throws the same refusal, so stderr carries the refusal and the exit code is 1.

**`src/version.ts`:** `readToolkitVersion()` reads the CLI package's own `package.json`, located from the module itself. `main.ts` and init both use it, so there is one location.

**Command help (AC-001):** `renderCommandHelp` gains a final `Exit codes:` section (the existing table). This is a generic, additive layout change for all command help.

**Cooperative interruption (FR-014.3, FR-015, AC-011):**
- `CommandContext` gains `signal: AbortSignal`. `run()` always supplies one; it never aborts unless the host aborts it.
- `CommandDefinition` gains optional `handlesInterruption?: boolean`.
- `RunDependencies` gains an optional interruption hook: a signal, plus a callback that `run()` calls just before invoking a handler that handles interruption.
- `CommandInterrupted` (new, in `command.ts`) is the outcome a handler throws when it **stopped because of the interruption**. `run()` maps it to stderr `rdd: error: <message>` and `EXIT_CODES.interrupted` (130).
- `runMain` behavior:
  - **Command without `handlesInterruption`** (every existing fixture command): unchanged. SIGINT exits 130 immediately. SIGTERM keeps Node's default.
  - **Command with `handlesInterruption`** (`init`): while it runs, SIGINT and SIGTERM abort the signal instead of exiting. The command decides what happened and reports it truthfully.
  - **The exit outcome follows what the command reports:**
    - If the command stopped because of the interruption (`CommandInterrupted`, exit 130): the outcome is 130 for SIGINT. For SIGTERM, `runMain` re-raises SIGTERM after stderr has drained (macOS pipes are asynchronous), so the process still ends "terminated by SIGTERM" as before.
    - If the command completed (for init: the commit point was passed) or failed for another reason: its own exit code stands (0 or 1), even though a signal arrived. For SIGTERM in that case, the process exits with that code rather than being re-raised.
  - A second signal while the command is finishing ends the process immediately (130, or SIGTERM termination), as before. A process ended this way reports nothing (spec FR-015: "a run that cannot report reports nothing").

**Not added:** an agent option (`rdd init --agent x` remains an unknown-option usage error, AC-015), prompts, standard-input reading, or a force mode.

### 1.7 The single writing module and the narrowed Core guard

`project-file-system.ts` exports `createProjectFileSystem(root)`, which returns a port bound to `root`. It accepts **project-relative** paths only: each segment must match the logical-path segment rule, and `.`, `..`, absolute paths and empty segments are rejected. It joins them to the root, so every path it touches is inside the root by construction. This holds within §7, situation 4.

| Port operation | Implementation |
|---|---|
| `inspect(path)` | `lstat` |
| `listNames(path)` | `readdir`, names only, non-recursive |
| `readPrefix(path, maxBytes)` | open with `O_RDONLY \| O_NOFOLLOW`, bounded read |
| `makeDirectory(path)` | `mkdir`, never recursive |
| `writeTemporary(bytes)` | in `.rdd/`, with `O_WRONLY \| O_CREAT \| O_EXCL \| O_NOFOLLOW`. Returns an ownership record `{ path, device, inode }` from `fstat` and adds it to the port's registry. |
| `verifyTemporary(record)` | `lstat`: still a regular file with the recorded device and inode |
| `publish(record, target)` | `link`. Accepts only a record from this port's registry. |
| `removeTemporary(record)` | `unlink`. Accepts only a record from this port's registry, never a plain path, and refuses any path not of the form `.rdd/init-<hex>.tmp`. The engine calls it only after `checkParents` and `verifyTemporary` (§1.5.2). |

The registry lives in the port instance. `initializeProject` creates a new port for each call, so a record from another invocation, a concurrent run or an earlier killed run is never in it.

**Narrowed guard rule** (approved 2026-12-06; `packages/core/test/boundary.test.ts`):
1. Every Core source except `src/initialization/project-file-system.ts` keeps the existing prohibition on all mutating filesystem APIs, word for word.
2. `project-file-system.ts` may use only `mkdir`, `open`, `link` and `unlink`. It must not use any of the following:
   - `writeFile`, `appendFile`
   - `rename`, `rm`, `rmdir`
   - `copyFile`, `cp`
   - `symlink`, `truncate`, `ftruncate`
   - `chmod`, `chown`, `utimes`
   - `createWriteStream`
   - `O_TRUNC`, `O_APPEND`
   - `recursive`
3. Every `O_CREAT` in it is accompanied by `O_EXCL`.
4. No other file under `src/initialization/` imports `node:fs` or `node:fs/promises`. Core sources other than `methodology.ts`, `working-directory.ts` and that module import no `node:fs` at all.
5. Containment, registry-only removal and the refusal of non-temporary `unlink` are additionally proven dynamically (§6.3, `project-file-system.test.ts`).

All other existing Core guard rules are unchanged: no terminal output, process termination, argument parsing, network, child-process or version-control code, and no `.git` literal. `src/initialization/` also uses no `process.env`, `process.stdin` or `Date`.

**CLI guard** (`apps/cli/test/boundary.test.ts`):
- The read-only rules are unchanged: no writes, no `.rdd` literal, no `manifest.json` mention, Core imported only through `@rdd-toolkit/core`.
- Two necessary changes:
  - `ships no commands in this Story` becomes `ships exactly the init command`. The Story's purpose (FR-001) supersedes Story 001's empty-command assertion.
  - A new `process.stdin` prohibition (AC-013). This tightens the guard; it does not weaken it.

## 2. Database & Persistence Changes

There is no database. The new persisted artifact is the user project's `.rdd/manifest.json` (§1.2). Nothing is written to the repository, the home directory or global locations.

## 3. API & Backend Changes

There is no network API. The library interfaces are listed in §1.2, §1.3 and §1.6.

## 4. User Interface Changes (terminal)

All text is plain, with no ANSI and no prompts. Directories are shown with a trailing `/`. Paths are project-relative with `/` separators and sorted in code-unit order. `<root>` is the canonical project root, printed raw, exactly as resolved and only here (FR-016). Paths inside `rdd: error:` messages are JSON-quoted only where a single value is embedded in a sentence, following the Story 001 convention. List lines show paths bare.

**`rdd init --help`** (exit 0):
```
Usage: rdd init [options]

Initialize an RDD project in the working directory.
Installs the bundled methodology's governing documents and templates,
creates knowledge/, knowledge/fundamental/, knowledge/ongoing/ and .rdd/,
and records what was installed in .rdd/manifest.json.
Existing files are never overwritten: if anything conflicts, nothing is changed.
A project that is already initialized is left unchanged.

Options:
  --dry-run  Show the plan and any conflicts, then exit without changing anything

Global options:
  -h, --help    Show help and exit
  --version     Show the Toolkit version and exit
  --cwd <path>  Directory to operate on (default: current directory)

Exit codes:
  0    Success
  1    Operational failure or unexpected internal error
  2    Usage error
  130  Interrupted (SIGINT)
```
Global help lists `init  Initialize an RDD project in the working directory` under `Commands:`.

**Initialized** (stdout, exit 0). An empty section is omitted:
```
Project root: <root>
Created:
  .rdd/
  .rdd/manifest.json
  <resource paths>
  knowledge/
  knowledge/fundamental/
  knowledge/ongoing/
Unchanged:
  <paths>
Initialized with methodology 1.0.0: 9 created, 0 unchanged.
```

**Already initialized** (stdout, exit 0):
```
Project root: <root>
Already initialized with methodology <recorded version>. Nothing was changed: rdd init does not update or verify an initialized project.
```

**Preview** (stdout; exit 0, or 1 with the refusal on stderr):
```
Project root: <root>
Plan:
  create     .rdd/
  create     .rdd/manifest.json
  conflict   AGENTS.md: a file with different content exists
  unchanged  knowledge/
  …
Dry run: no changes were made (7 to create, 1 unchanged, 1 conflict).
```
The dry-run line reports the plan only. It does not say or imply that the real run will succeed, because writes are not attempted (§1.4, step 6). `product/cli.md` will state the same at reconciliation.

**Refusal** (stderr, exit 1; identical for a real run and a preview):
```
rdd: error: initialization refused because of 2 conflicts; nothing was changed
  AGENTS.md: a file with different content exists
  knowledge/: an entry differing only by letter case exists: "Knowledge"
```

Conflict reason texts:

| Reason | Text |
|---|---|
| `different-content` | `a file with different content exists` |
| `symbolic-link` | `a symbolic link exists` |
| `wrong-type` (file planned) | `a directory or other non-file exists where a file is planned` |
| `wrong-type` (directory planned) | `a file or other non-directory exists where a directory is planned` |
| `case-variant` | `an entry differing only by letter case exists: "<name>"` |
| `cannot-examine` | `cannot be examined (<code>)` |

**Failure while applying** (stderr, exit 1):
```
rdd: error: cannot create "AGENTS.md": permission denied (EACCES)
Created before the failure:
  .rdd/
  knowledge/
No manifest was written by this run. Run "rdd init" again after resolving the cause.
```
When nothing was created, the second line reads `Nothing was created.` and no list follows.

When `leftovers` is not empty, a further block follows the created list:
```
Temporary files that could not be removed:
  .rdd/init-<hex>.tmp: <reason>
```
Leftover reasons: `a parent directory changed after planning`, `the file at this path is no longer the one this run created`, `cannot be removed (<code>)`. The temporary name is random, so this rare block is the only output that differs between runs on an identical state. NFR-2 is otherwise unaffected.

"This run" is deliberate. In a concurrent run (§7, situation 2), another process may have published a manifest, and the report makes no claim about it.

**Interrupted before the commit point** (stderr; exit 130 for SIGINT, termination by SIGTERM for SIGTERM): `rdd: error: initialization was interrupted`, then the same created-list form, any leftover block, then `No manifest was written by this run. Run "rdd init" again to complete the initialization.`

**Interrupted after the commit point:** there is no interruption message. The normal success report is printed to stdout and the exit code is 0 (§1.5.3, §1.6).

**Initialized with a leftover temporary file** (exit 0): the normal success report on stdout. For each leftover, stderr gets:
`rdd: warning: the temporary file ".rdd/init-<hex>.tmp" could not be removed: <reason>; it is not part of the project`
This `rdd: warning:` form is new. It is used only here.

**Other operational failures** (stderr, exit 1, single line, no absolute path):
- `existing project manifest ".rdd/manifest.json" is invalid: <reason>; nothing was changed`
- `the bundled methodology cannot be used: <Core's message>`
- `the Toolkit version cannot be determined`

**Usage errors and working-directory failures:** the Story 001 messages, unchanged.

## 5. Cross-Cutting Requirements

| Obligation (`AGENTS.md` §6) | How it is met |
|---|---|
| Local-first | No network or child process in Core or the CLI (guards). All inputs are bundled (AC-013, AC-019). |
| Version control independence | `.git` and `.gitignore` are never read or written. They appear only as names in the root listing. Guards forbid `.git` literals and VCS modules (AC-013). |
| Methodology authority | Init copies bytes and records them. It interprets nothing and registers no version or Story (BR-5). |
| Filesystem truth | The plan comes from the actual state. Init refuses rather than repairs. The manifest records only what was created or verified (BR-7). Nothing is fabricated: there are no placeholder files. |
| Knowledge integrity | Additive only. Exclusive creation. No overwrite, rename, delete or rollback (BR-1, FR-014.2). |
| Independent versioning | Two separate manifest fields. The Toolkit version comes from the CLI package and the methodology version from Core (BR-6). |
| Agent independence | No agent detection or option. A test-only integration exercises the extension point (FR-018). |
| Shared Core | All behavior lives in Core and returns structured results. The CLI formats only (NFR-5, guards). |
| Project isolation | The root-bound port, parent re-checks, and containment tests (AC-012). |
| Sandbox isolation | Not applicable; no Sandbox dependency. |
| Distribution integrity | Init uses only Core's verified reads (FR-013). The installed-package test covers it (AC-019). |
| Open source and MIT | No new dependency. |

**Affected data:**
- The user project's resource files, the four directories and `.rdd/manifest.json`. These hold methodology text plus checksums, versions and project-relative paths. They contain no personal data and no credentials.
- No project-defined data classification exists; none applies.
- Terminal output prints the canonical root once (FR-016).

**Registries and operations:** none affected. Q-001 is unchanged; init avoids the same defect locally.

**Product Methodology:** none.

**Show-Runners:** none.

**Fundamental updates at `/reconcile`** (not now):
- `product/cli.md`: the `init` command, its output contract, `Exit codes:` in command help, `CommandContext.signal` and `handlesInterruption`, the SIGTERM behavior for interruption-handling commands, and the side-effect statements ("except `rdd init`").
- `methodology/distributed-methodology.md`: removes the limitation "no command installs the resources".
- `technical/workspace-architecture.md`: Core and schemas contents, the `schemas → methodology` dependency, and exports.
- `testing/test-infrastructure.md`.
- The Fundamental index: the project manifest and data contracts become established.
- Likely a new file for the project initialization and manifest contract. `/reconcile` decides.

## 6. Test Scenarios & Verification

### 6.1 Test Pyramid classification

**User-Facing Feature / Multi-Step Flow.** Recommended, and different from Stories 001 and 002, which were classified as Backend Utility. `rdd init` is the first product command a user runs, and it is a multi-step workflow:
- preview, then apply
- refusal, then the user resolves the conflict, then a rerun
- interruption, then a rerun
- already initialized

The "interface" is the terminal. There are no UI components, so the component-test layer does not apply.

Required layers:
- typecheck and lint
- unit tests (schemas, output formatting)
- integration tests: Core in-process against temporary directories with port instrumentation, and CLI in-process through `run()`
- child-process tests of the built `rdd`
- guards
- the installed-package test
- **5 end-to-end scenarios**: 2 Happy Path, 1 Edge Case, 1 Offline/Cross-Cutting (persistence is touched), 1 Guard

All tests use OS temporary directories with an isolated `HOME`, and none uses the real repository or a real project (NFR-7). They are discovered by Vitest, run only through `npm test`, and recorded in `TEST-STATUS.md`.

**Two state assertions** (§1.5.4):
- **Unchanged:** a recursive snapshot of names, types, contents, link targets, modes and modification times is identical before and after. It applies to the whole project in every outcome that writes nothing:
  - preview
  - refusal
  - invalid manifest
  - damaged distribution
  - already initialized
  - usage errors
  - a failure before any write
  It also applies, after any outcome, to every directory that receives no new entry, and to the sentinel, `HOME` and the calling directory.
- **Preserved:** for a directory that receives new entries (the root, `knowledge/`, `.rdd/`):
  - the same device, inode and mode
  - every pre-existing entry *unchanged* in the sense above (files keep content, mode and modification time; untouched subdirectories keep their full snapshot)
  - the only added names are planned entries, plus reported leftovers
  - the directory's own modification and status-change times are **not** compared

**Version-agnostic tests:** no permanent test names a methodology resource file or the resource count. Expected resources are derived from Core's `listMethodologyResources()`, filtered to `governing` and `template` (spec AC-003: "the set equals the governing and template entries of the distributed manifest"). Case variants are derived from those names. Test files avoid the root-computing patterns of the development-copy guard, including the identifier `projectRoot`. Fixture-based Core tests use synthetic resource sets. The concrete `1.0.0` four-file set is observed once, manually, in M-2.

### 6.2 Scenarios

#### SC-001: Preview, initialize, rerun on an empty folder [Happy Path]
- **Target Surface:** the built `rdd` executable (`apps/cli/bin/rdd.js`) in a child process. Isolated `HOME`, `--cwd` pointing at the target.
- **Precondition:** an empty temporary directory `T`; a sentinel directory beside it.
- **Steps:**
  1. Run `rdd --cwd T init --dry-run`.
  2. Run `rdd --cwd T init`.
  3. Run `rdd --cwd T init` again.
- **Expected Result:**
  - Step 1: exit 0. Stdout is the preview: `Project root: T`, then `create` for the four directories (`knowledge/` included), each derived resource and `.rdd/manifest.json`, then the dry-run line. Stderr is empty. A snapshot of `T` is unchanged, with no temporary files.
  - Step 2: exit 0. A recursive listing of `T` equals exactly the four directories, the derived resource files and `.rdd/manifest.json`. Each file is byte-identical to `readMethodologyResource`. The manifest parses with `parseProjectManifest`, has `integrations: []`, the methodology version equal to Core's, the Toolkit version equal to the CLI package's, and correct entries. Stdout lists the created entries in sorted order, parents first, then the total.
  - Step 3: exit 0, "Already initialized with methodology <version>", and a full snapshot of `T` (including the manifest's bytes and modification time) is unchanged.
  - The sentinel and `HOME` are unchanged.

#### SC-002: The installed package initializes offline [Happy Path]
- **Target Surface:** `rdd` installed offline from `npm pack` tarballs into an isolated prefix (the existing `install.test.ts` technique: isolated `HOME`, cache and npm configuration; inherited `npm_*` variables removed).
- **Precondition:** an installed prefix; two empty temporary directories `A` (initialized with the installed `rdd`) and `B` (initialized with the repository build).
- **Steps:**
  1. Run the installed `rdd --cwd A init`.
  2. Run the repository `bin/rdd.js --cwd B init`.
  3. Compare `A` and `B`.
- **Expected Result:** both exit 0. Relative paths, types and every file's bytes are identical, including `.rdd/manifest.json`. The global npm prefix's `lib/node_modules` and `bin` names are unchanged. The temporary directories are removed.

#### SC-003: An existing folder with user content [Edge Case]
- **Target Surface:** the built `rdd`, in a child process.
- **Precondition:** directory `T` contains:
  - unrelated files and a subdirectory
  - `.git/` with a file inside, and `.gitignore`
  - a real `knowledge/` holding a user file and a user subdirectory, but no `fundamental/` or `ongoing/`
  - the first derived resource, written byte-identical to the distributed one
  - `.rdd/` containing a `local.json`
- **Steps:**
  1. Snapshot `T`.
  2. Run `rdd --cwd T init`.
- **Expected Result:**
  - Exit 0.
  - Stdout lists, under `Created:`, `knowledge/fundamental/`, `knowledge/ongoing/`, the other derived resources and `.rdd/manifest.json`. Under `Unchanged:` it lists `.rdd/`, `knowledge/` and the identical resource.
  - The root, `knowledge/` and `.rdd/` are *preserved*. Their own modification times are not compared, because init necessarily adds entries to them.
  - Every other pre-existing entry is *unchanged*, including its modification time: unrelated files, the unrelated subdirectory, `.git/` and its file, `.gitignore`, the user file and user subdirectory in `knowledge/`, `.rdd/local.json`, and the identical resource.
  - No `init-*.tmp` file remains in `.rdd/`.
  - The manifest lists all derived resources, including the identical one, with correct checksums.

#### SC-004: Interrupted run, then recovery [Offline / Cross-Cutting]
- **Target Surface:** the test-only fixture CLI (`apps/cli/test/fixtures/test-cli.mjs`). It runs the shipped `runMain` and `createInitCommand`, with Core's engine and a port wrapper that pauses at an injected point and announces it on a handshake channel separate from stdout and stderr. It is not shipped.
- **Precondition:** an empty directory `T`. The pause is set after the temporary file for the second resource has been written and before it is linked, so `.rdd/` and one resource already exist.
- **Steps:**
  1. Start the fixture init on `T` and wait for the pause announcement.
  2. Send SIGINT.
  3. Wait for exit.
  4. Run the shipped `rdd --cwd T init`.
  5. Initialize a fresh empty directory `C` with the shipped `rdd` (the clean run).
- **Expected Result:**
  - Step 3: exit code 130. Stderr contains `initialization was interrupted` and lists exactly the entries created before the pause.
  - Stdout contains no `Created:` success report.
  - `T` holds no file named `init-*.tmp`, no partial file (every resource present is byte-identical) and no manifest.
  - Step 4: exit 0. The final tree of `T`, including the manifest's bytes, equals `C`'s.
  - The same procedure with SIGTERM ends with termination by SIGTERM (signal `SIGTERM`, no exit code) and the same state guarantees. It runs as a parameterized variant of this scenario.

#### SC-005: Conflict refusal, user resolution, rerun [Guard]
- **Target Surface:** the built `rdd`, in a child process.
- **Precondition:** directory `T` contains a file at the first derived resource path with different content, and a directory named `Knowledge` (a case-only variant of `knowledge`).
- **Steps:**
  1. Run `rdd --cwd T init --dry-run`.
  2. Run `rdd --cwd T init`.
  3. The user renames both entries to unrelated names.
  4. Run `rdd --cwd T init`.
- **Expected Result:**
  - Steps 1 and 2 each exit 1.
  - Stderr is the refusal, listing both conflicts sorted with their reasons. Entries beneath `knowledge/` are not listed separately. The step-1 stdout plan marks both entries `conflict`.
  - Both steps produce identical refusal text, and `T` is unchanged after each, with no new entries at all.
  - Step 4: exit 0. Initialization completes, and the renamed user files are untouched.

### 6.3 Verification matrix (lower layers)

| Test file | Covers | AC |
|---|---|---|
| `packages/schemas/test/project.test.ts` (new) | Valid round trip and canonical bytes. Serialization is deterministic, with a final LF. A reformatted valid manifest parses. Each invalid form, with its reason: malformed JSON; not an object; a missing or unknown field at each level; wrong types; format version 2 (unsupported), 0, 1.5 and `"1"`; invalid methodology or Toolkit version; invalid, unsorted, duplicate and case-duplicate paths, including across integrations; a path in `.rdd/`; bad kind, size or SHA; invalid, unsorted or duplicate integration ids. The constants equal the approved directory list and manifest path. | AC-004, AC-009 |
| `packages/schemas/test/boundary.test.ts` (new) | Guard: imports only `@rdd-toolkit/methodology`. No `node:fs`, `process`, `Date`, network, child-process or VCS code. Runtime dependencies are only `@rdd-toolkit/methodology`. | AC-018 |
| `packages/core/test/project-file-system.test.ts` (new) | The port against temporary directories: paths that are rejected (absolute, `..`, `.`, empty segment, backslash, NUL) and touch nothing; `mkdir` is never recursive (a missing parent fails); `EEXIST` behavior; temporary creation is exclusive and in `.rdd/` only; `publish` refuses an existing file, directory or link at the target and never changes it; `listNames` is non-recursive; `readPrefix` refuses a link and bounds the read. **Ownership:** `writeTemporary` never reuses an existing name (an `EEXIST` leaves the existing file unchanged); `publish` and `removeTemporary` refuse a plain path, a record from another port instance and a forged record with a matching name; a pre-existing `.rdd/init-<hex>.tmp` that this port did not create cannot be removed; `verifyTemporary` detects a temporary file replaced by another file with the same name. | AC-012, AC-018, AC-020 |
| `packages/core/test/initialization.test.ts` (new) | Engine, in-process, through `initializeProject` and through the engine with a recording port. Clean initialization: the tree, bytes and manifest fields and checksums. Two empty directories produce byte-identical manifests. Existing-directory variants (AC-007, including the three `knowledge/` variants and the order of `knowledge/` before its children). `knowledge/` and `.rdd/` are asserted *preserved* and the identical resource *unchanged* (§6.1), with no modification-time assertion on directories that received entries. Repeated runs: a valid manifest; a different recorded version; an edited or deleted resource; an interrupted state then convergence (AC-008). Every invalid-manifest case for both the real run and the dry run, plus a 1 MiB+ manifest (AC-009). Damaged fixture distributions (invalid manifest, missing resource, checksum mismatch): exit before any write, an unchanged target, and no fixture path in the message; a valid fixture initializes (AC-010). A dry run writes nothing, not even a temporary file. **Dry run versus writes:** on a read-only root (skipped as root), the dry run returns `previewed` with every entry `create`, and the real run returns `failed` with `permission denied (EACCES)` and nothing created. A successful preview therefore does not predict that writes will succeed (§1.4, step 6). Preview equals real-run classifications on identical copies of every AC-003, AC-006 and AC-007 state (AC-005). The test-only integration (one directory, one file): planned, previewed, conflict-checked, installed byte-exact, recorded under `integrations[0]`, with `resources` unchanged (AC-015). Integration validation errors are internal errors. | AC-003 to AC-010, AC-015 |
| `packages/core/test/initialization-conflicts.test.ts` (new) | Every AC-006 case, one case per derived resource path: different content and an empty file; links to an identical file, a different file, a missing target and an outside file; a directory at a resource path; files at `knowledge`, `.rdd` and `knowledge/fundamental`; links at `knowledge`, `knowledge/fundamental` and `.rdd` to an outside directory (nothing written there); case variants of a resource, `knowledge`, `.rdd` and `Fundamental` inside `knowledge/`. **Manifest-path case variants:** `.rdd/Manifest.json` holding a *valid* manifest's content is a `case-variant` conflict at `.rdd/manifest.json`. It is never classified `create` and never reported as already initialized, in both the real run and the dry run. The recording port shows the file is never opened. `.RDD/manifest.json` is a conflict at `.rdd/`, with nothing beneath it listed. An unreadable file (skipped as root). Several conflicts are listed sorted, and a directory conflict is reported once. Case variants on the host volume, and with a port wrapper that **simulates case-sensitive semantics**, give identical outcomes (AC-017). Each case leaves a snapshot unchanged. | AC-006, AC-017 |
| `packages/core/test/initialization-faults.test.ts` (new) | Port wrappers. **Write failure** injected at every mutating step in turn (each `mkdir`, each temporary write, each `link`, the manifest's temporary write and `link`), with `EACCES`, `ENOSPC` and `EEXIST`: `failed` names the path and the mapped reason; `created` equals exactly what exists; this run published no manifest; no temporary file or partial file remains; a rerun converges to the clean-run state (AC-011). A read-only root (skipped as root): nothing created. **Abort** at every step, through an `AbortController`: `interrupted`, no temporary file, no manifest, convergence. **Collisions** after planning (AC-020): a file at a resource path, a file at a directory path, a directory at a resource path, and an identical-content file each fail and stay unmodified; a real directory appearing at `knowledge/` is accepted and reported as unchanged. **Parent swap** between planning and the re-check (AC-012): `knowledge/` replaced by a link to an outside sentinel is refused, and the sentinel is unchanged. **In-process concurrency:** 200 iterations of two overlapping runs give no partial or corrupt file, at most one manifest, a valid manifest listing only present, matching resources, each run `initialized` or `failed` with a path, and no run reporting an entry it did not create; then convergence. | AC-011, AC-012, AC-020 |
| `packages/core/test/initialization-commit.test.ts` (new) | **Commit point** (§1.5.3), through port wrappers:<br>- Abort just before the manifest `link` (after its temporary file is written): `interrupted`, no manifest, temporary file removed, rerun converges.<br>- Abort raised inside the manifest `link` call after it succeeds: `initialized`, the manifest valid, the temporary file removed, a rerun reports already initialized.<br>- `unlink` of the manifest's temporary file failing after a successful `link` (`EACCES`, and separately a parent swap of `.rdd`): `initialized` with one leftover naming the temporary file and the reason, the manifest valid, a rerun reports already initialized, and the leftover file is still present and never deleted.<br>- Manifest `link` failing with `EEXIST` because another manifest appeared: `failed` at `.rdd/manifest.json`, the other manifest's bytes unchanged.<br>- A resource's temporary `unlink` failing before the commit point: `failed`, the resource listed as created, the leftover reported, no manifest from this run, and a rerun converges apart from the reported leftover.<br>**Parent checks on temporary operations** (§1.5.1): `.rdd` replaced by a link to an outside sentinel immediately before temporary creation, before publication and before cleanup. In each case nothing is created, linked or removed through the link, the sentinel stays *unchanged*, and a cleanup that cannot run is reported as a leftover.<br>**Ownership:** a temporary file replaced (same name, different inode) before publication is neither published nor removed; a planted `.rdd/init-<hex>.tmp` from "another run" survives a successful run byte-identical; in the in-process concurrency runs, no run removes the other's temporary files. | AC-011, AC-012, AC-020 |
| `packages/core/test/initialization-access.test.ts` (new) | **Access instrumentation** (AC-016): the recording port proves that `listNames` is called only for the root, `knowledge` and `.rdd` (each only when it exists), and that no other path outside the planned paths and their ancestors is inspected or read. A root with 10,000 files: correct result, and case-variant detection still works. An unreadable unrelated subdirectory (skipped as root), a large unrelated tree, and contents in `knowledge/fundamental/` and `knowledge/ongoing/` are never touched. `.git` and `.gitignore` are never inspected or read, only listed as names. | AC-013, AC-016 |
| `packages/core/test/boundary.test.ts` (narrowed per §1.7) | The narrowed write rule; the import restriction for `node:fs`; no `process.env`, `process.stdin` or `Date` in initialization; all other existing assertions unchanged, including exactly three methodology exports. | AC-013, AC-018 |
| `apps/cli/test/init-output.test.ts` (new) | Golden output for every result kind and every conflict reason. Directory slashes, sorting, omitted empty sections, the "Nothing was created." form, and the refusal text are identical for the preview and the real run. `No manifest was written by this run.` appears only for `failed` and `interrupted`. An `initialized` result with a leftover gives the success report on stdout and the `rdd: warning:` line on stderr, and never the words "no manifest". The leftover block appears in failure reports. | AC-005, AC-011, AC-014 |
| `apps/cli/test/init.test.ts` (new) | In-process `run()` with the built-in command. Usage: `init extra`, `--unknown`, repeated `--dry-run`, `--cwd ""` and `--agent x` exit 2 and change nothing. Golden `init --help` (with exit codes). Global help lists `init` (AC-001, AC-015). Stdout and stderr placement and exit codes for each outcome (AC-014). The Toolkit version equals the CLI package's (AC-004). A broken version source gives the fixed message with no path. A damaged fixture distribution, through `createInitCommand` with a fixture location (AC-010). | AC-001, AC-004, AC-010, AC-014, AC-015 |
| `apps/cli/test/help.test.ts` (updated) | Command help ends with `Exit codes:`. The golden global help for the built-in registry includes `init`. Existing goldens for test-only registries keep their content apart from the new section. | AC-001 |
| `apps/cli/test/run.test.ts` (extended) | `context.signal` is supplied and not aborted. The interruption callback is called only for `handlesInterruption` commands. `CommandInterrupted` maps to stderr `rdd: error: …` and exit 130. | AC-011 |
| `apps/cli/test/process.test.ts` (extended) | Fixture commands. `wait` (no interruption handling): SIGINT gives 130 promptly, unchanged. A cooperating fixture command that stops on the signal: SIGINT gives its report and 130; SIGTERM gives its report and termination by SIGTERM. A cooperating fixture command that completes despite the signal: its success output and exit 0, for both SIGINT and SIGTERM. A second SIGINT during a slow cleanup forces 130. | AC-011 |
| `apps/cli/test/init-process.test.ts` (new) | Built `rdd` child processes. **AC-002:** run from inside `T`; `--cwd` from another directory (the caller is unchanged); through a link to a directory (files land in the real directory, and the header shows the canonical root); a missing path and a file path give exit 1 with the Story 001 messages, and nothing is created. **AC-013:** `.git` as a directory, and separately as a file, plus `.gitignore`: output identical to the case without them, both unchanged, and neither created when absent; a configuration file in the isolated `HOME` makes no difference. **AC-014:** a scan of stdout and stderr in every outcome finds no absolute path other than the root, which appears once (also via a link and inside the isolated `HOME`), no `~`, no user name or host name, no ANSI and no stack trace; output is byte-identical across two runs; output under a pseudo-terminal (`/usr/bin/script -q /dev/null`, with CRLF normalized) equals piped output; init completes with stdin ignored and with stdin an open pipe that is never written. **AC-012:** in every outcome, a sentinel beside the root, `HOME` and the calling directory are unchanged, and no `.rdd` exists outside the root. **AC-017:** a root path with spaces and non-ASCII characters. **AC-020:** two `rdd init` processes started together on one empty directory, 30 iterations, checked against the invariants in spec AC-020; a following run converges. **AC-011 (processes):** the fixture pauses at four points, for SIGINT and for SIGTERM:
1. after the first directory
2. a resource's temporary file written but not linked
3. the manifest's temporary file written but not linked
4. **after the manifest link, before its cleanup (the commit point passed)**

At points 1 to 3: the interruption outcome (130 or SIGTERM termination), no manifest, no temporary file, no partial file, and a rerun converges. At point 4: exit 0, the success report on stdout, no interruption message on stderr, a valid manifest, the temporary file removed, and a rerun reports already initialized. | AC-002, AC-011 to AC-014, AC-017, AC-020 |
| `apps/cli/test/side-effects.test.ts` (extended) | Adds `init --help`, `init --dry-run` (clean and with conflicts), a refused `init`, an invalid-manifest `init`, and the usage errors of AC-001 to the existing invocations. The working directory and `HOME` are unchanged, and no `.rdd` is created. | AC-001, AC-018 |
| `apps/cli/test/boundary.test.ts` (per §1.7) | Ships exactly `init`; `process.stdin` prohibited; all other rules unchanged. | AC-013, AC-018 |
| `apps/cli/test/install.test.ts` (extended) | SC-002. | AC-019 |

**Recorded manual checks** (in `tests/status/TEST-STATUS-by-hand.md` and `03-implementation-log.md`):
- **M-1 (AC-017):** on a case-sensitive APFS disk image created and attached with `hdiutil` (no root privileges needed) in the session's temporary area, run the AC-006 case-variant cases with the built `rdd`. The outcomes must equal those on the case-insensitive host volume. Detach and remove the image afterwards. If `hdiutil` is unavailable, record the limitation; the simulated case-sensitive port test remains the automated evidence.
- **M-2 (AC-003, observation):** run `rdd init` once in an empty temporary directory and record that the installed set for methodology `1.0.0` is exactly `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md`, `PRODUCT_METHODOLOGY.md` and `TEST_METHODOLOGY.md`, and that `PRODUCT_METHODOLOGY.md` has no trailing newline. This observation is kept out of permanent tests on purpose (§6.1).

**Not asserted** (spec AC-011, AC-020): behavior after an operating-system crash or an uncatchable kill, and protection against a parent swap after the final re-check. The test report and the implementation log state these limits.

### 6.4 Traceability

| Requirement | Verification |
|---|---|
| FR-001 | SC-001, `init-process` (AC-002), `init` (AC-001) |
| FR-002 | `init`, `help` (AC-001) |
| FR-003 | SC-001, `initialization`, `initialization-conflicts` |
| FR-004 | SC-001, SC-002, `initialization` (derived set, byte fidelity), M-2 |
| FR-005 | SC-001, SC-003, `initialization` (AC-007 variants) |
| FR-006, FR-007 | SC-001, `project`, `initialization` (AC-004) |
| FR-008 | SC-005, `initialization-conflicts`, `initialization-access`, M-1 |
| FR-009 | SC-005, `initialization-conflicts` |
| FR-010 | SC-001, SC-003 (preserved directories), `initialization` |
| FR-011 | SC-001, SC-005, `initialization` (AC-005; read-only root: preview succeeds, write fails), `init-output` |
| FR-012 | SC-001 step 3, SC-004, `initialization` (AC-008, AC-009), `initialization-conflicts` (`.rdd/Manifest.json`) |
| FR-013 | `initialization`, `init` (AC-010) |
| FR-014 | SC-004, `initialization-faults`, `initialization-commit`, `project-file-system`, `init-process` (AC-012, AC-020) |
| FR-015 | SC-004, `initialization-faults`, `initialization-commit`, `init-output`, `init-process` (AC-011) |
| FR-016, FR-017 | `init-output`, `init`, `run`, `process`, `init-process` (AC-014; post-commit interruption exits 0) |
| FR-018 | `initialization` (AC-015), `init` (`--agent`), `project` (integration form) |
| FR-019 | `initialization-access`, `init-process` (AC-012, AC-013), `side-effects`, guards (AC-018) |
| NFR-1 to NFR-8 | As mapped in spec §9 "Coverage", through the AC rows above |
| AC-001 to AC-020 | Every AC appears in at least one row of §6.3 or one scenario in §6.2 |

### 6.5 Gates during `/implement`

- Affected-workspace checks for each parent slice, including dependents:
  - a schemas change includes Core, agents, the CLI, Studio and `tools/methodology`
  - a Core change includes agents, the CLI, Studio and `tools/methodology`
- Onion before each commit.
- `npm run build`, `lint` and `typecheck` must pass.
- All results are recorded through `npm test`.
- Scenario tests SC-001 to SC-005 run at the Parent-Slice Gate of the slice that unlocks them, not between sub-slices.

## 7. Delivery Boundaries (input for `/tasks`)

1. **Project data contract:** `packages/schemas` format functions, constants and tests, plus its guard and the `schemas → methodology` dependency.
2. **Core initialization engine:**
   - the port and the narrowed Core guard
   - examining an existing manifest, the methodology read, planning and classification
   - applying, collisions, re-checks and abort
   - the public exports
   - all Core in-process tests (`initialization*` including `initialization-commit`, `project-file-system`)
3. **CLI command and interruption wiring:**
   - `createInitCommand` and `builtInCommands`, output formatting, `readToolkitVersion`
   - command-help exit codes
   - `CommandContext.signal`, `handlesInterruption`, `CommandInterrupted` and the `runMain` signal behavior
   - CLI guard updates and the fixture CLI
   - in-process and child-process tests, including the extended side-effects and process tests
   - unlocks SC-001, SC-003, SC-004, SC-005
4. **Installed package and Story-level verification:** the extended `install.test.ts` (SC-002), concurrent-process runs (AC-020), M-1 and M-2, and the full `npm test` with build, lint and typecheck.

Each boundary depends on the previous one.

## 8. Potential Risks & Mitigations

| Risk | Mitigation |
|---|---|
| **Hard links unsupported** on the target filesystem (for example FAT or exFAT external drives, some network shares): `link` fails with `ENOTSUP` or `EPERM` | Init fails with a reported reason and nothing partial (§1.5). There is **no non-exclusive fallback**, because writing directly to the final name would break FR-014.3, and a plain `rename` would break FR-014.2. Documented as a limitation. **Approved by the Product Owner, 2026-12-06.** |
| Cleanup cannot always succeed: a parent or the temporary file changes, or `unlink` fails | Removal only through ownership records, after parent and identity checks (§1.5.2). Anything that cannot be confirmed is left in place and reported as a leftover, never deleted blindly. After the commit point a leftover does not turn success into failure (§1.5.3). |
| A signal arrives after the work is complete | The commit point decides. After it, init reports success and exits 0. Before it, init reports the interruption and exits 130 or ends by SIGTERM (§1.6). |
| SIGTERM report lost because macOS pipes are asynchronous | `runMain` re-raises SIGTERM only after stderr's write callback (§1.6). The child-process tests assert the report. |
| Interruption is cooperative: an `fs` call already in flight completes before the abort is seen | Steps are short local operations, and temporary files are removed in `finally`. A second signal forces exit, as before. SIGKILL is outside the guarantee. |
| Signal tests timing-dependent | A pause handshake at injected points makes them deterministic. Waits have bounded timeouts. Invariants are asserted, not timings. |
| Concurrency tests flaky | Only spec invariants are asserted, never a winner or identical outputs. 30 process iterations plus 200 in-process iterations. Duration to be measured (estimated 10–20 s). |
| Host volume is case-insensitive, so the case-sensitive behavior cannot be verified there automatically | A simulated case-sensitive port in automated tests, plus M-1 on a real case-sensitive disk image. The limitation is reported if M-1 is impossible. |
| The development-copy guard heuristic would flag init tests | Tests derive resource names from Core and avoid root-computing patterns (§6.1). |
| Pseudo-terminal check depends on `/usr/bin/script` (BSD syntax) | macOS is the supported platform; the dependency is stated. A missing `script` fails the test visibly. It is not skipped. |
| Changes to established CLI contracts | All are additive and required by the approved spec: `init` in global help (FR-001, FR-002); `Exit codes:` in command help (AC-001); `CommandContext.signal` and `handlesInterruption` (FR-014.3, FR-015). Existing commands keep their SIGINT and SIGTERM behavior. Recorded for the `product/cli.md` update. |
| `.rdd` as a link is reported as a planning conflict rather than as an invalid manifest (§1.4.1) | Both exit 1 with nothing changed. **Approved by the Product Owner, 2026-12-06.** Recorded as spec clarification C-3. |
| A huge or hostile `.rdd/manifest.json` | Read is bounded at 1 MiB and opened with `O_NOFOLLOW`. |
| Installation and test time grows | The extended installation test adds one `init` (well under 1 s). The new suites are estimated at 20–40 s in total, to be measured. Ask before any Onion estimated over ten minutes. |
| Only macOS with Node 24 is verified | Stated as a limitation, as in Stories 001 and 002. |

**Sandbox: Skipped, approved by the Product Owner (2026-12-06).** There is no interactive UI to prototype. The terminal output contract is fully specified in §4.
