# 012-studio-integration-and-verification — Specification

## 1. Overview

Roadmap Story 019. Verify RDD Studio and the CLI as **one installed product**, correct the defects that verification finds, package it as one local npm tarball and state truthfully what was and was not verified. The goal is that the Product Owner can start the first real-world, end-to-end product development experiment with Studio and know its limits.

The Product Owner considers Studio's visual design and functional scope **complete** (2026-12-14). This Story adds no feature. The Product Owner **approved this specification on 2026-12-14** with the decisions recorded in [§12](#12-open-questions).

## 2. Problem Statement

The parts were verified Story by Story, mostly from the source tree. Verified facts at the start (2026-12-14):

- **No package exists for the current product.** The last candidate (Story `v2/005`) has 185 entries. The contract now declares 205. Records, both cities, commands, release and archive, Working Tree Review and Knowledge Search have never been run from an installed package.
- **The installed checks stop at documents and terminals.** `verify-studio` has 48 checks: foundation, observation, documents, terminals.
- **An installed Studio cannot show recorded states** (Issue `Q-023`). The package bundles methodology `2.1.0`, which has no record contract set. See [§11 P-1](#11-dependencies).
- **No complete passing `npm test` of the current revision.** The last full run was 4,673 of 4,674 (the `Q-014` latency assertion). The last complete pass (4,670 of 4,670) preceded the `RB-001` fix.
- **Real browsers are only partly checked** (`Q-007`). Hostile terminal output has never been executed (`Q-013`, a mandatory pre-release security obligation).
- **Only macOS arm64 with Node.js 24.22.2 was verified** for any Studio candidate. The shipped statement defers Node.js 20 and 22 and Linux to this Story.

## 3. Goals

1. One candidate tarball that installs cleanly and runs the whole product from the installation.
2. Evidence that the parts work together: launch, security, observation, documents, terminals, navigation, commands, release and archive.
3. No known defect that would corrupt project knowledge, lose user work, breach a stated protection or stop the experiment.
4. A truthful statement of supported platforms, known limitations and remaining blockers.

### Two readiness levels

They are decided and reported separately. Meeting the first says nothing about the second.

| | Local real-world experiment | Public distribution |
|---|---|---|
| Who and where | The Product Owner, a new project, the locally installed tarball, macOS on Apple silicon with Node.js 24, Chrome | Anyone, on every platform and version the statement names |
| Needs | `2.2.0` bundled; `Q-023` and `Q-013` verified resolved; AC-001 to AC-016 and AC-018, for that platform and Chrome | Everything for the experiment, plus: the deferred matrix recorded (FR-017); every Release Blocker settled by the Product Owner; the migration procedure's acceptance completed, including the failed security verification F-6, which a Product Owner acceptance cannot waive; the roadmap's release steps 11 to 14 |
| Does not wait for | The Node.js 20 and 22 and Linux runs; Safari; migration acceptance | — |
| Decided by | The Product Owner, on this Story's report | The Product Owner, later. **This Story declares no public release readiness and publishes nothing.** |

## 4. Scope & Out of Scope

**In scope:** installed-package verification; correction of defects found by it or already recorded as stability defects (§6, FR-011); the outstanding verification obligations (`Q-007` for the named browsers, `Q-008`, `Q-013`); the platform matrix already promised; real-agent smoke checks; the platform and limitation statement.

**Out of scope:**

- New features, visual redesign, new settings, architectural changes, speculative hardening.
- The visual observations `Q-019` to `Q-022` (documented as limitations; `Q-020` is a contrast ratio below Story `v2/011`'s own requirement and is listed as unmet).
- Accepted or deferred product limits: `Q-006`, `Q-009`, `Q-010`, `Q-015`, `Q-016` (documented, not corrected).
- Completing Story `v2/001` (migration) or Story `v2/006` (record contracts). See §11.
- Publication, npm name reservation, a version number other than `0.0.0`, Git operations.
- Clutchbook, or any real project, as test data. The experiment itself (roadmap Steps 08 and 09).
- Windows. Declaring Linux supported. Studio on any platform but macOS.

## 5. User Stories

- **US-1:** As the Product Owner, I install one file and run `rdd init` and `rdd studio` on a new project, with no repository, build or network.
- **US-2:** As a developer, I take a Story from New Story to release inside Studio and its terminals, and what Studio shows always matches the files.
- **US-3:** As a developer, I can stop, reload or crash things during work without losing text or leaving processes behind.
- **US-4:** As the Product Owner, I read one statement and know what is supported, what is unverified and what is broken.

## 6. Functional Requirements

**Package**

- **FR-001** One command produces one local tarball with the prebuilt Studio, CLI, Core, methodology and the agent adapter, matching the declared contract in both directions.
- **FR-002** The tarball contains no Sandbox, internal knowledge, tests, fixtures, tools, sources, secrets or personal paths, within the limits of the existing bounded checks.
- **FR-003** It installs offline and runs from an unrelated directory with no dependency, install script or build step.

**Installed product, verified as a whole**

- **FR-004** *Launch:* `rdd init` then `rdd studio` from the installation starts Studio on the right project; one instance per project, independent ports for two projects, clean stop.
- **FR-005** *Server security:* the existing protections hold in the installed product, including refusal of other origins, missing or reused credentials, unauthorized WebSocket upgrades and paths outside the project.
- **FR-006** *Observation, documents, terminals:* the existing installed checks pass again on the new candidate.
- **FR-007** *Navigation and records:* for a synthetic project with versions, Stories and registries, the installed Studio delivers the structure and the recorded states equal to what is on disk, and follows changes without restart. Missing or unreadable records show as unknown, never as a value.
- **FR-008** *Commands:* commands started from the installed Studio reach a stand-in agent with the exact prompt, in the project root; refusals start nothing; the world changes only when the files do.
- **FR-009** *Release and archive:* when the files record a release, the installed Studio reports it, and released documents are read-only.
- **FR-010** *Knowledge Search and Working Tree Review* work from the installation, including the case with no Git.

**Stability and security obligations**

- **FR-011** Each recorded stability defect (`Q-011`, `Q-012`, `Q-014`, `Q-018` and the tests in `tests/status/FLAKY.md` that fail the final gate) is classified as a product defect, a test defect or an environment limit, and corrected or recorded with its evidence. No bound, assertion or test is weakened without the Product Owner's decision.
- **FR-012** Hostile terminal output (clipboard, window title, `javascript:`, `data:` and `file:` links, drawing outside the terminal, very long titles, text imitating Studio's notice or identity) is executed against the server emulator and the rendered page (`Q-013`).
- **FR-013** Studio's readiness time from the command is measured on the installed product (`Q-008`).

**Real environments**

- **FR-014** The Product Owner runs one by-hand journey with the installed candidate in **Chrome**, the primary browser, and in **Safari** where practical. Each record names browser and version and covers the items `Q-007` lists. Every other browser is recorded as unverified.
- **FR-015** Real-agent smoke checks with the installed Claude Code on a synthetic project: a command from Studio in a new session, a continued conversation, a release letter, the effort **Change** control, and loading of project instructions (`Q-003`).

**Statement**

- **FR-016** The package states supported platforms, verified versions and browsers, every known limitation and every check not run.
- **FR-017** The deferred matrix is run: the installed command matrix on macOS with Node.js 20.19.0 and 22.12.0, and the CLI verification on Linux. It does not hold back the experiment; a run not made is recorded as not run.

**Readiness report**

- **FR-018** The Story's final report states readiness for the local experiment and for public distribution separately, each with its open blockers, unmet criteria and unverified items.

## 7. Business Rules

- **BR-1** Evidence is bound to one tarball digest. Any changed byte means a new candidate and every candidate-bound check again.
- **BR-2** Earlier evidence is reused only where it still applies: existing suites and harnesses are reused and extended, not rewritten; the Product Owner's acceptance of the visual design is not repeated; earlier candidate results are **not** carried to the new tarball.
- **BR-3** A check not run is recorded and stated as not run, never as passed.
- **BR-4** A defect correction restores already approved behavior. If it needs new behavior or an architectural decision, work stops for the Product Owner.
- **BR-5** Only the Product Owner designates or withdraws a Release Blocker.
- **BR-6** Real-agent runs, downloads of Node.js distributions or container images, execution of the matrix and by-hand checks each need the Product Owner's explicit authorization, obtained at the stage that runs them.
- **BR-7** The methodology freeze and the change of sequencing are made in Stories `v2/006` and `v2/001`, never in this Story.
- **BR-8** Unfinished migration acceptance is never treated as completed, and no evidence bound to methodology `2.1.0` is cited for `2.2.0`.

## 8. Non-Functional Requirements

- **NFR-1** Every existing guarantee in Fundamental knowledge stays true (local-first, project isolation, knowledge integrity, no version-control dependency apart from Working Tree Review).
- **NFR-2** The existing recorded bounds (change delivery, scan, terminal echo, shutdown) are the performance contract. No new bound is introduced except a readiness figure, candidate about 3 s (from Story `v2/002`).
- **NFR-3** Automated checks are deterministic, isolated and offline, use synthetic projects and a stand-in agent, and never use Clutchbook.

## 9. Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| AC-001 | The pack command produces one local tarball; inventory, exclusion, policy and scan verification pass for its digest. | FR-001, FR-002 |
| AC-002 | Offline installation in both modes under a path with spaces and non-ASCII characters runs the whole command matrix equal to the repository build. | FR-003 |
| AC-003 | The installed launch and security checks pass, including two projects at once and every refusal case. | FR-004, FR-005 |
| AC-004 | The existing observation, document and terminal installed checks pass on the new digest. | FR-006 |
| AC-005 | Installed checks show records equal to a synthetic project, after external changes too, and unknown for broken records. | FR-007 |
| AC-006 | Installed checks show an accepted command reaching the stand-in agent exactly and each refusal starting nothing. | FR-008 |
| AC-007 | Changing the synthetic version's recorded status to `Released` is delivered, New Story and Release are then refused for it, and its documents refuse saves. | FR-009 |
| AC-008 | Installed checks of search and Working Tree Review pass, with and without Git. | FR-010 |
| AC-009 | One continuous installed session covering AC-003 to AC-008 ends with no surviving process, lock or temporary file. | FR-004, FR-006, FR-011 |
| AC-010 | The final candidate's full `npm test` passes completely, or each failure is recorded with the Product Owner's decision. | FR-011 |
| AC-011 | Each defect of FR-011 has a recorded classification and outcome. | FR-011 |
| AC-012 | Every hostile-output case leaves the page, clipboard, title and navigation unaffected, in the emulator by test, and by hand in Chrome and, where checked, Safari. | FR-012, FR-014 |
| AC-013 | A readiness figure is recorded for the installed candidate. | FR-013 |
| AC-014 | A by-hand record for Chrome, bound to the digest, gives pass or fail for every item; Safari has the same record or is stated as not checked; all other browsers are stated as unverified. | FR-014 |
| AC-015 | Each real-agent check has a sanitized record with the agent version and result, or is stated as not run. | FR-015 |
| AC-016 | The consistency gate passes: every claim in `PLATFORMS.md` is supported by evidence for this digest, and the limitations of §11 are listed. | FR-016 |
| AC-017 | Each matrix run has a record for the digest with its result, or a recorded reason why it was not run. | FR-017 |
| AC-018 | The final report gives the two readiness levels of §3 separately and claims no public release readiness that its evidence does not support. | FR-018 |

## 10. Edge Cases

- `2.2.0` is not yet frozen: no final candidate is built, and AC-005 and AC-007 are never simulated by editing a manifest.
- Claude Code absent, not signed in, or a newer version than verified.
- Project that is not a Git repository; path with spaces or non-ASCII characters; project under a temporary directory (`Q-003`).
- A terminal program that detaches itself; Studio killed rather than stopped; two windows of one project.
- A check that cannot run inside the network block (terminals) makes no isolation claim.

## 11. Dependencies

### Prerequisites

- **P-1: methodology `2.2.0` frozen and bundled, before this Story's final candidate** (Product Owner, OQ-1). The package bundles `2.1.0` today, which has no record contract set: a normally initialized project gets structure without recorded states, **no New Story button, no Release action**, no rocket, satellite or release sequence. The freeze is slice 5 of Story `v2/006`. Its recorded trigger (Story `v2/001` slice 13 checked and Implement `Completed`) must first be changed **in Story `v2/006`**, by the Product Owner's approval of that revision. P-1 does not block Plan or Tasks of this Story.

#### What freezing before migration acceptance implies

Facts checked on 2026-12-14. Nothing here changes Story `v2/001` or `v2/006`.

- **What `2.2.0` carries.** Everything in the development copy that `2.1.0` does not: the record contracts and the Skills' record-writing instructions, **and the optional implementation iteration loop** (Sandbox → Tasks → Implement).
- **What it does not carry.** The development copy does not contain Story `v2/001`'s pending correction package 3: N-1 (late relocation rows, §7.10 and the preparation procedure), N-2 (authorization before `rdd update --confirm`) and N-4 (**F-6, a mandatory security verification failure**: an unscoped content search over files that may hold secrets). Frozen as it is, `2.2.0` ships the migration Skill and rules with these gaps, and a later text fix needs a further version. Whether to apply the corrections before the freeze is a decision for Stories `v2/001` and `v2/006`.
- **Evidence to repeat.** All migration acceptance evidence is bound to identity `6b9aa108…3598` (`2.1.0`) and stays as history. For `2.2.0` it must be run again: AG-1 (passed, then reopened on F-6), AG-2 (diagnostic only), and the Toolkit-dependent runs against the new candidate. AG-3 to AG-5 and slice 13 were never run.
- **Acceptance requirements.** Story `v2/001`'s requirements name `2.1.0` (for example AC-003 and AC-044), and its final candidate was to bundle it. After the freeze the current tree can no longer build that candidate, so that Story needs a Product Owner-approved amendment or another way to meet them. They are preserved, not deleted or marked met.
- **What stays.** `2.0.0` and `2.1.0` resources, ledger entries and rule sets are unchanged; a `2.1.0` project moves only by explicit `rdd update`. The candidate `65880247…c0a6` is present outside the repository with its recorded SHA-256 (recomputed 2026-12-14).
- **Public distribution.** It stays limited while the migration procedure is unaccepted: see §3.
- **The freeze's own gate.** It requires a full `npm test`, which timing failures (`Q-014`) can stop.

- **P-2** Authorization to obtain Node.js 20 and 22 distributions and a Linux container image and to run the matrix (not needed for the experiment).
- **P-3** Authorization and budget for the real-agent checks.
- **P-4** The Product Owner's time for the by-hand browser journey.

### Known limitations carried into the statement

macOS only for Studio; terminals on Apple silicon only; Claude Code only, with `Q-003`; screen restoration only in part (`Q-009`); input queue outside its bound (`Q-010`); Recreate ignored during a save (`Q-015`); cannot add an integration to an initialized project (`Q-006`); visual observations `Q-019` to `Q-022`; the document, observation, terminal and Working Tree guarantees and non-guarantees already in [studio.md](../../../../fundamental/product/studio.md); the bundled migration procedure has unfinished real-agent acceptance, including open finding F-6 (Story `v2/001`).

### Release blockers

Designated by the Product Owner on 2026-12-14 at approval of this specification: [`RB-003`](../../RELEASE-BLOCKERS.md) (Issue `Q-023`) and [`RB-004`](../../RELEASE-BLOCKERS.md) (Issue `Q-013`). Each settles only when the Product Owner considers the work verified. `RB-001` stays Resolved and `RB-002` Withdrawn; the withdrawal verified nothing, so `Q-007` stays open as it was.

### Reused evidence

The repository suites; `verify`, `verify-node`, `verify-linux`, `verify-studio`, the statement and consistency gate (`tools/distribution`); measured bounds in Fundamental knowledge; the real-agent checks of 2026-12-12; the Product Owner's by-hand visual acceptances.

## 12. Open Questions

None. Product Owner decisions of 2026-12-14:

| ID | Decision |
|---|---|
| OQ-1 | Freeze methodology `2.2.0` before this Story's final installed candidate, without waiting for Story `v2/001` to complete. An explicit change to the approved sequencing, for the priority of a real-world experiment on a newly initialized project. All migration work, findings, acceptance requirements and history are preserved. Carried out in the existing Stories. |
| OQ-2 | The experiment uses a **new** project initialized from the locally installed tarball. |
| OQ-3 | **Chrome** is the primary browser; Safari is verified where practical; others are recorded as unverified. |
| OQ-4 | The Node.js 20 and 22 and Linux CLI matrix is included. It must not unnecessarily block the experiment. Execution and downloads are authorized at the appropriate stage. |
| OQ-5 | `Q-023` and `Q-013` are Release Blockers. Every other Issue and Release Blocker disposition is preserved. |
