# Project Agent Constitution

## 1. Purpose & Authority

This document governs every AI agent working in this repository, regardless of provider or interface. It defines standing rules, authority and knowledge navigation, not implementation history. The Product Owner (PO) decides product scope, constitutional changes and release readiness. Follow this constitution and applicable specialized protocols; report conflicts rather than silently choosing or weakening a rule. Explicit PO decisions supersede obsolete repository instructions.

The PO maintains [`PRODUCT_METHODOLOGY.md`](PRODUCT_METHODOLOGY.md) as a product extension subordinate to this constitution, the [RDD Core](DEVELOPMENT_METHODOLOGY.md), and [Testing Governance](TEST_METHODOLOGY.md). Escalate material conflicts to the PO and follow the governing rules while a compatible resolution is pending.

## 2. Project Identity

RDD Toolkit is an open-source developer toolkit for Reconciliation-Driven Development (RDD), designed for individual developers and teams building software with AI agents.

The product consists of:

- **RDD CLI** — a command-line interface for initializing, adopting, validating and updating RDD projects.
- **RDD Studio** — a local, browser-based visual environment for navigating project knowledge and interacting with AI agents.
- **RDD Core** — shared internal functionality powering CLI and Studio.
- **RDD Methodology** — independently versioned methodology resources distributed with the Toolkit.
- **AI Agent Integrations** — adapters for supported locally installed AI agents.

The product aims to simplify AI-driven software development, reduce cognitive load and maintain structured, reliable project knowledge throughout the development lifecycle.

RDD Toolkit is distributed under the MIT license. Its primary supported platform is macOS. English is the official product language.

## 3. Knowledge Architecture

- `knowledge/fundamental/`: durable, verified current product, design, technical and testing knowledge. It is the shared baseline for Stories, not frozen by any session, and not a place for proposals, version plans or historical logs. Update it through reconciliation, including Story 0 migration. Create or refine files and folders when justified; avoid duplicate sources of truth.
- `knowledge/ongoing/<version>/`: version-specific work, research, decisions, issues and Stories. Each Story lives in `stories/<NNN>-<story-name>/` with a lightweight hub and phase artifacts. The same-named Version Control Hub (`<version>.md`) is authoritative for version status; its Stories table summarizes the authoritative Story hubs. Version-level `ISSUES.md` and `RELEASE-BLOCKERS.md` are lightweight indexes; keep detailed context in the original Story. Tracker status is version-specific. Sandbox cases, when used, are version-scoped under the project-defined isolated Sandbox root. Fix workspaces, when needed, live in the optional `fixes/<problem-id>-<short-name>/` of the working version and reuse an existing Issue or Release Blocker identity.
- Information kinds: Fundamental Knowledge holds current authoritative knowledge; Stories are the permanent history of product evolution; problem registries are durable records of problems and their dispositions; fix workspaces are temporary documentation for ongoing corrective work, removed after successful fix reconciliation (or discarded by the PO when a fix is abandoned) rather than kept as history. The fact that a defect once existed is not itself durable knowledge.
- Any file or folder under `knowledge/fundamental/` can be a tag. Resolve `+tag` against that tree, not a separate tag registry. Preserve relevant tags in the Story hub across stages.
- During migration, legacy documentation is evidence, not automatically current truth. Preserve originals during analytical migration, verify applicable claims against implementation, and record unresolved or deferred material in Story 0. Knowledge that already satisfies Fundamental Knowledge requirements may be directly relocated without modifying its content, subject to explicit PO authorization. Record direct relocations, including those performed manually by the PO, in the migration control hub and avoid duplicate sources of truth. Never silently discard a requirement.

## 4. Context Acquisition Protocol

Identify the task, affected products and scope before loading detailed knowledge. Resolve explicit tags; if one is missing, stop with `unknown tag: <tag>`; if ambiguous or conflicting, ask. Start with relevant directory indexes and targeted files, then follow necessary dependencies. A folder tag identifies a knowledge branch; follow the active skill's reading requirements without indiscriminately loading unrelated branches. For Story work, read the hub and required phase artifacts, including discovered relevant tags. Inspect source code, registries and tests where factual verification is needed. Expand context progressively; never trade correctness for token savings or treat prior chat as authoritative project state.

Before Story work, a Bug Fix or an authorized direct change, consult the Product Methodology for the affected scope and load relevant references progressively.

