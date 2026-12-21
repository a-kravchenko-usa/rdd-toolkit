# 006-make-testing-great-again — Reconciliation

Closed on 2026-12-21. Every requirement is implemented. No source, test or package file was changed by this Reconcile. The Story's work is uncommitted on base commit `f23a2ce21469`. Closure is not a release approval.

## 1. Requirement audit

Evidence: the diff of the in-scope files, [the implementation log](./03-implementation-log.md) and `tests/status/TEST-STATUS.md`. No file covered by a recorded run changed after that run.

| Requirement | Outcome | Evidence |
|---|---|---|
| FR-001 to FR-007; AC-001 to AC-005 | Implemented | `TEST_METHODOLOGY.md` §5 equals the approved plan 2.1 and 2.2 |
| FR-008 to FR-011; AC-006 to AC-008 | Implemented | The four Skills, identical in `.claude/skills/` and `.agents/skills/` |
| FR-012; AC-009 | Implemented | Read-through table in the log; `AGENTS.md` equals the approved text (P-1) |
| FR-013; AC-010 | Implemented | `tests/README.md`; the named workspaces exist and have a `test` script. The push backbone command was not run |
| FR-014; AC-011 | Implemented | Development-copy comparison repeated now: only the two template differences. Earlier versions and historical fixtures unchanged |
| FR-015; AC-012 | Implemented | Section 3 (Fundamental) and section 4 (public pages) |
| FR-016; AC-015 | Implemented | The approved `Q-059` wording in the four texts of both copies; the reference to the Core's §6 adapted as plan 2.5 states |
| AC-013 | Implemented | Read-through; commit, push and release requirements keep their strength |
| AC-014 | Implemented | Slices took about 12 s, 4.5 min and under 1 min of commands; no full regression suite was run |
| `SC-*` | None planned | Test Pyramid Gate: rule text and versioned data |

**Deviations:** none in scope. The `Q-073` test correction was outside the Story and approved separately by the Product Owner.

## 2. Verification and its limits

- All targeted runs of the three slices ended green. Two tests failed once and passed after their outdated expectations were corrected: `matrix.test.ts` (version pattern) and `commands-session.test.ts` (`Q-073`).
- **Not verified:** that an agent actually follows the new rules. They are written instructions, checked by reading only.
- **Not run:** the commit Onion and the push backbone. No commit was made.
- **Show-Runners:** none configured; no user-facing slice.

## 3. Fundamental Knowledge

- `methodology/distributed-methodology.md`: what `2.4.0` carries, its identities, acceptance and limits.
- `methodology/installed-methodology.md`: the changed `AGENTS.md` sections; why this repository's manifest stays at `2.3.0` and the 10 expected warnings.
- `product/methodology-updates.md`: the path to `2.4.0`, and what a project with a customized `AGENTS.md` changes itself.
- `testing/test-infrastructure.md`: where the rules and commands are; the push backbone; the latest full run. **A sentence telling agents to run the whole suite before closing a Story contradicted FR-005 and was replaced.**
- The bundled version in `README.md`, `product/` (`project-initialization`, `project-validation`, `agent-integrations`, `distribution`) and `technical/` (`project-initialization`, `project-validation`, `workspace-architecture`, `methodology-updates`, `distribution`).

## 4. Product Methodology

- **PM-1.** The impact check after the Fundamental update lists the same 40 pages as slice 3. They were searched for statements this Story makes false: the bundled version, settlement, and verification at a slice, commit, push or release. One was found and corrected: `concepts/versions` still named `2.3.0` as bundled. With slice 3 that makes 15 corrected pages. The search covered this Story's facts only, not every statement of each page.
- **Validator:** 116 of 116 after the correction.
- **Source digests:** not refreshed. `verify-page` refuses uncommitted sources; the pages wait under `Q-054`.
- No availability term, publication restriction or identifier changed. **PM-2** does not apply.

## 5. Trackers

| ID | State |
|---|---|
| `Q-059` | `Resolved`: delivered as methodology `2.4.0` |
| `Q-073` | `Resolved` during Implement |
| `Q-054` | `Open`: extended with this Story's pages |
| `Q-056`, `Q-061` | `Open`: existing test failures, outside this Story |

No `Known Behavior` decision applies. Version v2.2 has no open Release Blocker (`RB-003` to `RB-006` are `Resolved`).

## 6. What remains for the Product Owner

- **Commit:** its Onion will probably exceed ten minutes, because nearly every workspace depends on `packages/methodology`, and then needs approval first.
- **After the commit:** page-by-page verification of the public pages (`Q-054`).
- **This repository's manifest:** moves to `2.4.0` through `rdd update` once a Toolkit that bundles it is installed.
