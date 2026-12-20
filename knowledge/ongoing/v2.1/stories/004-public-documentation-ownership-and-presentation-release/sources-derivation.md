# Source declarations: derivation (slice 6)

Story v3/004, slice 6.2 (FR-015, OQ-9 A). How `public-documentation/sources.json` was derived. Every page's `verified.record` cites this document; `verified.revision` is `import`, meaning the page's statements were verified at the basis `b1ee83d6d0448f24338e78cd1d661ecf8013a57a` by Landing Story v1/004's content evidence and imported unchanged.

## Derivation

**Input, read once (2026-12-16) and never written:** Landing Story v1/004's per-page content evidence at Landing `e0f52e4`, all recorded at Toolkit revision `b1ee83d`:

| Unit | Pages | SHA-256 |
|---|---|---|
| `content-evidence/B.md` | 6 | `d083544d8e501496660f0c42571d50f91357f9000121e3d4ef9e49dd266e3598` |
| `content-evidence/C.md` | 8 | `d04871ecb747744d46c48f4eabf6e1100379bc9baeb7cb0adcab72f8a82e54f3` |
| `content-evidence/D.md` | 7 | `a3593576183d7c7f7c047efaaf5758a196784a19b7a179c509945792094fc96c` |
| `content-evidence/E.md` | 5 | `3486a4846af4ca126abc8c6f3e558ab5f96f40cc6b1e3914e13ee392b26cb165` |
| `content-evidence/F.md` | 8 | `2e489641b414a0c253311160854e8afcd1e0e189fad72436419da5aa48a32909` |
| `content-evidence/G.md` | 4 | `fb4d6ecd6cc082e70c85fc2958b410a55739d10ed769e63c1406ce330a8d98fe` |
| `content-evidence/H.md` | 2 | `03429a33f353ee71ce5a7517ed2da1db5f65db70fbfc8bae58763d5681d6858f` |

**Method (mechanical, by a one-time script in a scratch directory):**

1. Each page section (`## N. P<nn> <title>: /docs/<path>/`) is one page; its key is the URL path without `/docs/`, as in `documentation.json`'s `files`. 40 sections, one per page.
2. Every cited source in the section is resolved with the unit's own abbreviation key: `P/` `knowledge/fundamental/product/`; `M/` `knowledge/fundamental/methodology/`; `DM`, `DM-RC`, `TM`, `AG` the methodology resources; `SK/<name>` that Skill's resource; `PL` `tools/distribution/contract/PLATFORMS.md`; `MAN` `packages/methodology/manifest.json`; `PREP` `docs/preparing-an-existing-project.md`; `MU`, `AI`, `PS`, `PVW`, `DIST`, `CLI-K`, `PI`, `PA`, `PV` their product files; `SRC` the code files the unit lists (the named file where a cell names one, otherwise the unit's whole list); and any repository path written in full. Abbreviations are matched only in a table's source column, so that prose such as "AI agent" is not read as a citation. Captures (`CAP`) and Landing's own records are not Toolkit sources and are not declared.
3. Each resolved path must exist at `b1ee83d`; its digest is the SHA-256 of `git show b1ee83d:<path>`.

**Adjustments, each with its reason:**

- reference/cli: the brace list `apps/cli/src/commands/{init,adopt,validate,update,agents,agent,studio}.ts` expanded to its seven files; the accompanying glob `apps/cli/src/commands/*.ts` not expanded
- reference/troubleshooting: the directory `apps/studio/src/server/` dropped (a directory has no digest; its cited files are declared individually)
- reference/troubleshooting: the directory `apps/studio/src/page/` dropped (a directory has no digest; its cited files are declared individually)
- reference/troubleshooting: the directory `apps/cli/src/commands/` dropped (a directory has no digest; its cited files are declared individually)
- reference/troubleshooting: the directory `packages/agents/src/` dropped (a directory has no digest; its cited files are declared individually)
- concepts/roles and guides/product-methodology: `knowledge/fundamental/show-runners/` (and its `README.md`) cited, but it does not exist at `b1ee83d` (no Show-Runner is configured); not declared. The pages state that absence; adding Show-Runners later is a change to the methodology's resources or this repository's knowledge, which the declared methodology resources and an `impact` review cover.

**Result:** 40 pages, 367 page-source pairs over 71 distinct files; every page has at least one source, so no reasoned empty declaration was needed. Every declared path is covered by `public-documentation`'s `rddTest.extraReads` (GT-D8).

**Limits.** The declarations are as complete as Landing's evidence tables, which cite sources per statement. A statement whose source column cites no Toolkit file contributes nothing. From the import on, page changes and their sources follow PM-1: a page's digests are refreshed only by `verify-page` with a cited record of the check.
