An RDD project keeps what is known about it in the `knowledge/` folder of its repository, in two layers with different purposes. This page explains what goes into each, how knowledge moves from one to the other, and how an agent finds what it needs. The exact files and folders are listed on [Project structure](/docs/reference/project-structure/).

## Two layers {#layers}

- **Fundamental knowledge**, in `knowledge/fundamental/`, is what is true about the product now: verified and current.
- **Ongoing knowledge**, in `knowledge/ongoing/`, is the work: what is being built, what was decided along the way, the problems found, and the history of each change.

The methodology keeps them apart and tells an agent never to treat a planned feature as implemented. A specification in Ongoing describes what someone intends to build; a description in Fundamental describes what the product does.

```visual
id: VA-04
kind: diagram
purpose: Explain the two knowledge layers and how they are connected
shows: Ongoing knowledge with its versions, Stories and registries beside Fundamental knowledge with product, architecture and testing documents, and a reconciliation arrow from Ongoing to Fundamental
caption: Two knowledge layers, connected by reconciliation.
alt: Two columns, Ongoing and Fundamental, with an arrow labeled Reconcile from Ongoing to Fundamental.
```

## What belongs in Fundamental {#fundamental}

Fundamental knowledge holds durable, verified knowledge about the current product: its behavior, its design, its technical architecture and how it is tested. It is the shared starting point for every Story.

- **Only current truth.** Proposals, plans for a version and historical logs do not belong here.
- **Shared, not owned.** No session owns or freezes it. Stories that run in parallel can find that another Story has changed it in the meantime.
- **Its structure is yours.** The methodology prescribes no fixed set of files. Files and folders are created or refined when there is a reason for them, without creating a second source for something already written.

## What belongs in Ongoing {#ongoing}

Ongoing knowledge is organized by version: one folder per version, `knowledge/ongoing/<version>/`, holding:

