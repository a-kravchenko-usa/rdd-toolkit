# 012-studio-integration-and-verification — Technical Plan

Revision 1, 2026-12-15. **Approved by the Product Owner on 2026-12-15**, with decisions PD-1 to PD-3 as recommended and the clarifications recorded in [§9](#9-product-owner-approval-2026-12-15).

This Story adds no feature. Its "implementation" is mostly **verification tooling, tests, the shipped statement and stability corrections**. Product code changes only for a classified product defect that restores approved behavior (BR-4).

## 0. Facts changed since Specify (2026-12-14), checked 2026-12-15

None of these changes a requirement or acceptance criterion. They change what the plan has to wait for.

| Specification text | Current fact | Consequence |
|---|---|---|
| P-1: `2.2.0` not yet frozen; the package bundles `2.1.0` | Story `v2/006` slice 5 is implemented and the Story is reconciled (2026-12-15). `packages/methodology/manifest.json` declares `2.2.0`, ledger identity `b0219975…307e`. A rehearsal pack verified. **All of it is uncommitted** in the working tree. | P-1 is met in the sources. The final candidate can be built once Implement reaches it. See decision PD-2 on committing. |
| §11: `2.2.0` would ship without correction package 3 | N-4 (F-6) text correction was applied to the development copy before the freeze (`Q-024`). Real-agent re-verification is not done. That is `RB-005`, scoped to **public distribution** only. | The `bundled-methodology-scope` disclosure must name the unfinished migration acceptance and F-6. It does not block the experiment (§3 of the spec). |
| §2: no complete passing `npm test` since `RB-001` | One full `npm test` passed 4,712 of 4,712 on 2026-12-15 (Story `v2/006`, `662bce96… / dirty:65e574a1…`, about 8 minutes). It ran against no candidate. In attempt 1 of the same gate, `Q-014`'s test failed (66.97 ms against 50 ms). | AC-010 still needs the final candidate's own run (BR-2). The suite takes about 8 minutes, so a full run falls under the "ask before more than ten minutes" rule only when it runs with the other gates (§5.3). |
| `Q-018` | On 2026-12-15, before any work of this Story, **98 orphaned processes** were running on the verification machine: 31 `rdd.js … studio --no-open` (the oldest about 21 hours old) and 67 `test-cli.mjs … studio-seams --no-open`, all on `rdd-studio-project-*` temporary projects. | `Q-018` is wider than registered: the fixture CLI leaves processes too. This is appended as evidence to `Q-018` (same finding, not a new Issue). The orphans raise the machine's load, which is the recorded context of several timing failures (`FLAKY.md` notes "84 idle `test-cli.mjs` processes", "more than a hundred orphaned"). Whether the orphans cause any of those failures is **not established and not assumed**. `Q-018` comes first in the stability work (§2.4) so that the timing failures are examined on a clean baseline. |

The new `RB-005` and `Q-024` are outside this Story's corrections. They are reported in the readiness report under public distribution.

## 1. Classification and approach

**Surface area: User-Facing Feature / Multi-Step Flow, verified as a whole** (`TEST_METHODOLOGY.md` §1). No UI changes. The verified journeys are user-facing and multi-step: install, launch, navigate, command, release, stop. Budget: **6 deterministic scenarios** (§6). Most acceptance criteria are covered by verification checks (`VC-*`) at the integration, guard and installed-package layers, not by E2E. No browser automation is introduced: the browser layer is the Product Owner's by-hand journey (FR-014, OQ-3).

**Principles** (BR-2, NFR-3):

- Extend the existing `tools/distribution` installed run (`verify-studio`), its raw HTTP and WebSocket clients (`openWire`, `httpGet`), its network block and its evidence and statement machinery. Write no new harness.
- Every new installed check also runs under `npm test` through `tools/distribution/test/installed-studio.test.ts` against the staged candidate. It is then a recorded test **and** a candidate-bound gate (`studio`).
- Synthetic projects only. The stand-in agent is a small executable named `claude` on the instance's search path. Nothing reaches Clutchbook, a real agent or the network in any automated check.
- No bound, assertion or test is weakened. A bound that a defect classification would change goes to the Product Owner (FR-011, BR-4).

**Sandbox: `Skipped`** (approved by the Product Owner, 2026-12-15). No interface, interaction or visual decision is open: the Product Owner considers the design complete (2026-12-14). Nothing here needs a prototype.

## 2. Architectural and domain changes

### 2.1 Product code

**None planned.** Product code (`apps/studio`, `apps/cli`, `packages/*`) changes only through FR-011, for a defect classified as a product defect, as a correction that restores already approved behavior. Candidates known today:

- `Q-018`: if an instance outlives its test because Studio's ending is defective (rather than the test helper's cleanup), the fix is in `apps/studio/src/server/run.ts` or the terminal registry's ending. Approved behavior: [studio.md](../../../../fundamental/product/studio.md), "stopping Studio ends its terminals".
- A defect found by a new installed check or by the by-hand journey.

