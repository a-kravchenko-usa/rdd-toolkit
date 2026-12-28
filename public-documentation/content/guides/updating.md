This guide moves a project from an earlier methodology version to the one bundled with your installed RDD Toolkit, with `rdd update`: first you review a plan, then you confirm exactly that plan. The command's options, plan actions and exit codes are listed on [CLI commands](/docs/reference/cli/#update).

## What an update changes {#what}

An update replaces or creates the project's methodology files so that they match the bundled methodology version:

- the governing documents, `DEVELOPMENT_METHODOLOGY.md` and `TEST_METHODOLOGY.md`;
- the templates `AGENTS.md` and `PRODUCT_METHODOLOGY.md`, unless you have customized them;
- the files of each agent integration the project's manifest records: for Claude Code, the agent commands under `.claude/skills/` and `CLAUDE.md`, unless you have customized it;
- the project manifest, `.rdd/manifest.json`, last.

It changes nothing else. Your Stories, registries and everything else in `knowledge/` are not migrated, read or changed, and no file is deleted. It never touches `.git`.

- **Only on your confirmation.** Only a confirmed `rdd update` moves a project to another methodology version. Installing or upgrading the Toolkit changes no file in the project. The one other way a Toolkit feature can change methodology files, Discard Changes in RDD Studio, is described in [Changing the rules](/docs/concepts/governing-documents/#changes).
- **Forward only.** An update moves the whole set directly from the version the manifest records, whichever earlier one it is, to the one bundled version. You cannot choose another target. A project already on that version is reported as up to date; a project on a later version is refused.
- **What was verified.** Updating to the bundled methodology 3.1.1 is checked by the Toolkit's own automated tests, with captured projects of methodology 2.0.0 and 2.1.0. Updating to 3.1.0 was also tried on practice projects of 3.0.0. How far real agents were tested with it is on [Platforms and limitations](/docs/reference/platforms/#methodology-version).
- **What is not available.** A project that was not initialized or adopted by the Toolkit has no manifest and cannot be updated. Adopting a project in which neither governing document is identical to the bundled one is **Not available**; see [Bring an existing project](/docs/getting-started/existing-project/#situations).

## Before you update {#before}

1. Commit your work, or copy the project folder. An update keeps no backup of the files it replaces, and there is no command that returns a project to an earlier methodology version.
2. Make sure that no other `rdd update` is running for the project, in any terminal or on any computer that can reach the folder.
3. In the project folder, run:

   ```terminal
   rdd validate
   ```

   A `resource-modified` warning names a governing document or agent command that you changed. If the new methodology also changes that file, the update will be refused until you deal with it; see [Files you modified](#modified). While the project is on an earlier version, two `version-not-bundled` lines under `Not verified:` are expected: the Toolkit has no earlier version to compare the files with.

## Review the plan {#plan}

1. In the project folder, run:

   ```terminal
   rdd update
   ```

2. Read the report. It changes nothing.

The report names the project and both methodology versions, then gives one row per file with its kind, its action and the reason. Typical output for a project on methodology 2.1.0 with the Claude Code integration, shortened:

```output
Project root: /Users/you/projects/example
Methodology: project 2.1.0, bundled 3.1.1
Plan:
  .claude/skills/rdd-fix/SKILL.md                    skill (claude-code)                   replace  unmodified since it was recorded; the bundled file differs; permission bits 0644 are kept
  …
  .claude/skills/rdd-rename-version/                 directory                             create   needed for .claude/skills/rdd-rename-version/SKILL.md
  .claude/skills/rdd-rename-version/SKILL.md         skill (claude-code)                   create   nothing exists at this path
  …
  AGENTS.md                                          template                              replace  unmodified since it was recorded; the bundled file differs; permission bits 0644 are kept
  CLAUDE.md                                          template (claude-code, adapter file)  current  already equal to the bundled file
  DEVELOPMENT_METHODOLOGY.md                         governing                             replace  unmodified since it was recorded; the bundled file differs; permission bits 0644 are kept
  PRODUCT_METHODOLOGY.md                             template                              current  already equal to the bundled file
  TEST_METHODOLOGY.md                                governing                             replace  unmodified since it was recorded; the bundled file differs; permission bits 0644 are kept
Counts: 15 replace, 3 create, 3 current, 0 keep, 0 leave, 0 retire, 0 conflict, 3 directories to create
A replaced file becomes a new file with the same POSIX permission bits. Its owner becomes the user running the update, and ACLs, extended attributes and other hard links of the old file are not carried over, so who can actually access it may differ.
…
Plan identifier: 5777c0c26499b67c7a6a0eec70982bef94e3e8de32d881eb7f5ae0a9362bb12f
To apply exactly this plan, run: rdd update --confirm 5777c0c26499b67c7a6a0eec70982bef94e3e8de32d881eb7f5ae0a9362bb12f
Report only: nothing was changed.
```

What each action means is listed in [`rdd update`](/docs/reference/cli/#update). Check in particular which files are replaced, and whether any file is `leave` or `conflict`.

- **Already up to date.** If the project is already on the bundled version, the report says `Already up to date with methodology 3.1.1. Nothing was changed.` and there is nothing to apply.
- **Conflicts.** If any row is `conflict`, the whole plan is refused, the command exits with `1` and no plan identifier is printed. See [Files you modified](#modified).

## Apply the plan {#apply}

1. Find the plan identifier on the report's `Plan identifier:` line: 64 lowercase hexadecimal characters.
2. In the project folder, run the following, replacing `<plan-id>` with that identifier. The report's last lines also print the complete command, which you can copy instead:

   ```template
   rdd update --confirm <plan-id>
   ```

3. Read the output. It lists what was changed and ends with a summary line. For the plan above:

   ```output
   Updated: methodology 2.1.0 to 3.1.1: 15 replaced, 3 created, 3 current, 0 kept, 0 not managed.
   ```

The confirmed run plans again and applies the plan only if it is identical to the one you reviewed. If a relevant file changed in between, for example because you edited a template, it changes nothing and prints:

```output
rdd: error: the current update plan differs from the reviewed plan; run "rdd update" to review it again
Nothing was changed.
```

If the change made a file a conflict, the conflict refusal described in [Files you modified](#modified) is printed instead.

Then run `rdd update` again, review the new plan and confirm its identifier. If you reviewed the plan with `--cwd`, the printed command includes the same folder.

## Files you modified {#modified}

What happens to a file you changed depends on who owns it:

- **Templates are yours.** `AGENTS.md`, `PRODUCT_METHODOLOGY.md` and `CLAUDE.md` are never overwritten once you have customized them, and are never a conflict. If the new methodology changes a template you customized, the file is `leave`: it stays as it is and is no longer managed by the Toolkit afterwards. If the methodology did not change it, the file is `keep`: left as it is, with its earlier record. When a customized `AGENTS.md` is `leave`, bring its rules up to date yourself; see [After the update](#after).
- **Governing documents and agent commands belong to the methodology.** If you changed one and the new methodology also changes it, the file is a `conflict`, and the whole update is refused. If the methodology did not change it, it is `keep`, and `rdd validate` goes on warning about it.

For example, with a changed `DEVELOPMENT_METHODOLOGY.md`, the refusal ends:

```output
rdd: error: update refused because of 1 conflict(s)
  DEVELOPMENT_METHODOLOGY.md: modified: differs from its record and from the bundled file
Nothing was changed.
```

To resolve a conflict:

1. Move your changed file out of the project folder, keeping it for reference.
2. In the project folder, run `rdd update` again. The file is now planned as `create`.
3. Apply the new plan, as in [Apply the plan](#apply).
4. Move any rule of your own that you still need into a template, where it is yours to keep: `AGENTS.md` or `PRODUCT_METHODOLOGY.md`. See [Add your own rules](/docs/guides/product-methodology/).

The Toolkit replaces whole files or leaves them; it never merges your changes into a new version.

## After the update {#after}

1. In the project folder, run:

   ```terminal
   rdd validate
   ```

   The output should include `No errors found.` In a project that comes from a version before 2.2.0, `rdd validate` now also checks the form of some records and may show [record-format warnings](/docs/reference/records/#warnings). They are informational.
2. Read the governing documents and agent commands that were replaced, to learn what changed in the methodology. The plan's `replace` rows name them.
3. If you customized `AGENTS.md`, bring its rules up to date yourself, as described below.
4. Commit the updated files, if the project is under version control. Whether and when to commit is your decision.

**A customized `AGENTS.md` keeps its old text.** The update leaves the file as it is, so some of its rules can contradict the updated governing documents until you change them. For an update to methodology 3.1.0 or 3.1.1, compare these passages with the updated documents:

| Section of `AGENTS.md` | What to bring up to date | When |
|---|---|---|
| 3, Knowledge Architecture | Where a Story lives: a Story can also be a part of a [Superstory](/docs/guides/parallel-work/#superstories), one level deeper | Always |
| 7, Quality & Product Governance | The sentences that say which tests run when. Since methodology 3.0.0 they name Onion Testing, Full Tests, Release Tests and the Commit Gate; see [Test and verify](/docs/guides/testing/#parent-slice) | When the project comes from a version before 3.0.0 |
| 9, Decision & Escalation Protocol | What settles a Release Blocker: the Product Owner accepts appropriate verification evidence, and release or delivery is not a condition; see [Release Blockers](/docs/concepts/issues-and-blockers/#release-blockers) | When the project comes from a version before 2.4.0 |

In a project that comes from a version before 2.3.0, sections 3 and 5 also lack the mention of `/rdd-rename-version`. To see the current text of the whole template, initialize a separate, empty folder with `rdd init` and open its `AGENTS.md`. The complete testing rules are in `TEST_METHODOLOGY.md`. A change to the text of `AGENTS.md` is a change to your project's constitution and needs the Product Owner's approval.

**A Story in progress continues under the new rules.** If a Story is already in Implement when its project is updated, [Full Tests](/docs/guides/testing/#full-tests) runs when its last parent slice completes.

A replaced file keeps its permission bits, but its owner becomes the user who ran the update, and its ACLs, extended attributes and other hard links are not carried over. The update makes no claim that the agent loads the new files; see [When instructions do not load](/docs/guides/ai-agents/#instructions).

## What methodology 3.1.0 changes {#methodology-3-1}

Methodology 3.1.0 adds [Superstories](/docs/guides/parallel-work/#superstories) and a rule on [computer load](/docs/guides/testing/) during test runs, and it makes the RDD Core much shorter. An agent that loads the four governing documents starts with fewer rules. An existing project gets all of this only through a confirmed `rdd update`.

- **The Core describes, the commands hold the details.** For each agent command, the Core says what it is for, when it is used and its main boundaries. The detailed steps, and nearly all migration rules, are only in the commands.
- **A request in plain words follows the same rules.** Before the agent does work that belongs to a command, it is to read that command, even when you do not name it, and to read it again after a session was resumed or its context was shortened.
- **A project without the agent commands** keeps working under the Core. When the detailed steps of a command are needed and missing, the agent is to stop, name the command and change nothing. Add the commands with `rdd init --agent claude-code` or `rdd init --agent codex`; if the command reports an earlier methodology, run `rdd update` first. A `CLAUDE.md` of your own has to be moved first; see [Choosing integrations](/docs/reference/agent-integrations/#choosing).
- **Your own version of a command.** In an adopted project, a command that differs from the Toolkit's is not managed: the update leaves it as it is and lists it under `Not managed after the update`. The rules that moved out of the Core are then missing in your version. Compare it with the distributed one, for example in a separate, empty folder initialized with `rdd init --agent claude-code`.
- **Differences between the Core and the commands were settled.** Where the two said different things before, they now say the same. The pages of the stages name what changes for you.

These rules were tried in short sessions with Claude Code on small sample projects: six kinds before the last small changes to the text, and three sessions on the final text. In two of the earlier ones the agent first missed a rule and followed it after a correction of the text. No real OpenAI Codex has run with them.

## What methodology 3.1.1 changes {#methodology-3-1-1}

Methodology 3.1.1 corrects rules of 3.1.0. The layout of a project, the record formats and `AGENTS.md` stay the same.

- **Migration:** Story 000 always stays in the version where it was started, and an interrupted migration can be finished there, also after the version was released. See [Continue after a break](/docs/getting-started/migration/#resume).
- **Preparing an existing project:** a project with one unchanged governing document is adopted and nothing of it is moved, even if you customized the other one. The checks before a move and the move itself may be separate commands if nothing happens between them.
- **Empty folders:** an empty `.gitkeep` is not content. Commands add it to a folder they leave empty and remove it when the first Story or document arrives.
- **Deferred Issues** keep their identifier in the other version, and the row in the first version stays as it was.
- **Renaming a version** also updates routes to its Sandbox prototypes and paths written with a list in braces.
- **Superstories:** an agent that prepares parts in separate sessions also archives the finished ones, with your permission. See [Superstories](/docs/guides/parallel-work/#superstories).

No recorded test with a real agent used these changes.

## If an update is interrupted {#interrupted}

If a confirmed update fails or is interrupted before it writes the new manifest, no managed file is left half-written: each file is either entirely its old version or entirely its new one, and the manifest is still the previous one. Nothing is rolled back. After a failure or an interruption that the command handles, the output lists what was changed before it and, when something was changed, says that the methodology files may be a mix of versions until the update is completed. After a crash or a forced termination there may be no output.

1. In the project folder, run `rdd update` again. Files already at the new version are planned as `current`.
2. Review the plan and confirm it, as in [Apply the plan](#apply).

This completes the update with the same result as an uninterrupted one, as long as the Toolkit still bundles the same methodology and nothing else changed the files in between.

A confirmed update uses `.rdd/update.lock` while it runs. After a crash, a forced termination or a failed release of the lock, the file can remain, and every confirmed update is then refused at once:

```output
rdd: error: a confirmed update cannot start because ".rdd/update.lock" exists
It may belong to an update that is running now, or remain from an earlier update or from someone else; the Toolkit cannot tell which.
If you are sure that no "rdd update" is running for this project, remove ".rdd/update.lock" yourself, then run "rdd update" to review what remains.
Nothing was changed.
```

1. Make sure that no `rdd update` is running for the project, in any terminal or on any computer that can reach the folder.
2. Delete `.rdd/update.lock` from the project folder.
3. Delete any entry in `.rdd/` whose name differs from `update.lock` only in letter case.
4. Run `rdd update` and review what remains.
5. Confirm the plan.

The Toolkit never removes a lock it did not create and never guesses from its age whether it is stale. Other refusals and messages are listed in [Troubleshooting](/docs/reference/troubleshooting/#update).

## Next steps {#next}

- [`rdd update`](/docs/reference/cli/#update): options, plan actions and exit codes.
- [The governing documents](/docs/concepts/governing-documents/#ownership): which files are yours and which belong to the methodology.
- [Add your own rules](/docs/guides/product-methodology/): where your own rules belong.
- [Platforms and limitations](/docs/reference/platforms/#methodology-version): the methodology version this Documentation describes.
- [Troubleshooting](/docs/reference/troubleshooting/): refusals and how to resolve them.
