# Public-presentation approval request: `presentation-2`

Story v3/004, slice 8.2 (FR-050, MV-09; PM-2). Prepared 2026-12-16 for the Toolkit Product Owner's **separate, explicit decision** at checkpoint CP-6. Nothing here grants or implies that decision. Until it is taken and recorded as a `public-presentation` approval entry, no `public-presentation` release exists and none is produced.

## 1. What would be approved

| Item | Value |
|---|---|
| Release whose content is proposed | `presentation-2`, kind `internal` (PA-002), committed in `7e689b0004282915d64aca83e0df2a77b1c62670`, source `69ac0d9f302a6817a932e5f6ff05e653fbb7d69e` (tag `presentation-2`) |
| Artifact | `@rdd-toolkit/public-documentation` `1.1.0`, `rdd-toolkit-public-documentation-1.1.0.tgz`, integrity `sha512-8oOHTKQ1rfvjMnyFqmh8ACQSKfGLJHXBSOKT9v3T4V7Ig8YNyzvzn6rRxD54Rvlxnrhh76TYNR23lPqsparCfQ==` |
| Described product | `v3-development@f3c528108ecea15966b6583c8732834ee32e2548`: the reconciled, committed **development** state after Stories v3/002 and v3/003. It is not a released product version |
| What an approval would lead to | `presentation-3`, kind `public-presentation`, carrying `presentation-2`'s artifact forward **byte for byte** (nothing rebuilt), produced through CP-1 to CP-4 again, with the decision recorded verbatim as a `public-presentation` approval entry and cited in its manifest. The release tool refuses it without that entry, the currency assessment and this pre-publication record, or if declared sources differ between the described revision and its source revision |
| Never included | Any artifact of `presentation-1`, the permanently internal migration baseline (PA-001, PD-001) |

**Scope of an approval** (FR-050, PM-2): it would authorize **showing the named artifact on the public website only**. It is **not** npm publication, **not** public repository authorization, **not** a Toolkit product release, and **not** a deployment authorization in itself; Landing's own checkpoints govern any deployment.

## 2. Currency assessment

[currency-assessment.md](./currency-assessment.md) (MV-07), complete:

- From the verified basis `b1ee83d` to the described revision `f3c5281`: `impact` (27 pages), a review of the three commits that changed 16 declared sources, a search of all 40 pages, and Landing Story v1/004's 83 release-dependent statements against their triggers (two fired: "Integration added" and "Adding an integration to an initialized project becomes possible").
- Separate assessments: the OpenAI Codex integration and adding an integration to an initialized project, both **In development** (CP-W, approved 2026-12-16).
- The approved wording applied to 10 pages; 28 pages verified one by one with `verify-page`, each citing the record of its check (§8.1, §8.3); the Platforms terminology clarified at CP-1 of `presentation-2`.
- **Limitation:** `impact` sees only declared sources and is necessary but not sufficient (§8.2); an empty drift result is **not** proof of complete semantic accuracy. Accuracy rests on the per-page checks and the semantic review recorded there.

## 3. Pre-publication source verification (inherited from Landing Story v1/004 FR-036)

### 3.1 Result (2026-12-16 22:44 CST)

| Item | Value | How established |
|---|---|---|
| Latest remote revision | `b1ee83d6d0448f24338e78cd1d661ecf8013a57a` (`refs/heads/main`); the remote has **no tags** | `git ls-remote origin 'refs/heads/*' 'refs/tags/*'`, read only: no fetch, no local reference updated |
| Local `HEAD` | `7e689b0004282915d64aca83e0df2a77b1c62670`, **9 commits ahead of the remote, none pushed** | `git rev-list --count b1ee83d..HEAD` |
| Revision the content was verified against | `f3c528108ecea15966b6583c8732834ee32e2548` (described) | currency assessment §1 |
| Is the described revision on the remote? | **No**: it exists only in this local repository | it is not an ancestor of, or equal to, the remote's `main` |
| Cited sources that differ between the remote revision and the described revision | 16 files (Stories v3/002 and v3/003) | `git diff --name-only b1ee83d f3c5281 -- <declared sources>` |
| Were they reviewed? | **Yes**: every one of them is a change the currency assessment reviewed, fact by fact (§3) | — |
| Cited sources that differ between the described revision and local `HEAD` | none | `impact` (no drift) and `git diff` |

### 3.2 What this means: four states kept apart

The Documentation of `presentation-2` distinguishes four states, as the Product Owner directed at CP-5:

| State | What exists | What the Documentation says about it |
|---|---|---|
| **Verified released functionality** | None: RDD Toolkit has not been published, and no released package has been verified | Nothing is presented as released; installation stays **Not available** |
| **Verified development-package functionality** | The Toolkit's last verified development package (Story v2/012, December 2026): "the verified package" | Its capabilities and usage, with the statuses Available or Available with limitations |
| **Local committed development-state functionality** | `f3c5281`: reconciled and committed, **held only in this local repository** | OpenAI Codex and adding an integration are **In development**: what exists and what was verified, with no usage instructions (W-0) |
| **Remotely available source** | `b1ee83d` on the remote: the v2 state, containing neither of those two capabilities | Nothing is attributed to it beyond what the verified package already shows |

