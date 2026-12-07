# 006-project-validation — Technical Plan

**Revision 2 (2026-12-06), approved by the Product Owner on 2026-12-06** (including PD-8 to PD-11, the read-only `digest` operation, the two new notice codes and the documented verification limitations; Plan `Completed`, Sandbox `Skipped`). Revision 1 was approved by the Product Owner on 2026-12-06 (PD-1 to PD-7, the architecture, the declarative TypeScript rule data, rule integrity and change governance, SC-001 to SC-005 and the Sandbox skip) subject to nine corrections, applied here:

| # | Correction | Where |
|---|---|---|
| 1 | Root containment for every accepted read path (absolute paths, separators, traversal, normalization); strict write paths unchanged | PD-3 |
| 2 | Manifest trust boundary, for equal and unsupported versions, without applying the current layout to older versions | PD-8, §1.4; spec C-10 |
| 3 | Bounded-memory verification whatever the recorded size; the port change documented for approval | PD-9, §1.4; spec C-9 |
| 4 | An actual read request for zero-length files | PD-9, §1.4; spec C-9 |
| 5 | Deterministic handling of resolved-name collisions | PD-10, §1.5; spec C-11 |
| 6 | Escaping of every filesystem-derived displayed value, root header included | PD-11, §4.2; spec C-12 |
| 7 | `integration-not-registered` independent of the version; no double counting | PD-5 (e), §1.6; spec C-13 |
| 8 | The full build, typecheck, lint and recorded `npm test` at the final Story gate | §6.5 |
| 9 | Runtime schema validation kept distinct from the development-time fingerprint; no runtime tamper detection claimed | PD-2 |

The specification was clarified accordingly as `01-spec.md` revision 3 (C-9 to C-13), with identifiers and approved scope preserved; it adds the two not-verified codes `resource-not-examined` and `layout-rule-collision` within FR-014's "at least" list. The plan covers 19 FR, 18 AC, 9 BR and 8 NFR. The OQ-1 obligations are met in PD-1 and PD-2 **without a new methodology version** and without changing the resource set, the manifest or the ledger identity of `2.0.0`.

Inputs read: the Story hub and `01-spec.md`; `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `tests/README.md`, `PRODUCT_METHODOLOGY.md`; every Fundamental file named in the hub's tags; §1 of the distributed `DEVELOPMENT_METHODOLOGY.md` of `2.0.0` (byte-identical to the development copy today), which is the source of the `2.0.0` layout; the v1 Issue and Release Blocker indexes; the Story 005 plan (structure and conventions); and the code of `packages/methodology/src/`, `packages/core/src/` (methodology access, `initialization/entry-examination.ts`, `manifest-examination.ts`, `bundled.ts`, `adoption-inspection.ts`, `project-file-system.ts`, `index.ts`), `packages/schemas/src/project.ts`, `packages/agents/src/registry.ts`, `apps/cli/src/commands/` (`adopt.ts`, `adopt-output.ts`, `index.ts`), the Core, CLI and methodology guards, `tools/methodology/test/packaged-install.test.ts` and the test fixtures `fs-trace.mjs` and `test-cli.mjs`.

Product Methodology: `PRODUCT_METHODOLOGY.md` holds only its heading, so no obligation applies. Show-Runners: `knowledge/fundamental/show-runners/` does not exist, so no brief and no review apply. Data classification: the constitution defines none. Issues: none new. `Q-002` (Resolved) governs the listing rule; `Q-004` (Open) is a lesson applied here (process-level side-effect checks for `rdd validate --help` and for an empty directory are planned, SC-005); `Q-003` does not apply; no Known Behavior applies.

Recorded test evidence (inspected before selecting checks): `tests/status/TEST-STATUS.md` holds 1,292 `passed` latest rows and two `failed` rows, both for identities that no longer exist (`CLI boundary (guard) > ships no commands in this Story` and the earlier title of the read-only-root test in `initialization.test.ts`): stale rows, not current failures. The suites this Story touches (Core initialization and adoption, the Core, CLI and methodology guards, CLI help, registry, side-effects and install, `tools/methodology` gates and packaged install) all passed at their last execution. One confirmed flaky test (`packages/agents/test/detection.test.ts`, `tests/status/FLAKY.md`) is unrelated.

---

## 0. Planning Decisions

PD-1 to PD-7 were approved on 2026-12-06 subject to corrections; PD-2, PD-3, PD-5 and PD-7 are revised here and PD-8 to PD-11 are new (corrections 2 to 6). Final approval of this revision is requested. The points are where the plan chooses a mechanism the specification left to Plan (PD-1, PD-2), interprets or clarifies the specification (PD-3 to PD-5, PD-8 to PD-11) or changes shared code and guards (PD-6, PD-7, PD-9). Everything else is routine implementation within the approved scope.

### PD-1 Form and location of the structural rules (OQ-1)

**Recommendation.** The rule sets are a **TypeScript data module in the methodology package**, `packages/methodology/src/structure/rule-sets.ts`, exporting one frozen catalog `STRUCTURE_RULE_SETS` that holds only JSON-compatible literals (objects, arrays, strings, the integer `format`, `true`). Beside it, `src/structure/format.ts` holds the pure format functions: the types, `STRUCTURE_RULES_FORMAT` (`1`), `parseStructureRuleCatalog` (validation, §1.2), `selectStructureRuleSet` and `structureRuleSetIdentity`. Both are exported from `@rdd-toolkit/methodology`.

- **Separate from installed resources:** nothing under `resources/`, nothing in `manifest.json`, nothing installed into a project. The `2.0.0` manifest, its resource-set identity digest `95b0d729…2d46` and the version ledger are untouched; the integrity gate (`distributed-copy.test.ts`) and the anchor (`accepted-version.test.ts`) pass unchanged.
- **Shipped without packaging changes:** the module compiles into `dist/`, which the package already ships, so `files`, the packaged-install allowed-content list and the methodology guard's packing rule do not change, and Core needs no new filesystem read.
- **Provably data:** a methodology guard asserts that `rule-sets.ts` contains no import, function, arrow, template literal or computed value, and a unit test asserts that the catalog survives a JSON round trip unchanged (§6.3).
- **The methodology guard's name rule** (`names no methodology file and no development-copy location`, pattern `knowledge\/`) is unchanged. The data names single segments (`knowledge`, `ongoing`, …), never a path, so it does not match; this is reported here openly rather than discovered later. The guard's purpose (no runtime reading of the development copy) is unaffected: the data reads nothing.

**Alternative considered:** a JSON file per version (for example `packages/methodology/structure/2.0.0.json`) read by Core at run time. It is more obviously "a data file", but needs a new Core filesystem read (the Core guard allows exactly two read modules), a new `MethodologyLocation` field, a `files` and packaged-install change, and a run-time failure path for a missing or unreadable file. It buys nothing the data module plus its guard does not already prove. **Consequence of choosing it:** about four extra guard changes and one more failure mode.

### PD-2 Integrity, compatibility, version selection and change governance (OQ-1)

Two distinct mechanisms protect the rules, and neither is presented as the other (correction 9):

| Mechanism | When | What it protects against | What it does **not** do |
|---|---|---|---|
| **Runtime schema validation** (`parseStructureRuleCatalog`) | every `rdd validate` run, before any rule set is applied | malformed or inconsistent rule data reaching the engine (a Toolkit defect) | detect tampering: a modified but well-formed catalog in an installed package is accepted |
| **Development-time fingerprint** (anchor test, ledger gate) | `npm test` in this repository | an unapproved change to an accepted rule set entering the repository | anything at run time: the fingerprint is pinned in a test, is not shipped, and is never checked by the installed Toolkit |

There is **no runtime tamper detection** of the rules (nor of the code that ships them): anyone who can write to the installed package can change both. This matches the established model, in which the Toolkit is not a security boundary against actors that can already write to its files or the project.

- **Integrity (runtime schema validation).** Every validation run passes the catalog through `parseStructureRuleCatalog` before applying any rule set (no cache). It refuses: an unknown `format`; a version that is not strict `MAJOR.MINOR.PATCH`; two sets for one version; a name that is not a valid logical path segment (after substituting a sample for the member token); the member token outside a member scope or more than once in a name; two entries of one directory whose names are equal or differ only by case; `optional` on an entry that has `entries` or `members`; `entries` or `members` on a file; any unknown field or wrong type. A refused catalog is an operational failure `the bundled structural rules cannot be used: <reason>` (exit 1), like an unusable bundled methodology (FR-016): it can only arise from a defect in the Toolkit, and no partial result is produced. The same parser checks the test-only catalogs, so tests prove it.
- **Compatibility.** A rule set names exactly one methodology version (`methodologyVersion`) and describes the file and directory contract of that version's `DEVELOPMENT_METHODOLOGY.md` §1. It is not a methodology resource: it is not part of the resource-set identity, the manifest or the ledger, and adding or correcting a rule set never changes a methodology version's identity. The rule-set format is versioned by its integer `format` field (currently `1`); the vocabulary of format 1 is exactly that of FR-009 (§1.2). A future vocabulary needs a new format number, which an older Toolkit refuses as a whole.
- **Version selection.** Exact string equality between the project manifest's `methodologyVersion` and a set's `methodologyVersion`. No range, no nearest or highest version, no default. No match: no layout check, notice `layout-rules-unsupported` (FR-008).
- **Change governance.**
  1. A rule set is changed or added only within a Story or a Bug Fix approved by the Product Owner; for a new methodology version, as part of the Product Owner-approved distribution change (`methodology/distributed-methodology.md`, "Changing the distribution").
  2. **Anchor (development-time fingerprint):** `tools/methodology/test/accepted-structure-rules.test.ts` pins the identity digest of every accepted rule set (`2.0.0` → its digest at acceptance). The identity is the SHA-256 of `rdd-structure-rules-v1\n` followed by the canonical serialization of the set (fixed key order, no whitespace). Changing an accepted set fails this gate; updating the pinned digest requires explicit Product Owner approval recorded in the Story or fix that changes it. This is how a change to a released methodology version's rules is prevented from entering the repository unnoticed, or authorized. It is a repository gate only (see the table above).
  3. **Gate:** `tools/methodology/test/distributed-copy.test.ts` gains two version-agnostic assertions: every rule set's version is recorded in the version ledger, and the bundled methodology version has a rule set. The second forces an explicit rule decision whenever a new methodology version is approved, so a freshly initialized project never gets `layout-rules-unsupported`.

**Consequence.** No new methodology version, no change to `2.0.0`'s resources, manifest or ledger. The PO's approval of this plan is the approval of the `2.0.0` rule set in §1.2 and of its pinned digest.

### PD-3 Folder names the filesystem port cannot address today

**Case.** The port (`project-file-system.ts`) accepts only valid logical paths (segments `^\.?[A-Za-z0-9][A-Za-z0-9._-]*$`). A version or Story folder may be named `release 3`, `001-café` or `notes (old)`: the methodology does not forbid it, and BR-9 says names are never interpreted. Through today's port, examining such a folder would throw a programming error (a crash, against NFR-3).

**Decision (approved, with correction 1).** The port's **read operations** (`inspect`, `listNames`, `readPrefix` and the new `digest` of PD-9) accept a wider set of names than logical paths, under an explicit containment contract; its **write operations** (`makeDirectory`, `writeTemporary`, `publish`, `removeTemporary`, `verifyTemporary`) keep the strict `isValidLogicalPath` rule exactly as today. Every folder is then validated whatever its name.

**Read-path contract** (one function in the port, `resolveRead`, used by every read operation; a refusal throws an error with code `EINVAL` and touches nothing):

| Threat | Rule |
|---|---|
| Root | the port is created only for an absolute root (existing check); validation's root is the canonical path from `resolveWorkingDirectory` (`realpath`). `""` names the root, for `inspect` and `listNames` only |
| Absolute paths | refused: a leading `/` yields an empty first segment; additionally any segment for which `path.isAbsolute` is true, and on Windows any segment containing `:` (drive letters, alternate streams) or starting with `\\` (UNC), is refused |
| Separators | the path is split on `/` only; a segment containing `/`, or the platform separator `path.sep` when it differs from `/` (`\` on Windows), is refused. On macOS a `\` is an ordinary filename character and is accepted |
| Traversal | segments `.` and `..` are refused, as are empty segments (`a//b`, a trailing `/`) and any segment containing NUL |
| Normalization | the candidate is built **without normalization** as `root + path.sep + segments.join(path.sep)`; it is accepted only if `path.normalize(candidate) === candidate` and `path.relative(root, candidate)` is non-empty, not absolute and does not start with a `..` segment. The port performs no Unicode normalization and no case folding: a name is passed back exactly as the listing returned it |
| Links | unchanged: no read operation follows a link at the final component (`lstat`, `O_NOFOLLOW`, `listNames` refuses a link). Intermediate components are protected by the callers' parent-first walks: no path beneath a link, a non-directory or an unverifiable directory is ever passed. A swap between two examinations is outside the model (C-6, NFR-3) |

