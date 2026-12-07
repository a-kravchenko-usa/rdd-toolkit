# 005-existing-project-adoption — Technical Plan

**Revision 2 (2026-12-06), approved.** Revision 1 was approved by the Product Owner on 2026-12-06 (architecture, PD-1 to PD-6, SC-001 to SC-005, delivery boundaries, Sandbox skip) subject to six corrections, applied here: (1) blocking findings are determined before the manifest is constructed or serialized (§1.3); (2) the fixed managed-resources statement replaces the "Adoption is partial" line (§4.2); (3) every Parent Slice gate runs build, typecheck, lint and recorded tests, including dependent workspaces (§6.5); (4) PD-6 separates runtime, static-guard and environment-independence evidence (§0, §6.4); (5) the downstream contract says an unlisted resource is unmanaged, not necessarily absent (§2); (6) recognition refusal is described by the D-1 rule only (§8). The specification was clarified accordingly as `01-spec.md` revision 3 (C-9 to C-13), with identifiers preserved. The plan covers 20 FR, 18 AC, 9 BR and 8 NFR.

Inputs read: the Story hub and `01-spec.md`; `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `tests/README.md`; every Fundamental file named in the hub's tags plus `technical/build-and-tooling.md` and the Fundamental README; the v1 Issue and Release Blocker indexes; the Story 004 plan (structure and conventions); and the code of `packages/core/src/initialization/`, `packages/schemas/src/project.ts`, `apps/cli/src/commands/`, `packages/agents/src/registry.ts` and `claude-code.ts`, the Core, CLI and methodology-tools guards, `apps/cli/test/fixtures/test-cli.mjs` and `fs-trace.mjs`.

Product Methodology: `PRODUCT_METHODOLOGY.md` holds only its heading, so no obligation applies and none adds work, checkpoints or verification. Show-Runners: `knowledge/fundamental/show-runners/` does not exist, so no brief and no review apply. Issues: none new. `Q-002` (Resolved) governs the listing rule reused here; `Q-003` (Open) is context for FR-017 only; no Known Behavior applies.

Recorded test evidence (inspected before selecting checks): the last full `npm test` (2026-12-06) passed every current test (1,123 tests, `testing/test-infrastructure.md`). `tests/status/TEST-STATUS.md` holds two `failed` latest rows; both belong to identities that no longer exist (`CLI boundary (guard) > ships no commands in this Story`, and the earlier title of the read-only-root test in `initialization.test.ts`), so they are stale rows, not current failures. The suites this Story touches (Core initialization, CLI `init`/`agent`/help/boundary/side-effects/install, Agents conformance and `claude-code`) are all passing at their last execution.

---

## 0. Planning Decisions (approved by the Product Owner, 2026-12-06)

These are the points where the plan interprets the specification or changes a guard. Everything else in this plan is routine implementation within the approved scope. The Product Owner approved every recommendation below on 2026-12-06.

### PD-1 An invalid existing manifest ends the run at once, as in `rdd init`

**Case.** `.rdd/manifest.json` exists but is invalid (for example it is not valid JSON) *and* no governing document matches. FR-008 says blocking findings are "reported together", and lists the invalid manifest under item 1. FR-016 says the manifest is examined first "as `rdd init` does", and `rdd init` stops at an invalid manifest with `existing project manifest ".rdd/manifest.json" is invalid: <reason>; nothing was changed`, reading nothing else.

**Recommendation.** An invalid existing manifest (including one that cannot be examined or read) is an immediate operational failure with exactly `rdd init`'s message: nothing else is examined, the bundled methodology is not read, exit 1. The other item-1 findings (`.rdd` a file or a symbolic link, a case-only variant such as `.RDD` or `.rdd/Manifest.json`, an entry that cannot be examined) are collected and reported together with item 2. Reason: a broken manifest means the Toolkit's own state is broken; reporting the methodology around it would invite a confirmed run that cannot succeed, and the message already ends with "nothing was changed", so combining it with item 2 would print that twice. AC-007 is satisfied either way. Alternative: catch the failure and list it as one item-1 line among the others.

### PD-2 Guard changes (NFR-5 requires raising them)

No prohibition is relaxed, the filesystem port and its allowed operations are unchanged, and no new module may import the filesystem.

| Guard | Today | Change |
|---|---|---|
| CLI (`apps/cli/test/boundary.test.ts`) | ships exactly `agent`, `agents`, `init` | ships exactly `adopt`, `agent`, `agents`, `init` |
| Core (`packages/core/test/boundary.test.ts`) | exactly two initialization entry points: `initializeProject`, `readProjectManifest` | exactly three: `adoptProject`, `initializeProject`, `readProjectManifest` (the name filter is extended to `adopt`, so the list is asserted, not merely unmatched) |
| Core, read-only modules | `project-manifest.ts` and `manifest-examination.ts` use no mutating port operation | adds `adoption-inspection.ts` and the shared `entry-examination.ts` (a strengthening) |
| CLI, no environment read | — | new rule: the adopt command files contain no `process.env` (a strengthening; Core's existing rule already covers all of `src/initialization/`) |

### PD-3 The Claude Code pointer statement comes from the adapter

FR-017 requires the report to say that the Toolkit's pointer is not in place, so whether Claude Code loads the project's `AGENTS.md` is the user's responsibility. Neither Core nor the CLI may know what `CLAUDE.md` means to Claude Code (agent independence), and the methodology-tools guard forbids naming `AGENTS.md` in any runtime source except the two existing declarations in `claude-code.ts`.

**Recommendation.** Add one optional, pure member to the Agent Adapter Contract: `unmanagedNote?(path: string): string | undefined`, returning a sentence for a contributed file whose being unmanaged has a consequence the user must know. The Claude Code adapter returns, for its pointer path only, `the Toolkit's pointer is not in place, so whether Claude Code loads the project's AGENTS.md is your responsibility`, building the file name from the existing `POINTER` declaration (so the guard is unchanged). The test-only adapters omit it, which proves the member is optional (AC-010(e)). Alternative: a generic CLI sentence for every non-identical integration file of kind `template`, which ties a Claude Code meaning to a kind and does not name the file the pointer imports.

### PD-4 Report wording (OQ-4)

The complete output contract is in §4. It keeps the fixed messages of FR-008, FR-016 and FR-019, and phrases the summary so that the methodology version is the comparison baseline, never a certification of the project (C-3): `Adopted: 14 resources recorded as identical to the bundled methodology 2.0.0; 3 not managed.`

### PD-5 Refusals print the inspection on stdout; failures do not

A refused run (report or `--confirm`) prints the inspected entries on stdout and the blocking findings on stderr, because the listing *is* the explanation. A failure or interruption while writing prints only the stderr report, exactly as `rdd init` does, because the cause is the write, not the project's content. (A refused `rdd init` prints nothing on stdout; adoption deliberately differs here.)

### PD-6 How AC-017 is verified (approved 2026-12-06)

AC-017 (spec C-13) is verified by three distinct kinds of evidence, and each claims only what it shows:

| Kind | Evidence | What it shows | What it does not show |
|---|---|---|---|
| **Runtime trace** | the `fs-trace.mjs` preload records every filesystem path the `rdd` process names | no access to `.git` or `.gitignore`, and nothing outside the inspected paths and permitted listings | anything about network, processes or environment |
| **Runtime behavior** | a tripwire `claude` on `PATH` that leaves a marker if executed; a standard-input pipe that is never written | the agent executable is never executed; the run never waits on standard input | that no *other* child process is started |
| **Static guards** | Core and CLI source guards (no network or child-process imports, no `process.env`, no standard-input access in the adoption sources) | the adoption code contains no such operation | runtime behavior of Node or dependencies |
| **Environment independence** | identical results with and without `.git`, with an empty `PATH`, with differing canary environment values and without `HOME` | the results do not depend on those inputs | that no environment variable is read |

No runtime trace of network use, of child processes other than the agent executable, or of environment reads is built or claimed. Test names and Story evidence will use these categories.

### Decisions within authority (recorded, no approval sought)

- The temporary file keeps the existing name form `.rdd/init-<16 hex>.tmp`: the port is reused unchanged, so its exclusivity, ownership records and guard stay exactly as verified. The name appears to the user only in a leftover warning.
- The `--confirm` run reads the Toolkit version before calling Core, in both modes, exactly as `rdd init` does (the request is validated the same way).
- Core accepts integrations for adoption only as integration sources (the form the shipped CLI uses); the data-list form of `initializeProject` is not duplicated.

---

## 1. Architecture & Domain Changes

### 1.1 Component responsibilities

| Package | Responsibility in this Story |
|---|---|
| `@rdd-toolkit/core` | The whole adoption behavior: manifest examination, verified bundled read, source resolution, inspection and classification, recognition, manifest construction, the confirmed write through the existing write path. One new public entry point, `adoptProject`. |
| `@rdd-toolkit/agents` | Unchanged sources (`agentIntegrationSources`). The optional `unmanagedNote` member (PD-3) and its Claude Code implementation. |
| `@rdd-toolkit/cli` | The `adopt` command: argument parsing (reusing `parseAgentSelection`), reading the Toolkit version, calling `adoptProject`, formatting the structured result. No `.rdd` or manifest literal, no filesystem access. |
| `@rdd-toolkit/schemas` | Unchanged. The manifest format stays 1; an integration with empty `resources` already validates (a test confirms it, §6.3). |
| `@rdd-toolkit/methodology` | Unchanged. |

### 1.2 Core refactoring that shares, rather than duplicates, initialization (NFR-5)

Pure moves inside `packages/core/src/initialization/`, with no change to any behavior, message or result of `rdd init`. Every Story 003 and 004 test must pass unchanged (AC-018); `runInitialization` stays exported from `engine.ts`, which the existing tests and the fixture CLI import.

| New module | Moved from | Content |
|---|---|---|
| `bundled.ts` | `engine.ts` | `readBundled` (the verified read and its `the bundled methodology cannot be used: …` failure), `resolveSources`, `validateIntegrationContent`, `manifestIntegrations` and the core resource-record builder |
| `apply.ts` | `engine.ts` | `apply`, `installFile`, `checkParents`, `removePendingTemporaries`, `ApplyFault`, the interruption marker, the failure reasons and `describeError`, the labels and attribution helpers. `apply` already takes any plan of `create`/`unchanged` entries and their bytes, so adoption calls it with its two entries and inherits the commit point, parent re-checks, ownership-checked cleanup and failure classification unchanged |
| `entry-examination.ts` | `plan.ts` (`classifyExisting`, first half) | `examineEntry(fileSystem, listings, entry, names, hasChildren)`: the case-variant check against the parent's listing, `inspect` without following links, the `Q-002` refresh when the filesystem contradicts the listing, the symbolic-link and type checks, and the children listing of an existing directory that has planned children. It returns `absent`, `problem` (reason `symbolic`, `wrong-type`, `case-variant` or `cannot-examine`, with detail), `directory`, or `file` with its size. It reads no file content |

`plan.ts` keeps `classifyPlan`; its `classifyExisting` becomes `examineEntry` followed by the existing content decision (`readPrefix(path, expected + 1)` and byte comparison), so `rdd init`'s reads are unchanged. `engine.ts` keeps `validateRequest` and `runInitialization`.

### 1.3 Core: the adoption procedure (`adoption.ts`, `adoption-inspection.ts`)

`adoptProject(request)` binds the existing Node port to `request.root` and calls `runAdoption(request, fileSystem)` (the test seam, like `runInitialization`). Every call inspects afresh (BR-6); nothing is cached between calls.

```ts
interface AdoptionRequest {
  root: string;                 // canonical absolute project root
  toolkitVersion: string;       // recorded in the manifest
  confirm?: boolean;            // write the manifest when nothing blocks (D-2)
  integrationSources?: readonly IntegrationSource[];
  signal?: AbortSignal;         // cooperative interruption, up to the commit point
  methodology?: MethodologyLocation; // tests only
}
```

**Procedure (order is part of the contract):**

1. **Request validation** (`validateRequest` rules plus `confirm` boolean): a malformed request is a plain `Error` (programming error), as in init.
2. **Manifest examination** (`examineManifest`, shared, FR-016): a valid manifest returns `already-initialized`; nothing else is examined, the bundled methodology is not read, no source is called. An invalid manifest throws `rdd init`'s operational failure (PD-1).
3. **Verified bundled read** (`readBundled`): `governing` and `template` resources, and every kind only when a source is present (as init).
4. **Source resolution** (`resolveSources`): an adapter contribution that cannot be computed fails here with its operational failure, after the manifest examination and before any methodology path of the project is examined, as in init (FR-017).
5. **Inspection** (`adoption-inspection.ts`, read-only, §1.4).
6. **Recognition** (D-1): the number of `governing` entries classified `identical`.
7. **Blocking findings** (FR-008, C-9), from the inspection alone, in order: item 1, the manifest-path conflicts (§1.4); item 2, `methodology-not-recognized` when step 6 counted zero, with `noneFound` true when every `governing` entry is `absent`.
8. **Interruption check:** an aborted signal returns `interrupted` with nothing created.
9. **Mode:** without `confirm`, return `inspected` (the report's counts come from the inspection). With `confirm` and a blocking finding, return `refused` (nothing written, not even `.rdd/`). Up to this point no manifest has been constructed or serialized, so an unrecognized or blocked project always gets its inspection and refusal report, whatever the manifest would have been.
10. **Manifest construction** (FR-010, FR-011), only for a confirmed run with no blocking finding: `formatVersion` 1, the bundled version, the Toolkit version, `resources` = the core entries classified `identical` with the bundled kind, size and SHA-256 (the same record builder init uses), `integrations` = one record per selected source, sorted by id, holding only its `identical` files (kind from the contribution); `[]` without sources. Serialized with `serializeProjectManifest`. Because the records and the serializer are init's, a fully identical project yields init's exact bytes (FR-011).
11. **Write** (`apply`, shared): the plan is `.rdd` (`create` when absent, `unchanged` when present) and `.rdd/manifest.json` (`create`), with the manifest bytes. Its `initialized` result becomes `adopted`; `failed` and `interrupted` map one to one.

**Results** (discriminated on `status`, Core prints nothing):

| Status | Carries | When |
|---|---|---|
| `already-initialized` | `methodologyVersion` (the recorded one) | step 2 |
| `inspected` | `inspection` | report mode, with or without blocking findings (no manifest constructed) |
| `refused` | `inspection` | `--confirm` with a blocking finding (no manifest constructed) |
| `adopted` | `inspection`, `created` (labels, path order), `leftovers` | the manifest was published (the commit point) |
| `failed` | `failure` (`path`, `reason`), `created`, `leftovers` | before the commit point |
| `interrupted` | `confirm`, `created`, `leftovers` | before the commit point |

`inspection` holds: `methodologyVersion` (bundled); `resources` (core file entries, path order); `integrations` (`{ id, files }`, by id, files in path order); `structure` (the three knowledge directories); `manifestPath` (the `.rdd/` and `.rdd/manifest.json` entries); `blocking` (the ordered findings). A file entry is `{ path, kind, state, reason?, integration? }`; a directory entry `{ path, state, reason? }`. Nothing about a non-identical file other than its path, kind, state and reason is retained (no size, no checksum, no bytes).

### 1.4 Inspection and classification (FR-005 to FR-007, FR-009)

**Planned set.** Exactly: the core `governing` and `template` resources (from the bundled list, never names); each selected integration's directories and files (from its contribution); `PROJECT_DIRECTORIES` (the three knowledge directories and `.rdd`); and `PROJECT_MANIFEST_PATH`. The set is validated with the shared `orderPlannedEntries` (every ancestor planned, no duplicate or case-only clash), so it is walked in code-unit path order, parents first.

**Walk.** For each entry, in path order:
- If its parent directory was classified **absent**, the entry is **absent** without any filesystem operation (an absent directory contains nothing).
- If its parent was classified as a **problem** (unverifiable or a manifest-path conflict), the entry is **unverifiable** with reason `parent` (its parent's label), without any filesystem operation. Paths beneath a symbolic link are therefore never examined, because `lstat` on them would follow the intermediate link.
- Otherwise `examineEntry` runs with the parent's names-only listing (root, `knowledge/`, `.rdd/`, `.claude/`, `.claude/skills/` and each existing skill folder, each listed at most once per run through the shared listing cache, plus the single `Q-002` refresh). A directory is listed only when it has planned children, so `knowledge/fundamental/` and `knowledge/ongoing/` are examined as paths and never listed, opened or traversed (FR-007, FR-014).

**File states** (core and integration files, FR-006):

| Examination | State | Reason text |
|---|---|---|
| nothing there, no case-only variant | `absent` | — |
| regular file, size differs from the bundled size (including empty) | `customized` | — (not read) |
| regular file, equal size: `readPrefix(path, bundledSize)`, bytes equal | `identical` | — |
| regular file, equal size, bytes differ (including a CRLF variant of equal length) | `customized` | — |
| symbolic link (to a file, to a directory, dangling) | `unverifiable` | `a symbolic link (not followed)` |
| directory or other non-file | `unverifiable` | `a directory or other non-file` |
| case-only variant in the parent's listing (even when the exact name also exists) | `unverifiable` | `an entry differing only by letter case exists: "<name>"` |
| `lstat` or the listing fails | `unverifiable` | `cannot be examined (<code>)` |
| equal size, the read fails | `unverifiable` | `cannot be read (<code>)` |
| parent unverifiable | `unverifiable` | `its parent "<dir>/" is not a verifiable directory` |

A file is never read beyond its bundled size, and a file whose size differs is never opened (NFR-2).

**Directory states** (the three knowledge directories, FR-007): `present` (a real directory), `absent`, or `unverifiable` with the reason texts above (`a file or other non-directory` for the type case). Integration directories are examined only as parents and are not reported.

**Manifest path** (FR-008 item 1, init's reasons and texts): `.rdd` absent or a real directory is not blocking; a symbolic link, a non-directory, a case-only variant or an entry that cannot be examined (including a `.rdd/` that cannot be listed) is a blocking conflict with `rdd init`'s conflict text (`conflictText`). `.rdd/manifest.json` must be free: a case-only variant or an entry that cannot be examined is a blocking conflict with init's text; anything found there at this step (possible only if a concurrent run published a manifest after step 2) is blocking with init's reason `an entry appeared at this path after planning (EEXIST)`, and a rerun reports the project as already initialized.

**Recognition is the only content rule** (BR-2, BR-4): no document is interpreted; only paths, kinds, sizes and bytes of distributed resources are compared.

### 1.5 Agents (PD-3)

- `AgentAdapter` gains the optional `unmanagedNote?(path: string): string | undefined`. It is pure, deterministic and defined only for paths of the adapter's own contribution.
- `claudeCodeAdapter.unmanagedNote` returns the FR-017 sentence for `CLAUDE.md` and `undefined` for every other path. The file name the pointer imports is derived from the existing `POINTER` declaration, so `packages/agents/src/claude-code.ts` gains no literal that the methodology-tools guard forbids.
- The conformance suite checks the member for every adapter that defines it: pure, no absolute path, `undefined` outside the contribution.

### 1.6 CLI (`apps/cli`)

- `commands/adopt.ts`: `createAdoptCommand({ adopt?, getToolkitVersion?, adapters? })` (the test seams of `createInitCommand`), `handlesInterruption: true`, options `confirm` (boolean) and `agent` (string, `ids`). Order: `parseAgentSelection` (usage errors before anything is read), the Toolkit version, `adoptProject`, the result switch (§4). The initialized-project refusal with `--agent` is raised in the CLI, as `init` does, with init's exact message.
- `commands/adopt-output.ts`: pure formatting, reusing `conflictText` and `leftoverWarnings` from `init-output.ts`.
- `commands/index.ts`: `createAdoptCommand()` is added to `builtInCommands`.
- Global help lists `adopt` first; the command column width is unchanged (`agents` stays the longest name), so existing help assertions hold.
- `apps/cli/test/fixtures/test-cli.mjs` (test-only, not shipped): an `adopt-paused` command over the real `runAdoption` and the existing pausing port (`dir:<n>`, `temp:<n>`, `after-manifest-link`), mirroring `init-paused`.

---

## 2. Database & Persistence Changes

- **Persisted:** `.rdd/manifest.json`, format version 1, unchanged schema, written only by a confirmed, unblocked adoption. A manifest written by adoption is indistinguishable in form from one written by `rdd init` (no marker, FR-010); it may list a subset of the bundled resources and an integration with empty `resources`.
- **Not persisted:** the report, anything about unmanaged files, any absolute path, time, user, host or environment value.
- **Migrations:** none.
- **Downstream contract** (spec FR-010, §11, C-11): the manifest is a record of what adoption verified, not an inventory of the project. An unlisted resource is **unmanaged, not necessarily absent**: it may exist customized, exist identical-but-unverifiable, or be missing. Validation (Story 006) and updates (Story 007) must not infer its state from the manifest; they may independently inspect and classify its actual state. Recorded at Reconcile in Fundamental.

## 3. API & Backend Changes

- New Core export: `adoptProject` and the types `AdoptionRequest`, `AdoptionResult`, `AdoptionInspection`, `AdoptionFileEntry`, `AdoptionDirectoryEntry`, `AdoptionBlocking`, `UnverifiableReason`.
- Agents contract: the optional `unmanagedNote` (PD-3).
- No network API, no configuration, no new exit code.

---

## 4. User Interface Changes (terminal output contract, OQ-4)

General: plain English, no ANSI, deterministic, project-relative `/` paths (a directory ends in `/`); the only absolute path is the stdout header `Project root: <root>`, printed once. Columns are padded to the longest entry in their section; the kind column is 9 characters wide plus two spaces. Sections with no entries are omitted.

### 4.1 Inspection block (stdout; report, refusal and confirmed success)

```
Project root: /Users/dev/project
Bundled methodology: 2.0.0
Methodology resources:
  AGENTS.md                   template   customized
  DEVELOPMENT_METHODOLOGY.md  governing  identical
  PRODUCT_METHODOLOGY.md      template   absent
  TEST_METHODOLOGY.md         governing  unverifiable: a symbolic link (not followed)
