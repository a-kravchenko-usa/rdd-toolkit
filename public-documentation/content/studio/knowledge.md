This guide covers reading and editing the project's knowledge in RDD Studio: opening documents, switching between Preview and Source, how saving works, what happens when a file changes elsewhere, and searching.

RDD Studio is **Available with limitations**; see [Platforms and limitations](/docs/reference/platforms/#studio). The editor and the preview have been tested in a browser only in part. Input methods and screen readers have not been checked.

## Before you begin {#before}

- **Studio is running** for the project, and its page is open in the browser it was started with. See [Starting Studio](/docs/studio/#start).
- **The project has knowledge to show:** documents under `knowledge/ongoing/` or `knowledge/fundamental/`.
- **You know which view you are in.** Studio has [two views](/docs/studio/#views). In the World, documents are objects, described on [The visual world](/docs/studio/visual-world/). In the Workbench, they are rows of [a tree](#tree). What this page says holds for both views unless it names one.

## Opening a document {#open}

In the Workbench, press the document's row in the tree; how documents stand there is described under [Documents side by side](#sides). In the World:

1. Go to the level where the document stands.
2. Activate its billboard or document object, with a click or with Enter in the list of entries.

   The document opens in the **pinned window** at the right, with its kind, its path in the project and its status.

3. To keep the document open while you open another, press the pin beside the window's close button.

   The document moves into a window of its own in the middle of the screen, unsaved text included, and the next document you choose opens in a new pinned window.

A document opens from either view, from a link in a document you are viewing, or from a [search result](#search). Studio has no path field or open dialog, and shows no folder outside `knowledge/`. A document is in at most one window: choosing it again brings its window forward. There is no limit on the number of windows. Reloading the page reopens only the document in the pinned window. To paste a document into another tool, such as an AI conversation, press the copy button in the window's header, next to the pin and the close button. It copies the document's whole text, as the window holds it, between a line `========== BEGIN FILE: <path> ==========` and a line `========== END FILE: <path> ==========`, each naming the document's path in the project.

Studio opens three kinds of file:

| Kind | Which files | What you can do |
|---|---|---|
| Knowledge document | A Markdown file, ending in `.md`, under `knowledge/` | Preview and Source; editable |
| Knowledge file | Any other file under `knowledge/` that Studio can show, such as `.json` or `.txt` | Source only; read-only |
| Linked project file | A file outside `knowledge/` that a document links to, such as `AGENTS.md` | Read-only; a Markdown one has Preview and Source |

Studio shows a file only when it is a regular file reached without a symbolic link, is not [protected](#protected), is at most 2 MiB and is valid UTF-8 text without NUL bytes. Otherwise it shows a fixed sentence that names the reason, such as *too large*, *not text* or *a symbolic link*, and nothing of the file.

A document that cannot be edited says that it is read-only and why: for example, its version is recorded `Released`, the file has no write permission for you, or it mixes line-ending styles, so that an edit could not leave the other bytes untouched.

## Knowledge as a tree {#tree}

In the [Workbench](/docs/studio/#workbench), the **Knowledge** window at the left lists the project's knowledge as a tree. **Ongoing** stands at the top with the project's versions, those in development first. **Fundamental** stands below it, and the project's `README.md` last, while it can be opened. Both names stay in view when the tree is long.

- **A version** holds its hub, its `ISSUES.md` and `RELEASE-BLOCKERS.md`, and the folders `fixes` and `stories`. When exactly one version is in development, its Stories are unfolded at first.
- **A Story** holds its hub, its six stages, each with its document where there is one, and then everything else in its folder.
- **A Superstory** holds its hub and its parts. A part without a folder is listed too, with its status.

Each row shows what the records say about it, in words:

| Row | What it shows |
|---|---|
| Version | "In development", "Released" with the date and, on the latest release, the word "latest", or "Status not known"; then the number of open Release Blockers and Issues, when there are any |
| Story | Six small marks, one for each stage, and where the Story stands, such as "Implement, 3 of 5" for the parent slices of its task list. Point at the marks to read all six states |
| Stage | Its recorded state, the name of its document, and **Run** |
| Superstory | How many of its parts are finished |
| `ISSUES.md`, `RELEASE-BLOCKERS.md` | How many are open |
| Folder | How many Markdown documents it holds, at any depth |
| Any other file | "not a document". It opens nothing |

What cannot be read is shown as not known, never as empty or zero, and the row says why when you point at it. Which release is the latest is decided by the recorded dates alone. When several versions share the latest date, all of them are marked. When a release date cannot be read, a sentence under **Ongoing** says that "latest" may be incomplete, or that the latest release cannot be determined. The states are [recorded, not verified](/docs/studio/visual-world/#recorded).

To use the tree:

- **Press a folder** to unfold or fold it, and **a document** to open it. Double-click a document to keep it open beside the next one.
- **With the keyboard,** the tree is one tab stop. Up and Down, Home and End go from row to row. Right unfolds a row and then goes to its buttons; Left goes back, folds the row and then goes to the folder above. Enter and Space do what a press does.
- **When files change on disk,** the tree follows, and the rows you are looking at stay in their place. When the chosen entry is gone, the nearest folder above it is chosen and the page says what happened.

What the buttons on the rows do is described under [Running a command from a row](/docs/studio/terminals/#rows).

## Documents side by side {#sides}

In the Workbench, documents stand at the upper right. All open documents have a title in the title bar of the window; press one to show it. A number after the name is the number of the document's Story. A mark after a title says, when you point at it, that the text has unsaved changes, a conflict or something else that needs your attention.

- **Keeping a document.** The document with a pin in the title bar is the one that the next document replaces. Press the pin to keep it.
- **Two beside each other.** With two or more documents open, press **Show on the other side** in the title bar. The document moves to a second window beside the first, and is kept. Press the same key there to bring it back.
- **Closing.** The cross closes the document that is shown, under the rules of [Editing and saving](#editing).

## The project's README {#readme}

When the project has a file named exactly `README.md` at its root, a **Project README** scroll stands on the ground at the root of the Ongoing city, before the fruit tree. Press it, or focus it and press Enter, to read that file in the document window. It opens as a [linked project file](#open): read-only, with Preview and Source.

The scroll is there only while the README can be opened under the rules above: a regular file, reached without a symbolic link, at most 2 MiB and valid UTF-8 text. Without such a file, or with a different spelling such as `readme.md`, nothing is drawn and no place is kept for it. In the Workbench it is the last row of the tree, under the same rules. Studio looks again when you come back to the page. The scroll opens that one file only and gives no access to other files outside `knowledge/`.

## Preview and Source {#preview}

A Markdown document opens in **Preview**. Use the window's Preview and Source choice, by mouse or keyboard, to switch. Switching keeps the text, including unsaved edits, and keeps your place.

- **Preview** renders standard Markdown (CommonMark) with tables, task lists, strikethrough and links of full web addresses. Other extensions, such as footnotes or front matter, appear as their literal text. It always shows the current text in the window, including edits not saved yet.
- **Source** shows the exact text, with highlighting for Markdown and other common formats, and is where you edit.

Nothing in a document runs, and nothing is fetched from outside Studio. Preview shows [images from the project](#images) and understands a little HTML around them; all other HTML is shown as text.

### Images in Preview {#images}

Preview shows the images that a Markdown document names when they are files in the project. This was tested during development in test builds of the Chromium and WebKit browser engines; Safari and Chrome themselves have not been checked.

- **Formats and size.** PNG, JPEG, GIF, WebP and SVG, up to 10 MiB each; an image of the first four also up to 64 million pixels. The file's content decides its format, not its name. An SVG is only drawn as a picture: a script in it does not run, and nothing it refers to is loaded.
- **Addresses** are read like those of links: from the document's folder, or from the project's root when they start with `/`. A web address, a `data:` address and an address with a query are not loaded.
- **HTML.** `<img>` and `<picture>` are shown. Of their attributes, `src`, `alt`, `width` and `height` of `<img>` and `media` and `srcset` of `<source>` have an effect; sizes are whole pixels, and a width may also be a percentage. A `<picture>` follows the light or dark theme that Studio is showing, whatever your system prefers. Complete HTML comments, and `<div>` or `<p>` tags that stand on their own, show nothing. A piece of HTML that holds anything else is shown as text as a whole, such as an image wrapped in an `<a>` tag.
- **One window** shows up to 100 different image files and 64 MiB of them, in the order of the document. The rest say **Too large**.
- **Reading.** Studio reads an image only because a document in Preview names it, and keeps no copy on disk. A file that changes while its document is open may still show its earlier content; open the document again.

The text can be read before its images arrive; until then each says **Loading**. An image that cannot be shown gives its alternative text, or says that there is none, its address as the document writes it, and one reason:

| Reason | When |
|---|---|
| Not found | There is no such file |
| Outside the project | The address leads out of the project |
| Symbolic link | The file, or a folder on its path, is a symbolic link |
| Protected | The path holds a [protected name](#protected) |
| Too large | The file or the window is over a limit above |
| Unsupported format | The content is none of the five formats, or cannot be displayed |
| Not a regular file, or Unreadable | It is a folder or a special file, or reading it failed |
| Remote image | An `http` or `https` address, which Studio does not load |
| Unsupported address | Another kind of address, `data:` included, or an address with a query |
| Not available now | Studio is busy, stopping or disconnected. After the connection returns, the missing images are asked for again |

### Links in Preview {#links}

Each link in Preview says in words and with an icon what it does:

| Link outcome | Meaning |
|---|---|
| Opens in Studio | A file in the project that Studio can show; it opens in the pinned window, at the heading the link names |
| Broken | The file, or the heading the link names, does not exist |
| Blocked | The target is outside the project, behind a symbolic link, protected, too large, not text or not a regular file |
| External | An `http` or `https` address. It opens in a new browser tab only when you click it; Studio makes no request to it before |
| Unsupported or Not followed | A link Studio does not follow, such as a link with a query, or with a scheme other than `http` or `https` |
| Not checked | Beyond the first 1,000 links of a document |

A link that starts with `/` is read from the project's root folder; any other link without a scheme, from the document's own folder.

## Editing and saving {#editing}

1. Open a Knowledge document.
2. Choose **Source**.
3. Edit the text.

   The status shows **Unsaved changes**, then **Saving**, then **Saved**. Studio saves 1 second after your last edit, and at the latest 5 seconds into continuous editing.

4. To save at once, press **Save now** or Command-S (Control-S on Linux).

The status is always one of these, in words:

| Status | Meaning |
|---|---|
| Saved | The text on disk is the text this window last saved or loaded |
| Unsaved changes | You edited the text and it is not saved yet |
| Saving | A save is under way |
| Conflict | The file changed on disk while you had unsaved edits; see [When the file changes elsewhere](#conflicts) |
| Cannot save | The save failed, with the reason, such as no permission or no space. Studio retries |
| Read-only | The document cannot be edited, with the reason |
| No longer on disk | The file was deleted, renamed, moved or replaced |
| Studio has stopped | Studio is no longer running; the text stays visible so that you can copy it |

What saving guarantees:

- **The editor changes only what you type.** It does not indent beyond keeping the current line's leading whitespace, and it does not close brackets, continue lists, format or trim. Line endings, a byte-order mark, trailing spaces and the final newline are kept as they were. Opening and closing a document without an edit writes nothing. The Tab key is not captured, so the focus is never trapped in the editor.
- **A save is all or nothing.** The file on disk is at every moment either the previous text or the new text. This was tested by ending Studio by force during a save; a power loss or a crash of the operating system was not tested.
- **Nothing typed is lost silently.** Before a window opens another document or closes, it saves first; if it cannot, it stays open and says why. If the file is no longer on disk, the window can still be closed or show another document: at once when nothing is unsaved, and after you confirm that your unsaved text may be discarded otherwise. Closing or reloading the browser tab with unsaved text asks for confirmation.

You can edit only an existing Markdown document under `knowledge/`. Studio does not create, rename, move or delete files; for that, use a terminal or another editor.

## When the file changes elsewhere {#conflicts}

Studio notices when an open document changes on disk, for example because the agent or another editor wrote it.

- **Without unsaved edits,** the window shows the new text and says that it was updated from disk.
- **With unsaved edits,** the window shows **Conflict**. Autosave stops for that document, and your text stays as you typed it. The window shows a comparison of the two texts at once: each line that differs says in words and with a sign whether it is only on disk or only in your version. When the texts differ throughout, it shows both texts instead.

To resolve a conflict:

1. Read the comparison in the window.
2. Choose one:
   - **Keep my version** replaces the text on disk with yours. If the file changed again in the meantime, a new conflict arises.
   - **Use the disk version** replaces your unsaved text with the text on disk, then shows your text so that you can copy it.

   The status returns to **Saved**.

Or keep editing, as the window says: nothing is saved while the conflict remains, and it ends by itself when the two texts become equal. **Check disk** looks at the file again at once. Studio never overwrites a change it has detected unless you choose Keep my version.

When the file is deleted, renamed or moved, the status is **No longer on disk**, and the last content is labeled as previous content, not current. Your unsaved text is kept. If the document's folder still exists, **Recreate with my version** writes it back under its old name.

Two limits remain. A change that another program makes in the brief instant between Studio's last check and its save, measured once at about 0.4 milliseconds, is overwritten, and Studio keeps no copy of it. Studio keeps no history or backup of earlier versions of a document.

```visual
id: VA-15
kind: screenshot
purpose: Conflict handling
shows: A document window showing the Conflict status, the comparison of the two texts and its actions
caption: A conflict between your edits and a change on disk.
alt: A document window showing Conflict, a comparison of the lines only on disk and only in your version, and the buttons Keep my version and Use the disk version.
```

## Released versions are read-only {#archive}

Documents under a version whose hub records `Released` open read-only, with the message "Read-only: v2 is recorded Released. Studio does not change released history; a terminal or another editor can." for a version named `v2`. Studio reads the version's status again before every save.

If a version becomes recorded `Released` while you have unsaved text in one of its documents, Studio stops saving it and holds the text on the screen, saying whether the earlier edits were saved. To let it go:

1. Copy the text, if you want to keep it.
2. Press **Discard my text**.
3. Confirm.

   The window shows the file as it is on disk, read-only.

A save that started immediately before the release was recorded can still complete; the page then says that it was saved. Fundamental knowledge and files outside the version folders are not affected, and terminals and other editors are not restricted.

## What Studio will not show {#protected}

In its document windows, links, Knowledge Search and Working Tree Review, Studio never reads, shows, writes or reveals the existence of a file whose path contains a protected name, anywhere in the project. The names are compared without regard to letter case:

- `.env` and every name beginning with `.env.`, including `.env.example`;
- names ending in `.pem`, `.key`, `.p12`, `.pfx`, `.jks`, `.keystore`, `.p8` or `.ppk`, and names beginning with `id_rsa`, `id_dsa`, `id_ecdsa` or `id_ed25519`;
- `.npmrc`, `.netrc`, `.pypirc`, `.git-credentials` and `.htpasswd`;
- the folders `.ssh`, `.aws` and `.gnupg`, and `.rdd`, the Toolkit's own folder;
- `.git`, `.hg`, `.svn` and `.bzr`;
- the temporary file of a save, `.rdd-save-` followed by 16 hexadecimal characters and `.tmp`;

and everything inside such a folder. A link to a protected file is shown as Blocked. `.gitignore` is not protected.

The rule covers those four parts of Studio only. Both views still show the name of any file or folder under `knowledge/`, a protected name included, but never its content. Studio itself uses `.rdd/`: it reads the project's manifest there and keeps its lock file, `studio.lock`, in it.

**This is a guard by name, not secret detection.** Studio does not look inside files for secrets. A file whose name is not on the list, such as a `config.json`, or a Knowledge document into which a token was pasted, is shown like any other. The list is closed: a file with a protected name cannot be shown even when it holds nothing secret.

## Searching knowledge {#search}

1. In the World, press the kite in the top-left corner of the page, named "Search knowledge". In the Workbench, press the key with that name and a magnifying glass in the title bar of the Knowledge window.

   The kite opens into a square sail with a search field. In the Workbench the search stands in the place of the tree.

2. Type what you are looking for, from 1 to 200 characters.

   Results appear as you type: folders and Markdown documents whose names contain the text.

3. To search the text of documents as well, tick **Also search inside Markdown documents**.

   Each document whose text matches gives one result, with its first matching line and the number of matching lines.

4. Choose a result.

   The planet turns to it: into a folder, or to the level where a document stands, with the document selected. A document that stands in neither city opens in the pinned window. In the Workbench, a folder is shown in the tree; a document opens beside the results, which stay.

5. Press Escape, or the sail's close button, to fold the search back into the kite. In the Workbench, Escape or the same key brings the tree back.

The search covers `knowledge/` only. It matches your text as written, without regard to letter case, never as a pattern. Protected files are never found, and a document over 1 MiB or that is not valid text is found by its name only. Nothing is indexed or stored.

A search reads at most 5,000 documents and 64 MiB, runs at most 2 seconds and returns at most 200 results, with the total counted. A search stopped by one of these limits, or made while what Studio shows is not up to date, says that its results are partial.

```visual
id: VA-16
kind: screenshot
purpose: Search
shows: The search sail with a query and its results, with the option to search inside Markdown documents ticked
caption: Searching knowledge.
alt: The search panel with a query and a list of matching folders and documents.
```

## Next steps {#next}

- [Terminals, commands and review](/docs/studio/terminals/): running the agent and reviewing changes.
- [The visual world](/docs/studio/visual-world/): what each object stands for.
- [Record formats](/docs/reference/records/): the formats of the records a document can hold.
- [Fundamental and Ongoing knowledge](/docs/concepts/knowledge/): what belongs in each layer.
- [Troubleshooting](/docs/reference/troubleshooting/): when Studio does not behave as described.
