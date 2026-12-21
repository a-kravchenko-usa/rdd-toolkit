# 005-project-launcher — Technical Plan

**Status:** approved by the Product Owner on 2026-12-20 with clarifications (section 15). **Mode:** initial planning. **Inputs:** [01-spec.md](./01-spec.md) (approved 2026-12-20, `FR-001` to `FR-030`, `AC-001` to `AC-032`, decisions `D-1` to `D-5`), [01a-research.md](./01a-research.md) (`B-n`, `M-n`, `L-n`, `E-n`, `R-n`). Evidence classes below: **read** = read in this repository today, **tool** = observed on this Mac (macOS 27.2.1, arm64, Node.js 24.22.2, read-only commands only), **assumed** = reasoning not yet verified, **spike** = to be verified by the spike of section 10.4. Nothing was installed, built or created while planning.

This plan defines *how*. It does not decide the visual design (the mandatory Sandbox does, [section 12](#12-sandbox-brief)) and it does not decompose slices (`/rdd-tasks` does, [section 13](#13-delivery-boundaries-for-tasks) only gives boundaries).

## 1. Summary and classification

**What is built.** Seven parts, each with one owner module group:

| # | Part | Where it runs | Summary |
|---|---|---|---|
| A | **Launcher service** | inside a Studio instance | Creates, verifies, changes, repairs and removes one native launcher and its per-user record; answers the page's `launcher-*` messages. |
| B | **Native launcher** | the operating system | A macOS application bundle (in `~/Applications`) or a Linux desktop entry (in the user's applications folder), whose only job is to start the launch entry with fixed arguments. |
| C | **Launch entry** | a short-lived Node.js process, started by B | Reads the record, finds or starts the project's Studio, obtains a fresh single-use exchange, opens the browser, reports failures natively. |
| D | **Headless host** | a detached Node.js process, started by C when no Studio runs | Runs the unchanged `runStudio` with no terminal and no browser opening; reports readiness once, through a pipe. |
| E | **Re-entry channel** | inside a Studio instance | A user-private Unix socket that answers one question: "give me a fresh single-use launch exchange for this project" (decision D-2). |
| F | **Stop** | instance and page | An accessible, capability-protected, two-step stop with a truthful count of what ends (D-5). |
| G | **Page** | the browser | The launcher object, its creation and management interfaces, and the Stop control, following the approved Sandbox. |

**Surface area (Test Pyramid Gate):** *User-Facing Feature / Multi-Step Flow* that also touches persistence outside the project, native files and a security boundary. Required layers: typecheck, unit, component, integration, guard, and **6 deterministic scenarios** (the maximum of the 3 to 6 budget; [section 10.2](#102-scenarios)). Real double-clicks of a native launcher cannot run in an automated suite; they are verified by hand on the Product Owner's computers ([section 10.5](#105-verification-by-hand-and-evidence-tiers)).

**Not changed (by construction):** the handler, options, output and exit codes of `rdd studio` (`apps/cli/src/commands/studio.ts` is not edited); the request gate (`gate.ts`); the content security policy and response headers; the 64 KiB unauthenticated message bound; project containment; the single-use property of the launch credential; the one-instance-per-project kernel lock (`claim.ts`).

## 2. Governance coverage

### 2.1 Constitution (`AGENTS.md` §6)

| Invariant | How this plan satisfies it |
|---|---|
| Local-first | No cloud, database, account or network beyond loopback. The record is a per-user file; the channel is a local socket. |
| Version-control independence | No Git use anywhere in the launcher, the entry, the host or Stop. |
| Methodology authority | No methodology reasoning is added to application code. |
| Filesystem truth | State is read from the filesystem at each connect, at each management open and after each operation ([PD-9](#pd-9-state-is-read-from-the-filesystem)); never inferred from the record alone; missing is shown as missing. |
| Knowledge integrity | Nothing in `knowledge/` is touched. |
| Independent versioning | No methodology or Toolkit version rule changes. |
| Agent independence | No credential is stored, passed or managed; the launcher's environment carries one added variable (`PATH`, [PD-11](#pd-11-environment-of-a-launcher-started-studio-d-4)). |
| Shared Core | The initialized-project check uses Core's `readProjectManifest`; no business logic is duplicated into the CLI. The CLI is not touched. |
| **Project isolation** | **Two additions, below (2.2 and 2.3).** Nothing is written inside the project by any launcher operation ([FR-025](./01-spec.md#safety-platform-and-statements)); the existing `.rdd/studio.lock` is the only project file a launched Studio touches, as today. |
| Sandbox isolation | The Sandbox candidates live in `apps/sandbox/` only; production code imports nothing from it (existing guard). |
| Distribution integrity | One package, no new dependency, no script; new modules and icon assets are declared in the contract ([PD-15](#pd-15-distribution)). |
| Presentation deliverables | The object's drawing is a presentational component with props and handlers and no machine capability; it is not part of the public Documentation or a presentation release. |
| Open-source accessibility | Built-in icon artwork is original, first-party and MIT; no third-party glyph set is added. |

### 2.2 Decision D-1: the constitutional exception (exact text, and when it is applied)

The Product Owner approved option A with the wording proposed in the specification. Its **exact text**, to be appended to the *Project isolation* invariant of `AGENTS.md` §6 (the rule and the existing temporary-resources exception stay as they are):

> **Exception: Studio-created project launchers.** On the user's explicit request in Studio, Studio may create, change and remove one launcher for the current project (a native application launcher with its icon, in the one fixed per-user location of its platform, a directory that Studio may itself create, as that single directory only, by one non-recursive operation when it does not exist and its parent does, without following a link) and a per-user record of it, outside the project, for a capability that is named in the Fundamental Knowledge together with the files it makes, how it verifies that it made them, and the guards that hold it. It changes nothing inside the project, holds no credential, acts only on items it verifies as its own, never overwrites or removes anything else, and never uses elevated privileges. It gives Studio no right to read or change anything else outside the project boundary, and weakens no other rule of this section.

**Amended and approved 2026-12-20 (Product Owner):** the parenthesis read "in one of a closed list of per-user locations" when P-1 was first approved; it now reads "in the one fixed per-user location of its platform, a directory that Studio may itself create, as that single directory only, by one non-recursive operation when it does not exist and its parent does, without following a link". The Product Owner approved this wording on 2026-12-20, so P-1 stands for it. The amendment narrows the location and names the one directory creation P-8 allows.

**Sequence (AC-032).** A constitutional text is the Product Owner's alone. Approving this plan approves the text above. It is applied to `AGENTS.md` as the **first act of Implement**, before any code that writes outside the project or opens the re-entry channel is built, exactly as Story `v2.1/011` did (its plan PD-2); a guard then fences the modules that may write there ([section 10.6](#106-assertion-and-guard-changes-to-be-approved-with-this-plan)). The Fundamental text that the exception requires (the files made, how they are verified, the guards) is written at Reconcile, as in that precedent; until then this plan section and the hub are the Story-level record.

*Reading the record* at each Studio start (one path, to learn whether to open the re-entry channel, [PD-3](#pd-3-the-re-entry-channel-d-2)) is part of "a per-user record of it" and is covered by the same exception; it reads nothing else outside the project.

### 2.3 Decision D-2: the re-entry channel and the temporary-resources clause

The channel is a **local socket in a private folder in the operating system's temporary directory**, made and removed by Studio: it falls under the existing exception "Studio-owned private temporary resources" ("folders, files and local sockets that only the current user can read"), which requires the capability to be **named in Fundamental Knowledge** with its resources, how they are removed at every ending and after an abnormal ending, and the guards. The precedent is `reporting/socket.ts` (Story `v3/006`, exception `E-1`) and `attachments/tree.ts` (Story `v2.1/011`). This plan names them in [PD-3](#pd-3-the-re-entry-channel-d-2) and [section 7](#7-data-and-persistence-declarations); Reconcile writes them into Fundamental. No amendment beyond D-1 is needed. The guard that lists the only modules that name the temporary directory gains exactly one module (`server/launcher/reentry.ts`).

### 2.4 Registers

No Issue is registered by this plan. `Q-027` (a command an agent launched outside a terminal survives Stop) is **disclosed** in the Stop confirmation ([FR-022](./01-spec.md#lifecycle)). `Q-053` (the package statement lags the Linux Beta) is **not widened**: the new disclosure states the launcher's own platform scope and says nothing more about Linux Studio. `Q-022` is the precedent for NFR-6; sizes are recorded, not fixed. No `Known Behavior` decision applies. No Show-Runner profile exists (`knowledge/fundamental/show-runners/` is absent), so no review is required.

## 3. Architecture

```
 double-click / app menu
            │
   ┌────────▼─────────┐  fixed text, 3 literals (node, entry, key)     [B] native launcher
   │ shim (sh)        │  exec node entry.js launch <key>
   └────────┬─────────┘
   ┌────────▼─────────┐  reads the per-user record, checks the project  [C] launch entry (short-lived)
   │ entry.js launch  │──────────────────────────────────────────────┐
   └───┬──────────┬───┘                                              │ native message on failure
       │ connect  │ no answer: spawn detached                        │ (osascript / notify-send / log)
       │          └───────────────┐
       │                 ┌────────▼─────────┐  runStudio({open:false}),  [D] headless host
       │                 │ entry.js serve   │  one status line, then silent
       │                 └────────┬─────────┘
   ┌───▼──────────────────────────▼───────────┐
   │ Studio instance  ── [E] re-entry channel │  <tmp>/rdd-e-<uid>/<rootkey>.s  (0700 folder, 0600 socket)
   │  fresh single-use exchange  ◄── "enter" ─┘
   └───┬──────────────────────────────────────┘
       │ address http://127.0.0.1:<port>/launch?key=<fresh key>
       ▼
   entry opens it: /usr/bin/open (macOS) or /usr/bin/xdg-open (Linux)  →  the user's default browser
```

**One path for both cases.** Even when the entry has just started a Studio, it enters it through the re-entry channel; the original launch credential of a headless host is never printed, stored or used (it stays in that process's memory, unknown to anyone). This removes a second code path and makes "start" and "re-enter" identical afterwards.

**Where the code lives (`apps/studio/`, no new workspace, no new dependency):**

| Directory | Contents | Runs in |
|---|---|---|
| `src/server/launcher/` | `service.ts` (state, create, change, repair, remove), `record.ts` (per-user location, read, atomic write), `native-macos.ts`, `native-linux.ts`, `png.ts`, `name.ts`, `tools.ts` (the only runner of programs here), `reentry.ts` (the channel), `connection.ts` (the page's `launcher-*` messages), `stop.ts` | the instance |
| `src/launch/` | `entry.ts` (executable root, runs `main` with real dependencies), `main.ts` (testable), `host.ts`, `messages.ts` (the fixed failure texts), `shim.ts` (the fixed shim text and its renderer, used by both the writer and the verifier) | the entry and host processes |
| `src/shared/launcher.ts` | the record's shape and strict parser, message shapes and limits, the name rule, shared by server, page and entry (no I/O) | all |
| `src/page/launcher/` and `src/page/stop/` | controller, protocol, words (the strings), markup wiring | the page |
| `src/launcher-assets/` | the built-in icons (PNG), copied to `dist/launcher-assets/` by the build | package |

## 4. Technical decisions

Each decision has a number (`PD-n`) for the tasks and the guards. Decisions that need the Product Owner are listed in [section 14](#14-decisions-for-the-product-owner).

### PD-1. The launch entry is an internal module, not a command

The native launcher runs `node <entry.js>` where `entry.js` is `dist/launch/entry.js` of the **installed Toolkit**, located by the creating Studio from its own module URL (resolved to a real path) and recorded. It is **not** an `rdd` subcommand, appears in no help, and does not change the CLI's surface ([FR-017](./01-spec.md#launch-behavior) is met by not touching `apps/cli`). Alternatives considered: *a hidden option of `rdd studio`* (changes the command's parse surface); *a public `rdd launch`* (new documented surface the Product Owner did not ask for); *running `rdd studio --no-open` and parsing its output* (puts a credential into a file or pipe the launcher would own, contradicts AC-014, and cannot reach a running Studio at all).

**Consequence for distribution:** `dist/launch/entry.js` is not reachable from `bin/rdd.js`, so the closure check must admit it as a **second declared root** ([PD-15](#pd-15-distribution)).

### PD-2. The headless host runs `runStudio` unchanged

`entry.js serve <root>` calls `runStudio` with `open: false`, the same `report`/`signal`/`onForcedEnding` seams the CLI uses, with the same signal semantics (first signal graceful, second forced, exit 0 after a requested stop, 1 on a failure). It is started by the entry with `detached: true` (its own session; no controlling terminal), `stdio: ["ignore", "pipe", "ignore"]`, the environment of [PD-11](#pd-11-environment-of-a-launcher-started-studio-d-4), and `unref()`.

**Readiness is one line.** On `ready` the host writes `{"s":"ready"}` to descriptor 1 and closes it; on a start result other than `stopped` it writes `{"s":"failed","class":"<class>","pid":<n>}` (`pid` only for `already-running`) and exits. It never writes again, so a launcher that has exited cannot break it (a write error is swallowed). No launch address, credential, path or message text ever crosses this pipe. The entry waits at most 15 s ([NFR-3](./01-spec.md#8-non-functional-requirements), candidate).

**A concurrent start is not a failure.** Two quick double-clicks start two hosts; the kernel lock lets one win and the loser reports `already-running`. The entry then keeps trying the re-entry channel within its 15 s bound (a bounded loop, at most one new host per 2 s) instead of reporting; only if the channel never answers does it report *unresponsive holder* with the process identifier from the lock record. Pressing Stop and double-clicking at once behaves the same way (the lock is released within the 7 s shutdown bound).

**A host that no page can reach is ended by the launch that started it** (spec edge case): if the browser cannot be opened and this very launch started the host (it holds the `ChildProcess`), it sends that process `SIGTERM` (orderly shutdown) and reports the failure. A Studio that was already running is never signalled by a launch ([FR-024](./01-spec.md#lifecycle)).

### PD-3. The re-entry channel (D-2)

**What it is.** A Unix-domain socket that answers exactly one operation. It exists **only while a launcher record exists for the project** (see the decision in section 14, P-4): a Studio started without a launcher has no new surface at all.

**Where.**

```
<realpath of the temporary directory>/rdd-e-<uid>/          0700, owned by the user, a real directory
    <rootkey16>.s                                            0600, one Unix socket
```

`rootkey16` is the first 16 hexadecimal characters of the SHA-256 of the canonical project root. The short names keep the socket path within the 103-byte limit the existing `reporting/socket.ts` already respects (`/private/var/folders/xx/<30>/T/` is about 49 characters, so the path is about 78); a path that would be longer makes the channel *unavailable* for that instance, and the launcher then reports it ([FR-020](./01-spec.md#launch-behavior), class *unresponsive holder*). The folder is checked exactly as `attachments/tree.ts` checks its root (not a link, the user's, no group or other permission); anything else leaves the channel unavailable and nothing is changed or taken over.

**When it is opened and closed.** After the kernel lock is held and the port is bound, before the instance reports ready: so a launcher that sees "ready" can enter. A leftover socket file of the same key is removed first (safe: this instance holds the project's kernel lock, so no other Studio of this project exists; the file is verified as a socket of the user before it is unlinked). It is closed and removed on every ending the instance controls, in the owned-resources order, and removed by a forced ending too. After a `SIGKILL` the socket file remains (an inode, no content) until the next Studio of the same project replaces it or the system's cleaner removes it; this is stated in Fundamental. The empty folder is removed when empty (`ENOTEMPTY` ignored).

**Cleaner risk (assumed).** macOS clears old files in the per-user temporary area. A long-lived Studio's socket could disappear while it runs. Mitigation: a watchdog on the existing heartbeat tick (once a minute) `lstat`s the socket; if it is gone or is not the same inode, the channel is re-created. Verified by a test that deletes the file under a running instance; whether the system's cleaner actually does this is **not** claimed.

**The protocol.** One request line, one reply line, then the connection closes. Bounds: request at most 1 KiB, 2 s to complete, at most 8 connections at once, a token bucket of 8 then 4 a second for the whole socket, at most **4 outstanding unused keys**, each valid **30 s**.

```
→ {"v":1,"op":"enter","root":"<canonical root>"}\n
← {"v":1,"ok":true,"address":"http://127.0.0.1:<port>/launch?key=<43 chars>","instance":"<16 hex>"}\n
← {"v":1,"ok":false,"reason":"wrong-project|busy|stopping|no-peer-check"}\n
```

Anything that is not exactly that request (a different key set, a different `v`, an unknown `op`, an oversized or slow line) is closed without an answer. `root` must equal the instance's canonical root byte for byte (a hash collision of two projects is therefore harmless). The reply carries a credential and never anything else: no pid, no path, no project content.

**Threat analysis (the item the specification assigned to Plan).**

| Threat | Analysis | Result |
|---|---|---|
| A web page (any origin) reaching the channel | Browsers cannot connect to a Unix socket; the loopback server and its gate are untouched. | Not possible. |
| Another local user | Needs to traverse the user's `0700` folder; the socket is `0600`. On macOS socket-file permissions are not relied on; the folder is the barrier. | Refused by the operating system. |
| A program holding only the session cookie (the cross-port cookie case that the terminal capability exists for) | Typically another user's or an unrelated process; it cannot reach the folder. If it is the *same user's* process it falls under the stated non-guarantee below. | Closed, as for terminals today. |
| A **same-user** process | It can already run any command as the user, read the project and the browser's data, and start a shell without Studio. It can now also ask for an exchange. **No privilege is gained that the same user did not already have.** It is a named non-guarantee, not a claim. | Stated, not closed. |
| A confined same-user program (a sandboxed application) that can reach the temporary folder but cannot run commands | It could obtain an exchange and so the capability. **A new exposure, narrow, only while a launcher exists.** | Stated in Fundamental and in the disclosure; not closed. |
| The key in a process list | The entry passes the address to `/usr/bin/open` or `xdg-open` as an argument, as Studio does today (BR-10). On Linux a browser may keep the address in its own arguments; therefore on Linux the key is accepted **only over a loopback connection owned by the user** (the existing `peer.ts` kernel-table check, applied to entry keys); if the tables cannot be read the channel answers `no-peer-check` and nothing is issued. | Same residual as today, bounded by one use and 30 s. |
| Flooding | The bounds above; an unauthenticated flood costs one short connection each; the outstanding-key cap stops key exhaustion of the credential set. | Bounded; availability against a same-user flood is not claimed. |
| Replay / theft of an old reply | Single-use, 30 s, held in memory only; the launcher stores nothing. | Same as the launch credential. |

### PD-4. Credentials, sessions and the capability become additive sets

Today `Credentials` holds one launch credential and **one** session digest (a second `consumeLaunch` would replace it and lock an open page out), and `TerminalCapability` holds one ticket slot and one capability. A second page needs more. The extension is **additive**: the original launch credential, its single use, its ticket and its capability behave byte for byte as before (every assertion of `session.test.ts`, `terminal-capability.test.ts`, `gate.test.ts`, `server.test.ts` stays as it is).

| Change | Detail |
|---|---|
| `Credentials` | A bounded set of **entry keys**: `issueEntry()` returns a 256-bit key; `matchesUnusedLaunch` accepts the initial credential or an unused, unexpired entry key; `consumeLaunch` consumes whichever matched and **adds** a session digest. **Sessions are a set of at most 16** (the oldest is evicted by the 17th). The gate is not edited: it still asks `matchesUnusedLaunch` and `matchesSession`. |
| `TerminalCapability` | A map of **entry tickets** (at most 8, 30 s, single use, each bound to its own exchange). Claiming an entry ticket **generates a new capability** (256 bits), keeps only its digest in a set of at most 16 (**least recently verified is evicted**), and returns the plaintext once. `verify` accepts the original or any in the set. |
| Old capabilities | **Kept, not revoked.** A tab that is open keeps working and can reconnect; a launch never silently disables an earlier page. Example: the user has Studio open in Safari, quits Safari, double-clicks the launcher and gets Chrome. Chrome receives its own capability. If they reopen Safari, its stored capability still works. |
| Page | `capability-store.ts` is unchanged: a page that follows an entry exchange stores the capability it receives under the same key, overwriting that origin's earlier value. |

*Alternative rejected:* keep one capability and retain its plaintext in memory for the instance's life so any re-entry can receive it. This abandons "plaintext erased after its one delivery" for every instance and makes the capability a long-lived secret held in a readable place.

### PD-5. Stop is a two-step, server-verified request (D-5)

Messages on the authenticated channel, prefix `{"type":"studio-stop`:

```
page → {"type":"studio-stop-ask"}
srv  → {"type":"studio-stop-summary","terminals":n,"agents":n,"busy":n,"ticket":"<32 hex>"}
page → {"type":"studio-stop","ticket":"<32 hex>"}
srv  → {"type":"studio-stop-accepted"}     (then the orderly shutdown begins)
srv  → {"type":"studio-stop-summary", … new ticket …}   (the counts changed: ask again)
```

* **Counts.** `terminals` = running sessions; `agents` = running sessions that a command started with an agent (`SessionItem.agent`); `busy` = running sessions **without** an agent whose `idle()` is not `"idle"` (the existing rule that makes Close ask for confirmation). Computing them is bounded to 3 s overall; a session whose idleness is unknown counts as busy (the same conservative rule as Close).
* **Race ([FR-022](./01-spec.md#lifecycle)).** The ticket stands for the **set of running terminal session identities** the user saw (the summary also carries the three counts for display). At `studio-stop` the server recomputes the set of identities; the same set → accepted; a different set (a terminal appeared, ended, or one was replaced by another so that the total is unchanged) → the new summary is sent and **nothing stops**. A change in a session's agent or busy classification with the same identities also yields a new summary. A stale or foreign ticket is handled the same way (a new summary), not as an attack. A malformed message is refused and closes the connection (1008), as every other message.
* **Authorization.** Both messages need the capability of that connection (the same rule as terminals, documents, search and the working tree): a cookie alone gets `refused` and 1008.
* **What stop does.** It resolves a promise that `runStudio` races with the existing signal abort: the same `disposeAll(7 s)` as a signal (terminals first), the result `{ status: "stopped" }`, the channel's close code 4001 (every page shows "Studio has stopped"). In a terminal-started Studio the command prints `Studio stopped.` and exits 0 through the **existing** `stopped` branch; `studio.ts` is not edited.
* **All or nothing.** There is no per-terminal stop in this path.
* **Confirmation behavior** (the page, [section 6](#6-page-plan)): with any running terminal, initial focus is **Cancel**, Enter and the backdrop do not stop, Escape cancels; the destructive button is a separate, named control. With none, a plain confirmation.

### PD-6. The per-user record

**Location** (per user, outside every project; the operating system's own convention):

| Platform | Folder |
|---|---|
| macOS | `~/Library/Application Support/RDD Toolkit/launchers/<rootkey>/` |
| Linux | `$XDG_DATA_HOME/rdd-toolkit/launchers/<rootkey>/` when `XDG_DATA_HOME` is an absolute path, otherwise `~/.local/share/rdd-toolkit/launchers/<rootkey>/` |

`rootkey` is the first 32 hexadecimal characters of the SHA-256 of the canonical root (128 bits). **The folder name enforces BR-1** (one launcher per project and user): creating the folder with an exclusive `mkdir` is the claim. Folders are `0700`, files `0600`, the folder's parent chain is checked (not a link, the user's) before anything is written.

**Files.** `record.json` (the record, strictly validated on read: exactly the fields below, bounded, no unknown key); `icon.png` (the chosen icon, always a PNG copy, so the Linux `Icon=` has an absolute path that does not depend on the Toolkit's location, and the macOS bundle is rebuilt from it); `creating` (a transient marker present only while a creation or a rebuild is in progress, holding the identifier and the staged item's name; it is **not** part of the record). `record.json` is written **last** (to a temporary name, then published with an exclusive link), after the native launcher is in place and verified, so a crash leaves no record that claims a launcher that is not there.

**Fields of `record.json` (exactly [FR-025](./01-spec.md#safety-platform-and-statements)'s list):**

```json
{ "format": 1, "id": "<32 hex>", "root": "<canonical root>", "name": "<name>",
  "icon": { "kind": "default|builtin|upload", "id": "<built-in id, only for builtin>" },
  "item": "<file or bundle name inside the fixed folder of PD-16>",
  "node": "<absolute path, PD-17>", "toolkit": "<absolute real path of entry.js>",
  "path": "<the executable search path>", "created": "<YYYY-MM-DD>" }
```

For a Homebrew Node.js recorded by its stable path ([PD-17](#pd-17-the-recorded-nodejs-path-amended-2026-12-20)) there is one further field, `"nodeMajor"`. No credential, token, session, capability, port or launch address ever appears (a guard scans the module for the words). `path` is the creating Studio's `PATH` reduced to absolute entries without control characters, at most 64 entries and 4 KiB. The launcher's log (Linux only, [PD-12](#pd-12-failures-without-a-terminal)) lives at `${XDG_STATE_HOME:-~/.local/state}/rdd-toolkit/launcher.log` (0600, truncated when over 64 KiB, paths of the user's own project and launcher only).

**What a Studio writes in the user's tree, in all** (this list is what Fundamental will state): the launcher item in the one fixed folder (PD-16); the per-user folder above; the socket folder in the temporary directory; on Linux the log. Nothing else.

### PD-7. The macOS bundle form (decision rule, spike required)

**Form A (planned default): a script bundle.**

```
<Name>.app/Contents/Info.plist
<Name>.app/Contents/MacOS/launch        0755, a fixed /bin/sh text (identical for every launcher but three quoted literals)
<Name>.app/Contents/Resources/icon.icns
```

`Info.plist` carries `CFBundleName`, `CFBundleDisplayName` (the user's name, XML-escaped), `CFBundleExecutable` = `launch`, `CFBundleIconFile`, `CFBundlePackageType` = `APPL`, `LSUIElement` = `true` (no Dock item while it runs), a bundle identifier derived from the launcher's identifier, and the marker `RDDLauncher` = `1:<id>`. The shim holds **no user text**: only three single-quoted literals (`'` is written `'\''`), the absolute Node path, the absolute entry path and the rootkey (hex). It tests `[ -x "$NODE" ]` and `[ -f "$ENTRY" ]`, shows a fixed native message through `/usr/bin/osascript` if either is missing, and otherwise `exec`s `"$NODE" "$ENTRY" launch "$KEY"`. Everything else (the record, `PATH`, the project, Studio) is the entry's job, in Node, where it is testable. Because the shim is a pure function of the record, **"altered" is decided by comparing the installed shim's bytes with the shim rendered from the record**, plus the plist marker.

**Form B (fallback): an applet from `/usr/bin/osacompile`** with the same fixed behavior and an ad hoc signature produced by the tool, whose `Info.plist` is edited and re-signed with `/usr/bin/codesign`.

**Decision rule, fixed now so that the spike does not reopen the plan:** use **A** if the spike shows, on the Product Owner's Mac, that A (1) launches by double-click without a Gatekeeper or XProtect prompt when it was written by a process of the user and is not quarantined, (2) shows no persistent Dock item, (3) lets a detached child survive the launcher's exit, (4) shows the user's name at least as well as B does (criterion S-4 below, an observation, not a pass/fail on exact display). Use **B** if A fails (1) to (4) and B passes. If **neither** passes (1) to (3), **implementation stops and the Product Owner decides** (a deviation is never made silently). Unusual characters that the operating system does not display as typed are accepted behavior (section 15), not a stop condition. Signing: A is not signed unless the spike shows it must be; if it must, `codesign --force --sign -` is added to the staged build.

**Display name and file name.** The bundle's file name is a sanitized form of the name (Unicode letters and digits, space, `-`, `_`, `.` kept; every other character, including `/`, `:` and control characters, becomes `_`; no leading dot; at most 60 characters; if nothing remains, `RDD Studio`); the name the user typed is carried in `CFBundleDisplayName` and `CFBundleName`. Native naming restrictions are accepted (section 15): the user's name is preserved inside Studio and in the record, the sanitized file name is the only native adaptation, and **how Finder, Launchpad, Spotlight and the Dock display unusual characters is observed, stated in the disclosure as the system's behavior and is not a release blocker** (research M-3 to M-7 are reported, not official); it is spike observation S-4.

**Icon.** From `icon.png`: `sips -z` writes the iconset sizes not larger than the source (16, 32, 128, 256, 512 at 1x and 2x), then `iconutil -c icns`, all in a private folder under the per-user launcher folder (never in the temporary directory, so no new temporary resource), removed at the end.

### PD-8. The Linux desktop entry

`<fixed applications folder (PD-16)>/rdd-<sanitized name>.desktop` (or `rdd-<id8>.desktop` when the sanitized name is empty), `0755`, containing exactly:

```
[Desktop Entry]
Type=Application
Version=1.0
Name=<name, with \ written \\>
Comment=Opens this project's RDD Studio
Exec="<node>" "<entry>" launch <rootkey>
Icon=<absolute path of icon.png in the per-user folder>
Terminal=false
StartupNotify=false
Categories=Development;
X-RDD-Launcher=1:<id>
```

`Exec` quoting follows the Desktop Entry Specification's two layers (the string escape for `\`, then the argument quoting that escapes `"`, `` ` ``, `$`, `\`, with `%` written `%%`); a path with a control character is refused. The encoder is a pure function checked against an **independent parser** in the tests, with hostile paths. The writer publishes with an exclusive hard link (`link` fails if the name exists), so a collision never overwrites. **Locations:** `menu` = `${XDG_DATA_HOME:-~/.local/share}/applications`; `desktop` = `~/Desktop`, offered only if it exists as a real directory the user can write. On the Desktop, after the write, `gio set <file> metadata::trusted true` is run when `/usr/bin/gio` exists; failure or absence is reported with the one remaining step ("Allow Launching"), and the menu location stays the dependable one ([L-3](./01a-research.md#3-linux)).

### PD-9. State is read from the filesystem

`state()` is computed at page connect, when management opens and after every operation, by one bounded reading: the record (strictly parsed), the launcher item (`lstat`, never following a link), its marker, a byte comparison of the rendered shim or desktop entry, the `icon.png` digest against a digest kept in the marker line, and whether `node` and `toolkit` still exist and are executable or readable. Results, never inferred: `none` (no record and no `creating` marker), `present`, `needs attention` with one reason (`missing`, `altered`, `outdated`, `unfinished` = a `creating` marker without a record, `unreadable`), `unavailable` (platform or capability), and `working` (an operation under way, set by the service while it runs). A launcher that cannot be verified is never `present`. **Studio never searches the disk for a moved launcher.**

**Change operations are atomic by rebuilding.** Rename, change icon and repair build a complete new item in a hidden staging name in the **destination folder** (same file system, so the final step is one `rename`/`link`), verify it, swap it in, and remove the old item only after the new one is verified; the old one stays if any step fails. On macOS a directory swap is two renames; a crash between them leaves a hidden `.old` item carrying the marker, which the next state reading restores or removes. **Create** claims the per-user folder (exclusive `mkdir`), writes `creating`, stages, publishes without overwriting, verifies, then writes the record and removes `creating`. **Remove** asks for confirmation, then for each of {launcher item, icon, record folder} verifies the marker and identity **before** deleting that item and leaves, and reports, anything that does not match (the record and icon are still removed; a foreign item at the launcher's path is never touched).

### PD-10. The uploaded icon

* **Transfer.** Pieces of 256 KiB over the authenticated channel, one transfer at a time, one binary frame kind (page to server **19**, following the existing 16, 17 and 18) and three text messages (`launcher-icon-begin`, `launcher-icon-end`, `launcher-icon-cancel`); the page reads the file in pieces exactly as image attachments do. The server holds the bytes in memory only until validation (5 MiB at most) and stores them only when a create or a change succeeds.
* **Validation, before any system tool sees the bytes** ([FR-026](./01-spec.md#safety-platform-and-statements)): the 8-byte PNG signature; the chunk chain read from the first chunk to `IEND` with every length, type and **CRC checked**; `IHDR` first, width equal to height, 256 to 4,096 inclusive; no `acTL` (animated icons are out of scope); `IEND` last with **no trailing bytes**; total length at most 5 MiB (candidate figures, adjustable by the Product Owner). A failure names a reason class (*not a PNG*, *not square*, *too small*, *too large*, *too many bytes*, *incomplete*, *animated*) and stores nothing. A 4,096 square image expands to at most 64 MiB in `sips`; this bounds the decoder's work.
* **Built-in icons** are validated by the same function in a test, so a shipped asset can never be one the validator refuses. The default is built-in id `default`.
* **The page's picture.** A chosen file is shown by `createImageBitmap(file)` drawn to a canvas, because the content security policy allows images only from the page's own origin (a `blob:` address would break it); **assumed to be unaffected by the policy and verified in Chromium and WebKit by a test**. After a reload the uploaded icon's face comes from the server in pieces of 256 KiB (server to page kind **4**) and is drawn the same way.

### PD-11. Environment of a launcher-started Studio (D-4)

At creation Studio records `node` = the path of its own `process.execPath` as [PD-17](#pd-17-the-recorded-nodejs-path-amended-2026-12-20) says, `toolkit` = the real path of `launch/entry.js` beside it, and `path` = its own `PATH` as reduced in PD-6. At launch the entry starts the host with the environment **it inherited from the graphical session, with `PATH` replaced by the record's `path`**, and nothing else added or removed; no shell and no startup file runs. Consequences, as decided: the agents (`claude`, `codex`) are found by that `PATH`; variables the user exports only in interactive rc files are absent in terminals of such a Studio (the management interface and the Documentation say so); a Node version manager that switches versions makes the record *outdated* ([FR-013](./01-spec.md#management)) until the user repairs from a Studio started again from a terminal.

**Known limitation, not a decision:** if a terminal-started Studio runs with a custom `TMPDIR` that the graphical session does not have, the entry looks for the channel in another folder and reports *unresponsive holder* (with the process identifier) instead of re-entering. The record deliberately holds no `TMPDIR` ([FR-025](./01-spec.md#safety-platform-and-statements)'s exact field list). Stated in Fundamental and in troubleshooting.

### PD-12. Failures without a terminal

Messages are fixed strings in `launch/messages.ts` (one file, so the Documentation and the tests read one source). They may include the project's directory name and the launcher's name as data, never a stack trace, a credential, or another path. macOS: `/usr/bin/osascript` with a fixed script that receives the text as an argument (`on run argv`), so the text is data. Linux, in order: `notify-send`, `zenity --error`, `kdialog --error` (absolute `/usr/bin` paths, the first that exists), else the log line and nothing else; the limitation is stated ([L-4](./01a-research.md#3-linux)).

| Class | Raised by | Next step named |
|---|---|---|
| `node-missing`, `toolkit-missing` | shim (fixed text) | Open Studio from a terminal and repair the launcher |
| `record-missing`, `outdated` | entry | Remove and create the launcher again, or repair it from Studio |
| `project-missing`, `project-moved`, `not-initialized` | entry | The project is not where the launcher expects it; create a new launcher from Studio at the new place |
| `studio-failed` (+ Studio's reason class) | host report | Run `rdd studio` in the project for the full message |
| `not-ready` (15 s) | entry | Try again; if it repeats, run `rdd studio` |
| `unresponsive-holder` (+ pid) | entry | Studio holds the project but does not answer; end process *N*, then try again |
| `no-graphical-session` (Linux) | entry | Start from the desktop |
| `browser-open-failed` | entry | Open the address from a terminal with `rdd studio` |
| `reentry-unavailable` | entry | A cause class (no peer check, folder not usable) |

### PD-13. Platform gating

The object is offered when `process.platform === "darwin" && process.arch === "arm64"`, or `process.platform === "linux"` on `x64` or `arm64`. On anything else it says *unavailable* with the reason class *platform*. Creation additionally verifies, and says which is missing and writes nothing: on macOS `/usr/bin/sips` and `/usr/bin/iconutil`; on Linux a graphical session (`DISPLAY` or `WAYLAND_DISPLAY` in Studio's environment) and, on both platforms, the one fixed folder of [PD-16](#pd-16-the-fixed-location-fr-006-amended-2026-12-20), which must be a real directory (not a link) and writable by the user, or be absent with its parent present, in which case Studio makes exactly it (PD-16). There is no per-location offer: the interface has no location control.

### PD-14. Programs Studio runs for the launcher ([FR-027](./01-spec.md#safety-platform-and-statements))

One module, `server/launcher/tools.ts`, runs programs, from a closed table of absolute paths, with a fixed argument list per operation, `shell: false`, a per-run bound (10 s), no standard stream, an environment that is **empty except for a fixed allow-list** per tool (now none: the only tool that needed one, the Desktop trust tool, is removed), and every started program owned by the instance (ended at shutdown, killed on a forced ending).

| Platform | Tool | Operation | Environment passed |
|---|---|---|---|
| macOS | `/usr/bin/sips` | resize the icon | none |
| macOS | `/usr/bin/iconutil` | assemble `.icns` | none |
| macOS | `/usr/bin/open -R <path>` | reveal | unchanged (like the existing opener) |
| macOS (only if the spike requires it) | `/usr/bin/codesign`, `/usr/bin/osacompile` | form A signing or form B | none |
| Linux | `/usr/bin/xdg-open <folder>` | reveal | unchanged |

The **launch entry** (a separate, short-lived process, not Studio) additionally runs `/usr/bin/open <address>` or `/usr/bin/xdg-open <address>` to open the browser, `/usr/bin/osascript` or `notify-send`, `zenity`, `kdialog` to show a failure, each with fixed arguments. The statements ([FR-030](./01-spec.md#safety-platform-and-statements)) distinguish "programs Studio runs" from "programs the launcher's own process runs"; the help text's sentence "Studio starts no program except …" is corrected accordingly ([section 10.6](#106-assertion-and-guard-changes-to-be-approved-with-this-plan)).

### PD-15. Distribution

* **Inventory:** every new compiled module (about 20), `dist/launch/entry.js` as a declared root, and the built-in icon PNGs (their number is settled in the Sandbox; each is a data file in the contract, non-executable) are added to `tools/distribution/contract/inventory.json`; the closure check admits the second root; the build copies `src/launcher-assets/` to `dist/launcher-assets/`. The package still has no dependency, script or native code; the two Linux and macOS native-file policies are unchanged.
* **Required disclosure:** one new, `studio-launcher` (what the launcher and Stop do, what is written and where, the two same-user non-guarantees of PD-3, the environment difference, the macOS privacy-prompt behavior **as verified** by the spike and the hand checks, the platforms and evidence tiers). `studio-terminal` is edited only where Stop changes a sentence ("Stopping Studio ends its terminals…").
* **Statement (`PLATFORMS.md`) and `rdd studio --help`:** the "no background mode" sentence stays true for `rdd studio` and is qualified ("a launcher starts Studio through a separate internal path"); "Studio starts no program except …" gains the launcher's tools; both are edited in the same change as the disclosure, and the existing test that asserts the notice, the help, the statement and the contract agree is the check.
* `Q-053` is not edited; the new disclosure does not widen it.

### PD-16. The fixed location ([FR-006](./01-spec.md#the-object-creation-and-its-states), amended 2026-12-20)

There is **one** place, and no choice of it anywhere (no setting, option, message field, environment variable of Studio's own, fallback or second candidate):

| Platform | The launcher's folder |
|---|---|
| macOS | `<home>/Applications` |
| Linux | `$XDG_DATA_HOME/applications` when `XDG_DATA_HOME` is an absolute path, otherwise `<home>/.local/share/applications` |

* **One function.** `launcherFolder(platform, env, home)` in `native-*.ts`'s shared module returns that string and nothing else; `home` is `os.homedir()` and must be absolute. No caller passes a folder in, and the modules of the launcher name no other folder for writing (a guard, [section 10.6](#106-assertion-and-guard-changes-to-be-approved-with-this-plan)).
* **What is checked, at creation and at every state reading:** the folder, by `lstat` and never followed, is a **directory** (not a link, not a file), and the user can write to it. Otherwise creation says which (*parent absent*, *a link*, *not writable*), **writes nothing**, and uses no other place; no permission of any folder is changed and nothing is elevated. A *missing* folder for an existing launcher is the state *needs attention: missing*.
* **Absent folder (O-1 / P-8, approved 2026-12-20).** The service makes **that one folder** with a single non-recursive creation (`mkdir`, no `recursive`), only when its parent exists as a real directory (`lstat`, not a link), with the user's default permissions and **no later `chmod` or other permission change**; the step is the first of the creation (before `creating` is written) and is undone, if the folder is still empty, when the creation fails. If the parent is absent or a link, or the creation fails (it also fails if something appeared there meanwhile), creation says so and writes nothing. Nothing else is ever created outside the per-user folder of PD-6.
* **No Desktop, no trust handling.** The Linux entry is written `0755` in the applications folder and nothing more: no `gio`, no trusted metadata, no "Allow Launching" step, no desktop-specific branch. Reveal opens the folder (`xdg-open`) on Linux and selects the item (`open -R`) on macOS.
* **The interface** shows the folder in one informational sentence (the resolved path for the running Studio); it is not a control.

### PD-17. The recorded Node.js path (amended 2026-12-20)

Approved by the Product Owner on 2026-12-20, after the spike showed that the real path of a Homebrew Node.js is a versioned folder that an upgrade removes: "The launcher should survive routine Node.js upgrades without requiring repair."

* **Homebrew.** The real path of the running executable has the form `<prefix>/Cellar/<formula>/<version>/bin/node`. The stable path is `<prefix>/opt/<formula>/bin/node`, with the prefix and the formula taken from that real path (nothing is hard-coded). It is recorded only if, at creation, it resolves to that same executable. The record then also holds `nodeMajor`, the running Node.js's major version.
* **Every other installation:** unchanged, the real path, and no `nodeMajor`.
* **No silent switch.** A record with `nodeMajor` holds only while its path still resolves into `<prefix>/Cellar/<formula>/` to an executable of that major version. Otherwise the launch refuses as *outdated* (and runs no Studio), and Studio shows *needs attention: outdated*, from which Repair records the Node.js of the running Studio. This matters for the unversioned `node` formula, whose stable path moves to a new major on upgrade.
* **Unavailable:** as before (the shim's message, *outdated*, Repair).
* **Not verified, and not claimed:** whether macOS asks for protected-folder access again after a Node.js upgrade.

## 5. Server plan

**`run.ts` (the only edits to existing server code, all additive):**

1. After the port is bound and the instance's resources are registered, create `launcher = createLauncher({ root, state, terminals, hooks })`. It reads the record once and opens the re-entry channel if a complete record exists; it registers its own disposal ("launcher", "reentry") so the existing reverse-order cleanup removes the socket on every ending path. It is created **before** `claim.commit()` and the `ready` report, so a launcher that sees "ready" can enter.
2. A `stopRequested` promise joins the existing race: `Promise.race([whenAborted(signal), failed, stopRequested])`; `outcome === undefined` already means `stopped`.
3. `state.channel.setTerminals(...)` passes `launcher` and `stop` to `TerminalConnection` (`ConnectionDeps`), which routes the two new prefixes and the binary kind 19 under the same authentication rule as documents, search and the working tree; unauthenticated, they are refused (1008). Everything else in the connection is untouched.

**`session.ts`, `capability.ts`, `server.ts`:** PD-4's additive sets; in `answer()` the Linux peer check is chosen by the kind of credential (initial or entry). `state.launchPeer` for the initial credential is unchanged.

**New messages (prefix `{"type":"launcher-` and `{"type":"studio-stop`),** each validated by a strict parser (exactly its keys, bounded values), none carrying a path chosen by the page:

| Message | Direction | Meaning |
|---|---|---|
| `launcher-state` | server → page | The truthful state of PD-9, with name, icon kind, reason, and `unavailable` reason class. Sent after authentication and after every operation. |
| `launcher-create` `{name, icon:{kind,id?}}` | page → server | Create. The message has **no location field**: a `location` or any path in it is an unknown key and is refused like any malformed message. |
| `launcher-rename {name}`, `launcher-change-icon {icon}` | page → server | Change. |
| `launcher-reveal`, `launcher-repair`, `launcher-forget`, `launcher-create-again` | page → server | As [FR-009](./01-spec.md#management), [FR-011](./01-spec.md#management), [FR-013](./01-spec.md#management). |
| `launcher-remove {confirmed}` | page → server | Remove; an unconfirmed request changes nothing and is answered with the confirmation text's facts. |
| `launcher-icon-begin/end/cancel`, frame kind 19; frame kind 4 server → page | both | The icon transfer of PD-10. |
| `launcher-result {operation, outcome, reason?}` | server → page | The words of the result; the state follows. |
| `studio-stop-*` | both | PD-5. |

One operation runs at a time per instance (`working`); a second request while one runs is answered `busy`. Every operation's tool runs are bounded, so a hung tool ends in `failed` with nothing left (PD-9's rebuild rule).

## 6. Page plan

* `connection.ts` gains `onLauncherMessage` and the two new server message types in its message classes; the heartbeat, the silence rule and the reconnection are unchanged.
* **Controller (`page/launcher/controller.ts`)** holds the state machine and the transfer; it is the only sender of launcher messages (a guard, as for terminals). **Words (`words.ts`)** holds every string, so the Documentation and the tests read one source. **Markup** is the Sandbox-approved object, creation interface, management interface and Stop confirmation, as native controls with accessible names and states in words ([NFR-4](./01-spec.md#8-non-functional-requirements)).
* **The object** is on the page only after the page has proved the capability (it needs the capability-protected channel). Without the capability it is absent, and the page's existing sentence ("Terminals and documents can't be used in this browser window") is unchanged.
* **Behavior fixed here, so the Sandbox decides only how it looks:** states and wording of PD-9; nothing is written until **Create** is pressed; the creation interface says plainly what will be made and where and that the project is not changed; a refusal names its reason and writes nothing; while `working` the controls are disabled and the state is announced politely; `present` is shown only after the server's verified state; under reduced motion the post-creation transition reaches its end state in one step; focus returns to the object when an interface closes; every interface is non-modal and keyboard-operable like the world's other windows, except the **Stop confirmation, which is modal in its focus rules** (initial focus **Cancel** when any terminal runs; Enter on the page's background does nothing; Escape cancels).
* **Stop is independent of the launcher.** Its control exists on every platform where Studio runs (including those where the launcher object says *unavailable*) and works with no launcher; where it sits is part of the Sandbox ([section 12](#12-sandbox-brief), decision P-3).
* **The object's drawing** is a presentational component with props and handlers and no machine capability (`AGENTS.md` §6, *Presentation deliverables*). Whether the approved drawing lives in `packages/presentation` (shared with the Sandbox, the precedent of Story `v3/005`) or is ported into the page is decided when the Sandbox is approved; the seam (props: state, name, icon image, handlers) is fixed here.
* **Layout.** The object must hide and be hidden by nothing at 1,440×900 and 1,024×768, measured by the existing layout harness against the rectangles of the release satellite, the identity, connection and status chips, the search kite and every window and cloud; 800×600 is recorded, not asserted (`Q-022`). The BC-01 baseline (Studio's layout equals its baseline within 0.5 px) is re-recorded with the approved object ([section 10.6](#106-assertion-and-guard-changes-to-be-approved-with-this-plan)).

## 7. Data and persistence declarations

| Datum | Where | Holds | Classification | Created / removed | Guards |
|---|---|---|---|---|---|
| Per-user record folder (`record.json`, `icon.png`, transient `creating`) | OS per-user data location (PD-6) | the FR-025 fields; an icon copy | Local to the user and machine; **no credential, token, session, capability, port, address**; the project's path and the launcher's name are the user's own | made by Create; removed by Remove (and Forget clears the record) | exclusive `mkdir`, `0700`/`0600`, strict parser, a guard on forbidden words, written only by `record.ts` |
| Native launcher item | the one fixed folder (PD-16) | the fixed shim or entry, the marker | A file the user may delete or move | Create; rebuilt by Rename, Change icon, Repair; Remove | marker + byte comparison before any change; no overwrite, no link followed, no elevation, user-only write |
| Re-entry socket folder | `<tmp>/rdd-e-<uid>/` | one socket `<rootkey16>.s`, no content | Studio-owned private temporary resource (constitutional clause) | opened at start when a record exists; removed at every ending Studio controls; the file remains after `SIGKILL` until replaced | `0700`/`0600`, checked like `attachments/tree.ts`, only `reentry.ts` names the temporary directory |
| Linux launcher log | `${XDG_STATE_HOME:-~/.local/state}/rdd-toolkit/launcher.log` | failure classes, the user's own project and launcher names | Local; no secret | written by the entry when no dialog exists | bounded (64 KiB), `0600` |
| Project | — | — | **Nothing is created, changed or deleted by any launcher operation** | — | the existing guard "writes into the project only in `claim.ts`" is extended to name the launcher modules as forbidden writers; `rdd validate` is byte-identical before and after (a test) |

Affected registries: none. Affected operations: Create, Rename, Change icon, Repair, Create again, Forget, Reveal, Remove, Launch, Stop. **Not applicable obligations (explicit):** persistent schema or migration (the record has format 1 and no earlier format); authorization of any account; any change to `knowledge/` or the methodology; Show-Runner review; Windows.

## 8. Cross-cutting obligations

| Obligation | Satisfied by |
|---|---|
| Security (the gate, single-use, capability, project boundary) | PD-3 threat analysis; PD-4 additive sets; gate and headers untouched; AC-014 tests |
| Atomicity and recovery (NFR-2) | PD-9 rebuild rule; injected failure at every step; recovery from `creating` and `.old` |
| Performance (NFR-3, candidates) | Creation ≤ 5 s for a 5 MiB icon; launch into a running Studio ≤ 3 s to the opener call; start ≤ 15 s; Stop within 5 s (7 s with terminals). Measured and **recorded, not asserted** except the bounds that are timeouts in code |
| Accessibility (NFR-4) | Native controls, names, states in words, keyboard, focus return, reduced motion, the world's contrast scan |
| Proportion (NFR-5) | No image library: `sips`/`iconutil` on macOS, the PNG as uploaded on Linux; no dependency |
| Window sizes (NFR-6) | Layout harness at 1,440×900 and 1,024×768; 800×600 recorded |
| Honest verification (NFR-7) | Evidence tiers of section 10.5; nothing is claimed beyond the Product Owner's Mac and the Beta Linux scope |
| Privacy (NFR-8) | Record and log hold only the user's own names and paths; nothing leaves the machine |
| Resource limits | A new socket, at most 8 connections, 4 outstanding keys, 16 sessions, 16 capabilities, 8 tickets, 1 icon transfer of 5 MiB, one operation at a time |

## 9. Product Methodology (PM-1)

**PM-1 applies; PM-2 does not.** The impact check was run (`tools/presentation impact`, read-only): 27 pages are already drifted before this Story (`Q-054`); this Story verifies only the pages it affects and does **not** refresh the others. Pages and what changes, named by the spec (section 11 there) and re-derived at Reconcile:

| Page | Change |
|---|---|
| `studio` | the launcher and Stop, in one short section each |
| `studio/visual-world` | the top-right object (the "No controls at the top right" sentence changes); Stop's control |
| `studio/knowledge` | only if its sources name the changed Fundamental sections; otherwise no text change (verified, then `verify-page`) |
| `studio/terminals` | what Stop ends, the `Q-027` note, the launcher-started Studio's environment difference |
| `reference/cli` | `rdd studio` is unchanged; the launcher is not a command (a statement, not a new entry) |
| `reference/platforms` | the launcher's platforms and evidence tier; no widening of Linux |
| `reference/troubleshooting` | the failure classes of PD-12 with their next steps; stale lock and socket; moved project |
| `reference/glossary` | *launcher*, *re-entry*, *Stop* |
| `getting-started/installation` | open Studio from a launcher (optional step), nothing else |
| `guides/ai-agents` | the environment difference for agents (`PATH`) |
| `concepts/roles` | only if its sources changed; otherwise verified unchanged |
| `reference/project-structure` | expected unchanged (no project file) |

**Mapping to stages** (as the obligation requires): Tasks assigns each page update to the slice that changes its source; Implement updates the pages and runs the Documentation validator at that parent-slice gate; Reconcile, **after** it has updated Fundamental, runs the impact check again (counting its own Fundamental changes), re-verifies every affected page, runs the validator, and refreshes a page's digests only through `tools/presentation verify-page <page> --record <path#anchor>` after checking its statements, page by page. **Availability terms and publication restrictions are not changed** (installation, existing-project migration while `RB-005` is open, platform support, agent integrations); the pages state the launcher's platform scope as the verified fact it is and do not alter an availability term. The Documentation distinguishes functionality in the reconciled development state from functionality verified in a released or installable product (PM-1).

**Fundamental updates (made by Reconcile, listed so Tasks and Reconcile do not miss one):** `product/studio.md` (launcher, Stop, re-entry, the lifecycle list of what Studio writes, the statements that change: "no background mode", "nothing is recorded outside the project", "Studio starts no program except …", the capability's "one per instance, no rotation", the sessions' "one", the named temporary resource), `technical/studio.md`, `product/visual-world.md` and `technical/visual-world.md`, `product/cli.md`, `product/distribution.md` and `technical/distribution.md`, `product/agent-integrations.md` (the environment paragraph), `testing/test-infrastructure.md` (suites, by-hand records).

## 10. Verification

### 10.1 Layers

| Layer | What |
|---|---|
| Typecheck, lint | all touched workspaces |
| Unit | name rule; PNG validator (every refusal reason); desktop-entry and `Exec` encoder against an independent parser; plist encoder against `plutil -lint` (macOS) and a parser; shim renderer; record codec (strict, unknown keys, bounds); fixed-folder resolution (PD-16: the home, an absolute and a relative `XDG_DATA_HOME`, an empty one); sanitized file name; credentials, sessions, tickets and capability sets (bounds, eviction, expiry, constant-time compare, single use); stop counts and tickets |
| Integration | the re-entry socket with a real Unix socket in a temporary folder (permissions, bounds, stale socket, watchdog, wrong project, flood); creation, change, repair and removal on a **temporary stand-in for the home**, which holds the fixed folder (the real `sips`/`iconutil` on macOS, the real writer on Linux) with a failure injected at each step; the entry and host against a real Studio instance with a recording opener; a real host process (spawned by a test wrapper that supplies the fake opener and dialog) for detachment and the one status line |
| Component | the page's object in every state, creation and management interfaces, the icon transfer, the Stop confirmation (focus, keys, reduced motion), the controller's message order and its refusal handling |
| Guard | section 10.6 |
| End to end | the six scenarios of 10.2 (the Story's whole budget) |
| By hand | section 10.5 |

### 10.2 Scenarios

All six are deterministic behavioral contracts; none is an exploratory session. Distribution across the buckets: Happy Path 2, Edge Case 2, Offline / Cross-Cutting 1, Guard 1.

### SC-001: Create a launcher, then open the project from it with no Studio running [Happy Path]
- **Target Surface:** Studio page in Chromium and WebKit with a real Studio instance; the server and the entry on macOS arm64 and in the Linux containers; the Finder, the application menu and the real double-click are the by-hand records H-1 and H-5.
- **Precondition:** An initialized project with no `.rdd/studio.lock` held; a Studio started by `rdd studio` for it; no launcher record for it; the home of the test, with its fixed folder, is a temporary stand-in; the supported platform.
- **Steps:**
  1. Press the launcher object: the creation interface opens with the name defaulted to the project's directory name, the default icon and one informational sentence naming the fixed location, with no location control, and nothing is written anywhere.
  2. Enter the name `Alice's "Docs" $HOME`, choose a built-in icon, and press Create.
  3. Wait for the object to show *present*; stop Studio from its page (a plain confirmation: no terminal runs).
  4. Run the launch entry as the native shim would (`PATH=/usr/bin:/bin`, no terminal, a recording opener).
  5. Take the one address the opener received, open it in a new browser profile, and reach the page.
- **Expected Result (Pass/Fail Oracle):** After step 1 no file exists in the temporary home, the socket folder or the project. After step 3 exactly one launcher item exists in the fixed folder with the marker and the name exactly as typed (parsed by the independent parser), the per-user folder holds exactly `record.json` and `icon.png` with exactly the FR-025 fields and no other text of credentials, `rdd validate` and every byte of the project except the lock are unchanged, and the object read *present* only after the item verified. After step 4 a Studio process serves the project with no terminal and no visible window, the launcher process has exited, the recording opener received exactly one address of the form `http://127.0.0.1:<port>/launch?key=<43 characters>`, and no login item, scheduled job or other persistent item exists. After step 5 the address is accepted once (a second use is refused), the page claims a capability and lists the project.

### SC-002: Re-enter a running Studio after the browser session is lost [Happy Path]
- **Target Surface:** A real Studio instance started by the entry (SC-001's), a real channel, a terminal client, and two browser profiles in Chromium; the same on the Linux containers without a browser (client in process).
- **Precondition:** A launcher exists; its Studio is running with a shell terminal running `sleep 600` and an agent-fixture terminal; the first page holds the session and capability; the number of `rdd`-related server processes is recorded.
- **Steps:**
  1. Discard the first page's session and stored capability (a new profile), and run the launch entry.
  2. Open the received address in the new profile.
  3. Run the launch entry a second time while that page is open, and open its address in a third profile.
  4. Present, in order, the address of step 2 again, an address from a process that holds only the session cookie of the first page, and a request to the re-entry socket for another project's root.
- **Expected Result (Pass/Fail Oracle):** No second server process exists (the count is unchanged); both new pages list the same terminals with their screens restored, and typing into the shell terminal from either reaches the running `sleep` shell; the first page's reconnection with its stored capability still works; the replayed address, the cookie-only request and the wrong-project request are each refused and issue nothing (the cookie-only process cannot reach the socket folder; the replay gets the fixed refusal); no launch credential, session or capability appears in the record, the launcher item, the entry's arguments or any log.

### SC-003: Stop Studio while an agent and a busy shell are running [Edge Case]
- **Target Surface:** Studio page in Chromium and WebKit with a real instance, the fixture agent and real shells; the same on macOS and Linux for the server side.
- **Precondition:** Three terminals run: an agent terminal started by a command (fixture agent), a shell running `sleep 600`, and an idle shell; the instance was started from a terminal command (`rdd studio`).
- **Steps:**
  1. Press Stop Studio.
  2. Read the confirmation, press Enter, then click the background, then press Cancel.
  3. Press Stop Studio again; from a second page open a new idle shell and close the original idle shell while the confirmation is shown (the total stays 3); then confirm in the first page.
  4. Read the new confirmation and confirm it.
  5. Try Stop with a connection that holds only the session cookie.
- **Expected Result (Pass/Fail Oracle):** The confirmation states 3 running terminals, 1 agent terminal, 1 busy shell and the note that programs a terminal started outside itself may keep running; the initial focus is Cancel; Enter, the background click and Cancel stop nothing (every terminal still runs). At step 3, a new idle shell is opened and the original idle shell is closed from the second page, so the total stays 3 while one identity differs; confirming the first page's earlier confirmation does **not** stop Studio: the server recomputes the identities, finds the set changed, and the page shows a new confirmation (still 3 terminals, 1 agent terminal, 1 busy shell) with a new ticket; **nothing stops** until that one is confirmed. A change of the total (a terminal added or ended) is covered by the unit and integration layers of 10.1. After step 4 every page shows "Studio has stopped", the process exits 0 within 7 s with the terminals ended first, the lock file and the socket are removed, the port is free, and the terminal command printed `Studio stopped.`. The cookie-only Stop is refused with `refused` and 1008 and ends nothing.

### SC-004: A launcher that was deleted, altered, outdated or whose project moved [Edge Case]
- **Target Surface:** Studio page and server on a temporary stand-in home; the entry in process with a recording dialog.
- **Precondition:** A *present* launcher; a decoy launcher of another name in the same folder.
- **Steps:**
  1. Delete the launcher item by hand; read the state; press Create again (the same fixed folder).
  2. Edit one byte of the new item; read the state; press Remove.
  3. Create again; make the recorded Node path unusable; read the state; press Repair from a Studio whose Node is valid.
  4. Rename the project's folder; run the launch entry.
- **Expected Result (Pass/Fail Oracle):** After step 1 the state reads *needs attention: missing*, nothing is searched for, and the new item is *present* only after verification. After step 2 the state reads *needs attention: altered*; Remove leaves the altered item and reports it, removes the record and the icon, and returns the object to *none*; the decoy and the project are byte-identical. After step 3 the state reads *needs attention: outdated* and, after Repair, *present* with the same name and icon. After step 4 the entry shows the *project-moved* message once, starts no Studio, signals no process, and exits.

### SC-005: Interrupted creation, a killed Studio, a stale lock and an unresponsive holder [Offline / Cross-Cutting]
- **Target Surface:** The service on a temporary stand-in home (failure injection at each step, a kill of the process after publication), real Studio processes for the kill, a fixture process that holds the project's kernel lock without a socket.
- **Precondition:** Supported platform; no launcher; a project.
- **Steps:**
  1. For each creation step (claim the folder, write `creating`, copy the icon, stage, publish, verify, write the record), inject a failure; then end the process after publication and before the record is written; read the state and retry.
  2. With a launcher present and its Studio running, kill the Studio with `SIGKILL`; run the entry.
  3. Start the fixture holder (lock held, no socket, no answer); run the entry.
- **Expected Result (Pass/Fail Oracle):** After each injected failure nothing of the attempt remains (no item, folder, record or marker) and a new attempt succeeds; after the kill-before-record the state reads *needs attention: unfinished* and Create again or Forget restores a clean state without leaving the published item behind. After step 2 the stale lock and socket do not block: the entry starts a **fresh** Studio, no terminal is restored, and the old process was not signalled. After step 3 the entry reports *unresponsive-holder* with the holder's process identifier within 15 s, signals nothing, leaves the fixture running, and leaves no process of its own behind.

### SC-006: Hostile names, icons, destinations and removals are refused and change nothing [Guard]
- **Target Surface:** The service and the page's creation interface in Chromium and WebKit, on a temporary stand-in home.
- **Precondition:** A project, a decoy launcher and a symbolic link where the fixed folder would be; the supported platform.
- **Steps:**
  1. Submit these names: empty, 61 characters, one with a control character, one with U+202E, `$(touch x)`, `` `touch x` ``, `%f%u`, a name with a double quote and a backslash, `.hidden`, `日本語`, and a name equal to an existing item's.
  2. Submit these icons: a text file named `a.png`, a PNG with a bad CRC, a truncated PNG, a PNG with trailing bytes, a non-square PNG, 255 and 4,097 pixels, 5 MiB + 1, an animated PNG, and a valid 4,096-pixel PNG.
  3. With the fixed folder replaced in turn by a link and by an unwritable folder, and with its **parent** absent, press Create (each refuses); with the folder merely absent and its parent present, press Create (the folder is made, once, with default permissions, and the launcher in it; a second creation attempt that finds something there meanwhile fails and leaves nothing); then send a create message carrying a `location` and, separately, a path in place of one.
  4. Create with the accepted hostile names and press Remove on the decoy's identifier.
- **Expected Result (Pass/Fail Oracle):** Every refusal names its reason and **writes nothing** (the project, the home, the fixed folder and the temporary folder are byte-identical before and after); the one allowed folder creation leaves exactly one new directory and no permission change; the `location` and the path are refused by the message validator as unknown keys and close that connection, and no other folder is ever written. Every accepted hostile name produces an item whose name and `Exec` or `CFBundleDisplayName` parse back to exactly the typed text, whose file name contains no user text beyond the sanitized form, which runs no command (the files `x` do not exist), and which is user-write-only. Remove touches only the item that carries the marker and identity; the decoy is byte-identical.

### 10.3 Mapping of requirements to verification

Every `AC-*` has at least one unit, integration, component or guard check beyond the scenarios; the scenarios are the end-to-end subset. (T = typecheck, U = unit, I = integration, C = component, G = guard, S = scenario, H = by hand.)

| AC | Verified by |
|---|---|
| AC-001 | C (states, reasons), I (platform gating), layout harness at 1,440×900 and 1,024×768 (G-layout), S-001 |
| AC-002 | C, S-001 step 1 |
| AC-003 | U (name rule, every refusal and every accepted hostile name), S-006 |
| AC-004 | U (PNG validator, every reason, every built-in asset), I (the transfer), S-006 |
| AC-005 | U (fixed-folder resolution), I (parent absent, not writable, link: nothing written and no other folder; absent folder: exactly one non-recursive creation, no permission change, undone on failure; a `location` key refused; no elevation: the module has no privilege call), S-006 |
| AC-006 | I (create on the stand-in, injected failure at each step, collision, second launcher), S-001, S-005, H-1 |
| AC-007 | C (state only after verification, reduced motion), I |
| AC-008 | I (rename, change icon, atomicity), C |
| AC-009 | I (reveal runs the fixed tool; missing says so), H-2 |
| AC-010 | I (byte comparison of project, Toolkit, decoy), S-004, S-006 |
| AC-011 | I (every state reading), S-004 |
| AC-012 | I (a real host: no terminal, entry gone, nothing persistent), S-001, H-3 |
| AC-013 | I (process count unchanged, terminals kept), S-002, H-4 |
| AC-014 | U (credential and session sets), I (replay, cookie-only, another project, no credential at rest: a scan of the record, the item, the arguments and the log), S-002 |
| AC-015 | the **existing** `apps/cli` and `apps/studio` suites, unchanged and passing; `studio.ts` is not in the diff (a guard) |
| AC-016 | I (Toolkit path replaced in place keeps working; missing Node or Toolkit; unsupported format), H-6 |
| AC-017 | I (a minimal environment: the host sees the recorded `PATH` and nothing else added; agents found; no other variable in the record), H-3 |
| AC-018 | U and I (each class produces its fixed message through a recording dialog, a log entry when none; no path or trace; no process left), H-7 |
| AC-019 | I (cookie-only refused; the orderly shutdown; exit 0), C, S-003 |
| AC-020 | U (counts), C (focus, keys), I (race), S-003 |
| AC-021 | I (close every client, reconnect through a fresh exchange: terminals and screens present), S-002 |
| AC-022 | I (stale lock and stale socket never block; no signal to an unverified process), S-005 |
| AC-023 | I (holder that does not answer), S-005 |
| AC-024 | I (moved and deleted project; a running Studio unchanged; *none* at the new location), S-004 |
| AC-025 | I (project byte comparison after every operation; no machine path in a tracked file; `rdd validate` byte-identical; the record's exact fields), G, S-001 |
| AC-026 | U (hostile encoders), I (no link followed, no file outside the one fixed folder, permissions), S-006 |
| AC-027 | G (the closed table, fixed arguments, no shell, bounded, owned), I (a missing tool is reported and no substitute runs) |
| AC-028 | I (platform and capability gating write nothing), Linux container variant |
| AC-029 | the Sandbox's review checklist (section 12) and a guard that the gallery file lists the candidates at the top and no other gallery exists; recorded in the hub |
| AC-030 | PM-1: the Documentation validator, the impact check, the existing disclosure-agreement test, `verify-page` records |
| AC-031 | C and the browser tests (accessible names, states in words, keyboard-only path, reduced motion), S-003 |
| AC-032 | the application of the D-1 text as the first act of Implement, recorded in the Story's execution record; a guard that fences the writers |

Every `FR-*` is covered through these criteria: FR-001 AC-001; FR-002 AC-001, AC-002, AC-007, AC-011; FR-003 AC-002; FR-004 AC-003; FR-005 AC-004; FR-006 AC-005; FR-007 AC-006; FR-008 AC-007; FR-009 AC-008, AC-031; FR-010 AC-008; FR-011 AC-009; FR-012 AC-010; FR-013 AC-011; FR-014 AC-012; FR-015 AC-013, AC-014; FR-016 AC-012; FR-017 AC-015; FR-018 AC-016; FR-019 AC-017; FR-020 AC-018; FR-021 AC-019; FR-022 AC-020; FR-023 AC-021; FR-024 AC-022 to AC-024; FR-025 AC-006, AC-025; FR-026 AC-026; FR-027 AC-027; FR-028 AC-028; FR-029 AC-029; FR-030 AC-030. Behavioral coverage tests **both** the accepted and the rejected condition of every new rule (name, icon, location, destination, ticket, key, capability, Stop ticket, message shape).

### 10.4 The macOS spike (R-1, R-2), proposed for the Product Owner's decision

**It is not authorized and nothing was created.** If authorized, it is the first verification step of Implement (before the bundle form is built), run on the Product Owner's Apple-silicon Mac with throwaway items:

* **Creates (all prefixed `RDD Spike`, removed afterwards):** up to four items in `~/Applications` (a script bundle unsigned, the same ad hoc signed, an `osacompile` applet, and variants with the names in S-4), each running a fixed three-line script held in the scratch directory that reads the *names* of one directory of the Product Owner's choice inside a protected folder and writes a result file to the scratch directory. No Toolkit code, no project write.
* **Observes and records:** S-1 launches by double-click, Dock and menu-bar presence; S-2 whether Gatekeeper, XProtect or any security prompt appears for a locally written, unquarantined item; S-3 **which application name the privacy prompt (Files and Folders) shows** for a detached child of the launcher, and whether the grant survives rebuilding the item; S-4 **how Finder (icon and list view), Launchpad, Spotlight and the Dock show each name**, including `Quote "x"`, `a:b`, `.hidden`, a 60-character name and `日本語`; S-5 how long an in-place icon change takes to show; S-6 whether a detached child survives the launcher's exit.
* **Effects the Product Owner should know before deciding:** privacy prompts may appear and any answer is stored by macOS under the spike items' names; those entries can remain after the items are deleted and can be cleared in System Settings or with `tccutil reset`; Launchpad, Spotlight and the Dock may cache the spike items briefly. The spike changes no project, no Toolkit file and no setting.
* **Output:** a record in the Story's execution record, the form chosen by PD-7's rule, and the exact statements for the disclosure. A failure of S-1 to S-3 for both forms stops implementation for the Product Owner's decision; S-4 is observed and disclosed and does not stop it (section 15).

Linux needs no spike: the desktop entry's behavior is specified (research L-1, L-2); its listing and start on the Product Owner's Ubuntu 24.04 desktop VM is a by-hand check (H-5), and other desktops are stated as not verified.

### 10.5 Verification by hand and evidence tiers

| Tier | What it covers | Where recorded |
|---|---|---|
| **Automated, macOS arm64, Node.js 24.22.2** | all of 10.1 on stand-in folders, with the real `sips` and `iconutil` | `tests/status/TEST-STATUS.md` through `npm test` |
| **Automated, Linux containers** (the variants of `npm run test:linux`, Debian 12 and Ubuntu 24.04, arm64 and emulated x64) | the Linux writer, the encoder, the record, the channel, the entry without a graphical session, gating, the Stop and the credentials; no desktop | the same report, under the variants |
| **By hand, the Product Owner's Mac** | H-1 create in Finder/Launchpad shows name and icon; H-2 reveal selects the app; H-3 a double-click starts Studio with no terminal window and the agents are found; H-4 re-entry after the browser is quit and with another default browser; H-6 an in-place Toolkit update then a double-click; H-7 each failure message appears natively (Node missing, project moved, not ready) | `tests/status/TEST-STATUS-by-hand.md` |
| **By hand, the Product Owner's Ubuntu 24.04 desktop VM** | H-5 menu entry listed and starting, reveal, a notification (or the log when none) | the same |

Nothing is claimed for other macOS versions, other Linux desktops, Intel Macs or Windows, and no browser claim is made beyond the by-hand records and the Chromium and WebKit runs. The first automated run that creates a *real* launcher in the user's *real* launcher folder does not exist: all automated writes go to temporary stand-ins supplied by the test fixture, which no shipped code path can set (the existing guard that no test seam is reachable in the installed package covers the new modules).

### 10.6 Assertion and guard changes, to be approved with this plan

Every existing assertion stays. The following **change because the behavior was approved to change** (TEST_METHODOLOGY §6, "out-of-date test"); each is an **addition to an allow-list or a count**, never a deletion or a loosening, and each is made in the slice that causes it with the diff reported.

| Test or guard | Change |
|---|---|
| `apps/studio/test/boundary.test.ts`, process guard | one more module may run programs, `launcher/tools.ts`, with the closed table of PD-14 (absolute paths, fixed arguments, no shell, bounded) |
| same, environment guard | `launcher/tools.ts` reads no environment name of its own (the five names of the removed Desktop trust tool are gone); `launch/` modules read `PATH` and the display variables only |
| same, temporary-directory guard | `launcher/reentry.ts` is the third module that may name the temporary directory (with `attachments/tree.ts` and `reporting/socket.ts`), once |
| same, listen guard | one more Unix socket path, in `reentry.ts` only |
| same, writes-outside-the-project guard | **only `launcherFolder` (PD-16) names a folder for the launcher item**, and it names exactly the two paths of the amended FR-006; the launcher writers (`record.ts`, `native-macos.ts`, `native-linux.ts`, `reentry.ts`) are named; **no launcher module may name the project root for writing**; `claim.ts` stays the only project writer |
| same, no-standard-stream guard | scoped to `server/`; `launch/` has its own: the host writes exactly one line to descriptor 1 |
| `apps/studio/test/page-build.test.ts` / page file lists | the new page files are named |
| BC-01 baseline (`tests/browser`) | re-recorded **once**, with the Product Owner-approved object and Stop control (the only difference) |
| Distribution: inventory count, closure roots, `required-disclosures.json`, the disclosure-agreement test, the help-text test | new entries, the second root, one new disclosure, the corrected sentences of PD-15 |
| `public-documentation` asset inventory and source digests | by `verify-page`, page by page |

New guards: the launcher modules name no credential word; the record module writes only inside the per-user folder it made; `apps/cli/src/commands/studio.ts` is not edited; the page sends launcher and stop messages only from their controllers; the entry never signals a process it did not start; the shim text is the fixed template.

## 11. Risks and mitigations

| Risk | Treatment |
|---|---|
| **R-1/R-2** macOS privacy-prompt attribution and Gatekeeper/XProtect behavior (reported, not official) | The spike (10.4), the decision rule (PD-7), the disclosure states only what ran |
| **Native name display** may differ from the typed name for names that cannot be file names | Accepted by the Product Owner (section 15): name preserved in Studio, sanitized native file name, S-4 observed and disclosed; not a release blocker |
| **The re-entry channel is new local surface** | Opened only while a launcher exists; threat analysis in PD-3; the two same-user non-guarantees are stated in Fundamental and in the disclosure |
| The system's cleaner removes the socket while Studio runs (assumed) | The watchdog; a test; no claim about the cleaner |
| A same-user process or a confined program obtains an exchange | Stated non-guarantee; no privilege escalation among same-user processes |
| Node version managers, moved Toolkit | *outdated* state, plain message, Repair |
| Custom `TMPDIR` mismatch | Known limitation (PD-11), reported as *unresponsive holder* |
| The standard folder may not exist (a Mac that never used `~/Applications`) | Creation refuses and says so, writes nothing, uses no other place; Studio makes exactly that one folder (P-8, approved); with its parent absent it refuses and writes nothing |
| No notification tool on a minimal Linux desktop | The log; the limitation is stated |
| Time to a cold start from a graphical launch is unmeasured (R-6) | The 15 s bound is a candidate; the time is measured on the Product Owner's Mac and **recorded, not asserted** |
| The page's picture of an uploaded icon (`createImageBitmap` under the CSP) is assumed | A browser test in both engines; fallback is to draw nothing and name the file |
| Growth of the `Credentials` and `TerminalCapability` classes | The additive extension keeps every existing test; sets are bounded and unit-tested |
| A Stop pressed by mistake ends agent sessions | Counts, default Cancel, two steps, the `Q-027` disclosure |
| Size of the change | Boundaries in section 13 allow independent verification of the server parts before the page exists |

## 12. Sandbox brief

**Sandbox is recommended, and mandatory in this Story (approved 2026-12-20: candidate A, the Hanging Tile; the other candidates and Stop alternatives are out of scope, see section 15)** ([FR-029](./01-spec.md#safety-platform-and-statements)): the visual design is open and the interaction (a new world object, three interfaces, a transition, a Stop confirmation) is unfamiliar. Prototypes live only in `apps/sandbox/`, with **mock data only** (no server, no filesystem, no native code), as **four or five candidates at the very top of the existing Architecture Gallery case** (`apps/sandbox/src/experiments/05-architecture-gallery`, `index.tsx`'s `ITEMS`, B-12), and **no separate gallery**. The plan fixes the behaviors above; the Sandbox decides how they look:

1. the default (no launcher yet) object and its recognizability; its position in the top-right area, size and the overlap rules at 1,440×900 and 1,024×768 (800×600 recorded);
2. its hover, focus and pressed states, and the states *unavailable*, *none*, *present*, *needs attention* (with reasons) and *working*, in words and not by colour alone;
3. the transition after creation and its reduced-motion form;
4. the appearance of the object with a built-in icon and with an uploaded PNG;
5. the creation interface, the management interface (change icon, rename, reveal, remove, repair) and the Remove confirmation;
6. **the built-in icon set** (count and artwork, original and religiously neutral) and **the default RDD Studio icon** (none exists today);
7. **the Stop control, its placement and its confirmation** (decision P-3), including the case with running terminals and the case with none.

Constraints (from the specification): no rocket, no satellite and no other occupied metaphor (kite, fruit tree, scroll, cloud, window); a package or application box is an acceptable fallback; religiously neutral; consistent with the world's language; the contrast scan; native controls; accessible names. **The Product Owner's explicit approval of the Sandbox, recorded in `02b-sandbox-notes.md` and the hub, is required before `/rdd-tasks`.** Decisions that change this plan return to `/rdd-plan` within this Story.

## 13. Delivery boundaries (for Tasks)

Not a decomposition. The order below follows dependencies; `/rdd-tasks` makes it thin vertical slices with their verification targets.

1. **Authority and the spike:** the D-1 text applied to `AGENTS.md`; the spike (if authorized) and the recorded choice of the bundle form. Nothing that writes outside the project or opens the channel is built before this.
2. **Credentials, sessions, capability sets and the re-entry channel** (server only, no launcher yet; testable with a fixture record): PD-3, PD-4; unlocks the replay, cookie-only and wrong-project parts of SC-002.
3. **Stop** (server, then page controller; its visual waits for the Sandbox): PD-5; unlocks SC-003 on the server side.
4. **The launcher core:** names, PNG, record, the fixed folder (PD-16), the macOS and Linux writers, state, create, change, repair, remove, the tool runner: PD-6 to PD-10, PD-13, PD-14; unlocks SC-004, SC-005 (creation part), SC-006.
5. **The entry and the host:** PD-1, PD-2, PD-11, PD-12 and the shim; unlocks SC-001 (launch part), SC-002, SC-005 (kill and holder part).
6. **The page** (after the approved Sandbox): the object, the interfaces, the Stop control, the browser tests; unlocks the page parts of SC-001, SC-003, SC-006 and the layout checks.
7. **Distribution, statements and documentation:** PD-15, the help text, the disclosure, PM-1's pages.
8. **Verification by hand** (H-1 to H-7) and the final scenario run.

Dependencies on **existing** modules: `claim.ts` (the lock, unchanged), `channel.ts`, `terminal/connection.ts`, `terminal/registry.ts` (`idle`, session list), `peer.ts`, `opener.ts` (pattern), `attachments/tree.ts` and `reporting/socket.ts` (patterns), Core's `readProjectManifest`.

## 14. Decisions for the Product Owner

Each is yours. The recommended option is what the plan above assumes.

**P-1. Approve the exact constitutional text of D-1** ([section 2.2](#22-decision-d-1-the-constitutional-exception-exact-text-and-when-it-is-applied)). Approving this plan approves it; it is applied to `AGENTS.md` as the first act of Implement.

**P-2. Authorize the macOS spike ([10.4](#104-the-macos-spike-r-1-r-2-proposed-for-the-product-owners-decision)).** *Recommended: authorize it.* Without it the bundle form, the name-display observations and the privacy-prompt statement cannot be decided or claimed, and the plan's decision rule would stop at the first Implement slice. *Cost to you:* a short session on your Mac; possible privacy prompts and system-stored answers for the throwaway items. *Alternative:* skip it and accept form A without the name-display and prompt evidence; the disclosure then says those behaviors were not verified. Not recommended.

**P-3. Include the Stop control's placement and confirmation in the Sandbox** (the specification's FR-029 names the launcher object and its interfaces; Stop is a separate control that must exist when the launcher is unavailable). *Recommended: yes, same Sandbox, same approval.* *Alternative:* place Stop by this plan's description with no visual exploration (a plain button) and review it only at Implement.

**P-4. Open the re-entry channel only while a launcher exists for the project** (PD-3). *Recommended.* A user who never creates a launcher gets no new local surface; the cost is a one-path read of the per-user folder at Studio's start and opening or closing the channel when a launcher is created or removed in a running Studio. *Alternative:* open it in every Studio, always: simpler, but every `rdd studio` then listens on a user-private socket even for users who never use the launcher.

**P-5. Keep the earlier capabilities when a new page enters** (PD-4: a bounded set of 16, least-recently-verified evicted). *Recommended.* A tab that is open never loses its terminals because the user double-clicked the launcher. *Alternative:* revoke older capabilities at each re-entry: stronger against a leaked old capability, but a second launch silently disables the first window's terminals.

**P-6. No public command; the entry is an internal module with its own declared root in the package** (PD-1, PD-15), at the price of one new required disclosure and a second admitted root in the distribution contract. *Recommended.* *Alternative:* a public `rdd launch`, which the specification allows but you did not ask for.

**P-7. The assertion and guard changes of [10.6](#106-assertion-and-guard-changes-to-be-approved-with-this-plan)**, all additive, each reported with its diff when it is made.

**P-8 (approved 2026-12-20 as recommended). May Studio make the one standard folder when it is absent** ([PD-16](#pd-16-the-fixed-location-fr-006-amended-2026-12-20), spec O-1)? *Recommended: yes*, as one non-recursive creation of exactly that folder, with its parent present, never through a link. A Mac that has never used `~/Applications` does not have it, so otherwise the launcher could not be made there at all. *Alternative:* refuse and say so (the text as written). It widens what Studio may create outside the project by one empty folder, which is why it is yours to decide.

The remaining choices (the PNG bounds of 256 to 4,096 pixels and 5 MiB, the 15 s start bound, the 30 s key lifetime, the 16-session and 16-capability limits) are the plan's candidates, adjustable at your request; they are not product decisions.

## 15. Approval and recorded decisions

The Product Owner approved this plan on **2026-12-20**: "I approve the technical plan with the following clarifications. P-1 through P-7: Approved as recommended."

| ID | Decision | Outcome |
|---|---|---|
| P-1 | Exact constitutional text of D-1 (section 2.2) | Approved; applied to `AGENTS.md` as the first act of Implement |
| P-2 | macOS spike (10.4) | Authorized **for the disposable macOS spike during Implement**; **not executed now** and not to be run before Implement begins |
| P-3 | Stop's placement and confirmation in the Sandbox | Approved as recommended |
| P-4 | Re-entry channel open only while a launcher exists | Approved as recommended |
| P-5 | Earlier capabilities kept on re-entry | Approved as recommended |
| P-6 | No public command; internal module with its own declared root | Approved as recommended |
| P-7 | Additive assertion and guard changes (10.6) | Approved as recommended |

**Clarifications.**

1. **Native naming restrictions are accepted.** The user's chosen name is preserved inside Studio; a safely sanitized native file name is used where necessary. Exact display of unusual characters in Finder or Launchpad is not a release blocker. Aligned: `FR-004`, `AC-003`, `AC-006` of the specification; PD-7 (display name and decision rule), spike S-4, the risk table and P-2 of this plan.
2. **Stop confirmation tracks terminal identities.** The confirmation ticket stands for the set of running terminal session identities, so a change that leaves the total unchanged (one terminal replaced by another) also triggers a new confirmation. Aligned: `FR-022`, `AC-020`; PD-5 (race); `SC-003` (step 3 and its oracle).

**Unchanged:** the scenario budget (6 scenarios, `SC-001` to `SC-006`), the scope, and the mandatory Sandbox with the Product Owner's explicit approval before Tasks.

### Amendment at the Product Owner's direction (2026-12-20): one fixed location

The Product Owner directed: "Remove installation location selection entirely, regardless of the operating system. Use exactly one standard per-user installation location per platform … macOS: `~/Applications`. Linux: `${XDG_DATA_HOME:-~/.local/share}/applications`." This plan now has no location choice, no Desktop installation, no location state in the record or the messages, no Desktop trust handling (`gio` and its environment allow-list are gone), and one new section, [PD-16](#pd-16-the-fixed-location-fr-006-amended-2026-12-20). Also changed: the exact text of D-1 (a narrowing; see section 2.2), the record (`item` replaces `location`), the messages (`launcher-create`, `launcher-create-again` carry no location), `SC-001`, `SC-004`, `SC-006` and the mapping of `AC-005`, the spike (the Desktop item is dropped from what P-2 authorized), the by-hand records (H-5 without Desktop trust) and the risks. Unchanged: the six-scenario budget, every security guarantee (the marker, no overwrite, no link followed, no elevation, user-only write, the closed tool table), the mandatory Sandbox and the approval before Tasks. **Both were then decided (see below).**

### Sandbox approval and its consequences (2026-12-20)

The Product Owner approved: **P-8 as recommended** (PD-16: one non-recursive creation of exactly the fixed folder, parent present, no link followed, no permission change, no escalation, no fallback); **the revised D-1 wording** (section 2.2); **candidate A, the Hanging Tile**, as the final object; and the Sandbox's creation and management interfaces, visual states and overall design. **Implementation scope:** only the hanging tile (`FR-001`, `FR-002`, `FR-008`), **Stop in the connection chip with the separate, named destructive button** (the approved Sandbox's presentation; initial focus Cancel with any terminal, Escape cancels, Enter and the backdrop do not stop), the nine icons, and the interfaces as shown. **Out of scope:** candidates B to E (flag, marker, balloon, parcel), the corner and bottom-right Stop placements, the acknowledge-first guard, any location choice. The approved Sandbox (`#/05-architecture-gallery`, `launcher/`) is the visual reference for `/rdd-tasks` and `/rdd-implement`. The layout assertion of section 6 stays "at rest" for the tile, which lives in the band above the pinned document window (y 4 to 50), so `FR-001`'s wording needs no change and **no return to `/rdd-plan` is required**. Scenario budget unchanged (6). SC-001 gains no new scenario; `SC-004` or `SC-006` cover the directory creation through the existing absent-folder branch (steps 3 of `SC-006`, the temporary home without the folder).

### Amendment approved at Implement (2026-12-20): the stable Homebrew path

The Product Owner: "I approve the stable Homebrew path. The launcher should survive routine Node.js upgrades without requiring repair. Resolve the stable Homebrew path from the actual Node.js installation. Do not hardcode the Homebrew prefix or Node.js major version. Verify at creation that the stable path resolves to the currently selected Node.js executable. Preserve the existing behavior for non-Homebrew installations. Do not silently switch to another Node.js major version or an unrelated installation. Preserve the existing repair behavior when the recorded executable becomes unavailable or incompatible. Record this approved amendment in the Plan and align the affected requirements and tests as necessary. Whether macOS requests protected-folder access again after a Node.js upgrade remains unverified. Do not expand the scope to investigate it." Recorded as PD-17; PD-6 and PD-11 aligned; `FR-018`, `FR-019`, `FR-025` of the specification aligned. The record's `nodeMajor` field, needed to honour "no silent switch" for the unversioned formula, is part of this amendment. Scenario budget unchanged.

