# Test Status (by hand)

Actual manual verification, recorded separately from the automated results in [`TEST-STATUS.md`](TEST-STATUS.md) (`TEST_METHODOLOGY.md` §8.1). Each entry states what was run, the outcome and the execution context. Plans and coverage gaps are not recorded here; nothing is inferred from a plan, a checkbox or a Story status.

Execution context for the entries below: macOS (Darwin), Node v24.22.2, base commit `30f63b18c908fd80ef2f7caff18bac4a64a0a54c` with uncommitted changes (the Story 002 work in progress), executed 2026-12-05T23:59:11-06:00. Commands are run from the repository root.

## Story 002, methodology distribution: initial distribution acceptance

These checks establish that methodology version `1.0.0` is the distribution approved by the Product Owner. They are one-time acceptance checks, not permanent gates: the permanent gates are the automated tests `tools/methodology/test/distributed-copy.test.ts` and `accepted-version.test.ts`.

Source of the distribution (Product Owner decision, 2026-12-05): no separate authoritative directory exists; the repository's current methodology is the canonical starting point, with `AGENTS.md` as a generic template (sections 2 and 6 replaced by placeholders), `PRODUCT_METHODOLOGY.md` as an empty generic template, and every governing document and Skill byte for byte. The comparison source is an isolated snapshot prepared from those files outside the repository (`methodology-source-snapshot`, 14 files; checksums in the Story implementation log). The Product Owner approved the 14-resource inventory and both templates before version assignment.

| ID | Check | Command | Outcome |
|---|---|---|---|
| P1 | Copy the 14 resources into `packages/methodology/resources/` under their storage names, byte for byte, with no manifest and no ledger | a one-time copy script using `toStoragePath` | **Done**: 14 files; no manifest, no ledger |
| A1 | Pre-version fidelity check against the snapshot | `node tools/methodology/dist/cli.js verify --source <snapshot>` | **Passed**, exit 0: `manifest: absent (pre-version state); content compared only`, 0 source files outside the layout, `result: no differences` |
| A2 | Initial set and kinds | decoded stored paths compared with the approved set | **Passed**: exactly 14 paths, no undecodable name, no non-regular entry. Kinds assigned: `governing` for `DEVELOPMENT_METHODOLOGY.md` and `TEST_METHODOLOGY.md`; `template` for `AGENTS.md` and `PRODUCT_METHODOLOGY.md`; `skill` for the ten `.claude/skills/<name>/SKILL.md` |
| A3 | Template content | text search and byte comparison | **Passed**: `AGENTS.md` contains neither `RDD Toolkit is an open-source`, `apps/sandbox/` nor `Local-first:`, keeps the placeholder text of sections 2 and 6, and is byte-identical to the original template at commit `e71dc34`; `PRODUCT_METHODOLOGY.md` is the 21-byte heading `# Product Methodology` |
| P2 | Assign the version | `node tools/methodology/dist/cli.js regenerate --version 1.0.0 --kind <path>=<kind> …` (14 kinds) | **Done**, exit 0: `resources: 14`, `manifest: written`, `ledger: version added` |
| A4 | Complete check after assignment | `node tools/methodology/dist/cli.js verify --source <snapshot>` | **Passed**, exit 0: manifest check clean, `result: no differences` |
| A5 | Version and listing through Core | `getMethodologyVersion()`, `listMethodologyResources()` and `readMethodologyResource()` from the built `@rdd-toolkit/core` | **Passed**: version `1.0.0`; 14 resources listed sorted by path with the A2 kinds; all 14 read and verified |
| A6 | Accepted identity recorded | the ledger entry for `1.0.0` | **Recorded**: `a2a0dbc78a5a67b428156478bc2ebeb85a233aab3770394b9c20391a7fc9f4ba`, the literal pinned by `accepted-version.test.ts` |
| P3 | Development-copy diagnostic, for information only | `node tools/methodology/dist/cli.js verify --development-copy` (and with `--include-templates`) | **Ran**, exit 0 (informational): templates `not-compared`, `result: no differences`; with `--include-templates`: `different AGENTS.md` (expected, the development `AGENTS.md` is customized), 1 difference. Not a failure. |

## Story 002, AC-016: development artifacts unchanged by build, lint, typecheck and test

