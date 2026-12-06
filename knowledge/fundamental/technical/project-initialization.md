# Project Initialization: Implementation

How `rdd init` is built: modules, the filesystem port, the guard rules and the test seams. User-visible behavior, output and guarantees are in [product/project-initialization.md](../product/project-initialization.md). Established by Story `v1/003-project-initialization`.

## Where the behavior lives

| Package | Content |
|---|---|
| `@rdd-toolkit/schemas` | `src/project.ts`: the project data contract as pure functions with no filesystem, `process`, clock or network access. `PROJECT_MANIFEST_PATH`, `PROJECT_DIRECTORIES`, `PROJECT_MANIFEST_FORMAT_VERSION`, `parseProjectManifest`, `serializeProjectManifest`, `isToolkitVersion`, `isIntegrationId`, `ProjectManifestFormatError` and the manifest types. Depends only on `@rdd-toolkit/methodology` (for `isValidLogicalPath`, `isMethodologyVersion`, the resource kinds). |
| `@rdd-toolkit/core` | `src/initialization/`: the whole behavior. Public exports: `initializeProject`, the re-exported `PROJECT_DIRECTORIES` and `PROJECT_MANIFEST_PATH`, and the types `InitializationRequest`, `InitializationResult`, `InitializationPlanEntry`, `InitializationConflict`, `ConflictReason`, `InitializationLeftover`, `InitializationIntegration`. |
| `@rdd-toolkit/cli` | `commands/init.ts` (the command, its dependencies, the result switch), `commands/init-output.ts` (pure formatting), `version.ts` (`readToolkitVersion`), and the interruption wiring in `command.ts`, `run.ts`, `outcome.ts` and `main.ts` (see [product/cli.md](../product/cli.md)). The CLI supplies the Toolkit version; Core reads no `package.json`. |

## Core modules (`packages/core/src/initialization/`)

| File | Role | Filesystem access |
|---|---|---|
| `index.ts` | `initializeProject(request)`: binds the Node port to `request.root` and runs the engine | none directly |
| `engine.ts` | The procedure: request validation, manifest examination, verified bundled read, planning, then preview, refusal or apply. Also `runInitialization(request, fileSystem)` (the seam tests use), `ApplyFault` and the ordered apply with commit point | only through the port |
| `plan.ts` | `INSTALLED_RESOURCE_KINDS` (`governing`, `template`), planned entries, the per-run listing cache, classification | only through the port |
| `project-file-system.ts` | The port bound to one project root | **the only Core file besides `methodology.ts` and `working-directory.ts` that imports `node:fs`, and the only one that writes** |
| `types.ts` | Public types | none |

Results are a discriminated union on `status`: `already-initialized`, `previewed`, `refused`, `initialized`, `failed`, `interrupted`. `failed` and `interrupted` occur only before the manifest is published; once it is, the result is always `initialized` (with any `leftovers`). A request that cannot be valid (a relative root, a bad Toolkit version, a malformed integration) throws a plain `Error`, which the CLI reports as an unexpected internal error. An invalid existing manifest and an unusable bundled methodology throw `RddFailure("operational", …)`; Core's messages contain no absolute path. Every call plans afresh. `request.signal` and `request.methodology` (a `MethodologyLocation`, defaulting to the bundled copy) exist for the CLI's interruption and for tests.

## The port and the guard

The port accepts project-relative logical paths only (`""` names the root, for inspect and list only), so every path it touches is inside the root by construction. Operations: `inspect` (`lstat`, never following links), `listNames` (one non-recursive `readdir`, refusing a link), `readPrefix` (`O_NOFOLLOW`, bounded, regular files only), `makeDirectory` (non-recursive `mkdir`), `writeTemporary` (exclusive `O_CREAT | O_EXCL | O_NOFOLLOW` file `.rdd/init-<16 hex>.tmp`, registered as pending as soon as it exists), `verifyTemporary` (`intact`, `absent` or `changed` by device and inode), `publish` (hard link; throws `EEXIST` if the target exists and `ESTALE` if the temporary file changed), `removeTemporary` (only for a record issued by this port, identity re-checked, absent counts as removed), `pendingTemporaries`. The registry of ownership records lives in the port instance, created per `initializeProject` call, so a file made by another run is never in it.

The engine checks, before every mutation and every temporary-file operation, that the root and each ancestor are real directories (`checkParents`), and removes pending temporaries in a `finally` step that never throws.

The Core guard (`packages/core/test/boundary.test.ts`) enforces: only the port module and the two existing read modules import the filesystem; only the port module may mutate, and then only through `mkdir`, `open` (always with `O_EXCL` when it uses `O_CREAT`), `link` and `unlink`, with no `writeFile`, `rename`, `rm`, `copyFile`, `symlink`, `truncate`, `chmod`, `recursive`, `O_TRUNC`, `O_APPEND` and the like; the initialization sources use no `process.env`, `process.stdin` or `Date`. The pre-existing rules stay: no terminal output, process termination or argument parsing, no network, child-process or version-control imports, no `.git` path literal, and exactly three methodology functions exported (the initialization exports contain no name matching `methodolog`). Because the guard also scans string literals outside the port module, the words it forbids (such as `link`) cannot appear in them; this is why the conflict reason for a link is spelled `symbolic` in code.

## Test seams

- `runInitialization(request, fileSystem)` takes any port, so tests wrap the real one to record every call, inject an error at the n-th mutating step, plant an entry or swap a parent at an exact step, or abort the signal. The helper `instrument` (in `packages/core/test/initialization-helpers.ts`) numbers every mutating call.
- The test-only fixture CLI `apps/cli/test/fixtures/test-cli.mjs` (not shipped) adds commands that handle interruption (`coop-stop`, `coop-finish`, `coop-slow`, `coop-ready`) and `init-paused`, the shipped init command over the real engine and a port that pauses at one point (`dir:<n>`, `temp:<n>` or `after-manifest-link`, set by `RDD_FIXTURE_PAUSE`) and announces it through a handshake file (`RDD_FIXTURE_HANDSHAKE`). A pending abort listener alone does not keep a Node process alive, so cooperating fixture commands hold a timer while they wait.
- Test names derive installed resources from Core's `listMethodologyResources` (kinds `governing` and `template`), so no permanent test names a methodology file or a resource count.
