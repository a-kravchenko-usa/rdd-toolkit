# 013-automatic-initial-version-registration — Technical Plan

Plan for the [approved specification](./01-spec.md). One proposed correction to that specification needs a Product Owner decision with this plan: [A-1](#8-product-owner-decision-required-a-1). Everything else is within the approved scope.

## 1. Architecture

### 1.1 Shape

`rdd init` already does the hard part: it plans entries, classifies each as `create`, `unchanged` or `conflict`, creates directories and then files by exclusive hard link, and publishes the manifest last as the commit point. This Story **adds at most five entries to that existing plan** and nothing else.

There is no registration engine, no new writer, no new filesystem-port operation, no lock and no state file.

| Change | Location | Content |
|---|---|---|
| New module | `packages/core/src/initialization/initial-version.ts` | The seed (two directory paths, three file texts) and one read-only function that decides `none`, `register` with its planned entries, or `incomplete` |
| Engine | `packages/core/src/initialization/engine.ts` | When the request asks for it, call the function before `classifyPlan` and append its entries |
| Apply | `packages/core/src/initialization/apply.ts` | The two seed directories are created strictly (PD-4) |
| Types | `packages/core/src/initialization/types.ts` | `initialVersion?: { created: string }` on the request; `initialVersion?: "v1"` on the `previewed` and `initialized` results; one conflict reason if A-1 is approved |
| CLI | `apps/cli/src/commands/init.ts`, `init-output.ts` | Supplies the local date, prints one line, words the new conflict, adds two lines to the help |
| Docs | `README.md` | A short "Starting a new project" paragraph |
| Package contract | `tools/distribution/contract/inventory.json` | Declares the one new shipped file, `lib/core/dist/initialization/initial-version.js` (205 to 206 entries) |

Untouched: `adoption*.ts`, `update/`, `validation/`, `records/`, `plan.ts`, `project-file-system.ts`, the manifest schema, Studio production code, every methodology resource, every Skill, the version ledger and `docs/preparing-an-existing-project.md`.

### 1.2 Plan decisions

- **PD-1. Registration is opt-in per request.** Core considers `v1` only when the request carries `initialVersion`. The shipped `rdd init` command is the only caller that sets it. Every other caller, including the existing Core test suites and Studio's test harnesses, gets today's code path. This also gives verification a strong oracle: "unchanged behavior" is testable as *equal to the same run without the option*.
- **PD-2. The date is an input.** Core's initialization sources are guarded against any clock access (`packages/core/test/boundary.test.ts`), and that guard stays. The CLI computes the local calendar date and passes `YYYY-MM-DD`. Core validates the form. Tests inject the date.
- **PD-3. The seed is pinned to methodology `2.2.0`.** The module names the one methodology version whose initial-registration form it writes and returns `none` for any other bundled version. A guard test asserts that the bundled version equals it, so a future methodology bump fails a test and forces a review instead of writing a stale form.
- **PD-4. Seed directories are never adopted after planning.** Today a directory that appears between planning and `mkdir` is accepted as existing. That stays for every existing entry. For `knowledge/ongoing/v1` and `knowledge/ongoing/v1/stories` planned as `create`, `EEXIST` fails the run instead. Without this, a `v1` created by someone else inside that window would receive our registry files.
- **PD-5. Eligibility reads "besides what `rdd init` itself installs" literally,** per OQ-1: besides the root, a visible entry directly inside `knowledge/` other than `fundamental` and `ongoing` also makes the project not new and empty.

### 1.3 The decision, exactly

Evaluated only after the existing manifest examination has found no manifest, after the integrations are resolved (their top-level names count as planned), and before `classifyPlan`. It uses `listNames`, `inspect` and, for the three seed files only, a bounded `readPrefix`. Listings share the run's existing cache, and the root listing is taken before `v1` is examined (this order matters, see 2.3).

**Step 1: is the project new and empty?** "Visible" means a name not beginning with `.`. All must hold; any listing or examination failure makes it false.

1. Every visible name in the root is the first segment of a path this run plans.
2. `knowledge/` is absent, or a real directory whose visible names are within `fundamental`, `ongoing`.
3. `knowledge/fundamental/` is absent, or a real directory with no visible names.
4. `knowledge/ongoing/` is absent, or a real directory whose visible names are within `v1`.

**Step 2: what is at `knowledge/ongoing/v1`?** Names are compared exactly as listed. Hidden names are ignored.

| State | On disk | Can an interrupted `rdd init` leave this? |
|---|---|---|
| `S0` | nothing | yes |
| `S1` | empty real directory | yes |
| `S2` | `stories/` only, real and empty | yes |
| `S3` | `S2` + `ISSUES.md`, byte-identical to the seed | yes |
| `S4` | `S3` + `RELEASE-BLOCKERS.md`, byte-identical to the seed | yes |
| `S5` | `S4` + `v1.md`, byte-identical to the seed except for one valid `YYYY-MM-DD` in `Created` | yes (complete) |
| `F` | anything else: other content, other members, files out of creation order, a link, a wrong type, a case variant, anything unreadable | no |

These six states are exhaustive for our own interruptions because directories are created before files and files are created in path order, which puts `ISSUES.md`, then `RELEASE-BLOCKERS.md`, then `v1.md` last. **The hub is the last seed file**, so a `v1.md` of ours implies both registries exist.

**Step 3: the result.**

| | `S0` to `S4` | `S5` | `F` |
|---|---|---|---|
| **New and empty** | `register`: create what is missing | `register`: all `unchanged`, the existing `Created` date kept | `none` |
| **Not new and empty** | `S0`, `S1`: `none`. `S2`, `S3`, `S4`: `incomplete` (A-1) | `none` | `none` |

- `none`: no entry is added. The run is today's run.
- `register`: the five entries join the plan. An existing `v1.md` in `S5` is planned with its own bytes, so the unmodified classifier reports it `unchanged` whatever day it is.
- `incomplete`: the run is refused like any conflict, at `knowledge/ongoing/v1/`, with nothing changed.

## 2. Safety

### 2.1 Interrupted initialization

| Stopped | Left behind | Rerun, project still empty |
|---|---|---|
| before or between directory creations | `S0`, `S1` or `S2` | creates the rest, publishes the manifest |
| before `ISSUES.md` is linked | `S2` | creates three files |
| before `RELEASE-BLOCKERS.md` is linked | `S3` | creates two files |
| before `v1.md` is linked | `S4` | creates the hub, dated the day of the rerun |
| before the manifest is linked | `S5` | publishes the manifest; `v1.md` keeps its original date |
| after the manifest is linked | complete | "Already initialized", nothing examined |

No file is ever partial under its final name (existing temp-file-then-link path). Nothing is rolled back or deleted.

### 2.2 Partial seed recognition and ambiguous ownership

`rdd init` **cannot prove who wrote a file.** A `v1` registered by hand can be byte-identical to the seed. The design therefore never depends on authorship. Whatever the answer to "is this ours?", the only operations available are:

1. create a name that does not exist, by an exclusive operation that fails if it does; or
2. leave what exists exactly as it is; or
3. refuse the run.

There is no overwrite, rewrite, merge, rename or delete path, so a wrong recognition cannot damage a record. Recognition is also deliberately narrow: one extra byte in a registry, one row added, a reordered state or an unexpected visible file makes it `F`, and nothing is added to an `F`.

### 2.3 Manifest publication safety

The invariant: **a run does not publish the manifest over a `v1` that it, or a concurrently running `rdd init`, has started and not finished.**

- A `register` run publishes last, after all five entries were created or verified. Any failure among them ends the run before the manifest.
- A run that sees `S2` to `S4` and is not eligible refuses (A-1), so it publishes nothing.
- Two runs with different `--agent` selections are the subtle case: run B sees run A's `CLAUDE.md`, which B does not plan, and so B is not eligible. A creates all directories before any file, so by the time `CLAUDE.md` is visible to B, `v1/stories/` exists. Because B lists the root before it examines `v1`, B sees `S2` or later: it refuses, or finds `S5` and publishes over a complete `v1`. SC-006 pins this.

### 2.4 Concurrent runs

| Situation | Outcome |
|---|---|
| Two runs, same selection, both planned before anything existed | The second to reach `v1/` fails on `EEXIST` (PD-4) and reports it; the other completes, or a rerun does |
| Second run plans while the first is mid-seed | Sees `S1` to `S5`, plans the rest; whichever loses a name fails on `EEXIST`; a rerun converges |
| Another program creates `v1/` after our planning | We fail before writing anything into it |
| Another program creates one seed file after our planning | The exclusive link fails; its file is untouched; no manifest |

### 2.5 What is not guaranteed

Stated so that Reconcile does not claim more. These extend limits `rdd init` already documents.

- There is no lock. A user who adds files **while** two `rdd init` runs overlap can make one run ineligible before the other has created `v1/stories/`, and that run can publish first.
- `rdd adopt --confirm` is unchanged by requirement and does not look inside `knowledge/ongoing/`. Run against an interrupted `rdd init`, it can publish a manifest over a partial `v1`.
- A seed file edited or deleted by someone after it was created or verified, and before the manifest is linked, is not re-checked, as with methodology resources today.
- No protection against a hostile writer, a power loss or an operating-system crash.

## 3. Interfaces and output

Seed content, with `<date>` the only variable. Each file ends with one LF.

```markdown
# Version v1

- **Status:** In Development
- **Base Version:** —
- **Created:** <date>
- **Released:** —

## Stories

| Story | Status |
|---|---|
```

`ISSUES.md` and `RELEASE-BLOCKERS.md`, with the headings `# Issues — v1` and `# Release Blockers — v1`:

```markdown
# Issues — v1

| ID | Summary | Status | Evidence |
|---|---|---|---|
```

Output changes, only for a run that registers:

- Success: the five entries appear in `Created:` (or `Unchanged:`), and one line precedes the existing summary line: `Version v1 is registered as In Development.`
- Preview: the five entries appear in `Plan:`, and one line precedes the summary: `Version v1 will be registered as In Development.`
- Help, two added lines: `In a new empty project it also registers the first version, v1 (In Development).` and `In any other project, register the first version with /rdd-register-version.`
- No new flag, option, exit code or stream.

## 4. Cross-cutting requirements

- **Data and persistence:** five user-owned filesystem entries. No schema change, no migration, nothing added to the manifest. Project-defined data classification: none.
- **Local-first, version-control independence, project isolation:** unchanged. No Git detection (hidden names are skipped generically), no network, no child process; all paths go through the existing root-bound port.
- **Methodology authority:** Core writes only the empty initial records and reasons about no workflow state (BR-4). PD-3 keeps the copy of the form tied to the version that defines it.
- **Shared Core:** the decision and the seed live in Core. The CLI only supplies the date and words the result.
- **Distribution integrity:** one new declared inventory entry.
- **Product Methodology obligations:** none active. **Show-Runners:** none configured.
- **Persistent schema, rollback:** not applicable. Reverting the code leaves created `v1` folders as ordinary valid versions.

## 5. Verification

Surface: a user-facing CLI behavior that writes to disk. Budget: 6 scenarios, plus unit, integration and guard tests. No simulator, browser automation or real agent. No exploratory testing.

### 5.1 Scenarios

### SC-001: A new empty project is ready for its first Story [Happy Path]
- **Target Surface:** built `rdd` binary, macOS
- **Precondition:** one empty temporary directory; one temporary directory holding only `.git/HEAD` and `.gitignore`.
- **Steps:**
  1. Run `rdd init --agent claude-code --dry-run` in the empty directory.
  2. Run `rdd init --agent claude-code` in it, then `rdd validate`.
  3. Run `rdd init` in the directory with hidden entries.
  4. Run `rdd init` again in both.
- **Expected Result (Pass/Fail Oracle):** step 1 lists the five `v1` entries, prints the "will be registered" line and leaves the directory empty. Step 2 leaves exactly the four `v1` members with the seed content, prints the "is registered" line, names no `knowledge/ongoing/` path in the manifest, and validates with 0 errors and 0 warnings. Step 3 gives the same `v1` and leaves both pre-existing hidden entries byte-identical. Step 4 prints "Already initialized" and changes no byte.

### SC-002: An existing project and the Migration path get nothing [Guard]
- **Target Surface:** Core initialization over the real filesystem port
- **Precondition:** a table of trees, each materialized twice: a source file; `README.md` only; `src/`; `rdd-preparation/`; a visible file in `knowledge/`; a visible file in `knowledge/fundamental/`; another version in `knowledge/ongoing/`; a loose visible file in `knowledge/ongoing/`; `knowledge/ongoing/V1/`.
- **Steps:**
  1. Initialize the first copy without `initialVersion`.
  2. Initialize the second copy with `initialVersion`.
- **Expected Result (Pass/Fail Oracle):** for every row the two results are deep-equal apart from the root, and the two trees are byte-identical, manifest included. No `v1` entry is created.

### SC-003: Interrupted at every seed step, resumed on a later day [Offline]
- **Target Surface:** Core initialization with the existing fault-injecting port; plus the existing paused-process fixture for real SIGINT and SIGTERM
- **Precondition:** an empty directory; first run dated `2026-12-15`.
- **Steps:**
  1. Fail the run at each mutating step from the creation of `v1/` through the manifest link, one run per step.
  2. Assert that no manifest exists and record the bytes and modification time of everything present.
  3. Rerun on the same directory with the date `2026-12-20`.
  4. Send SIGINT, and separately SIGTERM, to a real run paused with `v1.md` written to its temporary file and not yet linked; rerun.
- **Expected Result (Pass/Fail Oracle):** every rerun exits initialized with a complete `v1`. Nothing recorded in step 2 has changed. `Created` is `2026-12-15` when `v1.md` existed before the rerun and `2026-12-20` otherwise. The interruption report of step 4 lists the `v1` entries created so far.

### SC-004: A half-written `v1` in a project that stopped being empty [Edge Case]
- **Target Surface:** built `rdd` binary
- **Precondition:** an `rdd init` interrupted in state `S3`; the user then adds `README.md`.
- **Steps:**
  1. Run `rdd init --dry-run`, then `rdd init`.
  2. Delete `knowledge/ongoing/v1` and run `rdd init`.
- **Expected Result (Pass/Fail Oracle):** both runs of step 1 exit 1, name `knowledge/ongoing/v1/` and the way out, and leave every byte of the tree unchanged, with no manifest. Step 2 initializes exactly as `rdd init` does today for a project holding `README.md`, with no `v1`. *Depends on A-1.*

### SC-005: A `v1` that is not ours is never touched [Guard]
- **Target Surface:** Core initialization over the real filesystem port
- **Precondition:** a table of otherwise empty projects whose `v1` is: a hub with other text; a seed registry with one row added; a seed registry with one byte changed; `v1.md` present without the registries; an extra visible file; a non-empty `stories/`; an impossible date (`2026-13-40`); a symbolic link to a directory outside the root; a regular file; an unreadable directory.
- **Steps:**
  1. Snapshot the tree and, for the link, its target.
  2. Initialize with `initialVersion`.
- **Expected Result (Pass/Fail Oracle):** no entry is created at or beneath `v1`, the link target is unchanged, every pre-existing byte and modification time beneath `v1` is unchanged, and the run is not refused on account of the folder.

### SC-006: Overlapping runs and a `v1` that appears mid-run [Edge Case]
- **Target Surface:** Core initialization with the existing instrumented port, so each interleaving is exact
- **Precondition:** an empty directory per case.
- **Steps:**
  1. After run A has planned and before it creates `v1/`, create `v1/` with a foreign `v1.md`; let A continue.
  2. Pause run A (with an integration) after it has published `CLAUDE.md`; run B without integrations to completion; resume A.
  3. After run A has planned, create `ISSUES.md` with foreign bytes immediately before A links its own.
- **Expected Result (Pass/Fail Oracle):** (1) A fails at `knowledge/ongoing/v1`, the folder holds only the foreign `v1.md`, no manifest exists. (2) B is refused and writes nothing; A completes with a complete `v1` and the only manifest. (3) A fails with `EEXIST`, the foreign bytes are intact, no manifest exists. *Case 2's refusal depends on A-1.*

### 5.2 Smaller automated checks

| Layer | Check |
|---|---|
| Unit | Seed text is exact; date validation accepts real dates and refuses malformed and impossible ones; state classification `S0` to `S5` and `F` |
| Guard | Bundled methodology version equals the seed's pinned version (PD-3); existing no-clock guard passes unmodified |
| Integration (Core) | The seed, read by the existing `readProjectRecords`, is one version `v1`, `In Development`, base none, no Stories, no Issues, no Release Blockers |
| Integration (Core) | Access bounds with the option: only the listings and reads of 1.3; a populated `src/` is never entered |
| Integration (CLI) | `rdd update` preview on a registered project plans nothing under `knowledge/`; `rdd validate` reports no managed-file finding after `v1` is edited and after it is deleted |
| Integration (Studio) | Existing command-availability harness on a project initialized with the option and the Claude Code integration: `rdd-specify` is available at `knowledge/ongoing/v1/stories` |
| CLI unit | Help golden; both output lines; the new conflict wording; the date passed to Core |

### 5.3 Traceability

| Requirement / criterion | Verified by |
|---|---|
| FR-001, AC-001, AC-002, AC-004, AC-005 | SC-001, SC-002 |
| FR-002, AC-003, NFR-3 | SC-001, existing trace and boundary guards |
| FR-003, AC-007 | SC-005 (unreadable `v1`), unit cases for an unlistable root, `knowledge/`, `fundamental/`, `ongoing/` |
| FR-004, FR-005, FR-006 | SC-001, unit seed test, records integration check |
| FR-007, AC-009, AC-013 | SC-001, SC-003, CLI update and validate checks |
| FR-008, FR-009, AC-006, AC-008, NFR-1 | SC-003, SC-005, SC-006 |
| FR-010, AC-010 | SC-001 step 4, plus reruns after editing and after deleting `knowledge/ongoing/` |
| FR-011, AC-011 | SC-003, SC-004, existing conflict suite with the option set |
| FR-012, AC-012 | SC-001, CLI unit output tests |
| FR-013, AC-018 | Help golden; README read at Reconcile |
| FR-014 | SC-002 (differential) |
| FR-015, AC-015, AC-016 | SC-002 (`rdd-preparation/`), existing adopt, update and validate suites |
| FR-016 | SC-001 (result equals the Skill's initial form), AC-017 diff check; no Skill changes |
| FR-017, AC-017 | Existing version-ledger and resource-identity tests; diff check at Reconcile |
| NFR-2 | Access-bounds check |
| AC-014 | Studio integration check |
| BR-1 to BR-4 | SC-001, SC-002, SC-005; BR-3 by AC-002 |

## 6. Affected existing tests and fixtures

Found by inspection of every test and tool that runs `rdd init` or calls `initializeProject`. Nothing was run at Plan.

**A. Assertions that become out of date through the approved behavior change**

| File | Change |
|---|---|
| `apps/cli/test/init.test.ts` | Help golden; empty-directory counts `9 to create` and `9 created` become 14 |
| `apps/cli/test/init-scenarios.test.ts` | SC-001's exact tree and exact `Created:` block gain the five entries |
| `tools/distribution/test/inventory.test.ts`, `assembly.test.ts`, `publication.test.ts` | Entry count 205 becomes 206 |

**B. A test that would keep passing while no longer testing its subject**

| File | Problem and change |
|---|---|
| `apps/cli/test/init-process.test.ts` | "The manifest's temporary file written but not linked" pauses at `temp:<resources + 1>`. With the seed, that ordinal is `ISSUES.md`, so the test would stay green and stop covering the manifest. The ordinal must count the three seed files. This needs an explicit assertion that the paused run had already published `v1.md`. |

**C. Comparisons of two separate runs**

`v1.md` now contains a date, so a byte comparison of two real runs would fail across local midnight. In `init-scenarios.test.ts` (SC-004), `init-process.test.ts` (reference comparisons) and `agent-scenarios.test.ts` (tree comparisons), the comparison masks the `Created` value only. All other bytes stay compared.

**D. Fixtures that used `rdd init` to mean "an initialized project with no versions"**

These keep their present shape by removing `knowledge/ongoing/v1` right after initializing. Their assertions do not change.

| Fixture | Why |
|---|---|
| `apps/cli/test/studio-helpers.ts` (`initializedProject`) | Shared template of the Studio scenario suites, which build their own `ongoing` content |
| `apps/studio/test/fixtures/ongoing-fixture.mjs` | Builds exact sets of versions; an extra `In Development` v1 would change them |
| `apps/studio/test/fixtures/city-fixture.mjs` | Fundamental-only visual fixture |
| `tools/distribution/src/records-run.ts` (`buildSyntheticProject`) | Writes its own `v1` as `Released`; it should not depend on overwriting the seed |
| `tools/distribution/src/studio-run.ts` (template), and `tools/distribution/test/installed-studio.test.ts` where a case assumes no versions | Observation and Studio checks written against an empty `ongoing` |

**E. Expected to pass unmodified, and watched**

- All Core initialization, adoption, update and validation suites, including the access guard "never touches content in `knowledge/fundamental` and `knowledge/ongoing`": they do not set the option (PD-1).
- The two 30-pair concurrent process tests: they run the real binary and will now exercise the seed. Their assertions (nothing partial, at most one manifest, a rerun converges) must hold as written.
- CLI validate, update, adopt, pointer and side-effect suites; the installed-versus-repository harness.

A failure in group E is classified under `TEST_METHODOLOGY.md` §6 before anything is changed. It is not a license to edit the test.

## 7. Delivery, risks, release

**Order and dependencies.** (1) Core module, engine and apply with their tests; (2) the CLI switching the behavior on, together with groups A to D in the same slice, since that is the moment they are affected; (3) Studio check, inventory entry, README. `/rdd-tasks` owns the decomposition.

**Gates.** Affected checks per parent slice through `npm test`, then Onion Ring 0 to 2 over `packages/core`, `apps/cli`, `apps/studio` and `tools/distribution`. If the Onion is estimated to exceed ten minutes, ask first.

**Risks**

| Risk | Mitigation |
|---|---|
| Stale seed after a future methodology bump | PD-3 guard fails on the bump |
| A fixture outside the inventory above assumes an empty `ongoing` | Full runs of the four affected workspaces before the Story is called implemented |
| Scope drift toward a registration engine | The module has one read-only function and constant text; anything needing inheritance or version selection is out of scope |

**Sandbox:** not recommended. There is no interactive UI and no visual decision; the only presentation is two output lines and two help lines, fixed above.

**Release.** The internal `v2` candidate is built after this Story is reconciled, from the reconciled tree, as a new artifact with its own SHA-256. No result bound to the Story 012 candidate `9f44ccfd…8b26` is carried to it, cited for it or counted toward it. This Story builds no candidate and qualifies none.

## 8. Product Owner decision required: A-1

**The specification contradicts itself in one case.** AC-009 says a published manifest never has an incomplete `v1`. One row of the Edge Cases table says that when an interrupted run is followed by the user adding a file, the rerun "completes initialization, adds nothing further under `v1`". Both cannot hold.

Concretely:

1. `rdd init` in an empty folder is interrupted. `v1/` has `stories/` and `ISSUES.md`, and no `v1.md`.
2. The user adds a `README.md`.
3. They run `rdd init` again. The project is no longer empty.

| Option | What the user gets |
|---|---|
| **(a) Refuse. Recommended; this plan is written for it.** | Nothing is changed. The message names `knowledge/ongoing/v1/` and says to move or remove it and run again. One extra step, in a rare case. |
| (b) Finish the `v1` anyway | No extra step, but `rdd init` writes a version hub into a project that no longer qualifies, on the strength of files it cannot prove it wrote. Weakens the approved conservative rule. |
| (c) Keep the edge-case row as written | Initialization succeeds and the project keeps a `v1` with no hub. `rdd init` will never look at it again, and `/rdd-register-version Create v1` stops because the folder exists. AC-009 would have to be weakened. |

If (a) is approved, the specification is corrected in place, with identifiers preserved:

- Edge Cases, that row's result becomes: *The rerun is refused with nothing changed and names `knowledge/ongoing/v1/`. After the user moves or removes that folder, initialization proceeds as for any non-empty project.*
- FR-009 and FR-014 gain: *except a `v1` in the incomplete state `rdd init` itself can leave (an empty `stories/`, with none or some of the registry files and no hub), which refuses the run.*

If another option is chosen, only Step 3 of 1.3, the second bullet of 2.3, SC-004 and case 2 of SC-006 change.
