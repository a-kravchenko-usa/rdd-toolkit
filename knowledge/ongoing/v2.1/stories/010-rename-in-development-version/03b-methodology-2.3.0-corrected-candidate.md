# 010-rename-in-development-version — Methodology 2.3.0, corrected candidate (for renewed freeze approval)

Prepared 2026-12-19, after the Product Owner's decision (option A) on the first real-agent run. **Nothing is frozen.** The repository bundles `2.2.0` again: `git status --short packages/methodology tests/fixtures/historical` prints nothing. Slice 5 does not run and the real-agent verification does not resume until you approve this candidate in your own words.

## 1. What changed from the superseded candidate

The Skill gains rule **R5** (the `Version` field of the Story hubs of the renamed version, Story 000's included, set to the new name), its report class, its never-rewritten counterpart and a verification line; `DEVELOPMENT_METHODOLOGY.md` §6 states the same in one clause. The constitution template is unchanged (the same three approved sentences). Nothing else differs.

| | Superseded candidate (withdrawn) | **Corrected candidate** |
|---|---|---|
| Methodology version | `2.3.0` | `2.3.0` (kept, by your decision: unreleased and uncommitted) |
| Resources | 18 | 18 |
| Resource-set identity | `7b01ed8a76e68b2bafafd0d73e0bfa1d1f43c90052ef85f5d720c67e430c6221` | **`3299ab4f7e57a30a162521c0d56ec37194ea40b76b19f9dfeb21f1966dcded9a`** |
| Update location set identity | `f224ae73fd540c3ff6b0fb46cee3584f8d730674c1e44f404ec367fae45cef05` | `f224ae73fd540c3ff6b0fb46cee3584f8d730674c1e44f404ec367fae45cef05` (**unchanged**: the same 18 locations and kinds) |
| Skill SHA-256 (size) | `34cce5d1a7b62fbff135958da440c3beb743881c493ecc7af44c48026f647cf8` (15,080) | **`8f954726876a798b3b85cfa1569dbaa9a956308585c7e48fbf37d3ebc1de8aaf`** (16,054) |
| `DEVELOPMENT_METHODOLOGY.md` SHA-256 (size) | `8ed8426d…ff207d` (91,104) | **`ff9c32ff4ef4ca744b9f5b3b54ba0e6423db6e38352377ac57adf632b647ef46`** (91,265) |
| `AGENTS.md` template SHA-256 (size) | `95aeeff9…e5` (15,736) | `95aeeff90447d769583a08386d70b2cad9bc048aff1a676854582fe9b8cbe1e5` (15,736, unchanged) |

## 2. Resource changes against `2.2.0`, byte by byte

| Resource | Change | Size | SHA-256 |
|---|---|---|---|
| `.claude/skills/rdd-rename-version/SKILL.md` | **Added** (kind `skill`): byte-identical to the development copy as it stands now | 16,054 | `8f954726876a798b3b85cfa1569dbaa9a956308585c7e48fbf37d3ebc1de8aaf` |
| `DEVELOPMENT_METHODOLOGY.md` | **Changed**: the development copy (three places: the `Formerly` sentence of §1, the `/rdd-rename-version` section of §6 now including the `Version` field clause, and the Fundamental exception of the Version Operation Boundaries) | 87,221 to 91,265 | `ff9c32ff4ef4ca744b9f5b3b54ba0e6423db6e38352377ac57adf632b647ef46` |
| `AGENTS.md` (template) | **Changed**: the three constitution sentences, as in the superseded candidate and in this repository's `AGENTS.md` | 15,391 to 15,736 | `95aeeff90447d769583a08386d70b2cad9bc048aff1a676854582fe9b8cbe1e5` |
| The other 15 resources | **Unchanged**, byte for byte | | |

## 3. The inspection you asked for (other fields of the same kind)

Reported before any expansion; nothing beyond R5 is added. The record contracts C1 to C9 name no field that says which version a Story belongs to. In the Skills' templates the only such field is the Story hub's `- **Version:** <version>` (`/rdd-register-story`; `/rdd-migrate` writes it into Story 000's hub, which R5 therefore covers). Everything else that carries a version name is a link or a title (rules R1 to R4: version hub and registry titles, the Base Version link, hub rows, registry evidence, `Origin Story` links, Sandbox paths) or a historical label that stays. Sandbox source files that mention a version as text are outside the write set and are reported by the command, not changed.

## 4. Checks made

- `tools/methodology regenerate --version 2.3.0` into a scratch copy (outside the repository) wrote the 18-resource manifest and ledger entry above; `2.2.0`'s ledger entry is unchanged there. `verify --development-copy --include-templates`: 2 informational differences (the templates), exit 0. `locations`: the identity above.
- The Skill guard, the outcome oracle (72 tests, including the new explicit rejection of stale Story hub `Version` metadata: ordinary Story hub, Story 000's hub, another version's hub rewritten, a field that says more than the name rewritten), `npm run typecheck` and `npm run lint` pass on the corrected content; the Documentation validator passes (116 of 116).
- The pilot's finding, in the superseded run, was real-agent evidence for the old Skill only. **No real-agent run has been made on the corrected content**; they resume after your approval, on the frozen Skill byte for byte.

## 5. What happens on approval

Slice 5 is carried out again exactly as recorded in the log (the superseded execution is kept there as history), with these identities: the three resources, `manifest.json`, `version-ledger.json`, the location set (unchanged identity), the `2.3.0` rule and contract sets, `INITIAL_VERSION_METHODOLOGY`, the inventory entry, the adapter baseline and the pinned tests, and the stub test Skill is removed again. Then slice 6 (all families on the final Skill) and the full regression, then Studio. `2.2.0` and every earlier identity, rule set, record contract, accepted location set and historical fixture stay untouched.

## 6. Decision asked

Approve or ask to change this corrected candidate: version `2.3.0`, identity `3299ab4f…ded9a`, the 18 resources above, Skill `8f954726…8aaf`, location set `f224ae73…ef05`. Approval authorizes slices 5 and 6 on exactly this content; any further change to the Skill, the methodology text or the constitution wording needs a new candidate.
