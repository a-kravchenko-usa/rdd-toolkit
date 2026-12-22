# Compatibility run against Landing's actual consumer, 2026-12-17

Story `v3/005`, Slice 9.5 (FR-052, FR-054 offline installation, AC-058; plan §6.4, PD-1). The record that `--compatibility` cites for the first ordered release that holds the presentation artifact: Landing's **actual** manifest parser, gates, pre-check, installation process and `prepare` were executed, read-only toward Landing, on every existing release and on fixture releases with and without the presentation artifact. Not a committed test: the release tool's guard GT-R2 keeps Landing paths out of its sources and tests, and its own tests restate the gates it relies on (`manifest-activation.test.ts`).

## Run of 2026-12-17

- **Result:** compatible
- **Tool sources:** 0b1424a77888d066ae94aca35bf20a177cb8f8f43bc9a8e1c567a034ec6bdbd9
- **Consumer revision:** RDD Toolkit Landing `e01ba4f7b3b971b86a58a1dc6236bb1f4936a966` (`main`), declared phase `documentation`, pinned `presentation-1`
- **Toolkit state:** commit `5a4aeb0732108e4dd2272c1ebbeb2c462ab05516` with the uncommitted work of Slices 2 to 9 (test reporter fingerprint `dirty:b46935c796ac`)

`Tool sources` is the SHA-256 the gate computes over `tools/presentation/src/` (each file as `<path>\0<SHA-256>\n`, in path order), for the tool that produced the fixtures. A change to the tool's sources after this run makes the record inapplicable: the gate then refuses it, and a new run is needed before the first ordered release with the presentation artifact (plan §6.5 C1 repeats the run on the final tool).

### Landing, read-only

| | Before | After |
|---|---|---|
| `HEAD` | `e01ba4f7b3b971b86a58a1dc6236bb1f4936a966` | the same |
| `git status --porcelain` | empty (0 lines) | empty (0 lines) |
| Files in the checkout modified during the run (any path but `.git`, `node_modules` included) | | none |

The before record was taken at 13:04:41 and the after record at 13:08:33 (-06:00); the run lay between them. Landing's modules were imported by absolute path and executed in a separate process; every `root` handed to them was a scratch consumer outside both repositories. The only Landing entry with a newer timestamp is the `.git` directory itself, from the two `git status` reads; its index file is unchanged.

**Observed afterwards, not caused by this run.** At 13:25 Landing's working tree showed two changes made after the after record: `knowledge/ongoing/v1/v1.md` modified at 13:10:33 and a new `knowledge/ongoing/v1/stories/008-simulate-demo-project-dataset/` at 13:23:56, with `HEAD` still `e01ba4f`. They are Landing's own Story records, written by other work in Landing; none of this run's scripts names or writes a Landing path, and nothing of this session wrote to Landing. They were neither read nor changed here.

### How the run was made

All in `<scratchpad>/landing-compat/`, outside both repositories; Node `v24.22.2`, npm `11.19.1`.

1. **Scratch copy of the Toolkit.** Every file Git would commit (`git ls-files --cached --others --exclude-standard`, existing files only: 1,940) copied into `toolkit/`, initialized as its own repository (base commit `de98218`), `node_modules` linked to the Toolkit's. Git ran only in that copy.
2. **Fixture releases, produced by the new tool** in the copy (`produce-fixtures.mjs`, calling the working tree's built `tools/presentation/dist`, whose sources were checked equal to the copy's by the digest above). Fixture-only scaffolding in the copy: stand-in modules carrying the marker for the five component entries that Slices 10 to 15 write (an ordered release refuses entries not yet provided), approval entries in a scratch record, a scratch compatibility record so that the gate admits `presentation-6`, and, before the public-presentation fixture, `verify-page` of the six pages whose declared sources drifted. None of this exists outside the copy.
3. **Negative fixtures** (`negatives.mjs`), crafted from the copy's `presentation-6` and `presentation-9`.
4. **A local artifact** from this repository's working tree by the command line: `node tools/presentation/dist/cli.js produce-local --out <scratch> --presentation new`.
5. **Landing's run** (`landing-run.mjs`). For every release directory: `parseManifest` (gate 2); coherence rules 1 to 5 and rule 3 against Landing's pin (gate 4); in the `documentation` phase (Landing's setting) and the `visual` phase (`context.phase`): `checkPhase` (gate 5), `checkCompatibility` (gate 6) and `precheck`; `checkEligibility` (gate 7) for `verification`, `protected` and `deployable`. Then Landing's installation, step for step as its `install` does it, into a copy of a scratch consumer that already holds Landing's current pin installed the same way: the release directory copied to `vendor/rdd-toolkit/`, exact `file:` dependencies written, the Toolkit packages' lockfile entries dropped, `npm install --ignore-scripts --offline --no-audit --no-fund`; then `prepare({ phase, write: false })`, gates 1 to 8, the Documentation's validator, renderer support and URL permanence against Landing's `published-urls.json` included, in both phases.

### Fixture releases

| Release | Kind | Artifacts (producer) | `studioBuiltFrom` |
|---|---|---|---|
| `presentation-6` | internal, the first with the presentation artifact (`--compatibility`) | Documentation 1.2.0 (`presentation-4`), carried; presentation 1.0.0 (`presentation-6`), new | `@rdd-toolkit/presentation`, `sha512-pxVepYzj…aySw==` |
| `presentation-7` | internal, Documentation-only | Documentation 1.3.0 (`presentation-7`), new; presentation 1.0.0 (`presentation-6`), carried | the same |
| `presentation-8` | public-presentation | both carried (`presentation-7`, `presentation-6`) | the same |
| `presentation-9` | internal, without the presentation artifact | Documentation 1.3.0, carried | absent |

Each fixture with the artifact passed the provenance step at its own source revision: Studio's page `index.html` `79e9833f…0347`, `studio.js` `c18bb6a5…9898`, `studio.css` `aabb362b…dce8` (the same three digests as this repository's own build), from 121 package modules, `inputsDigest` `87d2d219…b284`. `check` on the copy's releases root: consistent.