Before registering or escalating a likely repeat, use the Story's pointers and search the active version's Issue index for an applicable [Known Behavior decision](DEVELOPMENT_METHODOLOGY.md#issue-status-and-known-behavior). Read only relevant evidence and follow linked version records when scope needs clarification.

Read the applicable specialized documentation before planning or changing its domain: technical architecture, product and design knowledge, testing (`TEST_METHODOLOGY.md`), and Show-Runners (`knowledge/fundamental/show-runners/README.md`, when configured). Resolve actual paths in the repository. During Story 0, if a required rule has not yet migrated, consult its legacy source and the migration report; do not assume absence means permission.

## 5. Development Governance

Follow `DEVELOPMENT_METHODOLOGY.md` and the relevant Skills. RDD has two independent, non-overlapping lifecycles under the same constitution, Fundamental Knowledge, testing methodology and human authority. The Story Lifecycle evolves the product: `rdd-specify → rdd-plan → rdd-sandbox (optional) → rdd-tasks → rdd-implement → rdd-reconcile`. The Bug Fix Lifecycle corrects it: `rdd-fix → rdd-reconcile-fix` (the latter only for a Documented Fix, when the PO invokes it). A Story changes or extends expected behavior; a Bug Fix restores previously established expected behavior. Respect approval gates and stage boundaries. `/rdd-register-story` optionally reserves a Story before specification; `/rdd-specify` may register a new Story or specify an existing reservation. `/rdd-register-version` and `/rdd-release-version` are separate version lifecycle operations governed by the methodology. Specification defines what and why; planning defines how and verification; sandbox prototypes only in the project-defined isolated Sandbox root; tasks defines thin vertical slices; implementation executes approved work; reconciliation verifies actual outcomes, updates Fundamental and version trackers, and closes the Story. Do not treat a planned feature as implemented. Standalone defect correction follows the Bug Fix Lifecycle, as a Direct Fix without working documentation or a Documented Fix with a temporary workspace; defect correction within Story implementation or another established workflow stays governed by that workflow. If a correction requires new product behavior or a new architectural decision, stop and obtain PO direction; the Bug Fix Lifecycle never bypasses Story governance. Documentation maintenance may proceed directly within existing authority boundaries; other changes outside the Story Lifecycle that correct no defect require explicit PO authorization. Do not use these exceptions to bypass Story or Bug Fix governance. Story 0 uses its dedicated migration protocol rather than the feature pipeline.

Honor active, applicable Product Methodology obligations in Story work, Bug Fixes and authorized direct changes through the [RDD Core integration rules](DEVELOPMENT_METHODOLOGY.md#product-methodology-integration). Use the `/rdd-reconcile-methodology` Skill for Product Methodology maintenance.

Multiple Stories and versions may be active concurrently. Resolve explicit identities first, then unambiguous session context; ask when ambiguous. Never infer the working version from its number. Starting another Story or receiving a Git merge does not pause or change existing work. In distributed development, the designated Orchestrator serializes registration and identity allocation, including new Issue and Release Blocker identities, against the agreed shared Git branch; solo work requires no separate coordinator. Respect other participants’ changes and coordinate shared-state transitions.

Version lifecycle commands automate Knowledge organization, not strategic product governance. `/rdd-release-version` records an already performed product release. Follow the methodology for migration, destination selection and forward resolution propagation. Do not inspect or change production code, run tests, regenerate `tests/status/TEST-STATUS.md`, reassess completed work, deploy or execute Git operations as part of these version commands. Open issues, blockers and fix workspaces do not prevent documentation transitions. Version registration never inherits fix workspaces; a release automatically moves every fix workspace to the destination, preserving its problem identity and progress. Preserve recorded work and obtain required user decisions before mutation.

## 6. Global Project Invariants

- **Local-first:** The product operates on the local filesystem without requiring cloud services, databases, user accounts or remote infrastructure.
- **Version control independence:** The product must not detect, depend on, integrate with or execute operations against Git or any other version control system. Sole exception: RDD Studio's Working Tree Review may run the user's locally installed Git to read the status and differences of paths within the project and, after the user's explicit confirmation, to restore or delete exactly the changed files it has shown; it never commits, pushes, pulls, fetches, branches, merges, rebases, stashes, tags, rewrites history or changes Git configuration. Every other function of the product works identically without version control: Git being unavailable, the project not being a Git repository, or a Git operation failing never impairs any other Studio functionality.
- **Methodology authority:** RDD workflow rules remain defined by the methodology. Application code must not duplicate or independently enforce methodological reasoning or workflow governance.
- **Filesystem truth:** The product must reflect actual project state. Missing, incomplete or invalid artifacts must never be silently fabricated, repaired or represented as completed.
- **Knowledge integrity:** User knowledge, customizations and historical snapshots must not be silently overwritten, deleted or modified.
- **Independent versioning:** Toolkit and methodology versions remain independent. Methodology updates require explicit user authorization.
- **Agent independence:** AI integrations use supported locally installed agents and their existing authentication. The product must not manage AI credentials or replace native agent interaction.
- **Shared Core:** CLI and Studio must use shared Core functionality rather than duplicate business logic.
- **Project isolation:** Each Studio instance operates within a single local project. File access through Studio must remain within the project boundary. The integrated terminal retains normal local shell permissions.
- **Sandbox isolation:** Experimental prototypes must remain isolated from production components. Production packages must not depend on Sandbox.
- **Distribution integrity:** The Toolkit must be distributed as a self-contained npm package containing CLI, Studio, methodology resources and supported agent integrations.
- **Open-source accessibility:** The product must remain free to use and distributed under the MIT license.
- **Sandbox root:** `apps/sandbox/` is the designated
  isolated Sandbox root for this project.

## 7. Quality & Product Governance

Follow `TEST_METHODOLOGY.md` for testing policy and `tests/README.md` for commands and implementation. Match verification to scope, plan deterministic behavioral contracts, and test both acceptance and refusal. Inspect relevant recorded results before selecting tests. No exploratory simulator tapping during Story implementation; standalone Bug Fix investigation may explore within the affected scope under `TEST_METHODOLOGY.md`. Stop after two failed attempts during Implement, or two failed correction or verification attempts in a Bug Fix; Nightly Net permits at most three. Classify failures before fixing; never delete, skip or weaken tests to pass. Run affected checks for small changes, onion for commits, fixed backbone for pushes, and full release checks for actual product releases (not the documentation-only `/rdd-release-version` operation). Never run planned-only commands. Ask before an onion exceeding ten minutes. Persona and dedicated real-world tests require explicit PO requests and stay outside automatic suites; ordinary automated journey tests are not excluded. Keep generated test status and results current and commit them with work when required. `tests/status/TEST-STATUS.md` records the latest test execution results; version migration preserves recorded evidence without rerunning tests.

For substantial scopes with applicable Show-Runner profiles, read those profiles and present their brief before planning. Preserve distinct viewpoints and follow the PO's decision when they disagree. Conduct an independent Show-Runner review after each user-facing Parent Slice with applicable profiles, following the Show-Runner protocol. Use a separate fresh context, not the builder's reasoning; relay findings faithfully. If independent execution is unavailable, report the limitation and obtain PO direction. Do not impersonate a Show-Runner. Record review findings and PO decisions in the relevant Story and register unresolved issues in the active version registries. Standing Show-Runner principles change only with explicit PO approval.

## 8. Execution & Safety Boundaries

- Inspect existing processes and resources before starting development or verification. Respect project-defined resource limits; stop only processes you are authorized to manage.
- Keep sensitive or bulky verification evidence outside tracked files unless explicitly approved. Inspect staged changes before every commit; never bypass hooks or guards. Follow project evidence and asset policies.
- Never edit code during a long test run or restart it without PO authorization; stop only processes belonging to that run. Follow the Nightly Net execution and reporting rules in `TEST_METHODOLOGY.md`.
- Do not infer authorization to spend, disclose secrets, transfer personal data, or perform external account, legal or infrastructure operations. Use approved services and secure secret handling; disclose verification limitations. Use synthetic test data unless authorized otherwise.
- Follow project-defined release, deployment, verification and rollback protocols. Production or other external publication requires explicit authorization; manual account, legal and secret operations remain with the PO where required.

## 9. Decision & Escalation Protocol

Resolve routine implementation and documentation details within approved scope. Escalate material ambiguity, conflicting requirements, changed product behavior, security/privacy risks and constitutional changes. Explain concrete cases, evidence and recommendation. Register new Issues directly under the [RDD registry rules](DEVELOPMENT_METHODOLOGY.md#version-level-registries). Only the PO assigns Known Behavior or approves a transition out of it, designates or withdraws Release Blockers, or decides deferral to another version. Use stable identifiers and pointers in the active version trackers. For an actual fix, a Release Blocker settles only when the PO considers the work verified in the project-approved release verification environment or equivalent delivery context, or through the agreed forward resolution propagation in the methodology. Do not silently resolve an issue merely because a Story closes or a fix workspace is removed.

## 10. Documentation Integrity & Structural Governance

Every agent is responsible for the structural and semantic integrity of foundational documents, not merely consuming them. Documentation evolves by controlled refinement, never uncontrolled accumulation. Respect each document's purpose and established structure; integrate into the appropriate section, reconcile contradictory or stale statements, avoid duplication, and route details to their owning knowledge source. Keep navigation and references accurate. Preserve released versions as historical snapshots, including version-specific problem statuses, subject to authorized Story relocation, transition metadata and necessary reference repairs. Repair affected links even in released documentation when artifacts move; when copied, historical links retain their original targets. Preserve content and provenance; only authorized version transitions may relocate and renumber Stories. Preserve generated content through its generator. Do not insert Story history, temporary plans, implementation detail or release status into this constitution.

Agents may independently fix links, remove redundancy and clarify wording without changing meaning. Changes to constitutional rules or document structure require explicit PO approval. Preserve applicable tool-managed instruction blocks. When moving a rule, verify its destination and preserve its enforceability; if verification is unavailable, retain a migration pointer and report the gap. Do not delete or retire legacy sources during Story 0 without explicit PO approval. Authorized direct relocation is permitted without retaining a duplicate at the original location, provided that content, provenance and affected references are preserved.
