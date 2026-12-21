# 004-linux-studio-support — Technical Plan

**Approved by the Product Owner on 2026-12-20**, with the decisions recorded in [section 11](#11-approval-and-recorded-decisions).

Plan for [01-spec.md](./01-spec.md). Evidence identifiers `E-n`: [02a-planning-evidence.md](./02a-planning-evidence.md); `B-n`: [01a-research.md](./01a-research.md).

## 1. Summary

- Linux gets its own small mechanism in the eight places where the operating system differs. Everything else is the existing shared code.
- No native code of our own, no new runtime dependency. node-pty moves to `1.2.0-beta.19` (D-2; there is no stable successor, E-9), which brings the Linux terminal binaries.
- The existing macOS suites become the Linux test suite. New tests cover only the new mechanisms.
- The macOS mechanisms stay as they are. Two changes reach macOS: the node-pty version, and the order of two steps when an unused save temporary is discarded (§2.3).

| Concern | macOS (unchanged) | Linux |
|---|---|---|
| One Studio per project; attachment ownership | lock flag at open | open, then `/usr/bin/flock` on the descriptor (E-1) |
| Open without following links | `O_NOFOLLOW_ANY` | one component at a time through held folders (E-2) |
| Live updates | recursive watch of the root | one watch per folder of the observed area (E-3) |
| Browser | `/usr/bin/open` | `/usr/bin/xdg-open` |
| Processes of a terminal | `ps` by terminal name | `ps` by terminal name **and session** (E-8) |
| Git | developer-tools stub rule | no stub rule |
| Agent report delivery | `nc` | the Node.js that runs Studio (E-6) |
| A file that is not a program | the system refuses it | checked before starting |

## 2. Core

### 2.1 Opening without following links (FR-005, FR-007)

New file `packages/core/src/initialization/linux-file-system.ts`, used only by the two modules that already touch project files (`project-file-system.ts`, `documents/access.ts`). It exports functions, not an interface:

- `linuxOpen(path, flags)`: starts at `/` (or `.` for a relative path), opens each folder with `O_PATH | O_DIRECTORY | O_NOFOLLOW` through `/proc/self/fd/<parent>/<name>`, the last component with the caller's flags and `O_NOFOLLOW`, and closes each parent. It reports `ELOOP` for a link in any component, so the callers' existing error mapping holds. Synchronous, because document access needs that inside its anchored sections.
- `linuxSupported()`: x64 or arm64, and `/proc/self/fd` really leads to a held folder (device and inode compared). Without this check a missing `/proc` would look like "file absent".
- the folder watch of §2.2.

`isObservationSupported` answers through `linuxSupported()` on Linux. A platform that is neither macOS nor Linux is still refused before any file operation. `O_NOFOLLOW_ANY` is used only behind a macOS condition.

**Observation.** `examineDirectory` on Linux lists the folder and reads its children through the held descriptor. The macOS residual (a folder swapped and restored within one examination can be listed) therefore does not exist on Linux. The second open and its comparison stay.

**Documents.** Every open in `access.ts` goes through the platform's open. The anchored section, its `chdir`, the single-name `rename`, the flushes and the temporary-file rules are shared and unchanged.

### 2.2 Live updates (FR-006)

`watchRoot` receives the observed areas and the observation bounds from its caller; Core still names no layout entry. macOS ignores them. On Linux:

1. Watch the root folder itself (not its content), so that the area's creation and removal are seen.
2. Watch every folder of the area, opened by `linuxOpen`, breadth first, in batches that yield to the event loop, within the existing bounds (20,000 entries, 32 levels). No link is followed and nothing outside the area is watched.
3. When an entry appears, disappears or is renamed, drop the watches beneath that name and, if it is a folder, watch it again. **Each newly watched folder is itself reported as a hint**, so content created before its watch existed is examined.
4. When the initial setup ends, send one unnamed hint. It re-examines the area and closes the gap between the first scan and the watch.
5. A folder that vanished or cannot be read is skipped. Any other failure (`ENOSPC`, `EMFILE`) closes all watches and goes to the existing failure path: status, back-off, restart, complete examination.

Node's own recursive watch is not used on Linux: it watches the whole project root, for example `node_modules`, before returning (B-4).

### 2.3 "Still the same file" when inode numbers are reused (FR-008)

**Rule:** where a file's identity is decided later, keep its descriptor open until then. The number cannot be reused while it is held (E-4). This is exact and needs no clock. The longer holding applies on Linux only; macOS, where the existing checks suffice, keeps its code path.

| Place | Today | Plan |
|---|---|---|
| Temporaries of `init`, `adopt`, `update` (verify, publish, replace, remove) | device and inode, descriptor closed | **Changed on Linux:** descriptor held until the record is dropped. These commands prepare one file at a time, so one or two are open. |
| Update coordination (the uncertain link result, the release) | same | **Changed on Linux:** held from publication to release |
| Removal of a save temporary | descriptor closed just before the check | **Changed, shared code:** check and remove first, then close; same result on macOS |
| Conditional replacement of a document | device, inode, size, change time | **Changed on Linux:** §2.4 |
| The two opens of an examination or a read | first descriptor held | Safe |
| `expectedIdentity` of a listed folder | not held | Safe: whatever folder is there now is opened without links and read as it is |
| `known` folders that a re-examination does not read again | not held | **Covered by §2.2, point 3**: a recreated folder is hinted itself; the periodic complete examination ignores `known` |
| The launch root (observation, terminal start) | held by document access for Studio's life | Safe; a test fixes the order |
| Folder of a prepared save | not held | Safe: the temporary is checked by name inside it and cannot be in a recreated folder |
| `claim.ts` | lock descriptor held | Safe; `readHolder` only informs |
| The modification indicator | size, modification time, inode | Unchanged: the existing metadata-only detection limit |

### 2.4 Conditional save and coarse change times (FR-007)

On the kernels of Debian 12 and Ubuntu 24.04 two changes within a few milliseconds can carry the same change time (E-5). A same-size external edit could then pass the final check and be overwritten, which macOS does not allow.

On Linux a replacement therefore proceeds only with a read made **after** the temporary was created, and only if the document's change time is **older** than the temporary's creation time. Any later change then has a newer time and is caught. Otherwise the existing retry runs, with one more attempt allowed on Linux, then the existing `busy` result. No clock is read, so the module's guard stays.

Containers cannot reproduce this. Unit tests inject the change times; the native run (V3) runs the real save tests on a 6.x kernel.

## 3. Studio server

- **Lock (FR-002, FR-011).** New file `apps/studio/src/server/flock.ts`, one function: runs `/usr/bin/flock` with a fixed argument list on an inherited descriptor, with an empty environment, no shell and a 2 s limit, and answers `locked`, `held` or `failed`. The lock belongs to Studio's open file, so the kernel drops it however Studio ends.
  - `claim.ts`: on Linux, check that the program exists **before** any project file operation, open without the macOS flag, lock, then run the existing validation unchanged. `held` takes the existing "another Studio runs" path and removes nothing, even if this launch created the file. `failed` refuses the start.
  - `attachments/ownership.ts`: creating and locking are two steps here, so a half-made owner file must not look dead. The owner writes one byte **after** it holds the lock; the probe answers `unknown` for an empty file without touching the lock. Same three functions and outcomes (C-1 of Story v2.1/011).
- **Browser (FR-003).** `opener.ts`: `/usr/bin/xdg-open` with the address as its only argument. Without `DISPLAY` and `WAYLAND_DISPLAY` nothing is run and the report says there is no graphical session (`xdg-open` would otherwise try text browsers).
- **Launch address and other users (L-4).** When Studio asked the opener to open the address on Linux, it accepts the launch credential only over a connection that belongs to the user running Studio. The kernel records the owner of every loopback connection in `/proc/net/tcp` and `/proc/net/tcp6` (E-10).
  - One new function in `apps/studio/src/server/peer.ts` finds the connection by its two ports and compares the owner. `server.ts` calls it just before the credential is used.
  - Another user's request, or one whose owner cannot be found, gets the existing refusal and **does not use up** the credential, so the user's own browser still opens.
  - If these tables cannot be read at start, no browser is opened and the launch address is printed, as with `--no-open`.
  - The credential, its single use, the session, the gate, `--no-open` launches and macOS are unchanged.
- **Terminals (FR-009).** `facility.ts` admits Linux x64 and arm64. `pty.ts` is unchanged.
- **Processes (FR-010).** `processes.ts` accepts `pts/<n>`. On Linux it also asks for the session number and keeps only processes of the session that this terminal's shell leads. **Why:** the name of a finished terminal is reused at once (E-8). Example: the shell in a Studio tab exits, the user opens another terminal window, which gets the same name, then closes the old tab; without the check Studio would end the programs in that other window. A missing `ps` stays "unknown", never "none".
- **Git (FR-012).** The stub rule of `locateGit` applies on macOS only.
- **Reports (FR-013).** On Linux the command in `reporting/socket.ts` pipes the key file and the report into the Node.js that runs Studio (`process.execPath`, with `NODE_OPTIONS` cleared) and a one-line sender with the same 2 s limit. The key stays in its file. Nothing else of Story 003 is touched.
- **Words.** The page's "terminals need macOS on Apple silicon" and the `rdd studio` help name the supported platforms. On Linux a port held on all interfaces is refused, and a test shows it.

## 4. Agents (FR-014)

`packages/agents/src/process.ts`, on Linux, before each start: read the first bytes. Only `#!`, or an ELF file for this processor, is started; anything else is the same `ENOEXEC` start failure that macOS gives. A file that cannot be read is left to the system. Limit: formats registered through `binfmt_misc` are not accepted.

## 5. Package and evidence tooling

- **Dependency and contract (FR-015).** node-pty `1.2.0-beta.19`, exact, in `apps/studio/package.json` and the lockfile. The two native policies, `inventory.json`, `descriptor.json`, `THIRD-PARTY-NOTICES.md` and the disclosures list exactly two more files: `prebuilds/linux-x64/pty.node` and `prebuilds/linux-arm64/pty.node`. No `os` or `cpu` field, install script or dependency.
- **Installed run.** `verify-linux` gains the distribution (Debian 12, Ubuntu 24.04) and the architecture. The Ubuntu image is stock `ubuntu:24.04` plus the Node.js of the official Node image and Git. Besides the command-line cases it runs the existing installed-Studio checks, terminals included, inside the container without a network. `studio-run.ts` and its siblings take the container as their block instead of `sandbox-exec`; their checks do not change.
- **Statement (FR-016).** A `linux` claim needs distribution, architecture, Node.js version and tier, and names emulation in its sentence. `studio-linux` is a new claim of the same form. The old form is rejected.
- **Suites on Linux (FR-018).** One command copies the working tree (tracked and untracked, not ignored) into containers, installs, builds and runs each workspace's suite, then hands a result bundle (revision, tree state, times, outcomes) to the reporter. The reporter gains `--ingest <bundle> --variant <name>`; the variant is part of the test identity: `linux-arm64`, `linux-arm64-node20`, `linux-arm64-node24`, `linux-x64-emulated`, `linux-x64`. The V3 arm64 run has its own, `linux-arm64-ci`.
- **Exclusions.** `tests/linux-exclusions.json` maps each test not run on Linux to its reason. The run fails if the tests actually skipped differ from that list in either direction.
- **CI (D-3).** `.github/workflows/linux.yml`: manual dispatch only, read-only permissions, actions pinned by commit, one job each on `ubuntu-24.04` and `ubuntu-24.04-arm`. Each runs the same two commands as the local runs and uploads the bundles. No separate CI logic.

## 6. Differences from macOS that remain

Accepted by the Product Owner on 2026-12-20 (FR-002, FR-007): L-1, L-2, L-3, L-5 and L-6. L-4 is mitigated as directed.

| # | Difference on Linux | Consequence |
|---|---|---|
| L-1 | Exclusivity needs `/usr/bin/flock` (essential on Debian and Ubuntu, E-7). | Without it Studio refuses to start and says why. |
| L-2 | A kill in the instant between creating and marking an attachment folder leaves an empty folder that is never removed. | One empty private folder; no image can be in it. |
| L-3 | On network or shared filesystems the lock is only as strong as that filesystem makes it. | An error refuses the start. Sharing between computers is not claimed. |
| L-4 | **Mitigated** (§3). A browser started by `xdg-open` can show the launch address in its process arguments for as long as it runs; on macOS the opener shows it for milliseconds. | Another user can read the address but cannot use it. Programs of the same user and privileged programs are outside the protection, as on macOS. |
| L-5 | If `xdg-open` stays in the foreground, Studio reports after 10 s that the opener did not return. | The browser stays open; the address is also printed. |
| L-6 | Folders are opened synchronously during observation. | On a hanging network mount Studio can stall, as its document access already can. |

## 7. Data, obligations and registries

- **Affected data:** no schema or stored format changes. `.rdd/studio.lock` keeps its content. The attachment owner file holds one byte on Linux. Project-defined data classifications: none.
- **Constitution:** project isolation, the private-temporary-resources exception, distribution integrity and version-control independence are used as written. At Reconcile, Fundamental names the capability's Linux resources, their removal and guards. No constitutional change.
- **PM-1 applies.** Pages to re-verify: `getting-started`, `getting-started/installation`, `studio`, `studio/terminals`, `reference/cli`, `reference/platforms`, `reference/troubleshooting`, `reference/agent-integrations`. Any other page that the impact check names for a source changed here is assessed too. The validator runs at the documentation slice; Reconcile repeats the check after Fundamental is updated. Availability terms change only by your decision. **PM-2:** not applicable.
- **Show-Runners:** none configured; no review gate.
- **Guards to extend, each to exactly the new file or literal:** Core's filesystem imports and watch rule; Studio's process, environment (`DISPLAY`, `WAYLAND_DISPLAY` in `opener.ts`), file-reading (`peer.ts`, the two kernel tables) and ownership rules; a new one that keeps macOS flag values behind macOS conditions.
- **Tests whose expectation becomes outdated:** those that assert a refusal *because the platform is Linux* (`observation-port`, `file-read-exact`, `terminal-unavailable`, and any like them) assert it for an unsupported platform instead. The node-pty error text is checked where a test or `classifySpawnFailure` reads it. No other assertion changes.
- **Registries:** no `Known Behavior` applies. Related and unchanged: `Q-007`, `Q-010`, and the recorded timing tests `Q-011`, `Q-012`, `Q-014`. No new Issue.

## 8. Verification

**Surface area:** user-facing, multi-step. Layers: typecheck, lint, unit, guard, integration and process-level suites, and six scenarios.

### 8.1 What runs where

| Run | Environment | Content |
|---|---|---|
| macOS | this Mac | Complete `npm test` at the end; terminal suites right after the node-pty change (FR-019) |
| V1 suites | Debian 12 arm64, Node 22.12.0 | Full suites of `core`, `agents`, `studio`, `cli` |
| V1 suites, other Node versions | same, 20.19.0 and 24.22.2 | Platform-dependent suites only |
| V2 suites | Debian 12 x64 emulated, 22.12.0 | Platform-dependent suites only |
| V1 and V2 installed package | Debian 12 and Ubuntu 24.04 × arm64 and x64 × three Node versions (12 short runs) | Command-line cases and installed-Studio checks |
| V3 | GitHub runners, x64 and arm64, own kernels | V1 suites on 22.12.0 and the installed package |
| V4 | arm64 Ubuntu desktop VM, by hand | SC-002 |

Workspaces run in parallel containers within the Docker VM's limits; timing-sensitive suites run alone. Full suites are not repeated on Ubuntu: they exercise the same code, and the installed run covers what a distribution changes.

### 8.2 New automated tests (acceptance and refusal)

| Mechanism | Tests |
|---|---|
| `linuxOpen` | every component kind (folder, file, link, missing, search-only parent); `/proc` unavailable; unlisted processor |
| Folder watch | nested create, rename, removal; folder recreated with the same inode; content created before its watch; nothing watched outside the area; injected `ENOSPC`, `EMFILE`; bounds |
| Held identity | same-inode replacement detected, on overlay and on tmpfs; descriptors closed afterwards |
| Coarse change time | equal and newer change times injected: retried, then `busy`; older: saved |
| Lock | simultaneous launches; SIGKILL; `flock` missing, failing, hanging; `held` removes nothing |
| Ownership | empty owner file is `unknown`; alive, dead, released |
| Processes | `pts/<n>`; a reused name lists and signals nothing; failing or missing `ps` |
| Launch over a connection of the user | own connection accepted (IPv4 and IPv4-mapped); another user's and an unknown owner refused without using the credential, which then still works for the user; unreadable tables: no opener, address printed; `--no-open` and macOS unaffected |
| Opener, Git, reports, agents | no graphical session; `/usr/bin/git` accepted on Linux; report without `nc` and no key in the process list; empty file, plain text, wrong processor |
| Tooling | incomplete Linux claim rejected; variants kept apart; exclusion list checked both ways |

### 8.3 Scenarios

### SC-001: Studio from the installed package on Linux [Happy Path]
- **Target Surface:** `rdd studio` of the installed package in each V1 and V2 environment, and V3
- **Precondition:** Package installed from its tarball with no network, as a normal user; an initialized project; Git present; no Studio running.
- **Steps:**
  1. Start `rdd studio --no-open` and open the printed launch address once with the test client.
  2. Create, edit, rename and delete files and a folder under `knowledge/` from outside.
  3. Edit and save a Knowledge document through Studio.
  4. Open a terminal, run a command, resize it, then start a background job in it.
  5. Open Working Tree Review.
  6. Send SIGTERM to Studio.
- **Expected Result (Pass/Fail Oracle):** The server answers on `127.0.0.1` only. The delivered state equals a fresh scan. The saved file has exactly the sent bytes. The terminal shows the command's output and the new size. The review lists exactly the changed files. Studio exits with 0; the shell, the job, the lock file and Studio's temporary resources are gone.

### SC-002: First use on a real Linux desktop [Happy Path]
- **Target Surface:** arm64 Ubuntu 24.04 desktop VM with its default browser, by hand (V4)
- **Precondition:** Node.js in the declared range, the package installed, an initialized project, an agent installed.
- **Steps:**
  1. Run `rdd studio` in a terminal window.
  2. Look at the page that opens, then open a document, change it and save it.
  3. Open a terminal in Studio and run `ls`.
  4. Start the agent from Studio and drop an image from the file manager on its terminal.
  5. Press Ctrl-C in the terminal window of step 1.
- **Expected Result (Pass/Fail Oracle):** The default browser opens Studio by itself. The saved text is in the file. `ls` lists the project. The agent shows the image as attached. Studio ends and the prompt returns.

### SC-003: A killed Studio leaves nothing to clean up [Edge Case]
- **Target Surface:** Studio process on Linux
- **Precondition:** Studio A runs on the project with an open terminal and one stored image. Studio C runs on another project with one stored image.
- **Steps:**
  1. Start Studio B on A's project.
  2. Kill A with SIGKILL.
  3. Start Studio B again.
- **Expected Result (Pass/Fail Oracle):** Step 1 fails and names A's address and process. Step 3 starts normally. A's image folder is removed; C's folder and image are untouched. The project holds no new file other than `.rdd/studio.lock`.

### SC-004: Live updates are interrupted and recover [Offline]
- **Target Surface:** Studio's observation channel on Linux
- **Precondition:** Studio runs with a connected client; the state is current.
- **Steps:**
  1. Make the watch end with `ENOSPC`.
  2. Change a file under `knowledge/` while live updates are off.
  3. Let the watch start again.
- **Expected Result (Pass/Fail Oracle):** After step 1 the status is "not current" with the resources reason, and never "current" until the restart's complete examination ends. Then it is "current" and the state, with the change of step 2, equals a fresh scan. Studio does not stop.

### SC-005: Links and replaced files are refused [Guard]
- **Target Surface:** Studio's observation and document channel on Linux
- **Precondition:** A document is open; a folder outside the project holds a marker file.
- **Steps:**
  1. Replace the document's folder with a link to the outside folder, and save.
  2. Restore the folder, delete the document and recreate it at the same size with other content, and save.
- **Expected Result (Pass/Fail Oracle):** Both saves are refused with the existing outcomes. The outside folder is byte-identical and its names never reach the client. The recreated file keeps its content. No temporary file remains.

### SC-006: A missing capability is reported, never replaced by something weaker [Guard]
- **Target Surface:** Installed package on Linux
- **Precondition:** One capability removed at a time: `flock`; the terminal component; `git`; a graphical session.
- **Steps:**
  1. Start `rdd studio` in each case.
  2. Where it starts, open the page and use the affected function.
- **Expected Result (Pass/Fail Oracle):** Without `flock`: the start is refused with the reason, and the project is byte-identical. Without the component: terminals unavailable, "missing". Without Git: `no-Git`. Without a graphical session: the launch address is printed and no opener runs. In the last three cases everything else works.

### 8.4 Traceability

| Requirement | Criterion | Verified by |
|---|---|---|
| FR-001 | AC-001 | SC-001, existing process suites |
| FR-002 | AC-002 | SC-003, claim suites, lock tests |
| FR-003, NFR-1 | AC-003 | opener and launch-connection tests, SC-006, SC-002 |
| FR-004 | AC-004 | SC-006, platform tests, flag guard |
| FR-005 | AC-005 | SC-005, observation suites, `linuxOpen` tests |
| FR-006 | AC-006 | SC-001, SC-004, watch tests; fixture with 60,000 unobserved folders: readiness and watch count recorded |
| FR-007 | AC-007 | SC-005, document suites, change-time tests |
| FR-008 | AC-008 | identity tests, §2.3 table |
| FR-009 | AC-009 | SC-001, SC-006, terminal suites |
| FR-010 | AC-010 | ending suites, process tests |
| FR-011 | AC-011 | SC-003, attachment suites |
| FR-012 | AC-012 | SC-001, SC-006, real-Git suites |
| FR-013 | AC-013 | report suites on Debian 12 and Ubuntu 24.04 |
| FR-014 | AC-014 | agents suites |
| FR-015 | AC-015 | contract tests, installed runs |
| FR-016 | AC-016 | statement tests, installed x64 runs |
| FR-017 | AC-017 | closing list of tiers run and not run |
| FR-018 | AC-018 | Linux suites, exclusion list, review of the test diff |
| FR-019 | AC-019 | macOS `npm test`, terminal and performance suites |
| FR-020 | AC-020 | PM-1 checks, help test, Reconcile |
| BR-2, BR-3 | AC-021 | review of the final diff |

## 9. Delivery order

1. **Dependency:** node-pty update, contract files, macOS terminal regression. First, because it is the one change that can hurt macOS users.
2. **Linux test run:** suite runner, variants, exclusion list. Its first result is the baseline.
3. **Core:** §2.
4. **Studio and agents:** §3, §4. `rdd studio` runs on Linux from here.
5. **Installed package:** §5 run, claims, the twelve environments.
6. **CI:** the workflow. **Checkpoint: you push and start it.**
7. **Documentation, help, desktop instructions and the final package. Checkpoint: you run SC-002.**

## 10. Risks

| Risk | Handling |
|---|---|
| node-pty is a pre-release. | Exact version, full macOS terminal regression, our own small wrapper. If the regression fails, stop and return to you with D-2. |
| The Docker kernel is newer than the target kernels, so containers can hide kernel differences. | Injected tests for the known case (§2.4); V3 on Ubuntu's own kernel. Debian's own 6.1 kernel is not covered by any tier and is stated as such. |
| V3 needs the workflow on the default branch, and may use your GitHub plan's included minutes. | Nothing is pushed without you. Without V3, x64 is claimed only as "verified under emulation". |
| Other suite failures appear once the platform refusals are gone. | Slice 2 gives the baseline early; failures are classified under `TEST_METHODOLOGY.md` §6. |
| `TEST-STATUS.md` could about double (estimate). | Only the V1 run on 22.12.0 covers the full suites; the other variants hold platform-dependent suites only. |
| Story 003 changes the report channel meanwhile. | This Story adapts what is there when its slice starts (D-5). |

**Sandbox:** skipped by the Product Owner. There is no new interface, and the technical unknowns were settled by the probes.

## 11. Approval and recorded decisions

The Product Owner approved this plan on 2026-12-20 and decided:

- **Test expectations:** the updates of section 7 are approved.
- **Residuals:** L-1, L-2, L-3, L-5 and L-6 are accepted.
- **L-4:** keep the existing authentication guarantees; prefer a straightforward mitigation; no new authentication architecture; if safe automatic opening needed disproportionate complexity, present `--no-open` and its implications. **Resolved:** the connection-owner check of section 3 is small and meets this, so automatic opening stays. `--no-open` is the fallback only where the check cannot be made.
  - *Considered and not chosen:* opening a private redirect file, so that only its path is visible. Ubuntu's default Firefox is a snap package, which cannot read the system's temporary folder [from general knowledge, not tested].
- **macOS:** preserve the existing implementation wherever possible. The longer descriptor holding of section 2.3 is therefore Linux-only.
- **Verification:** the matrix of section 8.1 as approved, with no redundant runs or unrelated investigations.
- **Sandbox:** explicitly skipped.