Integration claude-code:
  .claude/skills/rdd-fix/SKILL.md  skill     identical
  ...
  CLAUDE.md                        template  customized
Project structure:
  knowledge/              directory  present
  knowledge/fundamental/  directory  present
  knowledge/ongoing/      directory  absent
Project manifest:
  .rdd/               directory  absent
  .rdd/manifest.json  manifest   absent
Notes:
  CLAUDE.md (claude-code): the Toolkit's pointer is not in place, so whether Claude Code loads the project's AGENTS.md is your responsibility.
```

- One `Integration <id>:` section per selected integration, by id. The kind column shows `governing`, `template`, `skill`, `directory` or `manifest`, which is how a customized template is distinguished from a customized governing document or skill (FR-009).
- `Notes:` (omitted when empty), in this order: each adapter note for a non-identical integration file (PD-3); for each selected integration with no identical file, `Integration <id>: no file is identical, so it would be recorded with no resources; that does not make the integration ready to use.` (`is recorded` after a confirmed run).

### 4.2 Outcomes

| Outcome | stdout | stderr | Exit |
|---|---|---|---|
| Report, eligible | inspection block, the managed-resources statement, then the summary line `Report only: nothing was changed. "rdd adopt --confirm" would record <n> resource(s) as identical to the bundled methodology <v>; <m> would not be managed.` | — | 0 |
| Report, blocked | inspection block | blocking report (4.3) | 1 |
| Confirmed, adopted | inspection block, `Created:` (`.rdd/` when created, `.rdd/manifest.json`), `Recorded:` (core paths, then integration paths with ` (<id>)`), `Not managed:` (same form), the managed-resources statement, then the summary line `Adopted: <n> resource(s) recorded as identical to the bundled methodology <v>; <m> not managed.` (`Adopted with integration claude-code: …` when selected) | `rdd: warning: …` lines (init's text) only if a temporary file remains | 0 |
| Confirmed, refused | inspection block | blocking report (4.3) | 1 |
| Already initialized | `Project root:` and `Already initialized with methodology <v>. Nothing was changed: rdd adopt does not update or verify an initialized project.` | — | 0 |
| Already initialized, with `--agent` | — | `rdd: error: the project is already initialized; adding integrations to an initialized project is not supported. Nothing was changed.` | 1 |
| Invalid existing manifest (PD-1) | — | init's message | 1 |
| Failed before the commit point | — | `rdd: error: cannot create "<path>": <reason>`, `Created before the failure:` list or `Nothing was created.`, the temporary-file block if any, `No manifest was written by this run. Run "rdd adopt --confirm" again after resolving the cause.` | 1 |
| Interrupted, `--confirm`, before the commit point | — | `rdd: error: adoption was interrupted`, the same list forms (heading `Created before the interruption:`), the same closing sentence | 130, or termination by SIGTERM |
| Interrupted, report | — | `rdd: error: adoption was interrupted` and `Nothing was changed.` | 130, or termination by SIGTERM |
| Unusable bundled methodology, unknown Toolkit version, uncomputable contribution | — | init's messages | 1 |
| Usage error | — | the CLI's usage messages (`--agent` messages are init's) | 2 |

The managed-resources statement, on every eligible report and every confirmed adoption, whatever is absent (FR-018, BR-9, C-10), placed immediately before the summary line so that the output ends with the counts as FR-018 requires: `Only verified and recorded resources are managed by the Toolkit. Adoption does not certify that the project is complete, consistent or ready for development.` Counts: *recorded* is the number of identical files (core and integrations); *not managed* is the number of customized, absent and unverifiable files. Structural directories and the manifest path are reported but not counted. No output contains file content, a checksum or a size of a user file.

### 4.3 Blocking report (stderr, the message of an operational failure)

```
rdd: error: adoption refused because of 2 blocking findings
  the project manifest cannot be created safely:
    .rdd/: a symbolic link exists
  no governing document matches the bundled methodology 2.0.0, so the methodology this project follows cannot be established:
    DEVELOPMENT_METHODOLOGY.md: customized
    TEST_METHODOLOGY.md: unverifiable: a symbolic link (not followed)