**Finding PP-1** (acknowledged by the Product Owner at CP-5). The two In-development statements rest on committed, reconciled evidence that exists only in the local repository. They are accurate as worded ("present in the Toolkit's development state"), and nothing in the pages links to or quotes the repository, so **no change to `presentation-2` is required** and none was made. But a public reader cannot inspect that development state today. Whether to show the content publicly before the source state is published is the Product Owner's to weigh at CP-6. At CP-5 the Product Owner directed: "Do not alter presentation-2 or push the Toolkit repository to resolve PP-1."

**Status.** This verification was performed against the latest remote revision. It remains a pre-publication obligation: if the decision is taken later, or the remote or the local state changes before a `public-presentation` release is produced, it is performed again and recorded.

### 3.3 Re-check before `presentation-3` (2026-12-16 22:56 CST)

Performed again after the decision, read only, because the local state changed since §3.1 (the release commit `7e689b0`):

| Item | Value |
|---|---|
| Latest remote revision | `b1ee83d6d0448f24338e78cd1d661ecf8013a57a` (`refs/heads/main`), no tags (`git ls-remote`, no fetch) |
| Local `HEAD` | `7e689b0004282915d64aca83e0df2a77b1c62670`, 9 commits ahead, none pushed |
| Declared sources that differ between the described revision `f3c5281` and `HEAD` | none; `impact`: no drift |
| The artifact to be carried | `@rdd-toolkit/public-documentation` `1.1.0`, `producedBy` `presentation-2` at `69ac0d9f302a6817a932e5f6ff05e653fbb7d69e`; the tarball's SHA-512 equals its ledger integrity; not produced by the baseline |

PP-1 stands, as the Product Owner accepted it at CP-6. The check runs again, read only, immediately before production (CP-3), and is recorded in the implementation log.

## 4. Editorial status

- The imported content (`presentation-1`'s 40 pages) was accepted by Landing's Product Owner on a **selective review** and the independent source audits of Landing Story v1/004 (its IM-2). A **comprehensive editorial review** and the **VoiceOver check** were **not verified**. Nothing claims the content is publication-ready.
- The 10 pages changed in `presentation-2` carry exactly the wording the Toolkit Product Owner approved at CP-W, and the Platforms terminology clarification of CP-1. They had no separate editorial review.
- The 21 visual placeholders (VA-01 to VA-21) are still placeholders: no screenshot or diagram has been produced.
- The 15 Toolkit inconsistencies Landing handed off (Issue `Q-033`) are open and not resolved: for items 1 to 13 the Documentation already followed the implementation evidence, so no imported page is wrong because of them; items 14 and 15 are outside this Story's scope ([research notes §6](./research-notes.md#6-toolkit-inconsistencies-handed-off-by-landing-story-004)). Issue `Q-034` (`docs/openai-codex.md` absent from the product package) is open.

## 5. Restrictions and Release Blockers

- **Open:** `RB-003` (installed Studio on a normally initialized project), `RB-004` (hostile terminal output never verified in a browser), `RB-005` (the migration procedure's mandatory security verification failed with a real agent; it cannot be waived). Their statuses are unchanged by this Story.
- **Publication restrictions kept and enforced** (GT-D1, the availability guard): Installation is **Not available** and offers nothing to run; Bring an existing project states that migration is **Experimental** and its blocker open, and offers nothing to run.
- **Availability terms** as approved at CP-W: OpenAI Codex and adding an integration **In development**; everything else as in the imported content.

## 6. Points for the decision

1. **PP-1:** showing development-state statements whose source is not yet on the remote (§3.2).
2. The editorial limitations (§4): selective acceptance only; no comprehensive review; VoiceOver not verified; placeholders instead of visuals.
3. **The final currency verification at Reconcile** (plan §1.10): this Story's Reconcile writes Fundamental knowledge and then runs `impact` again. If a page must change then (outcome F2), `presentation-2`'s content is superseded, and showing the changed content needs a new release and a new CP-6. A decision taken before Reconcile therefore covers `presentation-2`'s content only.
4. **Landing.** Landing adoption of `presentation-2` is deliberately deferred: Landing retains `presentation-1` for its current integration and protected deployment preparation (CP-5). Landing's gate 7 admits only `public-presentation` releases in a deployable build; `presentation-2` itself stays `internal` either way (PA-002: internal integration, verification, and explicitly authorized access-controlled Product Owner review only).

## 7. Outcome

**Approved by the Toolkit Product Owner on 2026-12-16 (CP-6)**, recorded verbatim as [PA-003](./03-implementation-log.md#approval-pa-003-public-presentation-of-presentation-3): Documentation `1.1.0` of `presentation-2`, carried forward byte for byte into `presentation-3`, kind `public-presentation`; eligibility for presentation on the public website only, not a launch, deployment, npm publication, public repository access or product release. Before an actual public launch, the currency, editorial, availability-wording, accessibility and publication checks are assessed separately.

**D-CP6 resolved** (CP-1 of `presentation-3`): the first statement's revision lacked one character; the Product Owner restated the decision with `f3c528108ecea15966b6583c8732834ee32e2548`, which replaced the entry before any commit (audit record in the implementation log). The internal-release approval of `presentation-3` is [PA-004](./03-implementation-log.md#approval-pa-004-internal-release-of-presentation-3).
