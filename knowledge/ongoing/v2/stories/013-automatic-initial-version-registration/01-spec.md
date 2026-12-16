# 013-automatic-initial-version-registration — Specification

## 1. Overview

When `rdd init` initializes a **new empty project**, the project leaves the command with its first version already registered: `v1`, `In Development`, in the structure and record forms of methodology `2.2.0`. In every other case `rdd init` behaves exactly as it does today.

This is the final planned Story of `v2` before its internal release.

## 2. Problem Statement

Today the first thing a user must do in a project that `rdd init` has just created is register a version by hand. A realistic run:

1. `mkdir landing-page && cd landing-page`
2. `rdd init --agent claude-code`
3. Open the agent and run `/rdd-register-version Create v1`, then wait for it to write four fixed entries.
4. Only now run `/rdd-specify …`, the first command that does anything for the product. Before step 3 it stops and asks for a version to be registered, and Studio offers no New Story.

Step 3 contains no decision: the name is `v1`, there is no Base Version and both registries are empty.

**Established facts** (from the code, Fundamental knowledge and the [impact analysis](../012-studio-integration-and-verification/03-implementation-log.md#product-owner-request-outside-the-slices-impact-analysis-of-registering-v1-in-rdd-init-read-only-2026-12-15), whose implementation proposals are input only):

- `rdd init` creates `knowledge/ongoing/` empty and states as a guarantee that it creates no version or registry.
- `/rdd-register-version` is an agent Skill. No Toolkit code registers a version today.
- Methodology `2.2.0` already defines the complete result of an initial registration. No methodology text says that `rdd init` creates no version.
- The documented path for an **existing** project is `rdd init --agent claude-code`, then `/rdd-register-version <your version name>`, then `/rdd-migrate`. An automatic `v1` there would take over a naming choice that belongs to the user and would make the second command require a Base Version.

## 3. Goals

1. A user who initializes a new empty project can start their first Story without a version-registration step.
2. No project that is not new and empty receives a version from `rdd init`.
3. No existing version record is ever overwritten, completed or altered by `rdd init`, except the completion of its own interrupted run.
4. No new methodology version and no change to any distributed methodology resource.

## 4. Scope & Out of Scope

**In scope**

- Deciding whether an `rdd init` run is initializing a new empty project.
- Creating the initial `v1` in that case, as part of the same run.
- Showing it in the preview, the success report and the failure and interruption reports.
- Safe rerun, including after an interruption.
- Updating the CLI help and user-facing documentation that describe what `rdd init` creates.

**Out of scope**

- A choice of name for the first version, or a flag that enables or disables the registration.
- Registering a version in an already initialized project, including projects initialized by an earlier Toolkit.
- Any change to `/rdd-register-version`, `/rdd-release-version`, `/rdd-migrate`, any other Skill, the Development Methodology or any other distributed resource.
- Any change to `rdd adopt`, `rdd update` or `rdd validate`.
- Any change to the preparation procedure for existing projects (`docs/preparing-an-existing-project.md`).
- New Studio functionality. Studio shows the result through what it already does, and keeps its New Version launchpad.
- Creating a first Story, `fixes/`, Fundamental content or any placeholder.

## 5. User Stories

- **US-1.** As a developer starting a new product, I run `rdd init` in an empty folder and can go straight to `/rdd-specify`.
- **US-2.** As a Studio user, I initialize an empty folder, open Studio and can press New Story without first registering a version.
- **US-3.** As a developer bringing an existing codebase into RDD, I run `rdd init` and nothing decides my first version's name for me; the documented Migration path works as written.
- **US-4.** As a developer whose `rdd init` was interrupted, I run it again and get the same usable project, with nothing of mine replaced.

## 6. Functional Requirements

### Eligibility

- **FR-001** A run initializes a **new empty project** if and only if, when it plans:
  1. the project has no Toolkit manifest (the existing already-initialized rule is evaluated first and is unchanged); and
  2. the project root holds no visible entry (a name not beginning with `.`) other than entries this same run plans to install or create; and
  3. `knowledge/fundamental/` and `knowledge/ongoing/` are each absent or hold no visible entry, except the `v1` entries of FR-008.
- **FR-002** Hidden entries of the project root (for example `.git`, `.DS_Store`, `.gitignore`, `.vscode`) do not affect eligibility. No hidden name is recognized specially, so the decision does not detect or depend on version control.
- **FR-003** When eligibility cannot be established (a directory that must be examined cannot be listed or examined), the run does not register a version and does not guess.

### The registered version

- **FR-004** For a new empty project a successful run leaves exactly the initial-registration result of methodology `2.2.0`:

  ```text
  knowledge/ongoing/v1/
  ├── v1.md
  ├── ISSUES.md
  ├── RELEASE-BLOCKERS.md
  └── stories/          (empty)
  ```

- **FR-005** `v1.md` records `Status` `In Development`, `Base Version` `—`, `Created` the local calendar date on which the file was created (`YYYY-MM-DD`), `Released` `—`, and an empty `## Stories` table with the contracted columns. `ISSUES.md` and `RELEASE-BLOCKERS.md` each hold the contracted registry table with no rows.
- **FR-006** The created records conform to the Machine-Readable Record Contracts of the methodology version the run installs: `rdd validate` reports no record warning for them, and they read as one version `v1`, `In Development`, with no Stories, no Issues and no Release Blockers.
- **FR-007** The `v1` entries are user-owned project knowledge from the moment they are created. They are not recorded in `.rdd/manifest.json` as resources, and editing or deleting them is never reported as drift of a managed file by `rdd validate` or treated as a modified resource by `rdd update`. Registration is complete before the manifest is published, so a project this run reports as initialized after registering `v1` has its complete `v1`, within the safety boundaries stated in AC-009.

### Safety and repetition

- **FR-008** An existing entry at a `v1` path is never overwritten, rewritten, merged into or deleted. When a previous run stopped before publishing the manifest and left only entries that this feature itself creates, with the content it creates, running `rdd init` again creates what is missing and finishes. This holds when the rerun happens on a later date; a `Created` date already written is kept.
- **FR-009** If anything else exists under `knowledge/ongoing/` (another version, a `v1` with other content or other members, a loose visible file), the project is not new and empty: the run registers nothing, adds nothing to what is there, raises no conflict on account of it and otherwise proceeds as today. The one exception is a `v1` in the incomplete state `rdd init` itself can leave (an empty `stories/`, with none or some of the registry files and no hub): it refuses the run with nothing changed and names `knowledge/ongoing/v1/`. *(Exception approved by the Product Owner, 2026-12-15, plan decision A-1.)*
- **FR-010** A run on a project with a valid manifest changes nothing and registers nothing, including when `v1` or all of `knowledge/ongoing/` was deleted after initialization.
- **FR-011** A run that is refused because of a conflict creates nothing, including no `v1` entry. A failure or interruption before the commit point reports any `v1` entry the run created, in the existing report forms.

### Reporting

- **FR-012** When the run registers `v1`, the success report lists the created entries with the other created entries and states that version `v1` was registered as `In Development`. `--dry-run` shows the same entries as planned and writes nothing.
- **FR-013** The `rdd init` help and the README state that a new empty project is initialized with version `v1`, and that other projects register their first version with `/rdd-register-version`.

### Preservation

- **FR-014** For every project that is not new and empty, the entries created, the manifest, the output on both streams and the exit code of `rdd init` are what they are today, except a `v1` in the incomplete state described in FR-009, which refuses the run. *(Exception approved by the Product Owner, 2026-12-15, plan decision A-1.)*
- **FR-015** `rdd adopt`, `rdd update`, `rdd validate` and the Migration path (preparation, `rdd init --agent claude-code`, `/rdd-register-version <name>`, `/rdd-migrate`) are unchanged.
- **FR-016** `/rdd-register-version` stays the independent way to register any version. After an automatic `v1`, a next version is registered with an explicit Base Version, exactly as after a manual `Create v1`.
- **FR-017** No file of any distributed methodology version is added, removed or changed, and no new methodology version is created.

## 7. Business Rules

- **BR-1** The name is always `v1`.
- **BR-2** When in doubt, `rdd init` does not register. A missed registration costs the user the one command they run today; an unwanted registration puts a record in their project that they did not ask for.
- **BR-3** `--agent` does not affect eligibility or the registered result. The entries an integration plans count as entries of the run under FR-001.
- **BR-4** `rdd init` only writes the empty initial records. It performs no inheritance, no version selection, no status transition and no other workflow reasoning; those remain with the methodology and its Skills.

## 8. Non-Functional Requirements

- **NFR-1 Write safety.** The new entries are subject to the existing guarantees of `rdd init`: links are not followed, publication never replaces an existing name, no partial file appears under a final name, and concurrent runs do not overwrite each other.
- **NFR-2 Bounded access.** Deciding eligibility uses names and entry types only, without recursion and without reading the content of user files, except what FR-008 needs to recognize the run's own `v1` files. The work does not grow with the size of the user's project tree beyond one listing of each directory named in FR-001 and of an existing `v1` folder.
- **NFR-3 Boundaries.** No Git or other version-control detection, no child process, no network access, no prompt.

## 9. Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| AC-001 | `rdd init` in an empty directory exits 0 and leaves `knowledge/ongoing/v1/` with exactly `v1.md`, `ISSUES.md`, `RELEASE-BLOCKERS.md` and an empty `stories/`, with the field values and empty tables of FR-005. | FR-001, FR-004, FR-005 |
| AC-002 | The same holds with `--agent claude-code`. | FR-001, FR-004, BR-3 |
| AC-003 | The same holds in a directory that contains only hidden entries, including `.git`. Hidden entries that the user already had remain untouched; the normal installation of managed resources, including hidden ones (`.rdd/`, and `.claude/` with `--agent claude-code`), is permitted. *(Clarified by the Product Owner at specification approval, 2026-12-15.)* | FR-002, NFR-3 |
| AC-004 | In a directory that holds any one visible entry not planned by the run (a source file, a `README.md`, a `src/` folder, an `rdd-preparation/` folder), no `v1` is created, and created entries, manifest, stdout, stderr and exit code equal today's, unless `v1` is in the incomplete state of FR-009. | FR-001, FR-014, FR-015 |
| AC-005 | With a visible user entry inside `knowledge/fundamental/`, no `v1` is created and the entry is untouched. | FR-001, FR-014 |
| AC-006 | With `knowledge/ongoing/` holding another version, a `v1` with different or additional content, or a loose visible file, no `v1` entry is created or changed, the run is not refused on that account, and every pre-existing byte is unchanged. In a project that is not new and empty, a `v1` in the incomplete state of FR-009 refuses the run, for a preview and a real run, with no byte changed and no manifest published. | FR-008, FR-009 |
| AC-007 | When a directory needed for the decision cannot be listed or examined, no `v1` is created. | FR-003 |
| AC-008 | After an interruption or injected failure at each point at which a `v1` entry is created, a second `rdd init` finishes with the same `v1` as an uninterrupted run, with the clock advanced to a later day between the runs, and without rewriting any entry the first run completed. | FR-008, FR-011, NFR-1 |
| AC-009 | A run that registers `v1` publishes `.rdd/manifest.json` only after every `v1` entry has been created or verified, and a run that finds the incomplete state of FR-009 in a project that is not new and empty publishes nothing. This holds within the safety boundaries of [Plan section 2.5](./02-plan.md#25-what-is-not-guaranteed) and is **not** guaranteed: (a) when a user adds files while two `rdd init` runs overlap, so that one run becomes ineligible before the other has created `v1/stories/`; (b) when `rdd adopt --confirm`, which is unchanged, runs against an interrupted `rdd init`; (c) for a `v1` entry edited or deleted by someone after it was created or verified and before the manifest is linked; (d) against a hostile writer, a power loss or an operating-system crash. *(Boundaries made explicit at the Product Owner's direction, 2026-12-15.)* | FR-007, FR-009 |
| AC-010 | A second `rdd init` on the initialized project prints today's already-initialized message and changes nothing; the same after `v1` was edited, and after `knowledge/ongoing/` was deleted. | FR-010 |
| AC-011 | A run refused for a conflict leaves no `v1` entry. A failed or interrupted run lists the `v1` entries it had created. | FR-011 |
| AC-012 | `rdd init --dry-run` in an empty directory lists the `v1` entries as to be created and leaves the directory empty; the real run's success report lists them and states that `v1` was registered as `In Development`. | FR-012 |
| AC-013 | `.rdd/manifest.json` of an automatically registered project names no path under `knowledge/ongoing/`. `rdd validate` on it reports no error and no record warning, and reports no managed-file finding after `ISSUES.md` is edited or `v1` is deleted; `rdd update` never plans a change to a `v1` entry. | FR-006, FR-007, FR-015 |
| AC-014 | Studio, started on a project freshly initialized with `--agent claude-code`, shows version `v1` as `In Development` and offers New Story, with no other command run first and no Studio-specific change for this Story. | FR-004, FR-006 |
| AC-015 | A project prepared as the preparation procedure describes, then initialized with `rdd init --agent claude-code`, has an empty `knowledge/ongoing/`, so `/rdd-register-version <name>` remains the initial registration without a Base Version. | FR-015, FR-016 |
| AC-016 | The existing `rdd adopt`, `rdd update` and `rdd validate` suites pass without changes to their asserted behavior (fixtures that obtain a project through `rdd init` may change how they obtain it). | FR-015 |
| AC-017 | The diff of the Story changes no file of any distributed methodology version, no Skill, no version-ledger identity and not the preparation procedure. | FR-015, FR-016, FR-017 |
| AC-018 | `rdd init --help` and the README describe the behavior as FR-013 states. | FR-013 |

## 10. Edge Cases

| Case | Result |
|---|---|
| `git init` first, then `rdd init` | `v1` is registered (only hidden entries existed). |
| Repository created on a hosting service with a `README.md` or `LICENSE`, then cloned | No `v1` (a visible user entry exists). The user runs `/rdd-register-version Create v1`, as today. |
| Existing codebase with no `knowledge/` folder | No `v1`. |
| The governing documents were copied by hand, byte-identical, and nothing else exists | `v1` is registered: every visible entry is one the run plans. |
| `knowledge/`, `knowledge/fundamental/` and `knowledge/ongoing/` already exist and are empty | `v1` is registered. |
| Interrupted run, then the user adds their own file before rerunning | If `v1` was left in the incomplete state of FR-009, the rerun is refused with nothing changed and names `knowledge/ongoing/v1/`. After the user moves or removes that folder, initialization proceeds as for any non-empty project. If `v1` was left absent, as an empty folder or complete, the rerun initializes as for any non-empty project and adds nothing under `v1`. |
| `knowledge/ongoing/V1/` (case variant) exists | Not new and empty: nothing is registered or touched. |
| A symbolic link at `knowledge/ongoing/v1` | Not followed; nothing is registered through it. |
| Two `rdd init` runs at once on one empty directory | At most one creates each entry, neither overwrites the other, and a rerun converges, as for every planned entry today. |
| The user wants a different first name, for example `0.1` | Not supported by this Story. They delete or rename `v1` by hand, or register with the Skill. |

## 11. Dependencies

- **Methodology `2.2.0`**, frozen and bundled: the version structure, the initial-registration rules and the record contracts C2, C3, C4, C6 and C9. It is consumed as it is.
- **Methodology authority and the "never implicitly create a version" rule.** `DEVELOPMENT_METHODOLOGY.md` ([Version Control Hub](../../../../../DEVELOPMENT_METHODOLOGY.md#version-control-hub)) forbids implicitly creating a version when selecting where a new Story goes. This specification reads that rule as governing version resolution by workflows, and treats an announced, previewable effect of an explicit `rdd init` on an empty project as outside it. On that reading no methodology change is needed. Approval of this specification confirms the reading.
- **Existing Fundamental guarantees that this Story intentionally changes**, to be updated at Reconcile and not before: "creates nothing else: no version, Story, registry…" and the guarantee that `rdd init` never lists `knowledge/ongoing/` or `knowledge/fundamental/`.
- **The accepted Story `v2/012` candidate `9f44ccfd…8b26`** does not contain this behavior, and its evidence is bound to that digest (Story 012, BR-1). If the internal `v2` release is to include this Story, it needs a new candidate after Implement. Which candidate-bound checks are repeated for it is a Product Owner decision for the release; this Story does not rebuild or re-qualify the candidate.
- **Product obligations:** `PRODUCT_METHODOLOGY.md` is empty; no active obligation applies.
- **Data classifications:** none defined by the project for this scope. No personal data is involved.
- **Registries:** no existing `v2` Issue or Release Blocker is resolved, changed or repeated by this scope; none was registered during Specify.

## 12. Open Questions

None open.

- **OQ-1: what counts as a "new empty project". Decided by the Product Owner, 2026-12-15:** the recommended conservative rule of FR-001 and FR-002 (no visible entries besides what `rdd init` itself installs; hidden entries are ignored), with the name always `v1` and no new CLI flag. The options as they were presented:
  - *Recommended, as written.* An empty folder and a folder after `git init` get `v1`. Any existing codebase gets nothing, so the Migration path keeps working with no new flag and no change to its document. Cost: a fresh clone that already holds a `README.md` or `LICENSE` keeps the manual step.
  - *Alternative from the impact analysis:* register whenever `knowledge/ongoing/` does not exist yet, plus a `--no-version` opt-out. This also covers the README clone, but every existing codebase being prepared for Migration would get an unwanted `v1` unless its user remembers the flag, which changes the Migration path this request asks to preserve.
