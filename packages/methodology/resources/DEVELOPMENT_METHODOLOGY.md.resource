# RDD Development Methodology

This document is the RDD Core. It defines the universal development process and governs product-specific process extensions. [`AGENTS.md`](AGENTS.md) supplies the Project Constitution, and [`TEST_METHODOLOGY.md`](TEST_METHODOLOGY.md) governs testing policy, execution, verification and quality gates.

> **Constitutional Baseline:** All work in this repository is governed by [`AGENTS.md`](AGENTS.md). Every stage must comply with the constitution. This document defines the workflow, stage outputs and transition gates; the relevant Skills define execution instructions, and specialized knowledge defines domain-specific requirements. Report conflicts rather than silently choosing between sources.

---

## 1. Knowledge & Document Architecture

Project knowledge is divided into two strict categories:

* **`knowledge/ongoing/<version>/`** — Active discovery, story specs, technical plans, task slices, and version tracking.
* **`knowledge/fundamental/`** — Durable, verified truth about the product, architecture, design, and tests. Updated through reconciliation to reflect verified reality. Parallel Stories may encounter changes reconciled by other Stories; no session owns or freezes the shared Fundamental.

Minor fixes and documentation maintenance may proceed directly under `AGENTS.md`; this exception must not bypass feature governance. Story 0 follows its dedicated migration protocol.

### Version Control Hub

Each version has the following structure:

```text
knowledge/ongoing/<version>/
├── <version>.md
├── ISSUES.md
├── RELEASE-BLOCKERS.md
└── stories/
```

The same-named `<version>.md` is authoritative for version status (`In Development` or `Released`). It records Base Version (if any), creation date, release date, and a linked Stories table with completion status. The table is a summary; each Story Control Hub is authoritative for its own progress. Registration adds a row, reconciliation marks closure, and version transitions update affected rows and record migration mappings.

Multiple versions may be `In Development` concurrently. Version names do not determine lineage or working context. For new Stories, an explicit existing active version takes precedence; otherwise select the sole active version. If several are active, ask which one to use. Never implicitly create a version or select by highest number.

### Hub-and-Spoke Story Structure

Every feature development scope lives in its own folder under `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/` with a lightweight control hub and separate phase artifacts:

* **`<NNN>-<story-name>.md` (Control Hub):** Lightweight index holding the story title, active `+tags`, chronological stage status + links, and a summary of key decisions.
* **`01-spec.md`:** Functional requirements (`FR-*`), acceptance criteria (`AC-*`), applicable project-specific classifications, and edge cases (`/specify`).
* **`02-plan.md`:** Technical implementation plan, applicable slice-level project declarations, and deterministic QA behavioral contracts (`/plan`).
* **`02b-sandbox-notes.md`:** Approved Sandbox decisions and prototype references (`/sandbox`, when applicable).
* **`03-tasks.md`:** Thin vertical parent slices (`1.`, `2.`, ...) and sub-slices (`1.1`, `1.2`, ...) with parent-level verification targets (`/tasks`).
* **`04-reconcile.md`:** Closure audit comparing shipped reality against spec/plan and listing fundamental doc updates (`/reconcile`).

Story stage states are `Not Started`, `In Progress`, `Awaiting Approval`, and `Completed`; optional Sandbox may be `Skipped`. File existence does not establish completion. A Story is closed only when Reconcile is completed. Its full version-scoped path identifies it; only an authorized version transition may relocate and renumber it, with reference repairs and recorded provenance.

### Version-Level Registries

