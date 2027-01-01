# Changelog

What changed for users in each version of RDD Toolkit, newest first. "Unreleased" lists changes that are finished but not published yet. The Toolkit and the RDD methodology have separate version numbers.

## Unreleased

### New

- Studio has a second view, the Workbench: your project's knowledge as a tree, documents beside it and terminals below, in windows that fill the page as in a code editor. "Workbench view" at the top right changes to it and "World view" changes back. Your open work stays as it is, and Studio remembers the view you chose.

## 3.1.1 (2026-12-27)

This version bundles RDD methodology 3.1.1.

### After updating

- An existing project keeps its current rules until you run `rdd update` there and confirm the changes it shows.

### New

- Studio: a soft color and a word show whether something runs in a terminal ("Working"), waits for you ("Your turn") or has finished ("Done"). A command is recognized after 3 seconds; Claude Code says its state itself.

### Changed

- When an agent works on a Superstory in separate sessions, it now archives the finished ones, with your permission. It never deletes a session or archives one it did not start.
- An interrupted migration (`/rdd-migrate`) stays in the version where it was started, and you can finish it there even after that version was released.
- Preparing an existing project: if one of its governing documents is unchanged, nothing is moved, even if you customized the other one. The agent first tells you which documents stay your own.
- Renaming a version also updates routes to its Sandbox prototypes.
- Studio: a Superstory's parts list is much narrower. A sign alone shows each part's status, the count is short, such as "2/3", and a long Superstory name is shortened. The list of entries still says every status in words.
- Studio: a terminal's header no longer says "Running" and has no dot; a word appears only when there is something to say.
- Studio: "Report a defect" now stands inside each version in development instead of beside New Version, and its command names that version. The command of a New Story names its version too.

### Fixed

- Agent commands no longer treat an empty `.gitkeep` as content. They add it to folders they leave empty and remove it when the first document arrives.
- An Issue you defer to another version keeps its number there, and its entry in the old version stays as it was.
- `rdd init` no longer adds `.gitkeep` to a folder that holds only a hidden file of yours.
- Studio: Escape now closes the launcher, Agent sessions and Working Tree Review windows wherever you last clicked in them. In the question before you discard changes, it only cancels the question.
- Studio: a folder path with long names no longer covers the "Agent sessions" and "Open terminal" clouds or the search kite, except in narrow windows.
- Studio: in a project without versions, the Project README scroll is now fully visible when Studio opens.
- Studio: a project with versions now always opens with the same view, focused on your versions.
- Studio: in a minimized terminal, the header's buttons no longer touch the screen.

## 3.1.0 (2026-12-24)

This version bundles RDD methodology 3.1.0.

### After updating

- An existing project keeps its current rules until you run `rdd update` there and confirm the changes it shows. Superstories, the shorter rules and the rule on computer load all arrive with that update.

### New

- Superstories: split a large goal into several Stories, work on them one at a time, and see what is done and what comes next. The new commands are `/rdd-superstory` and `/rdd-sync-superstory`.
- `rdd validate` also checks the records of a Superstory.
- Studio shows every Superstory as its own building with a flag, for example "2/4", so you see at once how much is finished. A paused Story carries a "PAUSED" banner.
- You can start both Superstory commands and a Superstory's next Story right in Studio.
- Studio: choose the theme yourself with "Lights up", "Go dark" or "Follow the sun". Your choice applies to all projects on this computer.
- Step-by-step instructions for [bringing an existing project into RDD](https://rddtoolkit.com/docs/getting-started/migration/) with `/rdd-migrate`.
- A new rule tells AI agents to leave part of your computer free when they run tests, unless you allow more.
- When you create a Superstory, an agent that can work in separate sessions now offers to prepare its Stories in parallel.

### Changed

- AI agents start with much shorter rules. The detailed steps are now in the commands. In a project without commands, run `rdd init --agent claude-code` or `rdd init --agent codex` to add them. If you use your own version of a command, compare it with the new one.

### Fixed

- Studio: Escape now closes the actions board even when it is pressed at the moment the board appears.
- Studio: when Studio is dark, the cursor, the selected text and the search panel are now readable while you edit a document's source.

## 3.0.0 (2026-12-22)

The first public release. It bundles RDD methodology 3.0.0.

### New

- **RDD CLI:** initialize, adopt, validate and update RDD projects, and start an AI agent.
- **RDD Studio:** a local browser app to explore project knowledge, edit documents, use terminals, send agent commands and review uncommitted changes. Available with limitations.
- **Agent integrations:** Claude Code, and OpenAI Codex with limitations.
- **Platforms:** macOS on Apple silicon, and Linux as Beta.

[Platforms and limitations](https://rddtoolkit.com/docs/reference/platforms/) states what was verified and the known limitations.
