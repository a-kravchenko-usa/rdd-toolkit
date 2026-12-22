Implement is the fifth stage of a Story. The agent carries out the approved task list one parent slice at a time: it writes the code, runs the checks planned for that slice, has the slice reviewed where the project requires it, and only then checks it off. After the last slice it runs the project's ordinary regression tests once, as Full Tests. Two rules of the testing methodology govern its checks: the Parent-Slice Gate and the 2-Strike Circuit Breaker. What this page says the agent does is what the methodology instructs it to do.

## Running all or one slice {#modes}

In the agent, enter the following to implement every remaining unchecked parent slice, in order:

```agent
/rdd-implement
```

To implement one parent slice and stop (or continue with [Full Tests](#progress) if no slice then remains), replace `<slice-id-or-name>` with its number or its name as written in `03-tasks.md`, for example `2`:

```agent
/rdd-implement <slice-id-or-name>
```

With a single slice, the agent does not run that slice's prerequisites for you: every parent slice it depends on must already be complete and verified, or it stops. If the slice you name is ambiguous, it stops and asks.

Before any work, Implement checks its entry conditions: an approved specification, plan and task list, Sandbox `Completed` or `Skipped`, and no pending refinement that would make those approvals out of date. It does not infer an approval from a file that exists. If a condition is missing, it stops and reports it.

## The cycle of a parent slice {#cycle}

Under the methodology, each parent slice goes through the same cycle:

1. **Code.** The agent implements all sub-slices in order, within the approved scope. It checks a sub-slice when its code is written; that is a checkpoint of progress, not a verdict that it works. No end-to-end tests and no reviews run between sub-slices.
2. **Verification.** After the whole parent slice is written, the agent runs the slice's planned checks. See [Verification gate](#verification).
3. **Review.** If the project has Show-Runner profiles that apply, an independent review follows. See [Independent review](#review).
4. **Findings.** Findings are fixed, or brought to you for a decision.
5. **Checkpoint.** The parent slice is checked off, and the hub's progress is updated. See [Checkpoints and progress](#progress).

If the work turns out to need a material change of scope, requirements or architecture, the agent stops and asks for your direction. It does not rewrite approved documents silently or run `/rdd-specify`.

## Verification gate {#verification}

The testing methodology's **Parent-Slice Gate** decides when a slice may be marked complete: only after the checks mapped to it in `03-tasks.md` have run and their actual results are recorded.

- **Exactly the planned checks.** The agent writes or updates, and runs, the checks named under the slice's Verify: typecheck, unit, component, integration or guard tests, and the scenarios the slice makes testable. The planned checks are the maximum as well as the minimum: if the change reaches a surface they missed, the agent adds the specific tests for it and records why.
- **Broad runs need your approval.** From the first slice to the last, a full regression suite, or more than ten minutes of verification for one slice, needs your approval first; see [Verification during a Story](/docs/guides/testing/#parent-slice).
- **Scenarios become scripts, nothing more.** Each `SC-*` scenario from the plan is translated faithfully into a deterministic test file for the project's test runner, and only those files are run. Freely navigating or tapping around an application or simulator outside the planned steps is not allowed during Implement.
- **Evidence is recorded.** Commands, outcomes, scenario identifiers and other evidence are recorded in the Story. Every test run, including failed attempts and reruns, is recorded in `tests/status/TEST-STATUS.md` through the project's reporting mechanism, and manual verification in `tests/status/TEST-STATUS-by-hand.md`. Until the project has a reporting mechanism, the runs are recorded in the Story instead; see [Recording results](/docs/guides/testing/#status). The methodology does not allow a test that did not run to be reported as passed.
- **No weakened tests.** A test is not deleted, skipped or weakened to make a gate pass. After a fix, the affected checks run again; an earlier passing result is not reused after a relevant change.

A check that your project's stack does not have, such as a typecheck, is not required; changed behavior is still tested.

Which checks a slice gets was decided in [Plan](/docs/story-lifecycle/plan/#test-pyramid) and [Tasks](/docs/story-lifecycle/tasks/#verify).

## When a check fails {#circuit-breaker}

A failing check is governed by the testing methodology's **2-Strike Circuit Breaker**. It allows at most two failed attempts at the same check, including browser and simulator tests:

1. **First failure.** The agent inspects the logs or screenshots, classifies the failure, fixes the underlying code or the test's selector where that is the cause, and runs that one failing test again.
2. **Second failure.** The agent stops immediately. It does not loop or improvise a workaround. It reports the failure trace, the evidence and state available, and its hypothesis of the root cause, and waits for your direction.

How failures are classified, as flaky, as an out-of-date test or as a real bug, is described in [Test and verify](/docs/guides/testing/#failures). Classifying a failure does not grant extra attempts.

The failed attempts and their evidence are recorded in the Story, for example in `03-implementation-log.md`. The count is not reset by resuming the session, invoking `/rdd-implement` again, or switching to another agent or command. Further attempts need your direction. Nightly Net, a separate testing mode, is not an exception to this rule.

The methodology does not prescribe the layout of the implementation log. For example, a stop after two failures might be recorded like this:

```md
## Slice 2: Respect the selected date range

- 2026-12-14 14:05, attempt 1: the test "exports only orders inside the range" failed; orders on the last day of the range were missing. Classified as a real bug: the end date was compared as exclusive. Fixed the comparison.
- 2026-12-14 14:20, attempt 2: the same test failed; orders after 23:00 on the last day are still missing.
- Stopped under the 2-Strike Circuit Breaker. Hypothesis: dates are compared in UTC while the list shows local time. Waiting for Product Owner direction.
```

## Independent review {#review}

If the project has [Show-Runner](/docs/concepts/roles/#show-runners) profiles, each parent slice that users can see is reviewed by every profile that applies to it, after its tests pass. Under the methodology:

- Each perspective is reviewed by a separate agent in a fresh context. It receives its profile, the approved scope and the relevant evidence, not the builder's reasoning or a desired verdict. The builder must not impersonate a reviewer.
- If an independent review cannot be run, the agent reports this and leaves the review pending, never passed, and asks for your direction.
- Confirmed violations of non-negotiable rules are fixed within the approved scope, checked again and reviewed again.
- Findings that need a decision are presented to you with evidence and a recommendation. You can authorize a change within scope, accept the existing behavior as [Known Behavior](/docs/concepts/issues-and-blockers/#known-behavior), drop the suggestion, or postpone the work. Your decision and its reason are recorded.
- While a required decision is pending, Implement is `Awaiting Approval`, and the next slice does not start until the current slice's findings are resolved or decided.

Where no profile applies, no Show-Runner review is required.

## Checkpoints and progress {#progress}

A parent slice is checked off in `03-tasks.md` only when all of its code, required verification, applicable reviews, decisions on findings and required obligations are complete. Written code alone is not enough. A checked parent slice still means recorded as complete, not verified; see [Record formats](/docs/reference/records/#tasks).

Under the methodology, the hub's Implement state carries the progress as a note after the state term; the record format requires the state term to come first. For example, an excerpt of a hub's Stages table:

```md
| Stage | Status | Artifact |
|---|---|---|
| 5. Implement | In Progress (1 of 2 parent slices complete; next action: slice 2, verification) | [03-implementation-log.md](./03-implementation-log.md) |
```

The hub stays short. Detailed evidence is kept in the Story, for example in one implementation log linked from the hub. Checkpoints are recorded after sub-slices, verification and review, not only when a parent slice is complete.

When one slice was requested, the agent stops after it if other slices remain. When all were requested, it moves to the next unchecked parent slice only after the current one has passed its gate.

When no unchecked parent slice remains, after a run of all slices or of the last one alone, [Full Tests](/docs/guides/testing/#full-tests) runs once, as a separate step that needs no approval, however long it takes. Implement is `Completed` only when Full Tests has passed, was skipped for a documentation-only Story with the reason recorded, or you have decided what to do about its remaining failures. The agent then reports that the Story is ready for [Reconcile](/docs/story-lifecycle/reconcile/). It does not start Reconcile itself.

## Resuming {#resume}

Implement can be interrupted and resumed. Under the methodology, before editing anything the agent inspects the actual code, tests, uncommitted changes, checkboxes and recorded evidence, not the previous conversation:

- It continues from the first unfinished checkpoint, which can be a verification or a review when the code is already written, or Full Tests when every slice is complete but its results are missing or out of date.
- It does not reimplement a checked slice blindly. If a checked item contradicts the code or the evidence, it reports the discrepancy and resolves it within the approved scope, or asks you.
- If the requested slice is already complete and the evidence agrees, it reports that and stops.
- It keeps changes that are not its own.

When work is interrupted, the methodology requires completed checkpoints to be kept and partial work, affected files, pending actions and failed checks to be recorded, and it does not allow unfinished work to be marked complete. A failed gate is not reset by a new session.

If a refinement turns out to be needed after implementation has begun, the agent does not return to Sandbox by itself: it stops and asks you to authorize an [implementation iteration](/docs/story-lifecycle/sandbox/#implementation-iteration).

## What Implement does not do {#boundaries}

Under the methodology, Implement does not:

- create a Story, change approved requirements or the plan silently, or implement unrelated work;
- change Fundamental knowledge: bringing verified knowledge into Fundamental is left to Reconcile;
- commit, push, deploy or spend money because it was invoked: those need your explicit authorization and the project's own procedures;
- start Reconcile;
- present local implementation as deployed or ready for release.
