# Public-presentation approval request: `presentation-5` (CP-6)

Prepared on 2026-12-16 under the Product Owner's Reconcile authorization. **Not approved.** This request asks for a new public-presentation decision. PA-003 covered only Documentation `1.1.0` (`presentation-2`, carried into `presentation-3`) and does not extend to `1.2.0`.

## 1. What would be approved

| Item | Value |
|---|---|
| Proposed release | **`presentation-5`**, kind `public-presentation` (the next identity in the ledger) |
| Artifact | `@rdd-toolkit/public-documentation` **`1.2.0`**, file `rdd-toolkit-public-documentation-1.2.0.tgz`, **carried byte for byte** from `presentation-4` |
| Artifact integrity | `sha512-QRlhDXjZ7h5zKftZ6jZb7cBS7z+UiaqH5fTsD/wCWitH7u/UvvwVGE9Z/BNfbDFVeGerKpsfKex84tyzt/tzGw==` (158,909 bytes; SHA-256 `3d4cb7f79dba1842994af1b2e0a7ff417ebf46cae4b0c79f00ddf1c90f82e823`) |
| Produced by | `presentation-4` at `f217cbd9a83b936e5724d2609e3228076393a1ad` (tag `presentation-4`); committed in `01b149f4a36b706e2ee8ac595b6d3bfc7c25e35a` |
| Described product revision | `v3-development@811650dcf3c1ac707fff4ee13e61640ef187f7c6` (the Reconcile commit A). The product files are the same as at `f3c5281`, which `presentation-3` describes: the diff over `apps/`, `packages/` and `docs/` is empty |
| `presentation-4`'s own approval | [PA-005](./03-implementation-log.md#approval-pa-005-internal-release-of-presentation-4), internal integration, verification and authorized access-controlled review only. It stays `internal` whatever is decided here |
| What a public-presentation approval authorizes | **Eligibility for presentation on the public website only.** Not a launch, deployment, publication, npm publication, public repository access or a Toolkit product release |

## 2. Content difference from `presentation-3`

Compared byte for byte, the `1.2.0` artifact differs from `presentation-3`'s `1.1.0` artifact in exactly three files:

- `content/reference/troubleshooting.md`: one sentence, line 654 (MV15-F1, accepted by the Product Owner):
  - **1.1.0:** `A project whose manifest does not record the Claude Code integration cannot gain it later; see [Adding an integration is refused](#add-integration).`
  - **1.2.0:** `With the verified package, a project whose manifest does not record the Claude Code integration cannot gain it later (adding an integration is **In development**); see [Adding an integration is refused](#add-integration).`
- `package.json`: `version` `1.1.0` → `1.2.0` only.
- `rdd-artifact.json`: the version and the producing release (`presentation-4` at `f217cbd…`).

`documentation.json`, the other 39 pages, the media and `LICENSE` are byte-identical. All 44 URLs and all 358 section identifiers are kept, with none added or removed. The correction introduces no usage instruction and changes no availability term.

## 3. Currency assessment

