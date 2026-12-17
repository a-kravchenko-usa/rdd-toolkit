# Compatibility run, final package, 2026-12-17

Story `v3/005`, Slice 24.2 completion (FR-052, FR-054 offline installation, AC-058 final run; plan §6.4, §6.5 C1, PD-1). Landing's **actual** manifest parser, gates, pre-check, installation process and `prepare` were executed, read-only toward Landing, on the committed releases, on three fixture releases produced by the final release tool from the final package, on the final local artifact and on crafted negative releases. It completes the partial run recorded in [landing-compat-c1-2026-12-17.md](./landing-compat-c1-2026-12-17.md) and supersedes [landing-compat-2026-12-17.md](./landing-compat-2026-12-17.md), whose `Tool sources` no longer match the tool.

## Run of 2026-12-17

- **Result:** compatible
- **Tool sources:** 10a7195b7e8be64f1671a1ff2980db2d468227bc628c2abbd8657ea10dce25a4
- **Consumer revision:** RDD Toolkit Landing `e01ba4f7b3b971b86a58a1dc6236bb1f4936a966` (`main`), declared phase `documentation`, pinned `presentation-1`. The Toolkit-consumer modules executed (`apps/landing/toolkit/*.ts`, `apps/landing/scripts/toolkit.ts`, `apps/landing/docs/*`) are those of that revision: none is modified in Landing's working tree
- **Toolkit state:** commit `5a4aeb0732108e4dd2272c1ebbeb2c462ab05516` with the uncommitted work of Slices 1 to 24; the fixture releases were produced from a scratch copy of that state

`Tool sources` is the SHA-256 the gate computes over `tools/presentation/src/` (each file as `<path>\0<SHA-256>\n`, in path order), for the tool that produced the fixtures. The tool's sources are unchanged between the partial run and this one. **A change to them before the tag makes this record inapplicable**, and the gate then refuses it.

### Landing, read-only

