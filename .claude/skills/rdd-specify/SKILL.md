---
name: rdd-specify
description: Transform a feature idea or user request into a structured, unambiguous feature specification inside the selected version's stories folder. Does not make technical decisions or modify source code.
---

# Specify Story

You are responsible for converting the user's story request into a clear, complete, and testable specification inside `/knowledge/ongoing/<version>/stories/`.

Your output serves as the source of truth for subsequent development stages (`/rdd-plan`, `/rdd-sandbox`, `/rdd-tasks`, `/rdd-implement`, `/rdd-reconcile`).

---

## 1. Resolve Tags, Version & Initialize Story

Before reading or writing any specification content, resolve any `+tag` arguments passed with the command (e.g., `/rdd-specify +product/import +tech/storage`):

- **Verify Existence:** Each `+tag` must correspond to an existing subfolder or file inside `/knowledge/fundamental/`. If any tag does not exist, **stop immediately** and output: `unknown tag: <tag>`. Never guess or auto-correct tag names.
- **Apply Hierarchy:** Tags are hierarchical. When a tag and a parent of it on the same path are both given, read both; the more specific one takes precedence.
- **Detect Conflicts:** If two specified tags contradict each other or create ambiguous scope, **stop and ask** the user for clarification before proceeding.

Apply the Context Acquisition Protocol in `AGENTS.md` and the tag rules in `DEVELOPMENT_METHODOLOGY.md`. The agent's configured instructions supply the constitution; do not redundantly reload it. Load relevant indexes, files and necessary dependencies progressively.

### Resolve Version and Story Identity

Support two invocation modes:

- **New Story (`/rdd-specify <requirements>`):** Register a new Story and proceed with specification.
- **Registered Story (`/rdd-specify --story <story-identity> <requirements>`):** Continue specification of an explicitly identified existing Story without allocating a new identity.

#### New Story Mode

