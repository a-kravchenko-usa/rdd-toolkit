This page lists the errors, refusals and other messages of RDD Toolkit, grouped by what you were doing, with what each one means and how to resolve it. The commands, their options and their exit codes are on [CLI commands](/docs/reference/cli/).

Every entry has the same four parts: its heading names the symptom, **What you see** shows the message, **Cause** says why it appears, and **What to do** says how to resolve it. Messages are quoted exactly. Where a message contains a value from your project, such as a path, a port or a count, it is shown with an invented value and introduced as an example. An error of the `rdd` command is printed on the standard error stream and begins with `rdd: error:`.

## CLI usage errors {#usage}

A usage error is a problem with the command line itself. The command exits with `2` and changes nothing.

### The command line is not accepted {#usage-errors}

**What you see.** The problem, then a line that points to the help: `Run "rdd --help" for usage.`, or the command's own help once the command is known. For example, after a mistyped option of `rdd init`:

```output
rdd: error: unknown option "--dry-runn"
Run "rdd init --help" for usage.
```

The first line is one of these messages. A value in angle brackets stands for what you typed or for the option's name, except in `missing required argument <id>`, which is printed as shown:

| Message | Meaning |
|---|---|
| `unknown command "<x>"` | No command has that name. The seven commands are listed on [CLI commands](/docs/reference/cli/#commands) |
| `unknown option "<x>"` | The command has no such option. A lone `-` is reported this way too |
| `no command specified` | Options were given without a command |
| `option "--<name>" requires a value` | An option that takes a value was given none |
| `option "--<name>" does not take a value` | An option that is only a switch was given a value |
| `option "--<name>" was specified more than once` | An option was repeated. Each option can be given once |
| `unexpected argument "<x>"` | The command was given more arguments than it takes |
| `missing required argument <id>` | `rdd agent` was run without the agent's id |
| `working directory must not be empty` | `--cwd` was given an empty value |
| `unknown integration id "<id>"; supported: <ids>` | `--agent`, or the id of `rdd agent`, names an integration that does not exist. The message ends with the ids that do: `claude-code, codex`. Ids are written in lowercase, without spaces |
| `option "--agent" requires at least one integration id` | `--agent` was given an empty value |
| `option "--agent" contains an empty integration id` | The list of ids has an empty element, such as two commas in a row |
| `integration id "<id>" was specified more than once` | The list of ids names the same id twice |
| `option "--confirm" requires a plan identifier of 64 lowercase hexadecimal characters` | The value of `rdd update --confirm` is not a plan identifier |
| `option "--port" must be a whole number from 1 to 65535` | The value of `rdd studio --port` is not a port number. A leading zero, a sign or a fraction is refused too |
| `option "--prompt" requires a non-empty prompt` | `rdd agent` was given an empty prompt |
| `the prompt cannot be passed to Claude Code: a prompt that is a single lowercase word is refused to protect against Claude Code subcommand dispatch` | The prompt of `rdd agent` is one lowercase word, such as `update`, which Claude Code could take for one of its own subcommands |

**Cause.** The command line does not match the command's usage. Nothing was changed.

**What to do.** Compare what you typed with the usage on [CLI commands](/docs/reference/cli/#usage). A value that begins with a dash is written with an equals sign, for example `--cwd=-drafts` or `--prompt=-v`. To see a command's help, in any folder, run the following, replacing `<command>` with the command's name, such as `init`:

```template
rdd <command> --help
```

### The working folder cannot be used {#working-folder}

**What you see.** For example, when `--cwd` names a folder that does not exist:

```output
rdd: error: working directory does not exist: "/Users/you/projects/missing"
```

The message is one of `working directory does not exist: "<path>"`, `working directory is not a directory: "<path>"`, `working directory is not accessible: "<path>"` and `current working directory is not accessible`. The command exits with `1`.

**Cause.** Every command works on one folder: the folder named by `--cwd`, or the current folder. That folder does not exist, is a file, cannot be read or entered, or, for the last message, the current folder itself can no longer be reached. The Toolkit never searches the folders above it.

**What to do.** Run the command in the project folder, or give `--cwd` the path of a folder that exists and that you can read.

## `rdd init` refused {#init-refused}

`rdd init` never overwrites, merges or deletes what exists. When it cannot initialize the folder as it is, it refuses the whole run.

### Existing files conflict {#init-conflicts}

**What you see.** For example, in a folder that already holds its own `AGENTS.md` and `CLAUDE.md`:

```output
rdd: error: initialization refused because of 2 conflicts; nothing was changed
  AGENTS.md: a file with different content exists
  CLAUDE.md (claude-code): a file with different content exists
```

Each line after the first names one path and its conflict. A path that ends in `(claude-code)` belongs to the Claude Code integration. The reasons are:

| Reason | Meaning |
|---|---|
| `a file with different content exists` | A file is at a path where `rdd init` would create one, with other content, even an empty file |
| `a symbolic link exists` | A link is at a planned path |
| `a directory or other non-file exists where a file is planned` | A folder or another kind of entry is where a file belongs |
| `a file or other non-directory exists where a directory is planned` | A file or another kind of entry is where a folder belongs |
| `an entry differing only by letter case exists: "<name>"` | An entry has the planned name in other letter case, such as `agents.md` |
| `cannot be examined (<code>)` | The entry could not be examined, for example for lack of permission |
| `it holds an incomplete initial version and the project is no longer empty; move or remove this folder, then run "rdd init" again` | `knowledge/ongoing/v1/` holds a first version that an interrupted `rdd init` left unfinished, and the folder now holds other content of yours |

**Cause.** Something already exists at a path that `rdd init` needs. Any conflict refuses the whole run, so nothing is created, not even the entries without a conflict. The command exits with `1`.

**What to do.**

1. Move each conflicting entry out of the way, for example by renaming it. Keep what you need from it.
2. To check the result without writing anything, in the project folder run:

   ```terminal
   rdd init --dry-run --agent claude-code
   ```

   The preview lists any remaining conflict. Omit `--agent claude-code` if you are initializing without the Claude Code integration.

3. Run `rdd init` again, with the same options.

A folder that already contains the RDD methodology documents with content of their own is not initialized this way: see [`rdd adopt` blocked](#adopt-blocked) and [Bring an existing project](/docs/getting-started/existing-project/#situations). An existing `CLAUDE.md` is never merged with the Toolkit's; see [Agent integrations](/docs/reference/agent-integrations/#claude-code).

### The project manifest is invalid {#manifest-invalid}

**What you see.** For example, when `.rdd/manifest.json` is not valid JSON:

```output
rdd: error: existing project manifest ".rdd/manifest.json" is invalid: manifest is not valid JSON; nothing was changed
```

The reason after `is invalid:` can also be `it is not a regular file`, `it cannot be read (<code>)`, `it cannot be examined (<code>)`, `it is larger than 1 MiB`, `it is not valid UTF-8 text`, or another reason given by the manifest's format, such as an unknown field or an unsupported format version. `rdd adopt`, `rdd update`, `rdd agent` and `rdd studio` print the same message. `rdd validate` reports the same problem as the error `manifest-unusable`.

**Cause.** The file `.rdd/manifest.json` exists but cannot be used, for example because it was edited by hand. The command changes nothing and exits with `1`.

**What to do.** Restore `.rdd/manifest.json` from your own backup, if you have one, such as an earlier commit. The Toolkit does not repair a manifest, and no command rewrites an invalid one. The manifest's format is on [Project structure](/docs/reference/project-structure/#rdd).

### A file cannot be created {#init-failed}

**What you see.** For example, in a folder you cannot write to:

```output
rdd: error: cannot create ".rdd": permission denied (EACCES)
Nothing was created.
No manifest was written by this run. Run "rdd init" again after resolving the cause.
```

When the run had already created entries, `Created before the failure:` lists them instead of `Nothing was created.`. A confirmed `rdd adopt` fails the same way and ends `No manifest was written by this run. Run "rdd adopt --confirm" again after resolving the cause.` When the run is interrupted, for example with Ctrl+C, the first line is `rdd: error: initialization was interrupted`, or `rdd: error: adoption was interrupted`, and the command exits with `130`.

**Cause.** A write failed after the plan was accepted. The reason is one of `permission denied (EACCES)`, `no space left on device (ENOSPC)`, `disk quota exceeded (EDQUOT)`, `read-only file system (EROFS)`, `name too long (ENAMETOOLONG)`, `an entry appeared at this path after planning (EEXIST)`, `a parent directory changed after planning`, `the temporary file changed after it was written`, `the file was created, but its temporary file could not be removed` and `cannot be created (<code>)` for any other error. The Toolkit writes each file through a hard link, so on a file system without hard links, such as FAT or exFAT, the write fails with a reported reason.

No file is left half-written under its final name, and entries already created stay. Without a manifest, the folder is not yet an initialized project.

**What to do.** Resolve the cause, for example by freeing space, making the folder writable or using a file system with hard links, then run the same command again. A rerun completes the initialization from what exists. A temporary file that could not be removed is listed under `Temporary files that could not be removed:`; see [Validation warnings](#validate-warnings).

## Already initialized, or an integration cannot be added {#integration}

### Already initialized {#already-initialized}

**What you see.** For example:

```output
Project root: /Users/you/projects/example
Already initialized with methodology 3.1.1. Nothing was changed: rdd init does not update or verify an initialized project.
```

`rdd adopt` prints the same, ending `rdd adopt does not update or verify an initialized project.` Both exit with `0`.

**Cause.** The folder has a valid project manifest, so it is already an RDD project. This is not an error: neither command changes an initialized project.

**What to do.** Nothing, if you meant to start working. To check the project, use [`rdd validate`](/docs/reference/cli/#validate). To move it to the methodology version your Toolkit bundles, use [`rdd update`](/docs/guides/updating/).

### Adding an integration is refused {#add-integration}

**What you see.** After `rdd adopt --agent claude-code` in an initialized project:

```output
rdd: error: the project is already initialized; to add an integration to it, run "rdd init --agent <ids>". Nothing was changed.
```

**Cause.** The folder already has a valid project manifest. `rdd adopt` then refuses any `--agent` option, whether or not the manifest already records the integration; `rdd init` is the command that adds one. Nothing was changed, and the command exits with `1`.

**What to do.** Check whether the project already has the integration: its manifest, `.rdd/manifest.json`, lists each recorded integration under `integrations`, as described on [Project structure](/docs/reference/project-structure/#rdd).

- If the manifest records `claude-code`, nothing needs adding: the integration is already recorded. To check its files, in the project folder run `rdd validate`.
- If it does not, in the project folder run `rdd init --agent claude-code`, which adds the integration.

How integrations are chosen is described in [Choosing integrations](/docs/reference/agent-integrations/#choosing).

## `rdd adopt` blocked {#adopt-blocked}

`rdd adopt` reports what it found first, on standard output. When something blocks adoption, the error follows, the command exits with `1`, and nothing is written, with or without `--confirm`. Only the findings below block adoption, together with an invalid existing manifest; see [The project manifest is invalid](#manifest-invalid).

### No RDD methodology was found {#no-methodology}

**What you see.** After the report:

```output
rdd: error: adoption refused because of 1 blocking finding
  no RDD methodology was found: none of the bundled methodology's governing documents exists. A new project is started with "rdd init".
Nothing was changed.
```

**Cause.** Neither governing document, `DEVELOPMENT_METHODOLOGY.md` or `TEST_METHODOLOGY.md`, exists in the folder. Adoption is for a project that already follows RDD.

**What to do.** To start a new RDD project in this folder, use [`rdd init`](/docs/reference/cli/#init). Bringing an existing project's accumulated knowledge into RDD is a different task, migration; see [Migrate an existing project](/docs/getting-started/migration/).

### No governing document matches the bundled methodology {#no-match}

**What you see.** For example, when both governing documents were edited:

```output
rdd: error: adoption refused because of 1 blocking finding
  no governing document matches the bundled methodology 3.1.1, so the methodology this project follows cannot be established:
    DEVELOPMENT_METHODOLOGY.md: customized
    TEST_METHODOLOGY.md: customized
Nothing was changed.
```

Each governing document is listed with its state: `customized`, `absent` or `unverifiable`, the last with its reason. The states are explained on [CLI commands](/docs/reference/cli/#adopt).

**Cause.** The Toolkit recognizes a project's methodology only when at least one governing document is byte for byte identical to the one it bundles. Here neither is, for example because the project follows another methodology version or the documents were changed.

**What to do.** Adopting such a project, and bringing it to the bundled methodology, is **Not available**; see [Platforms and limitations](/docs/reference/platforms/#not-available) and the situations compared on [Bring an existing project](/docs/getting-started/existing-project/#situations).

### The project manifest cannot be created safely {#adopt-manifest-path}

**What you see.** For example, when `.rdd` in the project is a file instead of a folder:

```output
rdd: error: adoption refused because of 1 blocking finding
  the project manifest cannot be created safely:
    .rdd/: a file or other non-directory exists where a directory is planned
Nothing was changed.
```

**Cause.** The place where adoption would write the manifest cannot be used safely: `.rdd` is a link or not a folder, an entry differs from `.rdd` or `.rdd/manifest.json` only by letter case, such as `.RDD`, an entry cannot be examined, or a manifest appeared after the inspection. Each such path is listed with its reason.

**What to do.** Move the listed entry out of the way, then run `rdd adopt` again to see the report before you confirm it.

## `rdd validate` errors and warnings {#validate}

The codes `rdd validate` reports, with their meaning and severity, are listed on [CLI commands](/docs/reference/cli/#validate); the record formats behind its `record-*` warnings are on [Record formats](/docs/reference/records/#warnings). This section gives the cause and what to do for each.

### Not an initialized project {#not-initialized}

**What you see.**

```output
rdd: error: the working directory is not an initialized RDD project. Run "rdd init" to start a new project, or "rdd adopt" to attach an existing one.
```

`rdd update` and `rdd studio` print the same message. `rdd agent` prints a shorter form, `rdd: error: the working directory is not an initialized RDD project`. Each exits with `1`.

**Cause.** The folder has no `.rdd/manifest.json`, so it is not an RDD project, or the command was run in another folder than the project's root, such as a subfolder. The Toolkit never searches the folders above.

**What to do.** Run the command in the project's root folder, or give its path with `--cwd`. For a folder that is not a project yet, start one with [`rdd init`](/docs/reference/cli/#init), or attach a project that already follows RDD with [`rdd adopt`](/docs/reference/cli/#adopt).

### Validation found errors {#validate-errors}

**What you see.** An `Errors:` section that lists each problem with its path, its code and a message, and an indented hint below it, then a summary and, last:

```output
rdd: error: validation found 1 error(s)
```

For example, a project whose `TEST_METHODOLOGY.md` was deleted:

```output
Errors:
  TEST_METHODOLOGY.md  resource-missing  governing file is missing
      restore the file if the project should have it
```

**Cause.** The project's structure does not match what its manifest records or what its methodology version requires. The command exits with `1`. The hint printed under each error, and what to do about it:

| Code | Hint printed | What to do |
|---|---|---|
| `manifest-unusable` | `restore it from your own backup if you have one; the Toolkit does not repair it` | As in [The project manifest is invalid](#manifest-invalid) |
| `manifest-discrepancy` | `the manifest may have been edited by hand` | Restore `.rdd/manifest.json` from your own backup |
| `resource-missing` | `restore the file if the project should have it` | Restore the file from your own backup, such as an earlier commit. While the project is on the bundled methodology version, no Toolkit command recreates it: `rdd update` reports such a project as up to date |
| `resource-unusable` | `replace it with a regular, readable file at this exact path` | Replace the link, folder or unreadable entry with the file itself |
| `layout-missing` | `create it if the project follows the methodology's layout` | Create the missing file or folder, such as a version's `ISSUES.md`. The layout is on [Project structure](/docs/reference/project-structure/#version) |
| `layout-unusable` | `replace it with a real file at this exact path`, or `real directory` | Replace the link or wrong entry with a real file or folder |
| `case-variant` | `rename it to the exact expected name` | Rename the entry, for example `issues.md` to `ISSUES.md` |

**What to do.** Correct each error as in the table, then, in the project folder, run:

```terminal
rdd validate
```

The output should include `No errors found.`

### Validation warnings {#validate-warnings}

**What you see.** A `Warnings:` section. A warning never changes the result: with warnings and no errors, the report says `No errors found.` and the command exits with `0`.

| Code | Hint printed | What to do |
|---|---|---|
| `resource-modified` | `expected if you customized it on purpose; validation does not say which version is right` | A governing document or agent command was changed. They belong to the methodology; if the change was not intended, restore the file from your own backup. A modified file can make a later update refuse; see [Files you modified](/docs/guides/updating/#modified) |
| `temporary-file-present` | `confirm that no rdd init, rdd adopt or rdd update is running in this project before deciding what to do with it` | See below |
| `record-missing`, `record-unreadable`, `record-invalid`, `record-ambiguous` | `informational only; see the methodology's record contracts; nothing was changed` | Correct the record's form as described on [Record formats](/docs/reference/records/#warnings) |

**Cause of `temporary-file-present`.** `.rdd/` holds a file named `init-` followed by 16 hexadecimal characters and `.tmp`. `rdd init`, `rdd adopt` and `rdd update` write through such files, so it is either left over from an earlier run that was killed or failed to remove it, or it belongs to a command running now. `rdd validate` cannot tell which, and never opens or removes it.

**What to do about it.** Make sure that no `rdd init`, `rdd adopt` or `rdd update` is running for the project, in any terminal or on any computer that can reach the folder. A leftover temporary file is not part of the project, and deciding what to do with it is yours; the Toolkit never removes a file it did not create in the same run.

### Checks listed as not verified {#not-verified}

**What you see.** A `Not verified:` section and a line such as `5 check(s) could not be performed.` For example, a project that records another methodology version than the bundled one gets two `version-not-bundled` notices, each naming both versions.

**Cause.** A check could not be made, for example because the project uses a methodology version that the Toolkit does not bundle, or because the manifest cannot be used. A notice is a limit of the check, not a property of the project, and a result with notices is never called valid.

**What to do.** For a project on an earlier methodology version, move it to the bundled one with [`rdd update`](/docs/guides/updating/). For an unusable manifest, see [The project manifest is invalid](#manifest-invalid).

## `rdd update` refused or interrupted {#update}

How to review and apply an update, and how to recover from a refusal, is described step by step in [Update the methodology](/docs/guides/updating/). This section identifies each message.

### Already up to date {#up-to-date}

**What you see.** For example:

```output
Project root: /Users/you/projects/example
Already up to date with methodology 3.1.1. Nothing was changed.
```

**Cause.** The project is already on the methodology version that your Toolkit bundles. An update at the same version writes nothing, with or without `--confirm`, and does not repair missing or modified files.

**What to do.** Nothing. To find missing or modified files, run `rdd validate`; see [Validation found errors](#validate-errors).

### The update has conflicts {#update-conflicts}

**What you see.** The report, then, for example:

```output
rdd: error: update refused because of 1 conflict(s)
  DEVELOPMENT_METHODOLOGY.md: modified: differs from its record and from the bundled file
Nothing was changed.
```

**Cause.** A file cannot be updated safely, for example because a governing document or agent command was changed and the new methodology changes it too, or because a file that must be replaced cannot be verified. Any conflict refuses the whole update, and no plan identifier is printed. The command exits with `1`.

**What to do.** Move the changed file aside and review the plan again, as described in [Files you modified](/docs/guides/updating/#modified).

### The plan differs from the reviewed plan {#plan-differs}

**What you see.**

```output
rdd: error: the current update plan differs from the reviewed plan; run "rdd update" to review it again
Nothing was changed.
```

**Cause.** A relevant file changed between the report and the confirmed run, so the plan identifier you confirmed no longer names the plan the update would apply. The command exits with `1`.

**What to do.** In the project folder, run `rdd update`, review the new plan and confirm its identifier, as in [Apply the plan](/docs/guides/updating/#apply).

### A confirmed update cannot start {#update-lock}

**What you see.**

```output
rdd: error: a confirmed update cannot start because ".rdd/update.lock" exists
It may belong to an update that is running now, or remain from an earlier update or from someone else; the Toolkit cannot tell which.
If you are sure that no "rdd update" is running for this project, remove ".rdd/update.lock" yourself, then run "rdd update" to review what remains.
Nothing was changed.
```

The report without `--confirm` warns about the same file: `Note: ".rdd/update.lock" exists. A confirmed update will be refused while it exists; see "rdd update --help".` When the lock cannot be created at all, the message is `exclusive access for the update cannot be established: ".rdd/update.lock" cannot be created (<code>)`, with the system's error code.

**Cause.** A confirmed update uses `.rdd/update.lock`, or an entry whose name differs from it only by letter case, so that two updates never run at once. The file remains after a crash, a forced termination or a failed release of the lock. The Toolkit never waits, never removes a lock it did not create, and never judges a lock by its age. The command exits with `1`.

**What to do.** Make sure no update is running, remove the lock yourself and review the plan again, as described step by step in [If an update is interrupted](/docs/guides/updating/#interrupted).

### An update failed or was interrupted {#update-interrupted}

**What you see.** The first line is `rdd: error: cannot update "<path>": <reason>`, which exits with `1`, or `rdd: error: update was interrupted`, which exits with `130`. The lines that follow depend on what the run changed and what it left:

| What the run changed and left | The lines that follow |
|---|---|
| Files were changed | `Changed before the failure:` or `Changed before the interruption:` with the files really changed, any `Left in place:` rows, then the two lines shown below |
| Nothing was changed, and the run reports entries it left in place, such as a temporary file or the lock | `No methodology file and no manifest was changed.`, then `Left in place:` with each remaining entry, then `Run "rdd update" again to review what remains.` |
| Nothing was changed and nothing was left in place | `Nothing was changed.`, then `Run "rdd update" again to review what remains.` An interrupted report run without `--confirm`, or a confirmed update interrupted before it takes `.rdd/update.lock`, ends with `Nothing was changed.` alone |

When files were changed, the output ends:

```output
The project's methodology files may be a mix of versions until the update is completed. This run wrote no manifest.
Run "rdd update" again to review what remains.
```

A confirmed update can also stop before it changes any file, with `rdd: error: the lock's temporary file could not be removed (<code>)`, where `<code>` is the system's error code, followed by `Nothing was changed.`, or by `No methodology file and no manifest was changed.` and `Left in place:` rows. It exits with `1`.

**Cause.** The confirmed update stopped before it wrote the new manifest. The reasons are those of `rdd init`, listed in [A file cannot be created](#init-failed), and `the file changed after it was verified`, `the manifest changed after it was read`, `its permissions cannot be preserved` and, for any other error while a file is replaced, `cannot be replaced (<code>)`. The message about the lock's temporary file appears when the temporary file through which the update creates `.rdd/update.lock` could not be removed. Each methodology file is entirely its old version or entirely its new one; nothing is rolled back.

**What to do.** Resolve the cause, then run `rdd update` again and confirm the new plan, as described in [If an update is interrupted](/docs/guides/updating/#interrupted).

### The project's methodology is later than the Toolkit's {#downgrade}

**What you see.** For example, with a Toolkit that bundles methodology 2.2.0, in a project on 3.0.0:

```output
rdd: error: the project records methodology 3.0.0, which is later than the bundled methodology 2.2.0; an update never downgrades. Nothing was changed.
```

**Cause.** The project records a later methodology version than the one your Toolkit bundles, for example because a newer Toolkit initialized or updated it. Moving a project to an earlier methodology version is **Not available**; see [Platforms and limitations](/docs/reference/platforms/#not-available). The command exits with `1`.

**What to do.** Nothing in the project needs to change. An update applies only with a Toolkit whose bundled methodology is later than the project's.

### An integration has no adapter {#no-adapter}

**What you see.** For example:

```output
rdd: error: the project records the integration "example-agent", and this Toolkit has no adapter for it, so the update cannot proceed. Nothing was changed.
```

**Cause.** The project's manifest records an agent integration that your Toolkit does not support. It supports `claude-code` and `codex`. The command exits with `1`.

**What to do.** The Toolkit offers no way to remove an integration from a manifest. If the manifest was edited by hand, restore it from your own backup.

## Agent not found or not usable {#agent-not-found}

### Claude Code is not found {#claude-not-found}

**What you see.** `rdd agents` shows, for Claude Code:

```output
claude-code  Claude Code   not found
```

A second line reports OpenAI Codex. `rdd agent claude-code` refuses with `rdd: error: Claude Code is not available: not found on the search path`, and a command sent from RDD Studio ends with `Nothing was started: Claude Code is not available: not found on the search path.`

**Cause.** No program named `claude` was found on the search path, `PATH`, of the environment in which the command ran. The Toolkit uses the first match in path order and looks nowhere else.

**What to do.** Install Claude Code, following its own documentation, or make sure that the folder that holds the `claude` program is on the search path of your terminal. Then run `rdd agents` again. Detection is described on [Agent integrations](/docs/reference/agent-integrations/#detection).

### Claude Code is not usable {#claude-not-usable}

**What you see.** For example:

```output
claude-code  Claude Code   not usable   the version query failed
```

The reason is one of `the version query failed`, `the version query did not answer in time`, `the version query printed no version` and `the version query could not be started`. `rdd agent claude-code` refuses with `rdd: error: Claude Code is not available:` followed by the same reason. A command sent from RDD Studio ends with `Nothing was started: Claude Code is not available: it did not answer its version query.`

**Cause.** The Toolkit found `claude`, ran `claude --version` with a limit of 5 seconds, and the query failed, did not answer in time, printed nothing, or could not be started.

**What to do.** In any folder, run the same query yourself and read what Claude Code prints:

```terminal
claude --version
```

Resolve what it reports with Claude Code's own documentation, then run `rdd agents` again.

### `rdd agent` refuses to start Claude Code {#agent-refused}

**What you see.** One of:

| Message | Cause |
|---|---|
| `the project was initialized without the claude-code integration` | The project's manifest does not record the integration; see [Adding an integration is refused](#add-integration) |
| `the working directory is not an initialized RDD project` | See [Not an initialized project](#not-initialized) |
| `existing project manifest ".rdd/manifest.json" is invalid: <reason>; nothing was changed` | See [The project manifest is invalid](#manifest-invalid) |
| `the project root cannot be examined (<code>)` | The project folder could not be listed; `<code>` is the system's error code |
| `Claude Code is not available: <reason>` | See [Claude Code is not found](#claude-not-found) and [Claude Code is not usable](#claude-not-usable) |
| `cannot start Claude Code: <code>` | Claude Code was found and answered its version query, but the system could not start it; `<code>` is the system's error code |
| `Claude Code was not started: the run was interrupted (SIGINT)` | You interrupted the command before Claude Code started |

**Cause.** `rdd agent` checks the project, the integration and the agent's availability, in that order, and starts nothing when one fails or when the start itself fails. It exits with `1`, or with `130` after an interruption. It does not check that the installed agent command files still exist.

**What to do.** Resolve the cause in the table, then run `rdd agent claude-code` again in the project folder.

### Claude Code ended with an error {#agent-ended}

**What you see.** After the session ends, for example:

```output
rdd: error: Claude Code exited with status 1
```

The message can also be `Claude Code was ended by signal <SIG>`, with the signal's name, or `Claude Code ended after an interruption (SIGINT)`.

**Cause.** Claude Code ended with a status other than `0`, or was ended by a signal. The Toolkit reports how it ended and reads nothing that it printed. The command exits with `1`, or with `130` after an interruption.

**What to do.** Read what Claude Code printed in the terminal before it ended. What it prints, and its own errors, belong to Claude Code.

### Claude Code is available but asks you to log in {#login}

**What you see.** `rdd agents` shows `available`, but Claude Code asks you to log in when it starts.

**Cause.** `available` says only that `claude --version` answered with a version. The Toolkit never checks whether you are logged in or whether Claude Code accepts a prompt, and manages no credentials.

**What to do.** Log in with Claude Code's own procedure. The Toolkit uses your existing installation and login.

## Claude Code does not load the project's instructions {#instructions}

### The agent does not seem to follow the methodology {#instructions-not-loaded}

**What you see.** In a project with the Claude Code integration, the agent does not seem to know the project's rules, for example the constitution in `AGENTS.md`, or Claude Code's `/memory` command does not list `AGENTS.md`. Where loading works, `/memory` lists it as imported.

**Cause.** Not known. It is a known limitation:

- **What was observed.** With identical project files, `AGENTS.md` was loaded in a project under the home folder, but in one temporary folder neither `AGENTS.md` nor the project's `CLAUDE.md` reached the model, whether Claude Code was started by `rdd agent` or directly. The folder's location and its trust history are both possible causes.
- **Not checked.** With the current `CLAUDE.md`, which imports the four governing documents, loading has not been checked. The Toolkit makes no claim that Claude Code loads the installed files in every folder, version or computer.

**What to do.** No resolution has been established. What you can check:

1. Check that `CLAUDE.md` holds its four imports and that Claude Code lists the documents as loaded, as described in [When instructions do not load](/docs/guides/ai-agents/#instructions). `rdd validate` reports no finding for an edited `CLAUDE.md`, because it is a template.
2. If the project was adopted with your own `CLAUDE.md`, the Toolkit did not install its file: whether Claude Code loads the governing documents is then yours to arrange.
3. Check the two settings of Claude Code that also affect what it loads: a `CLAUDE.md` in the `.claude/` folder of your home folder, loaded in every project, and personal skills with the same names as the agent commands, which take precedence over the project's. See [Known limitations](/docs/reference/agent-integrations/#limitations).

Where the project's folder is a temporary folder, note that this is the situation in which loading failed in the Toolkit's check.

## Studio will not start {#studio-start}

RDD Studio is **Available with limitations**: it is verified on macOS, and on Linux it is supported as **Beta**. See [Platforms and limitations](/docs/reference/platforms/#studio). Unless an entry says otherwise, a refusal below exits with `1`.

### Studio is already running {#studio-running}

**What you see.** For example:

```output
rdd: error: Studio is already running for this project at http://127.0.0.1:52341/ (process 4242)
```

While the first Studio is still starting, the message is `Studio is already starting for this project (process <pid>)`, with its process number. When its record cannot be read, the message is `Studio is already running or starting for this project`.

**Cause.** Only one Studio can serve a project at a time. The first one is not disturbed.

**What to do.** Use the Studio that is running: its address, without a key, keeps working in the browser in which it was opened. To restart it instead, press Ctrl+C in the terminal where it runs, then start it again. See [One Studio per project](/docs/studio/#one-instance).

### The port is not available {#studio-port}

**What you see.** For example, after `rdd studio --port 8080`:

```output
rdd: error: port 8080 is not available; omit --port to let the system choose a port, or choose another one
```

**Cause.** With `--port`, Studio uses exactly that port or fails; it never falls back to another one. The port cannot be used, for example because another program holds it.

**What to do.** In the project folder, start Studio without `--port`, so that the operating system chooses a free port:

```terminal
rdd studio
```

### Studio refuses to start on this operating system {#studio-platform}

**What you see.**

```output
rdd: error: Studio cannot ensure that it is the only instance for this project: exclusive access is supported only on macOS and Linux
```

**Cause.** Studio runs on macOS and Linux only. On any other operating system, it refuses to start.

**What to do.** Run Studio on a Mac or on Linux.

### Studio needs `flock` on Linux {#studio-flock}

**What you see.**

```output
rdd: error: Studio cannot ensure that it is the only instance for this project: exclusive access needs /usr/bin/flock (util-linux), which was not found
```

**Cause.** On Linux, Studio keeps the project's lock with the system's `flock` program. Without it Studio refuses to start, before it touches any file of the project, rather than run without the guarantee that only one instance serves the project.

**What to do.** Install the package that provides `/usr/bin/flock` (`util-linux`, which Debian and Ubuntu install by default), and start Studio again.

### The lock file cannot be used {#studio-lock}

**What you see.** For example:

```output
rdd: error: Studio cannot ensure that it is the only instance for this project: ".rdd/studio.lock" cannot be used (it is a symbolic link)
```

The reason in parentheses can also be `it has more than one hard link`, `it belongs to another user`, `it kept changing while it was being opened`, the kind of entry, such as `it is a directory`, or a system error code. When the file holds content that Studio did not write, the message ends `".rdd/studio.lock" contains data Studio did not write; remove it once no Studio is running for this project`. When the `.rdd` folder itself is the problem, it names `".rdd" cannot be used` instead. On Linux, the message can also end `exclusive access could not be established (the lock program did not answer)`: `flock` was found but did not take or refuse the lock.

**Cause.** Studio keeps `.rdd/studio.lock` to make sure that only one Studio serves the project. It refuses an entry at that path that it cannot use safely, and never follows, opens or overwrites it. It also refuses when, in three attempts in a row, the entry was replaced or removed while Studio was opening it. A lock file left by a Studio that ended without cleaning up is not a problem: the next start rewrites it.

**What to do.** Make sure that no `rdd studio` is running for the project, then move or remove the entry the message names, if it names one, and start Studio again.

### Other start failures {#studio-other}

**What you see.** One of:

| Message | Cause and what to do |
|---|---|
| `the working directory is not an initialized RDD project. Run "rdd init" to start a new project, or "rdd adopt" to attach an existing one.` | See [Not an initialized project](#not-initialized) |
| `existing project manifest ".rdd/manifest.json" is invalid: <reason>; nothing was changed` | See [The project manifest is invalid](#manifest-invalid) |
| `Studio cannot start: its page is missing from this installation (<reason>)` | The installation of RDD Toolkit you are using is incomplete, and Studio cannot start from it. See [Installation](/docs/getting-started/installation/) |
| `no port could be obtained (<code>)` | Studio could not obtain a port from the operating system. Start Studio again |
| `Studio was not started: the run was interrupted (SIGINT)` | You interrupted Studio before it was serving. Nothing remains; start it again. The command exits with `130` |
| `Studio stopped because of an unexpected server failure (<code>)` | Studio was running and stopped because of an internal failure. Start it again |

**Cause.** As in the table.

**What to do.** As in the table.

### No browser opens {#studio-no-browser}

**What you see.** For example, Studio keeps running and prints:

```output
The browser could not be opened (the opener exited with status 1).
Open this address in your browser to start (it works once): http://127.0.0.1:52341/launch?key=Xq3v8Lr0bN2mKp7Tz5Wc1Yd9Hs4Ga6Ej0Uf2Oi8Rl1w
```

The reason, the port and the key differ.

**Cause.** Studio could not open your default browser, for example because no graphical session is available. This is not an error: Studio keeps serving.

**What to do.** Open the printed launch address in the browser you want to use. It works once, in one browser.

### The launcher does not open Studio {#studio-launcher}

A [launcher](/docs/studio/#launcher) that cannot do its work says why: in a dialog on macOS, and on Linux in a notification or dialog where the desktop provides one, otherwise in `~/.local/state/rdd-toolkit/launcher.log` (or under `XDG_STATE_HOME`).

**On Linux, one case says nothing.** If Node.js or RDD Toolkit is no longer where the launcher expects it, Studio does not open, and the launcher gives no message and writes no log line. This is an accepted limitation. Run `rdd studio` in the project; Studio shows that the launcher needs attention.

| The message says | What to do |
|---|---|
| The Node.js this launcher uses is not there any more, or RDD Toolkit is not where this launcher expects it (macOS only) | Run `rdd studio` in the project; Studio shows that the launcher needs attention |
| This launcher was made for another version of RDD Toolkit, or for another Node.js | The same; the launcher does not start another major version of Node.js on its own |
| The project is not where this launcher expects it | The folder was moved, renamed or deleted. Run `rdd studio` at its new place and make a launcher there. The old one does nothing |
| What this launcher needs to open its project is gone or cannot be read | Run `rdd studio` in the project |
| The project's folder cannot be read | Check that the folder is there and that you may open it |
| The folder is not an RDD project any more | Run `rdd validate` in it |
| Studio could not start, or did not become ready | Run `rdd studio` in the project for the full message |
| A Studio already holds the project but does not answer | A Studio started with another temporary directory (`TMPDIR`) than your desktop's answers this way although it works: keep using its page, or stop it and open the launcher again. Otherwise end the process whose number the message gives, then open the launcher again. The launcher never ends it |
| The browser could not be opened | Run `rdd studio` in the project and use the address it prints |
| There is no graphical session | Open the launcher from your desktop |
| Studio is running but cannot be entered from here | Use the page it was opened with, or stop it and open the launcher again |

**The launcher object, or its key in the Workbench, says Needs attention.** Press it to read the reason:

| Reason | Meaning and what to do |
|---|---|
| missing | It was deleted or moved. Studio does not search for it. Create it again, or forget it |
| altered | It was changed after Studio made it. Studio leaves it where it is. Create one under another name, or forget this one |
| outdated | The Node.js or the Toolkit it starts moved. **Repair** rewrites it with the same name and icon. A record in a format this Toolkit does not know reads the same way, but it tells neither name nor icon, so it offers **Create again** in place of **Repair**; the old item keeps its name, so choose another |
| unfinished | A creation was interrupted. Create it again, or forget the leftover |
| unreadable | The launcher or its record cannot be read. Create it again, or forget the record |

**Create again failed.** The launcher's record and icon stay as they were, and the object keeps saying Needs attention. Correct the reason given and choose **Create again** once more. A changed launcher that Studio left in its folder keeps its name: choose another one or delete it yourself.

**Agents or programs are not found in a launcher-started Studio.** The launcher uses the search path recorded when it was made, and Studio does not notice later changes to it, so it does not say Needs attention. This is an accepted limitation. Choose **Remove…**, then make the launcher again from a Studio started in your terminal.

**An image is not accepted as an icon.** The creation window says why: it is not a PNG, is incomplete (cut short, damaged or with data after its end), is animated, is larger than 5 MiB, is not square, or is smaller than 256 or larger than 4,096 pixels a side. Nothing is stored. Save it as a still, square PNG within those sizes and choose it again.

## Studio terminals unavailable {#studio-terminals}

RDD Studio is **Available with limitations**, and its terminals are verified on Apple silicon and, for Linux (Beta), on Debian 12 and Ubuntu 24.04. See [Platforms and limitations](/docs/reference/platforms/#studio).

### Terminals are unavailable {#terminals-unavailable}

**What you see.** Under the button that opens a terminal, for example:

```text
Terminals are unavailable here: this computer is not supported (terminals need macOS on Apple silicon, or Linux on x64 or arm64).
```

The reason after `unavailable here:` is one of these:

| Reason | Cause |
|---|---|
| `this computer is not supported (terminals need macOS on Apple silicon, or Linux on x64 or arm64)` | The computer is not a Mac with Apple silicon or a Linux computer with an x64 or arm64 processor |
| `the terminal component is missing` | The native component that runs terminals is not in the installation |
| `the terminal component is not permitted to run` | The system did not allow the native component to run |
| `the terminal component could not be loaded` | The native component could not be loaded |
| `the reason is unknown` | Studio received no reason it recognizes |

**Cause.** Studio starts and serves without terminals when it cannot run them. Commands to the agent are then unavailable too, because each one runs in a terminal.

**What to do.** Use a Mac with Apple silicon, or a Linux computer on which the terminal component is installed, for terminals and commands. Everything else in Studio works without them. On Linux a terminal's programs are listed with `ps` (package `procps`): without it Studio cannot confirm that a terminal's programs ended, so a terminal you close can stay open, without a message. For the other reasons, the Toolkit documents no remedy. Outside Studio, you can start the agent in a terminal of your own with [`rdd agent`](/docs/reference/cli/#agent).

### A terminal cannot be opened {#terminal-not-started}

**What you see.** Pressing the button opens no terminal. In the Workbench, the reason stands under the button for a few seconds. In the World, the page shows a line under the button only for the last row of this table; for the others it shows no message, and the table lists the reasons Studio's server gives, so that you can recognize the cause. The reasons are:

| Reason (not shown in the World, except the last row) | Cause |
|---|---|
| `The terminal could not be started: no usable shell was found.` | Neither your account's login shell nor a standard shell could be used |
| `The terminal could not be started: permission was denied.` | The system refused to start the shell |
| `The terminal could not be started: the computer has run out of a resource.` | A system limit, such as the number of processes, was reached |
| `The terminal could not be started: the project folder is no longer available.` | The project's folder was moved, renamed or deleted after Studio started |
| `The terminal could not be started: the terminal's size was not valid.` | The page asked for a terminal size outside the accepted range, 2 to 500 columns and 1 to 200 rows |
| `The terminal could not be started: the reason is unknown.` | Studio received no reason it recognizes |
| `No more terminals can be opened: the limit is reached. Close one first.` | 16 terminals are already open |
| `Studio is stopping: no terminal can be opened.` | Studio is shutting down |
| `Terminals are unavailable here:` followed by a reason | See [Terminals are unavailable](#terminals-unavailable) |

**Cause.** As in the table. Nothing was started.

**What to do.** For the limit, close a terminal you no longer need. For a moved project folder, stop Studio and start it again in the project folder. For an unusable shell, a permission or a resource limit, resolve it on your system, then press the button again. For a size that was not valid or an unknown reason, the Toolkit documents no remedy.

**In the World, input that is refused shows no message either.** A paste larger than 4 MiB is not sent, and input to a terminal whose program has ended goes nowhere. Paste a smaller text, or open a new terminal.

### A command to the agent is not sent {#commands-unavailable}

**What you see.** The Send of the letter, or of the Workbench's composer, does nothing and says why, or, after Send, it says `Nothing was started:` followed by the reason. For example:

```text
Nothing was started: terminals are unavailable here.
```

Other reasons include that the project records no agent integration, that an agent command is not installed in the project, such as `/rdd-plan is not installed in this project`, and that Claude Code is not available.

**Cause.** A command is sent only when terminals are available, the project records an agent integration, the agent command's file is installed (under `.claude/skills/` for Claude Code, `.agents/skills/` for OpenAI Codex), and that agent is available on your search path.

**What to do.** Resolve the reason given: see [Terminals are unavailable](#terminals-unavailable) and [Claude Code is not found](#claude-not-found). If the project's manifest records no integration, add one with `rdd init --agent`; see [Choosing integrations](/docs/reference/agent-integrations/#choosing). Sending commands is described in [Sending a command to the agent](/docs/studio/terminals/#commands).

## An image was not attached {#studio-images}

Dropping an image on a terminal is **Available with limitations**; see [Platforms and limitations](/docs/reference/platforms/#studio). When an image dropped on a terminal cannot be attached, one notice along the top edge of that terminal says so. Nothing is pasted into the terminal, and no copy of that image is kept. The notice stays until you type in that terminal, press the small cross on the notice, or drop again. A drop that worked shows no message: the agent's own placeholder, such as `[Image #1]`, is the answer. See [Giving an agent an image](/docs/studio/terminals/#images).

**What you see.** A line beginning with `Not attached:`, for example:

```text
Not attached: this terminal's program is not accepting pasted input right now.
```

If several files of one drop failed, one line counts them and names each cause once, for example `Not attached: 2 of 3 files. 2 are not PNG, JPEG, GIF or WebP.`

| Sentence after `Not attached:` | Cause | What to do |
|---|---|---|
| only PNG, JPEG, GIF and WebP images can be attached | The file's first bytes are not those of one of these formats, whatever its name says (SVG, HEIC, BMP, TIFF, PDF and an empty file are refused). | Convert the image to PNG or JPEG. |
| the image is larger than 10 MiB | One image is limited to 10 MiB. | Use a smaller image. |
| this terminal already holds 20 images, its limit | A terminal holds at most 20 images while its program runs. | Start the work in a new terminal. |
| this terminal's images would pass 100 MiB, its limit | A terminal holds at most 100 MiB of images while its program runs. | Start the work in a new terminal. |
| all of Studio's images would pass 200 MiB, its limit | One Studio holds at most 200 MiB of images in all. | End a terminal whose images you no longer need; its copies are removed when its program ends. |
| this terminal's program is not accepting pasted input right now | The program has not asked the terminal to bracket a paste, for example because it is a shell that does not ask for it (such as the `/bin/bash` or `/bin/sh` of macOS), it is still starting, or it has stopped. Studio pastes nothing then. | Wait for the agent's prompt, then drop the image again. |
| Studio could not store the image | The private folder in the temporary directory could not be made or written, for example because the disk is full or the directory is read-only, or because the path of the temporary directory holds characters other than letters, digits, dot, underscore, slash and hyphen (a `TMPDIR` with a space, for example). Studio and its terminals still work. | Free space or fix the permissions of the system's temporary directory, or start Studio with `TMPDIR` set to a plain path, then drop again; restarting Studio makes the folder again. |
| this terminal has ended | The program in that terminal has ended. | Start the command again in a new terminal. |
| the connection to Studio was lost | The page lost its connection to Studio during the drop. | Wait until the page is connected again, then drop the image again. |
| this browser window cannot use terminals. Stop Studio and run rdd studio again. | The window does not hold the second key that terminals need; see [Terminals and documents cannot be used in this window](#studio-restart). | Stop Studio and start it again. |
| Studio is receiving other images right now. Try again in a moment. | Studio is already receiving as many images as it takes at once. | Drop the image again in a moment. |
| the image could not be read completely | The browser could not read the whole file, for example because it was moved or deleted while it was sent. | Drop the file again. |

A terminal that takes no images shows no ring and no notice, and the browser does not open the dropped file either. An image can be attached in a terminal you opened yourself and in one that a Studio command started with Claude Code or Codex, while its program runs.

**The agent did not turn the location into an image.** Studio only pastes the location; the agent turns it into its own placeholder. If the agent shows a dialog, such as an update notice or a question, the paste may go to the dialog instead; drop the image again at the agent's prompt. If you drop several images at once and the agent numbers them in another order than you expected, see the second limit under [Giving an agent an image](/docs/studio/terminals/#images).

## Studio cannot be opened in another browser {#studio-browser}

RDD Studio is **Available with limitations**; see [Platforms and limitations](/docs/reference/platforms/#studio).

### The request was refused {#studio-refused}

**What you see.** In a browser, instead of Studio's page:

```text
This request was refused. Open the address printed by "rdd studio" in the project.
```

**Cause.** Studio refuses a request that carries neither its session nor its unused launch key. The session belongs to the browser that used the launch address, and a launch address works once. Opening the plain address in another browser or browser profile, or opening a launch address a second time, is refused.

**What to do.** To use Studio in another browser:

1. In the terminal where Studio runs, press Ctrl+C to stop it.
2. In the project folder, run:

   ```terminal
   rdd studio --no-open
   ```

3. Open the printed launch address in the browser you want to use.

See [Starting Studio](/docs/studio/#start).

### Terminals and documents cannot be used in this window {#studio-restart}

**What you see.** In Studio's page:

```text
Terminals and documents can't be used in this browser window. Stop Studio and run `rdd studio` again to use them here.
```

A document window says instead:

```text
Documents can't be used in this browser window. Stop Studio and run `rdd studio` again to use them here. Your unsaved text stays on this page.
```

**Cause.** Terminals, documents, commands, search and Working Tree Review need a second key that the page receives only once, when the launch address is opened. This window does not hold it, for example because the browser's site data was cleared, because the window belongs to another browser profile, or because the page was reloaded before it received the key.

**What to do.** Copy any unsaved text you want to keep. Then stop Studio with Ctrl+C in its terminal and start it again with `rdd studio` in the project folder.

### The page says that Studio has stopped {#studio-stopped}

**What you see.** In Studio's page, one of:

```text
Studio has stopped. Run `rdd studio` in the project to start it again.
Disconnected. Studio may have stopped. Run `rdd studio` in the project to start it again.
```

**Cause.** The first appears when Studio stopped, for example with Ctrl+C or with [Stop Studio](/docs/studio/#stop-button) in a page. The second appears when the page lost its connection and five attempts to reconnect failed. The page keeps showing the last state it received and says that it may be out of date.

**What to do.** In the project folder, start Studio again with `rdd studio`, and use the page it opens.
