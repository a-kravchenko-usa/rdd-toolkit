RDD is a response to a few specific problems of building software with AI agents over a longer period. This page names them, shows how the methodology addresses each one, and describes where it fits and what it costs. It makes no claim about speed or productivity: none has been measured.

## What goes wrong without a written record {#without-a-record}

When the state of a project lives in conversations and in people's memory, four problems can arise:

- **Context is lost between sessions.** An agent starts each session without the reasons behind earlier decisions. A new session, another agent or a colleague has to reconstruct them, or guesses at them.
- **Plans are mistaken for facts.** A design note that was never implemented reads like a description of the product. An agent that finds it can build on behavior that does not exist.
- **Agent decisions go unreviewed.** An agent that meets an open question can answer it itself, and the answer becomes part of the product without anyone having decided it.
- **Documentation drifts from the code.** Documents written before or during the work are not necessarily corrected afterwards, so what the documentation says and what the code does can diverge.

## What RDD changes {#what-changes}

Each problem is met by a mechanism of the methodology:

| Problem | What the methodology requires | Explained on |
|---|---|---|
| Context lost between sessions | Decisions, specifications, plans and results are written into the repository. An agent reads the project's records and never treats a previous chat as the state of the project | [Fundamental and Ongoing knowledge](/docs/concepts/knowledge/#context) |
| Plans mistaken for facts | Current, verified knowledge (Fundamental) is kept apart from work in progress and its history (Ongoing). A planned feature is never treated as implemented | [Fundamental and Ongoing knowledge](/docs/concepts/knowledge/#layers) |
| Unreviewed agent decisions | A person, the Product Owner, approves the specification and the plan before work continues, and decides what only a person may decide. The agent stops and asks when a decision is not its own | [Roles and decisions](/docs/concepts/roles/) |
| Documentation drifting from the code | Each Story ends with reconciliation: what was built is audited against what was planned, and only verified results update Fundamental knowledge | [The Story lifecycle](/docs/story-lifecycle/) |

These are requirements of the methodology, which an agent is instructed to follow. Whether they are followed in a project depends on the agent and on the people reviewing its work.

## An example {#example}

The following example is illustrative. Someone asks an agent to "add CSV export to the order list".

**Without a recorded specification,** the agent starts writing code at once. It decides by itself which columns to export, how to format dates and what happens with an empty list. Two weeks later, a new session is asked to add the customer's address to the export. It does not know that the date format was a guess rather than a requirement, and a note in the repository describing a planned Excel export reads as if that export already exists.

**With RDD,** the request starts a Story. The agent writes a specification and lists the open questions, such as the date format and the behavior for an empty list. The Product Owner answers them and approves the specification, then the plan. After the code is written and verified, reconciliation records the export's actual behavior in Fundamental knowledge. The later session reads that record and the approved specification, and the planned Excel export remains in Ongoing knowledge as a plan.

## When it fits {#fits}

RDD asks for a few things. It fits where they are available:

- **A product that is maintained over time.** Records of decisions and of current behavior are useful when someone will change the product again later.
- **A person who decides at the gates.** Someone has to read specifications and plans, answer product questions and approve. On a solo project that person is you.
- **Teams or a single person.** The methodology needs no team: one person with one agent can follow it. For several people or agents at once, it adds coordination rules; see [Run work in parallel](/docs/guides/parallel-work/).

## When it does not fit {#does-not-fit}

- **One-off scripts and throwaway prototypes.** Writing and approving a specification and a plan can cost more than the work itself.
- **Work where no one will review specifications.** The gates exist so that a person decides. If approvals are given without reading, the safeguard they provide is missing.
- **An environment without a supported agent.** The methodology's rules apply to any AI agent, but RDD Toolkit has integrations only for Claude Code and OpenAI Codex, and the second is **Available with limitations**. See [Platforms and limitations](/docs/reference/platforms/#agents).

## Costs {#costs}

RDD adds work of its own, and it is worth knowing it in advance:

- **Time at the gates.** You read and approve a specification, a plan and a task list before code is written, and answer the questions that are product decisions.
- **Documents to maintain.** Each Story leaves a folder of documents, and Fundamental knowledge has to be kept current. Reconciliation is the step that updates it, and it is part of every Story.
- **Stops.** The methodology tells the agent to stop and ask instead of guessing, and to stop after a check fails twice during implementation. Each stop needs your attention before work continues.
- **Verification.** Each slice of implementation passes its planned verification before it is marked complete, and after the last slice the project's ordinary tests run once as a whole, unless the Story changes documentation only. This adds tests and test runs to a Story.
