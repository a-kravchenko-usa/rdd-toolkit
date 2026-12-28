This guide registers versions and records releases with the agent commands `/rdd-register-version` and `/rdd-release-version`, and describes renaming a version with `/rdd-rename-version`, which is [**Available with limitations**](/docs/reference/platforms/#rename-version). What a version is, how versions inherit problems and what a release does to Stories are explained in [Versions and releases](/docs/concepts/versions/). What this page says the agent does is what the methodology instructs it to do.

All three commands organize the project's knowledge only. Under the methodology, they do not inspect or change code, run tests, deploy or perform Git operations. They do not change Fundamental knowledge either, except that a rename repairs links and paths in it. Since methodology 3.1.0, recording a release does the same for links to what it moves.

## Before you begin {#before}

- **An agent session in the project.** See [Work with an AI agent](/docs/guides/ai-agents/#start).
- **The names of your versions.** A version's name is yours to choose, such as `v1` or `v1.1`. It says nothing about order: a version is never chosen because its number is the highest.
- **In distributed work,** registering a version is serialized by the [Orchestrator](/docs/guides/parallel-work/#distributed), and recording a release is coordinated with the Orchestrator, against the agreed shared branch.

## Registering the first version {#first}

In a new, empty folder, `rdd init` has already registered `v1` as `In Development`; you need to do nothing. See [Start a new project](/docs/getting-started/new-project/#initialize). This registration was checked with development builds and, on macOS only, with the published package; see [Known limitations](/docs/reference/platforms/#limitations).

In a project that has no version yet, for example one whose folder was not empty when it was initialized:

1. Choose a name for the first version.
2. In the agent, enter the command. Replace `<new-version>` with the name you chose:

   ```agent
   /rdd-register-version Create <new-version>
   ```

   The agent creates `knowledge/ongoing/<new-version>/` with its hub `<new-version>.md`, marked `In Development` and with no base version, empty `ISSUES.md` and `RELEASE-BLOCKERS.md`, and an empty `stories/`. It creates no `fixes/`; that folder appears only when a fix needs a workspace.

3. Read the agent's report: the new version and the paths it created.

This form is accepted only while the project has no registered version.

## Registering a further version {#further}

Every version after the first is registered from an explicit base version, an existing version it builds on.

1. Choose the new version's name and its base version.
2. In the agent, enter the command. Replace `<new-version>` with the new name and `<base-version>` with the name of the existing base version:

   ```agent
   /rdd-register-version Create <new-version> based on <base-version>
   ```

   For example:

   ```agent
   /rdd-register-version Create v1.1 based on v1
   ```

3. Answer the agent's questions, if it asks. It asks before changing anything when the name or the base is missing or ambiguous, or when the new version already exists.
4. Read the agent's report: the new version, its base, the paths created, the number of Issues and Release Blockers carried over, the Known Behavior acceptances carried, and any question of applicability or conflicting decisions it recorded in the new hub.

The new version starts with the base's unresolved problems and its applicable Known Behavior, under the rules in [Base versions and inheritance](/docs/concepts/versions/#inheritance). Its `stories/` starts empty: registering does not copy or move Stories, Sandbox prototypes or fix workspaces. No other version, including the base, is changed.

## Hotfix versions {#hotfix}

A hotfix version corrects a released product while the next version is in development, and keeps its own decisions. For example, `v1` is released, `v2` is in development, and the released product needs a correction:

1. Register the hotfix version from the released version, as in [Registering a further version](#further):

   ```agent
   /rdd-register-version Create v1.1 based on v1
   ```

2. Do the hotfix work in `v1.1`, naming the version in your requests. A fix is described in [Fix a bug](/docs/guides/fix-a-bug/).
3. Release the corrected product.
4. Integrate the hotfix's code changes into `v2`'s code, with your own Git tools.
5. Record the release of `v1.1`, naming it, since two versions are in development:

   ```agent
   /rdd-release-version Record the release of v1.1
   ```

Because `v2` is then the only other version in development, it becomes the destination. Problems resolved in `v1.1` that are still unresolved in `v2` are recorded as resolved there too. That assumes step 4: recording the release does not check that the fix reached `v2`'s code.

## Recording a release {#release}

Recording a release writes into the project's knowledge that a release your team performed has happened. It does not approve, perform or verify the release, and open Issues, open Release Blockers and unfinished Stories do not prevent it.

1. Release the product, outside RDD. The checks for an actual release are described in [Releases](/docs/guides/testing/#release-checks).
2. If problems resolved in this version are still open in the version that will continue the work, integrate their fixes there first.
3. In the agent, enter the command, naming the released version if more than one version is in development, and the release date if it is not today. For example:

   ```agent
   /rdd-release-version Record the release of v1 on 2026-12-14
   ```

4. Choose the destination, if the agent asks. The destination is the only other version in development. If there is none, a new successor is created, named with the next major number (`v1` is followed by `v2`) unless you give another name in your request. If there are several, you choose one.
5. Decide, for each Story whose implementation has started but which is not closed, whether it is copied to the destination or left in the released version. The agent asks for every such Story before it changes anything.
6. Read the agent's report; see [Reviewing the result](#review).

The rest needs no decision of yours:

- Stories whose implementation has not started are moved to the destination, and closed Stories stay; see [What happens to Stories](/docs/concepts/versions/#stories).
- Every fix workspace moves to the destination, with its problem identifier, contents and progress.
- Problems are carried over and synchronized with the destination; see [How problems carry over in a release](#problems).
- The released version is marked `Released`, with the date you gave, or the day of the command.

A [Superstory](/docs/guides/parallel-work/#superstories) whose parts have begun takes one copy-or-leave decision for all of them; see [What happens to Stories](/docs/concepts/versions/#stories).

The agent stops before changing anything, and asks you, when the source or destination is ambiguous, when a Story's recorded state is contradictory, when a fix workspace's problem has no record in the destination, and when another conflict of identities or paths cannot be resolved under the methodology's rules. It also stops when a migration session may be writing. Story 000, used to bring an existing project's accumulated knowledge into RDD, always stays in its version, finished or not, and the agent asks nothing about it; an unfinished migration [continues there](/docs/getting-started/migration/#resume).

The released version's hub records how the transition went: where each Story went and which workspaces moved. The methodology does not prescribe a layout for this record. For example:

```md
## Release transition

- Released on 2026-12-14. Destination: v2, a new version based on v1.
- Copied: 005-export-to-pdf as v2/stories/001-export-to-pdf (also kept in v1)
- Moved: 006-import-from-file as v2/stories/002-import-from-file
- Left in v1: 004-export-to-csv (reconciled)
- Fix workspace moved: fixes/Q-012-export-button to v2/fixes/Q-012-export-button
```

## How problems carry over in a release {#problems}

When a release is recorded, each Issue of the released version is matched with the destination by its identifier and original evidence, and handled as follows:

| Issue in the released version | Not in the destination | Unresolved in the destination | `Resolved` in the destination | `Known Behavior` in the destination |
|---|---|---|---|---|
| Unresolved | Carried over, unresolved | Destination status kept | `Resolved` kept | Acceptance kept; a material conflict is reported to you |
| `Resolved` | No new row | Recorded as `Resolved`, with a reference to the released version | `Resolved` kept | Acceptance kept; the evidence of resolution is presented for your decision |
| `Known Behavior` that applies to the destination | Carried over with its identifier, acceptance and evidence | Destination status kept; the conflicting acceptance is presented to you | `Resolved` kept; incompatible evidence or decisions are reported | One record kept; differences of decision or scope are reported |

- **Uncertain applicability.** When it is unclear whether a Known Behavior acceptance applies to the destination, or decisions conflict, the destination's statuses stay as they are, the question is recorded in the hub and reported to you, and the release is still recorded. An Issue absent from the destination is left unassigned there.
- **Release Blockers** follow the first two rows and the first three destination states. A blocker withdrawn in the released version creates no blocker in the destination and changes no classification there; a destination's own `Withdrawn` decision is kept. An open blocker in the destination takes precedence over carrying an acceptance that is incompatible with it.
- **No decision by date.** A conflict is never resolved by taking the newest date or the highest version number.

## Reviewing the result {#review}

1. Read the agent's report: the released version, the destination, the Stories moved, copied and left, the fix workspaces moved, the problems carried over, the resolutions propagated, the Known Behavior acceptances carried, and any pending questions.
2. Open the released version's hub and check that its status is `Released`, with the release date, and that the transition is recorded.
3. Open the destination's hub and check its Stories table.
4. Decide any question the agent recorded about whether a Known Behavior acceptance applies to the destination, or about conflicting decisions. The release completes without them; they wait for you in the hub.
5. In the project folder, run:

   ```terminal
   rdd validate
   ```

   The output should include `No errors found.` A problem in the format of a record is not an error: it appears as a warning in the `Warnings:` section. Validation checks form, not whether the transition was right.

If the recording was interrupted, invoke `/rdd-release-version` again: the agent resumes from the recorded mapping, without repeating completed moves or allocating a Story number twice. A version already marked `Released` is not released again; what the records show as unfinished is completed.

## Rename a version in development {#rename}

The scope of a version can change while it is developed: a version registered as `v3` may turn out to be the incremental `v2.1`. `/rdd-rename-version` renames it without losing anything it has accumulated.

`/rdd-rename-version` is [**Available with limitations**](/docs/reference/platforms/#rename-version): it is part of the methodology from version 2.3.0 on and was tested with Claude Code only, in disposable test projects. A project on an earlier methodology does not have the command until it is updated; see [Update the methodology](/docs/guides/updating/).

1. In the agent, enter the new name. When only one version is in development, this is enough:

   ```agent
   /rdd-rename-version v2.1
   ```

2. When several versions are in development, name the one to rename:

   ```agent
   /rdd-rename-version v3 to v2.1
   ```

3. Read the agent's report: what was moved, how many links and paths were repaired, what it left unchanged on purpose, and what you still have to do yourself, such as updating other working copies and branches, and agent sessions that work on a Story under its old path.

The name of a version is not a product version. The command changes neither a package's version number nor a tag, and it never renames a released version. Stories, fix workspaces, registries, approvals and recorded evidence are kept, and the hub records the old name. Routes to the version's Sandbox prototypes, such as `#/v3/001-import`, are updated where they stand as a link or as code of their own; what the agent cannot classify with confidence it leaves and lists. If you ask for something it cannot do safely, for example a name that already exists, it refuses and changes nothing. If it was interrupted, ask for the rename again, naming both the old and the new name (`/rdd-rename-version v3 to v2.1`): it continues only when it can tell from the files what is still missing, and otherwise stops and reports.

## Next steps {#next}

- [Versions and releases](/docs/concepts/versions/): what carries over and why.
- [Issues and Release Blockers](/docs/concepts/issues-and-blockers/): the registries a release synchronizes.
- [Run work in parallel](/docs/guides/parallel-work/#versions): several versions in development.
- [Agent commands](/docs/reference/skills/#rdd-release-version): the arguments of the version commands, and [`/rdd-rename-version`](/docs/reference/skills/#rdd-rename-version).
- [Record formats](/docs/reference/records/#version): the format of a Version Control Hub.
