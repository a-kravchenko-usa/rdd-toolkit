# 003-project-state-and-file-system — Technical Plan

**Revision 1 (2026-12-08), approved by the Product Owner on 2026-12-08** (PD-1 to PD-8 approved; Sandbox skipped). Plans the approved specification [01-spec.md](./01-spec.md), now revision 3 (33 FR, 37 AC, 9 NFR; decisions D-1 to D-6; clarifications C-1 to C-4): the Product Owner's acceptance of PD-1 and approval of PD-2 were applied to the specification as C-3 and C-4. Raw evidence is in [research-notes.md](./research-notes.md).

**Consistency rule for every later artifact (Product Owner, 2026-12-08):** the specification, this plan, the acceptance criteria, the tasks, the implementation record, the package statement and Fundamental knowledge describe containment as the PD-1 guarantee **with** its stated residual, and **never claim absolute race-safe containment**. PD-1's acceptance covers **metadata-only observation in this Story only**; it does **not** extend to any future access to document content or any write operation, which must establish their own containment.

## 1. Summary

Studio gets an **observation** of the project's `knowledge/` area: an initial scan after the instance serves, a recursive watch of the project root used only as a hint, targeted re-examination of the directories that a hint points to, and a periodic full re-examination that keeps the state correct whatever the notifications do. The state (names, types, file sizes, an opaque modification indicator, markers) lives only in memory and reaches pages only over 002's authenticated channel: a complete `state` message first, then sequenced `changes`. The page shows a plain, provisional, read-only tree with the observation status in words. A transient **activity** registry is added as a separate kind of state, with no producer in the product.

The facts and the containment come from **Core**: the port gains a race-checked directory examination, a root identity check and the root watch, and a new read-only `src/observation/` walker applies the bounds and the no-follow rules. Studio holds the runtime policy (coalescing, scheduling, retries, status, delivery) and the page. No dependency is added; no CLI behavior changes.

**C-2 result (first, as the specification requires):** full race-safety is **not achievable** with the filesystem operations available to Node.js on macOS. What is achievable, and planned, is that every directory examination is opened with no link anywhere in its path and verified a second time before its result is used; the residual is a replace-and-restore of a directory completed entirely inside one examination. The evidence is in PD-1; the Product Owner accepted the guarantee and its residual on 2026-12-08 for metadata-only observation (specification D-5, C-3).

## 2. Planning evidence (verified 2026-12-08)

