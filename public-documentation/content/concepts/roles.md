RDD divides the work between a person who decides and agents that carry out, propose and report. This page lists who decides what, what an agent may settle on its own, and when it must stop and ask. It also describes the two optional roles: Show-Runners, and the Orchestrator for work shared by several people.

## The Product Owner {#product-owner}

The Product Owner is the person who decides for the product. In the constitution's words, "The Product Owner (PO) decides product scope, constitutional changes and release readiness." In the same section: "Explicit PO decisions supersede obsolete repository instructions."

The Product Owner's part is to read what agents prepare, answer the questions that are product decisions, approve or ask for changes, and give the authorizations the methodology reserves to them. Approval is explicit, usually given in words in the conversation with the agent; a file that exists is never an approval. How to review and approve is described in [Review and approve work](/docs/guides/review-and-approve/#approve).

## The agent {#agent}

An agent is the AI agent working in the repository, such as a Claude Code session. The constitution governs every agent the same way, whatever its provider or interface. Under the methodology, an agent:

- researches, specifies, plans, implements, verifies and reconciles, one stage at a time, as the agent commands instruct;
- works within the approved scope and resolves routine details itself;
- records its work and decisions in the project's files;
- stops and asks when a decision is not its own.

The constitution tells an agent never to infer authorization that was not given: in particular, not to spend money, disclose secrets, transfer personal data, or perform operations on external accounts, legal matters or infrastructure without authorization. Git operations and the integration of product changes stay under human control. No agent command commits, pushes or deploys on its own: that needs your explicit authorization, and some commands never do it.

## Decisions reserved to the Product Owner {#reserved}

The following decisions belong to the Product Owner alone. The methodology tells an agent to prepare them, with the evidence and a recommendation, and to wait.