* **`knowledge/ongoing/<version>/RELEASE-BLOCKERS.md`:** Track release-blocking questions and issues, with stable references from the Story. Only the Product Owner (PO) may designate or withdraw a Release Blocker. For an actual fix, settlement requires the PO to consider the work verified in the project-approved release verification environment or equivalent delivery context, or the agreed forward resolution propagation in [§5](#5-version-lifecycle-operations).
* **`knowledge/ongoing/<version>/ISSUES.md`:** Track non-blocking Issues and questions with stable IDs (`Q-042`). Agents may register new Issues as `Open`. Only the PO may defer an Issue to another version. Keep the original evidence in one location and link it from the registry. Status is version-specific. Story closure leaves Issue status unchanged unless its own evidence and authority support a transition. Released registries retain their historical statuses, with necessary reference repairs permitted.

#### Issue status and Known Behavior

| Status | Meaning |
|---|---|
| `Open` | Investigation, a decision, remediation, or required verification is outstanding. |
| `Resolved` | Appropriate evidence establishes resolution within the applicable version, including authorized forward resolution under §5. |
| `Known Behavior` | Existing system behavior the PO is aware of and explicitly accepts without an obligation to correct it. This status creates no mandatory implementation, remediation, or remediation-verification obligation and does not block a release. |

Only the PO may assign `Known Behavior` or approve any transition out of it. Preserve the original Issue ID, observed behavior, consequences and evidence, plus the acceptance rationale, decision date and applicable scope. Use the existing Issue row's Status and Evidence cells. Link to the original finding and the acceptance in the existing Story or other authoritative decision record. Preserve prior decisions and subsequent changes in that history. Ignoring a finding, rejecting a proposal or deferring work does not establish acceptance.

Before registering or escalating a likely repeat, start with relevant Story pointers and existing context. Search the active version's Issue registry by ID, behavior or affected surface, then read only the relevant finding and decision. Follow a linked source or base-version record when applicability needs clarification. Cite an applicable unchanged acceptance without duplicate registration or escalation. Mandatory full-registry loading is unnecessary for routine work.

Present materially new evidence, consequences, requirements or applicability changes against the existing Issue when it is the same finding. Keep the recorded acceptance and its scope until the PO explicitly supersedes it. If the behavior has been corrected, including incidentally, present the evidence and propose a transition. Changing `Known Behavior` to `Resolved` requires explicit PO approval and appropriate resolution evidence. Acceptance cannot waive mandatory constitutional, security, legal, privacy or verification requirements. Report such conflicts and apply the existing gates. An acceptance does not amend approved Story requirements or criteria. Use the existing approval path for any change to them.

#### Release Blocker withdrawal

Record `Withdrawn` only when the PO explicitly withdraws the classification. Keep the original blocker identity and evidence, decision rationale, date and scope. Withdrawal removes that classification within the stated scope and does not establish a technical resolution. If the PO also explicitly accepts the underlying behavior, register or update the corresponding Issue as `Known Behavior`, reuse any existing Issue identity, and cross-reference both records and their supporting evidence. Withdrawal alone does not assign an Issue status or establish acceptance.

---

## 2. Tags & Showrunner Governance

### Tag Resolution (`+<tag>`)

* Any `+<tag>` argument identifies an existing file or folder under `knowledge/fundamental/`; there is no separate tag registry.
* Resolve tags before execution. If a tag is missing, **halt immediately** and report `unknown tag: <tag>`. If resolution is ambiguous or tags conflict, halt and ask the PO.
* Apply hierarchical specificity: a child tag takes precedence over its parent along the same path. Load relevant indexes, files and necessary dependencies progressively, following the active Skill and `AGENTS.md`.
* Maintain `Relevant tags` in the Story hub across stages, adding newly discovered relevant knowledge. Do not indiscriminately load unrelated branches.

### Showrunners (`knowledge/fundamental/show-runners/`)

* Projects may define dedicated Show-Runners for relevant products, user groups or delivery surfaces, defending their users and product promises. The project defines profiles and applicability in `knowledge/fundamental/show-runners/README.md`. Where no profile applies, no Show-Runner review is required; an unavailable required reviewer is not an exemption.
* When Show-Runners are configured, read `knowledge/fundamental/show-runners/README.md` once per session before the first applicable scope. Present the relevant Show-Runner brief before planning substantial work. Independent reviews use a separate fresh context, not the builder’s reasoning.
* Record independent Show-Runner findings and Product Owner decisions in the relevant Story. Apply the [Issue status rules](#issue-status-and-known-behavior) when comparing findings against existing decisions or registering new Issues. Reconcile approved durable product decisions into Fundamental Knowledge. Show-Runner profiles contain standing product principles, not execution history or decision journals. Profile changes require explicit Product Owner approval.

---

## 3. The 6-Stage Execution Pipeline

**Pipeline Flow:** `1. /specify` (`01-spec.md`) → `2. /plan` (`02-plan.md`) → `3. /sandbox` (project-defined isolated Sandbox, optional) → `4. /tasks` (`03-tasks.md`) → `5. /implement` (Code + Tests) → `6. /reconcile` (`04-reconcile.md`)

### Product Methodology Integration

The effective development process combines the RDD Core with active, applicable and compatible obligations from the project-owned [`PRODUCT_METHODOLOGY.md`](PRODUCT_METHODOLOGY.md). Product obligations must respect the constitution, RDD lifecycle, approval and quality gates, Skill responsibilities, testing governance and execution permissions. Verification can be added within those boundaries. Use the existing stages, including optional Sandbox, and their approvals. An additional approval checkpoint applies only when an explicitly approved product obligation requires it and it complies with governing rules.

Identify the affected scope, check the current Product Methodology for matching obligations and load only relevant references. Recheck applicability at stage handoffs, on resumption, and when scope or governing instructions change. Apply deferred obligations only when their explicitly approved activation conditions are demonstrably met, including any required Product Owner decision. If applicability or activation is materially unclear, ask the Product Owner. An empty Product Methodology adds no work, artifacts or approvals. Inactive and out-of-scope obligations add no deliverables or checks.

Use these integration points when an obligation applies to the current work:

* **Specify** identifies obligations and their impact on scope, requirements or acceptance. Use their identifiers or names in `01-spec.md`.
* **Plan** maps applicable obligations to required actions, checkpoints and verification in `02-plan.md` within testing governance.
* **Sandbox**, when performed, applies relevant design and interaction obligations and captures decisions or evidence in `02b-sandbox-notes.md`. Use the existing Plan–Sandbox refinement loop for changes to approved scope or design.
* **Tasks** maps the required actions and verification to the responsible slices or existing checkpoints in `03-tasks.md`. Check coverage before handing off to Implement.
* **Implement** performs the assigned work and verification at the approved checkpoints and records evidence in the existing Story execution record.
* **Reconcile** confirms applicable obligations against actual evidence and records outcomes in `04-reconcile.md` before closing the Story.

When a conflict, newly applicable obligation, scope change or unavailable verification affects approved work, identify the obligation and the evidence or governing rule at issue. Use existing Story records, escalation rules and stage approvals to resolve it. Keep the affected checkpoint open while a mandatory obligation due there remains unfulfilled or its required verification is unavailable. Preserve recorded approvals and evidence, and route any required revisions through the existing stages.

For an authorized direct change, identify relevant obligations before editing. When an obligation applies, perform and verify the required actions and record the outcome in the ordinary change record or handoff. Scale the work to the change and follow the same escalation and completion rules. Direct changes require no Story or phase artifacts under this section. Administrative registration, version transitions and methodology maintenance retain their defined boundaries.

### Optional Stage 0: `/register-story` — Story Registration

Reserve a Story identity without research or specification. Accept a free-form title and optional target version; allocate the next numeric prefix (highest existing + 1, starting at `001` when empty; Story 0 remains the migration exception). Create the same-named Control Hub and empty `01-spec.md`, initialize all six stages as `Not Started`, and add the Story to the Version Control Hub. Registration is optional; `/specify` can perform it directly.

### Stage 1: `/specify` — Discovery & Specification

* **Goal:** Define *what* is being built and *why* without writing implementation code.
* **Actions:**
  1. Resolve any `+<tag>` parameters using Section 2.
  2. Resolve a new Story or an explicitly registered Story (`/specify --story <story-identity> <requirements>`). Register new Stories using the same rules as `/register-story`; never allocate another identity for an existing Story. Initialize the hub before discovery and mark Specify `In Progress`.
  3. Use the automatically loaded `AGENTS.md`, relevant `knowledge/fundamental/` docs, and existing target modules.
  4. Clarify material ambiguities with the PO and register issues according to Section 1.
  5. Create or update `01-spec.md` and the existing Story hub; preserve recorded progress.
* **Gate:** Wait for product owner approval of `01-spec.md` before moving to `/plan`.

### Stage 2: `/plan` — Technical Architecture & QA Scenario Design

* **Goal:** Design *how* the feature fits the codebase and lock down deterministic QA scenarios in advance.
* **Actions:**
  1. Read `<NNN>-<story-name>.md`, `01-spec.md`, `AGENTS.md`, applicable project knowledge and registries, and `TEST_METHODOLOGY.md`. Inspect the relevant execution evidence before selecting tests. Use `tests/README.md` for runner and discovery details.
  2. Specify exact changes across affected architectural components, interfaces, data models, dependencies and applicable project-specific requirements.
  3. Apply the **Test Pyramid Gate** from `TEST_METHODOLOGY.md`. Classify the surface area and define the required deterministic behavioral contracts (`SC-*`), verification layers and scenario budget according to that document.
  4. Write `02-plan.md` and update `<NNN>-<story-name>.md`.
* **Gate:** Wait for product owner approval of `02-plan.md` before moving to `/sandbox` or `/tasks`.

### Stage 3: `/sandbox` *(Optional)* — Interactive UI Prototyping

* **Goal:** Experiment with unfamiliar interactions or technical approaches before committing to production code.
* **Actions:**
  1. Build self-contained prototypes exclusively inside the project-defined isolated Sandbox root, organized by `<version>/<NNN>-<story-name>/` (up to 2–3 variants when exploring alternatives). Establish the root with PO approval before use if not configured.
  2. Validate applicable interaction, usability, performance and technical feasibility criteria with the product owner.
  3. Record approved prototype decisions in `02b-sandbox-notes.md` without modifying production packages.
* **Gate:** If approved Sandbox decisions require changes to the existing plan, return to `/plan` within the same Story. Revise the plan, obtain Product Owner approval, and repeat `/sandbox` as necessary. This iterative cycle may continue until the plan and Sandbox are aligned. Once approved, proceed to `/tasks`. Never invoke `/specify` as part of this iteration. The Story identity and directory must remain unchanged.

### Stage 4: `/tasks` — Thin Vertical Slice Decomposition

* **Goal:** Break `02-plan.md` into small, independently demoable, end-to-end vertical slices.
* **Actions:**
  1. Decompose work into numbered parent slices (`1.`, `2.`, ...) and, where complex, nested sub-slices (`1.1`, `1.2`, ...).
  2. Each slice explicitly declares:
     * Affected data and applicable project-defined classifications (or `"none"`).
     * Affected components, interfaces, applicable product obligations, and dependencies.
     * **Parent-Slice Verification Target:** Unit/component tests, applicable project guard checks, and exact Scenario IDs (`SC-*`) unlocked by that parent slice.
  3. Write `03-tasks.md` and update `<NNN>-<story-name>.md`.
* **Gate:** Verify complete coverage of approved `FR-*`, `AC-*` and `SC-*` across parent slices before implementation.

### Stage 5: `/implement` — Dual-Mode Slice Execution & Verification

* **Invocation Modes:**
  * `/implement` (no arguments): Executes all remaining unchecked parent slices in `03-tasks.md` sequentially.
  * `/implement <slice-id-or-name>`: Executes only the targeted parent slice and stops.
* **Execution Cycle per Parent Slice:**
  1. **Implement Sub-Slices Sequentially:** Complete all sub-slices (`1.1`..`1.n`) in code without pausing to run E2E suites or showrunners mid-slice.
  2. **Implement & Run Mapped Tests (Parent-Slice Gate):** Write/update and run the exact unit/component tests, guard checks, and `SC-*` scenarios mapped to the parent slice in `03-tasks.md`.
  3. **Execution Discipline:** Follow the execution, evidence and resource constraints in `AGENTS.md` and the deterministic execution rules in `TEST_METHODOLOGY.md`.
  4. **Failure Gate:** Apply the Implement 2-Strike Circuit Breaker defined by `AGENTS.md` and `TEST_METHODOLOGY.md`. Stop and report when the limit is reached; Nightly Net is a separate testing mode, not an exception during Implement.
   5. **Showrunner Review:** After the required tests pass, conduct an independent Show-Runner review for each user-facing Parent Slice with applicable profiles, following the Show-Runner protocol and `AGENTS.md`. Fix constitutional violations and reverify before completion. Record findings and decisions, cite applicable acceptances and present findings that require a new PO decision under the [Issue status rules](#issue-status-and-known-behavior). If independent execution is unavailable, report the limitation and obtain PO direction before completing the applicable review gate. Do not impersonate an independent reviewer.
  6. **Check Off & Sync:** Once required verification and review decisions are satisfied, mark the parent slice complete in `03-tasks.md` and update `<NNN>-<story-name>.md`.

### Stage 6: `/reconcile` — Reality Audit & Story Closure

* **Invocation Modes:**
  * `/reconcile` (default): Executes directly without an additional reconciliation approval gate, subject to PO-reserved decisions and constitutional constraints.
  * `/reconcile --propose`: Presents proposed Fundamental edits for approval before applying them. Do not mark the Story reconciled until the approved updates are applied.
* **Actions:**
  1. Audit implemented code and tests against `01-spec.md` and `02-plan.md` (`Implemented`, `Changed`, `Partial`, `Deferred`, `Dropped`). Verify against actual implementation; never describe planned or deferred work as current truth.
  2. Update version tracker entries tied to this Story under the [registry rules](#version-level-registries). Cite applicable `Known Behavior` Issue IDs separately from requirement outcomes and test results.
  3. Synchronize durable architectural, product, and test updates into `knowledge/fundamental/`, respecting each document’s purpose and structure. Reconcile existing statements instead of accumulating duplicates; preserve unresolved work in Ongoing.
  4. Write `04-reconcile.md`, mark Reconcile `Completed` in `<NNN>-<story-name>.md`, mark the Story completed in the Version Control Hub, and report any remaining open release blockers for `<version>`.


---

## 4. Concurrent Development & Session Context

* Multiple Stories and versions may be active simultaneously. The active Story belongs to the working session, not a machine, developer, or repository-wide pointer. Resolve explicit identities first; otherwise use unambiguous session context. If uncertain, ask. Read the Story hub for persistent state rather than relying on chat history.
* Starting or switching Stories does not pause or change another Story. Pulls and merges do not change session identity or Story status. Pausing work is a Product Owner decision, not an automatic side effect.
* In distributed development, a designated Orchestrator serializes Story and version registration against the agreed shared Git branch. Publish each Story reservation before handoff. The shared branch is the coordination source of truth; the Orchestrator is a role, not a specific computer. Solo development requires no separate coordinator.
* `/register-story` and `/specify` share the same allocation rules. Only the Orchestrator allocates new identities in distributed mode; assigned participants can specify existing registered Stories. Other stages operate on existing Stories.
* Version transitions are coordinated against the agreed shared state. Git operations and integration of product changes remain under human control. Concurrent work does not authorize overwriting another participant's changes.

**Concurrent Workspace Isolation**

* Standard single-agent development uses the existing working directory and branch. Git worktrees are not required by default.
* Sequential agent sessions may reuse the same working directory and branch.
* Concurrent builders operating on separate computers or independent repository clones must use separate development branches. Additional Git worktrees are not required.
* When multiple builders concurrently modify the same local repository, each builder must operate in a separate Git worktree and on a separate development branch.
* Read-only agents do not require separate worktrees, provided the reviewed state remains stable throughout the analysis.
* If the required workspace isolation cannot be established, development must proceed sequentially.
* Integration remains subject to the existing RDD coordination and integration rules.

## 5. Version Lifecycle Operations

Version operations are outside the six-stage Story pipeline. They automate Knowledge organization, not strategic product governance, deployment, release readiness, or code integration.

### `/register-version` — Independent Version Registration

Accept an explicit new version name. If no registered versions exist under `knowledge/ongoing/`, including when the directory is absent or empty, register the initial version without a Base Version. Otherwise, require an explicit existing Base Version (e.g. `/register-version Create v1.1 based on v1`). Initialize the Version Control Hub and registries, with status `In Development`, and an empty `stories/` directory. For the initial version, record Base Version as `—` and initialize empty registries without inheritance. For subsequent versions, inherit from the explicitly designated base alone under [Problem inheritance and synchronization](#problem-inheritance-and-synchronization). Never migrate Stories or Sandbox cases, scan other versions for prior migrations, or change another version's status. A hotfix version can coexist with longer-running development and retain independent decisions.

### `/release-version` — Knowledge Transition After Product Release

The invocation records a product release already performed by the human team. It does not approve, execute, or verify that release. Open problems and incomplete implementation do not block this documentation operation.

**Resolve source and destination before mutation:**

* Use the explicitly identified active source version, or the sole `In Development` version. Ask if the source is ambiguous.
* With no other active version, initialize a successor using the next major integer by default (e.g. `v1` → `v2`, `v1.1` → `v2`) or the explicitly requested name. Record the source as Base Version. Ask if the name is ambiguous or already exists.
* With exactly one other active version, use it as destination without creating a new version.
* With two or more other active versions, ask the PO to choose one unless already explicitly selected. Do not mutate any files before resolving ambiguity and obtaining required Story dispositions.

**Story migration:**

| Recorded state | Action |
|---|---|
| Implementation not started (including Registered, Specify, Plan, Sandbox, Tasks) | Move automatically |
| Implementation started, Reconcile not completed (including Implement completed) | PO chooses Copy or Leave |
| Reconcile completed | Leave in source |

Use documented stage states; ask if contradictory. Do not inspect production code or rerun tests. Allocate new destination numbers sequentially from the highest existing prefix + 1, preserving source order. Rename directories and same-named hubs; move or copy corresponding version-scoped Sandbox cases consistently. Preserve approvals, stage states, task checkboxes, test evidence and decisions. Copied Stories retain an `Origin Story` link; historical references to the original remain unchanged. Repair all affected links for moved artifacts, including in released versions, without rewriting historical content. Preserve stable problem identities. Update both Version Control Hubs and record migration mappings.

#### Problem inheritance and synchronization

Use the explicit base for registration and the selected source and destination for release. Match stable problem identity and original evidence reference. Evaluate recorded acceptance applicability separately. Carry applicable `Known Behavior` with its original identity, rationale, scope and evidence and decision links. Carrying it applies the PO's recorded decision within its scope. Omit acceptances explicitly outside the destination's scope. Preserve independent decisions across active versions and hotfixes.

| Source Issue | Destination absent | Destination unresolved | Destination `Resolved` | Destination `Known Behavior` |
|---|---|---|---|---|
| Unresolved | Carry the unresolved reference | Retain destination status | Retain `Resolved` | Retain acceptance and report material conflicts |
| `Resolved` | No new row | During `/release-version` only, apply authorized forward resolution with source provenance | Retain `Resolved` | Retain acceptance and present relevant resolution evidence for a PO decision |
| `Known Behavior` with established applicability | Carry the original identity, acceptance and evidence | Retain destination status and present the acceptance conflict | Retain `Resolved` and report incompatible evidence or decisions | Retain one matching record and report differences in decision or scope |

When `Known Behavior` applicability is uncertain or decisions conflict, preserve destination statuses and the original acceptance and evidence references. Record the unresolved matter in the existing version operation record or hub, report it to the PO, and complete the documentation operation. Leave an absent destination Issue unassigned where applicability is uncertain. These uncertainties create no Release Blocker and do not alter escalation for identity collisions or unrelated lifecycle ambiguities. An independently active destination blocker takes precedence over carrying an incompatible acceptance. Record the acceptance conflict and preserve the blocker. Never choose a decision by the newest date or highest version number.

For Release Blockers, carry unresolved references and synchronize unresolved and `Resolved` states as before, using the first two rows and first three destination states above. `Withdrawn` is a version-scoped classification decision. Preserve a withdrawn source record in its version without creating a new blocker in the destination, applying technical resolution propagation, or changing an independent destination classification. Retain a destination's `Withdrawn` decision as recorded. Any associated Issue follows the Issue matrix separately. An incompatible classification outside the Known Behavior exception still follows existing escalation rules.

Forward resolution assumes the human team has integrated the fix. Version operations do not inspect implementation, verify the fix or perform integration. Preserve source statuses and original evidence. Repair links when Stories move, and retain links to the original evidence and acceptance when Stories are copied. Match identity, provenance and decision on retry so completed writes, rows and pending conflict records are reused.

**Finalize:** Update destination summaries, keep destination `In Development`, record transition details and mark source `Released` with the recorded release date (or command date if unspecified). Preserve the historical snapshot except agreed Story relocation, transition metadata and necessary reference repairs. Check documentation consistency only. Report moved, copied and retained Stories, inherited problems, propagated resolutions and carried or pending acceptances. Do not repeat completed migrations; report and resume interrupted transitions from recorded mappings without allocating duplicates.

### Version Operation Boundaries

Do not inspect or modify production code, schemas or runtime configuration, change Sandbox behavior, run tests, regenerate `tests/status/TEST-STATUS.md`, reassess completed work, deploy, execute Git operations or modify Fundamental. `tests/status/TEST-STATUS.md` is the independent record of latest test execution results; migration preserves recorded Story evidence without revalidation. The human team retains all strategic release decisions.