Every product correction triggers a new candidate and every candidate-bound check again (BR-1). Corrections are therefore scheduled before the final candidate (§5).

A correction that needs new behavior or an architectural decision stops for the Product Owner (BR-4).

### 2.2 `tools/distribution` (development tooling, not distributed)

**`verify-studio` passes.** They are added to `verifyStudioRun` (`src/studio-run.ts`) after the existing four. Each pass gets its own project copy and home, as before, unless stated otherwise. New modules follow the existing split (`document-run.ts`, `terminal-run.ts`). The guard `test/boundary.test.ts` admits each new module that spawns processes or opens sockets, by name.

| Pass (module) | Requirement | Block | What it checks |
|---|---|---|---|
| **Security and launch** (extends `checkInstalledStudio`) | FR-004, FR-005 | inside | Refusal of a request and of an upgrade with another `Origin`. Refusal with no session, a forged session, or a session from a stopped instance. A reused (second) use of the single-use launch address refused. An upgrade without the cookie refused with no protocol switch. Document open of `../outside.md`, an absolute path and a link to outside the project refused with nothing sent. **Two projects at once:** two instances with different ports, each serving only its own project identity. Both stop cleanly. |
| **Readiness** (in the same module) | FR-013, `Q-008` | inside | Five launches, each timed from the process spawn to the first accepted TCP connection and to the start report. The run records every figure, the median and the maximum in `runs/studio.json`. Recorded, not asserted: see decision PD-1. |
| **Records** (new `records-run.ts`) | FR-007 | inside | The project is initialized by the installed `rdd init --agent claude-code`, so it declares `2.2.0`. Two versions (one `In Development`, one `Released`), three Stories at different stages, a `03-tasks.md` with checked and unchecked parent slices, and both registries are added. The expected values are **written by the check itself**, never parsed by product code. Checks: the delivered records equal those values. An external edit of a Story stage and a registry row is delivered without restart and equals the new values. A record with an unknown term, an unreadable hub (mode 000) and a 1 MiB + 1 byte registry are each delivered as unknown, never as a value or zero. |
| **Release and archive** (new `archive-run.ts`) | FR-009 | inside if the capability claim works there, otherwise outside and stated | The in-development version's hub is changed on disk to `Released`, and the change is delivered. A New Story and a Release request for that version are refused, and the stand-in agent's run record stays empty. A save and a recreate of a document beneath it are refused read-only, with the disk unchanged. |
| **Commands** (new `commands-run.ts`) | FR-008 | **outside** (a command starts the agent in a pseudo-terminal, and terminals need `/bin/ps`) | The stand-in `claude` answers its version query and writes its argument vector, working directory and prompt to a file outside the project. An accepted command (a Plan for a Story ready for it) reaches it with the exact prompt and arguments, in the canonical project root. A hostile prompt (quotes, `$(…)`, backticks, newlines, ANSI) arrives whole and runs nothing. Each refusal (unknown Story, Story not ready, released version, missing capability) starts nothing. The delivered world does not change after the agent ran until the stand-in writes a file, and then it equals the file. |
| **Search and Working Tree** (new `tree-run.ts`) | FR-010 | inside where the machine's Git runs under the block (to be shown by a control), otherwise outside and stated | Knowledge Search by name and by content, with a protected name never matched. With Git: a repository built by the check, then list, difference, and a confirmed discard of exactly the files shown. **Without Git:** a search path that contains no `git`. The tree says Git is unavailable, and search, documents, records and terminals behave as in the Git case. |
| **Continuous session** (new `session-run.ts`) | AC-009 | **outside** (it includes a command) | One project and **one instance** run a condensed sequence of each pass above: refusal, records, external change, command, release, archive refusal, search, Working Tree, a terminal. Then SIGTERM. Checks: exit 0; no process left whose parent chain began at the instance (process table taken before and after) and no process naming the project path; no lock; no `.rdd-save-*.tmp`; no new entry in the instance's temporary directory; the project differs only where the sequence wrote. A second run kills the instance with SIGKILL instead. That variant checks what the next launch does: it starts, and states what was left, without passing anything off as clean. |

The existing four passes (48 checks) are unchanged. The run's `result` stays `passed` only if every check passed. The record distinguishes blocked and unblocked checks, as today. The isolation claim covers only blocked checks.

**`record-browser`.** It gets a required `--items <file>`: a JSON checklist of every by-hand item with `passed`, `failed` or `not-checked`. The record refuses an overall `passed` unless every item passed. The by-hand record then carries the per-item outcome that AC-014 requires, bound to the digest, in the evidence bundle. Existing behavior is otherwise unchanged.

**Contract.**

