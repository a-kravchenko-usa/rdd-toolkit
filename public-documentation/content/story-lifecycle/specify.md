Specify is the first stage of a Story. It turns a request into a specification, `01-spec.md`, that states what is being built and why, and it ends when you approve that specification. No code is written in this stage. What this page says the agent does is what the methodology instructs it to do.

## What Specify decides {#purpose}

Specify settles *what* the product should do and *why*, not *how*. The specification it produces is the reference for every later stage: Plan designs against it, Tasks checks its coverage against it, and Reconcile audits the finished work against it.

Technical choices, such as frameworks, libraries or database schemas, are left to [Plan](/docs/story-lifecycle/plan/) unless the project's Fundamental knowledge already prescribes them; test scenarios and test suites always belong to Plan.

## Starting {#start}

There are two ways to start Specify: with a new request, or for a Story that was [registered ahead of time](/docs/story-lifecycle/#register).

For a new Story, in the agent, enter the command followed by what you want. Replace `<requirements>` with a description of the feature or change, in words:

```agent
/rdd-specify <requirements>
```

The agent first registers a new Story: it allocates the next number in the version, creates the Story's folder and hub, and adds the Story to the version's Stories table. The version is the one you name, if it is `In Development`, or otherwise the only one `In Development`; if several or none are in development, or the version you name is missing or released, the agent asks.

For a Story that was registered ahead of time, replace `<story-identity>` with the identity that `/rdd-register-story` reported, and `<requirements>` as above:

```agent
/rdd-specify --story <story-identity> <requirements>
```

This form does not allocate a new number: the methodology instructs the agent to accept only a Story whose Specify stage is `Not Started` or `In Progress`, in a version that is `In Development`. In methodology 3.1.0, which is **In development** and in no released version yet, it also accepts one that is `Awaiting Approval`, so that you can ask for a change in a new session.

You can also name parts of Fundamental knowledge for the agent to read first, as tags. For example, in a project whose Fundamental knowledge has a folder `product/export/`:

```agent
/rdd-specify +product/export Add the order date to the CSV export
```

A tag that does not exist stops the command with `unknown tag: <tag>`; see [Tags](/docs/concepts/knowledge/#tags). In work shared by several people, only the Orchestrator allocates new Story numbers; see [Roles and decisions](/docs/concepts/roles/#orchestrator).

In the development state of the methodology, `--superstory <identity>` makes the new Story a part of a [Superstory](/docs/guides/parallel-work/#superstories); Superstories are **In development** and in no released version yet. In that state, the New Story control [inside a Superstory](/docs/studio/terminals/#superstories) in RDD Studio writes this option for you.

From this point the Story's identity is its full folder path, `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/`, and it does not change during the Story's normal work; only an authorized version transition can relocate or renumber it, or, in the development state of the methodology, turning the Story into a Superstory.

## What the agent does {#process}

Under the methodology, `/rdd-specify` instructs the agent to:

1. Set Specify to `In Progress` and record the Story's relevant tags in its hub.
2. Gather what it needs: your request; any rules of the project's own Product Methodology that apply; the relevant Fundamental documents; and the public interfaces and data models of the affected code, inspected selectively rather than by scanning the whole repository. Where needed, it researches domain rules or standards and keeps its raw notes inside the Story folder only. In methodology 3.1.0, which is **In development** and in no released version yet, it may also read inside the affected modules when it needs facts, without making technical decisions there.
3. Ask you targeted questions when essential business requirements are missing or ambiguous, instead of guessing.
4. Check the version's Issues for existing decisions, such as accepted Known Behavior, before registering a new Issue, and cite them by identifier.
5. Write `01-spec.md` and update the hub with the tags, stage states and a short summary of key decisions.
6. Check its own work: every functional requirement is covered by at least one acceptance criterion, every acceptance criterion traces to requirements and can be tested objectively, and nothing contradicts Fundamental knowledge. A contradiction is pointed out to you as a question, not resolved silently.
7. Present a short summary, the tags and the open questions, and set Specify to `Awaiting Approval`.

## The specification {#spec}

`01-spec.md` contains the sections that are relevant to the request, from this list:

| Section | What it holds |
|---|---|
| Overview | A short description of the Story |
| Problem Statement | The problem the change addresses |
| Goals | What the change should achieve |
| Scope & Out of Scope | What is included, and what is explicitly excluded or deferred |
| User Stories | Who needs the change and what they want to accomplish |
| Functional Requirements | Specific, verifiable behaviors, numbered `FR-001`, `FR-002` and so on |
| Business Rules | Domain conditions, restrictions and expected behavior |
| Non-Functional Requirements | Constraints such as reliability, offline behavior, performance, security or privacy |
| Acceptance Criteria | Objective conditions that decide whether the work is complete, numbered `AC-001`, `AC-002` and so on |
| Edge Cases | Exceptional scenarios, invalid states and failures |
| Dependencies | Existing functionality, other Stories or Fundamental documents the change relies on |
| Open Questions | Decisions that are still yours to make |

The specification also identifies the data the change affects, the rules of the project's own Product Methodology that apply, and the constitution's requirements that apply, stated as product constraints rather than implementation choices.

The `FR-` and `AC-` identifiers belong to the Story. Plan maps each of them to its verification, Tasks checks that each is covered by a slice, and Reconcile reports an outcome for each.

The methodology fixes the sections and identifiers, not how a requirement is laid out. For example, a requirement and the criterion that covers it might read:

```md
## 6. Functional Requirements

- **FR-001** The order list offers an export of the orders shown on the page, as a CSV file.

## 9. Acceptance Criteria

| ID | Criterion | Traces to |
|---|---|---|
| AC-001 | With three orders shown, the export produces a CSV file with one header line and three data lines, in the order shown on the page. | FR-001 |
```

## Your part {#your-part}

Read the specification as the person who decides what the product should do. Answer the open questions, correct what is wrong, and either approve it or ask for changes, explicitly, usually in words in the conversation with the agent. A checklist for this review is in [Review and approve work](/docs/guides/review-and-approve/#review-spec).

When you ask for changes, Specify returns to `In Progress`. The agent updates the same `01-spec.md`, checks the coverage of requirements again and returns the stage to `Awaiting Approval`. No new Story is created.

## The gate {#gate}

Under the methodology, a specification is not considered approved automatically, and a specification file that exists is not an approval. Specify stays `Awaiting Approval` until you approve it explicitly. The agent then records your approval in the hub and marks Specify `Completed`.

Plan starts only after this gate: `/rdd-plan` requires your explicit approval of the specification.

## What Specify does not do {#boundaries}

Under the methodology, Specify does not:

- change source code or configuration files;
- write a technical plan, a breakdown into slices, or formal test scenarios, which belong to Plan and Tasks;
- choose frameworks, libraries, database schemas or API endpoints, unless Fundamental knowledge already prescribes them;
- change Fundamental knowledge, or another Story's documents. The only version-level changes it makes are the Story's row in the version's Stories table and, when needed, a new Issue.

Once the specification is approved, `/rdd-specify` is not run again for the same Story. A later correction to an approved requirement, for example one that a prototype makes necessary, is proposed and approved through Plan; see [Revising a plan](/docs/story-lifecycle/plan/#revisions).
