# Changelog

What changed for users in each version of RDD Toolkit, newest first. "Unreleased" lists changes that are finished but not published yet. The Toolkit and the RDD methodology have separate version numbers.

## Unreleased

### Fixed

- Studio: Escape now closes the launcher window wherever you last clicked in it.
- Studio: a folder path with long names no longer covers the "Agent sessions" and "Open terminal" clouds, except in narrow windows.
- Studio: in a project without versions, the Project README scroll is now fully visible when Studio opens.
- Studio: a project with versions now always opens with the same view, focused on your versions.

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
