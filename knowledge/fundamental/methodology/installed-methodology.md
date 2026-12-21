# Installed Methodology

Inventory of what is installed. The documents listed here are the authoritative sources of the methodology; this file does not restate their rules.

## Governing documents (repository root)

| File | State |
|------|-------|
| `AGENTS.md` | Present, with §2 Project Identity and §6 Global Project Invariants configured by the Product Owner (including the designation of `apps/sandbox/` as the isolated Sandbox root), and, since Story `v3/004`, the public Documentation in §2, its relation to Knowledge in §3 and the *Presentation deliverables* invariant in §6. Since Story `v3/010`, three narrowly worded sentences also name `/rdd-rename-version` among the version lifecycle commands and permit its structural reference repairs within Knowledge, including Fundamental and Released version documents (§3 and §5). Since Story `v2.2/006`, §7 limits verification between Parent Slices and §9 states the corrected Release Blocker settlement rule. |
| `DEVELOPMENT_METHODOLOGY.md` | Present (RDD Core). |
| `TEST_METHODOLOGY.md` | Present (Testing Governance). |
| `PRODUCT_METHODOLOGY.md` | Present, with two obligations adopted through `/rdd-reconcile-methodology` on 2026-12-16 (Story `v3/004`): **PM-1 Public Documentation currency** (active since its bootstrap condition held, 2026-12-16) and **PM-2 Presentation releases**. See [public-documentation.md](../product/public-documentation.md). |

## Installed Skills (`.claude/skills/<name>/SKILL.md`)

Story Lifecycle: `rdd-register-story`, `rdd-specify`, `rdd-plan`, `rdd-sandbox`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile`. Bug Fix Lifecycle: `rdd-fix`, `rdd-reconcile-fix`. Version lifecycle: `rdd-register-version`, `rdd-release-version`, `rdd-rename-version` (Story `v3/010`: renames an `In Development` version, its folder, hub and version-scoped Sandbox cases, repairing structural references and the Story hubs' `Version` field and recording the former name in the hub's `Formerly` field; it changes no product version and is not registration, migration or release). Product Methodology maintenance: `rdd-reconcile-methodology`. Migration of an existing project: `rdd-migrate` (Story `v2/001`, whose real-agent acceptance is unfinished). Each Skill's directory name, frontmatter `name` and slash command are identical.

## Distributed copy

These files are the **development copy**: they govern work on this repository. A separate, independently versioned copy of the methodology is distributed with the Toolkit in `packages/methodology`; the two are maintained independently and their differences are not defects. See [distributed-methodology.md](distributed-methodology.md).

Current state (at the `2.2.0` freeze of Story `v2/006`, 2026-12-15, by `verify --development-copy --include-templates`): the distributed methodology `2.2.0` equals the development copy byte for byte for the governing documents, `PRODUCT_METHODOLOGY.md` and all thirteen Skills. `AGENTS.md` differs only in sections 2 and 6, which the distributed template keeps as placeholders (the one reported difference). A later change to the development copy is not in `2.2.0`, which never changes. Since Story `v3/004` (2026-12-16) the development copy's `AGENTS.md` differs from the template in sections 2, 3 and 6, and its `PRODUCT_METHODOLOGY.md` holds PM-1 and PM-2, so the same check reports **two** differences, both informational; the distributed `2.2.0` is unchanged. Since Story `v3/010` (2026-12-19) the development copy also holds the `rdd-rename-version` Skill (so fourteen Skills), the `Formerly` and command text of `DEVELOPMENT_METHODOLOGY.md` and the three sentences of `AGENTS.md`, all of which the distributed methodology `2.3.0` carries byte for byte (governing document and Skill; the `AGENTS.md` template carries the same three sentences); the check reports only the informational template differences. Since Story `v2.2/006` (2026-12-21) the same holds for the distributed `2.4.0`: its governing documents and fourteen Skills equal the development copy byte for byte, and its `AGENTS.md` template carries the same changes in sections 7 and 9.

**The project manifest is behind the files.** `.rdd/manifest.json` of this repository still records methodology `2.3.0`, by the Product Owner's decision: the installed Toolkit bundles `2.3.0`, and with a manifest at `2.4.0` its Studio would have no record contracts for this project and show no Story or version states. Until a Toolkit that bundles `2.4.0` is installed and `rdd update` is run, `rdd validate` reports the changed files as `resource-modified` warnings (10 on 2026-12-21, no errors), which is expected.

## Knowledge structure currently present

- `knowledge/fundamental/`: this knowledge (no `show-runners/` yet).
- `knowledge/ongoing/`: version-specific work. It is the authoritative source for registered versions and Story state, which this knowledge does not duplicate. No fix workspace (`fixes/`) exists.

## Referenced but absent

- `knowledge/fundamental/show-runners/README.md`: no Show-Runner profiles are configured.
- `tests/status/net/`: not created yet (see [test-infrastructure.md](../testing/test-infrastructure.md)); `tests/status/FLAKY.md` exists (one confirmed flaky test). `tests/README.md`, `tests/status/TEST-STATUS.md` and `tests/status/TEST-STATUS-by-hand.md` exist.
- A dedicated Story 0 migration protocol: `AGENTS.md` and `DEVELOPMENT_METHODOLOGY.md` refer to it, but no document or Skill defining it is installed.
