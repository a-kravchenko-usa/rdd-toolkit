# 011-terminal-image-attachments — Technical Plan

**Status: approved by the Product Owner on 2026-12-19** (P-1 to P-5, the exact constitutional wording of section 6 included) **with three clarifications, C-1 to C-3, which this plan now carries** ([section 12](#12-decisions-at-this-gate)). Input: the approved [01-spec.md](./01-spec.md) (`FR-001` to `FR-023`, `AC-001` to `AC-026`, `BR-1` to `BR-9`, decisions D-1 to D-8) and [01a-research.md](./01a-research.md) (**F-n**, **S-n**, **B-n**). Nothing in the repository other than this Story's folder has been changed. The decisions of the approval gate and their outcome are in [section 12](#12-decisions-at-this-gate).

Plan identifiers: **PD-n** is a design decision of this plan; **P-n** is a decision put to the Product Owner; **R-n** a risk; **VC-n** a verification check.

## 1. Classification and approach

**Surface area:** a **User-Facing Feature** (a new page interaction and its feedback) with a **new server-side storage lifecycle**. By `TEST_METHODOLOGY.md` §1: typecheck, unit, component and integration tests, guards, and **3 to 6 deterministic end-to-end scenarios** for the whole Story. This plan uses **six** ([section 9](#9-verification-test-scenarios-pre-implementation-qa-gate)); the sixth is the by-hand real-agent receipt check that the Product Owner asked for in D-6.

**Approach, in one paragraph.** The page reads a dropped file in pieces and sends them over the existing authenticated channel to a new server module family, `attachments/`, which checks the bytes, stores a private copy in a per-instance, per-session tree in the operating system's temporary directory, and then writes the copy's absolute path into the session as **one bracketed paste and nothing else**, through the session's own input. The tree's ownership is a kernel lock held for the instance's life, which makes crash recovery safe. Which terminals accept a drop is declared by the agent's adapter (pure data), copied by the command service onto the session when a command starts it, and listed to the page. The page adds a drop target to the terminal window, a lightweight cue and a failure notice that overlay the window without changing its size, a transfer controller and one page-wide guard that stops the browser from opening a dropped file. Nothing else of Studio changes: no new route, no change to the page's policy or headers, no change to ordinary terminal input or output.

**What is reused (S-7):** the resource registry and its shutdown bounds, the forced-ending list, `TerminalSession.write` and `bracketedPaste` (the same pair that types a command into a running terminal, **S-2**), `TerminalSession.onEnded`, the registry's `activate`, the capability-checked channel and its per-connection payload raise, the connection's message routing and token buckets, the kernel-lock practice of `claim.ts`, and the command service as the sole module that knows adapters.

**What is new:** the `attachments/` server modules; the adapter declaration; one binary frame kind and a few text messages; the page's attach modules; a narrow constitutional exception (D-4); the test fixtures and guards that follow.

## 2. Architectural and domain changes

### 2.1 The adapter declaration (FR-001, FR-021, BR-4)

`packages/agents/src/invocation.ts` gains one optional, pure declaration on `AgentInvocation`:

```ts
/** Optional (Story v2.1/011): the agent turns an image's path, pasted into its prompt, into its own image placeholder. */
imageAttachment?: { delivery: "path-per-paste" };
```

`"path-per-paste"` means: the path alone, absolute, as **one bracketed paste for each image** (**F-1**, **F-5**; PD-1). `claudeCodeDescriptor` and `codexDescriptor` declare it. The declaration is browser-safe data, like `effortChange`; `offeredAgent` and the `commands` message are **not** changed (the page learns eligibility per terminal, below, not per agent). Tests in `packages/agents` assert that exactly these two declare it, that its shape is closed, and that no argument, path or flag is in it; its boundary guard is extended to name the field.

### 2.2 Eligibility is per terminal, decided where agents are known (FR-001)

Terminal code names no agent and imports no Agents package (guard). So **`commands.ts`**, the one module that knows adapters, copies the declaration onto the session it starts: `ProgramDetails` gains `imageDelivery?: "path-per-paste"`, set in the `details` it already builds (`apps/studio/src/server/commands.ts`, where `agent`, `target`, `effort`, `resumed` are set) from `adapter.invocation.imageAttachment`. The terminal registry's `list()` turns it into one boolean on the wire, **`images: true`** on the session item (`SessionSummary`, `SessionItem`); the declaration's value itself never leaves the server. A shell terminal, and a terminal whose agent declares nothing, has neither field, so it is not eligible (AC-001). Because every terminal with a program is started by a command (a continued conversation included), nothing is detected afterwards (D-2).

### 2.3 The server module family `apps/studio/src/server/attachments/` (FR-003 to FR-022)

| Module | Role | Imports of note |
|---|---|---|
| `limits.ts` | Every bound as a named constant, lowered only by a tuning seam (below). | none |
| `format.ts` | **Pure.** `sniff(bytes): "png" \| "jpeg" \| "gif" \| "webp" \| undefined` from the first bytes only (PNG signature `89 50 4E 47 0D 0A 1A 0A`; JPEG `FF D8 FF`; GIF `GIF87a` or `GIF89a`; WebP `RIFF`, four size bytes, `WEBP`), and the extension of each. Names and declared types are never an input. | none |
| `tree.ts` | **The module that touches `os.tmpdir()` and makes, validates and removes the tree** (PD-3, section 3): the root, the instance directory, the session directories and the stored files; sweeps abandoned instances. It knows nothing of how an instance proves that it lives: it asks `ownership.ts`. | `node:fs`, `node:os`, `node:path`, `node:crypto`, `./ownership.js` |
| `ownership.ts` | **The only place that names a lock, a platform constant or a kernel behavior** (C-1, section 3.2): three plain functions, `claim(instanceDir)` returning a handle that is held for the instance's life, `probe(instanceDir)` returning `"alive"`, `"dead"` or `"unknown"`, and `release(handle)`. This is the whole contract a replacement honors. It takes a directory path and never `os`. | `node:fs`, `node:path` |
| `store.ts` | `AttachmentStore`: the accounting (count and bytes per session, bytes per instance, in-flight reservations), the registration of a session's end (`session.onEnded` → remove its directory), `dispose()` (graceful) and `disposeSync()` (forced). Knows no agent and no message. | `tree.ts`, `limits.ts` |
| `protocol.ts` | Strict validation of the page's `image-begin`, `image-end`, `image-abort` text messages and of the chunk frame; the server's `image-ready` and `image-result` messages and their refusal classes (section 4). | none |
| `connection.ts` | `ImageConnection`: one per channel connection that sends an image message. Holds at most one transfer, enforces the rates and the in-flight memory bound, assembles the bytes, and on completion asks the store to keep them and the session to take the path. | `store.ts`, `protocol.ts`, `format.ts` |
| `index.ts` | `createAttachments(options)` and the hooks (test seams). | |

`run.ts` creates the store **before** the terminals, so that the instance's disposal runs after them (the registry disposes in reverse order): `resources.own("attachments", () => attachments.dispose())` and `forced.unshift(() => attachments.disposeSync())`. The sweep of abandoned trees is started once, after the instance reports ready and the observation and records have started, as `setImmediate(() => void attachments.sweepAbandoned().catch(() => undefined))`: it delays neither readiness nor the browser, and its failure is swallowed (FR-019). `ConnectionDeps` gains an optional `attachments`; `TerminalConnection` creates an `ImageConnection` lazily at the first image message, exactly as it does for documents, trees and searches.

### 2.4 Delivery into the session (FR-009 to FR-012)

`ImageConnection` calls one function of the store's collaborator, `deliver(session, path)`, which in **one synchronous step**:

1. returns `ended` unless `session.state === "running"`;
2. returns `no-paste` unless `session.bracketedPaste` (D-8; the same read as `commands.ts#typed`);
3. calls `session.write("\x1b[200~" + path + "\x1b[201~")` and maps `{ ok: false }` to `ended` or, for `too-large`, to `storage`;
4. on success calls `registry.activate(session.id, key)` (FR-012).

**The bytes written are exactly those and no others: no carriage return, no key, no text around the path** (FR-009). A guard asserts that the module contains no `\r`, `\n`, `13` or `"\x0d"` literal written to a session and that the bracketed-paste markers occur once each. The path is the stored file's absolute path, built by `tree.ts` from names it generated, and checked against `^/[A-Za-z0-9._/-]+$` before use (a temporary directory whose path fails it makes attachments unavailable, with the reason `storage`: edge case "a character an agent cannot take as a plain path"). Several images are pasted by separate `deliver` calls in order, one for each image, each after its own file is complete (PD-1: never one paste with several paths, because Codex converts only the single-path form, **F-5**).

The one write is not a user key, so it does not change what the user's own typing does: the session's input queue keeps its order, and a user's single input message is never split by it (FR-012, AC-012). A write is refused whole beyond the existing 4 MiB pending bound, which a path never approaches.

### 2.5 Ending, closing and shutdown hooks (FR-016 to FR-018)

- **Confirmed process end:** `store.accept(session, …)` registers `session.onEnded(() => remove(sessionId))` once per session, at its first image. `onEnded` fires from the pseudo-terminal's exit, which is what `end()` waits for, so an agent that exits by itself and a terminal closed after a confirmed end both trigger it, whether or not the window stays (D-7). An unconfirmed end leaves the session running and triggers nothing (`close` returns `failed`; the session stays).
- **Graceful stop (C-2):** `store.dispose()` runs after the terminals have been ended, within the existing 5 s bound (7 s with terminals). For each session directory it asks the registry's session whether its process end is **confirmed**, which is `session.state === "ended"` (set only when the pseudo-terminal reported the exit; a session that `endSync` merely signalled has not necessarily reported it). Confirmed: the directory is removed. **Not confirmed, or the session cannot be asked: the directory is left in place, untouched.** The instance directory is removed only when it is then empty. The lock is released last, when the descriptor closes.
- **Forced stop (C-2):** `store.disposeSync()`, in the forced-ending list (like `reporting.dispose()` and `documents.abandonSync()`), applies the same rule synchronously. A forced stop usually comes before the sessions have reported their exits, so it removes little or nothing; **what it leaves is removed by the recovery of section 3.2 at the next start**, once the instance is provably dead. Nothing is ever removed while the agent's process may still be using it.
- **A removal that fails** (for example the filesystem refuses) is retried by `dispose` and otherwise left to the next Studio's sweep; it never throws into a session.

## 3. (Persistence) Storage, ownership and recovery

*This Story has no database and no project file. Its persistence is the temporary tree, which is the place where the narrowest design decisions are.*

### 3.1 Layout and permissions (FR-015, NFR-3)

```text
<realpath of os.tmpdir()>/rdd-studio-attachments-<uid>/        mode 0700, owned by the user (the root)
    i-<16 hex>/                                                 mode 0700 (one per Studio instance)
        owner                                                   the lock file (below), mode 0600
        <session id, 32 hex>/                                   mode 0700 (one per terminal session)
            <24 hex>.<png|jpg|gif|webp>                         mode 0600 (one per stored image)
```

- The root is created with `mkdirSync(root, { mode: 0o700 })` if absent. If it exists it must be a real directory (`lstat`, never a link) owned by the user with no group or other permission bits; otherwise attachments are **unavailable** for the instance (nothing is chmod-ed or taken over), and a drop is refused with `storage`.
- Directories and files are created only by `tree.ts`, files with `wx` (never overwrite) and mode `0600`, names from `crypto.randomBytes`. A name from a dropped file or a client is never a path component (FR-015).
- The path pasted into the session contains no space, quote, backslash or control character (the regular expression of section 2.4).

### 3.2 The ownership proof: a kernel lock (PD-3, FR-019, BR-7; decision **P-2**)

The instance creates `i-<id>/owner` with `O_RDWR | O_CREAT | O_EXCL | O_NOFOLLOW | O_NONBLOCK | O_EXLOCK` and keeps the descriptor open for its whole life. Creation and locking are one atomic call, so there is no moment at which the file exists unlocked. The kernel drops the lock when the process dies, **however it dies**, and a recycled process number cannot fake it. This is the practice of `claim.ts`, which hard-codes the Darwin value of `O_EXLOCK` because Node does not expose it; `tree.ts` does the same, with `O_SHLOCK` (0x10) for the probe.

**Verified on this machine (2026-12-19, macOS 27.2.1, Node.js 24.22.2):** a process holding the exclusive lock on a file; another process probing it with `O_RDONLY | O_NOFOLLOW | O_NONBLOCK | O_SHLOCK` got `EAGAIN` while the holder lived, and success after the holder was killed with SIGKILL; a missing file gave `ENOENT`. This decides the three outcomes of the sweep:

| Probe of `i-<id>/owner` | Meaning | Action |
|---|---|---|
| `EAGAIN` (or `EWOULDBLOCK`) | an instance holds it: alive | leave it |
| opens | no process holds it: **provably dead** | remove the whole `i-<id>/` tree (while still holding the shared lock), then close |
| `ENOENT`, any other error, a name that is not `i-<16 hex>`, a non-directory, a link, a directory not owned by the user | unknown | **leave it alone** (FR-019) |

The one gap, stated: an instance that dies between creating `i-<id>/` and creating `owner` (microseconds) leaves an empty directory that nothing can prove abandoned; it is left. Nothing is decided by age, clock or process number.

`sweepAbandoned()` lists only the root's direct entries, never follows a link, never removes outside `i-<id>/` directories it has just proved dead, and runs once per start. Another user's root has another name (`<uid>`) and mode 0700, so it is neither listed nor touchable.

**Platform, and how it is kept replaceable (C-1).** This is macOS (and BSD) only, exactly like Studio's own exclusivity, which already refuses every other platform. It is the part of NFR-6 that is *not* platform-neutral. **Everything that is platform-specific is in one file, `ownership.ts`:** the Darwin flag values (`0x20`, `0x10`), the open flags, the meaning of `EAGAIN`, and nothing else. Its contract is three plain functions, `claim(instanceDir)`, `probe(instanceDir)` and `release(handle)`, with the three outcomes of the table above. `tree.ts`, `store.ts`, the connection and the page never mention a lock, a flag or a platform, and a guard asserts that the flag values and the words `O_EXLOCK` and `O_SHLOCK` occur only in `ownership.ts`. The upcoming Linux support Story can therefore replace that one file (and its tests) without touching the layout, the accounting, the protocol or the page. **No Linux support is written here, and no platform abstraction is added** (no registry, no strategy object, no interface with a second implementation): the contract is simply the file's three exports. The portable alternative considered, a Unix socket per instance that the sweep tries to connect to, needs `node:net` in a second module (a guard change), a path under the 104-byte socket limit and a staging step for the start-up race; it is for that Story to weigh. All other filesystem calls are portable in themselves; nothing is claimed for Linux.

### 3.3 Accounting and limits (FR-005, D-3)

`limits.ts` holds, lowered only by the seam `AttachmentTuning` (never set by the shipped command): `imageBytes` 10 MiB; `imagesPerTerminal` 20; `bytesPerTerminal` 100 MiB; `bytesPerInstance` 200 MiB; `chunkBytes` 256 KiB; `inFlightPerInstance` 4 transfers (at most 40 MiB held in memory at once, bounded again by `bytesPerInstance`); `framesBurst` 64 and `framesPerSecond` 64 (a 10 MiB image is 40 frames). A transfer **reserves** its declared size at `image-begin` (so racing transfers cannot together exceed a limit) and settles the reservation to the stored size at the end or releases it on every failure. Counts and bytes are per session in the store's memory; nothing is persisted. These are the approved numbers; with no removal control they are a terminal's ceiling for its process's life (D-3), which the page's `limit` message says.

### 3.4 What is deleted when (FR-011, FR-016, FR-017)

| Event | Deleted |
|---|---|
| A write to the session is refused or the session has ended before the write | that image's file, at once |
| The session's process exits (any way) | the session directory |
| Close confirmed | the same, through the exit |
| Graceful stop | the directories of the sessions whose process end is **confirmed** (`state` reads `ended`), then the instance directory if it is empty; a session whose end is not confirmed keeps its directory (C-2) |
| Forced stop | the same rule, synchronously; usually little or nothing, because the exits have not been reported yet (C-2) |
| The next Studio start | any **provably dead** instance's whole tree, which is where what the two rows above left is removed |
| The user removes the agent's placeholder | **nothing** (FR-013: nothing watches) |

## 4. API and channel changes (FR-022, NFR-3)

No HTTP route, request body or header is added or changed; the page's content security policy is untouched (a guard already asserts it byte for byte). Everything travels on the existing channel, for a connection that completed `claim` or `auth` (an unauthenticated connection that sends an image message is refused with the generic `refused` and closed 1008, like any other).

**Routing.** In `TerminalConnection.receive`: a text message whose start matches `^\{"type":"image-` goes to `#imageMessage`; a **binary** frame whose first byte is the new kind **`18` (`image-chunk`)** goes to `#imageFrame`; every other binary frame still goes to the documents. (The kind is declared once, next to the existing kinds 1, 2, 3, 16 and 17.)

**Messages.** Page to server:

| Message | Shape | Meaning |
|---|---|---|
| `image-begin` | `{type, id, session, size}` | `id` a whole number chosen by the page, per connection; `size` the file's bytes. Starts the one transfer of this connection (a previous unfinished one is abandoned). |
| chunk frame | kind `18`, header `{id, seq}`, body ≤ 256 KiB | The bytes in order; `seq` from 0. |
| `image-end` | `{type, id}` | The bytes are all sent. |
| `image-abort` | `{type, id}` | Discard the transfer. |

Server to page: `image-ready {id}` after a valid `image-begin`, and `image-result {id, outcome: "delivered"}` or `{id, outcome: "refused", reason, which?}`. A refusal class is one of `unsupported`, `too-large`, `limit` (with `which`: `images`, `terminal` or `instance`), `no-paste`, `storage`, `ended`, `unavailable` (the session is unknown, not eligible, or the instance is stopping), `busy` (the instance's in-flight bound) and `invalid` (the declared size, the sequence or the total does not match). No message carries a path, a stored name or content.

**Rules (all in `protocol.ts` and `connection.ts`):**

- Exact keys, known types, integers in range, the session identifier a 128-bit hex string; a malformed or out-of-order message, an over-rate flood, or a frame for no transfer **closes that connection** (1008), as every other terminal message does. A late message for a session that was closed is answered `unavailable`, not punished (the registry's retired set).
- **Early refusals, no bytes wasted:** `image-begin` is answered `refused` at once for an ineligible or ended session, a program that has not asked for bracketed paste, a size over the limit, or an exceeded quota. The format is judged on the **first chunk** (`unsupported` is answered and the rest of the transfer ignored). The decision is taken again at `image-end`, because the state may have changed.
- **Bounds:** the transfer holds its bytes in memory (at most 10 MiB) and nothing on disk until they are complete and judged; so a refused or interrupted transfer leaves **no partial file** (NFR-2). One transfer per connection; four per instance. **There is no timer:** a transfer is abandoned when its connection closes or when the same connection begins another (NFR-1; AC-013 forbids a timer for attachment state).
- **Ordering and head-of-line.** The frames share the connection with the user's keystrokes. The page paces them (section 5) so that a 10 MiB drop does not delay echo beyond the existing bound; this is verified (VC-17).
- **Completion** (`image-end`): total bytes equal `size` → `sniff` → quota settle → `tree.writeImage` (async, `wx`, 0600) → re-check the session still runs → `deliver` → `image-result`. Any failure after the write removes the file.

## 5. User interface changes (FR-006 to FR-008, FR-012, NFR-5)

### 5.1 Page modules (`apps/studio/src/page/terminal/attach/`)

| Module | Role |
|---|---|
| `protocol.ts` | **Pure.** Encoding of the four messages and the chunk frame, strict decoding of `image-ready` and `image-result`, the sentence for each refusal class and for the failures that arise in the page (a file over 10 MiB, the connection lost, no capability). The limit constants are mirrored here and a test asserts they equal the server's (as the terminal-name rule is held twice). |
| `transfer.ts` | **Pure state machine**, injected reader, scheduler and sender: for one drop, each file in order, one transfer at a time; reads a file with `file.slice(a, b).arrayBuffer()` a chunk at a time (never the whole file in a page buffer); yields to the scheduler between chunks (PD-5); stops on a refusal and goes on to the next file; produces notices. |
| `drop.ts` | **DOM adapter.** `dropHandlers(...)` for the terminal window element (`dragenter`, `dragover`, `dragleave`, `drop`): accepts only a drag whose `dataTransfer.types` contains `Files`, sets `dropEffect = "copy"`, and passes `dataTransfer.files` to the controller. `installPageGuard(window)`: one `dragover` and one `drop` listener on the page that call `preventDefault()` **only** when the drag has `Files`, so that the browser never opens a dropped file (FR-006); text, link and editor drags are untouched. |
| `notice.ts` | **Pure.** The model of the one notice per terminal (a class, its sentence, a sequence number) and its reduction. |

`TerminalController` (the only module that sends terminal messages, a guard) gets one method, `attachImages(id, files)`: refuses and says why if the page is not live, has no capability, or the session is ineligible or ended; otherwise `#activate(pane)` (so the dropping page becomes active), runs the transfer, and, when it ends, calls `pane.port.focus()` (FR-012). `applyServer` in `terminals.ts` keeps `images: true` on the session item. `connection.ts` routes `image-ready` and `image-result` to the controller. `main.tsx` calls `installPageGuard` once. No page module reads a dropped file's name (the server never receives it; the page does not display it).

### 5.2 The cue and the notice (FR-006, FR-007, FR-008)

Both are drawn by `TerminalWindow.tsx` inside the existing `<section className="terminal-window">`, **absolutely positioned over the screen area** (`pointer-events: none` for the cue), so that the terminal's box, and therefore its columns and rows, never change: the emulator's `ResizeObserver` does not fire, no `resize` message is sent and `session.resizeApplications` does not move (AC-008, AC-009). The existing status lines below the screen (ended, ending, dropped output) are not used for these, because they take space.

- **The cue:** a local React state `dragging`, true between `dragenter` and `dragleave`/`drop` over an eligible window; a lightweight ring and a short label ("Drop to attach"). It is not drawn over an ineligible or ended terminal, nor over a wrapped (small) cloud, which has no drop target at all (spec edge case; wrapped state hides the window).
- **The notice:** the newest failure of a drop in that terminal, as a short sentence with its cause, in an element with `role="status"` and `aria-live="polite"`, with a text label and an icon (never color alone), shown until the next drop, a keypress in that terminal or a close control, whichever comes first, **without a timer** (NFR-1). A drop that succeeds shows **no** success text (FR-007: Studio does not claim receipt); the cue simply ends, and the agent's placeholder appears.
- **CSS:** in `studio.css` (relative units only, a guard), theme-keyed, reduced-motion safe.
- **The Sandbox decides** the look, placement, wording and behavior on a wrapped cloud ([section 10](#102-sandbox-recommendation-and-plan)); those are not requirements.

`packages/presentation` is **not changed**: the cue and the notice are in the consumer's (Studio's) terminal body, so the shared presentation package gains no capability and the public Landing consumer shows no drop target (*Presentation deliverables*).

## 6. Cross-cutting requirements

| Obligation | How this plan satisfies it |
|---|---|
| **Project isolation (§6)** | The only change is the narrow exception D-4 (below, PD-2). Studio's reads and writes of the project are unchanged; nothing is stored in the project or `.rdd`; the attachment tree is touched only by `tree.ts`; the original file is never read by the server. |
| **Local-first, Version control independence, Shared Core, Methodology authority** | No cloud, account, database, Git or methodology rule. Studio only; the CLI is unaffected. |
| **Agent independence** | Only the agent's own path-to-placeholder behavior is used (**F-1**, **F-5**); no credential, setting or flag; no agent is started or configured. |
| **Distribution integrity** | New files under `dist/server/attachments/` and `dist/page` enter `tools/distribution/contract/inventory.json` (its delta test is updated); no dependency is added. The distribution disclosure `studio-terminal` (`required-disclosures.json`) and the shared terminal notice are extended (section 7). |
| **Presentation deliverables** | `packages/presentation` unchanged; no filesystem, server or storage capability in a shared module. |
| **Sandbox isolation** | Production code does not import the Sandbox case. |
| **Filesystem truth** | The notice says only what Studio did; a file that is gone is not claimed readable (BR-5). |
| **Security boundaries** | Authenticated channel only; strict validation; no route, header or policy change; private modes; no link followed; names generated; bytes never executed or parsed; terminal output boundaries unchanged. |
| **Privacy / data** | Affected data: image bytes, dropped file names (page memory only), stored paths (server memory and the pasted bytes only). **No project-defined data classification applies: `none`.** A screenshot is treated as sensitive user content: never logged, printed, put in an error, written to the project or kept in browser storage. |
| **Registries** | No Issue or Release Blocker is created or changed by this plan. The Issue registry holds no Known Behavior about drag, paste or temporary files (searched). **Note:** the existing statement that the temporary folder of Story 006 "stays until macOS clears it" after a kill is *not* changed by this Story; D-4 covers it, and a recovery for it is not part of this Story. |
| **Performance** | No timer, no polling; echo bound during a transfer (VC-17); memory bound (VC-16). |

### PD-2. The constitutional exception (D-4), proposed wording

The Product Owner approved a narrowly scoped exception (D-4) and reserved the **exact wording**. Proposal, for `AGENTS.md` §6 *Project isolation*, appended to the existing rule (which stays as it is):

> **Exception: Studio-owned private temporary resources.** Studio may create, use and remove private temporary resources of its own (folders, files and local sockets that only the current user can read) in the operating system's temporary directory, for a capability that is named in the Fundamental Knowledge together with the resources it makes, how they are removed at every ending and after an abnormal ending, and the guards that hold it. Such resources are never inside the project, are listed and removed only within the tree that Studio itself made, hold no content that Studio did not store there, and give Studio no right to read or change anything else outside the project boundary. This exception weakens no other rule of this section.

**The Product Owner approved this exact text on 2026-12-19 (P-1).** The exception is applied to `AGENTS.md` as the first act of Implement (a constitutional change, not made in Plan), before any code that needs it (AC-024); a guard then asserts that the only modules that reference the temporary area are `attachments/tree.ts` and `reporting/socket.ts`. Story 006 changes nothing; its E-1 remains its own record and falls under this exception.

## 7. Documentation, disclosure and Fundamental impact (PM-1, FR-014, FR-023)

**What changes, and where, by stage.**

| Where | Change | When |
|---|---|---|
| `shared/terminal-notice.ts` (`TERMINAL_NOTICE`), `tools/distribution/contract/required-disclosures.json` (`studio-terminal`), the `rdd studio --help` text | Extended, identically (AC-021), with: images you drop on an agent's terminal are copied to a private temporary folder outside the project and kept until the terminal's process ends; the agent reads them from there. **The distribution statement's present sentence "Studio types nothing into a running terminal, except that pressing Change beside a session's effort puts the agent's effort command at the prompt" is already out of date** (the effort control was removed on 2026-12-17, and a command can be typed into a running conversation since 2026-12-19). It is rewritten in the same edit to name the two real cases: a command sent to a running conversation, and the path of a dropped image. Where the notice is repeated is found by search and every copy updated, with a test that they are equal. | Implement |
| `knowledge/fundamental/product/studio.md` | *Terminals*: a new paragraph on image attachments (the gesture, the formats and limits, what is pasted and what is not, the lifecycle, the **limitation of FR-014**, what was verified); the sentence "the only data that reaches a session is the user's own keyboard and paste input …" gains the dropped image path as an exception caused by the user's own gesture; the *Lifecycle* section's list of what Studio writes gains the temporary tree. | Reconcile |
| `knowledge/fundamental/technical/studio.md` | The server module table, the page modules, the new message and frame kind, the guards, the suites. | Reconcile |
| `knowledge/fundamental/product/agent-integrations.md` | A row in the declaration table (`imageAttachment`); the verified facts (F-1 to F-9, with the agent versions) and what was not verified. | Reconcile |
| `knowledge/fundamental/product/visual-world.md` / `technical/visual-world.md` | The cue and the notice in the terminal window, if the Sandbox's design is more than a caption. | Reconcile |
| `knowledge/fundamental/testing/test-infrastructure.md` | The new suites and the by-hand SC-006. | Reconcile |
| Public Documentation (PM-1) | **Impact check run at Specify (2026-12-19): no drift.** To update: `studio/terminals` (the gesture, formats, limits, privacy, the FR-014 limitation, the fact that attachments exist only in terminals that a command started), `studio` (one line in the overview), `reference/troubleshooting` (each failure sentence and its cause), `guides/ai-agents` (giving an agent an image). `reference/platforms` only if a platform note changes (it should not). The other pages that declare `product/studio.md` or `product/agent-integrations.md` as a source are re-verified one by one with `tools/presentation verify-page` after Reconcile has updated Fundamental, never as a bulk acceptance. **No availability term, definition or publication restriction changes**, and the pages distinguish the development state from a released one. | Implement (the page edits, with their validation at the parent-slice gate), Reconcile (the impact check again after Fundamental, then the re-verification) |

## 8. (Verification) Mapping of every requirement and criterion

Layers: **U** unit, **I** integration (in-process or real PTY), **G** guard, **C** component (static render, state machine), **B** real browser (`tests/browser`, Chromium and WebKit), **P** process-level (`apps/cli/test`, the shipped command, a raw channel client), **H** by hand.

| Requirement | Criterion | Verification |
|---|---|---|
| FR-001, FR-021 | AC-001 | **U** agents declaration data and exact set; **I** registry list gives `images` only for a declaring program session; **C** the page offers a drop target only for `images` and `running`; **B** SC-003 |
| FR-002 | AC-002 | **B** SC-001 (a synthetic `DataTransfer` with a `File`); **H** SC-006 and the Product Owner's four probe checks (D-5) |
| FR-003 | AC-003 | **C** `transfer.ts` order and continue-after-refusal; **P** SC-002 |
| FR-004 | AC-004 | **U** `format.ts` over the signatures, a name or type that lies, truncated and empty files, SVG, BMP, TIFF, HEIC; **I** the stored bytes equal the sent bytes |
| FR-005 | AC-005 | **U** store accounting at, one below and one above each limit, with racing reservations; **P** SC-005 |
| FR-006 | AC-006 | **C** cue state; **B** SC-001 and SC-003 (cue during `dragover`; a drop on the page background and on an ineligible terminal leaves the address and the page unchanged; a text drag is not stopped) |
| FR-007 | AC-007 | **U** each class has a sentence and no success sentence exists; **C** notice reduction and render (`role="status"`, text and icon); **P** SC-005 |
| FR-008 | AC-008 | **G** no attachment list, thumbnail, footer or removal control in the page sources, no `<img>`, `createObjectURL` or `FileReader`; **B** SC-001: `cols`, `rows` and `session.resizeApplications` unchanged across cue and notice |
| FR-009 | AC-009 | **I** a session whose input is captured: the bytes are `ESC[200~`, the path, `ESC[201~` and nothing else, once per image, in order; **G** no `\r` written by attachment code; **P** SC-001 and SC-002 |
| FR-010 | AC-010 | **I** `no-paste`: nothing written, file removed, class returned; **P** SC-005 |
| FR-011 | AC-011 | **I** the session ends or refuses between the write of the file and the paste: file removed, `ended`; nothing written twice |
| FR-012 | AC-012 | **I** `activate`, one-step write, no interleaving inside another message of the user's input; **C** focus returns to the pane; **U** differential test: for a recorded set of key sequences the bytes written to a session are identical with and without the attachment code present |
| FR-013 | AC-013 | **G** attachment code reads no output, inspects no agent, has no timer and looks for no placeholder |
| FR-014 | AC-014 | **G** a documentation check that the three places state it (Fundamental, public page, Sandbox report); **H** the Sandbox shows it with a real Codex update notice |
| FR-015, FR-020 | AC-015 | **U/I** `tree.ts` over a temporary root: layout, modes, generated names, no link followed, no write outside the tree; **G** `os.tmpdir()` only in `attachments/tree.ts`, every filesystem write call only in `attachments/tree.ts` and `attachments/ownership.ts` (and, as today, `claim.ts` and `reporting/socket.ts`), and the lock flags only in `ownership.ts` (C-1) |
| FR-016 | AC-016 | **P** SC-002: the file exists after further turns and when the (fixture) placeholder is gone; nothing reacts to output |
| FR-017 | AC-017 | **I** exit by itself, exit by close, an unconfirmed end (a scripted `failed`); **P** SC-002 |
| FR-018 | AC-018 | **P** SC-002: with the terminals' processes ended, a graceful stop and a second signal leave no instance directory; **I** (C-2) a session whose end is scripted as not confirmed (a failing listing, or a stop before the exit is reported) keeps its directory through `dispose` and `disposeSync`, nothing is removed while its process may run, and the next start's sweep removes it |
| FR-019, BR-7 | AC-019 | **I** a real child process that holds the lock and is killed with SIGKILL; a live holder; a missing `owner`; a link; a foreign name; **P** SC-004 with two live instances of two projects |
| FR-022 | AC-020 | **I** channel: cookie-only connection refused, no store, no delivery; no new route (the existing refusal tests); the header test unchanged; a 10 MiB image within the bounds; the unauthenticated payload limit still applies |
| FR-023 | AC-021 | **U** one equality test across the notice, the help text, the packaged statement and the contract file |
| NFR-1 | AC-022 | **I** (VC-17) echo p95 in a second session while a 10 MiB image is transferred (the existing 50 ms bound); the heap after a full collection returns within a stated margin (VC-16, the existing memory-probe pattern) |
| NFR-2, NFR-4 | AC-023 | **I** forced failure at each step through the tuning seam (a full, read-only or missing temporary directory); **G** nothing logged or printed in `attachments/` |
| NFR-5 | AC-007 | **C** the notice is a polite live region with text and icon; **B** the cue and notice are present in the accessibility tree; **H** a keyboard and screen-reader pass in the Sandbox (the specification has no separate accessibility criterion) |
| BR-9, D-4 | AC-024 | **G** only `attachments/tree.ts` and `reporting/socket.ts` reference the temporary area; **H** the Product Owner's approval of the wording of PD-2 recorded before the code |
| Sandbox | AC-025 | the Sandbox stage (section 10) |
| PM-1 | AC-026 | the Documentation validator at each parent-slice gate; `verify-page` at Reconcile |

## 9. Verification: test scenarios (pre-implementation QA gate)

Six scenarios, within the 3 to 6 budget for the Story. SC-001 and SC-003 run in a real browser (Chromium and WebKit) against a real Studio instance with the **fixture agent** (extended, section 11); SC-002, SC-004 and SC-005 are process-level scenarios against the shipped command with a raw channel client; SC-006 is by hand with the real agents, and runs only because the Product Owner asked for it (D-6; real-agent runs stay outside the automatic suites).

### SC-001: Drop an image onto an agent's terminal [Happy Path]
- **Target Surface:** Studio's page in Chromium and in WebKit, a real instance, a command-started terminal whose program is the fixture agent with bracketed paste on and its input captured.
- **Precondition:** An initialized synthetic project with the integration installed; the fixture agent started by a command from the page, running; a PNG file of a few hundred bytes made by the test; the terminal's columns, rows and `resizeApplications` noted.
- **Steps:**
  1. Dispatch `dragenter` and `dragover` with a `DataTransfer` holding one `File` over the terminal window.
  2. Dispatch `drop` with the same `DataTransfer`.
  3. Wait for the fixture's capture to show input.
  4. Type the characters `ok` in the terminal.
- **Expected Result (Pass/Fail Oracle):** After step 1 the cue is present and the page's address is unchanged; the cue is gone after step 2; the capture holds exactly `ESC[200~` + an absolute path inside the per-user temporary tree + `ESC[201~` and no `\r`; the file at that path exists with mode 0600 and the same bytes as the dropped file; the project's files are unchanged; columns, rows and `resizeApplications` are those noted; no success text is shown; the terminal input has the focus and `ok` reaches the capture after the paste.

### SC-002: Several images, then the end of the process [Happy Path]
- **Target Surface:** the shipped `rdd studio` process, a raw authenticated channel client, the fixture agent with bracketed paste on.
- **Precondition:** A running command-started terminal; three small files: a PNG, a text file, a JPEG.
- **Steps:**
  1. Send the three files, in this order, each as `image-begin`, chunk frames and `image-end`, one after another.
  2. Read the capture and the tree.
  3. Make the fixture agent exit by itself (its `/exit`), leaving the terminal's window listed.
  4. Read the tree. Start a second terminal with an image, then stop Studio with SIGINT and read the tree; repeat the second part with a second SIGINT.
- **Expected Result (Pass/Fail Oracle):** The results are `delivered`, `refused unsupported`, `delivered`; the capture holds two separate pastes in the order PNG, JPEG and nothing else; both files exist after step 2 and still exist after any further input; after step 3 the session's directory is gone though the session is still listed `ended`; after the graceful stop and after the forced stop, the fixture's processes having ended, no instance directory remains (the case of a process whose end is not confirmed is the integration check of AC-018: its directory stays until the next start).

### SC-003: Where a drop is not accepted [Edge Case]
- **Target Surface:** Studio's page in Chromium and in WebKit.
- **Precondition:** One shell terminal, one command-started agent terminal that has ended, and one command-started running agent terminal; a PNG file.
- **Steps:**
  1. Drag a file over the shell terminal and drop it.
  2. Do the same over the ended terminal and over the page's background (the sky).
  3. Drag a text selection from a document window and drop it on the running agent terminal.
- **Expected Result (Pass/Fail Oracle):** In steps 1 and 2 no cue is shown, nothing is sent to any session, no file is stored, and the page's address, content and state are exactly as before (the browser did not open the file); in step 3 the drag is not intercepted (no cue, no `preventDefault` on a drag without `Files`), and no image message is sent.

### SC-004: A killed instance's images are recovered, a live one's are not [Offline / Cross-Cutting]
- **Target Surface:** the shipped `rdd studio` process, three synthetic projects, the real temporary directory (redirected for the test through `TMPDIR`).
- **Precondition:** Instance A and instance B (different projects) running, each with one stored image; instance C not started.
- **Steps:**
  1. Kill instance A with SIGKILL.
  2. Start instance C (a third project) and wait until it reports ready and the sweep has run.
  3. Read the tree. Then stop B gracefully and C gracefully.
- **Expected Result (Pass/Fail Oracle):** After step 2 A's `i-…` directory and its images are gone; B's directory and image are untouched and B still delivers a new image; C's own directory exists; start-up time to ready is not delayed beyond the existing bound by the sweep; after the last step the root holds no instance directory.

### SC-005: A drop that cannot succeed says why and leaves nothing [Guard]
- **Target Surface:** Studio's page and server (a real instance in a browser for the visible sentences; the raw channel client for the rest).
- **Precondition:** Terminals started with the fixture agent in three variants: bracketed paste off; on; on with the tuning seam lowering the limits to a 1 KiB image, 2 images per terminal, and a read-only temporary root for a fourth terminal.
- **Steps:**
  1. Drop a valid PNG on the terminal with bracketed paste off.
  2. On the others, drop an image over the size limit, a third image over the count, a file that is not an image, and a valid image where the root is read-only.
  3. In the browser, close the channel (server restart of the connection) in the middle of a transfer.
- **Expected Result (Pass/Fail Oracle):** Each failure shows its own sentence naming the cause class in a polite live region with text and icon, no file remains in the tree, nothing at all is written to any session, `resizeApplications` is unchanged, every other session still answers, and no sentence says that anything was attached or received; after step 3 the interrupted transfer left no file and no paste.

### SC-006: A real agent takes the pasted images and the user sends them [Happy Path, by hand, real agents]
- **Target Surface:** a real Claude Code and a real OpenAI Codex, each in its own terminal, each driven by the Sandbox receipt probe and then by the Product Owner's own typing; later, after implementation, once more through Studio's own page in the Product Owner's two browsers.
- **Precondition:** The versions of the research (Claude Code 2.1.353, Codex 0.178.0) or later, the Product Owner logged in to both. **Two visually distinct images, made by the probe so that each can be told from the other and from any default (C-3):** image **A**, an orange background with a large dark-blue circle in the middle; image **B**, a light-green background with a large magenta triangle, point up, in the middle. Both 400 by 400 pixels.
- **Steps (plain wording, one action each; the places are named in section 10):**
  1. In the **probe terminal**, run the probe for Claude Code with image A only. Watch the agent's prompt.
  2. When the probe says it pasted the path, check that the prompt shows an `[Image #1]` placeholder and that nothing was sent.
  3. Type "Describe the image: the background colour and the shape in the middle." and press Enter yourself. Read the answer.
  4. Repeat steps 1 to 3 for Codex.
  5. Run the probe again for each agent with **both** images (A pasted first, then B at once after it). Check that two placeholders show, then type "Describe each image in the order I attached them: the background colour and the shape in the middle." and press Enter yourself. Read the answer.
  6. For Claude Code, run the two-image probe once more, delete the **first** placeholder with Backspace before sending, send the same question, and read the answer.
- **Expected Result (Pass/Fail Oracle):** For each agent: in step 3 the answer says an orange background with a dark-blue circle (receipt of one image); in step 5 the answer describes **both** images, orange with a dark-blue circle and light green with a magenta triangle (both reached the model in two quick pastes); the placeholders appeared without any keystroke from the probe and the probe wrote no Enter. **The order in which the two images are described, and which image remains after a placeholder is deleted in step 6, are not part of the oracle: they are the accepted limitation of specification D-9** (observed with Claude Code 2.1.353 when pastes are written back to back; recorded with the evidence in `02b-sandbox-notes.md`; no order is claimed). Anything else is recorded as the finding that the Product Owner decides on (OQ-6). *(Relaxed on 2026-12-19 at the close of the Sandbox, on the Product Owner's explicit instruction.)*

**Coverage gaps, stated.** The real operating-system drag is exercised only by hand (D-5: four checks done on a probe page; SC-006 repeats it in Studio after implementation). A browser's real file reading is exercised by the synthetic `File`, which is the same API. Only Safari and Chrome on macOS are claimed.

## 10. Risks, mitigations and the Sandbox

### 10.1 Potential risks and mitigations

| # | Risk | Mitigation |
|---|---|---|
| **R-1** | **A real agent may not take Studio's paste all the way to the model** (the conversion was observed, the receipt was not: **F-10**, **F-11**), or two quick pastes may race in Codex. | SC-006 in the Sandbox, before Tasks (D-6). If it fails, the finding goes to the Product Owner; nothing is implemented first. |
| **R-2** | **The paste goes to a dialog** (**F-9**). | Accepted and documented (FR-014); no state detection, by decision. The Sandbox shows it. |
| **R-3** | **Head-of-line blocking:** a 10 MiB drop shares the connection with the user's keystrokes. | Chunks of 256 KiB, a yield between chunks in the page, one transfer per connection, the echo bound as VC-17. If the bound fails, the chunk size and pacing are tuned in the Plan's own terms; no new mechanism is needed. |
| **R-4** | **The lock flags are Darwin constants** (`0x20`, `0x10`). | The same constants as `claim.ts`; a test pins them by the verified behavior (a killed holder), so a platform that behaves otherwise fails loudly. Decision P-2. |
| **R-5** | **macOS removes old files from its temporary area** during a very long session. | BR-5: Studio never claims a file is readable; the agent's placeholder normally carries the image already (F-11 not verified). Documented. |
| **R-6** | **An agent version changes how it takes a pasted path.** | The declaration is per adapter and the facts name the versions (Claude Code 2.1.353, Codex 0.178.0); the Documentation says so; a version drift is a finding, not a silent assumption. |
| **R-7** | **The page-wide drop guard interferes with another drag** (the editor's text drags, a link drag). | It calls `preventDefault` only for a drag whose types contain `Files`; SC-003 step 3 and a component test cover it. |
| **R-8** | **Existing guards forbid what this adds** (writes outside `claim.ts` and `reporting/socket.ts`, `os.tmpdir`, sockets, a new binary kind). | Each guard is changed in the same slice as its cause, named in the slice's Cross-Cutting line, with an added assertion that holds the new boundary (AC-015, AC-024). |
| **R-9** | **Memory:** 4 in-flight transfers hold up to 40 MiB. | Bounded by `inFlightPerInstance` and by the instance byte limit; measured (VC-16). |
| **R-10** | **An instance dying between creating its directory and its lock file** leaves an empty directory. | Accepted and stated (section 3.2); nothing is decided by age. |
| **R-11** | **A drag source that is not a file** (an image dragged out of another web page) arrives as a URL. | Ignored by design (no cue for it without `Files`), documented as an edge case. |
| **R-12** | **A program that ignores the hang-up outlives a killed Studio** and may find its images removed by the next start's recovery (C-2). | Stated as a residual in the specification's edge cases and in the terminal disclosure's existing class of detached programs; the recovery cannot know anything about a process of a dead instance, and the Product Owner accepted deferral to it. |
| **R-13** | **Several images pasted back to back may be attached by an agent in a different order from the one pasted** (observed in Claude Code 2.1.353: placeholder numbers and the image left after a deletion did not match the paste order). | **Accepted by the Product Owner (D-9).** Documented (AC-014); no mitigation and no claim of order; a pause between pastes was seen to give the pasted order with two small files, as an observation only. |

### 10.2 Sandbox recommendation and plan

**Sandbox: required** (spec section 4 and AC-025), and recommended on its merits: the cue and the notice are visual and interactive, and the receipt of an image by a real agent can be known only by trying it.

The Sandbox stage (`/rdd-sandbox`), mock only and never touching production code, has **two parts**:

**Part A, the interaction case** (`apps/sandbox/src/experiments/v2.1/011-terminal-image-attachments/`). A mock terminal window drawn with the production `TerminalCloudFrame`, a static screen of fixed rows, **and a live readout of its columns and rows**, so that "never resizes" is visible. The Product Owner uses real drags (a Finder file and the floating thumbnail) over it. It offers, to choose among: **3 cue designs** (a ring; a tinted screen with a centered label; a bar along the top edge), **2 notice designs** (a bar over the bottom rows; a corner card), a **failure simulator** for each cause class of FR-007, the **wrapped cloud**, **narrow window** and **dark theme**, and a **keyboard and screen-reader pass**. It records the decisions: which cue, which notice, their wording, where the notice goes when the window is small, and what a wrapped cloud does on a drag. Rejected variants are removed after the decision, with a line each in the Story's notes (the Product Owner's standing preference).

**Part B, the real-agent receipt probe** (SC-006; OQ-6 and D-6). A throwaway script, kept in the Sandbox notes and **not committed as code** (it is not part of any workspace and uses the repository's already installed `node-pty` by path, as the research probes did): it makes a private temporary folder, writes into it the two visually distinct images of SC-006 (A, an orange background with a dark-blue circle; B, a light-green background with a magenta triangle; drawn pixel by pixel by the script itself, no image library) with the tree layout of section 3.1, starts the real agent on a pseudo-terminal attached to the Product Owner's own terminal, waits for the Product Owner to press a key, writes **`ESC[200~` + path + `ESC[201~` and nothing else**, and then hands the terminal over for the Product Owner's own typing. It removes the folder at the end. By-hand steps name the places: **the probe terminal** (a tab of the Claude app's Terminal panel, in the repository), **the agent's prompt** (what the probe starts inside it). Nothing is sent by the probe; the Product Owner's Enter is the only submission. If the Product Owner prefers, the side work (creating the images, running the probe's start-up) is done by the agent when told "ready".

The Sandbox must also decide or record: whether two quick pastes need a pause for Codex (OQ-6), and the exact wording of the FR-014 limitation for the Documentation. If a Sandbox decision changes an `FR` or `AC`, the refinement gate of `/rdd-plan` applies.

## 11. Delivery boundaries for `/rdd-tasks` (not a task breakdown)

Dependencies in the order they unlock each other; the parent-slice decomposition itself is for `/rdd-tasks`.

1. **Authority first:** the constitutional exception applied with the Product Owner's approved wording (AC-024); the adapter declaration and its tests.
2. **Storage and ownership:** `format`, `limits`, `ownership` (the only file with the lock, C-1), `tree` (layout, modes, the sweep), `store` (with the confirmed-end rule of C-2), with their unit and integration tests and guards, and the distribution inventory entries. Nothing is reachable from the channel yet.
3. **Transfer and delivery:** the protocol, `ImageConnection`, the routing in `TerminalConnection`, `commands.ts` details, the registry list field, `run.ts` wiring; the fixture agent's `bracketed` and `capture` words; SC-002, SC-004, SC-005 server part and VC-17.
4. **Page:** the attach modules, the controller method, the model field, the cue and the notice (to the Sandbox-approved design), the page guard, CSS; SC-001, SC-003, SC-005 browser part.
5. **Words and documents:** the notice and disclosure edits, the public Documentation pages, their validation (each parent slice runs the Documentation validator).
6. **Real-agent receipt (SC-006)** once more through Studio, by hand.

Cross-cutting items each slice must carry: the guard it changes, the inventory entries of its new files, the Documentation validator, the data and privacy rules of section 6. **Test seams** (never set by the shipped command): `StudioHooks.attachments` with `root` (the temporary directory), `tuning` (limits), `fail(step)` (the steps `root`, `mkdir`, `lock`, `write`, `remove`), and `control` (hands a test the store).

**Fixture changes (test code only):** the fixture agent (`apps/studio/test/fixtures/agent/fixture-agent.mjs`) gains the command words `bracketed on|off` (set or reset the terminal mode `?2004`) and `capture` (record every byte received from then on, as hex lines, to `<bin>/input.log`); its README comment lists them. The fixture CLI passes the new hook through an `RDD_FIXTURE_ATTACHMENTS` variable, like `RDD_FIXTURE_DOCUMENTS`.

## 12. Decisions at this gate

**Outcome (2026-12-19): the Product Owner approved P-1 to P-5 as recommended, including the exact constitutional wording of section 6, with the three clarifications below.** The decisions are kept with their reasons.

### Clarifications of the approval

- **C-1. The lock stays isolated in the temporary storage layer; no Linux, no speculative abstraction.** Done in section 3.2 and in the module table: `ownership.ts` is the one file that names a lock, a flag or a platform behavior, with a three-function contract; a guard keeps it so. The upcoming Linux Studio Support Story replaces that file and its tests; nothing else of image attachments changes. No Linux code and no platform layer is written here.
- **C-2. Cleanup never removes images that an agent process may still be using.** A session's images are removed only when that session's process end is confirmed (`state` reads `ended`). If the end cannot be confirmed, including at a forced stop, the images stay and the recovery of the next start removes them once the instance is provably dead. This amends **FR-018** and **AC-018** of the specification (identifiers unchanged), by the Product Owner's explicit instruction; section 2.5, section 3.4, the mapping of section 8, SC-002 and risk R-12 carry it. A residual is stated: after a crash, a program that outlives Studio may lose its images to the recovery.
- **C-3. The real-agent check uses visually distinct images.** SC-006 and Sandbox Part B now use image A (orange, dark-blue circle) and image B (light green, magenta triangle), a description question that names each image's colour and shape, and an oracle that requires both to be described correctly and in order, so that receipt by the model, not only a placeholder, is what passes.

### The decisions (all approved)

**P-1. The wording of the constitutional exception (PD-2).** You approved the exception in principle (D-4) and a constitutional text is yours alone. The proposal is in section 6. It permits only Studio-owned, user-private resources in the temporary directory, for capabilities named in the Fundamental Knowledge, listed and removed only within Studio's own tree, never in the project and never over content Studio did not store. *Recommendation:* approve it as written, or give me your edits; it is applied to `AGENTS.md` only after you do, as the first act of Implement.

**P-2. The ownership proof is a macOS-only kernel lock.** It is the practice of `claim.ts`, was verified on this machine to survive SIGKILL, has no start-up race, and needs no new import. Your constraint asks for cross-platform mechanisms "where practical": the portable alternative (a Unix socket per instance) is not race-free without extra staging, adds `node:net` to a second module, is limited by the socket path length, and cannot be verified on Linux in any case because Studio itself runs only on macOS. *Recommendation:* the lock. If you prefer the socket, the cost is a larger design and one more guard exception, and the plan's section 3.2 changes.

**P-3. Rewriting the stale sentence of the terminal disclosure.** The distribution statement still says "Studio types nothing into a running terminal, except that pressing Change beside a session's effort puts the agent's effort command at the prompt". That control was removed on 2026-12-17, and since 2026-12-19 a command can be typed into a running conversation. This Story has to edit that sentence to add the dropped path; I propose to make it true in the same edit (the two real cases), which is a documentation correction inside the disclosure's own scope. *Recommendation:* yes. If you want the correction kept apart, say so; the extension of the sentence still needs the true list.

**P-4. A stalled transfer has no timer.** The spec forbids a timer or polling for attachment state. A transfer that stops sending (a page that froze) is therefore abandoned only when its connection closes (the channel's heartbeat ends dead ones) or the same connection begins another; it holds at most 10 MiB and one of four in-flight places meanwhile. *Recommendation:* accept.

**P-5. Two Sandbox parts, the second a throwaway probe.** Part B proves that a real agent takes Studio's exact bytes, without production code. It means you type a prompt to each real agent twice, which makes real model requests on your accounts (a few tokens each). *Recommendation:* accept.

**Recorded, not asked:** the page-wide guard stops the browser from opening a dropped file everywhere on the page (FR-006), and only for a drag that carries files; CodeMirror's text drags are untouched (SC-003 step 3).
