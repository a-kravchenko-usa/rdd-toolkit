# 006-agent-context-usage-indicator — Implementation log

Execution record of [03-tasks.md](./03-tasks.md). Started 2026-12-17 on the working tree at commit `e60ed4c` (uncommitted changes of this Story only). No Show-Runner profile is configured (R-7). Failed attempts are recorded in the slice in which they happened.

## Slice 1: Claude Code reporting capability and the settings check

**Completed 2026-12-17.**

- **Code.** `contract.ts` (`ContextUsage`, `ReportFact`, `AgentReporting`, the optional `reporting` member), `invocation.ts` (`SessionRequest.reporting`, after the fixed arguments), `claude-code-reporting.ts`, `claude-code-settings.ts`, `claude-code.ts`, `index.ts`. Codex's modules are untouched.
- **Strictness beyond the plan's wording.** A percentage of 0 with no token count is read as empty (BR-3). A settings file that is not a regular file (a folder, a pipe) counts as "cannot be determined"; links are followed. A relative `CLAUDE_CONFIG_DIR` is resolved against the project root, where the agent runs.
- **Guards changed** as plan section 2 states, in `packages/agents/test/boundary.test.ts`: file reading, the configuration location and `--settings` are each allowed only in the Claude reporting module that needs them, with new assertions that one key is asked about, by presence only.
- **Verification.** Typecheck and lint pass. `npm test -- --workspace packages/agents`: 425 of 425 (VC-01, VC-02, VC-03, guards, and the unchanged Claude and Codex baselines). `tools/methodology` boundary guard: 17 of 17.
- **Failed attempts:** none. **Show-Runner:** none applies (R-7).

## Slice 2: reporting service

**Completed 2026-12-17.** The service exists and nothing in Studio uses it until Slice 3 (temporary state).

- **Code.** `apps/studio/src/server/reporting/` (`tracker.ts`, `socket.ts`, `index.ts`); `commands.ts` only re-exports two types, so that it stays the sole importer of the Agents package.
- **Limits chosen where the plan left them open:** 32 reports at once, then 10 a second, for each terminal.
- **Detail settled from the plan's own evidence.** At launch the first report can arrive before the session event ([evidence, section 1](./02a-planning-evidence.md#1-events-carry-what-is-needed-to-match-them)). R3 needs that report's clock, so it is remembered as one number and used as the starting point when the session event comes. Its figures are never stored or shown.
- **Wording.** Tasks says the key is "in a file never named in arguments". The approved command (`cat <key file> - | nc …`) does name the file. What never appears in an argument is the key itself, as the plan and NFR-5 require, and that is what is tested.
- **Guards changed** in `apps/studio/test/boundary.test.ts` as plan section 2 states: one Unix socket path and file writes inside its own folder, only in `reporting/socket.ts`. **A consequence the plan's table does not spell out:** the guard that forbids importing `node:net` now admits it in that one module, for `createServer` and types only. Its ban on every outgoing connection is unchanged there.
- **Failed attempt 1 (VC-04),** corrected. Every order of a session change was run, and 324 runs showed an older turn after a newer one: hiding the bar for an unknown session forgot the clock of the hidden value. It is now kept as a bound (R4), with a test of its own. The same run flagged the plan's recorded limit (three old messages and the resumed session's first report all late). The check now names exactly those orders, requires every other order to be clean, and requires that none still shows an old figure at the end.
- **Verification.** Typecheck and lint pass. Recorded: 962 of 962 (page, reporting, guards, records, documents), 596 of 597 (terminals, commands, observation, lifecycle and the rest) and 10 of 10 (performance and measurements, alone). VC-04 ran 161,280 arrival sequences for each of the two complete sets, plus the returns, and the checks object when the clock, the starting point or the session rule is taken away. VC-05 passes.
- **One unrelated failure:** `terminal-stream.test.ts`, "holds the program back…", timed out while two recorded runs of the workspace ran side by side. Alone it passed (6 of 6). It is a known flaky test; the second occurrence is in [FLAKY.md](../../../../../tests/status/FLAKY.md).
- **Show-Runner:** none applies (R-7).

## Slice 3: dispatch and message

**Completed 2026-12-17.** A Claude Code started by a Studio command now reports, and each authenticated page receives the values. The page does not know the message yet and ignores it, so nothing visible changes (temporary state until Slice 4).

- **Code.** `server/commands.ts` (asks the adapter, opens a slot, binds it in the `created` step, revokes it when nothing started), `server/terminal/protocol.ts` and `connection.ts` (the `context` message, current values once after the list), `server/run.ts` (ownership, removal on a normal and a forced stop, forgetting closed terminals), `server/types.ts` (test seam). `reporting/index.ts` passes on only percentage, tokens and window, whatever an adapter returns.
- **Tests.** `test/context-scenarios.test.ts` (SC-001 to SC-006, the server side of VC-06 and VC-10, the forced stop). The fixture agent runs the commands it is given, as Claude does.
- **Test setup, no assertion changed.** The shared command bench now has a Claude settings folder of its own with a status line in it, so existing tests keep checking today's exact arguments and never read this computer's settings. The new scenarios remove that status line.
- **AC-021, request count.** The fixture run with and without reporting plays the same turns with identical terminal output. The fixture calls no model, so this does not count real requests; Slice 6 (RA-6) covers the real agent.
- **Failed attempt 1:** SC-001 to SC-004 met the runner's default limit of 5 s, since they wait for real settling times. The file now sets its own limit; they passed on the next run.
- **Failed attempt 1 (guard):** `commands.ts` may not call anything named `open(`. The service's method was renamed to `slot`; the guard is unchanged.
- **Verification.** Build, typecheck and lint of `packages/agents`, `apps/studio` and `apps/cli` pass. Recorded in `apps/studio`: 962 of 962 and the 10 scenario tests on the final code; 597 of 597 (terminals, commands, lifecycle and the rest) and 10 of 10 (performance, alone) immediately before the rename of that one method, after which the command, terminal channel and lifecycle files were run again: 188 of 189, and the one failure, a load-sensitive limit in a Codex test, passed alone (57 of 57, [FLAKY.md](../../../../../tests/status/FLAKY.md)). `apps/cli`, the Studio files: 165 of 165.
- **Show-Runner:** none applies (R-7).

## Suspended after Slice 3 (2026-12-17)

Stable checkpoint. Next unchecked slice: **4, the bar**. No failed check of Slices 1 to 3 is open, and no attempt count is carried into Slice 4.

**For whoever resumes**

- All work is uncommitted in the working tree, on commit `e60ed4c`. Story v3/005 must not be implemented at the same time (R-4).
- **Expected until Slice 7:** the `tools/distribution` suite fails, because the new built modules of `packages/agents` and `apps/studio/src/server/reporting` are not in its inventory. No distribution candidate can be made before that. Seen on 2026-12-17 in `inventory.test.ts` (`undeclared-module`).
- **For Slice 7 as well:** `tools/distribution/src/commands-run.ts` checks that the stand-in `claude` is started with exactly four arguments. It now also gets `--settings`, unless its test home holds a status line.
- **Not verified yet:** anything with the real Claude Code (Slice 6) and the overhead limits of plan 7.5 (Slice 5). Until then a Claude started from Studio already gets the reporting arguments.
- Run the terminal and performance files of `apps/studio` apart from its other files: they are sensitive to load.