Validation checks each listed name with the same exported predicate (`isSafeReadSegment`) before using it. On macOS a `readdir` name never contains `/` or NUL and is never `.` or `..`, so every listed name is accepted; on another platform a refused name is reported as `layout-unusable` with `cannot be examined (EINVAL)`, never a crash. Initialization and adoption pass only logical paths, so their behavior is unchanged. The port's unit tests cover every row: accepted names (spaces, non-ASCII, `\` on macOS, leading dots), each refused form for reads, every write operation still refusing a non-logical path, and an unchanged result for every logical path. Display of such names is escaped (PD-11).

**Alternative:** keep the port as it is and report each non-addressable name as a new not-verified code (FR-014 lists codes "at least"). Consequence: a stray file named `notes (1).txt` in `knowledge/ongoing/` would add a notice, against the spirit of BR-7, and such folders would never be checked.

### PD-4 Where messages and hints are worded

**Recommendation.** As in Story 005, Core returns structured findings (severity, code, path, entry type, kind, integration and a structured reason) and the CLI words the message and the hint with a pure function (`validate-output.ts`). FR-018's "hints" are read as *derivable from the structured result*: the hint is a pure function of the code and reason, so Studio can reuse the result. Reason: Core's guard forbids words such as `link` in every Core source outside the port, and the established wording (`a symbolic link (not followed)`, …) already lives in the CLI (`adopt-output.ts`'s `reasonText`, reused here). **Alternative:** word messages in Core, which needs a guard relaxation and different wording. Moving the wording into a shared module for Studio is later work.

### PD-5 Interpretations of the specification

- **(a) Listings needed for case variants.** AC-010 limits *Knowledge* listings to `knowledge/ongoing/`, version folders, `stories/` and Story folders, plus `.rdd/`. FR-005 and FR-012 also require detecting a case-only variant of a recorded resource and of `knowledge/`, `knowledge/fundamental/` and `knowledge/ongoing/`, which needs the names-only listing of their parent, as Stories 003 and 005 do. So the complete set of listings is: the project root, `.rdd/`, `knowledge/`, each existing parent directory of a recorded resource at an examinable path or of an expected resource (never on behalf of a record outside the examinable set, PD-8; for example `.claude/`, `.claude/skills/`, a skill folder), and the Knowledge listings of AC-010; each at most once per run, plus `Q-002`'s single refresh. `knowledge/fundamental/` is never listed, and no listing is recursive.
- **(b) Non-folder entries in a member place.** In `knowledge/ongoing/` and in a `stories/` directory, a non-hidden entry that is a real directory is a member folder; a regular file or other non-directory is an extra (BR-7, no finding); **a symbolic link is `layout-unusable`** (FR-012: it cannot be verified as a folder without being followed, and silently skipping it could hide a whole version from the report); an entry that cannot be examined is `layout-unusable`. Dot-prefixed names are ignored entirely (FR-011). *Alternative:* treat a link as an extra (no finding).
- **(c) Temporary-file names.** A name in the `.rdd/` listing that matches `init-<16 lowercase hex>.tmp` is examined with one `lstat` (no open, no read) to tell a regular file from anything else; only a regular file is reported (AC-011: a directory of that name gives no finding). The pattern is the port's own (shared constant, PD-7).
- **(d) Unusable manifest.** Following AC-004 ("performs no other check"), nothing else is examined, the temporary-file check included. The result holds one `manifest-unusable` error and five `manifest-unavailable` notices, one per check (§1.6), so the verdict is `1 error(s) found.` and `5 check(s) could not be performed.`
- **(e) `integration-not-registered`** (revised, correction 7; spec C-13) is emitted for every recorded integration without a registered adapter, **whatever the versions**. Each skipped check is counted once, under exactly one reason, by scoping the notices: `version-not-bundled` (two notices: bundle comparison, expected resources) covers the core records and the **registered** integrations only; `integration-not-registered` (one per id) covers the contribution comparison and the expected files of that integration; `resource-not-examined` (one per path, PD-8) covers one recorded path. No skipped check is named by two notices, and the count line equals the number of notices.
- **(f) Codes.** A case-only variant of a recorded or expected resource or of a layout entry has code `case-variant` (path: the expected path; the message names the variant). A case-only variant of `.rdd` or `manifest.json` is `manifest-unusable` (FR-004). An entry of the wrong type, a link, an unexaminable entry, a failed readability probe and an unverifiable parent are `resource-unusable` or `layout-unusable`.

### PD-6 Guard changes (FR-018 requires raising them; nothing is relaxed)

| Guard | Today | Change |
|---|---|---|
| CLI (`apps/cli/test/boundary.test.ts`) | ships exactly `adopt`, `agent`, `agents`, `init` | ships exactly `adopt`, `agent`, `agents`, `init`, `validate`; new: the `validate` command files read no environment variable |
| Core (`packages/core/test/boundary.test.ts`) | three initialization entry points; four read-only initialization modules | unchanged, plus: exactly one validation entry point, `validateProject`; every `src/validation/` module uses no mutating port operation and does not import the filesystem (already global); no `process.env`, `process.stdin` or `Date` in `src/validation/`; **no Knowledge layout name** in `src/validation/` (FR-009, AC-008: none of `knowledge`, `fundamental`, `ongoing`, `stories`, `fixes`, `ISSUES`, `RELEASE-BLOCKERS`, `.md`, and no import of `PROJECT_DIRECTORIES`) |
| Methodology (`packages/methodology/test/boundary.test.ts`) | imports only `node:path`, `node:url`, `node:crypto`; names no development-copy location | unchanged, plus: `src/structure/rule-sets.ts` is pure literal data (PD-1) |
| Methodology tools (`distributed-copy.test.ts`, new anchor) | integrity, ledger | plus the two rule-set assertions and the anchor of PD-2 |

### PD-7 Small changes to shared code and test fixtures (related to this Story; no unrelated refactoring)

- `manifest-examination.ts`: the reading of an existing manifest file is split into an internal function that returns `{ manifest }` or `{ reason }`; `examineManifest` keeps its exact behavior and message (`existing project manifest ".rdd/manifest.json" is invalid: <reason>; nothing was changed`) as a wrapper. Validation uses the reason text without the init-specific suffix (FR-004 "the same reason text"). Every existing init, adoption and manifest-reading test passes unchanged.
- `project-file-system.ts`: exports the temporary-name pattern it already uses, so validation and the port cannot drift; the read-path contract and `isSafeReadSegment` of PD-3; the read-only `digest` operation of PD-9. Its `node:fs/promises` imports and its mutating operations are unchanged (the narrowed port guard is untouched); its `node:crypto` import adds `createHash` beside the existing `randomBytes`.
- Test fixtures (not shipped): `fs-trace.mjs` also records the `flags` of each `open` (AC-002, "no open for writing"); `test-cli.mjs` adds `validate-paused`, the shipped `validate` command over the real engine and a port that pauses before the n-th listing (`list:<n>`, same `RDD_FIXTURE_PAUSE` and handshake protocol as `init-paused`).

### PD-8 The manifest trust boundary (correction 2; spec C-10)

**Case.** A hand-edited manifest that is syntactically valid can record any valid logical path outside `.rdd/`, for example `knowledge/ongoing/v1/ISSUES.md`, a version-control file or a user's private note. Revision 1 would have examined and, at equal size, read it in full (FR-005), against FR-011 (no Knowledge document is opened) and FR-002 (no version-control data).

**Decision.** The manifest supplies expectations; it never widens what validation touches.

- **Examinable resource paths:** the paths of every resource of the bundled methodology (all kinds, from the verified bundled read) and of every file contributed **by every registered adapter** for the bundled methodology (all sources are resolved on every run, whether or not their integration is recorded). The set depends only on the Toolkit, never on the manifest or on the version it names.
- **Recorded paths outside the set** are never examined, opened or listed, and no ancestor directory is listed on their behalf. With equal versions each is a `manifest-discrepancy` error (`not-in-methodology` for a core record, `not-in-integration` for a registered integration's record); with different versions, and for any record of an unregistered integration, each is one `resource-not-examined` notice naming the path.
- **Recorded paths inside the set** are classified by FR-005 with either version (paths shared between methodology versions are therefore compared with the manifest; a path the bundled methodology no longer has, such as a `1.0.0` skill name, is not examined and is reported as not examined).
- **Unsupported versions:** the examinable set is a catalog of the Toolkit's own resource locations, not a layout rule. It is never used to report a finding about an older version's Knowledge layout; that check stays `layout-rules-unsupported`, and no rule set is applied (FR-008).
- **Runtime consistency check of the Toolkit's own data:** before use, Core asserts that no examinable path equals or lies beneath a top-level entry declared by any rule set of the catalog (for `2.0.0`, the Knowledge root). A violation can only be a Toolkit defect and is an operational failure `the bundled structural rules cannot be used: a methodology resource lies inside the Knowledge layout`. This check reads only Toolkit data; it restricts what the Toolkit may read and never reports anything about the project.
- **What is claimed:** validation opens only the manifest, files at examinable resource paths and nothing else outside the Knowledge layout traversal, which itself never opens a file. Whether a bundled or adapter path could name version-control data is governed by the existing gates (the distributed copy holds only root methodology documents and `.claude/skills/`; the Agents guard allows exactly the skills folder and the pointer); this Story adds no claim beyond them.
- **Cost:** all registered sources are resolved and every bundled resource is read on every run (16 verified resources today). An unusable bundled skill therefore makes `rdd validate` fail with exit 1 even in a project without an integration, which FR-016 already provides for ("an unreadable bundled methodology").

### PD-9 Bounded-memory and actual reads (corrections 3 and 4; spec C-9) — port change for approval

**Case.** `readPrefix(path, maxBytes)` allocates `maxBytes` up front. The manifest schema accepts any safe integer size, so an equal-size check bounded by a recorded size of `9007199254740991` would try to allocate that much; and for a zero-length record, a read bounded by `0` opens the file but issues no read request.

**Decision.**

- **New read-only port operation `digest(relativePath, limit)`:** opens without following links (`O_RDONLY | O_NOFOLLOW | O_NONBLOCK`, as `readPrefix`), refuses a non-regular file, then reads in a **fixed 64 KiB buffer** (an exported constant), updating an incremental SHA-256 (`createHash`), until `limit` bytes or the end of the file; it **always issues at least one read request**, asking for one byte when `limit` is 0. It returns `{ bytes, sha256, more }`, where `more` says a byte beyond `limit` was available (one extra byte requested, never retained). Memory is bounded by the buffer whatever `limit` or the file's size is. It writes nothing; the port's mutating operations and its `node:fs/promises` imports are unchanged.
- **Readability probe** = `readPrefix(path, 1)`, which always issues one read request (the existing loop runs while fewer than `maxBytes` bytes were read); its buffer is one byte. Validation never calls `readPrefix` with any other bound (asserted by a recording-port test over every fixture).
- **Classification (FR-005):** size ≠ recorded → probe, then modified (no size-proportional work); size = recorded → `digest(path, recorded)`, which is the read request establishing readability for every size, zero included: a failure → `resource-unusable`; `more` (the file grew, or a zero-length record whose file is no longer empty) or a different SHA-256 → modified; else intact. Expected unrecorded files (FR-007) get the probe only.
- **Unchanged:** `readPrefix` and its callers in initialization and adoption (they bound reads by the Toolkit's own verified sizes); the bundled read.

### PD-10 Collisions of resolved names (correction 5; spec C-11)

For each directory the engine resolves the names of its required entries (`{member}` substituted), then groups them by `toLowerCase()`, the comparison `examineEntry` uses for case variants:

1. **Same name, same type, same contents rule:** merged into one requirement (required if any is required). "Same contents rule" means both are files, or both are directories whose `entries` and `members` are identical after canonical serialization (for example two leaf directories).
2. **Same name with different types or different contents rules, or names that differ only by case:** none of the group is examined; one notice `layout-rule-collision` at the directory's path names the resolved names in code-unit order. The directory's other entries are checked normally, and no member traversal starts from a colliding entry.
3. The grouping is decided from resolved names alone, before any filesystem operation, so the result is the same on case-insensitive and case-sensitive volumes and independent of what exists.

For `2.0.0` this affects only version folders named after a registry with a different case (`issues`, `Release-Blockers`, …); a folder named exactly `ISSUES` or `RELEASE-BLOCKERS` merges (rule 1). Story folders have one required entry, so they cannot collide. The parser already refuses literal collisions inside a rule set (PD-2).

### PD-11 Escaped display (correction 6; spec C-12)

The CLI formatter passes **every** value that comes from the filesystem or the project through one pure function `display(text)` before printing: the root in the `Project root:` header, every path, case-variant name, parent name, colliding name, reason code, recorded integration id and version text. `display` replaces `\` by `\\` and every C0 control character (U+0000–U+001F), DEL (U+007F), C1 control character (U+0080–U+009F) and the line and paragraph separators U+2028 and U+2029 by `\u` and four lowercase hexadecimal digits; every other character is printed unchanged. The result is deterministic, contains no line break, and is reversible. Values the Toolkit itself words (codes, fixed messages) need no escaping. `reasonText` in `adopt-output.ts` is not changed; validation applies `display` to the values it interpolates. Applying `display` to `init`'s and `adopt`'s headers is outside this Story.

### Decisions within authority (recorded, no approval sought)

- Module names and the result type (§1, §3); the output layout and wording (§4), fixed by goldens during implementation within the exact strings the specification sets.
- The verified bundled read (`readBundled(location, true)`) is reused on every run (PD-8), and the CLI hands Core an integration source for **every** registered adapter; Core resolves all of them to build the examinable set and uses an adapter's contribution for comparison only when its id is recorded and the versions are equal.
- An unusable bundled methodology, an unexaminable project root and a refused rule catalog are thrown `RddFailure("operational", …)`, as `initializeProject` does; every other outcome is a returned result.
- Sandbox: recommended **Skipped** (§8).

---

## 1. Architecture & Domain Changes

### 1.1 Component responsibilities

| Package | Responsibility in this Story |
|---|---|
| `@rdd-toolkit/methodology` | The rule-set format functions and the `2.0.0` rule set as data (PD-1, PD-2). Pure; no filesystem. |
| `@rdd-toolkit/core` | `validateProject(request)`: the whole procedure and the structured result (FR-002 to FR-014, FR-017 to FR-019), in a new folder `src/validation/`, read-only, through the existing port. |
| `@rdd-toolkit/agents` | Unchanged. The CLI builds sources with `agentIntegrationSources(listAgentAdapters(adapters).map((a) => a.id), adapters)`. |
| `@rdd-toolkit/schemas` | Unchanged (`parseProjectManifest`, `PROJECT_MANIFEST_PATH`). `PROJECT_DIRECTORIES` stays as it is and is not used by validation (FR-009, C-3). |
| `@rdd-toolkit/cli` | `commands/validate.ts` (command, dependencies, result switch) and `commands/validate-output.ts` (pure formatting); registered in `builtInCommands`. |

### 1.2 The rule-set format (format 1) and the `2.0.0` rule set

```ts
interface StructureRuleSet { format: 1; methodologyVersion: string; entries: EntryRule[] }   // entries required at the project root
type EntryRule =
  | { name: string; type: "file" }
  | { name: string; type: "directory"; optional?: true; entries?: EntryRule[]; members?: { entries: EntryRule[] } };
```

The vocabulary is exactly FR-009's: a **required entry** (name and type) at a place (`entries`); a **member place** (`members`): every non-hidden real directory inside is a member folder and must hold the member `entries`, whose names may contain the token `{member}`, the name of the nearest enclosing member folder; an **optional entry** (`optional: true`, no `entries` or `members`) whose type is checked only when present and whose contents are never inspected. A directory without `entries` or `members` is examined for existence and type only and never listed.

The `2.0.0` rule set (from the distributed `DEVELOPMENT_METHODOLOGY.md` §1 and FR-010):

```text
knowledge/                      directory
  fundamental/                  directory (not listed)
  ongoing/                      directory, members (version folders):
    {member}.md                 file
    ISSUES.md                   file
    RELEASE-BLOCKERS.md         file
    stories/                    directory, members (Story folders):
      {member}.md               file
    fixes/                      directory, optional (not inspected)
```

AC-017 agreement: a test derives the required, non-member directories of the `2.0.0` set (`knowledge/`, `knowledge/fundamental/`, `knowledge/ongoing/`) and asserts they equal `PROJECT_DIRECTORIES` without `.rdd`; the test reads both, the validation code reads neither.

### 1.3 Core: the procedure (`src/validation/`)

| File | Role |
|---|---|
| `index.ts` | `validateProject(request)`: binds `createProjectFileSystem(request.root)` and calls `runValidation` |
| `engine.ts` | `runValidation(request, fileSystem)` (the test seam): the order below; wraps the port so that every operation first checks the signal |
| `manifest.ts` | FR-003, FR-004: `.rdd` and the manifest, through `examineEntry` and the shared manifest reading (PD-7) |
| `examinable.ts` | PD-8: the examinable resource paths from the bundled resources and every registered contribution, and the runtime consistency check against the catalog's top-level entries (pure) |
| `resources.ts` | FR-005, FR-007: the walk of examinable recorded and expected files in path order with parent states, the readability probe, `digest` (PD-9) |
| `bundle.ts` | FR-006: the pure comparison of the records with the bundled resources and the adapters' contributions |
| `layout.ts` | FR-008 to FR-012: the generic application of a rule set (no layout name), including the collision grouping of PD-10 |
| `temporary.ts` | FR-013 |
| `report.ts` | sorting, counts and the final result (pure) |
| `types.ts` | public types |

**Order of `runValidation`:**

1. Request validation (programming errors throw a plain `Error`: relative root, malformed sources).
2. Root listing (failure: operational `the project root cannot be examined (<code>)`, as today).
3. **Manifest (FR-003, FR-004).** `examineEntry(".rdd", directory)` on the root listing: absent → status `not-initialized`; a problem (link, non-directory, case variant, unexaminable, unlistable) → `manifest-unusable` at `.rdd/`. Then `examineEntry(".rdd/manifest.json", file)` on the `.rdd` listing: absent → `not-initialized`; a problem → `manifest-unusable` at `.rdd/manifest.json`; a file → the shared reading (size limit, UTF-8, parser), whose failure reason becomes `manifest-unusable`. Unusable → the result of PD-5 (d), nothing else examined.
4. Bundled methodology: `readBundled(location, true)` (version and every resource, verified) and `resolveSources` for every supplied source. Failure: operational `the bundled methodology cannot be used: <message>` (or the source's operational failure, as in `rdd init`).
5. Rule catalog: `parseStructureRuleCatalog(request.structureRules ?? STRUCTURE_RULE_SETS)`; refusal: operational (PD-2). Then the examinable resource paths and their consistency check (PD-8).
6. **Trust boundary (PD-8):** recorded paths outside the examinable set are set aside before any filesystem operation: `manifest-discrepancy` (equal versions, core or registered integration) or `resource-not-examined` (different versions, or an unregistered integration's record).
7. **Recorded resources (FR-005)** at examinable paths, core and every integration.
8. `integration-not-registered` for each recorded id without a source, whatever the versions (PD-5 e). With equal versions: **bundle comparison (FR-006)** of the core records and the registered integrations' records, then **expected unrecorded resources (FR-007)**. Otherwise two `version-not-bundled` notices (bundle comparison, expected resources), scoped to the core and the registered integrations.
9. **Knowledge layout (FR-008 to FR-011)** with the selected rule set, or `layout-rules-unsupported`.
10. **Temporary-file names (FR-013)** from the cached `.rdd/` listing.
11. `report.ts` builds the result. An abort observed at any port operation ends the run with status `interrupted` and no findings.

Nothing is cached between runs (FR-019): each call creates its own port, listings cache and catalog parse.

### 1.4 Recorded and expected resources (FR-005, FR-007, FR-012)

One walk over the union of the examinable recorded paths (PD-8) and (with equal versions) the expected unrecorded paths, all of which lie in the examinable set, in code-unit order, parents first, as in `adoption-inspection.ts` but in its own module: each ancestor directory is examined once (listed once for case variants); an absent ancestor makes every path beneath `resource-missing` without a filesystem operation; an unverifiable ancestor makes every path beneath `resource-unusable` with reason `parent`, one finding per resource.

| Found | Recorded resource | Expected, not recorded |
|---|---|---|
| absent, no variant | `resource-missing` (error) | `resource-missing` (error) |
| case variant | `case-variant` (error) | `case-variant` (error) |
| link, non-file, unexaminable, unverifiable parent | `resource-unusable` (error) | `resource-unusable` (error) |
| regular file, size ≠ recorded | probe 1 byte; fails → `resource-unusable`; else **modified** | probe 1 byte; fails → `resource-unusable`; else *present, not managed* (count) |
| regular file, size = recorded | `digest(path, recorded size)` (PD-9; bounded 64 KiB buffer; at least one read request, one byte for a zero-length record): fails → `resource-unusable`; a byte beyond the recorded size or a different SHA-256 → **modified**; else intact | probe 1 byte only, whatever the size; fails → `resource-unusable`; else *present, not managed* |

The probe is `readPrefix(path, 1)`, which always issues one read request with a one-byte buffer; success means one byte or the end of the file was returned. No operation allocates memory in proportion to a recorded or actual size.

**Modified** is a `resource-modified` warning for kinds `governing` and `skill`, and no finding (count `templates edited`) for `template`. Intact counts as `intact`. No size, checksum or byte is kept in the result.

### 1.5 Knowledge layout engine (FR-008 to FR-012)

`applyEntries(directoryPath, entries, memberName)` for a directory already known to be real:

1. If any entry exists, the directory's listing comes from the cache (listed once).
2. The entry rules' names are resolved (`{member}` replaced by `memberName`) and grouped by PD-10: a merged group is one requirement; a colliding group gives one `layout-rule-collision` notice at `directoryPath` and is not examined. Each remaining requirement, in code-unit order of its resolved name, is examined with `examineEntry` (no link followed; a directory with `entries` or `members` is listed by it, so an unlistable required directory is reported there): absent → `layout-missing` unless optional; case variant → `case-variant`; link, wrong type, unexaminable → `layout-unusable`; a real directory → recurse into its `entries`, then its `members`.
3. `members`: the directory's listing, dot-prefixed names dropped, sorted; each name checked with `isSafeReadSegment` (PD-3; refused → `layout-unusable`, `cannot be examined (EINVAL)`) and `inspect`ed: a real directory → `applyEntries(child, members.entries, name)`; a link or unexaminable → `layout-unusable` (PD-5 b); anything else ignored.

The engine names no layout entry; everything comes from the rule set (guarded, PD-6). Required Knowledge entries are checked for existence and type only, never opened (FR-011). Work: per version folder one `inspect`, one listing and four examinations; per Story folder one `inspect`, one listing and one examination; nothing depends on document size (NFR-2).

### 1.6 Findings, notices, checks and counts (FR-014)

- **Finding:** `{ severity: "error" | "warning", code, path, type?: "file" | "directory", kind?, integration?, reason? }`, where `reason` is the adoption vocabulary `UnverifiableReason` (`symbolic`, `wrong-type`, `case-variant` with name, `cannot-examine` with code, `cannot-read` with code, `parent` with path), a manifest reason text (FR-004), or a discrepancy kind (`not-in-methodology`, `differs-from-methodology`, `not-in-integration`, `differs-from-integration`).
- **Codes** are exactly FR-014's (spec revision 3): errors `manifest-unusable`, `manifest-discrepancy`, `resource-missing`, `resource-unusable`, `layout-missing`, `layout-unusable`, `case-variant`; warnings `resource-modified`, `temporary-file-present`; notices `version-not-bundled`, `integration-not-registered`, `layout-rules-unsupported`, `manifest-unavailable`, `resource-not-examined`, `layout-rule-collision`. No other code is introduced.
- **Notice:** `{ code, check, path?, projectVersion?, bundledVersion?, integration?, names? }`; `check` is one of `recorded-resources`, `bundle-comparison`, `expected-resources`, `knowledge-layout`, `temporary-files`. Only `resource-not-examined` (the recorded path) and `layout-rule-collision` (the folder path, with `names`) carry a path.
- **One reason per skipped check (C-13):** the scopes of PD-5 (e); `manifest-unavailable` only for an unusable manifest, and then alone. The not-verified count equals the number of notices.
- **Counts:** errors, warnings, not verified, recorded resources intact, recorded templates edited, present but not managed.
- **Order:** findings and notices sorted by path (pathless first) in code-unit order, then code, then the fixed check order.

---

## 2. Database & Persistence Changes

None. Validation writes nothing (FR-002). No manifest field, format version, exit code or file is added. The project manifest's meaning is consumed as recorded by Stories 003 and 005 (an unlisted resource is unmanaged, not necessarily absent).

## 3. API & Backend Changes

**Core** (`@rdd-toolkit/core`), new public exports:

```ts
validateProject(request: ValidationRequest): Promise<ValidationResult>
interface ValidationRequest {
  root: string;                                    // absolute, canonical (from resolveWorkingDirectory)
  signal?: AbortSignal;
  integrationSources?: readonly IntegrationSource[];
  methodology?: MethodologyLocation;               // test seam, default the bundled copy
  structureRules?: unknown;                        // test seam, default STRUCTURE_RULE_SETS; always parsed
}
type ValidationResult =
  | { status: "not-initialized"; root: string }
  | { status: "validated"; root: string; projectVersion?: string; bundledVersion: string | undefined;
      findings: readonly ValidationFinding[]; notVerified: readonly NotVerifiedNotice[]; counts: ValidationCounts }
  | { status: "interrupted"; root: string };
```

plus the types `ValidationFinding`, `ValidationFindingCode`, `NotVerifiedNotice`, `NotVerifiedCode`, `ValidationCheck`, `ValidationCounts`. `integrationSources` should hold every registered adapter (PD-8): they define the examinable resource paths. The port gains the internal read-only `digest` operation and the read-path contract (PD-3, PD-9); the port is not a public export. `bundledVersion` is absent only for an unusable manifest (the bundle is then not read).

**Methodology** (`@rdd-toolkit/methodology`), new exports: `STRUCTURE_RULE_SETS`, `STRUCTURE_RULES_FORMAT`, `parseStructureRuleCatalog`, `selectStructureRuleSet`, `structureRuleSetIdentity`, `StructureRuleFormatError`, and the types `StructureRuleSet`, `StructureEntryRule`.

**CLI:** `createValidateCommand({ validate?, adapters? })` exported with the other command factories.

## 4. User Interface Changes (terminal output contract)

### 4.1 Command and help (FR-001)

`rdd validate`: no argument, no command option, `handlesInterruption: true`; summary `Validate the structure of the RDD project in the working directory`. The description says that it checks the project manifest, the methodology and integration files it records, the files the methodology expects and the Knowledge layout the installed methodology prescribes; that it reports every problem found and changes nothing; that a modified methodology document or skill is a warning and an edited template is not reported; and that it does not read documents or judge Story status or workflow progress. No hint promises repair. Global help lists `validate`; the exit-code table is unchanged.

### 4.2 Report (stdout)

```text
Project root: <root>
Errors:
  <path>  <code>  <message>
      <hint>
Warnings:
  <path>  <code>  <message>
      <hint>
Not verified:
  <code>  <message>
  <path>  <code>  <message>     (resource-not-examined, layout-rule-collision)
Summary:
  Errors: <n>
  Warnings: <n>
  Not verified: <n>
  Recorded resources intact: <n>
  Recorded templates edited: <n>
  Present but not managed: <n>
No errors found.                       | <n> error(s) found.
<n> check(s) could not be performed.   (only when a notice exists)
Structural validation only: document content, Story status and workflow progress were not examined. Validation does not certify that the project is complete, consistent, current or ready for development.
```

Empty sections are omitted; path and code columns are padded within each section; a directory path ends in `/`; every filesystem-derived value, including the root in the header, passes through `display` (PD-11), so each diagnostic is one line. The verdict, the count line and the fixed statement are the exact strings of FR-015. A result with notices is never called valid or clean.

**Message and hint gist** (exact wording fixed by goldens):

| Code | Message | Hint |
|---|---|---|
| `manifest-unusable` | `the project manifest cannot be used: <reason>` (init's reason text, or the structured reason for `.rdd/`) | restore it from your own backup if you have one; the Toolkit does not repair it |
| `manifest-discrepancy` | the record is not part of / differs from the bundled methodology `<v>` (or integration `<id>`); a record outside the methodology's resources is not examined (PD-8) | the manifest may have been edited by hand |
| `resource-missing` | `<kind>` file is missing | restore the file if the project should have it |
| `resource-unusable` | `<kind>` file: `<reason>` | replace it with a regular, readable file at this exact path |
| `resource-modified` | `<kind>` file differs from what was recorded | expected if you customized it on purpose (never "restore") |
| `layout-missing` | the methodology `<v>` layout requires this file / directory | create it if the project follows the methodology's layout |
| `layout-unusable` | `<reason>` | replace it with a real file / directory at this exact path |
| `case-variant` | `an entry differing only by letter case exists: "<name>"` | rename it to the exact expected name |
| `temporary-file-present` | a temporary file of `rdd init` or `rdd adopt`; it may be left over from an earlier run or belong to an operation running now | confirm that no `rdd init` or `rdd adopt` is running in this project before deciding what to do with it |
| `version-not-bundled` | the project uses methodology `<p>`, the Toolkit bundles `<b>`; no baseline for `<p>`, so `<check>` was not performed; nothing is migrated | — |
| `integration-not-registered` | integration `<id>` has no registered adapter; its contribution and expected files were not compared (its recorded files at examinable paths were checked) | — |
| `resource-not-examined` | the manifest records this path, but it is not a resource location of the bundled methodology `<b>` or of a registered integration, so it was not examined | — |
| `layout-rule-collision` | the folder's name makes required entries collide (`<names>`), so they were not checked | — |
| `layout-rules-unsupported` | no structural rules support methodology `<p>`; the Knowledge layout was not checked | — |
| `manifest-unavailable` | `<check>` was not performed because the project manifest cannot be used | — |

No message prints a checksum, a size, file content or an absolute path other than the header (NFR-4).

### 4.3 Outcomes and exit codes (FR-016, FR-017)

| Outcome | stdout | stderr | Exit |
|---|---|---|---|
| No error (warnings and notices allowed) | the report | — | 0 |
| One or more errors | the report | `rdd: error: validation found <n> error(s)` | 1 |
| Not initialized | — | `rdd: error: the working directory is not an initialized RDD project. Run "rdd init" to start a new project, or "rdd adopt" to attach an existing one.` | 1 |
| Unusable working directory, root, bundled methodology or rule catalog | — | the existing messages, or `the bundled structural rules cannot be used: <reason>` | 1 |
| Usage error | — | the CLI's usage messages and `Run "rdd validate --help" for usage.` | 2 |
| Interrupted | — (no partial report) | `rdd: error: validation was interrupted` | 130, or termination by SIGTERM |

---

## 5. Cross-Cutting Requirements

| Obligation | How it is satisfied |
|---|---|
| Local-first, no network, no child process (FR-002, NFR-5) | Core and CLI guards (existing); validation runs no process; child-process tests with a tripwire `claude` on `PATH` and an empty `PATH` |
| Version control independence | no `.git` path literal (guard); runtime trace names no `.git`/`.gitignore`; identical results with and without `.git` |
| Methodology authority (FR-009) | the layout is data in the methodology package; the validation implementation names no layout entry (guard) |
| Filesystem truth, knowledge integrity (FR-002, BR-5) | read-only port operations only (guard); snapshots before and after every outcome; no repair, no write, no temporary file |
| Shared Core (FR-018) | all logic in Core; the CLI only parses, calls and formats; a test compares CLI output with formatting of Core's result |
| Project isolation, filesystem safety (FR-012, NFR-3) | the read-path containment contract of PD-3 (absolute paths, separators, traversal and normalization refused; strict write paths unchanged); no link followed; unreadable directories, link loops and long paths give findings, never a stack trace |
| Manifest trust boundary (FR-002, FR-011, C-10) | PD-8: only the manifest and examinable resource paths are opened; a recorded path outside them is never touched, for every methodology version |
| Bounded resources (NFR-2, C-9) | PD-9: fixed 64 KiB hashing buffer and a one-byte probe; no allocation proportional to a recorded or actual size |
| One-line diagnostics (FR-015, C-12) | PD-11: every filesystem-derived value escaped |
| Independent versioning | no methodology version introduced; the `2.0.0` identity and ledger are untouched (PD-1, PD-2, anchor tests unchanged) |
| Agent independence | adapters supply pure contributions only; no agent is run or needed |
| Distribution integrity | the rules ship inside `@rdd-toolkit/methodology`'s `dist`; `install.test.ts` runs the installed `rdd validate` (§6.3) |
| Privacy (NFR-4) | no content, checksum or absolute path beyond the header; output scan in process tests |
| Data | the project manifest and the project's methodology and integration files (read for comparison, never copied, printed or persisted); names inside `knowledge/ongoing/`. Classification: none defined |
| Registries | no new Issue; `Q-002` reused; `Q-004` lesson applied (SC-005) |
| Product Methodology, Show-Runners | none apply |
| Not applicable | persistence, migration, UI beyond the terminal, mobile, secrets, accounts |

Fundamental statements that Reconcile must update (not changed now): `product/cli.md` (five commands, guard list, "validation does not exist yet"), the limitation lines of `product/project-initialization.md`, `product/project-adoption.md` and `product/agent-integrations.md`, a new `product/project-validation.md`, `technical/project-initialization.md` (the port's read-path contract, `digest`, the shared pattern, the manifest reading), `technical/workspace-architecture.md`, `testing/test-infrastructure.md`, `methodology/distributed-methodology.md` (the rule sets, their gate and anchor), and the Fundamental README.

---

## 6. Test Scenarios & Verification

### 6.1 Test Pyramid classification

**User-Facing Feature** (a new CLI command and its report), as for Stories 003 to 005: typecheck, unit, integration (in-process and child-process) and guard tests, and **5 deterministic scenarios** run against the built `rdd` in child processes with temporary fixtures (`apps/cli/test/validate-scenarios.test.ts`). Persistence is touched only as reading, so the Offline / Cross-Cutting bucket is the interruption and read-only scenario. No mobile, browser or simulator surface.

### 6.2 Scenarios

#### SC-001: A valid project, then a repeated run [Happy Path]
- **Target Surface:** built `rdd` in a child process, macOS, Node 24.22.2.
- **Precondition:** an empty temporary directory and an isolated home; `rdd init --agent claude-code` run in it; then a Knowledge tree added: version folders `v1` and `release-3`, each with its same-named hub, `ISSUES.md`, `RELEASE-BLOCKERS.md` and `stories/`; `v1/stories/` with three Story folders (numbers non-sequential, one named `004-a<TAB>b` with a tab character), each with its hub (one empty, one with arbitrary text); `v1/fixes/` with an arbitrarily shaped workspace; `release-3/stories/` empty; a stray file and a `.notes/` directory in `knowledge/ongoing/`.
- **Steps:**
  1. Run `rdd validate` in the project.
  2. Run it again unchanged.
  3. Run it with `--cwd <project>` from another directory, and on a second, identically built project.
- **Expected Result (Pass/Fail Oracle):** every run exits 0 with stdout exactly `Project root: <root>`, the `Summary:` block (0 errors, 0 warnings, 0 not verified, intact = number of manifest records, 0 edited, 0 present but not managed), `No errors found.` and the fixed statement; no `Errors:`, `Warnings:` or `Not verified:` section; empty stderr; runs 1 and 2 byte-identical; the second project's output identical except the header; a snapshot of the project (paths, types, bytes, link targets) and of the home directory unchanged.

#### SC-002: Damage and drift reported together, then fixed by hand [Happy Path]
- **Target Surface:** built `rdd`.
- **Precondition:** the SC-001 project, then: one governing document edited (same size), one template edited, one skill deleted, `CLAUDE.md` edited, `release-3/RELEASE-BLOCKERS.md` deleted, the hub of Story folder `004-a<TAB>b` deleted, `knowledge/fundamental` replaced by a symbolic link to a directory, and a file `.rdd/init-0123456789abcdef.tmp`.
- **Steps:**
  1. Run `rdd validate`.
  2. Restore the skill, the hub, `RELEASE-BLOCKERS.md` and `knowledge/fundamental/` by hand (leave the edits and the temporary file).
  3. Run `rdd validate` again.
- **Expected Result (Pass/Fail Oracle):** run 1 exits 1; stderr `rdd: error: validation found 4 error(s)`; stdout `Errors:` lists, sorted by path, `resource-missing` for the skill, `layout-unusable` for `knowledge/fundamental/` (a symbolic link), `layout-missing` for `RELEASE-BLOCKERS.md` and for the Story hub, whose path is displayed with the tab escaped as `\u0009` on one line (PD-11); `Warnings:` lists `resource-modified` for the governing document and `temporary-file-present` for the temporary file, whose message claims no interruption and recommends no deletion; the edited template and `CLAUDE.md` give no finding and `Recorded templates edited: 2`; `4 error(s) found.`; no checksum, size or content in the output. Run 2 exits 0 with the two warnings only and `No errors found.`; the temporary file still exists; nothing else changed between the runs except the hand restorations.

#### SC-003: A partially adopted project, then another methodology version [Edge Case]
- **Target Surface:** built `rdd`.
- **Precondition:** a temporary project holding the bundled governing documents (one customized), one template absent, the three Knowledge directories, the Claude Code skills absent, adopted with `rdd adopt --confirm --agent claude-code` (the integration recorded with the identical files only).
- **Steps:**
  1. Run `rdd validate`.
  2. Change `methodologyVersion` in `.rdd/manifest.json` to `9.9.9` (still a valid manifest) and run `rdd validate`.
  3. Remove a recorded governing document and run `rdd validate`.
  4. Keeping `9.9.9`, add to the manifest (still valid) a core record `knowledge/notes.md` and an integration `other-agent` recording `.other/rules.md`; create both files with no read permission; run `rdd validate`.
  5. Set `methodologyVersion` back to the bundled version and run `rdd validate`.
- **Expected Result (Pass/Fail Oracle):** run 1 exits 1 with `resource-missing` for the absent template and each absent Claude Code file, no finding for the customized governing document, `Present but not managed: 1`. Run 2 exits 0: no `resource-missing` for unrecorded files, `Not verified:` lists `layout-rules-unsupported` naming `9.9.9` and two `version-not-bundled` notices naming `9.9.9` and the bundled version, `3 check(s) could not be performed.`, and no line says the project is valid or clean. Run 3 exits 1 with `resource-missing` for the removed document and the same three notices. Run 4 exits 1 with the same error, the three notices plus `integration-not-registered` for `other-agent` and `resource-not-examined` for `.other/rules.md` and for `knowledge/notes.md`, `6 check(s) could not be performed.`, and no finding about either file (they were not examined: an examination would have found them unreadable). Run 5 exits 1 with run 1's and run 3's errors plus `manifest-discrepancy` for `knowledge/notes.md` (not examined), and exactly two notices, `integration-not-registered` for `other-agent` and `resource-not-examined` for `.other/rules.md`: `2 check(s) could not be performed.` (C-10, C-13).

#### SC-004: Interruption during a long traversal [Offline / Cross-Cutting]
- **Target Surface:** test-only fixture CLI `validate-paused` (the shipped command over the real engine) and the built `rdd`.
- **Precondition:** an initialized project with one version folder holding 5,000 Story folders, each with its hub; pause point `list:<n>` in the middle of the Story folders.
- **Steps:**
  1. Start `validate-paused`; wait for the handshake; send SIGINT.
  2. Repeat with SIGTERM.
  3. Run the built `rdd validate` on the same project to completion.
- **Expected Result (Pass/Fail Oracle):** step 1 exits 130 and step 2 ends terminated by SIGTERM; both print only `rdd: error: validation was interrupted` on stderr and nothing on stdout; the project snapshot is unchanged after each; step 3 exits 0 with `No errors found.`.

#### SC-005: Not initialized, unusable manifests and invalid input change nothing [Guard]
- **Target Surface:** built `rdd`.
- **Precondition:** temporary directories: empty; project files without `.rdd`; a real empty `.rdd/`; `.rdd/manifest.json` with invalid JSON; `.rdd` as a symbolic link to a valid project's `.rdd`; an isolated home.
- **Steps:**
  1. Run `rdd validate` in each directory.
  2. Run `rdd validate extra`, `rdd validate --fix`, `rdd validate --cwd=` and `rdd validate --help` in the valid project.
- **Expected Result (Pass/Fail Oracle):** the first three exit 1 with exactly the not-initialized message and the init/adopt sentence, no stdout; the invalid JSON and the link each exit 1 with one `manifest-unusable` error (init's reason text, respectively a symbolic-link reason at `.rdd/`), five `manifest-unavailable` notices, `1 error(s) found.` and `5 check(s) could not be performed.`, and are never reported as not initialized; the three usage errors exit 2 with the usage messages before anything is read; `--help` exits 0 with the command help and the unchanged exit-code table. Every directory, a sentinel beside it and the home directory are unchanged after every run (snapshot).

### 6.3 Verification matrix (lower layers)

| Layer | Location | What it proves |
|---|---|---|
| Unit (methodology) | `packages/methodology/test/structure.test.ts` | the format: valid catalog and every refusal of PD-2 with its reason; exact-equality selection (no nearest, no highest); identity determinism; `{member}` scoping; the shipped catalog parses and survives a JSON round trip |
| Guard (methodology) | `packages/methodology/test/boundary.test.ts` | `rule-sets.ts` is literal data (PD-1); existing rules unchanged |
| Gate and anchor (tools) | `tools/methodology/test/distributed-copy.test.ts`, new `accepted-structure-rules.test.ts` | every rule-set version is in the ledger; the bundled version has a set; the accepted `2.0.0` digest |
| Unit (port) | `packages/core/test/project-file-system.test.ts` | PD-3, every row of the read-path contract: accepted names (spaces, non-ASCII, `\` on macOS, leading dots); refused absolute paths, empty, `.`, `..` and NUL segments, trailing and doubled `/`, and a candidate changed by normalization (`EINVAL`, nothing touched); `path.relative` containment; write operations still refuse every non-logical path and behave unchanged for logical ones. PD-9 `digest`: correct SHA-256 for files of 0 bytes, 1 byte, exactly one buffer, 3.5 buffers and one byte more than `limit` (`more`); one read request for a zero-length file and failure for a mode-000 zero-length file; a `limit` of `9007199254740991` on a small file allocates only the fixed buffer (the exported buffer size is asserted and no allocation is sized by `limit`); refusal of links and non-files. The exported temporary-name pattern |
| Integration (Core) | `packages/core/test/validation.test.ts` | FR-003/FR-004 every form (AC-003, AC-004); FR-005 matrix per kind, readability probe with a mode-000 file of equal and different size, links to a file and dangling, case variants on the real and a simulated case-sensitive volume, unverifiable and absent parents (AC-005); FR-006 discrepancies and `integration-not-registered` with a test-only adapter source, with equal and with different versions, and the counting scopes of PD-5 (e) (AC-006); the trust boundary of PD-8: core, registered and unregistered records outside the examinable set (a Knowledge document, `.gitignore`, an arbitrary file), with equal and different versions, never reach the port (recording port), and the runtime consistency check fails for a test catalog whose top-level entry contains a bundled path; PD-9 classification: zero-length records (readable, unreadable, no longer empty), a recorded size of `9007199254740991`, an equal-size file larger than the buffer, a file grown after examination; FR-007 partial adoption (AC-007); FR-013 (AC-011); counts and ordering (AC-012); valid fixtures from `initializeProject` and `adoptProject` (AC-017); freshness across runs (AC-016); refused catalog and unusable bundle are operational failures; `manifest-examination` wrapper unchanged |
| Integration (Core) | `packages/core/test/validation-layout.test.ts` | AC-008: a fictitious version `9.8.7` with a different layout applied by the same code, `2.0.0` not applied to it and vice versa, `layout-rules-unsupported`; AC-009 positives (empty `ongoing/`, `fixes/` present or not, empty `stories/`, several version names, PD-3 names with spaces and non-ASCII) and every negative, PD-5 (b) links and files in member places; PD-10 collisions (a folder `ISSUES` merges, `issues` and `Release-Blockers` give `layout-rule-collision` with neither entry examined and the other entries checked, identical results on the real volume and a simulated case-sensitive port, and a test catalog with a same-name file/directory pair after substitution); AC-017 agreement test (§1.2) |
| Integration (Core) | `packages/core/test/validation-access.test.ts` | AC-010 with the recording port: the exact listings of PD-5 (a), no operation inside `knowledge/fundamental/` or `fixes/`, no Knowledge document opened, recorded files read through `digest` to their recorded size at most (one byte for a zero-length record), `readPrefix` called only with a bound of 1, unrecorded files one byte, no operation on a recorded path outside the examinable set, operation counts linear in Story folders and independent of document size (1 KB vs 5 MB hubs, 500 vs 5,000 folders), the `Q-002` refresh; AC-014 interruption at every n-th operation returns `interrupted` |
| Guard (Core) | `packages/core/test/boundary.test.ts` | PD-6; every existing rule unchanged; existing initialization and adoption tests pass unchanged (AC-008) |
| In-process (CLI) | `apps/cli/test/validate.test.ts`, `validate-output.test.ts` | AC-001 help golden and usage errors before Core is called; the request (all registered sources); goldens for every outcome, verdict, count line and fixed statement (AC-012, AC-013); `display` escaping of every filesystem-derived value (C0, DEL, C1, U+2028, U+2029, `\`) in the header, paths, variant, parent and colliding names, each diagnostic one line (PD-11); no hint names a non-existent command or promises repair; output equals formatting of Core's result for a set of fixtures (AC-015) |
| Child process (CLI) | `apps/cli/test/validate-process.test.ts` | AC-002 runtime trace (no mutating operation, no open with a write flag, no temporary file) for every outcome; AC-010 trace (nothing in `.git` or home); AC-016 determinism across directories; AC-018 environment independence (no `.git`, empty `PATH`, canary variables, no `HOME`) with the environment recorded; NFR-3 unreadable directory, link loop, very long path (findings or a failure message, no stack trace); a project root and folder names containing a tab, a newline and an escape character, displayed escaped (C-12); the trust-boundary trace: a manifest recording `knowledge/ongoing/v1/ISSUES.md` and `.gitignore` leaves neither path in the trace (C-10); terminal check (`script`); no ANSI, no absolute path but the header |
| Guard (CLI) | `apps/cli/test/boundary.test.ts`, `registry`, `help` | PD-6 and the global help listing |
| Installation | `apps/cli/test/install.test.ts` (extended) | the installed `rdd validate` on the project the installed `rdd init` created prints `No errors found.` (the rules ship) |

Permission-based tests are skipped when running as root, as today. No test names a methodology file or a resource count; fixtures derive from `listMethodologyResources`. Parameterized titles carry an index (reporter rule).

### 6.4 Traceability

| Requirement | Verified by |
|---|---|
| FR-001, AC-001 | `validate.test.ts`, help and registry tests, SC-005 |
| FR-002, AC-002, NFR-5 | `validate-process.test.ts` trace, snapshots in SC-001 to SC-005, Core guard |
| FR-003, AC-003 | `validation.test.ts`, SC-005 |
| FR-004, AC-004 | `validation.test.ts` (every form), `validate-output.test.ts`, SC-005 |
| FR-005, AC-005, BR-8 (C-9) | `validation.test.ts`, `project-file-system.test.ts` (`digest`, probe), `validation-access.test.ts`, SC-002 |
| FR-006, AC-006 (C-10, C-13) | `validation.test.ts`, `validation-access.test.ts`, `validate-process.test.ts` trust-boundary trace, SC-003 |
| FR-007, AC-007, BR-2 | `validation.test.ts`, `validation-access.test.ts`, SC-003 |
| FR-008, FR-009, AC-008, BR-4 | `structure.test.ts`, `validation-layout.test.ts`, Core and methodology guards, gate and anchor, SC-003 |
| FR-010, AC-009, BR-1, BR-7, BR-9 (C-11) | `validation-layout.test.ts`, SC-001, SC-002 |
| FR-011, AC-010, NFR-2 (C-9, C-10) | `validation-access.test.ts`, `validate-process.test.ts`, SC-003 |
| FR-012, NFR-3 | `project-file-system.test.ts` (read-path contract), `validation.test.ts`, `validation-layout.test.ts`, `validate-process.test.ts`, SC-002, SC-005 |
| FR-013, AC-011 | `validation.test.ts`, `validate-output.test.ts`, SC-002 |
| FR-014, FR-015, AC-012, BR-3, BR-5, BR-6, NFR-4 (C-12, C-13) | `validate-output.test.ts` goldens and `display`, `validate-process.test.ts` output scan and control-character names, SC-001 to SC-003 |
| FR-016, AC-013 | `validate.test.ts`, SC-001 to SC-005 |
| FR-017, AC-014, NFR-6 | `validation-access.test.ts` (n-th operation), SC-004 |
| FR-018, AC-015 | `validate.test.ts` (Core vs CLI), guards |
| FR-019, AC-016, NFR-1 | `validation.test.ts`, `validate-process.test.ts`, SC-001, SC-002 |
| AC-017, NFR-8 | `validation.test.ts`, `validation-layout.test.ts` agreement, SC-001, install test |
| AC-018, NFR-7 | `validate-process.test.ts` (environment recorded with the evidence) |

### 6.5 Gates during `/rdd-implement`

Per Parent Slice: build, typecheck, lint, then the slice's recorded tests through `npm test -- --workspace …` for the changed workspace and its dependents (`methodology` → `schemas`, `core`, `agents`, `cli`, `studio`, `methodology-tools`). Every existing initialization, adoption and manifest-reading test must pass unchanged (AC-008). Before the commit: the applicable Onion; before a push (only on the PO's authorization): `npm test`.

**Final Story verification gate (correction 8)**, after the last Parent Slice and before `/rdd-implement` reports the Story implemented, **independently of any commit or push**: `npm run build`, `npm run typecheck`, `npm run lint` and the full recorded `npm test` across every workspace, all passing, with the results recorded in `tests/status/TEST-STATUS.md` and the run's revision and working-tree state cited in the Story execution record. A failure here is handled under the circuit breaker; the Story is not presented for Reconcile until this gate passes.

The 5,000-folder fixtures keep the suite bounded (the measured duration is recorded); a full suite or Onion estimated over ten minutes is asked first. Two-strike circuit breaker as in `TEST_METHODOLOGY.md` §4.

---

## 7. Delivery Boundaries (input for `/rdd-tasks`)

1. **Structural rules as data** (`@rdd-toolkit/methodology`): format, parser, selection, identity, the `2.0.0` set, the methodology guard, the tools gate and anchor. No user-visible change. Precedes 3.
2. **Core validation of the project contract**: the port's read-path contract (PD-3), `digest` (PD-9) and the shared pattern, the manifest reading split, `validateProject` with FR-003 to FR-007 and FR-013, the examinable set and trust boundary (PD-8), the result model and counting scopes (PD-5 e), interruption, Core guard. Depends on 1 (the engine parses the rule catalog before any layout work).
3. **Knowledge layout engine** (FR-008 to FR-012) in Core, including the collision grouping (PD-10), with its access tests. Depends on 1 and 2.
4. **`rdd validate`** (user-facing): command, output with `display` (PD-11), CLI guards, fixtures (`fs-trace` flags, `validate-paused`), process tests, SC-001 to SC-005, install extension. Depends on 2 and 3.

Show-Runner review: none applies (no profiles).

## 8. Potential Risks & Mitigations

| Risk | Mitigation |
|---|---|
| PD-3 and PD-9 change the port shared with the two writing commands | write operations keep the strict rule and are not modified; the read-path contract is one function with a test per threat; `digest` is read-only and imports no new filesystem function; every init and adoption test runs unchanged |
| A hand-edited manifest steers validation to prohibited paths | PD-8: the manifest never widens the examinable set; recording-port and runtime-trace tests with Knowledge, version-control and arbitrary records, for equal and different versions |
| Resolving every registered source on every run (PD-8) | 16 verified resources today; an unusable bundled skill fails the run with exit 1, as FR-016 provides; measured duration recorded |
| Huge or malformed recorded sizes | PD-9: fixed buffer and one-byte probe; tests at `9007199254740991` |
| Escaping changes how unusual names look | PD-11: one reversible, documented rule; goldens; `init` and `adopt` output unchanged |
| A version folder named like a registry in another case | PD-10: deterministic `layout-rule-collision`, never a false error; same result on every volume |
| The rule data is mistaken for logic, or drifts after acceptance | literal-data guard and JSON round trip (PD-1); anchor digest and ledger gate (PD-2) |
| A methodology version is approved later without rules | the gate "the bundled version has a rule set" fails until the PO decides its rules |
| The `knowledge\/` methodology guard pattern does not match single segments | reported in PD-1; the guard is unchanged and its intent is unaffected |
| 5,000-folder fixtures slow the suite | built once per file; the measured duration is recorded; the Onion budget rule applies |
| Wording for Studio lives in the CLI (PD-4) | the structured result is complete; sharing the wording is later work |
| Concurrent writers or swaps between examinations | out of scope by C-6/NFR-3; the result describes each path at the moment it was examined |
| Rules modified in an installed package | not detected at run time (PD-2): runtime validation catches malformed data only; the fingerprint is a repository gate. Consistent with the model: the Toolkit is not a security boundary against actors who can write to its files |
| Case-sensitive volumes | the shared `examineEntry` rule plus a simulated case-sensitive port, as in Story 005; no real volume claimed |
| Platform | macOS, Node 24.22.2 only (NFR-7) |

**Sandbox: recommended Skipped.** The surface is a plain-text terminal report with no interactive flow or visual design to prototype; output is fixed by goldens and scenarios. Nothing a Sandbox prototype could validate is not better validated by those tests.
