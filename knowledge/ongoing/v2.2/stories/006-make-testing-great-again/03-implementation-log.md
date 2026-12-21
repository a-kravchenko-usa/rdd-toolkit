# 006-make-testing-great-again — Implementation Log

## Slice 1: the corrected rules in this repository (2026-12-21)

**Changed:** `TEST_METHODOLOGY.md`, `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md`, the Skills `rdd-plan`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile` (both folders), `tests/README.md`. `PRODUCT_METHODOLOGY.md` unchanged.

### Read-through (AC-009, AC-013)

"TM" is `TEST_METHODOLOGY.md` §5.

| Spec §10 case | Deciding sentence (TM) |
|---|---|
| Shared primitive used nearly everywhere | "including direct consumers of a contract it changes"; "Depending on a changed component is not by itself a reason to run the dependent's whole suite" |
| 30-second full suite | "prohibited without the Product Owner's prior approval, however short it is"; "The Product Owner may always order a broader run" |
| Small whole component suite | "running a whole component suite needs a stated reason" |
| Build or test configuration change | "name the risk and ask" |
| 6-minute estimate takes 11 | "may finish, and its duration counts"; "start no further verification of it" |
| Rerun at 9 minutes | "Once the time spent on the slice exceeds ten minutes" (not yet exceeded, so allowed) |
| No basis for an estimate | "say so and start with the narrowest checks" |
| Commit between slices | "A commit or push made between slices runs its own checks" |
| Older breakdown with a full run | "covers a full or over-ten-minute run only if that run was presented separately"; `rdd-implement` step 2 says to ask |

A search of the in-scope files for the old settlement wording, "whole suite runs", "well under a minute", "full suite" and "full regression" found no contradicting statement. Commit, push and release requirements are unchanged in the methodology; the distributable text names no workspace or tool of this repository; nothing NFR-1 excludes was added.

### Verification

| Check | Outcome |
|---|---|
| `RDD_DEVELOPMENT_COPY_ROOT="$PWD" npm test -- --workspace tools/methodology -- record-contracts record-format rename-skill migration-skill` | 74 of 74 passed |
| `diff -r -x .DS_Store .claude/skills .agents/skills` | identical |
| The workspaces named in `tests/README.md` exist and have a `test` script (read, not run) | confirmed |

Time spent: about 12 s of commands. No failed attempt.

## Slice 2: methodology `2.4.0` (2026-12-21)

### 2.1 Candidate (awaiting the Product Owner's approval of its identities)

Built in the session scratchpad from a copy of `packages/methodology`; nothing in the repository's distributed methodology changed.

| Item | Value |
|---|---|
| Resource-set identity (`2.4.0`, 18 resources) | `87b73b51f656014c01c5118fc01e35050b1979fe0af6e6d526416468f8a506d6` |
| Structure rule set identity (`2.4.0`, content of `2.3.0`) | `e3e97820b7d1dd851730b98df2797c5d4f231e6f8a2210550802a6786fbcf02e` |
| Changed resources | 7: `AGENTS.md` template, `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, Skills `rdd-plan`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile` |
| Development-copy comparison of the candidate | only the two known template differences |

The six non-template resources are the repository files byte for byte; the template carries the same three sentence edits as `AGENTS.md`. **Next:** after approval, 2.2 freeze, 2.3 pinned expectations and the slice checks.

### 2.2 and 2.3 Freeze and pinned expectations

**Approval (Product Owner, 2026-12-21):** "I approve freezing methodology 2.4.0 with the following identities", naming the resource set `87b73b51…06d6` and the structure rule set `e3e97820…f02e`, and directing slices 2 and 3 with the mapped checks only, without commit, push, release or Reconcile.

The frozen resources, manifest and ledger equal the approved candidate byte for byte. Added the `2.4.0` structure rule set and record contract set (content of `2.3.0`), the initial-version constant and the agent baseline (version, sizes, digests). Pinned expectations were changed individually, with new `2.4.0` anchors in `accepted-version` and `accepted-structure-rules`. As the plan predicted, updates from `2.0.0` and `2.1.0` now count one more "replace" and one fewer "current". `apps/studio/test/rename-skill-support.ts`: comment only. Earlier versions, historical fixtures and `.rdd/manifest.json` are unchanged.

### Verification

| Check | Outcome |
|---|---|
| `npm run typecheck`, `npm run lint` (run again after the last test edits) | passed |
| `packages/methodology` `test/records.test` | 7 of 7 |
| `packages/core` `initial-version` | 123 of 123 |
| `packages/agents` `claude-code-baseline` | 14 of 14 |
| `tools/methodology`, four files | 23 passed, 7 skipped |
| `tools/distribution`, four files | 82 passed, 1 failed (attempt 1, below); the failing test then passed |
| `apps/studio` `records-delivery commands- context-scenarios` | **134 passed, 1 failed** (`Q-073`) |
| `apps/cli`, five files | 65 of 65 |
| `verify --development-copy --include-templates` | only the two known template differences |

Time spent: about 4.5 minutes of commands.

**Matrix failure, attempt 1.** `test/matrix.test.ts`, the installed update from `2.0.0`: out-of-date expectation. The applied-line pattern writes the version as `2\.3\.0`, which the search for pinned versions missed. Corrected to `2.4.0`, 15 replaced, 2 current; the rerun passed. Two more such patterns, in `update-process` and `init-initial-version`, were corrected before those files ran.

### Finding Q-073

`commands-session.test.ts` expects no `images` field on a shell session. Cause and status are in the Issue row. It is outside this Story, so it was neither fixed nor rerun at first.

**Disposition (Product Owner, 2026-12-21):** "I approve the targeted Q-073 correction within this implementation session", limited to confirming the intended behavior, updating the expectation and rerunning that file.

- **Intended behavior confirmed:** the `Q-069` row is `Resolved` and records that shell terminals take a dropped image; `apps/studio/src/server/terminal/registry.ts` lists `images: true` for a session with no started program.
- **Correction:** the expected keys in `commands-session.test.ts` now include `images`. No source changed.
- **Verification:** `npm test -- --workspace apps/studio -- test/commands-session.test.ts`, 5 of 5 passed (3 s). No other suite was run.

`Q-073` is `Resolved` and slice 2 is complete.

## Slice 3: public Documentation (2026-12-21)

**Changed (14 pages):** `guides/testing` (new section `#parent-slice`, overview row, settlement), `concepts/issues-and-blockers`, `story-lifecycle/plan`, `tasks`, `implement`, `reference/glossary`, `reference/platforms`, and the version statements of `studio/visual-world`, `studio/terminals`, `guides/versions`, `guides/parallel-work`, `concepts/roles`, `reference/skills`, `reference/records`. `story-lifecycle/reconcile`, `guides/review-and-approve` and `getting-started/first-story` were read and do not contradict the rule. New rules are marked as development state; no identifier was removed or renamed, and no source digest was refreshed (`Q-054`).

| Check | Outcome |
|---|---|
| `npm test -- --workspace public-documentation` | 116 of 116 |
| `node tools/presentation/dist/cli.js impact` | 40 pages with changed sources (expected; exit 1 reports drift) |

**Affected pages:** introduction, introduction/why-rdd, introduction/principles, getting-started, getting-started/installation, new-project, first-story, existing-project, concepts/knowledge, governing-documents, roles, versions, issues-and-blockers, story-lifecycle, specify, plan, sandbox, tasks, implement, reconcile, guides/ai-agents, review-and-approve, fix-a-bug, testing, parallel-work, versions, product-methodology, updating, studio, studio/visual-world, knowledge, terminals, reference/cli, skills, agent-integrations, project-structure, records, platforms, troubleshooting, glossary.

Time spent: under 1 minute of commands.