Every Landing function was given a scratch `root` outside both repositories (copies of only the manifests, pin and published-URL record it reads); Landing's modules were imported by absolute path and run in a separate process. `HEAD` stayed `e01ba4f7b3b9`. No file of Landing's checkout was written by these runs: no file is newer than the scripts' start except Landing's own work in progress, which another session was changing at 16:50 to 16:56, before these runs began (`knowledge/fundamental/{architecture,website,demo-dataset}.md`, Story v1/005's records, `tests/status/TEST-STATUS-by-hand.md`, the demo dataset). That work is not this session's and was neither read nor changed.

### How the run was made

All under the session scratch directory, outside both repositories; Node `v24.22.2`, npm `11.19.1`. Raw evidence stays there (it holds local paths) and is not tracked.

1. **Scratch copy of the Toolkit** (every file of the working tree but `node_modules` and `.git`; `node_modules` linked), initialized as its own Git repository. **Fixture scaffolding, in the copy only:** approval entries `PA-901` to `PA-904` in a scratch record; a scratch compatibility record that carries the digest above so that the gate admits the first presentation release; and the six Documentation pages whose declared sources moved in this Story re-verified (`verify-page`, a scratch record), because a public-presentation release is refused while `impact` reports drift. In the real repository that drift stands, and it is Reconcile's.
2. **Fixture releases, produced by the final tool from the final package** (all real entries, no stand-in): `presentation-6` (internal, the first to hold the presentation artifact: Documentation `1.2.0` carried from `presentation-4`, presentation `1.0.0` new, `--compatibility`), `presentation-7` (internal, Documentation `1.3.0` new, presentation carried byte for byte) and `presentation-8` (public-presentation, both carried). Each passed the provenance step at its own source revision (180 package modules, `studioBuiltFrom` equal to the artifact's integrity `sha512-Zz53ZsKp2M0uEWeDyvtCZd+TeyRSWWqQGrGsSK6P2JsGjM2JsxBBzC/DQ6Xo/g+zXFO7eg32LfzAzDljtJi+UQ==`). `check` on the copy's releases root: consistent.
3. **Landing's gates** (`precheck`: manifest format, tarball safety, coherence rules 1 to 5, carry-forward against the pin, phase, compatibility, eligibility, workspace dependency rule) in both phases, and gate 7 for every build kind, on `presentation-1` to `presentation-8` and the local artifact.
4. **Landing's installation and `prepare`**, step for step (`adopt --install-only` with the npm seam forced to `--offline`: the vendored files, the workspace specifications, npm's resolution from the vendored tarballs, then `prepare` on the installed state, gates 1 to 8 including the Documentation validator, renderer support and URL permanence against Landing's `published-urls.json`), into a scratch consumer whose manifests list the Toolkit package, React and React DOM, one fresh consumer per release; then `prepare` again in both phases.
5. **Negative releases**, crafted from `presentation-6` and `presentation-5`.

### Results

`pass`, or the gate that refused. "Visual" is Landing's next phase.

| Release | Kind | Artifacts | Gates 2, 4, 5, 6, pre-check: `documentation` | `visual` | Offline installation, then `prepare` gates 1 to 8 | Gate 7: verification, probe, local, protected, deployable |
|---|---|---|---|---|---|---|
| `presentation-1` | internal | Documentation 1.0.0 | pass | 5 (no presentation artifact: Landing's phase rule) | pass, pass | pass, pass, pass, pass, 7 |
| `presentation-2` | internal | Documentation 1.1.0 | pass | 5 | pass, pass | pass, pass, pass, pass, 7 |
| `presentation-3` | public-presentation | Documentation 1.1.0 | pass | 5 | pass, pass | pass for every kind |
| `presentation-4` | internal | Documentation 1.2.0 | pass | 5 | pass, pass | pass, pass, pass, pass, 7 |
| `presentation-5` | public-presentation | Documentation 1.2.0 | pass | 5 | pass, pass | pass for every kind |
| `presentation-6` (fixture) | internal | Documentation 1.2.0 + presentation 1.0.0 | pass | **pass** | **pass, pass in both phases** | pass, pass, pass, pass, 7 |
| `presentation-7` (fixture) | internal | Documentation 1.3.0 + presentation 1.0.0 (carried) | pass | **pass** | **pass, pass in both phases** | pass, pass, pass, pass, 7 |
| `presentation-8` (fixture) | public-presentation | both carried | pass | **pass** | **pass, pass in both phases** | **pass for every kind** |
| local artifact (`--local`) | local | Documentation + presentation | pass | pass | pass, pass in both phases | pass for local and the probe; 7 for verification, protected and deployable (Landing's rule for a local release) |

**Reading it.**

- **Backward compatibility holds.** The five committed releases are byte-identical to `HEAD` and keep their results in the `documentation` phase, installation and `prepare` included. In the `visual` phase each is refused at gate 5 for lacking the presentation artifact: Landing's phase rule, unchanged, not an incompatibility. Gate 7 is Landing's eligibility: an internal release is never `deployable`.
- **The new releases pass what Landing applies to them.** Parsed, coherent (rule 5 included), carried-forward without a change of bytes, installed **offline** with the presentation artifact's 23 exact runtime dependencies resolved from the local npm cache (no network at all, stricter than Landing's `--prefer-offline`), and `prepare` passes in both phases. Landing's Documentation permanence gate passes for Documentation `1.3.0` against Landing's published URLs.
- **Landing's documentation phase accepts a release that holds the presentation artifact**, so Landing can adopt one before it enters its visual phase.

### Negative releases

| Fixture | Rule expected to refuse | Landing |
|---|---|---|
| `n1` `studioBuiltFrom` naming another integrity | coherence rule 5 | refused, gate 4, both phases |
| `n2` `studioBuiltFrom` with its keys in the other order | coherence rule 5, compared as JSON text | refused, gate 4, both phases |
| `n3` contract `components` missing from the manifest | coherence rule 4 | refused, gate 4, both phases |
| `n8` `studioBuiltFrom` in a release without the presentation artifact | coherence rule 5 | refused, gate 4, both phases |

The tarball-level negatives of the earlier run (`n4` a peer outside React, `n5` a lifecycle script, `n6` a `bin`, `n7` a range dependency) were **not** repeated: they exercise Landing's pre-check code, which is the same revision (`e01ba4f`, unmodified) as in the [earlier record](./landing-compat-2026-12-17.md), and the final artifact's own pre-check and the Toolkit's safety rules (GT-R4, `presentation-safety.test.ts`) passed. The earlier observation stands: **Landing has no rule on peer dependencies**; the Toolkit refuses one.

### Limitations

- The scratch consumer reproduces Landing's root workspace layout, one workspace manifest with the Toolkit package, React and React DOM, the vendored pin and the published-URL record, not Landing's whole application: Next.js and Landing's own build, typecheck, lint and tests (`verify`) were not run, because they concern Landing's application, not the Toolkit's packages.
- The fixtures' approvals, compatibility scaffold and re-verified pages are scratch scaffolding in a copy and are **not** Product Owner records. The first real ordered release needs its own approval entries, commit and tag, its own `--compatibility` citation of this record, and, for public presentation, Reconcile's currency work.
- Fixture releases were produced from a copy of the working tree, not from a tagged, clean revision of this repository.
