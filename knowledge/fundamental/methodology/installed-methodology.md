# Installed Methodology

Inventory of what is installed. The documents listed here are the authoritative sources of the methodology; this file does not restate their rules.

## Governing documents (repository root)

| File | State |
|------|-------|
| `AGENTS.md` | Present, with §2 Project Identity and §6 Global Project Invariants configured by the Product Owner (among them `apps/sandbox/` as the isolated Sandbox root and the *Presentation deliverables* invariant) and one project-specific rule in §3 on the public Documentation. Its other sections are those of the distributed template. |
| `DEVELOPMENT_METHODOLOGY.md` | Present (RDD Core). Describes every command; the detailed steps are only in the Skills. |
| `TEST_METHODOLOGY.md` | Present (Testing Governance). |
| `PRODUCT_METHODOLOGY.md` | Present, with three obligations: **PM-1 Public Documentation currency** (active) and **PM-2 Presentation releases**, adopted through `/rdd-reconcile-methodology` on 2026-12-16 (Story `v3/004`; see [public-documentation.md](../product/public-documentation.md)), and **PM-3 Changelog** (Story `v3.1/006`). |

## Installed Skills (`.claude/skills/<name>/SKILL.md`, and the same files in `.agents/skills/` for Codex)

Story Lifecycle: `rdd-register-story`, `rdd-specify`, `rdd-plan`, `rdd-sandbox`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile`. Bug Fix Lifecycle: `rdd-fix`, `rdd-reconcile-fix`. Version lifecycle: `rdd-register-version`, `rdd-release-version`, `rdd-rename-version` (renames an `In Development` version, its folder, hub and version-scoped Sandbox cases, repairing structural references and the Story hubs' `Version` field and recording the former name in the hub's `Formerly` field; it changes no product version and is not registration, migration or release). Superstories: `rdd-superstory` (creates, changes and continues a Superstory, and turns a Story whose Implement is `Not Started` into one) and `rdd-sync-superstory` (refreshes a Superstory's hub from its parts). Product Methodology maintenance: `rdd-reconcile-methodology`. Migration of an existing project: `rdd-migrate`, which also holds the migration rules (7.1 to 7.10). Each Skill's directory name, frontmatter `name` and slash command are identical.

## Distributed copy

These files are the **development copy**: they govern work on this repository. A separate, independently versioned copy of the methodology is distributed with the Toolkit in `packages/methodology`; the two are maintained independently and their differences are not defects. See [distributed-methodology.md](distributed-methodology.md).

Current state (2026-12-24, by `verify --development-copy --include-templates`): the governing documents and all sixteen Skills equal the distributed `3.1.1` byte for byte, and the two Skill folders hold the same files. The check reports two differences, both informational: `AGENTS.md` (sections 2, 3 and 6) and `PRODUCT_METHODOLOGY.md` (PM-1 to PM-3; the template holds the heading only).

**The project manifest matches the files.** `.rdd/manifest.json` of this repository records methodology `3.1.1` and Toolkit `3.1.0`, written on 2026-12-24 by a confirmed `rdd update` of the repository's own build at the Product Owner's direction; the update changed the manifest only. `rdd validate` gives no error and no warning. `AGENTS.md` and `PRODUCT_METHODOLOGY.md` are the project's own and not managed. A Toolkit that bundles an earlier methodology, such as the published `3.1.0`, has no record contracts for `3.1.1`, so its Studio shows no Story or version states for this project until it is replaced.

## Knowledge structure currently present

- `knowledge/fundamental/`: this knowledge (no `show-runners/` yet).
- `knowledge/ongoing/`: version-specific work. It is the authoritative source for registered versions and Story state, which this knowledge does not duplicate. No fix workspace (`fixes/`) exists.

## Referenced but absent

- `knowledge/fundamental/show-runners/README.md`: no Show-Runner profiles are configured.
- `tests/status/net/`: not created, because no Nightly Net has been recorded (see [test-infrastructure.md](../testing/test-infrastructure.md)).
