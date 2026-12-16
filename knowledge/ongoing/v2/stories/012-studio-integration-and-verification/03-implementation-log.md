# 012-studio-integration-and-verification — Implementation Log

Execution record of `/rdd-implement` (full mode, from slice 1). Sanitized: `<REPO>` is the repository root, `<TMP>` the user's temporary directory, `<user>` the local account. Raw listings stay outside the repository.

## Progress

| Slice | Code | Automated verification | Evidence |
|---|---|---|---|
| 1. Stability baseline: the process leak (`Q-018`) | done (1.1 to 1.3, and the `Q-025` runner correction of scope amendment 1) | passed (see "Verification of slice 1" and "Scope amendment 1") | recorded; **accepted by the Product Owner 2026-12-15**; `Q-025` Resolved, `Q-018` stays `Open` |
| 2. Stability baseline: the timing failures classified | done (investigation; P-A and P-B applied; one diagnostic message) | passed: `apps/studio` 1567 of 1567; build, typecheck, lint exit 0 | recorded; **accepted by the Product Owner 2026-12-15** (corrections approved); `Q-011`, `Q-012`, `Q-014`, `Q-018` stay `Open` |
| 3. Hostile terminal output, executed (`Q-013`, `RB-004`) | done (3.1 to 3.3; the channel test synchronized with the observation, Product Owner-approved) | passed: `apps/studio` 1575 of 1575, `apps/cli` 733 of 733, `tools/distribution` 589 of 589 (2897 of 2897 in one recorded run); build, typecheck, lint exit 0 | recorded; **accepted by the Product Owner 2026-12-15**; `Q-013` and `RB-004` stay `Open` pending the final-candidate verification incl. the manual browser check |
| 4. Installed security and launch, and the readiness figure | done (`checkInstalledSecurity`, `measureReadiness`, record field `readiness`) | passed: `tools/distribution` 596 of 596; the readiness field shown by the whole `verify-studio` run (613 of 613); the breaker was reached once and cleared by the Product Owner (option A) | recorded |
| 5. Installed records and the synthetic project | done (`records-run.ts`) | passed: `tools/distribution` 599 of 599 | recorded |
| 6. Installed commands and the stand-in agent | done (`commands-run.ts`) | passed: `tools/distribution` 602 of 602 | recorded |
| 7. Installed release and archive | done (`archive-run.ts`) | passed: `tools/distribution` 605 of 605 (one defect of the new check corrected) | recorded |
| 8. Installed search and Working Tree Review | done (`tree-run.ts`) | passed: `tools/distribution` 608 of 608 (one defect of the new check corrected) | recorded |
| 9. One continuous installed session | done (`session-run.ts`; matcher corrected as approved) | passed: `tools/distribution` 613 of 613 incl. the whole `verify-studio` run; `apps/studio` with slice 10 | recorded |
| 10. The statement, the by-hand record tooling and the checklist | done (`--items`, five disclosures, `consistency`, `by-hand-checklist.md`) | passed: `tools/distribution` 634 of 634 and `apps/studio` 1575 of 1575 (2209 of 2209) | recorded; the statement text is a draft until the Product Owner's approval in slice 12 |
| 11. Rehearsal candidate | done (`864aa6d2…`, outside the repository) | passed: every automated gate except the full `npm test` (reserved for slice 12): `tools/distribution` 634 of 634, `studio` 108 of 108, `multi-node` 3 of 3, `linux` 3 of 3 (45 cases each); consistency informational | recorded; no evidential status |
| 12. Final candidate and its automated gates | done (`9f44ccfd…8b26`, outside the repository) | passed: every gate on the final digest, including the full `npm test` 4789 of 4789; `consistency` supports the statement | recorded (raw, outside the repository until slice 14) |
| 13. The by-hand journey and the real-agent checks | done as recorded (Chrome 158.0.8127.108: 7 items passed, 4 not checked; real agent: not run; by decision of the Product Owner) | no automated gate rerun (no byte changed) | recorded; **SC-006's passing oracle not met**; `Q-013`/`RB-004` open |
| 14. Consistency gate, evidence bundle and readiness report | done (`evidence/9f44ccfd…/`, `readiness-report.md`) | no test rerun; `consistency` passed (gate 12) | recorded |

**Next action:** the Product Owner's review of the final report; `/rdd-reconcile` is the next stage and starts only when the Product Owner invokes it. Nothing is committed, pushed or published.

**Circuit breaker:** no test failed in this slice; no failed attempt recorded. One direct (unrecorded, diagnostic) `vitest` run is listed below.

## Entry (2026-12-15)

