Ongoing knowledge is organized by version. This page explains what a version is in RDD, how versions relate to one another, and what happens to Stories and problems when a release is recorded. The steps for registering a version and recording a release are in [Register and release versions](/docs/guides/versions/).

## What a version is {#what}

A version is a folder in Ongoing knowledge, `knowledge/ongoing/<version>/`, that holds the work of one version of the product: its Stories, its registries of Issues and Release Blockers, and, while fixes are in progress, their workspaces. A version has one of two statuses:

- **In Development**: work for it is still going on.
- **Released**: the product release it stands for has taken place, and the folder is kept as a historical record.

A version in RDD is a way of organizing knowledge: registering or releasing one builds, tests, deploys or publishes nothing. Its name is yours to choose, such as `v1` or `v1.1`.

The first version of a new project is created when the project is set up: `rdd init` registers `v1` in a new, empty folder, and otherwise you register the first version with the agent command `/rdd-register-version`; see [`rdd init`](/docs/reference/cli/#init).

## The Version Control Hub {#hub}

Each version has a hub, the document `<version>.md` in its folder, named like the version: `v1/v1.md`. The hub is the authority for the version's status. It also records the version's base version, the date it was created and its release date, and a table of its Stories with whether each is completed.

That table is a summary. Each Story's own hub is the authority for the Story's progress, and a Story counts as closed only when its own record says so. Registering a Story adds a row to the table, reconciling a Story marks it completed, and recording a release updates the rows it affects. The exact format of the hub is on [Record formats](/docs/reference/records/#version).

## Several versions at once {#concurrent}

More than one version can be In Development at the same time. For example, a hotfix version for the released product can run alongside the longer-running development of the next one, and each keeps its own decisions.

- **The name decides nothing.** A version's name says nothing about which version it builds on or which one a session is working in. A version is never chosen because its number is the highest.
- **Choosing the version for new work.** A new Story goes into the version you name. If you name none and exactly one version is In Development, it goes there. If several are In Development, the agent asks.
- **Starting new work never creates a version.** A version is registered on purpose, or created as the successor when a release is recorded (see [What a release records](#release)).

## Base versions and inheritance {#inheritance}

A version you register after the first is registered from an explicit **base version**, which you name. The new version inherits problems from the base, and from no other version:

- **Unresolved problems carry over.** An Issue or Release Blocker that is unresolved in the base is carried into the new version, keeping its identifier.
- **Resolved problems do not.** A problem resolved in the base gets no new row.
- **Known Behavior carries within its scope.** An accepted behavior is carried with its original identifier, rationale, scope and evidence where the acceptance applies to the new version. An acceptance explicitly outside the new version's scope is left behind; where it is uncertain, the matter is reported to the Product Owner.
- **A withdrawn Release Blocker** stays a decision of its own version and does not become a blocker in the new one.

Registering a version never copies or moves Stories, Sandbox prototypes or fix workspaces. Each version keeps its own statuses afterwards: a problem can be resolved in one version and still open in another. The registries themselves are explained on [Issues and Release Blockers](/docs/concepts/issues-and-blockers/).

## What a release records {#release}

Releasing the product is done by your team, outside RDD. Recording the release, with the agent command `/rdd-release-version`, writes into the project's knowledge that it happened. It does not approve, perform or verify the release:

- The methodology tells the agent recording it not to inspect or change code, run tests, deploy, perform Git operations, change Fundamental knowledge or reassess completed work. In methodology 3.1.0, which is **In development** and in no released version yet, it also repairs links in Fundamental knowledge to the artifacts it moves.
- Open Issues, open Release Blockers and unfinished Stories do not prevent recording it. Release decisions stay with your team, and release readiness is the Product Owner's decision.

The released version is marked Released with its release date, and its work continues in a **destination** version: the only other version In Development, or, if there is none, a new successor version whose base is the released version, named with the next major number (`v1` is followed by `v2`) unless you choose another name. If several other versions are In Development, you choose one.

Problems are synchronized with the destination by the same principles as inheritance. In addition, a problem that was resolved in the released version and is still unresolved in the destination is recorded as resolved there too, with a reference to its source. This assumes that your team has integrated the fix; recording the release does not check it. The released version's folder then stays as a historical snapshot. Changes to it are limited to the release's own moves, its record of the transition and repairing links.

## What happens to Stories {#stories}

Each Story of the released version is handled according to the state its records show:

| Recorded state of the Story | What happens |
|---|---|
| Implementation not started: registered, or in Specify, Plan, Sandbox or Tasks | Moved to the destination |
| Implementation started, Reconcile not completed | You choose: copy it to the destination, or leave it in the released version |
| Reconcile completed | Left in the released version |

A Story that moves or is copied is renumbered in the destination, continuing after its highest Story number, and its Sandbox prototypes move or are copied with it. Links to a moved Story are repaired; a copy keeps a link to its origin, and older references keep pointing to the original. Every fix workspace moves to the destination automatically, with its problem identifier and progress.

In the development state of the methodology, a [Superstory](/docs/guides/parallel-work/#superstories) is handled by its parts: a closed one stays, one with no part begun moves whole, and otherwise it is divided, with one copy-or-leave decision for all begun parts. Superstories are **In development** and in no released version yet.

Story 000, which is used to bring an existing project's accumulated knowledge into RDD, is never renumbered. It is handled by its own recorded closure rather than by the table above.

```visual
id: VA-06
kind: diagram
purpose: Show what recording a release does to the released version's Stories
shows: A released version and its destination version; Stories whose implementation has not started move to the destination, started but unreconciled Stories are copied or left by the Product Owner's choice, and reconciled Stories stay in the released version
caption: Recording a release.
alt: A released version and its successor, with arrows for moved and copied Stories and a note for Stories left in place.
```

## Renaming a version {#rename}

A version's name is a label for a body of work, not a product version: one version can stand for a coordinated release of several applications, each with its own version number. So the name can change while the version is `In Development`. The agent command `/rdd-rename-version`, whose support status is [**Available with limitations**](/docs/reference/platforms/#rename-version), renames the folder, the hub and the version's Sandbox case, repairs the links and paths that point into it, and records the former name in the hub's `Formerly` line. Stories keep their numbers and everything recorded in them, except that the `Version` field of each Story's hub names the new version, and nothing about any product version changes. Words in old records that name the version, such as "Story v3/002", are history and stay as they are; the `Formerly` line tells a reader what they referred to. See [Rename a version in development](/docs/guides/versions/#rename). A project on a methodology earlier than 2.3.0 does not have this command.
