Four Markdown documents at the root of an RDD project define how work is done in it. Together they are the methodology as it applies to that project. This page explains what each one governs, how they rank, which of them you edit, and how their rules change.

## The four documents {#documents}

| Document | Name in the methodology | What it governs |
|---|---|---|
| `AGENTS.md` | The constitution | Standing rules for every AI agent in the repository, whatever the provider: authority, how knowledge is organized and loaded, governance, quality, safety boundaries and when to escalate. It also holds the project's identity and its invariants |
| `DEVELOPMENT_METHODOLOGY.md` | The RDD Core | The development process: the knowledge layers, the Story Lifecycle and its stages and gates, the Bug Fix Lifecycle, concurrent work, version operations, migration and the formats of machine-readable records |
| `TEST_METHODOLOGY.md` | The testing methodology | Testing decisions and verification: which test layers a Story needs, the format of test scenarios, execution limits, test gates, failure handling and test status records |
| `PRODUCT_METHODOLOGY.md` | The Product Methodology | Your project's own additional process rules. It starts with only its heading |

The agent commands, such as `/rdd-plan`, are a fifth part of the methodology: each one tells the agent how to carry out one step. See [Agent commands](#skills) below.

## Order of authority {#authority}

The documents are not equal:

- **The constitution governs all work.** Every stage must comply with it.
- **The RDD Core and the testing methodology** come next. The Core defines the process and its stages; the testing methodology governs testing within it.
- **The agent commands** contain the execution instructions for each step, under the rules of the documents above.
- **The Product Methodology** is a product-specific extension, subordinate to the constitution, the Core and the testing methodology. Its rules can add work or verification within their boundaries, never remove or weaken what they require.

When two sources conflict, the methodology tells an agent to report the conflict instead of choosing silently. A material conflict between the Product Methodology and the governing rules goes to the Product Owner, and the governing rules apply until it is resolved. An explicit decision of the Product Owner takes precedence over an instruction in the repository that it makes obsolete.

```visual
id: VA-05
kind: diagram
purpose: Show the order of authority between the four documents
shows: The constitution at the top, the RDD Core and the testing methodology beneath it side by side, and the Product Methodology at the bottom
caption: How the four documents rank.
alt: A stack: AGENTS.md at the top, then DEVELOPMENT_METHODOLOGY.md and TEST_METHODOLOGY.md, then PRODUCT_METHODOLOGY.md.
```

## Which you edit and which you do not {#ownership}

RDD Toolkit sorts the four documents into two kinds, and treats them differently:

- **Templates are yours.** `AGENTS.md` and `PRODUCT_METHODOLOGY.md` are installed as starting points, and you complete and change them. `rdd validate` raises no finding for an edited template; it only counts edited templates in its summary. `rdd update` never overwrites a template that you customized.
- **Governing documents belong to the methodology.** `DEVELOPMENT_METHODOLOGY.md` and `TEST_METHODOLOGY.md` are installed exactly as the methodology version defines them, like the agent commands. Do not edit them: `rdd validate` reports one that differs from what was recorded with a `resource-modified` warning, and when a newer methodology also changes one that you modified, `rdd update` treats it as a conflict and refuses the whole update. An unmodified one is replaced by `rdd update` when a newer methodology changes it.

The word *governing* has two uses: in the methodology's own text, all four documents govern work; in the Toolkit, only the Core and the testing methodology are of the kind `governing`. The commands are described on [CLI commands](/docs/reference/cli/#validate), and the files on [Project structure](/docs/reference/project-structure/#root).

## What to fill in after initialization {#fill-in}

A new project's `AGENTS.md` contains the whole constitution, but two of its sections hold instructions instead of content:

- **Project Identity** (section 2): the project's purpose, intended users, deliverables and scope. Until it is written, agents are told not to infer product requirements or technology choices.
- **Global Project Invariants** (section 6): rules that must always hold in the project, such as a security or architecture constraint. Detailed contracts belong in Fundamental knowledge, and procedural rules in the Product Methodology.

Both are written with the Product Owner's approval. The project also needs a folder for prototypes, its isolated Sandbox root, before the optional Sandbox stage can be used; if none is defined, the agent is to ask you to approve one. The steps are part of [Start a new project](/docs/getting-started/new-project/#describe).

`PRODUCT_METHODOLOGY.md` can stay empty. An empty Product Methodology adds no work, documents or approvals.

## Changing the rules {#changes}

- **The constitution.** Changes to its rules or structure need the Product Owner's explicit approval. An agent may fix links, remove redundancy and clarify wording without changing meaning.
- **The Product Methodology.** The Product Owner maintains it. The agent command `/rdd-reconcile-methodology` reviews it and adds or revises rules, with your explicit approval before it adds, removes or activates a rule or changes a rule's meaning. See [Add your own rules](/docs/guides/product-methodology/#reconcile-methodology).
- **The RDD Core, the testing methodology and the agent commands.** They change when the project moves to a newer methodology version with a confirmed `rdd update`; see [Update the methodology](/docs/guides/updating/). Installing or upgrading the Toolkit does not change them, and no other Toolkit command does, with one exception: in RDD Studio, which is [available with limitations](/docs/reference/platforms/#studio), a Discard Changes that you confirm in Working Tree Review restores the tracked files it names to their last commit and deletes the untracked ones, and these files can be among them. See [Terminals, commands and review](/docs/studio/terminals/#working-tree).

Fundamental knowledge is not a governing document, but specialized knowledge in it, such as the architecture, defines requirements for its own area. It changes through reconciliation; see [Fundamental and Ongoing knowledge](/docs/concepts/knowledge/#reconciliation).

## Agent commands {#skills}

The 14 agent commands are Skills: methodology files that tell the agent how to carry out one step, such as writing a specification or recording a release. They are installed with an agent integration, for Claude Code under `.claude/skills/`, and belong to the methodology like the RDD Core: `rdd validate` warns when one was modified. Each command is listed on [Agent commands](/docs/reference/skills/).

In methodology 3.1.0, which is **In development** and in no released version yet, the RDD Core becomes shorter: it describes each command briefly, and the detailed steps are only in the commands. See [What methodology 3.1.0 changes](/docs/guides/updating/#methodology-3-1).