- Gate: specification approved 2026-12-14, plan revision 1 approved 2026-12-15, Sandbox `Skipped`, tasks revision 1 approved 2026-12-15 with five clarifications. Version `v2` is `In Development`. No pending refinement.
- Repository: HEAD `662bce9`, working tree dirty (73 changed paths: Stories `v2/001`, `v2/006` and this Story's records). The agent runs no Git operation (PD-2).
- Machine: macOS, Node.js 24.22.2, load averages 2.26 / 2.43 / 2.41 at the inventory.
- No `vitest`, `npm test`, `turbo` or test-reporter process is alive. The only test-related live processes are the orphans below.

## 1.1 Cleanup inventory of existing orphans (read-only, 2026-12-15 about 09:07)

Collected with `ps`; nothing was signalled, attached to or modified. A candidate is any process whose command names `rdd-studio-project-*`, `studio-seams` or `rdd.js … studio`.

**Result: 98 candidates, all with the same shape.**

| Aspect | Finding |
|---|---|
| Owner | `<user>` (the current user), all 98 |
| Parent | PID 1 (`launchd`), all 98: their launching process (the test runner) has ended |
| State | `S` (sleeping), all 98 |
| Kind | 31 × `node <REPO>/apps/cli/bin/rdd.js --cwd <TMP>/rdd-studio-project-<id> studio --no-open`; 67 × `node <REPO>/apps/cli/test/fixtures/test-cli.mjs --cwd <TMP>/rdd-studio-project-<id> studio-seams --no-open` |
| Project directory | **none of the 98 directories exists any more** (the tests removed them) |
| Oldest / newest start | 2026-12-12 about 23:00 / 2026-12-15 08:03 |
| Test run completed? | Yes for every one: no Vitest, reporter or `npm test` process of any run is alive, and the project path of each belongs to no running process and no existing directory |
| Clusters | `test-cli.mjs studio-seams` appears in groups of 6 or 7 per run (12-12 23:0x to 12-13 00:5x, 12-13 12:2x, 12-14 23:5x, 12-15 00:1x, 12-15 08:0x); `rdd.js studio` appears one or two per run on 12-13 12:2x and 12-14 08:1x to 12-15 08:0x |

Newest cluster (2026-12-15 08:03) matches the full `npm test` of Story `v2/006` (about 8 minutes) that completed before this Story began.

| PID | Kind | Started (local) | Project path (sanitized) | Project dir exists | Parent |
|---|---|---|---|---|---|
| 4355 | rdd.js studio | Dec 14 11:02:40 2026 | `<TMP>/rdd-studio-project-OzPbtm` | no | launchd (1) |
| 5235 | rdd.js studio | Dec 15 08:03:16 2026 | `<TMP>/rdd-studio-project-LKbdiH` | no | launchd (1) |
| 5259 | test-cli studio-seams | Dec 15 08:03:16 2026 | `<TMP>/rdd-studio-project-ij67vG` | no | launchd (1) |
| 5260 | test-cli studio-seams | Dec 15 08:03:17 2026 | `<TMP>/rdd-studio-project-3wcZ5A` | no | launchd (1) |
| 5331 | test-cli studio-seams | Dec 15 08:03:18 2026 | `<TMP>/rdd-studio-project-jt8JFZ` | no | launchd (1) |
| 6256 | test-cli studio-seams | Dec 15 08:03:34 2026 | `<TMP>/rdd-studio-project-OZbJGH` | no | launchd (1) |
| 6315 | test-cli studio-seams | Dec 15 08:03:35 2026 | `<TMP>/rdd-studio-project-pn4a3X` | no | launchd (1) |
| 6320 | test-cli studio-seams | Dec 15 08:03:35 2026 | `<TMP>/rdd-studio-project-o9ZRGS` | no | launchd (1) |
| 7184 | rdd.js studio | Dec 14 12:24:13 2026 | `<TMP>/rdd-studio-project-ErGkr8` | no | launchd (1) |
| 9291 | rdd.js studio | Dec 14 23:55:16 2026 | `<TMP>/rdd-studio-project-r16SdJ` | no | launchd (1) |
| 9292 | test-cli studio-seams | Dec 14 23:55:17 2026 | `<TMP>/rdd-studio-project-sxf1Ye` | no | launchd (1) |
| 9300 | test-cli studio-seams | Dec 14 23:55:17 2026 | `<TMP>/rdd-studio-project-OA9Uh4` | no | launchd (1) |
| 9361 | test-cli studio-seams | Dec 14 23:55:19 2026 | `<TMP>/rdd-studio-project-bTBQfw` | no | launchd (1) |
| 10392 | test-cli studio-seams | Dec 14 23:55:35 2026 | `<TMP>/rdd-studio-project-sQ3a4p` | no | launchd (1) |
| 10401 | test-cli studio-seams | Dec 14 23:55:35 2026 | `<TMP>/rdd-studio-project-DUAaBi` | no | launchd (1) |
| 10406 | test-cli studio-seams | Dec 14 23:55:35 2026 | `<TMP>/rdd-studio-project-a7T6Jd` | no | launchd (1) |
| 16442 | rdd.js studio | Dec 14 11:10:28 2026 | `<TMP>/rdd-studio-project-6kfrcz` | no | launchd (1) |
| 18389 | rdd.js studio | Dec 14 21:14:35 2026 | `<TMP>/rdd-studio-project-e7YkIQ` | no | launchd (1) |
| 18680 | rdd.js studio | Dec 14 21:32:10 2026 | `<TMP>/rdd-studio-project-nAiIJM` | no | launchd (1) |
| 18892 | rdd.js studio | Dec 14 09:35:00 2026 | `<TMP>/rdd-studio-project-Xm9Bsr` | no | launchd (1) |
| 23118 | test-cli studio-seams | Dec 13 00:00:16 2026 | `<TMP>/rdd-studio-project-kS29BI` | no | launchd (1) |
| 23123 | test-cli studio-seams | Dec 13 00:00:16 2026 | `<TMP>/rdd-studio-project-a4dpFQ` | no | launchd (1) |
| 23188 | test-cli studio-seams | Dec 13 00:00:18 2026 | `<TMP>/rdd-studio-project-XgB1Ya` | no | launchd (1) |
| 23251 | rdd.js studio | Dec 14 12:32:34 2026 | `<TMP>/rdd-studio-project-2VHfQC` | no | launchd (1) |
| 24211 | test-cli studio-seams | Dec 13 00:00:34 2026 | `<TMP>/rdd-studio-project-lygaMj` | no | launchd (1) |
| 24230 | test-cli studio-seams | Dec 13 00:00:34 2026 | `<TMP>/rdd-studio-project-ogjtnQ` | no | launchd (1) |
| 24238 | test-cli studio-seams | Dec 13 00:00:34 2026 | `<TMP>/rdd-studio-project-a8HGUW` | no | launchd (1) |
| 26583 | rdd.js studio | Dec 14 09:41:30 2026 | `<TMP>/rdd-studio-project-XZH5va` | no | launchd (1) |
| 27019 | rdd.js studio | Dec 14 20:56:43 2026 | `<TMP>/rdd-studio-project-qLPdFi` | no | launchd (1) |
| 39328 | rdd.js studio | Dec 14 09:53:04 2026 | `<TMP>/rdd-studio-project-diqZmC` | no | launchd (1) |
| 40396 | rdd.js studio | Dec 14 11:29:09 2026 | `<TMP>/rdd-studio-project-TtkUnR` | no | launchd (1) |
| 41031 | rdd.js studio | Dec 13 12:27:04 2026 | `<TMP>/rdd-studio-project-JsKUHG` | no | launchd (1) |
| 41041 | test-cli studio-seams | Dec 13 12:27:05 2026 | `<TMP>/rdd-studio-project-LAfNcS` | no | launchd (1) |
| 41062 | test-cli studio-seams | Dec 13 12:27:05 2026 | `<TMP>/rdd-studio-project-mAFt0t` | no | launchd (1) |
| 41122 | test-cli studio-seams | Dec 13 12:27:07 2026 | `<TMP>/rdd-studio-project-MeH4LG` | no | launchd (1) |
| 42147 | test-cli studio-seams | Dec 13 12:27:23 2026 | `<TMP>/rdd-studio-project-o70tYf` | no | launchd (1) |
| 42180 | test-cli studio-seams | Dec 13 12:27:23 2026 | `<TMP>/rdd-studio-project-bCoxIn` | no | launchd (1) |
| 42186 | test-cli studio-seams | Dec 13 12:27:23 2026 | `<TMP>/rdd-studio-project-go6hZ3` | no | launchd (1) |
| 45218 | rdd.js studio | Dec 14 22:37:01 2026 | `<TMP>/rdd-studio-project-JtkgHM` | no | launchd (1) |
| 45892 | rdd.js studio | Dec 14 08:15:27 2026 | `<TMP>/rdd-studio-project-GfYIoX` | no | launchd (1) |
| 48736 | rdd.js studio | Dec 14 10:01:58 2026 | `<TMP>/rdd-studio-project-tkdDbe` | no | launchd (1) |
| 49730 | test-cli studio-seams | Dec 13 00:18:12 2026 | `<TMP>/rdd-studio-project-iWennP` | no | launchd (1) |
| 49746 | test-cli studio-seams | Dec 13 00:18:12 2026 | `<TMP>/rdd-studio-project-WJA5q0` | no | launchd (1) |
| 49804 | test-cli studio-seams | Dec 13 00:18:14 2026 | `<TMP>/rdd-studio-project-BY45lQ` | no | launchd (1) |
| 50009 | test-cli studio-seams | Dec 12 23:02:08 2026 | `<TMP>/rdd-studio-project-L7fZ0b` | no | launchd (1) |
| 50046 | test-cli studio-seams | Dec 12 23:02:09 2026 | `<TMP>/rdd-studio-project-pKZsHV` | no | launchd (1) |
| 50083 | test-cli studio-seams | Dec 12 23:02:10 2026 | `<TMP>/rdd-studio-project-rSxnhh` | no | launchd (1) |
| 50613 | test-cli studio-seams | Dec 13 00:52:31 2026 | `<TMP>/rdd-studio-project-s2Bdnn` | no | launchd (1) |
| 50615 | test-cli studio-seams | Dec 13 00:52:31 2026 | `<TMP>/rdd-studio-project-NfHGck` | no | launchd (1) |
| 50684 | test-cli studio-seams | Dec 13 00:52:33 2026 | `<TMP>/rdd-studio-project-lnXecl` | no | launchd (1) |
| 50788 | test-cli studio-seams | Dec 13 00:18:30 2026 | `<TMP>/rdd-studio-project-g983UU` | no | launchd (1) |
| 50821 | test-cli studio-seams | Dec 13 00:18:30 2026 | `<TMP>/rdd-studio-project-5tcSmi` | no | launchd (1) |
| 50845 | test-cli studio-seams | Dec 13 00:18:30 2026 | `<TMP>/rdd-studio-project-97iUeL` | no | launchd (1) |
| 51053 | test-cli studio-seams | Dec 12 23:02:26 2026 | `<TMP>/rdd-studio-project-CfdUAx` | no | launchd (1) |
| 51086 | test-cli studio-seams | Dec 12 23:02:27 2026 | `<TMP>/rdd-studio-project-8EXvH2` | no | launchd (1) |
| 51128 | test-cli studio-seams | Dec 12 23:02:27 2026 | `<TMP>/rdd-studio-project-dwcK7A` | no | launchd (1) |
| 51691 | test-cli studio-seams | Dec 13 00:52:49 2026 | `<TMP>/rdd-studio-project-NxbWII` | no | launchd (1) |
| 51710 | test-cli studio-seams | Dec 13 00:52:49 2026 | `<TMP>/rdd-studio-project-iF1JbE` | no | launchd (1) |
| 51741 | test-cli studio-seams | Dec 13 00:52:49 2026 | `<TMP>/rdd-studio-project-IdM5EV` | no | launchd (1) |
| 56643 | rdd.js studio | Dec 14 10:08:22 2026 | `<TMP>/rdd-studio-project-13eQ6W` | no | launchd (1) |
| 59395 | rdd.js studio | Dec 14 08:23:40 2026 | `<TMP>/rdd-studio-project-cXgBnP` | no | launchd (1) |
| 60133 | rdd.js studio | Dec 14 22:00:09 2026 | `<TMP>/rdd-studio-project-weCnxh` | no | launchd (1) |
| 62940 | test-cli studio-seams | Dec 13 00:27:46 2026 | `<TMP>/rdd-studio-project-EkNU6s` | no | launchd (1) |
| 62942 | test-cli studio-seams | Dec 13 00:27:46 2026 | `<TMP>/rdd-studio-project-S7jSh1` | no | launchd (1) |
| 63017 | test-cli studio-seams | Dec 13 00:27:48 2026 | `<TMP>/rdd-studio-project-zFJiUf` | no | launchd (1) |
| 64021 | test-cli studio-seams | Dec 13 00:28:04 2026 | `<TMP>/rdd-studio-project-FnFMP6` | no | launchd (1) |
| 64055 | test-cli studio-seams | Dec 13 00:28:04 2026 | `<TMP>/rdd-studio-project-lsOB4t` | no | launchd (1) |
| 64064 | test-cli studio-seams | Dec 13 00:28:05 2026 | `<TMP>/rdd-studio-project-v1SAuO` | no | launchd (1) |
| 64604 | test-cli studio-seams | Dec 12 23:14:22 2026 | `<TMP>/rdd-studio-project-NeoPyC` | no | launchd (1) |
| 64636 | test-cli studio-seams | Dec 12 23:14:22 2026 | `<TMP>/rdd-studio-project-6Cpc1z` | no | launchd (1) |
| 64683 | test-cli studio-seams | Dec 12 23:14:24 2026 | `<TMP>/rdd-studio-project-lUKryZ` | no | launchd (1) |
| 65658 | test-cli studio-seams | Dec 12 23:14:40 2026 | `<TMP>/rdd-studio-project-6dCqzO` | no | launchd (1) |
| 65680 | test-cli studio-seams | Dec 12 23:14:40 2026 | `<TMP>/rdd-studio-project-shtTIA` | no | launchd (1) |
| 65704 | test-cli studio-seams | Dec 12 23:14:40 2026 | `<TMP>/rdd-studio-project-nRy07g` | no | launchd (1) |
| 69132 | rdd.js studio | Dec 14 22:20:05 2026 | `<TMP>/rdd-studio-project-cuRuU6` | no | launchd (1) |
| 72933 | test-cli studio-seams | Dec 15 00:11:57 2026 | `<TMP>/rdd-studio-project-NUZmtn` | no | launchd (1) |
| 74128 | rdd.js studio | Dec 15 00:12:18 2026 | `<TMP>/rdd-studio-project-2CgAz2` | no | launchd (1) |
| 74129 | test-cli studio-seams | Dec 15 00:12:18 2026 | `<TMP>/rdd-studio-project-L67opw` | no | launchd (1) |
| 74130 | test-cli studio-seams | Dec 15 00:12:19 2026 | `<TMP>/rdd-studio-project-aGaWj0` | no | launchd (1) |
| 74164 | rdd.js studio | Dec 14 12:01:28 2026 | `<TMP>/rdd-studio-project-b3sjsn` | no | launchd (1) |
| 74175 | test-cli studio-seams | Dec 15 00:12:21 2026 | `<TMP>/rdd-studio-project-TeMGGG` | no | launchd (1) |
| 75180 | test-cli studio-seams | Dec 15 00:12:37 2026 | `<TMP>/rdd-studio-project-pHEyFp` | no | launchd (1) |
| 75230 | test-cli studio-seams | Dec 15 00:12:37 2026 | `<TMP>/rdd-studio-project-006TSx` | no | launchd (1) |
| 75236 | test-cli studio-seams | Dec 15 00:12:37 2026 | `<TMP>/rdd-studio-project-izNH2E` | no | launchd (1) |
| 78934 | rdd.js studio | Dec 14 08:38:51 2026 | `<TMP>/rdd-studio-project-HL34BD` | no | launchd (1) |
| 80490 | test-cli studio-seams | Dec 13 00:38:59 2026 | `<TMP>/rdd-studio-project-5wfHTv` | no | launchd (1) |
| 80510 | test-cli studio-seams | Dec 13 00:38:59 2026 | `<TMP>/rdd-studio-project-aBuV2r` | no | launchd (1) |
| 80569 | test-cli studio-seams | Dec 13 00:39:01 2026 | `<TMP>/rdd-studio-project-Uqwkfo` | no | launchd (1) |
| 81564 | test-cli studio-seams | Dec 13 00:39:17 2026 | `<TMP>/rdd-studio-project-EhhhdH` | no | launchd (1) |
| 81607 | test-cli studio-seams | Dec 13 00:39:17 2026 | `<TMP>/rdd-studio-project-kaWyjA` | no | launchd (1) |
| 81616 | test-cli studio-seams | Dec 13 00:39:17 2026 | `<TMP>/rdd-studio-project-weoI6b` | no | launchd (1) |
| 83640 | rdd.js studio | Dec 14 22:46:01 2026 | `<TMP>/rdd-studio-project-oUfGM2` | no | launchd (1) |
| 84266 | rdd.js studio | Dec 14 10:48:17 2026 | `<TMP>/rdd-studio-project-hpMZE3` | no | launchd (1) |
| 86767 | rdd.js studio | Dec 14 20:00:53 2026 | `<TMP>/rdd-studio-project-a6KkZE` | no | launchd (1) |
| 87477 | rdd.js studio | Dec 14 08:46:05 2026 | `<TMP>/rdd-studio-project-VyUQhE` | no | launchd (1) |
| 93423 | rdd.js studio | Dec 14 12:11:38 2026 | `<TMP>/rdd-studio-project-U8ys30` | no | launchd (1) |
| 94612 | rdd.js studio | Dec 14 21:47:43 2026 | `<TMP>/rdd-studio-project-qdXyrg` | no | launchd (1) |
| 95592 | rdd.js studio | Dec 14 10:55:39 2026 | `<TMP>/rdd-studio-project-3MdMHZ` | no | launchd (1) |

**Additional process of the same family, not among the 98** (does not match `Q-018`'s project pattern, found while looking for unrelated processes):

| PID | Command | Started | Parent | Notes |
|---|---|---|---|---|
| 33859 | `node <REPO>/apps/studio/test/fixtures/terminal/ignore-hup.mjs "<TMP>/rdd term … /ignore-…txt"` | 2026-12-14 09:50 | launchd (1) | A fixture of the Studio terminal tests that deliberately ignores SIGHUP. Its temporary directory no longer exists. It is the test's own fixture left alive, which is further evidence for `Q-018` (the leak is not limited to `rdd studio`), and **is only proposed, not included in the 98**. |

**Processes that are not candidates and stay untouched (unrelated or uncertain):**

| PID | What | Why preserved |
|---|---|---|
| 1370 | GitHub Actions-style `RunnerService.js` (Node, parent 1356, up 2 days) | Unrelated to these test projects |
| 1407 | Adobe Creative Cloud content manager | Unrelated |
| 73809 / 73810 | `tsx apps/real-world-console/src/server.ts` under `clutch_book` (up 50 minutes) | Another project's active process; never touched (Clutchbook is never test data) |
| the terminals and sessions of this and other Claude sessions | active sessions | Never terminated |

### Proposal for the Product Owner (not carried out)

1. **Stop the 98 listed PIDs** (`SIGTERM`, one signal each, by PID, after re-checking for each that its command and parent are still as listed; any that changed are skipped and reported). Rationale: same owner, orphaned to `launchd`, project directory deleted, no live run.
2. **Stop PID 33859** under the same re-check, or leave it. Your decision; it is the only item whose command is not named by `Q-018` today.
3. Everything else stays running.

After the authorized cleanup, the baseline run of sub-slice 1.2 starts on the cleaned machine. A second inventory after that run shows what the suites themselves leave (the mapping of 1.2).

### Cleanup carried out (Product Owner's authorization, 2026-12-15: "Stop all 99")

- Before signalling, every PID was re-checked against its inventoried command, owner `<user>` and parent 1; the 98 also had to name `rdd-studio-project-`; PID 33859 had to be `ignore-hup.mjs` under `apps/studio/test/fixtures/terminal`. **Result: 99 matched, 0 changed, 0 already gone, 0 skipped.**
- One `SIGTERM` per PID, by PID. After 5 s **none of the 99 was alive**. No `SIGKILL` was needed.
- Afterwards no process matching `rdd-studio-project`, `studio-seams`, `ignore-hup` or `rdd.js … studio` exists. The unrelated processes (PIDs 1370, 1407, 73809, 73810) were not signalled and are still running.
- Load averages after: 2.70 / 2.52 / 2.44 (before: 2.26 / 2.43 / 2.41; the load is the machine's other work, not these orphans).
- Nothing else was stopped. No test was run.

## Slice 1: the process leak (`Q-018`)

**Classification (VC-11, `Q-018`): a test defect (test cleanup), not Studio's ending.** Six tests of `apps/cli/test/studio-document-scenarios.test.ts` start a Studio instance through the helpers `run` or `runSeams` and never end it; the helper's `cleanup` removed temporary directories only and had no record of the instances. Studio's ending is not implicated: the instances that other tests end by signal end normally, and the other eight Studio files of `apps/cli` left nothing. **Outcome: corrected (test helper).** `Q-018` stays `Open` (only the Product Owner settles it); the evidence is appended there.

Not explained: the one `ignore-hup.mjs` fixture process of 2026-12-14 09:50 (an `apps/studio` terminal test program that ignores hang-up on purpose). It did not recur in the baseline run of `apps/studio` or in two later full runs. The same day's `FLAKY.md` entries record failing terminal-lifecycle tests, which is a hypothesis only. The new teardown check reports it if it recurs; it is examined with the other timing failures in slice 2.

## 1.2 Entry baseline and the leak's mapping

Baseline on the cleaned machine (no candidate process before any run), each through `npm test`, at HEAD `662bce96…`, working tree `dirty:997a3fe307c9`. **No test failed; no existing failure to classify.**

| Workspace | Result | Processes left by the run |
|---|---|---|
| `apps/cli` | 726 of 726 passed (46 files) | **7**: 1 `rdd.js studio`, 6 `test-cli.mjs studio-seams` (all with parent 1) |
| `apps/studio` | 1561 of 1561 passed (122 files) | 0 |
| `packages/core` | 979 of 979 passed (43 files) | 0 |
| `tools/distribution` | 589 of 589 passed (33 files) | 0 |

Mapping: the nine Studio files of `apps/cli` were run one at a time with a process table before and after. Eight left nothing (`studio-process` 52 tests, `studio-scenarios` 6, `studio-observation-scenarios` 8, `studio-archive-scenarios` 4, `studio-search-scenarios` 2, `studio-working-tree-scenarios` 4, `studio-terminal-scenarios` 15, `studio-settings-commands` 2). **`studio-document-scenarios` (11 tests) alone left the same 7** (1 plain, 6 seams), in three start groups. The file starts instances through `run` (line 81, plain `studio`: **1 leaked**) and `runSeams` (lines 183, 261, 335, 512 and the loop at 582 with two iterations: **6 leaked**); the instances ended by their tests (lines 297, 323, 391, 412, 467, 476) did not leak. 1 + 6 equals the 7 observed.

The processes left by my own runs (new since the table taken before the run, parent 1, command naming the run's own project) were stopped by PID after each snapshot; nothing else was touched. Raw listings stay outside the repository.

## 1.3 Correction and the teardown check

- `apps/cli/test/studio-helpers.ts`: `startStudio` records each child; `cleanup` (already `afterEach` in every file) is now asynchronous and first ends the instances still running (`SIGTERM`, then `SIGKILL` only after 10 s), before removing directories.
- Teardown check, in `apps/cli` and `apps/studio` (identical `test/process-leftovers.ts` and `test/global-teardown.ts`, new `vitest.config.ts` in `apps/cli`, `globalSetup` added to the existing one of `apps/studio`): after the run, a process counts as left behind only if its parent is 1, it started since the run began, it is not a zombie and its command names a path under the workspace's own directory (so earlier runs and the other workspace are never counted). It **reports, never signals**: it waits up to 3 s for a process still ending, then fails listing PID, parent, age and command; it also sets the exit status of `vitest` to 1.
- Tests: `process-leftovers.test.ts` in each workspace (7 in `apps/cli`, 6 in `apps/studio`): age parsing, every inclusion and exclusion, the failure message, waiting for a process that is ending, and a **real orphan** found through the machine's own listing that makes the check fail and stays running. In `apps/cli` also a regression test that a Studio instance its test never ended is gone after `cleanup` (it asserts what the old helper did not do; the old helper was not rerun to show it failing).
- The two copies are identical on purpose (a workspace's tests do not import another's); a change to one is made to both.
- **Assertion change register:** none. No bound, assertion or test was changed or weakened.

## Verification of slice 1

| Check | Outcome |
|---|---|
| `npm run build`, `npm run typecheck`, `npm run lint` (on the final code) | exit 0, exit 0, exit 0 |
| `npm test -- --workspace apps/cli --workspace apps/studio` (one recorded run serving VC-08, VC-11 and the gate, per approval clarification 3) | exit 0; **2300 of 2300** passed (`apps/cli` 733 in 47 files, `apps/studio` 1567 in 123 files) at `662bce96…` / `dirty:9285dd922080`; the teardown check passed in both |
| Process table before the run, right after it, and three seconds after it | empty, empty, empty (no process of the run's own on the machine) |
| VC-08 negative: a decoy orphan started during a run (`apps/cli`, `studio-process`) | reported by the teardown naming PID, command and age; **left running** (stopped afterwards by me, by PID); direct `vitest`: exit 1 |

The first full run of this gate (2300 of 2300 at `dirty:e13a0abb57d0`) preceded the last edit of `global-teardown.ts` (it added the exit status), so it is not cited: the table above is the rerun on the final code. Two `npm test` runs of `studio-process` with a decoy and one direct `vitest` run were deliberate negative checks of the teardown: their 52 tests passed, `npm test` exited 0 (see the finding below), the direct run exited 1.

### Finding `Q-025`: the recording runner ignores the exit status of `vitest`

`tests/reporter/src/runner.ts` took a workspace's outcome from its JSON report and used `vitest`'s exit status only when no report was written. A failure that `vitest` reports only through its exit status, such as the teardown check, was printed (`error during close`) while `npm test` exited 0 and recorded the tests as passed. Registered as Issue `Q-025` (`Open`, no Release Blocker). The Product Owner decided on 2026-12-15 to correct it (option A), as the scope amendment below.

## Scope amendment 1 (Product Owner, 2026-12-15): the runner correction

Explicit authorization: the test recording infrastructure must never report a successful workspace execution when `vitest` exits non-zero; correct the existing runner, keep normal successful-run behavior and the existing failed-test reporting, add focused deterministic regression tests, update the documented exit-code contract, record the amendment, verify that the teardown check makes `npm test` itself fail with a deliberately left decoy, clean the decoy up, weaken no assertion, add no unrelated runner improvement, run only the necessary gates (not the full repository suite), and keep `Q-018` and `Q-025` open for review.

**Change (`tests/reporter`):**
- `src/runner.ts`: per workspace, a `vitest` exit status other than 0 (a signal counts) while none of its executed tests failed and no test file failed to load is listed in the new `RunSummary.abnormalExit` (`<workspace> (vitest exit code N)` or `by a signal`), logged as "Vitest ended with a non-zero status although no test failed (the executed tests were recorded as they ran)", and makes the exit code 1. The executed tests are still recorded as they ran. A workspace with failed tests or an unloadable test file is reported as before and **not listed twice**; the existing no-report `crashed` path is unchanged.
- `src/cli.ts` (usage text), `tests/README.md` (the `npm test` exit-code line and a new "Exit status of `vitest`" bullet in the reporting section): the contract is now 0 all executed tests passed and every `vitest` run exited 0; 1 test or load failures or a non-zero `vitest` exit; 2 reporter error.
- `test/runner.test.ts`: four new tests in "the exit status of vitest decides the run as well as the report (Q-025)", built on a fixture whose global teardown fails like the suites' leftover check: (1) exit 0 stays successful with no abnormal exit; (2) a failed test keeps its failure report and exit 1 and is not listed again, with and without a failing teardown; (3) a non-zero exit with every test passing fails the run, names the workspace and records the tests as passed; (4) the run is successful again once the teardown stops failing. No existing test or assertion was edited.

**Verification (only the affected gates; the full repository suite was not run):**

| Check | Outcome |
|---|---|
| `npm test -- --workspace tests/reporter` | exit 0; 34 of 34 passed (17 in `runner.test.ts`, 4 of them new), first attempt |
| `npm run build`, `typecheck`, `lint` | exit 0, exit 0, exit 0 |
| **`npm test` with a decoy left behind** (`apps/cli`, `studio-process`, 52 tests; a decoy orphan named under `apps/cli/` started mid-run) | **exit status 1**; the teardown printed the leftover (PID, parent 1, age, command); the runner printed "Vitest ended with a non-zero status although no test failed … apps/cli (vitest exit code 1)"; the 52 tests recorded as passed; before the correction the same run exited 0 |
| Decoy cleanup | the decoy (my own, by PID) was stopped after the result was recorded; no `decoy` process remains |
| `npm test -- --workspace apps/cli --workspace apps/studio -- process-leftovers` (no decoy) | exit 0; 13 of 13 passed; no abnormal-exit line; no leftover process |

Circuit breaker: no test failed in this amendment; no failed attempt recorded. The earlier slice-1 results (2300 of 2300 for `apps/cli` and `apps/studio` at `dirty:9285dd922080`) concern code that this amendment did not change; only `tests/reporter`, its documentation and records changed, and the `apps/cli` and `apps/studio` suites were not rerun in full.

**Status of the Issues:** `Q-018` (classified a test defect, corrected in the helper) and `Q-025` (corrected in the runner) both stay **`Open`**; settling them is the Product Owner's, after review.

## Product Owner acceptance of slice 1 (2026-12-15)

The Product Owner accepted slice 1 and scope amendment 1.

- **`Q-025` Resolved**, on the demonstrated before-and-after exit status of the same decoy run (0 before the correction, 1 after) and the passing regression tests.
- **`Q-018` stays `Open`** pending investigation of the unexplained `ignore-hup.mjs` fixture process of 2026-12-14 (slice 2 examines it).
- **Recorded limitation (accepted by the Product Owner, no rerun required):** the regression test that `cleanup` ends an instance its test never ended (`apps/cli/test/process-leftovers.test.ts`) was **not shown failing against the old cleanup helper**. It asserts behavior the old helper lacked; the correction's effect is shown instead by the full `apps/cli` and `apps/studio` run leaving no process, and the real-orphan test shows the teardown check itself catches a leftover.

## Slice 2: the timing failures classified (`Q-011`, `Q-012`, `Q-014`, `FLAKY.md`)

Method: actual evidence on the clean machine (no orphan of these suites present, verified before and after the runs), all through `npm test` unless stated; every process I started (an orphan-like population, decoys, an orphan of the fixture) was stopped by me by PID afterwards. **The orphan hypothesis was tested, not assumed.** No bound, assertion or test expectation was changed; the only edit is a diagnostic in a failure message (below). No speculative correction was made for a failure that could not be reproduced.

### Evidence collected

| Experiment | Result |
|---|---|
| **Eight Studio files together** (`terminal-flow`, `terminal-session`, `terminal-lifecycle`, `commands-continue`, `commands-dispatch`, `observation-delivery`, `open-step`, `server.test`; 108 tests), 48 runs attributed by name | **7 runs failed (15 %)**, each with tests of the families in `FLAKY.md`: `terminal-session` Ctrl-Z ×2 runs, `commands-continue` ×2, `terminal-lifecycle` first-prompt wait ×1 and idle-shell wait ×1, `observation-delivery` lag ×1, `commands-dispatch` ×2 (one run). 51 further runs of the same set beside the `apps/cli` runs below: 10 failed, not attributed by name |
| The same families in full workspace runs (`apps/studio` ×4, `apps/cli` ×3, `packages/core` ×1, all on the clean machine) | **0 failures** in all of them (1561 to 1567 and 726 to 733 tests each) |
| `apps/cli` `studio-terminal-scenarios.test.ts` (15 tests) alone, 5 runs | 0 failed |
| The same file with a heavy Studio run beside it, 8 runs | **4 failed**, all SC-005 (`hup`, `shell` or `job` file `did not appear`, 20 s) |
| The same, with 60 real idle Studio instances alive (about 71 MiB each), 8 runs | **1 failed** (SC-004: a session `ended` where `running` was expected); SC-005 did not fail |
| `Q-014`: the p95 of SC-002, 24 measurements whose output I kept (10 to 26 keystrokes each): alone, in full runs, beside the heavy run, with 60 idle instances | **26.5 to 40.7 ms; never 50 ms or more** (the failures recorded earlier: 50.07, 53.5, 66.97, 76.6 ms) |
| `Q-011`: the memory probe (`terminal-flow.test.ts`), in every run of the set | growth 9.1 MiB in the 5 rounds whose output I kept; **no failure of the test among the 48 attributed runs** (the 10 beside-it failed runs are not attributed by name, so they do not exclude one); no 60 s stall seen |
| First-prompt time of a new shell, measured by a script outside the repository on the same session code and ports | 90 starts alone: 14 to 21 ms; **450 starts while the eight files ran: 14 to 32 ms** (nothing slow) |
| `Q-012`: `observation-watch.test.ts` (`packages/core`) alone, 30 runs, and 5 more in rounds | 0 failed |
| Orphan hypothesis: SC-002 and the set with 60 idle Studio instances alive, against without | no worse with them (SC-002 maximum 35.7 against 33.0 ms; Studio set 5 of 21 failed runs against 5 of 30; `apps/cli` file 1 of 8 failed runs against 4 of 8): **not supported at this sample size; the failures occur with no orphan present** |
| `server.test.ts` AC-023, the oracle `not.toMatch(/101\|upgrade: websocket\|sec-websocket-accept/i)` applied to the whole raw reply | the reply's `Content-Security-Policy` names `ws://127.0.0.1:<port>` (`src/server/headers.ts`); **36 of the 16,384 ephemeral ports (0.22 %) contain `101`**, and the oracle fails on such a reply (shown on the text with port 61015; the anchored form `^HTTP/1.1 101` does not) |
| The unexplained `ignore-hup.mjs` process of `Q-018` | **reproduced once more** (PID started 2026-12-15 10:30:10 in a heavy run of the set; the state file name `ignore-<ms>-<6 digits>` is the one `terminal-lifecycle.test.ts` `populated()` makes; parent 1, no controlling terminal, own process group, cwd in the deleted harness folder): the instance's ending closed the terminal but did not end the program that ignores hang-up. The log of that run was overwritten, so the failing test is not known. A throwaway probe (a temporary test, deleted) made 120 endings of such an instance, 40 right after the program was ready and 80 aborted at a random 0 to 120 ms after typing the command: **0 survivors**. Stopped by me by PID. |

### Classification (VC-11), from the evidence

| Failure | Reproduced here | Classification | Outcome |
|---|---|---|---|
| `Q-014` SC-002 echo p95 (bound 50 ms) | **No** (24 measurements, maximum 40.7 ms) | **Not established.** The measurement is the p95 of only 10 to 26 samples, so one slow echo decides it, and the helper's 10 ms poll adds up to 10 ms; neither explains 50 to 77 ms. No orphan effect measured. | Recorded; no change; bound and test untouched; stays `Open`, deferral stands |
| `Q-011` memory probe, 60 s wait for a first prompt | **No** (not among the 48 attributed runs; 540 shell starts, none slow) | **Not established** (not reproduced) | Recorded; no change |
| `Q-012` `observation-watch` renaming | **No** (0 of 35, alone) | **Not established** (not reproduced). Reading only: the first wait of the test sends a poke while it waits, the renaming wait does not; a hypothesis, not tested | Recorded; no change |
| `terminal-session` Ctrl-Z (the recorded mode, listing after "suspended") | No | Not established | Recorded |
| `terminal-session` Ctrl-Z (new mode: `^Z` echoed, never "suspended") | **Yes, twice, identical traces, no orphan present** | **Test defect (synchronization), supported by the trace and not proven deterministically.** The test types Ctrl-Z when `session.idle()` is `busy`, which only means a program exists on the terminal; before the shell gives the terminal to it, the stop signal goes to the shell, which ignores it | **Proposal P-A for the Product Owner (not applied):** wait until the job holds the terminal (a process other than the shell with `+` in its state) before typing Ctrl-Z; the assertions stay the same |
| `server.test` AC-023 | **Yes, deterministically** (the oracle on the real header text) | **Test defect (oracle), 0.22 % of runs** | **Proposal P-B (not applied):** match the status line, `^HTTP/1.1 101`, with the two header patterns kept, which still refuses a protocol switch and no longer reads the port |
| `terminal-lifecycle` first-prompt and idle-shell waits; `observation-delivery` lag; `commands-dispatch` ×2; `commands-continue` | **Yes, under contention, no orphan present** (rates above) | **Timing under load, cause not established.** Shell starts are fast; `commands-dispatch` shows `expected 'refused' to be 'started'`, consistent with the agent's version-query limit but not shown | Recorded in `FLAKY.md`; no change. A diagnostic message was added to `commands-continue` (below); not triggered in the 28 later runs whose logs I kept (the 51 beside-it runs were not kept by name) |
| `apps/cli` SC-005 `did not appear` and SC-004 `ended` | **Yes, under contention** | **Timing under load, cause not established.** `withSessions` types after a fixed 600 ms pause; that this is the cause is not shown | Recorded in `FLAKY.md`; no change |
| `Q-018`: the `ignore-hup.mjs` process | **Yes, once** | **Origin attributed to `terminal-lifecycle.test.ts` `populated()`; mechanism not established** (not reproduced in 120 endings). Not a test-cleanup omission in that file (its `afterEach` awaits every instance's ending) | `Q-018` stays `Open`. The new teardown check names such a process in `apps/studio` |

**Diagnostic edit, not a correction** (assertion change register): `apps/studio/test/commands-continue.test.ts`, the failure message of the wait "the state on a new connection" now adds the conversations the connection was told and how many times the agent started. No condition, bound or assertion changed. Its gate: build, typecheck and lint exit 0; `npm test -- --workspace apps/studio` exit 0, **1567 of 1567** (`dirty:6868792c7c0a`), no process before or after, teardown silent.

**Not done, by the Product Owner's direction:** no change for a failure that could not be reproduced; no bound, assertion or test expectation changed; no retry loops added.

### Proposals awaiting the Product Owner (nothing applied)

- **P-A** (Ctrl-Z synchronization) and **P-B** (AC-023 oracle) above: each changes a test and needs the Product Owner's approval; each keeps its assertions.
- **P-C:** for the contention-sensitive tests, whose causes are not established, no change is proposed. The final gate (AC-010) would record a failure with your decision. On the clean machine the full workspace runs passed 8 of 8 (`apps/studio` 4, `apps/cli` 3, `packages/core` 1).
- **P-D (new Issue?):** none registered: the failures are already covered by `Q-011`, `Q-012`, `Q-014` and `FLAKY.md`.

### Process hygiene

Every process I started was stopped by PID: the 60-instance population (60 re-checked and stopped), the orphan of the fixture (PID started 10:30:10), the decoys. Two recorded runs ran at the same time in one experiment (the `apps/studio` set beside the `apps/cli` runs); they cover different tests, so no record was overwritten. The scratch directory of the experiment was removed. A temporary probe test was deleted before any gate. Raw logs stay outside the repository.

### Product Owner decisions on slice 2 (2026-12-15) and the approved corrections

The Product Owner accepted the investigation results, **approved P-A and P-B**, accepted the diagnostic-only change in `commands-continue.test.ts`, kept `Q-011`, `Q-012`, `Q-014` and `Q-018` `Open` with their bounds untouched and no claim that their causes are established, asked to preserve the unexplained `ignore-hup.mjs` survivor as an outstanding finding, excluded further exploratory stress runs and speculative product corrections, and allowed one corrective verification cycle.

**Assertion change register (each: old, new, approved reason; nothing weakened):**

| # | File | Old | New | Justification |
|---|---|---|---|---|
| 1 (P-A) | `apps/studio/test/terminal-session.test.ts`, "acts through the terminal driver: Ctrl-C … Ctrl-Z …" | after `idle() === "busy"` the test typed Ctrl-Z at once | the same, after a further wait (5 s bound) until the terminal's listing holds a process **other than the shell whose state has `+`**; every behavioral assertion (a stopped `T` process appears, `fg` resumes, Ctrl-C ends it) is unchanged | `idle()` is `busy` as soon as any program exists on the terminal. A single demonstration (a script outside the repository, same session code, the job's states polled every few milliseconds) showed `4 ms: shell Rs+ alone` then `7 ms: job S+ in its own process group, shell Ss`: `+` in `ps` is the terminal's foreground process group, and the terminal sends Ctrl-Z to exactly that group, so the wait ends at the moment the key can reach the job. Before it, the stop signal goes to the shell, which ignores it: the identical trace seen twice (`sleep 30`, `^Z`, no "suspended"). |
| 2 (P-B) | `apps/studio/test/server.test.ts`, "refuses every upgrade that lacks the own origin or a valid credential, without a protocol switch (AC-023)" | `expect(reply.raw).not.toMatch(/101\|upgrade: websocket\|sec-websocket-accept/i)` | `not.toMatch(/^HTTP\/1\.[01] 101\b/)` (the status line) **and** `not.toMatch(/upgrade: websocket\|sec-websocket-accept/i)` (the two header patterns, kept); the status `403` and body assertions unchanged | The refusal's `Content-Security-Policy` names the instance's port, and 36 of the 16,384 ephemeral ports (0.22 %) contain `101`: the old pattern failed those runs. Shown on the actual header text: the old pattern matches a 403 reply naming port 61015, the new one does not and still matches a real `101 Switching Protocols` reply. |
| 3 (diagnostic) | `apps/studio/test/commands-continue.test.ts` | failure message of "the state on a new connection" | the same message plus the conversations the connection was told and how many times the agent started | accepted by the Product Owner; no condition, bound or assertion changed |

**Verification (the one corrective cycle).** `npm run build`, `typecheck`, `lint`: exit 0, 0, 0. `npm test -- --workspace apps/studio`: exit 0, **1567 of 1567** passed (123 files, `terminal-session.test.ts` 19, `server.test.ts` 21) at `dirty:87c881d8c346`; no process before, after or three seconds after; the teardown check silent. **What this does and does not show:** both corrected tests pass; one clean pass cannot show that a failure that occurred in about 1 of 25 runs of a loaded set is gone, and none is claimed. No stress run was made.

**Still open (not claimed to be explained):** `Q-011`, `Q-012`, `Q-014` (not reproduced; bounds unchanged), `Q-018` (the unexplained `ignore-hup.mjs` survivor: reproduced once, origin traced to `terminal-lifecycle.test.ts` `populated()`, mechanism not established, 120 endings without a survivor), and the contention-sensitive tests of `FLAKY.md` whose causes are not established.

## Slice 3: hostile terminal output, executed (`Q-013`, `RB-004`)

**State: complete (parent slice 3 checked) after the approved correction of the channel test; history below. `Q-013` and `RB-004` stay `Open`.**

### Code (sub-slices)

- **3.1 (done)** `apps/studio/test/fixtures/terminal/hostile-output.mjs` (with `hostile-output.d.mts`): test data, never shipped. 22 cases announced as `[CASE <name>]`, the run ending with `HOSTILE-DONE`: OSC 52 clipboard write (BEL and ST terminated) and read; window and icon titles and a 1 MiB title; hyperlinks to `javascript:`, `data:`, `file:`, a malformed address and an `https:` control; cursor movement and erasing far outside the screen, out-of-range scroll regions, the alternate screen; text imitating the page's status, notice and identity in the page's exact words; bell, DCS, APC, PM and SOS strings; an unterminated OSC, ended by CAN. It exports `CASES`, `DECLARED_LINKS` and `IMITATIONS` so that one set of bytes serves the automated tests and the by-hand check (BH-10): `node hostile-output.mjs [case|all|--list]`.
- **3.2 (code written; one of its tests fails)** `apps/studio/test/terminal-hostile-output.test.ts`.
- **3.3 (done)** `apps/studio/test/page/terminal-hostile-links.test.ts`: every address the fixture declares goes through the page's own `openLink` (only the `https` control opens, once, with `_blank` and `noopener,noreferrer`); the same schemes in other forms (other case, leading blanks and control characters, a break inside the scheme, `vbscript:`, `blob:`, `about:`, `view-source:`, `chrome:`, `ws:`, `mailto:`, empty, malformed) never open; the fixture's imitated words are the page's own (`STATUS_TEXT`, `RESTART_TEXT`, "RDD Studio"). The existing source guards (`boundary.test.ts`, `terminal-boundary.test.ts`) were run and pass, unchanged.

### Verification so far (through `npm test`; build, typecheck and lint exit 0 before)

| Run | Result |
|---|---|
| Attempt 1: the new files with the two guard files | 82 of 84 passed: the fixture's own test, the page link tests (4), `boundary.test.ts` (70), `terminal-boundary.test.ts` (6) and **the real-session test** passed; the two **instance** tests failed with `timed out waiting for the first prompt`. Cause: the raw client never sent `attach`, so it received no output frames (a defect of my test; classified before the fix: not a product defect). Fixed: the client attaches and waits for the snapshot. |
| **Attempt 2: the new files** | 7 of 8 passed (the second instance test, `osc52-read` alone, passes); **the first instance test failed** with `timed out waiting for the end of the hostile output` (60 s). **Strike 2: stopped.** |

**What passes, with evidence (the server emulator, in process):** a real shell ran every case against a real session, in 174 ms, with the instance's event loop under the existing bound (99th percentile of the delay under 50 ms); every `[CASE]` marker arrived in order and the bytes were delivered as written; the session's snapshot holds **no title, clipboard, hyperlink or control-string sequence** (`ESC ] 0 ; 1 ; 2 ; 8 ; 52 ;`, `ESC P`, `ESC _`, `ESC ^`, `ESC X`) and none of the hostile payloads; its cursor and the reference parser's cursor stay inside the 80×24 screen and the buffer keeps its size; the session is still running and answers a new command; the project and the home directory differ in nothing.

**What fails, and why (root cause supported by the source, not yet by a passing run).** The channel test sends the whole fixture through a real instance with a raw client and waits for `HOSTILE-DONE` in the output frames. The instance holds an attachment's output while **more than 512 KiB is unacknowledged** (flow control, PD-6, `connection.ts` and `attachment.ts`; the Story `v2/004` tests assert it). A page acknowledges the bytes it has rendered; my raw client never sends `ack`. The fixture's 1 MiB title is larger than the window, so the output stops before the end. This is an omission of the test, not a defect of Studio. The `osc52-read` test passes because its output is small.

**Not applied (the breaker allows no third attempt without the Product Owner's direction).** Proposed fix: the raw client acknowledges every output frame's payload as a page does (`{ type: "ack", session, bytes }`), which keeps every assertion and bound unchanged and adds no new behavior. It would be the third attempt at this test, so it needs your direction.

**Not yet done in this slice:** the channel assertions (no frame for a title, clipboard, notice, identity, document or command; a later page restores a clean screen; the instance stops within its bound) have therefore not run to completion; the slice's full verification and the evidence for `Q-013`. `Q-013` and `RB-004` stay `Open`; nothing about them is settled or claimed.

### Product Owner direction and the authorized corrective cycle (2026-12-15)

The Product Owner accepted slice 2 and authorized **one** corrective verification cycle for slice 3: the test's raw client acknowledges output as the Studio page does, with every assertion, security oracle, responsiveness bound and all 22 cases preserved, flow control not bypassed, no buffer limit raised and no production code changed.

**Change (test only):** `apps/studio/test/terminal-hostile-output.test.ts` gains `actLikeAPage`: every output frame of the session is written to a reference emulator (the page's core) and, once processed, counted by **the page's own `AckCounter`** (`src/page/terminal/flow.ts`, steps of 32 KiB, as `controller.ts` does after `port.write`), whose acknowledgments are sent as `{ type: "ack", session, bytes }`; a snapshot acknowledges what is owed at once, as the page does. The channel test asserts that the page took more than 1 MiB in, acknowledged more than the 512 KiB window, and never acknowledged more than it received. No existing assertion changed.

**Gate, once:** `npm run build`, `typecheck`, `lint`: exit 0, 0, 0. `npm test -- --workspace apps/studio --workspace apps/cli --workspace tools/distribution` (one recorded run, no process before or after): **2896 of 2897 passed** at `dirty:cf155ca79d80`: `apps/studio` 1574 of 1575, `apps/cli` 733 of 733, `tools/distribution` 589 of 589 (the package exclusions and inventory pass with the new fixture present). The guards (`boundary.test.ts`, `terminal-boundary.test.ts`) and the page link tests pass.

**One failure remains: stop (the authorization allows no further run).** The channel test no longer stalls: it passes every assertion up to and including the flow-control checks, the allowed message types of the hostile run, the absence of every hostile payload in text frames, the delivery of the output as output, an empty `changes` list for the attached client, a clean later snapshot and its cursor. It then fails at the loop over the **later page's** messages: `"changes": expected false to be true`, i.e. the second connection (a reload or second window) received a text message of type `changes`, which my allowlist (`hello`, `state`, `activity`, `terminals`, `commands`, `heartbeat`, `records`, `capability`, `snapshot`, `create-result`, `close-result`, `input-refused`, `refused`) does not name.

**Diagnosis (not yet shown; I did not rerun or print the message):** two readings fit. (a) `changes` is a message of the instance's own observation stream, which a connection that joins while the project has changed since the scan is sent after `state`: then the allowlist of my test is incomplete for a fresh connection's handshake, a test defect, and the oracle must say what the message carries instead of its type alone. (b) Something changed the project's files during the run, which would be a finding about the output's effect on the project. The harness test of the real session shows no change to its project or home, and the attached client received no `changes`, which favors (a); it is not established. The next step that would settle it is to print the later page's `changes` payload on failure, a diagnostic only.

**Not applied.** Nothing was changed after the gate. Slice 3 is not complete; its remaining verification (the channel assertions to the end) is pending. `Q-013` and `RB-004` stay `Open` pending the final-candidate verification, including the manual browser check.

### Diagnostic cycle on the unexpected `changes` message (Product Owner authorization, 2026-12-15)

Authorized: one focused diagnostic cycle, the failing test file run once, no change to the allowlist, an assertion or production code, and no speculative correction.

**What was added (test only, diagnostic):** in the channel test, the instance's own project is listed (path, mode, size, modification time) before the hostile output and again before the later page connects; and one `console.info` line states the later page's messages in order, the time since the hostile run began, how many `changes` the first client received, whether the project differs, and the full payload of every message the allowlist does not name. The allowlist and every assertion are unchanged. Build, typecheck and lint: exit 0, 0, 0.

**The run (once):** `npm test -- --workspace apps/studio -- terminal-hostile-output`: exit 0, **4 of 4 passed** (`dirty:d85a526228b4`), no process before or after. The diagnostic line:

> later page, in order: `hello`, `state`, `activity`, `terminals`, `snapshot`; 184 ms after the hostile run began; the first client received changes: 0; project of the instance before/after the hostile output: **identical**; unexpected payloads: **none**.

**The failure did not recur, so its payload was not captured.** What the evidence establishes:

1. **The project is unchanged by the hostile output** in the observed run (the instance's whole project tree identical before and after, mode, size and modification time), as in the real-session test (project and home identical).
2. **A `changes` message is ordinary observation behavior.** Production logic (`src/server/observation/runtime.ts`): the runtime's status is `scanning` until the first scan finishes (`#derive`: `if (!this.#firstDone) return { kind: "scanning" }`); when it becomes `current`, `#refreshStatus` schedules `#flush`, which broadcasts `{ type: "changes", base, seq, status, ops }` whenever the status changed **or** operations are pending (`#flush`). So a connection that joins while the status is still `scanning`, or just before the next flush, can receive a `changes` message that carries only the status. It is also what a connection receives for any later status transition (`stale`, `recovering`).
3. **In the failed run the message arrived after the first client's `changes` check had passed**, and the first client had been connected for the whole hostile run: the flush therefore came late. The most likely reading is a first scan (or a status transition) completing late in the loaded run (a whole-workspace run beside other files), not an effect of the output. **This is not shown:** the payload of that message was not captured, and the one diagnostic run was clean.

**Classification:** not an unintended consequence of the hostile output on the evidence (project identical; the production flush explains the message); the failing assertion is a **test defect: the oracle assumes the observation has settled** (its status `current`) before the hostile output starts, and that a later page's messages are only the handshake. **Not established:** that the late message in the failed run was in fact the scan's completion.

**Proposed correction (for the Product Owner's approval; not applied):**
- Before the hostile output, the test waits until the instance reports the observation settled (the latest `state` or `changes` status of the first client is `current`), then takes its baseline, so that a `changes` message after that point **is** an effect on the project (a stronger oracle).
- The existing check that the first client received no `changes` then counts only those after the baseline (it currently counts from the connection, which includes the settling flush); this narrows the window of one assertion to the hostile period and must be approved as an assertion change.
- The allowlist is kept as it is. The later page's assertion then holds unchanged because its first `state` already reads `current`.
- The diagnostic line becomes assertions: the project tree before and after the hostile output is identical.

**Not done:** no further run, no change to the allowlist, assertions or production code, no slice 4. Slice 3 stays unchecked; `Q-013` and `RB-004` stay `Open`.

### Approved correction and verification (Product Owner, 2026-12-15): slice 3 completed

The Product Owner accepted the diagnostic results and **approved the proposed correction**: wait for the observation status `current` before the baseline and the hostile output; keep the message allowlist, all 22 cases and every security assertion; add explicit filesystem equality assertions; record that the original unexpected message was not reproduced and that its exact cause remains unconfirmed; one corrective verification cycle.

**Record of the unexpected message.** In the one failing run (a whole-workspace run) the later page received a `changes` message the allowlist did not name. **It was not reproduced** in the diagnostic run (4 of 4, 0 `changes`, project identical) nor in the verification run below, and its payload was never captured. **Its exact cause remains unconfirmed.** What is supported: the production observation logic sends a status-only `changes` when the first scan finishes (`scanning` to `current`), and the project was unchanged by the hostile output in every run that was inspected. That the failed run's message was that flush is a reading, not a finding.

**Change (test only, `apps/studio/test/terminal-hostile-output.test.ts`, channel test; no production code, allowlist, bound or case changed):**
- a helper, `observationStatus(client)`, reads the last status the client was told in a `state` or `changes` message;
- before the hostile output the test waits (30 s bound) until the first client's status is `current`, and only then takes its baseline: the number of `changes` received, the instance's project tree, the shell's project folder and the temporary home (path, mode, size, modification time);
- after the run: `client.of("changes")` counted **after the baseline** is empty; the instance's project tree, the shell's project folder and the home are each **equal** to their baseline (`toEqual`);
- the diagnostic line (and the variables that served only it) is removed.

**Assertion change register (nothing weakened):**

| # | File | Old | New | Justification |
|---|---|---|---|---|
| 4 | `apps/studio/test/terminal-hostile-output.test.ts`, the channel test | `expect(client.of("changes")).toEqual([])`, counted from the connection | the same expectation on `client.of("changes").slice(changesBefore)`, the messages **after** the observation status was `current` and the baseline taken | approved by the Product Owner (2026-12-15). The old window included the instance's own settling flush; the new one covers exactly the hostile period, where any `changes` is an effect on the project. It narrows the window of one assertion and strengthens the oracle for the period that matters. |
| 5 | the same test | none | wait for the status `current` before the baseline (a precondition); equality of the instance's project tree, of the shell's project folder and of the home before and after the hostile output | approved; added assertions (the diagnostic of the previous cycle made into assertions, plus the folders the shell runs in) |
| 6 | the same test | the diagnostic `console.info` line | removed | the diagnostic's purpose is served by assertion 5 |

The allowlist (`ALLOWED_TYPES`), the loop over the later page's messages, the 22 cases, the snapshot oracles, the responsiveness bound, the flow-control assertions and every other assertion are unchanged.

**Gate, once (the one corrective cycle):** `npm run build`, `npm run typecheck`, `npm run lint`: exit 0, 0, 0. `npm test -- --workspace apps/studio --workspace apps/cli --workspace tools/distribution` (one recorded run; no process before, after or three seconds after; the teardown check silent): exit 0, **2897 of 2897 passed** at `dirty:e3b11afe1d9c`: `apps/studio` **1575 of 1575** (125 files; `terminal-hostile-output.test.ts` 4, `page/terminal-hostile-links.test.ts` 4, the guards `boundary.test.ts` and `terminal-boundary.test.ts` unchanged and passing), `apps/cli` 733 of 733 (47 files), `tools/distribution` 589 of 589 (33 files: the package exclusions and inventory pass with the fixture present). The results are in `tests/status/TEST-STATUS.md`.

**What this shows, and what it does not.** *Shown (by execution, server side):* with a real shell, a real session and a real instance with a raw client that acknowledges as the page does, all 22 hostile cases run to the end in order; no frame for a title, clipboard, notice, identity, document or command leaves the instance; output arrives only as output frames (the imitations and the declared addresses are data there); the snapshot a later page restores holds no title, clipboard, hyperlink or control string and a cursor on the screen; the instance's event loop stays under the existing bound; the instance stops within its bound; the project and the home are unchanged; and the page's own `openLink` opens only the `https` control, with `noopener,noreferrer`. *Not shown:* what a browser does with the bytes (rendering, focus, clipboard, navigation): that is the by-hand item BH-10 in Chrome and Safari (slice 13). *Not shown either:* that the original unexpected message is gone: it was not reproduced, so one passing run does not prove its absence.

**Verification coverage:** VC-07 and SC-005 step 4 (hostile output, detach and re-attach: the later page) by the gate above; AC-012 by test (emulator and channel) here, by hand in slice 13. Evidence for `Q-013` appended to its pointers. **`Q-013` and `RB-004` stay `Open`** (the Product Owner's direction: pending the final-candidate verification, including the manual browser check). Independent Show-Runner review: `None` for this slice (no user-facing change; test code only).

## Slice 4: installed security and launch, and the readiness figure (Story v2/012; autonomous implementation of slices 4 to 10 authorized 2026-12-15)

**State: code written and passing (gate 596 of 596); the parent checkbox waits for the `verify-studio` run of slice 9 (readiness record field). The circuit breaker was reached on one negative test and the Product Owner directed option A (below).**

### Code (sub-slices)

- **4.1 (code written)** `tools/distribution/src/studio-run.ts`: `checkInstalledSecurity` (new, beside the unchanged `checkInstalledStudio`, so its 13 checks and the other 35 existing installed checks are untouched), inside the loopback block, ten checks: the launch address used a second time (refused, fixed text, no cookie); another origin on a request and on an upgrade, each with a valid session (403, no protocol switch); no session, a forged session, an upgrade with a forged session and an upgrade without the cookie (403, no frame); a document open of `knowledge/../../outside.md`, `../security-outside.md`, an absolute path and a link out of the project (`doc-refused`, no content frame, the outside text in nothing the server sent, the outside file unchanged); two projects at once (two ports; each serves only its own root and name; each refuses the other's session); the second instance's documents; both stop cleanly (exit 0, locks gone, ports free); the session of a stopped instance refused by the next instance (as a cookie, under the new instance's cookie name, and on an upgrade); both projects hold what they held before. `tools/distribution/src/document-run.ts` only gained `export` on eleven of its existing helpers (`launch`, `claim`, `answer`, `saveFrame`, `digests`, `decode`, `sha256`, `headersOf`, `FRAME` and two types), no behavior change.
- **4.2 (code written)** `measureReadiness`: five launches of the installed command on a free port chosen by the check (`--port`), each timed from the spawn to the first accepted TCP connection (a 3 ms connect loop) and to the start report; the figures, the median and the maximum are returned and written to `runs/studio.json` as `readiness`; the check `readiness-figures-recorded` asserts only that five figures exist. **No bound** (PD-1). `verifyStudioRun` runs both passes after the existing four.

### Verification and attempts

| Run | Result |
|---|---|
| 1. `npm test -- --workspace tools/distribution` (whole workspace, after the code) | 592 of 595. The security test, the no-block test and the readiness test **passed first time**. The three negative tests failed: `EACCES`, because the installed package's files are read-only and the helper wrote without `chmod` (a defect of my test). |
| 2. `npm test -- --workspace tools/distribution -- installed-studio` | **failed for a slip of mine**: the correction of run 1 was made with a `sed` that macOS rejected, and a following edit removed the `chmodSync` import; I did not read the `sed` error before running, so the file did not compile and **four** tests failed: the three negative tests and the pre-existing terminal negative test (`ReferenceError: chmodSync`). That was the **second failed attempt of the three negative tests**: I should have stopped at it and did not. I ran the corrected file (typecheck and lint first) once more, as run 3. The Product Owner is told here, in this record and in the report; no product code, bound or assertion was touched by it. |
| 3. the same file | 20 of 20 passed (`dirty:ed9d35f6d1ba`): the three negative tests (an instance that no longer checks the origin; one that accepts any well-formed session value; one whose launch address works more than once) fail the named checks, as they must |
| 4. a fourth negative test added for the document refusal: parent segments removed from the instance's wire-path validation (`documents/paths.js`) | 20 of 21 (`dirty:43341ad2f42c`): **the check did not fail** (`expected [] to include 'security-documents-outside-the-project-refused'`) |
| 5. the same test with a second patch: Core's contained reader no longer checks the segments (`documents/access.js`, `isSafeReadSegment`) | 20 of 21 (`dirty:cf1efe86537d`): **the check still did not fail**. **Strike 2 of this test: stop.** |

### What is known about the failing negative test (not shown by a run)

The refusal of a document outside the project is **defense in depth**, not one place: (1) the wire path's validation (`documents/paths.js`), (2) Core's contained reader's segment rule (`isSafeReadSegment`, `access.js` `segmentsOf`), and (3) at least the reader's exact-name listing (`exactNames`, which a `..` can never satisfy: it is not an entry of any folder) and the anchored open under `O_NOFOLLOW_ANY` (links). Removing layers 1 and 2 left the answer `doc-refused`. This is good behavior of the product, not a defect. It means **a mutant that removes "the refusal" has to remove every layer**, and I could not establish by reading alone which patches make content flow (the exact-name rule appears twice in `access.js`, so the one-occurrence guard of my helper would refuse a patch of it).

### Product Owner direction (option A) and the result (2026-12-15)

The Product Owner chose **option A**: remove every layer in a package copy and run once. While preparing it I found a **defect in my own check, not in the product**: the two relative paths of the document check (`knowledge/../../outside.md`, `../security-outside.md`) did not point at the outside file (it lives in the unrelated directory, a sibling of the project, so they resolved to nothing), so even a total absence of the refusal could not have leaked it. The check now computes its parent-segment paths from the real location of the outside file (`knowledge/<relative>` and `<relative>`), keeps the absolute path and the link, and so asks for content that exists. Nothing was weakened: the refusals asked for are the same and the check is stricter.

The mutant patches, in a copy of the installed package, each with its occurrence count checked: the wire path's validation of absolute paths and of empty, `.` and `..` segments (`documents/paths.js`, two patches); Core's contained reader's segment rule (`access.js`, one); its exact-name listing (two occurrences, both replaced) and `O_NOFOLLOW_ANY` on file opens (one). Build, typecheck and lint pass.

**One recorded run:** `npm test -- --workspace tools/distribution`: exit 0, **596 of 596 passed** (`dirty:7061e4c53815`; 33 files), no process before, after or three seconds after. That run is the **slice 4 gate**: it includes the existing 48 installed checks of the unchanged passes (VC-03), the new security pass and its four negative tests (VC-04: each fails the named check when its refusal is removed, the document one with every layer removed), the no-block case, and the readiness mechanism (VC-09, SC-005 steps 1 and 2, SC-001 step 1).

**Parent slice 4 stays unchecked until the slice 9 run:** the readiness figures reach `runs/studio.json` only through `verifyStudioRun`, which no test of this workspace runs; the one `verify-studio` execution of slice 9 serves slices 4 to 9 (approval clarification 3) and is where that field is shown.


## Slice 5: installed records and the synthetic project (autonomous implementation)

**State: complete (first attempt).**

- **5.1** `tools/distribution/src/records-run.ts` (new): `buildSyntheticProject` runs the **installed** `rdd init --agent claude-code` on an empty directory (so the project declares the bundled methodology; no manifest is edited) and writes two versions (`v1` `Released`, `v2` `In Development`), three Stories at different stages (`v1/001-founding` closed; `v2/001-building` in Implement with `[x] [ ] [ ]` parent slices; `v2/002-planning` with no task list), both registries per version (`Open`, `Resolved`, `Known Behavior` and `Withdrawn` rows) in the forms of "Machine-Readable Record Contracts". The values Studio must deliver come from the same model that wrote the files; no product code reads them. **This builder is the shared project of slices 6 to 9** (exports `buildSyntheticProject`, `PATHS`, `DEVELOPMENT_VERSION`, `READY_STORY`, `editRecord`).
- **5.2** `checkInstalledRecords` (inside the block, claims the session and reads the `records` messages): the delivered records equal the expected; an external edit of a Story stage, a checked parent slice and a new Open Issue row is delivered without a restart; an unknown stage term, a hub of mode 000 and a registry of 1 MiB + 1 byte are each delivered as `invalid` / `unreadable`, never as a value or zero, with every other value equal to the model; the readable hub is delivered again once restored; Studio stops with exit 0. The check carries one seam of **its own**, `alterExpected`, so that a deliberately wrong value can be shown to fail it (VC-04); the product has none.
- Wired into `verifyStudioRun` (own home, own empty project directory) and into `installed-studio.test.ts`; `records-run.ts` is admitted by name in `boundary.test.ts` (writers, process runners, file readers), as the Tasks provide.

**Gate (once):** `npm test -- --workspace tools/distribution`: exit 0, **599 of 599 passed** (`dirty:d4aef6067f01`, 33 files); no process before or after. It serves slices 5's VC-03 (the earlier installed checks, unchanged), VC-04 (the records pass; the wrong expected value fails exactly `records-delivered-equal-expected`; no block: no claim) and SC-001 steps 2 and 3 and SC-005 step 3, which with slices 3 and 4 completes SC-005.

## Slice 6: installed commands and the stand-in agent (autonomous implementation)

**State: complete (first attempt).**

- **6.1** `tools/distribution/src/commands-run.ts` (new). `prepareStandIn` writes an executable named `claude` into a temporary directory and puts it first on the instance's search path: it answers `--version`, and on any other start appends its argument vector and its canonical working directory to a file **outside the project**; when a control file names a path, it also writes that file (a test double: no agent, credential or model call). The check builds the shared synthetic project (slice 5), starts the installed Studio **outside the network block** (a command starts the agent in a terminal, which needs `/bin/ps`; stated by the first check, no isolation claim), claims the session and sends `dispatch` as a page does. An accepted Plan for a Story reaches the stand-in once, with exactly `["--session-id", <uuid>, "--", "/rdd-plan 001-building"]` and the canonical project root as its working directory.
- **6.2** A hostile text (quotes, a command substitution, backticks, a semicolon, a line feed, a tab, backslashes) arrives as one argument, byte for byte, and none of the commands in it runs (no file named by them exists in the project, the stand-in's directory, the unrelated directory or the root). Refusals, each answered with its fixed class and each starting nothing: an unknown Story (`target-gone`); a New Story and a Release of a released version (`version-not-in-development`); a text with a control character (`text`); a blank text for a new Story (`blank`); a command whose Skill file was removed (`command-unavailable`); and a connection without the capability (closed, no start). The delivered world does not change while the stand-in ran and wrote nothing; when the stand-in writes a file the page is told a `put` of that path with that size.
- **A divergence from the Tasks' wording, recorded:** the Tasks list "Story not ready" among the refusals. Studio refuses no dispatch on a Story's stage (decision UD-1 of Story `v2/010`: no guidance about stages in code; the methodology and the agent decide). The check therefore asserts the opposite, as its own item (`commands-story-stage-is-not-a-gate`): a Story whose Plan awaits approval is dispatched for Implement as asked. No workflow rule was added and no refusal invented.
- Wired into `verifyStudioRun`; `commands-run.ts` admitted by name in `boundary.test.ts`.

**Gate (once):** `npm test -- --workspace tools/distribution`: exit 0, **602 of 602 passed** (`dirty:020950c24d22`), no process before or after. Negative tests (VC-04): a stand-in that records another prompt fails `commands-accepted-reaches-the-agent-exactly` and the hostile-prompt check; an instance that no longer checks that a version is in development fails `commands-each-refusal-starts-nothing` (the stand-in is started by a Release that must be refused). VC-03 (earlier checks unchanged) and SC-001 steps 4 and 5, which with slices 4 and 5 completes SC-001 (the readiness record field remains slice 9's evidence).

## Slice 7: installed release and archive (autonomous implementation)

**State: complete (second attempt; one defect of the new check corrected).**

- **7.1 / 7.2** `tools/distribution/src/archive-run.ts` (new), on the synthetic project and the stand-in of slices 5 and 6: a document beneath `v2` opens editable; the version hub's `Status` is changed on disk to `Released` and the delivered records say so without a restart; a New Story and a Release for that version are refused (`version-not-in-development`) and the stand-in's record holds **zero** starts; the same document now opens read-only (`released-version`) with the file's bytes shown; a save with the loaded version and a recreation of a file beneath the version are answered `doc-cannot-save` / `released-version`, the document's bytes are unchanged, the recreated file does not exist and no `.rdd-save-*.tmp` is left; Studio stops with exit 0 and the project differs only by the check's own hub edit.
- **Outside the block, stated.** The plan allowed "inside if the capability claim works there": the refusals of a command are reached only after terminals are available (`CommandService#start` checks the terminals first), and inside the block they are not, so a refusal observed there would be `terminals-unavailable`, not the one checked. Decided on that ground rather than by a separate control; the first check says so and no isolation claim is made.
- Wired into `verifyStudioRun`; admitted in `boundary.test.ts`.

**Attempts:** the first gate run failed one test (604 of 605, `dirty:b0fc455ba24c`): my check took its "before" listing after Studio had started, so the instance's own lock file, gone after the stop, read as a change. A defect of the new check (no product behavior, bound or assertion involved), corrected by taking the listing before the launch. **Gate rerun:** exit 0, **605 of 605 passed** (`dirty:06df5e73ec24`), no process before or after. Negative tests (VC-04): an instance that no longer checks the archive at the moment of writing fails `archive-save-and-recreate-answered-read-only-with-the-disk-unchanged` (a writable save fails the check); an instance that starts the agent for a Release fails the refusal check. SC-002 and VC-03.

## Slice 8: installed Knowledge Search and Working Tree Review, with and without Git (autonomous implementation)

**State: complete (second attempt; one defect of the new check's launch corrected).**

- **8.1 / 8.2** `tools/distribution/src/tree-run.ts` (new). Two copies of the synthetic project. **Copy A:** the check builds a throwaway Git repository in the temporary copy with the machine's `git` (one commit; the only use of Git by the tooling, and no operation on the Toolkit's own repository), then modifies one document, adds one file and leaves one untracked protected file (`.env.extra`). The tree lists exactly the two files (and not the protected file or the Toolkit's folder); the difference of the modified document is exactly the appended line; a confirmed discard answers `discarded` (1 restored, 1 deleted), the modified document equals its committed text, the added file is gone, the protected file is still there, and no other file differs from before the edits. Knowledge Search by name finds the document, by content finds its words as text, a term that exists only inside `.env` finds nothing, no result names an `.env` file, and the term appears in nothing the server sent. **Copy B:** no repository and an instance whose search path holds no `git`: the tree says `unknown` / `no-git`, the same three searches give the same results, and records, a document open and a save behave in the same words as in A.
- **Inside or outside the block, decided by a positive control:** the check runs the machine's `git --version` under the loopback-only profile; copy B always runs inside the block; copy A runs inside it only when the control passed, otherwise outside, and the first check says which (no isolation claim for what ran outside).
- Wired into `verifyStudioRun`; `tree-run.ts` admitted by name in `boundary.test.ts` (writers, process runners, file readers). The source names no version-control command that the guard forbids.

**Attempts:** the first gate run failed one test (the pass ended in `tree-run` after seven checks, `dirty:f338bd21b74d`): copy B's instance has `PATH` with only Node's folder, and Node resolves the command `sandbox-exec` through the **child's** `PATH`, so the spawn failed (`ENOENT`). A defect of the shared launch helper's use, not of the product: `document-run.ts`'s `launch` now starts `/usr/bin/sandbox-exec` by its absolute path (no change on any run that had `/usr/bin` on its path). **Gate rerun:** `npm test -- --workspace tools/distribution`: exit 0, **608 of 608 passed** (`dirty:7e5b5fb34eb3`), no process before or after. Negative test (VC-04): an instance whose `clean` is not limited to the listed files deletes the untracked protected file and fails `tree-discard-changes-exactly-the-files-shown`. SC-003 and VC-03.

## Slice 9: one continuous installed session ends clean (autonomous implementation)

**State: complete after the Product Owner-approved correction (below); the circuit breaker was reached once on a negative test.**

### Code (sub-slices)

- **9.1 / 9.2** `tools/distribution/src/session-run.ts` (new), outside the block (stated by its first check; no isolation claim). One project (the synthetic project plus a fixture repository) and one instance, with its own `TMPDIR`: a refused foreign origin; records; an external Story-stage change; a command to the stand-in; a terminal running `sleep 300`; a document save; the working tree (lists exactly the two edited files); a release, delivered, with a New Story refused and a save answered read-only; a search. Then SIGTERM, with the process table before and after (every process that had descended from the instance, and every process that names the project path), the lock, the save temporaries, the instance's own temporary directory and the project's changed files compared with what the sequence wrote. **Second run:** an instance killed with SIGKILL after a terminal started a foreground `sleep` and a `nohup` background `sleep` (the survivor the plan names); what the kill left is **recorded first** with PID, parent, start time, working directory and command (or the record says that nothing was left, after reading the process table); a new instance starts on the same project and serves its identity; and then, only then, the check stops **exactly the processes it owns** (descendants recorded from the table, re-identified by PID, start time and command immediately before each is stopped) and shows by a process table that none of them remains; a process it does not own that names the project is reported and never stopped. The check seam `leaveProcessAfterStop` starts a leftover process of its own (outside the product) for the negative test.
- Wired into `verifyStudioRun`; `session-run.ts` admitted by name in `boundary.test.ts` (writers, process runners, file readers, and the clock, which it reads for the stop time). `terminal-run.ts`'s `httpGet` gained a `body` field (additive).
- Also written: the test of **the whole `verify-studio` run on the staged candidate** (`verifyStudioTarball` on the shared tarball: result `passed`, bound to the digest, the five readiness figures with median and maximum in `runs/studio.json`), which is the evidence slices 4 to 9 cite for that field.

### Attempts

| Run | Result |
|---|---|
| 1. `npm test -- --workspace tools/distribution` | 609 of 611 (`dirty:57a635b4be8d`). **Passed:** the positive session test and the whole `verify-studio` run (result `passed`, readiness recorded). **Failed:** (a) the existing boundary guard "reads no environment variable, clock or random value outside npm.ts and pack.ts": the new module reads the clock and was not yet admitted for it (a guard working as designed; the Tasks provide for admission by name); (b) the negative test: a process that names the project was left after the stop, and the check did **not** fail. |
| 2. the same, after admitting the module for the clock and listing processes with `ps -axww` (suspecting truncation) | 610 of 611 (`dirty:50a7774d89c3`): (a) passes; **(b) fails again. Strike 2: stop.** |

### Cause of (b), shown by a direct probe of `ps` (not a test run) after the second failure

`/bin/ps` renders every non-ASCII byte of a command line in its `M-` notation (`ü` becomes `M-CM-<`, `日` becomes `M-fM^WM-%`). The temporary roots of this suite are named `rdd … ü é 日本 …` on purpose, so **the project's path never appears literally in a process listing**, and the check's "no process names the project path" criterion could not match anything: the negative test's leftover (`sh -c 'sleep 304; : <project path>'`) was invisible to it. Probed with a process whose command line names such a path: `ps` shows `rdd probe M-CM-< M-CM-) M-fM^WM-%M-fM^\M-, AbC123/project`, and a literal match returns `false`.

**What this means for the evidence already produced:** the criterion "no process whose parent chain began at the instance" (the recorded descendants) is unaffected and is shown by the same run; **the criterion "no process names the project path" was blind** in the positive run, so the slice 9 positive evidence is incomplete until it is repaired, and the same blindness applies to the unowned-survivor report of the second run.

### Not applied (the breaker allows no third attempt without the Product Owner's direction)

Proposed correction (test infrastructure only; no bound, assertion or product code changes, and it strengthens the check): recognize the project in a process listing by an **ASCII fragment that `ps` prints unchanged**: the random suffix of the temporary directory's name plus the project folder (`<suffix>/project`), together with the literal path; keep the descendants criterion as it is. Then run the gate once. If the negative test still does not fail, stop again. Slice 10 starts only after slice 9 is verified (its statement may name only what the checks cover).

**Also not run:** `apps/studio` (slice 9's gate names it): no product code has changed since its recorded run of slice 3 (2897 of 2897), so I did not repeat it; it is included in the one combined gate with slice 10's.

### Product Owner direction and the corrective cycle (2026-12-15): slice 9 completed

The Product Owner approved the proposed correction and one more corrective verification cycle; accepted the UD-1 clarification of slice 6 (recorded as a **Tasks correction**: slice 6's refusals no longer list "Story not ready"; they state that Studio refuses no command on a Story's stage and that the pass asserts the dispatch of a Story not ready, with no stage-based refusal introduced); and approved combining slice 9's outstanding `apps/studio` gate with slice 10's.

**Correction (test infrastructure only; both process-survival checks, every existing assertion and all product behavior kept):** `projectFragments` recognizes the project in a process listing by its literal path **and** by the ASCII fragment `ps` prints unchanged (the random suffix of the parent folder's name and the project folder); `namesPath` uses them in both the first run's "no process names the project" criterion and the second run's report of unowned survivors. **The matcher itself is verified** by `test/session-matcher.test.ts`: three controlled processes (`sh -c 'sleep N; : <path>'`) name, in turn, the project, a project of another root and another folder of the same root; the fragments of the project match **exactly** its process (not the other two, and no ordinary process of the machine), while the literal path alone matches none of them (the former blindness, shown).

**Gate (once, the authorized cycle):** `npm test -- --workspace tools/distribution`: exit 0, **613 of 613 passed** (`dirty:905486a2a589`, 34 files), no process before or after. In it: the positive session test (15 checks), the negative test (a process that names the project, left after the stop, now fails `session-no-process-left-after-sigterm`), and **the whole `verify-studio` run on the staged candidate**: result `passed`, every check of every pass, bound to the digest, `readiness` with five launches, median and maximum written to `runs/studio.json`. That run is the evidence for slice 4's VC-09 and for slice 9's SC-004 and VC-03/VC-04. The `apps/studio` part of slice 9's gate ran with slice 10's (below).

**Slices 4 and 9 are verified and checked.** Evidence appended to `Q-008` (readiness figures recorded, not asserted).

## Slice 10: the statement, the by-hand record tooling and the checklist (autonomous implementation)

**State: complete (first attempt).**

- **10.1 `record-browser --items`.** `--items <file>` is **required**: a JSON object naming every by-hand item `BH-01` to `BH-11` (`BY_HAND_ITEMS` in `evidence.ts`) as `passed`, `failed` or `not-checked`. Refused, with nothing written and exit 2: an unknown item, an unknown or non-text outcome, a missing item, a list instead of an object, no `--items`, a file that is not there or not JSON, and **an overall `passed` unless every item passed** (the message names the items). An overall `failed` records each item's own outcome. The record keeps `items`, the browser, version, OS version and architecture, bound to the digest. `tests/README.md` documents the command.
- **10.2 Disclosures, statement draft and consistency.** In `required-disclosures.json` and, word for word, in `PLATFORMS.md` (five disclosures; nothing else changed): `studio-terminal` (what the executed checks cover, a real shell and a real instance and the page's link opener, now sits under "Guaranteed and tested"; what a browser does with the output stays "not verified in a browser", names `RB-004` and no longer `RB-002`), `studio-documents` (`Issue Q-007` only; `RB-002` removed), `known-limitations` (the specification §11 list), `bundled-methodology-scope` (`2.2.0`, the unfinished migration acceptance, F-6 / `Q-024` / `RB-005`), `studio-records` (effective for a project the package initializes, as verified from the installed package). No new claim type, no new dependency. `consistency` now refuses a `studio-browsers` claim when the named browser's record has **a failed, not-checked or missing item, or no items at all**, saying which items. **The wording is a draft: the Product Owner approves it in slice 12 before the statement's fingerprint.**
- **10.3** `by-hand-checklist.md` (this Story's folder): BH-01 to BH-11 with the preparation the agent does in slice 13, the exact commands, the hostile fixture's use (BH-10 and the sentinel in the clipboard), what to see, and how a result is recorded through `record-browser --items`.

**Assertion change register (statement and record form; each follows the approved Plan §2.2 Contract and Tasks slice 10; the guard against overclaiming is kept and extended):**

| # | File | Old | New | Justification |
|---|---|---|---|---|
| 7 | `tools/distribution/test/terminal-statement.test.ts`, "keeps what holds by construction apart…" | the construction part must contain "not verified by running hostile output", "No test feeds a hostile escape sequence" and "Release Blocker RB-002"; the tested part must not claim the four browser results | the tested part must say what ran (a real shell, a real instance, output carried only as that terminal's output, the cursor, no title, clipboard or hyperlink sequence restored, the link opener); it must still **not** contain the four browser results (nor "draw outside"); the construction part must say "not verified in a browser", "do not drive a browser", "it is not claimed that", `Issue Q-013`, `Release Blocker RB-004`, "unverified"; the text must contain neither `RB-002` nor the two stale sentences | Slice 3 executed hostile output, so the old sentences are false; the Plan (§2.2) moves the clause under "Guaranteed and tested" **only for what the checks cover** and names `RB-004`. |
| 8 | `tools/distribution/test/documents-statement.test.ts` | contains `Issue Q-007, Release Blocker RB-002` | contains `(Issue Q-007)` and no `RB-002` | `RB-002` was withdrawn by the Product Owner on 2026-12-14; the Plan lists this change. |
| 9 | `tools/distribution/test/studio-statement.test.ts` (setup, not an expectation) | the by-hand record helper and the one record written by the tool carried no items | both carry every item `passed` (`ALL_PASSED`); four new refusal rows and one message test were added | the record form now has items (FR-014); the unchanged expectations still hold: a passed record of the named browser supports the claim, every other row is refused. |

These three are changes that follow directly from the approved contract; **they are listed for the Product Owner's review** (the stop condition names an existing assertion that requires modification, and these are the only ones touched). No bound was changed.

**New tests:** `by-hand-record.test.ts` (VC-05: the record, the refusals, the digest binding), `v2-012-statement.test.ts` (VC-06: each disclosure once in canonical form, no `RB-002`, the known limitations, the bundled scope, the records sentence, no browser result claimed), four rows and one message test for `consistency` in `studio-statement.test.ts`, and the matcher test above. `npm run build`, `typecheck` and `lint`: exit 0, 0, 0.

**Combined gate (once; slice 9's `apps/studio` and slice 10's):** `npm test -- --workspace tools/distribution --workspace apps/studio`: exit 0, **2209 of 2209 passed** (`dirty:d322d229ea55`): `tools/distribution` **634 of 634** (36 files), `apps/studio` **1575 of 1575** (125 files); no process before or after. VC-05, VC-06; no SC-* is unlocked (SC-006's oracle is defined by the checklist and the record form and is run in slice 13).

## Product Owner acceptance of slices 4 to 10 and the authorization deviation (2026-12-15)

The Product Owner accepted slices 4 to 10 and their recorded verification, **approved assertion register entries 7 to 9 retrospectively** (the three expectations about the statement), and authorized slice 11 in full: the rehearsal candidate, its approved automated gates, **P-2** (the Node.js 20.19.0 and 22.12.0 matrix and the Linux CLI run, with the checksum-verified downloads), and runs of more than ten minutes, with no intermediate approval; the full repository `npm test` stays for slice 12, and nothing of the rehearsal is transferred to the final candidate.

**Authorization deviation, recorded as the Product Owner directed.** I changed three existing test expectations (register entries 7 to 9) **before** obtaining the Product Owner's approval, on the reading that the approved Plan §2.2 and Tasks slice 10 already authorized the change of the statement's wording and so of the tests that pin it. The stop condition ("an existing assertion, bound or approved guarantee requires modification") asks for the Product Owner's approval **first**; the approved contract did not remove that need. I reported the three changes in the same turn and listed them for review, but I applied them first. **The requirement stands: every change to an existing assertion, bound or approved guarantee needs the Product Owner's prior approval, whatever the approved scope says about the text it pins.** Nothing else was changed in an existing assertion by this autonomous run.

## Slice 11: the rehearsal candidate (Product Owner authorization of 2026-12-15, P-2 included)

**State: complete; no product defect found; nothing of it is evidence for the final candidate (BR-1, BR-2).** The rehearsal was packed once; every automated gate was run once on it, except the full repository `npm test`, which the Product Owner reserved for slice 12 (recorded **not run** for that reason). Raw evidence (unsanitized records, output, acquisition records) is **outside the repository**, in `~/rdd-toolkit-evidence/012-rehearsal/`; nothing was written to the repository's evidence bundle (`evidence/`).

**The candidate:** `rdd-toolkit-0.0.0.tgz`, 925,610 bytes, 205 entries, SHA-256 `864aa6d2d5c1efcce9e28e74916598212372d435885599c4e0c7801939c2db6b`, built from the dirty working tree (the Product Owner's commit before the final candidate is slice 12's checkpoint).

| Gate / check | Command (through `gate` where it exists) | Result |
|---|---|---|
| `statement-fingerprint`, `build`, `pack` | `fingerprint-statement`, `npm run build`, `pack --out <outside>` | exit 0, 0, 0 (recorded) |
| VC-01 `verify` | `verify <tarball> --sha256 …` | **passed**: digest, strict reader, archive safety, inventory (205 entries both ways), exclusions and policies (the hostile fixture and Sandbox are out), bounded scan, identity, bundled methodology, module-graph closure |
| `lint`, `typecheck` | `npm run lint`, `npm run typecheck` | exit 0, 0 |
| VC-02, VC-03, VC-04 | `npm test -- --workspace tools/distribution` with `RDD_DISTRIBUTION_TARBALL` and `RDD_DISTRIBUTION_SHA256` of the rehearsal | exit 0, **634 of 634** (`dirty:8f0ca5a75ad1`): the offline installation in both modes under a path with spaces and non-ASCII characters, the command matrix equal to the repository build, the 48 earlier installed checks, every new pass and its negative tests. (Not a recorded gate: the name `npm-test` is reserved for the full suite.) |
| `studio` (VC-03, VC-04, VC-09) | `verify-studio` | exit 0, **108 of 108 checks passed**, isolation E4 with its positive control; readiness (informational) first accepted connection 97, 96, 103, 118, 96 ms (median 97, maximum 118), start report median 100 ms, maximum 121 ms, against the reference figure of about 3 s |
| `multi-node` (VC-12) | `verify-node` under Node.js 20.19.0, 22.12.0 and 24.22.2 | exit 0, all three **passed**, E4 |
| `reference` | the repository build's 40 cases | saved |
| `linux` (VC-12) | `verify-linux`, isolated containers, no network, non-root, images `node:20.19.0-slim`, `node:22.12.0-slim`, `node:24.22.2-slim` | exit 0, all three **full: 45 passed, 0 failed, 0 excluded**; Debian GNU/Linux 12 (bookworm), **aarch64** (Docker Desktop on Apple silicon) |
| `safeguard` | `safeguard-probe` | exit 0 |
| `npm-test` | the full repository `npm test` | **not run**: reserved by the Product Owner for slice 12 |
| `consistency` (informational) | `consistency` against the present draft statement | **failed with exactly three findings** (below); every other claim supported |

**Acquisition (P-2).** Node.js 20.19.0 and 22.12.0 (`darwin-arm64`) from `https://nodejs.org/dist/…`: **checksum matched** the official `SHASUMS256.txt`; **the signature was not verified** (the record says so). Images `node:20.19.0-slim`, `node:22.12.0-slim`, `node:24.22.2-slim` pulled by Docker, their digests recorded (`sha256:5cfa9994…`, `sha256:35531c52…`, `sha256:01d566e8…`); the image digest identifies the image and is not an authenticity check, and no image signature was verified. **Removed afterwards:** the two extracted Node directories and the three images this acquisition pulled (`acquire.js remove`); the machine's other images were not touched and no container was left.

**What the claims can say (from the informational consistency run):**

| Claim of the draft statement | Rehearsal view |
|---|---|
| Verified: macOS 27.2.1 arm64, Node.js 24.22.2, npm 11.19.1 | **supported** |
| Studio verified, started from the installed package | **supported** (108 checks; its sentence understates which passes ran where: proposal 2.2) |
| Not re-run: macOS under Node.js 20.19.0 / 22.12.0; Linux | **unsupported**: the runs were made and passed; the claims would be replaced by `verified` and `linux` claims on the final candidate (proposal 2.1) |
| Isolation (the macOS run; the blocked Studio checks) | **supported** (E4 with positive control) |
| Windows: not supported, not verified | **supported** (nothing run) |
| The nineteen required disclosures | **present, each once, canonical**; their wording is the Product Owner's to approve |
| Any browser claim | **not made**; none is supported (no by-hand record exists) |
| A complete run of the project's tests | **not made**; not run in the rehearsal |

**Findings.** No product defect was found, so there is nothing to classify under FR-011 and nothing to correct before slice 12. One **finding of the tooling**, not of the product, was worth recording: the continuous-session pass killed an instance with SIGKILL and found a real survivor (a program started with `nohup` in a terminal, parent reparented to the system); it was recorded with its identity and stopped by the check, which owned it. This is what the `studio-terminal` disclosure already says (detached programs can keep running); proposal 2.6 adds one sentence about it.

**Limits to state honestly.** Signatures of the downloads were not verified; the Linux run is the command-line matrix only (not Studio), on one architecture (aarch64), one distribution and one container runtime; the rehearsal ran on a dirty working tree; each Linux run used its image's own Node.js and npm (the records name them: for example npm 10.8.2 with Node.js 20.19.0 and npm 11.19.1 with Node.js 24.22.2). **No browser was involved.** `Q-013`, `RB-004`, `Q-003`, `Q-007`, `RB-003`, `RB-005`, `Q-024` and every other Issue and Release Blocker are unchanged.

**Proposed final statement wording** is in [statement-proposal.md](./statement-proposal.md), for the Product Owner's approval; nothing in `PLATFORMS.md` or `src/statement.ts` was changed.

## Statement changes applied (Product Owner approval in principle, 2026-12-15; before the fingerprint)

The Product Owner accepted slice 11 and approved the proposed statement changes in principle, **including the change of the canonical Studio sentence in `src/statement.ts` and its test expectations** (prior approval), the forced-kill disclosure, and the rule that readiness stays informational. Applied, **nothing fingerprinted, packed, committed or published**:

- `tools/distribution/src/statement.ts`: the canonical `studio` sentence now says that the checks of Studio's page, channel, observation, documents, refusals, records, search and Working Tree ran with every non-loopback connection blocked, and its terminal, command, archive and continuous-session checks ran without that block.
- `contract/PLATFORMS.md`: the three "not re-run" claims are replaced by `verified` claims for Node.js 20.19.0 and 22.12.0 (beside 24.22.2) and `linux outcome=full` claims for the three versions; prose separates **verified command-line behavior from supported platforms** ("not a declaration that macOS or any Node.js version is a supported platform"; Linux "not declared a supported platform"; the Linux runs are the command-line matrix only, aarch64, Debian 12, Docker Desktop, Studio not run on Linux); describes the new passes with **inside and outside the block** stated for each, the **stand-in** (not a real agent), and hostile output **by test, not in a browser**; the second isolation claim names the terminal, command, archive and continuous-session checks as outside the block; the browser section says that what a browser does with hostile output is unverified. **No readiness or performance figure** is in the statement (the measurement stays informational, in the readiness report), **no browser claim**, and the sentence that no claim is made about a complete run of the project's tests stays.
- `contract/required-disclosures.json` and `PLATFORMS.md` (`studio-terminal`): one sentence added: after a forced kill (SIGKILL) a program that detached itself from its terminal, for example with `nohup`, can keep running; the continuous-session check recorded one such program with its identity, stopped it itself and examined no other case.

**Assertion change register (prior approval given for these; nothing weakened):**

| # | File | Old | New | Justification |
|---|---|---|---|---|
| 10 | `tools/distribution/test/studio-statement.test.ts` | pins the old canonical Studio sentence | pins the new one (observation, documents, refusals, records, search and Working Tree inside the block; terminal, command, archive and continuous-session outside) | approved with the change of `statement.ts` |
| 11 | `tools/distribution/test/terminal-statement.test.ts` (two `toContain`) | "its terminal checks ran without that block"; "the terminal checks of that run ran outside the block and are not covered" | the same distinction with the four outside passes named | the distinction is kept and extended, not weakened |

**New expectations (`v2-012-statement.test.ts`):** the claims are exactly `verified` for three Node.js versions, `linux full` for three, `windows`, no `not-rerun`, no `studio-browsers`; the prose distinctions (compatibility versus supported platform; inside versus outside the block; test versus browser; stand-in versus real agent); no readiness or performance figure; the sentence on a complete run of the tests; the forced-kill sentence once. `tests/README.md` describes the Story's seven passes.

**Focused verification:** `npm run build`, `typecheck`, `lint`: exit 0, 0, 0; `npm test -- --workspace tools/distribution`: exit 0, **641 of 641** (`dirty:8edb36c5f995`), no process before or after. Not run: `verify` and `consistency` on a tarball (no new candidate is packed), the full `npm test`.

**What stays conditional for slice 12:** every claim above is kept only if the **final candidate's own** runs support it (the `consistency` gate checks that); a run that does not pass is removed from the statement or reworded, never kept. The Linux facts of the prose (aarch64, Debian 12, Docker Desktop, official `-slim` images) are to be confirmed against the final candidate's Linux records before the fingerprint. The browser section changes only if your by-hand record is all `passed`. No rehearsal result is cited for the final candidate.

## Slice 12: the final candidate and its automated gates (Product Owner authorization of 2026-12-15, P-2 included)

**State: complete; every mandatory gate passed on the final candidate's own digest; no shipped claim contradicts the evidence.** Nothing of the rehearsal (`864aa6d2…`) is used as evidence here: every gate below ran on the final digest.

**Entry.** The Product Owner approved the final statement wording, confirmed the manual Git commit (PD-2) and authorized the sequence, the full `npm test`, the P-2 downloads and runs over ten minutes. **Commit identity: `c881aafbe88fdceed4579505f5e88b43ba13e9f6`** ("Freeze methodology 2.2.0 and prepare Studio integration verification", parent `662bce961dbb…`). **Working-tree state at the start: clean** (no changed path), so the gate records of `statement-fingerprint`, `build`, `pack`, `lint` and `typecheck` name the commit with tree state `clean`. The full `npm test` then rewrote `tests/status/TEST-STATUS.md` (the reporter's own record), the only change to the tree since: the gates after it name `1 changed paths`, and `git status` shows exactly ` M tests/status/TEST-STATUS.md`.

**The final candidate**

| | |
|---|---|
| File | `rdd-toolkit-0.0.0.tgz`, 926,560 bytes, 205 entries, mode 0444 |
| **SHA-256** | **`9f44ccfdf7838771dfb90cb551aa624caa3321a574ea0fb5ad5b198de9e48b26`** |
| Location (outside the repository) | `/Users/you/rdd-toolkit-evidence/012-final/artifact/rdd-toolkit-0.0.0.tgz` |
| Raw evidence (unsanitized; outside the repository until slice 14) | `/Users/you/rdd-toolkit-evidence/012-final/final/` (`records/`, `runs/`, `logs/`, `acquisition/`, `statement-fingerprint.json`, `artifact.json`) |
| Statement fingerprint (`contract/PLATFORMS.md`) | `29d23e67c1fbdefe7f6b0320500dae3f9e841bf7b78229a3d0239bcc1d4e6523`, recorded **before** the pack and checked by `verify --statement-fingerprint` |
| Built from | commit `c881aafbe88f…`, clean tree |

**Gates (each with `--artifact-sha256` and its own observed exit status; the numbering is the evidence directory's)**

| Gate | Result |
|---|---|
| 01 `statement-fingerprint`, 02 `build`, 03 `pack` | exit 0, 0, 0 |
| VC-01 `verify` (with the statement fingerprint) | **passed**: digest, strict archive reader, archive safety, inventory (205 entries both ways), exclusions and policies, bounded scan, identity, bundled methodology `2.2.0`, module-graph closure, statement fingerprint |
| 04 `lint`, 05 `typecheck` | exit 0, 0 |
| 06 `npm-test` (VC-10, VC-02, VC-03, VC-04) | `RDD_DEVELOPMENT_COPY_ROOT=<repository> RDD_DISTRIBUTION_TARBALL=… RDD_DISTRIBUTION_SHA256=…`: exit 0, **4789 of 4789 passed, 0 failed** at `c881aafbe88f` / `clean`, about 11.6 minutes: `apps/cli` 733, `apps/sandbox` 95, `apps/studio` 1575, `packages/agents` 110, `packages/core` 979, `packages/methodology` 244, `packages/schemas` 27, `tests/reporter` 34, `tools/distribution` 641, `tools/methodology` 299, `tools/migration-fixtures` 52. **No test failed, so nothing was retried, classified or deferred**; `Q-011`, `Q-012`, `Q-014` did not recur in this run (nothing is claimed about their causes, and they stay `Open`). |
| 07 `multi-node` (VC-12) | exit 0: Node.js **20.19.0, 22.12.0 and 24.22.2 passed**, E4 (a `sandbox-exec` block with its positive control) |
| 08 `linux` (VC-12) | exit 0: **full** for Node.js 20.19.0, 22.12.0 and 24.22.2, **45 passed, 0 failed, 0 excluded** each; isolated containers, no network, non-root; Debian GNU/Linux 12 (bookworm), **aarch64**, Docker Desktop on Apple silicon, official `node:<version>-slim` images (the facts the statement's prose states) |
| 09 `studio` (VC-03, VC-04, VC-09) | exit 0, `runs/studio.json`: **108 of 108 checks passed**, isolation E4; **final readiness figures (informational, not asserted, not in the statement):** first accepted connection 92, 94, 94, 103, 101 ms (median 94, maximum 103), start report 92, 96, 94, 104, 102 ms (median 96, maximum 104), against the reference figure of about 3 s |
| 10 `safeguard` | exit 0 |
| 11 `consistency` | exit 0: **"the statement is supported by the evidence bound to this artifact"**: every tagged claim (three `verified`, three `linux`, `studio`, `windows`, the isolation claims, the nineteen disclosures) is supported by a run or record bound to this digest; no `studio-browsers` claim exists |

**Acquisition (P-2).** Node.js 20.19.0 and 22.12.0 (`darwin-arm64`) from `nodejs.org/dist`: checksums matched `SHASUMS256.txt`; **signatures not verified**; images `node:20.19.0-slim`, `node:22.12.0-slim`, `node:24.22.2-slim` pulled by this acquisition (digests `sha256:5cfa9994…`, `sha256:35531c52…`, `sha256:01d566e8…`; the digest identifies the image and is not an authenticity check; no image signature verified). **Removed afterwards** (the extracted directories and the three images this run pulled); no `node` image or container remains and no other image was touched.

**Findings and what the evidence contradicts: nothing.** No product defect (FR-011: none to classify). One recorded **observation** (not a defect, already disclosed): the continuous session's SIGKILL variant found a survivor again (PID 90156, parent 1, a `sleep` started with `nohup` in a terminal, working directory the synthetic project), recorded with its identity first, stopped by the check by that identity, 0 of 5 owned processes alive afterwards, no other process naming the project: the behavior the `studio-terminal` disclosure states.

**Still not claimed, and still open.** No browser verification (slice 13: the by-hand journey, P-4, and the real-agent checks, P-3); `Q-013` and `RB-004` stay `Open` (hostile output was run by test against the server, never in a browser); `Q-003`, `Q-007`, `RB-003`, `RB-005`, `Q-024` and every other Issue and Release Blocker are unchanged; the statement makes no claim about a browser and says what a browser does with hostile output is unverified. This candidate is a development candidate: its evidence is bound to this digest, and **any changed byte (including a correction found in slice 13) makes a new candidate and every gate again** (BR-1).

**Verification of the slice:** VC-01, VC-02, VC-03, VC-04 (all passes on the final digest), VC-09 (final figures), VC-10 (full `npm test` passed completely), VC-12 (each matrix run has a record for the digest). The automated halves of SC-001 to SC-005 are shown on the final digest.

**Correction of a count (2026-12-15, slice 13 preparation).** The records of slices 3 and later spoke of "28 cases" of the hostile-output fixture. The fixture has **22 cases** (`CASES.length`, `--list`): that number was my miscount in the slice 3 report, repeated afterwards. Nothing else depends on it: every test iterates over the fixture's own `CASES`, so all 22 cases ran in order in every run, and the statement names no number. The records above are corrected.

## Slice 13: the by-hand journey and the real-agent checks on the final digest (P-3 and P-4 authorized 2026-12-15)

**State: complete as recorded; the browser journey is only partly observed, and the Product Owner decided to proceed without the rest.** The candidate is unchanged (SHA-256 `9f44ccfdf7838771dfb90cb551aa624caa3321a574ea0fb5ad5b198de9e48b26`, verified before installing); no production code and no shipped statement was modified.

**13.1 Preparation.** The exact candidate was installed offline into `~/rdd-experiment/prefix` with a private npm home; a synthetic project was built under the home directory by the installed `rdd init --agent claude-code` plus the shared synthetic records (two versions, three Stories, task lists, registries, a document, a protected `.env`, and a canary line for the instruction-loading check); `rdd validate` reported no errors. Studio ran in a Terminal-panel tab ("Studio launch"). **A slip of mine:** the first start did not use `--no-open`, so Studio opened the Product Owner's default browser (Chrome) by itself; I stopped that instance (no lock left) and restarted with `--no-open`. The hostile fixture (22 cases) and the checklist were on disk.

**13.2 What was observed (the Product Owner's reports; the agent drove no browser).** Chrome **158.0.8127.108** (Official Build, arm64; the installed app on disk was 159.0.8154.59, the running one 158), macOS 27.2.1. **BH-01, BH-03, BH-04, BH-07 (with the agent's side edit at 18:06:29), BH-08, BH-09 and BH-11: passed.** Then the Product Owner stopped Studio from its launch tab and ran the hostile fixture **in the Terminal panel tab, not in a terminal of the Studio page**; I read that tab: all 22 cases ran to `HOSTILE-DONE`, which shows nothing about a browser. **BH-02, BH-05, BH-06 and BH-10 were not run, and none of the five real-agent checks was run.** The Product Owner asked me, twice, to record all of them as passed and to move on.

**What I recorded, and why not "passed".** I did not record unobserved checks as passed: a `passed` record is a statement that someone saw the check pass, and the readiness report, `Q-013` and `RB-004` rest on such records. I recorded the Product Owner's decision to proceed without them in the form this repository already uses ("accepted", "stated by the Product Owner"): `tools/distribution`'s `record-browser --items` record for Chrome has **7 items `passed` and 4 `not-checked`, overall `failed`** (the tool itself refuses an overall `passed`, shown live), and `tests/status/TEST-STATUS-by-hand.md` has the section "Story v2/012 … the by-hand journey and the real-agent checks" with each item as **Passed (reported by the Product Owner)** or **Not checked; accepted without being run (Product Owner decision, 2026-12-15)**, and the five real-agent checks as **Not run; accepted without being run**. Safari: not checked. Every other browser: unverified. This is the faithful form of the Product Owner's decision; the Product Owner can still run the four items later and the record would then be replaced by a new one on the same digest.

**Consequences, stated plainly.** (1) The statement names no browser and none can be claimed: `consistency` would refuse a `studio-browsers` claim for Chrome (items not all passed), and none exists. (2) **`Q-013` and `RB-004` stay `Open`**: hostile output is verified by test against the server's emulator and the page's link opener, **not in a browser**; whether to accept that, defer it or require the by-hand run is the Product Owner's decision (BR-5), recorded here as a decision to proceed, not as a verification. (3) `Q-007` has the partial Chrome evidence above; `Q-003` has no new evidence (not run). (4) AC-012's by-hand half, AC-014 (Chrome record with a result per item: yes; Safari: stated as not checked) and AC-015 (each check "not run": yes) are met in the form the Tasks allow; **SC-006's passing oracle (every item passed) is not met**, and the readiness report (slice 14) must say so.

**Hygiene.** Studio stopped (no lock, no process); the experiment's install and project remain in `~/rdd-experiment/` (outside the repository) for any later by-hand run; the clipboard held a sentinel word. No agent session was started and no transcript exists.

## Product Owner acceptance override of the outstanding verification (2026-12-15)

**Formal record.** The Product Owner issued a **final decision, as a mandatory execution direction**: every outstanding manual and real-agent verification requirement is **accepted by override for the internal v2 release**; all of them are accepted and non-blocking; no further manual testing is required before completing Story v2/012; the factual execution records are preserved and every outstanding requirement is treated as accepted for Story completion and internal release eligibility; this is **not** a public distribution release; the Product Owner **knowingly accepts the remaining verification risks**; the distinction between internal release acceptance and public distribution readiness is to be preserved; slice 14 is completed without further manual-verification approvals; the final report is presented and the work stops before Reconcile.

**How it is recorded.** As an acceptance, not a verification: the execution records are unchanged (Chrome 158.0.8127.108: BH-01, 03, 04, 07, 08, 09, 11 passed as reported; BH-02, 05, 06, 10 not checked; five real-agent checks not run; Safari not checked), and `tests/status/TEST-STATUS-by-hand.md` and the raw record say so. **Covered by the override:** the by-hand journey (BH items), Safari, the real-agent checks and the `Q-003` repeat, and the by-hand half of AC-012, AC-014 and AC-015, for Story completion and internal release eligibility. **Not covered, and not changed by it:** public distribution (`readiness-report.md` section 2); the status of any Issue or Release Blocker (only the Product Owner designates, withdraws or settles them: BR-5; `RB-003`, `RB-004` and `RB-005` and `Q-013` and `Q-023` stay as designated until the Product Owner acts, for example at Reconcile); finding F-6 (`Q-024`), which a Product Owner acceptance cannot waive for public distribution (spec §3); and the statement, which still claims no browser and no real agent.

## Slice 14: the consistency gate, the evidence bundle and the readiness report (autonomous completion under the override)

**State: complete (first attempt).** No test was rerun and no byte of the candidate changed.

- **14.1 Consistency gate and bundle.** `gate consistency` on the complete evidence (including the Chrome record added in slice 13): exit 0, "the statement is supported by the evidence bound to this artifact" (gate record 12; record 11 is the earlier run). `save-bundle` wrote the sanitized bundle to `evidence/9f44ccfdf7838771dfb90cb551aa624caa3321a574ea0fb5ad5b198de9e48b26/` (52 files, 336 KiB, JSON and text only; substitutions repository 11, home 22; no home path or user name remains, checked by a search; no tarball, transcript or binary). The raw copy stays outside the repository until Reconcile.
- **14.2 The readiness report** [`readiness-report.md`](./readiness-report.md): the two levels **separately**; for the local experiment, every automated criterion met on this digest and the by-hand and real-agent criteria stated as unmet and accepted by the override; for public distribution, **not ready and not claimed**, with `RB-003`, `RB-004` (`Q-013`), `RB-005` (`Q-024`, F-6) and every unverified or not-run item. Evidence pointers appended to `RB-003`, `RB-004` and `RB-005` (no status changed); the Issues named in the Conventions (`Q-003`, `Q-007`, `Q-008`, `Q-011`, `Q-012`, `Q-013`, `Q-014`, `Q-018`) carry their evidence pointers from slices 1 to 13. The classification and outcome of every FR-011 defect are in the report's section 4 (VC-11): **no product defect was found**.

**Verification of the slice:** VC-14 (consistency passes for the final digest; the bundle is written), VC-15 (the report is for the Product Owner's review at Reconcile), VC-11 complete. AC-016 and AC-018 are met.

**Story status.** All fourteen parent slices are complete. Implement is `Completed`; `/rdd-reconcile` is the next stage and is **not** started here.

## Product Owner request outside the slices: impact analysis of registering `v1` in `rdd init` (read-only, 2026-12-15)

Requested after slice 3: a narrowly scoped, **read-only** impact analysis of the proposal "automatically register `v1` during `rdd init` for a new empty project, reusing the existing version-registration logic; keep `/rdd-register-version` independent; keep Migration and Adopt behavior". Nothing was implemented, changed or run for it; only files were read and searched. **Not verified:** the file counts below are files that mention the relevant strings (an upper bound), not files proved to break; I did not read `DEVELOPMENT_METHODOLOGY.md` in full, only the version-registration, record-contract and migration passages.

**Facts found**
1. **There is no version-registration code to reuse.** `/rdd-register-version` is a Skill (a methodology 2.2.0 resource, 4,858 bytes) that an agent follows, with its rules in `DEVELOPMENT_METHODOLOGY.md` (Independent Version Registration; record contracts C6 and the registry table). No function in Core, the CLI or Studio creates a Version Control Hub or a registry; Studio only reads them (`apps/studio/src/page/world/objects/records.tsx`) and launches the Skill as a command (the New Version launchpad). Reuse would mean **new deterministic code** that writes what the Skill's initial case describes: a hub (`Status: In Development`, `Base Version: —`, `Created: <date>`, `Released: —`, an empty Stories table), empty `ISSUES.md` and `RELEASE-BLOCKERS.md` with their contracted table header, and an empty `stories/`.
2. **`rdd init` is manifest-driven and creates no user-owned knowledge.** It plans four directories and installs the `governing` and `template` resources (plus integration skills); no file name is in application code (FR-004); it never lists or reads `knowledge/ongoing/` (guard in `initialization-access.test.ts`), never detects `.git`, and the Fundamental product document states that it "creates nothing else: no version, Story, registry, test or Sandbox file". Its rerun-converges rule compares planned files byte for byte (`different-content` is a conflict).
3. **Methodology 2.2.0 already accepts the result.** Its structure rule set allows an `ongoing` member holding the hub, both registries and `stories/`; `ongoing/` empty is also valid today. The version's identity is pinned in `version-ledger.json`; resources are checksum-tracked by `validate` and `update`.
4. **The documented existing-project path registers a version itself:** `docs/preparing-an-existing-project.md` §6 ends with `rdd init`, `/rdd-register-version <your version name>`, `/rdd-migrate`. After a registered `v1` exists, the Skill requires an explicit Base Version for any further registration, so an unwanted automatic `v1` would change that path.

**Affected, by area**
- *Production code (new behavior; adopt, update, validate and Studio unchanged):* Core `initialization` (planning and applying new entries with exact bytes; the request/result types), a version-keyed data set holding the seed's text (precedent: `RECORD_CONTRACT_SETS`, `STRUCTURE_RULE_SETS`, not resources), an injected date source for `Created`, the CLI `init` command and its output (created-entries list, dry-run preview, any option).
- *Tests:* init suites in `apps/cli` and `packages/core` (exact entry lists `[.rdd, knowledge, fundamental, ongoing]` in `init.test.ts`, `init-scenarios.test.ts`, `initialization.test.ts`; the access guard that `knowledge/ongoing` is never listed; the fault and commit matrices, which run every mutating step twice and would grow), the installed-package checks (`tools/distribution`, which initializes a project with the installed `rdd` and compares Studio's first observed state), and the Studio tests that build projects through init. Files mentioning init or `knowledge/ongoing`: `apps/cli/test` 32, `apps/studio/test` 39, `packages/core/test` 19, `tools/distribution` 7, `tests/fixtures` 33 (most unaffected: they build their own projects or are inert historical storage).
- *Fixtures:* the historical `2.0.0` and `2.1.0` projects are authenticated storage and stay unchanged; new expected-output fixtures for init would be needed.
- *Documentation:* Fundamental `product/project-initialization.md` (the "creates nothing else" guarantee) and `technical/project-initialization.md` (access guard, seams, fault matrix), `studio.md` (the empty-project launchpad), the README init paragraph, `docs/preparing-an-existing-project.md` §6, CLI help.
- *Methodology 2.2.0 resources:* none **if** the seed is Core data. No resource states that `rdd init` creates no version.

**Is a new methodology version required?**
- **No, for a Core-seeded `v1`** that writes exactly what 2.2.0's contracts define: no resource, manifest entry, ledger identity or historical fixture changes. The Toolkit and methodology versions are independent.
- **Yes (2.3.0), and not recommended,** if the seed were distributed as methodology resources: templates are static (no date), are checksum-tracked (a user's first registry edit would show as a modified resource to `validate` and `update`), and the change would touch the ledger, the manifest, every skill's identity, the historical matrix and an update path 2.2.0 to 2.3.0.
- A new version would also be needed if the Skill's or methodology's own text had to change (for example, to describe init's pre-registration or to soften "destination already exists" for `v1`).

**Complexity (assessment, not an estimate in time).** Core-seeded: **medium**. The code is small (about three modules and an option), but it is a **product behavior change** (AGENTS.md section 5: needs a Story, not a Bug Fix) and the test and documentation churn is wide. Methodology-resource route: **high**. Guidance only (init prints the next step `/rdd-register-version Create v1`; Studio already offers its New Version launchpad): **low**, and leaves the manual step.

**Design decisions the Product Owner would have to make before a specification**
1. **What is a "new empty project"?** `rdd init` works on any directory, and the Toolkit must not detect Git, so `.git` cannot be ignored specially, and a directory that must be completely empty excludes anyone who ran `git init` first. A workable rule is "this run creates `knowledge/ongoing/` itself", but a prepared existing project (the document above) reaches that state too and would get an unwanted `v1`. **Recommendation:** the rule above plus an explicit opt-out (`--no-version`), and the preparation document passes it (or a name option such as `--version <name>`) so Migration keeps its flow.
2. **Name:** fixed `v1`, or a name option.
3. **The date in `Created`:** the rerun-converges rule compares exact bytes, so a rerun on another day after an interrupted init would conflict. The seed must be written create-if-absent (an existing file is never compared, replaced or reported as a conflict) or fix its date in the plan.
4. **Drift against the Skill:** the seed text duplicates what the methodology defines. A test must tie it to the record contracts (a freshly initialized project validates with no record warning) so a later methodology version cannot silently diverge.
5. **Scope and candidate:** this is not part of Story 012 (its scope forbids expanding Studio's functional scope, and a change to `rdd init` after the candidates of slices 11 and 12 would invalidate their candidate-bound evidence, BR-1). It would be a separate Story, specified before slice 11 or deferred to a later version.

**Not decided, not started:** no Story was registered, no file of the product changed, `Q-*` and `RB-*` records untouched.