- The final assessment at Reconcile is [currency-assessment.md §9](./currency-assessment.md#9-final-assessment-at-reconcile-fr-051-ac-046). It ran after the Reconcile's Fundamental edits.
  - `impact` flagged 12 pages, which were checked against the two changed declared sources. All 12 are accurate, with no content change (§9.3).
  - The MV15-F1 correction is recorded with its search for similar statements (§9.4).
- After commit A, the 12 pages' digests were refreshed through `verify-page`, each citing §9.3 at `811650d` (16 digests). `impact` reports no drift ([04-reconcile.md §10.2](./04-reconcile.md#102-digest-refresh-ac-046)).
- The 28 other pages keep their earlier per-page verification ([currency-assessment.md §8.1](./currency-assessment.md#81-pages-verified-2026-12-16)), and their sources are unchanged since.
- **Limitation (§8.2), unchanged:** `impact` sees only declared sources, so `drift: []` is necessary but not sufficient. MV15-F1 itself was a sentence the original text search missed. Accuracy rests on the semantic assessments, not on the digests.

## 4. Pre-publication source verification (inherited from Landing Story v1/004 FR-036)

### 4.1 Result (2026-12-16 23:58 CST)

| Item | Value | How established |
|---|---|---|
| Latest remote revision | `b1ee83d6d0448f24338e78cd1d661ecf8013a57a` (`refs/heads/main`); the remote has **no tags** | `git ls-remote origin 'refs/heads/*' 'refs/tags/*'`, read-only: no fetch, no local reference updated |
| Local `HEAD` | `01b149f4a36b706e2ee8ac595b6d3bfc7c25e35a`, **14 commits ahead of the remote, none pushed** | `git rev-list --count b1ee83d..HEAD` |
| Revision the content was verified against | `811650dcf3c1ac707fff4ee13e61640ef187f7c6` (described, commit A) | currency assessment §9; `verify-page` records |
| Is the described revision on the remote? | **No**: it exists only in this local repository | It is not an ancestor of the remote's `main` |
| Declared sources (71) that differ between the remote revision and the described revision | 16 files | `git diff --name-only b1ee83d 811650d -- <declared sources>` |
| Were they reviewed? | **Yes**: 14 in the assessment of `presentation-2` (currency assessment §3), and the two changed by the Reconcile (`product/distribution.md` and `methodology/distributed-methodology.md`) in §9 | — |
| Declared sources that differ between the described revision and local `HEAD` | none | `git diff` and `impact` (no drift) |

### 4.2 Four states kept apart

These are unchanged from `presentation-3` ([approval-request.md §3.2](./approval-request.md#32-what-this-means-four-states-kept-apart)):
- **Verified released functionality:** none.
- **Verified development-package functionality:** "the verified package" (Story v2/012).
- **Local committed development-state functionality:** OpenAI Codex and adding an integration are **In development**. The described revision is now `811650d`, with the same product files as `f3c5281`.
- **Remotely available source:** `b1ee83d`, the v2 state.

The MV15-F1 sentence now keeps the second and third of these apart on the Troubleshooting page as well.

**PP-1 stands.** The In-development statements rest on committed evidence held only locally. Nothing in the pages links to or quotes the repository.

**Status.** This verification is repeated, read-only, immediately before production (CP-3) if the decision is given, and recorded.

### 4.3 Re-check before `presentation-5` (2026-12-17 07:45 CST)

This was repeated after the decision, read-only, because the local state changed since §4.1: the handover records are now complete.

| Item | Value |
|---|---|
| Latest remote revision | `b1ee83d6d0448f24338e78cd1d661ecf8013a57a` (`refs/heads/main`); no tags (`git ls-remote`, no fetch) |
| Local `HEAD` | `01b149f4a36b706e2ee8ac595b6d3bfc7c25e35a`; 14 commits ahead; none pushed |
| Declared sources that differ between the described revision `811650d` and `HEAD` | none; `impact`: no drift |
| The artifact to be carried | `@rdd-toolkit/public-documentation` `1.2.0`; `producedBy` `presentation-4` at `f217cbd9a83b936e5724d2609e3228076393a1ad`; the tarball's SHA-512 equals its ledger integrity and PA-006's integrity; not produced by the baseline |

PP-1 stands, as the Product Owner accepted at CP-6. The check runs once more, read-only, immediately before production (CP-3), and is recorded in [04-reconcile.md](./04-reconcile.md).

## 5. Editorial status

These are unchanged from `presentation-3` ([approval-request.md §4](./approval-request.md#4-editorial-status)):
- The imported content was accepted on a **selective review** only. There was **no comprehensive editorial review**, and **VoiceOver** use was **not verified**.
- The pages changed in `1.1.0` carry the wording approved at CP-W. The one sentence changed in `1.2.0` is the MV15-F1 wording accepted at Reconcile, with no separate editorial review.
- **Deferred visuals:** the 21 placeholders VA-01 to VA-21 remain placeholders.
- Issues `Q-033` (15 Landing inconsistencies) and `Q-034` (`docs/openai-codex.md` absent from the package) are **Open**.
- MV15-F2 (the Documentation does not name `RB-003`) is an accepted limitation.

## 6. Restrictions and Release Blockers

- **Open, unchanged:** `RB-003`, `RB-004` and `RB-005`.
- **Publication restrictions kept and enforced** (GT-D1, the availability guard, passed on `1.2.0` and on the installed package):
  - Installation is **Not available** and offers nothing to run.
  - Bring an existing project states that migration is **Experimental**, with `RB-005` open, and offers nothing to run.
- **Availability terms:** unchanged from `presentation-3`.

## 7. Verification evidence

- **Executed on `presentation-4`:** the full release verification ([04-reconcile.md §10.7](./04-reconcile.md#107-release-verification)):
  - `check` consistent;
  - the ledger append-only;
  - the independent SHA-512 equal to the recorded integrity;
  - the content bound to `f217cbd`;
  - the difference from `presentation-3`;
  - URL and section permanence;
  - the actual tarball installed offline and consumed (`validate` `[]`, 21 inventory rows);
  - Landing's consumer gates (read-only): a deployable build refuses `presentation-4` as `internal`.
- **Executed suites:** runs R-1, R-2 and R-3 of `public-documentation` and `tools/presentation` (264 of 264 each).
- **Inherited, not re-run:** the full `npm test` of slice 10 (5,737 of 5,737; no product, distribution or methodology file changed since), GT-X1, and the product package's pack and verify.
- **Not verified:** a Landing build or deployment with `1.2.0`; any browser rendering of the pages.

## 8. Proposed operation if approved

1. **CP-1 (source commit):** record the decision verbatim as **PA-006: public-presentation of presentation-5**, and the internal-release entry **PA-007: internal-release of presentation-5**, both in the Product Owner's own words. Also record this request's outcome. Then commit only those records.
2. **CP-2:** `git tag presentation-5 <that commit>`.
3. **CP-3:** after the read-only pre-publication re-check, run:

   ```
   node tools/presentation/dist/cli.js produce --release presentation-5 --kind public-presentation --describes 811650dcf3c1ac707fff4ee13e61640ef187f7c6 --label v3-development --approval knowledge/ongoing/v3/stories/004-public-documentation-ownership-and-presentation-release/03-implementation-log.md#approval-pa-007-internal-release-of-presentation-5 --public-decision knowledge/ongoing/v3/stories/004-public-documentation-ownership-and-presentation-release/03-implementation-log.md#approval-pa-006-public-presentation-of-presentation-5 --documentation carry:presentation-4 --currency knowledge/ongoing/v3/stories/004-public-documentation-ownership-and-presentation-release/currency-assessment.md#9-final-assessment-at-reconcile-fr-051-ac-046 --pre-publication <anchor of the re-check record>
   ```

   - The carried tarball keeps `version` `1.2.0`, its integrity, and `producedBy` `presentation-4`@`f217cbd…`.
   - The tool refuses the release if the tarball differs from its ledger integrity, if the artifact came from the baseline, if there is drift at the source revision, or if a declared source changed since `811650d`.
4. **CP-4:** commit the release directory and the one appended ledger line.
5. **CP-5 / H-6:** hand over to Landing.

`presentation-1` to `presentation-4` remain unchanged.

## 9. Points for the decision

1. **PP-1:** development-state statements whose source is not on the remote (§4.2).
2. The editorial limitations and deferred visuals (§5).
3. **Landing:** Landing's pin stays `presentation-1`, and its adoption of `presentation-3` is deferred. Approving `presentation-5` makes `1.2.0` eligible. It does not adopt, build or deploy anything, and Landing's own Stories own those steps.
4. **`presentation-3` remains eligible:** it stays `public-presentation` (PA-003) and immutable. The Product Owner may want to state whether Landing should prefer `presentation-5` once it exists. Nothing in the Toolkit withdraws an approval.

## 10. Outcome

**Approved by the Toolkit Product Owner on 2026-12-17 (CP-6).** The decision is recorded verbatim as [PA-006](./03-implementation-log.md#approval-pa-006-public-presentation-of-presentation-5). The internal-release approval of `presentation-5` is [PA-007](./03-implementation-log.md#approval-pa-007-internal-release-of-presentation-5).

- **What it covers:** the exact `1.2.0` artifact of `presentation-4`, carried byte for byte and never rebuilt.
- **What it authorizes:** eligibility for presentation on the public website only. It is not a launch, deployment, publication, npm publication, public repository access or product release. Separate pre-launch verification and explicit publication authorization remain mandatory.
- **Landing preference (point 4):** once produced and verified, `presentation-5` supersedes `presentation-3` as the preferred public-presentation Documentation release for future Landing integration. This is a preference, not an adoption instruction, and Landing's pin is unchanged.