Executed 2026-12-06T00:01:17-06:00 on macOS, Node v24.22.2, base commit `30f63b18c908fd80ef2f7caff18bac4a64a0a54c` with uncommitted changes. One checksum over every file of `packages/methodology/resources/` (sorted by path), `manifest.json` and `version-ledger.json`, taken before and after `npm run build && npm run lint && npm run typecheck && npm test` (the full, unfiltered run, which includes the packaged-install test and so also packing).

| Run | Before | After | Outcome |
|---|---|---|---|
| 1 (one test failed, a test defect) | `f26ae2bb71f2204e35d2fd95fd98589da295a33ebe0ef3f2e921ee6b44537eea` | `f26ae2bb71f2204e35d2fd95fd98589da295a33ebe0ef3f2e921ee6b44537eea` | **Identical** |
| 2 (all tests passed) | `f26ae2bb71f2204e35d2fd95fd98589da295a33ebe0ef3f2e921ee6b44537eea` | `f26ae2bb71f2204e35d2fd95fd98589da295a33ebe0ef3f2e921ee6b44537eea` | **Identical** |

The checksum is the SHA-256 of the sorted lines of per-file SHA-256 values (`shasum -a 256`). No build, lint, typecheck, test or packing step created or changed the distributed resources, the manifest or the methodology version.


## Story 003, project initialization: manual checks M-1 and M-2

Executed 2026-12-06 (between about 09:50 and 10:00, UTC-06:00) on macOS 27.2.1 (Darwin), Node v24.22.2, base commit `6e56705764a64159ae063a6da349d1a808dfd1fc` with uncommitted changes (the Story 003 work in progress). The built executable `apps/cli/bin/rdd.js` was run in isolated temporary locations only; nothing inside the repository was touched.

