# Compatibility run C1, local artifact and committed releases, 2026-12-17

**Completed and superseded the same day by [landing-compat-final-2026-12-17.md](./landing-compat-final-2026-12-17.md)** (`Result: compatible`). This partial record is kept as it was written.

Story `v3/005`, Slice 24.2 (FR-052, AC-058 final run; plan §6.4, §6.5 C1). Landing's **actual** parser, gates and pre-check, executed read-only, over the final local artifact and the five committed releases. **This is a partial run and does not stand as the compatibility record of the first ordered release**: the fixture releases that the earlier run produced with the release tool, and Landing's offline installation and `prepare`, were not repeated (see "Not done"). It is the successor of [landing-compat-2026-12-17.md](./landing-compat-2026-12-17.md) only for what it covers.

## Run of 2026-12-17, final package

- **Result:** partial: the local artifact and the committed releases pass the gates Landing applies; the ordered fixture releases, the installation and `prepare` were not repeated, so the first ordered release is still refused by the Toolkit's compatibility gate
- **Tool sources:** 10a7195b7e8be64f1671a1ff2980db2d468227bc628c2abbd8657ea10dce25a4
- **Consumer revision:** RDD Toolkit Landing `e01ba4f7b3b971b86a58a1dc6236bb1f4936a966` (`main`), declared phase `documentation`, pinned `presentation-1`
- **Toolkit state:** commit `5a4aeb0732108e4dd2272c1ebbeb2c462ab05516` with the uncommitted work of Slices 2 to 23 (test reporter fingerprint `dirty:de47e4fdf55b` for the full run)

The `Result` above is not the word `compatible` on purpose: the release tool reads that field exactly (`tools/presentation/src/compatibility.ts`) and must not accept this record for an ordered release. `Tool sources` is the digest of the release tool at this working tree; **it differs from the earlier record's (`0b1424a7…`)**, which is therefore refused for the tool as it is now (the tool's sources changed in Slices 10 to 15, as the log's temporary states say).

### What was run

1. `node tools/presentation/dist/cli.js produce-local --out <scratch> --presentation new` on the working tree (5.8 s): a local artifact `local-20261217T220603Z` with the Documentation artifact and the presentation artifact `@rdd-toolkit/presentation` `1.0.0-local-20261217T220603Z`, integrity `sha512-Jo0acKDVtwFJUyhwjrZd4XI1OvCYvFoWcXgRrdyere0RTNFC/M9RqWYFEyWOcHzsd0Au9t9kC3xSZfIv523z6Q==` (equal to the SHA-512 of the tarball's bytes, read independently), 244,443 bytes, 338 files; `studioBuiltFrom` in its manifest equals that integrity. The command runs the safety rules, the fresh checks and the provenance step (i) and (ii) on the working tree and refuses on any failure; it produced the artifact.
2. A scratch script outside both repositories (`<scratchpad>/landing-compat/run.mjs`; raw evidence stays outside tracked files) imported Landing's `toolkit/consumer.ts` and `scripts/toolkit.ts` by absolute path and ran, with a scratch root that holds copies of only the files those functions read (the root and workspace manifests and the pin), `precheck` (manifest format gate 2, tarball safety, coherence gate 4 with rules 1, 2, 4 and 5, carry-forward rule 3 against the pin, phase gate 5, compatibility gate 6, eligibility gate 7 for the resolved build kind, the workspace dependency rule) in the `documentation` and `visual` phases, and `checkEligibility` for every build kind, on the five committed releases and the local artifact.

### Results

| Release | `documentation` phase (gates 2, 4, 5, 6, pre-check) | `visual` phase | Gate 7 (verification, probe, local, protected, deployable) |
|---|---|---|---|
| `presentation-1` to `presentation-5` | pass | refused at gate 5 (no presentation artifact: Landing's phase rule, unchanged) | as before: `presentation-3` and `presentation-5` (public) are eligible for every kind; the internal releases are refused for `deployable` |
| local artifact (`--local`) | **pass** | **pass** (gates 2, 4, 5, 6 and the pre-check) | eligible for `local` and the probe; refused for `verification`, `protected` and `deployable`, as Landing's rule says of a local release |

The committed releases are byte-identical to `HEAD` (`git status --porcelain presentation-releases` shows only `MANIFEST.md`, the Story's contract text of Slice 8 and 9). The local artifact holds both artifact kinds, `studioBuiltFrom`, the contracts `appearance`, `components`, `documentationFormat`, `manifest` and `snapshot` at major 1, only exact dependency versions, no lifecycle script, no `bin` and no link.

### Landing, read-only

| | Before (16:06:50) | After (16:06:56) |
|---|---|---|
| `HEAD` | `e01ba4f7b3b971b86a58a1dc6236bb1f4936a966` | the same |
| `git status --porcelain` | 7 lines | the same 7 lines |
| Files of the checkout newer than the script | | none |

The seven lines are Landing's own work in progress (`AGENTS.md`, `knowledge/ongoing/v1/v1.md`, `tests/status/TEST-STATUS.md`, `apps/landing/demo-dataset/`, `apps/landing/tests/demo-dataset/`, `demo-dataset/` and a new Story folder `008-simulate-demo-project-dataset`), written by other work in Landing, not by this session. Nothing was written to Landing; the scratch root, not Landing's, was the `root` handed to every function.

### Not done, and what it means

- **The ordered fixture releases** (an internal release holding the presentation artifact and its carry-forward into a Documentation-only and a public-presentation release) were not produced and run through Landing's gates again. The scripts of the earlier run were in a session scratch directory that no longer exists. The release tool's own suites passed in the Slice 23 gate and the full run (`tools/presentation` 314 of 314), including IT-R12 to IT-R15 on a fixture repository, but those cases use stand-in entries and are not Landing's gates.
- **Landing's offline installation and `prepare`** (gates 1 to 8 on the installed state) were not repeated. The installed-artifact checks of the release tool's side (IT-R11: offline installation with the PD-1 dependencies from the local npm cache, entries imported in Node, a Vite build of a consumer from the installed tarball) and BC-12 in two browsers passed in the full run.
- **Consequence for the delivery chain.** Before the first ordered release (C2), a complete run must be made on the tagged tool, and its record's `Result` must read `compatible`. Until then `produce --presentation new --compatibility …` refuses. This is stated in the report to the Product Owner as an open item, not a blocker of the local artifact.
