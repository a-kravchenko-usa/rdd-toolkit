# Pending Product Owner decisions

Collected during the autonomous run of 2026-12-15 to 16 and kept up to date since. Each open item names what it blocks. At the Story's close, items 1, 2, 3, 4, 6 and 7 are resolved, item 8 is deferred, and item 5 stands: nothing is released.

## 1. Approve the package inventory change (Slice 6.1). Resolved

**Approved by the Product Owner on 2026-12-16, and applied the same day.** [03-package-contract.patch](./03-package-contract.patch) is kept as the record of what was approved. It added the three files this Story created to the inventory (`lib/agents/dist/codex.js`, `lib/core/dist/initialization/completion.js`, `dist/commands/completion-output.js`), updated the description of the `agents` component, and moved the counts and the two `rdd agents` outputs that the distribution tests assert. No other file changed. Evidence on the working tree: complete `npm test`, **5,143 passed, 0 failed, 7 skipped**, including `tools/distribution` 641 of 641 ([implementation log](./03-implementation-log.md#product-owner-session-of-2026-12-16)).

## 2. PD-1: a personal Skill with the same name. Resolved

**Decided by the Product Owner on 2026-12-16**, on the results of experiment part A-I: path-qualified Skill invocation, encapsulated in the Codex adapter, no automatic fallback to the plain name. Recorded as [spec D12](./01-spec.md#13-approved-product-owner-decisions), with its consequences and compatibility risk in [plan §2.4](./02-plan.md#24-deterministic-skill-selection). The warning about additional `$skill` mentions was approved with it ([spec D13](./01-spec.md#13-approved-product-owner-decisions)).

<a id="3-how-to-tell-users-about-untrusted-projects"></a>

## 3. How to tell users about untrusted projects. Resolved

**Approved by the Product Owner on 2026-12-16** on the evidence of [experiment A9](./03-implementation-log.md#a9-results-and-gate-g-1), and implemented in Slice 4: a fixed line in Studio's letter whenever a command can be sent to Codex. The longer explanation belongs to the user documentation in Slice 6.3.

One wording detail is reported back with the implementation: the approved sentence named the file `AGENTS.md`, and an existing guard forbids that file name in shipped source code. The line ships as "it won't load this project's agent instructions". Showing the file name instead would need a second approved exception in that guard, like the one Claude Code's pointer file has.

## 4. User-facing statements (Slice 6.3). Resolved

Accepted by the Product Owner with Slice 6 on 2026-12-16. After G-3, the statements were updated to what the real-agent runs established (AC-033), which the Product Owner accepted with the consolidated G-3 results. As first written:

Written on 2026-12-16 at the Product Owner's direction, separating what was checked against a real Codex from what waits for G-3. Three places: [docs/openai-codex.md](../../../../../docs/openai-codex.md), a section of the repository `README.md`, and the package statement (a new required disclosure `codex-integration`, and the reworded `known-limitations`, both carried word for word by `PLATFORMS.md`). The wording is the Product Owner's to change.

## 5. Do not release yet

Not a decision so much as a consequence to be aware of. After Slice 5 the Codex integration is feature complete for this Story and verified with fixture executables. The acceptance runs on a real Codex have not been performed (Slice 7), and the user documentation does not mention Codex (Slice 6).

<a id="6-two-package-exclusion-rules-the-rest-of-slice-61"></a>

## 6. Two package exclusion rules. Resolved

**Approved by the Product Owner on 2026-12-16 and applied** ([spec D16](./01-spec.md#13-approved-product-owner-decisions)): `.agents` and `.codex` are excluded by segment, as `.claude` is.

<a id="7-codexs-shared-background-server"></a>

## 7. Codex's shared background server. Resolved

**Investigated and resolved on 2026-12-16** with the Product Owner's authorization ([results](./03-implementation-log.md#background-execution-experiment-2026-12-16)). Confirmed: without a flag, a Codex task continued and completed after Studio had closed its terminal. With `--no-daemon` it took no further step. The Codex adapter passes the flag ([spec D15](./01-spec.md#13-approved-product-owner-decisions)).

<a id="8-a-command-already-running-when-a-terminal-is-closed"></a>

## 8. A command already running when a terminal is closed. Deferred

**Deferred out of this Story by the Product Owner on 2026-12-16** ([spec D16](./01-spec.md#13-approved-product-owner-decisions)). Documented for users in [docs/openai-codex.md](../../../../../docs/openai-codex.md#stopping-codex) and in the package statement, and registered as [Issue Q-027](../../ISSUES.md) for Studio work applicable to all agents and for cross-platform architecture research.
