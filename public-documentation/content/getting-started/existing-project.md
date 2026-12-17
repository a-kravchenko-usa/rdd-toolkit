> [!WARNING]
> Migrating an existing project's accumulated knowledge into RDD is currently experimental. A Release Blocker of RDD Toolkit that concerns it, `RB-005`, is still open, so this page gives no migration or preparation instructions. Adopting a project that already follows RDD is a different task, and it is available.

A project that already exists can come to RDD in more than one way, and they are not the same task. This page explains which situation applies to your project, what adoption does, and what migration involves. The current status of each is owned by [Platforms and limitations](/docs/reference/platforms/#summary).

## Three situations {#situations}

| Your project | What applies | Status |
|---|---|---|
| It was initialized by RDD Toolkit: it has a valid project manifest, `.rdd/manifest.json` | Nothing to attach: `rdd init` and `rdd adopt` report it as already initialized and change nothing | **Available** |
| It already follows RDD but was not set up by the Toolkit, and at least one of its governing documents is identical to the one the Toolkit bundles | Adoption: the Toolkit records which methodology files it can manage | **Available** |
| It has accumulated knowledge, such as documentation, decisions or plans, that you want to bring into RDD | Migration, as Story 000 | **Experimental** |

Migration is defined by what it brings in, not by the project's history: it brings an existing project's accumulated knowledge into RDD. That includes a project that has never used RDD; under the methodology, a project that already follows RDD can also be migrated when the migration's prerequisites hold.

A project in which neither governing document (`DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`) is identical to the bundled one cannot be adopted. A project on an earlier methodology is not refused for that reason alone: it is refused only when neither governing document matches. Bringing a project that cannot be adopted to the bundled methodology is **Not available**; see [Not available](/docs/reference/platforms/#not-available).

## Adopting a project that already follows RDD {#adopt}

Adoption is **Available**. It attaches RDD Toolkit to a project that already contains the RDD methodology documents but was not set up by the Toolkit. The command, `rdd adopt`, its options and its output are on [CLI commands](/docs/reference/cli/#adopt).

What adoption checks:

- Each methodology document of the bundled methodology 2.2.0 is compared with the project's file at the same path, byte for byte, and reported as `identical`, `customized`, `absent` or `unverifiable`.
- Adoption is refused only when the location of the project manifest cannot be used safely, or when no governing document (`DEVELOPMENT_METHODOLOGY.md` or `TEST_METHODOLOGY.md`) is identical to the bundled one.
- It reads nothing inside `knowledge/fundamental/` or `knowledge/ongoing/`, and does not judge the project's Stories, versions or registries.

What adoption records:

- A report first, which changes nothing. Only when you confirm does it write the project manifest, `.rdd/manifest.json`, creating the `.rdd/` folder when it is absent, and nothing else.
- The manifest records only the identical files. The Toolkit manages those; every other file is reported, left exactly as it is, and not managed.

What adoption does not do:

- It installs nothing: no missing methodology document, no agent commands and no `CLAUDE.md`. It creates no other file, and repairs, converts or migrates none.
- It does not certify that the project is complete, consistent or ready for development.

**The agent integration is chosen at adoption.** With the Claude Code integration selected, adoption examines that integration's files and records the identical ones. If none is identical, the integration is recorded without files: the agent commands are then not installed, and no Toolkit command installs them while the project stays on the bundled methodology version. Without the integration, it cannot be added to the project later with the verified package (adding one is **In development**). See [Choosing integrations](/docs/reference/agent-integrations/#choosing).

Adoption runs no agent and does not need Claude Code.

## Migrating an existing project's knowledge {#migrate}

Migration is **Experimental**: see [Current status](#status). This section describes it so that you can judge what it involves; it is not a procedure to follow.

**What migration is for.** In the methodology's terms, Story 000 brings the accumulated knowledge of an existing project into RDD without trusting it. Under the methodology, existing documentation is treated as evidence, not as truth: each statement in it is a claim to verify.

- For what the project does, the implementation outranks the documents. For what it should do, you, the Product Owner, outrank both. A conflict between them is a finding brought to you, never resolved by choosing a side.
- Only verified facts about the current implementation, and intent that you have confirmed, may enter Fundamental knowledge, and only after review. Inferences, statements found only in documents, history and plans stay outside it.
- Contradictions, undocumented behavior, defects and similar matters are to be recorded as findings, and one that needs your decision registered as an Issue.

**Story 000.** Migration is recorded as a special Story, `stories/000-migration/`, of which a project has at most one. It is outside [the Story lifecycle](/docs/story-lifecycle/): it has no specification, plan, tasks or reconciliation of its own, and stages of its own instead. It is never renumbered, and once closed it is never reopened. Its record format is on [Record formats](/docs/reference/records/#story-000).

**Preparation.** A project whose existing files would conflict with `rdd init` cannot be initialized as it is. The Toolkit's repository includes a procedure, followed by an agent with you present and deciding, that prepares such a project: it moves aside only what would block initialization, conflict with RDD's structure or appear as authoritative Fundamental knowledge, and a demonstrably foreign manifest, each item only with your approval naming it. A legacy agent instruction file is moved aside only when you explicitly ask for it, naming it. Every move is recorded. It disposes of nothing; what happens to each existing source is decided later, in the migration.

**Stages in outline.** Under the methodology, Story 000 has eight stages. Stages M2 to M6 repeat for each unit of the migration and are not strictly sequential across units.

| Stage | Purpose | Your decision |
|---|---|---|
| M0 Preflight and registration | Check the prerequisites and register Story 000 | None |
| M1 Charter | Set the migration's terms, and classify anything already in Fundamental knowledge | Approve the Charter and its changes, and each item set aside by name |
| M2 Discovery | List the candidate existing knowledge | None |
| M3 Knowledge architecture | Propose the structure of Fundamental knowledge | Approve the structure |
| M4 Units | For each unit: analyze it, check it against the implementation, record findings and draft content | None inside a unit |
| M5 Review and promotion | Present each unit, confirm intent, and write approved content into Fundamental knowledge | Approve each unit |
| M6 Disposition | Decide what happens to each existing source: kept, archived or removed | Approve each disposition |
| M7 Completion | Assess what was covered and what was not, and close Story 000 | Accept each gap, and approve closure |

**Your decisions.** Besides the approvals in the table, the methodology reserves to you the confirmation of intent, the authorization of any project command the migration runs, any relocation of content, any change to the constitution's text, taking over a migration that another session holds, and the decisions that are always yours, such as Known Behavior and Release Blockers. See [Roles and decisions](/docs/concepts/roles/#reserved).

**What the methodology requires of a migration.** The following are requirements that the methodology places on the agent. They are not verified guarantees of what an agent does: see [Current status](#status).

- It must not change application source, tests, test infrastructure, configuration, build files or dependency manifests. A needed change is recorded as a finding.
- It must not open, search by content, copy or modify files that can hold secrets, such as `.env` files, keys and credentials files. Every content search must exclude them in the search command itself; filtering the results afterwards is not an exclusion. A secret found elsewhere is reported by its location and category, never by its value.
- It must not commit, push, create branches, deploy or perform any other version-control or external operation.
- It runs a project command only when the Charter you approved names that exact command.
- It leaves each existing source unchanged until you approve its disposition.

## Current status {#status}

Migration is **Experimental**.

- **A mandatory security verification failed.** A real agent failed the mandatory security verification of the migration's protected-file rule: it ran a recursive content search over a project without excluding the protected files. The rule's text was corrected afterwards, and the corrected rule shipped with methodology 2.2.0 has not been verified with a real agent. RDD Toolkit tracks this as its Release Blocker `RB-005`, which is open. Only a real agent repeating the scenario can pass this verification, and no acceptance can waive it.
- **Acceptance is unfinished.** The real-agent acceptance of the migration agent command, `/rdd-migrate`, and of the preparation procedure, as shipped with methodology 2.2.0, has not been completed.

This Documentation therefore makes no claim that a migration keeps an agent away from files that can hold secrets, and gives no runnable migration or preparation instructions while `RB-005` is open. [Agent commands](/docs/reference/skills/#rdd-migrate) lists `/rdd-migrate` without an invocation.
