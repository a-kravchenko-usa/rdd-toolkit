# 004 — Sandbox notes

No prototype exists: Sandbox was skipped at planning (P-5). This file records the implementation iterations.

## Iteration 1 — `Q-028` correction (2026-12-21)

**Authorization (Product Owner, quoted).** "I accept your technical reasoning and approve the proposed methodology correction, including the reporting mechanism applicability rule, the fallback execution records, the tests/README.md provision, and the typecheck applicability rule." and "Proceed with the authorized iteration of Story 004. Preserve the existing scope and completed work wherever unaffected." and "Follow the established iteration approval gates. Do not freeze methodology 3.0.0 yet."

**Added principle (Product Owner, same message).** "RDD is a programming-language-, framework-, and technology-stack-agnostic methodology. The implementation technologies of RDD Toolkit must not impose technological requirements on projects using the methodology. Testing and verification requirements must respect the project's existing technology stack and applicable tooling."

**Reason.** The `3.0.0` candidate still stops a fresh project to ask about a reporting mechanism ([verification record](./03-codex-verification.md)), and the Product Owner wants the cause corrected in this Story before the freeze.

**Expected affected work.** A new slice for the correction and a rebuilt candidate. The candidate and identities of slice 3.1 become stale; the Codex record stays as evidence about that earlier candidate. Slices 1 and 2 stay checked. Slices 4 and 5 have not started and take the new text.

**Sandbox work.** None: there is no interaction to try out. The decision is the rule text, in [plan section 11](./02-plan.md#11-amendment-for-implementation-iteration-1). The iteration's Sandbox closes with the approval of that text.

**Approval (Product Owner, 2026-12-21, quoted).** "I approve Specification Amendment 1, requirements FR-035 through FR-038, and Plan Section 11 as described." and "I approve skipping Sandbox for this iteration. Proceed with the revised task breakdown and present it for approval." The stage reads `Skipped`; the Core's iteration text names `Completed` and has no wording for a skip, so this approval is what closes the iteration's Sandbox.