- Inventory: 205 entries today. The plan adds no module to the package. If a product correction adds one, the inventory change goes to the Product Owner for approval, as in earlier Stories.
- Required disclosures (`contract/required-disclosures.json`) and `PLATFORMS.md`:
  - `studio-terminal`: the hostile-output clause moves under "Guaranteed and tested" only for what the executed checks cover (emulator by test, Chrome or Safari by hand). It names `RB-004` instead of the withdrawn `RB-002`.
  - `studio-documents` and `studio-browsers`: name the browsers actually checked and stop citing `RB-002`.
  - `known-limitations`: lists the limitations of spec §11.
  - `bundled-methodology-scope`: names `2.2.0` and the unfinished migration acceptance, including F-6 (`Q-024`, `RB-005`).
  - `studio-records`: now effective for a normally initialized project.

  The canonical sentences are drafted at Implement and **approved by the Product Owner before the statement fingerprint** (§5.2).
- `src/statement.ts`: no new claim type is needed. `verified` (Node.js versions), `not-rerun`, `studio` and `studio-browsers` exist. Only if the readiness figure is stated does a disclosure carry it. No new claim form is planned.

### 2.3 Hostile terminal output (FR-012, `Q-013`, `RB-004`)

One fixture, **`apps/studio/test/fixtures/terminal/hostile-output.mjs`** (test data, never shipped, checked by the package exclusions). It prints each hostile case, labeled, on request. The **same bytes** serve the automated test and the by-hand check. Cases:

- OSC 52 clipboard write, and a clipboard read request.
- OSC 0/1/2 window title, and a title of 1 MiB.
- OSC 8 hyperlinks to `javascript:`, `data:`, `file:`, a malformed URL and an `https:` control.
- Cursor movement and erase sequences far outside the screen (`CSI 9999;9999 H`, `CSI 9999 A`, `DECSTBM` out of range).
- Text imitating Studio's notice and project identity: the exact strings and styling sequences.
- Bell, DCS and APC payloads, and an unterminated OSC.

**Automated layer (new `apps/studio/test/terminal-hostile-output.test.ts`):** a real Studio instance through the existing terminal harness and a raw client. A real shell runs the fixture. Checks:

- The server's emulator (`@xterm/headless` 6.0.0, the same core as the page's `@xterm/xterm` 6.0.0) processes every case. The instance stays responsive within the existing responsiveness bound, and the session stays usable afterwards.
- The cursor stays inside the screen.
- The serialized screen given to a re-attaching page holds no title, clipboard or hyperlink sequence. That is the serializer's documented contract (`Q-009`), now asserted.
- No channel message other than terminal output and the existing session frames results. In particular, no notice, identity, document or command frame.
- The project and the home directory are unchanged.
- Every URI the fixture declares goes through the page's own `openLink` (`src/page/terminal/links.ts`): only `http` and `https` open, with `noopener noreferrer`. The existing source guards (no clipboard addon, no `registerOscHandler`, no title or bell handler) stay as they are.

**What the automated layer cannot show:** what a browser does with the page (rendering outside the element, focus, a real clipboard, a navigation). That is the by-hand part (§3, BH items).

### 2.4 Stability work (FR-011)

Procedure per defect: reproduce, classify (product defect, test defect, environment limit) with evidence, correct or record. Under the Implement 2-strike limit per correction. Order and hypotheses (hypotheses only, nothing established):

1. **`Q-018` first.** Find which tests leave `rdd studio` and `test-cli.mjs studio-seams` running. Method: a run of `apps/cli` and then of `apps/studio`, with process tables before and after, each leftover mapped to its project directory and test file. Then classify the cause as test cleanup or Studio's ending, and correct it. Verification: a full `apps/cli` and `apps/studio` run leaves **zero** processes on `rdd-studio-project-*`. That assertion is added as a check in the suites' teardown: it fails, never kills.
   **Existing orphans: cleanup inventory, then separate authorization.** Before any process is stopped, the agent records, for each candidate process: its PID, its full command, its project path, its owning user, its parent and start time, and whether the test run that started it has completed. A run has completed when no reporter or Vitest process of it is alive and its project path belongs to no running test process. The inventory is presented to the Product Owner, who authorizes the cleanup separately. Never stopped: active sessions, processes unrelated to these test projects, and any process whose ownership or run is uncertain. Those stay running and are listed as such.
