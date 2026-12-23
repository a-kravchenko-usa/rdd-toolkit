Reconcile is the last stage of a Story. It compares what was actually built with what was approved, brings Fundamental knowledge in line with the verified result, updates the version's records, and closes the Story. It writes its report into `04-reconcile.md`. What this page says the agent does is what the methodology instructs it to do.

## Why reconciliation {#why}

While a Story is worked on, its specification, plan and decisions live in Ongoing knowledge. Fundamental knowledge describes what is true about the product now. Reconcile is the step where the verified outcome of the Story is written into Fundamental, while the Story's folder stays in Ongoing as its history. See [How knowledge moves between them](/docs/concepts/knowledge/#reconciliation).

Reconcile runs when you invoke it. Implement only reports that the Story is ready for it. In the agent, enter:

```agent
/rdd-reconcile
```

Under the methodology, Reconcile first checks its entry conditions: an approved specification, plan and task list; Sandbox `Completed` or `Skipped`; Implement `Completed`, with no implementation iteration open; and, for every parent slice, its checkbox, its required verification, its reviews and the decisions on their findings. They also include the evidence of [Full Tests](/docs/guides/testing/#full-tests): passed, skipped with its recorded reason, or its remaining failures decided by you. A file that exists or a checked box alone is not proof. If evidence is missing or out of date, the agent stops and reports it.

## The audit {#audit}

The agent maps every functional requirement, acceptance criterion and test scenario of the Story to concrete evidence, to the slice that delivered it, and to one of five outcomes:

| Outcome | Meaning |
|---|---|
| Implemented | Delivered as specified and verified. For a scenario: executed successfully against its approved pass or fail result |
| Changed | Delivered differently, with your documented approval where it was required and with appropriate verification. The difference and its reason are recorded |
| Partial | Only part was delivered. The missing part, its approval or decision, and its tracker reference are recorded |
| Deferred | Postponed, by your explicit decision. The reason, the scope and, where applicable, the tracker reference are recorded |
| Dropped | Abandoned, by your explicit decision. The reason, the scope and, where applicable, the tracker reference are recorded |

Missing, failed or out-of-date evidence is an open finding, not a successful outcome, and no test result or approval is invented. The audit also covers non-functional requirements, the obligations of the constitution and of the project's own rules, and, where Show-Runners apply, whether their findings and your decisions are recorded.

An unapproved deviation, unfinished required work, missing verification or conflicting records stop the closure. The agent reports the affected identifiers and the next action required. It does not change application code or rewrite approved documents to hide a mismatch: the work goes back to the appropriate stage of the same Story, with your direction.

The methodology does not prescribe the layout of the audit in `04-reconcile.md`. For example:

```md
| ID | Outcome | Evidence | Slice |
|---|---|---|---|
| FR-001 | Implemented | Unit tests of the CSV builder; SC-001 passed on 2026-12-15 | 1 |
| FR-002 | Changed | The date range is applied in local time; approved by the Product Owner on 2026-12-14 (hub) | 2 |
| AC-004 | Deferred | Exports of more than 10,000 rows, deferred to v2 by the Product Owner; Q-004 | — |
| SC-001 | Implemented | Executed against its oracle on 2026-12-15 | 1 |
```

## Updating Fundamental {#fundamental}

Under the methodology, the agent identifies what the Story established durably and verified, such as product rules, architecture, data contracts, interaction patterns and test contracts, and writes it into the Fundamental document that owns it:

- It updates the existing canonical document rather than adding a second copy, and revises or removes statements the Story has made obsolete, within its authorized scope.
- It never writes into Fundamental as current truth anything speculative, an abandoned alternative, a temporary Sandbox detail, an unimplemented requirement or an unresolved finding. Unfinished work stays in Ongoing.
- It makes no unauthorized change to the constitution, to the structure of the knowledge or to Show-Runner principles, and brings conflicts and decisions that are yours to you.

When nothing in Fundamental needs to change, the report says so and why.

## Trackers {#trackers}

Reconcile also updates the version's records that concern the Story:

- **Issues and Release Blockers.** The agent reviews the entries that refer to the Story and any new findings. It marks an Issue `Resolved` only when evidence supports it, and may register newly found Issues. An exit from Known Behavior, and the designation, withdrawal or settlement of a Release Blocker, remain your decisions. Unresolved entries stay open; no entry is renumbered, deleted or quietly downgraded. See [Issues and Release Blockers](/docs/concepts/issues-and-blockers/#authority).
- **Known Behavior** that applies is cited by its Issue identifier, separately from the outcomes of requirements and from test results.
- **Release Blockers of the whole version** that remain open are listed in the report, not only those of this Story.
- **The Version Control Hub.** The Story's row in the version's Stories table is marked `Completed`, but only after the Story has been reconciled and closed.

Closing a Story does not close its Issues, and does not approve a release.

## Proposing first {#propose}

By default, Reconcile applies its changes without pausing for a routine approval. Decisions reserved to you, such as a Deferred or Dropped outcome, still wait for you, and if one is outstanding the agent stops and records what is pending without closing the Story.

To review every change before anything is written, enter in the agent instead:

```agent
/rdd-reconcile --propose
```

You can also ask in your own words, for example "Reconcile this Story, but show me the proposed changes first". An unambiguous request has the same effect.

In this mode the agent audits without writing: it presents the exact proposed changes to Fundamental, the trackers, the report and the hub, and changes nothing in the project, not even a stage state, until you approve. On your approval it checks the proposal again against the current state of the project; if that changed materially, it presents a revised proposal for approval.

## Closing the Story {#closure}

At the end, the agent writes `04-reconcile.md` with:

- the final audit of every requirement, criterion and scenario, with references to evidence, approved deviations and decisions;
- the outcomes of verification, independent reviews and the project's own rules, with their evidence, limitations and unresolved issues;
- the Fundamental documents changed and why, or why none changed;
- the identifiers of the Issues that are open, resolved or accepted as Known Behavior, and the remaining Release Blockers, distinguishing local verification from verification in the release environment.

It brings the hub's relevant tags in line with the Fundamental documents that now exist, and checks that the applied changes stay within the authorized scope, that Fundamental reflects verified reality, that the trackers agree with the report, that no required gate is unresolved and that links resolve. Only then does it mark the hub's `6. Reconcile` stage `Completed`.

That stage alone records that the Story is closed. The methodology forbids writing a closing line such as `Status: Reconciled / Closed` into a hub; see [Record formats](/docs/reference/records/#rules). If the Story cannot be closed, the stage keeps an accurate unfinished state and the agent reports the next action.

For a part of a [Superstory](/docs/guides/parallel-work/#superstories), Reconcile also updates the part's row in the Superstory's hub and, when every part is finished, its closure; Superstories are **In development** and in no released version yet.

A closed Story is not a claim that the product is ready to release, deployed or published. Reconcile does not change application code, and it does not commit, push or deploy without your explicit authorization.