- Resolve the target version according to the version resolution rules defined by `/rdd-register-story`.
- Follow the Story identity allocation, registration authority, and initialization rules defined by `/rdd-register-story`.
- Create the Story folder and its Control Hub, remove an empty `.gitkeep` from `stories/` ([Empty folders](../../../DEVELOPMENT_METHODOLOGY.md#1-knowledge--document-architecture)), initialize the specification template, and update the corresponding Version Control Hub before discovery begins and before producing any research artifacts.
- **With `--superstory <identity>`** (`/rdd-specify --superstory <identity> <requirements>`): register the Story as a part under section 6 of `/rdd-register-story`, in the Superstory's folder; the Superstory's parts table, not the Version Control Hub, is its parent table.

#### Registered Story Mode

- Resolve the explicitly provided Story identity to an existing Story directory.
- Verify that the Story belongs to a version whose Version Control Hub records `In Development`. If the version is `Released`, stop and ask the Product Owner for clarification.
- Read its Control Hub and existing specification template.
- Accept only Stories whose Specify stage is `Not Started`, `In Progress` or `Awaiting Approval`. An approved specification is refused.
- If the Story cannot be resolved unambiguously, stop and ask the user.
- Never allocate a new number, rename the directory, or create a duplicate Story.

#### Common Rules

- The full path `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/` is the Story identity. It remains unchanged throughout normal Story execution and may only be relocated or renumbered through authorized version lifecycle operations, or by `/rdd-superstory` when it turns the Story into a Superstory.
- **Superstories.** If the given path is a Superstory's own (its hub has a `## Parts` and no `## Stages` section), stop, say that it is a Superstory and list its parts. If the Story is a part of one, its identity is `knowledge/ongoing/<version>/stories/<NNN>-<superstory>/<NNN>-<story-name>/`: read the Superstory hub first and follow [Superstories](../../../DEVELOPMENT_METHODOLOGY.md#superstories), which also governs the part's row and line.
- Bind the current execution session to the resolved Story.
- Set the Specify stage to `In Progress` and initialize or update `Relevant tags`.
- Preserve existing Story artifacts and recorded progress.
- Never modify the status of another Story when switching the session context.
- If discovery is interrupted, retain the Story and its recorded state for subsequent continuation.

---

## 2. Gather and Synthesize Input

Collect context from the following discovery sources:

- **User Requirements:** Extract goals, constraints, and explicit `+tag` flags from the prompt.
- **Product Methodology:** Follow the [RDD Core integration rules](../../../DEVELOPMENT_METHODOLOGY.md#product-methodology-integration) to identify active obligations for the affected scope and load their relevant references.
- **Fundamental Docs:** Review matched documents in `/knowledge/fundamental/` to understand existing approved decisions and identify which codebase modules are affected.
- **Project Code (Targeted Inspection):** Inspect the public interfaces, validation contracts, and domain models of the affected components, and read inside the target modules when you need facts, to ground the specification in existing capabilities. Make no technical decisions there, and never scan the entire repository or design new implementation code.
- **Internet Research & AI Domain Knowledge:** When needed, research domain rules, standards, or edge cases (e.g., applicable domain standards and business rules) and save any raw research notes inside the story folder.

> **Artifact Rule:** Any raw research notes, reference tables, or temporary files produced during discovery **must** be saved exclusively inside the resolved story folder (`/knowledge/ongoing/<version>/stories/<NNN>-<story-name>/`), never in `/knowledge/fundamental/` or the repository root.

If essential business requirements are missing or ambiguous, ask the user targeted questions before finalizing the specification. Use the [RDD Issue status rules](../../../DEVELOPMENT_METHODOLOGY.md#issue-status-and-known-behavior) to discover acceptances relevant to the proposed scope and check for likely repeat findings before registering new Issues in the selected version. Cite applicable decisions by stable ID and preserve Product Owner authority. Keep detailed evidence in the Story and use pointers to version registries rather than duplicate entries.

---

## 3. Analyze Requirements

Identify and document only the sections relevant to the requested feature:

- **Purpose:** Why this feature is needed and what problem it solves.
- **Scope:** What is explicitly included in this story.
- **Out of Scope:** What is explicitly excluded or deferred.
- **User Stories:** Who needs the feature and what they want to accomplish.
- **Functional Requirements:** Specific, verifiable behaviors the system must support (numbered `FR-001`, `FR-002`, etc.).
- **Business Rules:** Domain conditions, rulesets, restrictions, and expected system behavior.
- **Non-Functional Requirements:** Reliability, offline behavior, performance, security, or privacy constraints.
- **Acceptance Criteria:** Objective conditions that determine whether the feature is complete (numbered `AC-001`, `AC-002`, etc.).
- **Edge Cases:** Exceptional scenarios, invalid states, and failure conditions.
- **Dependencies:** Known dependencies on existing functionality, ongoing stories, or fundamental docs.

Record applicable product obligation identifiers or names and their impact on scope, requirements or acceptance in the relevant sections of `01-spec.md`.

---

## 4. Technical Boundaries

This stage defines **WHAT** the system should do, not **HOW** it will be implemented.

Do **not**:
- Modify source code or configuration files.
- Create technical implementation plans or slice breakdowns (reserved for `/rdd-plan` and `/rdd-tasks`).
- Define formal test scenarios or test suites (reserved for `/rdd-plan`).
- Choose frameworks, libraries, database schemas, or API endpoints unless already mandated by `/knowledge/fundamental/`.
- Make unapproved technical assumptions.
- Modify Fundamental, production code, configuration or existing Story artifacts outside this Story. Version Control Hub updates required for Story registration, version-level issue tracking and, for a part of a Superstory, its row and line in the Superstory hub are permitted under the constitutional authority rules.

Apply relevant constitutional requirements to the specification as product constraints, not implementation choices. Identify affected data and any applicable project-defined classifications, flag unresolved required classifications for PO clarification, and identify applicable cross-cutting and product obligations. Leave technical design, event implementation and slice-level declarations to `/rdd-plan` and `/rdd-tasks`.

---

## 5. Complete Story Hub & Create Specification

1. **Update the existing Story Hub (`<NNN>-<story-name>.md`):**
   - Keep the Story identity allocated in Section 1.
   - Record the title, version, `Relevant tags`, stage statuses and links to existing artifacts, and a concise summary of key decisions and issue pointers.
   - Keep detailed requirements in `01-spec.md`, not in the hub.

2. **Create or Update the Specification File (01-spec.md):**
   - Write the full specification to `/knowledge/ongoing/<version>/stories/<NNN>-<story-name>/01-spec.md` containing only the relevant sections:
     1. Overview
     2. Problem Statement
     3. Goals
     4. Scope & Out of Scope
     5. User Stories
     6. Functional Requirements (numbered `FR-001`, `FR-002`, ...)
     7. Business Rules
     8. Non-Functional Requirements
     9. Acceptance Criteria (numbered `AC-001`, `AC-002`, ...)
     10. Edge Cases
     11. Dependencies
     12. Open Questions
   - Store any raw research outputs or temporary notes exclusively inside `/knowledge/ongoing/<version>/stories/<NNN>-<story-name>/`.

> **Note:** Ensure `Relevant tags` includes both explicit `+tag` inputs and any additional `/knowledge/fundamental/` files or folders discovered to be affected during requirement analysis.

---

## 6. Review & Approval Gate

After writing `01-spec.md`:

- Verify that every Functional Requirement (`FR-xxx`) is covered by at least one Acceptance Criterion (`AC-xxx`).
- Verify each acceptance criterion traces to the applicable requirements and is objectively testable.
- Verify there are no contradictions with `/knowledge/fundamental/` (if a conflict is found, highlight it explicitly and ask for clarification).
- Present a concise summary of the specification, the initialized `Relevant tags`, and any `Open Questions` to the user.

**Do not consider the specification approved automatically.**

- Once the specification is ready for review, set Specify to `Awaiting Approval` in the hub. Keep later stages `Not Started`.
- Wait for explicit Product Owner approval of `01-spec.md`. Only then mark Specify `Completed` and record the approval in the hub. `/rdd-plan` may proceed only after this gate.
- If the PO requests revisions before approval, set Specify back to `In Progress`, update the existing `01-spec.md` and relevant hub entries, verify coverage again, and return to `Awaiting Approval`. Do not create a new Story.
- **Record contracts:** write the hub's stage states as [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) defines. At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once.
- Later Plan–Sandbox refinement remains within the same Story and must never invoke `/rdd-specify` again.

---

## 7. Final Output

Report concisely:
- **Story Folder & Main Doc Path:** `/knowledge/ongoing/<version>/stories/<NNN>-<story-name>/<NNN>-<story-name>.md`
- **Relevant Tags:** List of applied fundamental paths
- **Feature Summary & Key Requirements:** Brief overview of `FR-xxx` and `AC-xxx`
- **Open Questions:** Any unresolved decisions
- **Specification Path:** `<story-folder>/01-spec.md`
- **Approval Status:** Actual hub status (`In Progress`, `Awaiting Approval`, or `Completed`).