- the version's **Version Control Hub**, `<version>.md`, which records the version's status and summarizes its Stories (see [Versions and releases](/docs/concepts/versions/));
- the **Stories**, in `stories/`, one folder each, with the specification, plan, tasks and reconciliation of one change (see [The Story lifecycle](/docs/story-lifecycle/));
- two **registries**, `ISSUES.md` and `RELEASE-BLOCKERS.md`, which list the version's known problems (see [Issues and Release Blockers](/docs/concepts/issues-and-blockers/));
- **fix workspaces**, in `fixes/`, only while a fix that needs working documents is in progress (see [Fix a bug](/docs/guides/fix-a-bug/#documented)).

Research and decisions made along the way are part of Ongoing knowledge too. Each Story's hub summarizes its key decisions.

## How knowledge moves between them {#reconciliation}

Knowledge reaches Fundamental through reconciliation. At the end of a Story, its last stage compares what was actually built with what was specified and planned, and writes the durable results into Fundamental knowledge, correcting existing statements rather than adding duplicates. Work that was planned but not done, or deferred, stays in Ongoing; it is never described in Fundamental as current. See [Reconcile](/docs/story-lifecycle/reconcile/#fundamental).

A fix that kept a workspace is reconciled too, and only knowledge that is genuinely durable moves into Fundamental. Documentation maintenance, such as repairing a link or clarifying wording without changing its meaning, can be done directly. Migration, which brings an existing project's accumulated knowledge into RDD as Story 000 and is **Experimental**, also writes into Fundamental, admitting only verified knowledge and intent the Product Owner has confirmed; see [Bring an existing project](/docs/getting-started/existing-project/#migrate).

Fundamental is not a place to draft what will be built: in the Story lifecycle, a proposal stays in Ongoing until it has been built, verified and reconciled.

## Kinds of information {#kinds}

The methodology distinguishes four kinds of information, each kept for a different reason:

| Kind | Where | Kept |
|---|---|---|
| Current, authoritative knowledge | Fundamental | Kept current; corrected when the product changes |
| The history of how the product evolved | Stories, in Ongoing | Permanently, as a record of each change |
| Problems and what was decided about them | The registries, in Ongoing | Durably, with each problem's status |
| Working documents of a fix in progress | Fix workspaces, in Ongoing | Temporarily: removed once the fix is reconciled, or discarded by the Product Owner when the fix is abandoned |

That a defect once existed is not, on its own, durable knowledge. What lasts is the corrected behavior, recorded in Fundamental where it matters, and the problem's entry in the registry.

For example, the `knowledge/` folder of a small project after a few Stories:

```text
knowledge/
├── fundamental/
│   ├── architecture.md
│   ├── testing.md
│   └── product/
│       ├── orders.md
│       └── export/
│           ├── csv.md
│           └── formats.md
└── ongoing/
    └── v1/
        ├── v1.md
        ├── ISSUES.md
        ├── RELEASE-BLOCKERS.md
        ├── fixes/
        │   └── Q-003-export-encoding/
        └── stories/
            ├── 001-order-list/
            └── 002-export-to-csv/
```

## Tags {#tags}

A tag points an agent at a part of Fundamental knowledge. It is written with a plus sign and names an existing file or folder under `knowledge/fundamental/`, as a path relative to that folder. In the example above, `+product` names the folder `knowledge/fundamental/product/`, and `+product/export` the folder inside it. There is no separate list of tags; any file or folder in Fundamental can be one.

You add tags to an agent command to say which knowledge the work concerns. For example, in the agent:

```agent
/rdd-specify +product/export Add the customer's address to the CSV export
```

- **A missing tag stops the command.** If the tag names nothing that exists, the agent is instructed to stop with `unknown tag: <tag>`, where `<tag>` is the tag you gave.
- **The more specific tag applies.** When a tag and its parent are both given, such as `+product/export` and `+product`, the child takes precedence.
- **Ambiguity is asked about.** If a tag could mean more than one thing, or tags conflict, the agent is to ask.
- **Tags stay with the Story.** The tags relevant to a Story are listed in its hub and kept across its stages, and an agent adds relevant knowledge it discovers along the way.

A folder tag names a branch of knowledge. It does not mean that every file beneath it is read; the agent is to read what the task requires.

## How an agent loads context {#context}

The methodology tells an agent to build its context progressively, from the task outward:

1. Identify the task, the affected parts of the product and the scope.
2. Resolve any tags.
3. Read the relevant indexes and targeted files first, then the dependencies they lead to. For Story work, that includes the Story's hub and the documents of its earlier stages.
4. Where a fact needs to be verified, read the source code, the registries and the tests rather than relying on a document alone.
5. Before planning or changing a specialized area, such as the architecture, the product's design or testing, read the documentation that governs it. Before Story work or a fix, check the project's own rules for the affected scope.

The agent is to read the persistent state of the work from the records, such as the Story hub, never to treat a previous chat as the authoritative state of the project, and never to skip what correctness requires to save effort. How to start and resume agent sessions is described in [Work with an AI agent](/docs/guides/ai-agents/).

## Keeping Fundamental healthy {#integrity}

Every agent that works on a project is responsible for keeping its knowledge accurate, not only for reading it. The methodology describes this as controlled refinement, never uncontrolled accumulation:

- **One owner per fact.** Each fact is written in one place; other documents link to it.
- **Integrate, do not append.** New knowledge goes into the section where it belongs, and contradictory or outdated statements are reconciled instead of left beside the new ones.
- **Route details to their owner.** Detail belongs in the document responsible for it, not wherever it was first needed.
- **Keep references accurate.** Links and navigation are repaired when documents move.

Fixing a link, removing a duplicate or clarifying wording without changing its meaning can be done directly. Changing a rule or the structure of a foundational document needs the Product Owner's approval; see [The governing documents](/docs/concepts/governing-documents/#changes).
