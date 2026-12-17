Reconciliation-Driven Development (RDD) is a way of building software with AI agents in which **a person makes the decisions** and **what is known about the project is written down in the project itself**.

## The problem it addresses {#problem}

An AI agent can write a feature in an afternoon. It does not remember why last month's feature works the way it does, which of its own suggestions you rejected, or whether a plan it finds in a file was ever carried out.

RDD gives those things a place. Decisions, plans and verified facts live as Markdown files next to the code, where a new session, another agent or a colleague can read them. The methodology instructs an agent to read these records and not to treat a previous chat as the record of the project.

## How it works {#how-it-works}

Four ideas carry most of it:

- **Two kinds of knowledge.** *Fundamental* knowledge is what is true about the product now. *Ongoing* knowledge is work in progress and its history. They are kept apart, so that a plan is not mistaken for a fact. See [Fundamental and Ongoing knowledge](/docs/concepts/knowledge/).
- **Work happens in Stories.** A new feature or a change of behavior moves through stages, from a specification to verified code. See [The Story lifecycle](/docs/story-lifecycle/).
- **Bugs follow the Bug Fix Lifecycle.** Restoring behavior that was already agreed is not a Story. It has a lifecycle of its own: a fix is investigated, corrected and verified, and a fix that needs working documents keeps them in a temporary workspace until it is reconciled. See [Fix a bug](/docs/guides/fix-a-bug/).
- **Work ends with reconciliation.** When a Story is done, what was actually built is compared with what was planned, and only verified results are written into Fundamental knowledge. This is the step the method is named after.

```visual
id: VA-01
kind: diagram
purpose: Orient a newcomer to the two knowledge layers and the path of a Story
shows: Fundamental and Ongoing knowledge side by side, a Story moving through its six stages in Ongoing, and reconciliation leading from the last stage into Fundamental
caption: Work happens in Ongoing; verified results reach Fundamental at Reconcile.
alt: Two areas, Ongoing and Fundamental. A Story passes through six stages in Ongoing; an arrow from Reconcile leads into Fundamental.
```

## Who decides {#who-decides}

The person responsible for the product is called the Product Owner. They approve what is built and how, and keep the final word on scope and on whether something is ready to release. The methodology tells the agent to research, propose, implement and report, and to stop and ask when a decision is not its to make. Which decisions belong to whom is listed on [Roles and decisions](/docs/concepts/roles/).

> [!NOTE]
> On a solo project the Product Owner is you. RDD does not need a team or a separate role to be filled.

## Methodology and Toolkit {#methodology-and-toolkit}

The name covers two things, and it helps to keep them apart:

- **The methodology** is a set of documents that lives in your repository: the rules an agent follows, plus agent commands such as `/rdd-specify` that run each step. See [The governing documents](/docs/concepts/governing-documents/).
- **RDD Toolkit** is software around it. The [`rdd` command-line interface](/docs/reference/cli/) installs the methodology files into a project, checks and updates them, checks for and starts the AI agent, and starts [RDD Studio](/docs/studio/), a local visual app for an RDD project.

This Documentation describes methodology 2.2.0 and RDD Toolkit as examined for it. The Toolkit has not been published, and RDD Studio is available with limitations; [Platforms and limitations](/docs/reference/platforms/) states what is available and what is not.

The source code of the Toolkit is in the [RDD Toolkit repository](https://github.com/ARTEM-KRAVCHENKO-IT-CORP/rdd_toolkit).

## Where to go next {#next}

To see which problems RDD addresses and when it fits, read [Why RDD](/docs/introduction/why-rdd/). To see how a feature gets built, read [the Story lifecycle overview](/docs/story-lifecycle/). To see what you can do today, read [Getting Started](/docs/getting-started/).