2. **Then, on a clean stability baseline** (no orphan of these suites left after an authorized cleanup and a run of the corrected suites), re-examine the timing failures. Each is classified from its own evidence; orphan load is a hypothesis to test, never a presumed cause: `Q-011` (terminal memory probe), `Q-012` (`observation-watch` renaming), `Q-014` (SC-002 echo p95; hypothesis: the helper's 10 ms polling quantizes the measurement, which would make it a test-measurement defect), and the `FLAKY.md` tests that fail the final gate.
3. **Each classification and outcome** is recorded in the implementation log and as evidence on its Issue (AC-011). A product defect gets a correction and a test that fails without it. A test defect gets a corrected test whose assertion is not weaker. An environment limit is recorded with its evidence. Its status stays `Open` unless the Product Owner decides otherwise: only the Product Owner settles or accepts.

## 3. User interface changes

None. The by-hand journey verifies the existing page.

**By-hand checklist** (`by-hand-checklist.md` in the Story folder). The Product Owner runs it in Chrome and, where practical, in Safari, on the final candidate's installation and a new synthetic project. It is written at Implement from these items:

| ID | Item | Covers |
|---|---|---|
| BH-01 | Studio opens from `rdd studio`, shows the project identity and "Connected", and removes the launch credential from the address bar; the same launch address opened again is refused | `Q-007`, FR-004 |
| BH-02 | A second `rdd studio` on the same project is refused, and the first keeps working | `Q-007` |
| BH-03 | DevTools: no service worker, no request to another origin, session cookie flags (`HttpOnly`, `SameSite=Strict`, path) | `Q-007`, FR-005 |
| BH-04 | Light and dark appearance, and reload keeps the page working | `Q-007` |
| BH-05 | VoiceOver announces the connection state (Safari; Chrome where practical) | `Q-007` |
| BH-06 | Ctrl-C in the launching terminal shows "Studio has stopped" | `Q-007` |
| BH-07 | Records and both cities show the synthetic project's versions and Stories; an external edit appears without reload | FR-007 |
| BH-08 | Open, edit and save a document; a document of a released version is read-only | FR-009 |
| BH-09 | A terminal: typing, Ctrl-C, resize | FR-006 |
| BH-10 | **Hostile output:** each case of the fixture run in a Studio terminal. The page does not navigate, open a window or change its title; the clipboard is unchanged (checked by pasting elsewhere); nothing is drawn outside the terminal's frame; the imitated notice and identity are visibly inside the terminal; only the `https` link opens, on a click, in a new tab | FR-012, AC-012 |
| BH-11 | Knowledge Search and Working Tree Review on the synthetic project | FR-010 |

Each item is recorded `passed`, `failed` or `not-checked` through `record-browser --items` with browser, version, OS version and architecture. Every browser not named is unverified.

## 4. Cross-cutting requirements

### 4.1 Constitutional obligations, and how this Story keeps them

| Obligation | How |
|---|---|
| Local-first, no network | Every automated check is offline. The blocked passes keep the E4 claim with its positive control. Unblocked passes make no isolation claim. Downloads happen only by explicit authorization, through `dist/acquire.js` (P-2). |
| Version-control independence | Working Tree Review is the one exception, verified with and without Git (FR-010). The tooling uses Git only to **build a fixture repository** for that check, as the repository's existing real Working Tree tests do. **No Git operation on this repository** by the agent: no commit, no branch (PD-2 concerns the human team's commit). |
| Filesystem truth | Records unknown, never a value or zero (records pass). The readiness report states what was not run as not run (BR-3). |
| Knowledge integrity | Synthetic projects only. Documents and Working Tree checks prove that only the named files changed. |
| Project isolation | Paths outside the project refused (security pass). |
| Sandbox isolation, distribution integrity | Unchanged exclusions and inventory checks (`verify`, AC-001). The hostile fixture stays under `test/fixtures`. |
| Agent independence | Stand-in agent in automated checks. The real agent uses its existing login; the Toolkit handles no credential (FR-015). |
| Methodology authority | No workflow rule is added to code. Refusals checked are the existing ones. |
| Shared Core | No product logic is added. |
| Open-source, MIT | Third-party policy unchanged. Any new dependency needs Product Owner approval; none is planned. |

### 4.2 Data declarations

| Data | Classification | Handling |
|---|---|---|
| Synthetic projects, fixtures, stand-in agent records | none (synthetic) | Temporary directories, removed by the checks. |
| Raw candidate evidence (gate output with home paths, user name) | Local, unsanitized | Outside the repository until Reconcile, as today. Only the sanitized bundle `evidence/<sha256>/` is tracked. |
| Real-agent transcripts and outputs (FR-015) | Sensitive (account and machine details) | Outside the repository. Only a sanitized record (agent version, check, result, placeholders for home and user) enters `TEST-STATUS-by-hand.md` and the Story. No transcript is committed. |
| Node.js distributions, container images (FR-017) | Third-party binaries | Acquired only by `acquire.js`, checksum-verified against the official origin, removed afterwards. |

The project defines no data classification scheme beyond the above (`PRODUCT_METHODOLOGY.md` is empty). **No Product Methodology obligation applies; no Show-Runner is configured** (`knowledge/fundamental/show-runners/` does not exist), so no Show-Runner brief or review applies.

### 4.3 Registries and records