### Results

`pass`, or the gate that refused. "Install" is Landing's installation; "prepare" is gates 1 to 8 on the installed state.

| Release | Gate 2 | Gate 4 | Documentation phase: gates 5, 6, pre-check, prepare | Visual phase: gates 5, 6, pre-check, prepare | Install | Gate 7: verification, protected, deployable |
|---|---|---|---|---|---|---|
| `presentation-1` | pass | pass | pass, pass, pass, pass | 5, 6, 5, 5 | pass | pass, pass, 7 |
| `presentation-2` | pass | pass | pass, pass, pass, pass | 5, 6, 5, 5 | pass | pass, pass, 7 |
| `presentation-3` (public) | pass | pass | pass, pass, pass, pass | 5, 6, 5, 5 | pass | pass, pass, pass |
| `presentation-4` | pass | pass | pass, pass, pass, pass | 5, 6, 5, 5 | pass | pass, pass, 7 |
| `presentation-5` (public) | pass | pass | pass, pass, pass, pass | 5, 6, 5, 5 | pass | pass, pass, pass |
| `presentation-6` | pass | pass | pass, pass, pass, pass | pass, pass, pass, pass | pass | pass, pass, 7 |
| `presentation-7` | pass | pass | pass, pass, pass, pass | pass, pass, pass, pass | pass | pass, pass, 7 |
| `presentation-8` (public) | pass | pass | pass, pass, pass, pass | pass, pass, pass, pass | pass | pass, pass, pass |
| `presentation-9` | pass | pass | pass, pass, pass, pass | 5, 6, 5, 5 | pass | pass, pass, 7 |
| local artifact (`--local`) | pass | pass | pass, pass, pass, pass | pass, pass, pass, pass | pass | 7, 7, 7 |

**Reading it.**

- **Existing releases keep their current results.** `presentation-1` to `presentation-5` are byte-identical to their committed files (`git diff HEAD -- presentation-releases` shows only `MANIFEST.md`); Landing accepts each in the `documentation` phase, installs it and passes `prepare`. In the `visual` phase each is refused at gate 5 for lacking the presentation artifact: Landing's phase rule, unchanged, and no incompatibility. Gate 7 is Landing's eligibility: an internal release is never `deployable`.
- **New releases pass the gates Landing applies to them** in both phases: the internal, the Documentation-only and the public-presentation release with the artifact are parsed, cohere (rule 5 included), install offline by Landing's process, and pass `prepare`'s gates 1 to 8. Landing's **documentation phase accepts** a release that holds the presentation artifact (it verifies kinds it does not require), so Landing can adopt such a release before it enters its visual phase.
- **The local artifact,** whose five component entries are still stubs, is accepted with `--local` and, as Landing's rule says, eligible for no build kind but local and the probe.
- **Offline installation (FR-054, PD-1):** every installation above used `--offline`, so no network was involved. The artifact has no runtime dependency yet; the PD-1 packages arrive with `./preview` and `./source` (Slices 14 and 15) and the run is repeated then.

### Negative fixtures

| Fixture | Rule expected to refuse | Landing | The Toolkit (`manifestProblems`, `packageProblems`) |
|---|---|---|---|
| `n1` `studioBuiltFrom` naming another integrity | coherence rule 5 | refused, gate 4 | refused, gate 4 |
| `n2` `studioBuiltFrom` with its keys in the other order | coherence rule 5, compared as JSON text | refused, gate 4 | refused, gate 2 (key order) |
| `n3` contract `components` missing from the manifest | coherence rule 4; gate 6 in the visual phase | refused, gate 4 (and gate 6, visual) | refused, gates 4 and 6 |
| `n4` a peer dependency outside React | a Toolkit rule | **accepted by every gate and the pre-check**; installation failed offline only because the peer is not in the npm cache | refused: only `react` and `react-dom` may be peers |
| `n5` a lifecycle script | pre-check | refused, pre-check (gate 0) | refused |
| `n6` a `bin` | pre-check | refused, pre-check | refused |
| `n7` a range dependency | pre-check | refused, pre-check | refused (and not in the notices) |
| `n8` `studioBuiltFrom` in a release without the presentation artifact | coherence rule 5 | refused, gate 4 | refused, gate 2 |

Landing's other restrictions keep refusing (n5 to n7): the amended dependency contract does not weaken them.

**Observation for the Product Owner, not an incompatibility (n4).** Landing has no rule on peer dependencies: an artifact declaring a peer outside React passes all of Landing's gates and its pre-check. The Toolkit refuses such an artifact at production and in `check` (GT-R4, the presentation safety rules), so no Toolkit release can carry one. Whether Landing adds the rule is Landing's decision; nothing here changes Landing.

### Limitations

- The scratch consumer reproduces Landing's root workspaces, `apps/landing` manifest entries for the Toolkit package and React, the vendored pin and `published-urls.json`, not Landing's whole application: Next.js and Landing's development dependencies were not installed. The gates concern the Toolkit's packages; Landing's own build, typecheck and tests (`verify`) were not run, because they would need Landing's application installed and were not part of plan §6.4.
- Landing's `install` uses `--prefer-offline`; the run used `--offline`, which is stricter (no network at all).
- The fixtures' five component entries are stand-ins; the run is repeated on the final package at C1 (plan §6.5).
- Raw evidence (scripts, JSON results, fixture releases) stays in the session's scratch directory and is not tracked, as the constitution requires for bulky evidence; it holds local paths.
