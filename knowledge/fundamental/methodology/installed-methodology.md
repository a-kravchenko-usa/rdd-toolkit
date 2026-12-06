# Installed Methodology

Inventory of what is installed. The documents listed here are the authoritative sources of the methodology; this file does not restate their rules.

## Governing documents (repository root)

| File | State |
|------|-------|
| `AGENTS.md` | Present, with §2 Project Identity and §6 Global Project Invariants configured by the Product Owner (including the designation of `apps/sandbox/` as the isolated Sandbox root). |
| `DEVELOPMENT_METHODOLOGY.md` | Present (RDD Core). |
| `TEST_METHODOLOGY.md` | Present (Testing Governance). |
| `PRODUCT_METHODOLOGY.md` | Present but empty (zero lines), so it adds no obligations. |

## Installed Skills (`.claude/skills/<name>/SKILL.md`)

`register-story`, `specify`, `plan`, `sandbox`, `tasks`, `implement`, `reconcile`, `reconcile-methodology`, `register-version`, `release-version`.

## Knowledge structure currently present

- `knowledge/fundamental/`: this knowledge (no `show-runners/` yet).
- `knowledge/ongoing/`: version-specific work. It is the authoritative source for registered versions and Story state, which this knowledge does not duplicate.

## Referenced but absent

- `knowledge/fundamental/show-runners/README.md`: no Show-Runner profiles are configured.
- `tests/status/TEST-STATUS-by-hand.md`, `tests/status/FLAKY.md`, `tests/status/net/`: not created yet (see [test-infrastructure.md](../testing/test-infrastructure.md)). `tests/README.md` and `tests/status/TEST-STATUS.md` exist.
- A dedicated Story 0 migration protocol: `AGENTS.md` and `DEVELOPMENT_METHODOLOGY.md` refer to it, but no document or Skill defining it is installed.
