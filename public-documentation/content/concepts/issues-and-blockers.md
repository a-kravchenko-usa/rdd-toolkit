Each version keeps track of its known problems in two registries. This page explains what goes into each, what their statuses mean, what accepting a behavior as Known Behavior does and does not do, and who may change what. The exact table format is on [Record formats](/docs/reference/records/#registries).

## Two registries {#registries}

Every version folder holds two registries:

- **`ISSUES.md`** lists Issues: problems and questions that do not block a release. Their identifiers look like `Q-042`.
- **`RELEASE-BLOCKERS.md`** lists Release Blockers: problems and questions that block a release. Their identifiers look like `RB-007`.

A registry is a lightweight index, one row per problem: an identifier, a short summary, a status and a link to the evidence. The detail stays where the problem was found, usually in a Story. Statuses belong to the version: the same problem can have a different status in another version.

## Issues {#issues}

An Issue has one of three statuses:

| Status | Meaning |
|---|---|
| `Open` | Investigation, a decision, a correction or a required verification is still outstanding |
| `Resolved` | Appropriate evidence establishes that the problem is resolved in this version |
| `Known Behavior` | The Product Owner knows the behavior and accepts it, without an obligation to correct it |

An agent may register a new Issue when it finds a problem, always as `Open`. Closing a Story does not change an Issue's status, and neither does removing a fix workspace: an Issue becomes `Resolved` only on evidence of its own.

For example, an `ISSUES.md` with one open Issue and one accepted behavior:

```md
| ID | Summary | Status | Evidence |
|---|---|---|---|
| Q-001 | The export ignores the selected date range | Open | [Story 004](./stories/004-export-to-csv/004-export-to-csv.md) |
| Q-002 | Exported dates are always written as YYYY-MM-DD | Known Behavior (accepted 2026-12-10 for v1) | [Finding](./stories/004-export-to-csv/04-reconcile.md); [acceptance](./stories/004-export-to-csv/004-export-to-csv.md) |
```

## Known Behavior {#known-behavior}

Known Behavior is an acceptance, not a fix. The Product Owner considers an existing behavior of the system and explicitly accepts it as it is.

- **Only the Product Owner decides.** Only the Product Owner can assign `Known Behavior`, and only the Product Owner can approve any change away from it. Changing it to `Resolved` also needs evidence that the behavior was corrected.
- **What is recorded.** The Issue keeps its identifier, the observed behavior, its consequences and its evidence. The acceptance adds its rationale, its date and the scope it applies to, recorded in the Story or other record where the decision was made and linked from the Issue's row.
- **What it does.** An accepted behavior creates no obligation to correct it or to verify a correction, and it does not block a release. When the same finding comes up again, the methodology tells the agent to cite the existing acceptance instead of registering or escalating it again.
- **What it does not do.** An acceptance never waives a mandatory requirement of the constitution, or a security, legal, privacy or verification requirement. It does not change a Story's approved requirements or acceptance criteria; those change only through their own approval.
- **What it is not.** Ignoring a finding, rejecting a proposal or deferring work does not make a behavior Known Behavior. Only an explicit acceptance does.

If materially new evidence or consequences appear, they are presented against the existing Issue, and the acceptance stays as it is until the Product Owner decides otherwise. Correcting a behavior recorded as Known Behavior is itself a transition out of the acceptance and needs the Product Owner's approval; see [Fix a bug](/docs/guides/fix-a-bug/#known-behavior).

## Release Blockers {#release-blockers}

A Release Blocker has one of three statuses: `Open`, `Resolved` and `Withdrawn`.

- **Designation.** Only the Product Owner designates a problem as a Release Blocker, and only the Product Owner withdraws one.
- **Settlement.** A Release Blocker counts as resolved only when the Product Owner considers the fix verified in the environment the project approved for release verification, or an equivalent delivery context. During a recorded release, a resolution can also be carried forward from the released version; see [Versions and releases](/docs/concepts/versions/#release). In the development state of the methodology (2.4.0, not the 2.2.0 this Documentation describes, and installed by no released Toolkit), settlement requires the Product Owner to accept appropriate verification evidence within the applicable version, or the agreed forward resolution; release, publication, installation or delivery is not a condition of settlement.
- **Withdrawal.** `Withdrawn` records that the Product Owner removed the classification, with the rationale, date and scope. It does not mean the problem was fixed. If the Product Owner also accepts the underlying behavior, the corresponding Issue records it as Known Behavior, and both records refer to each other.

Open Release Blockers do not prevent the release from being recorded in the project's knowledge. Whether to release the product is decided by your team, and release readiness is the Product Owner's decision.

## Problem identity across versions {#identity}

An identifier names one problem. It is never renumbered or reused, and when a version inherits the problem from its base, the row keeps the same identifier. Each version then keeps its own status for it: a problem can be resolved in one version and open in another, and a released version keeps the statuses it had.

An identifier is always looked up in the registries of the version being worked on. If it matches more than one record, the agent is to ask instead of guessing. How problems carry over between versions is explained on [Versions and releases](/docs/concepts/versions/#inheritance).

## Where the evidence lives {#evidence}

The original evidence of a problem is kept in one place, usually the Story where it was found, and the registry row links to it. A fix workspace can be linked from the row while it exists. When a problem looks like one already registered, the methodology tells the agent to search the version's Issues first, by identifier, behavior or affected area, and to read only the relevant evidence and decisions. If it is the same finding, new evidence is presented against the existing Issue instead of being registered as a new one.

## Who may change what {#authority}

| Change | Who |
|---|---|
| Register a new Issue as `Open` | An agent |
| Mark an Issue `Resolved` | Not reserved to the Product Owner; requires appropriate evidence of the resolution in that version |
| Assign `Known Behavior`, or approve any transition out of it | The Product Owner only |
| Defer an Issue to another version | The Product Owner only |
| Designate or withdraw a Release Blocker | The Product Owner only |
| Settle a Release Blocker as resolved | The Product Owner, on verification, or by carrying a resolution forward when a release is recorded |
| Allocate a new identifier when several people work in separate copies of the repository | The Orchestrator |

Decisions about problems are part of the wider division of decisions described on [Roles and decisions](/docs/concepts/roles/#reserved).
