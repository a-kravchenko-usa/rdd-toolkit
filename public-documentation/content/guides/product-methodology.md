RDD lets a project add rules of its own to the methodology: obligations in `PRODUCT_METHODOLOGY.md`, invariants in section 6 of `AGENTS.md`, and Show-Runner profiles in `knowledge/fundamental/show-runners/`. This guide describes when to use each and how to add them. What it says the agent does is what the methodology instructs it to do.

The methodology ships no format for an obligation and no template for a Show-Runner profile: their shape is defined by your project. The examples on this page are illustrative.

## Before you begin {#before}

- **An agent session in the project.** See [Work with an AI agent](/docs/guides/ai-agents/#start).
- **`PRODUCT_METHODOLOGY.md` at the project root.** `rdd init` creates it with a single heading, `# Product Methodology`. An empty Product Methodology adds no work, documents or approvals.
- **Your decision.** Adding, removing, activating or changing a rule is the Product Owner's decision; see [Roles and decisions](/docs/concepts/roles/#reserved).

## When to add a rule {#when}

| What you want to record | Where it belongs |
|---|---|
| A fact about what the product is or does: its behavior, design or architecture | Fundamental knowledge, through a Story's reconciliation; see [Fundamental and Ongoing knowledge](/docs/concepts/knowledge/#fundamental) |
| A rule that directs a development action or check under defined conditions | An obligation in `PRODUCT_METHODOLOGY.md`; see [Writing an obligation](#obligations) |
| A mandatory rule that must hold across the whole project | An invariant in section 6 of `AGENTS.md`; see [Project invariants](#invariants) |
| A standing product perspective that reviews the work users can see | A Show-Runner profile; see [Show-Runners](#show-runners) |

The Product Methodology is subordinate to the constitution, the RDD Core and the testing methodology. An obligation can add actions and verification within their boundaries, using the existing stages and approvals. It cannot weaken a gate, a quality rule or an execution permission, and it adds an approval checkpoint only when you approved that explicitly and the governing rules allow it. See [Order of authority](/docs/concepts/governing-documents/#authority).

## Writing an obligation {#obligations}

1. Write down, in words, what the rule should require: the action or check, the work it applies to, the point in the work where it is due, and how its completion is verified.
2. In the agent, enter the command followed by your instructions. Replace `<instructions>` with the rule you wrote down:

   ```agent
   /rdd-reconcile-methodology <instructions>
   ```

3. Read the agent's report: the changes it applied, any conflict with the governing documents and its proposed resolution, and the decisions still yours.
4. Read `PRODUCT_METHODOLOGY.md` and check that the obligation says what you meant.

An explicit instruction in the same message counts as your approval of that specific change. The agent changes only `PRODUCT_METHODOLOGY.md`.

For example, a Product Methodology with one active and one deferred obligation might read as follows. The identifiers and fields are invented for this example:

```md
# Product Methodology

## Obligations

### PM-01 Accessible forms

- **Applies to:** Stories and fixes that add or change a form on the website.
- **Action:** The plan includes an automated accessibility check of each changed form, and the slice that delivers the form runs it.
- **Verification:** The check passes at the slice's verification gate, and its result is recorded with the Story's evidence.
- **Status:** Active.

### PM-02 Payment review

- **Applies to:** Stories that change how payments are taken.
- **Action:** A security review of the change is recorded before Implement.
- **Status:** Deferred. Active once the Product Owner decides that the website takes payments.
```

Once an obligation is active, the agent applies it where it is relevant to the work:

- **Specify** identifies the obligations that apply and their effect on scope, requirements or acceptance.
- **Plan** maps them to actions, checkpoints and verification.
- **Sandbox**, when performed, applies design and interaction obligations.
- **Tasks** assigns their work and verification to slices, and checks that every one is covered.
- **Implement** performs them at the approved checkpoints and records the evidence.
- **Reconcile** confirms them against the actual evidence and records the outcomes in `04-reconcile.md`.

A bug fix and a change you authorized outside a Story apply them in the same way, scaled to the change. A checkpoint stays open while a mandatory obligation due there is unfulfilled, or while its required verification is unavailable. The agent checks applicability again at each stage handoff, when it resumes, and when the scope or the rules change.

## Activation and deferral {#activation}

An obligation can be deferred: recorded now, with the conditions under which it becomes active, as `PM-02` above.

- **A deferred obligation is applied only when its approved activation conditions are demonstrably met,** including any decision of yours that the conditions require.
- **If applicability or activation is materially unclear,** the agent asks you.
- **Inactive and out-of-scope obligations** add no documents and no checks.

To act on activation:

1. When the activation of a deferred obligation depends on your decision, make the decision explicitly, in the agent.
2. To activate or deactivate an obligation directly, instruct `/rdd-reconcile-methodology` to do so. Activating or deactivating needs your explicit approval; the instruction in the same message counts as that approval.

When the document is reviewed, the agent keeps the terms of activation conditions you approved earlier.

## Maintaining the document {#reconcile-methodology}

To review and tidy `PRODUCT_METHODOLOGY.md` without adding a rule:

1. In the agent, enter:

   ```agent
   /rdd-reconcile-methodology
   ```

2. Read the agent's report. If no change was needed, it says so.
3. Decide the questions it leaves for you.

Under the methodology, the agent reads the four governing documents and, within `PRODUCT_METHODOLOGY.md`:

- merges equivalent obligations, and replaces restatements of governing rules with references to them;
- marks unique product facts that belong in Fundamental knowledge, and keeps them until they are accounted for;
- clarifies structure, scope, actions and verification only where the approved meaning is clear, and removes obsolete editorial text only when it carries no unique approved obligation or necessary context;
- leaves a document that is already in order unchanged. An empty list of obligations is valid.

It asks for your explicit approval before it adds an obligation, removes a unique one, changes one's meaning, scope or strength, activates or deactivates one, or chooses between conflicting obligations. For an obligation that conflicts with a governing rule, it names the rule, explains the conflict and proposes a compatible wording; the governing rule applies while your decision is pending, and the conflicting text is kept.

The command is independent of Stories and versions. It edits no other file, creates no Story, runs no tests or builds and does not commit. Its arguments are listed on [Agent commands](/docs/reference/skills/#rdd-reconcile-methodology).

## Show-Runners {#show-runners}

A Show-Runner is an optional reviewer that defends one product, group of users or delivery surface. What Show-Runners do, and the rules for their reviews, are explained in [Roles and decisions](/docs/concepts/roles/#show-runners).

To set up Show-Runners:

1. Decide which products, user groups or delivery surfaces need a defender of their own.
2. Draft the Show-Runners' `README.md` outside Fundamental knowledge, for example in a Story's documents, or have the agent draft it there: the protocol of the reviews and an index of the profiles, with when each applies.
3. Draft one profile for each perspective in the same place, or have the agent draft it, with its standing product principles. A profile holds principles, not a history of reviews or a journal of decisions.
4. Approve the drafts.
5. Have the approved files placed under `knowledge/fundamental/show-runners/`, either by the reconciliation of the Story that holds them or as a direct change you explicitly authorize. No agent command is dedicated to creating them.

For example, the outline of one profile for the invented garden website:

```md
# Show-Runner: Garden visitors

## Defends

First-time visitors who want opening hours and how to become a member.

## Standing principles

1. Opening hours are readable on a phone without scrolling sideways.
2. Joining never requires creating an account first.

## Applies to

Parent slices that change pages visitors can see.
```

Once profiles exist, the methodology requires the agent to present the relevant brief before planning substantial work, and an independent review after each parent slice that users can see; see [Independent review](/docs/story-lifecycle/implement/#review). In a bug fix, a review takes place only when you ask for one. Changing a profile's standing principles needs your explicit approval. Where no profile applies, no review is required.

## Project invariants {#invariants}

An invariant is a rule that must always hold in the project, such as an architectural, security or privacy constraint. It belongs in section 6 of `AGENTS.md`, Global Project Invariants.

1. Open `AGENTS.md` and, under `## 6. Global Project Invariants`, add the invariant, or have the agent draft it for you.
2. Approve the exact text. Changes to the constitution's rules need your explicit approval.
3. Keep the invariant short: under the constitution, detailed contracts belong in Fundamental knowledge and procedural obligations in the Product Methodology.

`AGENTS.md` is a template: `rdd validate` raises no finding when you edit it, and `rdd update` never overwrites it once you have customized it. An invariant you have not written down is not a permission to disregard a mandatory requirement. A worked example of section 6 is in [Describe your project](/docs/getting-started/new-project/#describe).

## Next steps {#next}

- [The governing documents](/docs/concepts/governing-documents/): the four documents and who changes each.
- [Roles and decisions](/docs/concepts/roles/#show-runners): Show-Runners and their reviews.
- [Implement](/docs/story-lifecycle/implement/#review): when an independent review runs.
- [Review and approve work](/docs/guides/review-and-approve/): checking that obligations are mapped.
- [Agent commands](/docs/reference/skills/#rdd-reconcile-methodology): the arguments of `/rdd-reconcile-methodology`.