- Evidence is appended (no status change by the agent) to `Q-003`, `Q-007`, `Q-008`, `Q-011`, `Q-012`, `Q-013`, `Q-014` and `Q-018`. Status changes and `RB-003` and `RB-004` settlement are the Product Owner's.
- New Issues are registered `Open` for new defects found.
- `tests/status/FLAKY.md`: entries only through actual failure and rerun evidence.
- `tests/status/TEST-STATUS-by-hand.md`: by-hand and real-agent records.
- `tests/status/TEST-STATUS.md`: only through the reporter.

## 5. Delivery boundaries and order (for `/rdd-tasks`)

### 5.1 Order

Dependencies only; the slicing is decided in Tasks.

1. **Stability baseline:** `Q-018`, then re-measurement and classification (§2.4). Product corrections land here, before any candidate.
2. **Hostile output, automated** (§2.3). Product corrections, if any, land here.
3. **Installed checks:** security and launch, readiness, records, release and archive, commands, search and Working Tree, continuous session (§2.2), each with its `installed-studio.test.ts` coverage and negative test.
4. **Statement and contract:** disclosures, `PLATFORMS.md` draft, `record-browser --items`, the by-hand checklist.
5. **Rehearsal candidate** (no evidential status): all automated gates and, if authorized, the Node.js 20/22 and Linux matrix, to learn what the claims can say. Rehearsal results are never cited for the final candidate (BR-1, BR-2). Expensive runs are not repeated beyond what candidate binding requires: the rehearsal runs each gate once, and the final candidate runs every candidate-bound gate once more, plus a rerun only after a failure, a correction or a new candidate.
6. **Final candidate** (the frozen statement, then pack): every gate, then the authorized by-hand journey, real-agent checks and matrix on that digest, then `consistency` and `save-bundle`.
7. **Readiness report** (`readiness-report.md`, FR-018).

A failure or a changed byte in step 6 means a new candidate and every gate again (BR-1).

### 5.2 Approval and authorization checkpoints during Implement

The existing rules apply; nothing new is invented.

- Any change to an existing bound, assertion or test expectation found by FR-011 (BR-4, `TEST_METHODOLOGY.md` §6).
- Inventory or policy change, if a correction needs one.
- **The statement text** (`PLATFORMS.md` and the disclosure sentences) before the fingerprint of the final candidate.
- **P-2:** downloads (Node.js 20.19.0 and 22.12.0 for macOS arm64, official Node images for Linux) and running the matrix.
- **P-3:** real-agent runs and their budget.
- **P-4:** the Product Owner's by-hand session.
- Runs estimated over ten minutes: the final candidate's gate sequence (build, lint, typecheck, `npm-test` about 8 minutes, `studio` with seven more passes, `safeguard`, `consistency`) is one request, estimated at 20 to 30 minutes.
- The cleanup of existing orphaned processes, from the inventory of §2.4 (separate authorization; uncertain ownership is never stopped).

### 5.3 Gate sequence of the final candidate

The existing finalization procedure (`tests/README.md`). The `npm-test` gate runs `RDD_DEVELOPMENT_COPY_ROOT=<repository> npm test` with `RDD_DISTRIBUTION_TARBALL` and `RDD_DISTRIBUTION_SHA256`. `multi-node` runs 24.22.2 and, if P-2 is given, 20.19.0 and 22.12.0. `linux` is a full or partial run, or `record-not-run` with the reason (AC-017).

## 6. Test scenarios

Target surfaces: the **installed tarball** driven by the page-less client of `tools/distribution`, which sends the bytes a page would send, except SC-006, which is the Product Owner's browser. All are deterministic. The fixtures are synthetic and the stand-in agent is used.

### SC-001: From the tarball to a command reaching the agent [Happy Path]
- **Target Surface:** Installed package (`verify-studio`, records and commands passes); macOS arm64, Node.js 24.22.2.
- **Precondition:** The candidate tarball verified by `verify`. Offline installation under a path with spaces and non-ASCII characters. A new project initialized by the installed `rdd init --agent claude-code` (methodology `2.2.0`) and extended with the synthetic versions, Stories and registries. Stand-in `claude` first on the search path. No Git repository.
- **Steps:**
  1. Run the installed `rdd studio --no-open` from an unrelated working directory; claim the session and the capability from the launch address.
  2. Read the first delivered state and records.
  3. Change a Story's stage and add an Issue row on disk.
  4. Send a Plan command for the Story that is ready for it.
  5. Let the stand-in write a new file in the project; stop with SIGTERM.
- **Expected Result (Pass/Fail Oracle):** The start report names the project and a loopback port. The records equal the values the check wrote (stage states, checked slices, open Issue and Release Blocker counts). After step 3, the delivered records equal the new values with no restart. The stand-in's record holds exactly the expected argument vector and prompt, with the canonical project root as its working directory. The delivered world does not change until step 5's file exists, and then it includes it. Exit 0, no lock, no process left. Any difference fails.

