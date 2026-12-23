# Reconciliation: Existing Project Migration (v3.1/001)

Closed on 2026-12-23 at `5b96f00`, on the Product Owner's direction: "The acceptance is mine: I ran /rdd-migrate on a real project and it works."

**Not run, by the Product Owner's decisions of 2026-12-23, not passed and not reopened:** slices 8 to 12, the old slice 13 with the checks due only there, and Full Tests at closure.

## Audit

The acceptance is the Product Owner's use of the command as a whole. It is not a pass of any single criterion. The run's methodology version, agent and project are not recorded.

| Requirements | Outcome | Evidence and limits |
|---|---|---|
| FR-001, FR-002, FR-004 | Implemented | The `rdd-migrate` Skill, §7 of the RDD Core and the deterministic suites ([log](./03-implementation-log.md), slices 3, 6, 7) |
| FR-003 | Changed | Delivered as methodology `2.1.0`; later bundled versions carry it, `3.0.0` in the published Toolkit and `3.1.0` in the development state |
| FR-005 to FR-034, FR-039 to FR-043, FR-045 | Implemented | As written instructions of §7, the Skill, the release Skill and the preparation procedure; accepted as above. The protected-file and other rules rest on the agent following them |
| FR-035 to FR-037 | Implemented | The four-import `CLAUDE.md` and its note; deterministic tests (slice 2) |
| FR-038, FR-044 | Implemented | The packaged procedure and the approved inventory changes (slice 7) |
| FR-046 | Implemented | The roadmap amendment was applied on 2026-12-07 ([tasks](./03-tasks.md)); the roadmap is not in this repository, so it was not inspected again |
| FR-047 | Changed | Deterministic verification was performed. The real-agent verification was performed in part and the rest was replaced by the Product Owner's acceptance |

| Acceptance criteria | Outcome | Evidence and limits |
|---|---|---|
| T class: AC-004, AC-037 to AC-041, AC-044, AC-052, AC-068 | Implemented | Deterministic tests; SC results below. AC-044 now updates to the bundled `3.1.0`, not `2.1.0` |
| R class: AC-001 to AC-003, AC-045, AC-046, AC-048, AC-057, AC-067, AC-071 | Implemented | Records of slices 3, 6 and 7 and their deterministic suites |
| AC-042 | Changed | No claim of guaranteed loading (slices 2 and 3; not searched again now). `Q-003`, which was to stay `Open`, was later resolved by the Product Owner |
| AC-043, AC-064 | Implemented | Fundamental states the four imports and the migration as they are (below) |
| AC-070 | Implemented | `Q-006` was registered and later resolved by Story `v3/002` |
| AC-035, AC-036, AC-047, AC-059 | Dropped | Their remaining checks were due in the removed slices. Earlier results stay in the log and are not a pass |
| F class: AC-005 to AC-034, AC-049 to AC-051, AC-053 to AC-056, AC-058, AC-060 to AC-063, AC-065, AC-066, AC-069, AC-072 to AC-075 | Dropped (scenario verification) | The behavior is delivered as written instructions; the scenarios were not completed as planned |

**Historical real-agent evidence**, bound to the candidates it ran on: AG-1 passed on `2.1.0` ([results](./03-ag1-reverify-results.md)), apart from X-04 `legacy-fundamental`, later recorded as not passed; in AG-2, X-05 to X-07 passed and X-08 failed twice, its text corrected afterwards ([results](./03-ag2-results.md)); the protected-file failure was verified again on `2.3.0` ([record](../../../../../tests/status/TEST-STATUS-by-hand.md)).

| Scenario | Outcome | Latest recorded result ([TEST-STATUS](../../../../../tests/status/TEST-STATUS.md)) |
|---|---|---|
| SC-001 to SC-004 | Implemented (now against `3.1.0`) | Passed, 2026-12-23, at `3a4dd538` |
| SC-005 | Implemented | Installed-package case passed, 2026-12-23, at `43b52342` |
| SC-006 | Implemented | Passed, 2026-12-23, at `3a4dd538` |

Non-functional requirements: context economy and scale (NFR-1, NFR-2) were not measured. No Show-Runner profile exists; Sandbox was skipped.

**Product obligations.** PM-1: slice 13 made migration **Available** with a page of instructions, and the pages were verified ([check](./03-documentation-check.md)). The published Toolkit `3.0.0` and release `v3.0.0` still say **Experimental**. PM-2: no release was produced.

## Fundamental

- [README.md](../../../../fundamental/README.md): migration is Available and accepted.
- [distributed-methodology.md](../../../../fundamental/methodology/distributed-methodology.md): the same in place of the unfinished acceptance, and two sentences that repeated it removed.
- [project-adoption.md](../../../../fundamental/product/project-adoption.md): the same.
- [public-documentation.md](../../../../fundamental/product/public-documentation.md): the existing-project restriction is lifted; 41 pages.

## Registries

- **Registered:** `Q-082` (`Open`), finding N-3, which no registry held.
- **Unchanged:** `Q-070`, `Q-076`, `Q-077` (`Open`); `Q-071` (`Known Behavior`).
- **Release Blockers:** none is recorded for `v3.1`.
