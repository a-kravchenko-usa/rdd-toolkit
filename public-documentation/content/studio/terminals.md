This guide covers the active parts of RDD Studio: opening terminals, sending an agent command to the project's agent, the Story actions, recording a release, and reviewing and discarding uncommitted changes.

RDD Studio is **Available with limitations**; see [Platforms and limitations](/docs/reference/platforms/#studio). Terminals are verified on Apple silicon and on Debian 12 and Ubuntu 24.04 (Linux is supported as **Beta**; see [Platforms and limitations](/docs/reference/platforms/#os)). Only some of the commands and options that Studio sends were tested with a real agent.

Studio has [two views](/docs/studio/#views), the World and the Workbench. The steps on this page name the controls of the World. The Workbench has the same functions in other places: [its terminals](#workbench-terminals), [its commands](#rows), and the notes in the sections on [sessions](#commands) and [uncommitted changes](#working-tree).

## Before you begin {#before}

- **Studio is running** for the project, on a Mac with Apple silicon, or on Linux (see [Platforms and limitations](/docs/reference/platforms/#studio) for what was verified), for terminals. See [Starting Studio](/docs/studio/#start).
- **For commands to the agent:** a computer on which terminals are available, because each command runs in a terminal, a new one unless you type it into a running session; the project records an agent integration, its agent commands are installed (under `.claude/skills/` for Claude Code, `.agents/skills/` for OpenAI Codex), and that agent is installed and logged in; the Toolkit does not check the login. See [Agent integrations](/docs/reference/agent-integrations/).
- **For New Story, Report a defect and recording a release:** a version recorded `In Development`, in a project on methodology 2.2.0 or later. Without readable records, these actions are not offered.
- **For Working Tree Review:** the project is a Git repository, and Git is installed on your computer.

## Terminals {#terminals}

A terminal in Studio is an ordinary terminal: your own login shell, started in the project's root folder, in which you run any command or program, including an agent.

1. Press the dashed cloud with a plus in the sky, named "Open terminal".

   A new terminal grows out of it in a cloud of its own, named "Terminal 1", "Terminal 2" and so on. To give it a name of your own, press the small pencil beside its name, type the name, and press Enter or the tick (Escape or the cross keeps the old name). The name stays while Studio runs, also after you reload the page.

   Where the cloud appears: Studio looks for free space in the middle of the page and uses it when there is some. The first terminal goes just under the dashed cloud, beside any document window that is open, and each next one directly below the one before, in the same column, shorter than usual when the room below is shorter (never smaller than a cloud can be resized to). When there is no such space, for example because a document window has been stretched across the page, or the column is full, the terminal opens where it always did: under the dashed cloud, a step lower and to the right of the one before. Studio never moves, resizes or wraps a window you have placed to make room, and you can still move and resize every cloud and window as you like.

2. Type in the terminal as in any other.

Each terminal cloud has a header with its name, a word for its state when there is one to say, such as "Working" or "Exited · 0" (see [Colors and states](#activity)), and three round keys: **move and resize**, **wrap**, which folds it into a small cloud showing its command or name, its state in a word and a color, and the last three rows of its screen, and **close**. A wrapped cloud goes to the upper-left corner of the page, below the chips at the top left, each next one directly below the one before, when there is free room there; otherwise it stays where it was. Unwrapping it puts the whole cloud back where it stood before you wrapped it, unless you moved the small cloud in the meantime. Move a cloud by its header or body, and resize it from its rim; or use the move and resize key, which opens a small pad that moves the cloud, or changes its width or height, by 24 pixels at a press. With the pad open, the arrow keys move the cloud, Shift with an arrow resizes it, and Escape closes the pad. A wrapped cloud has the same key beside its unwrap mark, and its pad only moves it. Document windows, and the windows of Agent sessions, Working Tree Review and the launcher, have the same key in their title bar. In a terminal, Tab goes to the program; to leave the terminal with the keyboard, press Control+Shift+Escape, which moves the focus to the cloud's close key.

- **Limits.** At most 16 terminals can run at once. Each keeps 1,000 lines of scrollback. A paste of more than 4 MiB is refused whole. In the World, the page shows no message when one of these limits refuses a terminal or a paste. In the Workbench, the reason stands under **Open terminal** for a few seconds.
- **Closing.** Closing a terminal ends its shell and the programs in it. If a program may still be running, Studio asks first. Once it is closed, the terminal's cloud blurs and fades away where it stood, in about half a second. A terminal whose program ended stays readable and says how it ended, until you close it.
- **Reloading the page** ends nothing: terminals belong to the running Studio, and the page reattaches to them with their recent output. Some terminal settings, such as the scroll region and the cursor's visibility and style, are not restored until the program sets them again. This is a known and accepted limitation.
- **In a Studio that a launcher started**, terminals run with the search path recorded when the [launcher](/docs/studio/#launcher) was made; variables exported only in interactive shell startup files are not there.
- **Stopping Studio** ends every terminal, whether you stop it with Ctrl+C or with [**Stop Studio**](/docs/studio/#stop-button) in the page. Stop Studio says first what is running. A program that a command started outside its terminal can keep running.

Terminals have your normal permissions. The Toolkit's own statement of what that means, shown by `rdd studio --help`, reads:

> [!WARNING]
> "Terminals run with your normal user permissions on this computer. Anything you or a program run here can read, change or delete anything your account can. Studio does not sandbox, restrict, monitor or approve what runs in a terminal, and shows no approval of its own for an agent's actions. It shows only whether something is running, waiting for you or finished. Stopping Studio ends its terminals and the programs running in them; programs that detach themselves from a terminal, or that a command starts outside it (for example background servers or applications it opens), can keep running. Images you drop on a terminal are copied to a private temporary folder outside the project, kept until that terminal's program ends, and readable from there by what runs in it."

Studio does not read what a terminal prints, except to draw the last rows of a wrapped cloud, to take the state that a program reports about itself (see [Colors and states](#activity)) and to know whether the program has asked for bracketed paste before an image's location is pasted (see [Giving an agent an image](#images)), and never writes terminal content to a file. On macOS, a terminal's privacy permissions are generally those of the application that started `rdd studio`. On a Mac without Apple silicon, Studio runs, but the cloud says that terminals are unavailable and why; see [Troubleshooting](/docs/reference/troubleshooting/#studio-terminals).

```visual
id: VA-18
kind: screenshot
purpose: Terminal cloud
shows: A terminal cloud in which something runs: the header with the word Working, the name and the wrap and close keys, and the soft yellow ring round the screen
caption: A terminal in Studio.
alt: A terminal window shaped like a cloud, titled Terminal 1, with the word Working, wrap and close keys and a soft yellow ring round its screen.
```

### Terminals in the Workbench {#workbench-terminals}

In the [Workbench](/docs/studio/#workbench), terminals stand in the lower part of the page, beside each other, as many as there is room for. A document or a command that you open takes no room from them.

1. Press **Open terminal**, at the right.

   The new terminal takes the place of the one you used last, which becomes small and keeps running.

2. To make a terminal small yourself, press its **wrap** key.

   Small terminals stand under **Open terminal**. Each shows its command or name, its state in a word and a color, and the last three rows of its screen.

3. To bring one back, press it.

   It stands beside the others again, or in the place of one of them when there is no room.

Everything else is as described above: the name, the three keys in the header, the states and their colors, dropping an image, the question before closing, the limits, and Control+Shift+Escape to leave a terminal. Only placing is different: the terminals share the space, so you move the [borders](/docs/studio/#workbench) between them and not the terminals themselves.

## Colors and states {#activity}

A soft color round a terminal's screen, and a word in its header, say whether something runs in it, waits for you or has finished. A wrapped cloud shows the same.

| What goes on | Color | Word |
|---|---|---|
| Something runs | Yellow, gently pulsing | "Working" |
| A program says that it waits for you | Red | "Your turn" |
| It has finished | Green | "Done", or "Done, with error" |
| Nothing to say | None | None |

- **An ordinary command** that you start in a shell shows "Working" once it has run for 3 seconds, and "Done" when it has ended and the shell is free again. A shorter command shows nothing, and so does a command that you suspend.
- **A program that takes the keyboard for itself,** such as an editor, a pager, `ssh` or an agent that reports nothing, shows nothing. Studio goes by what the system says, not by a program's name.
- **A program that reports its state** through the terminal protocol OSC 7501 is followed instead, at once. Claude Code does: this was checked with version 2.1.358 on macOS, with a stand-in for the model. No support for it was found in OpenAI Codex, so while Codex runs its terminal shows no state.
- **Green does not mean success.** A command that failed reads "Done". An error is said only when a program reports one, or when the terminal's own program ends with a failure, as in "Exited · 1".
- **Green ends when you have seen it:** press the terminal, unwrap it or move into it with the keyboard. If it already has the focus when its work finishes, green ends by itself after a few seconds, counted only while the browser window is in front. Every open page of the same Studio shows the same.
- **Pulsing** stops after about 2 minutes, and the yellow stays. With reduced motion nothing pulses.
- **Screen readers** find the word with the terminal, and hear once when it waits for you or has finished.

Known limits:

- "Working" does not mean that something moves on: a script that waits for a line of input is still running.
- In a second shell that you open inside the shell, commands show "Working" but no "Done" after them.
- If a program that reported "Working" is killed while a longer command around it goes on, "Working" stays until that command ends.
- Where the system's tools that Studio asks are missing, as in a minimal Linux container, no state is shown and terminals work as usual.
- The colored ring is faint in the light theme; the word says the same.

The state is information only: Studio answers nothing and approves nothing with it.

## Giving an agent an image {#images}

**Available with limitations**, which are stated below. A terminal takes images by drag and drop: one you opened yourself, whatever program runs in it, and one that a Studio command started with **Claude Code** or **OpenAI Codex**. In a terminal you opened yourself Studio does not look at what runs there: it pastes the location of its copy as a native terminal would, so at a plain shell prompt the location is inserted and nothing runs. A wrapped cloud takes no drop: unwrap it first.

1. Drag an image over the terminal: the floating thumbnail that macOS shows after a screenshot, or an image file from the Finder.

   A ring appears around the terminal with the words "Drop to attach". The terminal does not change size.

2. Drop it.

   Studio keeps a private copy and pastes its location into the terminal as one paste, nothing else. At an agent's prompt the agent shows its own placeholder for the image, such as `[Image #1]`. Studio never presses Enter: you type your prompt as usual and send it yourself, and the agent sees the image with that prompt.

3. To drop several images, select them together and drop them at once, or drop them one after another.

What Studio does, and does not do:

- **When it pastes.** Only when the program in the terminal has asked the terminal for bracketed paste; otherwise nothing is pasted, the copy is deleted and a notice says so. Some shells do not ask for it, among them the `/bin/bash` and `/bin/sh` that macOS ships, so a drop at their prompt is refused. Over `ssh`, the program on the other computer cannot read the pasted location.
- **The copy.** It is made in a folder of the operating system's temporary directory that only your user can open, outside the project, and the original file is never read again, changed or deleted. Nothing is written into the project. Only PNG, JPEG, GIF and WebP images are taken, judged by the file's first bytes, not by its name.
- **When it goes.** The copies of a terminal stay while its program runs, also when you delete the placeholder in the agent, and are removed when that program ends. In a terminal you opened yourself that program is your shell: the copies stay after an agent you started in it has ended. If Studio is stopped in a way that gives it no time, or a program outlives it, the copies are removed by the next Studio you start, never by an instance that is still running.
- **Limits.** Each image up to 10 MiB. Each terminal up to 20 images and 100 MiB for as long as its program runs (there is no control to remove one), and all of one Studio up to 200 MiB.
- **No success message.** The agent's placeholder is the answer. Studio shows no thumbnail, list or footer, and does not read the agent's screen. When an image cannot be attached, one notice along the top edge of that terminal says why, in words, until you type in the terminal, press the small cross on the notice, or drop again; see [An image was not attached](/docs/reference/troubleshooting/#studio-images).

Two limits of the gesture are known:

- **The agent must be showing its prompt.** Studio does not look at what the agent shows. If the agent is displaying a dialog, such as an update notice, a trust question or a permission question, the pasted location goes to that dialog and may not become an attachment. Drop the image again when the prompt is back.
- **Several images at once may be attached in a different order.** Studio pastes the images of one drop one after another, in the order the browser lists them. Claude Code can attach them in a different order from the one pasted. Studio does not delay or reorder anything. If the order matters, drop the images one at a time.

Dropping an image was tested on macOS with Claude Code and, in part, with OpenAI Codex: that a model describes an image dropped in Studio was not checked with Codex. It has not been verified on Linux. Other agents, other browsers and other systems are not claimed.

## Sending a command to the agent {#commands}

Studio can start the project's agent with an agent command. It can send twelve of them, each from its own control in the Ongoing city:

| Control | Agent command |
|---|---|
| New Story | `/rdd-specify` |
| Story actions | `/rdd-specify`, `/rdd-plan`, `/rdd-sandbox`, `/rdd-tasks`, `/rdd-implement`, `/rdd-reconcile` |
| New Version | `/rdd-register-version` |
| Report a defect | `/rdd-fix` |
| `release` | `/rdd-release-version` |

`/rdd-superstory` and `/rdd-sync-superstory` are sent from a [Superstory's actions](#superstories). `/rdd-rename-version` is sent by the Rename Version pencil next to the rocket's version name; see [Renaming a version](#rename-version). What each command does is on [Agent commands](/docs/reference/skills/). A control is available only when the project records the integration and the command's file is installed; otherwise the control says why.

Every control opens the same composer, the **letter**:

1. Press the control.

   The letter flies in. Its head names the agent, the command and the folder or version it concerns.

2. Under **Your text**, write what the command needs, such as a feature description for a new Story.

   For a Story's command, the text already holds the Story's folder path, after `--story` for Specify; for a new Story or a defect report, the version's folder path; for a release, the version's name. Enter adds a line; only **Send** sends.

3. Under **Where it runs**, choose **Start a new Claude Code session**.
4. Optionally, choose a **Model** (Opus, Sonnet or Haiku) and a **Reasoning effort** (low, medium, high or max). "the agent's default" passes no choice.
5. Check **Exact command sent**: it shows the command and your text exactly as they will be sent to the agent.
6. Press **Send**.

   The letter folds into a paper airplane, and a new terminal grows where it vanished, with Claude Code running the command. Studio shows no message saying what it did. The terminal shows with a color and a word whether Claude Code works, waits for you or has finished; see [Colors and states](#activity).

From here, the work happens in the agent's conversation in that terminal: answer its questions there, including Claude Code's own permission questions, which Studio never answers. Studio never says that a command succeeded: "Done" means only that the agent has finished. The world changes only when the project's files do.

**Cancel**, or Escape, crumples the letter and sends nothing. If the connection is lost before Studio answers, the page says that the outcome is not known and keeps the letter; it never sends it again by itself.

**Continuing a conversation.** Instead of a new session, you can choose under "Or carry on an earlier conversation" one of the conversations that this Studio started while it was running. The newest one that ended by itself is listed first and marked *Suggested*; nothing is chosen for you. A conversation that is still running can be chosen too: Send then types the command into that terminal and starts no new terminal or session. Studio does not ask whether the agent is busy, so what the agent does with input given while it works is the agent's own. If that terminal ended before you pressed Send, nothing is typed and no new session is started; choose the conversation again to resume it. An ended conversation is resumed in a new terminal and keeps the agent's own model and effort. Studio remembers conversations only while it runs, and cannot continue a conversation you started yourself.

**Seeing the sessions of this project.** In the Workbench, press the key **Agent sessions** in the title bar of the Knowledge window: the list stands in the place of the tree, and Escape or the same key brings the tree back. In the World, beside the terminal cloud stands a second dashed cloud, with a small archive cabinet, named "Agent sessions". Press it to open the Session Management window. It lists the same conversations as the letter, in the same order and in the same words and dots (green while running or being continued, amber when ended forcibly, grey when ended by itself), each with its agent's name. It shows only what this Studio started while it was running, and for an agent that Studio keeps no sessions for (today OpenAI Codex) it says so. Where the agent offers a rename (today Claude Code), a session that has ended has a small pencil: press it, type a name, and press Enter or the tick (Escape or the cross keeps the old name). Studio then asks the agent to store the name with the agent's own rename command, which makes no model request, and shows the name here and in the letter's list once the agent has confirmed it. A session that is still running has no pencil: end it first, or rename it inside the agent. Studio shows the name it last set, and does not read back a rename made inside the agent. Escape or the window's close key closes the window.

**Changing the effort.** Studio has no control for it in a running terminal. Choose the effort when you start a command, and change it afterwards with the agent's own commands, typed in its terminal.

**What Studio passes.** Studio starts Claude Code with the command and your text as one argument, directly and without a shell. It may add the model, the effort and a conversation identity (`--model`, `--effort`, `--session-id`, `--resume`), but never a permission, approval, sandbox or credential argument. It sets no environment variable for the agent beyond the terminal's own `TERM`, `COLORTERM` and, when needed, `LC_CTYPE`. These arguments are visible to any program on your computer that lists processes. Your text is never written to the project or to Studio's output.

```visual
id: VA-17
kind: screenshot
purpose: The letter
shows: The New Story letter, with the text, Where it runs, the exact command sent, and the Cancel and Send buttons
caption: Every command shows exactly what will be sent.
alt: A composer titled with the command, with the user's text, the choice of where it runs, the exact command, and Cancel and Send buttons.
```

### Running a command from a row {#rows}

In the [Workbench](/docs/studio/#workbench), every command stands on the row of the [tree](/docs/studio/knowledge/#tree) that it concerns:

| Row | Commands |
|---|---|
| Ongoing | **New Version** |
| A version | **New Story**; behind the key with three dots, **Report a defect**, **Release** and **Rename Version** |
| A stage of a Story | **Run**, which sends the command of that stage |
| A Superstory | A plus, usually for a new Story in it; behind the key with three dots, the [commands of the Superstory](#superstories) |

For example, to go on with a Story:

1. In the Knowledge window, unfold the Story.

   Its six stages appear. The suggested one has a filled **Run**.

2. Press **Run** on the stage you want.

   The composer opens beside your document. It holds the same as the letter: your text, the exact command, where it runs, the model and the effort.

3. Add to the text if you want to, and check **Exact command sent**.
4. Press **Send**.

   The composer closes, and the command runs in a terminal below, where you answer the agent. Until you press Send, nothing is started; **Cancel** or Escape sends nothing.

A **Run** that is pale starts nothing. Point at it, or go to its row with the keyboard, and the reason stands under the Story's stages. The same place says what to decide first where a stage needs your direction. The guidance is that of the [Story actions](#story-actions). On a version that is recorded `Released`, or whose status cannot be read, the commands stay in the menu, pale and with the reason.

One command is written at a time. If you press another one meanwhile, the page says "Another command is still open. Send or cancel it first."

## Story actions {#story-actions}

Each Story's level has a dashed **`actions`** pill beside its Story card. It opens the Story actions board, which lists the six stages with their recorded states and a **Run** button for each.

1. In the Ongoing city, go to the Story's level.
2. Press the `actions` pill, or choose the Story's "Story actions for" entry in the list of entries.

   The board unfolds, with the Story's number and name.

3. Press **Run** on the stage you want.

   The board folds, and the letter opens with the stage's command and the Story's folder path.

The board offers guidance, which it takes from the recorded states:

- **Suggested:** the stages recorded `In Progress`, or otherwise the first stage `Not Started`. For Sandbox, which is optional, the suggestion says to run it or to tell the agent to skip it.
- **Nothing suggested** while a stage is `Awaiting Approval`, when every stage is finished, or when the version is not recorded `In Development`. A stage that awaits your approval needs your decision, not another command.
- **"Needs you":** the Run button is available, with a note on what to decide first.
- **Unavailable,** with the reason: when the command is not installed, the version is recorded `Released`, the Story's Reconcile is `Completed`, or the recorded states show that the stage's own precondition is not met.

The guidance only informs: Studio refuses no command because of it, and every agent command can still be entered in a terminal. The stages themselves are described in [The Story lifecycle](/docs/story-lifecycle/).

```visual
id: VA-19
kind: screenshot
purpose: Story actions
shows: The Story actions board of a Story, with six stages, their recorded states and one suggested Run
caption: Story actions suggest the next stage.
alt: A board listing six stages with their recorded states and one suggested action.
```

## New Story, New Version and Report a defect {#new}

Three further controls start work that does not belong to one Story yet. The letter does not send a text without your description.

| Control | Where it stands | What to write |
|---|---|---|
| New Story | A ghost building at the end of the `stories/` level of a version recorded `In Development` | What you want built and why, as for [Specify](/docs/story-lifecycle/specify/#start) |
| New Version | An empty launchpad at the root of the Ongoing city, after the versions | The new version's name and, for a further version, its base; see [Register and release versions](/docs/guides/versions/) |
| Report a defect | A translucent repair workshop at the end of the level of a version recorded `In Development`, and a button beside that version's focused `fixes` shop | The defect, as for [Fix a bug](/docs/guides/fix-a-bug/#start) |

The letters of New Story and Report a defect already hold the folder path of their version, such as `knowledge/ongoing/v2`, so the command names the version and you only describe the Story or the defect. In a version that is not recorded `In Development`, both controls are absent in the World and the level says why. Before it starts the agent, Studio reads the version's status from the disk again.

## Superstory actions {#superstories}

Superstories are **Available with limitations**; see [Platforms and limitations](/docs/reference/platforms/#superstories). The controls need a project on methodology 3.1.0 or later. What a Superstory is, is on [Superstories](/docs/guides/parallel-work/#superstories); how Studio draws one is on [The visual world](/docs/studio/visual-world/#superstories).

| Control | Where it stands | What it sends |
|---|---|---|
| Superstory actions | A dashed `actions` pill beside the Superstory's parts list | `/rdd-superstory`, to change the Superstory, or `/rdd-sync-superstory`, to refresh its table, each with the Superstory's folder path. Further text is optional |
| New Story inside a Superstory | A ghost building at the end of a Superstory's level, in a version recorded `In Development` | `/rdd-specify --superstory` with the Superstory's folder path, then the part you choose or your description |
| "Superstory" in the letter of New Story | The letter of a version's `stories/` level, when `/rdd-superstory` is installed | `/rdd-superstory` with the version's folder path and your text, to create one |

- **A Superstory has no Story actions:** its stages are those of its parts. Each part has the ordinary Story actions board, and its commands carry its full folder path. A paused part says so on its board and keeps its commands.
- **Choosing a part.** The letter lists the approved parts that have no folder yet, and "Another Story". Nothing is selected, and **Send** waits for your choice. If a chosen part can no longer be started, the letter says so and asks again.
- **Suggested:** only the refresh, and only while Studio says that the table is out of date.
- **Unavailable:** in a version recorded `Released`, both commands are withheld with the reason, and the New Story control is absent.
- **Checked again at Send.** Studio reads the records from the disk before it starts anything. If the folder is no longer the Story or the Superstory that the letter names, nothing starts and the letter keeps your text.
- **Names.** A terminal started for part `001` of Superstory `004` is headed "Story 004/001", and one for the Superstory "Superstory 004".

These controls were tested with a stand-in for the agent, not with Claude Code or OpenAI Codex.

## Recording a release {#release}

The `release` command records a release that your team has **already performed**. Studio releases, deploys and publishes nothing. What a release records, and what happens to Stories and problems, is in [Register and release versions](/docs/guides/versions/#release).

1. In the Ongoing city, enter the version's headquarters.
2. Press the dashed **`release`** pill on the version's permit.

   The letter opens with the version's name in the text. Its head says that the command only records a release, and what the records say about the version: Stories whose Reconcile is not `Completed`, open Release Blockers and open Issues. A count that cannot be read in full is said as unknown or as "at least" a number, never as zero. A [Superstory](#superstories) that is not closed is named first, and the Stories outside it are counted as "other Stories".

3. Press **Send**.
4. In the agent's terminal, answer its questions, such as what to do with Stories in progress.

The pill appears only on a version recorded `In Development`. In the Workbench, **Release** stands behind the three dots of the version's row. The counts inform you and never disable Send.

A release is shown as recorded only when the version's hub reads `Released`, not when you press Send or the agent stops. Then a short sequence plays over the world (the planet first turns to the root of the Ongoing city, wherever you are, so that you see it from the rocket's pad): the version's rocket flies off and becomes a satellite, and the next version's rocket, if any, rises on the pad. The Workbench says it in one sentence instead. From then on, the version's documents open read-only; see [Released versions are read-only](/docs/studio/knowledge/#archive). No run of the release command from Studio with real Claude Code has been recorded.

## Approval stays in the conversation {#approval}

Studio has no control that approves, rejects or closes a stage, a Story or a release. It shows a stage that awaits approval distinctly, lets you read and edit the documents, and suggests no command while a stage awaits approval.

Under the methodology, an approval is explicit and the agent records it in the Story's hub. You give it to the agent, usually in words in its conversation; in Studio, that is the terminal in which the agent runs. See [Approving](/docs/guides/review-and-approve/#approve). The world shows the new state once the hub records it.

## Reviewing working-tree changes {#working-tree}

Working Tree Review shows the project's uncommitted changes as Git reports them, and can discard some of them. It is the only part of Studio that uses Git, and it uses the Git installed on your computer.

The **fruit tree** at the root of the Ongoing city shows the state: one fruit per changed file, up to 18, then a basket, and a plate that says "clean", the number of changes, "no Git repository", "Git not available" or "changes unknown".

1. Press the fruit tree.

   The review window opens and lists the changed, added and deleted files, with the totals.

2. Choose a file.

   Its difference is shown beside the list.

3. To read the state again, press **Refresh**.

In the Workbench, the key **Uncommitted changes** in the title bar of the Knowledge window shows the number of changes. Press it, and the list of files stands in the place of the tree. The difference of the file you choose opens among the documents, under the title "Changes". Escape, or the same key, brings the tree back.

Git runs only when the page needs it, for example when the root of the Ongoing city or the Workbench comes into view, when the window opens or when you press Refresh; nothing runs in the background. At most 2,000 files are listed, with the total counted. Protected files are neither listed nor counted, and changes inside submodules are not reviewed. Binary files, links, files converted by a configured filter and differences over 256 KiB or 4,000 lines are described in words instead of shown.

**Discarding changes.** Discard Changes discards every change that can be discarded; it cannot discard a single chosen file.

1. Press **Discard Changes…**.

   A confirmation names every file that will be restored to its last commit, every file that will be deleted, and every listed file that will be kept, with the reason. It says that Studio keeps no copy.

2. Press **Discard** to go ahead, or **Keep my changes** to cancel.

   The files are restored or deleted, and the list is read again.

What can be discarded:

- **Restored to the last commit:** a tracked regular file with a change or deletion that is not staged.
- **Deleted:** an untracked regular file.
- **Kept:** staged changes, files in conflict, links and paths through them, files that are not regular files, files converted by a filter, files over 16 MiB or that cannot be read, and every file not listed. While any file is in conflict, nothing can be discarded.

Before it acts, Studio reads everything again. If any named file has changed since it was listed, the whole discard is refused, nothing changes, and the list is read again. Two limits remain: a change another program makes to a named file in the instant between that check and Git's own write is discarded too, and if Git fails during a discard, some files may already be discarded, which Studio says.

Discarded changes are gone: Studio keeps no copy. Discarding can restore or delete methodology files as well, which is the one way a Toolkit feature other than `rdd update` changes them; see [Changing the rules](/docs/concepts/governing-documents/#changes).

**What Studio never does with Git:** it never commits, stages, pushes, pulls, fetches, branches, merges, rebases, stashes, tags, rewrites history or changes Git's configuration. For these runs it switches off the programs your Git configuration names, such as hooks and filters, without changing that configuration. It refuses a Git inside the project, and treats the macOS `git` placeholder without the developer tools as Git not available. Working Tree Review was tested with Git 2.54.0 only, and in a browser only by hand.

```visual
id: VA-20
kind: screenshot
purpose: Working Tree Review
shows: The review window with a list of changed files, the difference of one file, and the Refresh and Discard Changes buttons
caption: Reviewing uncommitted changes.
alt: A window listing changed files with a difference and a Discard Changes button.
```

## Next steps {#next}

- [Review and approve work](/docs/guides/review-and-approve/): what to check before you approve a stage.
- [Work with an AI agent](/docs/guides/ai-agents/): sessions, context and permissions.
- [Agent commands](/docs/reference/skills/): the arguments of each command.
- [Knowledge and documents](/docs/studio/knowledge/): reading and editing documents in Studio.
- [Troubleshooting](/docs/reference/troubleshooting/): when a terminal or a command does not start.

## Renaming a version {#rename-version}

The pencil next to the rocket's version name starts `/rdd-rename-version` for a version in development. In the Workbench, **Rename Version** behind the three dots of the version's row does the same. It renames the RDD version's name only: no product version, package manifest or tag changes. This control is [**Available with limitations**](/docs/reference/platforms/#rename-version). It needs a project on methodology 2.3.0 or later; in a project on an earlier version, the pencil says that the command is not installed.

1. Press the pencil next to the version's name. With several versions in development, press the pencil on that version's entry in the rocket's list.
2. Type the new name in the one field of the sheet. An empty name is refused in the sheet; any other name is judged by the command.
3. Press **Rename**. Studio starts a new session with the agent you used last, or the only one there is, with its default model and effort; when two agents are offered and you have not chosen yet, the sheet asks which one runs it. **Cancel**, or Escape, sends nothing.
4. Studio never says the rename succeeded. The world changes when the project's records do: the version appears under its new name. A refusal by the command is read in the agent's terminal.