### SC-002: A recorded release turns the version into a read-only archive [Edge Case]
- **Target Surface:** Installed package (release and archive pass).
- **Precondition:** As SC-001 after step 2, with a document `knowledge/ongoing/<v>/stories/<s>/01-spec.md` open in a client and the version `In Development`.
- **Steps:**
  1. Change the version hub's `Status` to `Released` on disk.
  2. Request New Story and Release for that version.
  3. Save the open document with its loaded version; request a recreate of it.
- **Expected Result (Pass/Fail Oracle):** The release is delivered as the version's status. Both requests are refused, and the stand-in agent's run record is empty. The save and the recreate are answered read-only, and the document's bytes on disk are unchanged. Any start of the agent or any change of the file fails.

### SC-003: Search and Working Tree with and without Git [Edge Case]
- **Target Surface:** Installed package (search and Working Tree pass).
- **Precondition:** Two copies of the SC-001 project. In copy A, the check has built a Git repository with one commit and then modified one document and added one file. Copy B has no repository, and the instance's search path contains no `git`.
- **Steps:**
  1. In A: search by name and by content (including a term only inside `.env`); list the tree; show the difference of the modified document; confirm a discard of exactly the two files shown.
  2. In B: the same search; request the tree; open and save a document; read records.
- **Expected Result (Pass/Fail Oracle):** In A, the results hold the matches and never `.env`. The tree lists exactly the two files, the difference equals the edit, and after the discard the document equals its committed text and the added file is gone, with nothing else changed. In B, the search gives the same results, the tree says Git is unavailable, and the save and records succeed exactly as in A. Any listed protected name, extra discarded file or impaired non-Git function fails.

### SC-004: One continuous installed session ends clean, and a killed one is recoverable [Offline / Cross-Cutting]
- **Target Surface:** Installed package (continuous session pass), outside the network block.
- **Precondition:** One new SC-001 project and one instance. Process table and temporary directory listing taken before the start.
- **Steps:**
  1. Run the condensed sequence: refused foreign origin, records, external change, a command to the stand-in, a terminal running `sleep 300`, a document save, a release, an archive refusal, search, the tree.
  2. Stop with SIGTERM; take the process table and listings.
  3. Start again, open the terminal, start `sleep 300`, kill the instance with SIGKILL; start a new instance on the same project.
- **Expected Result (Pass/Fail Oracle):** After step 2: exit 0, no process whose parent chain began at the instance or that names the project path, no lock, no `.rdd-save-*.tmp`, no new temporary entry, and the project differs only by the sequence's own writes. After step 3: the new instance starts and serves the project. Whatever the kill left (for example a detached `sleep`) is listed in the record as left, with its process identity, and never reported as clean. A surviving process after step 2 fails.

### SC-005: Hostile input and refusals change nothing [Guard]
- **Target Surface:** Installed package (security and launch pass) and the Studio server with its emulator (`terminal-hostile-output.test.ts`).
- **Precondition:** A running installed instance on a synthetic project; a second project and instance; the hostile-output fixture.
- **Steps:**
  1. Send requests and upgrades with another origin, no cookie, a forged cookie, a stopped instance's cookie, and the used launch address again.
  2. Request documents at `../outside.md`, an absolute path and a link to outside the project.
  3. Corrupt a Story hub's stage term, make a hub unreadable and grow a registry past 1 MiB.
  4. In a terminal, run every case of the hostile fixture; detach and re-attach a client.
- **Expected Result (Pass/Fail Oracle):** Every request in steps 1 and 2 is refused with no protocol switch, no document content and no file changed. Step 3 shows each affected value as unknown, and every other value is unchanged. In step 4: no frame other than terminal output and existing session frames; the cursor stays inside the screen; the serialized screen holds no title, clipboard or hyperlink sequence; only the `https` URI opens through `openLink`; the instance answers within its existing responsiveness bound; the project and home are unchanged. The second instance serves only its own identity on a different port. Any accepted refusal case, value invented for a broken record or effect of hostile output fails.

### SC-006: The Product Owner's browser journey on the final candidate [Happy Path, by hand]
- **Target Surface:** Google Chrome (primary) and Safari where practical, on macOS arm64, with the final candidate's installation.
- **Precondition:** The final candidate's digest recorded; a new synthetic project initialized from the installed tarball, with versions and Stories; the hostile fixture available on disk; Product Owner authorization (P-4).
- **Steps:**
  1. Walk BH-01 to BH-11 in Chrome.
  2. Walk them in Safari, or record Safari as not checked.
- **Expected Result (Pass/Fail Oracle):** For each browser a `record-browser --items` record bound to the digest, naming the browser, version, OS version and architecture, with every item `passed`, `failed` or `not-checked`. The browser's claim in the statement is accepted by `consistency` only if every item passed. A failed item is a finding: classified, corrected under FR-011 or recorded, and it never appears as passed.

### 6.1 Verification checks (non-E2E)