Nothing was changed.
```

When every `governing` resource is absent, item 2 reads: `no RDD methodology was found: none of the bundled methodology's governing documents exists. A new project is started with "rdd init".` (`finding`/`findings` by count.)

### 4.4 Help (`rdd adopt --help`, FR-001)

```
Usage: rdd adopt [options]

Adopt an existing RDD project in the working directory.
Compares the project's methodology files with the bundled methodology and reports
which are identical, customized, absent or unverifiable. By default it only
reports: nothing is created or changed, and a clean report does not guarantee
that a confirmed run will succeed.
With --confirm it inspects the project again and, if nothing blocks adoption,
writes only .rdd/manifest.json (and its folder when absent), recording the identical files.
Nothing else is ever created, modified or deleted: missing files are not created,
and customized files are left as they are and are not managed.
A project that is already initialized is left unchanged.

With --agent <ids> it also examines and records the files of the listed AI agents
(supported: claude-code). Selection is explicit, and adoption never runs an agent.

Options:
  --confirm      Write the project manifest when nothing blocks adoption
  --agent <ids>  Also examine the files of the listed agents (comma-separated; supported: claude-code)

Global options: …
Exit codes: … (unchanged table)
```

The manifest path and the supported ids are rendered from Core's `PROJECT_MANIFEST_PATH` and the adapter registry, not literals (CLI guard).

