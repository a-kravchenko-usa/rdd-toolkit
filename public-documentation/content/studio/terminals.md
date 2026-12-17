This guide covers the active parts of RDD Studio: opening terminals, sending an agent command to the project's agent, the Story actions, recording a release, and reviewing and discarding uncommitted changes.

RDD Studio is **Available with limitations**; see [Platforms and limitations](/docs/reference/platforms/#studio). Terminals run on Apple silicon only. In the Toolkit's installed checks, the commands Studio sends reached a stand-in program, not a real agent. The arguments Studio passes to Claude Code were checked by hand with real Claude Code only in part; no command has been sent from Studio to a real agent, and the effort **Change** control has not been checked with real Claude Code.

## Before you begin {#before}

- **Studio is running** for the project, on a Mac with Apple silicon for terminals. See [Starting Studio](/docs/studio/#start).
- **For commands to the agent:** a Mac with Apple silicon, because each command runs in a new terminal; the project records the Claude Code integration, its agent commands are installed under `.claude/skills/`, and Claude Code is installed and logged in; the Toolkit does not check the login. See [Agent integrations](/docs/reference/agent-integrations/).
- **For New Story and recording a release:** a version recorded `In Development`, in a project on methodology 2.2.0. Without readable records, these actions are not offered.
- **For Working Tree Review:** the project is a Git repository, and Git is installed on your computer.

## Terminals {#terminals}

A terminal in Studio is an ordinary terminal: your own login shell, started in the project's root folder, in which you run any command or program, including an agent.

1. Press the dashed cloud with a plus in the sky, named "Open terminal".

   A new terminal grows out of it in a cloud of its own, named "Terminal 1", "Terminal 2" and so on.

2. Type in the terminal as in any other.

Each terminal cloud has a header with its state, such as "Running" or "Exited · 0", its name, and three round keys: **move and resize**, **wrap**, which folds it into a small cloud showing its name, its state and the last three rows of its screen, and **close**. Move a cloud by its header or body, and resize it from its rim; or use the move and resize key, which opens a small pad that moves the cloud, or changes its width or height, by 24 pixels at a press. With the pad open, the arrow keys move the cloud, Shift with an arrow resizes it, and Escape closes the pad. A wrapped cloud has the same key beside its unwrap mark, and its pad only moves it. Document windows have the same key in their title bar. In a terminal, Tab goes to the program; to leave the terminal with the keyboard, press Control+Shift+Escape, which moves the focus to the cloud's close key.

- **Limits.** At most 16 terminals can run at once. Each keeps 1,000 lines of scrollback.
- **Closing.** Closing a terminal ends its shell and the programs in it. If a program may still be running, Studio asks first. A terminal whose program ended stays readable and says how it ended, until you close it.
- **Reloading the page** ends nothing: terminals belong to the running Studio, and the page reattaches to them with their recent output. Some terminal settings, such as the scroll region and the cursor's visibility and style, are not restored until the program sets them again; the Toolkit tracks this as its Issue `Q-009`.
- **Stopping Studio** ends every terminal.

Terminals have your normal permissions. The Toolkit's own statement of what that means, shown by `rdd studio --help`, reads:

> [!WARNING]
> "Terminals run with your normal user permissions on this computer. Anything you or a program run here can read, change or delete anything your account can. Studio does not sandbox, restrict, monitor or approve what runs in a terminal, and shows no approval of its own for an agent's actions. Stopping Studio ends its terminals and the programs running in them; programs that detach themselves from a terminal, or that a command starts outside it (for example background servers or applications it opens), can keep running."

Studio does not read what a terminal prints, except to draw the last rows of a wrapped cloud, and never writes terminal content to a file. On macOS, a terminal's privacy permissions are generally those of the application that started `rdd studio`. On a Mac without Apple silicon, Studio runs, but the cloud says that terminals are unavailable and why; see [Troubleshooting](/docs/reference/troubleshooting/#studio-terminals).

```visual
id: VA-18
kind: screenshot
purpose: Terminal cloud
shows: A running terminal cloud with its header: the state, the name, and the wrap and close keys
caption: A terminal in Studio.
alt: A terminal window shaped like a cloud, titled Terminal 1, with a Running state and wrap and close keys.
```

## Sending a command to the agent {#commands}

Studio can start the project's agent with an agent command. It can send nine of them, each from its own control in the Ongoing city:

| Control | Agent command |
|---|---|
| New Story | `/rdd-specify` |
| Story actions | `/rdd-specify`, `/rdd-plan`, `/rdd-sandbox`, `/rdd-tasks`, `/rdd-implement`, `/rdd-reconcile` |
| New Version | `/rdd-register-version` |
| Report a defect | `/rdd-fix` |
| `release` | `/rdd-release-version` |

What each command does is on [Agent commands](/docs/reference/skills/). A control is available only when the project records the integration and the command's file is installed; otherwise the control says why.

Every control opens the same composer, the **letter**:

1. Press the control.

   The letter flies in. Its head names the agent, the command and the folder or version it concerns.

2. Under **Your text**, write what the command needs, such as a feature description for a new Story.

   For a Story's command, the text already holds the Story's folder path, after `--story` for Specify; for a release, the version's name. Enter adds a line; only **Send** sends.

3. Under **Where it runs**, choose **Start a new Claude Code session**.
4. Optionally, choose a **Model** (Opus, Sonnet or Haiku) and a **Reasoning effort** (low, medium, high or max). "the agent's default" passes no choice.
5. Check **Exact command sent**: it shows the command and your text exactly as they will be sent to the agent.
6. Press **Send**.

   The letter folds into a paper airplane, and a new terminal grows where it vanished, with Claude Code running the command. Studio reports only what it did, for example "Started Claude Code with /rdd-plan in Terminal 5 (model requested: Opus, effort requested: high)".

From here, the work happens in the agent's conversation in that terminal: answer its questions there, including Claude Code's own permission questions, which Studio never answers. Studio never reports that a command succeeded or finished; the world changes only when the project's files do.

**Cancel**, or Escape, crumples the letter and sends nothing. If the connection is lost before Studio answers, the page says that the outcome is not known and keeps the letter; it never sends it again by itself.

**Continuing a conversation.** Instead of a new session, you can choose under "Or carry on an earlier conversation" one of the conversations that this Studio started while it was running. The newest one that ended by itself is listed first and marked *Suggested*; nothing is chosen for you. A conversation that is still running cannot be chosen: end it first. A continued conversation starts in a new terminal and keeps the agent's own model and effort. Studio remembers conversations only while it runs, and cannot continue a conversation you started yourself.

**Changing the effort.** A terminal that a command started shows the effort it was started with and a **Change** control. Pressing it puts `/effort` at the agent's prompt without sending it, and says how to continue. This has not been checked with real Claude Code.

**What Studio passes.** Studio starts Claude Code with the command and your text as one argument, directly and without a shell. It may add the model, the effort and a conversation identity (`--model`, `--effort`, `--session-id`, `--resume`), but never a permission, approval, sandbox, credential or configuration argument. It sets no environment variable for the agent beyond the terminal's own `TERM`, `COLORTERM` and, when needed, `LC_CTYPE`. These arguments are visible to any program on your computer that lists processes. Your text is never written to the project or to Studio's output.

```visual
id: VA-17
kind: screenshot
purpose: The letter
shows: The New Story letter, with the text, Where it runs, the exact command sent, and the Cancel and Send buttons
caption: Every command shows exactly what will be sent.
alt: A composer titled with the command, with the user's text, the choice of where it runs, the exact command, and Cancel and Send buttons.
```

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
- **Needs your direction:** the Run button is available, with a note on what to decide first.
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

Three further controls start work that does not belong to one Story yet. They open the letter with an empty text, and the letter does not send an empty one.

| Control | Where it stands | What to write |
|---|---|---|
| New Story | A ghost building at the end of the `stories/` level of a version recorded `In Development` | What you want built and why, as for [Specify](/docs/story-lifecycle/specify/#start) |
| New Version | An empty launchpad at the root of the Ongoing city, after the versions | The new version's name and, for a further version, its base; see [Register and release versions](/docs/guides/versions/) |
| Report a defect | A translucent repair workshop at the root of the Ongoing city, and a button beside a focused `fixes` shop | The defect, as for [Fix a bug](/docs/guides/fix-a-bug/#start) |

The letter of New Story does not add the version to the command. If more than one version is in development, name it in your text; if you do not, the methodology instructs the agent to ask which one.

## Recording a release {#release}

The `release` command records a release that your team has **already performed**. Studio releases, deploys and publishes nothing. What a release records, and what happens to Stories and problems, is in [Register and release versions](/docs/guides/versions/#release).

1. In the Ongoing city, enter the version's headquarters.
2. Press the dashed **`release`** pill on the version's permit.

   The letter opens with the version's name in the text. Its head says that the command only records a release, and what the records say about the version: Stories whose Reconcile is not `Completed`, open Release Blockers and open Issues. A count that cannot be read in full is said as unknown or as "at least" a number, never as zero.

3. Press **Send**.
4. In the agent's terminal, answer its questions, such as what to do with Stories in progress.

The pill appears only on a version recorded `In Development`. The counts inform you and never disable Send.

A release is shown as recorded only when the version's hub reads `Released`, not when you press Send or the agent stops. Then a short sequence plays over the world: the version's rocket flies off and becomes a satellite, and the next version's rocket, if any, rises on the pad. From then on, the version's documents open read-only; see [Released versions are read-only](/docs/studio/knowledge/#archive). No run of the release command from Studio with real Claude Code has been recorded.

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

Git runs only when the page needs it, for example when the root of the Ongoing city comes into view, when the window opens or when you press Refresh; nothing runs in the background. At most 2,000 files are listed, with the total counted. Protected files are neither listed nor counted, and changes inside submodules are not reviewed. Binary files, links, files converted by a configured filter and differences over 256 KiB or 4,000 lines are described in words instead of shown.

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