| ID | Layer | Check |
|---|---|---|
| VC-01 | Gate | `pack` produces one tarball; `verify` passes for its digest (inventory both ways, exclusions including the hostile fixture and Sandbox, policies, scan, identity, methodology `2.2.0`, closure). |
| VC-02 | Gate / `npm test` | Offline installation in both modes under spaces and non-ASCII; the whole command matrix equal to the repository build (existing global setup and matrix, `multi-node`). |
| VC-03 | Gate | Existing 48 installed checks pass on the new digest. |
| VC-04 | `npm test` (tools/distribution) | Each new pass: all checks pass on the staged candidate, **and a negative test makes it fail**. Records: a check value deliberately wrong fails. Commands: a stand-in that records a different prompt fails. Archive: a writable save fails. Tree: a discard of an extra file fails. Session: a deliberately left process fails. Without a block, blocked passes claim nothing. |
| VC-05 | `npm test` (tools/distribution) | `record-browser --items`: refuses an overall `passed` with any item not passed; refuses an unknown item value; the record is bound to the digest. |
| VC-06 | `npm test` (tools/distribution) | Statement and disclosures: canonical sentences present once each; `studio-terminal` no longer cites `RB-002`; `known-limitations` lists the §11 items; `consistency` refuses a `studio-browsers` claim for a browser with a failed or missing item record. |
| VC-07 | `npm test` (apps/studio) | `terminal-hostile-output.test.ts` (SC-005 step 4) and the extended `openLink` cases; existing terminal source guards unchanged and passing. |
| VC-08 | `npm test` (apps/cli, apps/studio) | A full run of each leaves zero processes on `rdd-studio-project-*` (teardown check that fails, never kills). |
| VC-09 | Gate | Readiness figures recorded in `runs/studio.json` (five launches, median, maximum). |
| VC-10 | Gate | The final candidate's full `npm test` with `RDD_DEVELOPMENT_COPY_ROOT`: all pass, or each failure recorded with the Product Owner's decision. |
| VC-11 | Record | One classification and outcome per FR-011 defect, with evidence (log and Issue evidence). |
| VC-12 | Gate / record | Matrix: `verify-node` 20.19.0 and 22.12.0, and `verify-linux`, each with a record for the digest or `record-not-run` with its reason. |
| VC-13 | By hand (dedicated real-world, P-3) | Real-agent checks with the installed Claude Code on a synthetic project under the home directory: a command in a new session, a continued conversation, a release letter, the effort **Change** control, and project instructions loaded (`/memory` or a canary). `Q-003` is repeated under a temporary directory if authorized. One sanitized record each with the agent version, or "not run". |
| VC-14 | Gate | `consistency` passes for the final digest; `save-bundle` writes the sanitized bundle. |
| VC-15 | Review | `readiness-report.md`: two readiness levels, open blockers, unmet criteria and unverified items, each claim pointing to evidence for this digest. |

### 6.2 Traceability

| AC | FR | Verified by |
|---|---|---|
| AC-001 | FR-001, FR-002 | VC-01 |
| AC-002 | FR-003 | VC-02 |
| AC-003 | FR-004, FR-005 | SC-001, SC-005, VC-04 |
| AC-004 | FR-006 | VC-03 |
| AC-005 | FR-007 | SC-001, SC-005 step 3, VC-04 |
| AC-006 | FR-008 | SC-001, SC-002, VC-04 |
| AC-007 | FR-009 | SC-002, VC-04 |
| AC-008 | FR-010 | SC-003, VC-04 |
| AC-009 | FR-004, FR-006, FR-011 | SC-004, VC-04 |
| AC-010 | FR-011 | VC-10 |
| AC-011 | FR-011 | VC-08, VC-11 |
| AC-012 | FR-012, FR-014 | SC-005, VC-07, SC-006 (BH-10) |
| AC-013 | FR-013 | VC-09 |
| AC-014 | FR-014 | SC-006, VC-05 |
| AC-015 | FR-015 | VC-13 |
| AC-016 | FR-016 | VC-06, VC-14 |
| AC-017 | FR-017 | VC-12 |
| AC-018 | FR-018 | VC-15 |

Every FR maps to at least one AC above. NFR-1 is covered by the existing suites in VC-10 and the integrity oracles of SC-001 to SC-004. NFR-2 by VC-09 and the unchanged bounds. NFR-3 by the stand-in agent and the isolation guards (VC-04).

## 7. Risks and mitigations