---

## 5. Cross-Cutting Requirements

| Obligation (`AGENTS.md` §6) | How it is met |
|---|---|
| Local-first | No network, account, database or service; guards unchanged (FR-020, NFR-3). |
| Version control independence | No `.git`/`.gitignore` access or literal; identical results with and without `.git` (AC-017). |
| Methodology authority | Only paths, kinds, sizes and bytes of distributed resources are compared; no document, Story, version or registry is interpreted (BR-4). |
| Filesystem truth | Nothing absent is created, nothing customized is repaired; the manifest lists only verified-identical resources and makes no claim about the rest (BR-1, BR-3, BR-9). |
| Knowledge integrity | The only writes are `.rdd/` and the manifest through the exclusive, non-replacing write path; nothing inside `knowledge/fundamental/` or `knowledge/ongoing/` is opened, listed or counted (FR-012, FR-014). |
| Independent versioning | No migration, no update, no version reasoning; the Toolkit version is recorded, never used (FR-015). |
| Agent independence | Integration files come from the adapter contribution; the note is an optional adapter member; a test-only adapter works without adoption code changes (AC-010(e)). No process runs. |
| Shared Core | All behavior in Core, reusing init's examination, verified read, source resolution, record builders, serializer and write path (§1.2). The CLI parses and formats only. |
| Project isolation | Every path goes through the root-bound port; nothing is written outside `.rdd/`. |
| Sandbox isolation | No Sandbox dependency. |
| Distribution integrity | Unchanged packaging; the installation test exercises `rdd adopt` from the packed chain (§6.3). |
| Open-source accessibility | Unchanged. |

