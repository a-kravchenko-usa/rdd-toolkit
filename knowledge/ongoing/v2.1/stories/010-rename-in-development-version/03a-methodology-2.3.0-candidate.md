# 010-rename-in-development-version — Methodology 2.3.0 candidate (SUPERSEDED, 2026-12-19)

> **Superseded.** The Product Owner approved this candidate and the freeze was carried out, then withdrawn the same day when the first real Claude Code run showed that a Story hub's `Version` field was left at the old name (option A). The repository was returned to its pre-freeze state. The corrected candidate, with recomputed identities, is in [03b-methodology-2.3.0-corrected-candidate.md](./03b-methodology-2.3.0-corrected-candidate.md). The identities below are kept as the history of what was approved first and are **not** valid for any freeze.


Prepared 2026-12-19 by slice 4 of [03-tasks.md](./03-tasks.md). **Nothing is frozen.** The candidate exists only outside the repository; `git status --short packages/methodology tests/fixtures/historical` prints nothing, `2.2.0`'s ledger entry, resources, rule set, location set and every historical fixture are exactly as they were. Slice 5 does not start until you approve this candidate in your own words.

## 1. What is proposed

Methodology **`2.3.0`**: the 17 resources of `2.2.0` plus the Skill `rdd-rename-version`, with the two governing and template texts changed only by this Story's approved wording.

| | `2.2.0` (frozen) | `2.3.0` (candidate) |
|---|---|---|
| Resources | 17 | **18** |
| Resource-set identity (ledger) | `b0219975e47cdebdee2c6ca562a2f825a29c8ee95cc63a0f82092f8aca6b307e` | **`7b01ed8a76e68b2bafafd0d73e0bfa1d1f43c90052ef85f5d720c67e430c6221`** |
| Update location set identity (new, to be recorded and accepted) | (existing set, unchanged) | **`f224ae73fd540c3ff6b0fb46cee3584f8d730674c1e44f404ec367fae45cef05`** |

## 2. Resource changes, byte by byte

| Resource | Change | Size | SHA-256 |
|---|---|---|---|
| `.claude/skills/rdd-rename-version/SKILL.md` | **Added** (kind `skill`): byte-identical to the development copy at `.claude/skills/rdd-rename-version/SKILL.md` as it stands now | 15,080 | `34cce5d1a7b62fbff135958da440c3beb743881c493ecc7af44c48026f647cf8` |
| `DEVELOPMENT_METHODOLOGY.md` | **Changed**: the development copy, which differs from `2.2.0` in exactly three places: the `Formerly` sentence of §1, the new `/rdd-rename-version` section of §6, and the Fundamental exception of the Version Operation Boundaries | 87,221 to 91,104 | `8ed8426d88b4991cd09d6047934cd46a3bd5522c6a4487375c75f49a86ff207d` |
| `AGENTS.md` (template) | **Changed**: the `2.2.0` template with the same three constitutional sentences as this repository's `AGENTS.md` (the command named among the version lifecycle operations; the rename's reference-repair sentence; the Fundamental update sentence), and nothing else | 15,391 to 15,736 | `95aeeff90447d769583a08386d70b2cad9bc048aff1a676854582fe9b8cbe1e5` |
| The other 15 resources (12 Skills, `TEST_METHODOLOGY.md`, `PRODUCT_METHODOLOGY.md`, `rdd-migrate`) | **Unchanged**, byte for byte | | |

**The real-agent verification (slice 6) will use the Skill above and no other content**: before every run its SHA-256 is compared with the manifest's. Any later change to the Skill changes the identity and needs a new candidate.

## 3. What would be written if you approve (slice 5), and what stays untouched

- Written: the three resources into `packages/methodology/resources/` by the storage mapping; `manifest.json` (`2.3.0`); `version-ledger.json` (the `2.3.0` identity above; `2.2.0` untouched); `update-location-record.json` and `ACCEPTED_UPDATE_LOCATION_SETS` (the new location set); a `2.3.0` structural rule set and a `2.3.0` record contract set, both identical in content to `2.2.0`'s (the layout and the nine contracts do not change), with their pinned fingerprints; `INITIAL_VERSION_METHODOLOGY`; `tools/distribution/contract/inventory.json` (one more entry, 209 to 210); the adapter baseline fixture; and the tests that name `2.2.0` or a count it fixes (see 4).
- **Not touched, ever:** the `2.2.0` ledger entry, its rule set, its record contract set, its accepted location set, and `tests/fixtures/historical/**` (the byte-exact installed `2.0.0` and `2.1.0` projects).
- **Effect on users:** a new project, `rdd adopt` and `rdd update` from `2.2.0` receive the Skill through the existing mechanism; a project on `2.2.0` keeps working and Studio says the command is not installed there. No CLI subcommand is added.

## 4. What slice 5 will have to update (the ripple), found by search, not by a run

57 source and test files in this repository mention `2.2.0`; most only label a methodology version or a fixture. Those that pin the bundled version or a count and will fail until updated, by area: `apps/cli/test` (init, update, validate, completion, migration and archive scenarios, the records fixtures), `apps/studio/test` (records, snapshot, archive, the availability stub of this Story), `packages/core` (`INITIAL_VERSION_METHODOLOGY`, the records and validation tests, snapshot derivation), `packages/methodology` (`src/records/contracts.ts`, `src/structure/rule-sets.ts`, `test/records.test.ts`, the manifest and ledger), `packages/agents/test/fixtures/claude-code-baseline.json`, `packages/presentation` (snapshot fixtures), `tools/methodology/test` (accepted version, structure rules, record contracts, the migration Skill), `tools/distribution` (the matrix, the methodology content, the inventory count, the statement and `contract/required-disclosures.json`) and `tools/presentation` (the manifest activation and production tests). The exact set is found in slice 5 by running the suites; none of the historical fixtures is edited.

## 5. Checks made on the candidate

- `tools/methodology regenerate --version 2.3.0` into the scratch copy wrote an 18-resource manifest and the ledger entry above; `2.2.0`'s entry is unchanged in that ledger.
- `tools/methodology verify --development-copy --include-templates` against the scratch copy: 2 informational differences (the two templates, by design), exit 0; the Skill and `DEVELOPMENT_METHODOLOGY.md` equal the development copy.
- `tools/methodology locations` lists the 18 locations and the new set identity; the Toolkit does not yet accept it (accepting it is part of slice 5).
- Reproduction: copy `packages/methodology/{resources,manifest.json,version-ledger.json,update-location-record.json}` to a scratch directory, add the Skill and the two changed texts, run `node tools/methodology/dist/cli.js regenerate --version 2.3.0 --kind .claude/skills/rdd-rename-version/SKILL.md=skill --resources <dir>/resources --manifest <dir>/manifest.json --ledger <dir>/version-ledger.json`. (The session's scratch copy is `/private/tmp/claude-501/s/103623125994/scratchpad/candidate-2.3.0/`; it may be cleared.)

## 6. Decision asked

Approve, or ask for changes to, this candidate: version `2.3.0`, identity `7b01ed8a…6221`, the 18 resources above, the new location set `f224ae73…ef05`, and the unchanged rule and contract sets. Approval authorizes slice 5 and then slice 6; it is a **separate** decision from the Story's other approvals and records no freeze of anything but what slice 5 writes. If you change the Skill, the methodology text or the constitution wording, the identities change and a new candidate is presented.