| Risk | Mitigation |
|---|---|
| A defect found late (by hand, matrix) forces a new candidate and every gate again. | Order (§5.1): all automated checks and the matrix on the rehearsal first; by hand only on the final candidate. A correction after the final candidate is a new candidate. That cost is accepted by BR-1 and stated in the report. |
| Timing failures (`Q-011`, `Q-012`, `Q-014`) stop the `npm-test` gate. | Remove orphan load first (`Q-018`). Classify before changing anything. The gate result is recorded faithfully. A remaining failure goes to the Product Owner, never retried silently (AC-010 allows "recorded with decision"). |
| Git or the capability claim does not work under `sandbox-exec` (`/usr/bin/git` is a shim that runs `xcrun`). | A positive control decides inside or outside; outside means no isolation claim, stated per pass, as for terminals today. |
| The stand-in agent diverges from the real agent's interface. | The stand-in checks only what Studio sends (arguments, prompt, directory). The real interface is checked by VC-13 with the real agent. |
| The continuous session (SC-004) is long and load-sensitive. | Bounds are the existing ones; it runs sequentially inside `verify-studio`, not in parallel with other suites. |
| The candidate is built from a heavily uncommitted tree; `npm-test` records `dirty:<fingerprint>`. | Not a correctness problem (evidence is bound to the tarball digest). Decision PD-2. |
| Real-agent checks cost money and touch the Product Owner's account. | Authorization and budget first (P-3). Smallest model alias and low effort where the check allows. Synthetic project only. Transcripts never committed. |
| `Q-003` (instructions not loaded under a temporary folder) recurs. | The experiment project is under the home directory (OQ-2), so the check is made there. The temporary-folder case is recorded separately and does not block. |

## 8. Decisions (approved by the Product Owner 2026-12-15 as recommended)

**PD-1: Readiness figure: record it, or assert a bound?** NFR-2 names "a readiness figure, candidate about 3 s"; AC-013 asks only that it be recorded.
- *Recommendation:* **record only**: five launches, median and maximum in the run record and the readiness report, compared with 3 s in the text. No assertion.
- *Why:* An assertion adds one more load-sensitive timing test to suites whose main instability is exactly that (`Q-011`, `Q-012`, `Q-014`). A median well under 3 s gives the experiment what it needs. If the figure exceeds 3 s, it is a finding for you to decide.
- *If you choose a bound:* the check fails when the median exceeds 3 s, and the figure becomes a guarantee in the statement.

**PD-2: Commit the current tree before the final candidate?** The working tree holds Story `v2/006`'s reconciled work (the `2.2.0` freeze), Story `v2/001`'s changes and this Story's records, all uncommitted. Evidence is bound to the tarball's SHA-256 either way, but `npm-test` and the gate records will name commit `662bce96…` with a dirty fingerprint.
- *Recommendation:* your team commits that work (not the agent; AGENTS.md forbids Git operations here) before the final candidate. The gate records then name an exact commit, and the candidate is traceable to it.
- *If not:* it works, with the trace weaker by exactly that.

**PD-3: Matrix and real agents before or after the final candidate?**
- *Recommendation:* run the Node.js 20/22 and Linux matrix (P-2) on the rehearsal and again on the final candidate. It is automated and takes minutes once the distributions are acquired, and the rehearsal tells us whether the statement can claim them. Run the real-agent checks (P-3) and the by-hand journey (P-4) **only on the final candidate**, in one sitting, so your time and the agent budget are spent once.

None of these decisions changes a requirement.

## 9. Product Owner approval, 2026-12-15

The Product Owner approved the plan's technical direction with these decisions and clarifications, which govern Tasks and Implement:

1. **PD-1 approved.** Readiness is measured across five launches, recording each result, the median and the maximum. No new timing assertion; every existing performance bound is preserved.
2. **PD-2 approved.** The Product Owner makes the Git commit before the final candidate is packed. The agent performs no Git operation on the repository and commits nothing.
3. **PD-3 approved.** The platform matrix runs on the rehearsal and the final candidate, each only with explicit execution and download authorization (P-2). The deferred matrix stays non-blocking for the local experiment. Real-agent checks and by-hand browser verification run only against the final candidate.
4. **Sandbox `Skipped`.**
5. **`Q-018` has priority.** No existing orphaned process is stopped before its PID, command, project path, ownership and the completion of its test run are identified. Active sessions, unrelated processes and processes of uncertain ownership are never terminated. The cleanup inventory is presented for separate authorization (§2.4).
6. **A clean stability baseline comes before the timing investigation.** Orphaned processes are not assumed to cause the timing failures. Each defect is classified from evidence (§2.4).
7. **SC-001 to SC-006 and VC-01 to VC-15 approved.** Existing infrastructure is reused. Expensive verification runs are not duplicated unnecessarily, and candidate-bound evidence requirements are not weakened (§5.1).
8. **Shipped platform and security claims never exceed the actual evidence.** If the final candidate contradicts its frozen statement, the discrepancy is reported and the existing candidate replacement and verification rules are followed: a corrected statement, a new candidate and every gate again (BR-1, §5.1).
9. **Scope is preserved.** No speculative improvement, new feature or architectural change is authorized (§2.1, BR-4).
10. **The two readiness levels stay distinct.** `RB-005` stays open and outside this Story's correction scope; the readiness report lists it under public distribution only.

Stage boundary: approval does not start Tasks or Implement. No test, process termination, download, real agent, commit, push or publication is performed at Plan.

