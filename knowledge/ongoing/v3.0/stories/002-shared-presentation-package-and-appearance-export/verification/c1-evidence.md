# Evidence pack, Slice 24 (checkpoint C1: the verified local artifact)

Story `v3/005`, Slice 24.2 (FR-003 manual part, FR-050, FR-051, FR-052 final run, FR-058 Implement's part, FR-060 step 1, FR-061 records, FR-067; AC-003, AC-053, AC-055, AC-058, AC-059 step 1, AC-061, AC-067, AC-068). The draft of brief T-2 §7's evidence for the Landing Product Owner, as far as Implement can make it. **This completes no release and unblocks nothing in Landing** (D-9): no ordered release, tag, approval entry or publication exists, and none was authorized.

## State

- **Toolkit:** commit `5a4aeb0732108e4dd2272c1ebbeb2c462ab05516` with the uncommitted work of Slices 1 to 23. Nothing was committed, tagged, pushed or published by this Implement.
- **Scope:** by the Product Owner's decision of 2026-12-17, Slices 18 to 20 are not implemented and Slice 17 is held open; what that leaves out is in the log's [carried-forward table](../03-implementation-log.md#carried-forward-work-for-the-version-transition) and in the package's `CONTRACTS.md`, "Not provided in this version".

## 1. The local artifact (FR-050)

| | |
|---|---|
| Command | `node tools/presentation/dist/cli.js produce-local --out <scratch> --presentation new` (5.8 s), from the working tree |
| Release | `local-20261217T220603Z`, kind `local`, outside `presentation-releases/`; no ledger line, approval or tag |
| Presentation artifact | `@rdd-toolkit/presentation` `1.0.0-local-20261217T220603Z`, 244,443 bytes, 338 files; `rdd-artifact.json` contracts `appearance` 1, `snapshot` 1, `components` 1 |
| Integrity | `sha512-Jo0acKDVtwFJUyhwjrZd4XI1OvCYvFoWcXgRrdyere0RTNFC/M9RqWYFEyWOcHzsd0Au9t9kC3xSZfIv523z6Q==`, equal to the manifest's and to the SHA-512 of the tarball's bytes read independently |
| Documentation artifact | `@rdd-toolkit/public-documentation` `1.0.0-local-20261217T220603Z`, 159,081 bytes |
| Contents | `CONTRACTS.md`, `LICENSE`, `THIRD-PARTY-NOTICES.md`, `package.json`, `rdd-artifact.json`, `dist/`. Privacy scan of the extracted files for a home directory, a user name, an e-mail address and a repository path: nothing found. Exact versions only, no lifecycle script, no `bin`, no link |
| Entries | the contract entries of `CONTRACTS.md` (`./appearance`, `./appearance/base-palette.css`, `./snapshot`, `./world`, `./windows`, `./commands`, `./preview`, `./source`) and the internal `./foundation`, with every entry marked Provided |

## 2. Provenance (FR-051, AC-047)

`produce-local --presentation new` runs the provenance step on the working tree and refuses on any failure (D9-9): (i) the inputs of the artifact equal the package's inputs at the source, and (ii) Studio's page built from the workspace and built from the extracted tarball are byte-identical. It produced the artifact, so both held; `studioBuiltFrom` in the manifest equals the artifact's identity. Studio's page: `index.html` `79e9833f…0347` (451 bytes), `studio.js` `bd3b2010…cc68` (1,607,754 bytes), `studio.css` `63da8e63…e228` (52,012 bytes), the same as at Slice 17. The tool's cases IT-R10 to IT-R15 and GT-R4 passed in the full run (`tools/presentation` 314 of 314); the packed artifact installed offline into a scratch consumer with its 23 runtime dependencies from the local npm cache, entries imported in Node and a Vite build of a consumer from the installed tarball passed (IT-R11, BC-12 in Chromium and WebKit).

## 3. Compatibility with Landing (FR-052, AC-058)

[landing-compat-final-2026-12-17.md](./landing-compat-final-2026-12-17.md), `Result: compatible`: Landing's actual gates, offline installation and `prepare`, read-only, over the committed releases, three fixture releases produced by the final tool from the final package (internal, Documentation-only carrying the artifact, public-presentation), the final local artifact and four crafted negatives. **Every release passes what Landing applies to it in both phases, the committed releases keep their results, the negatives are refused, and Landing was not changed.** It supersedes the earlier partial record ([landing-compat-c1-2026-12-17.md](./landing-compat-c1-2026-12-17.md)). It binds to the release tool by its sources' digest: any change to `tools/presentation/src` before the tag makes it inapplicable.

## 4. The full run (AC-055's automated part, AC-053, AC-060, AC-067)

`npm test`, the whole repository, from a clean build, 2026-12-17 16:07 to about 16:25, **17 min 57 s** (authorized to 20 min), commit `5a4aeb0` with the Story's uncommitted work (fingerprint `dirty:de47e4fdf55b`): **6,610 executed, 6,603 passed, 7 failed**, 7 skipped as at the baseline (`tools/methodology`). The baseline of Slice 1 was 5,737 of 5,737 in 12 min 17 s.

| Failures | Classification |
|---|---|
| `tests/browser` `sc-002.test.ts`, both engines | **Preserved F17-2 evidence, not a regression.** The same locator as the second failure (the board's Plan row, `.sab-next`) times out after the world, Preview, Source and the board's opening had all passed; it fails before the arrange steps. Excluded from the Slice 21 to 23 gates by the Product Owner's decision, run here because the full run is the whole repository. Not fixed |
| `packages/core`: `adoption-faults` (100 pairs of adoption with adoption), `validation-access` (interruption sweep), `update-concurrency` (100 randomized pairs), `initialization-faults` (a write fails at every step, core only) | `Test timed out in 5000ms` at 5,010 to 5,185 ms, under the load of the full run. **84 of 84 passed in isolation** with the `apps/cli` file below and no change. Registered in `tests/status/FLAKY.md` (one recurrence of a registered family, three new rows) |
| `apps/cli`: `studio-document-scenarios` SC-003 (another writer) | `timed out waiting for A's new conflict` after 15.6 s of waiting on a real Studio over WebSocket, at load 7 to 8; passed in the same isolated rerun. Registered in `FLAKY.md` |

No test was deleted, skipped, weakened or edited to pass. The Studio, Core, agents, methodology, CLI, distribution, Documentation and reporter suites otherwise passed in full (Studio 1,452 of 1,452, distribution 670 of 670, `tools/presentation` 314 of 314, `packages/presentation` and the browser workspace except SC-002). **Distribution integrity:** the assembly, GT-X1, the inventory (221 entries, delta equal to the actual difference), the installed product package and the installed Studio checks that need no browser passed.

## 5. Scenarios (FR-061, AC-060)

SC-001, SC-003, SC-004 (in the part this release has), SC-005 and SC-006 pass in Chromium and WebKit on the final content. SC-002 does not (above). The browser workspace's wall time without SC-002 is 142 s; BC-01, BC-02, BC-05, BC-06 (the board's and the letter's focus), BC-08, BC-09 and BC-12 pass; BC-03, BC-04, BC-10 and BC-11 do not exist (Slices 18 and 19) and BC-07 does not exist (Slice 20). Not run: the 320 px and 200 % text step, the ambient pause and the hidden-page steps of SC-004.

## 6. Product obligations

- **PM-1:** the Documentation validator passes (116 of 116, last in the full run); drift is expected for the pages whose sources moved and is Reconcile's. `impact` reports the drift. Nothing was refreshed.
- **PM-2:** `local` only. No ledger entry, approval, tag or release directory; Landing's `git status` and `HEAD` unchanged by this run.

## For the Product Owner: the manual checks (24.3)

None performed; recorded as not performed in [tests/status/TEST-STATUS-by-hand.md](../../../../../../tests/status/TEST-STATUS-by-hand.md).

1. **Studio before and after (AC-003).** Build the baseline Studio and a synthetic project exactly as in the log's [reproduction steps](../03-implementation-log.md#reproducing-the-baseline-studio-for-the-slice-24-comparison), then run `node apps/cli/bin/rdd.js --cwd "$PROJECT" studio` from the repository root for "after" (one Studio per project at a time; compare at about the same time of day). Look for a difference that is not on this list of approved ones: **the way back's colors** (the sign's face, rim, lettering and hover, both themes, with the lettering at 4.5:1 or more: `Q-020`, values in the Slice 16 record); **the move and resize key** (a third round key on every document window's title bar and on the terminal cloud, with a pad of four arrows; Enter opens it, arrows move, Shift and arrows resize, Escape closes it); and nothing else in the world, the board, the letter, Preview, Source, the windows' drag and resize, the terminal cloud, search, the release sequence or the live changes. The automated layout comparison (BC-01) found no box more than 0.5 px away at 1280 x 800 and 800 x 600 in either engine.
2. **VoiceOver (AC-061)**, if wanted: the consumer case (`npm run dev -w @rdd-toolkit/sandbox`, route `#/v2.2/002-shared-presentation`) and Studio. Report "not performed" otherwise. The automated checks are not this.
3. **A real touch device**, optional.