- **Affected data:** the new manifest; the user's files at the inspected paths, read for comparison only (never copied, printed or persisted); the report (paths, kinds, states, reasons).
- **Data classification:** the project defines none.
- **Registries:** none affected at planning; no Issue registered.
- **Product Methodology:** no obligations (empty). **Show-Runners:** none configured.
- **Fundamental updates at `/rdd-reconcile`** (not now): `product/cli.md` (commands, "only command that writes", guards), `product/project-initialization.md` (limitations, the shared write path), `product/agent-integrations.md` (the optional note, adoption of agent folders), a new `product/project-adoption.md` (likely), `technical/project-initialization.md` (shared modules, adoption modules, guards), `technical/workspace-architecture.md` (Core and CLI interfaces), `testing/test-infrastructure.md`, and the Fundamental README index and "Not yet established" list.

---

## 6. Test Scenarios & Verification

### 6.1 Test Pyramid classification

**User-Facing Feature / Multi-Step Flow** (a new command with a report-then-confirm flow that persists a manifest): typecheck, unit, integration (in-process and child-process), guard tests, and **5 deterministic scenarios** at the built-CLI level. There is no UI component layer and no browser or simulator. Persistence is touched, so an Offline/Cross-Cutting scenario (interruption and recovery) is included.

Common conditions for every test: temporary fixture projects built from the bundled resources read through Core's `listMethodologyResources`/`readMethodologyResource` (no test names a methodology file or a resource count), an isolated `HOME`, mock or tripwire executables only, no real project, no Clutchbook, no real agent, no network (NFR-7). Permission tests are skipped when running as root, as today.

### 6.2 Scenarios

#### SC-001: Report, then confirm, on a customized existing project [Happy Path]
- **Target Surface:** built `rdd` (`apps/cli/bin/rdd.js`) in a child process, macOS.
- **Precondition:** a temporary project holding: the bundled `governing` resources with one of them byte-identical and the other customized (when the bundle has more than one); a customized `AGENTS.md` and the bundled `PRODUCT_METHODOLOGY.md`; user files in the root; `knowledge/fundamental/` and `knowledge/ongoing/` with Stories, registries and a released-version snapshot; `.claude/skills/my-skill/SKILL.md` and `.claude/commands/x.md`; no `.rdd/`. A full tree snapshot (names, types, sizes, modes, modification times, digests) is taken.
- **Steps:**
  1. Run `rdd adopt`.
  2. Run `rdd adopt --confirm`.
  3. Run `rdd adopt --confirm` again, then `rdd adopt`, then `rdd init`.
- **Expected Result (Pass/Fail Oracle):** step 1 exits 0; stdout has `Project root:`, every inspected entry with kind and state as in §4.1, the report summary and the managed-resources statement (§4.2); the tree equals the snapshot (no `.rdd/`, no temporary file). Step 2 exits 0; the tree differs from the snapshot only by `.rdd/` and `.rdd/manifest.json`; the manifest parses, has format 1, the bundled methodology version, the Toolkit version, `integrations: []` and `resources` exactly the identical core resources with the bundled size and SHA-256, and none of the customized ones; stdout has `Created:`, `Recorded:`, `Not managed:`, the `Adopted:` summary and the managed-resources statement, and no line claims the project conforms to the methodology. Step 3: each command exits 0 with the already-initialized message (adopt's wording for `adopt`, init's for `init`), and the manifest and tree are byte-identical to after step 2. (AC-002, AC-003, AC-008, BR-9)

