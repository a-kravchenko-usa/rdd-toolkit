RDD Studio is a local, visual environment for one RDD project. You start it with `rdd studio` in the project folder, and it opens a page in your browser that shows the project's knowledge, its recorded states, documents you can read and edit, terminals, and the commands you can send to the agent.

RDD Studio is **Available with limitations**: it is verified on macOS; on Linux it is supported as **Beta**; its terminals are verified on Apple silicon and in those Linux environments; and no browser is claimed as supported. The full status is on [Platforms and limitations](/docs/reference/platforms/#studio).

## What Studio is {#what}

Studio is a local server for the current project, started by the `rdd` command, and a page in your browser that it serves. The page shows:

- **The project's identity and connection:** the project's folder name and path, whether Studio is connected, and whether what is shown is up to date.
- **A visual world:** a small planet with two cities, one for the project's Ongoing knowledge and one for its Fundamental knowledge. Buildings and documents in the cities stand for the folders and files under `knowledge/`, and show the states the project's records hold. See [The visual world](/docs/studio/visual-world/).
- **Document windows,** in which you read Knowledge documents and edit Markdown ones, and **Knowledge Search**. See [Knowledge and documents](/docs/studio/knowledge/).
- **Terminals,** the controls that send an agent command to the project's agent, the dropping of an image on a terminal, and **Working Tree Review** of uncommitted changes. See [Terminals, commands and review](/docs/studio/terminals/).

Studio runs no methodology command itself. When you send a command, it starts the project's agent with that command in a new terminal, or, if you choose a conversation that is still running, types the command into that conversation's terminal; the agent does the work in its own conversation. Studio has no control that approves, rejects or closes anything.

```visual
id: VA-10
kind: screenshot
purpose: First impression of Studio
shows: The root of the Ongoing city of a small example project by day, with the identity and connection chips, the search kite, the satellite, the rocket on its pad, the fruit tree and a terminal cloud
caption: Studio at the root of the Ongoing city.
alt: Studio's window: a small planet with buildings for a version, its registries and its Stories, with chips at the top left and a terminal cloud.
```

## Starting Studio {#start}

Studio starts only in a project that has been initialized for RDD; in a folder that is not, it refuses with the same message as `rdd validate`. It serves the project of the folder you run it in, and does not look in the folders above it.

In the project folder, run:

```terminal
rdd studio
```

Studio prints the project's folder, the address it serves, `http://127.0.0.1:` followed by a port number, and that Ctrl+C stops it. It then opens the page in your default browser. The operating system chooses a free port at every start, so the address changes each time; `--port` asks for one particular port instead; if that port is not available, Studio fails rather than use another one. The options and exit codes are on [CLI commands](/docs/reference/cli/#studio).

On macOS, a program that holds a port on all network interfaces does not stop Studio from using the same port on `127.0.0.1`. With `--port`, such a conflict is therefore not detected, and Studio then shares the port on `127.0.0.1` with that program. Starting Studio without `--port` avoids this. On Linux such a port is refused, as one held on `127.0.0.1` is.

To start Studio without opening a browser, in the project folder, run:

```terminal
rdd studio --no-open
```

Studio then also prints a launch address. Open it in the browser you want to use. A launch address works once, in one browser: it carries a single-use key that the page exchanges for a session and then removes from the address bar. After that, the plain address without the key keeps working in the same browser.

The reasons Studio can refuse to start, and what to do about each, are on [Troubleshooting](/docs/reference/troubleshooting/#studio-start).

## A launcher for your project {#launcher}

Studio can make a **launcher** for the project: an application on macOS on Apple silicon, or an entry in your application menu on Linux (Beta), that opens this project's Studio with a double-click, with no terminal.

The launcher's object hangs from the top edge of the page, at the right. Before there is a launcher it is labelled **Make a launcher**. Press it, choose a name (the project's folder name to begin with) and an icon (the RDD Studio icon, one of eight others, or a PNG of your own: square, 256 to 4,096 pixels a side and at most 5 MiB, checked by its content and kept only on your computer), and press **Create launcher**. Nothing is written before that. The launcher is made in one place, `~/Applications` on macOS, and `~/.local/share/applications` (or the same folder under `XDG_DATA_HOME`) on Linux. Studio creates that folder if it is missing and the folder above it exists; it never overwrites anything, a project has one launcher, and nothing in the project changes. The object then shows your icon and name.

Opening the launcher does one of two things:

- If Studio is running for the project, your default browser opens that Studio, with its terminals and conversations as they are. No second Studio starts.
- Otherwise Studio starts with no terminal and your browser opens it. It runs until you press [**Stop Studio**](#stop-button) in its page, or your session ends.

**Managing it.** Once there is a launcher, the object shows its icon and name, and pressing it shows its state, where it was made and what you can do: **Change icon**, **Rename**, **Reveal in Finder** (on Linux **Show in file manager**) and **Remove…**. A change builds the whole launcher anew and replaces the old one only when the new one has been checked, so an interrupted change leaves the old one. **Remove…** asks first, and deletes only what Studio made: the launcher, its icon and its record. It does not touch your project, the Toolkit or a Studio that is running.

Studio reads the launcher from the disk each time, and when it is not as it was made it says **Needs attention** with the reason. A launcher that was deleted or moved can be made again or forgotten; if making it again is refused or fails, its record stays as it was. One that was changed by hand is never renamed, replaced or deleted by Studio: you can forget it or make a new one under another name. One whose Node.js or Toolkit moved can be repaired, which keeps its name and icon.

The launcher starts the Node.js and the Toolkit it was made with, with the executable search path your terminal had then, so your agents are found as before. Studio does not notice later changes to that path: to record the current one, remove the launcher and make it again. Variables that you export only in interactive shell startup files are not seen in the terminals of a Studio it starts. With a Homebrew Node.js the launcher keeps working across upgrades of the same major version; after a change of major version it says so and does not start.

When a launcher cannot open Studio, it says why in a system message, except on Linux when Node.js or the Toolkit has moved: there nothing is shown. See [The launcher does not open Studio](/docs/reference/troubleshooting/#studio-launcher).

> [!NOTE]
> While a project has a launcher, its Studio listens on a private socket in the temporary directory that only your user account can open, and that gives out one-time launch addresses. A program running as you that can reach it can obtain one, and with it the use of Studio's terminals.

On macOS, the request for access to a protected folder such as Documents names "node", not the launcher, and the permission belongs to Node.js. This was observed with a test launcher on macOS 27.2.1. The launcher itself has been verified by automated tests, and on macOS 27.2.1 on Apple silicon also by hand, including double-clicks of a launcher made by Studio; no application menu entry on a Linux desktop has been verified by hand.

## Stopping {#stop}

Studio started with `rdd studio` runs in the foreground, in the terminal where you started it, for as long as that command runs. That command has no background mode, and there is no command to stop Studio or to ask for its status.

To stop it, press Ctrl+C in that terminal or press [**Stop Studio**](#stop-button) in the page. Studio closes its connections, ends its terminals and the programs running in them, prints `Studio stopped.` and exits. It finishes within 5 seconds, or 7 seconds when terminals are open. Closing the terminal stops it the same way.

Pages that are still open then say that Studio has stopped. A document with unsaved text keeps it on the screen, so that you can copy it. Programs that detach themselves from a terminal, or that a command starts outside it, can keep running after Studio stops.

### Stop Studio in the page {#stop-button}

The chip that says whether Studio is connected also holds a **Stop Studio** button. It is there only in a browser window that can use terminals. Stopping never happens with one press: the button asks first.

- The question says how many terminals are running, how many of them run an agent that a command started, and how many shells are busy, and that programs a terminal started outside itself may keep running.
- While any terminal runs, the focus starts on **Cancel**, and Enter or a click on the page behind the question does not stop Studio. Escape cancels.
- If the running terminals change while the question is open, it shows the new numbers and asks again, even when the total is the same.

Confirming stops Studio as Ctrl+C does: every terminal ends, Studio prints `Studio stopped.` and exits with status 0, and every open page says that Studio has stopped. To start it again, run `rdd studio`, or use the project's launcher where one is in place. Stop ends all of Studio at once; it does not end terminals one by one.

## One Studio per project {#one-instance}

Only one Studio can serve a project at a time. While it runs, Studio holds a lock on the file `.rdd/studio.lock` in the project, which records its process number and its address, never a key. A second `rdd studio` for the same project fails, names the address and process number of the Studio that is running, and leaves it undisturbed.

The lock belongs to the running process. If Studio ends without cleaning up, for example because it was killed, the next `rdd studio` starts normally; there is no lock to remove by hand.

Studios of different projects are independent: each has its own port, keys and sessions, even when one project's folder is inside the other's.

## What Studio reads and writes {#files}

In the project, Studio reads and writes only the following.

**What it reads:**

- **The project's manifest,** `.rdd/manifest.json`, to check that the project is initialized and to know its methodology version and its agent integration.
- **The file `.rdd/local.json`,** by the published Studio only, once at start, when it exists. Nothing on the page uses it, and Studio in development no longer reads it.
- **The lock file `.rdd/studio.lock`,** to make sure only one Studio serves the project, and to name the one that is running when a second start is refused.
- **Whether each agent command's file is present,** such as `.claude/skills/rdd-plan/SKILL.md`, to tell which commands can be sent. Studio does not open these files.
- **The names, types and sizes** of the files and folders under `knowledge/`, never their content, to draw the cities. Changes made by other programs are shown without a restart, typically within about 0.4 seconds.
- **The project's records,** such as a Story's stage states and a version's status, to show what they record. They are read as the methodology version the project declares defines them; see [Record formats](/docs/reference/records/).
- **The content of a document** when you open it, and of the files it links to that you can preview, and the project's root `README.md` when you press the Project README scroll. Whether that file exists and can be opened is looked at when the page connects or is focused again.
- **The image files a Markdown document names,** while you view it in Preview; see [Images in Preview](/docs/studio/knowledge/#images).
- **The text of Markdown documents under `knowledge/`,** only when you search inside them.
- **What Git reports** about uncommitted changes, only when Working Tree Review needs it, using the Git installed on your computer, and the content of an untracked file whose difference it shows.

**What it writes:**

- **`.rdd/studio.lock`,** while it runs. It removes the file when it stops normally.
- **A Knowledge Markdown document** that you edit, when it is saved, and one that you recreate after it disappeared from disk.
- **The files you confirm to discard** in Working Tree Review: tracked files restored to their last commit, and untracked files deleted.
- **The file `.rdd/local.json`,** by the published Studio only, in answer to a settings request that its page never sends. Studio in development no longer writes it; a file you have stays as it is.

If Studio is killed or crashes, or the computer loses power, while a document is being saved, a temporary file named `.rdd-save-` followed by 16 hexadecimal characters and `.tmp` can remain beside the document. Studio never removes it or opens it; you can delete it.

Outside the project Studio also keeps the private copy of an image that you drop on a terminal, in a folder of the operating system's temporary directory that only your user can open, until that terminal's program ends. Studio never learns the original file's path and never changes the original; see [Giving an agent an image](/docs/studio/terminals/#images). When you choose a theme with the [theme switch](/docs/studio/visual-world/#appearance), which is [**In development**](/docs/reference/platforms/#in-development) and in no released version, Studio also keeps that choice, and nothing else, in one small file, `theme.json`, in your per-user data folder (`~/Library/Application Support/RDD Toolkit` on macOS, `rdd-toolkit` in the XDG data folder on Linux). It applies to every project, and Studio never replaces a file there that it does not recognize as its own.

**What it writes for a launcher,** only when you make one: the launcher in its one folder; a record of it and a copy of its icon in your per-user data folder (`~/Library/Application Support/RDD Toolkit` on macOS, the XDG data folder on Linux), holding the project's path, the launcher's name, the locations of Node.js and the Toolkit and your executable search path, and no password or key; and, while it exists, the private socket described under [A launcher for your project](#launcher).

**What it starts:** the system's browser opener; on Linux, the system's `flock`, which holds the lock; the system's image tools when you make a launcher on macOS, and its file manager when you ask to see the launcher; a shell when you open a terminal, and the system tool that lists that shell's processes; the project's agent when you send a command, after asking it for its version, and, when you rename an ended session in the Agent sessions window, the agent's own rename command (no model request); and the Git on your computer when Working Tree Review reads the changes or discards them. Studio uses no database, account or cloud service, and makes no connection to any address other than your own computer's.

```visual
id: VA-11
kind: diagram
purpose: How Studio works
shows: The rdd command starting a local server on 127.0.0.1, which serves a browser page; terminals, the agent and Git started on the same computer; the project's knowledge folder read and written by the server
caption: Studio runs on your computer only.
alt: Boxes for the rdd command, a local server, the browser, terminals, the agent, Git and the project folder, connected by arrows; nothing outside the computer.
```

## Security {#security}

Studio can be used only with its launch key or the session that the key gives the browser that used it:

- **Your own computer only.** The server listens on `127.0.0.1` and accepts requests only for its own address. Web pages of other sites, other Studios and other computers cannot read from it or send to it.
- **A key that works once.** The launch address carries a single-use key. The page exchanges it for a session that lasts as long as the browser session, and removes it from the address bar. A launch address cannot be used again, or in a second browser. A page that has lost its access to terminals and documents, for example because the browser's site data was cleared, says "Terminals and documents can't be used in this browser window. Stop Studio and run `rdd studio` again to use them here".
- **Terminals are not a sandbox.** A terminal runs with your normal user permissions, and Studio does not restrict, monitor or approve what runs in it. See [Terminals](/docs/studio/terminals/#terminals).
- **Protected names are not secret detection.** In its document windows, links, Knowledge Search and Working Tree Review, Studio never reads or shows files with certain names, such as `.env` files and private keys, but it does not look for secrets in other files. The visual world still shows the name of any entry under `knowledge/`, and Studio itself uses the `.rdd/` folder for its lock file and the project's manifest. See [What Studio will not show](/docs/studio/knowledge/#protected).
- **Terminal output stays in the terminal.** What a program prints cannot run script in the page or open a window, by the way the page is built. The display of deliberately malicious output was checked in one browser only, Google Chrome on macOS.

Studio does not protect against other programs running under your own user account, privileged programs, or a compromised browser, browser extension or operating system. Such programs can read the project and the browser's data without Studio. In particular:

- The launch key is passed to the system's browser opener as an argument, where programs that list processes can see it. A key that someone else uses first no longer works in your browser; restarting Studio gives a new one.
- A browser can attach Studio's session to requests for other ports of `127.0.0.1`. A program that listens on another port of your computer and receives a request from your browser can obtain the session, and with it what the session alone gives access to, such as the project's name, the names, types and sizes of the files under `knowledge/`, and the states the project's records hold. Terminals, documents, commands, search and Working Tree Review need a further key that such a program cannot obtain.

## Status and limitations {#status}

RDD Studio is **Available with limitations**. In summary:

- **Platforms:** macOS, verified on Apple silicon; on any operating system other than macOS and Linux `rdd studio` refuses to start. **Linux is supported as Beta**. On Linux, Studio was tested on Debian 12 and Ubuntu 24.04, on arm64 and, for x64, only under emulation. Dropping an image on an agent's terminal was not verified there. Terminals, and the commands to the agent, which run in a new terminal or are typed into a running one, are verified on Apple silicon and in those Linux environments.
- **Browsers:** no browser is claimed as supported. Studio's page has been tested only in part in Safari, Chrome and Firefox, and no screen reader has been tested with Studio.
- **Agent:** Studio sends commands to Claude Code and, with limitations, to OpenAI Codex; see [AI agents](/docs/reference/platforms/#agents). Only some of the commands and options that Studio sends were tested with a real agent. See [Terminals, commands and review](/docs/studio/terminals/).

The detail of what was verified is on [Platforms and limitations](/docs/reference/platforms/#studio).

Studio does not:

- show a file tree, or create, rename, move or delete files, apart from recreating a document you were editing, discarding the changes you confirm and making, changing and removing the [launcher](#launcher) you ask for, outside the project;
- edit files other than Markdown documents under `knowledge/`, or load images from the web into documents;
- commit, stage, push or otherwise change your Git history or configuration;
- approve, reject, close or release anything: approval stays in the conversation with the agent;
- run any agent other than Claude Code and OpenAI Codex, or start an agent on its own: it starts the agent only when you send a command or rename an ended session;
- split terminals or keep them after Studio stops (a terminal can be given a name of your own, which lasts while Studio runs);
- offer an appearance setting other than the [theme switch](/docs/studio/visual-world/#appearance), which is **In development**; the published Studio has no theme setting, and its page is light by day and dark by night, following your computer's clock;
- run in the background on its own or start when you sign in (a Studio you open with a [launcher](#launcher) has no terminal and runs until you stop it), or run on Windows.
