A bug fix restores what the product was already meant to do. In RDD it follows the Bug Fix Lifecycle, which is separate from the Story lifecycle: `/rdd-fix` investigates, corrects and verifies, and `/rdd-reconcile-fix` closes a fix that needed working documents, when you invoke it. What this page says the agent does is what the methodology instructs it to do.

## Before you begin {#before}

- **An agent session in the project.** See [Work with an AI agent](/docs/guides/ai-agents/#start).
- **The defect, in any form:** an Issue or Release Blocker identifier such as `Q-012`, a reference to existing documentation, a description in words, or screenshots and other evidence. The defect does not need to be registered first.
- **An expected behavior that is already established,** or your willingness to state it. A fix restores established behavior; it does not decide new behavior.

## Bug fix or Story? {#bug-or-story}

| The work | Path |
|---|---|
| Restores behavior that was already established, for example the export button stays disabled although the approved specification says it is enabled once a file is selected | A bug fix |
| Changes or extends what the product should do, for example the export should also contain the customer's address | A [Story](/docs/story-lifecycle/#when) |
| Corrects a defect found while a Story is being implemented, or during another established workflow such as a Nightly Net | Corrected within that workflow, not as a separate fix |

A bug fix never introduces new product behavior, changes approved requirements or acceptance criteria, or makes a new architectural decision. If the correction turns out to need one of these, the agent stops and asks for your direction; it does not run `/rdd-specify` or register a Story itself. Starting a Story for the new behavior is then your decision.

## Starting a fix {#start}

1. In the agent, enter the command followed by the defect. Replace `<defect>` with an Issue or Release Blocker identifier, a reference to existing documentation, or a description in words:

   ```agent
   /rdd-fix <defect>
   ```

   For example, with a registered Issue:

   ```agent
   /rdd-fix Q-012
   ```

   Or with a description:

   ```agent
   /rdd-fix The export button stays disabled after a file is selected
   ```

2. Attach screenshots or other evidence to the same message, if you have them.
3. Answer the agent's questions, if it asks about the expected behavior or which version the fix belongs to.

The agent resolves the version only when it needs one, for example to read or update a registry; it uses the version you name, or the only one `In Development`, and asks when several are. Given an identifier, it reads that problem's row and evidence. If a workspace for the same problem exists, it resumes it instead of starting over. It also checks whether the behavior is recorded as Known Behavior, and whether your project's own rules apply to the affected part. The command's arguments are listed on [Agent commands](/docs/reference/skills/#rdd-fix).

A fix that a [Superstory](/docs/guides/parallel-work/#superstories) lists waits its turn: among the parts and listed fixes of an unclosed Superstory, one implementation runs at a time. Superstories are **In development** and in no released version yet.

## Expected behavior {#expected-behavior}

Before correcting anything, the agent establishes what the product should do, from these sources:

- Fundamental knowledge;
- approved Story documents;
- decisions recorded in the registries;
- existing tests;
- your direction.

The current behavior, a guess or the change you asked for is not taken as the expected behavior. The agent names the source it used in its report.

The agent stops and asks for your direction, with the evidence, the consequences and a recommendation, when:

- the expected behavior cannot be established, or the sources conflict;
- the correction needs new product behavior;
- the correction needs a change to approved requirements or acceptance criteria;
- the correction needs a new architectural decision.

Your direction can establish the expected behavior. A change of behavior goes through a Story instead; see [Bug fix or Story?](#bug-or-story).

## Direct Fix {#direct}

A Direct Fix is the default: a correction without working documents, such as a missing translation, incorrect spacing or text that overflows. The agent investigates, corrects and verifies, and reports:

- the defect, the expected behavior and the source that establishes it;
- the files it changed;
- the verification it ran and the results;
- any problem record it updated.

There is no further step. A Direct Fix registers no Issue for the corrected defect, unless you ask for one, allocates no identifier, creates no workspace and needs no `/rdd-reconcile-fix`. If it started from a registered Issue, the agent may set that Issue to `Resolved` with the verification evidence.

```visual
id: VA-08
kind: diagram
purpose: Show the two kinds of fix
shows: Two paths from a defect report through /rdd-fix. The Direct Fix ends after correction and verification with a report. The Documented Fix registers an Issue if needed, adds a workspace under fixes/, and ends with /rdd-reconcile-fix, which removes the workspace
caption: Direct and Documented Fixes.
alt: Two paths from a defect report: one ends after verification, the other adds a workspace and a reconciliation step.
```

## Documented Fix {#documented}

A Documented Fix is supported by a temporary workspace. The agent uses one when the defect needs substantial investigation, several implementation steps, working context that must survive across sessions or agents, or significant updates to documentation, or when you ask for one. The agent decides this itself, and a Direct Fix can become a Documented Fix during the work. To ask for one, say so in your message.

- **Identity.** The workspace reuses the problem's Issue or Release Blocker identifier. If the defect is not registered, the agent first registers it as an `Open` Issue in the working version. In distributed development, the new identifier comes from the [Orchestrator](/docs/guides/parallel-work/#distributed).
- **Location.** `knowledge/ongoing/<version>/fixes/<problem-id>-<short-name>/`. The `fixes/` folder is created when the first workspace is needed.
- **One per problem.** A second workspace for the same problem is not created; the existing one is resumed.
- **Contents.** Only the working documents this fix needs, under any suitable names, enough for another session or agent to continue: the problem identity, the expected behavior and its source, the evidence, the current state, the failed attempts and the next action. There is no fix identifier, fix registry or fixed structure.

For example, the workspace of a fix for Issue `Q-012` in version `v1`:

```text
knowledge/ongoing/v1/
├── ISSUES.md
└── fixes/
    └── Q-012-export-button/
        └── notes.md
```

A workspace is temporary: it is removed when the fix is reconciled, and it is not kept as history. If you abandon a fix, you can delete its workspace yourself; there is no command for cancelling a fix. When the fix's own verification is complete, the agent reports that the workspace is ready for `/rdd-reconcile-fix`.

## Investigation and verification {#verify}

The testing methodology's principle for fixes is freedom of investigation, discipline of verification.

- **Investigation is free within the affected part of the product.** The agent may explore relevant screens, try other sequences and boundary conditions, and test hypotheses. A hypothesis that turns out wrong is not a failed attempt.
- **Verification is deterministic.** After the correction, the agent runs reproducible checks derived from the reproduction of the defect, the expected behavior and the risk of regressions, scaled to the change. It tests the corrected behavior both where it should accept and where it should refuse, and widens to the affected functionality and its neighbors. A fix has no planned `SC-*` scenarios, no Parent-Slice Gate and no Full Tests.
- **No weakened tests.** A test is not deleted, skipped or weakened to make it pass.
- **Two failed attempts stop the fix.** The limit counts failed correction and verification attempts. After the second, the agent stops, reports the trace, the evidence and its hypothesis, and waits for your direction. A Documented Fix records the attempts in its workspace; a Direct Fix that stops does not create documents or register an Issue because of it. A new session, another agent or a new `/rdd-fix` does not reset the count: a resumed Direct Fix finds earlier attempts in the recorded test results.
- **Results are recorded** like every test run. In a project without a reporting mechanism, they go into the fix's workspace, or into the report of a Direct Fix; see [Recording results](/docs/guides/testing/#status).
- **Show-Runner review** is optional for fixes and takes place only when you ask for it.

The agent does not commit, push or deploy without your explicit authorization. It may set an Issue to `Resolved` with evidence, but it does not settle or withdraw a Release Blocker, assign or end Known Behavior, or defer a problem: it presents the evidence and a recommendation to you.

## Reconciling a Documented Fix {#reconcile-fix}

You decide when a Documented Fix is reconciled. A Direct Fix has nothing to reconcile.

1. Wait for the agent's report that the workspace is ready for `/rdd-reconcile-fix`.
2. In the agent, enter the command followed by the problem's identifier. Replace `<problem-id>` with the Issue or Release Blocker identifier that the report named, for example `Q-012`:

   ```agent
   /rdd-reconcile-fix <problem-id>
   ```

3. Read the agent's report.

Under the methodology, the agent:

1. compares the workspace with the actual code, tests and recorded results. If the fix's own verification is incomplete, or a decision of yours is pending, it keeps the workspace, records the reason in it and reports the next action, such as returning to `/rdd-fix`;
2. moves knowledge of lasting value, such as a clarified rule or limitation, into Fundamental knowledge. That a defect once existed is not such knowledge; when nothing needs to change, it says so;
3. keeps the regression tests and the recorded results, and records outstanding obligations, such as a verification still pending outside the project, in the problem's own record;
4. updates the problem record within its authority: with evidence, an Issue can become `Resolved`;
5. repairs references that point into the workspace;
6. removes the workspace, and `fixes/` when it becomes empty, as its last action.

Pending verification outside the project does not prevent reconciliation. Removing a workspace does not resolve an Issue, settle a Release Blocker, deploy anything or verify the fix outside the project. If a release is recorded while a workspace exists, the workspace moves to the destination version; see [Register and release versions](/docs/guides/versions/#release).

## Fixing Known Behavior {#known-behavior}

A behavior recorded as [Known Behavior](/docs/concepts/issues-and-blockers/#known-behavior) is one you accepted. Correcting it is a transition out of that acceptance, which needs your explicit approval; the methodology tells the agent not to correct the behavior without it.

1. Decide that the accepted behavior should be corrected.
2. In the agent, start the fix and approve the transition in the same message. For example:

   ```agent
   /rdd-fix Q-007. I approve ending the Known Behavior acceptance of Q-007 so that it can be corrected.
   ```

3. When the fix is verified, the agent presents the evidence. Changing the Issue to `Resolved` needs your approval and that evidence.

If the behavior was corrected incidentally, for example by a Story, the agent presents the evidence and proposes the transition; the acceptance stays recorded until you decide.

## Next steps {#next}

- [Test and verify](/docs/guides/testing/): verification, failures and test records.
- [Issues and Release Blockers](/docs/concepts/issues-and-blockers/): the registries a fix updates.
- [Review and approve work](/docs/guides/review-and-approve/): giving direction when a fix stops.
- [Agent commands](/docs/reference/skills/#rdd-fix): the arguments of `/rdd-fix` and `/rdd-reconcile-fix`.
- [Project structure](/docs/reference/project-structure/#fixes): where fix workspaces live.