#### SC-002: Adopt with Claude Code, then start the agent [Happy Path]
- **Target Surface:** built `rdd` in child processes with a search path holding no `claude` for adoption, then a mock `claude` for the start.
- **Precondition:** (A) a project created by `rdd init --agent claude-code` whose `.rdd/` was then removed, with a copy of its original manifest kept outside it; (B) a project with the bundled `governing` resources identical, every distributed skill identical except one customized, an additional user skill under another name, and a user `CLAUDE.md` with other content; no `.rdd/`.
- **Steps:**
  1. In A, run `rdd adopt --confirm --agent claude-code` with a `PATH` holding only a tripwire `claude`.
  2. In B, run `rdd adopt --confirm --agent claude-code` with the same `PATH`.
  3. In B, run `rdd agent claude-code` with a mock `claude` first on `PATH`.
- **Expected Result (Pass/Fail Oracle):** step 1 exits 0 and the new manifest is byte-identical to the kept original (FR-011). Step 2 exits 0; `CLAUDE.md`, the customized skill and the user skill keep their bytes; the manifest's `claude-code` record lists exactly the identical skills, not `CLAUDE.md` or the customized skill; stdout shows `CLAUDE.md` customized with the pointer note of PD-3. The tripwire left no marker in steps 1 and 2 (no process ran). Step 3: the mock records that it was started with the project root as its working directory, and `rdd agent` exits with the mock's status 0; the test asserts only that the registration check passed, not that Claude Code is available, authenticated or loads any instruction or Skill. (AC-005, AC-010(a, b, c, f, g), FR-017)

#### SC-003: Unmanaged, absent and unverifiable entries, and fresh inspection [Edge Case]
- **Target Surface:** built `rdd` in child processes.
- **Precondition:** a project with one `governing` resource identical, another `governing` resource a symbolic link to an identical file, an `AGENTS.md` of the bundled size with different bytes, no `PRODUCT_METHODOLOGY.md`, `knowledge/` present with `knowledge/fundamental/` a regular file and no `knowledge/ongoing/`, and no `.claude/`; no `.rdd/`. A tree snapshot is taken.
- **Steps:**
  1. Run `rdd adopt --agent claude-code`.
  2. Make `AGENTS.md` byte-identical to the bundled template, and remove the symbolic link.
  3. Run `rdd adopt --confirm --agent claude-code`.