- **Gate D-4 is now met.** Story [v2/002-studio-foundation](../002-studio-foundation/002-studio-foundation.md) is Reconciled / Closed (2026-12-08, under the Product Owner's deferrals RB-001 and RB-002), and Fundamental holds Studio ([product/studio.md](../../../../fundamental/product/studio.md), [technical/studio.md](../../../../fundamental/technical/studio.md)). Specification §11's statement that 002 is "in Implement" is historical; the plan relies on the reconciled knowledge.
- **Core's port today** (source inspection, research R-A): string containment only; `lstat` follows intermediate links; `listNames` is check-then-use; nothing returns a modification time, exposes a descriptor or watches.
- **Race-safe options on macOS** (probe, R-B): `O_NOFOLLOW_ANY` (`0x20000000`, macOS 11+) refuses a link in any component of a path when **opening**; Node has no `openat`, `fdopendir`, `fstatat` or `fchdir`, and macOS cannot list or traverse `/dev/fd/<n>` for a directory.
- **Bracketed examination under attack** (probe, R-C): 3 of about 64,500 examinations accepted outside names under a dedicated replace-and-restore loop; naive path listing leaked in 14,304 of 21,906.
- **Notifications** (probe, R-D): FSEvents through `fs.watch(…, { recursive: true })`: about 12 ms latency, no coalescing, nothing behind links, a watch started on a link follows it, a moved root stops reporting but a new directory at the root path reports again, and a sandbox profile that denies FSEvents produces a real asynchronous `EMFILE` error.
- **Scan cost** (probe, R-E): 20,000 entries scanned in about 0.8 s with event-loop delay ≤ 2 ms, 1.17 MB of JSON and ≤ 16 MB heap growth. The repository's own `knowledge/` has 262 entries.
- **Studio integration points** (source inspection): `runStudio`'s owned-resources registry and the `serving` hook; `channel.ts` sends `hello` and heartbeats, closes on any client message, `ws` imported only there; the page's `connection.ts` state machine parses only `hello` and `heartbeat`.
- **Recorded test baseline** (`tests/status/TEST-STATUS.md`): the latest result of all 357 Studio-related tests is `passed`; RB-001's `rdd agents` test failure is unrelated to this Story's scope.
- **Product Methodology:** heading only, no obligations. **Show-Runners:** none configured. **Known Behavior:** none applies; Issues Q-003, Q-006, Q-007, Q-008 and Release Blockers RB-001, RB-002 do not govern this scope (RB-001 and RB-002 constrain the candidate's gates and statement, §4.9).

## 3. Plan decisions for Product Owner approval

### PD-1 Containment: the achievable guarantee and its residual (FR-010, AC-009, BR-10; C-2)

**Not achievable:** listing a directory and reading its children's metadata through a descriptor that cannot be redirected. Node offers these only by path, and a path is resolved by the kernel at each call.

**Achievable and planned (Core, §4.2):**

1. **Race-safe open** (in this plan the term means only that the **open** cannot pass through a link; it does not make the examination as a whole race-safe). Every directory examination starts by opening the directory with `O_RDONLY | O_DIRECTORY | O_NONBLOCK | O_NOFOLLOW_ANY`. If any component of its path is a link, the open fails (`ELOOP`) and nothing is listed. The descriptor stays open for the whole examination, so the directory's identity (device, inode) cannot be reused by another directory meanwhile.
2. **Bracket.** The listing (`readdir`) and each child's metadata (`lstat`, final component never followed) are made by path, then the directory is opened the same way a second time and its identity compared. A refused open, a different identity or any error **discards the whole examination**, which is retried (bounded) or marks the directory for the next examination. A directory replaced by a link and left so is therefore never listed, and an intermediate component replaced by a link is detected the same way.
3. **Root bracket.** Each examination is also preceded and followed by the root identity check (PD-7), so the examination of a replaced root is discarded.
4. **No link is ever opened, listed or watched through.** A link is reported from `lstat` as type `link`; nothing beneath it is examined. Paths are built only from names returned by listings beneath an area, never from notifications or anything the browser sends.
5. **Files are never opened.** Sizes and indicators come from `lstat`.

**Residual (to be stated, not hidden):** a directory inside the area (or an ancestor of it, or of the root) that is moved away, replaced by a link, and put back **between the two opens of one examination** can make that examination list the names and read the type, size and modification indicator of entries behind the link. Measured under a dedicated attack loop: 3 accepted examinations with outside names in about 64,500. The data reach only the authenticated page (never the terminal, a file, a log or a refusal), no file content is read, and the next examination of that directory corrects the state (within the worst-case bound). Producing it needs a deliberately timed process with write access to the project: the same user or a privileged one, which 002 BR-10 already excludes from protection (such a process can read the outside directory and copy it into the project directly). A second, smaller residual of the same kind applies to the watch (PD-2): the operating system resolves the root path when the watch starts, so an ancestor of the root replaced and restored at that moment can make the system deliver notifications about another directory until the next restart of the watch; Studio never examines a notified path, only its own areas through 1 to 5.

**Rejected alternative:** a native Node-API add-on (`openat`, `fdopendir`, `fstatat` with `AT_SYMLINK_NOFOLLOW`) would close the residual, but would put compiled binaries per architecture into a package that today needs no build, add a native toolchain to the repository build and a new class of artifact to the distribution policy, inventory and verification. Disproportionate for a residual that requires an actor outside the protection model.

**Decision (Product Owner, 2026-12-08; specification D-5, C-3):** 1 to 5 are FR-010's guarantee; the residual is **explicitly accepted** for metadata-only observation and is stated in BR-10's non-guarantees, the product knowledge and the package statement; AC-009 is verified to that extent, with deterministic seams. The acceptance does not extend to future document content access or write operations.

**Platform condition:** `O_NOFOLLOW_ANY` is not in `fs.constants`; Core uses the macOS header value and refuses to observe (reason `platform`, nothing examined) on a platform other than macOS or on Darwin older than 20 (macOS 11), where the flag might be ignored silently. The check reads `os.release()`, not the filesystem. Verified on Darwin 27 with Node.js 24.22.2 only.

### PD-2 Notification mechanism: Node's built-in recursive watch of the **project root** (FR-001, FR-010, FR-015, FR-021; spec §11)

- **Mechanism:** `fs.watch(root, { recursive: true })` (FSEvents on macOS). No third-party watcher: the built-in one is sufficient because notifications are only hints (FR-017), and NFR-8 prefers platform facilities.
- **Watched path: the canonical root, not `knowledge/`.** Approved by the Product Owner on 2026-12-08 (specification D-6, C-4, which amended FR-001 accordingly). Under this decision, the operating system delivers notifications for the whole project; Studio discards every notification whose path does not start with an area's name by **string comparison, before and without any filesystem access**, and lists, examines and reports nothing outside the areas. Reasons:
  1. A watch started on `knowledge/` follows a link placed there (verified, R-D), which reopens the containment hole PD-1 closes. The root is the launch-verified canonical directory.
  2. The area's creation and removal (FR-015, AC-013) and the root's replacement (FR-009) are notified; a watch on a missing `knowledge/` cannot even start (`ENOENT`).
  3. One watch serves every future area (FR-001's extension point).
  - Cost: notifications from busy parts of the project (for example a dependency installation) are delivered and discarded in constant time each (3,000 notifications measured as 3,001 callbacks).
- **Alternative (not recommended):** watch `knowledge/` recursively plus the root non-recursively for the area's appearance. It still watches the root, keeps the link-following hole on every (re)start, and needs two mechanisms.

### PD-3 State representation and delivery (FR-002, FR-014, FR-018, FR-019, NFR-2)

- **Model:** per area, `presence` (`present`, `absent`, `link`, `not-directory`) and, when present, a tree of nodes `{ name, type: directory|file|link|other, size? (files), indicator? (files), unreadable? (directories), hidden? (count of names that cannot be shown), children? }`, plus `incomplete?: { notRead: string[] (at most 50 paths), more: number }`. Children are in code-unit order of their names, a neutral order with no meaning (FR-003).
- **Modification indicator:** an opaque 16-hexadecimal-character digest of the file's size, modification time in nanoseconds and inode number, computed in Core from `lstat`. It changes when any of them changes (an atomic save by rename changes the inode even within the timestamp resolution) and reveals none of them. A rewrite in place that keeps size, restores the modification time and keeps the inode is **not** detected (C-1, EC-15). The page treats it as an equality token only.
- **Messages** (server to page; the page still sends nothing):
  - `hello` and `heartbeat`: unchanged.
  - `state`: `{ type, seq, status, areas }`, the complete current state and status (or `status: scanning` with no areas). Sent to every new client right after `hello`, before any other project message, and whenever a client must be resynchronized.
  - `changes`: `{ type, base, seq, status, ops }`, ordered operations on paths (`put` a node with its subtree, `remove` a path, `area` replacing an area's presence and markers). A status change alone is a `changes` with no operation.
  - `activity`: `{ type, items: [{ id, kind, label }] }`, the complete current activity list (§4.6), sent after `state` and on every change.
- **Coalescing:** at most one `changes` message per 250 ms per instance; one serialization is sent to every client (two pages see the same messages, FR-014).
- **Bounds without queues:** a `changes` message over 256 KiB is replaced by a `state`. A client whose unsent data (`bufferedAmount`) exceeds 1 MiB receives no further `changes`; it is marked for resynchronization and receives one fresh `state` once its buffer has fallen below 256 KiB. Per client, memory is at most the threshold plus one `state`.
- **Page application:** `changes` is applied only when `base` equals the page's `seq`. A gap, an invalid message or an operation that does not fit marks the view **not current** and makes the page close and reopen its channel (through the existing bounded reconnection), so that it receives a complete `state` (FR-019). A `state` replaces everything the page holds.

### PD-4 Where the behavior lives: facts in Core, policy in Studio (FR-012, NFR-9)

- **Core** (§4.2): the port gains read-only `examineDirectory`, `rootIdentity` and `watchRoot`; a new `src/observation/` holds the bounded walker (`examineArea`, `reexamineDirectory`), its limits and result types, and exports one entry point (`openProjectObservation(root)`) with its types. Containment, no-follow, bounds and name handling exist once, there.
- **Studio** (§4.3 to §4.7): `src/server/observation/` holds the declared areas, the model and diff, the runtime (hints, coalescing, schedules, retries, status), the activity registry and delivery; the page holds the reducer and the view.
- **The declared areas** (`OBSERVED_AREAS = ["knowledge"]`) live in one Studio module (FR-001). Core takes areas as input and names no layout entry, so Core's existing rule against naming layout entries is kept, and no methodology reasoning is introduced (BR-3).

### PD-5 Values for NFR-1 and NFR-2 (candidates; asserted and measured at Implement, AC-033, AC-034)

| Quantity | Value | Basis |
|---|---|---|
| Typical bound (change to delivered state) | **2 s** | notification about 12 ms + coalescing ≤ 1 s + examination in milliseconds + flush ≤ 250 ms |
| Worst-case bound (no notification at all) | **30 s** | full re-examination every 20 s + scan ≤ about 1 s at the entry limit + flush |
| Coalescing of hints | 100 ms of quiet, at most 1 s after the first hint | bursts (FR-018) |
| Hinted directories held at once | 1,000 | above it, one full re-examination replaces them |
| Full re-examination | every 20 s, while working and while failing | FR-017, FR-021 |
| Staleness | `current` is withdrawn when no full examination completed within 30 s (for example after sleep, EC-8) | BR-9 |
| Watch restart back-off | 1, 2, 4, 8, 16, 32, then every 60 s | FR-021 |
| Entry limit / depth limit | **20,000 entries / 32 levels** beneath an area | R-E; 76 times the repository's own 262 |
| Metadata reads in flight | 16 | event-loop delay ≤ 2 ms measured |
| Event-loop stall | ≤ 50 ms at any point on the 20,000-entry fixture | measured ≤ 2 to 5 ms |
| Memory | ≤ 64 MB growth at the entry limit | measured ≤ 16 MB |
| Messages per client | ≤ 4 `changes` per second; `changes` ≤ 256 KiB; `state` bounded by the entry limit (1.17 MB measured for 20,000 entries) | PD-3 |
| Activity records | ≤ 64 at once, label ≤ 200 characters | §4.6 |
| Operating-system watch resources | one FSEvents stream per instance | PD-2 |

### PD-6 Status and reason classes (FR-020, FR-021, FR-029, BR-9)

- `scanning`: the first examination is not complete.
- `current`: the watch is working, no recovery is pending, and a full examination completed within the worst-case bound.
- `not-current` with a reason class: `watch-unavailable` (could not start, error, ended), `resources` (`EMFILE`, `ENFILE`, `ENOSPC`, `ENOMEM`), `recovering` (the watch is back; the complete re-examination is running), `stale` (no completed examination within the bound).
- `unavailable` with a reason class: `root-changed` (the root path does not designate the launch directory), `platform` (PD-1).
- Reason classes are words chosen by Studio; they never carry an error message, a name or a path (FR-027). Page-side conditions (disconnected, gave up, stopped) come from 002's connection state and mark the last state **possibly out of date** (D-2).

### PD-7 Root identity: taken at the start of Phase B; observation starts after ready (FR-009, FR-013, FR-028)

- The root's identity (device and inode, through the race-safe open) is taken by Core at the start of Phase B, before the claim, and passed to the observation: this is "the launch-time root". Phase A keeps having no effect.
- Observation starts once the instance has reported `ready` and is registered with the owned resources; the scan runs asynchronously and never delays readiness, the browser opening, requests, heartbeats or shutdown.
- On `root-changed`, the state loses its entries, nothing beneath the path is examined, and the root identity is checked again at every hint and every 20 s; when the launch directory is back, the watch is restarted and a complete re-examination runs.

### PD-8 What ships and the installed verification (FR-031 to FR-033, AC-030, AC-037)

- No third-party code is added; the `vendored-third-party-code` policy and the notices are unchanged. The **inventory** gains the new first-party modules of Core and Studio (a contract change, reviewed at checkpoint PA-1).
- `verify-studio` is extended, still without a browser and inside the loopback-only network block: the first `state` equals the fixture beneath `knowledge/` only (AC-001), a selection of AC-013 changes (new file, edit, renamed directory, deleted subtree) arrives as `changes` equal to a fresh scan, and the **real** watch failure is produced by a second sandbox profile that also denies FSEvents (verified to make the watch fail with `EMFILE`, R-D): the status becomes `not-current` with a reason, the state still converges by the periodic re-examination, nothing is printed, and SIGTERM exits 0. No seam exists in the shipped command, so none is reachable.
- **The candidate statement** claims only what is verified for that candidate's own digest: macOS with Node.js 24.22.2, the installed observation run, and the guarantees and non-guarantees of BR-10 including PD-1's residual. It makes **no** browser claim unless the Product Owner requests and performs the optional by-hand check (NFR-7); Node.js 20 and 22 and Linux are stated as not re-run (002 D-11 practice). It is a development candidate: it does not settle RB-001 or RB-002, and the known RB-001 failure of the `npm-test` gate is recorded, not fixed (any other failure follows the circuit breaker).

## 4. Architectural & Domain Changes

### 4.1 Change map

| Workspace | Change |
|---|---|
| `packages/core` | Port: `examineDirectory`, `rootIdentity`, `watchRoot` (the only new filesystem calls: race-safe `open` of directories, `readdir`, `lstat`, `fstat`, `watch`). New `src/observation/` (walker, limits, types, entry point). New export `openProjectObservation` and its types. Guard updates. |
| `apps/studio` server | New `src/server/observation/` (`areas`, `model`, `runtime`, `activity`, `delivery`, `types`). `run.ts`: root identity at Phase B start; observation started after ready and owned. `channel.ts`: `onConnection` follow-up messages, `broadcast`, per-client resynchronization. `types.ts`: observation seams in `StudioHooks`. |
| `apps/studio` page | New `observation.ts` (pure reducer), `tree.tsx` (status, tree, markers, activity). `connection.ts`: passes project messages to a listener, arms the silence timer on them, offers `resync()`. `App.tsx`, `studio.css`. |
| `apps/cli` | No change to the command or its output. The test-only fixture CLI gains observation seams (`RDD_FIXTURE_*`). |
| `tools/distribution` | Inventory entries; `verify-studio` observation checks and the FSEvents-denying profile; the candidate statement. |

### 4.2 Core: the observation read contract

- **Port additions** (`project-file-system.ts`, still the only Core module that imports `node:fs`):
  - `rootIdentity()`: race-safe open of the root, `fstat`, close: `{ present, identity }`, `absent`, `link`, `not-directory` or `unreadable` with a code.
  - `examineDirectory(relativePath, { expectedIdentity? })`: the bracket of PD-1 for one directory. Listing with `encoding: "buffer"`, each name decoded as strict UTF-8; a name that fails decoding or `isSafeReadSegment` is not examined and is counted as not showable (FR-007). Each showable child is `lstat`ed (≤ 16 in flight) into `{ name, type, size?, indicator? }`. Returns `examined` (identity, children, hidden count), `absent`, `link`, `not-directory`, `unreadable` (code; includes `EACCES`, `ENAMETOOLONG`, a child whose metadata cannot be read for permission) or `changed` (bracket failed). A child that vanished between listing and `lstat` is omitted silently (FR-005).
  - `watchRoot(onNotification, onError)`: starts `fs.watch(root, { recursive: true })` after a `rootIdentity` check and checks it again after the start; delivers project-relative notification paths as strings (or `undefined` when the system gives none) and error codes; returns `close()`. It performs no access for a notification.
- **`src/observation/`** (no filesystem import, no mutating port operation, no layout name):
  - `examineArea(port, { area, expectedRoot, limits, signal })`: root check, area presence, breadth of directories examined in order, never descending a link or a `changed`/`unreadable` directory, counting entries and depth against the limits and recording directories not read; root check again at the end (discard on mismatch). Abandons at the signal between directories.
  - `reexamineDirectory(port, { path, … })`: the same for one known directory and any new subdirectories under it.
  - `openProjectObservation(root, options?)`: binds the port and returns `{ rootIdentity, examineArea, reexamineDirectory, watch }`. `options.fileSystem` is the test seam (any port).
- **Guards** (`packages/core/test/boundary.test.ts`): the list of filesystem functions the port imports gains `watch`, `readdir` with the buffer encoding, `fstat` through handles (the write-capable set is unchanged: no prohibition relaxed); `src/observation/` modules import no filesystem module, use no mutating port operation, read no environment, standard input or clock, and name no layout entry; exactly one observation entry point is exported.

### 4.3 Studio: the model and the runtime (FR-013 to FR-022)

- **Model** (`model.ts`): the in-memory state per area and `seq`; `apply(examination)` returns the operations that make the model equal to it (removals for vanished names, `put` for new or changed nodes, `area` for presence and markers). A rename is a removal and a `put` (FR-016). Unknown is never absence: a `changed` or failed examination changes nothing in the model, only the schedule (BR-4).
- **Runtime** (`runtime.ts`):
  - **Hints:** a notification path not under an area is dropped (string comparison). Otherwise it is mapped to the deepest **directory already in the model** on that path (so that every examined path comes from a listing, FR-010); a notification naming the root, an area itself or nothing schedules the area's examination and a root check.
  - **Coalescing:** hinted directories are collected (≤ 1,000, else a full re-examination) and examined after 100 ms of quiet, at most 1 s after the first hint, each examination preceded by a root check. Bursts produce one examination per directory per window (FR-018, EC-4).
  - **Periodic full re-examination** every 20 s, independent of notifications (FR-017). A full examination is also run after every watch (re)start and after the root comes back.
  - **Failures** (FR-021): a watch error or end, or a start failure, sets `not-current` with its reason, closes the watch and schedules a restart with the PD-5 back-off; the periodic examination continues. After a successful restart the status is `recovering` until the complete re-examination finishes, then `current` (BR-9).
  - **Staleness:** a timer withdraws `current` when the last complete examination is older than 30 s (wall clock through the injected clock).
  - **Errors never escape:** every asynchronous path ends in a handler that maps the failure to a reason class; nothing is printed or written (FR-027, FR-032).
  - **Seams** (NFR-7, through `StudioHooks.observation`, never set by the shipped command): the source (Core's object or a fake), the notification mechanism, the clock and scheduler, the limits and intervals, a hold point for the first scan, and failure injection.

### 4.4 Delivery and lifecycle (FR-014, FR-026, FR-028)

- `channel.ts` stays the only `ws` importer. New: an `onConnection(send)` hook used to send `state` and `activity` right after `hello`; `broadcast(text)` to every open client except those marked for resynchronization; the resynchronization check on each flush and heartbeat tick (PD-3). Any client message still closes with 1008. No route is added; 002's refusals are unchanged.
- `run.ts`: the root identity is taken before B1; the observation is created after `ready`, owned as `observation` (registered after the heartbeat, so it is disposed first). Its disposer closes the watch, clears every timer and aborts the walk; a scan in progress is abandoned, not awaited, so shutdown stays within 002's 5 s bound. There is one observation per instance whatever the number of clients, and it runs with none connected.

### 4.5 The page (FR-029, FR-030, NFR-6)

- `observation.ts`: a pure reducer over `state`, `changes` and `activity` messages and the connection state; it produces the view model (status words, "possibly out of date" with its reason, the tree, markers, activity) and the resynchronization request. Messages are validated by shape; anything else is treated as not applicable (resynchronize).
- `tree.tsx`: an observation status line in its own polite live region, announced only when the status kind or reason changes (never per change of a burst); the tree as nested lists of plain text ("name — folder", "name — file, 1,234 bytes", "link", "other") with markers in words ("contents not readable", "3 entries cannot be shown", "incomplete: 12 folders not read", "absent", "not observable: it is a link", "Project unavailable"); no tree while scanning, unavailable, absent or not observable; the activity in a separate labelled section. No control, link, form, fetch of project data or browser storage.
- `connection.ts`: project messages reach a listener; they arm the silence timer like heartbeats; `resync()` closes and reconnects through the existing bounded attempts. While `disconnected` or `gave-up`, the last state is kept and marked possibly out of date; on `stopped`, the view says Studio has stopped and is not live.
- `studio.css`: system light and dark, no animation (reduced motion respected), text markers not conveyed by color alone.

### 4.6 Activity boundary (FR-024, FR-025)

`activity.ts`: an in-memory registry owned by the instance: `begin({ kind, label })` returns a handle whose `end()` removes the record; at most 64 records, labels truncated to 200 characters; every change broadcasts the complete list. It has no reference to the model and the model has none to it (the filesystem state is a function of the disk alone). It is discarded with the instance. **No shipped code calls `begin`**: the test seam exposes it to a test-only producer.

### 4.7 Guards (Studio, `apps/studio/test/boundary.test.ts`, extended)

No filesystem function in Studio's sources other than the existing ones in `claim.ts` (no `watch`, `readdir`, `lstat`, `stat`, `opendir`, `open` elsewhere); observation modules import Core only through `@rdd-toolkit/core`; the observed areas are declared in exactly one module; `begin(` of the activity registry appears in no shipped source outside the registry; the page sources fetch nothing but `/api/project` and use no browser storage (existing rule kept); no Sandbox import.

## 5. Database & Persistence, API & Backend, User Interface

- **Persistence:** none. The state and activity exist only in memory (FR-011, BR-8); the only file Studio writes remains `.rdd/studio.lock`.
- **API:** no HTTP route is added or changed. The channel gains the message kinds of PD-3; the page still sends nothing.
- **User interface:** the provisional view of §4.5. The CLI's help, options, output and exit codes are unchanged (FR-032).

## 6. Cross-Cutting Requirements

| Obligation | How it is satisfied in this Story |
|---|---|
| Local-first, no version control (AGENTS §6, NFR-4) | Built-in watch, loopback channel, no network; `.git` is an ordinary name; no process run (guard and AC-035). |
| Methodology authority (BR-3) | No interpretation: Core names no layout entry; Studio declares one area name; no validation call (guard and AC-021). |
| Filesystem truth (BR-1, BR-2, BR-4) | State only from examinations; absence never synthesized; unknown changes the status, not the facts (model and runtime tests). |
| Knowledge integrity (FR-011) | Read-only Core operations; byte-for-byte project snapshot before and after (AC-010). |
| Shared Core (FR-012) | Facts and containment only in Core; Studio guard forbids its own filesystem reads. |
| Project isolation and containment (FR-010) | PD-1; PD-2; paths from listings only. |
| Sandbox isolation (NFR-9) | No Sandbox import (existing guards). |
| Distribution integrity, MIT (FR-031, NFR-8) | Ships in the one package; no dependency; inventory updated; installed verification (PD-8). |
| Agent independence | Not applicable: nothing runs an agent. |
| Data classification | The constitution defines none; data touched: names, types, sizes and modification indicators of entries beneath `knowledge/`, treated as project data and disclosed only on the authenticated channel (FR-027). |
| Product Methodology | No obligations (heading only). |
| Show-Runner review | Not applicable: no profiles configured. |
| Registries | No Issue or Release Blocker is registered by this plan. RB-001 and RB-002 constrain the candidate (PD-8) and are not settled by it. |

**Fundamental changes planned for Reconcile:** `product/studio.md` (what the page and channel now carry; that no HTTP path serves project files remains true; the observation guarantees and non-guarantees: the C-1 limit and the PD-1 containment guarantee **with** its residual, never an absolute race-safety claim, and that the acceptance does not cover future content access or writes), `technical/studio.md` (observation modules, messages, seams, guards), the Core port and observation contract (in `technical/project-initialization.md`'s port section or a new `technical/project-observation.md`, decided at Reconcile to avoid duplication), `technical/workspace-architecture.md` (Core's public interface), `testing/test-infrastructure.md` (suites and seams), `product/distribution.md` and `technical/distribution.md` (statement and `verify-studio`). `product/cli.md` is unchanged.

## 7. Test Scenarios & Verification

### 7.1 Test Pyramid classification

**User-Facing Feature** (the page presents a live state): typecheck, unit, component, integration and guard tests, and **6 deterministic process-level scenarios** (within the 3 to 6 budget). As in 002, no browser is driven: scenarios run the CLI process (fixture CLI with seams where stated) with raw HTTP and WebSocket clients. The by-hand browser check is optional, on explicit request only, and not a completion gate (NFR-7).

**Proportion (Product Owner, 2026-12-08):** no mandatory manual browser check, no real-agent testing and no additional stress-testing campaign. The 5,000-entry burst (SC-006, AC-016) and the 20,000-entry fixture (AC-034) are single, bounded, ordinary tests that the acceptance criteria require, not load campaigns; the replace-and-restore attack loop of the research is planning evidence only and is not repeated as a test (AC-009 uses deterministic seams at exact steps).

### 7.2 Scenarios

### SC-001: Open a project and follow external changes live [Happy Path]
- **Target Surface:** `rdd studio --no-open` (fixture CLI), raw authenticated WebSocket clients.
- **Precondition:** An initialized temporary project with synthetic entries inside `knowledge/` (nested directories, hidden and extension-less names, an empty directory) and outside it (root files, `.rdd/`, a sibling folder); a byte-for-byte snapshot of the project taken.
- **Steps:**
  1. Run `rdd validate` and keep its output; start Studio, authenticate, open client A; run `rdd validate` again.
  2. Make external changes: create a file, edit a file to the same size with a later modification time, create a directory with a subtree, rename a directory with contents, delete a subtree, create and delete a file outside `knowledge/`.
  3. Open client B after the changes.
  4. Send SIGINT.
- **Expected Result (Pass/Fail Oracle):** A receives `hello`, then `state` (`scanning` or complete), then a complete `state` or `changes` whose result equals an independent fresh scan of `knowledge/` only. After each change, within 2 s, A's applied state equals a fresh scan: the edited file's indicator changed, the renamed directory's old paths are absent and new paths present, the deleted subtree is gone, the outside changes produced no message. B's first project message is a complete `state` equal to A's. Status is `current`. After SIGINT both clients close with 4001, exit 0 within 5 s, and the project equals the snapshot (002's lock aside). `rdd validate` gives the same output before, during and after. *(AC-001, AC-002, AC-012, AC-013 sample, AC-014, AC-010; typical bound of AC-033)*

### SC-002: Missing, unreadable, linked and invalid content is shown as it is [Edge Case]
- **Target Surface:** as SC-001.
- **Precondition:** An initialized project **without** `knowledge/`.
- **Steps:**
  1. Start Studio and connect.
  2. Create `knowledge/` with a file; then add a directory and make it unreadable (mode 000); then add links to a directory inside the project, to an outside directory holding a distinctively named file, dangling and looping.
  3. Delete the manifest, then write a malformed one.
  4. Restore the directory's permissions; replace `knowledge/` by a link to a real directory.
- **Expected Result (Pass/Fail Oracle):** The first state reports the area `absent` with no entries; after creation, within 2 s, `present` with the file. The unreadable directory is present, marked contents not readable, with no children; its siblings and the status `current` are unaffected. Each link is an entry of type link; the distinctive name never appears in any message. Manifest deletion and corruption change no entry and no status. After restoring permissions the directory's contents appear; with `knowledge/` a link the area is `link` (not observable) with no entries. No process output at any step. *(AC-003, AC-004, AC-005, AC-020, AC-021, AC-031)*

### SC-003: The notification mechanism fails and recovers [Offline / Cross-Cutting]
- **Target Surface:** fixture CLI with the observation seam (failure injection, lowered intervals).
- **Precondition:** A running instance with a client connected and status `current`.
- **Steps:**
  1. Inject a watch error after start.
  2. Create and delete entries in `knowledge/` while the failure persists.
  3. Clear the failure.
  4. Send SIGTERM.
- **Expected Result (Pass/Fail Oracle):** The status becomes `not-current` with reason `watch-unavailable` (no name, path or stack trace in any message or output); the changes reach the client at the next periodic re-examination with the status still `not-current`; restart attempts follow the configured back-off (scheduler record); after clearing, the status passes through `recovering` and becomes `current` only after the complete re-examination, whose state equals the disk. SIGTERM exits 0 within 5 s; no watch, timer or handle of observation remains (active resources compared before and after); the project can be served again at once. *(AC-018, AC-019, AC-026)*

### SC-004: The root moves away, is replaced, and comes back [Edge Case]
- **Target Surface:** as SC-001, with lowered intervals.
- **Precondition:** A running instance observing a project whose `knowledge/` has entries; a client connected.
- **Steps:**
  1. Rename the project directory away.
  2. Create a different directory at the original path containing `knowledge/` with distinctively named entries.
  3. Remove that directory and rename the original back.
- **Expected Result (Pass/Fail Oracle):** Within the bound the status is `unavailable` (`root-changed`) and the state has no entries; no distinctive name from the replacement appears in any message; HTTP and the channel keep answering and heartbeats continue. After restoration the status returns to `current` and the state equals a fresh scan. A final SIGINT exits 0. *(AC-008)*

### SC-005: Only the authenticated channel learns names [Guard]
- **Target Surface:** `rdd studio --no-open` (shipped command), raw HTTP and WebSocket clients.
- **Precondition:** A project whose `knowledge/` names are distinctive markers; a running instance.
- **Steps:**
  1. Attempt the channel with no credential, a wrong session, a foreign `Host` and a foreign `Origin`; request `/knowledge/<marker>` and `/AGENTS.md`.
  2. Connect an authenticated client and receive the state; send it one message.
  3. Collect the process output and every file written during the run; stop the instance.
- **Expected Result (Pass/Fail Oracle):** Every refused attempt receives 002's fixed refusal and no project message; the route table equals 002's. The authenticated client receives the markers; its message closes the channel with 1008. No marker appears in the output, a refusal body, an error or any file written during the run. *(AC-024, AC-025)*

### SC-006: A burst, and notifications that lie or stay silent [Edge Case]
- **Target Surface:** fixture CLI with the observation seam replacing the notification mechanism.
- **Precondition:** A running instance with a client connected and status `current`.
- **Steps:**
  1. With real notifications, create 5,000 files in nested directories and then delete half of them.
  2. Switch the mechanism to a seam that drops, duplicates, reorders, reports other paths and finally delivers nothing; make further changes.
- **Expected Result (Pass/Fail Oracle):** During the burst the client receives at most 4 `changes` per second, each ≤ 256 KiB or replaced by a `state`; heartbeats arrive without gaps beyond 002's interval; the final state equals a fresh scan. Under the lying and silent seam the state equals the disk within the configured worst-case bound, never earlier claiming `current` while a full examination is older than the bound. *(AC-015, AC-016, AC-019's staleness part)*

### 7.3 Lower-layer verification

| Layer and suite (planned) | Covers |
|---|---|
| Core unit/integration: `observation-port.test.ts` (real temporary trees) | Race-safe open refuses a final and an intermediate link; the bracket discards a directory swapped between listing and second open (a pausing port wrapper swaps at an exact step); names exact (spaces, non-ASCII, composed and decomposed, line break, 255 bytes); undecodable names counted through a seam; a FIFO and a mode-000 file examined without blocking or failing (proves files are never opened); vanished child omitted; `EACCES` and `ENAMETOOLONG` give `unreadable`; indicator changes with size, nanosecond time and inode and not otherwise (AC-002, AC-004 to AC-006, AC-009) |
| Core: `observation-walk.test.ts` (fake and real ports) | Entry and depth limits with `incomplete` and the not-read list; never descends a link or a failed directory; paths only from listings (recording port); root bracket discards an examination of a replaced root; signal abandons (AC-005, AC-007, AC-009, AC-008 part) |
| Core: `observation-watch.test.ts` (real FSEvents, temporary root) | Relative notification paths; start failure on a missing root; close releases (AC-013 support) |
| Core guard extensions | §4.2 (AC-010 part, FR-012) |
| Studio unit: `observation-model.test.ts` | Operations for each change kind; renames as removal and `put`; unknown never removes (AC-003, AC-014, BR-4) |
| Studio unit: `observation-runtime.test.ts` (fake source, clock, scheduler) | Hint mapping and dropping, coalescing, dirty-set overflow, periodic examination, each failure class, back-off and cap, `recovering`, staleness, BR-9 never `current` during first scan or recovery, first-scan hold (AC-011, AC-015, AC-017 server part, AC-018, AC-019) |
| Studio integration: `observation-real.test.ts` (real Core and watch, temporary projects) | Every AC-013 change kind equals a fresh scan; AC-021 manifest and layout variants; AC-020; AC-027 two nested projects and no-client change; `.git` presence irrelevant (AC-035 part) |
| Studio integration: `observation-delivery.test.ts` | `hello` then `state` then `activity`; ordered `seq`; up to 16 clients identical; large `changes` replaced by `state`; backpressure resynchronization; a client message still ends with 1008 (AC-012, AC-016, AC-024 part) |
| Studio: `activity.test.ts` | Distinct message; state and status identical with and without activity; re-examination keeps activity; end changes no entry; bounds; gone after the instance (AC-022) |
| Studio: `observation-performance.test.ts` | 20,000-entry fixture: scan completes, longest stall ≤ 50 ms, memory ≤ 64 MB, message sizes; typical bound ≤ 2 s for single changes and the AC-016 burst; worst-case bound ≤ 30 s with notifications disabled and the **real** 20 s interval (about 25 s of test time) (AC-033, AC-034) |
| Studio guard extensions | §4.7 (AC-010 part, AC-023, AC-029 part) |
| Page component: `page/observation.test.ts` | Reducer: state replace, ordered apply, gap and invalid message give not current and a resynchronization request, connection states give possibly out of date, stopped (AC-017, AC-028 part) |
| Page render: `page/render.test.ts` (extended, `renderToStaticMarkup`) | Each status in words, no tree when scanning, unavailable, absent or not observable, every marker, the activity place, live-region attributes on the status only, no button, link, input or form (AC-028, AC-029, AC-036) |
| CLI process: `studio-observation-scenarios.test.ts` | SC-001 to SC-006 |
| CLI: existing `studio`, `studio-output`, `studio-process` | Unchanged help, options, output, exit codes; with an injected observation failure nothing is printed (AC-031); no child process besides the opener (AC-023) |
| CLI: `network-block` extension | Observation works with non-loopback blocked and loopback permitted (AC-035) |
| Distribution: `verify-studio` extension and its tests; content `verify` with the new inventory | AC-030, AC-037 |

### 7.4 Requirement-to-verification map

| Requirement | Verification |
|---|---|
| FR-001 | SC-001; `observation-real`; Studio guard (one declaration) |
| FR-002, FR-003 | SC-001; `observation-port` (indicator, names, no open) |
| FR-004 | SC-002; `observation-model` |
| FR-005, FR-022 | SC-002; `observation-port`; `observation-real` |
| FR-006 | SC-002; `observation-port`; `observation-walk` |
| FR-007 | `observation-port` |
| FR-008 | `observation-walk`; `observation-performance` (enforcement) |
| FR-009 | SC-004; `observation-walk` (root bracket) |
| FR-010 | PD-1 extent: `observation-port`, `observation-walk`, SC-002, SC-005 |
| FR-011, FR-012 | SC-001 snapshot; Core and Studio guards |
| FR-013 | `observation-runtime` (hold); `observation-delivery` |
| FR-014 | SC-001; `observation-delivery` |
| FR-015, FR-016 | SC-001; `observation-real`; `observation-model` |
| FR-017 | SC-006; `observation-runtime` |
| FR-018 | SC-006; `observation-delivery`; `observation-performance` |
| FR-019 | `page/observation`; `observation-delivery` |
| FR-020, FR-021, BR-9 | SC-003; `observation-runtime` |
| FR-023, BR-6 | SC-002; `observation-real` |
| FR-024, FR-025, BR-5 | `activity`; Studio guard |
| FR-026, FR-027 | SC-005; `observation-delivery` |
| FR-028 | SC-003; `observation-real` (AC-027) |
| FR-029, FR-030, NFR-6 | `page/observation`; `page/render` |
| FR-031 | PD-8 installed run (AC-030); content `verify` (AC-037) |
| FR-033 | Statement review at PA-1 and the consistency gate for the candidate; product knowledge checked against BR-10 at Reconcile (AC-032) |
| FR-032 | existing CLI suites; SC-002 output |
| NFR-1, NFR-2 | `observation-performance` |
| NFR-3 | SC-005; guards |
| NFR-4 | `network-block`; `observation-real` |
| NFR-5 | Statement and product knowledge (PD-8, Reconcile) |
| NFR-7 | Seams in §4.3; no sleeps except the two real-bound measurements |
| NFR-8 | Content `verify` (no new dependency) |
| NFR-9 | existing guards |

Every AC-001 to AC-037 appears in §7.2 or §7.3.

### 7.5 Implement checkpoints and gates

- **Start condition:** D-4 is met (002 reconciled).
- **PA-1 (Product Owner review, before the candidate is finalized):** the inventory change and the candidate statement's observation claims and non-guarantees (FR-033, PD-8).
- **Gates:** Onion per `tests/README.md` for each commit (Ring 0 for `core`, `studio`, `cli`, `distribution-tools` and dependents; Ring 1 the new suites; Ring 2 a sample of 002's Studio suites); estimated under ten minutes, otherwise the Product Owner is asked first. The candidate procedure for a Studio candidate (002 PD-8 practice) with the extended `verify-studio`. The optional by-hand browser check only on explicit request.

## 8. Delivery boundaries (input to `/rdd-tasks`)

1. **Core read contract:** port operations, the walker and limits, the entry point, guards and Core suites. No user-visible change. Unlocks the facts for everything else.
2. **Studio observation runtime:** areas, model, runtime with seams, activity registry, their unit and integration suites (including `observation-real`). Depends on 1.
3. **Delivery and lifecycle:** channel messages, resynchronization, `run.ts` integration and ownership, fixture CLI seams; `observation-delivery`, `observation-performance`, guard extensions. Unlocks SC-001 to SC-006 at process level (with 4 for the page-facing parts). Depends on 2.
4. **The page:** reducer, view, connection changes, styles; component and render suites. Depends on the message contract of 3.
5. **What ships and the installed verification:** inventory, `verify-studio` extension and its tests, candidate and statement (PA-1). Depends on 1 to 4.

Scenario mapping for `/rdd-tasks`: SC-001 to SC-006 are unlocked by boundary 3 and run again at boundary 5 only through the installed subset of PD-8.

## 9. Potential Risks & Mitigations

| ID | Risk | Mitigation |
|---|---|---|
| R-1 | The PD-1 residual (replace-and-restore within one examination) | Accepted by the Product Owner (D-5) and stated as a non-guarantee everywhere; exposure limited to the authenticated page and corrected by the next examination. A later Story that reads content or writes must establish its own containment and may not rely on this acceptance. |
| R-2 | FSEvents behavior differs across macOS or Node versions; Node 20 and 22 not probed | Notifications are hints only (FR-017); the periodic re-examination bounds every miss; Node 20 and 22 stated as not re-run. |
| R-3 | `O_NOFOLLOW_ANY` silently ignored on an old kernel | Refuse to observe below Darwin 20 (`platform`), checked without filesystem access. |
| R-4 | Cost of the full re-examination every 20 s at the entry limit (about 0.8 s of I/O) | Bounded concurrency, measured stall ≤ 2 ms; typical projects are hundreds of entries; a longer interval would raise the worst-case bound and is a later optimization. |
| R-5 | macOS path length limit (1,024 bytes) for path-based calls | A directory that cannot be examined for `ENAMETOOLONG` is marked contents not readable; disclosed as a limit. |
| R-6 | Root watching delivers notifications from busy parts of the project | Constant-time prefix discard; hinted-directory cap with fallback to a full re-examination. |
| R-7 | Timing assertions on a loaded machine | Seams for every rule; only two real-bound measurements, with a wide margin between measured values and bounds. |
| R-8 | Rendering a tree of 20,000 entries in the provisional page is slow | Accepted for a provisional view; the visual Stories replace it. |
| R-9 | The candidate's `npm-test` gate repeats RB-001's known failure; the statement must not repeat RB-002's unsupported browser claims | PD-8: recorded, not fixed; no browser claim unless performed. |
| R-10 | Story 001 resuming work on the shared distribution contract | 002 R-9 direction stands (Studio first; additive contract changes only). |
| R-11 | A same-user process replacing the root's ancestor while the watch restarts | PD-1's second residual; Studio never examines notified paths. |

**Sandbox: skipped by the Product Owner (2026-12-08)**, as recommended. The view is a plain, provisional tree with no interaction flow to explore, and the open technical question (C-2) has been answered by the probes in [research-notes.md](./research-notes.md).

## 10. Status of decisions

| Decision | Status |
|---|---|
| PD-1 C-2 containment guarantee and residual | **Approved; residual explicitly accepted** for metadata-only observation (D-5); not extended to content access or writes |
| PD-2 Watch the canonical root | **Approved** (D-6; FR-001 amended, C-4) |
| PD-3 State and delivery protocol | Approved |
| PD-4 Core facts, Studio policy | Approved |
| PD-5 NFR-1 and NFR-2 values | Approved (confirmed by measurement at Implement) |
| PD-6 Status and reason classes | Approved |
| PD-7 Root identity at Phase B start; observation after ready | Approved |
| PD-8 What ships and the installed verification | Approved; every existing Release Blocker preserved |
| Sandbox | **Skipped** (Product Owner, 2026-12-08) |
