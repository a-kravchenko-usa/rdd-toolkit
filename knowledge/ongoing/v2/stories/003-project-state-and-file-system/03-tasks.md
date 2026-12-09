# 003-project-state-and-file-system — Tasks (Vertical Slices)

**Inputs:** [01-spec.md](./01-spec.md) (approved, revision 3; 33 FR, 10 BR, 9 NFR, 37 AC, 15 EC; decisions D-1 to D-6, clarifications C-1 to C-4), [02-plan.md](./02-plan.md) (approved, revision 1, PD-1 to PD-8; scenarios SC-001 to SC-006; sections cited as "plan §x"; evidence in [research-notes.md](./research-notes.md)), Sandbox `Skipped` (Product Owner, 2026-12-08: no interaction flow to explore). Product source changes in `packages/core`, `apps/studio`, `apps/cli` (test fixtures only) and `tools/distribution`; no change to `apps/sandbox`, to the methodology resources or to any CLI command, option, exit code or output (FR-032).

## Conventions

- **Tests run only through `npm test`** (the reporter records them in `tests/status/TEST-STATUS.md`; a direct `vitest` run is not evidence, `tests/README.md`). Every new test is checked to be discovered by its runner (`TEST_METHODOLOGY.md` §1).
- **"Standard gate"** in a `Verify` line means these commands, each run on its own with its own observed exit status: `npm run build`, `npm run typecheck`, `npm run lint`, then `npm test -- --workspace <affected workspaces and their dependents>`. Each slice names its workspaces. **"Full gate"** means the same three commands followed by a full `npm test`. An Onion estimated over ten minutes is put to the Product Owner first (plan §7.5). No chained command, pipeline or summary line stands for several gates.
- **Verification runs after the whole parent slice.** Sub-slices are code checkpoints only (`TEST_METHODOLOGY.md` §4). The 2-strike circuit breaker applies to every gate; its counts and evidence are kept in `03-implementation-log.md`, which also holds the **assertion change register** (each existing assertion or test title that changes, with old value, new value and reason).
- **Test boundaries (spec §11, plan §7.1; Product Owner, 2026-12-08).** Deterministic automated tests only, with seams and injected failures instead of sleeps. **No real-agent or model-calling run, no browser automation, no mandatory manual browser check, no additional stress-testing campaign, no repetition of unaffected CLI or distribution verification.** The 5,000-entry burst (SC-006, AC-016) and the 20,000-entry fixture (AC-034) are single, bounded, ordinary tests the acceptance criteria require; the research's replace-and-restore attack loop is planning evidence only and is **not** repeated (AC-009 uses deterministic seams at exact steps). The only real-time measurements are the two bounds of AC-033 (the typical bound, and the worst-case bound with the real 20 s interval, about 25 s of test time). Every test uses temporary projects, synthetic names, port 0 or a test-chosen free port, and the test opener or `--no-open`.
- **Consistency rule (Product Owner, 2026-12-08, plan header).** Every artifact written by a slice (code comments and messages that state guarantees, tests' titles, the implementation log, the statement) describes containment as the PD-1 guarantee **with** its stated residual and **never claims absolute race-safe containment**. The acceptance (D-5) covers metadata-only observation in this Story only and **does not extend** to future access to document content or to any write operation.
- **Product Methodology:** `PRODUCT_METHODOLOGY.md` holds only its heading, so no obligation applies (rechecked against the approved spec and plan; both were written with the same finding). **Show-Runners:** `knowledge/fundamental/show-runners/` does not exist, so no profile applies; each slice states it explicitly and no review is impersonated (`AGENTS.md` §7). **Data classification:** the constitution defines none, so each "Data" line lists the affected data only.
- **Working tree.** At the time of this breakdown the Story 002 Studio sources and tests (`apps/studio/src/**`, `apps/studio/test/**`, the `studio` CLI command and its tests) exist in the working tree **uncommitted**, together with other pending changes of the repository. Implement builds on the working tree as it is, preserves every change it did not make (including that of other sessions), and **commits, pushes and publishes nothing**. Nothing is written to `knowledge/fundamental/` before Reconcile.
- **Gate D-4 is met** (v2/002 reconciled and closed, 2026-12-08), so Implement may start once this breakdown is approved.
- **R-10 direction (plan, from 002 R-9).** No slice resumes Story 001's Migration verification, depends on its candidate or edits its artifacts. Distribution contract changes in slices 6 and 7 are **additive and Studio/Core-only**; Story 008's and Story 002's tracked evidence bundles stay byte-unchanged; pinned assertions that change because of this Story are listed in this Story's register.
- **Network.** Nothing in `npm test`, packing or verification uses the network. **No dependency is added** (PD-8; AC-037): no `npm install` is run by any slice, and a need for third-party code stops the slice for a Product Owner decision (NFR-8).
- **Issues:** no Issue or Release Blocker is registered by this breakdown. `Q-003`, `Q-006`, `Q-007` and `Q-008` do not govern this scope; `RB-001` and `RB-002` constrain only the candidate (slices 6 and 7) and are neither settled nor weakened here. No Known Behavior decision applies. A defect found while implementing follows the registry rules and `AGENTS.md` §9.
- **Intermediate states are never shipped.** Between slices the built package is not released. Slices 1 and 2 leave the page unchanged (it still shows the identity only); the new channel messages are ignored by the existing page until slice 5 (002's page parses only `hello` and `heartbeat`, plan §2), which slice 2's tests assert so that no intermediate page breaks.
- **Sequencing decision (for approval).** Plan §8 names five delivery boundaries. They are kept in order with two refinements, so that each parent gate stays reviewable and each slice is demoable through the live channel: **boundaries 2 and 3** (runtime, delivery and lifecycle) are re-cut by behavior into **slice 2** (the happy path: initial scan and live external changes delivered to clients, with the instance integration), **slice 3** (resilience: failures, recovery, a moving root, bursts, backpressure and the measured bounds) and **slice 4** (the activity boundary); **boundary 5** (what ships and the candidate) is split into **slice 6** (inventory, installed verification, statement text, gate PA-1) and **slice 7** (the development candidate and its evidence), as 002 split its distribution work. Boundary 1 stays **slice 1** and boundary 4 becomes **slice 5**.

## Slice List

- [x] **1. Core read contract: race-checked directory examination, root identity, root watch and the bounded walker**
  - **Scope:** plan §3 PD-1 (guarantee and residual), PD-2 (the watch primitive), PD-3 (the modification indicator, computed here), PD-4 (facts and containment in Core), PD-5 (limits), §4.2, §4.1 (`packages/core`). Foundational by necessity: containment and no-follow behavior must exist once, in Core, before any Studio code may read the project (FR-012; Studio's guard forbids its own reads, §4.7). No user-visible change; the facts are demonstrated on real temporary trees and recording ports.
    - **Port additions** in `initialization/project-file-system.ts` (still the only Core module importing `node:fs`): `rootIdentity()`; `examineDirectory(relativePath, { expectedIdentity? })` with the bracket of PD-1 (race-safe `open` with `O_NOFOLLOW_ANY` held for the examination, listing with `encoding: "buffer"` decoded as strict UTF-8, children `lstat`ed with at most 16 in flight, a second race-safe open compared by device and inode, results `examined`, `absent`, `link`, `not-directory`, `unreadable` with a code, or `changed`); `watchRoot(onNotification, onError)` (`fs.watch(root, { recursive: true })`, root identity checked before and after the start, project-relative notification paths or `undefined`, error codes, `close()`, **no filesystem access for a notification**). The platform condition: the macOS header value of `O_NOFOLLOW_ANY`, refusal to observe (`platform`) off macOS or below Darwin 20, decided from `os.release()` without filesystem access.
    - **`src/observation/`** (no filesystem import, no mutating port operation, no read of environment, standard input or clock, no layout name): `examineArea` and `reexamineDirectory` (breadth over directories, never descending a link or a `changed`/`unreadable` directory, entry and depth limits of 20,000 and 32 with `incomplete` and the not-read list of at most 50 paths, root bracket before and after, abandon at the abort signal), the opaque modification indicator (16 hexadecimal characters from size, modification time in nanoseconds and inode), and the single entry point `openProjectObservation(root, options?)` with its types, exported from `packages/core/src/index.ts` (`options.fileSystem` is the test seam).
    - **Demo:** against a real temporary tree, an examination lists exact names, types, sizes and indicators; a directory replaced by a link and left so is refused or discarded at either open; a FIFO and a mode-000 file are examined without blocking (files are never opened); a limit yields `incomplete` with the not-read list; the root watch reports project-relative paths.
  - [x] **1.1 Port: `rootIdentity`, `examineDirectory`, the platform condition and the indicator**
  - [x] **1.2 Port: `watchRoot`**
  - [x] **1.3 `src/observation/`: limits, types, `examineArea`, `reexamineDirectory`, `openProjectObservation` and the export**
  - [x] **1.4 Core guards and the assertion change register** (the list of filesystem functions the port imports gains `watch`, `readdir` with the buffer encoding and `fstat` through handles; the write-capable set is unchanged; observation modules import no filesystem module; exactly one observation entry point is exported)
  - **Dependencies:** None
  - **Requirements:** FR-002 (facts and indicator), FR-003 (no filtering, no classification), FR-004 (area presence), FR-005, FR-006, FR-007, FR-008 (limits), FR-009 (root identity and bracket; the instance behavior is 3), FR-010 (the guarantee of items 1 to 5), FR-011 (read-only, no file opened), FR-012 (through Core); AC-002 (facts; no file opened, by trace), AC-003 (presence values), AC-004 (unreadable, vanished child), AC-005 (links, access trace), AC-006 (names exact, unrepresentable counted), AC-007 (limits and `incomplete`), AC-008 (root bracket part), AC-009 (seams at exact steps: final and intermediate link, swap between listing and second open; no listing or metadata read behind a link; the residual is stated, not claimed prevented), AC-010 (Core guard part).
  - **Data & Classifications:** Names, types, sizes and modification indicators of entries of a project tree, read through Core and returned to the caller only; nothing written, nothing persisted; no file content, link target, absolute path, owner or permission information leaves Core (FR-002). Classification: None defined.
  - **Cross-Cutting:** Shared Core (the single place of containment, no-follow, bounds and name handling); filesystem truth and read-only (no mutating port operation; guard); methodology authority (Core takes areas as input and names no layout entry, BR-3); knowledge integrity; PD-1's consistency rule above; platform condition (macOS, Node.js 24.22.2 verified; other platforms refused, not claimed, NFR-5); NFR-2 (limits, 16 reads in flight). Product obligations: N/A.
  - **Verify (after full parent slice):** Standard gate on `packages/core` and its dependents (`apps/cli`, `apps/studio`, `tools/distribution` as the repository's selection reports them). New or extended tests: `packages/core/test/observation-port.test.ts` (real temporary trees, a pausing port wrapper that swaps at an exact step; final and intermediate link refused; names exact for spaces, non-ASCII, composed and decomposed forms, a line break and 255 bytes; undecodable names counted through a seam; FIFO and mode-000 file; vanished child; `EACCES` and `ENAMETOOLONG` as `unreadable`; indicator changes with size, nanosecond time and inode and not otherwise), `observation-walk.test.ts` (fake and real ports; limits, never descending a link or a failed directory, paths only from listings by a recording port, root bracket discards a replaced root, abort), `observation-watch.test.ts` (real FSEvents on a temporary root; relative paths, start failure on a missing root, `close()` releases), and the extended `boundary.test.ts`. Unlocked `SC-*`: **None** (the scenarios need Studio delivery, slices 2 to 3).
  - **Show-Runners (after tests pass):** None. No user-facing change, and no profile exists (`knowledge/fundamental/show-runners/` is absent).

- [x] **2. The live state of `knowledge/` reaches connected clients: initial scan, external changes and the instance integration**
  - **Scope:** plan §3 PD-2 (hint handling), PD-3 (messages `state` and `changes`, ordering, coalescing at 250 ms), PD-4 (policy in Studio), PD-5 (hint coalescing, periodic full re-examination), PD-6 (`scanning`, `current`, `unavailable` for `platform`), PD-7 (root identity at the start of Phase B; observation after `ready`), §4.3, §4.4, §4.7, §4.1 (`apps/studio` server, `apps/cli` test fixtures). A page-less client (raw authenticated WebSocket) sees the true state of `knowledge/` first and every external change after it; the browser page is slice 5 and ignores the new messages until then.
    - `src/server/observation/`: `areas.ts` (`OBSERVED_AREAS = ["knowledge"]`, the only declaration), `types.ts`, `model.ts` (state per area and `seq`; `apply(examination)` returns the operations `put`, `remove` and `area` that make the model equal to the examination; a rename is a removal and a `put`; a failed or `changed` examination changes nothing in the model, BR-4), `runtime.ts` (initial scan after the instance serves and a first-scan hold point; notification paths not under an area dropped by string comparison without access; the rest mapped to the deepest directory **already in the model**, or to an area examination when naming the root, an area or nothing; collection of at most 1,000 hinted directories, 100 ms quiet and 1 s maximum, each examination preceded by a root check; the periodic full re-examination every 20 s independent of notifications; statuses `scanning` and `current`, never `current` before the first complete examination; errors never escape and nothing is printed or written).
    - Delivery and lifecycle: `channel.ts` stays the only `ws` importer and gains `onConnection(send)` and `broadcast(text)` (a new or reconnecting client receives `hello`, then the complete `state`, then later `changes` in order; one serialization to every client; at most one `changes` per 250 ms); `run.ts` takes the root identity at the start of Phase B (before the claim), creates the observation after `ready`, owns it as `observation` (disposed before the heartbeat) so that every ending path closes the watch, clears every timer and abandons a scan in progress without awaiting it; `types.ts` gains the `StudioHooks.observation` seams (source, notification mechanism, clock and scheduler, limits and intervals, first-scan hold, failure injection), never set by the shipped command; the fixture CLI of `apps/cli/test` gains the `RDD_FIXTURE_*` observation seams.
    - Studio guards (§4.7, first part): no filesystem function in Studio's sources other than the existing ones in `claim.ts`; observation modules import Core only through `@rdd-toolkit/core`; the observed areas are declared in exactly one module; no Sandbox import.
    - **Demo:** `rdd studio --no-open` in a temporary project; a raw client receives `hello` and a `state` equal to a fresh scan of `knowledge/` only; creating, editing, renaming, deleting and linking entries produces `changes` that, applied, equal a fresh scan within 2 s; changes outside `knowledge/` produce no message; a missing, unreadable or linked area is reported as such; a second client sees the same first state; the project snapshot is unchanged after a clean stop.
  - [x] **2.1 Areas, state types and the model with its diff operations**
  - [x] **2.2 Runtime: initial scan, hints, coalescing, periodic re-examination, `scanning`/`current`/`platform` statuses and seams**
  - [x] **2.3 Delivery and lifecycle: channel hooks, `run.ts` integration and ownership, observation seams in `StudioHooks`**
  - [x] **2.4 Fixture CLI seams, Studio guards (first part), the `network-block` and no-Git checks**
  - **Dependencies:** 1
  - **Requirements:** FR-001 (declared set; root watch; notifications outside the areas discarded without access), FR-002 to FR-008 (as delivered on the channel), FR-009 (identity at the start of Phase B), FR-010 (paths only from listings; a notification only selects an already listed directory; nothing from the browser influences what is examined), FR-011 (in memory, no file created), FR-012 (Studio guard: no reads outside Core's contract), FR-013 (initial scan, no entries presented while scanning, readiness and requests not delayed; the large fixture is 3), FR-014, FR-015, FR-016, FR-017 (periodic re-examination; the lying-notification seam), FR-018 (the coalescing mechanism; the bounds are 3), FR-020 (`scanning`, `current`), FR-022, FR-023 (no validation; viewing not gated), FR-026 (state only over the channel behind the unchanged gate; no route added), FR-027 (names only on the authenticated channel), FR-028 (owned resource, ending paths, one per instance, independent instances), FR-032 (CLI contract unchanged); BR-1, BR-2, BR-3, BR-4, BR-6, BR-7, BR-8; AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-009 (notifications outside the areas cause no access and no message; no browser input changes what is examined), AC-010, AC-011 (the held first scan: `scanning`, no entries, readiness and `/api/project` undelayed; the large fixture is 3), AC-012, AC-013, AC-014, AC-015 (the seam drops, duplicates, reorders, misdescribes or never delivers; the state converges at the scheduled re-examination), AC-020, AC-021, AC-023 (no process started apart from 002's opener), AC-024 (the route table and the refusals equal 002's; a client message still ends the channel with 1008), AC-025, AC-026 (graceful endings by SIGINT, SIGTERM and SIGHUP, the second signal, an interruption during startup after observation began), AC-027, AC-031 (help, options, output and exit codes of `rdd studio` unchanged), AC-035 (non-loopback blocked and loopback permitted; with and without `.git` and no `git` process); **SC-001, SC-002, SC-005**.
  - **Data & Classifications:** The in-memory state (names, types, sizes and indicators beneath `knowledge/`), disclosed **only** on the authenticated channel (FR-027); the project root identity; nothing persisted; the only file Studio writes in a project remains `.rdd/studio.lock`. Classification: None defined.
  - **Cross-Cutting:** Filesystem truth and BR-4 (unknown is never absence); project isolation and containment (PD-1 and PD-2 as consumed, never re-implemented, FR-012); local-first and version-control independence (no Git, no network, no process); knowledge integrity (byte-for-byte snapshot, AC-010); methodology authority (no validation call, AC-021); shared Core; Sandbox isolation (existing guards); NFR-1 typical bound of 2 s asserted through SC-001 (measured at slice 3); NFR-3 (the gate of 002 unchanged). Product obligations: N/A.
  - **Verify (after full parent slice):** Standard gate on `apps/studio`, `apps/cli`, `packages/core` and dependents. New or extended tests: `apps/studio/test/observation-model.test.ts`, `observation-runtime.test.ts` (fake source, clock and scheduler: hint mapping and dropping, coalescing, periodic examination, the first-scan hold, `current` never before the first complete examination, a `changed` or failed examination changes nothing), `observation-real.test.ts` (real Core and watch on temporary projects: every kind of AC-013 change equals a fresh scan; manifest and layout variants of AC-021; AC-020; AC-027 two nested projects and a change with no client; `.git` irrelevant), `observation-delivery.test.ts` (`hello`, `state`, ordered `seq`, 2 to 16 clients identical, a client message ends with 1008; the page's existing `hello` and `heartbeat` handling ignores unknown kinds), the extended `lifecycle.test.ts` and `boundary.test.ts` (first part); `apps/cli/test/studio-observation-scenarios.test.ts` (**SC-001, SC-002, SC-005**), additions to `studio-process.test.ts` and `network-block.test.ts` (AC-031, AC-035), and the unchanged existing `studio`, `studio-output` and `studio-process` suites for AC-031. Unlocked `SC-*`: **SC-001, SC-002, SC-005.**
  - **Show-Runners (after tests pass):** None. The slice delivers no visual surface (the page still shows the identity only), and no profile exists.

- [x] **3. Observation survives failures, bursts and a moving root, within measured bounds**
  - **Scope:** plan §3 PD-3 (bounds without queues, resynchronization), PD-5 (back-off, staleness, measured values), PD-6 (`not-current` reasons, `unavailable` with `root-changed`), PD-7 (the root leaving and returning), §4.3 (failures, staleness, errors never escape), §4.4 (per-client resynchronization), §7.3 (performance). The runtime and delivery of slice 2 become trustworthy under stress: nothing silently goes stale, wrong or unbounded.
    - **Failures and recovery:** a watch start failure, error, end, overflow, resource exhaustion (`EMFILE`, `ENFILE`, `ENOSPC`, `ENOMEM`) or loss of the watched directory sets `not-current` with a reason class (`watch-unavailable`, `resources`) and no name or path; the watch is closed and restarted with back-off 1, 2, 4, 8, 16, 32 and then every 60 s; the periodic full examination continues while failing; after a restart the status is `recovering` until the complete re-examination finishes, then `current`; `current` is withdrawn (`stale`) when no complete examination finished within 30 s (sleep, EC-8); `current` is never claimed during the first scan or recovery (BR-9). Every asynchronous path ends in a handler; nothing is printed or written, and exit status and shutdown are unaffected.
    - **Root identity:** the root identity is checked at every hint and every 20 s; a root that no longer designates the launch directory gives `unavailable` (`root-changed`) with no entries and nothing beneath the path examined; the instance keeps serving; when the launch directory is back, the watch restarts and a complete re-examination runs.
    - **Bursts and backpressure:** a dirty set above 1,000 directories is replaced by one full re-examination; a `changes` message above 256 KiB is replaced by a `state`; a client whose `bufferedAmount` exceeds 1 MiB receives no further `changes`, is marked for resynchronization and receives one fresh `state` below 256 KiB; the resynchronization check runs on each flush and heartbeat tick; no unbounded queue exists; heartbeat and close are never starved; at most 4 `changes` per second per client.
    - **Measured bounds:** `observation-performance.test.ts` on the 20,000-entry fixture and the AC-016 burst (typical bound 2 s; worst-case bound 30 s with notifications disabled by the seam and the real 20 s interval; scan stall ≤ 50 ms; memory growth ≤ 64 MB; message sizes and rate; entry limit enforced); the measured values are recorded in the implementation log and compared with plan §3 PD-5 (any value that needs to change is a plan revision for the Product Owner, not a silent change).
    - **Demo:** a client stays connected while the watch is made to fail, the project changes, the failure clears and the project root is renamed away and back; the status moves `current` → `not-current` → `recovering` → `current` and `unavailable` → `current`, the state equals a fresh scan after each recovery, a burst of 5,000 creations is delivered in a bounded number of messages, and a slow client is resynchronized.
  - [x] **3.1 Failure classes, back-off, `recovering`, staleness, errors never escape, periodic examination while failing**
  - [x] **3.2 Root identity: `unavailable`, no examination of a replacement, restoration**
  - [x] **3.3 Bursts and backpressure: dirty-set overflow, oversize `changes`, per-client resynchronization, message rate**
  - [x] **3.4 Performance tests, process scenarios and the measured values**
  - **Dependencies:** 2
  - **Requirements:** FR-008 (limits enforced on the large fixture), FR-009 (`unavailable` and resumption), FR-013 (the scan on the large fixture never delays heartbeat, requests or shutdown beyond the stated limit), FR-017 (convergence whatever the mechanism did; the worst-case bound measured), FR-018 (bounded processing and messages, no starvation), FR-019 (the server side: no silently wrong client), FR-020 (`not-current`, `unavailable`, reason classes, `current` only when true), FR-021, FR-027 (failure messages carry a reason class and the root only), FR-028 (shutdown within 002's bound while a scan runs and while the mechanism fails), FR-032 (an injected failure prints nothing); BR-4, BR-9; NFR-1, NFR-2; AC-008, AC-011 (large fixture), AC-015 (worst-case bound), AC-016, AC-017 (the server part), AC-018, AC-019, AC-025 (failure messages), AC-026 (during a scan and during a failing mechanism), AC-031 (an injected failure prints nothing), AC-033, AC-034; **SC-003, SC-004, SC-006**.
  - **Data & Classifications:** The in-memory state and the delivery queues (bounded); the reason classes (words chosen by Studio, never an error message, name or path); no persistence. The root's identity (device and inode) held in memory only. Classification: None defined.
  - **Cross-Cutting:** BR-4 and BR-9 (a failure changes the status, not the facts); resource bounds (NFR-2: one FSEvents stream per instance, no unbounded queue, back-off with a cap, never a tight loop); the owned-resource ending paths (a scan abandoned, a watch closed, every timer cleared); disclosure (FR-027); NFR-1; platform limits disclosed, not claimed (NFR-5; Node.js 20 and 22 not re-run). Product obligations: N/A.
  - **Verify (after full parent slice):** Standard gate on `apps/studio`, `apps/cli`, `packages/core` and dependents. New or extended tests: `observation-runtime.test.ts` (each failure class, back-off and cap through the scheduler seam, `recovering`, staleness, `current` never during the first scan or recovery, the periodic examination while failing, root bracket), `observation-delivery.test.ts` (oversize `changes` replaced by `state`, backpressure resynchronization, rate bound, heartbeat not starved), `observation-real.test.ts` (root removed, renamed away, replaced by a different directory, restored; nothing of the replacement examined by trace), `observation-performance.test.ts` (AC-033, AC-034, with the real-bound measurements), `lifecycle.test.ts` (endings during a scan and a failing mechanism); `apps/cli/test/studio-observation-scenarios.test.ts` (**SC-003, SC-004, SC-006**) and the AC-031 case with an injected failure. Unlocked `SC-*`: **SC-003, SC-004, SC-006.**
  - **Show-Runners (after tests pass):** None. No visual surface changes, and no profile exists.

- [x] **4. The activity boundary: transient activity as a state of its own**
  - **Scope:** plan §3 PD-3 (the `activity` message), §4.6, §4.7 (the activity guard), §4.1 (`apps/studio` server). `activity.ts`: an in-memory registry owned by the instance (`begin({ kind, label })` returns a handle whose `end()` removes the record; at most 64 records; labels truncated to 200 characters; every change broadcasts the complete list; a new or resynchronized client receives it after `state`). It has no reference to the model and the model has none to it, so the filesystem state is a function of the disk alone; a re-examination does not clear it and its end changes no entry. It is exposed only through the observation test seam to a **test-only producer**; **no shipped code calls `begin`** and nothing in this Story starts a process.
    - **Demo:** with a test producer, a connected client receives an `activity` message in its own kind, `state` and status are identical with and without activity, an examination leaves the list untouched, ending the activity changes no entry, and nothing is written to disk or remembered by the next launch.
  - [x] **4.1 Registry, bounds, ownership and the `activity` message**
  - [x] **4.2 Delivery after `state` and on resynchronization; the test-only producer seam**
  - [x] **4.3 Guards: no shipped producer, no reference between registry and model, no process started**
  - **Dependencies:** 2, 3
  - **Requirements:** FR-024, FR-025, FR-026 (activity only over the channel behind the unchanged gate), FR-028 (discarded with the instance); BR-5, BR-8; AC-022, AC-023 (the guard that no shipped code produces activity; the process trace is also asserted in 2), AC-024 (activity reaches only authenticated clients).
  - **Data & Classifications:** Activity records (kind and label, in memory only, disclosed only on the authenticated channel; a later Story's producers decide what labels contain). Classification: None defined.
  - **Cross-Cutting:** BR-5 (activity never creates, hides or alters filesystem state and never confirms an outcome); filesystem truth; local-first (nothing persisted); the boundary exists before any producer (a later Story's obligation is carried by the plan's Reconcile note, not by this slice). Product obligations: N/A.
  - **Verify (after full parent slice):** Standard gate on `apps/studio` and `apps/cli` (and dependents). New or extended tests: `apps/studio/test/activity.test.ts` (distinct message; state and status identical with and without activity; re-examination keeps activity; end changes no entry; the 64-record and 200-character bounds; gone after the instance), the extended `observation-delivery.test.ts` (order after `state`; an unauthenticated client receives nothing) and `boundary.test.ts` (`begin(` appears in no shipped source outside the registry; the registry imports neither the model nor the runtime; no process module). Unlocked `SC-*`: **None** (the scenarios do not exercise activity; its verification is the lower layers above, as in plan §7.3).
  - **Show-Runners (after tests pass):** None. No visual surface changes until slice 5, and no profile exists.

- [x] **5. The page shows the truth: a provisional, read-only view of status, tree, markers and activity**
  - **Scope:** plan §3 PD-3 (page application), PD-6 (status in words), §4.5, §4.1 (`apps/studio` page). `observation.ts`: a pure reducer over `state`, `changes` and `activity` messages and the connection state producing the view model (status words; "possibly out of date" with its reason; the tree; the markers; the activity), applying `changes` only when `base` equals the page's `seq`, and treating a gap, an invalid message or an operation that does not fit as **not current** with a resynchronization request (the page closes and reopens its channel through the existing bounded reconnection and receives a complete `state`). `tree.tsx`: the observation status line in its own polite live region announced only when the status kind or reason changes (never per change of a burst); the tree as nested lists of plain text ("name — folder", "name — file, 1,234 bytes", "link", "other") with the markers in words ("contents not readable", "3 entries cannot be shown", "incomplete: 12 folders not read", "absent", "not observable: it is a link", "Project unavailable"); no tree while scanning, unavailable, absent or not observable; the activity in a separate labelled section; no control, link, form, fetch of project data or browser storage. `connection.ts`: project messages reach a listener and arm the silence timer like heartbeats; `resync()`; while `disconnected` or `gave-up` the last state is kept and marked **possibly out of date** (D-2), and on `stopped` the view says Studio has stopped and is not live. `App.tsx` and `studio.css`: system light and dark, no animation beyond reduced motion, markers in words and not by color alone.
    - **Demo:** against a running instance (raw clients and a rendered view model in tests; **no browser is driven**), the view shows the status in words and the live tree, updates as entries appear and disappear, shows each marker, keeps the last state marked possibly out of date with its reason when observation or the channel is lost, and shows activity in its own place.
  - [x] **5.1 `connection.ts`: listener, silence timer on project messages, `resync()`**
  - [x] **5.2 `observation.ts`: validation by shape, reducer, view model, resynchronization rule**
  - [x] **5.3 `tree.tsx`, `App.tsx` and `studio.css`: status line, tree, markers, activity place, accessibility**
  - [x] **5.4 Page guards and the page build** (page sources fetch nothing but `/api/project` and use no browser storage, the existing rule kept; no control, link or form for project content; the bundle stays one chunk with no remote origin)
  - **Dependencies:** 2, 3, 4
  - **Requirements:** FR-019 (the page: a missed or inapplicable update ends with a complete `state` or a view marked not current), FR-029, FR-030, FR-008 and FR-005 to FR-007 (markers shown), NFR-6; BR-4 (the last state is kept only when marked possibly out of date); AC-017 (page), AC-028, AC-029, AC-036.
  - **Data & Classifications:** The state and activity as received (names, types, sizes), held in the page's memory only; the page stores nothing in the browser and requests no project file. Classification: None defined.
  - **Cross-Cutting:** NFR-6 accessibility baseline (system light and dark, zoom, reduced motion, readable by keyboard and screen reader checked at component level, status and markers in words, one polite announcement per status change); filesystem truth and BR-4 (no synthesized entry; never presents an unverifiable state as current, 002 BR-9); disclosure (the page is the user's own session; names appear nowhere else, FR-027); provisional by design (R-8 accepted: a tree of 20,000 entries may render slowly). Product obligations: N/A.
  - **Verify (after full parent slice):** Standard gate on `apps/studio` and its dependents (`apps/cli`, `tools/distribution` as reported). New or extended tests: `apps/studio/test/page/observation.test.ts` (state replace, ordered apply, gap and invalid message give not current and a resynchronization request, connection states give possibly out of date and stopped), `page/render.test.tsx` (`renderToStaticMarkup`: each status in words, no tree while scanning, unavailable, absent or not observable, every marker, the activity place, live-region attributes on the status only, no button, link, input or form, one announcement per status change), the extended `page/connection.test.ts`, `page-build.test.ts` (bundle shape, no remote origin) and `boundary.test.ts` (page guards). No browser is driven; the optional by-hand real-browser confirmation runs **only on the Product Owner's explicit request** and is **not a gate** of this slice or Story (NFR-7). Unlocked `SC-*`: **None** (SC-001 to SC-006 are the process-level scenarios of slices 2 and 3; the view's checks are the component layers above).
  - **Show-Runners (after tests pass):** None. This slice is user-facing, but no Show-Runner profile exists to apply, so there is no brief and no review (`AGENTS.md` §7: do not impersonate a Show-Runner). The view is explicitly provisional.

- [x] **6. What ships: the inventory, the installed verification and the candidate statement text (gate PA-1)**
  - **Scope:** plan §3 PD-8, §7.5 (PA-1), §4.1 (`tools/distribution`). No third-party code is added; the package still declares no dependency and no script; the `vendored-third-party-code` policy and the notices are unchanged.
    - **Gate PA-1 first:** the proposed **inventory change** (the new first-party modules of Core and Studio, derived from what slices 1 to 5 actually produced and compared with the contract as committed), **the candidate statement's observation claims and non-guarantees** (the guarantees and non-guarantees of BR-10 including the PD-1 residual and the C-1 limit; what was verified: macOS, Node.js 24.22.2, the installed observation run; Node.js 20 and 22 and Linux `not re-run`; **no browser claim** unless the Product Owner requests and performs the optional by-hand check) and the statement forms they need are presented to the Product Owner. **Sub-slice 6.2 does not begin without the Product Owner's explicit approval.** The contract is not adjusted to fit a build. If the existing claim and disclosure forms cannot carry a PD-8 claim, the slice stops and returns to the Product Owner (no form change is assumed).
    - **`verify-studio` extended** (still without a browser and inside the loopback-only block shown effective by its positive control): the first `state` equals the fixture beneath `knowledge/` only (AC-001); a selection of AC-013 changes (new file, edit, renamed directory, deleted subtree) arrives as `changes` equal to a fresh scan; the **real** watch failure is produced by a second sandbox profile that also denies FSEvents (verified in planning to make the watch fail with `EMFILE`): the status becomes `not-current` with a reason, the state still converges by the periodic re-examination, nothing is printed, SIGTERM exits 0 and no seam is reachable in the shipped command. `tests/README.md` documents the extended check and the second profile.
    - **Demo:** a candidate is staged; content `verify` passes with the new inventory (exact in both directions); `verify-studio` on it reproduces AC-001, a sample of AC-013 and the AC-018 failure under the block; no dependency, native module or install script appears.
  - [x] **6.1 Gate PA-1: present the inventory change, the statement observation text and any form need; apply only after approval**
  - [x] **6.2 Contract: inventory entries (and statement forms only if PA-1 approves them)**
  - [x] **6.3 `verify-studio` observation checks, the FSEvents-denying profile and their tests**
  - [x] **6.4 `tests/README.md` additions**
  - **Dependencies:** 1, 2, 3, 4, 5
  - **Requirements:** FR-031 (ships in the one package; works installed, offline, loopback only; seams not reachable), FR-033 (the package statement's text, within PA-1), NFR-4 (installed run under the block), NFR-5 (macOS and one Node version claimed exactly), NFR-8 (no third-party code; inventory and notices gates), NFR-9; BR-10 (guarantees and non-guarantees in the statement text); AC-030 (the installed run: AC-001, a selection of AC-013 and the failure of AC-018 under the block; no seam reachable; the statement truthful), AC-032 (statement side), AC-037 (no dependency added; gates pass).
  - **Data & Classifications:** The package contents (first-party modules only); the installed package, a temporary project and isolated home and temporary directories used by the check; synthetic names. No evidence is written to the repository in this slice. Classification: None defined.
  - **Cross-Cutting:** Distribution integrity (exact inventory in both directions; one offline self-contained package); open-source accessibility (MIT; no new third-party component); evidence discipline (a claim is exactly as strong as its evidence; `not re-run` is stated, not implied; no claim of absolute race-safe containment; PD-1's acceptance not extended to content access or writes); R-10 (additive, Studio/Core-only contract changes; no Story 001 or Story 008 artifact edited). Product obligations: N/A.
  - **Verify (after full parent slice):** Standard gate on `tools/distribution` and its dependents (`apps/cli`, `apps/studio`, `packages/core`, `tools/methodology` as the repository's selection reports them). New or extended tests: the inventory, policy and exclusions tests; content `verify` with the new inventory; the `verify-studio` extension and its tests (including the FSEvents-denying profile's positive control and a negative that proves the check fails when the failure is not produced); a test that no seam is reachable in the shipped command; any statement-form test and negative required by an approved form change. The installed run itself happens inside `verify-studio` (macOS only). Unlocked `SC-*`: **None new** (SC-001 to SC-006 were unlocked in slices 2 and 3; the installed subset is the PD-8 selection above).
  - **Show-Runners (after tests pass):** None. No user-facing surface changes in this slice, and no profile exists; the Product Owner's gate PA-1 reviews the inventory and the statement text.

- [x] **7. The development candidate and its evidence**
  - **Scope:** plan §3 PD-8 (candidate), §7.5, `tests/README.md` finalization procedure with the Studio-candidate variant (`verify-studio` as its own gate; `multi-node` for the toolchain Node only and `linux` not run, each recorded with `record-not-run` and stated by a `not-rerun` claim). **No commit at any step.** The candidate is a **development candidate**: it does not settle `RB-001` or `RB-002` and is not release evidence.
    - **7.1** Finalize `contract/PLATFORMS.md` with the canonical claims (no digest) from the Product Owner-approved text of PA-1, and record the `statement-fingerprint` gate **before** packing.
    - **7.2** `build` gate, then the `pack` gate (the direct command, never the convenience script): the candidate and its SHA-256.
    - **7.3** On that exact file: `lint`, `typecheck`, `npm-test` (with `RDD_DISTRIBUTION_TARBALL` and `RDD_DISTRIBUTION_SHA256`; macOS, Node.js 24.22.2), the `verify-studio` gate, and the safeguard probe only as the finalization procedure requires. Each gate records its own observed exit status and the artifact's SHA-256. **The known failure of `RB-001` in `npm-test` is recorded, not fixed** (any other failure follows the circuit breaker: two attempts, then stop for the Product Owner).
    - **7.4** The `consistency` gate (no browser claim is made, so none is required) and the tracked, sanitized evidence bundle `evidence/<sha256>/` in this Story folder (JSON and text only, at most 5 MiB; stopping for the Product Owner on any credential-shaped hit or on exceeding the size); the finalization record; measured durations noted. The raw evidence copy stays **outside** the repository.
    - **7.5 Optional by-hand real-browser confirmation:** performed **only if the Product Owner explicitly requests it**; it is not a gate and its absence is not a failure. If performed it is recorded in `tests/status/TEST-STATUS-by-hand.md` bound to the same SHA-256 and the statement gains no claim beyond it.
    - Any failure, or any byte that must change, means a **new candidate and every gate again**; no result is carried from one digest to another.
    - **Demo:** `consistency` passes on the final tarball; the tracked bundle opens record by record, every record carrying the artifact's SHA-256 and an observed exit status; the statement claims exactly macOS with Node.js 24.22.2 and the installed observation run, lists the BR-10 guarantees and non-guarantees including the PD-1 residual, states Node.js 20 and 22 and Linux as `not re-run` and makes no browser claim.
  - [x] **7.1 Statement finalization and the `statement-fingerprint` gate**
  - [x] **7.2 `build` and `pack` gates; the candidate and its digest**
  - [x] **7.3 `lint`, `typecheck`, `npm-test`, `verify-studio` and the finalization-required probes, each on the exact file**
  - [x] **7.4 `consistency` gate, sanitized evidence bundle and finalization record**
  - [ ] **7.5 Optional by-hand real-browser confirmation, only on the Product Owner's explicit request** *(not requested; not performed; not a gate)*
  - **Dependencies:** 6
  - **Requirements:** FR-031, FR-033 (the final statement), NFR-4, NFR-5 (macOS, one Node version, claimed exactly), NFR-8; BR-10 (stated, not exceeded); AC-030 (on the final candidate), AC-032 (statement), AC-037 (the package gates on the final candidate); the final runs of SC-001 to SC-006 inside the `npm-test` gate against the final candidate.
  - **Data & Classifications:** The final tarball (untracked, kept until Reconcile recomputes its digest), the raw evidence copy outside the repository, the tracked sanitized bundle (JSON and text only, at most 5 MiB), the optional by-hand record (sanitized: browser and OS versions and step outcomes only). No credential, cookie value or personal path is intended in any record; the scan is bounded detection, stated as such. Classification: None defined.
  - **Cross-Cutting:** Constitution §8 (tracked evidence limited to sanitized records; never tarballs, binaries or credentials; production or external publication requires explicit authorization, none is performed); R-9 and R-10 (Story 001's and Story 008's and Story 002's bundles stay byte-unchanged; the statement claims only what was verified for its own digest); `RB-001` and `RB-002` preserved (the candidate is a development candidate); resource proportion (spec §11: no real-agent run, no repetition of unaffected verification, mindful of shared subscription limits). Product obligations: N/A.
  - **Verify (after full parent slice):** The gates of plan §7.5 and `tests/README.md` for this candidate (`statement-fingerprint`, `build`, `pack`, `lint`, `typecheck`, `npm-test`, the `verify-studio` gate, `consistency`), each its own command with its own independently observed exit status and bound to the candidate's SHA-256. Unlocked `SC-*`: **None new.** SC-001 to SC-006 run inside the `npm-test` gate against the final candidate.
  - **Show-Runners (after tests pass):** None. No profile exists; the Product Owner reviews the tracked bundle and the finalization record.

## Traceability

### Functional requirements

| Requirement | Slices |
|---|---|
| FR-001 | 1 (areas are input), 2 |
| FR-002 | 1 (facts, indicator), 2 |
| FR-003 | 1, 2 |
| FR-004 | 1 (presence), 2 |
| FR-005 | 1, 2 |
| FR-006 | 1, 2 |
| FR-007 | 1, 2 |
| FR-008 | 1 (limits), 2 (markers delivered), 3 (large fixture), 5 (marker shown) |
| FR-009 | 1 (identity and bracket), 2 (identity at Phase B start), 3 (`unavailable`, resumption) |
| FR-010 | 1 (guarantee), 2 (notifications never accessed; paths from listings) |
| FR-011 | 1 (read-only guard), 2 (in memory, snapshot) |
| FR-012 | 1, 2 (Studio guard) |
| FR-013 | 2, 3 (large fixture) |
| FR-014 | 2 |
| FR-015 | 2 |
| FR-016 | 2 |
| FR-017 | 2 (periodic, lying seam), 3 (every failure; worst-case measured) |
| FR-018 | 2 (coalescing), 3 (bounds) |
| FR-019 | 3 (server), 5 (page) |
| FR-020 | 2 (`scanning`, `current`), 3 (the rest) |
| FR-021 | 3 |
| FR-022 | 2 |
| FR-023 | 2 |
| FR-024 | 4 |
| FR-025 | 4 |
| FR-026 | 2, 4 |
| FR-027 | 2, 3 |
| FR-028 | 2, 3, 4 |
| FR-029 | 5 |
| FR-030 | 5 |
| FR-031 | 6, 7 |
| FR-032 | 2, 3 |
| FR-033 | 6 (statement text, PA-1), 7 (the final statement); the product knowledge is Reconcile |

### Acceptance criteria

| Criterion | Slices |
|---|---|
| AC-001 | 2 (6 and 7 installed) |
| AC-002 | 1 (facts), 2 |
| AC-003 | 1, 2 |
| AC-004 | 1, 2 |
| AC-005 | 1, 2 |
| AC-006 | 1, 2 |
| AC-007 | 1, 2 |
| AC-008 | 1 (root bracket), 3 |
| AC-009 | 1 (seams at exact steps), 2 (notifications, browser input) |
| AC-010 | 1 (Core guard), 2 (snapshot, `rdd validate`, Studio guard) |
| AC-011 | 2 (held first scan), 3 (large fixture) |
| AC-012 | 2 |
| AC-013 | 2 (6 and 7 installed selection) |
| AC-014 | 2 |
| AC-015 | 2 (seam), 3 (worst-case bound) |
| AC-016 | 3 |
| AC-017 | 3 (server), 5 (page) |
| AC-018 | 3 (6 and 7 installed) |
| AC-019 | 3 |
| AC-020 | 2 |
| AC-021 | 2 |
| AC-022 | 4 |
| AC-023 | 2 (process trace), 4 (guard) |
| AC-024 | 2, 4 |
| AC-025 | 2, 3 |
| AC-026 | 2, 3 |
| AC-027 | 2 |
| AC-028 | 5 |
| AC-029 | 5 |
| AC-030 | 6, 7 |
| AC-031 | 2, 3 |
| AC-032 | 6, 7 (statement side); the product knowledge is Reconcile |
| AC-033 | 3 (SC-001 asserts the typical bound in 2) |
| AC-034 | 3 |
| AC-035 | 2 (6 installed) |
| AC-036 | 5 |
| AC-037 | 6, 7 |

Every FR-001 to FR-033 and AC-001 to AC-037 appears. The edge cases EC-1 to EC-15 are covered through the tests of the criteria they annotate (plan §7.4); none needs a separate slice.

### Scenarios

| Scenario | Unlocked by | Also run in |
|---|---|---|
| SC-001 | Slice 2 | Slice 7 (inside the `npm-test` gate); installed subset in 6 and 7 |
| SC-002 | Slice 2 | Slice 7 |
| SC-005 | Slice 2 | Slice 7 |
| SC-003 | Slice 3 | Slice 7; the real failure's installed form in 6 and 7 |
| SC-004 | Slice 3 | Slice 7 |
| SC-006 | Slice 3 | Slice 7 |

All six scenarios are within the Story's budget of 3 to 6 and are process-level contracts with raw HTTP and WebSocket clients, **without browser automation**. The optional by-hand check is recorded verification, not a scenario.

### Non-functional requirements

| NFR | Slices |
|---|---|
| NFR-1 (timeliness) | 2 (typical bound asserted in SC-001), 3 (measured) |
| NFR-2 (bounded resource use) | 1 (limits, 16 reads in flight), 3 (measured), 5 (R-8 accepted) |
| NFR-3 (security and privacy) | 2, 3, 4 (every path; guards) |
| NFR-4 (local-first) | 2 (no network, no Git, no process), 6, 7 (installed under the block) |
| NFR-5 (platforms) | 1 (platform condition), 6, 7 (stated exactly; the rest `not re-run`) |
| NFR-6 (accessibility) | 5 |
| NFR-7 (test isolation and proportion) | Every slice |
| NFR-8 (dependencies and licensing) | 6, 7 (no dependency added) |
| NFR-9 (separation) | 1, 2 (guards), 6 |

### Business rules, plan decisions and risks

| Obligation | Where it is delivered and verified |
|---|---|
| BR-1, BR-2 (filesystem truth, nothing synthesized) | 1, 2, 5 |
| BR-3 (facts, not meaning) | 1, 2 |
| BR-4 (unknown is not absent) | 2, 3, 5 |
| BR-5 (activity is not state) | 4 |
| BR-6 (validity is not a precondition) | 2 |
| BR-7 (read-only), BR-8 (per instance, in memory) | 1, 2 (BR-8 also 4) |
| BR-9 (`current` must be true) | 2 (never before the first scan), 3 (recovery, staleness) |
| BR-10 (guarantees and limits) | 1 (tested guarantee), 3 (measured), 6 and 7 (statement); the knowledge is Reconcile |
| PD-1 (containment guarantee and residual; D-5) | 1 (guarantee), 2 (consumption), 6 and 7 (statement) |
| PD-2 (root watch; D-6) | 1 (`watchRoot`), 2 (discard by path text) |
| PD-3 (state and delivery) | 2 (`state`, `changes`), 3 (bounds, resynchronization), 4 (`activity`), 5 (page application) |
| PD-4 (Core facts, Studio policy) | 1, 2 |
| PD-5 (values) | 2 (coalescing, periodic), 3 (back-off, staleness, measured) |
| PD-6 (status and reason classes) | 2 (`scanning`, `current`, `platform`), 3 (the rest), 5 (words) |
| PD-7 (root identity; observation after ready) | 2, 3 |
| PD-8 (what ships; installed verification) | 6, 7 |
| R-1 (the PD-1 residual) | 1 (stated at the guard and tests), 6 and 7 (statement) |
| R-2 (FSEvents differences; Node 20 and 22) | 3 (periodic bound), 6 and 7 (`not re-run`) |
| R-3 (`O_NOFOLLOW_ANY` ignored on old kernels) | 1 (platform condition) |
| R-4 (cost of the 20 s re-examination) | 3 (measured) |
| R-5 (path length limit) | 1 |
| R-6 (root watching delivers unrelated notifications) | 2 (discard), 3 (dirty-set cap) |
| R-7 (timing assertions) | Every slice (seams; two real-bound measurements in 3) |
| R-8 (large provisional tree) | 5 (accepted) |
| R-9 (candidate gate and statement) | 7 |
| R-10 (Story 001 coordination) | 6, 7 |
| R-11 (replacement of the root's ancestor while the watch restarts) | 1 (stated), 6 and 7 (statement) |
| Gate PA-1 | 6 (presented and applied), 7 (finalized text) |

### Plan obligations that need no slice

Persistence and API beyond the channel messages (plan §5): none (no route is added; the only file Studio writes remains `.rdd/studio.lock`). **Fundamental knowledge updates** (plan §6: `product/studio.md`, `technical/studio.md`, the Core port and observation contract in `technical/project-initialization.md` or a new `technical/project-observation.md` decided at Reconcile, `technical/workspace-architecture.md`, `testing/test-infrastructure.md`, `product/distribution.md`, `technical/distribution.md`; `product/cli.md` unchanged) are made at `/rdd-reconcile`, not in any slice here; they carry FR-033, AC-032's knowledge side and the consistency rule (the PD-1 guarantee with its residual, never absolute race-safety, not extended to content access or writes).