| Decision | Where it occurs | Explained on |
|---|---|---|
| Approving the specification, the plan, a Sandbox result and the task list | At the gates of the Story lifecycle | [The Story lifecycle](/docs/story-lifecycle/#approval-gates) |
| Approving a change to a Story's approved requirements or acceptance criteria | When a later stage or a Sandbox decision would change them (a fix that would change them stops for your direction: see [Fix a bug](/docs/guides/fix-a-bug/#expected-behavior)) | [Plan](/docs/story-lifecycle/plan/#revisions) |
| Approving the isolated Sandbox root, when the project has none | Before the first Sandbox | [Sandbox](/docs/story-lifecycle/sandbox/#root) |
| Returning from Implement to Sandbox to refine the result, and reopening or reworking a completed slice | During Implement | [The Story lifecycle](/docs/story-lifecycle/#loops) |
| Giving direction after a check has failed twice | During Implement or a fix | [Implement](/docs/story-lifecycle/implement/#circuit-breaker) |
| Pausing work on a Story | Any time | [Run work in parallel](/docs/guides/parallel-work/#stories) |
| Deciding on new product behavior or a new architectural decision that a fix turns out to need | During a fix | [Fix a bug](/docs/guides/fix-a-bug/#bug-or-story) |
| Deciding when a Documented Fix is reconciled with `/rdd-reconcile-fix`, and discarding the workspace of a fix that is abandoned | After or instead of finishing a fix | [Fix a bug](/docs/guides/fix-a-bug/#reconcile-fix) |
| Authorizing a change outside a Story that corrects no defect, other than documentation maintenance | Any time | This page, [What an agent may decide](#agent-decisions) |
| Accepting a behavior as Known Behavior, or approving a transition out of it | When a finding is discussed | [Issues and Release Blockers](/docs/concepts/issues-and-blockers/#known-behavior) |
| Designating or withdrawing a Release Blocker, and accepting the verification evidence that settles one | Any time in a version | [Issues and Release Blockers](/docs/concepts/issues-and-blockers/#release-blockers) |
| Deferring an Issue to another version | Any time in a version | [Issues and Release Blockers](/docs/concepts/issues-and-blockers/#authority) |
| Choosing the new name of a version that is renamed while it is In Development, and naming the version when several are | When a version's scope changes | [Rename a version in development](/docs/guides/versions/#rename) |
| Choosing the destination version of a release when several other versions are In Development | When a release is recorded | [Register and release versions](/docs/guides/versions/#release) |
| Choosing, for each Story whose implementation has started, whether a release copies it to the destination version or leaves it | When a release is recorded | [Versions and releases](/docs/concepts/versions/#stories) |
| Changing the constitution's rules or structure, and its Project Identity and invariants | Any time | [The governing documents](/docs/concepts/governing-documents/#changes) |
| Adding, removing, activating or changing a rule of the Product Methodology | When the project's rules are maintained | [Agent commands](/docs/reference/skills/#rdd-reconcile-methodology) |
| Making the decision on which the activation of a deferred Product Methodology rule depends, when its activation conditions require one | Before the deferred rule applies | [Add your own rules](/docs/guides/product-methodology/#activation) |
| Changing a Show-Runner's standing principles, and deciding when Show-Runners disagree | When Show-Runners are configured | [Show-Runners](#show-runners) |
| Allowing a full regression suite between parent slices, or more than ten minutes of verification for one slice | During Implement | [Test and verify](/docs/guides/testing/#parent-slice) |
| Deciding what to do about failures that remain after Full Tests | After the last parent slice | [Test and verify](/docs/guides/testing/#full-tests) |
| Allowing a Commit Gate run estimated to exceed ten minutes; approving Release Tests; requesting a Nightly Net, persona or real-world test runs, or load tests; approving changes to the smoke set and additions to the list of complex infrastructure tests | During testing | [Test and verify](/docs/guides/testing/) |
| Deciding release readiness, and authorizing production deployment or other publication | Before a release | [Versions and releases](/docs/concepts/versions/#release) |

Migration, which brings an existing project's accumulated knowledge into RDD as Story 000 and is **Experimental**, reserves further decisions to the Product Owner, such as approving each unit of migrated knowledge and the migration's closure. See [Bring an existing project](/docs/getting-started/existing-project/#migrate).

## What an agent may decide {#agent-decisions}

Within the approved scope, an agent settles on its own:

- **Routine implementation and documentation details**, such as how to structure code that implements an approved plan.
- **Registering a new Issue** as `Open` when it finds a problem.
- **Documentation maintenance** within existing authority: fixing links, removing redundancy and clarifying wording without changing meaning.
- **Classifying a test failure** before acting on it, and correcting a real bug within the limit of two failed attempts.

Reconciling a Story is not among these: Reconcile runs when you invoke it, and Implement only reports that the Story is ready for it. Once you invoke it, Reconcile by default updates Fundamental knowledge and closes the Story without a further approval, unless you ask it first to propose its changes, with `--propose` or in your own words. Decisions reserved to you, such as deciding that a requirement is Deferred or Dropped, still wait for you. See [Reconcile](/docs/story-lifecycle/reconcile/).

Resolving a detail is not the same as deciding a question. If a detail turns out to change product behavior, it becomes a question for the Product Owner.

## When an agent must stop and ask {#escalation}

The methodology tells an agent to stop and ask, with the concrete case, the evidence and a recommendation, when it meets:

- **material ambiguity** in what is required;
- **conflicting requirements** or conflicting sources, which it reports instead of choosing between them silently;
- a change to **product behavior** beyond what was approved;
- a **security or privacy risk**;
- a change to the **constitution**;
- uncertainty whether one of the **project's own rules** in the Product Methodology applies;
- a **tag that does not exist**, which stops the command with `unknown tag: <tag>`, or tags that are ambiguous or conflict;
- a **second failed attempt** at the same check during implementation, or at a correction or verification during a fix;
- a fix that needs **new behavior or a new architectural decision**;
- any decision **reserved to the Product Owner**, such as those listed [above](#reserved).

A stop after two failed attempts stays in force: resuming the session, invoking the command again or switching agents does not reset it.

## Show-Runners {#show-runners}

A Show-Runner is an optional, project-defined reviewer for a product, a group of users or a delivery surface, which defends those users and the product's promises. A project that wants them keeps their profiles in `knowledge/fundamental/show-runners/`, with a `README.md` that defines the profiles and when each applies. A profile holds standing product principles. Where no profile applies, no Show-Runner review is needed.

When profiles apply, the methodology requires the following:

- Before planning substantial work, the agent presents the relevant Show-Runners' brief.
- After each parent slice that users can see, an independent review takes place in a separate, fresh context that does not share the builder's reasoning. The builder must not impersonate a Show-Runner.
- Findings and the Product Owner's decisions are recorded in the Story. When Show-Runners disagree, the Product Owner decides.
- If an independent review cannot be run, the agent reports it and waits for the Product Owner's direction; an unavailable reviewer is not an exemption.
- In a bug fix, a Show-Runner review takes place only when the Product Owner requests it.

How to write profiles is described in [Add your own rules](/docs/guides/product-methodology/#show-runners).

## The Orchestrator in distributed work {#orchestrator}

When several people work on the same project from separate copies of the repository, one of them is designated the Orchestrator. The Orchestrator serializes registration and identity allocation against the agreed shared Git branch: new Stories and versions, and new Issue and Release Blocker identifiers, are allocated by the Orchestrator so that two people never take the same number. Other participants work on Stories already registered and ask the Orchestrator for new identities.

The Orchestrator is a role, not a particular computer. How to work this way is described in [Run work in parallel](/docs/guides/parallel-work/#distributed).

## Solo projects {#solo}

On a solo project, you are the Product Owner, and no Orchestrator is needed: solo work requires no separate coordinator. The roles separate deciding from carrying out; they do not require a team.
