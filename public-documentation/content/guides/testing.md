Testing in an RDD project is governed by its testing methodology, `TEST_METHODOLOGY.md`. The rules for a Story's stages are on their own pages, listed in the table below: Plan chooses the test layers and scenarios, and Implement runs them slice by slice and stops after two failed attempts. This guide covers the rest: what to run before a commit and before a push, the smoke set, continuous integration, failures, Nightly Net, recording results and releases. What it says the agent does is what the methodology instructs it to do; the same rules apply when you run the tests yourself.

## Before you begin {#before}

- **Your project's own test setup.** The methodology prescribes no test tools. It expects the project to describe its commands and infrastructure in `tests/README.md`, and a reporting mechanism that writes the results to `tests/status/TEST-STATUS.md`. The Toolkit creates none of these files and provides no test runner or reporting mechanism; see [Project structure](/docs/reference/project-structure/#your-code).
- **The recorded results.** Before selecting tests, look at the latest recorded results of the tests and suites the change affects.

## Where testing happens in RDD {#overview}

| When | What applies | Described on |
|---|---|---|
| Planning a Story | The Test Pyramid Gate: test layers and a scenario budget by the kind of change; scenarios as behavioral contracts | [Plan](/docs/story-lifecycle/plan/#test-pyramid) |
| Implementing a Story | The Parent-Slice Gate, no exploratory tapping, the 2-Strike Circuit Breaker | [Implement](/docs/story-lifecycle/implement/#verification) |
| Fixing a bug | Free investigation, deterministic verification, the 2-Strike Circuit Breaker | [Fix a bug](/docs/guides/fix-a-bug/#verify) |
| Between parent slices, in the development state | Checks on the slice's affected surface only | [Verification during a Story](#parent-slice) |
| Before a commit | Onion verification | [Before a commit](#onion) |
| Before a push | A fixed backbone of tests | [Before a push](#push) |
| On the integration branch | A repository-wide unit gate before automatic deployment | [Continuous integration](#ci) |
| On request | Nightly Net | [Nightly Net](#nightly-net) |
| An actual product release | The complete release checks | [Releases](#release-checks) |

Three rules apply everywhere:

- **Accept and refuse.** Every new or changed behavioral rule is tested both where it should accept and where it should refuse, at the appropriate layer.
- **Discoverable tests.** Every new ordinary automated test is found by its runner and takes part in the applicable gates. Where a test is added or moved, its discovery is checked.
- **Only real commands.** A command that is planned but does not exist yet is never run.

While implementing, verify only the affected part and what the approved plan requires. For a small change that warrants a device check, run one or two relevant device flows and report the results; more need an approved verification plan or the Product Owner's explicit request.

## Verification during a Story {#parent-slice}

In the development state of the methodology (2.4.0, not the 2.2.0 this Documentation describes, and installed by no released Toolkit), Onion verification is the principle of all incremental verification: start at the change and grow outward only as far as the current point requires.

| Point | What runs | Product Owner approval |
|---|---|---|
| Parent slice | The slice's planned checks on its affected surface | Before any full regression suite, and when the slice's verification is estimated to exceed, or has exceeded, ten minutes in total |
| Commit | [Onion verification](#onion), rings 0 to 2, for the change being committed | Before a run estimated to exceed ten minutes |
| Push | The [fixed backbone](#push) | Not needed for the backbone |
| Release | The [complete release checks](#release-checks) | Under the Product Owner's authority |

A slice's checks are static checks for the affected components and their dependents; the tests of the behavior the slice changes, including direct consumers of a contract it changes; and the scenarios and obligations due at the slice. Depending on a changed component is not by itself a reason to run the dependent's whole suite, running a whole component suite needs a stated reason, and regression samples belong to the commit. A changed behavior that has no test gets one. Completing a slice does not by itself require a commit Onion, and you may always order a broader run.

- **Minimum and maximum.** The approved checks are both. A surface the plan missed gets its specific tests, recorded with the reason. After a failure, only the failing tests and the tests of what the fix touched run again.
- **No full regression suite between slices,** the last slice included, without your prior approval, however short it is. It means all or substantially all tests of the repository or product, whatever command or split into parts produces it.
- **Ten minutes** covers the slice's whole verification, estimated and actual. Above it, the agent asks first, with what would run, why, the estimate and a narrower alternative. A command already running may finish.
- **Approval covers only the run it names.** Approving the task list covers a full or over-ten-minute run only if the agent presented that run separately, with its reason and estimate.

## Before a commit: Onion verification {#onion}

Onion verification grows outward from the change in three rings. Before a commit:

1. Run **ring 0**: the baseline of the affected workspaces and their dependents, with typechecking and the applicable unit and component tests.
2. Run **ring 1**: the functionality the change affects directly.
3. Run **ring 2**: bounded regression samples, rotated between runs, from other relevant areas across components.

Choose the coverage of each ring by the scope and possible impact of the change. When a run exposes a real bug, fix it, run the failing tests again and widen the verification to the functionality the fix touches and its neighbors. Stop widening once verification passes without new failures, within the limit of failed attempts that applies.

An Onion run estimated to take more than ten minutes needs the Product Owner's approval before it starts. Once a long run has started, code is not edited during it, the run is not restarted without the Product Owner's authorization, and only processes that belong to it are stopped.

## Before a push {#push}

Before a push with relevant code changes, run:

1. all of the repository's unit tests;
2. the unit and component tests of the affected workspaces, including their dependents and declared extra file-read dependencies;
3. the approved smoke journeys.

The methodology does not allow this mandatory local gate to be bypassed, and keeps it short. A push that changes only documentation that cannot affect executable behavior is exempt. No agent command commits or pushes on its own: that needs your explicit authorization. A Nightly Net you request commits its fixes locally and never pushes; see [Nightly Net](#nightly-net).

## The smoke set {#smoke}

The smoke set is a small number of tests, each standing for an essential user journey. They must be fast, reliable and stable through ordinary changes to the interface.

- The Product Owner approves every selection, addition, removal or replacement of a smoke test.
- Repeated flakiness of a smoke test is reported, so that the test is repaired or replaced.
- The existing set stays as it is until the Product Owner approves a change.

## Continuous integration {#ci}

- **Development branches** rely on the mandatory local gate before a push. Where continuous integration is configured, test workflows may also be started by hand.
- **The integration branch** your project designates: automatic deployment and distributable builds need the repository-wide unit tests to pass for the exact revision being built or deployed. A failed, cancelled or incomplete run blocks them. This automatic gate is kept to unit tests.

Your project chooses the CI provider, the branch and the workflows. The Toolkit installs no CI configuration.

## When a test fails {#failures}

1. **Classify the failure before changing code:**
   - **Flaky:** the evidence shows that the test failed and then passed when run in isolation, at normal priority, with no code change in between. Record the failure, the rerun and any suspected cause in `tests/status/FLAKY.md`, and handle the flakiness as separate work, without speculative changes to hide it.
   - **Out of date:** an approved change of behavior made the test's expectation wrong. Update the expectation only then; if the intended behavior is unclear, ask the Product Owner.
   - **Real bug:** fix the code, run the failed tests again, and widen to the affected feature and its neighbors.
2. **Fix within the limit of attempts.** Classifying a failure grants no extra attempts. The limit is two failed attempts during Implement and during a fix, and three during a Nightly Net.
3. **Record every attempt,** failed attempts and reruns included, through the reporting mechanism; see [Recording results](#status).

A test is never deleted, skipped or weakened to make a gate pass. When the limit is reached during Implement, the agent stops and reports to you; see [When a check fails](/docs/story-lifecycle/implement/#circuit-breaker).

## Nightly Net {#nightly-net}

A Nightly Net is a broader verification run that ends at a requested stop time and leaves a morning report. It runs only when the Product Owner requests it explicitly.

1. Request it explicitly, with a stop time; ask for a full Net if you want one. Its scope is the changes since the last relevant Net, plus one regression sample from each part of the product that spans components. A full Net, covering every applicable suite and each such part separately, is a separate request.
2. If the working tree has uncommitted changes, agree with the Product Owner first how the day's work is kept separate.
3. Read the morning report in `tests/status/net/<date>.md`.

During the run, under the methodology:

- Tests run one after another, at normal priority, with one worker, and the requested stop time is honored.
- Failures are classified between the parts. A failing test gets at most three attempts; remaining failures and product decisions are left for the Product Owner.
- Each fix is verified with the applicable Onion and committed separately, in a local commit, as part of the Net you requested. Selection misses and corrections to the selection are recorded separately. One final combined Onion runs over the night's fixes, under the usual time limit and approval.
- A Nightly Net never pushes. Persona, dedicated real-world and device-flow runs are included only when the Product Owner says so.

The morning report states the starting commit and the state of the working tree, the parts run with their outcomes and durations, the fixes and their local commits, the final combined result, unresolved failures and decisions for the Product Owner, confirmed flaky tests, and selection misses with their corrections. An interrupted run is recorded with its stop time. The report is kept with the final local commit of the Net.

## Recording results {#status}

Results are recorded in two files:

| File | What it records | Written by |
|---|---|---|
| `tests/status/TEST-STATUS.md` | The latest actual execution result of each automated test, in a file tracked in Git | The project's reporting mechanism only |
| `tests/status/TEST-STATUS-by-hand.md` | Actual manual verification, with its outcome and the context in which it was done | By hand, separately from the generated results |

For each test, `TEST-STATUS.md` records at least a stable identity that is unique in the repository, the latest outcome, the time of the run with its time zone, and the commit tested. Under the methodology:

- **Only real runs count.** Only tests that actually ran are updated; the others keep their last result. A failure is recorded as a failure. A skipped, unexecuted or interrupted test is never recorded as passed, and a result is never inferred from a plan, a checkbox or a Story's status.
- **Uncommitted work is marked as such.** A run against uncommitted changes is not attributed to an unchanged commit.
- **It is not a certificate.** The file shows the latest known result of each test, not proof that the whole current revision passes.
- **Stories keep their own evidence.** The evidence used to complete a Story stays in the Story; a later result in `TEST-STATUS.md` does not rewrite it.
- **Keep it current.** Keep the generated results current and commit them with the work when your project requires it.

When several people or agents run tests on different branches, `TEST-STATUS.md` can have merge conflicts. Resolving them is allowed: keep the records of different tests, and for the same test keep the result of the later actual run, with its original time and revision. Do not choose a result because its branch was merged later or because it passed, and never invent a result or a time. If the order is unclear, consult the runner's evidence, and escalate what stays unclear.

The version commands `/rdd-register-version` and `/rdd-release-version` are instructed not to run tests or regenerate these files, and so is `/rdd-rename-version` in the development state of the methodology (see [Rename a version in development](/docs/guides/versions/#rename)).

## Releases {#release-checks}

For an actual product release, the complete Onion, the full product and cross-component regression scope and the release checks run under the Product Owner's authority. This is a different thing from recording a release with `/rdd-release-version`, which runs no tests; see [Register and release versions](/docs/guides/versions/#release).

- **Deployment** to automated verification environments, where your project has them, happens only after the applicable gate passes, with the approved health checks and rollback rules. Production deployment or other publication needs explicit authorization after the approved verification passes.
- **Persistent data** with a changed schema follows the approved compatibility, backup, migration and rollback steps before running components are replaced.
- **Manual steps stay manual** where they need human authority, money or a secret: external submissions, legal facts, secrets and account setup.
- **Specialized tests** run only on explicit request: persona and dedicated real-world validation on the Product Owner's request, load and capacity tests with the Product Owner's authorization.
- **A Release Blocker** is settled only when the Product Owner considers the fix verified in the project's release verification environment or an equivalent delivery context, or through the forward resolution of a recorded release; see [Issues and Release Blockers](/docs/concepts/issues-and-blockers/#release-blockers). In the development state of the methodology (2.4.0, not the 2.2.0 this Documentation describes, and installed by no released Toolkit), settlement instead requires the Product Owner to accept appropriate verification evidence within the applicable version, or that forward resolution; release, publication, installation or delivery is not a condition.

## Next steps {#next}

- [Plan](/docs/story-lifecycle/plan/#scenarios): how test scenarios are written.
- [Implement](/docs/story-lifecycle/implement/): the Parent-Slice Gate and the 2-Strike Circuit Breaker.
- [Fix a bug](/docs/guides/fix-a-bug/): verification of a fix.
- [Run work in parallel](/docs/guides/parallel-work/): several branches and agents at once.
- [Roles and decisions](/docs/concepts/roles/#reserved): the testing decisions reserved to the Product Owner.
