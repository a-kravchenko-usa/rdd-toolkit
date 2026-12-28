# 005-shared-presentation-package-and-appearance-export — Implementation log

Execution record of [03-tasks.md](./03-tasks.md). A fresh session reads this after the slice it is going to execute. Sections: [progress](#progress), [per-slice evidence](#per-slice-evidence), [failed attempts](#failed-attempts), [assertion change register](#assertion-change-register), [temporary states](#temporary-states). The inventory register is [verification/inventory-delta.md](./verification/inventory-delta.md).

## Progress

| Slice | State | Next action |
|---|---|---|
| 1. Baseline and source-state record | Complete, 2026-12-17 | None |
| 2. Browser-safe record reading and snapshot derivation | Complete, 2026-12-17 | None |
| 3. Browser-safe agent invocation and command composition | Complete, 2026-12-17 | None |
| 4. Presentation package and the appearance export | Complete, 2026-12-17 | None |
| 5. Browser test harness and the Studio layout baseline | Complete, 2026-12-17 | None |
| 6. Foundation moves into the package | Complete, 2026-12-17 | None |
| 7. Snapshot contract | Complete, 2026-12-17 | None |
| 8. Release tool: build, pack and safety of a presentation artifact | Complete, 2026-12-17 | None |
| 9. Provenance, manifest activation and the first compatibility record | Complete, 2026-12-17; checkpoint CP-A recorded | None |
| 10. Two-city composition moves to `./world` | Complete, 2026-12-17 | None |
| 11. `./world` consumer interface and contained mode | Complete, 2026-12-17 | None |
| 12. Frames and arrangement rules move to `./windows` | Complete, 2026-12-17; checkpoint CP-S2 recorded | None |
| 13. Board, letter and suggestions move to `./commands` | Complete, 2026-12-17 | None |
| 14. Markdown Preview moves to `./preview` | Complete, 2026-12-17 | None |
| 15. Read-only Source view moves to `./source` | Complete, 2026-12-17; checkpoint C recorded | None |
| 16. The way back's approved colors | Complete, 2026-12-17 | None |
| 17. Move and resize without dragging | Complete, 2026-12-25 ([evidence](#slice-17-completed-2026-12-25)); held from 2026-12-17 until then | None |
| 18. to 20. | **Not implemented.** Deferred by the Product Owner on 2026-12-25 and out of this Story's scope; Issue [`Q-092`](../../ISSUES.md) carries them | None in this Story |
| 21. Sandbox consumer case and the consumer journeys | Complete at the adjusted scope, 2026-12-17 | None |
| 22. Remaining browser scenarios | Complete at the adjusted scope, 2026-12-17 | None |
| 23. Contracts document, size budgets and distribution integrity | Complete at the adjusted scope, 2026-12-17; `studio.js` tolerance exceeded and accepted by the Product Owner | None |
| 24. Verified local presentation artifact and Studio comparison | Complete, 2026-12-17: 24.1 and 24.2 done; 24.3 done by the Product Owner's exploratory review of Studio (no scripted comparison; VoiceOver and a real device not performed) | None |

## Product Owner decision 2026-12-17: first-release priority

The Product Owner's decision, given with the resumption of Implement (verbatim in the invocation; summarized here): **the first product release is prioritized over additional accessibility functionality.** It binds Slices 21 to 24.

- **Kept as it is:** Slices 1 to 16, and the existing Slice 17 implementation (not rolled back, not optimized, no further accessibility coverage; to be verified only for not breaking Studio).
- **Not implemented:** Slices 18, 19 and 20. They stay open, unchecked, with their requirements, for the existing version-transition mechanism. No separate deferral process exists or is invented, and nothing unfinished is marked complete.
- **Bundle size:** the measured overrun of `studio.js` (F17-1) is **accepted by the Product Owner for this release**. No optimization and no architecture change to recover it. The actual measurements are recorded at Slices 23 and 24 ([sizes](./verification/sizes.md)) together with this exception.
- **SC-002:** its failure evidence (F17-2) is preserved. No further time on accessibility-specific failures unless one shows a regression of existing product functionality.
- **Scope of Slices 21 to 24:** adjusted to exclude unfinished accessibility functionality and the acceptance checks that depend on it ([scope adjustment](./03-tasks.md#scope-adjustment-of-2026-12-17)). Priorities: existing product stability, shared package correctness, distribution integrity, backward compatibility, provenance and Landing compatibility. No existing core regression test is weakened.
- **Authorized:** the final full regression run of up to 20 minutes. **Not authorized:** commit, tag, publication, ordered release, any change to Landing.

### Carried-forward work (for the version transition)

**Superseded on 2026-12-25:** Slice 17 is [complete](#slice-17-completed-2026-12-25), and the other rows are carried by Issue [`Q-092`](../../ISSUES.md). The table is kept as it was.

Open at the end of this Implement, by that decision. Every item is also unchecked in [03-tasks.md](./03-tasks.md); the requirement text stays in the specification.

| Open item | Requirements and checks it carries |
|---|---|
| Slice 17, 17.4: SC-002 as a passing browser test (F17-2); the slice's gate; the `studio.js` tolerance (F17-1) | FR-030, FR-045 (frame controls); AC-027; SC-002; BC-02's gate with the rest of the slice's verification |
| Slice 18: carousel option, the contained world's approved layout (`worldFit`, way-back offset) | FR-062 (container and carousel rows), FR-064, FR-066 (world part); AC-064; BC-03 |
| Slice 19: ambient pause, suspension while hidden, touch | FR-021, FR-062 (touch, hidden and pause rows), FR-063, FR-065; AC-019, AC-063, AC-065; BC-04, BC-10, BC-11; the pause, hidden and 320 px / 200 % parts of SC-004 |
| Slice 20: accessibility audit of the shared entries | FR-045, FR-046 (audit part), FR-061 (accessibility evidence), FR-062; AC-041, AC-042 (audit part), AC-061, AC-062; BC-06, BC-07; `verification/accessibility.md`; the dispositions of Studio's carousel SC 2.5.7 gap |
| Slice 24, 24.3: VoiceOver and a real touch device (the Product Owner's exploratory Studio review is done) | AC-061 (assistive-technology part) |
| The Sandbox S1 candidates for the unfinished slices (`candidate/CarouselControls.tsx`, `carousel.css`, `region.tsx`) | Retained in the case folder as the package-ready source for Slices 18 and 19 |

## Per-slice evidence

### Slice 1: Baseline and source-state record (2026-12-17)

Model: Sonnet Low allocated. No production code, test or configuration was changed.

#### 1.1 Source state

| Item | Value |
|---|---|
| **Baseline commit** | `5a4aeb0732108e4dd2272c1ebbeb2c462ab05516`, local, not pushed: "docs: prepare v3/005 for implementation (Story records and Sandbox S1)" |
| Its parent | `82b84f6b21fb238d4ffbc794dde23f2cd36f9ba6`, equal to `origin/main`; the revision of the start record R-T2 |
| Difference from R-T2 | Only this Story's records under `knowledge/ongoing/v2.1/` and the Sandbox S1 work under `apps/sandbox/`. Nothing under `apps/studio`, `apps/cli`, `packages`, `tools`, `public-documentation` or `presentation-releases` changed |
| R-T2's open figure | R-T2 recorded `studio.js` 1,575,838 and `studio.css` 46,640 from a `dist` "not proven to equal `HEAD`". The fresh build of the baseline commit gives the same two sizes (1.2) |
| Uncommitted paths at the start of the recorded runs | `tests/status/TEST-STATUS.md` only (from the pre-commit Sandbox run), which the reporter excludes from the working-tree state. The full run is recorded as `clean` |
| Machine | macOS 27.2.1, arm64 |
| Node.js, npm | 24.22.2, 11.19.1 |
| Dependencies | Installed tree as found; nothing installed. `package-lock.json` SHA-256 `52b554443ea66d90a10381d9ce83976394d241972ade42f928ea8301457a201c`. Page: React 19.3.1, Vite 8.4.1 |
| Cached Playwright browsers | `chromium-1243`, `chromium_headless_shell-1243`, `webkit-2359` (those plan §8.3 expects), `ffmpeg-1011`. Presence checked; no browser was launched |

#### 1.2 Studio build and product inventory

Built from `git archive 5a4aeb0` in a scratch directory with a copy of the installed `node_modules`, then again in a second directory at a different path. Both gave identical bytes, as did three repeated page builds in each.

| File in `apps/studio/dist/page/` | Bytes | SHA-256 |
|---|---:|---|
| `index.html` | 451 | `79e9833f4c966464ee90aece048c7ef343d00d810785baa5b1d0484fdee80347` |
| `assets/studio.js` | 1,575,838 | `8e8ee0a4e857fda91a2e63ffe859dc9760dd51580f0bbe76941c0dcc199858a8` |
| `assets/studio.css` | 46,640 | `23d08cec789cd43b5c76c33a74b8ae5b5e9f6770e394f142d18d52cabdc40e24` |

Durations: full `npm run build -- --force` 5.1 s and 5.0 s; page build alone (`vite build`, `NODE_ENV=production`) 0.27, 0.27, 0.27 s and 0.27, 0.27, 0.28 s.

**Starting product distribution inventory (TD-1):** [verification/baseline/inventory-start.json](./verification/baseline/inventory-start.json), a byte copy of `tools/distribution/contract/inventory.json` at the baseline commit.

- SHA-256 `99efc527df3f75dede7d94e3f4bab4d1640597469289f411617c798c4e840218`, 26,904 bytes, **209 file entries**.
- By location: package root 4, `bin` 1, `dist` 23, `docs` 1, `lib/agents` 8, `lib/core` 47, `lib/methodology` 29, `lib/schemas` 2, `lib/studio` 61, `lib/node-pty` 9, `lib/ws` 17, `lib/xterm-addon-serialize` 2, `lib/xterm-addon-unicode11` 3, `lib/xterm-headless` 2.
- Third party, from `contract/descriptor.json` (SHA-256 `af1c7cefcfe050bc8f0555a237674f0008d80d24da4a02157933a7c410056cb3`): 5 vendored components, 71 bundled packages.

##### Reproducing the baseline Studio for the Slice 24 comparison

From the repository root. Nothing is installed and no branch or worktree is made; everything is in a new temporary directory. The same steps (archive, copied modules, forced build, `init`, `studio --no-open`) were run on 2026-12-17: the served `studio.js` had the digest above.

```bash
BASE=$(mktemp -d)/studio-before
mkdir -p "$BASE" && git archive 5a4aeb0732108e4dd2272c1ebbeb2c462ab05516 | tar -x -C "$BASE"
for d in node_modules $(ls -d apps/*/node_modules packages/*/node_modules tests/*/node_modules tools/*/node_modules public-documentation/node_modules 2>/dev/null); do
  [ -d "$BASE/$(dirname "$d")" ] && cp -Rc "$d" "$BASE/$d"
done
(cd "$BASE" && npm run build -- --force)
shasum -a 256 "$BASE/apps/studio/dist/page/assets/studio.js"   # 8e8ee0a4e857…58a8
```

Then a synthetic project, and Studio from that build (stop it with Ctrl-C):

```bash
PROJECT=$(mktemp -d)/compare-project && mkdir -p "$PROJECT"
node "$BASE/apps/cli/bin/rdd.js" --cwd "$PROJECT" init --agent claude-code
mkdir -p "$PROJECT/knowledge/fundamental/product"
printf '# Product overview\n\nA synthetic document.\n' > "$PROJECT/knowledge/fundamental/product/overview.md"
node "$BASE/apps/cli/bin/rdd.js" --cwd "$PROJECT" studio
```

For "after", run the same project with the working tree's build: `node apps/cli/bin/rdd.js --cwd "$PROJECT" studio`. Only one Studio can run per project, so stop one before starting the other. Studio follows the clock, so compare the two at about the same time of day.

The copied `node_modules` is the installed tree of that day. Later slices add development dependencies but pin the same page libraries; if the digest check fails, run `npm ci` inside `$BASE` instead of the copy.

#### 1.3 Golden values from the unmodified code

Captured by running the baseline commit's own modules through Vite's module runner. Two runs gave identical bytes.

- [verification/baseline/golden-environment.json](./verification/baseline/golden-environment.json): 2,751 instants of 2026 in each of `UTC` and `America/Chicago` (every 211 minutes, plus every 3 hours for four days either side of each season boundary). Per instant: season from, to and progress (`seasonAt`), `daylightAt`, twilight (`skyAt`), theme, hour, sunrise and sunset. All four seasons, both themes, about 355 crossfading instants per zone. Values are unrounded.
- [verification/baseline/golden-palette.json](./verification/baseline/golden-palette.json): the light and dark palettes, both chrome sets with their document, cloud and terminal tokens and shadow strings, the eight theme-by-season palettes (sky, trees and accents included), the status declarations of `studio.css` in source order, and the twilight wash (four stops with colors and opacities, the rect factor and the veil) read from `celestial.tsx`.

Slice 4 compares against these. They are not to be regenerated from changed code.

#### 1.4 Baseline verification

Authorized by the Product Owner for this run only, with an allowance of 20 minutes. Commit `5a4aeb0`, working tree `clean`, 2026-12-17 09:21:46 to 09:34:08 (-06:00).

| Gate | Outcome | Duration |
|---|---|---:|
| `npm run typecheck` | exit 0 | under 1 s (Turborepo cache) |
| `npm run lint` | exit 0 | under 1 s (Turborepo cache) |
| `npm test` (full) | 5,737 executed: **5,736 passed, 1 failed**, 7 skipped; exit 1 | 741 s (12 min 21 s) |
| Rerun of the failed test's file, `npm test -- --workspace tools/distribution -- session-matcher` | **2 of 2 passed**; exit 0 | 3.7 s |

Per workspace, full run:

| Workspace | Files | Tests | Vitest duration |
|---|---:|---|---:|
| `apps/cli` | 52 | 809 passed | 319 s |
| `apps/sandbox` | 9 | 95 passed | 0.3 s |
| `apps/studio` | 129 | 1,796 passed | 47 s |
| `packages/agents` | 9 | 288 passed | 9 s |
| `packages/core` | 46 | 1,171 passed | 26 s |
| `packages/methodology` | 7 | 244 passed | 0.1 s |
| `packages/schemas` | 3 | 27 passed | 0.1 s |
| `public-documentation` (Documentation validator) | 9 | 116 passed | 0.8 s |
| `tests/reporter` | 4 | 41 passed | 12 s |
| `tools/distribution` | 39 | 663 passed, **1 failed** | 284 s |
| `tools/methodology` | 14 | 286 passed, 7 skipped | 13 s |
| `tools/migration-fixtures` | 4 | 52 passed | 0.3 s |
| `tools/presentation` | 8 | 148 passed | 28 s |

Before the preparatory commit, the applicable Onion also ran: typecheck, lint and `npm test -- --workspace apps/sandbox` (95 of 95, at `82b84f6` with the uncommitted preparation).

**The failure, classified.** `tools/distribution` `test/session-matcher.test.ts` > "finds the controlled leftover by its ASCII fragment…", line 32: `expected true to be false`.

- **Cause, established.** The full suite was launched through a Python wrapper that enforced the 20-minute cap. Python's C-locale coercion sets `LC_CTYPE=C.UTF-8` for its child processes. Under a UTF-8 locale `ps` prints non-ASCII bytes literally, and this test asserts that `ps` escapes them. Shown directly with `ps` alone, with and without that variable.
- **Evidence of a sound baseline.** The same file passed at the first rerun, in the ordinary shell environment (no locale variables set), same commit, clean tree, no change of any kind.
- **Classification.** A reproducible environment-dependent failure, not a flaky test (reclassified at the Product Owner's baseline closure review). Recorded as such in `tests/status/FLAKY.md`, outside its table of flaky tests; full evidence in [session-matcher-locale-failure.md](./verification/baseline/session-matcher-locale-failure.md).
- **Disposition.** Not a defect of the baseline code; no test or production code was changed. That the test depends on the caller's locale is a latent weakness of the test, outside this Story's scope.
- **For later slices:** run `npm test` without a locale-setting wrapper (no `LC_ALL` or `LC_CTYPE` of a UTF-8 locale), or this test fails for the same reason.

#### 1.4, baseline closure: the fully passing gate

At its review of the first run, the Product Owner required a fully passing baseline gate before Slice 2 and authorized one additional full run of up to 20 minutes, in the normal execution environment and without the Python wrapper. The first run above is kept as it was.

| Item | Value |
|---|---|
| Commit | `5a4aeb0732108e4dd2272c1ebbeb2c462ab05516` |
| Working tree, as recorded | `dirty:59ac9c1d076f`: uncommitted files were this Story's records and evidence, plus `tests/status/`. No source, test, configuration or lockfile differed from the commit, and nothing outside `tests/status/` changed during the run |
| Launched as | `npm test` directly from a shell script; no Python in its ancestry; a shell watchdog enforced the 20-minute cap and did not fire |
| Environment | macOS 27.2.1 arm64, Node.js 24.22.2, npm 11.19.1; `LANG`, `LC_ALL`, `LC_CTYPE` unset (effective `LC_CTYPE="C"`); load average 3.74 at the start |
| `npm run typecheck`, `npm run lint` | exit 0 and exit 0, under 1 s each |
| `npm test` | 2026-12-17 09:39:03 to 09:51:20 (-06:00), **737 s (12 min 17 s), exit 0** |
| Result | **5,737 executed, 5,737 passed, 0 failed**; 7 skipped (`tools/methodology`, as in the first run) |

All 13 workspaces passed: `apps/cli` 809, `apps/sandbox` 95, `apps/studio` 1,796, `packages/agents` 288, `packages/core` 1,171, `packages/methodology` 244, `packages/schemas` 27, `public-documentation` 116, `tests/reporter` 41, `tools/distribution` 664, `tools/methodology` 286, `tools/migration-fixtures` 52, `tools/presentation` 148. `session-matcher.test.ts` passed within this full run.

#### Completion

The log holds 1.1 to 1.4, and the baseline gate passes in full. Slice 1 is complete.

Limitations: the 7 skipped tests of `tools/methodology` were not executed. Browser builds were checked for presence only; Slice 5 is the first to launch them.

### Slice 2: Browser-safe record reading and snapshot derivation (2026-12-17)

Model: Opus, high effort, as allocated. Authorized by the Product Owner for Slice 2 only, against the baseline closure run (5,737 passed, 0 failed, 7 skipped, 12 min 17 s, exit 0).

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 2.1 Methodology and schemas pure subpath | `@rdd-toolkit/methodology` `./records` (`src/records/index.ts`): contract sets, selection, path rules, resource kinds. `RESOURCE_KINDS` moved to the pure `src/resource-kinds.ts`; `manifest.ts` re-exports it. The `"."` barrel exports the record names through `records/index.js`. Schemas: no source change (see decision D2-2) | `packages/methodology/{package.json, src/index.ts, src/manifest.ts, src/resource-kinds.ts, src/records/index.ts}` |
| 2.2 Core read port split and `./browser` | `records/read.ts` is `records/project.ts` minus the filesystem binding, a pure move (a diff of the old file with the port type renamed shows only the removed binding and an added comment). `project.ts` keeps `readProjectRecords` and re-exports the reading, so its importers are unchanged. Narrowed port types `ProjectReadPort` and `ProjectExaminationPort` (type-only, in `project-file-system.ts`); the parameter types of `createListings`, `examineEntry`, `readManifestFile`, `examineProjectManifest`, `examineArea`, `reexamineDirectory` and the reader's functions were narrowed to them, which widens what they accept and changes no behavior. `src/browser.ts` and the `./browser` export | `packages/core/{package.json, src/browser.ts, src/index.ts, src/records/{read,project}.ts, src/initialization/{project-file-system,entry-examination,manifest-examination}.ts, src/validation/manifest.ts, src/observation/walk.ts}` |
| 2.3 Records message into Core | `snapshot/message.ts`: `messageOf` with `termOf`, `dateOf`, `registryOf`, `storyOf`, `newerThan` and the message types, moved from `server/records.ts`; `toWire`, `areaToWire`, `AreaState` and the wire types moved from `server/observation/{model,types}.ts`. Studio's modules import them from `@rdd-toolkit/core` and re-export them, so that Studio's importers and tests are unchanged | `packages/core/src/snapshot/message.ts`; `apps/studio/src/server/{records.ts, observation/model.ts, observation/types.ts}` |
| 2.4 In-memory port and `deriveSnapshot` | `snapshot/memory-port.ts` (`createMemoryProjectPort`, `ProjectFilesError`) and `snapshot/derive.ts` (`deriveSnapshot`, `deriveSnapshotFrom`, `Snapshot`) | `packages/core/src/snapshot/{memory-port,derive}.ts` |
| 2.5 Inventory | Seven entries, one delta row each: [verification/inventory-delta.md](./verification/inventory-delta.md) | `tools/distribution/contract/inventory.json` |

New tests: `packages/core/test/browser-entry.test.ts`, `packages/core/test/snapshot-derive.test.ts`, `packages/core/test/support/runtime-closure.ts`, `packages/methodology/test/records-entry.test.ts`.

#### Decisions and deviations

- **D2-1 `methodologyLocation` stays in the methodology package (deviation from plan-contracts §7.1 and plan §3.1).** The plan moves it to Core as "its only consumer", keeping the export "only if another importer is found". Other importers exist: `tools/methodology` (`run.ts` and four tests), `tools/distribution` (`test/support/checkout.ts`, `matrix.test.ts`) and the methodology package's own test. The move is also not needed: `./records` never reaches `location.ts`, and the guard shows it. Moving it would change how the location is derived (from Core's module URL instead of the methodology package's) and would relocate an inventory entry, which TD-1 permits only where the extraction strictly requires it. Nothing moved; `location.ts`, `checksum.ts` and the `"."` barrel are unchanged in content and names.
- **D2-2 Specifiers: shipped modules keep `"."`; the browser closure is defined under one resolution.** The distribution refuses a subpath specifier in shipped code (`tools/distribution/src/rewrite.ts`), and Core's browser modules are shipped (reachable from `index.ts`). So they import `@rdd-toolkit/methodology` and `@rdd-toolkit/schemas` as before, and their browser-safe closure is defined with `@rdd-toolkit/methodology` resolved to `./records` (the schemas paragraph of plan-contracts §7.2 applied to Core too). The guard checks the closure under that resolution and that every name Core and the schemas use from the methodology is exported by `./records`. The table lives in the guard for now; **Slice 4 owns the package build's specifier map** and should make the guard read that one table, so that there is a single map.
- **D2-3 `deriveSnapshot` is asynchronous (`Promise<Snapshot>`; plan-contracts §4 writes `Snapshot`).** Core's reader and walker are asynchronous over their port; a synchronous derivation would need a second implementation, which FR-010 and D-6 forbid. Recorded for the contract text of Slice 7; **reported to the Product Owner.**
- **D2-4 `methodology.development` without records.** `development` is the records message's own fact when records are `read`; otherwise `false`, because no declared version exists to be newer than the bundled one. `declared` is the version whose contracts produced the reading, or `null`. To be confirmed by the `S3` rules of Slice 7.
- **D2-5 Empty folders are not expressible as path and byte pairs.** Plan-contracts §4 lists links, other types, unreadable directories and hidden names; an empty folder is a fifth case (a disk tree with an empty folder derives one more entry than its pairs). The fixtures put a file in every folder. For the contract text of Slice 7.
- **D2-6 The snapshot's tree drops the modification indicator** (plan-contracts §4: "indicator dropped") through `areaToView`, which shares the one node conversion with `toWire` (`toWire`'s output is unchanged: existing `observation-model` tests).
- **D2-7 Re-exports instead of test edits.** Studio's `server/records.ts` and `server/observation/model.ts` re-export what moved, and `core/src/records/project.ts` re-exports the reading, so no existing test file changed for the moves.
- **Not done here, by the slice's scope:** `shared/targets.ts` and `shared/languages.ts` (Slice 4); the presentation package's compile (Slice 4); Studio-equality of the snapshot (Slice 7).

#### Verification gate

Commit `5a4aeb0` with this slice's uncommitted changes; ordinary shell, no Python wrapper, `LANG`, `LC_ALL` and `LC_CTYPE` unset; load average 3.86 at the start. Estimated 7–9 min, under R-6's limit. No other test process was running.

| Run | Command | Outcome | Duration |
|---|---|---|---:|
| Gate, attempt 1 | `npm test -- --workspace packages/methodology --workspace packages/schemas --workspace packages/core --workspace apps/studio --workspace tools/distribution` (10:14:55 to 10:20:53, -06:00) | 3,943 executed: **3,942 passed, 1 failed**, 0 skipped; exit 1 | 358 s |
| Failing check rerun (R-5, once) | `npm test -- --workspace packages/core` (10:21:31) | **1,209 of 1,209 passed**; exit 0 | 26 s |
| Documentation validator | `npm test -- --workspace public-documentation` | 116 of 116 passed; exit 0 | 1 s |
| Typecheck | `npm run typecheck` | exit 0 (21 tasks) | 4 s |
| Lint | `npm run lint` | exit 0 (13 tasks) | 1 s |

Per workspace, final results:

| Workspace | Tests | Baseline (Slice 1) | Difference |
|---|---|---|---|
| `packages/methodology` | 247 passed (8 files) | 244 | +3, `records-entry.test.ts` |
| `packages/schemas` | 27 passed | 27 | none |
| `packages/core` | 1,209 passed (48 files), rerun | 1,171 | +38: `browser-entry.test.ts` 11, `snapshot-derive.test.ts` 27 |
| `apps/studio` | 1,796 passed (129 files) | 1,796 | none; no Studio test file changed |
| `tools/distribution` | 664 passed (39 files), 285 s | 664 | none in number; three count assertions updated (register) |

The changed Core test file (`boundary.test.ts`) belongs to Core only, and nothing else changed between the two runs, so the other four workspaces' results of attempt 1 stand.

**The failure, classified.** `packages/core` `test/boundary.test.ts` > "record reader sources" > "import no filesystem module … only project.ts adds the project port and the manifest reading": `src/records/read.ts imports ../initialization/entry-examination.js`. Not a product defect: an existing guard that names `records/project.ts` as the one record-reader file allowed the port and manifest imports, while the approved split moved those imports, unchanged, into `records/read.ts`. Fixed under R-2 by re-pointing the guard to the reader's two files, with the pure modules held to the same rule, and extended to `read.js` (register). Passed at the one rerun.

**New evidence:**

- **Purity guards** (`browser-entry.test.ts`): the runtime closures of `@rdd-toolkit/methodology/records` (5 modules), `@rdd-toolkit/schemas` and `@rdd-toolkit/core/browser` reach no `node:` module, package or dynamic import, with `@rdd-toolkit/methodology` resolved to `./records`. The Node-only modules (`project-file-system`, `records/project`, `observation/index`, `methodology.ts`, `location.ts`, `checksum.ts`) are outside the closure; the shared reader, manifest gate, walker, message, port and derivation are inside it. Every name used from the methodology is exported by `./records`. The closure is computed from what a build keeps (TypeScript with `verbatimModuleSyntax`).
- **Planted samples:** a `node:fs` import two modules away, a package import and a dynamic import are found; `import type` from `node:fs` is ignored, while `import { type X }` from `node:fs/promises` is found, as a build keeps it.
- **Memory port against disk** (`snapshot-derive.test.ts`), for each accepted fixture: `deriveSnapshot` over the bytes equals `deriveSnapshotFrom` over the filesystem port on the same tree; the full `ProjectRecords` of both ports are equal value for value; and reversed input order gives the same snapshot.
- **Fixtures, accepted:** a complete version with a Story and Story 000 (Story 000 dropped, as in Studio); `development` for a declared version newer than the bundled one; unreadable (bytes that are not UTF-8); a byte-order mark (reads as without it); ambiguous (a repeated registry identifier: `{ open: 0, unknownRows: "ambiguous" }`); invalid (a state term outside the contract); missing registries; a contract-less version (`9.9.9`: `unsupported`, `declared: null`); no manifest; an invalid manifest; no knowledge folder (`absent`); a file in its place (`not-directory`).
- **Fixtures, refused** (`ProjectFilesError`): an absolute path, a trailing, doubled, `.` or `..` segment, an empty path, NUL, a lone surrogate, the same path twice, a file under a file, a folder given as a file, missing bytes. Names are kept exactly (letter case, spaces, non-ASCII), and the given bytes are copied.
- **Port answers** for the same tree on both ports: `inspect` of a file, an absence and a folder; `listNames` of a folder, a file and an absence (error codes compared); `readPrefix` of a file and a folder; `inspect` below a file; `examineDirectory` statuses.
- **"Studio's server produces the same records messages":** `messageOf` moved without change, and Studio's records suites (`records`, `records-delivery`, `records-measurement` and the others among 1,796) passed without any test file changed.
- **Studio's page:** the build of this run gives the Slice 1 digests exactly: `index.html` `79e9833f…0347`, `studio.js` `8e8ee0a4…58a8` (1,575,838 bytes), `studio.css` `23d08cec…0e24` (46,640 bytes).
- **Distribution:** 216 entries, runtime closure 156 modules, 4 type-only omissions, assembly from current sources verified (`assembly.test.ts`); `descriptor.json` unchanged, so no third-party, vendored or bundled entry was added.

#### Product obligations and records

- **PM-1:** no file declared in `public-documentation/sources.json` was moved or changed by this slice (`packages/schemas/src/project.ts`, the one declared file in the affected packages, is unchanged).
- **For Reconcile, not changed here:** `technical/distribution.md` (209 entries and the component sizes), `technical/workspace-architecture.md` (package exports: `./records`, `./browser`, the new Core exports) and, as applicable, `technical/project-observation.md`.
- **Not run in this slice:** `apps/cli`'s suite, which is not in Slice 2's gate (Core changes here are moves and type narrowing, with Core's own suites unchanged); it runs in Slice 3's gate. No browser, no manual check and no `SC-*` scenario (Test Pyramid Gate). No Show-Runner: none is configured, and the slice is not user-facing.

#### Completion

All five code checkpoints, the gate and its evidence are recorded. Slice 2 is complete.

### Execution batch: Slices 3, 4 and 5 (2026-12-17)

The Product Owner accepted Slice 2 as complete and authorized Slices 3, 4 and 5 as one autonomous sequential batch, each with its own gate, stopping before Slice 6. Combined verification of about 22–26 minutes approved; an individual run expected to exceed 10 minutes still needs explicit authorization.

- **Sequence check.** The declared dependencies permit 3 → 4 → 5 (3 needs 1; 4 needs 2 and 3; 5 needs 4). No mandatory checkpoint lies inside the batch: the next ones are CP-A after Slice 9 and CP-S2 after Slice 12.
- **Model.** The batch ran on Sonnet 5.5; Slices 3, 4 and 5 are allocated to Sonnet High.

**Product Owner decisions on Slice 2, given with the authorization:**

| Decision | Recorded in |
|---|---|
| D2-1 approved: `methodologyLocation` stays in the methodology package, outside the browser-safe closure | [plan-contracts §7.1](./plan-contracts.md#71-rdd-toolkitmethodology--records) |
| D2-2: browser package mappings consolidated into one authoritative table in Slice 4 | Slice 4 evidence below |
| D2-3 accepted: `deriveSnapshot` is asynchronous; no synchronous duplicate | [plan-contracts §4](./plan-contracts.md#4-contract-snapshot-1) |
| D2-4: `methodology.development` without records must keep unknown distinguishable from a confirmed `false`; clarified before Slice 7 | [plan-contracts §4](./plan-contracts.md#4-contract-snapshot-1): `boolean | null`. Code and `S3` rules follow in Slice 7 ([temporary states](#temporary-states)) |
| D2-5: file pairs cannot represent empty directories | [plan-contracts §4](./plan-contracts.md#4-contract-snapshot-1) |
| Fundamental Knowledge updates stay with Reconcile | No Fundamental file is changed by this batch |

### Slice 3: Browser-safe agent invocation and command composition (2026-12-17)

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 3.1 Pure invocation members | Both adapters split by moving their declarations verbatim into `claude-code-invocation.ts` and `codex-invocation.ts`; the types and `describeInvocation`/`describeSessionInvocation` into `invocation.ts`, over an executable given as data. The adapters take `invocation` from their descriptor (the same object). `AGENT_DESCRIPTORS` in `descriptors.ts`. Export `./invocation` | `packages/agents/{package.json, src/{invocation,claude-code-invocation,codex-invocation,descriptors,claude-code,codex,contract,index}.ts}` |
| 3.2 `compose` and `offeredAgent` | `composeCommand` and `offeredAgent` in `compose.ts`; `server/commands.ts` calls them and keeps the Skill file check and the dispatch. Whether a Skill is installed is the caller's input: a command without a location is `not-installed` | `packages/agents/src/compose.ts`, `apps/studio/src/server/commands.ts` |
| 3.3 Closure guard and inventory | `packages/agents/test/invocation-entry.test.ts` (31 tests). Five inventory entries, each with its delta row | `tools/distribution/contract/inventory.json` |

#### Decisions

- **D3-1 `command-contract.ts` moves in Slice 4, not here.** The slice moves it only if the page's imports of it are type-only; `composer.ts`, `protocol.ts` and `controller.ts` import values.
- **D3-2 The entry module is `src/invocation.ts` itself**, so the subpath adds no sixth shipped file. Its runtime closure is exactly the five new modules and nothing else.
- **D3-3 The dispatch path is unchanged.** Only the server's two private copies named by plan-contracts §7.3 (`preview` and `#offered`) were replaced.

#### Verification gate

Commit `5a4aeb0` with the uncommitted work of Slices 2 and 3; ordinary shell, `LANG`, `LC_ALL` and `LC_CTYPE` unset; load average 1.66 at the start. **Re-estimated before the run at about 11 min**, above the Tasks estimate of 8–10 and above R-6's limit, from the recorded durations (CLI 5 min 19 s, distribution 4 min 44 s, Studio 47 s, agents 9 s). The run was therefore not started until the **Product Owner authorized it as one run of about 11 min with a 15-minute cap**.

| Run | Command | Outcome | Duration |
|---|---|---|---:|
| Gate, attempt 1 | `npm test -- --workspace packages/agents --workspace apps/studio --workspace apps/cli --workspace tools/distribution` (10:46:41 to 10:57:41, -06:00) | **3,588 of 3,588 passed**, 0 failed, 0 skipped; exit 0 | 660 s |
| Documentation validator | `npm test -- --workspace public-documentation` | 116 of 116 passed; exit 0 | 1 s |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | exit 0, exit 0 | 1 s, 1 s |

Per workspace: `packages/agents` 319 (288 at baseline, +31 new), `apps/studio` 1,796, `apps/cli` 809, `tools/distribution` 664. No existing adapter, composition, command or dispatch test was changed.

**New evidence:**

- **Equivalence with the unmodified server.** Before any edit, the built `CommandService` was asked for its `commands` message and for 1,404 previews: three agent ids (one unknown) × nine commands × thirteen texts, in four projects (both integrations; a path with `)`; a path with a backslash; an uninitialized folder), 468 composed and 936 refused. The same script against the finished code gave **byte-identical output** (SHA-256 `badaea7e80708cd25bead8770aae82d036cc5697a22754446f7cfb2cc7f2572f` both times). This covers command text, choices, notices, limitations and refusals for both agents. The script was a scratch tool and is not a committed test.
- **Closure guard** (AC-036, entry part): no `node:` module, package, workspace or dynamic import; no detection, launch, session, contribution or file access; planted samples are found.
- **One implementation:** each shipped adapter's `invocation` is identical (`toBe`) to its descriptor's; the server source holds no private copy.
- **CLI compatibility:** the CLI's 809 tests, agent and Codex scenarios included, passed unmodified.
- **Studio's page:** byte-identical to the Slice 1 baseline (`index.html` `79e9833f…0347`, `studio.js` `8e8ee0a4…58a8`, `studio.css` `23d08cec…0e24`).
- **Distribution:** 221 entries, runtime closure 161 modules; no third-party or descriptor change.

#### Product obligations and records

- **PM-1:** no declared file was moved. `packages/agents/src/claude-code.ts` is a declared source of six pages and is now smaller, so Reconcile will see drift on it; the invocation facts it used to hold (models, efforts, the command syntax) are in `claude-code-invocation.ts`, which Reconcile's `verify-page` should cite. No digest was refreshed.
- **For Reconcile, not changed here:** `product/agent-integrations.md` and `technical/studio.md` as applicable, `technical/workspace-architecture.md` (the `./invocation` export), `technical/distribution.md` (221 entries).
- **Not run:** no browser, manual or `SC-*` check (not in this slice). No Show-Runner is configured. No Issue registered.

#### Completion

All three code checkpoints, the gate and its evidence are recorded. Slice 3 is complete.

### Slice 4: Presentation package and the appearance export (2026-12-17)

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 4.1 Workspace, build, guards | New workspace `@rdd-toolkit/presentation`, private, a development dependency of Studio and the Sandbox. `scripts/build.mjs` compiles the entries and the browser-safe modules of Core, methodology, schemas and agents into `dist/`, rewriting workspace specifiers from the one table `scripts/browser-specifiers.json`. `CONTRACTS.md` draft. Source and built-output guards with planted samples. A guard that no presentation path is in the product inventory | `packages/presentation/**`, `tools/distribution/test/inventory.test.ts` |
| 4.2 `environmentAt` and `referenceValues` | The rules moved into `environmentAt`. Studio's `season.ts` and `sky.ts` answer from it, and `App.tsx` and `WorldLayout.tsx` take light or dark from `environmentAt(now).ui`. 156 reference values, generated by `scripts/generate-reference-values.mjs` | `packages/presentation/src/appearance/*`, `apps/studio/src/page/{App.tsx, WorldLayout.tsx, world/look/{season,sky}.ts}` |
| 4.3 `basePalette` and `base-palette.css` | 102 keys. Studio's skin, chrome tokens, season palettes and twilight wash read them; `studio.css` keeps its literal status variables, held equal by a test. The stylesheet is written by the build from the compiled object. [Coverage record](./verification/palette-coverage.md) | `apps/studio/src/page/world/look/{celestial.tsx, pastel/palette.ts}` |
| 4.4 Shared modules | `targets.ts` and `languages.ts` moved to Core `src/shared/`, content unchanged; `command-contract.ts` moved to the agents package, unchanged but for one type-only import. Server re-pointed to the `"."` barrels, page to `./internal/shared`. Three relocations in the [inventory delta](./verification/inventory-delta.md) | `packages/core/src/{shared/*, browser.ts, index.ts}`, `packages/agents/src/{command-contract.ts, invocation.ts, index.ts}`, Studio server, page and test specifiers |

#### Decisions

- **D4-1 One mapping table** (the Product Owner's decision on D2-2). `packages/presentation/scripts/browser-specifiers.json` is read by the package build and by Core's purity guard. There is no second map.
- **D4-2 One type-only export added to `@rdd-toolkit/methodology/records`:** `MethodologyLocation`, which Core's declarations name. It is erased at runtime: the entry's runtime closure is unchanged, and `location.js` is neither compiled into the package nor reachable from the entry (guarded), so D2-1 stands.
- **D4-3 `environmentAt` has an optional second parameter and one more field in `sun`, both outside the contract.** Studio's `skyAt` draws any hour in any length of day, so without the parameter the daylight and twilight curves would need a second implementation. `sun.angle` is the sun's place on its loop, which `skyAt` needs for the two bodies' positions. `CONTRACTS.md` excludes both from the guarantee. `referenceValues` carries contract fields only.
- **D4-4 Commands reach the server's other modules through `server/commands.ts`.** `commands-protocol.ts` and `conversations.ts` import the moved command contract from it, so that the existing guard "the Agents package is imported in `server/commands.ts` alone" holds unchanged.
- **D4-5 `studio.css` status variables stay literal**, with the equality test plan-contracts §3 allows. Studio's stylesheet is byte-identical to the baseline.

#### Verification gate

Commit `5a4aeb0` with the uncommitted work of Slices 2–4; ordinary shell, `LANG`, `LC_ALL` and `LC_CTYPE` unset; load average 3.39 at the start. Re-estimated at about 6.5 min from recorded durations, under R-6's limit.

| Run | Command | Outcome | Duration |
|---|---|---|---:|
| Gate, attempt 1 | `npm test -- --workspace packages/presentation --workspace packages/core --workspace packages/agents --workspace apps/studio --workspace apps/sandbox --workspace tools/distribution` (11:06:18 to 11:12:25, -06:00) | **4,155 of 4,155 passed**, 0 failed, 0 skipped; exit 0 | 367 s |
| Documentation validator | `npm test -- --workspace public-documentation` | 116 of 116 passed; exit 0 | 2 s |
| Additional: repository guards that scan `packages/*` | `npm test -- --workspace tools/methodology` | 286 passed, 7 skipped as at baseline; exit 0 | 12 s |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | exit 0, exit 0 | 3 s, 1 s |

Per workspace: `packages/presentation` 56 (new), `packages/core` 1,209, `packages/agents` 319, `apps/studio` 1,811 (+15, `test/page/appearance.test.ts`), `apps/sandbox` 95, `tools/distribution` 665 (+1, the presentation-path guard). Before the gate, lint failed once on undeclared Node globals in the two new build scripts and was fixed; no test failed at any point.

**New evidence:**

- **Golden equality, environment.** `environmentAt` equals the values captured from the unmodified code in Slice 1, exactly and unrounded (`Object.is`), at all 2,751 instants in each of `UTC` and `America/Chicago`: season from, to and progress, daylight, twilight, theme, hour, sunrise, sunset. Studio's own `seasonAt`, `daylightAt`, `skyAt`, `hourOf` and `daylightWindow` pass the same comparison. The golden files are byte copies of Slice 1's, in `packages/presentation/test/fixtures/golden/`; nothing was regenerated.
- **Golden equality, colors.** Both palettes, both chrome sets and all eight theme-by-season palettes equal the captured values to the character, shadow strings included. The twilight wash renders the captured stops, colors and opacities. The nine status declarations of `studio.css` equal the base palette.
- **Self-containment:** the compiled function runs through `new Function` from its own source text and answers as the module does. `toString()` is **1,266 bytes** against the limit of 2,048.
- **Sizes:** `./appearance` is 42,619 bytes minified, 3,470 gzip; `environmentAt` alone 705 gzip ([sizes](./verification/sizes.md)).
- **Palette coverage:** of the 38 values of Landing's approved UI mapping, 35 map to Studio's values and the 3 known departures are recorded as gaps; all 16 environment values and the wash map. Landing was read at `6bab007` and not changed.
- **Browser purity and isolation:** every built module, the compiled-in ones included, imports only files inside `dist/`; no `node:` module, package or workspace specifier in code or declarations; no network, storage or evaluation construct. `./appearance` reaches its own four modules only.
- **Studio's page:** `index.html` `79e9833f…0347` and `studio.css` `23d08cec…0e24` are byte-identical to Slice 1. `studio.js` changed as expected to `8f650efe…14a7`, 1,581,559 bytes, **+5,721 (+0.36 %)** against a tolerance of +2 %.
- **Distribution:** 221 entries (core 54, agents 14, studio 58), runtime closure unchanged at 161; `descriptor.json` unchanged.
- **Installation:** `npm install --offline` only. The lockfile's package set changed by the workspace and its link; nothing was downloaded and no third-party version changed.

#### Product obligations and records

- **PM-1:** no file declared in `public-documentation/sources.json` was moved. Changed declared sources, if any, show as drift at Reconcile; no digest was refreshed and the validator passes.
- **For Reconcile, not changed here:** `technical/visual-world.md` (where the rules and palette live), `technical/workspace-architecture.md`, `technical/build-and-tooling.md` (the new workspace and its build), `technical/distribution.md` (relocations), `technical/studio.md`, `testing/test-infrastructure.md`.
- **Not run:** no browser or manual check in this slice. No Show-Runner is configured. No Issue registered.

#### Completion

All four code checkpoints, the gate and its evidence are recorded. Slice 4 is complete.

### Slice 5: Browser test harness and the Studio layout baseline (2026-12-17)

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 5.1 Workspace, dependency, smoke | New private workspace `@rdd-toolkit/browser-tests`, listed in the root workspaces and discovered by `npm test`. `playwright-core` 1.63.0 exact. Both engines launch from the cached builds: Chromium 153.0.8010.12 (revision 1243) and WebKit 26.6 (revision 2359) | `package.json`, `package-lock.json`, `tests/browser/{package.json, tsconfig.json, vitest.config.ts, test/harness.test.ts}` |
| 5.2 Launcher and fixture-page builder | `launchStudio` runs the real Studio in the test process on a synthetic project, with the fixture agent and a stand-in shell. `buildFixturePage` bundles a module of test code around the package's entries; `serveDirectory` serves it on loopback under the strict policy. `withPage` injects the clock and time zone and records violations, console and page errors and contacted origins | `tests/browser/src/{studio, browser, static-server, fixture-page, processes}.ts` |
| 5.3 BC-01 and its baseline | Seven states (Ongoing, version, Stories, Story, Story with a focused entry, open document, open terminal cloud) at 1280×800 and 800×600 in each engine: boxes of 25 element roles and their paint order | `tests/browser/{src/layout.ts, src/studio-states.ts, test/bc-01.test.ts, baselines/bc-01.{chromium,webkit}.json}` |

#### Decisions

- **D5-1 No dependency but the approved one.** The fixture-page builder uses the Vite that Studio's page is built with, resolved through Studio's manifest; `tests/browser` declares no bundler of its own.
- **D5-2 The terminal state uses a stand-in shell**, through Studio's existing `shell` test seam: `/bin/cat` with a temporary home. No test runs the user's shell, its startup files or its history.
- **D5-3 One text is normalized before measuring:** the identity chip shows the project's temporary path, which is replaced by `/sample-project` in the page. Nothing else is altered, and no policy is bypassed: Studio's CSP is in force during every measurement.
- **D5-4 The baseline is written only with `RDD_BC01_WRITE=1`.** An ordinary run compares and never rewrites.

#### Verification gate

Commit `5a4aeb0` with the uncommitted work of Slices 2–5; ordinary shell, `LANG`, `LC_ALL` and `LC_CTYPE` unset; load average 1.65 at the start. Re-estimated at about 5.5 min, under R-6's limit.

| Run | Command | Outcome | Duration |
|---|---|---|---:|
| Gate, attempt 1 | `npm test -- --workspace tests/browser --workspace tools/distribution` (11:19:31 to 11:24:36, -06:00) | **679 of 679 passed**, 0 failed, 0 skipped; exit 0 | 305 s |
| Documentation validator | `npm test -- --workspace public-documentation` | 116 of 116 passed; exit 0 | 1 s |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | exit 0, exit 0 | seconds |

Per workspace: `tests/browser` 14 (new: 5 harness checks, 9 for BC-01), `tools/distribution` 665. While the harness was being written, direct diagnostic Vitest runs of the unfinished tests failed for reasons in the tests themselves (a favicon the strict policy refused; a pointer click on a cloud that the open document covers at 800×600; a baseline folder not yet created). They are authoring iterations, not attempts at a gate; the gate passed at its first run.

**New evidence:**

- **BC-01 is deterministic on unchanged Studio:** two complete captures were **byte-identical in each engine**.
- **BC-01 against the original page.** The page of the baseline commit `5a4aeb0` was rebuilt (`studio.js` `8e8ee0a4…58a8`, the Slice 1 digest), served in place of the current one and measured: **all 9 BC-01 tests passed against the committed baselines**, both engines, both sizes. So although the baseline files were captured after Slice 4, they are also the layout of Studio before this Story, within 0.5 px and in the same paint order. The current build was restored afterwards.
- **Under Studio's own policy,** every measured run recorded no policy violation, no console error, no uncaught error and no origin but Studio's loopback HTTP and WebSocket addresses.
- **The harness detects what it claims to:** in both engines a planted inline style is recorded as a violation; the comparison reports a box 0.51 px away, a missing element, an extra one and a changed paint order; the static server refuses paths outside its directory.
- **Cleanup:** after each browser test, no descendant process of the test run remained.
- **Distribution:** inventory and descriptor unchanged by this slice; the distribution suites pass with the new workspace present. `npm install --offline` added exactly `playwright-core` 1.63.0 and the workspace link; no browser was downloaded.

#### Limitations

- These are Playwright's Chromium and WebKit builds, not Chrome or Safari; `Q-007` is unaffected.
- The baselines were taken on macOS with the system fonts, headless, at device scale 1. Another machine or font set may need its own.
- `tests/browser` needs the cached browser builds. On a machine without them it fails until they are installed, which needs the Product Owner's authorization (plan §8.3).

#### Product obligations and records

- **PM-1:** no declared source moved or changed. The validator passes.
- **For Reconcile, not changed here:** `tests/README.md` and `testing/test-infrastructure.md` (the new workspace, its requirements and how a baseline is taken); `technical/workspace-architecture.md`.
- **Not run:** no `SC-*` scenario and no BC but BC-01 (later slices). No manual check. No Show-Runner is configured. No Issue registered.

#### Completion

All three code checkpoints, the gate and its evidence are recorded. Slice 5 is complete, and with it the authorized batch. Implementation stops before Slice 6.

### Slice 6: Foundation moves into the package (2026-12-17)

**Authorization.** The Product Owner accepted Slices 3, 4 and 5 as complete, with their implementation decisions and documented limitations, and authorized Slice 6 alone, stopping before Slice 7. No standalone CLI verification is required before Slice 6; the planned CLI and final regression gates stand. Obligations retained by that decision: the `methodology.development` null semantics in Slice 7; the public appearance contract kept distinct from its internal extensions (D4-3); the Documentation source relocation tracked for mandatory currency verification at Reconcile; the macOS browser-baseline limitations kept in the records (Slice 5, Limitations). The gate estimate of 2–3 minutes was accepted with no mandatory check omitted. Ran on Opus, high effort, as allocated.

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 6.1 Move the files and tests; split the guards | `apps/studio/src/page/world/` (80 files) moved to `packages/presentation/src/foundation/`, **byte-identical** (SHA-256 of every file compared before and after). The four appearance imports became relative paths to `src/appearance/environment.ts` and `palette.ts`. New entry `./foundation`; the build compiles it with React's automatic JSX runtime, keeps `react` and `react/jsx-runtime` as the only bare specifiers and copies `world.css` beside the entry. Studio's page (18 modules) and 15 page tests re-pointed to `@rdd-toolkit/presentation/foundation`. 12 foundation-only test files moved to `packages/presentation/test/foundation/`; 2 split (see D6-5); 3 stay in Studio. Studio's foundation guards moved to `packages/presentation/test/foundation/boundary.test.ts` | `packages/presentation/{package.json, tsconfig.json, vitest.config.ts, scripts/build.mjs, CONTRACTS.md, src/foundation/**, test/foundation/**, test/guards.test.ts}`, `apps/studio/src/page/**` (imports), `apps/studio/test/{boundary.test.ts, page/**}` |
| 6.2 Import-safe foundation in Node | `primitives/text.ts` makes its canvas only where a document exists and otherwise returns its existing estimate. `kit.tsx`'s `reducedMotion` and `useResolvedTheme` already read `matchMedia` only when it exists, and the animator's clock is read at first use: unchanged. `test/foundation/prerender.test.tsx` | `packages/presentation/src/foundation/primitives/text.ts` |
| 6.3 Key target and `Region` | `useNavigation` takes `keyTarget` (an element, or `null` for none); left out, it listens where it always did. `Region` with `layout="viewport"` and `useViewportSize` (Studio's viewport measurement, moved from `WorldLayout.tsx` unchanged). Studio's page root is now `<Region layout="viewport" className="world-page">`; one rule, `.rdd-region[data-layout="viewport"]`, with the same values as `.world-page` | `src/foundation/{scene/useNavigation.ts, region/Region.tsx, world.css, index.ts}`, `apps/studio/src/page/WorldLayout.tsx` |
| 6.4 Sandbox bridge | `apps/sandbox/src/world.ts` is `export * from "@rdd-toolkit/presentation/foundation"`, with S1's `resizeRect` line now naming the entry too | `apps/sandbox/src/world.ts`, `apps/sandbox/README.md` (location), `apps/sandbox/test/liveChanges.test.ts` (a comment's path) |

#### Decisions and deviations

- **D6-1 The foundation imports two appearance modules.** `look/season.ts`, `look/sky.ts`, `look/celestial.tsx` and `look/pastel/palette.ts` draw over `environmentAt` and `basePalette` (plan §1.2; Slice 4's one implementation). Inside the package they reach `src/appearance/environment.ts` and `palette.ts` by path, not through the entry. plan-contracts §2 lists only React for `./foundation`; both modules are free of capability, which the independence rule permits. Guarded: the built closure of `./foundation` is its own 80 modules, those two and React. **For Slice 23:** the contracts document should state this.
- **D6-2 The default key target is the page's global object.** plan §1.3 says `document` is "today's behavior", but the listener was on `globalThis`. Today's behavior binds, so a left-out `keyTarget` keeps `globalThis`.
- **D6-3 `Region` has the viewport mode only.** It is the element `.world-page` already was, so no box moves. `RegionLayout` is `"viewport"` alone; the contained mode, with its measurement, is Slice 11's. No `data-rdd-presentation` marker yet (FR-043 belongs to the component entries, Slices 10 and 12).
- **D6-4 `sideEffects` names `./dist/foundation/index.js`.** The first build after the move gave a `studio.css` of 39,005 bytes: the bundler skipped the entry module, which only re-exports, and with it `import "./world.css"`. Declaring the entry as having side effects restores Studio's previous behavior, under which every page module did. A new guard requires every built module that imports a stylesheet to be declared. No test had failed: the loss was found by comparing the built page with the baseline.
- **D6-5 A test that imports Studio's modules stays in Studio.** Package tests import no Studio module, so they never load a second copy of the foundation from source. `chrome.test.tsx` (terminal palette) and `slim-cloud.test.tsx` (`TerminalCloud`, `CloudPuff`) stay, re-pointed to the entry. `corner.test.tsx` is split: its one case that renders Studio's `CityWorld` stays, and the other 23 move. `appearance.test.ts` is split: its cases on `App.tsx`, `WorldLayout.tsx` and `studio.css` stay, and the cases on the foundation's modules move. `gesture-guard.test.ts` moves whole, reading Studio's and the Sandbox's sources by path.
- **D6-6 `mv`, not `git mv`.** Plan §5 names `git mv`. A plain move leaves the Git index untouched, as R-9 requires. The renames are detected when the work is committed.
- **D6-7 The package's compiler settings.** `jsx: react-jsx`, the DOM libraries, `Bundler` resolution and `noUncheckedSideEffectImports: false`. TypeScript 6 checks side-effect imports by default, and the package's only side-effect imports are stylesheets, which the build copies and refuses when missing.
- **D6-8 The entry gained five names, none removed:** 283 → 288. The additions are `resizeRect` (for the Sandbox bridge), `Region`, `useViewportSize`, `RegionLayout` and `RegionProps`.
- **D6-9 Two additional checks were run beyond the slice's command:** the distribution suites, whose inventory and packed-artifact guards cover the constraints the Product Owner named, and the repository guards that scan `packages/*`.

#### Verification gate

Commit `5a4aeb0` with the uncommitted work of Slices 2–6; ordinary shell, `LANG`, `LC_ALL` and `LC_CTYPE` unset; load average 2.22 at the start. Estimated at 2–3 min, as accepted. Direct Vitest runs while writing the slice, for diagnosis only, found three faults in new or re-pointed tests: a page-count floor and two expectations of the new test. They were fixed before the gate and are not gate attempts (as in Slice 5).

| Run | Command | Outcome | Duration |
|---|---|---|---:|
| Gate, attempt 1 | `npm test -- --workspace packages/presentation --workspace apps/studio --workspace apps/sandbox --workspace tests/browser` (11:41:37 to 11:42:51, -06:00) | **1,996 of 1,996 passed**, 0 failed, 0 skipped; exit 0 | 74 s |
| Documentation validator, attempt 1 | `npm test -- --workspace public-documentation` | 114 of 116; 2 failed in `test/declarations.test.ts` (GT-D8, below) | 1 s |
| Documentation validator, attempt 2 | the same, after the repair | **116 of 116 passed**; exit 0 | 2 s |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | exit 0, exit 0 | 3 s, 2 s |
| Additional (D6-9) | `npm test -- --workspace tools/distribution --workspace tools/methodology` (11:43:48 to 11:48:45) | **951 passed**, 0 failed; 7 skipped in `tools/methodology` as at baseline; exit 0 | 297 s |

- **Per workspace:**
  - `packages/presentation`: 284 (Slice 4: 56).
  - `apps/studio`: 1,601 (Slice 4: 1,811).
  - `apps/sandbox`: 95, unchanged.
  - `tests/browser`: 16 (Slice 5: 14).
  - `tools/distribution`: 665, unchanged.
  - `tools/methodology`: 286 passed, 7 skipped.
- **How the counts move.** Studio lost 210 tests, all of which still run in the package:
  - 193 in the moved files;
  - 13 from the appearance split;
  - 4 foundation guards.

  The package's 228 more are those 210, the split "no second implementation" case (now asserted in both places), and 17 new tests: 6 pre-rendering, 8 in the foundation guard and 3 in the package guards. `tests/browser` gained the 2 key-target tests.
- **Documentation validator, attempt 1.** GT-D8 requires every declared source to be covered by `public-documentation/package.json` `rddTest.extraReads`, which listed `apps/studio/src/page/` and not the moved `Cloud.tsx`. Classified as a missed part of the PM-1 path repair, not a defect of the validator. The file's own path was added to `extraReads`, and the validator passed at the one rerun. That change touches only the Documentation workspace's manifest, which no other gate workspace reads; the earlier results stand.

**New evidence:**

- **BC-01 against the Slice 5 baselines, unchanged files:** all 9 tests passed. Chromium and WebKit, 1280×800 and 800×600, the seven states, every box within **0.5 px** and in the same paint order. The Slice 5 limitations stand: Playwright's builds, macOS system fonts, headless, device scale 1.
- **Studio's page:**
  - `index.html` `79e9833f…0347` is byte-identical to Slice 1.
  - `studio.css` `aabb362b…dce8` is 46,713 bytes. With the one new 73-byte rule removed it is **byte-identical to Slice 1** (`23d08cec…0e24`).
  - `studio.js` `caea0f41…6b33` is 1,581,875 bytes: +316 against Slice 4 and **+6,037 (+0.38 %)** against Slice 1, under the +2 % tolerance.
- **CSP:** `server/headers.ts` is untouched, `page-bundle-csp` passed, and no BC-01 run recorded a violation.
- **Import and runtime purity:**
  - **Import.** The foundation imports in Node with no document or window, and reads neither: traps planted on both recorded nothing while it was imported. A planted read is caught.
  - **Static rendering.** Its region, scene, objects, labels, breadcrumbs, season switch, floating window, title bar and cloud render to static markup without a DOM. A planted render-time read throws.
  - **Text measurement** without a canvas gives the deterministic estimate.
  - **Built output.** Every module imports only files in `dist/`, plus React from the foundation. The closure of `./foundation` is its 80 modules, the two appearance modules and React. No source or built module has a network, storage, evaluation or inline-style construct.
- **Correction (Slice 9, 2026-12-17).** The import and static-rendering evidence above ran under Vitest, which answers the foundation's stylesheet import; it did not show that plain Node imports the entry, and plain Node did not (F8-1, found in Slice 8). Since Slice 9 the entry's `node` condition imports no stylesheet, and plain Node, with no loader, imports it and renders its components without a DOM, on the workspace package and on the installed artifact ([Slice 9](#slice-9-provenance-manifest-activation-and-the-first-compatibility-record-2026-12-17), D9-2).
- **Key target, real browsers** (`tests/browser/test/foundation-keys.test.ts`, both engines), on a fixture page under the strict policy with no violation, console error or page error:
  - left out, the keys still reach the navigation from the page;
  - given an element, keys elsewhere change nothing and keys in the element do;
  - given `null`, nothing.
- **One owner.** No `apps/studio/src/page/world/` remains, and nothing in the repository imports that path. `defaults.ts` and every other moved file are byte-identical to their originals.
- **R-2 review.** Every moved test was diffed against its original with whitespace ignored. Beyond import specifiers and path constants, the only changes are the file splits of D6-5, listed in the register.
- **Builds.**
  - `npm run build -- --force` took 5.6 s (Slice 1: 5.0 and 5.1 s); the package's own build is 1.3 s of it.
  - The page alone (`vite build`, `NODE_ENV=production`) took 0.27 s three times, as at Slice 1.
  - The foundation's built JavaScript is 288,705 bytes unminified, 73,813 gzip. It is not a consumer measurement; Slice 23 measures the entries.
- **Distribution:**
  - The inventory is unchanged at 221 entries, the runtime closure at 161 and `descriptor.json` is unchanged; the foundation was never in the inventory, because it was bundled into Studio's page.
  - The guard that no presentation path is in the product inventory passed.
  - No dependency was installed and the lockfile is unchanged.

#### Product obligations and records

- **PM-1:**
  - **Path repair.** The three declarations of `Cloud.tsx` in `public-documentation/sources.json` now name `packages/presentation/src/foundation/chrome/cloud/Cloud.tsx`. Their recorded digest is unchanged and equals the file's, because the file did not change. `extraReads` was repaired with them.
  - **Drift for Reconcile**, with no digest refreshed: `WorldLayout.tsx` changed in content (the region), and `PaperComposer.tsx`, `StoryBoard.tsx`, `KiteSearch.tsx` and `SearchForm.tsx` changed in their import specifiers.
  - **Currency verification.** This relocation joins the Documentation source relocations whose currency verification at Reconcile is mandatory.
- **For Reconcile, not changed here:**
  - `technical/visual-world.md` ("Where it lives": the foundation is no longer in Studio);
  - `technical/workspace-architecture.md`, `technical/build-and-tooling.md` (the entry, the build's JSX and stylesheet handling, `sideEffects`);
  - `testing/test-infrastructure.md`, `tests/README.md` (the moved suites, the key-target check);
  - `technical/studio.md`.
- **Not run:**
  - no `SC-*` scenario (none is due);
  - no manual check;
  - no Show-Runner, because none is configured (`knowledge/fundamental/show-runners/` does not exist; R-10).
- **No Issue registered.**

#### Completion

All four code checkpoints, the gate, the Documentation validator, typecheck, lint and the additional checks are recorded. Slice 6 is complete. Implementation stops before Slice 7.

## Slice 7: Snapshot contract (2026-12-17)

**Authorization.** The Product Owner accepted Slice 6, its deviations D6-1, D6-2, D6-4 and D6-6 and the recorded Documentation validator path repair, and authorized Slices 7 and 8 as one autonomous sequence with separate gates, stopping before Slice 9. The contract corrections and Documentation currency checks stay with their designated later stages (Slice 23 and Reconcile). Ran on Sonnet 5.5; allocated Sonnet High.

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 7.1 Types, rules, fixtures | New entry `./snapshot`: Core's `deriveSnapshot` and types compiled in, `validateSnapshot` with 36 rules (`S1` 17, `S2` 12, `S3` 7), `SNAPSHOT_RULES`, `snapshotOf`. One refusing fixture per rule, accepted fixtures with both bounds at their limit, and the five snapshot pairs. Core's `Snapshot` has `development: boolean \| null` and `records` that may be `pending`; the derivation answers `null` without records. `CONTRACTS.md`: the `snapshot` 1 section, its rule table held equal to the code by a test | `packages/presentation/{package.json, scripts/build.mjs, CONTRACTS.md, src/snapshot/**, test/snapshot/**, test/fixtures/snapshot/**, test/guards.test.ts}`, `packages/core/{src/snapshot/derive.ts, src/browser.ts, test/snapshot-derive.test.ts}` |
| 7.2 Shared parser; Studio draws from a snapshot | Studio's parser of the `records` message is gone: a message is accepted through `validateSnapshot`, so the `S2` rules are the one implementation. The page holds the accepted records, builds `pageSnapshot` of the observed area and those records, and gives the world `drawnFrom` that snapshot. `CityWorld`, `WorldLayout` and every reader of `Facts` are unchanged | `apps/studio/src/page/{facts.ts, App.tsx}` |
| 7.3 Guards | Derivation against a real Studio instance on seven synthetic projects; static-markup equality | `apps/studio/test/{snapshot-derivation.test.ts, page/snapshot-drawing.test.tsx}` |

#### Decisions and deviations

- **D7-1 `methodology.development` null semantics**, as approved at the Slice 2 acceptance: `null` whenever records were not read (pending, unsupported, failed), and the records' own `true` or `false` when they were. Held in three places: the derivation, `snapshotOf`, which takes no `development` input, and the rules `S3-development-unknown` and `S3-development-read`, which refuse a confirmed value without records and `null` with them.
- **D7-2 Studio's snapshot names neither methodology version.** The `records` message carries no version (Story v2/009, NFR-4), and this slice does not change what the server sends, so `declared` and `bundled` are `null` in the page's snapshot. AC-008's equality is therefore exact for `knowledge`, `records` and `methodology.development`, and the guard states the two `null`s explicitly. `CONTRACTS.md` says a producer that is not told a version writes `null`.
- **D7-3 `snapshotOf(undefined, …)` is an absent area**, the meaning Studio's words already give an observation without the area. The page does not call it then: before a `knowledge` area there is no snapshot.
- **D7-4 `./snapshot` carries the planned surface only.** No helper for Studio was added to the entry and no new internal route: the conversion from records to the page's path-keyed `Facts` stays in `facts.ts`. `PRESENCE_WORDS` and the `Facts` types, which plan §1.2 assigns to the package in the end state, stay with the mapping that reads them and move with it in Slice 10.
- **D7-5 Studio's page keeps its own writable `AreaView` type** for its in-place reducer; the snapshot's is the same shape, read-only. One cast in `drawnFrom`, with the reason beside it.

#### Verification gate

Commit `5a4aeb0` with the uncommitted work of Slices 2–7; ordinary shell, `LANG`, `LC_ALL` and `LC_CTYPE` unset; load average 4.11 at the start; no other test process. Estimated at 2–3 min for the gate and 5 min for the additional suites, under R-6's limit.

| Run | Command | Outcome | Duration |
|---|---|---|---:|
| Gate, attempt 1 | `npm test -- --workspace packages/presentation --workspace packages/core --workspace apps/studio --workspace tests/browser` (12:05:00 to 12:06:34, -06:00) | Not recorded: the reporter refused the run (two new cases had one title). Within it: presentation 381, Studio 1,628 and browser 16 passed; Core 1,213 passed, **1 failed** (below); exit 2 | 94 s |
| Gate, attempt 2 | the same, after the test title was corrected (12:06:41 to 12:08:17) | **3,239 of 3,239 passed**, 0 failed, 0 skipped; exit 0 | 96 s |
| Documentation validator | `npm test -- --workspace public-documentation` | 116 of 116 passed; exit 0 | 2 s |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | exit 0, exit 0 | 4 s, 2 s |
| Additional: inventory and repository guards | `npm test -- --workspace tools/distribution --workspace tools/methodology` (12:08:47 to 12:13:42) | **951 passed**, 0 failed; 7 skipped in `tools/methodology` as at baseline; exit 0 | 295 s |

- **Per workspace:** `packages/presentation` 381 (Slice 6: 284), `packages/core` 1,214 (1,209), `apps/studio` 1,628 (1,601), `tests/browser` 16, `tools/distribution` 665, `tools/methodology` 286 passed and 7 skipped.
- **The two faults of attempt 1, classified.** The duplicate title was an authoring fault in a new test (an `it.each` row `[]` spreads to no argument); corrected. The Core failure was `observation-watch.test.ts` > "reports the creation and the renaming of the area" with `no matching notification`: the registered flaky test of Issue `Q-012`, with its registered message, in code this slice does not touch. It passed in attempt 2 with no change to it or its subject; recorded as a recurrence in `tests/status/FLAKY.md`.

**New evidence:**

- **AC-006:** each of the 36 rules has a fixture that returns exactly that rule's problem at the expected path; a value with several faults reports all of them in order; 20,000 entries and 32 levels are accepted and 20,001 and 33 refused; a tree that contains itself ends at the level bound; inputs are deep-frozen during validation. The built entry validates and derives in a Node process with no DOM.
- **AC-008, Studio equality:** for seven projects on disk (read; a declared version newer than the bundled one; an unreadable hub; an ambiguous registry; a stage term outside the contract; missing registries; a contract-less version), a real Studio instance's messages, through the page's own reducers, give a snapshot equal to `deriveSnapshot` over the same files, with D7-2's two members.
- **AC-009:** the static markup of `CityWorld` from Studio's snapshot equals the markup from a consumer's independently written equal snapshot, and equals the markup of the previous path (observed view and facts). Other records and another tree give other markup.
- **Entry closure:** `./snapshot` reaches its own modules and compiled-in Core, methodology and schemas modules only: no React, no other entry, no package. Its runtime exports are exactly four names.
- **Regression:** `facts`, `observation`, `records`, `city`, `ongoing` and the Studio boundary suites passed with no change to any of their files.
- **BC-01 against the Slice 5 baselines, unchanged files:** all 9 tests passed, both engines, both sizes, within 0.5 px and in the same paint order.
- **Studio's page:** `index.html` byte-identical to Slice 1, `studio.css` byte-identical to Slice 6, `studio.js` 1,589,215 bytes: **+13,377 (+0.85 %)** against Slice 1, under the +2 % tolerance ([sizes](./verification/sizes.md)).
- **Inventory and dependencies:** `inventory.json` and `package-lock.json` byte-identical to the start of the slice. 221 entries; `descriptor.json` unchanged. Nothing installed.

#### Product obligations and records

- **PM-1:** no declared source path moved. Validator 116 of 116; any content drift is Reconcile's, and no digest was refreshed. The mandatory currency verification of the relocated sources (Slices 4 and 6) stands.
- **For Reconcile, not changed here:** `technical/project-observation.md` and `technical/studio.md` (where the records message is validated, what the page draws from), `technical/workspace-architecture.md` (the `./snapshot` export), `testing/test-infrastructure.md`.
- **For Slice 23, unchanged by this slice:** the `./foundation` import statement of D6-1 in the contracts document.
- **Not run:** no `SC-*` scenario (none is due), no manual check, no Show-Runner (none is configured). No Issue registered.

#### Completion

All three code checkpoints, the gate and its evidence are recorded. Slice 7 is complete.

## Slice 8: Release tool: build, pack and safety of a presentation artifact (2026-12-17)

**Authorization.** Authorized with Slice 7, to start after Slice 7's gate and records, with the approved release safety, deterministic production, artifact integrity and compatibility requirements preserved, and no ordered release production. Ran on Sonnet 5.5; allocated Sonnet High.

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 8.1 Builder interface | A builder says what a kind's package consists of, how it is bound to a revision and what is checked on it; writing, packing and the tarball-equals-checked-directory rule are shared. The Documentation builder is a move of the existing code. No existing test or support file of the tool changed | `tools/presentation/src/{builder.ts, builders/documentation.ts, produce.ts}` |
| 8.2 Presentation builder | The package is compiled by its own build script, in a directory outside the workspace: from the working tree's files, and for a revision once more from that revision's files alone, the compiled-in workspace modules included. Binding: `dist`, the three documents and the generated `package.json` equal the revision's build, with no file more or less. Fresh checks: per-entry import closure, infrastructure identifiers, stubs against the contract table, marker, selectors; and in a process of its own, imports with no DOM, `environmentAt` self-containment and size, reference values, one refusal per snapshot rule. Five stub entries in the package, `LICENSE`, `THIRD-PARTY-NOTICES.md` and the per-entry contract table | `tools/presentation/{package.json, src/{builders/presentation.ts, builders/presentation-checks.ts, paths.ts}, test/{presentation-build.test.ts, support/presentation.ts}}`, `packages/presentation/{package.json, scripts/build.mjs, CONTRACTS.md, LICENSE, THIRD-PARTY-NOTICES.md, src/{world,windows,commands,preview,source}/index.ts, test/guards.test.ts}` |
| 8.3 Safety rules | Allowed file set, required documents, peers limited to React, dependencies exact and limited to the PD-1 set, each listed in the notices; the existing rules for entry types, scripts, `bin`, bundled dependencies, identity and privacy apply unchanged | `tools/presentation/{src/safety.ts, test/presentation-safety.test.ts}` |
| 8.4 Version rule, carry-forward, `produce-local` | `decidePresentationVersion`, `checkPresentationVersion` and `latestPresentation`; `produce-local --out <dir> --presentation new`, which writes nothing unless the safety and manifest rules hold | `tools/presentation/{src/{presentation-version.ts, produce.ts, cli.ts}, test/presentation-version.test.ts}` |

#### Decisions and findings

- **D8-1 The presentation safety rules are the rules of `@rdd-toolkit/presentation`,** selected by kind and package name. The existing IT-R4 introduces a minimal fixture artifact of the same kind under another name through a test seam, and stays unmodified. Every other package is held to the rules it had, peers included.
- **D8-2 Contract majors and entry states are read from `CONTRACTS.md`'s table,** one source for `rdd-artifact.json` and for the stub check. A partial artifact therefore declares `components` 1 with its five entries marked "Not yet provided".
- **D8-3 No ordered path was opened.** `produce` gained no presentation flag: ordered production of the kind needs Slice 9's provenance step, manifest activation and compatibility gate. In this slice a presentation artifact exists only from `produce-local`, in fixture repositories and in temporary directories.
- **D8-4 The identifier scan uses the fixed infrastructure list** of plan-contracts §5.5. The list generated from Studio's protocol modules is Slice 22's.
- **D8-5 `tools/presentation` declares the package and the four workspaces it compiles in `rddTest.extraReads`,** so that affected selection runs its suite when they change. No dependency was added.
- **F8-1 Finding for Slice 9: plain Node does not import a stylesheet-importing entry.** `./foundation` imports `world.css` (plan §1.3, *Delivery*), and Node answers `Unknown file extension ".css"`. plan-contracts §5.5 declares the component entries import-safe in Node with no DOM; the Slice 6 test of that runs under Vitest, which handles CSS. The fresh check here answers stylesheets as empty modules and asks everything else of Node as it is. Slice 9's IT-R11 imports the installed package in Node and has to settle how that is stated or achieved (a documented loader requirement, or a `node` export condition without the stylesheet). Nothing was decided or changed here; `./appearance` and `./snapshot` import in plain Node.
- **For Slice 9:** nothing yet refuses an ordered release whose presentation artifact still has stub entries, and `--carry-artifacts` knows nothing of provenance. Both belong to its production gating. No committed release holds a presentation artifact, so neither can occur today.

#### Verification gate

Commit `5a4aeb0` with the uncommitted work of Slices 2–8; ordinary shell, `LANG`, `LC_ALL` and `LC_CTYPE` unset; load average 3.29 at the start; no other test process. Estimated at 3–4 min, under R-6's limit. Direct Vitest runs while writing the tests, for diagnosis only, found a scratch directory that could not resolve React (fixed in the builder) and one test edit that landed in a comment; they are not gate attempts.

| Run | Command | Outcome | Duration |
|---|---|---|---:|
| Gate, attempt 1 | `npm test -- --workspace tools/presentation --workspace packages/presentation --workspace apps/sandbox --workspace tests/browser` (12:24:04 to 12:25:58, -06:00) | **761 of 761 passed**, 0 failed, 0 skipped; exit 0 | 114 s |
| Documentation validator | `npm test -- --workspace public-documentation` | 116 of 116 passed; exit 0 | 1 s |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | typecheck exit 0; lint exit 1, one unused import in `produce.ts` | 4 s, 1 s |
| Additional: inventory and repository guards | `npm test -- --workspace tools/distribution --workspace tools/methodology` (12:26:10 to 12:31:07) | **951 passed**, 0 failed; 7 skipped in `tools/methodology` as at baseline; exit 0 | 297 s |
| Reverification after the import was removed | `npm run typecheck`, `npm run lint`, `npm test -- --workspace tools/presentation` (suite 12:31:22 to 12:32:48) | exit 0, exit 0, **269 of 269 passed** | 1 s, 1 s, 86 s |

- **Per workspace:** `tools/presentation` 269 (baseline 148: +121, all in the three new files), `packages/presentation` 381, `apps/sandbox` 95, `tests/browser` 16, `tools/distribution` 665, `tools/methodology` 286 passed and 7 skipped.
- **The change after the other runs** was the removal of one unused import from one file of the release tool. Its suite, typecheck and lint were rerun; no other workspace reads that file, and their results stand.

**New evidence:**

- **Regression:** every existing test file of the release tool passed unmodified (IT-R1 to IT-R9, GT-R1 to GT-R3, the rules suites).
- **Documentation production is unaffected, by bytes:** `produce-local` on this repository at a fixed clock gave a tarball and manifest **byte-identical** to the ones captured before the refactor (tarball SHA-256 `383de378…548c`, manifest `936df38b…5549`), again on the final code.
- **The committed releases are unchanged:** every file under `presentation-releases/` is byte-identical to the start of the session, `check` answers consistent, and no staging directory is left.
- **IT-R10:** from a committed, tagged, clean fixture revision: npm's integrity equal to an independent SHA-512; a second build elsewhere byte-identical; a stale workspace `dist` neither packed nor touched; refusals for each bound class (compiled, compiled-in, stylesheet, each document, `package.json`, a missing file, an extra file) and for uncommitted changes to a package source and to a compiled-in Core source; Git state unchanged.
- **`produce-local --presentation new`,** from an uncommitted working tree: both artifacts and a local manifest in `--out`, safety and manifest rules passing, no `studioBuiltFrom`, no ledger entry; four refusals that each leave `--out` empty. On this repository it takes under 3 s, and two productions at one clock are byte-identical.
- **GT-R4:** one crafted tarball per safety rule, refused.
- **IT-R14:** carry when nothing differs; minor, patch and major by cause; a really built artifact carried into a later fixture release byte for byte without compiling the package; the same version for different bytes refused with nothing placed; bytes that lost their recorded integrity not offered for carrying.
- **Studio is untouched by this slice:** `index.html`, `studio.js` and `studio.css` byte-identical to Slice 7; BC-01 passed in both engines.
- **Inventory and dependencies:** `inventory.json` and `package-lock.json` byte-identical to the start of Slice 7. Nothing installed.

#### Product obligations and records

- **PM-2:** local and fixture production only. No ordered production, no ledger entry, no approval entry, no tag, and no Git mutation outside temporary fixture repositories: the repository's refs are identical to the start of the session.
- **PM-1:** no declared source moved or changed. Validator 116 of 116.
- **For Reconcile, not changed here:** `technical/public-documentation.md` and `product/public-documentation.md` as applicable (the per-kind builder, the presentation artifact, the new flag), `technical/workspace-architecture.md`, `technical/build-and-tooling.md`, `tests/README.md`, `testing/test-infrastructure.md`.
- **Not run:** no `SC-*` scenario (none is due), no manual check, no Show-Runner (none is configured), no compatibility run against Landing (Slice 9). Landing was neither read nor changed. No Issue registered.

#### Completion

All four code checkpoints, the gate and its evidence are recorded. Slice 8 is complete, and with it the authorized sequence. Implementation stops before Slice 9.

## Slice 9: Provenance, manifest activation and the first compatibility record (2026-12-17)

**Authorization.** The Product Owner accepted Slices 7 and 8: D7-2 with the explicit limitation of AC-008's equality (exact for `knowledge`, `records` and `methodology.development`; both methodology versions `null` in Studio's snapshot), D7-4 as a temporary state until Slice 10, and D8-1 provided that production safety cannot be bypassed by changing the artifact's package name. All recorded failed attempts and the `Q-012` recurrence are preserved. Slice 9 alone was authorized, including the resolution of F8-1: "Approve conditional exports with a Node-compatible entry that does not import CSS. Do not weaken the approved Node import-safety contract", with one implementation, identical API and types across conditions, preserved stylesheet delivery and side-effect declarations, plain-Node, static-render, Chromium and WebKit verification on the packed and installed artifact, and a reusable pattern for later entries; and the correction of the Slice 6 verification limitation recorded. No dependency installation, commit, push, tag, publication, ordered release or Landing change. Ran on Opus 5.5, high effort, as allocated.

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| F8-1 Node and browser entries | `./foundation` is `{ types: index.d.ts, node: index.js, default: browser.js }`. `index.ts` is the entry's one implementation and imports no stylesheet; the new `browser.ts` is `import "./world.css"; export * from "./index.js";` and nothing else. `sideEffects` names `**/*.css` and `./dist/foundation/browser.js`. The build script reads its entries from `package.json` `exports` (every JavaScript target of every condition; declarations for the `types` targets only), so a later entry needs only its export. `CONTRACTS.md` gains "Node and browsers". The release tool's fresh check imports the staged package by name from a consumer directory with Node's own resolution and no hook (Slice 8 answered stylesheets as empty modules), and its static check holds every entry to the pattern | `packages/presentation/{package.json, scripts/build.mjs, CONTRACTS.md, src/foundation/{index.ts, browser.ts}, test/{entries.test.ts, support/node-probe.mjs, guards.test.ts, foundation/boundary.test.ts}}`, `tools/presentation/src/builders/presentation-checks.ts` |
| 9.1 Provenance step (IT-R12) | `verifyProvenance`: Studio's application and the package's inputs at the revision (or the working tree) written to a scratch tree whose own `node_modules` links every package of the repository's but `@rdd-toolkit`, which holds only `presentation`; the package compiled there by its own build script; Build A with that link on the compiled package, Build B with it on the extracted tarball; both `tools/distribution`'s `buildPage` with a `load` observer. (i) and (ii) as plan §6.2; any difference refuses, and a carried artifact is told to "produce a new presentation artifact" | `tools/presentation/src/{provenance.ts, builders/presentation.ts}` (input readers exported), `tools/distribution/src/page.ts` (optional `observers` parameter), `tools/presentation/package.json` |
| 9.2 Manifest and ledger activation (IT-R13) | `studioBuiltFrom { package, integrity }` defined: required with a presentation artifact and refused without one, its key order checked, coherence rule 5 as Landing's; gate 6 for `appearance`, `snapshot`, `components` at 1; the ledger's optional `studioBuiltFrom` and `studioBuild` after `artifacts`, written only when present; `check` rebuilds manifests with the field and checks the provenance record and completeness of an ordered release's artifact. `MANIFEST.md`: §3 and the field table, new §4b, §5, §6 | `tools/presentation/src/{manifest.ts, ledger.ts, check.ts}`, `presentation-releases/MANIFEST.md` |
| 9.3 Production gating (IT-R15) | `produce --presentation new\|carry:<release>` and `--compatibility <path#anchor>`; `new` takes its version from the version rule and refuses when nothing differs, naming the release to carry from; incoming artifacts (carried, or through the test seam) held to their kind's safety rules before anything is built; the presentation kind is `@rdd-toolkit/presentation` and that package is of no other kind, in `produce`, `produce-local` and `check`; an ordered release refuses an artifact with entries "Not yet provided"; the first release with the artifact needs a compatibility record whose `Result` is `compatible` and whose `Tool sources` digest equals the tool's at the tag; approvals and the public-presentation references as before | `tools/presentation/src/{produce.ts, cli.ts, safety.ts, compatibility.ts}` |
| 9.4 Packed artifact, installed offline (IT-R11, BC-12) | Tests only: `tools/presentation/test/packed-artifact.test.ts`; `tests/browser/test/bc-12.test.ts`, with `buildFixturePage` given an optional build directory | `tools/presentation/test/*`, `tests/browser/{src/fixture-page.ts, test/bc-12.test.ts}` |
| 9.5 Compatibility run | [landing-compat-2026-12-17.md](./verification/landing-compat-2026-12-17.md) | Scratch only; the record |

New and changed tests of the release tool: `presentation-release.test.ts` (IT-R12, IT-R15, AC-046, AC-047, D8-1), `manifest-activation.test.ts` (IT-R13, AC-048), `packed-artifact.test.ts` (IT-R11), support helpers (`addStudio`, `addToolSources`, `recordCompatibility`, `completeEntries`), and the changed cases in the register.

#### Decisions and deviations

- **D9-1 F8-1, the pattern for every entry.** An entry that ships a stylesheet has a `node` module that reaches no stylesheet and a `default` browser module of the one form (its stylesheet imports, then `export * from` the `node` module), beside each other, with one `types` declaration. Nothing else imports a stylesheet. `sideEffects` names exactly the stylesheets and the browser modules. Guards in the package (`entries.test.ts`) and in the release tool's static check hold the form, the condition order and `sideEffects`, each with planted samples; entries without stylesheets keep `{ types, default }`. The API is identical by construction (the browser module re-exports the `node` module, and adds nothing, which the form check enforces) and by observation (BC-12: the browser and plain Node find the same 211 names).
- **D9-2 Correction of the Slice 6 limitation.** Slice 6's "imports in Node with no DOM" ran under Vitest, which handles stylesheets; plain Node did not import the entry. Recorded in Slice 6's evidence; now shown in plain Node on the workspace package (`entries.test.ts`, a child `node` process with no `NODE_OPTIONS`, no flag and no hook) and on the installed artifact (IT-R11, BC-12).
- **D9-3 D8-1 under the Product Owner's condition.** The presentation rules now go by the kind alone, and `kindProblems` ties the kind to `@rdd-toolkit/presentation` in every path that checks an artifact. IT-R4's hand-made stand-in under another name is therefore refused, and IT-R4 was changed (register). Its Documentation assertions are unchanged; a real artifact's carry is asserted elsewhere.
- **D9-4 How Build A and Build B resolve the package.** Plan §6.2 names a `resolveId` hook mapping the package into the tarball. The step instead gives the scratch tree a `node_modules` of its own whose only `@rdd-toolkit` link is swapped between the compiled package and the extracted tarball: the page resolves the package as a consumer does, through its `exports` and conditions, with no custom resolver; the observer records what was loaded, and any module of a package under another path refuses. Same two builds, same (i) and (ii).
- **D9-5 `buildPage` gained an optional third parameter** (`observers`), appended after the collector. No existing caller passes it; the distribution suites pass unchanged (665).
- **D9-6 One declared development dependency, no installation.** `tools/presentation` declares `@rdd-toolkit/distribution-tools` (`*`), a workspace already linked in `node_modules`; its lockfile record gained the same `devDependencies` entry, written by hand, the only lockfile change (`npm ls` resolves it). Plan §11 also named `vite` and `@vitejs/plugin-react`: the tool imports neither (Studio's configuration does, from Studio), so neither is declared.
- **D9-7 `studioBuiltFrom` is the manifest's last field; `studioBuild` follows it in the ledger after `artifacts`.** The Toolkit requires the field whenever a presentation artifact is present (FR-051), stricter than Landing, which only checks it when present.
- **D9-8 The compatibility record binds to the tool by a digest of its sources,** not by a commit: the run had to be made on uncommitted work, and plan §6.4 asks that the record's fixtures used the producing tool's revision. `Tool sources` is the SHA-256 over `tools/presentation/src/`; at the tag the tool computes the same and refuses another.
- **D9-9 `produce-local --presentation new` runs the provenance step against the working tree** and writes `studioBuiltFrom` into the local manifest. A local artifact may keep entries "Not yet provided"; an ordered one may not.
- **D9-10 `--presentation new` builds twice:** once to learn what changed since the latest artifact, then at the version the rule gives (about 3.5 s more). `carry` names the latest release that holds the artifact.
- **D9-11 Safety before provenance.** In `produce`, every artifact's safety rules and the reuse rule now run before the provenance step, and those of carried or seam-introduced artifacts already in the pre-checks; the rules are the same. A stub check precedes provenance.

#### Verification gate

Commit `5a4aeb0` with the uncommitted work of Slices 2–9; ordinary shell, `LANG`, `LC_ALL` and `LC_CTYPE` unset; no other test process. Re-estimated before running: the gate 4–6 min, the Studio and Sandbox run about 2 min, the distribution and methodology run about 5 min (295 s in Slice 8), each under R-6's limit. Direct Vitest runs while writing the slice, for diagnosis only, found test-authoring faults (a second approval entry per release in a new test, a stale expectation of the release to carry from, an untyped map); they are not gate attempts.

| Run | Command | Outcome | Duration |
|---|---|---|---:|
| Gate, attempt 1 | `npm test -- --workspace tools/presentation --workspace packages/presentation --workspace tests/browser` (13:09:14 to 13:11:33, -06:00; load 5.2) | 729 of 730; **1 failed**: the foundation's file-listing guard did not name `browser.ts` (failed attempts); exit 1 | 139 s |
| Gate, attempt 2 | the same, after the list was extended (13:11:54 to 13:14:12) | **730 of 730 passed**, 0 failed, 0 skipped; exit 0 | 138 s |
| F8-1 regression: Studio, Sandbox | `npm test -- --workspace apps/studio --workspace apps/sandbox` (13:14:18 to 13:15:06; load 7.1) | 1,722 of 1,723; 1 failed: `terminal-stream.test.ts` flow control, a real pseudo-terminal timing out; exit 1 | 48 s |
| Its rerun in isolation | `npm test -- --workspace apps/studio -- test/terminal-stream.test.ts` (13:15:25 to 13:15:32) | **6 of 6 passed**, no change; classified flaky (`FLAKY.md`) | 7 s |
| Regression: distribution, repository guards | `npm test -- --workspace tools/distribution --workspace tools/methodology` (from 13:15:37) | **951 passed**, 0 failed; 7 skipped in `tools/methodology` as at baseline; exit 0 | 297 s |
| Documentation validator | `npm test -- --workspace public-documentation` | 116 of 116; exit 0 | 1 s |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | typecheck exit 0 (25 tasks); lint exit 1 once (`process` undefined in the new `node-probe.mjs`), corrected, then exit 0 (15 tasks) before the gate | 6 s, 3 s |
| Compatibility run (outside `npm test`) | `produce-fixtures.mjs`, `negatives.mjs`, `produce-local`, `landing-run.mjs` | compatible; [record](./verification/landing-compat-2026-12-17.md) | 49 s, 22 s |

- **Per workspace:** `tools/presentation` 314 (Slice 8: 269; +10 release, +22 activation, +12 packed artifact, +1 IT-R4), `packages/presentation` 396 (381), `tests/browser` 20 (16; +4 BC-12), `apps/studio` 1,628, `apps/sandbox` 95, `tools/distribution` 665, `tools/methodology` 286 passed and 7 skipped, `public-documentation` 116.
- **Attempt 1 classified:** a file-listing guard that a new file of the foundation did not yet satisfy, re-pointed under R-2 (register). The Studio failure is in code this slice does not touch; its rerun is the classification's evidence, not a gate attempt.

**New evidence:**

- **F8-1, plain Node** (`entries.test.ts`, IT-R11, BC-12): in a child `node` process with no `NODE_OPTIONS`, no flag and no hook, every entry imports by its name; `./foundation` resolves to `dist/foundation/index.js`, the others to their only target; nothing reads a planted `document` or `window` during import; the foundation's region, scene, breadcrumbs, season switch, floating window, title bar and cloud render to static markup with neither defined. On the workspace package and on the installed artifact.
- **F8-1, browsers** (BC-12, Chromium and WebKit): the artifact from `produce-local`, installed offline into a scratch consumer (`file:` tarball, React from the npm cache, `--ignore-scripts`), bundled by Vite from the installed package: the bundle holds the foundation's stylesheet; the page mounts on the client with no console error, page error or policy violation under the strict policy, requests only its own origin, the region's computed style is the stylesheet's (`position: fixed`, `inset: 0`, `overflow: hidden`), and `Object.keys` of the browser entry equals Node's 211 names. A Vite build in IT-R11 loads `browser.js`, `index.js` and `world.css` from the installed package and nothing from the workspace.
- **Studio's page is byte-identical** to Slice 7 (`index.html` `79e9833f…`, `studio.js` `c18bb6a5…`, `studio.css` `aabb362b…`); BC-01 passed in both engines at both sizes within 0.5 px.
- **IT-R12, provenance:** on this working tree, (i) and (ii) hold over 121 package modules, and Build A's three digests equal `npm run build`'s. In the fixture repository: a fresh artifact passes; the same artifact still passes at a later revision whose page changed and whose package did not; one altered digit in `dist/foundation/defaults.js` refuses (i) and (ii); an unused export added to the package's source refuses (i) though the page stays the same; a page that needs an export the tarball lacks refuses ("does not build from the artifact"); a carried artifact after a package change refuses by `--presentation carry` and by `--carry-artifacts`, asking for a new artifact, which is then produced as 1.1.0.
- **IT-R13, activation:** all five committed ledger lines re-serialize byte for byte and hold no new key; each committed manifest equals the one its line implies; `check` on the committed root is consistent; `presentation-1` to `presentation-5` byte-identical to `HEAD`; refusals for `studioBuiltFrom` missing, present without the artifact, in the other key order, with a further key, naming another integrity or package; gate 6 for each of the three contracts; `MANIFEST.md`'s field table equals the tool's fields, and its ledger order the tool's.
- **IT-R15, gating:** refused, consuming nothing, for entries not yet provided (each named), without `--compatibility`, with a record of another tool, a non-compatible record or a missing anchor, without the approval entry, and for public presentation without the decision, currency and pre-publication references; a fresh artifact when nothing differs is refused with the release to carry from.
- **AC-046, AC-047 for ordered releases:** a fixture `presentation-2` with Documentation carried and a fresh presentation artifact 1.0.0, integrity equal to an independent SHA-512, `studioBuiltFrom` in the manifest as its last field and the page's evidence in the ledger; `presentation-3` carries it byte for byte with the same `studioBuiltFrom`, no further compatibility record and a new page digest; a release without the artifact has no field.
- **D8-1 as accepted:** an artifact of the presentation kind under another name is refused when introduced or carried, before anything is built, and `check` refuses a releases root that holds one.
- **IT-R11:** the installed files equal the tarball's, with npm's lockfile integrity equal to the artifact's; only React, React DOM and `scheduler` came with it; notices cover every runtime dependency (none yet); each entry's closure on the installed files stays within its allowance.
- **Compatibility (AC-058, first run):** compatible; see the record. Landing unchanged before and after.
- **Inventory and dependencies:** `inventory.json` untouched (221 entries assembled), `descriptor.json` unchanged; one lockfile record (D9-6); nothing installed in the repository.

#### Checkpoint CP-A (architecture checkpoint A, plan §5 M3 to M5)

- **The foundation is in the package** (Slice 6) behind the internal `./foundation`, which now imports in plain Node and delivers its stylesheet to bundlers (F8-1).
- **The first verified local artifact exists, with partial entries:** `produce-local --presentation new` passes the safety rules, the fresh checks in plain Node and provenance (i) and (ii); it carries `./appearance`, `./snapshot` and `./foundation`, five stubs marked "Not yet provided", and `studioBuiltFrom`.
- **Ordered production of the kind exists and is guarded:** provenance, completeness, the single package identity, the compatibility gate, approvals and public-presentation references. No ordered release was produced in this repository.
- **The first compatibility record exists**, compatible, bound to the present tool; it is repeated at C1.
- **Nothing here unblocks Landing** (D-9): its gates need the ordered releases of plan §6.5.

#### Product obligations and records

- **PM-2:** fixture and scratch production only. In this repository: no ordered production, no ledger line, no approval entry, no tag, no Git mutation; the committed releases are byte-identical and `check` is consistent. Fixture repositories and the scratch copy are temporary and outside the repository.
- **PM-1:** no declared source moved or changed (each changed file checked against `public-documentation/sources.json`). Validator 116 of 116. The mandatory currency verification of the relocated sources (Slices 4 and 6) stands.
- **Landing:** read-only; `HEAD` `e01ba4f` and an empty `git status --porcelain` before (13:04:41) and after (13:08:33) the run; no file written. At 13:25 Landing showed two later changes to its own Story records (`v1.md`, a new `stories/008-simulate-demo-project-dataset/`, 13:10 and 13:23), from other work in Landing; recorded in the compatibility record and left untouched.
- **For Reconcile, not changed here:** `technical/public-documentation.md` and `product/public-documentation.md` as applicable (the provenance step, `studioBuiltFrom`, `--presentation`, `--compatibility`, completeness of ordered releases), `technical/build-and-tooling.md` and `technical/workspace-architecture.md` (the entry pattern, the build reading `exports`, `buildPage`'s observers), `testing/test-infrastructure.md` and `tests/README.md` (IT-R11 to IT-R15, BC-12).
- **For Slice 23:** the contracts document's "Node and browsers" section is final in substance; D6-1's statement is still due.
- **For the Product Owner:** Landing has no rule on peer dependencies (negative `n4` of the record): an artifact with a peer outside React passes Landing's gates and pre-check. The Toolkit refuses such an artifact. Landing's decision; nothing changed.
- **Not run:** no `SC-*` scenario (none is due), no manual check, no Show-Runner (none is configured; the slice's field is None, development tooling).
- **Flaky:** one new entry in `FLAKY.md` (Studio's terminal flow-control test). **No Issue registered.**

#### Completion

All five code checkpoints, the F8-1 correction, the gate (attempt 2), the regression runs, the compatibility record and checkpoint CP-A are recorded. Slice 9 is complete. Implementation stops before Slice 10.

## Slice 10: Two-city composition moves to `./world` (2026-12-17)

**Authorization.** The Product Owner accepted Slice 9 and checkpoint CP-A, with the F8-1 solution, the IT-R4 and carry-test changes, the lockfile record, the registered flaky occurrence (the original failed regression run is kept and is not a passing run) and Landing's result as intermediate evidence only, and authorized Slices 10 to 15 as one sequential batch with a gate and records per slice, stopping before Slice 16. Landing's missing rule on peer dependencies is a consumer-side validation gap for the handover. Ran on Sonnet 5.5, high effort.

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 10.1 Pure mapping, words, recognition | `city`, `ongoing`, `versions`, `shortcuts`, `quickJump`, `status`, `ShortcutButton`, `focusWrap` and `search/target` moved to `packages/presentation/src/world/`. `workingTree/words.ts` split: the fruit tree's two functions moved (`tree-words.ts`), the review window's words stayed. New `facts.ts` (the facts types and `factsOf`, from Studio's `facts.ts`) and `view.ts` (the area types and `PRESENCE_WORDS`). D7-4 removed. Their suites moved with them; the city guards moved to `test/world/boundary.test.ts` | `packages/presentation/{src/world/**, test/world/**}`, `apps/studio/src/page/{facts.ts, observation.ts, workingTree/words.ts, search/words.ts}`, `apps/studio/test/**` |
| 10.2 `World` and Studio's adapter | `CityWorld.tsx` moved and draws inside the new public `World`, which takes a snapshot, the consumer's words about how current it is and handlers. An invalid snapshot draws the open country with a sentence; an action point without its handler is not built. Studio's `WorldLayout.tsx` gives its controllers as handlers. Entry `./world` with the F8-1 pattern | `packages/presentation/{package.json, scripts/build.mjs, CONTRACTS.md, src/world/{World.tsx, index.ts, browser.ts}}`, `apps/studio/src/page/{App.tsx, WorldLayout.tsx}` |
| 10.3 Styles and guards | The composition's `.world-*` rules moved unchanged from `studio.css` to `src/world/world.css`. Controller-import guard (AC-004) in the package, one-implementation guard in Studio. The release tool's allowance for `./world`, its browser-module form and its stub detection (D10-3) | `packages/presentation/src/world/world.css`, `apps/studio/src/page/studio.css`, `tools/presentation/{src/builders/presentation-checks.ts, test/**}` |
| 10.4 `--chip-hover` | Investigated in both engines under Studio's built stylesheet: the variable is unset on the list and the hovered row's computed background is `rgba(0, 0, 0, 0)`, as at rest; a focused row keeps the page's focus outline. A verified, pre-existing defect: registered as [Q-035](../../../v2.1/ISSUES.md). No settled behavior changed | `knowledge/ongoing/v2.1/ISSUES.md` |

#### Decisions and deviations

- **D10-1 `World` wraps the composition.** The moved `CityWorld` keeps reading a view and facts, so its suites moved with import paths only; `World` derives both from the snapshot. A test holds the two to identical markup over every whole-records state, recorded terms and every reason class.
- **D10-2 A component entry that draws with the foundation delivers the foundation's stylesheet.** `world/browser.ts` imports `../foundation/world.css` and its own sheet. The browser-module form admits exactly that one path outside the module's folder, in the package's guard, the build script and the release tool's static check.
- **D10-3 A regression in the incomplete-artifact check, found and corrected.** The release tool decided whether an entry is a stub by reading its `default` file, which for a split entry is the browser module, so a stub behind a browser module would not have been called one. It now reads the `node` module. The two existing refusal cases found it.
- **D10-4 `./world` may reach two modules outside its folders:** `dist/snapshot/validate.js`, which has no imports, and Core's compiled-in `shared/targets.js`, which holds path shapes and no capability. The release tool's allowance names exactly these. For Slice 23: the contracts document states it.
- **D10-5 The release tool's fixtures no longer assume which entries are stubs.** `stubEntries` makes them, and `completeEntries` restores the entries this repository provides.

#### Verification gate

Commit `5a4aeb0` with the uncommitted work of Slices 2–10; ordinary shell, no locale variables. Re-estimated before running at about 3 min.

| Run | Command | Outcome | Duration |
|---|---|---|---:|
| Gate, attempt 1 | `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser` (13:38) | **2,089 of 2,089 passed**, 0 failed; exit 0 | 78 s |
| Documentation validator | `npm test -- --workspace public-documentation` | 116 of 116; exit 0 | 1 s |
| Additional: release tool, run 1 | `npm test -- --workspace tools/presentation` | 297 passed, **11 failed**, 6 not run; exit 1 (failed attempts) | 103 s |
| Additional: release tool, run 2 | the same, after the fixtures stopped assuming a stub `./world` | 311 passed, **3 failed**; exit 1 (failed attempts) | 110 s |
| Additional: release tool, run 3 | the same, after D10-3 and one stylesheet list | **314 of 314 passed**; exit 0 | 109 s |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | exit 0, exit 0 | seconds |

**New evidence:** AC-007, AC-013, AC-014 and AC-017 in `test/world/world.test.tsx` (39 cases); BC-01 passed against the unchanged Slice 5 baselines, both engines, both sizes. Studio's page: `studio.js` 1,590,537 bytes, `studio.css` 46,713 bytes, `index.html` byte-identical ([sizes](./verification/sizes.md)).

#### Product obligations and records

- **PM-1:** no declared path moved. `workingTree/words.ts` is declared and stays; the two functions that say the fruit tree's words left it for `packages/presentation/src/world/tree-words.ts`, unchanged in words, and `WorldLayout.tsx` changed in content. Drift for Reconcile, with no digest refreshed.
- **For Reconcile:** `technical/visual-world.md`, `technical/studio.md`, `technical/workspace-architecture.md`, `product/visual-world.md` where they say where the composition lives, `testing/test-infrastructure.md`.
- **Issue registered:** `Q-035`.

#### Completion

All four code checkpoints, the gate and its evidence are recorded. Slice 10 is complete.

## Slice 11: `./world` consumer interface and contained mode (2026-12-17)

In the batch authorized with Slice 10. Ran on Sonnet 5.5, high effort.

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 11.1 Navigation, handle, observation | `place`, `defaultPlace`, `onPlaceChange`, `userNavigation`, `WorldHandle` through `ref`, and `observe` (hover, selection, focus, rest). The navigation gained one method, an instant placement | `packages/presentation/src/world/{control.ts, World.tsx, CityWorld.tsx, index.ts}`, `src/foundation/scene/useNavigation.ts` |
| 11.2 Transitions and failure | `onTransition` for `turn`, `journey`, `live` and `release`, with `cancelled` on reset; `onFailure` once per failure, the open country with "The world could not be drawn.", retried by a new snapshot or a reset. Live changes and the release queue tell their phases | `src/foundation/{live/useLiveChanges.ts, motion/useReleaseSequence.ts}`, `src/world/**` |
| 11.3 Time, reduced motion, visibility | `time` (an instant, a clock or a held environment) derived through the appearance rules; `motion.reduced` reaches every animator through one context and the two declarative animations through the scene's context; the clock runs only when no time is held, and renews on visibility as before | `src/foundation/{motion/animator.ts, motion/useClock.ts, look/skin.ts, objects/factory.tsx, objects/records.tsx}`, `src/world/World.tsx`, `apps/studio/src/page/WorldLayout.tsx` |
| 11.4 Contained layout and keys | `Region` has its contained mode and measurement; the world's layers position and measure against it; keys are read from the page, the region or nowhere. `CONTRACTS.md` describes the surface | `src/foundation/{region/Region.tsx, world.css, index.ts}`, `src/world/world.css`, `packages/presentation/CONTRACTS.md` |

#### Decisions and deviations

- **D11-1 Studio's hover fades moved to Studio's stylesheet.** FR-024 and AC-022 admit no transition of a themed `background` in the package's stylesheets, and the foundation's sheet held four (breadcrumb chips, season buttons, the cloud's close, window controls). The `background` part moved unchanged into `studio.css`, so Studio fades as before and a consumer's page does not.
- **D11-2 A drawing failure now says so in Studio too.** Studio already fell back to the open country; FR-016 and AC-015 require the sentence with it. It appears only when a drawing has thrown.
- **D11-3 `size` is a prop.** plan-contracts §5.1 lists no size; Studio's page gives its own measured viewport (and its tests a fixed one), and a consumer that leaves it out is measured. A compatible addition, stated in `CONTRACTS.md`.
- **D11-4 `./foundation` gained two names,** `ReducedMotionContext` and `useRegionSize`: 211 runtime names became 213, none removed.
- **D11-5 The origin an action reports is in the region's coordinates,** which in Studio's viewport mode are the screen's, as before.

#### Verification gate

Re-estimated before running at about 4 min.

| Run | Command | Outcome | Duration |
|---|---|---|---:|
| Gate, attempt 1 | `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser` (13:53; load average 19.6 at the start) | 2,162 of 2,166; **4 failed** (failed attempts); exit 1 | 106 s |
| Gate, attempt 2 | the same, after BC-12's export count was corrected; no change for the other two (13:57; load 6.5) | **2,166 of 2,166 passed**, 0 failed; exit 0 | 106 s |
| Documentation validator | `npm test -- --workspace public-documentation` | 116 of 116; exit 0 | 1 s |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | exit 0, exit 0 | seconds |

**New evidence:** `tests/browser/test/world-interface.test.ts`, 20 checks in Chromium and WebKit on a fixture page under the strict policy, with no violation: AC-010, AC-011, AC-012, AC-015, AC-016 (live change; release with cancellation), AC-030, BC-05 for the world, forced reduced motion. `test/world/interface.test.tsx`: AC-018 over reference instants and AC-022 over every package stylesheet. BC-01 against the unchanged baselines, both engines and sizes. Studio passes with no new prop but `time` and `size`. Page: `studio.js` 1,598,408 bytes (+1.43 % against Slice 1), `studio.css` 47,893 bytes (+1,253). Studio's snapshot pairs beyond those named (entry removed, moved, stage advanced) are exercised in the browser journeys of Slices 21 and 22.

#### Product obligations and records

- **PM-1:** no declared path moved; `WorldLayout.tsx` changed in content. Drift for Reconcile.
- **For Reconcile:** `technical/visual-world.md` (region modes, reduced-motion context, themed fades in Studio's sheet).
- **Flaky:** one new entry and one new failure mode of a registered file, in `FLAKY.md`. **No Issue registered.**

#### Completion

All four code checkpoints, the gate (attempt 2) and its evidence are recorded. Slice 11 is complete.

## Slice 12: Frames and arrangement rules move to `./windows` (2026-12-17)

In the batch authorized with Slice 10. Ran on Sonnet 5.5, high effort.

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 12.1 Arrangement rules and frame exports | Entry `./windows` with the F8-1 pattern: `FloatingWindow`, `PlaceholderCloud`, `WindowRegion` (the region shell), `TitleBar`, `Breadcrumbs`, `SeasonSwitch`, and `arrangement.ts` with the places, limits and the narrow breakpoint taken from `DocumentLayer` and `WorldLayout` | `packages/presentation/{package.json, CONTRACTS.md, src/windows/**}` |
| 12.2 Document layer, cloud frame, puff; Studio glue | `DocumentLayer.tsx` moved as `DocumentWindows`, `CloudPuff.tsx` moved, the Porthole frame split out of `TerminalCloud.tsx` as `TerminalCloudFrame`. Studio keeps the session's header words and the emulator's keyboard help. The frames' rules moved from `studio.css` to `windows.css`; the rules for Studio's emulator stayed | `apps/studio/src/page/{WorldLayout.tsx, App.tsx, studio.css, terminal/TerminalCloud.tsx}` |
| 12.3 Controlled rectangles and contained clamping | `rect` and `onRectChange` on the window, on each document window and on the cloud frame; the frames position their boxes `absolute` inside a contained region through one context, and `fixed` as before elsewhere | `src/foundation/{region/placement.ts, region/Region.tsx, chrome/**, index.ts}` |

#### Decisions and deviations

- **D12-1 A region says how its frames are positioned.** The frames write their position inline, so `Region` provides a context with no element of its own, and `FloatingWindow`, `Cloud`, `Breadcrumbs` and `SeasonSwitch` read it. In viewport mode every box is what it was.
- **D12-2 The marker on foundation frames is opt-in.** `FloatingWindow` and `Cloud` take an optional `marker`; the entry's components set it. `./foundation`'s own markup is unchanged.
- **D12-3 `./foundation` gained two names,** `ContainedContext` and `usePlacement`: 213 runtime names became 215, none removed.
- **D12-4 No move or resize pad.** It is Slice 17's.

#### Verification gate

Re-estimated before running at about 4 min.

| Run | Command | Outcome | Duration |
|---|---|---|---:|
| Gate, attempt 1 | `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser` (14:03) | **2,196 of 2,196 passed**, 0 failed; exit 0 | 110 s |
| Documentation validator | `npm test -- --workspace public-documentation` | 116 of 116; exit 0 | 1 s |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | exit 0, exit 0 | seconds |

**New evidence:** `test/windows/windows.test.tsx` (22 cases: AC-033 below and above 900 CSS pixels, AC-026 markup and the no-emulator guard, AC-030 markup); `tests/browser/test/windows-interface.test.ts` (8 checks, both engines: a real drag reported and clamped, a controlled rectangle, wrap, unwrap, close and puff around an unchanged consumer body, nothing viewport-fixed). BC-01 against the unchanged baselines, both engines and sizes: Studio's windows and clouds are the exported frames at unchanged positions. Page: `studio.js` 1,599,674 bytes (+1.51 %), `studio.css` 47,893 bytes (+1,253).

#### Checkpoint CP-S2 and architecture checkpoint B (after Slice 12, plan §5 M7)

- **Architecture checkpoint B:** Studio's world is drawn by `./world` and its windows and clouds are `./windows`' frames. No composition module or frame has a copy in `apps/studio`. Both entries import in plain Node and deliver their stylesheets to bundlers, and both lay out in a consumer's box in Chromium and WebKit.
- **CP-S2, whether to hold Sandbox S2 on the real package:** no S2 was ordered. The checkpoint asks nothing by default ("with no decision, Implement continues without S2"), and the batch authorization of Slices 10 to 15 directs continuing when no Product Owner decision is required. No such decision arose. **Implementation continues without S2**; S2 remains available on the Product Owner's order.
- **Nothing here unblocks Landing** (D-9).

#### Product obligations and records

- **PM-1:** no declared path moved; `WorldLayout.tsx` changed in content. Drift for Reconcile.
- **For Reconcile:** `technical/studio.md`, `technical/visual-world.md` (the frames' owner, the placement context).
- **No Issue registered.**

#### Completion

All three code checkpoints, the gate, its evidence and the checkpoint are recorded. Slice 12 is complete.

## Slice 13: Board, letter and suggestions move to `./commands` (2026-12-17)

In the batch authorized with Slice 10. Ran on Sonnet 5.5, high effort.

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 13.1 Suggestion and draft functions | `guided.ts` and `composer.ts` moved to `packages/presentation/src/commands/`; the data shapes moved out of Studio's protocol module into `types.ts`. A decision-equality test holds `guide` to a digest computed from the file as it stood before the move, over all 117,652 combinations of recorded stage terms, reasons and whole-records states | `packages/presentation/{src/commands/{guided.ts, composer.ts, types.ts}, test/commands/**}`, `apps/studio/src/page/commands/{protocol.ts, composer.ts}` |
| 13.2 Components, adapter, listener scoping | Board, letter, frame, paper geometry, timing, flight and both stylesheets moved. New `Letter` holds the movements that `CommandLayer` held; Studio's `CommandLayer` gives it the controller as handlers. The board's and the flight's listeners attach only while the board or a letter is out | `packages/presentation/src/commands/**`, `apps/studio/src/page/{WorldLayout.tsx, App.tsx, commands/{CommandLayer.tsx, PaperComposer.tsx, controller.ts}, terminal/TerminalCloud.tsx}` |
| 13.3 Guards and declared paths | No-dispatch and no-protocol guard over the entry's sources with planted samples; the guidance guard split. Four declared Documentation paths repaired, and `extraReads` with them | `packages/presentation/test/commands/commands.test.tsx`, `apps/studio/test/boundary.test.ts`, `public-documentation/{sources.json, package.json}` |

#### Decisions and deviations

- **D13-1 How large a message a Send makes stays in Studio.** `composer.ts` measured the encoded `dispatch` message of Studio's channel, which is a protocol identifier and no consumer's fact. The package's `textWords`, `blocker` and `shownPreview` take an optional `SendLimit`; Studio's `commands/composer.ts` and `PaperComposer.tsx` are thin adapters that give Studio's. Studio's words and refusals are unchanged, and its tests of them pass as they were.
- **D13-2 `Letter` is the letter with its movements,** beside `PaperComposer`, the sheet alone. plan-contracts §5.3 names `PaperComposer` with the flight; the split keeps the sheet usable by a consumer that drives the flight itself.
- **D13-3 `./commands` re-exports the two path shapes Studio's page used** (`targetSegments`, `versionOfPath`, from Core's one source) and the command contract, so the temporary internal route no longer carries them.
- **D13-4 The release tool's allowance for `./commands`** names its own folder, the foundation, the appearance rules, the compiled-in agents modules, Core's `shared/targets.js` and the marker module.

#### Verification gate

Re-estimated before running at about 4 min.

| Run | Command | Outcome | Duration |
|---|---|---|---:|
| Gate, attempt 1 | `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser` (14:11) | **2,236 of 2,236 passed**, 0 failed; exit 0 | 112 s |
| Documentation validator | `npm test -- --workspace public-documentation` | 116 of 116; exit 0 | 1 s |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | exit 0, exit 0 | seconds |

**New evidence:** `test/commands/commands.test.tsx` (AC-034 in seven row states, AC-035, AC-036's page part by function identity, the decision digest); `tests/browser/test/commands-interface.test.ts` (6 checks, both engines: BC-06 for board and letter, BC-05 for closed dialogs, Run and Send reaching only their handlers). BC-01 unchanged. Page: `studio.js` 1,600,580 bytes (+1.57 %), `studio.css` 48,155 bytes (+1,515).

#### Product obligations and records

- **PM-1:** the declarations of `PaperComposer.tsx`, `StoryBoard.tsx`, `composer.ts` and `guided.ts` now name their paths in the package, with no digest refreshed. All four changed in content (imports, D13-1, listener scoping): drift for Reconcile's currency verification. Studio keeps adapter files named `PaperComposer.tsx` and `composer.ts`, which no page declares.
- **For Reconcile:** `technical/studio.md`, `technical/workspace-architecture.md`, `technical/public-documentation.md` (moved declared sources).
- **No Issue registered.**

#### Completion

All three code checkpoints, the gate and its evidence are recorded. Slice 13 is complete.

## Slice 14: Markdown Preview moves to `./preview` (2026-12-17)

In the batch authorized with Slice 10. Ran on Sonnet 5.5, high effort.

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 14.1 Render model and component | `markdown.ts`, `slug.ts` and `Preview.tsx` moved to `packages/presentation/src/preview/`, `highlight.ts` to `src/highlighting/`, which `./source` will share. Their pure suites moved with them | `packages/presentation/{src/preview/**, src/highlighting/**, test/preview/**}` |
| 14.2 Stylesheet transformation | `preview.css` is the approved stylesheet under the one mechanical rewrite of plan §1.3; the rules `studio.css` held for Preview's elements are `base.css`, confined with `:where` at unchanged specificity; the highlighter's colours are `highlighting/tokens.css`. The byte pin is replaced by a test of the rewrite, and BC-09 compares computed styles | `src/preview/{preview.css, base.css}`, `src/highlighting/tokens.css`, `apps/studio/test/page/preview-styles.test.ts`, `tests/browser/test/bc-09.test.ts` |
| 14.3 Studio's Preview is the entry; dependencies | Entry `./preview` with the F8-1 pattern. Twenty exact runtime dependencies declared, at Studio's versions, with their notices. Studio's workspace, links and controller import the entry; the Sandbox's older bridge and two CLI tests are re-pointed | `packages/presentation/{package.json, scripts/build.mjs, CONTRACTS.md, THIRD-PARTY-NOTICES.md}`, `package-lock.json`, `apps/studio/src/page/{main.tsx, studio.css, documents/**}`, `apps/sandbox/src/experiments/03-world-layout/documents/studioViewer.ts`, `apps/cli/test/{document-wire.ts, studio-document-scenarios.test.ts}` |

#### Decisions and deviations

- **D14-1 The dependencies were declared without installing anything.** The lockfile was computed by `npm install --package-lock-only --offline --ignore-scripts` in a scratch copy of the manifests and lockfile, outside the repository, and copied back. Its whole difference: the workspace record's `dependencies` block, and the `dev` flag removed from packages that are no longer development-only. No package, version, resolved address or integrity was added or changed. `npm ls --workspace @rdd-toolkit/presentation --depth=0` resolves every declaration to the installed copy.
- **D14-2 The declared set.** The ten Markdown packages of plan-contracts §1 and the ten highlighting packages `highlight.ts` imports (six language packages, `language`, `legacy-modes`, `state`, `@lezer/highlight`). `micromark` is declared as plan-contracts lists it, though the render model reaches it through `mdast-util-from-markdown`.
- **D14-3 How Node import safety is checked for the two library entries.** CodeMirror, which `./preview` reaches through `@codemirror/language`, asks whether a `document` exists and uses one that does. With no DOM, as on a server, it reads nothing and the entry imports and renders. The plain-Node probe therefore imports `./preview` and `./source` with no `document` or `window` defined at all, and keeps importing every other entry under planted ones that may not be read.
- **D14-4 The release tool's allowance for `./preview`** names its own folder, the shared highlighting folder and the marker module; a browser module may import the shared `tokens.css`.

#### Verification gate

Re-estimated before running at about 4 min.

| Run | Command | Outcome | Duration |
|---|---|---|---:|
| Gate, attempt 1 | `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser` (14:17) | **2,256 of 2,256 passed**, 0 failed; exit 0 | 115 s |
| Documentation validator, Sandbox | `npm test -- --workspace public-documentation --workspace apps/sandbox` | 116 of 116 and 95 of 95; exit 0 | seconds |
| Lint | `npm run lint` | exit 0 | seconds |
| Typecheck, attempt 1 | `npm run typecheck` | exit 2: two CLI test files imported the moved render model (failed attempts) | seconds |
| Typecheck, attempt 2; the CLI scenario | the same; `npm test -- --workspace apps/cli -- test/studio-document-scenarios.test.ts` | exit 0; 11 of 11 passed | 21 s |

**New evidence:** BC-09 in Chromium and WebKit: the computed styles of every element of a synthetic document and of the pseudo-elements the stylesheet draws with are **equal** under the shipped and the approved stylesheet. `test/preview/preview.test.tsx` for AC-037 (raw HTML as text, no image, no `javascript:` address, tasks, table alignment, highlighted code, empty document). BC-01 unchanged. BC-12 passes on the packed artifact, installed offline with its dependencies from the npm cache. Page: `studio.js` 1,600,611 bytes (+1.57 %), `studio.css` 49,808 bytes (+3,168).

#### Product obligations and records

- **PM-1:** no declared path moved. Validator 116 of 116.
- **For Reconcile:** `technical/studio.md` (where Preview lives, its stylesheet), `technical/build-and-tooling.md`, `technical/workspace-architecture.md` (the runtime dependencies), `technical/distribution.md`.
- **`Q-032` unchanged.** No Issue registered.

#### Completion

All three code checkpoints, the gate, typecheck (attempt 2) and the evidence are recorded. Slice 14 is complete.

## Slice 15: Read-only Source view moves to `./source`, with one CodeMirror instance (2026-12-17)

Last slice of the batch authorized with Slice 10. Ran on Sonnet 5.5, high effort.

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 15.1 `sourceExtensions` and `SourceView` | Entry `./source` with the F8-1 pattern: the reading half of `editor-config.ts` (separator, wrapping, selection, highlighting, find, reading keys) and a read-only view that refuses every change through `readOnly` and a change filter | `packages/presentation/{src/source/**, test/source/**, package.json, CONTRACTS.md, THIRD-PARTY-NOTICES.md}`, `package-lock.json` |
| 15.2 Studio's editor on the shared base | Studio's `editor-config.ts` keeps the editing keys, history, break normalization and listeners and composes them on `sourceExtensions`. Its existing tests pass unmodified. Studio's own configuration and `SourceView` are mounted together in both engines. The temporary internal route of Slice 4 is gone | `apps/studio/src/page/documents/editor-config.ts`, `tests/browser/test/source-interface.test.ts` |
| 15.3 Closure and one-instance guards | Per-entry closure on the built package; what a browser is sent for each entry; Studio's page built in memory and held to one copy of each CodeMirror core module | `packages/presentation/test/source/source.test.ts`, `apps/studio/test/page-codemirror-instance.test.ts` |

#### Decisions, deviations and findings

- **D15-1 `SourceView` hands CodeMirror a root with no `head`.** CodeMirror's style injector writes a `style` element into a document, which `style-src 'self'` refuses, and uses a constructed stylesheet for a root without a head. Studio solves this with a build-time transform, which a consumer does not have. With it the view runs under the strict policy in both engines with no violation and no `style` element (FR-035).
- **D15-2 Three further exact dependencies,** `@codemirror/commands`, `@codemirror/search` and `@codemirror/view`, at Studio's versions, declared as in D14-1: no install, and no package or version added to the lockfile. Twenty-three in all.
- **D15-3 The release tool's allowance for `./source`** names its folder, the shared highlighting folder, the marker module and Core's `shared/languages.js`. Its tests that assumed no runtime dependency assert the PD-1 set and its closure (register).
- **F15-1 Finding for the Product Owner: a page that uses `./preview` is also sent `@codemirror/view` code.** Plan §11 (PD-1, "Independent, on-demand Preview and Source") states that loading `./preview` requests no `@codemirror/view`. That does not hold: `@codemirror/language`, on which Studio's highlighter and every language package is built, imports the view statically, and a production bundle keeps it (seen in a Vite build of a page that imports only `Preview`). What holds: `./preview`'s own modules import no view, editing commands or find; neither entry loads the other; no lightweight entry is sent any Markdown, CodeMirror or Lezer code. FR-049 and AC-068 as written are met, and no gate of this slice depends on the plan's sentence. Nothing was redesigned. Options: accept it and correct the sentence, with the payload stated in Slice 23's size record (recommended), or authorize a change of highlighter or a lazily loaded one, which would change dependencies or architecture. Due before Slice 23 writes the payload table.

#### Verification gate

Re-estimated before running at about 8 min, the distribution suites included; under R-6's limit.

| Run | Command | Outcome | Duration |
|---|---|---|---:|
| Gate, attempt 1 | `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tools/distribution --workspace tests/browser` (14:23) | **2,953 of 2,953 passed**, 0 failed; exit 0 | 402 s |
| Documentation validator, Sandbox | `npm test -- --workspace public-documentation --workspace apps/sandbox` | 116 of 116 and 95 of 95; exit 0 | seconds |
| Additional: release tool, run 1 | `npm test -- --workspace tools/presentation` | 311 of 314; **3 failed** (failed attempts); exit 1 | 191 s |
| Additional: release tool, run 2 | the same, after the three cases were brought to PD-1 | **314 of 314 passed**; exit 0 | 131 s |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | exit 0, exit 0 | seconds |

**New evidence:** AC-038 at the state level and in Chromium and WebKit (typing, paste, drop and a programmatic transaction refused; new text from the consumer shown); AC-068's closure, browser-payload, independence and single-instance parts. BC-01 unchanged. `inventory.json` byte-identical to the start of the batch and `descriptor.json` to the Story's baseline commit: no third-party expansion. Page: `studio.js` 1,600,743 bytes (+1.58 %), `studio.css` 50,131 bytes (+3,491).

#### Architecture checkpoint C (after Slice 15, plan §5 M9)

- **Every contract entry exists:** `./appearance`, `./snapshot`, `./world`, `./windows`, `./commands`, `./preview`, `./source`, each marked Provided in `CONTRACTS.md`, each importing in plain Node, each component entry delivering its stylesheet to bundlers and carrying the marker.
- **Studio is built from them,** with adapters for what is Studio's own: controllers, protocols, the emulator, the editor's editing half.
- **What this is not:** the approved interaction changes (Slices 16 to 19), the accessibility audit, the consumer case and full browser suite, the final contract document and the final compatibility run are all still ahead. No release readiness and no final Landing compatibility is claimed.

#### Product obligations and records

- **PM-1:** no declared path moved; `editor-config.ts` is declared, stays, and changed in content. Drift for Reconcile. Validator 116 of 116.
- **PM-2:** no ordered production, ledger line, approval entry or tag.
- **For Reconcile:** `technical/studio.md` (the editor's split), `technical/build-and-tooling.md`, `technical/workspace-architecture.md`, `technical/distribution.md`, `testing/test-infrastructure.md` and `tests/README.md` (the browser checks added by Slices 11 to 15).
- **No Issue registered** by this slice.

#### Completion

All three code checkpoints, the gate, its evidence and checkpoint C are recorded. Slice 15 is complete, and with it the authorized batch. Implementation stops before Slice 16.

## Slice 16: The way back's approved colors (2026-12-17)

**Authorization.** The Product Owner accepted Slices 10 to 15 and decided F15-1 (accepted: the Markdown highlighter and its dependency architecture are preserved, the plan's sentence is corrected and the actual Preview payload documented in Slice 23; AC-068 is not weakened), kept the size budgets of `studio.js` and `studio.css` as approved and to be measured after every slice, left `Q-035` a separate registered Issue, and required the Landing compatibility evidence to be refreshed at Slice 24 before any claim of final compatibility or release readiness. It authorized Slices 16 to 20 as one autonomous sequence in their planned order, each with its own gate and records, stopping after Slice 20 with a consolidated report. The repeated-failure rule applies to mandatory gates and additional regression verification alike. Ran on Sonnet 5.5 (allocation: Sonnet, medium effort).

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 16.1 Tokens into the package and `BackSign` reading them | `candidate/wayBack.ts` moved, unchanged but for its import paths, to `packages/presentation/src/foundation/look/wayBack.ts`, with the exact values of notes §2.1: faces, ink, rim, drop, "BACK" opacity 1 and hover 0.05. `BackSign` reads `wayBackToneOf(theme, sky)`: drop, rim and face from the tokens, the arrow, the inner border, "BACK" and the folder's name in the ink. Shape, size, place, poles, their footings, motion and the 3 px nudge are unchanged. The review-only CSS is not carried over: it is used only by the Sandbox case and stays there until Slice 21. The shared sage tone and `label.plate` are untouched, so the road and every other user keep their colors | `packages/presentation/src/foundation/{look/wayBack.ts, scene/BackRoad.tsx, index.ts}`, `apps/sandbox/src/experiments/v2.2/002-shared-presentation/{wayBackReview.tsx, containedWorld.tsx}` (imports only), `apps/sandbox/.../candidate/wayBack.ts` removed |
| 16.2 Contrast test | Over every reference instant, every hundredth of daylight (every palette blend the cache can hold), the four seasons and every crossfade between two (51 steps each), both themes with no time of day, for the name, "BACK" and the hovered state; twilight included. The test reads the colors from the sign's markup | `packages/presentation/test/foundation/way-back.test.tsx` (new), `tests/browser/test/bc-08.test.ts` (new) |

#### Decisions and deviations

- **D16-1 The tokens belong to the foundation.** `BackSign` is in the foundation, which may import only its own files, so the module could not go anywhere else. Three names are added to the internal `./foundation` entry (`wayBackToneOf`, `WAY_BACK_HOVER`, `WAY_BACK_WORD_OPACITY`): 215 runtime names became 218, none removed. They are the way the Sandbox's S1 review case, which imported the candidate, keeps building through its one bridge.
- **D16-2 The S1 review case's "In Studio today" column now draws the corrected sign,** because the real sign reads the tokens; its readout still computes the pre-change figures from the old formulas. The case is history (notes §7 is not edited) and Slice 21 replaces it; nothing else in the Sandbox is affected.
- **D16-3 Poles and footings keep the shared sage and the palette's pole colors,** as notes §2.1 says "poles unchanged". The 3 px hover nudge is unchanged.
- **D16-4 `Q-020` is not touched.** Its status stays; resolution is proposed at Reconcile with this slice's evidence.

#### Verification gate

Re-estimated before running at about 4 min.

| Run | Command | Outcome | Duration |
|---|---|---|---:|
| Gate, attempt 1 | `npm test -- --workspace packages/presentation --workspace apps/studio --workspace tests/browser` (14:41) | 2,298 of 2,304 passed; **6 failed** (failed attempts); exit 1 | 250 s |
| Gate, attempt 2 | the same, after the three causes below were corrected (14:46) | 2,303 of 2,304; **1 failed**, the registered flaky `terminal-stream.test.ts` "holds the program back…" at load average 21, in code this slice does not touch; exit 1 | 163 s |
| That file, isolated | `npm test -- --workspace apps/studio -- test/terminal-stream.test.ts` (14:48) | 6 of 6 passed with no change | seconds |
| Documentation validator, Sandbox | `npm test -- --workspace public-documentation --workspace apps/sandbox` | 116 of 116 and 95 of 95; exit 0 | seconds |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | exit 0, exit 0 | seconds |

**Causes of attempt 1.** (1) `test/guards.test.ts` counted 81 modules in `./foundation`'s closure; the new module is the 82nd (register). (2) My own new expectation named the dark sign's pole color of another sign (`#8f93c4`); the sign's pole is `#b0b4de` (corrected in the new test). (3) The WebKit hover of BC-08 used `locator.hover()` on an SVG `text`, which WebKit does not hit-test as the text (`<svg> intercepts pointer events`); the check now moves a real pointer over the board's face, clear of the lettering. All three were selector or count errors in tests; the product change was not touched. Attempt 2 passed every test but the one flaky file, which then passed in isolation: registered again in `FLAKY.md`, not a second failure of an unresolved test.

**New evidence.** `packages/presentation/test/foundation/way-back.test.tsx` (8 cases): the approved values per theme; poles unchanged; markup identical across the four seasons and 204 crossfade steps; **the lowest contrast over 101 daylight blends × 4 seasons, name, "BACK" and hovered, is 4.54:1**, and the 156 reference instants all reach 4.5:1 (twilight peaks included); the measurement fails for the former face (a case plants it). `tests/browser/test/bc-08.test.ts`, 8 checks in Chromium and WebKit: in a consumer's page the computed colors at each of the 156 reference instants, at rest and with the hover's 0.05 added, at least 4.5:1, and exactly the approved day and night values at full day and full night; a real pointer's hover reads 0.05; in Studio on the real page at full day, full night and a twilight peak the same measurement, with no violation and no error. BC-01 passed in both engines and at both sizes against the unchanged baselines.

**Page sizes** ([sizes](./verification/sizes.md)): `studio.js` 1,600,877 bytes (+134 against Slice 15, +25,039, +1.59 % against Slice 1, tolerance +2 %); `studio.css` 50,131, unchanged. Remaining room: 6,477 bytes of `studio.js`, 2,653 of `studio.css`.

#### Product obligations and records

- **PM-1:** the Documentation page `studio/visual-world` stated "The lettering of the way back has a contrast below 4.5 to 1, which the Toolkit tracks as its Issue `Q-020`." That is false after this slice and was replaced by: "The lettering of the way back is drawn with a contrast of at least 4.5 to 1 against its sign, at every time of day and in every season." The statement is measured by the tests above. No recorded digest was refreshed (Reconcile's `verify-page`); validator 116 of 116. No other page states the sign's colors.
- **For Reconcile:** `product/visual-world.md` (Contrast, Limits: the sign's colors, the approved departure), `technical/visual-world.md` (where the sign's tokens live), `Q-020` (propose resolution with this slice's evidence).
- **Flaky:** one recurrence recorded in `FLAKY.md`. **No Issue registered.**

#### Completion

Both code checkpoints, the gate (attempt 2, with the one flaky file passing in isolation) and the evidence are recorded. Slice 16 is complete.

## Slice 17: Move and resize without dragging (2026-12-17)

**Held at the Product Owner's gate, not complete.** The code is written and the pad is verified in both engines, but two stops apply and the parent slice stays unchecked: **the `studio.js` budget is exceeded by 400 bytes** (F17-1), and **SC-002 has failed twice** (circuit breaker, F17-2). Slices 18 to 20 were not started. Ran on Sonnet 5.5 (allocation: Sonnet, high effort).

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 17.1 Step maths and pad in the package | `candidate/arrange.ts` and `ArrangeControl.tsx` moved into the foundation's frames (`chrome/arrange/`), unchanged but for import paths and the three changes named in the decisions: 24 px step, far edge then near edge, limit messages, a pad that stays where it opened. The wrapped cloud's move bounds, which were inline in `Cloud.tsx`, are one function (`moveWrapped`) that the drag and the pad both call. `arrange.css` is in the foundation's stylesheet | `packages/presentation/src/foundation/chrome/{arrange/{arrange.ts, ArrangeControl.tsx, context.ts}, cloud/slimCloudShape.ts}`, `src/foundation/world.css`; candidates `arrange.ts`, `ArrangeControl.tsx`, `arrange.css` removed from the Sandbox case |
| 17.2 Keys in the title bars and the cloud | A floating window offers the key when asked (`arrange`): its title bar draws it among its controls, after the pin and before close, for pinned and unpinned document windows and Working Tree Review. The cloud draws it before wrap and close, and, wrapped, beside the unwrap mark with a move-only pad. `./windows` asks for it in every frame it exports; the foundation's own frames do not, so `./foundation`'s markup is as it was | `src/foundation/chrome/{TitleBar.tsx, FloatingWindow.tsx, cloud/Cloud.tsx}`, `src/windows/{frames.tsx, DocumentWindows.tsx, TerminalCloudFrame.tsx, index.ts}`, `src/foundation/index.ts` |
| 17.3 Keyboard and focus | Enter opens the pad with the focus inside; arrows move, Shift and arrows resize; Escape and Done return the focus to the key; the pad stops every key at itself, so the page's listeners do not see it (and the world also ignores `[role=dialog]`). Pad made focusable (D17-3) | the same |
| 17.4 SC-002 and the Documentation statement | **Open.** SC-002 is written and failed twice. The Documentation page `studio/terminals` now states the key | `tests/browser/{src/studio.ts, test/sc-002.test.ts}`, `public-documentation/content/studio/terminals.md` |

#### Decisions, deviations and findings

- **D17-1 The foundation imports `react-dom`, for `createPortal`. For the Product Owner's notice.** The approved pad is drawn in the region, outside the window's clipped frame, through a portal. The build script, the foundation's import guard and the built-output guard allowed `react` only, and plan-contracts §2 says "React" for `./windows` and `./foundation`. `react-dom` is a declared peer of the package (spec FR-049, plan §3.2: "peers limited to `react` and `react-dom`") and the release tool's closure allowance already lists it, so the build, the two guards and nothing else were widened (register). It is not a change of requirement, but it is of the sentence that names React alone; the contracts document should say "React and React DOM" at Slice 23.
- **D17-2 The pad's rules are in the foundation's stylesheet** (`world.css`), with the frames they belong to, and without the candidate's `transition: background`, which FR-024 and AC-022 forbid in the package's sheets. Studio's own stylesheet gives the pad's buttons the same fade (as D11-1 did for the other controls) and removes it under reduced motion, so Studio shows the approved look and a consumer's page does not fade a themed background.
- **D17-3 The pad is focusable (`tabIndex=-1`), found in WebKit.** S1 was reviewed in Chromium only. In WebKit a click on a button does not give it the focus, so after a pointer press the keyboard was on the page and Escape missed the pad. With the pad itself focusable the focus stays inside it in both engines. Also found: WebKit does not Tab to buttons by default, so the tab-order check is made by the buttons' own order in both engines and by Tab in Chromium only.
- **D17-4 The cloud's key is drawn by `Cloud` (`arrange` option) rather than through a generic keys slot,** because the pad needs the cloud's own rectangle, limits and wrapped state. The key's button is separate from its standing-alone form (`CloudArrangeButton`, `CloudArrangeKey`) so that the header does not nest two key containers. The window's key is placed by the title bar through a context the frame provides.
- **D17-5 Six names are added to `./foundation`** (`ARRANGE_STEP`, `arrangeRect`, `moveWrapped`, `ArrangePad`, `CloudArrangeKey`, `WindowArrangeKey`; 218 became 224, none removed), and `./windows` exports `ARRANGE_STEP`, `arrangeRect`, `moveWrapped` and the type `ArrangeAction`. The S1 review case, re-pointed to the package, still places its own keys through the three components.
- **F17-1 The `studio.js` tolerance is exceeded.** Against the approved +2 % (1,607,354 bytes) the page is **1,607,754 bytes: 400 bytes over (+2.02 % against Slice 1)**, +6,877 bytes against Slice 16. `studio.css` is 52,012, inside +6 KB (limit 52,784), +1,881 against Slice 16, 772 bytes of room. Attributable to this slice: the pad component with its keys, mark, labels and the outcome sentences, about 5.0 KB minified; the step rules, about 1.5 KB; the context, 0.1 KB; the wiring in the frames, about 0.3 KB; and, in the stylesheet, the pad's rules and Studio's fade. No code was trimmed and no tolerance changed. **Estimated (from the candidates' sizes, not measured) for what the plan still adds:** Slice 18's carousel chips, `worldFit` and the way back's offset, about 3 KB of script and 1.2 KB of style; Slice 19, about 1 to 2 KB of script. The stylesheet would then pass its limit during Slice 18 as well. Possible remedies, for the Product Owner: (a) agree to new tolerances; (b) keep what Studio does not use out of Studio's file, which needs a design change (the carousel chips as a separate, consumer-supplied piece, and the pad as a separate entry loaded only by consumers), and Studio does use the pad; (c) trim the pad's words and structure, which saves hundreds of bytes and would not hold for Slices 18 and 19.
- **F17-2 SC-002, circuit breaker.** Failed attempt 1 (both engines): a strict-mode locator clash, the board's pill and the entries list's row share the name "Story actions for 001-sample-story; Plan suggested"; corrected to the pill's class. Failed attempt 2 (both engines): `board.locator("li", { hasText: "Plan" }).first().locator(".sab-next")` found no element in 30 s, with the board open and the world, the Preview and Source and the pill all reached in the steps before it. The steps after it (Run on Plan, the letter's command, Cancel, the arrow-key and button arrangement of Studio's window) have not executed. **Root-cause hypothesis, not tested:** the first row of the board that contains the word "Plan" is not the Plan row (the board's rows carry sentences about other stages), so the lookup never reaches `.sab-next`; the Plan row is then found by its stage name in `<b>`. Whether it is that, or the timing of the board's unfold, was not established, and no third run was made.

#### Verification (partial; no mandatory gate has passed)

| Run | Command | Outcome |
|---|---|---|
| BC-02, attempt 1 | `npm test -- --workspace tests/browser -- test/arrange-interface.test.ts` | Chromium 6 of 6; WebKit 3 failed (failed attempts): the tab order by Tab and, twice, Escape after a pointer press |
| BC-02, attempt 2 | the same, after D17-3 | **12 of 12 passed** in Chromium and WebKit |
| SC-002, attempts 1 and 2 | `npm test -- --workspace tests/browser -- test/sc-002.test.ts` | **2 failed each time** (F17-2); stopped |
| Package and Studio, run 1 | `npm test -- --workspace packages/presentation --workspace apps/studio` | 5 failed: three guards that count the foundation's files and names (the new modules), the slim-cloud test's path set (the key's mark), and the registered-kind flaky `commands-agents.test.ts` (5 s timeout) |
| Package and Studio, run 2 | the same, after the three guards and the slim-cloud test were brought to the approved state (register) | package 794 of 794; Studio 1,451 of 1,452, the failure being `terminal-lifecycle.test.ts` "timed out waiting for an idle shell" |
| Those two server files | `npm test -- --workspace apps/studio -- test/terminal-lifecycle.test.ts test/commands-agents.test.ts` | 74 of 74 passed, no change: both registered in `FLAKY.md` |
| Documentation validator | `npm test -- --workspace public-documentation` | 116 of 116 |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | exit 0, exit 0 |

**Not run:** the slice's whole gate in one command (it includes SC-002 through `tests/browser`), BC-01 against the baselines and the Sandbox suite after this slice's changes. **New evidence:** `test/windows/arrange.test.tsx` (13 cases: the step equals the drag's rule; any number of presses leaves a valid rectangle; far edge then near edge; limits and their words; the keys; the wrapped rule shared with the cloud's drag; the key's names, place and absence from the foundation's own frame; no themed transition in the pad's rules); `tests/browser/test/arrange-interface.test.ts` (BC-02, six checks in each engine: the key's names, order and size; single-pointer steps with the pad holding still; stops at the limits equal to a real drag; the keyboard alone, with no key reaching the page; the cloud, open and wrapped, with its move-only pad).

#### Product obligations and records

- **PM-1:** the Documentation page `studio/terminals` stated "two round keys" and moving and resizing by header, body and rim only; it now names the third key, the pad and its keys, and says that document windows have it. No digest was refreshed; validator 116 of 116.
- **For Reconcile:** `product/studio.md` and `product/visual-world.md` (Limits: "Studio's window and cloud arrangement is settled" is now departed from by approval D-7), `technical/visual-world.md` (where the pad lives, the portal, the context), `technical/workspace-architecture.md` (`react-dom` in the foundation), `testing/test-infrastructure.md` (BC-02, SC-002).
- **Flaky:** two new rows in `FLAKY.md`. **No Issue registered.** Studio's `studio.js` budget is the open finding.

#### Completion

Not complete. Open: the Product Owner's disposition of F17-1 (and of D17-1 for notice), direction on F17-2, then SC-002 to pass, BC-01 and the whole gate. Implement is `Awaiting Approval`.

### Slice 17 completed (2026-12-25)

Checked at Reconcile against the records; no test was run again.

- **SC-002 (F17-2): passed in Chromium and WebKit**, 2026-12-25 12:27, in the Full Tests of Story [003](../003-terminal-activity-colors/04-reconcile.md) ([TEST-STATUS.md](../../../../../tests/status/TEST-STATUS.md)). The hypothesis was right: the lookup met the Specify row first. The test was corrected on 2026-12-21 under Issue `Q-037`, together with two stale expectations it had hidden, and the Product Owner accepted that the same day ([v3.0 registry](../../../v3.0/ISSUES.md)). Read against plan §8.3, the test covers the scenario with two small differences: it reaches the entries by focus and Enter instead of the arrow keys, and it does not assert that Source can be edited. `foundation-keys.test.ts` covers the arrow keys and `theme-change.test.ts` types in Studio's Source, in the same workspace.
- **The rest of the gate, in the same run:** BC-02 (12 checks) and BC-01 passed in both engines, as did `packages/presentation`, `apps/studio` and `apps/sandbox`. The run's one failure, an image-drop test, is not this Story's; the Product Owner accepted it with Story 003. Application code has not changed since.
- **17.4, Documentation:** `studio/terminals` states the third key, the pad, the 24 pixel step, the arrow keys, Shift with an arrow, Escape, the wrapped cloud's move-only pad and the same key on document windows; the glossary names the key. Both agree with the code's tests and with Fundamental. No page needed a change.
- **F17-1:** the Product Owner accepts the recorded size of `studio.js`, 1,607,754 bytes ([sizes](./verification/sizes.md)). Later Stories have changed the file since; their growth is not part of this record.

## Slice 21: Sandbox consumer case and the consumer journeys (2026-12-17)

**Complete at the Product Owner's adjusted scope** ([decision](#product-owner-decision-2026-12-17-first-release-priority)). Ran on Sonnet 5.5 (allocation: Sonnet, high effort).

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 21.1 Consumer case on public entries, with an import guard | The case draws `World` (contained, over a synthetic snapshot with the clock injected), a consumer `FloatingWindow` with `Preview` and the read-only `SourceView`, and the document colours from `basePalette`, from `@rdd-toolkit/presentation/{appearance,snapshot,world,windows,preview,source}` only. Every handler call is written to an ordered log on the page, which is how a person and the tests read what a consumer is told. Guard `apps/sandbox/test/consumerCase.test.ts`: the import rule with a planted sample per rule | `apps/sandbox/src/experiments/v2.2/002-shared-presentation/{index.tsx, consumer/{ConsumerCase.tsx, project.ts, mount.tsx, consumer.css}}`, `apps/sandbox/test/consumerCase.test.ts`, `apps/sandbox/README.md` |
| 21.2 Candidate and bridge cleanup | The bridge's extra `resizeRect` re-export is removed (nothing used it). The S1 reviews of the way back's colours and of the move and resize controls are removed with their implementation (Slices 16 and 17). **The carousel and contained-layout candidates are not removed**: they are the package-ready source of the unfinished Slices 18 and 19. They moved with their review furniture to the case `v3/005-shared-presentation-candidates` (index with the two remaining tabs, `candidate/`, `containedWorld.tsx`, `review.css`), so that the consumer case holds nothing but contract entries | `apps/sandbox/src/world.ts`, `apps/sandbox/src/experiments/v2.2/002-shared-presentation-candidates/` |
| 21.3 SC-001 and SC-003 browser tests | Both engines. `tests/browser/src/consumer-case.ts` builds the case from its own sources with the Toolkit's page builder and serves it under the strict policy | `tests/browser/{src/consumer-case.ts, test/sc-001.test.ts, test/sc-003.test.ts}` |

#### Decisions, deviations and findings

- **D21-1 SC-001's carousel "next" button is not run** (Slice 18, unfinished). The journey is started by the touch drag of the plan's own step 3, as pointer events with `pointerType: "touch"` in both engines (plan R-12); a synthesized pointer cannot be captured, so the test's helper makes the capture call of that one pointer a no-op. Nothing of the package is changed.
- **D21-2 SC-003's durations are measured in real time** from the world's own reports: add 684 ms, remove-and-advance 663 ms (plan: "about 680 and 620"). The bounds asserted are 640 to 760 ms and 580 to 720 ms. The release is cancelled by a reset 500 ms in: `release` starts and is cancelled with no `end`, the world stands at Ongoing's root at rest and tells nothing more for 1.5 s. Under forced reduced motion `live` starts and ends within 40 ms.
- **D21-3 AC-053** is held by `packages/presentation/test/fixture-classes.test.ts`: the five fixture classes of FR-056 each have a named source, are synthetic (no real path) and are used by named tests.
- **D21-4 The case's second route** `v3/005-shared-presentation-candidates` is not a new Story case; it keeps S1's approved designs for the unfinished slices (see the carried-forward table).
- **No Issue registered.**

#### Verification

| Run | Command | Outcome |
|---|---|---|
| Authoring of SC-001 | `npm test -- --workspace tests/browser -- test/sc-001.test.ts` (direct runs while writing) | 3 failures before the first pass, each a defect of the new test or case, none of the product: a 1 px border in the case's CSS (region 962 x 602), a Playwright assertion that Vitest does not have, and the assumption that the read-only source has `contenteditable="false"` (it is read-only by CodeMirror's state). Then one error that is a property of the stand-in touch (above). See the failed-attempts table |
| Gate | `npm test -- --workspace apps/sandbox --workspace packages/presentation --workspace tests/browser -- --exclude "**/sc-002.test.ts"` | **987 of 987 passed**, 2 min 10 s. `sc-002.test.ts` was excluded by the Product Owner's decision (F17-2 evidence preserved); it runs in the final full run |
| Documentation validator | `npm test -- --workspace public-documentation` | 116 of 116 |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | exit 0, exit 0 |

#### Product obligations and records

- **PM-1:** no Documentation page states anything of the Sandbox case. No digest refreshed.
- **For Reconcile:** `technical/build-and-tooling.md` and `testing/test-infrastructure.md` (the consumer case, the case builder and SC-001, SC-003); the Sandbox README is updated.
- **Show-Runner:** none configured.

## Slice 22: Remaining browser scenarios: environment, isolation and security (2026-12-17)

**Complete at the Product Owner's adjusted scope** ([decision](#product-owner-decision-2026-12-17-first-release-priority)). Ran on Sonnet 5.5 (allocation: Sonnet, high effort).

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 22.1 Isolation, style, CSP and identifier guards on sources and built entries, one planted sample per rule | Completes the rules of FR-042 beyond `guards.test.ts` (workers, navigation, a process, `import.meta`, dynamic import, a terminal or process), the rules of FR-035 (no style element, style-attribute string, `cssText`, `insertRule`; React style objects stay allowed), and the absent-identifier scan of FR-044 on each of the seven built entries' import closures. The list is generated from Studio's sources: every `/api/` endpoint and every hyphenated protocol message name (single words such as `preview` and `snapshot` are the package's own vocabulary and say nothing of the protocol), plus `node-pty`, `xterm`, `@xterm`, `WebSocket`; `@codemirror` and `@lezer` are refused in every entry but `./preview` and `./source`. The same file holds the marker rule (AC-040), the rule that `./preview` and `./source` reach each other's code never and any other entry's but the marker module, and that the five lightweight entries never reach the highlighting or library entries | `packages/presentation/test/isolation.test.ts` (39 cases) |
| 22.2 SC-004 | In the part this release has: a consumer's own clock goes from a twilight peak in day colours to full night; the frames change colour at once, nothing outside the drawing has a themed transition, the way back ends in the approved night sign and its lettering stays at 4.5:1 or more in both. **Not run (carried forward with Slices 18 and 19): the 320 px container at 200 % text, the ambient pause and the hidden-page steps.** The case now keeps the consumer's clock and gives it to the world and to its frames | `tests/browser/{test/sc-004.test.ts, src/way-back.ts}`; `bc-08.test.ts` imports the contrast arithmetic from `src/way-back.ts` (moved, R-2: no assertion changed) |
| 22.3 SC-005 and SC-006 | SC-005: every global that reaches outside the page instrumented before the page runs (network, storage, cookies, workers, beacons, databases); the navigation of SC-001; a snapshot that breaks `S1-version`; a valid snapshot whose drawing is made to throw (the one attribute only the world's objects carry is refused by the DOM); a valid snapshot again. SC-006: a hostile document in Preview and Source: raw HTML as text and no script run, an image never requested, a `javascript:` link that cannot be activated, an external link that opens only on a click with no `opener`, an internal link reported with its target and anchor, source unchanged by typing, paste and drop | `tests/browser/test/{sc-005,sc-006}.test.ts`, the consumer case's controls |

#### Decisions, deviations and findings

- **D22-1 SC-004's scope is reduced** to what exists, as the Product Owner directed; the omitted steps are listed in the carried-forward table (Slices 18 and 19) and in the test's own header. No requirement is claimed met by omission.
- **D22-2 The failing drawing of SC-005** is made by a test-only seam in the test, not in the case or the package: `setAttribute("data-object")` throws. An attribute patch of the polygon, path or rect kind failed the open country's fallback too, and `Math.atan2` failed the page outside the world's boundary: both were found by diagnosis before the test was written.
- **D22-3 One browser console error is expected in SC-005**, React's report of the caught planted failure; the test allows that message and no other.
- **D22-4 The browser suite's wall time** is **140 s for the whole workspace without `sc-002.test.ts`** (target: 5 minutes). The full run adds SC-002.
- **No Issue registered.**

#### Verification

| Run | Command | Outcome |
|---|---|---|
| Authoring (direct runs) | `npm test -- --workspace tests/browser -- test/sc-005.test.ts` and `sc-006.test.ts` | one failure each before the first pass: SC-005 asserted at once that the scene's objects were gone when the sentence appeared (Chromium; the objects leave a moment later: now polled); SC-006's hostile sample had a link destination with a space, which Markdown does not read as a link: the sample's destination corrected. Each passed at the next run |
| Gate | `npm test -- --workspace packages/presentation --workspace apps/studio --workspace apps/sandbox --workspace tests/browser -- --exclude "**/sc-002.test.ts"` | **2,484 of 2,484 passed**, 3 min 13 s. Includes BC-01 (Studio's layout equals its baseline, both engines, both sizes) and BC-02, so Slice 17's changes are shown not to break Studio's layout or its suites |
| Documentation validator | `npm test -- --workspace public-documentation` | 116 of 116 |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | exit 0, exit 0 |

#### Product obligations and records

- **PM-1:** none of the Documentation's pages states anything these tests cover. No digest refreshed.
- **For Reconcile:** `testing/test-infrastructure.md` (SC-004 to SC-006, the isolation file, the way-back helper).
- **Show-Runner:** none configured.

## Slice 23: Contracts document, size budgets and distribution integrity (2026-12-17)

**Complete at the Product Owner's adjusted scope** ([decision](#product-owner-decision-2026-12-17-first-release-priority)); the `studio.js` tolerance is exceeded and accepted by the Product Owner, so it is recorded here and not a stop. Ran on Sonnet 5.5 (allocation: Sonnet, high effort).

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 23.1 Contracts document and its equality test | `CONTRACTS.md` is final: no draft notice; the stale `./internal/shared` bullet (the route ended at Slice 15) removed; `./foundation`'s imports say React and React DOM (D17-1); `./windows` documents the move and resize key and its rules (`ARRANGE_STEP`, `arrangeRect`, `moveWrapped`, `ArrangeAction`); a section **"Not provided in this version"** lists what the Product Owner's decision left out (the carousel option, the narrow-container layout, `motion.ambient` and hidden-page suspension, touch beyond what SC-001 exercised, the accessibility audit); and the exact value and type names of each of the seven entries and the 102 palette keys, generated once from the build and held by the test from then on. The test reads the compiler's view of each entry's declarations and a Node import of each, and the palette against `base-palette.css`; it also checks that `THIRD-PARTY-NOTICES.md` lists every runtime dependency at its exact version under the MIT license | `packages/presentation/{CONTRACTS.md, test/contract-document.test.ts}` |
| 23.2 Size measurements against Slice 1's baseline, and the +10 % guards | Per-entry sizes recorded and guarded; Studio's before and after recorded ([sizes](./verification/sizes.md)) | `tests/browser/{src/sizes.ts, test/sizes.test.ts, baselines/sizes.json}`, `verification/sizes.md` |
| 23.3 Product package: assembly, third-party list, inventory delta, installed Studio checks | The inventory delta equals the actual difference (12 added, 3 relocated, none removed; every other component unchanged entry for entry), with a reason and an owning module per row; held by a new guard. The assembly, the third-party list and GT-X1 are the existing distribution suites, run in full; the installed Studio checks that need no browser are among them | `tools/distribution/test/inventory-delta.test.ts`, `verification/inventory-delta.md` |

#### Decisions, deviations and findings

- **D23-1 `studio.js` is 1,607,754 bytes, +2.03 % against Slice 1 (400 over the +2 % tolerance), and the Product Owner accepted the overrun for this release.** The measurement is repeated here, byte-identical to Slice 17's (no Studio source changed since). The tolerance itself was not changed; Slices 18 and 19, estimated to add to it, are not in this release. `studio.css` is inside (772 bytes left).
- **D23-2 The size method differs from Slice 4's** for `./appearance` (34,510 bytes minified in a consumer's page, against 42,619 in an unminified library build): the new one is what a consumer receives. Stated in the record.
- **D23-3 The guard on the register is not declared in `tools/distribution`'s `rddTest.extraReads`.** It reads the Story's folder, which a version transition moves, so a path declaration would go stale, and a directory declaration would select the distribution suites (about 5 minutes) for every edit of a Story record. The guard finds the folder by the Story's name; `--affected` will not re-run it for an edit of the register alone, and a full run does.
- **D23-4 The size guards are measured with Vite builds in `tests/browser`** (no browser launched), because that workspace already holds the page builder and the dependencies. Three seconds for all of them.
- **D23-5 The contract document's lists were generated once and are maintained by hand**: the test is what makes them true. An added name is a compatible change and must be added in the same change.
- **No Issue registered.**

#### Verification

| Run | Command | Outcome |
|---|---|---|
| Gate | `npm test -- --workspace packages/presentation --workspace tools/presentation --workspace tools/distribution --workspace tests/browser -- --exclude "**/sc-002.test.ts"` | **1,945 of 1,945 passed**, 9 min 21 s (distribution suites 285 s, the browser workspace 142 s). The tests of this slice passed at their first run |
| Typecheck, lint | `npm run typecheck`, `npm run lint` | exit 0, exit 0 (one lint error in the new guard, an unused binding, corrected before the gate) |

The Documentation validator was last run at Slice 22 (116 of 116); this slice changed no Documentation file and no Documentation source.

#### Product obligations and records

- **PM-1:** no Documentation page or source changed; `public-documentation` is not affected by the contract document. No digest refreshed.
- **For Reconcile:** `technical/workspace-architecture.md` (the package's contract document and its test, the size record), `technical/distribution.md` and `product/distribution.md` (the inventory delta), `testing/test-infrastructure.md` (the sizes and delta guards).
- **Show-Runner:** none configured.

## Slice 24: Verified local presentation artifact and Studio comparison (2026-12-17)

**Automated part complete at the Product Owner's adjusted scope; the parent slice stays open for 24.3, the Product Owner's manual comparison** ([decision](#product-owner-decision-2026-12-17-first-release-priority)). Ran on Sonnet 5.5 (allocation: Sonnet, high effort). The evidence pack is [verification/c1-evidence.md](./verification/c1-evidence.md).

#### Code checkpoints

| Sub-slice | Done | Files |
|---|---|---|
| 24.1 Full recorded suite | `npm test`, the whole repository, authorized to 20 minutes: **6,610 executed, 6,603 passed, 7 failed** in 17 min 57 s (below). Recorded in `tests/status/TEST-STATUS.md` by the reporter | `tests/status/TEST-STATUS.md` (generated) |
| 24.2 `produce-local`, provenance and final compatibility run; evidence pack | A local artifact from the working tree, provenance (i) and (ii) run by the same command, integrity checked independently, privacy scan clean; Landing's actual gates, installation and `prepare` run read-only over it, the committed releases and three fixture releases (compatible: see the record); the evidence pack, the by-hand record and the coordination handover written | `verification/{c1-evidence.md, landing-compat-c1-2026-12-17.md}`, `handover-landing-coordination.md`, `tests/status/TEST-STATUS-by-hand.md`, `tests/status/FLAKY.md` |
| 24.3 The Product Owner compares Studio before and after; VoiceOver if wanted | **Done at the Product Owner's chosen scope (2026-12-17):** an exploratory review, not the scripted comparison; VoiceOver and a real device not performed | `tests/status/TEST-STATUS-by-hand.md` |

#### Decisions, deviations and findings

- **F24-1 The full run's 7 failures are two kinds, and none is a regression of existing product functionality.** (a) `sc-002.test.ts`, both engines: the preserved F17-2 evidence, the same locator as before, failing before the arrange steps; not fixed, by the Product Owner's decision. (b) Five tests under the load of an 18-minute run: four timeouts at 5,010 to 5,185 ms in `packages/core` (`adoption-faults`, `validation-access`, `update-concurrency`, `initialization-faults`) and the `apps/cli` document scenario SC-003 waiting 15.6 s on a real Studio. All five passed in one isolated rerun (84 of 84 with the rest of those files), no change; registered in `tests/status/FLAKY.md` (the `initialization-faults` case is a recurrence of a registered family). Every existing core regression suite otherwise passed in full: Studio 1,452, distribution 670, methodology 286 (7 skipped as at the baseline), Core 1,210 less the four, CLI 808 less the one, agents, schemas, the Documentation validator 116, the reporter's own 52, and `tools/presentation` 314.
- **F24-2 The compatibility run was partial, then completed (Product Owner's direction of 2026-12-17).** The release tool's sources changed after the first record (Slices 10 to 15), so the gate refuses that record, and its scripts were gone. Slice 24 first ran Landing's gates over the final local artifact and the committed releases (a record whose `Result` was deliberately not `compatible`), then, at the Product Owner's direction ("complete only the outstanding compatibility verification"), rebuilt the run: three fixture releases produced by the final tool from the final package in a scratch copy, Landing's offline installation and `prepare` for every release and the local artifact, and four negatives. **Result: compatible** ([record](./verification/landing-compat-final-2026-12-17.md)); every release passes, the committed releases keep their results, Landing's `HEAD` is unchanged and nothing in it was written. Remaining and not repeated: Landing's tarball-level negatives (same Landing revision as the earlier record) and Landing's own build and tests.
- **F24-3 The coordination handover is corrected** where it promised the consumer things this release does not provide (the carousel option, the ambient pause, suspension while hidden, 320 px verification, the audit), and names the entries as built.
- **F24-4 Implement does not become `Completed`.** Slices 17 to 20 are open by the Product Owner's decision and 24.3 is the Product Owner's. The hub says `Awaiting Approval`.
- **No Issue registered.**

#### Verification

| Run | Command | Outcome |
|---|---|---|
| Full run | `npm test` (16:07 to about 16:25, load 5 to 8) | 6,610 executed: **6,603 passed, 7 failed** (F24-1); 7 not executed (skipped in `tools/methodology` as at the baseline). Per workspace: Core 1,210 passed of 1,214; CLI 808 of 809; Studio 1,452 of 1,452; `tests/browser` 109 of 111 (SC-002); `tools/distribution` 670; `tools/presentation` 314 |
| Isolated rerun | `npm test -- --workspace packages/core --workspace apps/cli -- adoption-faults validation-access update-concurrency initialization-faults studio-document-scenarios` | **84 of 84 passed**, 40 s |
| Local artifact | `produce-local --out <scratch> --presentation new` | produced in 5.8 s; integrity, contents and privacy checked ([evidence pack](./verification/c1-evidence.md)) |
| Landing's gates, read-only | scratch script over the local artifact and `presentation-1` to `presentation-5` | the committed releases keep their results; the local artifact passes both phases; Landing unchanged |
| Complete compatibility run (no test suite re-run) | fixture releases `presentation-6` to `-8` produced in a scratch copy; Landing's `precheck`, `adopt --install-only` (`--offline`) and `prepare` on 9 releases; 4 negatives | **compatible** ([record](./verification/landing-compat-final-2026-12-17.md)) |

#### Product obligations and records

- **PM-1:** the Documentation validator passed in the full run (116 of 116). Drift of the pages whose sources moved is expected and is Reconcile's; no digest refreshed.
- **PM-2:** `local` only; no ledger entry, approval, tag or release directory; no Git operation.
- **Show-Runner:** none configured.

#### Completion

The automated part of Slice 24 is done. 24.3 was first waived, then performed by the Product Owner on 2026-12-17 as their own exploratory review of the running Studio, and closed as done on their word; a side-by-side comparison with the baseline, VoiceOver and a real touch device were not performed. Implement was closed at the accepted release scope on 2026-12-17 (hub: `Completed`).

## Implement closure and the internal release approval (2026-12-17)

The Product Owner accepted the final Landing compatibility evidence and the adjusted-scope implementation, closed Implement at that scope, waived the manual Studio comparison and VoiceOver for this release (they remain recorded as not performed), and approved the internal ordered presentation release only. Slices 17 to 20 and 24.3 stay unchecked or open in [03-tasks.md](./03-tasks.md) for the existing version-transition mechanism; nothing unfinished is marked complete. Reconcile is not started.

### Approval PA-008: internal-release of presentation-6

- **Type:** internal-release
- **Release:** presentation-6
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-17
- **Decision:** "Prepare the internal ordered presentation release using the existing release mechanism and the valid compatibility record. The PO approves the internal release only. Perform the necessary commit, tag and internal release operations autonomously. Do not push or produce a public-presentation release."
- **Scope:** "The internal release only: presentation-6, with no push and no public-presentation release."

Recorded from the Product Owner's message of 2026-12-17; no word of the decision is changed, and its paragraphs are joined with single spaces.

## Approval of the internal release presentation-7 (2026-12-17)

The Product Owner accepted the Reconcile changes and the existing local commits, and approved the internal release `presentation-7` with Documentation `1.3.0` and the unchanged presentation artifact of `presentation-6`.

### Approval PA-009: internal-release of presentation-7

- **Type:** internal-release
- **Release:** presentation-7
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-17
- **Decision:** "PO approves internal release presentation-7 with Documentation 1.3.0 and the unchanged presentation artifact from presentation-6. Execute the existing ordered release procedure, including the necessary approval record, commit, tag and release verification. Do not push, modify Landing, or produce presentation-8 yet."
- **Scope:** "The internal release only: presentation-7, with no push and no public-presentation release."

Recorded from the Product Owner's message of 2026-12-17; no word of the decision is changed.

## Approval of the public-presentation release presentation-8 (2026-12-17)

### Approval PA-010: public-presentation of presentation-8

- **Type:** public-presentation
- **Release:** presentation-8
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-17
- **Decision:** "I approve presentation-8 as a public-presentation release, carrying Documentation 1.3.0 and Presentation 1.0.0 from presentation-7 at the accepted delivery scope."
- **Scope:** "This decision authorizes eligibility for presentation on the public website only. It is not npm publication, repository publication or product release authorization."

### Approval PA-011: internal-release of presentation-8

- **Type:** internal-release
- **Release:** presentation-8
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-17
- **Decision:** "Produce presentation-8, verify the release, complete the delivery-chain record and finalize the Landing handover. Do not publish to npm, change repository visibility, modify Landing or push yet."
- **Scope:** "The production of presentation-8 and its verification only, with no npm publication, no change of repository visibility, no change to Landing and no push."

PA-010 is the Product Owner's verbatim approval. PA-011 is recorded from the same message's instruction to produce the release (the release procedure needs the internal approval entry beside the public decision, as for `presentation-5`); no word of either is changed. Pre-publication verification: [verification/pre-publication-presentation-8.md](./verification/pre-publication-presentation-8.md#pre-publication-verification); currency assessment: [04-reconcile.md](./04-reconcile.md#documentation-currency-check).

## Approval of the internal release presentation-9 (2026-12-17)

### Approval PA-012: internal-release of presentation-9

- **Type:** internal-release
- **Release:** presentation-9
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-17
- **Decision:** "Approved: presentation-9 as an internal release."
- **Scope:** "Landing has confirmed that internal releases support local development, verification, protected builds and the existing password-protected deployment. Public deployment is not needed at this stage."

Recorded from the Product Owner's message of 2026-12-17; no word of the decision or the scope is changed. It is an `internal` release only: no public-presentation decision exists for `presentation-9`, and none was requested.

What the release is expected to hold (prepared by the agent from the working tree; not part of the decision, and the release tool decides the versions):

- The presentation package with the correction of Landing's `Q-010` (the world's words readable by a consumer's contrast scan: `onPlate`, the opaque chip surface, explicit colours on the entry controls), the optional terminal-name editing of the terminal cloud's header (`Heading.name`, `rename`) and the document window's Copy control (`DocumentView.onCopy`). Expected version `1.1.0` (a change of `dist/**`; the three contracts stay at major 1).
- The public Documentation with the two sentences added to `studio/knowledge` and `studio/terminals`. Expected version `1.4.0`.
- RDD Studio's changes at the same revision (not in either tarball; the provenance step builds Studio's page against the package): inline terminal renaming (the `label` message), the removal of the Change Effort control, and the Copy file content button.

Verification before the decision was recorded: the combined run of 2026-12-17 (typecheck, lint and `npm test` for every workspace) recorded 6,681 executed tests, 6,675 passed and 6 failed. Five failures are the pre-existing ones, none caused by this release's changes: `tests/browser` `sc-002` in both engines (the Landing-journey scenario, open as F17-2) and three tests of `tools/presentation` `manifest-activation.test.ts` (they assert that no committed ledger line holds `studioBuiltFrom`, which has not been true since `presentation-6`; `tools/presentation check` reports the releases root consistent). The sixth, `apps/studio` `terminal-stream.test.ts` flow control ("timed out waiting for the flood to start"), had failed twice earlier on 2026-12-17 on older revisions with the same message, and passed when rerun alone. No test was changed, skipped or weakened. Public Documentation currency is not assessed for this release: 24 pages show drift in `tools/presentation impact`, which an internal release records (as for `presentation-6`) and a public-presentation release would refuse.

## Approval of the internal release presentation-10 (2026-12-18)

### Approval PA-013: internal-release of presentation-10

- **Type:** internal-release
- **Release:** presentation-10
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-18
- **Decision:** "I approve the consolidated presentation package corrections for Q-011, Q-012, PF-2 and PF-3 for inclusion in presentation-10 as an internal release."
- **Scope:** "Prepare the release using the existing established presentation release workflow. Accept the completed verification results. Do not rerun the full test suite or investigate the five pre-existing failures as part of this delivery. Record the release approval and verification evidence. Determine the correct artifact versions and whether the Documentation artifact should be carried forward. PF-2 remains subject to confirmation in Landing after adoption. Do not introduce additional fixes, modify unrelated Stories, or perform any Git operations."

Recorded from the Product Owner's message of 2026-12-18; no word of the decision or the scope is changed. It is an `internal` release only: no public-presentation decision exists for `presentation-10`, and none was requested. The identifiers `Q-011`, `Q-012`, `PF-2` and `PF-3` are **Landing's** (its Story 005 findings, [Landing `ISSUES.md`](../../../../../../rdd_toolkit_landing/knowledge/ongoing/v1/ISSUES.md) and its Story 005 log); they are not the Toolkit's Issues `Q-011` and `Q-012` of this version's `ISSUES.md`, which concern two timing tests and are not touched. No Toolkit Issue was registered: the correction was a Direct Fix of the Bug Fix Lifecycle.

What the release is expected to hold (prepared by the agent from the working tree; not part of the decision, and the release tool decides the versions):

- **The presentation package, new: expected `1.2.0`.** A change of `dist/**` and of `CONTRACTS.md` with the three contracts still at major 1 is the next minor of the rule in [MANIFEST.md §4b](../../../../../presentation-releases/MANIFEST.md) (the latest produced artifact is `1.1.0`, of `presentation-9`). The changes:
  - `Q-012`: every SVG text of the world names the surface it lies on (`onPlate`), in every place and with each entry selected: the action signs, the document plaques and billboards, the Story cards, the version permit and its stamps, the records, the Release and Actions tabs, the repair plaster, the fruit tree, the way-back sign and the rocket. Ink that did not reach 4.5 to 1 on its plate (the notice board's name on dimmed wood, the stamped words and the Release tab at night or at dusk) is now the nearest colour that does. The breadcrumb chips are opaque and their slash is drawn (`.wl-sep`), and the list of versions that the rocket opens has an opaque surface.
  - `Q-011`: eighteen keys, `document-token-<role>-<light|dark>`, added to `basePalette` and so to `base-palette.css` (102 keys become 120): the nine syntax colors Studio gives code in Preview and Source, with Studio's values unchanged. Adding a key is compatible (`CONTRACTS.md`, Compatibility).
  - `PF-2`: a `place` that is one of the places the world has reported and that the consumer has not yet handed back is the consumer's acknowledgment and moves nothing; under reduced motion two reports could be on their way at once, and a late echo of the first moved the world back from the second, the two answering each other. Reproduced in dev mode with a lagging consumer; the exact Landing configuration that raised React's update-depth error was not reproduced, so **the confirmation in Landing after adoption is outstanding, by the Product Owner's decision**.
  - `PF-3`: `go`, `place` and `defaultPlace` reach an existing, known, empty folder (such as `v2/stories`), a level the user still cannot enter; a place that stands in such a folder is kept when the state changes and the folder is still empty.
- **The public Documentation: carried forward, byte for byte, `1.4.0` of `presentation-9`.** Nothing under `public-documentation/` changed since `presentation-9` (`content/`, `media/`, `documentation.json` and the sources of its compiled `dist` are as they were), so [MANIFEST.md §4](../../../../../presentation-releases/MANIFEST.md) gives no new artifact and the previous one is carried forward. The correction changed two Fundamental pages that pages of the Documentation may declare as sources; an internal release records that drift (as for `presentation-6` and `presentation-9`) and a public-presentation release would refuse it.
- **RDD Studio** at the same revision is not in either tarball; the provenance step builds Studio's page against the package. Studio's own code is unchanged by this correction (its page tests, 1,579, pass against the corrected package).

**Verification accepted by the Product Owner** (recorded, not rerun): after the correction, `npm run typecheck` and `npm run lint` passed for every workspace; then one recorded `npm test` of 2026-12-18 over `packages/presentation`, `tests/browser`, `tools/presentation` and `apps/studio` ([`tests/status/TEST-STATUS.md`](../../../../../tests/status/TEST-STATUS.md): **2,900 executed, 2,895 passed, 5 failed**). Per workspace: `packages/presentation` 856 of 856; `apps/studio` 1,579 of 1,579; `tests/browser` 149 of 151; `tools/presentation` 311 of 314. The five failures are the pre-existing ones, none caused by this correction: `tests/browser` `sc-002` in both engines (the Landing-journey scenario, open as F17-2) and three tests of `tools/presentation` `manifest-activation.test.ts` (they assert that no committed ledger line holds `studioBuiltFrom`, which has not been true since `presentation-6`). The first attempt of this run was not recorded: the reporter refused it because documentation changed while it ran (`The working tree changed while tests were running`), and eight failures it had found (the package's Node export count, which the new internal helper changed, and seven tests that parsed a text's exact `style` attribute) were corrected before the second run, which is the recorded one. New regression coverage, each shown to fail with its correction reverted: `tests/browser` `world-contrast.test.ts` (every SVG text of seven places, in each selection and at four hours, and the rocket's list), `world-interface.test.ts` (`PF-2` under forced and preferred reduced motion, and `PF-3` by `go`, `place` and `defaultPlace`), and the package's `guards.test.ts` (no SVG `<text>` without `onPlate`) and `base-palette.test.ts` (the nine syntax colors equal what Studio's window gives `--tok-*`). Three assertion changes, entered in the assertion change register below: `base-palette.test.ts` counts 120 keys (was 102), and the markup patterns of `way-back.test.tsx` and `redrawn.test.tsx` allow the declarations that follow `fill` in a text's `style`; no test was deleted, skipped or weakened. Public Documentation currency is not assessed for this release.

## Delivery-chain record (FR-060, AC-059; 2026-12-17)

| Step | What | Result |
|---|---|---|
| 1. Verified local artifact | `produce-local --presentation new`, provenance, full run, Landing's gates | Done (Slice 24; [evidence pack](./verification/c1-evidence.md)) |
| 2. Internal release | `presentation-6` (PA-008), `presentation-7` (PA-009) | Done. `presentation-6`: Documentation 1.2.0 and presentation 1.0.0, source `a1bf7b2`; `presentation-7`: Documentation 1.3.0 new, presentation carried byte for byte, source `6b164d2` |
| 3. Public-presentation decision | PA-010, verbatim, with the [currency assessment](./04-reconcile.md#documentation-currency-check), the [pre-publication verification](./verification/pre-publication-presentation-8.md#pre-publication-verification) and the editorial statement | Given 2026-12-17 |
| 4. Public-presentation release | `presentation-8` (PA-010, PA-011), source `7172c2a`, carries both artifacts from `presentation-7` byte for byte (Documentation integrity `sha512-OphNB0GC…`, presentation `sha512-m+SkYlq9…`), `studioBuiltFrom` equal to the presentation artifact | **Produced and committed** (`check` consistent; both tarballs identical to `presentation-7`'s) |
| 5. Final verification and handover | Read-only verification above; [handover](./handover-landing-coordination.md) finalized | Done at the accepted delivery scope |

Not done, by decision: no push (the `presentation-*` tags are local-only; the remote lists none), no npm publication, no change of repository visibility, no change to Landing. The compatibility record ([final](./verification/landing-compat-final-2026-12-17.md)) was reused, not repeated; Landing's gates were run on fixtures of the same shape (internal, Documentation-only, public-presentation) and on the local artifact, not on `presentation-6` to `-8` themselves.

## Failed attempts

Counted against the circuit breaker (rule R-5). A new session, agent or model does not reset a count.

| Date | Slice | Test | Failed attempts | Outcome |
|---|---|---|---:|---|
| 2026-12-17 | 1 | `tools/distribution` `test/session-matcher.test.ts` > finds the controlled leftover by its ASCII fragment… | 1 | Environment-dependent (UTF-8 locale of the launching wrapper), not flaky; passed at the first rerun in the ordinary shell with no change. Closed |
| 2026-12-17 | 2 | `packages/core` `test/boundary.test.ts` > record reader sources > import no filesystem module … only project.ts adds the project port and the manifest reading | 1 | A file-listing guard that did not yet name `records/read.ts`; re-pointed under R-2 (register). Passed at the one rerun. Closed |

| 2026-12-17 | 6 | `public-documentation` `test/declarations.test.ts` > coverage of declared sources by affected selection (GT-D8): both cases | 1 | The moved `Cloud.tsx` was not covered by `rddTest.extraReads`; repaired with the PM-1 path repair. Passed at the one rerun. Closed |

| 2026-12-17 | 7 | `packages/core` `test/observation-watch.test.ts` > watchRoot > reports the creation and the renaming of the area | 1 | The registered flaky test of `Q-012`, in untouched code; passed at the one rerun with no change to it. Recurrence recorded in `FLAKY.md`. Closed |
| 2026-12-17 | 7 | The gate's recording (no test): duplicate test identity in the new `snapshot.test.ts` | 1 | Two generated cases had one title; corrected. Recorded at the one rerun. Closed |

| 2026-12-17 | 9 | `packages/presentation` `test/foundation/boundary.test.ts` > the foundation's files > are the foundation's modules … | 1 | A file-listing guard that did not yet name the new `foundation/browser.ts` (F8-1); extended under R-2 (register). Passed at the one rerun, gate attempt 2. Closed |
| 2026-12-17 | 9 | `apps/studio` `test/terminal-stream.test.ts` > flow control > holds the program back while the page does not acknowledge … (F8-1 regression run, not the gate) | 1 | `timed out waiting for the flood to start` at load average 7.1, in code this slice does not touch; passed at the one rerun of the file in isolation with no change. Classified flaky and registered in `FLAKY.md`. Closed |
| 2026-12-17 | 10 | `tools/presentation` (additional run, not the slice's gate), run 1: 11 cases whose fixtures assumed `./world` is a stub | 1 | Fixture assumptions that Slice 10's approved change ended; corrected (register). 8 passed at run 2 |
| 2026-12-17 | 10 | The same, run 2: `presentation-build.test.ts` "refuse a stub marked Provided" and "refuses a stub that the contract document calls provided…" (second failure of both), and `presentation-release.test.ts` "records the page that a build from the tarball reproduces…" (reached its body for the first time) | 2 | Different causes from run 1. The two stub cases had found a real regression in the tool (D10-3); the third listed one stylesheet where there are now two. Both established and corrected; all 314 passed at run 3. The slice's mandatory gate was not involved (it passed at its first attempt), and the batch's stop condition names a failed mandatory gate, so implementation continued; reported to the Product Owner. Closed |
| 2026-12-17 | 11 | `tests/browser` `bc-12.test.ts`, both engines (gate attempt 1) | 1 | Asserted the foundation's export count, 211; Slice 11 adds two names (D11-4). Count corrected (register). Passed at the one rerun. Closed |
| 2026-12-17 | 11 | `apps/studio` `session.test.ts` > differs between launches… (gate attempt 1) | 1 | A random 43-character key happened to contain the three-digit process id `126`. Untouched code; passed at the one rerun with no change. Registered in `FLAKY.md`. Closed |
| 2026-12-17 | 11 | `apps/studio` `terminal-stream.test.ts` > flow control > prepares at most two snapshots at a time… (gate attempt 1) | 1 | `timed out waiting for the prompt` at load average 19.6, in untouched code; passed at the one rerun with no change. Registered in `FLAKY.md`. Closed |
| 2026-12-17 | 14 | `npm run typecheck` (part of the slice's gate under R-3): `apps/cli/test/{document-wire.ts, studio-document-scenarios.test.ts}` | 1 | Both imported Studio's render model by path, which had moved; re-pointed to the entry under R-2 (register; plan §5 names these two files). Passed at the one rerun. Closed |
| 2026-12-17 | 15 | `tools/presentation` (additional run, not the slice's gate): "brings no package but React and React DOM…", "generates a package.json with the peers and the exports…", "refuses a stub that the contract document calls provided…" | 1 | Two asserted the absence of runtime dependencies, which PD-1 ends; one stubbed `./world`, which `./commands` now imports types from. Brought to the approved state (register); all 314 passed at the one rerun. Closed |
| 2026-12-17 | 16 | `packages/presentation` `test/guards.test.ts` > the built output > keeps ./foundation to its own folder … (gate attempt 1) | 1 | The closure count (81) did not yet include the new `look/wayBack.ts`; extended under R-2 (register). Passed at the one rerun. Closed |
| 2026-12-17 | 16 | `packages/presentation` `test/foundation/way-back.test.tsx` > leave the poles and their footings as they were, in each theme (gate attempt 1) | 1 | The new test named the wrong dark pole color (`#8f93c4`, another sign's); corrected to the sign's `#b0b4de`. Passed at the one rerun. Closed |
| 2026-12-17 | 16 | `tests/browser` `bc-08.test.ts`, WebKit: the consumer page and Studio at full day, full night and a twilight peak (gate attempt 1, 4 cases) | 1 | `locator.hover()` on an SVG `text`: WebKit does not hit-test it as the text. The check moves a real pointer over the board's face. Passed at the one rerun, both engines. Closed |
| 2026-12-17 | 16 | `apps/studio` `terminal-stream.test.ts` > flow control > holds the program back while the page does not acknowledge … (gate attempt 2) | 1 | `Test timed out in 60000ms` at load average 21, in untouched code; passed in isolation, 6 of 6, with no change. A recurrence of the row registered in `FLAKY.md` at Slice 9. Closed |
| 2026-12-17 | 17 | `tests/browser` `arrange-interface.test.ts`, WebKit: the keyboard-alone case, the terminal cloud case and the wrapped-cloud case | 1 | Tab does not move among buttons by default in WebKit; and a pointer press leaves the focus on the page, so Escape missed the pad (D17-3). The pad is focusable; the tab order is asserted by the buttons' order in both engines and by Tab in Chromium. Passed at the one rerun, 12 of 12. Closed |
| 2026-12-17 | 17 | `packages/presentation` `test/{entries,guards}.test.ts`, `test/foundation/boundary.test.ts` (run 1), and `apps/studio` `test/page/world/slim-cloud.test.tsx` > shows a terminal that was already running as the open slim cloud at once … (run 1) | 1 | Counts and a file list that did not yet name the three new modules and six new names; the slim cloud's path set now holds the mark of the new key's drawing. Brought to the approved state (register). Passed at the one rerun. Closed |
| 2026-12-17 | 17 | `apps/studio` `test/commands-agents.test.ts` > the shipped Codex adapter > is sent rdd-implement … (run 1) and `test/terminal-lifecycle.test.ts` > closing a session > closes an idle shell and an ended one … (run 2) | 1 each | `Test timed out in 5000ms` and `timed out waiting for an idle shell`, in code this slice does not touch; both passed in isolation with no change. Registered in `FLAKY.md`. Closed |
| 2026-12-17 | 17 | `tests/browser` `sc-002.test.ts` > a Studio journey on a synthetic project, in chromium and in webkit | **2 (both engines, each run)** | Attempt 1: the pill's name is shared by the entries list's row (strict-mode locator clash), corrected. Attempt 2: the board's Plan row lookup found no `.sab-next` in 30 s. **Stopped at the second failure** (circuit breaker, rule R-5); no third run. Open: Product Owner direction (F17-2) |

| 2026-12-17 | 21 | `tests/browser` `sc-001.test.ts`, both engines, while the test was being written (direct runs, not the gate) | 3 before the first pass | Each a defect of the new test or of the case's own page, none of the package: the region's 1 px border (962 x 602), `toBeVisible` (a Playwright matcher, not Vitest's), and a `contenteditable="false"` assumption about a state-based read-only view; then an uncaught `NotFoundError` from capturing a synthesized pointer, answered in the test's helper (D21-1). **This went past the two-attempt rule for a new test**: the rule was applied to the gate and not to the writing of a test that had never passed; recorded for the Product Owner. The gate passed at its first run. Closed |

| 2026-12-17 | 22 | `tests/browser` `sc-005.test.ts` (Chromium) and `sc-006.test.ts` (both engines), while the tests were being written | 1 each | SC-005: the scene's objects were asserted gone at the moment the sentence appeared (now polled); SC-006: the hostile sample's `javascript:` link destination contained a space (corrected). Each passed at the next run. Closed |

| 2026-12-17 | 24 | The full `npm test`: `packages/core` `adoption-faults`, `validation-access`, `update-concurrency` and `initialization-faults` (one case each); `apps/cli` `studio-document-scenarios` SC-003 | 1 each | Timeouts under the load of the full run; each passed at the one isolated rerun with no change. Registered in `FLAKY.md`. Closed |
| 2026-12-17 | 24 | `tests/browser` `sc-002.test.ts`, both engines (the full run) | **3rd occurrence** (see Slice 17's row: two failed attempts in 2 runs) | The same locator as attempt 2, in the full run, which includes every test file. Not rerun and not fixed, by the Product Owner's decision of 2026-12-17: the evidence is preserved, and the failure is in the test's own locator, not in Studio or the package. Open |

Slice 8: the gate passed at its first attempt; no circuit-breaker count was opened (lint failed once on an unused import, corrected and reverified).

Slices 3, 4 and 5: every gate passed at its first attempt. No circuit-breaker count was opened. Slice 6: the gate passed at its first attempt; the Documentation validator needed its one rerun.

## Assertion change register

Edits to existing test assertions or guard file lists (rule R-2).

| Slice | Test | Before | After | Approved basis |
|---|---|---|---|---|
| 2 | `packages/core/test/boundary.test.ts` > record reader sources > "import no filesystem module …" | Only `records/project.ts` may import the port and manifest modules (`PORT_IMPORTS`) | `records/project.ts` and `records/read.ts` may (`READER_FILES`); title updated. The pure modules' rule is unchanged | R-2 re-point: the approved split moved those imports, unchanged, from `project.ts` into `read.ts` (plan-contracts §7.2) |
| 2 | `packages/core/test/boundary.test.ts` > record reader sources > "keep the pure modules independent of the file-level reader" | No module of `src/records` but `project.ts` imports `project.js` | No module of `src/records` but the two reader files imports `project.js` or `read.js`; title updated | R-2 re-point, extended to the moved half so that the pure modules stay independent of the whole reader |
| 2 | `tools/distribution/test/inventory.test.ts` > "declares the … entries …" | 209 entries; `core: 47`, `methodology: 29`; title lists the Stories up to v2/013 | 216 entries; `core: 52`, `methodology: 31`; title adds "Story v3/005 (TD-1) adds seven first-party modules …" | TD-1 and FR-054, AC-050 (Revision 4): first-party modules the extraction requires; each in the inventory delta |
| 2 | `tools/distribution/test/assembly.test.ts` > "assembles the … declared entries …" | 209 files and entries; runtime closure 149 | 216 and 216; runtime closure 156 (the seven new modules are all runtime) | TD-1, as above |
| 2 | `tools/distribution/test/publication.test.ts` > "stages Studio's page byte for byte …" | `files 209` | `files 216` | TD-1, as above |
| 3 | `packages/agents/test/boundary.test.ts` > "names a flag only for the declared model, effort and conversation identity …" | The per-file flag lists are keyed by `src/claude-code.ts` and `src/codex.ts` | Keyed by `src/claude-code-invocation.ts` and `src/codex-invocation.ts`, with the same lists; every other source, the two adapters included, is still held to naming none | R-2 re-point: the declarations moved verbatim (plan-contracts §7.3) |
| 3 | `tools/distribution/test/inventory.test.ts` > "declares the … entries …" | 216 entries; `agents: 8` | 221 entries; `agents: 13`; the title names the five agents modules | TD-1, FR-054, AC-050: five first-party modules, each in the inventory delta |
| 3 | `tools/distribution/test/assembly.test.ts` > "assembles the … declared entries …" | 216 files and entries; runtime closure 156 | 221 and 221; runtime closure 161 | TD-1, as above |
| 3 | `tools/distribution/test/publication.test.ts` > "stages Studio's page byte for byte …" | `files 216` | `files 221` | TD-1, as above |
| 4 | `apps/studio/test/boundary.test.ts` > foundation import rule (`foundationImportViolations`) | React and the foundation's own files | The same, plus `@rdd-toolkit/presentation/appearance` | Plan §5 M2: the planned, guarded exception until the foundation moves into the package (Slice 6) |
| 4 | `apps/studio/test/boundary.test.ts` > city modules' allowed imports (`cityImportViolations`) | Allows `../shared/targets.js` and `../shared/command-contract.js` | Allows `@rdd-toolkit/presentation/internal/shared` in their place | R-2 re-point: the two modules moved (plan-contracts §7.2, §7.3) |
| 4 | `packages/core/test/browser-entry.test.ts` > `BROWSER_WORKSPACES` | A table of two specifiers written in the guard | The same guard over the one table `packages/presentation/scripts/browser-specifiers.json` | Product Owner decision on D2-2 (2026-12-17): one authoritative mapping table |
| 4 | `packages/agents/test/invocation-entry.test.ts` (added by Slice 3) > closure modules and entry exports | Five modules; five exported names | Six modules; fifteen names: `command-contract.ts` and its exports joined the entry | Plan-contracts §5.3, §7.3; the move D3-1 left to Slice 4 |
| 4 | `tools/distribution/test/inventory.test.ts` > "declares the … entries …" | `core: 52`, `agents: 13`, `studio: 61` | `core: 54`, `agents: 14`, `studio: 58`; total unchanged at 221; title names the relocations. One test case added: no presentation path in the inventory | TD-1, FR-001, FR-054, AC-050: three relocations, each in the inventory delta |

| 6 | `apps/studio/test/boundary.test.ts` > "keeps the page free of service workers …" (the page's file names) | 149 names, 79 of them the foundation's | The 70 names of Studio's page | R-2 split: the 79 names, with the same per-file checks, are asserted by `packages/presentation/test/foundation/boundary.test.ts` > "the foundation's files", which adds `Region.tsx` (new in this slice) |
| 6 | `apps/studio/test/boundary.test.ts` > "Studio page world boundary": "finds the foundation's sources", "imports only React and its own files …", "contains no reserved RDD name …", "calls requestAnimationFrame … only in the one scheduler" | Read `apps/studio/src/page/world/` | Moved, unchanged in title and assertion, to `packages/presentation/test/foundation/boundary.test.ts`, reading `src/foundation/` | R-2 re-point: the guards follow their files |
| 6 | The same > the foundation's import rule (`foundationImportViolations`, `escapesFoundation`) | React, the foundation's files and, as Slice 4's named exception, `@rdd-toolkit/presentation/appearance` | React, the foundation's files and, by path, `src/appearance/environment.ts` and `palette.ts`; the package's own name is now refused (planted sample) | Removes Slice 4's temporary exception (its row above); the same two modules, reached by path inside the package (D6-1). No other module is allowed: planted samples for `reference-values.js` and `internal/shared.js` |
| 6 | The same > "applies each rule to a planted sample …" | Samples of the foundation's rules and of the Sandbox rule | Studio keeps the Sandbox and `FOUNDATION_FORBIDDEN` samples and adds one for the entry's name; the foundation's samples moved to the package guard, with three for the appearance exception | R-2 split; union kept and extended |
| 6 | The same > "is not imported by anything but the page and the Sandbox's one bridge …" | The bridge is `export * from "../../studio/src/page/world/index.js"`; no other Sandbox file imports `page/world/` | The bridge is `export * from "@rdd-toolkit/presentation/foundation"`; no other Sandbox file imports `page/world/` or `presentation/(src/)foundation` | R-2 re-point (FR-055, notes §5) |
| 6 | `apps/studio/test/boundary.test.ts` > city boundary: "names Ongoing's directory …" and "names the Fundamental directory …", their foundation halves; "builds no hose, gauge …", over the foundation | Read the page's `world/` files | Asserted by the package guard's "what it requires of the foundation", over `src/foundation/`, with planted samples. Studio's halves are unchanged | R-2 split. In Studio the filters would have matched no file: the halves moved rather than pass with nothing to check |
| 6 | The same > `cityImportViolations`, "lets where a search result leads import only types …" and its planted sample | Allow `./world/index.js`; expect `"../world/index.js"` | Allow `@rdd-toolkit/presentation/foundation`; expect it in the same place; one sample shows the old path is now refused | R-2 re-point |
| 6 | `packages/presentation/test/guards.test.ts` > "exports the appearance entries and the one internal route …" | 3 exports | 4, with `./foundation`; title says so | plan-contracts §2 |
| 6 | The same > "the built output imports only its own files …" | No bare specifier | `react` and `react/jsx-runtime`, and only in `dist/foundation/` | plan-contracts §2: React is `./foundation`'s one dependency and the package's peer |
| 6 | The same > "is the only workspace that Studio's page imports" | At least 100 page files; uses `./appearance` and `./internal/shared` | At least 60 (the page has 70); uses `./foundation` as well | R-2 re-point: the foundation's 80 files left the page, and their imports are held by the foundation guard |
| 6 | `apps/studio/test/page/world/corner.test.tsx` | 24 cases in one file | 23 in `packages/presentation/test/foundation/corner.test.tsx`; "is how Studio draws both its city world and its open country" stays, with the 5 helpers it uses | D6-5. File split; no assertion changed |
| 6 | `apps/studio/test/page/appearance.test.ts` | 15 cases; "have no second implementation in Studio" reads `world/look/season.ts`, `world/look/sky.ts`, `App.tsx`, `WorldLayout.tsx` | 14 in `packages/presentation/test/foundation/appearance.test.ts`, whose "no second implementation" reads `look/season.ts` and `look/sky.ts`; Studio keeps that case for `App.tsx` and `WorldLayout.tsx` and the `studio.css` case | D6-5. File split; the union of files and assertions is unchanged |

| 7 | `packages/core/test/snapshot-derive.test.ts` > "a contract-less version: unsupported, nothing declared" | `methodology` with `development: false` | `development: null`; title unchanged. Cases added: no manifest, an invalid manifest, a failing reading, and both confirmed values with read records | Approved behavior change: Product Owner decision on D2-4 at the Slice 2 acceptance (plan-contracts §4), retained for Slice 7 |
| 7 | `packages/presentation/test/guards.test.ts` > "exports the appearance entries … and nothing else yet" | 4 exports | 5, with `./snapshot`; title says so | plan-contracts §2 |
| 7 | The same > "is the only workspace that Studio's page imports" | The page uses `./appearance`, `./foundation`, `./internal/shared` | The same and `./snapshot` | FR-011: the page draws from a snapshot, through the package |

| 8 | `packages/presentation/test/guards.test.ts` > "exports the appearance entries, the snapshot entry …" | 5 exports | 10, with the five component stubs; title says so. No existing assertion of `tools/presentation` changed | plan §5 M5 and Slice 8: entries not yet provided are stubs |

| 9 | `packages/presentation/test/guards.test.ts` > "declares every built module that imports a stylesheet …" and "would report a module that imports a stylesheet …" | The one stylesheet-importing module is `dist/foundation/index.js` | It is `dist/foundation/browser.js` | Product Owner's F8-1 decision (2026-12-17): the stylesheet moves from the entry's Node module to its browser module |
| 9 | `packages/presentation/test/foundation/boundary.test.ts` > "are the foundation's modules …" | 80 names | 81: `browser.ts` added; comment updated | R-2: a new file of the foundation (F8-1), as `Region.tsx` in Slice 6 |
| 9 | `tools/presentation/test/produce.test.ts` > IT-R4 "carries the Documentation and a fixture artifact of a second kind byte for byte …" | A hand-made `@rdd-toolkit/fixture-presentation` of the presentation kind, introduced through the test seam into `presentation-2` and carried by `--carry-artifacts` into `presentation-3`; contracts with `appearance` | The Documentation alone is changed and carried, with every other assertion (byte equality, three revisions, `check`, the modified copy refused) and `studioBuiltFrom` absent; title "carries the Documentation byte for byte …". A second case asserts that the former stand-in is refused, placing nothing | Product Owner's condition on D8-1 (2026-12-17): no other package name passes as the presentation kind; plan §3.2: a carried presentation artifact passes the provenance step. The real artifact's byte-for-byte carry is asserted in `presentation-release.test.ts` and `presentation-version.test.ts`. D8-1 had said IT-R4 would stay unmodified; that held only under the name-selected rules the condition removes |
| 9 | `tools/presentation/test/presentation-version.test.ts` > "carry-forward of a built artifact" (Slice 8, IT-R14) | `beforeAll` built the artifact and introduced it through the test seam into `presentation-2`; "a later Documentation-only release carries it forward byte for byte, without building the package" first wrote a source that does not compile | The fixture gets complete stand-in entries, Studio's application and a compatibility record, and `produce --presentation new` produces the artifact; the case is "… without building a new artifact", writes no broken source, and also asserts `studioBuiltFrom` | Slice 9's approved production gating: an ordered release holds only a complete artifact (FR-053, Product Owner's direction), passes provenance, which compiles the package at the source revision as Studio's build does (plan §6.2) |
| 9 | `tools/presentation/test/presentation-build.test.ts` > produce-local (Slice 8) | The local manifest has no `studioBuiltFrom`; the fixture holds the package only | The local manifest's `studioBuiltFrom` equals the presentation artifact; the fixture adds Studio's application | Plan §6.5 C1 and Slice 9's "Done when": the local artifact passes provenance (i) and (ii) (D9-9) |

`tools/presentation/test/rules.test.ts` > "refuses a field beyond version 1" (`studioBuiltFrom`) is unchanged and still passes: a release without a presentation artifact refuses the field.

| 10 | `apps/studio/test/boundary.test.ts` > city boundary | Read `city.ts`, `CityWorld.tsx`, `ongoing.ts` and the shortcut, target and tree-words modules in the page; reserved names "in exactly one page source" | The rules over those modules moved to `packages/presentation/test/world/boundary.test.ts`, reading `src/world/`, with AC-004's case added. Studio asserts that no page source names the reserved names or the action objects, and that no copy of a composition module remains. Page file list: ten names fewer | R-2 split: the guards follow their files (plan §5 M6) |
| 10 | `city`, `city-measurement`, `ongoing`, `versions`, `shortcuts`, `release-sequence`, `commands/slot`, `commands/actions`, `world/corner` tests; the "where a result leads" cases of `search.test.tsx` | In Studio | In `packages/presentation/test/world/`, import specifiers and path constants only; the search file is split | R-2 move |
| 10 | `apps/studio/test/page/commands/layout.test.tsx` > "names each with its command …" | Began with `expect(ongoingCity().actions?.([], undefined)).toHaveLength(2)` | That line is a case of the package's `actions.test.ts`; the rest unchanged. Fixture: the view's folders in contract order, given with its snapshot | FR-011: the page's world draws from a snapshot; `ongoingCity` is the package's |
| 10 | `apps/studio/test/page/world-layout.test.tsx` | `city` given as `{ view }`; scene matched by the layer's exact opening tag; chip rules read from `studio.css` | `city` given as `{ view, snapshot }` with folders in contract order; the tag may carry attributes; the rules are read from the package's `world.css`. No assertion about markup or words changed | FR-011, FR-043 (marker on the root element), plan §5 M6 (styles move) |
| 10 | `apps/studio/test/page/snapshot-drawing.test.tsx` | Rendered `CityWorld` through `drawnFrom`; one case compared with the path before there was a snapshot | Renders `World` from the snapshot. `drawnFrom` no longer exists; the comparison with view and facts is asserted in the package, over 14 record variants (`world.test.tsx`) | Slice 10: `World` draws from a snapshot; Slice 7's D7-4 ended |
| 10 | `packages/presentation/test/{guards,entries}.test.ts` | One split entry and one stylesheet-importing module; React allowed in `dist/foundation/`; four page imports; at least 60 page files | `./foundation` and `./world`; React allowed in the foundation and the component entries; the page also uses `./world`; at least 30 page files, since each slice of this batch takes files out of the page | plan-contracts §2; D10-2 |
| 10 | `packages/presentation/test/foundation/gesture-guard.test.ts` | Read Studio's `CityWorld.tsx` | Reads the package's | R-2 path constant |
| 10 | `tools/presentation/test/{support/presentation.ts, presentation-build.test.ts, presentation-release.test.ts}` | Fixtures took `./world` and the other component entries to be stubs; one case listed the one stylesheet Studio's page loads | Fixtures make their stubs where a case needs them; the case requires every stylesheet the tarball ships (but `base-palette.css`) among the page's inputs | Slices 10 to 15 replace the stubs; D10-3, D10-5 |

| 11 | `packages/presentation/test/entries.test.ts` and `tests/browser/test/bc-12.test.ts` | `./foundation` exports 211 runtime names | 213 | D11-4: two added names, none removed. Equality of the browser's names with Node's is unchanged |
| 11 | `packages/presentation/test/world/world.test.tsx`, `apps/studio/test/page/snapshot-drawing.test.tsx` (both from Slice 10) | Rendered `World` with theme, season, sky, viewport and chrome given | Rendered with `time` and `size`; assertions unchanged | Slice 11's interface: the world derives them |

| 12 | `apps/studio/test/page/{documents-layer.test.tsx, world/slim-cloud.test.tsx}` | Imported `DocumentLayer`, `ownPlace`, `pinnedPlace` and `PuffDrawing` from the page | Import them from `@rdd-toolkit/presentation/windows` (`DocumentWindows`, `unpinnedPlace` under the old local names) | R-2 specifiers |
| 12 | `apps/studio/test/page/porthole-contrast.test.ts` | Read the cloud header's rules from `studio.css` | Reads the package's `windows.css` as well | R-2 path constant: the rules moved (Slice 12) |
| 12 | `apps/studio/test/boundary.test.ts` > page file list | Held `CloudPuff.tsx` and `DocumentLayer.tsx` | Without them | R-2: the two files moved |
| 12 | `packages/presentation/test/{entries, guards}.test.ts`, `test/foundation/boundary.test.ts`, `tests/browser/test/bc-12.test.ts` | Two split entries; foundation closure of 80 modules without `placement.ts`; 213 names | `./windows` joins the split entries and the page's imports; 81 modules with `placement.ts`; 215 names | plan-contracts §2; D12-1, D12-3 |

| 13 | `apps/studio/test/boundary.test.ts` > "holds the board's guidance in one page module, read by the board alone…" | `StoryBoard.tsx` is the one importer of `guided`; `guided.ts` the one holder of its sentences | No page source imports or holds them; "one module, read by the board alone" is asserted by `packages/presentation/test/commands/commands.test.tsx`. The server half is unchanged | R-2 split: the guard follows its files |
| 13 | The same > page file list | Held the seven board and letter files that moved without an adapter | Without them | R-2 |
| 13 | `apps/studio/test/page/commands/{guided, composer, composer-render, board}.test.*`, `porthole-contrast.test.ts`; `flight.test.ts` | Imported the moved modules, or read their stylesheets, from the page | Import from `@rdd-toolkit/presentation/commands`; stylesheet path constants re-pointed; `flight.test.ts` moved to the package | R-2 specifiers and path constants |
| 13 | `packages/presentation/test/{entries, guards}.test.ts`; `test/world/versions.test.ts` | Three split entries; `versionOfPath` from the internal route | `./commands` joins them and the page's imports; `versionOfPath` from `./commands` | plan-contracts §2; D13-3 |

| 14 | `apps/studio/test/page/preview-styles.test.ts` > "is shipped byte for byte as approved" and "is imported by the page directly after studio.css…" | The shipped file in Studio equals the approved fixture byte for byte; `main.tsx` imports it | The shipped file in the package equals the approved rewrite of the unchanged fixture; the entry's browser module imports it after the base rules. Every other case unchanged, the built-order case included | Plan §1.3 and §11, approved with the plan (FR-032): the byte pin is replaced by the transformation test. BC-09 added |
| 14 | `apps/studio/test/boundary.test.ts` > "finds the document modules" and the page file list | Named `Preview.tsx`, `highlight.ts`, `markdown.ts`, `slug.ts` | Without them, asserting their absence; the HTML-building and element rules they were held to are asserted by the package's `preview.test.tsx` | R-2 split |
| 14 | `markdown`, `slug`, `highlight` tests; `documents-performance`; two CLI test files | Imported the moved modules by path | Moved to the package, or re-pointed to `@rdd-toolkit/presentation/preview` | R-2 move and specifiers |
| 14 | `packages/presentation/test/{guards, entries}.test.ts`, `test/support/node-probe.mjs` | "no runtime dependency yet"; four split entries; every entry imported under planted `document` and `window` | Exactly PD-1 packages at Studio's versions; `./preview` joins the split entries; the two CodeMirror entries are imported with no DOM at all | PD-1 (plan §11); D14-2, D14-3 |

| 15 | `tools/presentation/test/{presentation-build.test.ts, packed-artifact.test.ts}` | The generated `package.json` has no `dependencies`; only React, React DOM and `scheduler` are installed with the artifact; the produce-local stub case stubs `./world` | `dependencies` equals the workspace's exact set; what is installed is exactly what is reachable from the artifact, React and React DOM, at the declared versions; the stub case stubs `./source` | PD-1 (plan §11, AC-068); D15-2, D15-3 |
| 15 | `packages/presentation/test/{guards, entries}.test.ts`, `test/preview/highlight.test.ts` | Exports include `./internal/shared`; five split entries; `Language` from the internal route | The route is gone; `./source` joins the split entries; `Language` from `./source` | Slice 4's temporary state ends here |

| 16 | `packages/presentation/test/guards.test.ts` > "keeps ./foundation to its own folder …" | `./foundation`'s closure holds 81 modules | 82: `look/wayBack.ts` | R-2: a new file of the foundation (the way back's tokens, plan §4, Slice 16) |
| 16 | `packages/presentation/test/entries.test.ts` and `tests/browser/test/bc-12.test.ts` | `./foundation` exports 215 runtime names | 218: `wayBackToneOf`, `WAY_BACK_HOVER`, `WAY_BACK_WORD_OPACITY` | D16-1: three added names, none removed. Equality of the browser's names with Node's is unchanged |
| 16 | `packages/presentation/test/foundation/boundary.test.ts` > "are the foundation's modules …" | 81 names | 82: `wayBack.ts` | R-2, as `placement.ts` in Slice 12 |
| 16 | `packages/presentation/test/foundation/corner.test.tsx` > "lightens only its face on hover, so the lettering's contrast holds …" | The face is the shared sage `tones[2].front`, the lettering `label.plate`, the hover white 0.1 | The face, the lettering and the hover white are the way back's own tokens (`wayBackToneOf`, `WAY_BACK_HOVER` = 0.05); the assertion (at least 85 % of the contrast at rest, both themes) is unchanged | Approved behavior change: `Q-020`, FR-046, D-7, Sandbox S1 approval (notes §2.1). The sign no longer reads the values the assertion computed |

| 17 | `packages/presentation/test/entries.test.ts` and `tests/browser/test/bc-12.test.ts` | `./foundation` exports 218 runtime names | 224: `ARRANGE_STEP`, `arrangeRect`, `moveWrapped`, `ArrangePad`, `CloudArrangeKey`, `WindowArrangeKey` | D17-5: six added names, none removed |
| 17 | `packages/presentation/test/guards.test.ts` > "keeps ./foundation to its own folder …" | The closure holds 82 modules; the built output keeps only `react` and `react/jsx-runtime` bare | 85 (`arrange/arrange.js`, `arrange/ArrangeControl.js`, `arrange/context.js`); `react-dom` as well, and the built-output list of peers includes it | R-2: three new foundation files; D17-1 (`react-dom` is a declared peer, spec FR-049) |
| 17 | `packages/presentation/test/foundation/boundary.test.ts` > "are the foundation's modules …" and `foundationImportViolations` | 82 names; the foundation imports React and its own files | 85: `ArrangeControl.tsx`, `arrange.ts`, `context.ts` added; `react-dom` is admitted beside `react` | R-2; D17-1 |
| 17 | `apps/studio/test/page/world/slim-cloud.test.tsx` > "shows a terminal that was already running as the open slim cloud at once …" | The only `<path>` of the open cloud's markup is its outline | The same, with the mark of the move and resize key (the one other path the header now draws) removed before the set is read; the outline, the body's place and the cloud's name are asserted as before | Approved behavior change: FR-030, D-7 (Studio's cloud has the key) |
| Landing Q-011 (2026-12-18) | `packages/presentation/test/base-palette.test.ts` > "is frozen, and every name is a group and a role in lower case" | 102 keys | 120 keys; one test case added: the nine syntax colors of each theme equal the `--tok-*` that Studio's document window gives Preview and Source | Product Owner approval PA-013: eighteen keys, `document-token-<role>-<theme>`, added to `basePalette` (adding a key is compatible, `CONTRACTS.md`) |
| Landing Q-012 (2026-12-18) | `packages/presentation/test/foundation/way-back.test.tsx` > the way back's approved colours and lettering (the patterns that read `BACK` and the label) | `style="fill:#…;opacity:…">BACK<` and `style="fill:#…">Fundamental<` | The same patterns, allowing the declarations that now follow `fill` in the `style` (`background-color` and `color`, the text's surface); the colour read is unchanged | PA-013: every SVG text names its surface (`onPlate`) |
| Landing Q-012 (2026-12-18) | `packages/presentation/test/foundation/redrawn.test.tsx` > "letters its words at 4.5 to 1 or better on the light paper, lit or not, and on the night paper" (the beacon words' pattern) | `style="fill:#…"` followed by the closing quote | `style="fill:#…"` followed by a quote or a semicolon; the ink read and the ratios asserted are unchanged | PA-013, as above |

Slice 5 changed no existing assertion.

Specifier-only changes in moved modules' tests (R-2, no assertion touched): `commands-dispatch`, `commands-availability`, `documents-text`, `page/versions`, `page/highlight`, `page/commands/composer`, `page/commands/guided`.

Slice 6, specifiers and path constants only (R-2, no assertion touched):
- **Moved to `packages/presentation/test/foundation/`:** `additions`, `clock`, `cloud-shape`, `defaults`, `geometry-kit`, `gesture-guard` (two path constants), `ground`, `live`, `motion`, `objects`, `redrawn`, `seasons`.
- **Re-pointed in Studio:** `page/world/chrome`, `page/world/slim-cloud` (one path constant), `city`, `search`, `release-sequence`, `documents-layer`, `shortcuts`, `porthole-contrast` (one path constant), `world-layout`, `working-tree`, `city-measurement`, `preview-styles`, `commands/board`, `commands/flight`, `commands/release`, `commands/slot`, `commands/composer-render`.

## Temporary states

States that later slices must remove (rule R-1).

| Introduced by | State | Removed by |
|---|---|---|
| Sandbox S1 (before Implement) | Extra `resizeRect` re-export in `apps/sandbox/src/world.ts`; review-only CSS and `candidate/` in the Sandbox case | Re-pointed in Slice 6 (done: it names `@rdd-toolkit/presentation/foundation`); the extra `resizeRect` line and the review furniture of Slices 16 and 17 **removed in Slice 21**; the carousel and contained-layout candidates stay, in `v3/005-shared-presentation-candidates`, for Slices 18 and 19 (carried forward) |
| Slice 2, recorded at its acceptance | `deriveSnapshot` answers `methodology.development: false` when no records were read, while plan-contracts §4 now says `null` (unknown) | Slice 7, with the `S3` rules and their fixtures. **Removed** (D7-1) |
| Slice 4 | `@rdd-toolkit/presentation/internal/shared`: a non-contract export through which Studio's page reaches the target shapes, the language table and the command contract | Slice 13 (`./commands`) and Slice 15 (`./source`). **Removed** |
| Slice 4 | The foundation, still in `apps/studio/src/page/world/`, imports `@rdd-toolkit/presentation/appearance` under a named exception in Studio's boundary guard | Slice 6. **Removed:** the foundation is in the package and the exception is gone (register) |
| Slice 6 | Studio's composition (`CityWorld.tsx`, `city.ts`, the shortcuts, the board, the letter, the frames' glue) stays in Studio's page and draws through the internal `./foundation` (plan §5 M3) | Slices 10 to 15. **Removed** |
| Slice 6 | `Region` offers only `layout="viewport"`, which Studio uses | Slice 11 (contained mode). **Removed** |
| Slice 8 | `./world`, `./windows`, `./commands`, `./preview` and `./source` are stubs that export nothing, marked "Not yet provided" in `CONTRACTS.md` | Slices 10 and 11, 12, 13, 14 and 15, each with its row of the contract table. **Removed** |
| Slice 8 | A presentation artifact can be produced only by `produce-local`; `produce` has no presentation flag, provenance step or manifest activation | Slice 9. **Removed:** `produce --presentation new\|carry:<release>`, the provenance step, `studioBuiltFrom` and the compatibility gate |
| Slice 7 (D7-4, accepted by the Product Owner as temporary, 2026-12-17) | `PRESENCE_WORDS` and the `Facts` types stay in Studio's `facts.ts` with the mapping that reads them; `./snapshot` carries the planned surface only | Slice 10, when the mapping moves to `./world`. **Removed** |
| Slice 9 | The compatibility record [landing-compat-2026-12-17.md](./verification/landing-compat-2026-12-17.md) binds to the release tool's sources at that time and to stand-in component entries | Repeated in full on the final package and tool: [landing-compat-final-2026-12-17.md](./verification/landing-compat-final-2026-12-17.md), `Result: compatible`. **Removed.** The old record stays refused by the gate |
| Slices 10 to 15 | The release tool's sources changed (entry allowances, stub detection for split entries), so the gate refuses Slice 9's compatibility record for them. With every entry now marked Provided, the incomplete-artifact refusal no longer stops this package by itself; what refuses an ordered release until then is the stale compatibility record, the approvals and the provenance step | The complete run is recorded ([landing-compat-final-2026-12-17.md](./verification/landing-compat-final-2026-12-17.md)): **Removed**, with the condition that the record binds to the tool's sources at the tag |
| Slice 17 | `apps/sandbox/src/world.ts` carries an extra `resizeRect` re-export that nothing uses now that the arrange candidates are in the package; the S1 review case imports the pad's components through the bridge | Slice 21. **Removed** |
| Slice 17 | `tests/browser/test/sc-002.test.ts` exists and fails (F17-2), and Studio's `studio.js` is 400 bytes over its approved tolerance (F17-1) | **Carried forward by the Product Owner's decision of 2026-12-17**: the overrun is accepted for this release and recorded ([sizes](./verification/sizes.md)); SC-002 and Slice 17's gate stay open with Slices 17 to 20. Not a state later slices of this release remove. **Ended 2026-12-25:** [Slice 17 completed](#slice-17-completed-2026-12-25) |
