# 004-superstory — Research notes

Raw discovery for [01-spec.md](./01-spec.md), 2026-12-22, at commit `739cd65`. **Fact** means read in the source or observed in a run; everything else is labelled.

## 1. Where Stories are assumed to be flat

| Place | What it assumes | Effect on a nested Story |
|---|---|---|
| `AGENTS.md` §3 | "Each Story lives in `stories/<NNN>-<story-name>/`" | The constitution needs one sentence (Product Owner approval of its text) |
| `DEVELOPMENT_METHODOLOGY.md` §1 | Story folder path, "its full version-scoped path identifies it"; C1 is read in every `stories/` folder except `000-migration` | Identity by full path already works for a nested path; the path form and the contracts need extending |
| §3 Stage 0, §5 | Number = highest prefix in `stories/` + 1; the Orchestrator serializes | A second numbering scope, inside the Superstory |
| §3 Stage 3 | Sandbox case at `<version>/<NNN>-<story-name>/` | A nested `001-audit` would collide with a top-level `001-…` unless the path mirrors the nesting |
| §4 | Fixes live in the version's `fixes/` | None: decision 7 keeps this |
| §5 | Concurrent builders are allowed in separate worktrees | Narrowed inside one Superstory (decision 8) |
| §6 release | Classifies, numbers and moves whole Story folders | Needs the split of one Superstory over two versions |
| §6 rename, Skill rule R5 | Updates `Version` only in hubs at `stories/<NNN>-<story-name>/` | Nested hubs would keep the old version name. Links (R1 to R3) already work at any depth |
| §7 | One `stories/000-migration` per project | None: Story 000 is never a part |
| Six stage Skills | Identity `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/` | Each names the path form |
| `rdd-register-story`, `rdd-specify` | Number allocation; one row in the version's Stories table | Parent is the Superstory hub instead of the version hub |
| `rdd-reconcile` §5.4 | Marks the row in the Version Control Hub | Same: the parent table |
| `rdd-release-version`, `rdd-rename-version` | As §6 | As §6 |
| `rdd-fix` | Nothing about the depth of a Story. It forbids a parallel fix for a defect that belongs to a Story's implementation | Changed by the decision of 2026-12-22: a fix listed in a Superstory's hub and a part are never implemented at the same time |
| `rdd-reconcile-fix` | Nothing about the depth of a Story | Changed by the correction of 2026-12-22: a listed Documented Fix is finished, and frees its place, only when this Skill has removed the workspace |
| `rdd-register-version`, `rdd-reconcile-methodology`, `rdd-migrate` | Nothing about the depth of a Story | None found |

## 2. Code

| Code | Fact |
|---|---|
| `packages/methodology/src/records/contracts.ts` | One contract set per methodology version, chosen by exact version. `3.0.0` is published and no longer changes, so a new methodology version is needed |
| `packages/core/src/records/read.ts`, `readRecords` | Lists `stories/` one level deep; every folder except `000-migration` is read as a six-stage Story |
| `packages/methodology/src/structure/rule-sets.ts` | A folder in `stories/` must hold its same-named hub. A Superstory satisfies this as it is. Extra entries are never findings |
| `packages/core/src/shared/targets.ts` | A Story target has exactly five path segments; a nested Story is refused as a target |
| `packages/core/src/snapshot/message.ts` | Sends every record that is not Story 000 as a Story with six stages |
| `packages/presentation/src/snapshot/validate.ts` | A Story is a path and six stages: a nested path passes unchanged |
| `packages/presentation/src/world/versions.ts`, `unclosedOf` | Counts by the prefix `<version>/stories/`, so nested Stories count once they are in the message |
| `packages/presentation/src/world/ongoing.ts`, `kindOf` | Recognizes a Story at depth 3 and its documents at depth 4 only |
| `apps/studio/src/server/records.ts` | A change deeper than six segments never triggers a reading. A nested hub has seven, so its change would appear only at the 20-second reading |
| `apps/studio/src/page/terminal/TerminalCloud.tsx` | Names a terminal by "Story NNN" from a five-segment target |
| `packages/agents/src/command-contract.ts` | A fixed list of ten commands with their target kinds; a new Skill does not appear in Studio by itself |
| `apps/sandbox/src/shell/registry.ts` | Finds cases at `experiments/<version>/<case>/`, one level below the version; a nested case needs one more pattern (this repository's development tooling) |
| `tools/distribution/contract/inventory.json`, `packages/agents/test/fixtures/`, `tools/methodology/test/` | Pin the list of Skills and the resource identity; two new Skills change them |

## 3. What an unchanged Toolkit shows (observed)

A throwaway project (methodology `3.0.0`) with a Superstory `001-replay-season`, a nested `001-audit` whose Specify cell is deliberately invalid, and an approved part without a folder:

| Surface | Observed |
|---|---|
| `rdd validate` | Exit 0, no error, **one** warning: `Story stages (C1)` missing in the Superstory hub. The nested invalid cell is **not** reported: nested Stories are not read |
| Records message | The Superstory as a Story with six `missing` stages; the nested Story absent |
| Studio, the Superstory folder and its hub | A Story and a Story hub with "no information, not recorded" for all six stages |
| Studio, the nested Story and its documents | An ordinary folder and ordinary documents: they can be entered and opened, with no state and no actions |
| Studio, the Story actions board of the Superstory | "No guidance: the Story's stages cannot be read", and **all six stage commands offered** |
| Studio, the release letter | Stories not closed: "at least 0" |

The Studio rows come from the built recognition, guidance and release functions called with that state, not from a browser.

**An older Toolkit** meets a new methodology version, not this state: it has no contract set for it, so Studio shows no recorded state for the whole project and `rdd validate` reports the version as not bundled. That is the existing rule for every new methodology version, not an effect of the Superstory.

## 4. Collisions

- No Story hub in this repository has a `## Parts` section or a `Closure` field.
- Eleven Story folders hold subfolders (`evidence/`, `verification/`, `sandbox/`). None has the form `<NNN>-<name>`, and a reader must not look into a folder that is not a Superstory.
- There is **no rule for cancelling a Story** today: a Story is closed only by Reconcile. "Removed" is therefore a new state, and it needs a definition for a part whose folder or code already exists.

## 5. Converting an ordinary Story

Work for an agent: move the Story's files into `<NNN>-<name>/001-<name>/`, rename nothing at the top, write the Superstory hub in the old hub's place, move the Sandbox case one level down, and repair links. The version's row and every link to the hub's path stay valid as paths, though they now open the Superstory hub.

Links to repair, measured on three Stories (links that climb out of the folder / files elsewhere that name it): 14 / 25, 9 / 8 and 0 / 5. Two of the three have implementation started, so a convertible Story will usually have fewer. The link classes R1 to R3 of `/rdd-rename-version` apply, including its known gaps (Issue `Q-047`).

## 6. Public Documentation (PM-1)

`tools/presentation impact` on 2026-12-22: no drift. 32 of the 40 pages declare a resource that this Story would change, so all 32 need their check. Pages whose statements change: `guides/parallel-work` (it says "The methodology has no mechanism that orders or blocks one Story behind another"), `story-lifecycle`, `story-lifecycle/specify`, `story-lifecycle/reconcile`, `story-lifecycle/sandbox`, `guides/fix-a-bug`, `concepts/versions`, `guides/versions`, `reference/skills`, `reference/records`, `reference/project-structure`, `reference/glossary`.