| ID | Check | Command | Outcome |
|---|---|---|---|
| M-2 | The set installed for methodology `1.0.0`, and byte fidelity of the smallest resource | `rdd --cwd <empty temporary directory> init`, then a listing and the last byte of `PRODUCT_METHODOLOGY.md` | **Observed**: exit 0, 9 created: `.rdd/`, `.rdd/manifest.json`, `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md`, `PRODUCT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `knowledge/`, `knowledge/fundamental/`, `knowledge/ongoing/`. No other entry. `PRODUCT_METHODOLOGY.md` is 21 bytes and its last byte is `y` (no trailing newline). |
| M-1a | A case-sensitive volume exists for the check | `hdiutil create -size 20m -fs "Case-sensitive APFS" -volname rddcs -type SPARSE <image in the session scratchpad>`, then `hdiutil attach -nobrowse`; `diskutil info` | **Done**: file system personality `Case-sensitive APFS`, mounted at `/Volumes/rddcs` without administrator rights |
| M-1b | The case-variant cases on that volume (AC-006, AC-017) | `rdd --cwd <directory> init --dry-run` and `rdd --cwd <directory> init` for each directory below | **Passed**: every case gave the same outcome as on the case-insensitive host volume. Dry run and real run both reported one conflict and exit 1; the real run changed nothing (the directory held only the planted entries). |
| | a variant of a resource name (`agents.md`) | | conflict at `AGENTS.md`: `an entry differing only by letter case exists: "agents.md"` |
| | a variant of `knowledge` (`Knowledge`) | | conflict at `knowledge/`, name `"Knowledge"` |
| | a variant of `.rdd` (`.RDD`) | | conflict at `.rdd/`, name `".RDD"` |
| | a variant inside `knowledge/` (`knowledge/Fundamental`) | | conflict at `knowledge/fundamental/`, name `"Fundamental"` |
| | a variant of the manifest name (`.rdd/Manifest.json`, content `{}`) | | conflict at `.rdd/manifest.json`, name `"Manifest.json"`; it was neither read as a manifest nor treated as already initialized |
| | `AGENTS.md` (identical to the bundled one) and `agents.md` both present (possible only on a case-sensitive volume) | | conflict at `AGENTS.md`: variant `"agents.md"`, even though the exact name exists |
| | a clean directory on the same volume | | initialized normally: 9 created, 0 unchanged |
| M-1c | Cleanup | `hdiutil detach /Volumes/rddcs`, then removal of the image file | **Done**: the volume is no longer mounted and the image file no longer exists |

Limits: M-1 used the case-sensitive APFS volume of this macOS version only. Linux and Windows are not verified. The simulated case-sensitive port test remains the automated evidence for the same rule.

## Bug Fix Q-001: `rdd --version` with a broken CLI `package.json`

Date: 2026-12-06. Context: macOS, Node 24.22.2, the built `apps/cli` (`dist` and `bin`) copied into an isolated scratch directory whose `node_modules` linked to the repository's, against an uncommitted working tree based on `cd2dbe8`. The scratch directory was removed afterwards.

| ID | Check | Command | Outcome |
|---|---|---|---|
| F-1 | `package.json` missing | `node bin/rdd.js --version` | **Passed**: exit 1, stderr `rdd: error: the Toolkit version cannot be determined`, no path |
| F-2 | `package.json` without a `version` field | same | **Passed**: same message and exit code |
| F-3 | `package.json` with a non-string `version` | same | **Passed**: same message and exit code |
| F-4 | Valid `package.json` (`"version":"0.0.0"`) | same | **Passed**: stdout `0.0.0`, exit 0 |
| F-5 | `package.json` that is not valid JSON | same | **Observed, outside the CLI**: Node's own module loader refuses the package before any CLI code runs (`ERR_INVALID_PACKAGE_CONFIG`, with a stack trace and the absolute path). The CLI cannot handle this case. |

## Methodology 2.0.0: distribution acceptance

These one-time checks establish that methodology version `2.0.0` is the distribution approved by the Product Owner (decision of 2026-12-06: the `rdd-` Skill namespace for all twelve Skills and the final Bug Fix Lifecycle, distributed as authorized methodology maintenance without a Story). Executed 2026-12-06 on macOS (Darwin), Node v24.22.2, base commit `cd2dbe8` with uncommitted changes. The permanent gates remain the automated tests `tools/methodology/test/distributed-copy.test.ts` and `accepted-version.test.ts`.

| ID | Check | Command | Outcome |
|---|---|---|---|
| D1 | Replace the resources | copy `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md` and `.claude/skills/rdd-*/SKILL.md` to their storage names; remove the ten unprefixed Skill resources; keep `PRODUCT_METHODOLOGY.md` | **Done**: 16 resource files (2 governing, 2 templates, 12 Skills), no unprefixed Skill path remains |
| D2 | Generic `AGENTS.md` template | built from the development copy with the bodies of sections 2 and 6 replaced by the unchanged placeholders; the template's changes compared with the development copy's changes against `HEAD` | **Passed**: identical change sets; both placeholders present; none of `RDD Toolkit`, `apps/sandbox`, `Studio`, `MIT`, `macOS` |
| D3 | Assign the version | `node tools/methodology/dist/cli.js regenerate --version 2.0.0 --kind .claude/skills/<rdd-name>/SKILL.md=skill …` (12 kinds) | **Done**, exit 0: `methodology version: 2.0.0`, `resources: 16`, `manifest: written`, `ledger: version added` |
| D4 | Ledger | `version-ledger.json` | **Passed**: `1.0.0` keeps `a2a0dbc78a5a67b428156478bc2ebeb85a233aab3770394b9c20391a7fc9f4ba`; `2.0.0` recorded with `95b0d7290ce41cc82877d054d3af2f9347ef968d2ab58751ea67c25b3f1e2d46` |
| D5 | Development-copy diagnostic | `node tools/methodology/dist/cli.js verify --development-copy` and with `--include-templates` | **Ran**, exit 0 (informational): `no differences` without templates; with templates only `different AGENTS.md` (the expected template difference) |
| D6 | Full verification | `npm run build && npm run lint && npm run typecheck && npm test` | **Passed**: exit 0; 888 executed tests passed, 0 failed (recorded in `TEST-STATUS.md`), including `distributed-copy`, `accepted-version` and the offline `packaged-install` test |
| D7 | Distribution artifacts unchanged by D6 | SHA-256 of every file under `resources/`, `manifest.json` and `version-ledger.json` before and after D6 | **Passed**: identical |
| D8 | Installed result | `node apps/cli/bin/rdd.js --cwd <empty scratch directory> init` | **Passed**: `Initialized with methodology 2.0.0: 9 created, 0 unchanged.`; the manifest records 4 core resources and `methodologyVersion` `2.0.0`; the installed `AGENTS.md` equals the template byte for byte. The scratch directory was removed. |
| D9 | Accepted identity pinned | `ACCEPTED_2_0_0` added to `tools/methodology/test/accepted-version.test.ts` beside the unchanged `1.0.0` anchor; `npm run typecheck`, `npm run lint`, `npm test -- --workspace tools/methodology` | **Passed**: both anchors pass; 209 executed tests passed, 0 failed (recorded in `TEST-STATUS.md`) |