- **Expected Result (Pass/Fail Oracle):** step 1 exits 0; each entry has exactly one state: the link `unverifiable: a symbolic link (not followed)`, `AGENTS.md` `customized`, `PRODUCT_METHODOLOGY.md` `absent`, every Claude Code file `absent`, `knowledge/fundamental/` `unverifiable: a file or other non-directory`, `knowledge/ongoing/` `absent`; the `Integration claude-code: no file is identical …` note and the managed-resources statement appear; the tree equals the snapshot. Step 3 exits 0 and records exactly what is identical at that moment (the identical `governing` resource and `AGENTS.md`; the removed link's path is now reported `absent`), with `integrations` holding `claude-code` with empty `resources`; nothing absent was created (`PRODUCT_METHODOLOGY.md`, the skills, `CLAUDE.md`, `knowledge/ongoing/` still do not exist) the output includes the managed-resources statement and no output describes the project as complete, consistent or ready. (AC-006, AC-010(d), AC-011, AC-015 in part, BR-3, BR-6, BR-9; the third AC-015 edit, an identical file customized, is covered in `adoption.test.ts`)

#### SC-004: Interrupted and failed confirmation, then recovery [Offline / Cross-Cutting]
- **Target Surface:** the test-only fixture CLI command `adopt-paused` (real `runAdoption`, pausing port, handshake file) and the built `rdd`.
- **Precondition:** a recognized project without `.rdd/`; a second recognized project whose root is made read-only.
- **Steps:**
  1. Run `adopt-paused --confirm` paused after creating `.rdd/` (`dir:1`); send SIGINT at the handshake.
  2. Run `rdd adopt --confirm` in the same project.
  3. Repeat steps 1 and 2 on a fresh copy, paused after the manifest's temporary file (`temp:1`), with SIGTERM.
  4. On a fresh copy, run `adopt-paused --confirm` paused at `after-manifest-link`; send SIGINT.
  5. In the read-only project, run `rdd adopt`, then `rdd adopt --confirm`.
- **Expected Result (Pass/Fail Oracle):** step 1 exits 130; stderr is `rdd: error: adoption was interrupted`, `Created before the interruption:` listing `.rdd/` only, and the closing sentence; no manifest exists and no temporary file remains. Step 2 exits 0 with a valid manifest equal to a clean run's. Step 3: the process ends terminated by SIGTERM with the same report form (`.rdd/` listed as created, no manifest), the temporary file removed, and the rerun converges. Step 4 exits 0 with the success report (the commit point holds). Step 5: the report exits 0 and changes nothing; the confirmed run exits 1 with `cannot create ".rdd": read-only file system (EROFS)` or `permission denied (EACCES)`, `Nothing was created.` and the closing sentence, and no `.rdd/` exists. (AC-013, AC-015, FR-019)

#### SC-005: Refusals and invalid input change nothing [Guard]
- **Target Surface:** built `rdd` in child processes.
- **Precondition:** fixtures: an empty directory; an unrelated project; a project whose `governing` resources all exist and are customized; a recognized project with `.rdd` a symbolic link; a recognized project with an invalid `.rdd/manifest.json` (not valid JSON); a project initialized by `rdd init`. A tree snapshot of each.
- **Steps:**
  1. Run `rdd adopt` and `rdd adopt --confirm` in each of the first five fixtures.
  2. Run `rdd adopt --agent claude-code` and `rdd adopt --confirm --agent claude-code` in the initialized project.
  3. Run `rdd adopt extra`, `rdd adopt --confirm=x`, `rdd adopt --confirm --confirm`, `rdd adopt --agent ''`, `rdd adopt --agent Claude-Code` and `rdd adopt --bogus` in the recognized fixture.
- **Expected Result (Pass/Fail Oracle):** step 1: every run exits 1 with nothing written (not even `.rdd/`); the empty and unrelated directories give the no-methodology message naming `rdd init`; the customized one lists each governing resource with its state; the `.rdd` link gives `.rdd/: a symbolic link exists` under the manifest-path item; the invalid manifest gives init's invalid-manifest message (PD-1); each blocking message ends with `Nothing was changed.` Step 2: exit 1 with the initialized-project refusal. Step 3: exit 2 with the CLI's usage messages and `Run "rdd adopt --help" for usage.`. Every tree equals its snapshot. (AC-001, AC-004, AC-007, AC-009)

### 6.3 Verification matrix (lower layers)

| Test file (workspace) | Covers |
|---|---|
| `packages/core/test/initialization*.test.ts`, `project-manifest-read.test.ts` (unchanged) | The §1.2 refactor changes no init behavior: every existing assertion, including the fault and commit matrices in both modes and the access-instrumentation suite, passes unchanged (AC-018, NFR-6). |
| `packages/core/test/adoption.test.ts` (new) | Through `runAdoption` with the real port on temporary directories: the full AC-006 matrix per kind (identical; customized with a different size; same size different bytes; CRLF variant; empty file; absent; link to a file, to a directory, dangling; directory at a file path; case-only variant, also on a simulated case-sensitive volume as in `initialization-conflicts`; unreadable; parent a link); structure states; recognition (none found, all customized, all links or unexaminable, partial, one of two); the manifest content and canonical bytes; FR-011 convergence with `initializeProject` (core only and with a source) byte for byte; an integration with empty `resources`; source order (initialized project calls no source and reads no methodology, shown with a damaged fixture methodology as init does); an uncomputable contribution fails before inspection; every `.rdd` item-1 case and the invalid-manifest failure (PD-1) in both modes; an unrecognized project with no identical resource at all and a blocked project return `inspected` or `refused` with the complete inspection and ordered findings, and the write path is never entered (C-9); fresh inspection between two calls; the race in which a manifest appears after the examination; result shapes. |
| `packages/core/test/adoption-access.test.ts` (new) | An instrumented port records every call: only planned paths are inspected; the listings are exactly the root, `knowledge/`, `.rdd/` and, with the source, `.claude/`, `.claude/skills/` and existing skill folders, each once (plus the `Q-002` refresh when provoked); no inspect, list or read inside `knowledge/fundamental/` or `knowledge/ongoing/`; a differing-size file is never read; an equal-size file is read with `maxBytes` equal to the bundled size; report mode makes zero mutating calls; with 5,000 entries in `knowledge/ongoing/` (including a released-version snapshot) and in `.claude/skills/`, the counts of inspected paths, listings and reads equal a small fixture's (AC-002, AC-012, NFR-2). |
| `packages/core/test/adoption-faults.test.ts` (new) | An injected error at every mutating step (`.rdd/` creation, temporary file, link, removal) with the error codes of the init fault suite; interruption at every step and after the commit point; a parent swapped for a link at each step; leftovers and the commit point; 200 overlapping in-process pairs of adoption with adoption and of adoption with `initializeProject`: at most one manifest, neither run overwrites or truncates the other's entries, each reports only what it created, a rerun converges to a valid manifest (AC-013, AC-014, NFR-4). |
| `packages/core/test/boundary.test.ts` (updated) | PD-2 Core rows; all existing rules unchanged. |
| `packages/schemas/test/project.test.ts` (extended) | A manifest with an integration whose `resources` is empty and a `resources` list shorter than the bundle round-trips canonically (no schema change). |
| `packages/agents/test/claude-code.test.ts`, `contract-conformance.test.ts` (extended) | The `CLAUDE.md` note text and `undefined` for skills and foreign paths; the optional member's conformance rules; the test-only adapters without it (PD-3). |
| `apps/cli/test/adopt.test.ts`, `adopt-output.test.ts` (new, in-process) | Goldens for every row of §4.2 and 4.3, with and without integrations and with a test-only adapter; counts and pluralization; column padding; `Notes:` order; the `--agent` usage errors before any Core call (a spy `adopt` that must not be called); the initialized-project refusal; the Toolkit-version failure; `rdd adopt --help` golden; global help lists `adopt` (AC-001, AC-016). |
| `apps/cli/test/adopt-process.test.ts` (new) | The built `rdd`: determinism across two runs, across `--cwd` spellings, with and without a pseudo-terminal (`/usr/bin/script`), and between equivalent fixtures in two directories with the `Project root:` line excluded; no absolute path outside that line, also in failure messages; stdout/stderr split; exit codes 0, 1, 2, 130 and termination by SIGTERM; `fs-trace.mjs` shows no `.git`/`.gitignore` access and nothing outside the inspected set and permitted listings; identical results with and without `.git`, with an empty `PATH`, with canary environment values and without `HOME` (environment-independence evidence); a tripwire `claude` is never executed and an open standard-input pipe that is never written does not block the run (runtime-behavior evidence); interruption by SIGINT and SIGTERM at each `adopt-paused` point; 30 two-process pairs of adoption with adoption and of adoption with `rdd init` (AC-013, AC-014, AC-016, AC-017, PD-6). |
| `apps/cli/test/side-effects.test.ts` (extended) | `rdd adopt` reports, refusals, usage errors and help change nothing in the project or `HOME` (AC-002, AC-004). |
| `apps/cli/test/boundary.test.ts` (updated) | PD-2 CLI rows; existing prohibitions unchanged. |
| `apps/cli/test/install.test.ts` (extended) | From the packed chain installed offline: `rdd adopt --confirm` on a stripped `rdd init` project yields the original manifest bytes, identical to the repository build (distribution integrity). |
| `apps/cli/test/adopt-scenarios.test.ts` (new) | SC-001 to SC-005. |
| `tools/methodology/test/boundary.test.ts` (unchanged) | Still passes: no new runtime literal names a development-copy file. |

### 6.4 Traceability

| Requirement | Verification |
|---|---|
| FR-001 / AC-001 | `adopt` and `adopt-output` (help, usage), SC-005 step 3, CLI guard |
| FR-002 / AC-002 | SC-001 step 1, `adoption-access` (zero mutations), `side-effects` |
| FR-003 / AC-003 | SC-001 step 2, `adoption` |
| FR-004 / AC-001, AC-009 | `adopt` (usage before Core), SC-005 steps 2 and 3 |
| FR-005 / AC-012 | `adoption-access`, `adopt-process` (fs-trace) |
| FR-006 / AC-006 | `adoption` matrix, SC-003 |
| FR-007 / AC-006, AC-012 | `adoption`, `adoption-access`, SC-003 |
| FR-008 / AC-004, AC-007 | `adoption`, `adopt-output`, SC-005 (PD-1) |
| FR-009 / AC-006 | `adoption`, `adopt-output` (kind column), SC-003 |
| FR-010 / AC-003, AC-010(d) | `adoption`, SC-001, SC-003 |
| FR-011 / AC-005 | `adoption` convergence, SC-002 step 1, `install` |
| FR-012 / AC-003, AC-011 | SC-001 (tree diff), SC-003 |
| FR-013 / AC-013, AC-014 | `adoption-faults`, `adopt-process`, SC-004 |
| FR-014 / AC-003, AC-012 | SC-001, `adoption-access` |
| FR-015 / AC-011 | SC-003, `adoption` (an earlier-version fixture keeps its bytes) |
| FR-016 / AC-008, AC-009 | SC-001 step 3, SC-005 step 2, `adoption` |
| FR-017 / AC-010 | SC-002, `claude-code`, `adopt` (test-only adapter, AC-010(e)) |
| FR-018 / AC-016 | `adopt-output`, `adopt-process` |
| FR-019 / AC-013 | `adoption-faults`, SC-004 |
| FR-020 / AC-017 | PD-6 evidence kinds: runtime trace (`fs-trace`: no `.git`/`.gitignore`), runtime behavior (tripwire, standard-input pipe), static guards (network, child process, environment, standard input), environment-independence runs; no runtime trace of network, other processes or environment reads is claimed |
| BR-1, BR-9 | SC-001, SC-003, `adopt-output` (summary wording, C-3; the managed-resources statement, C-10) |
| BR-2, BR-3, BR-4 | `adoption`, SC-003 |
| BR-5, BR-6 | SC-001, SC-003, `adoption` |
| BR-7, BR-8 | `adoption`, SC-002, SC-005 |
| NFR-1 | `adopt-process` |
| NFR-2 | `adoption-access` |
| NFR-3 | `adopt-process`, guards |
| NFR-4 | `adoption-faults`, `adopt-process` pairs |
| NFR-5, NFR-6 / AC-018 | unchanged init, agent and CLI suites; guards (PD-2) |
| NFR-7 | §6.1 common conditions |
| NFR-8 | the suite runs on macOS; nothing else is claimed |

### 6.5 Gates during `/rdd-implement`

- **Every Parent Slice gate** runs, in order: `npm run build`, `npm run typecheck`, `npm run lint`, then the recorded tests of the affected workspaces **and their dependents** through the reporter (`npm test -- --workspace <dir> …`, never an unrecorded `vitest` run), plus the scenarios mapped to the slice. Affected sets for the planned boundaries:

  | Boundary | Changed workspaces | Recorded test workspaces (affected and dependents) |
  |---|---|---|
  | 1. Core sharing refactor | `packages/core` | `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology` |
  | 2. Core adoption | `packages/core`, `packages/schemas` (test only) | `packages/schemas`, `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology` |
  | 3. Agents note | `packages/agents` | `packages/agents`, `apps/cli`, `tools/methodology` (its guard scans Agents sources) |
  | 4. CLI command | `apps/cli` | `apps/cli` |
  | 5. Scenarios and Story gate | `apps/cli` | every workspace (`npm test`) |

  `/rdd-tasks` refines these sets to the actual slices; a slice that changes another workspace adds it and its dependents.
- Onion before any commit; the full `npm test` at the Story gate. Estimate: the current full run takes about 170 s; the new process tests (interruption, 60 process pairs, pseudo-terminal, installation) add roughly 30 to 60 s, so the gate stays well under ten minutes.
- `tests/status/TEST-STATUS.md` is updated only by the reporter. Planned-only commands are never run. No manual or real-agent check is planned; a by-hand case-sensitive-volume check (as Story 003's M-1) runs only if the Product Owner asks.

---

## 7. Delivery Boundaries (input for `/rdd-tasks`)

1. **Core sharing refactor (no behavior change).** §1.2 moves. Gate: every existing Core, CLI and Agents test unchanged and passing.
2. **Core adoption.** `adoption.ts`, `adoption-inspection.ts`, the types and `adoptProject`; the `adoption`, `adoption-access` and `adoption-faults` suites; the Schemas round-trip test; the Core guard rows of PD-2.
3. **Agents note.** The optional contract member and the Claude Code note; conformance and `claude-code` tests.
4. **CLI command.** `adopt.ts`, `adopt-output.ts`, registration and help; `adopt-paused` in the fixture CLI; the in-process, process, side-effects and installation tests; the CLI guard rows of PD-2.
5. **Scenarios and Story gate.** SC-001 to SC-005 and the full `npm test`.

Each boundary depends on the previous one; 3 depends only on 1 and may precede 2.

---

## 8. Potential Risks & Mitigations

- **Refactoring init's engine.** Moving the write path and the examination could change `rdd init` subtly. Mitigation: pure moves first, as their own boundary, verified by the unchanged Story 003 and 004 suites (goldens, fault and commit matrices in both modes, access counts) before any adoption code exists.
- **A file changes between examination and read.** An equal-size file edited between `lstat` and the bounded read could be classified on mixed evidence. This is outside the model (NFR-4: a change after inspection is not covered); the record still describes the bytes compared, and the confirmed run inspects afresh.
- **Case-insensitive volumes.** `agents.md` beside `AGENTS.md` is detected through the parent's names-only listing exactly as init does; a simulated case-sensitive test covers the other volume type. Real case-sensitive verification is by hand only on request.
- **Recorded integration with nothing installed.** OQ-2 records a selected integration with empty `resources`, so `rdd agent claude-code` starts an agent that may have no skills or pointer. Mitigation: the report note (§4.1) and help; the readiness disclaimer of FR-017. Accepted by OQ-2.
- **After adoption, `rdd init` no longer installs what is missing.** A user who adopts a project without `PRODUCT_METHODOLOGY.md` cannot ask the Toolkit to add it until updates exist (Story 007). This is D-3's intended consequence; the report says absent files are not created.
- **Recognition depends only on D-1.** A project is refused exactly when no `governing` resource is byte-identical to the bundled methodology, whatever its history. A project on an earlier methodology is refused only if none of its governing documents matches; if one does, it is adopted partially like any other project, its differing files are reported and left unmanaged, and nothing is migrated. How projects that are refused (or only partly managed) reach the bundled methodology is the unresolved decision recorded in the roadmap (OQ-3), to be taken before real-world adoption.
- **Partial manifests downstream.** Validation and updates could misread an unlisted resource as missing. The contract in §2 (unmanaged, not necessarily absent; independently inspectable) is in spec §11 (C-11), and Reconcile records it in Fundamental for Stories 006 and 007.
- **Hard links required.** As for `rdd init`: on a filesystem without them the confirmed run fails with a reason and nothing partial.
- **Test timing.** Process pairs and signal tests can be slow under load. Mitigation: the handshake-file technique of Stories 003 and 004, no sleeps, and timeouts generous for normal load.
- **Sandbox: Skipped** (Product Owner decision, 2026-12-06). There is no interactive UI to prototype; the interface is terminal text fixed by goldens, and the technical approach reuses verified mechanisms.
