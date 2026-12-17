A few principles run through every part of RDD. The stages, commands and records described elsewhere in this Documentation apply them. Each principle below is stated with the methodology's rule and the problem the rule addresses.

## Human authority {#human-authority}

A person, the Product Owner, decides product scope, changes to the project's constitution and whether something is ready to release. Agents do the work, propose and report, and in the constitution's words, "Explicit PO decisions supersede obsolete repository instructions." A product decision is then made by someone responsible for the product, not settled as a side effect of writing code. Who decides what in detail is on [Roles and decisions](/docs/concepts/roles/).

## Knowledge lives in the repository {#knowledge-in-repository}

Everything a later session needs is written into the project: what the product does, what is being built, what was decided and why. The methodology instructs an agent to read these files and never to treat a previous conversation as the authoritative state of the project. A chat ends and is not shared; a file in the repository stays, and every person and agent reads the same one.

## Verified facts and plans are kept apart {#facts-and-plans}

Current, verified knowledge about the product is kept in one place, Fundamental knowledge, and work in progress with its history in another, Ongoing knowledge. A planned feature is never treated as implemented. A reader, human or agent, can then tell what is true now from what was intended. The two layers are described on [Fundamental and Ongoing knowledge](/docs/concepts/knowledge/).

## Evidence over assertion {#evidence}

Something counts as done only when there is evidence for it. A slice of implementation is marked complete only after its planned checks have passed and the evidence is recorded. The existence of a file proves nothing: a specification file is not an approved specification, and a checked box in a task list means that completion was recorded, not that it was verified. Test results are recorded only for tests that actually ran, and a failure is recorded as a failure.

## Reconciliation closes work {#reconciliation}

A Story ends with reconciliation. What was built is audited against what was specified and planned, each requirement is classified by what actually happened to it, and only verified results are written into Fundamental knowledge. Unfinished work stays in Ongoing knowledge. A Story counts as closed only when this last stage is recorded as completed. The step exists so that Fundamental knowledge is updated from what was actually built, not from what was planned. The stage is described on [Reconcile](/docs/story-lifecycle/reconcile/).

## One owner per fact {#one-owner}

Each fact has one place where it is written. Other documents refer to it instead of repeating it, and an outdated statement is corrected where it stands rather than supplemented by a new one elsewhere. Two copies of a fact can drift apart, and then a reader cannot tell which one is current.

## Progressive context {#progressive-context}

The methodology tells an agent to identify the task and its scope first, then read what that task needs: the relevant indexes and files, then their dependencies, and more only where the work requires it. It is not meant to load everything at once, and never to save effort at the expense of correctness: where a fact must be verified, it reads the code, records and tests that establish it. How this works with tags is on [Fundamental and Ongoing knowledge](/docs/concepts/knowledge/#context).

## Stop and ask {#stop-and-ask}

When a requirement is materially ambiguous, when sources conflict, when product behavior would change, or when a decision is reserved to the Product Owner, the methodology tells the agent to stop and ask instead of choosing, and to report a conflict between rules rather than silently pick one. During implementation, a check that fails twice stops the work until the Product Owner gives direction. A question takes the Product Owner's time; a guess becomes part of the product without anyone having decided it. When an agent must stop is listed on [Roles and decisions](/docs/concepts/roles/#escalation).
