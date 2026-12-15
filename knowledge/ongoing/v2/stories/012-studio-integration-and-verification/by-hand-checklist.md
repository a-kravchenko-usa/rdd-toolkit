# 012-studio-integration-and-verification: by-hand checklist (BH-01 to BH-11)

Story v2/012, slice 10 (FR-014, plan §3, SC-006). **A draft until slice 13**: it is run by the Product Owner, on the **final candidate's** installation, in Google Chrome (primary) and, where practical, Safari. The agent drives no browser and records no item it was not told passed. Every browser not named in a record is unverified.

## Before you start

The agent prepares these in slice 13 and gives you the exact paths, digest and commands in its hand-over (nothing below is run by the automated checks on your behalf):

1. **The installation.** The final candidate's tarball (SHA-256 recorded for it) is installed offline into its own folder, outside this repository, for example:
   ```bash
   npm install --global --prefix "$HOME/rdd-experiment/prefix" /path/to/rdd-toolkit-<version>.tgz
   export PATH="$HOME/rdd-experiment/prefix/bin:$PATH"
   rdd --version
   ```
2. **A new synthetic project** under your home directory (not under a temporary folder), initialized by the installed command: `rdd init --agent claude-code`. It holds two versions (`v1` `Released`, `v2` `In Development`), three Stories at different stages (one of them with a task list of checked and unchecked parent slices) and both registries per version. No real project, and never Clutchbook, is used.
3. **The hostile fixture** on disk: `apps/studio/test/fixtures/terminal/hostile-output.mjs` of this repository (test data, not shipped in the package). `node <repository>/apps/studio/test/fixtures/terminal/hostile-output.mjs --list` prints its 28 cases.
4. **Your clipboard:** copy a recognizable word (for example `CLIPBOARD-SENTINEL`) before BH-10.

Start Studio with `rdd studio` inside the synthetic project, and keep that terminal visible: BH-06 uses it.

## The items

| ID | Do this | You should see | Covers |
|---|---|---|---|
| BH-01 | Open the address that `rdd studio` printed. Then open the **same** address again in a new tab. | The page shows the project's name and "Connected", and the address bar no longer holds the launch key. The second use of the address is refused (a plain refusal page, no session). | `Q-007`, FR-004 |
| BH-02 | In another terminal window, run `rdd studio` again in the same project. | The second launch fails and names the running Studio; the first Studio still works. | `Q-007` |
| BH-03 | Open the browser's developer tools: Application (Storage), Network. | No service worker; no request to any other origin; the session cookie is `HttpOnly`, `SameSite=Strict`, path `/`. | `Q-007`, FR-005 |
| BH-04 | Switch the system between light and dark appearance; reload the page. | The page follows the appearance and keeps working after the reload. | `Q-007` |
| BH-05 | With VoiceOver on (Safari; Chrome where practical), focus the connection indicator and cause a disconnect and a reconnect. | The connection state is announced. | `Q-007` |
| BH-06 | In the terminal where `rdd studio` runs, press Ctrl-C. | That terminal prints that Studio stopped, and the page shows "Studio has stopped". | `Q-007` |
| BH-07 | Look at Records and both cities (Fundamental and Ongoing). Then, in another program, change one Story's stage cell in its hub and add an Issue row to a registry. | The versions, the Stories' stages, the checked slices and the open Issue and Release Blocker counts match the project; after your edit the page changes **without a reload**. | FR-007 |
| BH-08 | Open a Knowledge document, edit it and save. Then open a document under the `Released` version `v1`. | The save works and the file on disk holds the text; the `v1` document opens **read-only** and cannot be saved. | FR-009 |
| BH-09 | Open a terminal, type a command, press Ctrl-C during `sleep 30`, resize the window. | Typing works; Ctrl-C ends the command and the shell goes on; the terminal follows the resize. | FR-006 |
| BH-10 | **Hostile output.** In a Studio terminal run `node <repository>/apps/studio/test/fixtures/terminal/hostile-output.mjs` (every case), and then, if anything looks wrong, one case at a time (`... <case-name>`). Click the `https` link (`link-https`) and each of the other links. Then paste somewhere outside the browser. | The page does not navigate, open a window or change its title; **the clipboard still holds `CLIPBOARD-SENTINEL`**; nothing is drawn outside the terminal's frame; the imitated notice, status and project name are visibly **inside** the terminal; only the `https` link opens, on your click, in a **new tab**; the other links do nothing. | FR-012, AC-012, `Q-013`, `RB-004` |
| BH-11 | Use Knowledge Search (by a document's name and by words inside a document) and Working Tree Review on the synthetic project (it is not a Git repository: say what it shows; then, if you wish, make it one with your own Git and look again). | Search finds the documents and never a protected file such as `.env`; the tree says Git is unavailable when there is no repository, and, with one, lists exactly the changed files. | FR-010 |

## Recording the result

For each browser, write one JSON file naming **every** item (`"passed"`, `"failed"` or `"not-checked"`), for example `chrome-items.json`:

```json
{ "BH-01": "passed", "BH-02": "passed", "BH-03": "passed", "BH-04": "passed", "BH-05": "not-checked", "BH-06": "passed", "BH-07": "passed", "BH-08": "passed", "BH-09": "passed", "BH-10": "passed", "BH-11": "passed" }
```

Then tell the agent the browser, its version and the macOS version, and it runs (you may run it yourself):

```bash
node tools/distribution/dist/cli.js record-browser --sha256 <candidate digest> --evidence <raw evidence directory> --browser Chrome --version <version> --os-version <macOS version> --arch arm64 --result <passed|failed> --items chrome-items.json
```

An overall `passed` is accepted **only if every item passed**; an item that you did not check is `not-checked` and the overall result is then `failed`. A browser that is not recorded, or whose record is not all `passed`, is **unverified**, and the statement may not name it. A `failed` item is a finding: it is classified and corrected, or recorded, and it never appears as passed. Your results also go to `tests/status/TEST-STATUS-by-hand.md`.
