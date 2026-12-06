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

