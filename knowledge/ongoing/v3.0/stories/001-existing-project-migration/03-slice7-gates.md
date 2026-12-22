# 009-existing-project-migration — Slice 7: requests for the gates PA-5 and PA-3

**Presented 2026-12-07, after Slice 6. Nothing here is applied.** Slice 7 starts with two approvals that the plan reserves to the Product Owner: **PA-5** (the exact text of the bootstrap procedure, with the README section that links it) and **PA-3** (the complete proposed changes to the distribution inventory and its contract). Both are requested together because the packaged documentation is one entry of the inventory change.

## 1. PA-5: the exact text

- **The procedure:** `docs/preparing-an-existing-project.md`, exactly as you reviewed it for the final PA-1 and as clarified since (the safety contract), 109 lines; its status banner reads "draft, pending the Product Owner's approval of its final text". On approval I change only that banner to a plain statement that the text is the approved procedure of this Toolkit version and add nothing else. Its preparation-record block stays byte-identical to the block in `DEVELOPMENT_METHODOLOGY.md` §7.10 (the record-format test checks it, now against the distributed copy).
- **The README section** (new, after "RDD and RDD Toolkit", before "License"; exact proposed text):

> ### Bringing an existing project into RDD
>
> A project that was never initialized by the Toolkit can adopt RDD in two ways. A project whose governing documents already match the bundled methodology, or that already has a Toolkit manifest on an earlier methodology, uses `rdd adopt` or `rdd update`. Any other project, with legacy instructions, an earlier methodology or its own knowledge folders, is first prepared with the AI-assisted procedure in [docs/preparing-an-existing-project.md](docs/preparing-an-existing-project.md) (also contained in the npm package), which relocates only what blocks `rdd init`, with your approval of every item, then initialized and migrated with the `/rdd-migrate` Skill. A compatible RDD project may also run `/rdd-migrate` directly when its prerequisites hold. Preparation never replaces a valid Toolkit manifest, and an integration cannot yet be added to an already initialized project.

- The Toolkit's commands, their help and exit codes are unchanged; no output mentions the procedure (verified by SC-005 and the boundary assertion). `Q-006` is disclosed in the procedure and stays `Open`.

## 2. PA-3: the complete proposed inventory changes

Evidence of the current state: the shared candidate fails the inventory contract with exactly one finding, `unexpected: lib/methodology/resources/_claude/skills/rdd-migrate/SKILL.md.resource: the entry is not declared in the inventory`. Everything else in the 96-entry inventory matches the staged package.

| # | File | Change |
|---|---|---|
| 1 | `tools/distribution/contract/inventory.json`, component `methodology` | summary "its 16 resources" becomes "its 17 resources" |
| 2 | same | **added** entry `lib/methodology/resources/_claude/skills/rdd-migrate/SKILL.md.resource` (file, not executable, `governedBy: { manifest: true }`), placed between `rdd-implement` and `rdd-plan` |
| 3 | same | **new component** `documentation`: "The Toolkit's AI-assisted preparation procedure, packaged next to the methodology it prepares for"; one **added** entry `docs/preparing-an-existing-project.md` (file, not executable, `governedBy: { source: "docs/preparing-an-existing-project.md" }`), so verification compares it byte for byte with the repository file |
| 4 | `tools/distribution/contract/descriptor.json`, `package.files` | `"docs"` **added** (the allowlist becomes `LICENSE`, `PLATFORMS.md`, `bin`, `dist`, `docs`, `lib`) |
| 5 | `exclusions.json`, `scan-patterns.json`, `policy.json` | **no change**; I will run the scan over the new entries and report any match before touching them |
| 6 | `PLATFORMS.md`, `required-disclosures.json` | **byte-identical** (PD-5); every claim is re-verified against the final candidate in slice 13 |
| 7 | Story 008 evidence `evidence/5f5e5be2…fe46/` | unchanged (a digest listing before and after) |

Resulting inventory: **96 entries become 98** (one added to `methodology`, one in the new `documentation` component). Removed entries: none. Changed entries: none other than the summary text.

**Assertions that follow from it (registered when changed, category D unless noted; none weakened or made version-agnostic):** `inventory.test.ts` (96 to 98; per-component counts; the new component), `assembly.test.ts` and `publication.test.ts` (entry and file counts, the allowlist), `methodology-content.test.ts` (`2.1.0`, 17 resources, the new identity; category R), `matrix.test.ts` (37 to 38 cases), the harness (a new case `update-from-2-0-0` built from the authenticated historical fixture of slice 1; Linux checks 42 to 43), the installed test (the packaged documentation exists in both modes, is byte-identical and readable with no project), and the boundary assertion (no CLI or Core source names the procedure file, `rdd-preparation`, `RECORD.md`, `000-migration` or `.000-migration.lock`, and no `tools/` path in the inventory).

## 3. What happens after your decision

On approval of PA-5 and PA-3 I change the banner, add the README section, apply items 1 to 4, verify the staged candidate **in both directions** (every declared entry present, no undeclared entry), build SC-005 and SC-006 and the matrix case, register the assertion changes, and pack a **rehearsal candidate** (pack, verify, `npm test`; no evidence status). Then I stop at the end of slice 7: the next gate is PA-6 for AG-1. If you amend any item, I apply your wording and re-present only what changed.
